# 018: BGA 版の遊び方動画（英語）

| 項目 | 内容 |
| --- | --- |
| ステータス | Approved |
| 対応タスク | I-30 |
| 作成日 | 2026-12-23 |
| 関連仕様書 | 001（ゲームルール）、008（アナログ特有の操作の BGA での表現）、014（UI の再設計） |

## 目的

BGA で初めて PROJECT EDGEWORTH を遊ぶ英語話者が、この 1 本を見れば最初のゲームを始められる動画（約 13 分）の内容と作り方を決める。
中心は、そのまま音声合成と収録に使える英語台本である。
紙版の英語解説（31 分、<https://www.youtube.com/watch?v=Fik4noHm1Tc>）は公開済みだが、BGA の画面の操作は扱っていない。

## スコープ

- 対象: 動画の構成、英語台本（日本語訳つき）、画面の構成、BGA Studio での収録の手順、編集と音声、納品物
- 対象外
  - BGA が自動で行うことの説明（箱の中身、カードを配る、支払いの計算、キューブの置き場所の順、コマを指示に使う転回の手順、トラックの裏返しなど）
  - 初期設定以外のゲームオプション（Advanced の区域ボーナス、Player-variable の衛星プラン、Mulligan、Draft、2x3・2x2 の盤面など）の説明
  - YouTube への投稿と BGA のゲームページへの登録（完成品を作者が見た後に別に決める）
  - 日本語版の動画
  - 動画・音声・収録素材をこのリポジトリに入れること

## 仕様

### 1. Approaches（作者の回答 2026-12-23: A 案）

| 案 | 内容 | 判断 |
| --- | --- | --- |
| A | 約 12 分。ルールと操作を 1 本で説明する | 採用 |
| B | 約 5 分。操作だけを扱い、ルールは紙版の動画に任せる | 不採用。初めての人は合計 36 分見ることになる |

### 2. 動画の基本

- 話し手は Leo（視聴者の代わりの質問役、緑）と Nova（説明役、赤）。卓にはもう 1 人 Teresa（青）がいる。人物を指す代名詞は they を使う。
- 3 人の卓。ゲームオプションはすべて初期設定（Board layout: Standard (Earth)、Board size: 2x4、Award cards: Initial Game、Satellite plan: MOON、Starting hand: None、Public fame (except missions): Hidden）。根拠は `src/gameoptions.jsonc`。
- 画面は Leo の席から見せる（完成版 v1 では、47 行だけ Teresa の席の画面を使った。§8）。
- 話の順序は「何が起きるか → どこを押すか」。
- Leo の行は質問か、画面での操作の実況だけにする。

### 3. 画面の構成

- 1920×1080、30fps。
- 上の 1920×930 に BGA の画面、下の 1920×150 に字幕の帯（話者名と文）を置く。字幕の帯が BGA の画面を隠さないように、ビューポートを 1920×930、`deviceScaleFactor` を 2 にして撮る。
- 説明する場所へ拡大・移動する。撮影の解像度が 2 倍なので、2 倍までは画質を落とさずに拡大できる。
- カーソルの動きとクリックの波紋は撮影後に描く（撮影した画像にはカーソルが写らないため）。
- 字幕は 2 行までに収める。話者名の色は Leo = 緑、Nova = 赤（紙版の動画と同じ）。
- 字幕の帯は、Leo を左、Nova を右に置いて両方を常に出し、聞いている側は暗くする（紙版の動画と同じ。作者の指示、2026-12-23）。章の名前は帯の上の中央に小さく出す。
- 盤面と手札は 1 画面に入らないので、場面の移動はページのスクロールと拡大で見せる。BGA のステータスバーがスクロール時に画面の上に残るかは、収録時に確かめる。

### 4. 章と時間

| 開始 | 章 |
| --- | --- |
| 0:00 | Intro: ゲームの目的、卓の作り方（初期設定のおすすめ） |
| 1:30 | 画面の見方、カードの拡大表示（ホバー / タップ） |
| 2:45 | 発射拠点と最初の配備 |
| 4:00 | 計画フェイズ |
| 4:50 | アクション I〜V とボーナス（配備と通信確立に長めの時間） |
| 8:50 | 循環フェイズ（移動、燃料、ニアミス、着陸・着水） |
| 10:05 | 終了条件と得点計算 |
| 11:35 | カードの読み方: 種別、発動タイミング、効果の種類、効果に関わるルール |
| 13:00 | 選び直し、カードの売却、効果の順番、締め |

開始時刻は目安である。
YouTube の章の時刻は、合成した音声の長さから `engine_en.py` が書き出した値を使う。
全体の長さは 11 分 30 秒〜13 分 30 秒に収める（章の追加で上限を 13 分から延ばした。作者が承認、2026-12-23）。超えるときは、台本の行を減らす前に作者に相談する。

完成版（v1、2026-12-23）の実際の章の時刻は次のとおりである。全体は 11 分 33 秒。

| 開始 | 章 |
| --- | --- |
| 0:00 | The goal and your first table |
| 1:06 | Finding your way around |
| 2:23 | Launch base and first cards |
| 3:39 | Planning |
| 4:34 | The five actions |
| 8:05 | Orbit |
| 9:17 | The end and scoring |
| 10:41 | Last tips |

v3（カードの読み方の章を追加）の実際の時刻は次のとおりである。全体は 13 分 17 秒。

| 開始 | 章 |
| --- | --- |
| 0:00 | The goal and your first table |
| 1:06 | Finding your way around |
| 2:23 | Launch base and first cards |
| 3:39 | Planning |
| 4:34 | The five actions |
| 8:05 | Orbit |
| 9:17 | The end and scoring |
| 10:41 | Reading a Project card |
| 12:30 | Last tips |

v4（2026-12-23）は、使用済みの × の表示位置の修正（tasks.md N-22）に合わせて、× が映る 4 枚の画面（56・57・102 行）だけを差し替えた版で、時刻は v3 と同じである。収録した画面の × を、修正後のゲームの描画から取った × に置き換えて作った（撮り直しではない）。

### 5. 台本

#### 5.1 台本の決まり

- `{…}` は卓ごとに変わる値である。**収録後に実際の値へ置き換える。文の構成は変えない。** 台本にあるのは `{card}`・`{card2}`（カード名）、`{cost}`（配備コスト）、`{total}`（通信確立コストまたは合計得点。行ごとの意味は日本語訳のとおり）。
- ルールの固定値と、MOON プランの衛星名（Hammer、Retro など。`card-info.js`）はそのまま書く。
- ボタンと見出しの名前は画面の文字と同じ綴りにする。読み上げ用の文では、ローマ数字と `+1` を読み方に置き換える（§7）。
- 画面の列の「拡大」は撮影後の拡大、矢印（→）は操作の順を示す。

#### 5.2 語数

| 章 | 開始 | 行数 | 語数 |
| --- | --- | --- | --- |
| 1 | 0:00 | 9 | 182 |
| 2 | 1:30 | 11 | 214 |
| 3 | 2:45 | 11 | 187 |
| 4 | 4:00 | 8 | 129 |
| 5 | 4:50 | 31 | 549 |
| 6 | 8:50 | 11 | 188 |
| 7 | 10:05 | 12 | 218 |
| 8 | 11:35 | 16 | 276 |
| 9 | 13:00 | 7 | 109 |
| 合計 | — | 116 | 2052 |

話者ごとの語数は Nova 1700 語、Leo 352 語（Leo 17.2%）。最長の行は 29 語。語は英数字の連なりで数え、アポストロフィの短縮形と `{…}` は 1 語とする。

#### 5.3 本文

#### 第 1 章 0:00 Intro: ゲームの目的と卓の作り方

| No. | 話者 | 英語（読み上げと字幕の原文） | 日本語訳 | 画面 |
| --- | --- | --- | --- | --- |
| 1 | Nova | Welcome to PROJECT EDGEWORTH on Board Game Arena. This video covers the rules and the controls together, so you can go straight into your first game. | Board Game Arena 版 PROJECT EDGEWORTH へようこそ。この動画ではルールと操作をまとめて説明するので、見終わったらすぐに最初のゲームを始められます。 | タイトル。背景は終盤の卓の全景（盤面に衛星とキューブが並ぶ）をゆっくり拡大 |
| 2 | Leo | I've never played it, on paper or online. What's the game about? | 紙でもオンラインでも遊んだことがありません。どんなゲームですか。 | 同じ全景。話者の帯は Leo（緑） |
| 3 | Nova | You run a satellite network. You equip satellites with Project cards, launch them around the Earth, and establish links with the areas right below them. | あなたは衛星通信網を運営します。衛星にプロジェクトカードを配備し、地球を回る軌道へ打ち上げ、真下の区域を通信確立します。 | 衛星カードと配備カード → 盤面の衛星コマ → キューブの順に拡大 |
| 4 | Nova | A link is a cube of your color on the map. Links earn you fame, and whoever has the most fame at the end wins. | 通信確立すると、自分の色のキューブが盤面に置かれます。通信確立は名声になり、最後に名声がいちばん多い人の勝ちです。 | キューブの並ぶ区域を拡大 |
| 5 | Leo | So it's about where my satellites fly. | つまり、衛星がどこを飛ぶかが大事なんですね。 | 衛星コマと進行方向の矢印を拡大 |
| 6 | Nova | Exactly. It's for 2 to 4 players. Here we have three: you in green, me in red, and Teresa in blue. | そのとおりです。2〜4 人で遊びます。今回は 3 人で、あなたが緑、私が赤、Teresa が青です。 | 右のプレイヤーパネル 3 つを順に枠で囲む |
| 7 | Nova | When you create a table, you'll see the game options. For your first game, leave them all at their defaults. | 卓を作るときに、ゲームオプションが出ます。最初のゲームは、すべて初期設定のままにしてください。 | Studio の卓の作成画面のオプション欄を拡大 |
| 8 | Nova | That means a standard board, 2 by 4 region boards, the Initial Game award cards, and the MOON satellite plan, which is the same for everyone. | 標準の盤面、2×4 の地域ボード、初回向けの褒賞カード、全員共通の MOON 衛星プランになります。 | Board layout: Standard (Earth)、Board size: 2x4、Award cards: Initial Game、Satellite plan: MOON を順に囲む |
| 9 | Nova | You'll also play with no mulligan or draft, and with fame hidden until the end. Now let's open the table. | マリガンとドラフトはなく、名声は終了まで伏せられます。では卓を開きましょう。 | Starting hand: None、Public fame (except missions): Hidden を囲み、卓の画面へ切り替え |

#### 第 2 章 1:30 画面の見方とカードの拡大表示

| No. | 話者 | 英語（読み上げと字幕の原文） | 日本語訳 | 画面 |
| --- | --- | --- | --- | --- |
| 10 | Leo | There's a lot on this screen. Where do I look first? | 画面にはいろいろ出ていますね。最初にどこを見ればいいですか。 | 卓の全景 |
| 11 | Nova | Start at the top. The bar above the table tells you what you need to do, and it holds the main buttons. | まず上です。卓の上のバーに、今やることと主なボタンが出ます。 | BGA のステータスバーを拡大 |
| 12 | Nova | Under it, the round track shows the current step. It goes from Planning, through the five actions, to Orbit. | その下のラウンドトラックは、今の段階を示します。計画、5 つのアクション、循環の順です。 | ラウンドトラックを拡大し、左から右へ移動 |
| 13 | Nova | In the middle is the map. Blue areas are sea, and orange areas are land. The left and right edges connect, because the map wraps around the globe. | 中央が盤面です。青は海、オレンジは陸です。地球を一周するので、左右の端はつながっています。 | 盤面を拡大。海、陸、左右の端を順に示す |
| 14 | Nova | Beside the map you'll find the two Reward cards everyone competes for, plus the Deck and the Discard pile. | 盤面の横には、全員で競う褒賞カード 2 枚と、山札、捨て札があります。 | Rewards、Deck、Discard を順に囲む |
| 15 | Nova | Your own area is below. You have your Action cards, your two secret Missions, your five satellites, and your Hand of Project cards. | 下があなたの領域です。アクションカード、非公開のミッション 2 枚、衛星 5 機、手札のプロジェクトカードがあります。 | 自分の領域へスクロール。Action cards、Missions、衛星 5 機、Hand を順に囲む |
| 16 | Leo | The card text is small. Can I get a closer look? | カードの文字が小さいです。大きく見られますか。 | 手札の 1 枚へカーソルを寄せる |
| 17 | Nova | Point at any card and a large version appears. On a touch screen, tap it. If the card can be selected right now, press and hold instead. | カードにカーソルを合わせると拡大表示が出ます。タッチ画面ではタップします。今選べるカードの場合は、長押ししてください。 | 手札のカードにホバーしてツールチップを表示し、全体を拡大 |
| 18 | Nova | Each Project card shows its cost at the top, the fuel it adds in the middle, and its fame at the bottom. | プロジェクトカードは、上にコスト、中段に増える燃料、下に名声が書かれています。 | ツールチップのコスト、燃料、名声を順に囲む |
| 19 | Leo | And what are all these numbers next to each name on the right? | 右の名前の横に並んでいる数字は何ですか。 | 右のパネルを拡大 |
| 20 | Nova | Those panels show each player's Maya, which is the money, then Budget, cards in hand, cubes left and more. | 各プレイヤーの所持金であるマヤ、予算、手札の枚数、残りのキューブなどです。 | 自分のパネルの各アイコンにホバー |

#### 第 3 章 2:45 発射拠点と最初の配備

| No. | 話者 | 英語（読み上げと字幕の原文） | 日本語訳 | 画面 |
| --- | --- | --- | --- | --- |
| 21 | Nova | Everyone starts with 5 Project cards, 5 satellites, 16 cubes, a Budget of 15, and some Maya that depends on turn order. | 全員、プロジェクトカード 5 枚、衛星 5 機、キューブ 16 個、予算 15、席順で決まるマヤを持って始めます。 | 手札、衛星、パネルを順に示す |
| 22 | Nova | First, each player places a launch base on a land area, one at a time in turn order. All your launches start there. | 最初に、席順で 1 人ずつ発射拠点を陸の区域に置きます。打ち上げはすべてそこから始まります。 | ラウンドトラックの Setup と、光っている陸の区域 |
| 23 | Leo | I'll click a highlighted area, and then Place launch base. | 光っている区域をクリックして、Place launch base を押します。 | 区域をクリック → Place launch base をクリック |
| 24 | Leo | Does it matter which land area I pick? | どの陸の区域を選ぶかは大事ですか。 | 置かれた拠点を拡大 |
| 25 | Nova | It does. Your base counts as one of your linked areas, so think about where you'd like your network to grow. | 大事です。発射拠点の区域は通信確立した区域として数えます。どこへ網を広げたいかを考えて選びましょう。 | 拠点と周りの区域を拡大 |
| 26 | Nova | Next, everyone deploys at the same time, with the Deploy bonus included. You still pay for your cards, but this doesn't use up your Deploy card. | 次に、全員が同時に配備します。配備のボーナスも付きます。カードのコストは払いますが、II Deploy のアクションカードは使いません。 | ステータスバーの案内を拡大 |
| 27 | Leo | So I pick a card in my hand, then one of my satellites. The top bar repeats my choice. | 手札のカードを選んでから、衛星を選びます。上のバーに選んだ内容が出ます。 | 手札の {card} をクリック → Hammer (Moon) をクリック → バーを拡大 |
| 28 | Nova | Because you have the bonus, the game asks one more question before you confirm. | ボーナスがあるので、確定の前にもう 1 つ選びます。 | ステータスバーを拡大 |
| 29 | Leo | I see three buttons. Deploy another card, Draw 1 card, and No bonus. | ボタンが 3 つあります。もう 1 枚配備、1 枚引く、ボーナスを使わない、です。 | 3 つのボタンを順に囲む |
| 30 | Leo | I'll press Deploy another card, pick a second card and a satellite, then Confirm. | Deploy another card を押し、2 枚目と衛星を選んで、Confirm します。 | Deploy another card → {card2} と衛星をクリック → Confirm |
| 31 | Nova | A satellite needs at least one card before it can launch, so this first deployment really matters. | 衛星は 1 枚以上のカードがないと打ち上げられないので、この最初の配備はとても大切です。 | カードが載った Hammer を拡大 |

#### 第 4 章 4:00 計画フェイズ

| No. | 話者 | 英語（読み上げと字幕の原文） | 日本語訳 | 画面 |
| --- | --- | --- | --- | --- |
| 32 | Nova | Now round one begins. In the Planning step, everyone secretly picks one of five Action cards. | 第 1 ラウンドが始まります。計画フェイズでは、全員が 5 枚のアクションカードから 1 枚を秘密裏に選びます。 | Action cards の 5 枚を拡大 |
| 33 | Nova | They're Budget, Deploy, Launch or Turn, Establish Link, and Proposal, numbered one to five. | 予算発行、配備、打ち上げ・転回、通信確立、企画の 5 枚で、I から V の番号があります。 | I から V へ順にホバー |
| 34 | Leo | I'll click Deploy, then Confirm. | Deploy をクリックして、Confirm します。 | II Deploy をクリック → Confirm |
| 35 | Nova | Until everyone has confirmed, you can press Change my choice. Then all the cards are revealed together. | 全員が確定するまでは、Change my choice で選び直せます。その後、全員のカードが一斉に公開されます。 | Change my choice を拡大 → 公開の瞬間 |
| 36 | Nova | This is the key rule. Only the actions that somebody chose will happen, in order from one to five. | ここが大事なルールです。誰かが選んだアクションだけが、I から V の順に実行されます。 | ラウンドトラックを拡大。選ばれない段の取り消し線を示す |
| 37 | Nova | Everybody performs the main part of each of those actions. Only the players who chose it also get its bonus. | 選ばれたアクションのメインは、全員が行います。ボーナスも得られるのは、そのアクションを選んだ人だけです。 | ラウンドトラックの色の四角を拡大 |
| 38 | Leo | Those little colored squares show who gets each bonus. | 小さな色の四角で、誰がボーナスを得るかがわかるんですね。 | 色の四角にホバーして名前を表示 |
| 39 | Nova | Right. Also, you can't pick the card you used last round. It turns sideways and comes back later. Budget is the exception, and you can pick it every round. | そうです。また、前のラウンドに使ったカードは選べません。横向きになり、後で戻ります。Budget だけは例外で、毎ラウンド選べます。 | 第 2 ラウンドの計画フェイズ。横向きのカードと I Budget を順に拡大 |

#### 第 5 章 4:50 アクション I〜V とボーナス

| No. | 話者 | 英語（読み上げと字幕の原文） | 日本語訳 | 画面 |
| --- | --- | --- | --- | --- |
| 40 | Nova | Action one is Budget. Everyone gains Maya equal to their Budget. If you chose it, you gain 6 more. | アクション I は予算発行です。全員が予算と同じ額のマヤを得ます。選んだ人は、さらに 6 マヤを得ます。 | I Budget の段 → パネルのマヤが増える様子とログ |
| 41 | Leo | My Maya just went up, and I didn't press anything. | 何も押していないのに、マヤが増えました。 | 自分のパネルのマヤを拡大 |
| 42 | Nova | Action two is Deploy. You pay a card's cost and place it on one of your satellites. | アクション II は配備です。カードのコストを払い、自分の衛星に載せます。 | II Deploy の段。手札と衛星が光る |
| 43 | Leo | I choose {card} and Retro. Under the map I can see the cost, {cost} Maya, and what I'll have left. | {card} と Retro を選びます。盤面の下に、コスト {cost} マヤと残りの額が出ます。 | カードと衛星をクリック → 盤面の下のトレイのコストの行を拡大 |
| 44 | Nova | A satellite holds up to four cards, and you can't remove them later. Deploying to an active satellite, one that's already flying, costs 5 extra Maya. | 衛星 1 機に載せられるのは 4 枚までで、後から外せません。稼働中、つまりすでに飛んでいる衛星への配備は、5 マヤ多くかかります。 | 4 枚の枠 → 稼働中の衛星のコストの札 |
| 45 | Nova | Cards add fame, fuel and abilities. A satellite with Crew, Device and Software cards is worth extra points at the end. | カードは名声、燃料、能力を加えます。CREW、DEVICE、SOFTWARE がそろった衛星は、終了時に追加の名声になります。 | 3 種類のカードの種別アイコンを順に拡大 |
| 46 | Nova | If a card shows a double circle, its effect only works while its satellite is active. | カードに二重丸があれば、その効果は、載っている衛星が稼働中のときだけ働きます。 | カードの中段の 3 つのアイコンを拡大し、二重丸を囲む |
| 47 | Nova | If one of your effects can lower the cost, a button for it appears under the cost, already switched on. Check it before you confirm. | コストを下げる効果があると、コストの下にボタンが出て、最初からオンになっています。確定する前に確認してください。 | 起動の修正のボタンを拡大（出る卓で撮る） |
| 48 | Leo | Looks good. Confirm. | これでいいです。Confirm します。 | Confirm をクリック |
| 49 | Nova | With the bonus, you can deploy a second card from your hand, or draw 1 card. A card you draw now can't be deployed until later. | ボーナスでは、手札からもう 1 枚配備するか、1 枚引けます。今引いたカードは、後でないと配備できません。 | ボーナスの 3 つのボタンを拡大 → Draw 1 card |
| 50 | Leo | What if I don't want to deploy anything this time? | 今回は何も配備したくないときは、どうしますか。 | 選択前の画面の Pass を拡大 |
| 51 | Nova | Then press Pass. With the bonus, you can still draw a card. | Pass を押します。ボーナスがあれば、それでも 1 枚引けます。 | Pass → Draw 1 card の選択肢を表示し、Back で戻る |
| 52 | Nova | Action three is Launch or Turn. You do one of the two, or pass. | アクション III は打ち上げ・転回です。どちらか一方を行うか、パスします。 | III Launch/Turn の段。Launch、Turn、Pass を拡大 |
| 53 | Nova | To launch, you need a standby satellite with at least one card. You pay its launch cost, and it starts at your launch base with full fuel. | 打ち上げには、カードが 1 枚以上ある待機中の衛星が必要です。打ち上げコストを払うと、燃料満タンで発射拠点に置かれます。 | Standby の衛星と打ち上げコストを拡大 |
| 54 | Leo | I press Launch and pick my Hammer. Six arrows appear around my launch base, so I choose this direction. | Launch を押して Hammer を選びます。発射拠点の周りに矢印が 6 つ出るので、この向きを選びます。 | Launch → Hammer (Moon) → 矢印を 1 つクリック |
| 55 | Nova | You'll see a preview of the satellite. Check the direction and the cost, then Confirm. Hammer also draws you 1 Project card each time it launches. | 衛星の置き方が仮に表示されます。向きとコストを確かめて、Confirm します。Hammer は、打ち上げるたびにプロジェクトカードを 1 枚引けます。 | プレビューのコマとコストの行 → Confirm → 衛星カードの打ち上げ時の効果、増えた手札 |
| 56 | Nova | Turning is free. Keeping the same direction still counts as a turn. | 転回は無料です。同じ向きのままでも、転回に数えます。 | 別の卓の局面。稼働中の衛星を拡大 |
| 57 | Leo | So I press Turn, pick a flying satellite, choose the new direction, and Confirm. | Turn を押して、飛んでいる衛星を選び、新しい向きを選んで Confirm します。 | Turn → 稼働中の衛星 → 矢印 → Confirm |
| 58 | Nova | The bonus lets you turn a flying satellite, or raise your Budget by 1. It can never launch one. | ボーナスでは、飛んでいる衛星を転回するか、予算を 1 上げられます。打ち上げはできません。 | ボーナスの画面。Turn、Budget +1、Pass を拡大 |
| 59 | Nova | Action four is Establish Link. This is how your network grows. You link an area directly below one of your flying satellites. | アクション IV は通信確立です。網はこれで広がります。飛んでいる衛星の真下の区域を通信確立します。 | IV Link の段。衛星の真下の区域が光る |
| 60 | Nova | The areas you can choose light up. A solid outline means you can pay. A dashed outline means you'd need to sell cards first. | 選べる区域は光ります。実線は払える区域、点線は先にカードを売る必要がある区域です。 | 実線と点線の区域を順に拡大（所持金が少ない局面） |
| 61 | Leo | I'll click this one. The line under the map says {total} Maya. | この区域をクリックします。盤面の下の行に {total} マヤと出ます。 | 区域をクリック → コストの行を拡大 |
| 62 | Nova | A sea area costs 2 and gives 1 fame at the end. A land area costs 5 and gives 2 fame. | 海の区域はコスト 2 で、終了時の名声は 1 です。陸の区域はコスト 5 で、名声は 2 です。 | 海と陸の区域を並べて拡大し、数値を重ねる |
| 63 | Nova | If other players already have cubes there, you also pay each of them 3 Maya. That's the pioneer cost. | そこに他のプレイヤーのキューブがあると、1 人につき 3 マヤも払います。これが先駆コストです。 | 相手のキューブがある区域。コストの行の Pioneer 3 を拡大 |
| 64 | Nova | When players link the same area at the same moment, they don't pay each other. | 同じ区域を同時に通信確立した人どうしは、払い合いません。 | 同じ区域にキューブが重なる場面（×2 の表示） |
| 65 | Nova | You can't link where you already have a cube or your base. You can link someone else's base area, and pay its owner. | 自分のキューブや発射拠点がある区域は選べません。他の人の発射拠点の区域は、持ち主に払えば通信確立できます。 | 自分のキューブの区域が光らないこと → 相手の拠点の区域 |
| 66 | Leo | I press Confirm, and my cube goes down. If I'd rather save my Maya, I press Pass instead. | Confirm を押すと、自分のキューブが置かれます。マヤを残したいときは、代わりに Pass を押します。 | Confirm → キューブが置かれる。選択前の Pass ボタンも示す |
| 67 | Nova | The bonus is a second link. This time you can also choose the area just ahead of a satellite, or just behind it. | ボーナスはもう 1 回の通信確立です。このときは、衛星のすぐ前やすぐ後ろの区域も選べます。 | ボーナスの画面。前後の区域が光る様子を拡大 |
| 68 | Nova | Action five is Proposal. You draw 2 Project cards, keep 1 and discard the other. | アクション V は企画です。プロジェクトカードを 2 枚引き、1 枚を残して 1 枚を捨てます。 | V Proposal の段。盤面の下の引いた 2 枚を拡大 |
| 69 | Nova | With the bonus, you draw 5 instead and keep 2. | ボーナスがあると、代わりに 5 枚引いて 2 枚を残します。 | ボーナスの画面の 5 枚を拡大 |
| 70 | Leo | I click the two I want under the map, and Confirm. | 盤面の下で欲しい 2 枚をクリックして、Confirm します。 | 2 枚をクリック → Confirm |

#### 第 6 章 8:50 循環フェイズ

| No. | 話者 | 英語（読み上げと字幕の原文） | 日本語訳 | 画面 |
| --- | --- | --- | --- | --- |
| 71 | Nova | After the actions comes the Orbit step. It applies to every flying satellite, including the ones just launched. | アクションの後は循環フェイズです。打ち上げたばかりの衛星も含め、飛んでいる全衛星が対象です。 | Orbit の段。盤面の全景 |
| 72 | Leo | Do I have to press anything to move mine? | 自分の衛星を動かすのに、何か押す必要はありますか。 | 稼働中の自分の衛星を拡大 |
| 73 | Nova | No, it all happens by itself. First, they all move 1 area in their direction. Off one side, a satellite comes back on the other. | いいえ、自動で進みます。まず全衛星が、向きの方向へ 1 区域進みます。横に出た衛星は、反対側から現れます。 | 移動のアニメーション。左右の端を越える衛星を追う |
| 74 | Nova | At the top or bottom edge, it bounces. Its direction flips, then it moves. That doesn't count as a turn. | 上下の端では跳ね返ります。向きが反転してから進みます。これは転回には数えません。 | 上端か下端で跳ね返る衛星を拡大。矢印を重ねる |
| 75 | Nova | Second, each satellite uses 1 fuel. You can read the fuel left under each satellite card. | 次に、各衛星が燃料を 1 使います。残りの燃料は、各衛星カードの下で確認できます。 | 衛星カードの下の燃料の表示を拡大。前後の値 |
| 76 | Nova | Third, check for near misses. Satellites in the same area each burn 2 more fuel, even if they're both yours. | 3 番目はニアミスの判定です。同じ区域にいる衛星は、自分のものどうしでも、燃料をさらに 2 ずつ使います。 | 2 機が同じ区域に入る瞬間と区域の強調、燃料の減り |
| 77 | Leo | So flying too close to each other is expensive. | 近くを飛びすぎると高くつくんですね。 | 同じ場面を止めて拡大 |
| 78 | Nova | It is. Last, any satellite that has used more fuel than it had lands. Reaching zero isn't enough. It has to go past it. | そうです。最後に、持っている量を超えて燃料を使った衛星は着陸します。ちょうど 0 では着陸せず、超えたときに着陸します。 | 燃料 0 の衛星（残る）→ 超えた衛星（衛星カードに戻る）を順に拡大 |
| 79 | Nova | Coming down on the sea is called a splashdown, and it pays you 10 Maya. Coming down on land pays nothing. | 海に降りることを着水と呼び、10 マヤがもらえます。陸への着陸では何ももらえません。 | 着水の場面とログの行を拡大 → パネルのマヤ |
| 80 | Leo | Do I lose the satellite? | 衛星はなくなってしまいますか。 | 戻った衛星カードを拡大 |
| 81 | Nova | No. It goes back to standby with its cards still on it, and you can launch it again with full fuel. | いいえ。カードを載せたまま待機に戻り、燃料満タンでもう一度打ち上げられます。 | Standby の表示と配備カードを拡大 |

> 注記（2026-12-25）: 78 行の「Reaching zero isn't enough. It has to go past it.」は誤り。燃料切れの判定を、燃料庫の数だけ消費したとき（画面の残りの燃料が 0 になったとき）に直したため（tasks.md N-23、001 §4-4）。v1〜v4 はこの誤りを含む。直すときは、台詞・字幕と、「燃料 0 の衛星（残る）」の画面を差し替える。差し替えの案: 「Last, any satellite with no fuel left lands.」（最後に、燃料が残っていない衛星は着陸します）

#### 第 7 章 10:05 終了条件と得点計算

| No. | 話者 | 英語（読み上げと字幕の原文） | 日本語訳 | 画面 |
| --- | --- | --- | --- | --- |
| 82 | Nova | Rounds repeat until someone has all 5 satellites flying, or has placed all 16 cubes. This is checked at the end of the Orbit step. | 誰かが 5 機すべてを飛ばすか、16 個のキューブを置き切るまで、ラウンドを繰り返します。判定は循環フェイズの終わりです。 | 5 機が稼働中の盤面 → パネルの残りキューブ |
| 83 | Nova | Then the game ends and the Final fame table appears. Cards left in your hand are sold automatically first, for 3 Maya each. | 条件を満たすとゲームが終わり、Final fame の表が出ます。先に、手札に残ったカードが 1 枚 3 マヤで自動的に売られます。 | 終了した卓。Final fame の表全体 |
| 84 | Leo | Nine rows. Where does it all come from? | 9 行あります。それぞれ何の点ですか。 | 表の左の見出し列を拡大 |
| 85 | Nova | Your Budget scores 1 fame per point, and your Maya scores 1 fame per 10. | 予算は 1 につき名声 1、マヤは 10 につき名声 1 です。 | I Budget、II Maya の行 |
| 86 | Nova | Linked areas score 2 for each land and 1 for each sea. Linking in many different regions adds more, up to 36 for all eight. | 通信確立した区域は、陸が 2、海が 1 です。さらに、多くの地域で通信確立するほど加わり、8 地域すべてなら 36 です。 | III Linked areas、IV Linked regions の行 |
| 87 | Nova | Your two Mission cards score if your links form their shapes. The light hexes alone give the lower number, and the whole shape gives the higher one. | ミッション 2 枚は、通信確立した区域が形どおりなら得点します。薄い色の六角形だけなら低い方、全体の形なら高い方の名声です。 | V Missions の行 → ミッションカードの薄い色と濃い色、2 つの数字を順に囲む |
| 88 | Nova | You can rotate a shape, but not flip it, and the two missions can't share a cube or a base. | 形は回転できますが、反転はできません。2 枚で同じキューブや拠点は使えません。 | ミッションの形 → 盤面の枠 |
| 89 | Nova | Flying satellites score the fame on their satellite cards. Project cards score in full on flying satellites, and half on standby ones. | 飛んでいる衛星は、衛星カードの名声が入ります。プロジェクトカードは、飛んでいる衛星なら全部、待機中なら半分です。 | VI Active satellites、VII Project cards の行 |
| 90 | Nova | Every satellite with all three card types adds 5. | 3 種類のカードがそろった衛星は、1 機につき 5 が加わります。 | VII の Complete sets を拡大 |
| 91 | Nova | The two Rewards rank the players. With three of us, first gets 18, second 12 and third 6. And meeting the end condition is worth 3. | 褒賞 2 枚はプレイヤーの順位を決めます。3 人なら 1 位 18、2 位 12、3 位 6 です。終了条件を満たすと 3 が入ります。 | VIII Rewards、IX End condition の行と褒賞カード |
| 92 | Nova | Click a player's name to outline their mission shapes on the map. | プレイヤーの名前をクリックすると、その人のミッションの形が盤面に枠で出ます。 | 列の見出しをクリック → 盤面の枠 |
| 93 | Leo | And there's my total, {total} fame. | 合計は、名声 {total} です。 | 自分の列の Total の行 |

#### 第 8 章 11:35 カードの読み方

| No. | 話者 | 英語（読み上げと字幕の原文） | 日本語訳 | 画面 |
| --- | --- | --- | --- | --- |
| 94 | Leo | I follow the game now. But what do all the little icons on the Project cards mean? | 流れは分かりました。でも、カードの小さなアイコンはどういう意味ですか。 | 手札 |
| 95 | Nova | Let's read one. The top left shows the card's type, by icon and color. There are three types: Crew, Device and Software. | 1 枚読んでみましょう。左上のアイコンと色が種別です。Crew、Device、Software の 3 つです。 | カードを拡大し、種別 3 つの図 |
| 96 | Nova | Each type has its own job. Crew cards are about Planning, Budget and deploying. Device cards are about launching, turning and linking. | 種別ごとに役割があります。Crew は計画・予算発行・配備、Device は打ち上げ・転回・通信確立です。 | 種別とタイミングの対応図 |
| 97 | Nova | And most Software cards work during Proposal and Orbit. | Software の多くは企画と循環で働きます。 | 同じ図 |
| 98 | Nova | Now the row under the picture. The first icon is the timing. It tells you when the effect can happen. | 絵の下の列です。最初のアイコンは発動タイミングです。 | 左のアイコンに枠 |
| 99 | Nova | Four icons are steps of the round: Planning, Budget, Proposal and Orbit. | 4 つはラウンドの段階です。計画、予算発行、企画、循環です。 | タイミング 8 種の図（4 つを強調） |
| 100 | Nova | The other four are events: when you deploy a card, and when your satellite launches, turns or establishes a link. | 残りの 4 つは出来事です。カードの配備、衛星の打ち上げ・転回・通信確立です。 | 残り 4 つを強調 |
| 101 | Nova | The second icon is the effect type. The infinity sign is a constant effect. It applies every time. | 2 つ目は効果の種類です。∞ は常時で、毎回働きます。 | 効果の種類 4 つの図 |
| 102 | Nova | The gear is an activated effect. You can use it once per round, and then it's crossed out until the next round. | 歯車は起動です。各ラウンド 1 回使え、使うと次のラウンドまで × が付きます。 | 4 つの図 → 使用済みのカード |
| 103 | Nova | The other two are On Deploy, when you place this card, and On Launch, each time its satellite launches. | 残りは、このカードを置いたときの配備時と、衛星を打ち上げるたびの打ち上げ時です。 | 4 つの図 |
| 104 | Leo | And the double circle means the satellite has to be flying. | 二重丸は、衛星が飛んでいるときだけという意味ですね。 | 二重丸に枠 |
| 105 | Nova | Right. Without the circle, the effect works on standby, too. The flame beside it is the fuel this card adds. | はい。丸がなければ待機中でも働きます。隣の炎は、このカードで増える燃料です。 | 炎に枠 |
| 106 | Leo | Do I have to memorize all of that? | 全部覚えないといけませんか。 | カード全体 |
| 107 | Nova | No. The large version of the card spells it out: type, timing, effect type and condition. | いいえ。拡大表示に、種別・タイミング・効果の種類・条件が文字で出ます。 | BGA の拡大表示 |
| 108 | Nova | Three rules help with card effects. If a card adds areas you can link, you still place only one cube. | 効果に関わるルールを 3 つ。通信確立できる区域が増えても、置くキューブは 1 個だけです。 | 拡大表示の注記 |
| 109 | Nova | A special link cost means the normal link cost plus 5 Maya. And discounts never take a cost below zero. | 特殊通信確立コストは、通常のコストに 5 マヤを足した額です。割引でコストが 0 を下回ることはありません。 | 「special link cost」と書かれたカード |

#### 第 9 章 13:00 選び直し、カードの売却、効果の順番、締め

| No. | 話者 | 英語（読み上げと字幕の原文） | 日本語訳 | 画面 |
| --- | --- | --- | --- | --- |
| 110 | Nova | A few last tips. While choosing actions, you can change your choice until everyone confirms. Card effect choices, though, are final. | 最後にいくつかのコツです。アクションの選択は、全員が確定するまで変えられます。ただしカードの効果の選択は、確定すると変えられません。 | Change my choice を拡大 → 効果の窓 |
| 111 | Leo | What if I'm short of Maya? | マヤが足りないときは、どうすればいいですか。 | 所持金の少ないパネル |
| 112 | Nova | You can sell Project cards for 3 Maya each, while you're making your own choices. A sale can't be undone. | 自分の選択中は、プロジェクトカードを 1 枚 3 マヤで売れます。売却は取り消せません。 | Sell cards ボタンを拡大 |
| 113 | Leo | So I press Sell cards, pick a card, and check the button before I sell. | Sell cards を押してカードを選び、売る前にボタンの内容を確かめます。 | Sell cards → カードを 1 枚クリック → 売却のボタンを示して Cancel |
| 114 | Nova | Some cards ask you to Use or Skip an effect. If several trigger together, you may be asked to set their order, then press Confirm order. | カードの効果では、Use か Skip を選ぶことがあります。複数が同時に発動すると、順番を決めて Confirm order を押すこともあります。 | Use と Skip の画面 → 順番の画面の Confirm order |
| 115 | Leo | Deploy, launch, link, and watch my fuel. I'm ready. | 配備して、打ち上げて、通信確立して、燃料に気をつける。準備できました。 | 自分の領域 → 盤面 |
| 116 | Nova | Then create a table and have fun. Good luck building your network. | では卓を作って楽しんでください。網づくりがんばって。 | 盤面の全景。タイトルと公式サイトの URL |

### 6. 根拠

行番号は 2026-12-23 の `main`（250a30e）のもの。
`js/` は `src/modules/js/`、`001` は [001-game-rules.md](001-game-rules.md) を指す。

#### 6.1 画面の文字と操作

| 台本の内容 | 根拠（ファイル:行） |
| --- | --- |
| ラウンドトラックの段の名前、アクション選択ボーナスの色の四角と名前の表示 | `js/ui/RoundTrack.js:13-21`、`js/ui/RoundTrack.js:63` |
| 盤面の横の Rewards、Deck、Discard | `js/cards/FieldView.js:34-36` |
| 自分の領域の Action cards、Missions、Hand | `js/ui/PlayerArea.js:59-68` |
| パネルのマヤ、予算、手札の枚数、キューブの残り、地域の数 | `js/ui/PlayerStats.js:91-95` |
| カードの拡大表示: ホバー、タッチはタップ、選べるカードは長押し | `js/ui/Tips.js:8-9`、`js/ui/Tips.js:27-30` |
| 発射拠点: 区域を選んで `Place launch base`。1 人ずつ | `js/states/PlacementStates.js:14-42` |
| 配備: 手札のカードと衛星を選ぶ（順は自由） | `js/states/DeployState.js:208-250` |
| 配備のコストの行（盤面の下のトレイ） | `js/states/DeployState.js:259`、`js/states/ActionState.js:398-435` |
| コストを下げる起動効果のボタン | `js/states/ActionState.js:444-461`、`docs/tasks.md` の N-16 |
| `Deploy another card`、`Draw 1 card`、`No bonus`。1 枚目を先に確定してから 2 枚目を選び `Confirm` | `js/states/DeployState.js:308-326`、`js/states/DeployState.js:383`、`js/states/DeployState.js:419-433` |
| `Pass` の後も 1 枚引ける（`Draw 1 card` / `Pass without the bonus` / `Back`） | `js/states/DeployState.js:462-478`、`js/states/logic/deploy.js:275` |
| 計画: アクションカードを押して `Confirm` | `js/states/PlacementStates.js:88-99` |
| `Change my choice` | `js/states/ActionState.js:339-350` |
| 前のラウンドのカードは横向き | `js/cards/HandView.js:222`、`js/cards/HandView.js:234` |
| 打ち上げ・転回: `Launch`、`Turn`、`Budget +1`、`Pass` | `js/states/LaunchState.js:224-236`、`js/states/LaunchState.js:257` |
| 打ち上げ: `Launch` → 衛星 → 向きの矢印 → `Confirm`（衛星を先に選んでもよい） | `js/states/LaunchState.js:118-146`、`js/states/LaunchState.js:189-245` |
| 向きの矢印、置き方の仮表示、打ち上げコストの行 | `js/states/LaunchState.js:138`、`js/states/LaunchState.js:291-294` |
| 通信確立: 実線 = 払える、点線 = 売却が必要 | `js/states/LinkState.js:93-112`、`js/states/LinkState.js:164` |
| 通信確立: 届く衛星が 1 機なら自動で選ぶ（複数のときの衛星の選択は、まれなので台本では触れない） | `js/states/LinkState.js:79-83`、`js/states/LinkState.js:164` |
| 通信確立のコストの行、`Confirm`、`Pass` | `js/states/LinkState.js:142-180` |
| 企画: 盤面の下の引いたカードを選んで `Confirm` | `js/states/ProposalState.js:110-121`、`js/states/ProposalState.js:238-241` |
| 燃料の表示、`Standby`、`Out of fuel` | `js/cards/SatelliteView.js:322-333`、`js/cards/SatelliteView.js:67-73` |
| `Final fame` の表の行の名前、`Total`、名前を押すとミッションの枠が出る | `js/ui/ScoreSheet.js:13-25`、`js/ui/ScoreSheet.js:156`、`js/ui/ScoreSheet.js:172-183` |
| `Sell cards`、売却のボタンと `Cancel` | `js/states/ActionState.js:504`、`js/states/ActionState.js:569-587` |
| `Use`、`Skip`、`Confirm order`、確定した効果の選択は変えられない | `js/states/EffectWindowState.js:508`、`js/states/EffectWindowState.js:594-609` |
| 使用済みの印 | `js/cards/SatelliteView.js:404-412` |

#### 6.2 ルール

| 台本の内容 | 根拠（ファイル:行） |
| --- | --- |
| 初期の手札 5、衛星 5、キューブ 16、予算 15、席順の初期資金 | `001:57`、`001:208-211`、`001:69-72` |
| 発射拠点は通信確立済みの区域として扱う | `001:214` |
| セットアップの配備は全員同時、ボーナス付き、II のカードは使わない | `001:216` |
| 選ばれたアクションだけを I → V の順に実行。全員がメイン、選んだ人だけボーナス | `001:251-253` |
| 前のラウンドのカードは選べない（I Budget を除く） | `001:240` |
| 予算発行は予算の額、ボーナスは +6 | `001:259-260` |
| 配備: 稼働中は +5、1 機 4 枚、外せない、ボーナスで引いたカードはその配備に使えない | `001:267-278` |
| 打ち上げの条件（非稼働、カード 1 枚以上）、燃料満タン | `001:295-296` |
| 転回は無料、同じ向きでも転回 | `001:305-307` |
| ボーナスは転回か予算 +1。打ち上げはできない | `001:311-314` |
| 通信確立は直下、コスト（海 2、陸 5）、先駆 3、同時なら先駆なし | `001:325-341` |
| 自分のキューブ・発射拠点の区域は不可、他人の発射拠点の区域は持ち主に払う | `001:328`、`001:332` |
| 通信確立のボーナスは進行方向の前後も可 | `001:351` |
| 企画: 2 枚引いて 1 枚、ボーナスは 5 枚引いて 2 枚 | `001:364-365` |
| 循環: 移動、燃料、ニアミス、着陸 / 着水の順。左右はつながり、上下は反射（転回ではない） | `001:393-405` |
| ニアミスは自分の衛星どうしでも各 2 | `001:418-419` |
| 燃料の残りを超えて使った衛星が着陸。海なら 10 マヤ。カードは残り再打ち上げ可 | `001:179`、`001:425-428` |
| 終了条件は循環フェイズの終わりに判定。残りの手札は 3 マヤで自動換金 | `001:432-440` |
| 名声 I〜IX、プロジェクトカードの半分、3 種類そろいの 5 | `001:478-494` |
| 褒賞の順位の名声（3 人は 18、12、6） | `001:520-523` |
| ミッションは回転可・反転不可、2 枚で同じキューブ・拠点は使えない | `001:531-535` |
| 売却は 3 マヤ、取り消せない、自分の行動中・選択中のみ | `001:446-448`、`js/states/ActionState.js:5` |
| 起動は各ラウンド 1 回 | `001:465` |
| 二重丸のある効果は、衛星が稼働中のときだけ | [002-card-data.md](002-card-data.md) §3.5 |
| Hammer (Moon) の打ち上げ時の効果（1 枚引く） | [002-card-data.md](002-card-data.md)（R001）、`js/cards/card-info.js` |
| ミッションの 2 段階の名声（高い方だけ） | `001` §12-3 |

### 7. 収録の手順

#### 7.1 準備

1. BGA Studio の実際の卓で撮る。公開版は人数分のアカウントが要るため使わない。
2. 収録用の Chrome を専用のプロフィール（`--user-data-dir` を `~/Developments/project-edgeworth-movie/work/bga/` の下に指定）とリモートデバッグの口（localhost のみ）を付けて開く。**作者が 1 回ログインする。** 以後は CDP で操作・撮影する。パスワードや Cookie はファイルに書き出さず、収録後にこの Chrome を閉じる。
3. 卓はターン制で作る。他のプロジェクトの卓が動いているとリアルタイムの卓は開始できない。**他の卓は止めない。** "Go to next table" は押さない。
4. テスト用の 3 席を開き、Leo = 緑、Nova = 赤、Teresa = 青になるようにする。色は席順と好みの色の設定で決まるので、違うときは卓を作り直す。
5. 表示名は画面上だけ Leo / Nova / Teresa に差し替える（パネル、盤面の下の領域、ログ、ステータスバー、得点表、ツールチップ）。後から追加される要素にも効くように、DOM の変化を監視して差し替える。
6. Studio の開発用の表示（デバッグの帯、テストプレイヤーの切り替えなど）は、撮影する画面の上で CSS により隠す。サーバーの値は変えない。
7. Studio は画像をキャッシュしないので、撮る前に画像の読み込みの完了を待つ。
8. 卓の作成画面の見た目は、この仕様の作成時に確かめていない。台本では BGA の側のボタン名を言わない。実際の画面が指示と違うときは、画面の指示だけを直す。

#### 7.2 撮る場面

得点の場面は、実際に最後まで進めた卓で撮る。状態を飛ばして作らない。
カードの引きで局面が作れないときは、ラウンドを進めるか、卓を作り直す。

話がつながって見えるように、次の流れを基本にする。

- セットアップ: Leo は Hammer に 1 枚、ボーナスでもう 1 枚を配備する。
- 第 1 ラウンド: Leo が II、Nova が I、Teresa が III を選ぶ。I〜III の場面（ボーナスの配備と、Hammer の打ち上げ）と、最初の循環を撮る。
- 第 2〜3 ラウンド: Leo が IV、V、III を選ぶ場面を撮る（通信確立のボーナス、5 枚からの企画、ボーナスの転回）。
- その後: ニアミス、着水、端の移動を撮り、ゲームの終わりまで進める。

| 場面 | 章 | 必要な局面 |
| --- | --- | --- |
| S01 | 1 | Studio の卓の作成画面（オプションが初期設定のまま見える） |
| S02 | 1・9 | 中盤以降の盤面の全景（衛星とキューブが複数ある） |
| S03 | 2 | 手札とパネルが見える自分の画面、手札のツールチップ |
| S04 | 3 | 発射拠点を置く直前と直後（Leo の番） |
| S05 | 3 | セットアップの配備: 1 枚目を選んだ状態、ボーナスの 3 ボタン、2 枚目の確定 |
| S06 | 4 | 第 1 ラウンドの計画: 選ぶ前、確定後の `Change my choice`、公開後のボーナスの四角。誰も選ばないアクションがあること |
| S07 | 4 | 第 2 ラウンド以降の計画: 横向きのカードがある |
| S08 | 5 | 予算発行: 解決の前後のマヤとログ（Leo がボーナスを持つ） |
| S09 | 5 | 配備: 稼働中の衛星（+5 の札）、カードのある衛星、コストを下げる起動効果のボタン、ボーナス、`Pass` の後の選択肢 |
| S10 | 5 | 打ち上げ: カードのある待機中の Hammer、矢印、仮表示、コストの行 |
| S11 | 5 | 転回: 稼働中の衛星がある。ボーナスの `Turn` / `Budget +1` / `Pass` |
| S12 | 5 | 通信確立: 海と陸が選べる、相手のキューブがある区域、相手の発射拠点の区域、払えず売却が必要な区域（点線） |
| S13 | 5 | 同じ区域を 2 人が同時に通信確立した結果（`×2`） |
| S14 | 5 | 通信確立のボーナス: 衛星の前後の区域が光る |
| S15 | 5 | 企画: 2 枚から 1 枚、ボーナスの 5 枚から 2 枚 |
| S16 | 6 | 循環: 左右の端を越える移動、上下の端の反射、燃料の減り |
| S17 | 6 | ニアミス（2 機が同じ区域に入る） |
| S18 | 6 | 燃料 0 で残る衛星、超えて着陸する衛星、海への着水（10 マヤ）、待機に戻った衛星 |
| S19 | 7 | 終了した卓: 5 機稼働またはキューブの置き切り、`Final fame` の表、ミッションの枠 |
| S20 | 9 | 効果の窓（`Use` / `Skip`）、順番の画面（`Confirm order`）、使用済みの印、`Sell cards` |

循環の移動のように一瞬で終わる場面は、連続した画像（画面の録画）で撮る。
通知のアニメーションが短すぎて説明に足りないときは、撮った画像を止めて拡大する。

### 8. 編集と音声

- 制作は既存の環境 `~/Developments/project-edgeworth-movie/work` を流用する。新しいファイルは `work/bga/` に足し、**既存のファイルは変えない。**
- 音声は `engine_en.py` の Kokoro TTS（手元で実行し、外部のサービスへ送らない）。Leo = `am_fenrir`（速さ 0.84）、Nova = `af_heart`（速さ 0.91）。元の指定の 0.88 / 1.0 ではルールを聞き取るには速く、全体も 10 分ほどになって 11 分 30 秒に届かないため、Leo を約 5%、Nova を約 9% ゆっくりにした。行の間は 0.85 秒。
- 全体の音量は -16 LUFS。
- 字幕の文と読み上げの文を分けて持つ。読み上げでは `II Deploy` などのローマ数字を読み方に直し、`PROJECT EDGEWORTH` は `Project Edgeworth`、`Budget +1` は `Budget plus one`、`×2` は `times two` とする。
- 字幕（SRT）と章の一覧は `engine_en.py` の書き出しを使う。
- カードの読み方の章の図は、タイミングと効果の種類のアイコンに紙版の動画の素材（`materials/icons`）を使う。カードは、紙版の画像が日本語で燃料の位置も違うため、BGA の英語のカード面を使う。
- 画面に手を加えた箇所は次のとおり。
  - カードの拡大表示（ツールチップ）は、撮り直した実物の画像を、実際に出る位置に合成した。
  - 通信確立の費用の行は、収録の後に直した表示（PR #93。先駆コストの内訳が 0 と出ていた）に合わせて「0」を「3」に差し替えた（台本の 61 行と 66 行の場面）。
  - コストを下げるボタンの場面（47 行）は、Teresa の席の画面を拡大した。
  - 必要な局面をそろえるため、複数のラウンドの場面を組み合わせた（59 行以降など）。

### 9. 納品物

すべて `~/Developments/project-edgeworth-movie/output/` に置く。

- フル HD の MP4
- 英語の SRT
- 章の一覧
- YouTube のタイトルと説明文（アルファの間は、レビュアー向けの注記を入れた `EDGEWORTH_bga_howto_en_v4_youtube_alpha.txt` を使い、限定公開にする。注記は動画の中には入れない。ベータになったら `EDGEWORTH_bga_howto_en_v4_youtube.txt` に替えて公開する。作者の決定、2026-12-23）
- サムネイル

## エッジケース

| 状況 | 対応 |
| --- | --- |
| 収録の前に UI が変わった | §6 の根拠の表と台本を照合し、ボタン名と操作の順を直してから撮る |
| 収録の途中や公開の後に UI が変わった | 変わった場面だけを撮り直す。章ごとに素材を分けて持つ |
| PR #31（配備時の効果の選択を確定の前に行う追補。未実装）が実装された | 配備の場面（S05、S09）が古くなる。打ち上げにも同じ方式が広がる場合は S10 も見直す。台本の該当の行と素材を直す |
| 欲しい局面が出ない（ニアミス、着水、点線の区域など） | ラウンドを進めるか卓を作り直す。データベースの書き換えや状態の飛ばしはしない |
| 台本の操作と違うボタンが出た（効果の問い、売却の促しなど） | その場面は撮り直すか、別の卓で撮る。説明していない窓が映り込んだ素材は使わない |
| ログや画像の中に本当のアカウント名が残った | 差し替えの対象を足して撮り直す。納品の前に全編を見て確かめる |
| Studio のログインが切れた | 作者にもう 1 回ログインしてもらう |

## 未確定事項

| No. | 質問 | 暫定案 | 回答 |
| --- | --- | --- | --- |
| 1 | PR #31 の「配備・打ち上げ時の効果の選択」の実装を待ってから収録するか | 待たずに今の UI で撮る。実装したら該当の場面を撮り直す | 暫定案で了承（2026-12-23。台本も承認） |
| 2 | カードの読み方の章（第 8 章）を足すか | 足して、全体の長さの上限を 13 分 30 秒にする | 2026-12-23、作者が新しい章の台本を承認 |

## 受け入れ条件

- [ ] 完成した MP4 を最初から最後まで通して見て、崩れ、映り込み（本当のアカウント名、Studio の開発用の表示）、字幕と画面のずれがない（各行 3 時点の画像と、1.5 秒ごとの画面の文字の読み取りでは確認済み。再生しての確認は作者）
- [x] 映像が 1920×1080・30fps で、字幕の帯が BGA の画面を隠していない
- [x] 全体の長さが 11 分 30 秒〜13 分 30 秒で、章が §4 の順である
- [x] 台本のボタン名・見出し・操作の順が、映っている画面と一致する
- [x] `{…}` がすべて画面の実際の値に置き換わっている
- [x] 音声認識で全行の読みを確かめ、用語（Maya、pioneer cost、splashdown など）の読み違いがない
- [x] SRT の文が台本と一致し、時刻が音声とずれていない。1 つの字幕は 2 行以内
- [x] 全体の音量が -16 LUFS（±1）で、2 人の声の大きさがそろい、音割れがない
- [x] 章の一覧の時刻が映像の章の始まりと一致する
- [x] 得点の場面が、最後まで進めた卓のものである
- [x] このリポジトリに動画、音声、収録素材が入っていない
- [x] 新しい章（カードの読み方）のアイコンの意味が、仕様書 002 §3.2〜3.5 と BGA の拡大表示の文と一致する
