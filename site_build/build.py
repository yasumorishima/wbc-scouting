"""Data of the public site: _site/data/site.json (tournament, countries, player list) and
_site/data/p/<id>.json (one player's 2024 / 2025 MLB regular season), plus small pages that send the
addresses of the old dashboards (japan-batters.html ...) to the country's page.

Reads files only: data/*_statcast.csv (pitches), data/mlb_official.json (official totals) and
data/wbc2026_results.json (the tournament). A strong or weak point is named only when it is at least
Z standard errors away from the average of all players here, with at least the counts below.

usage: python -m site_build.build --out _site
"""
import argparse
import importlib
import json
import math
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
SEASONS = ("all", "2025", "2024")
Z = 2.5   # about 25 comparisons a player: at 2.5 a player without any trait gets 0.3 by chance, at 2.0 more than 1
MIN_SWINGS, MIN_AB_PITCH, MIN_AB_ZONE, MIN_PA_SIDE = 40, 40, 30, 80
# country file name -> team code of the Stats API
TEAMS = {"pr": "PUR", "cuba": "CUB", "can": "CAN", "pan": "PAN", "col": "COL", "usa": "USA", "mex": "MEX",
         "ita": "ITA", "gb": "GBR", "bra": "BRA", "japan": "JPN", "kor": "KOR", "twn": "TPE", "aus": "AUS",
         "cze": "CZE", "dr": "DOM", "venezuela": "VEN", "ned": "NED", "isr": "ISR", "nic": "NCA"}

AB_OUT = {"field_out", "strikeout", "grounded_into_double_play", "force_out", "field_error", "fielders_choice",
          "fielders_choice_out", "double_play", "strikeout_double_play", "triple_play"}
HITS = {"single": 1, "double": 2, "triple": 3, "home_run": 4}
WALKS = {"walk", "intent_walk"}
NOT_AB = {"hit_by_pitch", "sac_fly", "sac_bunt", "sac_fly_double_play", "sac_bunt_double_play", "catcher_interf"}
NOT_PA = {"truncated_pa"}
SWING = {"hit_into_play", "foul", "swinging_strike", "swinging_strike_blocked", "foul_tip"}
MISS = {"swinging_strike", "swinging_strike_blocked", "foul_tip"}
# value of a plate appearance (rounded wOBA weights), for the left / right comparison
VALUE = {"walk": .69, "hit_by_pitch": .72, "single": .88, "double": 1.25, "triple": 1.58, "home_run": 2.03}
PITCH = {"FA": "FF", "CS": "CU", "KC": "CU", "SC": "CH", "FO": "FS", "EP": "OT", "PO": "OT", "KN": "OT", "UN": "OT"}


def rosters():
    """[(country file name, 'bat' | 'pit', player dict)] in roster order; without an MLB id: left out."""
    out = []
    for slug in TEAMS:
        for role in ("batters", "pitchers"):
            path = ROOT / f"players_{slug}_{role}.py"
            if not path.exists():
                continue
            mod = importlib.import_module(path.stem)
            lists = [v for v in vars(mod).values() if isinstance(v, list) and v and isinstance(v[0], dict)]
            seen = set()
            for p in (lists[0] if lists else []):
                if p["mlbam_id"] and p["mlbam_id"] not in seen:
                    seen.add(p["mlbam_id"])
                    out.append((slug, role[:3], p))
    return out


def load(slug, role):
    path = DATA / f"{slug}_{'pitchers_' if role == 'pit' else ''}statcast.csv"
    if not path.exists():
        return None
    df = pd.read_csv(path, low_memory=False)
    known = set(HITS) | WALKS | NOT_AB | NOT_PA | AB_OUT
    new = set(df["events"].dropna()) - known
    if new:
        raise SystemExit(f"{path.name}: unknown results {sorted(new)}")
    df["season"] = df["season"].astype(str)
    df["pt"] = df["pitch_type"].replace(PITCH)
    ev = df["events"]
    df["pa"] = ev.notna() & ~ev.isin(NOT_PA)
    df["hit"] = ev.isin(HITS)
    df["tb"] = ev.map(HITS).fillna(0)
    df["ab"] = ev.isin(AB_OUT) | df["hit"]
    df["val"] = ev.map(VALUE).fillna(0)
    df["swing"] = df["description"].isin(SWING)
    df["miss"] = df["description"].isin(MISS)
    # Savant's zone: 1-9 seen by the catcher (1 = high, left), 11-14 outside. Turned so that the first
    # column is always the batter's inside: a right-handed batter stands on the left.
    z = df["zone"]
    row, col = (z - 1) // 3, (z - 1) % 3
    col = col.where(df["stand"] == "R", 2 - col)
    df["cell"] = (row * 3 + col).where(z <= 9)
    df["out"] = z >= 11
    return df


def seasons(df, s):
    return df if s == "all" else df[df["season"] == s]


def by_pitch(df, role):
    out = {}
    n = int(df["pt"].notna().sum())
    for pt, g in df.groupby("pt"):
        if pt == "OT" or len(g) < 20 or len(g) < n * 0.005:
            continue
        o = g[g["out"]]
        row = {"n": len(g), "share": round(len(g) / n, 3), "ab": int(g["ab"].sum()), "h": int(g["hit"].sum()),
               "tb": int(g["tb"].sum()), "tb2": int((g["tb"] ** 2).sum()), "hr": int((g["events"] == "home_run").sum()), "sw": int(g["swing"].sum()),
               "miss": int(g["miss"].sum()), "out": len(o), "chase": int(o["swing"].sum())}
        if role == "pit":
            v, x, y = g["release_speed"].mean(), g["pfx_x"].mean() * 12, g["pfx_z"].mean() * 12
            if not math.isnan(v):
                row["mph"] = round(v, 1)
                row["max"] = round(g["release_speed"].max(), 1)
            if not math.isnan(x):
                # seen by the catcher; pfx_x is already in that view
                row["mx"], row["mz"] = round(x, 1), round(y, 1)
            for side in "LR":
                k = df[(df["stand"] == side) & df["pt"].notna()]
                row["v" + side] = round((k["pt"] == pt).mean(), 3) if len(k) >= 50 else None
            two = df[(df["strikes"] == 2) & df["pt"].notna()]
            row["two"] = round((two["pt"] == pt).mean(), 3) if len(two) >= 50 else None
        out[pt] = row
    return dict(sorted(out.items(), key=lambda kv: -kv[1]["n"]))


def by_cell(df):
    out = []
    for c in range(9):
        g = df[df["cell"] == c]
        out.append({"n": len(g), "ab": int(g["ab"].sum()), "h": int(g["hit"].sum()), "sw": int(g["swing"].sum()),
                    "miss": int(g["miss"].sum())})
    return out


def by_side(df, col):
    out = {}
    for side in "LR":
        g = df[(df[col] == side) & df["pa"]]
        ab, h, tb = int(g["ab"].sum()), int(g["hit"].sum()), int(g["tb"].sum())
        out[side] = {"pa": len(g), "ab": ab, "h": h, "tb": tb, "hr": int((g["events"] == "home_run").sum()),
                     "bb": int(g["events"].isin(WALKS).sum()), "k": int(g["events"].fillna("").str.startswith("strikeout").sum()),
                     "hbp": int((g["events"] == "hit_by_pitch").sum()), "sf": int(g["events"].fillna("").str.startswith("sac_fly").sum()),
                     "val": round(float(g["val"].mean()), 4) if len(g) else None,
                     "sd": round(float(g["val"].std()), 4) if len(g) > 1 else None}
    return out


def balls(df, dots):
    """Where the balls went: thirds of the field by side of the bat, ground / line / fly, and the dots."""
    b = df[df["hc_x"].notna() & df["hc_y"].notna()] if "hc_x" in df else df.iloc[0:0]
    t = df["bb_type"].dropna()
    out = {"n": len(b), "types": {k: int((t == v).sum()) for k, v in
                                  (("gb", "ground_ball"), ("ld", "line_drive"), ("fb", "fly_ball"), ("pu", "popup"))}}
    ev = df.loc[df["bb_type"].notna(), "launch_speed"].dropna()
    out["ev"] = round(float(ev.mean()), 1) if len(ev) else None
    out["hard"] = [int((ev >= 95).sum()), len(ev)]
    if len(b):
        ang = [math.degrees(math.atan2(x - 125.42, 198.27 - y)) for x, y in zip(b["hc_x"], b["hc_y"])]
        pull = [(-a if s == "R" else a) for a, s in zip(ang, b["stand"])]
        out["dir"] = [sum(p > 15 for p in pull), sum(-15 <= p <= 15 for p in pull), sum(p < -15 for p in pull)]
        if dots:
            kind = b["events"].map({"single": 1, "double": 2, "triple": 2, "home_run": 3}).fillna(0).astype(int)
            out["dots"] = [[round(x), round(y), k, int(s)] for x, y, k, s in zip(b["hc_x"], b["hc_y"], kind, b["season"])]
    return out


def z_share(k, n, p):
    return (k / n - p) / math.sqrt(p * (1 - p) / n) if n and 0 < p < 1 else 0.0


def points(d, role, pool):
    """Strong and weak points that stand clear of the average of the players here (|z| >= Z)."""
    out = []
    for pt, r in d["pitch"].items():
        p = pool["pitch"].get(pt)
        if p and r["sw"] >= MIN_SWINGS:
            z = z_share(r["miss"], r["sw"], p["miss"] / p["sw"])
            if abs(z) >= Z:
                out.append({"k": "miss", "pt": pt, "v": round(r["miss"] / r["sw"], 3), "avg": round(p["miss"] / p["sw"], 3),
                            "n": r["sw"], "z": round(z, 1), "good": (z > 0) == (role == "pit")})
        if p and r["ab"] >= MIN_AB_PITCH:
            avg = p["tb"] / p["ab"]
            z = (r["tb"] / r["ab"] - avg) / math.sqrt((p["tb2"] / p["ab"] - avg ** 2) / r["ab"])
            if abs(z) >= Z:
                out.append({"k": "slg", "pt": pt, "v": round(r["tb"] / r["ab"], 3), "avg": round(avg, 3), "n": r["ab"],
                            "z": round(z, 1), "good": (z > 0) == (role == "bat")})
    for c, r in enumerate(d["cell"]):
        p = pool["cell"][c]
        if r["ab"] >= MIN_AB_ZONE:
            z = z_share(r["h"], r["ab"], p["h"] / p["ab"])
            if abs(z) >= Z:
                out.append({"k": "cell", "c": c, "h": r["h"], "ab": r["ab"], "avg": round(p["h"] / p["ab"], 3),
                            "z": round(z, 1), "good": (z > 0) == (role == "bat")})
    a, b = d["side"]["L"], d["side"]["R"]
    if a["pa"] >= MIN_PA_SIDE and b["pa"] >= MIN_PA_SIDE:
        z = (a["val"] - b["val"]) / math.sqrt(a["sd"] ** 2 / a["pa"] + b["sd"] ** 2 / b["pa"])
        if abs(z) >= Z:
            weak = ("L" if z < 0 else "R") if role == "bat" else ("L" if z > 0 else "R")
            out.append({"k": "side", "s": weak, "z": round(z, 1), "good": False})
    return sorted(out, key=lambda x: -abs(x["z"]))


def add(rows):
    out = {}
    for r in rows:
        for k, v in r.items():
            out[k] = out.get(k, 0) + v
    return out


def details_of(key, ids):
    """{player id: {season: ...}} of one country file; players without a pitch are left out."""
    slug, role = key
    df = load(slug, role)
    out = {}
    for pid in ids if df is not None else ():
        mine = df[df["batter" if role == "bat" else "pitcher"] == pid]
        for s in SEASONS:
            g = seasons(mine, s)
            if len(g):
                out.setdefault(pid, {})[s] = {
                    "pitch": by_pitch(g, role), "cell": by_cell(g), "side": by_side(g, "p_throws" if role == "bat" else "stand"),
                    "ball": balls(g, role == "bat" and s == "all")}
    return out


def pool_of(details):
    """Totals over every player of one role, both seasons."""
    pitch = {}
    for d in details:
        for pt, r in d["pitch"].items():
            pitch.setdefault(pt, []).append({k: r[k] for k in ("n", "ab", "h", "tb", "tb2", "sw", "miss", "out", "chase")})
    return {"pitch": {k: add(v) for k, v in pitch.items()},
            "cell": [add([d["cell"][c] for d in details]) for c in range(9)]}


def tournament():
    raw = json.loads((DATA / "wbc2026_results.json").read_text(encoding="utf-8"))
    tot = {}
    for gi, pid, home, order, pos, bat, pit in raw["lines"]:
        for key, vals, cols in (("bat", bat, raw["bat_cols"]), ("pit", pit, raw["pit_cols"])):
            if vals is None:
                continue
            t = tot.setdefault(pid, {}).setdefault(key, {"G": 0, **{c: 0 for c in cols}})
            t["G"] += 1
            for c, v in zip(cols, vals):
                t[c] += v
    return raw, tot


def ja_name(p, roster_ja, own):
    if p["name"] in own:
        return own[p["name"]]
    if roster_ja.get(p["id"]):
        return roster_ja[p["id"]]
    ja = p.get("ja", p["name"])
    return ja.replace(" ", "・") if ja != p["name"] else ""


REDIRECT = """<!doctype html><html lang="ja"><meta charset="utf-8"><title>移動しました</title>
<meta http-equiv="refresh" content="0; url={to}"><link rel="canonical" href="{to}">
<p><a href="{to}">このページは新しい場所に移りました。 / This page has moved.</a></p></html>
"""
NOT_FOUND = """<!doctype html><html lang="ja"><meta charset="utf-8"><title>移動しました</title>
<p><a id="a" href="/wbc-scouting/">このページは新しい場所に移りました。 / This page has moved.</a></p>
<script>
var T = %s, m = location.pathname.match(/^(.*?\\/wbc-scouting\\/)([a-z]+)-(batters|pitchers|jpn)/);
var to = m ? m[1] + (T[m[2]] ? "#team/" + T[m[2]] : "") : "/wbc-scouting/";
document.getElementById("a").href = to; location.replace(to);
</script></html>
"""


def build():
    raw, tot = tournament()
    official = json.loads((DATA / "mlb_official.json").read_text(encoding="utf-8"))
    own = json.loads((ROOT / "site_build" / "names_ja.json").read_text(encoding="utf-8"))
    index = json.loads((ROOT / "scripts" / "index_data.json").read_text(encoding="utf-8"))
    roster, detail, roster_ja, groups = {}, {}, {}, {}
    for slug, role, p in rosters():
        pid = p["mlbam_id"]
        roster.setdefault(pid, {"slug": slug, "p": p})
        groups.setdefault((slug, role), []).append(pid)
        if p.get("name_ja"):
            roster_ja[pid] = p["name_ja"]
    with ProcessPoolExecutor() as ex:   # one file per process
        for (slug, role), done in zip(groups, ex.map(details_of, groups, groups.values())):
            for pid, d in done.items():
                off = official["hitting" if role == "bat" else "pitching"].get(str(pid))
                if off is None:
                    # Savant files a prospects' game of 2024-03-24 under "regular season": one pitcher
                    # here (six pitches) never played in MLB
                    print(f"left out, no MLB season in the official totals: {pid} {role}")
                    continue
                for s in d:
                    d[s]["line"] = off[s] if s != "all" else add([off[y] for y in ("2024", "2025") if y in off])
                detail.setdefault(pid, {})[role] = d
    pool = {role: pool_of([d[role]["all"] for d in detail.values() if role in d]) for role in ("bat", "pit")}
    for d in detail.values():
        for role, v in d.items():
            for s in v:
                v[s]["points"] = points(v[s], role, pool[role])
    players = {}
    for p in raw["players"]:
        players[p["id"]] = {"id": p["id"], "n": p["name"], "j": ja_name(p, roster_ja, own), "t": p["team"], "pos": p["pos"],
                            "b": p["bats"], "h": p["throws"], "w": tot.get(p["id"], {})}
    for pid, r in roster.items():
        q = r["p"]
        if pid in players and players[pid]["t"] != TEAMS[r["slug"]]:
            raise SystemExit(f"{q['name']}: roster file {r['slug']}, played for {players[pid]['t']}")
        # on the announced list but did not play in the tournament
        e = players.setdefault(pid, {"id": pid, "n": q["name"], "j": q.get("name_ja", ""), "t": TEAMS[r["slug"]],
                                     "pos": q.get("pos", "P"), "b": q.get("bats", ""), "h": q.get("throws", ""), "w": {}})
        e["club"] = q.get("team", "")
        if pid in detail:
            e["m"] = list(detail[pid])
            e["l"] = {role: detail[pid][role]["all"]["line"] for role in detail[pid]}
    teams = {t["code"]: {"slug": t["slug"], "ja": t["ja"], "en": t["en"], "pool": p["id"]}
             for p in index["pools"] for t in p["teams"]}
    for g in raw["games"]:
        for s in ("away", "home"):
            if g[s] not in teams:
                raise SystemExit(f"unknown team {g[s]}")
    site = {"teams": teams, "venues": {p["id"]: [p["venueJa"], p["venueEn"]] for p in index["pools"]},
            "games": raw["games"], "lines": raw["lines"], "bat_cols": raw["bat_cols"], "pit_cols": raw["pit_cols"],
            "pas": raw["pas"], "players": sorted(players.values(), key=lambda p: p["id"]), "league": official["league"]}
    pages = {pid: {"id": pid, **d} for pid, d in detail.items()}
    return site, pages, pool


def dump(path, obj):
    path.write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":"), allow_nan=False), encoding="utf-8")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    out = Path(ap.parse_args().out)
    site, pages, pool = build()
    (out / "data" / "p").mkdir(parents=True, exist_ok=True)
    site["pool"] = pool
    site["scenes"] = json.loads((ROOT / "site_build" / "scenes.json").read_text(encoding="utf-8"))
    dump(out / "data" / "site.json", site)
    for pid, d in pages.items():
        dump(out / "data" / "p" / f"{pid}.json", d)
    for slug, code in TEAMS.items():
        for role in ("batters", "pitchers"):
            (out / f"{slug}-{role}.html").write_text(REDIRECT.format(to=f"./#team/{code}"), encoding="utf-8")
    qf = next(g["pk"] for g in site["games"] if g["round"] == "qf" and {g["away"], g["home"]} == {"JPN", "VEN"})
    (out / "qf-jpn-ven.html").write_text(REDIRECT.format(to=f"./#game/{qf}"), encoding="utf-8")
    (out / "404.html").write_text(NOT_FOUND % json.dumps(TEAMS), encoding="utf-8")
    (out / ".nojekyll").touch()
    # one file per game for the 3D view; the plate appearances are in the order of site.json
    plays = json.loads((DATA / "wbc2026_plays.json").read_text(encoding="utf-8"))
    (out / "data" / "g").mkdir(exist_ok=True)
    for g in site["games"]:
        dump(out / "data" / "g" / f"{g['pk']}.json", {"f": plays["fields"][g["venue"]], "v": plays["parks"][g["venue"]], "p": plays["games"][str(g["pk"])]})
    size = sum(f.stat().st_size for f in out.rglob("*") if f.is_file())
    print(f"{len(site['games'])} games, {len(site['players'])} players, {len(pages)} with MLB data, "
          f"site.json {(out / 'data' / 'site.json').stat().st_size:,} B, all {size:,} B")


if __name__ == "__main__":
    main()
