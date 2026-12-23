"""Every plate appearance of WBC 2026 with its tracked pitches -> data/wbc2026_plays.json (for the 3D view).

From the MLB Stats API (keyless). A pitch is a point of release region (50 ft from the plate), a velocity and
an acceleration, as tracked; a batted ball has exit speed, launch angle, distance and the place where it was
fielded. Runners are kept for the last event of the plate appearance (what the 3D view shows).
It stops when a pitch has no track, when scores and plate appearances differ from wbc2026_results.json, or when
the runners left on base differ from the official number of any half inning.

usage: python fetch_wbc_plays.py [--cache DIR]   (DIR: feeds already downloaded as <gamePk>.json)
"""
import argparse
import json
import re
import math
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

DATA = Path(__file__).parent / "data"
OUT = DATA / "wbc2026_plays.json"
BASE = {None: 0, "1B": 1, "2B": 2, "3B": 3, "score": 4}
NOT_PA = ("caught_stealing", "pickoff", "stolen_base", "other_out", "wild_pitch", "passed_ball", "runner", "game_advisory")
TRACK = ("x0", "z0", "vX0", "vY0", "vZ0", "aX", "aY", "aZ")
PITCH_COLS = ["type", "mph", *TRACK, "top", "bottom", "ext", "call", "balls", "strikes"]


def feed(pk, cache):
    p = cache and cache / f"{pk}.json"
    if p and p.exists():
        return json.loads(p.read_text(encoding="utf-8"))
    import requests                                 # only here: the tests of runners() run without it
    r = requests.get(f"https://statsapi.mlb.com/api/v1.1/game/{pk}/feed/live", timeout=60)
    r.raise_for_status()
    return r.json()


def runners(play, on):
    """[[id, base before (0 = batter), base after (4 = scored, 0 = out), base of the out]] at the last event.

    on: who is on which base (id -> base), carried from play to play and changed here. The API does not list the
    runners who stay when an inning ends. The same rules as mlb-win-probability site/feed.js."""
    ev = play["playEvents"]
    last, out, early = ev[-1]["index"] if ev else 0, {}, []
    for r in play["runners"]:                       # steals, wild pitches ... before the last event
        i, m = r["details"]["runner"]["id"], r["movement"]
        if r["details"]["playIndex"] < last:
            early.append((r["details"]["playIndex"], "move", i, 0 if m["isOut"] or m["end"] == "score" else BASE[m["end"]]))
    for e in ev:
        if e.get("isSubstitution") and (e.get("position") or {}).get("abbreviation") == "PR" and e.get("replacedPlayer"):
            early.append((e["index"] - 0.5, "swap", e["replacedPlayer"]["id"], e["player"]["id"]))
    for _, kind, i, v in sorted(early, key=lambda e: e[0]):
        if kind == "swap":
            if i in on:
                on[v] = on.pop(i)
        elif v:
            on[i] = v
        else:
            on.pop(i, None)
    for r in play["runners"]:
        if r["details"]["playIndex"] != last:
            continue
        i, m = r["details"]["runner"]["id"], r["movement"]
        e = out.setdefault(i, [i, BASE[m["originBase"]], 0, 0])
        if m["isOut"]:
            e[2], e[3] = 0, BASE.get(m["outBase"], 0) or 0
        else:
            e[2] = BASE[m["end"]]
    for k, b in (("postOnFirst", 1), ("postOnSecond", 2), ("postOnThird", 3)):
        p = play["matchup"].get(k)
        if p and p["id"] not in out:
            out[p["id"]] = [p["id"], b, b, 0]
    held = {e[1] for e in out.values()}
    for i, b in on.items():
        if i not in out and b not in held:
            out[i] = [i, b, b, 0]
    on.clear()
    on.update({e[0]: e[2] for e in out.values() if 0 < e[2] < 4})
    return sorted(out.values(), key=lambda e: -e[1])


def pitch(e, before):
    d, c = e["pitchData"], e["pitchData"]["coordinates"]
    if abs(c["y0"] - 50) > 0.05 or any(k not in c for k in TRACK):
        raise SystemExit(f"pitch without a track: {e.get('playId')}")
    # the path has to go through the point where the ball was measured at the front of the plate
    t = (-c["vY0"] - math.sqrt(c["vY0"] ** 2 - 2 * c["aY"] * (c["y0"] - 17 / 12))) / c["aY"]
    x, z = (c[f"{k}0"] + c[f"v{k.upper()}0"] * t + c[f"a{k.upper()}"] * t * t / 2 for k in "xz")
    if abs(x - c["pX"]) > 0.1 or abs(z - c["pZ"]) > 0.1:
        raise SystemExit(f"path misses the measured point at the plate: {e.get('playId')} {x:.2f} {c['pX']} {z:.2f} {c['pZ']}")
    return [e["details"]["type"]["code"], d["startSpeed"], *(round(c[k], 2) for k in TRACK),
            round(d["strikeZoneTop"], 2), round(d["strikeZoneBottom"], 2), round(d.get("extension") or 6.2, 1),
            e["details"]["code"], *before]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--cache", type=Path)
    cache = ap.parse_args().cache
    res = json.loads((DATA / "wbc2026_results.json").read_text(encoding="utf-8"))
    with ThreadPoolExecutor(4) as pool:
        feeds = list(pool.map(lambda g: feed(g["pk"], cache), res["games"]))
    games, fields, parks = {}, {}, {}
    for gi, (g, f) in enumerate(zip(res["games"], feeds)):
        fi = f["gameData"]["venue"]["fieldInfo"]
        fields[g["venue"]] = [fi.get(k) for k in ("leftLine", "leftCenter", "center", "rightCenter", "rightLine")]
        # [venue id, roof closed]: which ballpark of site/parks/ the 3D view shows
        park = [f["gameData"]["venue"]["id"], int(bool(re.search("dome|roof closed", f["gameData"]["weather"]["condition"], re.I)))]
        if parks.setdefault(g["venue"], park) != park:
            raise SystemExit(f"{g['pk']}: the roof of {g['venue']} was not the same in every game")
        plays, score, on, half, ends = [], [0, 0], {}, None, {}
        for p in f["liveData"]["plays"]["allPlays"]:
            if half != (p["about"]["inning"], p["about"]["isTopInning"]):
                half = (p["about"]["inning"], p["about"]["isTopInning"])
                on.clear()
                on.update({e["player"]["id"]: e.get("base") or 2 for e in p["playEvents"] if e["details"].get("eventType") == "runner_placed"})
            left = runners(p, on)
            ends[half[0], 0 if half[1] else 1] = len(on)
            r, a = p["result"], p["about"]
            after = [r["awayScore"], r["homeScore"]]
            if r.get("type") != "atBat" or not a["isComplete"] or r["eventType"].startswith(NOT_PA):
                if after != score:
                    raise SystemExit(f"{g['pk']}: runs in a play that is not a plate appearance")
                continue
            ps, hit, count = [], None, (0, 0)
            for e in p["playEvents"]:
                if e.get("isPitch"):
                    ps.append(pitch(e, count))
                    if e["details"].get("isInPlay"):
                        h = e["hitData"]
                        hit = [h.get("launchSpeed"), h.get("launchAngle"), h.get("totalDistance"),
                               h["coordinates"]["coordX"], h["coordinates"]["coordY"], h.get("trajectory"),
                               int(h["location"]) if str(h.get("location", "")).isdigit() else 0]
                count = (e["count"]["balls"], e["count"]["strikes"])
            # outs when the last pitch was thrown
            outs = p["playEvents"][-1]["count"]["outs"] if p["playEvents"] else 0
            gone = sum(1 for q in p["runners"] if q["movement"]["isOut"]
                       and q["details"]["playIndex"] == (p["playEvents"][-1]["index"] if p["playEvents"] else 0))
            outs = max(0, p["count"]["outs"] - gone) if outs == p["count"]["outs"] else outs
            plays.append({"i": a["inning"], "b": 0 if a["isTopInning"] else 1, "o": outs, "bt": p["matchup"]["batter"]["id"],
                          "p": p["matchup"]["pitcher"]["id"], "bs": p["matchup"]["batSide"]["code"],
                          "ph": p["matchup"]["pitchHand"]["code"], "e": r["eventType"], "s": after, "s0": score,
                          "r": left, "ps": ps, "h": hit})
            score = after
        mine = [(q[1], q[2], q[3], q[4], q[5]) for q in res["pas"] if q[0] == gi]
        if score != g["score"] or mine != [(q["i"], q["b"], q["bt"], q["p"], q["e"]) for q in plays]:
            raise SystemExit(f"{g['pk']} differs from wbc2026_results.json")
        for q in plays:
            if q["s"] != q["s0"]:
                run = sum(q["s"]) - sum(q["s0"])
                if sum(1 for e in q["r"] if e[2] == 4) > run:
                    raise SystemExit(f"{g['pk']}: more runners home than runs")
        # runners left when each half ended = the official number
        for n in f["liveData"]["linescore"]["innings"]:
            for b, side in enumerate(("away", "home")):
                want = n[side].get("leftOnBase")
                if (n["num"], b) in ends and ends[n["num"], b] != want:
                    raise SystemExit(f"{g['pk']}: inning {n['num']} {side}: {ends[n['num'], b]} left on base, official {want}")
        games[str(g["pk"])] = plays
    out = {"source": "MLB Stats API", "pitch_cols": PITCH_COLS, "hit_cols": ["mph", "angle", "feet", "x", "y", "kind", "fielder"],
           "runner_cols": ["id", "from", "to", "out_at"], "fields": fields, "parks": parks, "games": games}
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    n = [q for v in games.values() for q in v]
    print(f"{len(games)} games, {len(n)} plate appearances, {sum(len(q['ps']) for q in n)} pitches, "
          f"{sum(q['h'] is not None for q in n)} batted balls, {OUT.stat().st_size:,} B")
    print(fields)


if __name__ == "__main__":
    main()
