"""WBC 2026 results from the MLB Stats API (keyless) -> data/wbc2026_results.json.

47 games: score by inning, every player's batting and pitching totals (box scores) and every plate
appearance. The tournament is over, so this runs once; run it again only to check the file.
It stops when a game is not final, or when the plate appearances do not add up to the box scores.

usage: python fetch_wbc_results.py
"""
import json
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import requests

API = "https://statsapi.mlb.com/api"
OUT = Path(__file__).parent / "data" / "wbc2026_results.json"
SERIES = {"Pool Play": "pool", "Quarterfinals": "qf", "Semifinals": "sf", "Finals": "final"}
BAT = {"PA": "plateAppearances", "AB": "atBats", "H": "hits", "2B": "doubles", "3B": "triples",
       "HR": "homeRuns", "R": "runs", "RBI": "rbi", "BB": "baseOnBalls", "HBP": "hitByPitch",
       "K": "strikeOuts", "SF": "sacFlies", "SB": "stolenBases"}
PIT = {"GS": "gamesStarted", "outs": "outs", "BF": "battersFaced", "H": "hits", "HR": "homeRuns", "R": "runs",
       "ER": "earnedRuns", "BB": "baseOnBalls", "HBP": "hitByPitch", "K": "strikeOuts",
       "NP": "numberOfPitches", "W": "wins", "L": "losses", "SV": "saves"}


def get(path):
    r = requests.get(API + path, timeout=60)
    r.raise_for_status()
    return r.json()


def main():
    sched = get("/v1/schedule?sportId=51&startDate=2026-03-01&endDate=2026-03-20&hydrate=venue")
    todo = [g for d in sched["dates"] for g in d["games"] if g["gameType"] in "FDLW"]
    if len(todo) != 47:
        raise SystemExit(f"{len(todo)} games, expected 47")
    with ThreadPoolExecutor(4) as pool:
        feeds = list(pool.map(lambda g: get(f"/v1.1/game/{g['gamePk']}/feed/live"), todo))
    games, players, pas, lines = [], {}, [], []
    for g, f in zip(todo, feeds):
        if f["gameData"]["status"]["abstractGameState"] != "Final":
            raise SystemExit(f"{g['gamePk']} is not final")
        ls, box = f["liveData"]["linescore"], f["liveData"]["boxscore"]["teams"]
        code = {s: f["gameData"]["teams"][s]["abbreviation"] for s in ("away", "home")}
        dec = f["liveData"].get("decisions", {})
        gi = len(games)
        games.append({
            "pk": g["gamePk"], "utc": g["gameDate"], "date": g["officialDate"],
            "round": SERIES[g["seriesDescription"].replace("World Baseball Classic ", "")],
            "pool": (g.get("description") or "")[-1:] if "Pool Play" in g["seriesDescription"] else "",
            "venue": g["venue"]["name"], "early": g["status"]["detailedState"] == "Completed Early",
            "away": code["away"], "home": code["home"],
            "score": [ls["teams"]["away"]["runs"], ls["teams"]["home"]["runs"]],
            "innings": [[i["away"].get("runs"), i["home"].get("runs")] for i in ls["innings"]],
            "dec": {k[0].upper(): v["id"] for k, v in dec.items()}})
        check = defaultdict(int)
        for side in ("away", "home"):
            for p in box[side]["players"].values():
                b, q = p["stats"]["batting"], p["stats"]["pitching"]
                if not b.get("gamesPlayed") and not q.get("gamesPlayed"):
                    continue
                i = p["person"]["id"]
                info = f["gameData"]["players"][f"ID{i}"]
                e = players.setdefault(i, {
                    "id": i, "name": info["fullName"], "team": code[side], "pos": info["primaryPosition"]["abbreviation"],
                    "bats": info["batSide"]["code"], "throws": info["pitchHand"]["code"]})
                if e["team"] != code[side]:
                    raise SystemExit(f"{info['fullName']} is on two teams")
                order = int(p.get("battingOrder") or 0)
                lines.append([gi, i, 0 if side == "away" else 1, order, p.get("position", {}).get("abbreviation", ""),
                              [b.get(n, 0) for n in BAT.values()] if b.get("gamesPlayed") else None,
                              [q.get(n, 0) for n in PIT.values()] if q.get("gamesPlayed") else None])
                check[i] += b.get("plateAppearances", 0)
        for play in f["liveData"]["plays"]["allPlays"]:
            r, m, a = play["result"], play["matchup"], play["about"]
            if r.get("type") != "atBat" or not a["isComplete"]:
                continue
            last = [e for e in play["playEvents"] if e.get("isPitch")]
            last = last[-1] if last else {}
            hit, det, pd = last.get("hitData", {}), last.get("details", {}), last.get("pitchData", {})
            # a runner put out ends the inning before the batter finishes: not a plate appearance
            if r["eventType"].startswith(("caught_stealing", "pickoff", "stolen_base", "other_out", "wild_pitch",
                                          "passed_ball", "runner", "game_advisory")):
                continue
            check[m["batter"]["id"]] -= 1
            pas.append([gi, a["inning"], 0 if a["isTopInning"] else 1, m["batter"]["id"], m["pitcher"]["id"],
                        r["eventType"], r.get("rbi", 0), (det.get("type") or {}).get("code"),
                        pd.get("startSpeed"), hit.get("launchSpeed"), hit.get("launchAngle"),
                        hit.get("totalDistance")])
        bad = {players[i]["name"]: n for i, n in check.items() if n}
        if bad:
            raise SystemExit(f"{g['gamePk']}: plate appearances differ from the box score: {bad}")
    ids = sorted(players)
    for k in range(0, len(ids), 100):
        for p in get("/v1/people?language=ja&personIds=" + ",".join(map(str, ids[k:k + 100])))["people"]:
            players[p["id"]]["ja"] = p["fullName"]
    out = {"source": "MLB Stats API", "games": games, "players": [players[i] for i in ids],
           "line_cols": ["game", "player", "home", "order", "pos", "bat", "pit"], "bat_cols": list(BAT),
           "pit_cols": list(PIT), "lines": lines,
           "pa_cols": ["game", "inning", "bottom", "batter", "pitcher", "event", "rbi", "pitch", "mph", "ev", "la", "ft"],
           "pas": pas}
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{len(games)} games, {len(players)} players, {len(pas)} plate appearances, {OUT.stat().st_size:,} B")


if __name__ == "__main__":
    main()
