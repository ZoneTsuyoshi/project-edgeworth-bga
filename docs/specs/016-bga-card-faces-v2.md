# 016: BGA 用カード面の改訂（カード番号・3 アイコン・効果アイコンの枠、英語名の意訳、効果文の短縮）

| 項目 | 内容 |
| --- | --- |
| ステータス | Implemented（2026-12-05。#65・I-25 1/2 の PR） |
| 対応タスク | I-25 |
| 作成日 | 2026-12-05 |
| 関連仕様書 | [015](015-bga-card-faces.md)（§2.1 プロジェクトカードの面、§5 文字の重ね、§6 ツールチップ、§11 作者の作業）、[002](002-card-data.md)（英語名・効果文の原本）、[012](012-ui-assets.md)（§8.2）、[014](014-ui-redesign.md)（§7 ツールチップ） |

## 目的

仕様書 015 で、BGA 用のカード面を文字なしの画像にし、名前・効果文を翻訳できる文字として重ねた（実装済み）。作者が一覧と画面を見て、次の改訂を指示した（2026-12-05）。この仕様書はその寸法・基準・案を決める。

1. カード番号（P003 など）を大きくし、枠の形も、ほかの枠と統一感のある形に変える。
2. 中央の 3 つのアイコンを一重の枠にして、アイコンを大きくする。
3. 効果アイコンの枠の左側の角も、右側と同じに切る（左右対称）。
4. カード名の英語を、長いものは**意訳**して面に収める。
5. 長い効果文は、**面には短くした文**を出し、**全文はカードにかざしたとき（ツールチップ）だけ**に出す。
6. 日本語訳は、元のカード効果（002 の日本語＝印刷版の文）をそのまま書く。

015 の「手札の大きさでも読める」という方針（BGA の審査の指摘 5）を、文字の縮小の下限（最大の大きさの 80〜85 %）を決めて、面の側から支える。

## 作者の指示（2026-12-05。原文）

| No. | 指示 | この仕様書での扱い |
| --- | --- | --- |
| 1 | 「カードIDはもっとサイズ大きくして枠も形変えていいっすよ。スペースあるんで」 | §1.1 のタグ |
| 2 | 「カード名英訳して長いのは意訳していいっすよ」 | §2 |
| 3 | 「カードテキストも長いのはカード画像内は省略して、カードかざしたときだけ長い効果見れるでいいっすよ」 | §3 |
| 4 | 「真ん中の３つのアイコン、二重の枠線だと小さくなるんで、一重枠線にしましょ」 | §1.1 のカプセル |
| 5 | 「効果アイコンは左側も枠の角切りましょう。統一感大事。」 | §1.1 の効果アイコンの枠 |
| 6 | 「日本語訳は元のカード効果そのまま書けばよいよね」 | §4（回答: はい。`build/translations-ja.csv` の日本語は 002 の日本語そのまま） |

## スコープ

- 対象:
  - プロジェクトカード 99 面の、中央の段（カプセル・炎・カード番号）と効果アイコンの枠の寸法・作り方（§1）。
  - 英語名の意訳の基準・測り方・案（§2）。
  - 効果文の短縮の基準・測り方・案と、面・ツールチップの表示、データの持ち方（§3）。
  - 日本語訳の方針と、翻訳画面への入力の進め方（§4）。
  - 実装 PR の検査・撮影・受け入れ条件（§5）。
- 対象外:
  - 衛星・褒賞・アクションの面の配置（変えない。§1.4）。
  - 効果文の内容そのもの（002 の全文。短縮はそこからの派生で、全文は変えない）。
  - 実装（この仕様書の承認後に別の PR で行う）。

## 仕様

### 1. 面の変更（プロジェクトカード）

寸法の単位は mm（仕上がり 63 × 88、左上が原点）。作り方は 015 §1 の「してよい操作」（描画・切り出し・拡大縮小・移動・回転、枠・形を元の様式で描き直す、文字のレイヤーを消す）に収める。新しい図案は作らない。

#### 1.1 変更点（015 §2.1 の表の差分）

| 要素 | 015（今） | 016（新） |
| --- | --- | --- |
| 3 アイコンのカプセルの枠 | 二重の六角形（外側 + 内側の線） | **一重の六角形**（外側のみ。線 0.38） |
| カプセルの位置と大きさ | x 2.5〜34.4、高さ 8（y 41〜49） | **x 2.5〜36.4、高さ 9（y 40.5〜49.5）**。角の切り 2.2 → 2.4。上辺・下辺の始まり x 4.9 → 5.2 |
| 3 アイコンの倍率 | 1.6 倍 | **2.0 倍**（枠の内側が二重の線のぶん空いたので、アイコンを 25 % 大きくした）。中心 x 19.7（カプセルの中央 + 0.15） |
| 燃料の炎（高さ 10） | 中心 x 43.3 | **中心 x 42.45**（幅 7.7 → x 38.6〜46.3）。高さ・数字の作り方は 015 §2.1 のまま |
| カード番号のタグ | 元の小さな塗りの四角（6.4 × 2.5 mm を 1.3 倍。右端 60.5、幅 8.3、高さ 3.3） | **角を切った形（四隅 1.1）、x 48.6〜60.5（幅 11.9）、y 42.4〜47.6（高さ 5.2）**。種別の色で塗る。字は 1.8 倍（約 9.6 × 2.7 mm。015 は約 5.4 × 1.5 mm の字を 1.3 倍 = 約 7.0 × 1.9 mm） |
| 効果アイコンの枠 | 右側の 2 隅だけ角を切る（1.8） | **左側の 2 隅も 1.8 切る**（左右対称。x 2.5〜49、y 74〜85.5 は変えない） |
| 中央の段の範囲 | y 39〜51（積んだとき見える範囲は上から 39.6 mm 以降） | 同じ。カプセルの上端が y 40.5 になり、**見える範囲に完全に入る**（015 ではカプセルの上端が約 0.4 mm はみ出していた） |

- 中央の段の左右の並び（左 → 右）: カプセル 2.5〜36.4 → すき間 2.2 → 炎 38.6〜46.3 → すき間 2.3 → タグ 48.6〜60.5（右端はほかの枠と同じ 60.5）。
- 名前の領域・効果文の領域・コストの輪・アート・名声の五角形・効果文の枠は 015 のまま。**`card-regions.js`（領域の %）は変わらない。**
- カードの番号のタグは、積んだロケットで見える（中央の段の中）。大きくなったぶん、手札の大きさ（150 px）でも番号が読める（字の高さ 2.7 mm = 150 px 幅で約 6.4 px。015 は約 4.6 px）。

#### 1.2 作り方

- **カプセル**: 一重の多角形を線で描き直す（015 と同じ。内側の多角形 `capsuleInner` は描かない）。内側の 3 アイコンと区切り線は、全体の描画（600 dpi）から切り出して 2.0 倍（015 は 1.6 倍）にする。
- **炎**: 位置（中心 x）だけを変える。
- **カード番号のタグ**:
  1. 角を切った多角形（四隅 1.1）を種別の色（CREW (102,201,210)、DEVICE (242,240,156)、SOFTWARE (154,212,184)）で塗って描き直す。
  2. 字は、**全体の描画を 1200 dpi で描き**（015 は 600 dpi。数字の字形と同じ。描画のキャッシュに載る）、元のタグの四角の内側（x 49.8〜56.0、y 40.4〜42.7）を切り出す。「帯の色との差」を透明度にして字だけを取り（色は範囲の中で最も濃い画素の色 = 濃い紺）、外接矩形で切り詰め、**1.8 倍**でタグの中央に置く。四角の地ごと拡大しないので、新しい形の中で継ぎ目が出ない。
  3. 1200 dpi は、最終の 1000 px 幅（約 15.9 px/mm）の約 3 倍（47 px/mm）。字は拡大しても粗くならない（1.8 倍でも、描画の画素は最終の画素より細かい）。
- **効果アイコンの枠**: 描き直しの多角形（`framePolys().effect`）の左側の 2 隅を、右側と同じ 1.8 で切る。中の絵の切り出し・拡大（015 §2.1）は変えない。左の角が内側に入るが、絵は枠の中央に置かれ、左右に 1.6 mm の余白を取っているので、絵が角に触れるカードは無かった（試作の 4 枚と、実装の一覧で確かめる。§5）。
- 生成の道具の変更点: `scripts/lib/bga-cards/geometry.mjs`（定数 `CAPSULE`・`ICON_SCALE`・`FLAME_CX`・タグ `TAG`、`framePolys` の左側の切り）、`project.mjs`（一重の線、2.0 倍、タグの描き直し）、`image-ops.mjs`（`tagGlyph`: 字形の抽出）、`scripts/build-bga-cards.mjs`（カードごとに 1200 dpi の描画を足す。試作の測定で 1 面あたり約 0.5 秒の増加）。各部の左右・上下の関係（カプセル < 炎 < タグ、タグの右端 = 枠の右端、カプセルの上端 ≥ 39.6）は純粋な関数（`centerRowLayout()`）にして `tests/js/bga-cards.test.mjs` で検証する。

#### 1.3 試作（寸法の確認。2026-12-05）

生成の道具をワークツリーの中で一時的に変え、P003（CREW）・P038（DEVICE。効果アイコンが最も大きい）・P051（DEVICE）・P067（SOFTWARE）の面を作って寸法を決めた（道具の変更は元に戻した。この PR にはドキュメントだけがある）。

- 試作の画像（4 枚の並び、各面 1000 × 1397、中央の段の拡大）は、リポジトリに入れない（原本の画像から作るため。作者には別途送る）。
- 比べた今の面（015）は、P003・P001 のスプライト（`src/img/zoom/pe_zoom_project_1.webp`）。

試作で決めた値（上の表の値）の根拠:

| 値 | 根拠 |
| --- | --- |
| アイコンの倍率 2.0 | カプセルの高さ 9 の内側（約 8.6）に、切り出しの高さ 3.6 の 2.0 倍 = 7.2 が余裕をもって入る。幅は 14.75 × 2.0 = 29.5 がカプセルの内側（約 33）に入る。1.6 → 2.0 で、アイコンは 25 % 大きくなる |
| カプセルの x 36.4 | アイコン 2.0 倍の幅に、六角形の先端の切り（2.4）とアイコンのすき間を足した最小。これ以上広げると、炎・タグの幅が足りない |
| タグの 11.9 × 5.2、字 1.8 倍 | 字の幅は最も広い番号（P003 など）で 9.64 mm。タグの幅 11.9 に左右 1.1 mm の余白。字を 1.9 倍にすると余白が 0.86 mm になり窮屈（試作で確認） |
| 炎の中心 x 42.45 | カプセル（〜36.4）とタグ（48.6〜）の間の中央（すき間が 2.2 / 2.3 でほぼ等しい） |

試作の画像で確認した点: (1) 3 アイコンが一重の枠の中で、015 より大きく、枠にぶつからない。(2) タグが、角を切った形で枠・名前の帯・効果アイコンの枠と統一感がある（四隅を切る）。(3) 効果アイコンの枠が左右対称。(4) P038 の第 3 アイコンが空（原本どおり。稼働の指定が無い）。

#### 1.3a 実装メモ（I-25 PR 1。2026-12-05）

- 寸法は上の表のとおり。`CAPSULE`・`TAG` の x・y は**線の外側の縁**で持つ（カプセル x 2.5〜36.4、y 40.5〜49.5。線の中心は LW / 2 内側）。`centerRowLayout()` が左右・上下の関係を返し、`tests/js/bga-cards.test.mjs` で検証する。`framePolys()` から `capsuleInner` はなくなった。
- 3 アイコンの中心 x は表の 19.7 を定数 `CAPSULE.iconCx` として持つ（カプセルの中央 + 0.15 = 19.6 とは 0.1 ずれるが、試作の値を採った。見た目に問題なし）。
- 切り出し（3 アイコン）は不透明なので、**カプセルの線は切り出しの後に描く**（先に描くと斜めの辺が切り出しの地で消える）。切り出しの端に元の枠の線の破片（上の 0.2 mm・右の 0.4 mm）が入るので、帯の色の画素は地に戻す。
- タグの字は 1200 dpi の描画（`TAG.glyphDpi`）から `tagGlyph()` で取る。`build-bga-cards.mjs` は P の面ごとに 1200 dpi を足して描く（全 168 面で約 25〜45 秒）。
- 全 99 面の一覧で確認した結果: タグの字は欠けず（幅 9.0〜9.6 mm）、3 アイコンは枠にぶつからず、炎・タグ・カプセルは重ならず、効果アイコンは左の角に触れない。倍率の引き下げが必要な面は無かった。
- **衛星 R005（4 色）の残りかす（015 の面の残りかす。016 の PR 1 で修正）**: 効果文の枠の左下に、白い小さな破片（2 つ）が残っていた。4 行の文の最後の行が、文字なしの描画で置き換える窓（`TEXT_INTERIOR`、下端 y 46.6）の下端をまたぎ、窓の下に残った半分が面に出ていた。窓の下に左の帯 `TEXT_INTERIOR_LOW`（x 34.8〜50.4、y 46.6〜47.4。枠の線・斜めの角・右の段差の手前に収まる）を足して置き換えた。
- 全面の機械検査: 衛星 40 面は、窓の外・枠の内側で、全体の描画と文字なしの描画で違う図形を探した（R005 の 4 色だけ。修正後は 0）。褒賞 24 面・アクション 5 面は、消す範囲の外で違う図形を探し、残っていたのは意図して残す図形（アクションのローマ数字と BONUS、褒賞の 1st〜4th・点数・六角形の図の数字・カード番号）だけで、文の残りかすは無かった（目で確認）。
- この修正で変わった面は R005B・R005G・R005R・R005Y の 4 面だけ（差のある画素は各 897。範囲は x 35.0〜46.4、y 39.4〜47.1 mm の内の枠の下端の帯）。`card-regions.js`・`sprites.js` は変わらない。衛星の他の 36 面・褒賞・アクションの 29 面は変更前と画素まで同一。スプライトは P の 99 面と R005 の 4 面（`pe_cards_project_1〜3`・`pe_cards_rocket`、`pe_zoom_project_1〜3`・`pe_zoom_rocket`、P091〜P099 を含む `pe_zoom_misc`）が変わる。

#### 1.4 衛星・褒賞・アクションの面は変えない

- 作者の指示（カード ID・中央の 3 アイコン・効果アイコンの枠）は、プロジェクトカードの面の要素（中央の段・効果アイコンの枠）を指す。衛星・褒賞・アクションの面にはそれに当たる要素が無い（衛星の右の列のアイコンは枠に余裕が無く拡大できない。015 §2.2）ので変えない。
- 衛星・褒賞・アクションの面に残るカード番号の字（S001・T001 など）を大きくするかは、スペースの有無を面ごとに見る必要があるため、作者の確認事項にする（Q4。暫定案: 変えない）。

#### 1.5 ロケットに積んだとき

積み方（2 枚目以降は下側 55 % が見える）は変えない（015 §8）。中央の段（カプセル・炎・タグ）と効果文・効果アイコン・名声が見える。カプセルの上端が 40.5 mm（上から 46 %）になり、015 の「ほぼ入る」から「入る」になる。実装 PR の撮影（4 枚積み）で確かめる。

### 2. 英語名の意訳

#### 2.1 基準と測り方

- **対象**: 名前の領域（`card-regions.js` の `name`。x 10.0〜43.0、y 3.0〜8.5）に、**最大の大きさ（カードの幅の 7 %）の 85 % 以上で 1 行に収まらない名前**。縮小率が 0.85 未満の名前が対象。
- **測り方**（今回の測定）: プレビュー（`tools/preview`）の `?demo=faces&count=168` を Chrome で開き、各カードの `.pe-ft-name` について、`white-space: nowrap`・`--pe-fit` を二分探索して、`scrollWidth ≤ clientWidth` を保つ最大の `--pe-fit`（1 以下）を求めた。測るときは、015 §5.1 と同じく枠を 0.97 倍に縮め、カードの幅 1000 px と 300 px の小さい方を取る。書体は Chrome（headless）の既定のもの。BGA 上の書体では多少ずれる（±0.05 程度。基準の 0.85 に近いものは、BGA の書体で測り直す）。
- 実装 PR では、この測定を `tools/preview/measure-faces.mjs`（`npm run measure:faces`。Chrome が無ければ案内して終了）として入れ、表を再現できるようにする（§5）。
- 今の 99 名のうち、縮小率が 0.85 未満なのは **43 枚**。最も縮むのは P056（0.48）。17 文字を超える名前は 33 枚、20 文字を超える名前は 14 枚、最長は P056 の 29 文字。字数より字幅で決まる（W・M・ハイフンが広い）。

#### 2.2 意訳の決まり

1. 意味（役職・装置・ソフトの性格）を保つ。日本語名（002）にある要素（役職の種類、前方 / 後方、色、地域）を落とさない。
2. 対になる・並びのカードは、対のまま並びの名前にする（例: Forward / Rear Wide-Area Transmitter → Fore / Aft Broadcaster、Euro-Africa / Americas-Asia Relay Network → Eurafrica / Amerasia Relay、Crimson / Lapis Remote Comm Unit → Crimson / Lapis Uplink、North Sea / South Russia Waveform Relay → N. Sea / S. Russia Relay）。片方が基準を満たしていても、対の相手が対象なら、**対のために変える**（P001、P054、P080）。
3. ほかのカード名と重ならない（99 枚の案の重複 0 を機械で確かめた）。
4. 自然な英語にする（実在の語・一般的な略語を使う。造語に近いものは Q1 で作者に確認する）。
5. 基準を満たすには、案の縮小率が 0.85 以上であること（表のとおり、案は最小 0.88）。
6. `name_id`（002 の識別子。効果の識別子を兼ねる）は**変えない**。名前を変えても識別子は元のまま（コード・テストの変更を避けるため。Q7）。

#### 2.3 案（46 枚。対象 43 + 対の揃え 3）

縮小率は 1 行・最大の大きさに対する倍率（1 = そのまま収まる）。

| 番号 | 日本語名（002） | 今の英語名（字数） | 案（字数） | 1 行の縮小率 今 → 案 | 備考 |
| --- | --- | --- | --- | --- | --- |
| P001 | 航空技師 | Aviation Engineer（17） | Air Engineer（12） | 0.87 → 1.00 | 対の揃え（基準は満たしている） |
| P002 | 航空指揮官 | Aviation Commander（18） | Air Commander（13） | 0.72 → 0.96 |  |
| P005 | 調達担当官 | Procurement Officer（19） | Supply Officer（14） | 0.75 → 1.00 |  |
| P006 | 予算折衝官 | Budget Negotiator（17） | Budget Broker（13） | 0.82 → 1.00 |  |
| P007 | 折衝術士 | Master Negotiator（17） | Ace Negotiator（14） | 0.83 → 1.00 |  |
| P008 | 統合運用士 | Integrated Operator（19） | Unified Operator（16） | 0.77 → 0.91 |  |
| P011 | 双配備技師 | Twin Deploy Technician（22） | Twin Deploy Tech（16） | 0.65 → 0.88 |  |
| P012 | ドッキング整備技師 | Docking Mechanic（16） | Dock Mechanic（13） | 0.82 → 0.98 |  |
| P013 | クルー指揮官 | Crew Commander（14） | Crew Chief（10） | 0.84 → 1.00 |  |
| P017 | 主任機器士 | Chief Device Officer（20） | Device Chief（12） | 0.76 → 1.00 |  |
| P023 | 統合プランナー | Integrated Planner（18） | Unified Planner（15） | 0.82 → 0.99 |  |
| P027 | 人事プランナー | Personnel Planner（17） | HR Planner（10） | 0.83 → 1.00 |  |
| P028 | 機器プランナー | Equipment Planner（17） | Device Planner（14） | 0.80 → 1.00 |  |
| P030 | 人材育成官 | Talent Development Officer（26） | Talent Developer（16） | 0.56 → 0.91 |  |
| P031 | 機器投資官 | Equipment Investment Officer（28） | Device Investor（15） | 0.51 → 0.98 |  |
| P032 | IT投資官 | IT Investment Officer（21） | IT Investor（11） | 0.73 → 1.00 |  |
| P034 | 加速ブースター | Acceleration Booster（20） | Speed Booster（13） | 0.72 → 1.00 |  |
| P036 | 軽量化フレーム | Lightweight Frame（17） | Light Frame（11） | 0.81 → 1.00 |  |
| P037 | 姿勢制御装置 | Attitude Controller（19） | Attitude Control（16） | 0.82 → 0.95 | 制御の意味を残す（メインエージェントのレビューで Attitude Unit から変更。縮小率は実装 PR 2 で測定、0.95） |
| P038 | 燃料交換管 | Fuel Transfer Pipe（18） | Fuel Swap Pipe（14） | 0.84 → 0.99 |  |
| P040 | 射出補助装置 | Launch Assist Unit（18） | Launch Assist（13） | 0.81 → 1.00 |  |
| P041 | 打ち上げ契約装置 | Launch Contract Unit（20） | Launch Contract（15） | 0.71 → 0.91 |  |
| P042 | ダンスドッグロボット | Dancing Dog Robot（17） | Dancing Dog（11） | 0.78 → 1.00 |  |
| P043 | 回生推進機 | Regenerative Thruster（21） | Regen Thruster（14） | 0.68 → 0.98 |  |
| P044 | 編隊同期装置 | Formation Sync Unit（19） | Formation Sync（14） | 0.75 → 0.97 |  |
| P045 | 軌道整備ドッグ | Orbital Repair Dock（19） | Orbital Dock（12） | 0.77 → 1.00 |  |
| P049 | 可変軌道装置 | Variable Orbit Unit（19） | Flex Orbit Unit（15） | 0.83 → 1.00 |  |
| P050 | 欧阿中継ネットワーク | Euro-Africa Relay Network（25） | Eurafrica Relay（15） | 0.57 → 1.00 |  |
| P051 | 米亜中継ネットワーク | Americas-Asia Relay Network（27） | Amerasia Relay（14） | 0.51 → 0.98 |  |
| P052 | 大陸アンテナ | Continental Antenna（19） | Land Antenna（12） | 0.74 → 1.00 |  |
| P053 | 面舵アンテナ | Starboard Antenna（17） | Right Antenna（13） | 0.81 → 1.00 |  |
| P054 | 取舵アンテナ | Port Antenna（12） | Left Antenna（12） | 1.00 → 1.00 | 対の揃え（基準は満たしている） |
| P056 | 後方広域送信機 | Rear Wide-Area Transmitter（26） | Aft Broadcaster（15） | 0.55 → 0.96 |  |
| P057 | 前方広域送信機 | Forward Wide-Area Transmitter（29） | Fore Broadcaster（16） | 0.48 → 0.88 |  |
| P058 | 真紅遠隔通信装置 | Crimson Remote Comm Unit（24） | Crimson Uplink（14） | 0.53 → 0.99 | 遠隔通信の意味を残す（レビューで Crimson Remote から変更。Remote 1 語はリモコンに読める。縮小率は実装 PR 2 で測定、0.99） |
| P059 | 瑠璃遠隔通信装置 | Lapis Remote Comm Unit（22） | Lapis Uplink（12） | 0.59 → 1.00 | P058 と対（レビューで変更。縮小率は実装 PR 2 で測定、1.00） |
| P060 | 北洋波形転送装置 | North Sea Waveform Relay（24） | N. Sea Relay（12） | 0.57 → 1.00 |  |
| P061 | 南露波形転送装置 | South Russia Waveform Relay（27） | S. Russia Relay（15） | 0.51 → 0.99 |  |
| P062 | 塵芥海洋アンテナ | Dust Ocean Antenna（18） | Dust Ocean Dish（15） | 0.74 → 0.91 |  |
| P063 | 智利海洋アンテナ | Chile Ocean Antenna（19） | Chile Ocean Dish（16） | 0.72 → 0.88 |  |
| P064 | 前方ビームアンテナ | Forward Beam Antenna（20） | Fore Beam（9） | 0.65 → 1.00 |  |
| P065 | 後方ビームアンテナ | Rear Beam Antenna（17） | Aft Beam（8） | 0.76 → 1.00 |  |
| P079 | ゼログラビティα | Zero Gravity Alpha（18） | Zero-G Alpha（12） | 0.82 → 1.00 |  |
| P080 | ゼログラビティβ | Zero Gravity Beta（17） | Zero-G Beta（11） | 0.87 → 1.00 | 対の揃え（基準は満たしている） |
| P081 | ホーマンブースター | Hohmann Booster（15） | Hohmann Burn（12） | 0.84 → 1.00 |  |
| P085 | ケスラー回避システム | Kessler Avoidance System（24） | Kessler Evasion（15） | 0.57 → 0.95 |  |

上の表の番号は 2026-12-25 に入稿データに合わせて直した（[002](002-card-data.md) の追補）。本書の表の外にある P048 / P049、P056 / P057 の番号（測定値、テストの期待値、ルールブックの例）は当時の番号で、この 4 枚は今と逆。

案の補足:

- P053 / P054: 面舵・取舵（右・左）を Right / Left にした（Starboard Antenna は 17 文字で 0.81）。Port / Starboard を残すなら Starboard Dish / Port Dish（試作で未測定）。Q1 で確認する。
- P060 / P061: 「N. / S.」の略号を使う（北洋 = North Sea、南露 = South Russia）。略さない案は South Russia Relay（0.79。基準未満）。
- P062 / P063: Dish は Antenna の同義語。Sea / Ocean を残すため Dust Ocean Dish / Chile Ocean Dish（0.91 / 0.88）。Dust Sea Antenna（0.85）・Chile Sea Antenna（0.83）は基準すれすれのため採らない。
- 欠ける要素: P050 / P051 は Network、P056 / P057 は Wide-Area Transmitter → Broadcaster、P058 / P059 は Remote Comm Unit → Uplink、P060 / P061 は Waveform（意味は効果文に出る）。

#### 2.4 実装で直す場所

名前を英語の原文として持つ場所。**同じ作業で全部そろえる**（002 を元に生成するものは再生成）。

| 場所 | 内容 |
| --- | --- |
| `docs/specs/002-card-data.md` | 5.1〜5.3 の「英語名案」の列（46 行）。`name_id` は変えない。6・7・9 節の効果文・用語集の英語名の言及があれば合わせる |
| `src/modules/js/cards/card-info.js` | 生成物（`npm run build:card-info`）。`get name()` の `_()` の中 |
| `src/modules/php/Material/CardTextMarks.php` | 生成物（同上）。`clienttranslate()` の登録 |
| `src/modules/php/Material/ProjectCards.php` | 手で書かれたカード定義の英語名（2 番目の引数）。通知の `source_name`（ログの文）に出る |
| `tests/Integration/Flow/Machine/EffectsWiringTest.php` | P056 の `source_name` の期待値（Forward Wide-Area Transmitter → Fore Broadcaster） |
| `tools/rulebook-en/pages/p20.html` | 英語版ルールブックの例の文（"Forward Wide-Area Transmitter (P056)"）。`npm run build:rulebook-en` で PDF を作り直す |
| `build/translations-ja.csv`（`npm run build:translations-ja`） | 英語の原文（名前）の行が新しい名前になる（Git 管理外） |
| テスト | `tests/Unit/Material/ProjectCardsTest.php` など、英語名を期待値に持つテストが無いかを `git grep -F` で旧名 46 件を探して確かめる |

### 3. 効果文の短縮

#### 3.1 基準と測り方

- **対象**: 面の効果文（プロジェクト・衛星）、アクションの本文・ボーナスのうち、**最大の大きさ（プロジェクト 5.5 %、衛星 4.2 %、アクション 4.8 %）の 80 % で枠に収まらない文**（縮小率が 0.8 未満）。
- **測り方**: §2.1 と同じ道具で、各カードの `.pe-ft` について、`--pe-fit` を二分探索して、枠（0.97 倍）に収まる最大の縮小率を求める。カードの幅 1000 px と 300 px の小さい方を取る。名前と違い折り返しは許す。
- **測定の結果**（英語・今）:

| 種類 | 面の数 | 縮小率が 0.8 未満 |
| --- | --- | --- |
| プロジェクトの効果文 | 99 | 6 枚（P001、P002、P034、P035、P038、P081。0.68〜0.76） |
| 衛星の効果文 | 40 | 10 面（R005 の 4 色、R014、R016〜R020。0.62〜0.68） |
| アクション（本文・ボーナス） | 10 | 0（最小は A004 のボーナス 0.83、A003 の本文 0.93。対象外。Q5） |
| 褒賞の比較の説明 | 24 | 0 |

- **衛星の測定の誤り**（実装で直す）: 今の `card-face-text.js` は、衛星の効果文を測る画面外の層に `pe-face-satellite` のクラスを付けていない。そのため、衛星の文字を実際より大きい 5.5 %（本来は 4.2 %）で測り、縮小率が 0.47〜0.52 と、必要より約 25 % 小さくなっている（R005 は実際には 0.62 で収まる）。測る層にカードの種類のクラスを付けて直す。表の「今」は直したあとの実際の値（`appL` = アプリが今使っている値を併記）。
- 長さ（002 の英語の全文）: プロジェクトの効果文は中央値 95 文字、110 文字を超えるものが 39 枚、140 文字を超えるものが 24 枚、最長は P038 の 253 文字。衛星は R005 系 208 文字、R016〜R019 系は約 180 文字、アクションは A003 の本文が 194 文字、A004 のボーナスが 149 文字（メインエージェントの測定）。字数が多くても、枠に収まれば対象にしない（基準は縮小率）。
- 基準に近いが対象外のもの（0.8〜0.9）は、プロジェクト・衛星で 16 面。今回は短縮しない（縮小率が最大の 80 % 以上あれば、300 px のツールチップの画像で約 13 px の文字で読める）。

#### 3.2 短縮の決まり

1. **カード上の文は、それだけで効果が完結する短い説明にする。** 発動の条件・効果・制限（ニアミス判定の有無、上限、発動する効果など）を全部残す。省いてよいのは、「That is, …」のような補足の説明と、冗長な言い回しだけ。
2. **「…」は使わない。** カードの面に「…」を書くと、効果が完結していないように見える（作者の指摘 2026-12-09: 「カード効果を短縮して説明して、より詳細な説明をポップアップで記載する」という意味であり、「カードで効果完結して書かれてないのおかしい」。最初の案は 7 文の条件・制限を省いて「…」を付けていたので、全部書き直した）。詳しい説明（全文）はツールチップの欄に出す（§3.4）。
3. 記号（`[Maya]`・`[Fuel]`・`[CREW]` など）は 002 の書き方（§2 の凡例）をそのまま使う。
4. 規則を誤解させる書き方にしない。任意の効果（「～してもよい」）は任意と分かる形にする（`you may pay`）。
5. 用語は 002 §10 の用語集に従う（Action Selection Bonus、deployment cost など）。
6. 縮小率が 0.8 以上になること（案は最小 0.81）。

#### 3.3 案（13 文、16 面）

→ 2026-12-25: P004 の効果文が長くなったため短縮を 1 文足し、14 文・17 面になった（[002](002-card-data.md) の追補、短縮の文は 002 の 5.1 の表）。

効果を欠かさず完結させたもの（2026-12-09 に全文と照らして書き直し）: P001・P002・P034・P035・P038・P081・R005・R016〜R020。R014 は元から完結している。縮小率は 4 桁目を切り捨てた値で、いずれも 0.8 以上。

| 番号 | 今の英語の全文（字数） | 短縮の案（字数） | 縮小率 今 → 案 |
| --- | --- | --- | --- |
| P001 | In the Planning Phase "Retrieve Action Cards" step, if your upright Action Card is "II Deploy" or "III Launch/Turn", return it to your hand. That is, you can choose "II Deploy" or "III Launch/Turn" in consecutive rounds.（220） | In the "Retrieve Action Cards" step, return your upright Action Card to your hand if it is "II Deploy" or "III Launch/Turn".（124） | 0.76 → 1.00 |
| P002 | In the Planning Phase "Retrieve Action Cards" step, if your upright Action Card is "IV Establish Link" or "V Proposal", return it to your hand. That is, you can choose "IV Establish Link" or "V Proposal" in consecutive rounds.（226） | In the "Retrieve Action Cards" step, return your upright Action Card to your hand if it is "IV Establish Link" or "V Proposal".（127） | 0.72 → 1.00 |
| P034 | When this satellite is launched, you may pay 2/3/4/5 [Maya]. If you do, move this satellite forward 1/2/3/4 areas and spend 1/2/3/4 [Fuel]. No near-miss check is made for the areas passed through, but the landing/splashdown check is made.（238） | When this satellite is launched, you may pay 2/3/4/5 [Maya] to move it 1/2/3/4 areas forward and spend 1/2/3/4 [Fuel] (no near-miss checks; landing/splashdown checks apply).（173） | 0.68 → 0.82 |
| P035 | When this satellite is launched, discard this card. Instead, deploy the top card of the Project deck to this satellite without paying its deployment cost. The newly deployed card's "On Deploy" and "On Launch" effects are triggered.（231） | When this satellite is launched, discard this card and deploy the top Project deck card here for free. Its "On Deploy" and "On Launch" effects trigger.（151） | 0.70 → 0.86 |
| P038 | When you launch a satellite, you may reduce [Fuel] by any amount up to that satellite's loaded fuel. If you do, choose another of your active satellites and recover its fuel by the amount reduced. However, it cannot recover beyond its initial fuel slot.（253） | When you launch a satellite, you may reduce its [Fuel] by up to its loaded fuel. If you do, another of your active satellites recovers that much (up to its initial fuel slot).（175） | 0.68 → 0.82 |
| P081 | When this satellite enters the airspace above an area you have linked, you may pay 2 [Maya]. If you do, move this satellite forward 1 area in its heading and spend 1 [Fuel]. However, no near-miss check is made, and the landing/splashdown check is made.（252） | When this satellite enters airspace over your linked area, you may pay 2 [Maya] to move it 1 area forward and spend 1 [Fuel] (no near-miss check; landing/splashdown check applies).（180） | 0.68 → 0.82 |
| R005B・G・R・Y | When launched, you may choose up to 2 Project cards from your hand and pay their deployment costs to deploy them to this satellite. The "On Deploy" and "On Launch" effects of the deployed cards are triggered.（208） | When launched, you may pay to deploy up to 2 cards from your hand here; their "On Deploy"/"On Launch" effects trigger.（117） | 0.61 → 0.796（基準の例外。下の注記） |
| R014 | For the Establish Link Action Selection Bonus, the areas you can choose include all adjacent areas, in addition to the areas ahead of and behind the heading.（157） | Establish Link Action Selection Bonus: all adjacent areas can also be chosen.（77） | 0.68 → 1.00（アプリの今の値 0.52） |
| R016 | If [CREW], [DEVICE] and [SOFTWARE] are deployed to this satellite, you can gain the Action Selection Bonus by paying 3 [Maya], even if you did not choose the Proposal action yourself.（183） | With [CREW][DEVICE][SOFTWARE] deployed, you may pay 3 [Maya] for Proposal Action Selection Bonus without choosing it.（117） | 0.68 → 0.85（アプリの今の値 0.51） |
| R017 | If [CREW], [DEVICE] and [SOFTWARE] are deployed to this satellite, you can gain the Action Selection Bonus by paying 3 [Maya], even if you did not choose the Deploy action yourself.（181） | With [CREW][DEVICE][SOFTWARE] deployed, you may pay 3 [Maya] for Deploy Action Selection Bonus without choosing it.（115） | 0.68 → 0.85（アプリの今の値 0.51） |
| R018 | If [CREW], [DEVICE] and [SOFTWARE] are deployed to this satellite, you can gain the Action Selection Bonus by paying 3 [Maya], even if you did not choose the Establish Link action yourself.（189） | With [CREW][DEVICE][SOFTWARE] deployed, you may pay 3 [Maya] for Establish Link Action Selection Bonus without choosing it.（123） | 0.68 → 0.81（アプリの今の値 0.51） |
| R019 | If [CREW], [DEVICE] and [SOFTWARE] are deployed to this satellite, you can gain the Action Selection Bonus by paying 3 [Maya], even if you did not choose the Launch/Turn action yourself.（186） | With [CREW][DEVICE][SOFTWARE] deployed, you may pay 3 [Maya] for Launch/Turn Action Selection Bonus without choosing it.（120） | 0.68 → 0.81（アプリの今の値 0.51） |
| R020 | If [CREW], [DEVICE] and [SOFTWARE] are deployed to this satellite, you can gain the Action Selection Bonus by paying 3 [Maya], even if you did not choose the Budget action yourself.（181） | With [CREW][DEVICE][SOFTWARE] deployed, you may pay 3 [Maya] for Budget Action Selection Bonus without choosing it.（115） | 0.68 → 0.85（アプリの今の値 0.51） |

- **R005 の例外（2026-12-09）**: 用語（"On Deploy" / "On Launch"）を引用符つきで残した自然な文は、どの言い回しでも縮小率 0.796 で、基準の 0.8 に 0.004 届かない（引用符つきの用語の幅で、折り返しが 1 行増えるため）。用語を崩した文（Deploy/Launch effects など）より、用語どおりの文を優先し、R005（4 色）だけ基準を 0.79 にする（`tools/preview/measure-faces.mjs` の `EXEMPT`。check:ui の 10 番も同じ判定を使う）。

#### 3.4 表示（面とツールチップ）

- **面**（手札・ロケット・トレイ・ツールチップの拡大の画像）: 短縮した文を重ねる。短縮の無いカードは今までどおり全文。
- **ツールチップの欄**: **短縮したカードだけ、全文を出す**（`.pe-tip-effect`。015 §6 で外していた効果文を、この場合だけ戻す）。短縮の無いカードは今までどおり欄に出さない（B.1: 同じ情報を同じ形で繰り返さない）。
- **翻訳後に同じになるときは出さない**: 面の文（`faceText` の訳）と全文（`text` の訳）が**同じ文字列**になるときは、欄に出さない（重複させない）。日本語は短縮せず全文を当てる（§4）ので、日本語では面の文 = 全文となり、欄には何も出ない。英語など、日本語訳のない言語では面が短縮、欄が全文になる。
- **アクション**: 今はツールチップが画像だけ（`.pe-tip-solo`。015 §13）。アクションは今回の短縮の対象外（§3.1）なので変わらない。将来、短縮したら欄に全文が出る（欄が空かどうかの判定は今の `solo` のままで、欄に全文が入れば `solo` でなくなる）。
- 画面の幅が足りないとき（narrow）は、015 §6 の配置（画像の下に欄）のまま。全文が増えるぶん欄が高くなるので、`placeTip` の収まりの検査（`check:ui`）で確かめる。

#### 3.5 データ

- **002**: 効果文の表（5.1〜5.3 の 2 つ目の表、6 節、9 節）に **「カード面の英語の文」の列**を足す。空 = 全文と同じ（短縮なし）。この仕様書の §3.3 の 13 文が入る。`faq.xlsx` の裁定は変えない。
- **`card-info.js`**（生成物。`scripts/build-card-info.mjs` を直す）: 短縮のあるカードに、翻訳されるゲッター `get faceText() { return _('（短縮の文）'); }` を足す（`text` は全文のまま）。短縮の無いカードには足さない。**翻訳の対象の文が増える**（13 文）。
- **`CardTextMarks.php`**（生成物）: `faceText` の文も `clienttranslate()` に並べる（サーバーの通知で使わないが、翻訳の抽出のための登録。N-13 と同じ）。
- **`card-face-text.js`**: `faceItems` が、面の文に `info.faceText ?? info.text` を使う。
- **`card-text.js`（`cardTextHtml`）**: 欄の効果文は、`faceText` があり、かつ `faceText !== text`（翻訳後）のときだけ出す（`overlaid` で全文を外す今の分岐を、この条件に変える）。
- **衛星の測定の誤りの修正**（§3.1）: `measureAt` の層に、カードの種類（`pe-face-satellite` など）を付ける。
- **折り返し**: 「Launch/Turn」のような「/」でつながった語は、途中で折り返せず、行の収まりが悪くなることがある（案の文を詰める途中で、R019 だけ他より縮小率が低くなった）。`effectTextHtml` で「/」の後に `<wbr>` を足すかは、実装 PR で効果を測って決める（案の文は、足さなくても 0.85 以上）。
- `faceText` は日本語にも訳が要る（§4）。

### 4. 日本語訳の方針

- **日本語は、002 の日本語（印刷版の文）そのまま**。作者の回答（2026-12-05）。意訳した名前にも、002 の日本語名を当てる（例: Fore Broadcaster → 前方広域送信機）。
- **短縮した英語の文にも、日本語では元の全文を当てる**。日本語は面の枠に収まるので、省略しない（測定: 002 の日本語を面に重ねたときの縮小率は、効果文 139 面で最小 0.68 = P038 と R005 系。名前も 1 行で最小 0.67 = P016。どれも 0.4 の下限の上）。
- `build/translations-ja.csv`（`npm run build:translations-ja`）の作り方に入れること:
  1. 列は今のまま（`english, japanese, cards, kind`）。
  2. 面の短縮の文（`faceText`）の行を足す。`english` = 短縮の英語（面の文）、`japanese` = **全文の日本語**（002 の効果文の日本語）、`kind` = `Project card effect (card face)` などの種類名。
  3. 全文の英語（`text`）の行も、今までどおり残す（欄に出る英語の全文の訳）。日本語は同じなので、面の文と全文が同じ文字列になり、欄に出ない（§3.4）。
  4. 名前の行は、新しい英語名（意訳）が `english` になり、`japanese` は 002 の日本語名。
  5. 行数は、今の 290 行（英語の原文ごとに 1 行）が、名前の入れ替え（同数）と短縮の 13 行で、**303 行**になる。
  6. 文中の印は、日本語でも英語の印（`[Maya]`・`[Budget]`・`[Fuel]`・`[Land]`・`[Sea]` など）に揃える。画面がアイコンに置き換えるのは英語の印だけのため、002 の `[マヤ]` などは CSV に書くときに置き換える（アイコンの無い `[配備コスト]` は角括弧を外す。002・017 の文は変えない）。
- **訳を入れる時期**: BGA の公式文書（[Translations](https://en.doc.boardgamearena.com/Translations)、[Studio FAQ](https://en.doc.boardgamearena.com/Studio_FAQ)）は、翻訳をゲームの**ベータ入り後または公開後**にコミュニティの翻訳画面で入れると書いている。Studio の段階で訳を入れる方法、一括の取り込み（po・csv・API）、自動入力の決まりは、文書に書かれていない（メインエージェントが確認、2026-12-05）。**よって、日本語訳の入力は、翻訳画面が使えるようになってから（ベータ入りの後の見込み）にする。**
  - Studio では、URL に `&dummyTranslations` を付けると、翻訳の対象の文が «» で囲まれて表示される。これで、翻訳の対象にしたつもりの文（名前・面の文・欄の全文）が漏れなく `_()` を通っているかを、入力の前に確かめられる（§5）。
  - 公式文書には、翻訳の対象の文を変えると既存の訳が失われる、という注意（Post-release のページ）がある。**英語の文（名前・面の文・全文）は、訳を入れる前に確定する**。この仕様書の案の確認（Q1・Q2）と 002 の確認（作者の作業 7）を、翻訳の入力の前に済ませる。
- **ブラウザでの入力をエージェントが手伝う案**（Q6。翻訳画面が使えるようになったとき）。303 行を手で入れるのは手間なので、次のどちらかで、エージェントが `translations-ja.csv` の行を 1 件ずつ入れる。
  - **案 X: Claude in Chrome をつなぐ**。作者が自分の Chrome に拡張機能（Claude in Chrome）を入れ、BGA にログインした状態で、翻訳画面のタブをエージェントに操作させる。作者のログイン状態をそのまま使えるので、認証情報はエージェントに渡らない。
  - **案 Y: エージェントが開いた Chrome に、作者がログインする**。エージェントが専用のプロファイルで Chrome を起動し（`tools/preview/chrome-driver.mjs` と同じ DevTools Protocol）、翻訳画面を開く。作者が、その窓で BGA に**手でログイン**する（パスワードをエージェントに伝えない）。ログイン後は、エージェントが残りを自動で入力する。
  - どちらも、(1) 認証情報（パスワード・Cookie）をリポジトリ・ログ・会話に出さない、(2) 入力した行を保存して再読み込みしたあとの表示で確認する、(3) 翻訳画面の仕様（1 件ずつか、まとめてか。保存の方法）が分かるまで細部は決めない、(4) 規約上の問題（自動入力が許されるか）は作者が BGA に確認してから行う（公式文書に決まりが無いため）。暫定案: 案 X が使える環境なら案 X、そうでなければ案 Y。
- `docs/tasks.md` の作者の作業 20 の時期と書き方を、この方針に合わせて直した（この PR で）。

### 5. 確認（実装 PR で行う）

#### 5.1 検査・撮影

- `npm run build:bga-cards`（全 99 面を作り直す）→ `npm run build:sprites -- --faces`（コミットするスプライトの差し替え。P の面だけが変わる）→ `npm run check:sprites`（1 ファイル 2 MB 以下、総量 15 MB 以下）。
- `npm run build:bga-cards -- --sheet`（全カードの一覧画像）で、**99 面すべての中央の段と効果アイコンの枠を目で確認する**。確認する点: タグの字が欠けない、3 アイコンが枠にぶつからない、炎・タグ・カプセルが重ならない、効果アイコンが左の角に触れない。試作の 4 枚以外で崩れる面があれば、寸法（§1.1）を直す。
- `npm run preview:shots`: 全面の見本（`?demo=faces`。英語・疑似翻訳）、4 枚積みのロケット、手札・トレイ・ツールチップ（短縮したカード P038・P034・R005・R016 を含む）を撮って、自分で見る。
- `npm run check:ui`:
  - 9 番「カードの文字の収まり」（`scrollWidth ≤ clientWidth`、`scrollHeight ≤ clientHeight`）が、手札・ロケット・ツールチップで違反 0。**疑似翻訳（約 1.4 倍）でも違反 0**（短縮した文の約 1.4 倍でも枠に収まる）。
  - **10 番「文字の縮小率の下限」（新規）**: 英語の面で、名前が 1 行で縮小率 0.85 以上、効果文（プロジェクト・衛星・アクション）が 0.8 以上。**違反 0**（今は名前 43 件・効果文 16 面。案の適用で 0）。日本語・疑似翻訳には掛けない（日本語は §4 の測定のとおり下限の上、疑似翻訳は長さを 1.4 倍にするため）。
  - ツールチップの検査（`TIP`）: 短縮したカード（P038 など）のツールチップで、欄に全文が出て、画面に収まり、対象を覆わない。短縮の無いカード（P003 など）で欄に全文が出ない。
- **翻訳の対象の確認**: Studio で `&dummyTranslations` を付けて開き、名前・面の文・欄の全文の 3 つが «» で囲まれて表示されること（`_()` を通っていること）を確かめる。短縮したカードでは、面が «短縮の文»、欄が «全文» になる。日本語訳が無い今は、これで十分（訳の入力は §4 のとおり後）。プレビューでは `?pseudo=1` で代用する。
- `npm run lint`・`npm run test:js`・（PHP の）テストを通す。純粋な部分は `tests/js/` で検証する: `centerRowLayout()` の左右・上下の関係、`faceText` の選択（`faceText ?? text`）、欄の全文を出す判定（`faceText !== text`）、衛星の測定の層のクラス。

#### 5.2 実装の分け方

| PR | 範囲 |
| --- | --- |
| 1 | 面の改訂（§1）: 生成の道具・99 面・スプライトの差し替え・テスト。画面のコードは変えない |
| 2 | 英語名の意訳（§2）と効果文の短縮（§3）: 002・生成物・PHP・テスト・ルールブックの例・表示・`measure:faces`・`check:ui` 10 番・`translations-ja.csv` の作り方（§4）・衛星の測定の修正・ドキュメントの注記を「変更済み」に |

PR 1 と PR 2 は独立している（面と文字は別）。PR 1 の一覧で作者が配置を確かめる（015 の作業 22 と同じ。作業 25 の確認と合わせる）。

## エッジケース

- **タグの字の幅が広い番号**（試作で P003 は 9.64 mm、P051 は 9.0 mm）: タグの幅 11.9 に左右 1.1 mm の余白。四隅の切り（1.1）とは字が干渉しない（字の高さ 2.7 に対し、切りは角から 1.1）。
- **効果アイコンが広い・大きいカード**: 左の角を切っても、絵は中央に置く（1.6 mm の余白）。一覧で触れる面があれば、そのカードだけ拡大率を下げる（015 のエッジケースと同じ）。
- **名前が意訳で基準ぎりぎりのもの**（案の最小は P056 の 0.88、P063 の 0.88、P011 の 0.88）: BGA の書体で測り直して 0.85 を下回れば、案を直す（実装 PR）。
- **面の文と全文が日本語で同じ**: 欄に全文を出さない（§3.4）。日本語訳がまだ無い間は、面が短縮の英語、欄が全文の英語になる。
- **短縮した文の疑似翻訳（約 1.4 倍）**: 縮小率の下限 0.4 の上で収まる（案の最小 0.85 の 1.4 倍長の文でも、015 の `check:ui` 9 番と同じ水準）。収まらなければ枠で切って検査が失敗し、案を直す。
- **同じ英語の名前・文が別のカードにある**: 今も翻訳は原文ごとに 1 行（`translations-ja.csv` は `/` でつなぐ。015 の方針どおり）。案に重複は無い。
- **R005 の 4 色**: 同じ英語の文（短縮も同じ）。翻訳の行は 1 行。
- **訳が入ったあとに英語の文を直す**: 訳が失われる（公式文書の注意）。直す場合は、日本語の訳を入れ直す作業が増えることを前提にする。
- **観戦者・リプレイ・ダークテーマ・小さなカード**: 015 のとおり（変えない）。

## 未確定事項

作者の方針は「回答が無い項目は案で了承」。Q1・Q2 は作者に表を見てもらう（案は §2.3・§3.3）。

| No. | 質問 | 暫定案 | 回答 |
| --- | --- | --- | --- |
| Q1 | 英語名の意訳（§2.3。46 枚）の案でよいか。迷う案: (1) P050 / P051 の Eurafrica / Amerasia Relay（Network を省き、実在の合成語を使う）、(2) P053 / P054 を Right / Left Antenna にする（面舵・取舵の船の語を落とす）、(3) P060 / P061 の略号 N. Sea / S. Russia Relay、(4) P062 / P063 の Dish（Antenna の同義語）、(5) P006 Budget Broker / P007 Ace Negotiator、(6) P081 Hohmann Burn（Booster をやめる）、(7) 対の揃えのために基準を満たす P001・P054・P080 も変える | 表のとおり | 案で了承（2026-12-05） |
| Q2 | 効果文の短縮（§3.3。13 文・16 面）の案でよいか。短縮の決まり（§3.2）でよいか | 表のとおり | 案で了承（2026-12-05）。のち作者の指摘（2026-12-09）で、「…」を付けず効果が完結する文に改めた |
| Q3 | 面の短縮の文が、ツールチップの欄の全文と違うとき（英語）、全文を欄に出す（日本語では同じなので出さない）。この見せ方でよいか | §3.4 のとおり | 案で了承（2026-12-05） |
| Q4 | 衛星（S001 など）・褒賞・アクションの面のカード番号の字も大きくするか | 変えない（スペースを面ごとに見る必要があり、作者の指示はプロジェクトカードの中央の段を指す） | 案で了承（2026-12-05） |
| Q5 | アクションの本文・ボーナスは基準（0.8）を満たすので短縮しない（最小は A004 のボーナス 0.83）。それでよいか | 短縮しない | 案で了承（2026-12-05） |
| Q6 | 日本語訳の入力の進め方（§4）。翻訳画面が使えるようになってから、案 X（Claude in Chrome）か案 Y（エージェントが開いた Chrome に作者がログイン）で、エージェントが入力を手伝う。どちらにするか。自動入力の規約上の可否を作者が BGA に確認するか | 案 X が使えれば X、なければ Y。可否の確認は作者 | 案で了承（2026-12-05） |
| Q7 | 名前を変えても `name_id`（効果の識別子）は変えない。それでよいか（`aviation_engineer` のまま Air Engineer など） | 変えない | 案で了承（2026-12-05） |
| Q8 | 英語名・短縮の案の確認は、作者の作業 7（英語のカード文の確認）に含める。翻訳の入力（作業 20）の前に済ませる（訳が入ったあとに英語を直すと訳が失われる） | 含める | 案で了承（2026-12-05） |

## 受け入れ条件

- [ ] 面の改訂（§1）が、全 99 面で一覧に出て、作者が確認している（カプセルが一重で 3 アイコンが 2.0 倍、タグが角を切った形で大きい、効果アイコンの枠が左右対称。タグ・アイコンが欠けたり重なったりしない）。
- [ ] 試作の 4 枚（P003・P038・P051・P067）の寸法が実装の面と一致する（`centerRowLayout()` のテスト）。
- [ ] `npm run check:sprites` が通る。
- [ ] 英語名 46 件が、002・`card-info.js`・`CardTextMarks.php`・`ProjectCards.php`・テスト・ルールブックの例で一致している。`git grep -F` で旧名が残っていない（履歴の言及を除く）。
- [ ] 英語の面で、名前が 1 行で縮小率 0.85 以上、効果文が 0.8 以上（`check:ui` 10 番。違反 0）。
- [ ] 短縮した 13 文が 002 の「カード面の英語の文」の列にあり、`card-info.js` の `faceText`（翻訳されるゲッター）になっている。
- [ ] 短縮したカードのツールチップの欄に全文が出る。短縮の無いカードでは出ない。翻訳後に面の文と全文が同じになる場合は出ない。
- [ ] 衛星の測定の層に種類のクラスが付き、衛星の縮小率が実際の値になっている（R005 が約 0.62 になる）。
- [ ] `build/translations-ja.csv` が 303 行（名前は新しい英語名、短縮の文の日本語は全文）。
- [ ] `check:ui`（9 番・10 番・ツールチップ。疑似翻訳を含む）の違反 0。`npm run lint`・`npm run test:js`・PHP のテストが通る。`npx -y markdownlint-cli2 "docs/**/*.md"` がエラーなし。
- [ ] Studio で `&dummyTranslations` を付け、名前・面の文・欄の全文が «» で表示される（翻訳の対象になっている）。
- [ ] 日本語訳の入力は、翻訳画面が使えるようになってから（作業 20。この仕様書の承認・実装の範囲外）。

## 実装メモ（PR 2。I-25。2026-12-05）

- **英語名・短縮の文**: 002 の 5.1〜5.3 の名前 46 件を §2.3 の案に変え、効果文の表（5.1〜5.3・6.1・6.2）に「カード面の英語の文」の列を足した（13 文・16 面）。`scripts/lib/card-spec.mjs` が列を読み（`faceEn`）、`card-strings.mjs` の `faceText` が翻訳の対象の文に加わり、`card-info.js` の `get faceText()`・`CardTextMarks.php`・`build/translations-ja.csv`（303 行。日本語は 002 の全文）を生成する。`ProjectCards.php`・テスト・ルールブックの例（p20 の P056、p16-17 と `docs/publishing/rulebook-en.md` の P052）の旧名も直した。
- **表示**: `card-face-text.js` の `faceTextOf`（`faceText ?? text`）、`card-text.js` の `showFullText`（`faceText !== text`）。衛星の測定の層に `pe-face-<group>` を付けた（FaceItem に `group` を足した）。
- **測定**: `npm run measure:faces`（`tools/preview/measure-faces.mjs`）。`check:ui` の 10 番は同じ測定を使う。名前は `white-space: nowrap` の 1 行、効果文は折り返しを許す。
- **測定の結果**（Chrome headless の書体）: 名前（プロジェクト 99）の最小は 0.85（P019 Fleet Commander。原本の名前で、意訳の対象外）、効果文（プロジェクト・衛星・アクション）の最小は 0.82（P024）。衛星の最小は 0.85（R018）で、R005 は 0.90（誤り修正前の 0.47 から）。案の最小は P056 の 0.87（案の表は 0.88。0.01 の差）。基準未満は 0 件で、案は直していない。P037 は 0.95、P058 は 0.99、P059 は 1.00。
- **`<wbr>`**（§3.5）: 「/」の後（文字と文字の間だけ）に `<wbr>` を足して全面を測ったが、縮小率は 168 面すべて変わらなかった（R019 は 0.90 のまま）。**足さない**ことにした。
- 名前が基準ぎりぎりのもの（P019 の 0.85、P056 の 0.87、P011 の 0.88、P063 の 0.89）は、BGA の書体で測り直す（作者の作業 25 の確認と合わせる）。
- **ツールチップ（narrow）**: 全文を欄に出すカードが増え、390 px で手札の P001 などのツールチップが高さに収まらなくなった（`check:ui` 7 番で検出）。画像を左・文を右に置く形の画像の幅に 110・96 px を足し（`Tips.js`）、160 px 以下では見出しと値を横に並べる（`.pe-tip-dense`）ことで収めた。疑似翻訳でも収まる。
- 検査: `check:ui` 全体は 553 ページで違反 0（768 px の 4 見本が一度「描画が終わらない」になったが、単独で再実行して 0）。PHP の単体 769・結合 314 のテストが通る。
