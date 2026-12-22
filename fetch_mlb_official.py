"""Official MLB regular-season totals 2024 / 2025 of the players here, and the league averages,
from the MLB Stats API (keyless) -> data/mlb_official.json.

Used for the lines the site prints (ERA and innings cannot be counted from pitches) and, in
tests/test_site_data.py, to check the Statcast files: home runs, hits, walks and strikeouts counted
from the pitches must equal the official ones.

usage: python fetch_mlb_official.py
"""
import importlib
import json
from pathlib import Path

import requests

ROOT = Path(__file__).parent
API = "https://statsapi.mlb.com/api/v1"
HIT = {"G": "gamesPlayed", "PA": "plateAppearances", "AB": "atBats", "H": "hits", "2B": "doubles", "3B": "triples",
       "HR": "homeRuns", "RBI": "rbi", "BB": "baseOnBalls", "HBP": "hitByPitch", "K": "strikeOuts", "SF": "sacFlies",
       "SB": "stolenBases"}
PIT = {"G": "gamesPlayed", "GS": "gamesStarted", "outs": "outs", "BF": "battersFaced", "H": "hits", "HR": "homeRuns",
       "ER": "earnedRuns", "BB": "baseOnBalls", "HBP": "hitBatsmen", "K": "strikeOuts", "SV": "saves"}


def get(path):
    r = requests.get(API + path, timeout=60)
    r.raise_for_status()
    return r.json()


def roster_ids():
    ids = {"hitting": set(), "pitching": set()}
    for f in sorted(ROOT.glob("players_*_*.py")):
        mod = importlib.import_module(f.stem)
        group = "pitching" if f.stem.endswith("_pitchers") else "hitting"
        for v in vars(mod).values():
            if isinstance(v, list) and v and isinstance(v[0], dict):
                ids[group] |= {p["mlbam_id"] for p in v if p["mlbam_id"]}
    return ids


def main():
    out = {"source": "MLB Stats API, regular season", "hitting": {}, "pitching": {}, "league": {}}
    ids = roster_ids()
    for group, cols in (("hitting", HIT), ("pitching", PIT)):
        for year in (2024, 2025):
            todo = sorted(ids[group])
            for k in range(0, len(todo), 100):
                people = get(f"/people?personIds={','.join(map(str, todo[k:k + 100]))}"
                             f"&hydrate=stats(group={group},type=season,season={year},gameType=R)")["people"]
                for p in people:
                    splits = [s for b in p.get("stats", []) for s in b["splits"]]
                    if len(splits) > 1:   # traded: the row without a team is the season's total
                        splits = [s for s in splits if "team" not in s]
                    if not splits:
                        continue
                    if len(splits) != 1:
                        raise SystemExit(f"{p['fullName']} {year}: {len(splits)} total rows")
                    out[group].setdefault(str(p["id"]), {})[str(year)] = {
                        c: splits[0]["stat"].get(n, 0) for c, n in cols.items()}
            teams = get(f"/teams/stats?sportIds=1&season={year}&group={group}&stats=season&gameType=R")
            rows = teams["stats"][0]["splits"]
            if len(rows) != 30:
                raise SystemExit(f"{group} {year}: {len(rows)} teams")
            out["league"].setdefault(group, {})[str(year)] = {
                c: sum(r["stat"].get(n, 0) for r in rows) for c, n in cols.items()}
    path = ROOT / "data" / "mlb_official.json"
    path.write_text(json.dumps(out, separators=(",", ":")) + "\n", encoding="utf-8")
    print({g: len(out[g]) for g in ("hitting", "pitching")}, out["league"], path.stat().st_size)


if __name__ == "__main__":
    main()
