"""The site's data against the official totals and against the tournament's own sums."""
import json
import re
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from site_build import build as B  # noqa: E402


@pytest.fixture(scope="session")
def out(tmp_path_factory):
    d = tmp_path_factory.mktemp("site")
    subprocess.run([sys.executable, "-m", "site_build.build", "--out", str(d)], cwd=ROOT, check=True)
    return d


@pytest.fixture(scope="session")
def site(out):
    return json.loads((out / "data" / "site.json").read_text(encoding="utf-8"))


@pytest.fixture(scope="session")
def pages(out):
    return {int(f.stem): json.loads(f.read_text(encoding="utf-8")) for f in (out / "data" / "p").glob("*.json")}


def test_pitches_equal_official_totals(pages):
    """Counted from the pitches = official. Walks may differ by one: a pitcher replaced during a plate
    appearance is charged with the walk, Savant files it under the next one."""
    off, seen = [], 0
    for pid, d in pages.items():
        for role in ("bat", "pit"):
            for y in ("2024", "2025"):
                if y not in d.get(role, {}):
                    continue
                seen += 1
                x = d[role][y]
                got = {k: x["side"]["L"][q] + x["side"]["R"][q] for k, q in
                       (("H", "h"), ("HR", "hr"), ("K", "k"), ("HBP", "hbp"), ("BB", "bb"),
                        ("PA" if role == "bat" else "BF", "pa"))}
                for k in ("H", "HR", "K", "HBP"):
                    assert got[k] == x["line"][k], (pid, role, y, k)
                for k in got:
                    if got[k] != x["line"][k]:
                        assert role == "pit" and abs(got[k] - x["line"][k]) == 1, (pid, role, y, k)
                        off.append(pid)
    assert seen > 350 and len(set(off)) <= 4


def test_no_game_outside_the_regular_season():
    import pandas as pd
    for f in B.DATA.glob("*_statcast.csv"):
        d = pd.read_csv(f, usecols=["game_date", "season"])
        for y, a, b in ((2024, "2024-03-20", "2024-09-30"), (2025, "2025-03-18", "2025-09-28")):
            g = d.loc[d["season"] == y, "game_date"]
            assert g.empty or (g.min() >= a and g.max() <= b), f.name


def test_ohtani(pages, site):
    assert pages[660271]["bat"]["2025"]["line"]["HR"] == 55
    p = next(p for p in site["players"] if p["id"] == 660271)
    assert p["j"] == "大谷翔平" and p["w"]["bat"]["HR"] == 3 and p["w"]["bat"]["PA"] == 18


def test_tournament_sums(site):
    """Plate appearances = box scores, for every player and game; runs of the innings = the score."""
    cols, n = site["bat_cols"], {}
    for a in site["pas"]:
        n[a[0], a[3]] = n.get((a[0], a[3]), 0) + 1
    for gi, pid, _, _, _, bat, _ in site["lines"]:
        if bat:
            assert bat[cols.index("PA")] == n.pop((gi, pid), 0)
    assert not n and len(site["games"]) == 47
    for g in site["games"]:
        for s in (0, 1):
            assert sum(i[s] or 0 for i in g["innings"]) == g["score"][s]
    for p in site["players"]:
        for role, key in (("bat", 5), ("pit", 6)):
            mine = [ln[key] for ln in site["lines"] if ln[1] == p["id"] and ln[key]]
            c = "PA" if role == "bat" else "outs"
            assert sum(v[site[role + "_cols"].index(c)] for v in mine) == p["w"].get(role, {}).get(c, 0)


def test_inside_is_the_batters_inside(tmp_path, monkeypatch):
    """Savant's zone 1 is high and on the catcher's left: inside for a right-handed batter only."""
    head = ("batter,events,description,pitch_type,zone,stand,p_throws,season\n")
    (tmp_path / "x_statcast.csv").write_text(head + "1,single,hit_into_play,FF,1,R,R,2025\n1,single,hit_into_play,FF,1,L,R,2025\n"
                                             "1,field_out,hit_into_play,FF,14,R,R,2025\n")
    monkeypatch.setattr(B, "DATA", tmp_path)
    d = B.load("x", "bat")
    assert list(d["cell"][:2]) == [0, 2] and d["cell"].isna()[2] and list(d["out"]) == [False, False, True]


def test_unknown_result_stops(tmp_path, monkeypatch):
    (tmp_path / "x_statcast.csv").write_text("batter,events,description,pitch_type,zone,stand,p_throws,season\n1,new_thing,x,FF,1,R,R,2025\n")
    monkeypatch.setattr(B, "DATA", tmp_path)
    with pytest.raises(SystemExit):
        B.load("x", "bat")


def test_points_need_clear_difference(pages, site):
    for d in pages.values():
        for role in ("bat", "pit"):
            for o in d.get(role, {}).get("all", {}).get("points", []):
                assert abs(o["z"]) >= 2.5
                if o["k"] == "cell":
                    assert o["ab"] >= 30 and o["good"] == ((o["h"] / o["ab"] > o["avg"]) == (role == "bat"))
                if o["k"] == "miss":
                    assert o["n"] >= 40 and o["good"] == ((o["v"] > o["avg"]) == (role == "pit"))
                if o["k"] == "slg":
                    assert o["n"] >= 40 and o["good"] == ((o["v"] > o["avg"]) == (role == "bat"))
                if o["k"] == "side":
                    s = d[role]["all"]["side"]
                    weak, rest = s[o["s"]]["val"], s["R" if o["s"] == "L" else "L"]["val"]
                    assert (weak < rest) if role == "bat" else (weak > rest)


def test_old_addresses(out, site):
    for slug, code in B.TEAMS.items():
        assert f"url=./#team/{code}" in (out / f"{slug}-batters.html").read_text() and code in site["teams"]
    pk = re.search(r"#game/(\d+)", (out / "qf-jpn-ven.html").read_text())[1]
    g = next(g for g in site["games"] if str(g["pk"]) == pk)
    assert {g["away"], g["home"]} == {"JPN", "VEN"} and g["round"] == "qf"


def test_front(out):
    subprocess.run(["node", str(ROOT / "tests" / "site_front_check.js"), str(out)], check=True)


def test_play(out):
    subprocess.run(["node", str(ROOT / "tests" / "site_play_check.js"), str(out)], check=True)


def test_ballparks():
    subprocess.run(["node", str(ROOT / "tests" / "site_park_check.js")], check=True)


def test_runners_who_stay_at_the_third_out():
    """The API does not list them; they are carried on from the plays before (fetch_wbc_plays.py)."""
    import fetch_wbc_plays as F
    man = lambda i: {"id": i}
    move = lambda i, at, a, b, out=None: {"details": {"runner": man(i), "playIndex": at}, "movement": {"originBase": a, "end": b, "outBase": out, "isOut": bool(out)}}
    play = lambda n, runs, ev=(), **post: {"playEvents": [*ev, {"index": n, "details": {}}], "runners": runs, "matchup": post}
    on = {}
    F.runners(play(0, [move(1, 0, None, "1B")], postOnFirst=man(1)), on)
    # a steal, then a pinch runner, then a strikeout
    swap = {"index": 2, "details": {}, "isSubstitution": True, "position": {"abbreviation": "PR"}, "player": man(5), "replacedPlayer": man(1)}
    assert F.runners(play(3, [move(1, 1, "1B", "2B"), move(2, 3, None, None, "1B")], [swap], postOnSecond=man(5)), on) == [[5, 2, 2, 0], [2, 0, 0, 1]]
    assert F.runners(play(0, [move(3, 0, None, None, "1B")]), on) == [[5, 2, 2, 0], [3, 0, 0, 1]]
    # in the published data: the bases are never emptier than the plate appearance before left them, except by a play in between
    games = json.loads((ROOT / "data/wbc2026_plays.json").read_text(encoding="utf-8"))["games"]
    third = [q for v in games.values() for q in v if q["o"] + sum(e[2] == 0 for e in q["r"]) == 3]
    assert sum(any(0 < e[1] == e[2] for e in q["r"]) for q in third) > 350
