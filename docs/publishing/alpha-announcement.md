# Public Alpha の告知文（BGA のレビュアーに試遊を頼む）

2026-12-22 に BGA の Public Alpha になった。BGA のレビュアーに試遊を頼むための英語の文面と、日本語訳、投稿の前後にすることをまとめる。

**状態: 未投稿の案。投稿は作者が自分で行う。**

## 投稿の順番の案

次の順に公開版へ反映してから投稿する。

1. カード面の数字の修正（`fix/card-face-numbers`、タスク I-29）
2. 前の選択の画面が残る不具合の修正（[tasks.md](../tasks.md) の N-19）
3. ツールチップの不足の解消（仕様書 017、タスク I-28）

理由は次のとおり。

- 試遊を頼んだ後に、分かっている問題の報告が重なるのを避ける。
- 数字の修正を最初にする。今の公開版は、プロジェクトカード 18 枚の面に印刷前の古い数字が出ていて、遊び方の判断を誤らせる（請求されるコスト・名声は正しい）。
- ツールチップは、BGA の審査で「ベータの前に足すこと」とされている。

急ぐなら、1 だけを反映して先に投稿してもよい。その場合は「投稿の前に確かめること」に従って文面を直す。

main へのマージで更新されるのは Studio だけ。公開版（アルファ）への反映は、Studio の Manage game のページでビルドして配備する（[tasks.md](../tasks.md) の作業 26）。遊んでいる卓が多い時間帯には出さない。

## 告知先

| 場所 | URL | 注意 |
| --- | --- | --- |
| BGA のグループ「BGA Reviewers」 | <https://boardgamearena.com/group?id=5110878> | 文面 A を使う |
| フォーラムの Alpha games | <https://forum.boardgamearena.com/viewforum.php?f=240> | 文面 B を使う。投稿前に固定投稿 <https://forum.boardgamearena.com/viewtopic.php?t=15392> の決まりを読む |

貼るリンクはレビュアー用のページ <https://boardgamearena.com/reviewer?game=projectedgeworth>。ゲームのページは貼らない。

### レビュアーの条件とベータの条件

- レビュアーの条件: 50 種類以上のゲームを遊んだ、通算 750 回以上、登録 5 か月以上、主な言語が英語、評判 100 %。
- 条件を満たさない人も、レビュアーのグループへの招待を受ければ遊べる（承認の票は入れられない）。
- ベータに進む条件: レビュアーの承認 10 件以上と、出版社（作者）の了承。承認には 3 回以上のプレイが要る。

## 文面 A（グループ用）

```text
Hello reviewers,

PROJECT EDGEWORTH is now in Public Alpha, and I would be grateful for your help testing it.

You run an organization that builds a satellite network. Each round, everyone secretly chooses one of five Action Cards: Budget, Deploy, Launch / Turn, Establish Link, Proposal. Only the chosen actions are carried out, but every player may perform them, and the players who chose an action also gain its bonus. At the end of the round, your satellites move on their own and burn fuel, and a satellite that runs out lands or splashes down. You establish links with the areas below your satellites.

2-4 players, about 40-60 minutes. For a first game, the default options are recommended (Standard (Earth) board layout, Initial Game award cards, MOON satellite plan).

Play here: https://boardgamearena.com/reviewer?game=projectedgeworth

What helps me most:
- Rule errors, especially when several card effects trigger at the same time
- Moments when you did not know what to do next
- Anything hard to read or tap on a phone
- English card text that is unclear

Tap or hover over any card to see it enlarged with an explanation. Please report bugs with the table number and the move number.

Thank you!
Danjiri Concerto (designer and publisher)
```

### 文面 A の日本語訳

```text
レビュアーの皆さん、こんにちは。

PROJECT EDGEWORTH が Public Alpha になりました。テストを手伝っていただけるとうれしいです。

あなたは衛星網を築く組織を率います。各ラウンド、全員が 5 枚のアクションカード（予算発行、配備、打ち上げ / 転回、通信確立、企画）から 1 枚を秘密裏に選びます。実行されるのは選ばれたアクションだけですが、全員が実行でき、そのアクションを選んだプレイヤーはボーナスも得ます。ラウンドの終わりに、衛星は自動で進んで燃料を消費し、燃料が切れた衛星は着陸 / 着水します。通信確立するのは、衛星の下の区域です。

2〜4 人、約 40〜60 分。初めてのゲームには初期設定のオプション（盤面の配置は Standard (Earth)、褒賞カードは Initial Game、衛星プランは MOON）がおすすめです。

こちらで遊べます: https://boardgamearena.com/reviewer?game=projectedgeworth

特に助かる報告:
- ルールの誤り。とくに複数のカードの効果が同時に発動するとき
- 次に何をすればよいか分からなかった場面
- スマホで読みにくい、押しにくい所
- 分かりにくい英語のカード文

どのカードも、タップまたはホバーすると拡大と説明が出ます。不具合は、テーブル番号と手番（move）の番号を添えて知らせてください。

よろしくお願いします。
だんじり協奏曲（デザイナー・出版社）
```

## 文面 B（フォーラム用）

題名:

```text
[Alpha] PROJECT EDGEWORTH: launch satellites and build an orbital network (2-4 players)
```

本文:

```text
Hello reviewers,

PROJECT EDGEWORTH is now in Public Alpha, and I would be grateful for your help testing it.

You run an organization that builds a satellite network. You equip your satellites with Project cards, launch them from your launch base, and establish links with the areas below them to earn fame.

How a round works:
1. Planning: everyone secretly chooses one of five Action Cards: Budget, Deploy, Launch / Turn, Establish Link, Proposal. Then all cards are revealed. Except for Budget, you cannot choose the same card two rounds in a row.
2. Actions: only the chosen actions are carried out, but every player may perform them. The players who chose an action also gain its bonus.
3. Orbit: your satellites move on their own and burn fuel. Satellites sharing an area have a near miss and burn extra fuel. A satellite that runs out of fuel lands or splashes down.

The game ends after a round in which a player has all five satellites active or has placed all 16 link cubes. The player with the most fame wins.

2-4 players, about 40-60 minutes. For a first game, the default options are recommended (Standard (Earth) board layout, Initial Game award cards, MOON satellite plan).

Play here: https://boardgamearena.com/reviewer?game=projectedgeworth

If you do not meet the reviewer requirements, you can still play if you are invited to the BGA Reviewers group, but you cannot cast an approval vote. An approval vote needs at least 3 plays.

What helps me most:
- Rule errors, especially when several card effects trigger at the same time
- Moments when you did not know what to do next
- Anything hard to read or tap on a phone
- English card text that is unclear

Tap or hover over any card to see it enlarged with an explanation. Please report bugs in this thread with the table number and the move number.

Thank you!
Danjiri Concerto (designer and publisher)
```

### 文面 B の日本語訳

```text
題名: [Alpha] PROJECT EDGEWORTH: 衛星を打ち上げて軌道上のネットワークを築く（2〜4 人）

レビュアーの皆さん、こんにちは。

PROJECT EDGEWORTH が Public Alpha になりました。テストを手伝っていただけるとうれしいです。

あなたは衛星網を築く組織を率います。衛星にプロジェクトカードを配備し、発射拠点から打ち上げ、衛星の下の区域を通信確立して名声を得ます。

ラウンドの流れ:
1. 計画: 全員が 5 枚のアクションカード（予算発行、配備、打ち上げ / 転回、通信確立、企画）から 1 枚を秘密裏に選び、一斉に公開します。予算発行以外は、同じカードを 2 ラウンド続けて選べません。
2. アクション: 選ばれたアクションだけを行いますが、全員が実行できます。そのアクションを選んだプレイヤーはボーナスも得ます。
3. 循環: 衛星は自動で進み、燃料を消費します。同じ区域にいる衛星はニアミスして、燃料を余分に消費します。燃料が切れた衛星は着陸 / 着水します。

いずれかのプレイヤーの衛星が 5 機とも稼働中になるか、通信確立のキューブ 16 個を置き切ったラウンドの終わりに、ゲームが終わります。名声が最も多いプレイヤーの勝ちです。

2〜4 人、約 40〜60 分。初めてのゲームには初期設定のオプション（盤面の配置は Standard (Earth)、褒賞カードは Initial Game、衛星プランは MOON）がおすすめです。

こちらで遊べます: https://boardgamearena.com/reviewer?game=projectedgeworth

レビュアーの条件を満たさない方も、BGA Reviewers のグループに招待されれば遊べます（承認の票は入れられません）。承認の票には 3 回以上のプレイが必要です。

特に助かる報告:
- ルールの誤り。とくに複数のカードの効果が同時に発動するとき
- 次に何をすればよいか分からなかった場面
- スマホで読みにくい、押しにくい所
- 分かりにくい英語のカード文

どのカードも、タップまたはホバーすると拡大と説明が出ます。不具合は、テーブル番号と手番（move）の番号を添えて、このスレッドに書いてください。

よろしくお願いします。
だんじり協奏曲（デザイナー・出版社）
```

## 投稿の前に確かめること

- [ ] 公開版に反映した修正を確かめた（作業 26。Studio へのマージだけでは公開版は変わらない）。
- [ ] レビュアー用のページ <https://boardgamearena.com/reviewer?game=projectedgeworth> を開ける。
- [ ] 初期設定のオプションが文面どおり（盤面の配置 Standard (Earth)、褒賞カード Initial Game、衛星プラン MOON）。
- [ ] **仕様書 017 のツールチップの修正が公開版に入っている。** 入っていなければ、「Tap or hover over any card to see it enlarged with an explanation.」の 1 文は正しくないので、文面 A・B と日本語訳から消す（「Please report bugs …」は残す）。
- [ ] 公開版に分かっている問題が残っていれば、次の該当する行を「What helps me most」の前に足す。

```text
Known issues (no need to report these):
- Some Project card faces show old numbers. The costs and fame actually applied are correct.
- Rarely, the player who confirmed a choice last still sees the previous choice screen. Reloading the page fixes it.
- Card effect text can be too small to read on phones with a low screen.
```

- [ ] 文面 B は、固定投稿の決まりに合っている。

## 投稿の後にすること

- 不具合の報告は、テーブル番号と手番の番号をもとに確かめる。番号が無ければ聞く。
- 直して公開版に反映したら、同じスレッドに書く。
- 受けた報告と対応は [tasks.md](../tasks.md) に記録する。
- 投稿した日と場所、文面の変更点を、この文書に書き足し、冒頭の状態を直す。
