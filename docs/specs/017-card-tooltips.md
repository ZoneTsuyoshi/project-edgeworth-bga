# 017: カードのツールチップ

| 項目 | 内容 |
| --- | --- |
| ステータス | Approved（2026-12-22。作者の指示「各カードごとに適切か設計・判断してほしい」により、エージェントの判断で確定） |
| 対応タスク | I-28 |
| 作成日 | 2026-12-22 |
| 関連仕様書 | [014](014-ui-redesign.md)（§7 ツールチップ）、[015](015-bga-card-faces.md)（§6 ツールチップ）、[016](016-bga-card-faces-v2.md)（§3.4 欄の全文） |

## 目的

表向きのカードのどこにもカードのツールチップが出るようにし、面の文だけでは判断できない裁定を欄に足す。画像が小さくて読めないときは、欄に文を出す。BGA から、ベータの前に翻訳のためのツールチップを足すよう求められたことへの対応である。

## スコープ

- 対象: ツールチップを出す場所、画像の下地と差し替え、欄の語、注記（全カードの判断を含む）、小さい画像のときの欄の文、自動検査
- 対象外: 面の数字の誤りの修正（[015](015-bga-card-faces.md) の追補 2026-12-22）、カードの文そのもの（[002](002-card-data.md)）、サーバー（PHP）、盤面・駒・パネルの文のツールチップ

## 背景と調査結果（2026-12-22）

- 2026-12-22 に Public Alpha になった。BGA の審査の返事の要旨は「ベータの前に、翻訳のためのツールチップを足すこと。まだ付いていないカードがある」で、カードの名前の指定は無い。
- BGA Studio で 4 人・ターン制・ドラフト・色別プランの卓を 6 ラウンド進め、画面に出たカードのツールチップを出した。全 178 面（プロジェクト 99・衛星 40・褒賞 24・ミッション 10・アクション 5）の面の文とツールチップの文は、機械的に書き出して読んだ。
- カードのツールチップが問題なく出る場所: 手札、ドラフト・企画などのカード選択、配備カード、衛星カード、褒賞、本人のミッション、捨て札の一覧、アクションカード（画像だけ）。
- 出ない・足りない場所は §1 の表のとおり。
- Studio では、拡大画像が届くまで絵が空白になることがあった（白い箱に白い効果文）。Studio は画像を `no-store` で配るので、読み込みの確認の後にもう一度取りに行くためである。公開版の画像サーバーは 30 日キャッシュするので、公開版ではほぼ起きない。BGA の指摘の原因がこれだったとは断定できない。
- 幅 390 px・見える高さ 508 px（Studio の開発用の帯があるので実機より低い）では、手札・配備カード・衛星・アクションの画像が幅 96〜130 px まで縮み、効果文は 4.3 px、名前は 6.4 px で描かれた。欄には効果文を出していないので、読める効果文がどこにも無かった。

## 仕様

根拠の「FAQ n」は `faq.xlsx` の `faq` シートの行番号（1 行目は見出し）。「007 未確定 n」「011 未確定 n」は、各仕様書の未確定事項のうち作者の回答欄が埋まったもの。

### 1. 表示場所ごとの決まり

表向きのカードには必ずカードのツールチップを付ける。裏向き・枚数だけの表示には文のツールチップを付ける。

| 場所 | 今 | 決まり |
| --- | --- | --- |
| 捨て札の一番上（`.pe-discard-card`。`FieldView.setDiscard`） | 文だけ「Discard pile: n」 | そのカードのツールチップ。欄の下に「Discard pile: ${n}」を足す（`tipCard` の `extra`）。空のときは今の文。枚数の札は今の文のまま |
| 確定した配備の予定のカード（`.pe-plan-card`。`SatelliteView.applyPlans`） | なし | そのカードのツールチップ。欄の下に `plan.text`（「Deploy: …」）を足す |
| 他プレイヤーのミッションの裏（`MREV`。`renderMissions`） | なし | 文「Mission card (face down). Revealed at final scoring.」 |
| 他プレイヤーの確定したアクション（`AREV`、`.pe-action-plot`。`HandView`） | なし | 文「Planned Action Card (face down). Revealed when all players have chosen.」 |
| 山札（`PREV`） | 文「Deck: n」 | 変えない |
| アクションカード A001〜A005 | 画像だけ | 欄に注記（§4）を出す |

捨て札の一番上は、押すと一覧が開くボタンの中にある。タッチでは、タップで一覧を開き、長押しでツールチップを出す（選べる要素と同じ扱い）。見た目のクラス（`pe-can`）は付けず、`Tips.js` の判定に印の属性を足す。

### 2. 画像の下地と差し替え

- `.pe-tip-img` に暗い背景色を付け、角をカードと同じに丸める。画像が届く前でも、白い効果文が読める。面の地はどれも暗い（プロジェクト・衛星・アクション・褒賞・ミッション）ので、色は 1 つでよい（例 `#2a2220`）。
- 拡大用シートに替えるときは、`background-image` を「拡大用, 通常」の 2 枚重ねにする（`background-size`・`background-position` も 2 つずつ並べる）。替わる瞬間に空白を作らない。今までどおり、読み込みが終わってから差し替える。

### 3. 欄の語

面に書いていない「規則上の意味」を足す（`card-text.js` の `kindLabels` と稼働条件の行）。どれも `_()` で翻訳する。

| 元の値 | 今の文 | 新しい文 | 日本語 |
| --- | --- | --- | --- |
| `ACTIVATED` | Activated | Activated (once per round) | 起動（各ラウンド 1 回） |
| `CONSTANT` | Constant | Constant (applies every time) | 常時（何度でも） |
| `ON_DEPLOY` | On deploy | On deploy (when this card is deployed) | 配備時（このカードを配備したとき） |
| `ON_LAUNCH` | On launch | On launch (each time this satellite is launched) | 打ち上げ時（この衛星を打ち上げるたび） |
| `ACTIVE_ONLY` | Active satellites only | Only while this satellite is active | この衛星が稼働中のときだけ |
| `ANY` | Any satellite | Active or standby | 稼働中でも非稼働でも |

- 今の稼働条件の 2 つの文は、対象にできる衛星の制限と読める。効果が働く条件だと分かる文にする。根拠は 001 §4-1、FAQ 7・66。1 ラウンド 1 回は FAQ 52・53、打ち上げのたびは FAQ 68。
- コストと名声は、今までどおり欄に出さない（面に大きく出ている。015 Q6）。面の数字が正しいことは、015 の追補の自動照合で確かめる。

### 4. 注記

#### 4-1. 決まり

- 目的は、面の文だけでは判断できない裁定や、FAQ で聞かれた裁定を、そのカードの欄に足すこと。面の文の言い換えと、全カードに共通の一般論は書かない。
- 一次資料（印刷物・FAQ・仕様書の確定事項・サーバーの実装）で確かめられるものだけを載せる。
- 1 枚につき P・R は 2 件まで、T・M・A は 3 件まで。超えるのは次の 5 枚だけで、どれも別々の誤読を防ぐため。
  - P060・P061（3 件）: 特殊コスト、地域の基準、「隣接」の基準
  - P098（3 件）: 特殊コスト、盤の端、発射拠点
  - M001（4 件）: ミッション共通の 3 件と、中央の区域
  - A004（4 件）: 全員が行う、連続で選べない、コスト、盤の端
- 英語は 90 字まで。全角の記号を使わない。記号は面の文と同じ `[Maya]`・`[Fuel]`・`[Budget]` で書き、アイコンに置き換える。日本語訳でも記号は英字のままにする（置き換えは英字の記号だけ）。
- 用語は [rulebook-en.md §3](../publishing/rulebook-en.md) の用語集に従う。
- 注記の無いカードがあってよい（§4-3）。

#### 4-2. 注記の一覧（71 件）

1 枚に複数あるときは、この表の順に出す。

| id | 英語（確定文） | 日本語 | 対象カード | 根拠 |
| --- | --- | --- | --- | --- |
| `SPECIAL_COST` | Special link cost: the link cost plus 5 [Maya]. | 特殊通信確立コストは、通信確立コスト＋5 [Maya]。 | P047 P050 P051 P056 P057 P058 P059 P060 P061 P096 P097 P098 P099 | 001 §7-5、`LinkCost.php` |
| `SELF_TRIGGER` | Deploying this card does not trigger its own effect. | このカード自身の配備では、この効果は発動しない。 | P013 P023 P027 P030 | FAQ 11、007 §3-2 |
| `SELF_DISCOUNT` | Does not reduce the cost of deploying this card itself. | このカード自身の配備コストは下がらない。 | P010 P012 P014 P018 P019 | 007 §10（P010）、`DeployPhase::cost`（衛星に付く前のカードは数えない） |
| `NOW_DISCOUNT` | Already applies to the next card, even in the same Deploy Phase. | 同じ配備フェイズの次の 1 枚から、すぐに効く。 | P010 P014 P015 P016 | FAQ 8、`DeployPhase.php` |
| `SURCHARGE_ACTIVE` | Deploying to an active satellite still costs 5 [Maya] more. | 稼働中の衛星への配備は、5 [Maya] 多くかかる。 | P011 P045 P074 | FAQ 20、001 §7-3、`CardEffects*.php` の `surcharge` |
| `MOVE_SELF` | You may also move this card itself. | このカード自身も付け替えられる。 | P022 | 011 未確定 5 |
| `NO_DEPLOY_TRIGGER` | Activated effects that trigger on deployment do not trigger either. | 配備がきっかけの「起動」の効果も発動しない。 | P022 | FAQ 9 |
| `DEPLOY_REACT` | Effects that react to a deployment also trigger, except the new card's own. | 配備がきっかけの効果も発動する（新しいカード自身のものを除く）。 | P035 | FAQ 16、`DeployDeckTopPart.php` |
| `AFTER_GAIN` | Used after you gain [Maya] in the Budget Phase. | 予算発行フェイズで [Maya] を得た後に使う。 | P004 P005 | 007 未確定 1、`CardEffectsE3.php`・`E4.php`（`BUDGET_FREE`） |
| `MOVE_NO_CHECK` | No near-miss check for this move. Landing is checked later, in the Orbit Phase. | この移動でニアミス判定はしない。着陸 / 着水判定は循環フェイズで行う。 | P004 | FAQ 4・59、001 §4-4、`MoveSatellitePart.php` |
| `MOVE_LIMIT` | The fuel marker may go just past the last slot, but no farther than that. | 燃料コマは燃料庫の外に出るところまで。それより先へは進めない。 | P034 | FAQ 15、`MoveSatellitePart.php` |
| `LANDING_LATER` | No immediate landing. It is checked in the Orbit Phase. | その場では着陸せず、循環フェイズで判定する。 | P024 P034 | FAQ 12・59 |
| `FUEL_OUT_STAYS` | A fuel marker pushed past the last slot cannot be brought back by recovery. | 燃料庫の外に出た燃料コマは、回復しても戻らない。 | P024 | FAQ 13・14、`FuelMath.php` |
| `TURN_SAME` | Turning but keeping the same heading counts. A bounce is not a turn. | 向きを変えない転回も数える。反射は転回ではない。 | P037 P043 P044 P045 P047 | FAQ 17・54 |
| `REFILL_LIMIT` | Cannot refill past full, or once the fuel marker is past the last slot. | 満タンより多くは回復しない。燃料庫の外に出た後も回復しない。 | P043 P048 P083 P084 | FAQ 13・14・19、`FuelMath.php` |
| `LOADED_FUEL` | Loaded fuel is the total fuel slots of the satellite and its cards. | 搭載燃料は、衛星カードと配備カードの燃料庫の合計。 | P038 | FAQ 18 |
| `BOUNCE_STILL` | It still bounces at the top and bottom edges of the board. | 盤面の上下端では反射する。 | P046 | FAQ 54 |
| `LINK_REGION` | The region is that of the area you link, not where the satellite is. | 地域は、衛星の居場所ではなく通信確立する区域で判定する。 | P050 P051 P058 P059 P060 P061 R021 R022 | FAQ 22・73、`LinkAreaRegionCondition.php` |
| `BELOW_REGION` | The region is that of the area below this satellite. | 地域は、この衛星の直下の区域で判定する。 | P062 P063 | 007 未確定 13、`BelowRegionCondition.php` |
| `ADJACENT_BELOW` | Adjacent means next to the area below this satellite, not the linked area. | 「隣接する」は衛星の直下の区域が基準（通信確立した区域ではない）。 | P060 P061 | 011 未確定 1、`EstablishLinkPart.php` |
| `EXPANDED` | Also applies to links by card effects. Each link still covers only 1 area. | カード効果の通信確立にも効く。1 回で通信確立するのは 1 区域だけ。 | P052 P053 P054 P062 P063 P064 P065 | FAQ 24・43、`LinkTargetExpand.php` |
| `ONE_AREA` | You still link only 1 area. | 通信確立するのは 1 区域だけ。 | R014 | FAQ 43、001 §7-5 |
| `EDGE` | Top and bottom bounces are ignored. The left and right board edges connect. | 上下端の反射は考えない。盤面の左右の端はつながる。 | P053 P054 P056 P057 P064 P065 P098 A004 | FAQ 26・27・36、001 §7-5 |
| `AREA_COST` | You still pay the area cost. | 区域コストは支払う。 | P055 | FAQ 57 |
| `FORBID_DEPLOY` | Card effects cannot deploy to this satellite either. | カード効果でも、この衛星には配備できない。 | P033 | FAQ 55 |
| `FORBID_LINK` | Card effects cannot make this satellite link either. | カード効果でも、この衛星は通信確立できない。 | P066 | FAQ 56 |
| `BEFORE_GAIN` | Use it before you gain [Maya]. The new [Budget] counts in this phase. | [Maya] を得る前に使う。上げた [Budget] はこのフェイズから効く。 | P006 | FAQ 5・6 |
| `PROPOSAL_ONLY` | Only for draws of the Proposal action and its bonus, not of card effects. | 企画のアクションとそのボーナスで引く枚数だけに効く。 | P067 | FAQ 29 |
| `ANY_HAND` | You may discard any card in your hand. | 手札のどのカードを捨ててもよい。 | P070 | FAQ 28 |
| `EFFECT_DRAWS` | Also counts cards drawn by card effects during the Proposal Phase. | 企画フェイズ中にカード効果で引いた分も数える。 | P075 | 007 未確定 11、`DrawCardsPart.php` |
| `NORMAL_COST` | Pay the normal link cost. There is no special cost. | 通常の通信確立コストを払う。特殊コストはかからない。 | P076 | FAQ 30 |
| `SELL_ONLY` | Only when you sell a card for [Maya], not for discards in the Proposal Phase. | 手札を [Maya] に換える売却だけに効く。企画の捨て札には効かない。 | P077 R009 | FAQ 31・70 |
| `SELL_END` | Also applies to hand cards sold automatically at the end of the game. | ゲーム終了時の手札の自動換金にも効く。 | P077 R009 | 007 未確定 14、`HandCashOut.php` |
| `SELF_LAND` | Also counts this satellite's own landing or splashdown. | この衛星自身の着陸 / 着水でも発動する。 | P078 P088 P089 P092 | FAQ 32 |
| `SPLASH_EXTRA` | This is on top of the usual 10 [Maya] for a splashdown. | 通常の着水の 10 [Maya] に加えて得る。 | P092 | 001 §9-4、011 §7-5 |
| `AFTER_MOVE` | Checked after moving: the region it moves into, not the one it leaves. | 移動した後の区域の地域で判定する。 | P079 P080 | FAQ 33 |
| `NEAR_MISS_LATER` | The Orbit Phase near-miss check still applies where this satellite ends up. | 循環フェイズのニアミス判定は、進んだ先の区域で行う。 | P081 | FAQ 34 |
| `BASE_LINKED` | The area with your launch base counts as an area you have linked. | 自分の発射拠点の区域も、通信確立済みの区域に含む。 | P081 P086 P093 P095 P098 | FAQ 44、011 K07 |
| `NEAR_MISS_ONE` | On a near miss this satellite spends 1 [Fuel], not 2. Nothing is recovered later. | ニアミスの消費は 2 ではなく 1 [Fuel]（後で回復するのではない）。 | P085 | FAQ 35、007 未確定 16 |
| `MAIN_ONLY` | Adds only to Main Action [Maya], not to the Action Selection Bonus. | メインアクションの獲得額だけに足す（ボーナスには足さない）。 | P008 | 007 未確定 2、`BudgetGainMod.php` |
| `NO_SURCHARGE` | No extra 5 [Maya], even though this satellite has just been launched. | 打ち上げた直後だが、追加の 5 [Maya] はかからない。 | R005 | FAQ 69 |
| `SELF_LAUNCH` | It does not lower the cost of launching this satellite itself. | この衛星自身の打ち上げコストは下がらない。 | R006 | FAQ 67 |
| `OWN_CHOICE` | Only when you chose this action yourself. | このアクションを自分で選んだときだけ。 | R011 R012 R013 R014 R015 | FAQ 71（R011）、001 §7-1 |
| `PROPOSAL_STACK` | Card effects that add draws or keeps still add to this (e.g. draw 7, keep 4). | 引く・残す枚数を増やす効果は、さらに足される（例: 7 枚引いて 4 枚残す）。 | R011 | FAQ 61 |
| `ON_TOP` | You get this in addition to the bonus option you pick. | 選んだボーナスの内容に加えて得る。 | R012 R013 | 007 未確定 12、011 未確定 4 |
| `BUDGET_TOTAL` | Added to the usual +6, so the bonus gives 9 [Maya]. | 通常の +6 に足すので、ボーナスは 9 [Maya] になる。 | R015 | 001 §7-2、`CardEffects*.php` の `stealth_deimos` |
| `BONUS_CHOOSER` | Only if at least 1 player chose this action this round. | このラウンドに誰かがこのアクションを選んだときだけ。 | R016 R017 R018 R019 R020 | FAQ 62 |
| `BONUS_REPLACES` | Decide first: this bonus replaces your Main Action. | 先に宣言する。このボーナスはメインアクションの代わりに行う。 | R016 | 007 §4-1・未確定 6、A005 の文 |
| `DECLARE_FIRST` | You decide before the Main Action of that phase. | そのフェイズのメインアクションの前に決める。 | R017 R018 R019 R020 | 007 未確定 6 |
| `SPECIAL_DISCOUNT` | Also lowers the special link cost. A cost never goes below 0. | 特殊通信確立コストも下がる。コストは 0 未満にならない。 | R008 R021 R022 R023 R024 R025 | FAQ 45・74 |
| `TIES` | Ties split the fame of the tied ranks (rounded down). A value of 0 gets none. | 同順位は順位の名声を合計して等分（切り捨て）。値が 0 なら得られない。 | T001〜T024 | FAQ 76・77、`RewardRanking.php` |
| `BASE_COUNTS` | Your own launch base area counts as a linked area. | 自分の発射拠点の区域も、通信確立済みの区域に数える。 | T002 T003 T004 T005 T006 T017 T022 T024 | FAQ 79、001 §5、`RewardComparison.php` |
| `GROUP_EDGES` | A lone area is a group. The left and right board edges connect. | 1 区域だけでも 1 まとまり。盤面の左右の端はつながる。 | T003 | FAQ 80・81 |
| `EDGES_CONNECT` | The left and right edges of the board connect. | 盤面の左右の端はつながる。 | T004 T022 | FAQ 80 |
| `FIRST_SHARED` | Cubes stacked on the first spot at the same time all count as first. | 同時に 1 番目のマスに重ねたキューブは、どれも 1 番目。 | T007 | FAQ 82 |
| `BASE_NOT_FIRST` | In an area with another player's launch base, your cube is never first. | 他人の発射拠点の区域では、自分のキューブは 1 番目にならない。 | T007 | FAQ 96、`RewardComparison::notFirst` |
| `ANY_BASE` | Any player's launch base counts. Your own base area itself does not. | どのプレイヤーの発射拠点でもよい。自分の拠点の区域自体は数えない。 | T008 | FAQ 83 |
| `STANDBY_CARDS` | Cards on standby satellites count too. | 非稼働の衛星のカードも数える。 | T009 T010 T011 T012 | FAQ 84 |
| `HAND_SOLD` | Cards left in hand are sold before [Maya] is compared. | 残った手札を換金してから [Maya] を比べる。 | T014 | 001 §10、`FameCalculator.php` |
| `OUT_ZERO` | A satellite past its last fuel slot counts as 0. | 燃料庫の外に出た衛星は 0 と数える。 | T015 | FAQ 85 |
| `BEST_ONE` | Counts the fuel slots of your best single satellite, standby ones included. | 燃料庫が最も多い 1 機だけを比べる。非稼働の衛星も含む。 | T016 | FAQ 86 |
| `NEIGHBOR` | The neighboring area need not be linked. Each area counts only once. | 隣の区域は通信確立していなくてよい。各区域は 1 回だけ数える。 | T019 T020 T021 T023 T024 | FAQ 87 |
| `MISSION_TIERS` | Solid hexes only: lower value. Solid and patterned: higher value, not both. | 無地の六角形だけなら低い値、模様も合わせると高い値（足さない）。 | M001〜M010 | 印刷の面、FAQ 90 |
| `MISSION_FIT` | You may rotate the shape, but not mirror it. Any area type counts. | 形は回転してよいが裏返せない。区域の種類は問わない。 | M001〜M010 | FAQ 88・89 |
| `MISSION_BASE` | Your launch base counts. One area cannot be used for both of your missions. | 発射拠点も数える。同じ区域を 2 枚のミッションで使えない。 | M001〜M010 | FAQ 51・91、`MissionMatcher.php` |
| `MISSION_CENTER` | The center area may also be linked. | 中央の区域が通信確立済みでもよい。 | M001 | FAQ 92 |
| `EVERYONE_MAIN` | If any player chose this, all players act. The Bonus is only for choosers. | 誰かが選べば全員が行う。ボーナスは選んだ人だけ。 | A001 A002 A003 A004 A005 | FAQ 49、001 §7-1 |
| `NO_REPEAT` | You cannot choose it again next round, unless a card effect returns it. | 次のラウンドは選べない（カード効果で手札に戻す場合を除く）。 | A002 A003 A004 A005 | FAQ 48、001 §6-1 |
| `MAX_FOUR` | A satellite holds at most 4 Project cards. | 衛星 1 機に配備できるのは 4 枚まで。 | A002 | 001 §7-3 |
| `LAUNCH_NEEDS` | Launching needs a deployed card. The launch cost is on the satellite card. | 打ち上げには配備カードが必要。打ち上げコストは衛星カードにある。 | A003 | FAQ 37、001 §7-4 |
| `LINK_COST` | Link cost: area cost, plus 3 [Maya] to each player already linked there. | 通信確立コスト = 区域コスト＋先にいる各プレイヤーへ 3 [Maya]。 | A004 | 001 §7-5、`LinkCost.php` |

#### 4-3. 全カードの判断

2 枚ずつ選ぶオプション（[019](019-two-action-cards.md)）の卓では、`NO_REPEAT` の文を「Next round, only 1 of your 2 chosen cards can be chosen again (card effects aside).」（次のラウンドは、選んだ 2 枚のうち 1 枚だけ選び直せる。カード効果の分は除く）に替え、A001 の欄にも出す。

163 行（P001〜P099、R001〜R025〈R001〜R005 は 4 色で 1 行〉、T001〜T024、M001〜M010、A001〜A005）。「今のツールチップで足りないこと」が「欄の語のみ」のカードは、§3 の変更だけを受ける。

| カード | 今のツールチップで足りないこと | 注記 |
| --- | --- | --- |
| P001 | 欄の語のみ。面の短い文と欄の全文で分かる | なし |
| P002 | 欄の語のみ。面の短い文と欄の全文で分かる | なし |
| P003 | 欄の語のみ。条件は面の文で分かる | なし |
| P004 | 使う時点、ニアミス判定と着陸の扱いが分からない | `AFTER_GAIN`、`MOVE_NO_CHECK` |
| P005 | 使う時点が分からない | `AFTER_GAIN` |
| P006 | マヤを得る前か後かが分からない | `BEFORE_GAIN` |
| P007 | 欄の語のみ。面の文で分かる | なし |
| P008 | ボーナスの獲得額にも足すかが分からない | `MAIN_ONLY` |
| P009 | 欄の語のみ。面の文で分かる | なし |
| P010 | 自身の配備には効かず、次の 1 枚から効くことが分からない | `SELF_DISCOUNT`、`NOW_DISCOUNT` |
| P011 | 稼働中の衛星への追加の 5 マヤが分からない | `SURCHARGE_ACTIVE` |
| P012 | 自身の配備にも効くかが分からない | `SELF_DISCOUNT` |
| P013 | 自身の配備で発動するかが分からない | `SELF_TRIGGER` |
| P014 | 自身の配備には効かず、次の 1 枚から効くことが分からない | `SELF_DISCOUNT`、`NOW_DISCOUNT` |
| P015 | 同じ配備フェイズの次の 1 枚に効くかが分からない | `NOW_DISCOUNT` |
| P016 | 同じ配備フェイズの次の 1 枚に効くかが分からない | `NOW_DISCOUNT` |
| P017 | 欄の語のみ。自身は対象外の種類で、面の文で分かる | なし |
| P018 | 自身の配備にも効くかが分からない | `SELF_DISCOUNT` |
| P019 | 自身の配備にも効くかが分からない | `SELF_DISCOUNT` |
| P020 | 欄の語のみ。自身は対象の種類ではなく、面の文で分かる | なし |
| P021 | 欄の語のみ。自身は対象の種類ではなく、面の文で分かる | なし |
| P022 | 自身を付け替えられるか、起動の効果が出るかが分からない | `MOVE_SELF`、`NO_DEPLOY_TRIGGER` |
| P023 | 自身の配備で発動するかが分からない | `SELF_TRIGGER` |
| P024 | 入れ替え後にいつ着陸するか、燃料が戻るかが分からない | `LANDING_LATER`、`FUEL_OUT_STAYS` |
| P025 | 欄の語のみ。自身は対象の種類ではなく、面の文で分かる | なし |
| P026 | 欄の語のみ。面の文で分かる | なし |
| P027 | 自身の配備で発動するかが分からない | `SELF_TRIGGER` |
| P028 | 欄の語のみ。自身は対象の種類ではなく、面の文で分かる | なし |
| P029 | 欄の語のみ。自身は対象の種類ではなく、面の文で分かる | なし |
| P030 | 自身の配備で発動するかが分からない | `SELF_TRIGGER` |
| P031 | 欄の語のみ。自身は対象の種類ではなく、面の文で分かる | なし |
| P032 | 欄の語のみ。自身は対象の種類ではなく、面の文で分かる | なし |
| P033 | カード効果でも配備できないことが分からない | `FORBID_DEPLOY` |
| P034 | 進める上限と、着陸の時点が分からない | `MOVE_LIMIT`、`LANDING_LATER` |
| P035 | ほかの配備の効果が出るかが分からない | `DEPLOY_REACT` |
| P036 | 欄の語のみ。面の文で分かる | なし |
| P037 | 向きを変えない転回と反射の扱いが分からない | `TURN_SAME` |
| P038 | 「搭載燃料」の意味が分からない | `LOADED_FUEL` |
| P039 | 欄の語のみ。面の文で分かる | なし |
| P040 | 欄の語のみ。面の文で分かる | なし |
| P041 | 欄の語のみ。面の文で分かる | なし |
| P042 | 欄の語のみ。面の文で分かる | なし |
| P043 | 転回の範囲と、回復の上限が分からない | `TURN_SAME`、`REFILL_LIMIT` |
| P044 | 向きを変えない転回と反射の扱いが分からない | `TURN_SAME` |
| P045 | 転回の範囲と、追加の 5 マヤが分からない | `SURCHARGE_ACTIVE`、`TURN_SAME` |
| P046 | 反射もしないと読める | `BOUNCE_STILL` |
| P047 | 特殊コストの額と、転回の範囲が分からない | `SPECIAL_COST`、`TURN_SAME` |
| P048 | 回復の上限が分からない | `REFILL_LIMIT` |
| P049 | 欄の語のみ。面の文で分かる | なし |
| P050 | 特殊コストの額と、地域の基準が分からない | `SPECIAL_COST`、`LINK_REGION` |
| P051 | 特殊コストの額と、地域の基準が分からない | `SPECIAL_COST`、`LINK_REGION` |
| P052 | カード効果にも効くか、何区域かが分からない | `EXPANDED` |
| P053 | 何区域か、盤の端の扱いが分からない | `EXPANDED`、`EDGE` |
| P054 | 何区域か、盤の端の扱いが分からない | `EXPANDED`、`EDGE` |
| P055 | 区域コストも不要と読める | `AREA_COST` |
| P056 | 特殊コストの額と、盤の端の扱いが分からない | `SPECIAL_COST`、`EDGE` |
| P057 | 特殊コストの額と、盤の端の扱いが分からない | `SPECIAL_COST`、`EDGE` |
| P058 | 特殊コストの額と、地域の基準が分からない | `SPECIAL_COST`、`LINK_REGION` |
| P059 | 特殊コストの額と、地域の基準が分からない | `SPECIAL_COST`、`LINK_REGION` |
| P060 | 特殊コストの額、地域と「隣接」の基準が分からない | `SPECIAL_COST`、`LINK_REGION`、`ADJACENT_BELOW` |
| P061 | 特殊コストの額、地域と「隣接」の基準が分からない | `SPECIAL_COST`、`LINK_REGION`、`ADJACENT_BELOW` |
| P062 | 地域の基準と、何区域かが分からない | `BELOW_REGION`、`EXPANDED` |
| P063 | 地域の基準と、何区域かが分からない | `BELOW_REGION`、`EXPANDED` |
| P064 | 何区域か、盤の端の扱いが分からない | `EXPANDED`、`EDGE` |
| P065 | 何区域か、盤の端の扱いが分からない | `EXPANDED`、`EDGE` |
| P066 | カード効果でも通信確立できないことが分からない | `FORBID_LINK` |
| P067 | 効果で引く枚数にも足すかが分からない | `PROPOSAL_ONLY` |
| P068 | 欄の語のみ。面の文で分かる | なし |
| P069 | 欄の語のみ。面の文で分かる | なし |
| P070 | どのカードを捨てられるかが分からない | `ANY_HAND` |
| P071 | 欄の語のみ。面の文で分かる | なし |
| P072 | 欄の語のみ。面の文で分かる | なし |
| P073 | 欄の語のみ。面の文で分かる | なし |
| P074 | 稼働中の衛星への追加の 5 マヤが分からない | `SURCHARGE_ACTIVE` |
| P075 | 効果で引いた分も数えるかが分からない | `EFFECT_DRAWS` |
| P076 | 特殊コストがかかるかが分からない | `NORMAL_COST` |
| P077 | どの「捨てる」に効くかが分からない | `SELL_ONLY`、`SELL_END` |
| P078 | 自身の着陸でも発動するかが分からない | `SELF_LAND` |
| P079 | 移動の前と後のどちらの地域かが分からない | `AFTER_MOVE` |
| P080 | 移動の前と後のどちらの地域かが分からない | `AFTER_MOVE` |
| P081 | ニアミス判定が全く無いと読める。発射拠点の扱いが分からない | `NEAR_MISS_LATER`、`BASE_LINKED` |
| P082 | 欄の語のみ。面の文で分かる | なし |
| P083 | 回復の上限が分からない | `REFILL_LIMIT` |
| P084 | 回復の上限が分からない | `REFILL_LIMIT` |
| P085 | 「回復する」が後からの回復と読める | `NEAR_MISS_ONE` |
| P086 | 発射拠点の区域も対象かが分からない | `BASE_LINKED` |
| P087 | 欄の語のみ。面の文で分かる | なし |
| P088 | 自身の着陸でも発動するかが分からない | `SELF_LAND` |
| P089 | 自身の着陸でも発動するかが分からない | `SELF_LAND` |
| P090 | 欄の語のみ。面の文で分かる | なし |
| P091 | 欄の語のみ。面の文で分かる | なし |
| P092 | 自身の着水と、通常の 10 マヤとの重なりが分からない | `SELF_LAND`、`SPLASH_EXTRA` |
| P093 | 発射拠点の区域も対象かが分からない | `BASE_LINKED` |
| P094 | 欄の語のみ。面の文で分かる | なし |
| P095 | 発射拠点の区域も対象かが分からない | `BASE_LINKED` |
| P096 | 特殊コストの額が分からない | `SPECIAL_COST` |
| P097 | 特殊コストの額が分からない | `SPECIAL_COST` |
| P098 | 特殊コストの額、盤の端、発射拠点の扱いが分からない | `SPECIAL_COST`、`EDGE`、`BASE_LINKED` |
| P099 | 特殊コストの額が分からない | `SPECIAL_COST` |
| R001（4 色） | 欄の語のみ。再打ち上げでの発動は §3 の語で分かる | なし |
| R002（4 色） | 欄の語のみ。再打ち上げでの発動は §3 の語で分かる | なし |
| R003（4 色） | 欄の語のみ。再打ち上げでの発動は §3 の語で分かる | なし |
| R004（4 色） | 欄の語のみ。再打ち上げでの発動は §3 の語で分かる | なし |
| R005（4 色） | 追加の 5 マヤがかかるかが分からない | `NO_SURCHARGE` |
| R006 | 自身の打ち上げにも効くと読める | `SELF_LAUNCH` |
| R007 | 欄の語のみ。面の文と稼働条件の語で分かる | なし |
| R008 | 特殊通信確立コストにも効くかが分からない | `SPECIAL_DISCOUNT` |
| R009 | どの「捨てる」に効くかが分からない | `SELL_ONLY`、`SELL_END` |
| R010 | 欄の語のみ。面の文と稼働条件の語で分かる | なし |
| R011 | 自分で選んだときだけか、ほかの効果と重なるかが分からない | `OWN_CHOICE`、`PROPOSAL_STACK` |
| R012 | ボーナスの選択肢との関係が分からない | `OWN_CHOICE`、`ON_TOP` |
| R013 | ボーナスの選択肢との関係が分からない | `OWN_CHOICE`、`ON_TOP` |
| R014 | 何区域か、いつ効くかが分からない | `ONE_AREA`、`OWN_CHOICE` |
| R015 | 合計の額が分からない | `OWN_CHOICE`、`BUDGET_TOTAL` |
| R016 | 誰も選ばないアクションでも得られるか、宣言の時点が分からない | `BONUS_CHOOSER`、`BONUS_REPLACES` |
| R017 | 誰も選ばないアクションでも得られるか、宣言の時点が分からない | `BONUS_CHOOSER`、`DECLARE_FIRST` |
| R018 | 誰も選ばないアクションでも得られるか、宣言の時点が分からない | `BONUS_CHOOSER`、`DECLARE_FIRST` |
| R019 | 誰も選ばないアクションでも得られるか、宣言の時点が分からない | `BONUS_CHOOSER`、`DECLARE_FIRST` |
| R020 | 誰も選ばないアクションでも得られるか、宣言の時点が分からない | `BONUS_CHOOSER`、`DECLARE_FIRST` |
| R021 | 地域の基準と、特殊コストへの適用が分からない | `LINK_REGION`、`SPECIAL_DISCOUNT` |
| R022 | 地域の基準と、特殊コストへの適用が分からない | `LINK_REGION`、`SPECIAL_DISCOUNT` |
| R023 | 特殊通信確立コストにも効くかが分からない | `SPECIAL_DISCOUNT` |
| R024 | 特殊通信確立コストにも効くかが分からない | `SPECIAL_DISCOUNT` |
| R025 | 特殊通信確立コストにも効くかが分からない | `SPECIAL_DISCOUNT` |
| T001 | 同順位と値 0 の扱いが分からない | `TIES` |
| T002 | 同順位の扱いと、発射拠点を数えるかが分からない | `TIES`、`BASE_COUNTS` |
| T003 | 同順位、発射拠点、盤の端の扱いが分からない | `TIES`、`BASE_COUNTS`、`GROUP_EDGES` |
| T004 | 同順位、発射拠点、盤の端の扱いが分からない | `TIES`、`BASE_COUNTS`、`EDGES_CONNECT` |
| T005 | 同順位の扱いと、発射拠点を数えるかが分からない | `TIES`、`BASE_COUNTS` |
| T006 | 同順位の扱いと、発射拠点を数えるかが分からない | `TIES`、`BASE_COUNTS` |
| T007 | 同順位と、「2 番目以降」の数え方が分からない | `TIES`、`FIRST_SHARED`、`BASE_NOT_FIRST` |
| T008 | 同順位と、どの拠点かが分からない | `TIES`、`ANY_BASE` |
| T009 | 同順位と、非稼働の衛星の扱いが分からない | `TIES`、`STANDBY_CARDS` |
| T010 | 同順位と、非稼働の衛星の扱いが分からない | `TIES`、`STANDBY_CARDS` |
| T011 | 同順位と、非稼働の衛星の扱いが分からない | `TIES`、`STANDBY_CARDS` |
| T012 | 同順位と、非稼働の衛星の扱いが分からない | `TIES`、`STANDBY_CARDS` |
| T013 | 同順位と値 0 の扱いが分からない | `TIES` |
| T014 | 同順位と、手札の換金の扱いが分からない | `TIES`、`HAND_SOLD` |
| T015 | 同順位と、燃料切れの衛星の扱いが分からない | `TIES`、`OUT_ZERO` |
| T016 | 同順位と、何を比べるかが分からない | `TIES`、`BEST_ONE` |
| T017 | 同順位の扱いと、発射拠点を数えるかが分からない | `TIES`、`BASE_COUNTS` |
| T018 | 同順位と値 0 の扱いが分からない | `TIES` |
| T019 | 同順位と、隣の区域の扱いが分からない | `TIES`、`NEIGHBOR` |
| T020 | 同順位と、隣の区域の扱いが分からない | `TIES`、`NEIGHBOR` |
| T021 | 同順位と、隣の区域の扱いが分からない | `TIES`、`NEIGHBOR` |
| T022 | 同順位、発射拠点、盤の端の扱いが分からない | `TIES`、`BASE_COUNTS`、`EDGES_CONNECT` |
| T023 | 同順位と、隣の区域の扱いが分からない | `TIES`、`NEIGHBOR` |
| T024 | 同順位、隣の区域、発射拠点の扱いが分からない | `TIES`、`BASE_COUNTS`、`NEIGHBOR` |
| M001 | 2 段階の意味、回転と反転、区域の共有、中央の区域の扱いが分からない | `MISSION_TIERS`、`MISSION_FIT`、`MISSION_BASE`、`MISSION_CENTER` |
| M002 | 2 段階の意味、回転と反転、区域の共有が分からない | `MISSION_TIERS`、`MISSION_FIT`、`MISSION_BASE` |
| M003 | 2 段階の意味、回転と反転、区域の共有が分からない | `MISSION_TIERS`、`MISSION_FIT`、`MISSION_BASE` |
| M004 | 2 段階の意味、回転と反転、区域の共有が分からない | `MISSION_TIERS`、`MISSION_FIT`、`MISSION_BASE` |
| M005 | 2 段階の意味、回転と反転、区域の共有が分からない | `MISSION_TIERS`、`MISSION_FIT`、`MISSION_BASE` |
| M006 | 2 段階の意味、回転と反転、区域の共有が分からない | `MISSION_TIERS`、`MISSION_FIT`、`MISSION_BASE` |
| M007 | 2 段階の意味、回転と反転、区域の共有が分からない | `MISSION_TIERS`、`MISSION_FIT`、`MISSION_BASE` |
| M008 | 2 段階の意味、回転と反転、区域の共有が分からない | `MISSION_TIERS`、`MISSION_FIT`、`MISSION_BASE` |
| M009 | 2 段階の意味、回転と反転、区域の共有が分からない | `MISSION_TIERS`、`MISSION_FIT`、`MISSION_BASE` |
| M010 | 2 段階の意味、回転と反転、区域の共有が分からない | `MISSION_TIERS`、`MISSION_FIT`、`MISSION_BASE` |
| A001 | 全員が行うことが分からない | `EVERYONE_MAIN` |
| A002 | 全員が行うこと、連続で選べないこと、上限が分からない | `EVERYONE_MAIN`、`NO_REPEAT`、`MAX_FOUR` |
| A003 | 全員が行うこと、連続で選べないこと、打ち上げの条件が分からない | `EVERYONE_MAIN`、`NO_REPEAT`、`LAUNCH_NEEDS` |
| A004 | 全員が行うこと、連続で選べないこと、コストと端の扱いが分からない | `EDGE`、`EVERYONE_MAIN`、`NO_REPEAT`、`LINK_COST` |
| A005 | 全員が行うこと、連続で選べないことが分からない | `EVERYONE_MAIN`、`NO_REPEAT` |

載せないもの:

- 衛星カードの名声が稼働中だけ数えられること（FAQ 65）: 衛星 40 面すべてに共通の得点の規則なので、注記にしない。プロジェクトカードの非稼働の半分（001 §12）も同じ。
- ミッションの「1 枚につき 1 回」（FAQ 93）と非公開（FAQ 95）: 1 回だけであることは面の 2 段の値と `MISSION_TIERS` で足りる。非公開は裏向きのカードの文（§1）で示す。

### 5. 画像が小さいときは、欄に名前と効果文を出す

- ツールチップの画像に重ねた文のうち、本文（`.pe-ft-effect`・`.pe-ft-compare`・`.pe-ft-amain`・`.pe-ft-abonus`）の実際の文字の大きさ（`getComputedStyle` の `font-size` の最小）が **11 px 未満**になる形では、欄の先頭にカードの名前と全文を 13 px 以上の文字で出す。
- 全文は、プロジェクト・衛星が `text`（衛星の名前は欄の「形（プラン）」）、褒賞が比較の説明、アクションがメインとボーナス（`Action Selection Bonus: …`）。
- 11 px 以上なら、今までどおり出さない。014・015 §6 の「同じ情報を繰り返さない」（BGA ガイドライン B.1）は、読める文を繰り返さないという意味で守る。
- ミッションは文を重ねないので対象外（名前と数値は今も欄にある）。
- 実装の形:
  - `cardTextHtml` は、文を重ねるカードに `<div class="pe-tip-readable">`（名前と全文）を常に作り、CSS で隠す。
  - `Tips.layout()` は、候補の形ごとに画像の大きさを当てた後で文字の大きさを測る。11 px 未満なら root に `pe-tip-showtext` を付けて表示してから、収まるかを測る。
  - 016 §3.4 で欄に全文を出しているカード（面が短縮の文）は、その全文を 2 重に出さない。`pe-tip-readable` は名前だけにする。
- 候補の順: narrow は「画像を上に置いて読める大きさ」→「画像を左に小さく置き、欄に全文」の順に試す。読めない大きさの画像だけを出す形にはしない（`.pe-tip-solo` は、画像の本文が 11 px 以上のときだけ使う）。
- タッチでは、収まらなければ今までどおり中をスクロールできる。

### 6. 実装の置き場所

新しい `src/modules/js/cards/card-notes.js` に、注記の文と、カードごとの並びを置く。

```js
/** 注記の id → 翻訳済みの文。ゲッターの中で、文字列のリテラルを _() に渡す（card-info.js と同じ） */
export const NOTES = {
  get SPECIAL_COST() { return _('Special link cost: the link cost plus 5 [Maya].'); },
  // …
};

/** @type {Record<string, (keyof typeof NOTES)[]>} カードのキー → 注記の id の並び */
export const CARD_NOTES = {
  P047: ['SPECIAL_COST', 'TURN_SAME'],
  // …
};

/** 衛星の色の字（R001B など）は落として引く。注記が無ければ空の配列 */
export function noteTexts(key) {}
```

- `cardTextHtml` は、欄の最後（効果文より後）に `<ul class="pe-tip-notes">` を足す。各 `li` は `effectTextHtml` を通す。注記が無ければ `ul` を作らない。衛星の燃料などの `extra` は、その下のまま。
- アクションカードは欄が空でなくなるので、画像の横（narrow は下）に欄が出る。
- `npm run build:translations-ja` の表に、欄の語と注記も出す。日本語は §3・§4-2 の表の文。

### 7. 自動検査

- `tests/js/`:
  - `CARD_NOTES` のキーがすべて実在するカードで、id がすべて `NOTES` にある。`NOTES` の id はどれかのカードで使う。
  - 1 枚の件数（§4-1 の上限と例外）と、英語の長さ（90 字まで）・ASCII だけであること。
  - 全カードの `cardTextHtml` が空でない。注記の `[Maya]` などがアイコンに置き換わる。注記の文が `_()` を通る。
- `tools/preview/check-ui.mjs`:
  - カードのスプライトを使う要素で、自分か祖先に `data-pe-tip` が無いもの（裏向きを含む）、表向きなのに `card:` でないものを違反にする。
  - ツールチップの検査（7 番）の対象に、捨て札、配備の予定、ミッションの裏、アクションの裏を足す。`?demo` の見本に無い表示は、見本を足す。
  - ツールチップの中で、本文が 11 px 以上で読める場所が画像か欄に 1 つあることを確かめる。390 × 844・390 × 600・844 × 390・1366 × 768 で、手札・配備カード・衛星・褒賞・アクションを対象にする。

## エッジケース

| 状況 | 挙動 |
| --- | --- |
| 捨て札が空 | 今の文「Discard pile: 0」 |
| 配備の予定にカードが無い（`cardKey` が無い） | カードの絵もツールチップも出さない（今と同じ） |
| 予定のカードの絵が小さく半透明（幅 28 px） | ツールチップは同じに出す |
| 画像の読み込みに失敗 | 下地の色の上に、重ねた文と欄が出る |
| 縮小率の測定が終わっていない（`.pe-ft-pending`） | 測定の後で、表示中のツールチップの形をもう一度決める |
| 翻訳や疑似翻訳で文が長い | 画像の文は自動で縮む。11 px 未満になれば欄に全文が出る |
| 016 §3.4 の短縮の面（英語） | 欄の全文は 1 回だけ |
| 画面が低く、欄の全文と注記が入らない | 画像を左に小さく置く形にする。タッチは中をスクロールする |

## 未確定事項

作者への質問は無い。

## 受け入れ条件

- [x] 表向きのカードのどの表示にも、カードのツールチップが出る。裏向きのカードには文のツールチップが出る（§1）。
- [x] 画像が届く前でも、効果文が読める。拡大用への差し替えで空白にならない（§2）。
- [x] 欄の語が §3 の表のとおりになっている。
- [x] 注記が §4-2 の文と対象のとおりに、欄の最後に出る（§4）。
- [x] 390 × 844・390 × 600・844 × 390・1366 × 768 で、手札・配備カード・衛星・褒賞・アクションのどのツールチップにも、11 px 以上で読める本文がある（§5）。
- [x] 本文が 11 px 以上で画像に出る形では、同じ文を欄に繰り返さない（§5）。
- [x] §7 の検査を足し、`npm run lint`・`npm run test:js`・`npm run check:ui` が通る。
- [x] 欄の語と注記が `npm run build:translations-ja` の表に出る。
