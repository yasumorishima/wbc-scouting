# WBC 2026 を3Dで見る

2026年3月のWBC（野球の世界一決定戦）、**全47試合・3,492打席を3Dで見られるサイト**です。

**開く: https://yasumorishima.github.io/wbc-scouting/** （登録・インストール不要、スマホ対応、日本語 / 英語・ライト／ダーク切り替え）

<p align="center"><img src="docs/images/replay.gif" alt="決勝の9回、勝ち越しの二塁打を3Dで再生したところ。投球、打球、走者がかえる様子に字幕がつく" width="640"></p>

## ひと目でわかる

- **開いてすぐ大会の流れが分かる**: 優勝国と日本の成績、優勝を決めた一打の3D、日本の全試合、決勝までのトーナメント表が最初のページに並びます
- **10の名場面**: 優勝を決めた一打、大谷翔平の満塁ホームラン、日本が逆転された場面などを、ひと押しで再生
- **野球を知らなくても分かる字幕**: 「9回表 ノーアウト 走者二塁。2対2の同点」「1点が入り、勝ち越し！」。用語の説明もその場に出ます
- **見る場所を選べる**: おまかせ、バッターの目、キャッチャーの目、真上。画面をなぞると向きが変わります
- **国の旗や選手から選べる**: 選手ごとに、大会で打った球・投げた球をまとめて3Dで表示
- **「なぜ勝った？」が絵で分かる**: 試合ごとに勝ち越した回と点を入れた選手、チームごとに得点と失点を玉で、選手ごとに得意・苦手を平均とくらべた棒で見せます
- **大会のヒーローとくわしい順位**: ホームラン・三振・OPS・防御率の上位を、最初のページから開けます
- くわしい数字（成績表、大会前2年間のMLBでの得意・苦手）は「くわしく見る」の中にあります

<p align="center"><img src="docs/images/site_index.png" alt="最初のページ。優勝国と日本の成績の見出し、再生ボタンのついた3Dの球場、日本の5試合、決勝までのトーナメント表" width="560"></p>

### 3Dのどこまでが本物か

| | 中身 |
|---|---|
| 記録のまま | 投球の通り道（球場のカメラが測った位置・速度・加速度）、打球の速さ・角度・飛距離・方向、走者の動いた塁、点数、フェンスの距離、ファウルゾーンの広さ |
| 計算 | 打球が飛んでいく途中の道。測った速さと角度で飛び、記録された距離に落ちるように空気の抵抗を合わせています |
| それらしく作ったもの | 地面を転がる打球、守備の動き、送球、走る速さ、人の形、客席・屋根・色・名物（それぞれの球場に似せて描いたもの。段数や細かい形は実物と違うことがあります） |

大会は1人あたり数試合なので、大会の数字から力の差は読めません。

```mermaid
flowchart LR
  A[Baseball Savant<br>MLBの全球データ] --> C[集計]
  B[MLB Stats API<br>WBCの全打席・公式成績] --> C
  C --> D{公式の数字と<br>合うか検査}
  D -->|合う| E[GitHub Pagesで公開<br>3Dは three.js で描画]
  D -->|合わない| F[公開しない]
```

## データと検査

| ファイル | 中身 | 作るスクリプト |
|---|---|---|
| `data/*_statcast.csv` | WBC登録選手の2024・2025年の全球（**レギュラーシーズンだけ**） | `fetch_data_generic.py` |
| `data/wbc2026_results.json` | 大会47試合のスコア、個人成績、全3,492打席 | `fetch_wbc_results.py` |
| `data/wbc2026_plays.json` | 全打席の投球の軌道（13,596球）・打球・走者の動き（3D用） | `fetch_wbc_plays.py` |
| `data/mlb_official.json` | 2024・2025年の公式成績とMLB平均 | `fetch_mlb_official.py` |
| `data/wbc2026_rosters.csv` | 発表された登録選手（MLB球団に所属する選手） | — |

公開の前に毎回、次を確かめます（`tests/`）。1つでも合わなければ公開されません。

- 全球データから数えた安打・本塁打・三振・死球が、全員、公式成績と同じ。四球などは投手4人だけ1つずれます（打席の途中で交代したときの数え方の違い）。
- 大会の打席数が、全選手・全試合で公式記録と同じ。各回の得点の合計がスコアと同じ。
- 3Dの元データと結果のデータで、全打席の打者・投手・結果・点数が同じ。投球の道が、ホームベースで測られた位置を通る。打球が記録された距離・方向に落ちる。ホームランはフェンスを越え、それ以外は越えない。
- 全選手・全試合のページをブラウザで開き、表示の崩れやエラーがない。

「強い」「弱い」は、このサイトの選手の平均との差が、偶然では出にくい大きさ（標準誤差の2.5倍以上）のものだけです。

**2026-12-22の訂正:** それまでのデータには、オープン戦とポストシーズンの球が混ざっていました（例: 大谷の2025年が本塁打62本。公式は55本）。レギュラーシーズンだけに取り直し、以前ここに載せていた国別・選手別の集計表は外しました。

## 作り

```
site/          ページ（HTML / CSS / JavaScript）。scene.js = 3Dの球場、play.js = 動きの計算、story.js = 字幕
site/park.js   球場の絵。site/parks/ が4球場のデータ（作り方と出どころは mlb-win-probability の parks_build/）
site/vendor/   three.js r170（MIT）、site/flags/ は flag-icons 7.2.3（MIT）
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

[Baseball Savant](https://baseballsavant.mlb.com/)、MLB Stats API（MLB Advanced Media, L.P.）。球場のまわりの建物と地形は © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)（`site/parks/` の建物と水のデータは [ODbL](https://opendatacommons.org/licenses/odbl/)）。球場の座標は `data/mlbstadiums_wbc.csv`（アプリ用）。非公式のサイトです。

画像は `docs/readme_shots.js` と `docs/readme_gif.py` で、公開中のサイトから作り直せます。
