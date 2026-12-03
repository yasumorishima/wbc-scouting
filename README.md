# WBC 2026 Scouting Dashboard

## ひと目でわかる

**何ができる？** 2026 年 WBC（ワールド・ベースボール・クラシック）に出た国ごとに、打者・投手の「得意なコース」「打球の飛ぶ方向」「球種ごとの成績」などを、MLB 公式の計測データ（Statcast: 全球の球速・コース・打球の行き先を記録したもの）から図で見られるサイトです。大会前に「相手の選手をどう攻めるか」を考えるために作りました。

**見る方法:** ブラウザで **[https://yasumorishima.github.io/wbc-scouting/](https://yasumorishima.github.io/wbc-scouting/)** を開き、国の「打者データ／投手データ」を押して、左上の » から選手を選ぶだけです（登録・インストール不要。日本語／英語を切り替えられます）。

<p align="center"><img src="docs/images/site_tour.gif" alt="目次から日本の打者、大谷翔平のページ、コース別打率、打球方向図へ進む様子" width="640"></p>

- 37 のページ（19 か国の打者・投手と、準々決勝の日本 vs ベネズエラ。チェコは MLB に出た選手がいないためなし）があり、選手・シーズン・球場などの組み合わせを全部あらかじめ作ってあるので、すぐ表示されます。
- 載っているのは MLB で試合に出たことがある選手だけです（MLB に出ていない選手は計測データがないため）。

<p align="center"><img src="docs/images/site_index.png" alt="目次ページ（プールごとに国が並び、打者データ・投手データのボタンがある）" width="640"></p>

```mermaid
flowchart LR
  A[Baseball Savant<br>MLB の全球データ] --> B[WBC 登録選手の分だけ<br>取り出して保存]
  B --> C[国ごとの<br>Streamlit アプリ]
  C --> D[全部の画面を前もって作り<br>GitHub Pages で公開]
```

画像は公開中のサイトを撮ったもので、`docs/readme_shots.js`（Playwright でスクリーンショット）と `docs/readme_gif.py`（GIF にまとめる）で作り直せます。

---

WBC 2026（World Baseball Classic）参加チームの Statcast データを可視化するスカウティングダッシュボード。

GitHub Pages で公開（同じ Streamlit アプリを、選べる状態ごとにあらかじめ実行して作った静的ページ＝開いた瞬間に表示され、サーバーが無く眠らない）。大会中（2026-03）は Streamlit Community Cloud で公開していた（そちらのアプリも残してあるが、2026-11 に keepalive の対象から外したので眠っていることがある）。Baseball Savant の Statcast データ（`mlbam_id` で紐付け）がある選手のみ表示。MLB 出場経験のない選手は Statcast データが存在しないため対象外。20か国 306選手中、97選手の MLBAM ID を 2026-03-08 に一括追加。

## 🌐 ランディングページ

**[https://yasumorishima.github.io/wbc-scouting/](https://yasumorishima.github.io/wbc-scouting/)**

全 37 ダッシュボードをプール別にまとめた目次（GitHub Pages）。大会の日程（1次ラウンド・決勝トーナメント）・会場・備考つきで、日本語と英語を切り替えられます。国と打者・投手を選ぶと開きます。

> 開いてすぐ表示されます（選手・シーズン・球場・球種などの組み合わせを全部あらかじめ作ってあるため。最初の画面が出るまで、37 本の中央値 0.4 秒・最長 1.4 秒＝2026-11-02 の公開後の確認で実測）。

大会中に使っていたランディングページ（日程つき）の中身は、この目次に入れました（2026-11-03。日程と文言は `scripts/index_data.json`）。一時的に置いていた ICP のサイトの `#/wbc` は、開くとこの目次へ移ります。元の [wbc-2026-scouting-dashboard-zvg.caffeine.xyz](https://wbc-2026-scouting-dashboard-zvg.caffeine.xyz/)（ICP / Caffeine）は Streamlit Community Cloud 版へリンクしたままです（眠っていたら「Yes, get this app back up!」で起きます）。

---

## 📸 スクリーンショット

### 打者ダッシュボード
![Spray Chart](https://raw.githubusercontent.com/yasumorishima/zenn-content/master/images/wbc-batter-spray-chart.png)
![Zone Heatmap](https://raw.githubusercontent.com/yasumorishima/zenn-content/master/images/wbc-batter-zone-heatmap.png)

### 投手ダッシュボード
![Pitch Location](https://raw.githubusercontent.com/yasumorishima/zenn-content/master/images/wbc-pitcher-location.png)
![Pitch Movement](https://raw.githubusercontent.com/yasumorishima/zenn-content/master/images/wbc-pitcher-movement.png)

---

## 📅 スケジュール

<details>
<summary>1次ラウンド + 決勝トーナメント日程（クリックで展開）</summary>

> ※ 時刻は日本時間（JST）。US会場の（）内は現地日時
> ※ San Juan: AST / Houston: CT / Miami: ET
### 1次ラウンド

| 日付 | JST | Pool A (San Juan) | Pool B (Houston) | Pool C (Tokyo) | Pool D (Miami) |
|---|---|---|---|---|---|
| 3/5 (木) | 12:00 | | | 台湾 vs オーストラリア | |
| | 19:00 | | | チェコ vs 韓国 | |
| 3/6 (金) | 12:00 | | | オーストラリア vs チェコ | |
| | 19:00 | | | 日本 vs 台湾 | |
| 3/7 (土) | 1:00 | キューバ vs パナマ (3/6 12pm) | | | |
| | 2:00 | | | | オランダ vs ベネズエラ (3/6 12pm) |
| | 3:00 | | メキシコ vs イギリス (3/6 12pm) | | |
| | 8:00 | プエルトリコ vs コロンビア (3/6 7pm) | | | |
| | 9:00 | | | | ニカラグア vs ドミニカ (3/6 7pm) |
| | 10:00 | | アメリカ vs ブラジル (3/6 7pm) | | |
| | 12:00 | | | 台湾 vs チェコ | |
| | 19:00 | | | 韓国 vs 日本 | |
| 3/8 (日) | 1:00 | コロンビア vs カナダ (3/7 12pm) | | | |
| | 2:00 | | | | ニカラグア vs オランダ (3/7 12pm) |
| | 3:00 | | ブラジル vs イタリア (3/7 12pm) | | |
| | 8:00 | パナマ vs プエルトリコ (3/7 7pm) | | | |
| | 9:00 | | | | イスラエル vs ベネズエラ (3/7 7pm) |
| | 10:00 | | イギリス vs アメリカ (3/7 7pm) | | |
| | 12:00 | | | 台湾 vs 韓国 | |
| | 19:00 | | | オーストラリア vs 日本 | |
| 3/9 (月) | 1:00 | コロンビア vs キューバ (3/8 12pm) | | | オランダ vs ドミニカ (3/8 12pm) |
| | 2:00 | | イギリス vs イタリア (3/8 12pm) | | |
| | 8:00 | パナマ vs カナダ (3/8 7pm) | | | ニカラグア vs イスラエル (3/8 7pm) |
| | 9:00 | | ブラジル vs メキシコ (3/8 7pm) | | |
| | 19:00 | | | 韓国 vs オーストラリア | |
| 3/10 (火) | 1:00 | コロンビア vs パナマ (3/9 12pm) | | | ドミニカ vs イスラエル (3/9 12pm) |
| | 2:00 | | ブラジル vs イギリス (3/9 12pm) | | |
| | 8:00 | キューバ vs プエルトリコ (3/9 7pm) | | | ベネズエラ vs ニカラグア (3/9 7pm) |
| | 9:00 | | メキシコ vs アメリカ (3/9 7pm) | | |
| | 19:00 | | | チェコ vs 日本 | |
| 3/11 (水) | 8:00 | カナダ vs プエルトリコ (3/10 7pm) | | | イスラエル vs オランダ (3/10 7pm) |
| | 10:00 | | イタリア vs アメリカ (3/10 8pm) | | |
| 3/12 (木) | 4:00 | カナダ vs キューバ (3/11 3pm) | | | |
| | 8:00 | | イタリア vs メキシコ (3/11 6pm) | | |
| | 9:00 | | | | ドミニカ vs ベネズエラ (3/11 8pm) |

### 決勝トーナメント

| 日付 (JST) | JST | ラウンド | 会場 | US現地 |
|---|---|---|---|---|
| 3/14 (土) | 7:30 | 準々決勝 | Houston | 3/13 5:30pm CT |
| | 9:00 | 準々決勝 | Miami | 3/13 8:00pm ET |
| 3/15 (日) | 4:00 | 準々決勝 | Houston | 3/14 2:00pm CT |
| | 10:00 | 準々決勝 | Miami | 3/14 9:00pm ET |
| 3/16 (月) | 9:00 | 準決勝 | Miami | 3/15 8:00pm ET |
| 3/17 (火) | 9:00 | 準決勝 | Miami | 3/16 8:00pm ET |
| 3/18 (水) | 9:00 | 決勝 | Miami | 3/17 8:00pm ET |

</details>

---

## 🌐 デプロイ済みアプリ一覧

### Pool A — San Juan
| チーム | 打者 | 投手 |
|---|---|---|
| 🇵🇷 Puerto Rico | [Batters](https://yasumorishima.github.io/wbc-scouting/pr-batters.html) | [Pitchers](https://yasumorishima.github.io/wbc-scouting/pr-pitchers.html) |
| 🇨🇺 Cuba | [Batters](https://yasumorishima.github.io/wbc-scouting/cuba-batters.html) | [Pitchers](https://yasumorishima.github.io/wbc-scouting/cuba-pitchers.html)  |
| 🇨🇦 Canada | [Batters](https://yasumorishima.github.io/wbc-scouting/can-batters.html) | [Pitchers](https://yasumorishima.github.io/wbc-scouting/can-pitchers.html) |
| 🇵🇦 Panama | [Batters](https://yasumorishima.github.io/wbc-scouting/pan-batters.html) | [Pitchers](https://yasumorishima.github.io/wbc-scouting/pan-pitchers.html) |
| 🇨🇴 Colombia | [Batters](https://yasumorishima.github.io/wbc-scouting/col-batters.html) | [Pitchers](https://yasumorishima.github.io/wbc-scouting/col-pitchers.html) |

### Pool B — Houston
| チーム | 打者 | 投手 |
|---|---|---|
| 🇺🇸 USA | [Batters](https://yasumorishima.github.io/wbc-scouting/usa-batters.html) | [Pitchers](https://yasumorishima.github.io/wbc-scouting/usa-pitchers.html) |
| 🇲🇽 Mexico | [Batters](https://yasumorishima.github.io/wbc-scouting/mex-batters.html) | [Pitchers](https://yasumorishima.github.io/wbc-scouting/mex-pitchers.html) |
| 🇮🇹 Italy | [Batters](https://yasumorishima.github.io/wbc-scouting/ita-batters.html) | [Pitchers](https://yasumorishima.github.io/wbc-scouting/ita-pitchers.html) |
| 🇬🇧 Great Britain | [Batters](https://yasumorishima.github.io/wbc-scouting/gb-batters.html) | [Pitchers](https://yasumorishima.github.io/wbc-scouting/gb-pitchers.html) |
| 🇧🇷 Brazil | [Batters](https://yasumorishima.github.io/wbc-scouting/bra-batters.html) | [Pitchers](https://yasumorishima.github.io/wbc-scouting/bra-pitchers.html) |

### Pool C — Tokyo Dome
| チーム | 打者 | 投手 |
|---|---|---|
| 🇯🇵 Japan | [Batters](https://yasumorishima.github.io/wbc-scouting/japan-batters.html) | [Pitchers](https://yasumorishima.github.io/wbc-scouting/japan-pitchers.html) |
| 🇰🇷 Korea | [Batters](https://yasumorishima.github.io/wbc-scouting/kor-batters.html) | [Pitchers](https://yasumorishima.github.io/wbc-scouting/kor-pitchers.html) |
| 🇹🇼 Chinese Taipei | [Batters](https://yasumorishima.github.io/wbc-scouting/twn-batters.html) | — |
| 🇦🇺 Australia | [Batters](https://yasumorishima.github.io/wbc-scouting/aus-batters.html) | [Pitchers](https://yasumorishima.github.io/wbc-scouting/aus-pitchers.html) |
| 🇨🇿 Czechia | — | — |

### Pool D — Miami
| チーム | 打者 | 投手 |
|---|---|---|
| 🇩🇴 Dominican Republic | [Batters](https://yasumorishima.github.io/wbc-scouting/dr-batters.html) | [Pitchers](https://yasumorishima.github.io/wbc-scouting/dr-pitchers.html) |
| 🇻🇪 Venezuela | [Batters](https://yasumorishima.github.io/wbc-scouting/venezuela-batters.html) | [Pitchers](https://yasumorishima.github.io/wbc-scouting/venezuela-pitchers.html) |
| 🇳🇱 Netherlands | [Batters](https://yasumorishima.github.io/wbc-scouting/ned-batters.html) | [Pitchers](https://yasumorishima.github.io/wbc-scouting/ned-pitchers.html) |
| 🇮🇱 Israel | [Batters](https://yasumorishima.github.io/wbc-scouting/isr-batters.html) | [Pitchers](https://yasumorishima.github.io/wbc-scouting/isr-pitchers.html) |
| 🇳🇮 Nicaragua | [Batters](https://yasumorishima.github.io/wbc-scouting/nic-batters.html) | — |

> **備考**
> - Czechia: MLB/MiLB 組織所属選手なしのためダッシュボードなし
> - Brazil: Statcast データが現時点で存在しないため、アプリはフォールバック表示（MLB出場後に自動反映）
> - Nicaragua / Chinese Taipei: 投手の Statcast データが少量のため投手ダッシュボードなし

### 準々決勝 — Quarterfinals
| カード | アプリ |
|---|---|
| 🇯🇵 Japan vs 🇻🇪 Venezuela | [Scouting Dashboard](https://yasumorishima.github.io/wbc-scouting/qf-jpn-ven.html) |

<details>
<summary>準々決勝アプリの特徴（クリックで展開）</summary>

通常の打者・投手ダッシュボードとは別に、**対戦特化型**の5タブ構成で構築。

- **📋 ゲームプラン（イニング別攻略）** — 1〜3回（先発1巡目）、4〜5回（2巡目）、6回以降（ブルペン戦）の3フェーズに分けた統計データ表示。先発投手の球種使用率、各リリーフのK%/Whiff%/Chase%/球速、打者ごとのAVG/OPS/K%/BB%を全てStatcastデータから動的生成。コーチング口調・雰囲気コメントを排除し、数字のみで構成
- **チーム弱点分析** — 三振率の高い打者、四球率の低い打者（低BB%）、左右差の大きい打者をデータで自動抽出し、MLB平均との数値比較で提示
- **全セクション左右分割** — 打者分析は vs LHP / vs RHP、投手分析は vs LHB / vs RHB で個別表示。ゾーンヒートマップ(3x3/5x5)、スプレーチャート、打球傾向、球種別パフォーマンス、カウント別成績、守備シフト推奨を全て分割
- **守備シフト推奨** — 打球方向データから内野・外野の配置を自動生成、投手左右別に異なる推奨を表示
- **球種選択円グラフ** — カウント状況別（初球 / 投手有利 / 不利 / イーブン / 2ストライク）のドーナツチャートで配球傾向を直感的に把握
- **投手セクション折り畳み** — 攻略プラン / 球種&変化量 / ゾーン&プラトーン / カウント別分析をexpanderで整理
- **データ不足時フォールバック** — サンプル数が閾値未満の場合は全体データで算出し、注記を表示
- **おもてなし設計の用語解説** — 全カウント表記に「ボール数-ストライク数」の読み方ガイド、有利/不利の理由説明、色凡例（🟢打者有利 🔴打者不利 🟡イーブン）を完備。打球指標・球速・変化量の専門用語も初見で理解できるレベルまで説明
- **テーブル色統一（YlOrRd）** — AVG/OPS/K%/Whiff%/被打率にグラデーション適用。分類列はbold+高コントラスト色で視認性を確保

</details>

---

## 📊 機能

### 打者ダッシュボード
- **プレミアムダークテーマ** — ヒーローバナー、グラデーション付きメトリックカード、ホバーエフェクト等のプレミアムUI
- **注目打者 TOP3** — OPS上位3選手のカードに**ミニレーダーチャート**（MLB平均ラインつき）を表示。選手選択不要で一目で比較できる
- **チーム打線レーダーチャート** — AVG・OBP・SLG・K%・BB%の5軸、MLB平均ライン（灰色破線）重ね表示
- **チーム弱点自動検出** — 高K%打者、低BB%打者、左右差（プラトーン脆弱性）のある打者をStatcastデータから自動識別し、MLB平均との数値比較で提示
- チーム Overview（主要打撃指標一覧、折りたたみ式）
- **選手別詳細レーダーチャート** — 個人成績をMLB平均と視覚比較（Scouting Summary直後に表示）
- **投球プラン（Pitching Plan）** — 球種別弱点（空振率・チェイス率）、ゾーン別打率（攻めるゾーン/危険ゾーン）、カウント傾向、プラトーン分析、打球傾向からデータに基づく攻略法を自動生成
- **守備シフト推奨（Defensive Positioning）** — スプレーチャートデータからプル/センター/逆方向の打球傾向、ゴロ/フライ率、打球速度を分析し、内野・外野の配置を自動推奨
- 主要指標にMLB平均値を並記（例: `+.015 (MLB avg: .243)`）
- ゾーンヒートマップ（5×5・3×3、縦並び表示でモバイル対応）
- スプレーチャート（全打球 / vs LHP / vs RHP）
- カウント別パフォーマンス（0-0〜3-2 全カウント）
- 各セクションに用語キャプション付き（野球に詳しくなくても読める）

### 投手ダッシュボード
- **プレミアムダークテーマ** — 打者ダッシュボードと同じプレミアムUI
- **注目投手 TOP3** — K%上位3選手のカードに**ミニレーダーチャート**（MLB平均ラインつき）を表示
- **チーム投手陣レーダーチャート** — K%（奪三振率）・Whiff%（空振り率）・BB%（四球率）・被打率・xwOBA（被打球の期待出塁率）・球速の6軸、MLB平均ライン重ね表示
- チーム Overview（主要投球指標一覧、折りたたみ式）
- **選手別詳細レーダーチャート** — 6軸でMLB平均と視覚比較（Scouting Summary直後）
- **打撃プラン（Hitting Plan）** — 主要球種、被打率の高い球種/ゾーン、カウント傾向（投手有利/不利時の被打率・K%）、初球傾向（球種・ストライク率）、左右別被打率からデータに基づく攻略法を自動生成
- **球種選択ドーナツチャート（Pitch Selection Pies）** — カウント状況別（初球/投手有利/不利/イーブン/2ストライク）の配球傾向をドーナツチャートで直感的に可視化
- 主要指標にMLB平均値を並記（Opp AVG / Opp SLG / K% / BB% / xwOBA）
- 球種別成績テーブル（球速 mph + km/h）、変化量チャート
- 配球ヒートマップ（縦並び表示、球種フィルター連動）
- 左右打者別成績、カウント別パフォーマンス・球種配分チャート
- 球種フィルター（全セクション連動）
- 各セクションに用語キャプション付き

---

## 🗂️ データソース

- [Baseball Savant](https://baseballsavant.mlb.com/) Statcast データ（[pybaseball](https://github.com/jldbc/pybaseball) 経由）
- WBC 2026 公式ロスター（`data/wbc2026_rosters.csv`、20チーム 306人）
- MLB 球場座標（`data/mlbstadiums_wbc.csv`）

---

## 🔄 公開の仕組み（GitHub Pages）と Keepalive

### GitHub Pages（WBC の 37 本）

- **`scripts/prerender.py`** — 変更なしの `app_*.py` を、Streamlit の代わりに記録用の部品（`scripts/st_record.py`）で、選べる状態ごとに 1 回ずつ実行し、HTML と図（AVIF）を作る。名前は Streamlit のサブドメインと同じ（`wbc-japan-batters.streamlit.app` → `japan-batters.html`）。サイドバー（言語・選手・シーズン）は状態ごとに別ページ、本文の選択（球場・密度・球種など）は作り置きの部分をページの中で差し替える（`scripts/prerender_page.js`）。どの選択肢を選んでも作った状態にたどり着くことを、組み立てのときに確かめる
- **`Pages (pre-rendered)`**（`pages.yml`、アプリ・データ・スクリプトの push とデータ更新の workflow の完了で自動） — ダッシュボードごとに 1 ジョブで作り（準々決勝は 8 分割）、いくつかの状態を本物の Streamlit（AppTest）でも実行して同じ文字・表・図の数になるかを確かめてから置く。容量が 950MB を超えたら止まる。置いたあと `scripts/pages_check.py` が全ページ・全状態を Chromium で開き、図と文字が作ったときと同じか、どの選択肢も働くか、隠れたタブが出ていないか、「戻る」と開き直しで選択が正しいかを確かめる。結果と画面写真は `pages-check` ブランチ（毎回置き換え）

### Keepalive（WBC 以外の 4 本）

- **`streamlit_apps.txt`** — keepalive の対象 URL（ほかの repo の Streamlit アプリ 3 本：npb-prediction・baseball-mlops・mlb-bat-tracking）。WBC の 37 本は 2026-11 に、mlb-wp-engine は 2026-12-02 に Pages へ移したので外した
- **Streamlit Keepalive**（`keepalive.yml`、GitHub Actions、6時間ごと） — Playwright でブラウザアクセスし、スリープ中のアプリは wake-up ボタンをクリック。そのあと `<app>/~/+/_stcore/health` が 200 を返したアプリだけを OK と数える。落ちていたアプリは 120 秒後にもう一度見る。run 末尾で自分自身を re-enable するため、60日無活動による scheduled workflow の自動 disable も回避
- **App smoke test**（`app-smoke.yml`、PR と push で自動） — 全アプリを Streamlit の AppTest で 1 回ずつ実行し、例外が出たら落ちる。アプリどうしでモジュール名とキャッシュを共有するので 1 アプリ 1 プロセスで回す（`scripts/apptest_all.py`）

### 新しいアプリを追加したら

1. `app_xxx.py` を作成・push
2. `Pages (pre-rendered)` が自動でページを作って確かめる（新しい国なら `scripts/index_data.json` に足す。足さないと組み立てが止まる）

---

## 🏗️ アーキテクチャ

```
scouting_lib.py          ← 共通ライブラリ（戦略分析・可視化・CSS）
app_dr.py                ← 打者テンプレート（ドミニカ共和国）
app_dr_pitchers.py       ← 投手テンプレート（ドミニカ共和国）
scripts/generate_apps.py ← テンプレートから18カ国のアプリを自動生成
app_{country}.py         ← 生成された打者アプリ（16カ国）
app_{country}_pitchers.py← 生成された投手アプリ（15カ国）
app_qf_jpn_ven.py        ← 準々決勝マッチアップ専用（5タブ構成）
```

- **テンプレート駆動**: `app_dr.py` / `app_dr_pitchers.py` をテンプレートとして、`generate_apps.py` が国名・フラグ・チーム紹介文を差し替えて各国アプリを自動生成
- **共通ライブラリ**: `scouting_lib.py` に戦略分析関数（投球プラン・打撃プラン・守備シフト・チーム弱点検出）、可視化関数、プレミアムCSSを集約。全アプリが共有
- **18カ国ジェネレーター管轄**: USA・Venezuela を含む全カ国をジェネレーターで一元管理

---

## 📊 分析サマリー

> **2026-04-19 BigQuery `wbc` dataset 退役**（Grafana 公開廃止のため）。以下の国別集計は本プロジェクト Streamlit + 各国 Statcast CSV から算出。

#### 国別打球品質

| Country | PA | Avg EV | xwOBA | xBA | Barrel% |
|---|---|---|---|---|---|
| Japan | 3,553 | 85.2 | .383 | .363 | 8.9 |
| USA | 17,879 | 84.3 | .357 | .339 | 7.9 |
| Dominican Republic | 16,284 | 84.6 | .354 | .337 | 6.5 |
| Venezuela | 14,663 | 83.3 | .330 | .327 | 5.8 |
| Nicaragua | 1,018 | 84.8 | .329 | .357 | 8.6 |
| Great Britain | 1,380 | 83.2 | .326 | .317 | 7.5 |
| Italy | 3,412 | 84.1 | .325 | .327 | 6.7 |
| Cuba | 346 | 82.3 | .323 | .315 | 6.6 |
| Mexico | 7,480 | 83.2 | .322 | .323 | 5.2 |
| Korea | 1,268 | 82.4 | .317 | .319 | 4.6 |

#### 打者 xwOBA リーダーボード（TOP 10）

| Player | Country | PA | Avg EV | xwOBA | Barrel% | Whiff% |
|---|---|---|---|---|---|---|
| Judge, Aaron | USA | 1,501 | 87.7 | .465 | 13.0 | 12.9 |
| Soto, Juan | Dominican Republic | 1,519 | 87.5 | .449 | 10.3 | 7.2 |
| Ohtani, Shohei | Japan | 1,622 | 86.9 | .433 | 11.8 | 13.1 |
| Guerrero Jr., Vladimir | Dominican Republic | 1,489 | 86.0 | .402 | 6.0 | 8.7 |
| Marte, Ketel | Dominican Republic | 1,165 | 86.0 | .392 | 7.0 | 9.0 |
| Schwarber, Kyle | USA | 1,475 | 87.3 | .391 | 11.0 | 12.5 |
| Witt Jr., Bobby | USA | 1,447 | 85.6 | .385 | 6.6 | 10.4 |
| Tatis Jr., Fernando | Dominican Republic | 1,189 | 86.1 | .381 | 8.0 | 12.1 |
| Acuña Jr., Ronald | Venezuela | 650 | 83.7 | .380 | 6.7 | 12.3 |
| Aranda, Jonathan | Mexico | 580 | 84.7 | .377 | 6.7 | 10.3 |

#### 投手 被xwOBA リーダーボード（TOP 10）

| Player | Country | Pitches | Avg Velo | Avg Spin | xwOBA Against | Whiff% |
|---|---|---|---|---|---|---|
| Avila, Luinder | Venezuela | 218 | 90.0 | 2,619 | .226 | 11.5 |
| Díaz, Edwin | Puerto Rico | 2,173 | 93.6 | 2,310 | .249 | 17.5 |
| Skubal, Tarik | USA | 6,458 | 92.7 | 2,102 | .251 | 16.0 |
| Skenes, Paul | USA | 5,175 | 92.9 | 2,148 | .253 | 13.6 |
| Jax, Griffin | USA | 2,211 | 92.1 | 2,615 | .263 | 18.1 |
| Speier, Gabe | USA | 1,481 | 91.1 | 2,159 | .264 | 13.1 |
| Muñoz, Andrés | Mexico | 2,152 | 92.3 | 2,240 | .265 | 16.2 |
| Morgan, Eli | Israel | 845 | 87.0 | 2,282 | .266 | 12.1 |
| Zastryzny, Rob | Canada | 509 | 87.6 | 2,439 | .268 | 14.7 |
| Yamamoto, Yoshinobu | Japan | 5,001 | 90.0 | 2,153 | .275 | 12.4 |

---

## 🛠️ Tech Stack

- Python 3.11
- [Streamlit](https://streamlit.io/)
- [pybaseball](https://github.com/jldbc/pybaseball)
- pandas / matplotlib / scipy
- GitHub Actions（Statcast CSV 自動取得 → push）
