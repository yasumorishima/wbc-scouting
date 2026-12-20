# CLAUDE.md — wbc-scouting

Working rules for Claude Code (cloud or local). This file is the source of truth for this project; the owner's local notes are not visible to cloud sessions.

## Session protocol (cloud)
This project is worked on in Claude Code cloud. The owner starts a session with just 「続き」/「つづきから」, in the environment 「クラウド許可1」 (full network access).
1. Read this file first, then continue from the first unfinished item in **Next tasks**. If there is none, say so plainly; do not invent work.
2. Before ending, record what you did and what comes next **in this file** (update "Next tasks" and add a dated line to "Progress log"). This file is the only memory that survives between cloud sessions.
3. Cloud can push only its session branch: open a PR to `master` and merge it yourself (own repo) so the next session sees the update. Report the merged commit. No `gh` CLI in cloud — use the GitHub MCP tools. `workflow_dispatch` returns 403 from cloud, so the fetch/generate workflows (dispatch-only) cannot be started from cloud; `app-smoke.yml` runs by itself on every PR and push to `master`.
4. Write replies to the owner in Japanese (です/ます). Do not claim anything you did not run in this session, and say where every number was measured (cloud / GitHub Actions run id). The Raspberry Pi and the owner's PC are not reachable from cloud.
5. **The 37 WBC apps are pre-rendered static pages on GitHub Pages** (every state a visitor can choose is built in advance from the unchanged Streamlit app, so a page opens at once; no server, nothing sleeps): https://yasumorishima.github.io/wbc-scouting/ . A merge that touches an app, a module, `data/**` or the Pages scripts redeploys them by itself (`pages.yml`, also after the data workflows finish), and its `check` job opens every page and every state and fails on any difference — read its result (`pages-check` branch: `summary.md`, `result.json`, screenshots) before saying a change works. There is nothing to reboot for the pages.
6. **No Streamlit Community Cloud apps remain (2026-12-04).** All of the owner's public Streamlit apps moved to GitHub Pages (owner: 「全部 Pages、Streamlit 廃止」): the 37 WBC apps here, mlb-win-probability, npb-prediction, baseball-mlops, mlb-bat-tracking-dashboard. The keepalive workflow, `scripts/keepalive.py` and `streamlit_apps.txt` were removed. Do not add a Streamlit deployment or a keepalive back.

## Progress log
- 2026-03 (WBC 2026): batter/pitcher dashboards per country deployed; quarterfinal app `app_qf_jpn_ven.py`.
- Entries 2026-06-11 to 2026-12-04 are in `docs/claude-md-history.md`「2026-12-17 に移動」. What still applies from them:
  - `scripts/pages_check.py` asks again on GitHub Pages refusals: a page is opened again on 429/5xx or a failed load, and refused figure files are asked again in rounds, the pause doubling up to 4 min, until none is refused or the 30-min limit is reached. A 404 is final and a file still refused at the limit still fails. `scripts/pages_check_test.py` tests this in the verify job.
  - README images `docs/images/site_tour.gif` / `site_index.png` — regenerate: `NODE_PATH=$(npm root -g) node docs/readme_shots.js <dir>` (Playwright screenshots of the public pages) then `python docs/readme_gif.py <dir>`. `docs/**` and `README.md` are not in `pages.yml`'s paths, so the merge does not rebuild the pages.
  - Brazil is absent from the Pages index on purpose (`build_pages.py`: listed only with data).
- 2026-12-07 (cloud, owner: 「github側のタイミングでエラーでした、って、イシュー立つなら、なら放置でいいや」→「はい」): failures now report themselves. `.github/scripts/ci_report.py` (the same file in mlb-bat-tracking-dashboard, baseball-mlops, mlb-win-probability, npb-prediction, wbc-scouting, mlb-data-pipeline; change all copies together) runs as the last job `report` of `pages.yml` on the default branch: on a failure it reads the failed jobs' logs and opens one issue per workflow, `[自動] <workflow>: 放置でよい / 再実行だけ必要 / 対応が必要（kind）`; a later successful run closes it. Temporary = GitHub-side errors in the runner's own error lines, or network errors within 60 lines before the first error; a failed test, an unknown error, a missing log, or a temporary-looking failure while the issue is still open = 対応が必要. The script exits 0 on any error of its own. `deploy-pages` is tried a second time after 90 s (`continue-on-error` on the first try; two failures still fail the job). `app-smoke.yml` runs the script's tests. Checked in cloud: dry-run on 7 real failed runs gave the known causes (bat-tracking 47908349950 = GitHub temporary; mlb-data-pipeline 47789254308 and 40275703412 = unknown → 対応が必要; 42581472508 = network; npb-prediction 46983056529 = tests; wbc-scouting 41562415321, 41425402106 = unknown); `scripts/ci_report_test.py` 11 tests, 13 planted defects caught; end to end on bat-tracking from cloud: issue #10 opened for run 47908349950 and closed by the script with run 47930273897. Not seen yet: the `report` job and the deploy retry on a real failure on a runner. **When an `[自動]` issue says 放置でよい, nothing is needed; otherwise read the run.**
- 2026-12-17 (cloud): `.github/scripts/ci_report.py` (all 6 copies) fixed after its first real failure (mlb-data-pipeline dbt Marts run `49321042142`, issue #66 there): newer `gh` refuses to print a log with colour codes, so the log was unread and the issue said "unknown". Now it retries with `--allow-escape-sequences`, strips colour codes, calls a dbt `FAIL n` line a test failure and quotes the failing test; 2 tests added (13 pass), 5 planted defects caught.

## Cloud reachability (measured 2026-11-01, cloud session)
| Check (curl --max-time 60 unless noted) | Result | Proof |
|---|---|---|
| `https://mlb-wp-engine.streamlit.app/~/+/_stcore/health` | 200, 0.49 s | body `ok` |
| `https://yasumorishima-mlb-bat-tracking.streamlit.app/~/+/_stcore/health` | 200, 0.25 s | body `ok` |
| `https://wbc-japan-batters.streamlit.app/~/+/_stcore/health` | **400** (3 tries, also with cookies) | empty body; Playwright page text: "This app has gone to sleep due to inactivity" |
| Health of all 41 URLs in `streamlit_apps.txt` | 40 × 200, 1 × 400 | 400 = wbc-japan-batters (asleep) |
| Main page with curl (`-L`, cookie jar) | 303 → `share.streamlit.io/-/auth/app` → 200 | 9,782 B shell identical to share.streamlit.io (JS loader, not app content) |
| Main page with Playwright Chromium (25 s wait) | 200, app renders | mlb-wp-engine: "MLB Win Probability Engine", modes "WP Calculator / Replay Mode / Bench"; bat-tracking: "Bat Tracking Powered by savant-extras … Load Data"; wbc-japan-pitchers: "日本 投手スカウティングレポート WBC 2026" |
| `https://share.streamlit.io` | 200, 0.22 s | 9,782 B (no login attempted) |

A curl 200 on the main page proves nothing (it is the platform shell); use health + Playwright.

## What this is
WBC 2026 scouting dashboards: one Streamlit app per country and role (batters / pitchers), built on MLB Statcast data for each roster's players (players without MLB Statcast data are not shown), plus one quarterfinal matchup app. Served as static pages on GitHub Pages since 2026-11-01 (stlite at first, pre-rendered since 2026-11-02; the tournament-time Streamlit Cloud deployments were deleted on 2026-12-04). Until 2026-12-04 the repo also hosted a keepalive for the owner's other Streamlit apps; it was removed when the last of them moved to Pages.
- The Pages site (see protocol 5):
  - `scripts/st_record.py`: a recording stand-in for `streamlit`.
  - `scripts/prerender.py`: runs each app once per state and writes HTML and AVIF figures. Sidebar states are pages; main-area states are `<template>` segments swapped by `scripts/prerender_page.js`.
  - `scripts/render_html.py`, `scripts/prerender_page.css`: the page markup and styles.
  - `scripts/prerender_check.py`: compares sampled states with the real Streamlit runtime (AppTest).
  - `scripts/build_pages.py`: the job list (`SHARDS`) and the index.
  - `scripts/pages_check.py`: the browser check.
  - `.github/workflows/pages.yml` runs them all; the pinned versions are in `scripts/requirements-pages.txt`.
- `scouting_lib.py` — shared analysis/plot/CSS functions used by the country apps.
- `app_dr.py` / `app_dr_pitchers.py` are the templates; `scripts/generate_apps.py` writes the other `app_<country>[_pitchers].py` from them.
- `players_<country>_{batters,pitchers}.py` — roster → MLBAM id (written by `scripts/gen_player_files.py` from `data/wbc2026_rosters.csv`).
- `data/<country>[_pitchers]_statcast.csv` — committed Statcast extracts (2024–2025), fetched by the GitHub Actions workflows below.
- `app.py` / `app_pitchers.py` — older Venezuela batter/pitcher apps (docstrings say Venezuela; they import `players.py`). Not pages (`build_pages.py` uses `app_venezuela*.py`).

## Non-negotiable discipline
0. **Fix what you notice (owner, 2026-12-03: 「全部気づいたら直すべき」).** A defect found while doing something else is fixed in the same session (by PR, with a check), not only written down.
1. (Retired 2026-12-04: the keepalive and `streamlit_apps.txt` are gone; see protocol 6.)
2. **Health 200 ≠ the app works.** The health endpoint (`<app>/~/+/_stcore/health`: 200 up, 503 "application is down", 404 not deployed, 400 asleep — measured from cloud 2026-11-01 on wbc-japan-batters) says only that the server is up; an app that crashes while running its script still answers 200. In-script crashes are caught only by the AppTest smoke test.
3. **AppTest one app per process.** Apps share module names and caches; running them all in one process gives false failures (e.g. a spurious `KeyError`). Use `scripts/apptest_all.py`, which already does this.
4. Every app must survive a missing or empty CSV (show a notice and `st.stop()`), and every `.style.format` needs `na_rep` — these were the two live crashes on 2026-10-08.
5. Do not commit secrets. `.env` is git-ignored.
6. **Pages gates are never loosened to pass.** Each of these stops the build or fails the check:
   - `build_pages.py` stops on an import the build does not install, an unexpected missing CSV, or a dashboard missing from the index.
   - `prerender.py` stops on any Streamlit call or argument the recorder does not know, and on a control option that leads to no built state (or to more than one).
   - `prerender_check.py` fails when a sampled state differs from the real Streamlit run in text, tables, figure count or widgets.
   - `pages.yml` stops above 950 MB.
   - `pages_check.py` fails a page when:
     - a state's figures or text differ from the build;
     - a control option shows no built state;
     - a hidden element is displayed;
     - the first screen is slower than 3 s;
     - Back or a fresh visit shows the wrong choices.

## Next tasks (in order)
- **No open task as of 2026-11-02.** The tournament is over; the repo is in maintenance. The pages need no keepalive.
- Known gaps (owner decides; not scheduled): the render check runs only after a deploy, not on a schedule. The pages load the Source Sans 3 font from Google Fonts (text shows at once in a fallback font if it is slow or down).

## How to run (cloud)
```bash
pip install -r requirements.txt
python scripts/apptest_all.py      # expects "39 OK, 0 NG" (GitHub Actions run 37776267370, 2026-10-08)
```
- Single app locally: `streamlit run app_japan.py` (use AppTest; cloud has Playwright Chromium, which can also open the live apps).
- Data refresh / player files are **GitHub Actions only and dispatch-only** (`fetch-statcast.yml`, `fetch-all-statcast.yml`, `gen-player-files.yml`), so cloud cannot start them; running the scripts in cloud is possible (`python fetch_data_generic.py --country japan [--pitchers] [--year 2025]`, `python scripts/gen_player_files.py --country japan`) and commits go through a PR.
- Adding an app: create `app_<x>.py`, push; `pages.yml` builds and checks its page (a new country must be added to `scripts/index_data.json`, or the build stops).
- Build one dashboard in cloud without deploying: `pip install -r scripts/requirements-pages.txt && python scripts/prerender.py _site app_japan.py --jobs 4` (japan-batters: 60 states, ~6 min on a Raspberry Pi 5 with 2 processes), then `python scripts/prerender_check.py _site --per-app 6`. The quarterfinal app has 728 states; build it only in GitHub Actions (8 shards).
- Whole-site dry run of a branch: dispatch `pages.yml` on that branch. A run on a branch never publishes, and neither does `publish=false` or a non-empty `only`. A full run takes about 80 min, most of it the 8 quarterfinal shards. Cloud cannot dispatch, so the owner or a local session starts it. A merge to `master` builds, checks and publishes by itself; nothing is published unless the `verify` job's browser check passes.

## Apps
Keepalive: none (removed 2026-12-04; every former Streamlit app is on GitHub Pages).
WBC pages (37, `https://yasumorishima.github.io/wbc-scouting/<slug>.html`; the same `<slug>` as the old `https://wbc-<slug>.streamlit.app/`):
- Pool A: pr-batters, pr-pitchers, cuba-batters, cuba-pitchers, can-batters, can-pitchers, pan-batters, pan-pitchers, col-batters, col-pitchers
- Pool B: usa-batters, usa-pitchers, mex-batters, mex-pitchers, ita-batters, ita-pitchers, gb-batters, gb-pitchers, bra-batters, bra-pitchers
- Pool C: japan-batters, japan-pitchers, kor-batters, kor-pitchers, twn-batters, aus-batters, aus-pitchers
- Pool D: dr-batters, dr-pitchers, venezuela-batters, venezuela-pitchers, ned-batters, ned-pitchers, isr-batters, isr-pitchers, nic-batters
- Quarterfinal: qf-jpn-ven

No pitcher app for twn / nic (too little pitcher Statcast data) and no app for Czechia (no MLB-organization players). Brazil has no CSV; its two pages show the no-data notice. The repo has 39 `app*.py` files = these 37 + `app.py` + `app_pitchers.py`.

## Data access
Baseball Savant Statcast via `pybaseball` (`baseballsavant.mlb.com`), PyPI for packages. The apps themselves read only the committed CSVs in `data/`.

## Credits (keep in README)
Baseball Savant Statcast data (via pybaseball); WBC 2026 rosters (`data/wbc2026_rosters.csv`); MLB stadium coordinates (`data/mlbstadiums_wbc.csv`).

## 一時ファイルの置き方（2026-12-20）

- 一時ファイル（確認用スクリプト・画面写真・ログ・PR の本文の下書き）はリポジトリに置かず、セッションの一時フォルダ（クラウドは scratchpad、ローカルは決めた作業用フォルダ）に置く。
- 一時フォルダの直下にはファイルを置かない。`tasks/<作業名>/` を作り、その中だけに置く。何度も使う道具は `bin/`、終わった作業は `archive/` に移す。
- 一時フォルダの `README.md` にこの決まりを書いておき、作業の前に読む。
