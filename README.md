# WBC 2026 選手データと結果

## ひと目でわかる

**何が見られる？** 2026年3月のWBC（ワールド・ベースボール・クラシック、20チーム・47試合）の結果と、出場選手の「大会での成績」「大会前2年間のMLBでの成績」を、選手ごとに並べたサイトです。MLBの全球データ（Statcast）がある203人は、得意・苦手なコースや球種も見られます。

**開く:** **https://yasumorishima.github.io/wbc-scouting/** （登録・インストール不要、日本語 / 英語）

<p align="center"><img src="docs/images/site_tour.gif" alt="大会の結果、日本のページ、大谷翔平のページ、コース別の打率、日本対ベネズエラの試合と進む様子" width="640"></p>

- **大会**: 優勝までの勝ち上がり、日本の結果、目立った選手、1次ラウンドの順位
- **国**: 全試合と全選手の大会成績
- **選手**: 大会の成績と全打席、大会前のMLB成績、はっきり出ている強み・弱み、コース別・左右別・球種別・打球の方向
- **試合**: 得点につながった打席と両チームの成績

大会は1人あたり数試合なので、大会の数字から力の差は読めません。サイトでもそう書いています。

<p align="center"><img src="docs/images/site_index.png" alt="最初のページ。優勝国、日本の結果、選手の検索、決勝トーナメント" width="640"></p>

```mermaid
flowchart LR
  A[Baseball Savant<br>MLBの全球データ] --> C[集計]
  B[MLB Stats API<br>WBCの全打席・公式成績] --> C
  C --> D{公式の数字と<br>合うか検査}
  D -->|合う| E[GitHub Pagesで公開]
  D -->|合わない| F[公開しない]
```

## データと検査

| ファイル | 中身 | 作るスクリプト |
|---|---|---|
| `data/*_statcast.csv` | WBC登録選手の2024・2025年の全球（**レギュラーシーズンだけ**） | `fetch_data_generic.py` |
| `data/wbc2026_results.json` | 大会47試合のスコア、個人成績、全3,492打席 | `fetch_wbc_results.py` |
| `data/mlb_official.json` | 2024・2025年の公式成績とMLB平均 | `fetch_mlb_official.py` |
| `data/wbc2026_rosters.csv` | 発表された登録選手（MLB球団に所属する選手） | — |

公開の前に毎回、次を確かめます（`tests/`）。1つでも合わなければ公開されません。

- 全球データから数えた安打・本塁打・三振・死球が、全員、公式成績と同じ。四球などは投手4人だけ1つずれます（打席の途中で交代したときの数え方の違い）。
- 大会の打席数が、全選手・全試合で公式記録と同じ。各回の得点の合計がスコアと同じ。
- 全選手・全試合のページをブラウザで開き、表示の崩れやエラーがない。

「強い」「弱い」は、このサイトの選手の平均との差が、偶然では出にくい大きさ（標準誤差の2.5倍以上）のものだけです。

**2026-12-22の訂正:** それまでのデータには、オープン戦とポストシーズンの球が混ざっていました（例: 大谷の2025年が本塁打62本。公式は55本）。レギュラーシーズンだけに取り直し、以前ここに載せていた国別・選手別の集計表は外しました。

## 作り

```
site/          ページ（HTML / CSS / JavaScript。ライブラリなし）
site_build/    data/ からサイト用のデータを作る
tests/         公式成績との照合、画面の計算、ブラウザでの確認
```

手元で動かす:

```bash
pip install -r site_build/requirements.txt pytest
python -m site_build.build --out _site && cp -r site/. _site/
python -m http.server 8000 --directory _site
python -m pytest -q tests
```

`master` に入ると `pages.yml` が検査・組み立て・公開まで行います。以前の37ページのアドレス（`japan-batters.html` など）は、新しい国・試合のページへ移ります。

## 大会中に使っていたアプリ

2026年3月の大会中は、国ごとの打者・投手の Streamlit アプリ（`app_*.py`、共通部分は `scouting_lib.py`、準々決勝の日本対ベネズエラは `app_qf_jpn_ven.py`）を公開していました。球場を重ねた打球図や、カウント別の配球などがあります。公開は終わりましたが、手元では今も動きます（`pip install -r requirements.txt && streamlit run app_japan.py`）。全アプリが例外なく動くことは `app-smoke.yml` が確かめます。

<details>
<summary>当時の画面</summary>

![打球の方向](https://raw.githubusercontent.com/yasumorishima/zenn-content/master/images/wbc-batter-spray-chart.png)
![コース別](https://raw.githubusercontent.com/yasumorishima/zenn-content/master/images/wbc-batter-zone-heatmap.png)
![投球の位置](https://raw.githubusercontent.com/yasumorishima/zenn-content/master/images/wbc-pitcher-location.png)
![変化量](https://raw.githubusercontent.com/yasumorishima/zenn-content/master/images/wbc-pitcher-movement.png)

</details>

## データの出どころ

[Baseball Savant](https://baseballsavant.mlb.com/)、MLB Stats API（MLB Advanced Media, L.P.）。球場の座標は `data/mlbstadiums_wbc.csv`（アプリ用）。非公式のサイトです。

画像は `docs/readme_shots.js` と `docs/readme_gif.py` で、公開中のサイトから作り直せます。
