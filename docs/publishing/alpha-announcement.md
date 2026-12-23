# Public Alpha の告知文（BGA のレビュアーに試遊を頼む）

2026-12-22 に BGA の Public Alpha になった。BGA のレビュアーに試遊を頼むための英語の文面と、日本語訳、投稿の前後にすることをまとめる。

**状態: 投稿済み（2026-12-23）。**

- 文面 A: BGA のグループ「BGA Reviewers」へ投稿した（案のまま）。
- 文面 B: フォーラムの Alpha games へ投稿した: <https://forum.boardgamearena.com/viewtopic.php?t=52997>

文面 B は、投稿の前に次の 2 か所を直した（下の文面は投稿したもの）。

1. 条件を満たさない人の案内を、「返信かメッセージをくれれば、ゲームの専用グループへ招待する」に直した。理由: BGA の Public Alpha のメールの案内では、条件を満たさない人を招待するのは作者で、招待先はゲームの専用グループ。「3 回以上のプレイ」は公式の案内（固定投稿 2 つとメール）に見当たらなかった。
2. 不具合の報告先を、このスレッドからゲームのバグ報告のページに直した。理由: フォーラムの決まりに、このフォーラムに不具合を書かず、バグの報告のページに書くようにとある。

## 公開版への反映

投稿の前に、修正（#85〜#88）を公開版へ反映した（[tasks.md](../tasks.md) の作業 26。2026-12-23、版 261223-0029）。手順は [development/cicd.md](../development/cicd.md)。

## 告知先

| 場所 | URL | 注意 |
| --- | --- | --- |
| BGA のグループ「BGA Reviewers」 | <https://boardgamearena.com/group?id=5110878> | 文面 A を使う |
| フォーラムの Alpha games | <https://forum.boardgamearena.com/viewforum.php?f=240> | 文面 B を使う。投稿前に固定投稿 <https://forum.boardgamearena.com/viewtopic.php?t=15392> の決まりを読む |

貼るリンクはレビュアー用のページ <https://boardgamearena.com/reviewer?game=projectedgeworth>。ゲームのページは貼らない。

### レビュアーの条件とベータの条件

- レビュアーの条件: 50 種類以上のゲームを遊んだ、通算 750 回以上、登録 5 か月以上、主な言語が英語、評判 100 %。
- 条件を満たさない人は、作者がゲームの専用グループ <https://boardgamearena.com/group?id=21928328> へ招待する。
- ベータに進む条件: レビュアーの承認 10 件以上と、出版社（作者）の了承。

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

If you do not meet the reviewer requirements, you can still help: reply here or send me a private message if you would like an invitation to the game's private group.

What helps me most:
- Rule errors, especially when several card effects trigger at the same time
- Moments when you did not know what to do next
- Anything hard to read or tap on a phone
- English card text that is unclear

Tap or hover over any card to see it enlarged with an explanation. Please report bugs and suggestions on the game's bug page, with the table number and the move number: https://boardgamearena.com/bugs?game=3209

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

レビュアーの条件を満たさない方にも手伝っていただけます。このゲームの専用グループ（非公開）への招待を希望される場合は、このスレッドに返信するか、個人メッセージを送ってください。

特に助かる報告:
- ルールの誤り。とくに複数のカードの効果が同時に発動するとき
- 次に何をすればよいか分からなかった場面
- スマホで読みにくい、押しにくい所
- 分かりにくい英語のカード文

どのカードも、タップまたはホバーすると拡大と説明が出ます。不具合と提案は、テーブル番号と手番（move）の番号を添えて、ゲームのバグ報告のページに書いてください: https://boardgamearena.com/bugs?game=3209

よろしくお願いします。
だんじり協奏曲（デザイナー・出版社）
```

## 文面 C（遊び方動画と更新の案内）

**状態: 投稿済み（2026-12-23）。** `<VIDEO URL>` は動画の URL に置き換えて投稿した（このリポジトリは公開なので、ここには書かない）。

- フォーラム: 文面 B のスレッドへの返信（案のまま）: <https://forum.boardgamearena.com/viewtopic.php?p=276579#p276579>
- BGA のグループ「BGA Reviewers」: 新しい投稿。単独では何のゲームか分からないため、1 文目を「I have made a how-to-play video for the BGA version of PROJECT EDGEWORTH.」に変えた。

```text
Hello reviewers,

I have made a how-to-play video for the BGA version. It is in English with subtitles, and takes about 13 minutes. It covers the rules and the controls together, on the real game screen:

<VIDEO URL>

You can use the chapters to jump to one part, for example "Orbit" (8:05) or "Reading a Project card" (10:41).

I have also updated the game (version 261223-0721):
- The link cost details no longer show the pioneer cost as 0
- When you choose an area to link, you can now also tap your satellite above it
- The mark on a used card is now on its gear icon

If something is still unclear after the video, please tell me here.

Thank you!
Danjiri Concerto (designer and publisher)
```

### 文面 C の日本語訳

```text
レビュアーの皆さん、こんにちは。

BGA 版の遊び方動画を作りました。英語音声・英語字幕で、約 13 分です。実際のゲーム画面を使って、ルールと操作をまとめて説明しています。

<VIDEO URL>

章を使って、見たい所へ飛べます。たとえば「Orbit」（8:05）や「Reading a Project card」（10:41）です。

ゲームも更新しました（版 261223-0721）:
- 通信確立の費用の内訳で、先駆コストが 0 と表示されなくなりました
- 通信確立する区域を選ぶとき、その上にいる自分の衛星をタップしても選べるようになりました
- 使用済みのカードの印が、歯車のアイコンの上に出るようになりました

動画を見ても分かりにくい所があれば、ここで知らせてください。

よろしくお願いします。
だんじり協奏曲（デザイナー・出版社）
```

## 文面 D（X のお知らせ、日本語）

**状態: 投稿済み（2026-12-23）。** <https://x.com/danjiriconcerto/status/2135657843407945910>

だんじり協奏曲の X に、画像付きで投稿した。一般の人はまだ遊べないので、ゲームページのリンクは入れていない。作者の決定（2026-12-23）で、X でのテストプレイヤーの募集はベータまでしない。画像は `EDGEWORTH_bga_alpha_x_ja.png`（動画と同じく、このリポジトリの外に置く）。X の投稿文の書き方（作者の指定）: 読点を使わず、絵文字を使う。ゲーム名のハッシュタグは付けない。

```text
『PROJECT EDGEWORTH』のBoard Game Arena（BGA）版がパブリックアルファになりました🎉

現在BGAのレビュアーの皆さんとテスト中です🛰️
だれでも遊べるパブリックベータに向けて仕上げを進めています🚀

ベータ版をお楽しみに✨

#BoardGameArena #ボドゲ
```

## ゲームページの動画欄への登録

**状態: 登録済み（2026-12-23）。** 限定公開の動画でも、サムネイルの表示とページの中での再生ができることを確かめた。このリポジトリは公開なので、動画の URL はここに書かない。

レビュアーはゲームページでルールを確かめるので、動画の URL が決まったら、ゲームページ <https://boardgamearena.com/gamepanel?game=projectedgeworth> の「動画」欄にも登録する（2026-12-23 に画面で確認した仕様）。

- 「追加」から、URL・説明・言語を入れて送る。ビルドは要らない。紙版の動画（日本語・英語）は登録済み。
- 入力の案: 説明 `How to play on BGA (rules + controls, 13 min)`、言語は英語。
- 追加の画面の方針は「ショップ・商業的なリンク・スポンサー付きのリンク・オンラインプレイは不可、質の高い内容であること」。限定公開の動画を禁じる記載はない。
- サムネイルは動画の ID から YouTube の画像を読み、再生はページの中の YouTube の埋め込みで行う。YouTube 側の「埋め込みを許可する」をオンにしておく。
- 登録した後、サムネイルの表示とページの中での再生を確かめる。

## 投稿の前に確かめること

- [x] 公開版に反映した修正を確かめた（作業 26。Studio へのマージだけでは公開版は変わらない）。
- [x] レビュアー用のページ <https://boardgamearena.com/reviewer?game=projectedgeworth> を開ける。
- [x] 初期設定のオプションが文面どおり（盤面の配置 Standard (Earth)、褒賞カード Initial Game、衛星プラン MOON）。
- [x] **仕様書 017 のツールチップの修正が公開版に入っている。** 入っていなければ、「Tap or hover over any card to see it enlarged with an explanation.」の 1 文は正しくないので、文面 A・B と日本語訳から消す（「Please report bugs …」は残す）。
- [x] 公開版に分かっている問題は残っていないので、「Known issues」の行は足していない。
- [x] 文面 B は、固定投稿の決まりに合っている。

## 投稿の後にすること

- 招待の希望（フォーラムの返信・メッセージ）が来たら、作者かエージェントがゲームの専用グループへ招待する。
- 不具合の報告は、テーブル番号と手番の番号をもとに確かめる。番号が無ければ聞く。
- 直して公開版に反映したら、同じスレッドに書く。
- 受けた報告と対応は [tasks.md](../tasks.md) に記録する。
- 投稿した日と場所、文面の変更点を、この文書に書き足し、冒頭の状態を直す。
