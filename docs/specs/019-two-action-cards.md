# 019: 2 人用オプションルール（アクションカードを 2 枚ずつ選ぶ）

| 項目 | 内容 |
| --- | --- |
| ステータス | Draft |
| 対応タスク | I-32 |
| 作成日 | 2026-12-25 |
| 関連仕様書 | 001（§3、§6、§7-1）、004（§7）、007（`PL1`・`PL2`）、008（§2、§3-1、§9）、009（状態 20〜23）、010（§6.1、§9.3）、011（条件 K10）、014、017。参照: rule-questions Q-27〜Q-31 |

## 目的

2 人の卓だけで選べるオプションルール「アクションカードを 2 枚ずつ選ぶ」の、ゲームオプション・データ・サーバー・画面・テストを決める。

## スコープ

- 対象: ゲームオプション 106、計画フェイズ（21〜23）、カード効果への影響、画面、テスト。
- 対象外: 3・4 人のルール、値 1（通常）の動き（一切変えない）。印刷したルールブック p.28 の OPTION RULES にはこのルールはない。

## 仕様

### 1. ルール（決まっていること。変えない）

出典は専用サイトのリポジトリの `data/faq.xlsx` の `faq` シート。

| 内容 | 出典 |
| --- | --- |
| 2 人用のオプションルール。計画フェイズで、お互いにアクションカードを 2 枚ずつ選び、同時に公開する。選んだ 2 枚は、どちらもアクション選択ボーナスを得られる | FAQ 行 276 |
| ラウンドの終わりに、選んだ 2 枚のうち 1 枚を手札に戻せる。戻したカードは、次のラウンドも続けて選べる。戻すのは任意で、戻さなかったカードは通常どおり次のラウンドは選べない | FAQ 行 276 |
| 「ロンサムラビット」（P003）の 2 マヤは、自分が選んだ 2 枚が、どちらも相手の選んだ 2 枚と被らなかったラウンドに獲得できる。1 枚でも被ったら獲得できない | FAQ 行 277 |

作者の元の言葉（2026-12-25）:「2人プレイの場合はお互いにアクションカードを２枚選択し、ラウンド終了時にそのうち１枚を手札に戻せるオプションルール」

以下、値 2 のときの動きを書く。選ぶ 2 枚は別のアクション（各 1 枚しか持たない）で、2 枚とも必ず選ぶ。

### 2. ゲームオプション 106

`src/gameoptions.jsonc` の 105 の後に足す。コメントは最上位のオブジェクトの中にだけ書く（同ファイル冒頭の決まり）。

| 項目 | 値 |
| --- | --- |
| `name` | `Action cards per round (2 players)` |
| 値 1 | `name`: `1 card each`（通常） |
| 値 2 | `name`: `2 cards each`、`tmdisplay`: `2 Action Cards each` |
| `default` / `level` | 1 / `additional` |
| `startcondition` | 値 `"2"` に `{"type": "maxplayers", "value": 2, "message": "Choosing 2 Action Cards is available only for 2 players."}`（101 の 2x2 と同じ形） |

- `Material/OptionId::ACTION_CARDS = 106`、`Setup/ActionPicks`（`enum ActionPicks: int { case One = 1; case Two = 2; }`）。
- `Setup/GameOptions`（セットアップだけで使う）に `actionPicks` を足し、`fromTableOptions` で読む。値 2 で 2 人でなければ例外、未知の値も例外（101 と同じ二重の検証。004 §7）。
- 進行中の処理は `Game::pePublicFame` と同じ形でテーブルから直接読む: `ActionPicks::tryFrom($this->bga->tableOptions->get(OptionId::ACTION_CARDS) ?? 1)`。**オプションが無い進行中の卓は `get` が null を返し、値 1 になる**。
- 渡し方: `FlowContext` に `int $actionPicks = 1` を足し、`ActionPhases::load` → `new PlanningPhase($services, $actionPicks)` へ渡す。既定が 1 なので既存のテストは変えない。
- `PublicView::build`（`getAllDatas`）に `actionPicks`（1 か 2）を足す。

### 3. 手札に戻す 1 枚（Q-27 の案 A）

ラウンドの終わりに専用の手順を足さない。次の計画フェイズの選択にまとめ、**「前のラウンドに選んだカード（横向き）のうち 1 枚までを、もう一度選べる」**とする。毎ラウンドの待ちが 1 回減る。

選べる組み合わせと、その後の手札の状態は、終わりに 1 枚戻すのと同じになる。例（片方のプレイヤー。第 1 ラウンドの前は 5 枚すべて手札）:

| ラウンド | 選んだ 2 枚 | 終わりに戻す方式: このラウンドに選べるカード → 終わりに戻す 1 枚 | 本書の方式: 手札 / 横向き（1 枚まで選べる） |
| --- | --- | --- | --- |
| 1 | II・III | I〜V → II を戻す | I〜V / なし |
| 2 | II・IV | I・II・IV・V（III は不可）→ 戻さない | I・IV・V / II・III（II を使う） |
| 3 | III・V | I・III・V（II・IV は不可）→ V を戻す | I・III・V / II・IV |
| 4 | V・II | I・II・IV・V（III は不可）→ … | I・II・IV / III・V（V を使う） |

- 戻したが次に選ばなかったカードと、戻さなかったカードは、どちらもその次のラウンドの回収で手札にある。
- 違いは、**どのカードを戻したかが公開の時まで相手に見えない**こと（戻して選ばなかったカードは最後まで分からない）。終わりに戻す方式では、相手はそれを知ってから次の 2 枚を選べる。Q-27 で作者に確認する。
- 同じカードを毎ラウンド続けて選んでもよい（毎ラウンドの終わりに戻せるため）。
- 回収の順（001 §6-1: 横 → 手札、縦の I → 手札、残りの縦 → 横）は変えない。I は必ず手札に戻るので、戻す 1 枚に数えない（Q-28）。

### 4. データとサーバー

#### 4.1 データ

- **DB のスキーマは変えない**。回収（21）と窓 `PL1` の後に横向き（`ActionCardState::Sideways` = 2）のカードは「前のラウンドに選んだ、I 以外で、P001・P002 で戻らなかったカード」そのものなので、それを使う。
- 1 人の縦向き（`Upright`）が 2 枚になる。`ActionCardRepository::reveal(int $playerId, int $actionNo)` は「手札にある」「縦向きが無い」を検査しているので、`int $picks = 1` を足し、縦向きが `$picks` 枚未満であることを検査する。`$picks` が 2 のときは横向きからも公開できる（横向き 1 枚までの検査は `PlanningPhase::validate` が行う）。
- `choice_data`（状態 22）: 値 1 は `{"action": n}`（変更なし）、値 2 は `{"actions": [n, m]}`（昇順）。

#### 4.2 `Flow/Action/PlanningPhase`

| メソッド | 値 2 の動き |
| --- | --- |
| `selectable($playerId)` | 変更なし（手札） |
| `reusable($playerId)`（新） | 横向きの番号（昇順）。値 1 は空。`ActionCardRepository` に `sidewaysOf` を足す |
| `validate` | 下の表 |
| `defaultChoice` | `{"actions": [1]}`（§4.4） |
| `resolve` | 確定内容が `defaultChoice` と一致するもの以外を `validate` する。席順、番号の昇順に 1 枚ずつ `reveal`・`holders[n][] = 本人`・`StepOutcome(本人, 'plot', false, ['action' => n])` |

検証（`RuleViolation` の英文は `clienttranslate`。上から順に調べる）:

| 条件 | 文 |
| --- | --- |
| `actions` が整数 2 つの配列で、2 つが別で、1〜5 | `Choose 2 different Action Cards` |
| どちらも `selectable` か `reusable` にある | `Select an action card`（既存） |
| `reusable` のカードは 1 枚まで | `You can choose only 1 Action Card used last round. Cancel it to choose this one.` |

- 横向きは最大 2 枚（前のラウンドに選んだ分だけ）なので、手札は常に 3 枚以上。選べるカードが足りなくなることはない。`canAct` は変えない。
- 値 1 の `validate` は今のまま（`action` だけを読む。`actions` だけの内容は `Select an action card` になる）。

#### 4.3 状態・args・通知

- `States/PlanningPlot::actConfirmPlot(int $actionNo, ?int $secondActionNo = null)`。`$secondActionNo` が null なら `['action' => $actionNo]`、あれば `['actions' => 昇順の 2 つ]`。値 1 のクライアントは今と同じ引数だけを送る。
- args（`ChoiceArgs::detail` の `PLANNING_PLOT`）: 値 1 は `selectable` だけ（今のまま）。値 2 は `reusable` を足す。
- 本人宛ての `choiceRecorded` の `summary` は `choice_data` そのまま（`action` か `actions`）。
- 公開（23）: `bonus_holders` は 2 枚それぞれに保持者を入れる。実施するフェイズは 2 人の 4 枚の和集合（2〜4 種類）を I → V の順（`RoundFlow::route` は変更なし）。
- 通知 `actionRevealed` は **1 枚につき 1 つ**（1 ラウンドに通常 4 つ。`OutcomeNotices::reveal` は変更なし）。統計 `actions_chosen_1`〜`5`（`StatsRecorder`）とクライアントの保持者の更新は、このままで 2 枚分を数える。
- `RoundFlow::reveal` は `$choices[$outcome->playerId] = …` で上書きしているので、**`$choices[$outcome->playerId][] = …` にして一覧にする**（直さないと P003 が 2 枚目しか比べない）。`ActionEvents::reveal` の型注記も `array<int, list<int>>` にする。

#### 4.4 zombie

今と同じく **I 予算発行だけを選ぶ（1 枚。2 枚目は選ばない）**。コストも失敗のリスクもなく、残った人の選べるものを変えないため（技術的な判断）。

- `StepRunner::zombie` は検証せず保存し、`resolve` で検証するので、`resolve` は `defaultChoice` と一致する内容を検証から外す。クライアントからの `actions: [1]` は確定の時の `validate`（`peConfirm`）で拒否される。
- P003 の比較では、zombie の 1 枚も「相手の選んだカード」に数える。

### 5. カードへの影響

| カード | 値 2 の動き | コードの変更 |
| --- | --- | --- |
| P001・P002 | 回収の前に縦向きだった該当カードを**全部**手札に戻す（II と III の両方を選んでいれば両方。Q-31）。戻る分は、戻す 1 枚に数えない（Q-29） | なし。`KeepPlottedActionsPart` は縦向きの一覧と照合し、戻したカードごとに通知が出る |
| P003 | 自分の 2 枚が 1 枚でも相手の 2 枚と被れば成立しない。2 マヤは 1 回（P003 を 2 枚持てばそれぞれ。今のまま） | `NoActionOverlapCondition` の `choices` をプレイヤーごとの一覧にする。`(array)` で受ければ、整数の形（記録済みのイベント、既存のテスト）もそのまま通る |
| EUROPA（R016〜R020） | 2 枚のどちらでもないアクションについて宣言できる（`bonus_holders` に自分がいるかで判定するため） | なし |
| P007、R015（stealth DEIMOS） | ボーナスを得ていることが条件。I を選んでいれば働く | なし |
| DEIMOS（R011〜R015） | 得たボーナスの中身を変える。2 つ得れば、それぞれのフェイズで働く | なし |
| P071 | 企画のボーナスを得たときに働く | なし |

`Material/CardTexts.php` の文面で、アクションの選択・ボーナス・アクションカードに触れるのは、上の表のカードだけ（2026-12-25 に確認。褒賞・ミッションには無い）。1 ラウンドに 1 人が 2 つ以上のボーナスを持つことは、EUROPA の宣言で今も起きるので、各フェイズの処理は変えない。

### 6. 画面

クライアントは `actionPicks`（`normalize.js` でモデル `m.actionPicks` に。無ければ 1）で分ける。**値 1 の画面と動きは一切変えない**。

#### 6.1 選ぶ（`states/PlacementStates.js` の `PlanningPlot`、`cards/HandView.js` の `ActionRow`）

自分の領域のアクションカードの列で 2 枚選ぶ。押すと選択、もう一度押すと取り消し。2 枚そろうと [Confirm] を出す（`primary`。確定後の選び直しは `Confirm the new choice`）。

| カードの状態 | 見た目 | 押したとき |
| --- | --- | --- |
| 選択中 | `pe-picked` | 取り消す |
| 選べる（手札。横向きは 1 枚も選んでいないとき） | `pe-can` | 選ぶ |
| 2 枚目の横向き（横向きを 1 枚選んだ後） | `pe-off` | `You can choose only 1 Action Card used last round. Cancel it to choose this one.` |
| 2 枚選んだ後の、ほかのカード | `pe-off` | `You can choose only 2 Action Cards. Cancel one to choose another.` |

- 理由は `refuse()`（`ui/refuse.js`。014 §6.3）で出す。上の表の 2 つの条件に当たる横向きは、先の行（横向き）の文を出す。
- 横向きのカードは回転したまま選べる。`.pe-sideways.pe-can` と `.pe-sideways.pe-picked` は `filter: none` にして、選べることを灰色にしないで示す。
- 選択の判定は純粋関数 `states/logic/plot.js`（`togglePick(picked, no)`、`plotBlock(picked, no, reusable)`）にする。
- `ActionRow` の `chosen`（1 つ）と `onChange(no)` は、番号の配列にする。`setPlot(confirmed, actionNo)` は 1 枚前提なので `setPlot(confirmed, nos)`（`number[] | null`）にし、選んだ 2 枚の両方に `Planned` の印を付ける。呼び出し元は `notifications.js` の `choiceRecorded`（`summary.actions ?? [summary.action]`）、`GameView.refreshMarks`（null のまま）、`PlanningPlot`。

#### 6.2 タイトルと要約

| 場面 | ステータスバー |
| --- | --- |
| 0 枚 | `${you} must choose 2 Action Cards` |
| 1 枚 | `${you} must choose 1 more Action Card` |
| 2 枚 | `${you} chose 2 Action Cards. Confirm them` |
| 確定後 | 既存の `You have confirmed: ${summary}. Waiting for other players`。`summary` は `II Deploy + IV Establish Link` の形（番号の昇順） |

`PlanningPlot` の状態の説明文（`must choose an Action Card`。観戦者などに出る）は変えない。

#### 6.3 復元と、相手の見え方

- 確定後の [Change my choice]: `restore` で `choice.actions` を選択に戻す。
- ページの再読み込み: `_private.myChoice`（`{"actions": […]}`）と `selectable`・`reusable` から復元する（`action_card` は公開まで変わらない）。選択中（未確定）の内容は、今と同じく復元しない。
- 相手の領域: 確定すると裏向きのカードを `actionPicks` 枚出す。公開で縦向きが 2 枚になる。横向きは最大 2 枚。
- RoundTrack（`ui/RoundTrack.js`）: 変更なし。選ばれた段が 2〜4 つになり、同じ段に 2 人の印が並ぶことがある。

#### 6.4 カードの使い方の説明

今の文は値 2 では正しくないので、出し分ける。

| 場所 | 値 1（変えない） | 値 2 |
| --- | --- | --- |
| 横向きのカードのツールチップ（`ActionRow.render`。相手の領域も） | `Used last round. Returns to your hand next round.` | `Used last round. Only 1 such card can be chosen again each round.` |
| A002〜A005 のツールチップの注記 `NO_REPEAT`（`cards/card-notes.js`、017 §4-2） | `You cannot choose it again next round, unless a card effect returns it.` | `Next round, only 1 of your 2 chosen cards can be chosen again (card effects aside).` |

- `NO_REPEAT` は、`card-notes.js` に切り替えの関数（`setActionPicks(n)`。`GameView` の初期化で 1 回呼ぶ）を置き、getter が文を選ぶ。注記の ID は増やさない（`tests/js/card-tooltips.test.mjs` が 017 の表との一致を検査するため）。
- サーバーの `Used last round. Returns to your hand next round.`（`PlanningPhase::validate`）は値 1 のときだけ通る。
- アクションカード I の面の文（連続して選べる）は値 2 でも正しい。

### 7. テスト

| 種類 | 内容 |
| --- | --- |
| Unit | `GameOptions`: 106 の 1・2・未設定、値 2 で 3・4 人は例外、未知の値は例外 |
| Unit | `NoActionOverlapCondition`: 一覧どうしで 0 枚被り・1 枚被り・2 枚被り、相手が 1 枚（zombie）、整数の形 |
| Integration（`PlanningPhaseTest`） | §3 の表の 4 ラウンドの `selectable`・`reusable`。拒否: 1 枚・3 枚・同じ 2 枚・縦横どちらにもない番号・横向き 2 枚・値 2 に `action`。公開後の縦向き 2 枚、`bonus_holders`、実施するフェイズ。`defaultChoice` が 1 枚で公開できる |
| Integration（`MachineRoundTest` か新規） | 値 2 で 2 ラウンド通す。`actionRevealed` が 4 つ、統計 2 枚分。P001（II・III の両方が戻る）、P001 と横向き 1 枚の併用、P003（被りあり・なし）、EUROPA の宣言。zombie の 1 枚 |
| Integration | `getAllDatas` の `actionPicks`。相手の未公開の 2 枚が args・通知・`getAllDatas` に出ない。値 1 の args に `reusable` が無い |
| JS | `logic/plot.js`、要約の形、`setActionPicks` で `NO_REPEAT` が切り替わり、既定に戻る |
| プレビュー | `make-state-samples.mjs` に、盤面の見本 `two-players-standard-6col` で `planning-two`（値 2、横向き 2 枚、1 枚選択中）、`planning-two-confirmed`、`planning-two-revealed`（`actionRevealed` 4 つの後。縦 2 枚）。`tools/preview/main.js` に、見本の `actionPicks`・`actionCards` で盤面の見本を差し替える処理を足す |

`npm run preview:shots` の画像を見て、`npm run check:ui` を通す。自分の列は、値 2 では横向きが 2 枚になりうる（`.pe-action-slot-side` は wide・medium で幅が広がる）ので、360〜2560 の幅で折り返しと重なりを確かめる。

### 8. 実装と配備

- 実装は PR 1 本（サーバー・画面・オプション・テスト）。
- 作者の了承までアルファ版には配備しない（2026-12-25 時点で未確認）。`main` へのマージで Studio には同期される。マージ後、Studio の Manage game でゲームオプションの再読み込みが必要。

### 9. 実装の PR で直す既存の仕様書の箇所

Q-27〜Q-31 の回答を反映して、次に値 2 の扱いを足す。本書の PR では本文を変えない。

| 仕様書 | 箇所 |
| --- | --- |
| 001 | §3（オプションの追加）、§6-1（プロットの枚数、横向きから 1 枚）、§7-1（ボーナス 2 つ） |
| 004 | §7（オプションの表に 106） |
| 007 | `PL1`・`PL2` と §10-1 の P001〜P003 の行 |
| 008 | §3-1（2 枚の操作）、§9-1（zombie は I の 1 枚） |
| 009 | 状態 22・23 の行 |
| 010 | §6.1（縦向きが 2 枚）、§9.3（`actions`）、`getAllDatas` の `actionPicks`、22 の args の `reusable` |
| 011 | 条件 K10（一覧どうしの比較） |
| 017 | §4-2 の `NO_REPEAT` |
| `docs/publishing/rules-summary.md` | ゲームオプションの節（英語・日本語） |

## エッジケース

| 状況 | 挙動 |
| --- | --- |
| 第 1 ラウンド | 横向きは無く、5 枚から 2 枚 |
| 選んだ 2 枚に I がある | I は回収で手札に戻り、もう 1 枚は次のラウンドに横向きから選べる（次のラウンドは 5 枚すべてが選べる。Q-28） |
| P001・P002 で戻った | 手札のカードになり、横向きの 1 枚の枠を使わない（Q-29） |
| 2 人が同じ 2 枚 | 実施するフェイズは 2 つ。両方でお互いがボーナスを持つ |
| zombie | I の 1 枚だけ。次のラウンドも I だけ |
| 観戦者・リプレイ | 公開まで何を選んだかは見えない。公開後は今と同じ |
| 進行中の卓 | オプションは卓を作るときに決まるので影響しない（§2） |

## 未確定事項

[rule-questions.md](../development/rule-questions.md) の第 3 弾と同じ。回答がなければ暫定案で了承とみなす。

| No. | 質問 | 暫定案 | 回答 |
| --- | --- | --- | --- |
| Q-27 | 手札に戻す 1 枚を、いつ選ぶか | 案 A: 次の計画フェイズでまとめて選ぶ（§3）。案 B: ラウンドの終わりに手順を足し、戻したカードを相手にも見せる | 回答待ち |
| Q-28 | 2 枚の片方が I のとき、もう 1 枚も戻せるか | 戻せる | 回答待ち |
| Q-29 | P001・P002 で戻るカードは、戻す 1 枚に数えるか | 数えない | 回答待ち |
| Q-30 | オプションの名前と既定値 | §2 の英語の案。既定は通常（1 枚）、2 人の卓だけ | 回答待ち |
| Q-31 | P001・P002 の対象の 2 枚を両方選んだとき（II と III、IV と V）、両方とも手札に戻るか | 両方戻る | 回答待ち |

暫定案以外になった場合の影響: Q-27 の案 B は状態の追加が必要。Q-28 の「戻せない」と Q-29 の「数える」は、横向きのカードだけでは判断できないので、値を 1 つ保存する必要がある。Q-31 の「片方だけ」は、どちらを戻すかを聞く操作が必要。

## 受け入れ条件

- [ ] 2 人の卓だけで値 2 を選べ、3・4 人では開始できない（§2）
- [ ] 値 2 で、2 人が 2 枚ずつ選んで同時に公開し、4 枚の和集合のフェイズを I → V で行い、2 枚の両方のボーナスを得られる（§4）
- [ ] 前のラウンドのカードを 1 枚までもう一度選べ、§3 の表のとおりに手札が変わる
- [ ] P001〜P003 と EUROPA が §5 のとおりに働く
- [ ] zombie は I の 1 枚で、ゲームが止まらない（§4.4）
- [ ] 画面の文と操作が §6 のとおりで、相手の未公開の選択はどの経路にも出ない
- [ ] 値 1（オプションの無い卓を含む）の画面と動きが変わらず、既存のテストが変更なしで通る
- [ ] `npm run lint`、`npm run test:js`、PHP のテスト、`npm run check:ui` が通る
