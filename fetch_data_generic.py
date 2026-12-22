"""Generic Statcast fetch script — works for any WBC country.

Usage:
    python fetch_data_generic.py --country japan
    python fetch_data_generic.py --country japan --pitchers
    python fetch_data_generic.py --country japan --pitchers --year 2024
"""

import argparse
import importlib
import io
import time
from concurrent.futures import ThreadPoolExecutor

import pandas as pd
import requests

KEEP_COLS_BATTER = [
    "batter", "player_name", "game_date", "pitch_type",
    "plate_x", "plate_z", "zone", "description", "events", "type",
    "hc_x", "hc_y", "hit_distance_sc", "launch_speed", "launch_angle",
    "bb_type", "estimated_ba_using_speedangle", "estimated_woba_using_speedangle",
    "p_throws", "stand", "balls", "strikes",
]

KEEP_COLS_PITCHER = [
    "pitcher", "player_name", "game_date", "pitch_type",
    "release_speed", "release_spin_rate", "pfx_x", "pfx_z",
    "plate_x", "plate_z", "zone", "description", "events", "type",
    "launch_speed", "launch_angle", "estimated_ba_using_speedangle",
    "estimated_woba_using_speedangle", "p_throws", "stand", "balls", "strikes",
    "bb_type", "release_extension", "spin_axis",
]

# Regular season only (hfGT=R|). pybaseball's statcast_batter / statcast_pitcher also return spring
# training and the postseason, so until 2026-12-22 the "2025" of Shohei Ohtani had 62 home runs (55).
# The range is wide on purpose: it keeps the opening series abroad (2024 Seoul, 2025 Tokyo).
SEASONS = {
    2024: ("2024-03-01", "2024-11-30"),
    2025: ("2025-03-01", "2025-11-30"),
}
URL = "https://baseballsavant.mlb.com/statcast_search/csv"
ROW_LIMIT = 25000   # Savant cuts a result off here
WORKERS = 4


def load_players(country: str, pitchers: bool):
    kind = "pitchers" if pitchers else "batters"
    module_name = f"players_{country}_{kind}"
    try:
        mod = importlib.import_module(module_name)
    except ModuleNotFoundError:
        raise SystemExit(f"ERROR: {module_name}.py not found. Run gen_player_files.py first.")

    # Find the list variable (e.g. JAPAN_BATTERS, MEX_PITCHERS, ...)
    for attr in dir(mod):
        val = getattr(mod, attr)
        if isinstance(val, list) and len(val) > 0 and isinstance(val[0], dict):
            if "mlbam_id" in val[0]:
                return [p for p in val if p["mlbam_id"] != 0]
    # No list found or all mlbam_id == 0 → return empty (will be skipped)
    return []


def fetch_one(player: dict, year: int, pitchers: bool) -> pd.DataFrame:
    """One player's regular-season pitches of one year. Any failure stops the run: a player who
    could not be fetched must not look like a player without data."""
    start, end = SEASONS[year]
    kind = "pitcher" if pitchers else "batter"
    params = {"all": "true", "hfGT": "R|", "player_type": kind, "game_date_gt": start,
              "game_date_lt": end, f"{kind}s_lookup[]": player["mlbam_id"], "type": "details"}
    for attempt in range(5):
        try:
            r = requests.get(URL, params=params, timeout=120)
            r.raise_for_status()
            text = r.content.decode("utf-8-sig")
            if not text.strip():
                return pd.DataFrame()
            df = pd.read_csv(io.StringIO(text), low_memory=False)
            if "game_type" not in df.columns:
                raise ValueError(f"not a Statcast table: {text[:80]!r}")
            break
        except (requests.RequestException, ValueError) as e:
            if attempt == 4:
                raise SystemExit(f"ERROR: {player['name']} {year}: {e}")
            time.sleep(5 * 2 ** attempt)
    if df.empty:
        return df
    if len(df) >= ROW_LIMIT:
        raise SystemExit(f"ERROR: {player['name']} {year}: {len(df)} rows, the result is cut off")
    if set(df["game_type"]) != {"R"} or set(df[kind]) != {player["mlbam_id"]}:
        raise SystemExit(f"ERROR: {player['name']} {year}: other games or players in the result")
    df = df[KEEP_COLS_PITCHER if pitchers else KEEP_COLS_BATTER].copy()
    df["season"] = year
    return df


def fetch(players: list, years: list, pitchers: bool):
    jobs = [(p, y) for y in years for p in players]
    with ThreadPoolExecutor(WORKERS) as pool:
        frames = list(pool.map(lambda j: fetch_one(*j, pitchers), jobs))
    for (p, y), f in zip(jobs, frames):
        print(f"{p['name']} ({y}): {len(f)} rows")
    frames = [f for f in frames if len(f)]
    return pd.concat(frames, ignore_index=True) if frames else None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--country", required=True, help="Country code (e.g. japan, mex, kor)")
    parser.add_argument("--pitchers", action="store_true")
    parser.add_argument("--year", type=int, choices=[2024, 2025], default=None)
    args = parser.parse_args()

    years = [args.year] if args.year else [2024, 2025]
    players = load_players(args.country, args.pitchers)

    kind = "pitchers" if args.pitchers else "batters"
    out_path = f"data/{args.country}_{'pitchers_' if args.pitchers else ''}statcast.csv"

    print(f"Fetching {len(players)} {kind} for {args.country}, seasons {years}")
    if not players:
        print("No players with valid mlbam_id — skipping.")
        return

    df = fetch(players, years, args.pitchers)

    if df is None or len(df) == 0:
        print("No data fetched — skipping.")
        return

    df.to_csv(out_path, index=False)
    print(f"\nSaved {len(df)} rows → {out_path}")
    print(f"Memory: {df.memory_usage(deep=True).sum() / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
