# CLAUDE.md — wbc-scouting

Working rules for Claude Code (cloud or local). This file is the source of truth for this project; the owner's local notes are not visible to cloud sessions.

## Session protocol (cloud)
This project is worked on in Claude Code cloud. The owner starts a session with just 「続き」/「つづきから」, in the environment 「クラウド許可1」 (full network access).
1. Read this file first, then continue from the first unfinished item in **Next tasks**. If there is none, say so plainly; do not invent work.
2. Before ending, record what you did and what comes next **in this file** (update "Next tasks" and add a dated line to "Progress log"). This file is the only memory that survives between cloud sessions.
3. Cloud can push only its session branch: open a PR to `master` and merge it yourself (own repo) so the next session sees the update. Report the merged commit. No `gh` CLI in cloud — use the GitHub MCP tools. `workflow_dispatch` returns 403 from cloud, so the fetch/generate workflows (dispatch-only) cannot be started from cloud; `app-smoke.yml` runs by itself on every PR and push to `master`.
4. Write replies to the owner in Japanese (です/ます). Do not claim anything you did not run in this session, and say where every number was measured (cloud / GitHub Actions run id). The Raspberry Pi and the owner's PC are not reachable from cloud.
5. **The public site is static GitHub Pages** (rebuilt 2026-12-22): https://yasumorishima.github.io/wbc-scouting/ . A merge that touches `site/**`, `site_build/**`, `data/**`, `players*.py`, `scripts/index_data.json` or `tests/**` runs `pages.yml`: tests against the official totals, build, a browser check of every page, player and game, then publish. Read that run, then run `NODE_PATH=$(npm root -g) node tests/site_browser_check.js` (default = the live URL) before saying a change works. Nothing to reboot.
6. **No Streamlit Community Cloud apps remain (2026-12-04).** All of the owner's public Streamlit apps moved to GitHub Pages (owner: 「全部 Pages、Streamlit 廃止」): the WBC apps here, mlb-win-probability, npb-prediction, baseball-mlops, mlb-bat-tracking-dashboard. The keepalive workflow, `scripts/keepalive.py` and `streamlit_apps.txt` were removed. Do not add a Streamlit deployment or a keepalive back.

## Progress log
- 2026-03 (WBC 2026): batter/pitcher dashboards per country deployed; quarterfinal app `app_qf_jpn_ven.py`.
- Entries 2026-06-11 to 2026-12-04 are in `docs/claude-md-history.md`「2026-12-17 に移動」. What still applies from them:
  - README images: `NODE_PATH=$(npm root -g) node docs/readme_shots.js <dir> [url]` (first page and the 3D play, frame by frame) then `python docs/readme_gif.py <dir>`.
- 2026-12-07 (cloud, owner: 「github側のタイミングでエラーでした、って、イシュー立つなら、なら放置でいいや」→「はい」): failures now report themselves. `.github/scripts/ci_report.py` (the same file in mlb-bat-tracking-dashboard, baseball-mlops, mlb-win-probability, npb-prediction, wbc-scouting, mlb-data-pipeline; change all copies together) runs as the last job `report` of `pages.yml` on the default branch: on a failure it reads the failed jobs' logs and opens one issue per workflow, `[自動] <workflow>: 放置でよい / 再実行だけ必要 / 対応が必要（kind）`; a later successful run closes it. Temporary = GitHub-side errors in the runner's own error lines, or network errors within 60 lines before the first error; a failed test, an unknown error, a missing log, or a temporary-looking failure while the issue is still open = 対応が必要. The script exits 0 on any error of its own. `deploy-pages` is tried a second time after 90 s (`continue-on-error` on the first try; two failures still fail the job). `app-smoke.yml` runs the script's tests. Checked in cloud: dry-run on 7 real failed runs gave the known causes (bat-tracking 47908349950 = GitHub temporary; mlb-data-pipeline 47789254308 and 40275703412 = unknown → 対応が必要; 42581472508 = network; npb-prediction 46983056529 = tests; wbc-scouting 41562415321, 41425402106 = unknown); `scripts/ci_report_test.py` 11 tests, 13 planted defects caught; end to end on bat-tracking from cloud: issue #10 opened for run 47908349950 and closed by the script with run 47930273897. Not seen yet: the `report` job and the deploy retry on a real failure on a runner. **When an `[自動]` issue says 放置でよい, nothing is needed; otherwise read the run.**
- 2026-12-17 (cloud): `.github/scripts/ci_report.py` (all 6 copies) fixed after its first real failure (mlb-data-pipeline dbt Marts run `49321042142`, issue #66 there): newer `gh` refuses to print a log with colour codes, so the log was unread and the issue said "unknown". Now it retries with `--allow-escape-sequences`, strips colour codes, calls a dbt `FAIL n` line a test failure and quotes the failing test; 2 tests added (13 pass), 5 planted defects caught.
- 2026-12-22 (cloud, owner: 「はい、その順番で進めて　中途半端な完成度だめです、それぞれ」, then 「はい」 to replacing the 37 pages): new site (`site/`, `site_build/`): tournament result → team → player / game, with each player's tournament line next to the MLB data from before it. **Wrong numbers fixed:** the Statcast files held spring training and postseason pitches (25,884 of 562,137 rows, 213 of 231 players; Ohtani 2025: 62 home runs, official 55) → refetched with regular season only (`hfGT=R|`); hits, home runs, strikeouts and hit by pitch now equal the official totals for everyone, walks differ by one for 4 pitchers (replaced during a plate appearance). README's old country / player tables came from the mixed data and were removed. `scouting_lib.batting_stats` divided on-base percentage by all PA (now without sacrifice bunts and interference). OPS = rounded OBP + rounded SLG, as the official one (202 of 202 player-seasons). Tournament data: all 3,492 plate appearances equal the box scores. Blake Townsend is left out of the MLB data (Savant labels a 2024 prospects' game as regular season). Old addresses lead to the new pages. The pre-rendering scripts were kept in `scripts/old_pages/` (removed 2026-12-24). The four country fetch scripts now call `fetch_data_generic.py`. Checks in cloud: pytest, 8 planted defects caught (one after sharpening a test), 193 browser checks with 664 players and games opened, all apps run on the new data.
- 2026-12-22 (cloud, owner: 「全然魅力的でないし、使いづらい」「3Dと融合したほうがいい、視覚的にないと何だか分かりづらい」「一般ユーザーを意識してない、素人にも優しくしてほしい」): site rebuilt around a 3D replay of all 3,492 plate appearances (three.js, self-hosted). First page: the title-winning hit, ten plays to watch, flags; game page: player with scoreboard, names and plain captions, list of plays; player page: all pitches / batted balls in 3D. Tables, OPS and ERA are behind 「くわしく」. New data `data/wbc2026_plays.json` (13,596 pitches, every path checked against the measured point at the plate). `tests/site_play_check.js` checks motion and words of every plate appearance; it found on the way: runners still running when a play ended, three balls that could not reach the recorded distance, and the no-WebGL fallback crashing on a click. 8 planted defects caught (2 after sharpening the test).
- 2026-12-23 (cloud): **wrong picture fixed:** at the third out the MLB Stats API does not list the runners who stay, so 397 of 3,492 plate appearances were played without them (caption 「走者なし」). `fetch_wbc_plays.py` now carries the runners from play to play and stops unless the runners left on base equal the official number of all 810 half innings. **`site/play.js`, `story.js`, `scene.js`, `replay.js`, `vendor/` are shared with mlb-win-probability: change both copies together** (synced today: runners caught by the catcher's throw, plays that end with a runner's out).
- 2026-12-23 (cloud, owner: 「ライトモード、ダークモードほしいよね」): light and dark mode. `site/theme.js` starts with the device's setting; the button at the top right switches, and the choice is kept for all five sites (same address, `localStorage` `site_theme`). The 3D ballpark is a day game on light, a night game on dark; labels on the picture are the same in both. **`site/theme.js` and `tests/site_theme_check.js` are the same files in npb-prediction, baseball-mlops, mlb-bat-tracking-dashboard, mlb-win-probability, wbc-scouting: change all copies together.** A new colour goes into `style.css` as a variable in both sets, never as a fixed value. The pictures of the plays exist twice (`site/shots/`, `site/shots/day/`; `docs/scene_shots.js <url> [day]`); `scene.js` synced with mlb-win-probability. Check: `NODE_PATH=$(npm root -g) node tests/site_theme_check.js [url|local]` (contrast of every text on every page in both modes at 1280 and 390 px, button, saved choice, sky); 5 planted defects caught (in npb-prediction's copy).
- 2026-12-23 (cloud): a job stopped by its time limit counts as "cancelled" on GitHub, and `ci_report.py` said nothing about it (seen on wbc-scouting Pages run `51242865123`: the runner's font download ran at 26 kB/s, 14 min, limit 20 min; the site stayed on the old version). All 6 copies now read the job's annotations (`checks: read` in the `report` job) and open 対応が必要（時間切れ）; a run stopped by hand stays silent. 3 tests added (16 pass), 4 planted defects caught; dry run on that real run gives the right title. `pages.yml` installs Chromium without `--with-deps` (no font download).
- 2026-12-23 (cloud, owner: 「各球場をちゃんと再現すべきでは？」「見た目も」「各これみたいに野球の各アプリ、球場、街並み、3Dちゃんと再現したいね」): the replays take place in the real ballparks of the tournament (4 files in `site/parks/`), roof as in the game, town around. **`site/park.js`, `parks.js`, `play.js` are the same files in mlb-win-probability, wbc-scouting, npb-prediction, baseball-mlops, mlb-bat-tracking-dashboard (source: mlb-win-probability); the MLB `site/parks/*.json` are copies of mlb-win-probability's, made there by `parks_build/`; `site/backdrop.js` is the same in the last three. Change all copies together.** Seats, colours, roofs, boards and landmarks (`parks_build/looks.py`) are drawn by hand after the real ones, heights of many buildings are estimates; the site says so. No photos, ads or logos. Checks: `tests/site_park_check.js`, `tests/site_browser_check.js` (every venue shows its own ballpark), `tests/test_site_data.py`.
- 2026-12-24 (cloud, owner: 「ちゃんと根拠が分かるように、素人が見てもわかるように、見やすく、ビジュアルで見やすくすること / 全アプリともにいえること」): game page: "how was this game decided?" (the half inning in which the winner took the lead for good, runs as balls, who drove them in; `L.decided`), team page: runs scored and allowed as balls, at-bats and outs of the players as balls; player page: strong and weak points as bars against the average with the counts. One Opus look by an agent that did not make the pages (15 findings over the five sites, all checked against code and data, all fixed). Checks: `tests/site_why_check.js` (449, every game and team), pytest 12.
- 2026-12-24 (cloud, owner: 「それは対応してください」): the last Dependabot alert (moderate; the API answers 403 to cloud, matched through OSV): pillow 13.0.0, GHSA-rr9w-vmjp-9cg9, a crash in `ImageMath` (reproduced in cloud), no fixed release yet. No repository uses `ImageMath`; the only pin was in the unused `scripts/old_pages/requirements-pages.txt`. Removing the pin was not enough (GitHub also counts what matplotlib and streamlit bring along), so the unused folder was deleted with the owner's OK (「はい、削除して」); it is in the git history up to `3d4f990`.

## What this is
WBC 2026 in 3D as a static site for people who do not follow baseball; the tournament-time Streamlit apps stay for local use.
- `site/`: `index.html`, `app.js` (pages, state in the address), `logic.js` (numbers and orders, no DOM), `charts.js`, `text.js` (JA / EN, pitch and event names), `style.css`. 3D: `play.js` (motion, no DOM: pitch, ball, runners, throws), `story.js` (what happened, in plain words), `scene.js` (ballpark, people, cameras), `replay.js` (player: scoreboard, captions, buttons; a figure instead when WebGL is missing). `vendor/` three.js r170, `flags/` flag-icons 7.2.3 (both MIT; Chinese Taipei has a neutral badge). `shots/`: pictures of the ten plays, drawn by `docs/scene_shots.js <url>`; the list is `site_build/scenes.json` (the test checks that each title is true).
- **Keep it plain:** the first thing on a page is a picture or a play, then a sentence; numbers and jargon go behind 「くわしく」 with an explanation. Say what is measured and what is drawn (`d3how` in `text.js`). Japanese first; the language is remembered in the browser.
- `site_build/build.py` (`python -m site_build.build --out <dir>`, ~10 s): `data/site.json`, `data/p/<id>.json` for each player with MLB data, redirect pages for the old addresses. `names_ja.json`: Japanese names. Strong / weak points: difference from the average of the players here of 2.5 standard errors or more, with minimum counts (constants at the top of the file).
- `data/wbc2026_plays.json`: `fetch_wbc_plays.py` (stops if it differs from `wbc2026_results.json`); the build writes `data/g/<pk>.json`.
- Data: `data/*_statcast.csv` (`fetch_data_generic.py`, 2024–2025 regular season), `data/wbc2026_results.json` (`fetch_wbc_results.py`), `data/mlb_official.json` (`fetch_mlb_official.py`), `data/wbc2026_rosters.csv`. After a refetch of the Statcast files, run `fetch_mlb_official.py` too: the tests compare the two.
- `scouting_lib.py` + `app_*.py`: the Streamlit apps. `app_dr.py` / `app_dr_pitchers.py` are the templates; `scripts/generate_apps.py` writes the others; `players_<country>_*.py` come from `scripts/gen_player_files.py`. `app.py` / `app_pitchers.py` are the older Venezuela apps.
- `scripts/index_data.json`: teams and pools (read by the build).

## Non-negotiable discipline
0. **Fix what you notice (owner, 2026-12-03: 「全部気づいたら直すべき」).** A defect found while doing something else is fixed in the same session (by PR, with a check), not only written down.
1. (Retired 2026-12-04: the keepalive and `streamlit_apps.txt` are gone; see protocol 6.)
2. **Health 200 ≠ the app works.** The health endpoint (`<app>/~/+/_stcore/health`: 200 up, 503 "application is down", 404 not deployed, 400 asleep — measured from cloud 2026-11-01 on wbc-japan-batters) says only that the server is up; an app that crashes while running its script still answers 200. In-script crashes are caught only by the AppTest smoke test.
3. **AppTest one app per process.** Apps share module names and caches; running them all in one process gives false failures (e.g. a spurious `KeyError`). Use `scripts/apptest_all.py`, which already does this.
4. Every app must survive a missing or empty CSV (show a notice and `st.stop()`), and every `.style.format` needs `na_rep` — these were the two live crashes on 2026-10-08.
5. Do not commit secrets. `.env` is git-ignored.
6. **The tests in `pages.yml` are never loosened to publish.** A difference from the official totals is explained first (which player, which game).
7. The tournament is a few games per player: the site never reads ability from it.

## Next tasks (in order)
- None open: the tournament is over, maintenance only. (Kaggle `yasunorim/wbc-2026-scouting` was republished from this data on 2026-12-22, `kaggle-datasets` PR #65; it reads `data/` here and `data/mlb_official.json`.)

## How to run (cloud)
```bash
pip install -r requirements.txt
python scripts/apptest_all.py      # expects "39 OK, 0 NG" (4 processes)
```
- Single app locally: `streamlit run app_japan.py` (use AppTest; cloud has Playwright Chromium, which can also open the live apps).
- Site: `pip install -r site_build/requirements.txt pytest && python -m pytest -q tests`, build into the session temp folder (below), `cp site/* <dir>/`, serve it, then `node tests/site_browser_check.js http://localhost:<port>/`.
- The fetch and player-file workflows are dispatch-only, so cloud cannot start them; the scripts run in cloud (`python fetch_data_generic.py --country japan [--pitchers] [--year 2025]`) and commits go through a PR.

## Data access
Baseball Savant (`baseballsavant.mlb.com`), `statsapi.mlb.com`, PyPI for packages. The apps themselves read only the committed CSVs in `data/`.

## Credits (keep in README)
Baseball Savant Statcast data; MLB Stats API (MLB Advanced Media, L.P.); WBC 2026 rosters (`data/wbc2026_rosters.csv`); MLB stadium coordinates (`data/mlbstadiums_wbc.csv`); three.js and flag-icons (MIT).

## 一時ファイルの置き方（2026-12-20）

- 一時ファイル（確認用スクリプト・画面写真・ログ・PR の本文の下書き）はリポジトリに置かず、セッションの一時フォルダ（クラウドは scratchpad、ローカルは決めた作業用フォルダ）に置く。
- 一時フォルダの直下にはファイルを置かない。`tasks/<作業名>/` を作り、その中だけに置く。何度も使う道具は `bin/`、終わった作業は `archive/` に移す。
- 一時フォルダの `README.md` にこの決まりを書いておき、作業の前に読む。

## 確認の量とレビュー（2026-12-23）

- このリポジトリに別の決まりがあるときは、そちらを優先する。
- 変えた所のテストを 1 回、最後に全体を 1 回。通ったテストの走らせ直しや、頼まれていない新旧の速度比較はしない。再現しにくいバグ、DB の移行、本番・認証が絡む変更、研究の測定は、必要なだけ確かめる。
- レビュー（サブエージェント・ほかのセッション・CodeRabbit）の意見は、実コード・実データで確かめてから採るか決める。反対されただけで止まらない。
- 人に見せる図・ページ・動画は、作っていないサブエージェントに厳しく見てもらって直す（最大 2 回）。渡すときに、弱い所と確かめられなかった所を書く。

## 頼み方と確かめ方（2026-12-24）

- このリポジトリに別の決まりがあるときは、そちらを優先する。凍結した研究のコードや事前登録の手順は変えない。
- サブエージェントや定期実行に頼むときは、結果・範囲・根拠にするデータ・終わりの条件を書く。細かい手順は、外すと壊れるものだけ書く。
- 画面やアプリを変えたら、テストだけで済ませず、実際に動かして結果を見る。起動や確認に手間がかかるなら、動かして確かめた手順・操作の流れ・合格の条件・証拠の出し方を `.claude/skills/verify/SKILL.md` に残す（鍵や個人情報は書かない）。
- 速さや大きさを直すときは、先に数値の目標を決め、測って直すのを繰り返す。
- 判断を誤ったら、何を知っていれば正しくできたかを考え、このリポジトリの文書に足す。
