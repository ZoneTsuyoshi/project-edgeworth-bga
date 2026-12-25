# 019: 2 人用オプションルール（アクションカードを 2 枚ずつ選ぶ）

| 項目 | 内容 |
| --- | --- |
| ステータス | Implemented（2026-12-25。I-32 の実装 PR） |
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
| I 予算発行も自動では手札に戻らず、戻す 1 枚に選んだときだけ戻る（下の Q-28） | FAQ 行 276 |
| 「航空技師」（P001）・「航空指揮官」（P002）で戻るカードは、戻す 1 枚に数えない。対象の 2 枚を両方選んでいれば両方戻る | FAQ 行 278 |

作者の元の言葉（2026-12-25）:「2人プレイの場合はお互いにアクションカードを２枚選択し、ラウンド終了時にそのうち１枚を手札に戻せるオプションルール」

作者の回答（Q-28、2026-12-25）:「これはこのオプションルールでは予算発行を選ばないと戻せないようにしましょう」。意味は確認済み（作者「合っている」）: このオプションでは **I 予算発行も自動では手札に戻らない**。戻す 1 枚に I を選んだときだけ戻る（例: I と IV を選んだら、次のラウンドも続けて選べるのはどちらか 1 枚だけ）。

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

I を含む例:

| ラウンド | 選んだ 2 枚 | 終わりに戻す方式: このラウンドに選べるカード → 終わりに戻す 1 枚 | 本書の方式: 手札 / 横向き（1 枚まで選べる） |
| --- | --- | --- | --- |
| 1 | I・IV | I〜V → I を戻す | I〜V / なし |
| 2 | I・II | I・II・III・V（IV は不可）→ 戻さない | II・III・V / I・IV（I を使う） |
| 3 | III・IV | III・IV・V（I・II は不可）→ … | III・IV・V / I・II |
| 4 | — | I・II・V と、戻した 1 枚（III か IV） | I・II・V / III・IV |

- 戻したが次に選ばなかったカードと、戻さなかったカードは、どちらもその次のラウンドの回収で手札にある。
- 違いは、**どのカードを戻したかが公開の時まで相手に見えない**こと（戻して選ばなかったカードは最後まで分からない）。終わりに戻す方式では、相手はそれを知ってから次の 2 枚を選べる。Q-27 で作者に確認する。
- 同じカードを毎ラウンド続けて選んでもよい（毎ラウンドの終わりに戻せるため）。
- **値 2 の回収（21）は「横 → 手札、縦は I も含めて全部 → 横」**。001 §6-1 の手順 2（縦の I → 手札）は行わない。値 1 は変えない。
- したがって I も「戻す 1 枚」に選んだときだけ続けて選べる（Q-28）。

### 4. データとサーバー

#### 4.1 データ

- **DB のスキーマは変えない**。回収（21）と窓 `PL1` の後に横向き（`ActionCardState::Sideways` = 2）のカードは「前のラウンドに選んだカード（I を含む）で、P001・P002 で戻らなかったもの」そのものなので、それを使う。別の値の保存は要らない。
- `ActionCardRepository::retrieve()` に `bool $returnBudget = true` を足し、false のときは「縦の I → 手札」の `UPDATE` を行わない。`PlanningPhase::collect` が `retrieve($this->actionPicks === 1)` を呼ぶ。通知 `actionCardsCollected` の動きは `RoundFlow::collect` が前後の差から作るので、I は `toSideways` に入る（変更なし）。窓 `PL1` も変更なし。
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

- 横向きは最大 2 枚（前のラウンドに選んだ分だけ。I を含む）なので、手札は常に 3 枚以上。選べるカードが足りなくなることはない。`canAct` は変えない。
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
- zombie は毎ラウンド I の 1 枚。2 ラウンド目からは I が横向きで `selectable`（手札）に無いが、`resolve` が既定の選択を検証から外し、`reveal` は `$picks` = 2 なら横向きからも公開できるので、そのまま進む。`canAct` は手札が 4 枚あるので真。
- P003 の比較では、zombie の 1 枚も「相手の選んだカード」に数える。

### 5. カードへの影響

| カード | 値 2 の動き | コードの変更 |
| --- | --- | --- |
| P001・P002 | 回収の前に縦向きだった該当カードを**全部**手札に戻す（II と III の両方を選んでいれば両方。Q-31）。戻る分は、戻す 1 枚に数えない（Q-29）。I は対象外 | なし。`KeepPlottedActionsPart` は縦向きの一覧と照合し、戻したカードごとに通知が出る |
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

今の文は値 2 では正しくないので、出し分ける。切り替えの値は小さいモジュール `cards/action-picks.js`（新。`setActionPicks(n)`・`actionPicks()`。既定 1）に持ち、`GameView.setup` が `normalizeGamedatas` の直後（カードを作る前）に `setActionPicks(model.actionPicks)` を呼ぶ。

| 場所 | 値 1（変えない） | 値 2 |
| --- | --- | --- |
| 横向きのカード（I を含む）のツールチップ（`ActionRow.render`。相手の領域も） | `Used last round. Returns to your hand next round.` | `Used last round. Only 1 such card can be chosen again each round.` |
| アクションカード I の面の 2 文目 | `This card can be plotted in consecutive rounds.` | 出さない |
| A002〜A005 のツールチップの注記 `NO_REPEAT` | `You cannot choose it again next round, unless a card effect returns it.` | `Next round, only 1 of your 2 chosen cards can be chosen again (card effects aside).` |
| A001 の注記 | `EVERYONE_MAIN` だけ | `EVERYONE_MAIN` と `NO_REPEAT`（値 2 の文） |

- **A001 の面の文**: `card-info.js` の `actions.A001.main` は 2 つの `_()` を改行でつないだ生成物（`scripts/build-card-info.mjs`。手で直さない）。`card-text.js` に `actionMain(key, info)` を足し、`A001` かつ値 2 なら `_('Gain [Maya] equal to your [Budget].')`（既にある翻訳の原文）を返し、それ以外は `info.main` を返す。これを `card-face-text.js` の `faceItems`（面の `main`）と `card-text.js` の `faceFullText`（ツールチップの読める全文）の 2 か所で使う。`card-face-text.js` の縮小率の控えは文ごとなので、そのまま働く。
- **注記**: `card-notes.js` の `NO_REPEAT` の getter が値で文を選び、`noteTexts` が値 2 の `A001` にだけ `NOTES.NO_REPEAT` を末尾に足す。`CARD_NOTES` と注記の ID は変えない（`tests/js/card-tooltips.test.mjs` が 017 の表との一致を検査するため）。
- `Material/CardTexts.php` の A001 の `mainJa`・`mainEn` は印刷どおりの定義で、画面の文はクライアントの `card-info.js` から出るので変えない。カードの画像は文字なし（015）なので作り直さない。
- サーバーの `Used last round. Returns to your hand next round.`（`PlanningPhase::validate`）は値 1 のときだけ通る。

I を特別扱いしている所（`BUDGET_ACTION`・`A001` などで検索）:

| 場所 | 値 2 |
| --- | --- |
| `ActionCardRepository::retrieve`（I を手札に戻す） | 直す（§4.1） |
| `PlanningPhase::defaultChoice`（zombie は I） | 変えない（§4.4） |
| `BudgetPhase`（I のボーナスの保持者） | 変えない |
| 面の 2 文目、ツールチップ | 直す（上の表） |
| `ui/round-track.js`、`PlanningPlot`、`ActionRow` | I の特別扱いは無い。変えない |
| `ActionCardState`・`ActionCardRepository`・`PlanningPhase::selectable`・`defaultChoice` のコメント（「I 以外が横」「I は常に選べる」） | 値 2 では違うことを書き足す |

### 7. テスト

| 種類 | 内容 |
| --- | --- |
| Unit | `GameOptions`: 106 の 1・2・未設定、値 2 で 3・4 人は例外、未知の値は例外 |
| Unit | `NoActionOverlapCondition`: 一覧どうしで 0 枚被り・1 枚被り・2 枚被り、相手が 1 枚（zombie）、整数の形 |
| Integration（`PlanningPhaseTest`） | §3 の 2 つの表の 4 ラウンドの `selectable`・`reusable`。I と IV を選んだ次のラウンドは、両方は拒否、片方ずつは選べる（I も横向き）。拒否: 1 枚・3 枚・同じ 2 枚・縦横どちらにもない番号・横向き 2 枚・値 2 に `action`。公開後の縦向き 2 枚、`bonus_holders`、実施するフェイズ。`defaultChoice` が 1 枚で公開でき、2 ラウンド続けても（2 回目は横向きの I）進む。値 1 の回収は I が手札に戻る |
| Integration（`MachineRoundTest` か新規） | 値 2 で 2 ラウンド通す。`actionRevealed` が 4 つ、統計 2 枚分。P001（II・III の両方が戻る）、P001 と横向き 1 枚の併用、P003（被りあり・なし）、EUROPA の宣言。zombie の 1 枚 |
| Integration | `getAllDatas` の `actionPicks`。相手の未公開の 2 枚が args・通知・`getAllDatas` に出ない。値 1 の args に `reusable` が無い |
| JS | `logic/plot.js`、要約の形、`setActionPicks(2)` で `NO_REPEAT`・A001 の注記・面の `main`（2 文目が無い）が切り替わり、1 に戻すと元どおり |
| プレビュー | `make-state-samples.mjs` に、盤面の見本 `two-players-standard-6col` で `planning-two`（値 2、横向き 2 枚、1 枚選択中）、`planning-two-confirmed`、`planning-two-revealed`（`actionRevealed` 4 つの後。縦 2 枚）。`tools/preview/main.js` に、見本の `actionPicks`・`actionCards` で盤面の見本を差し替える処理を足す |

`npm run preview:shots` の画像を見て、`npm run check:ui` を通す。自分の列は、値 2 では横向きが 2 枚になりうる（`.pe-action-slot-side` は wide・medium で幅が広がる）ので、360〜2560 の幅で折り返しと重なりを確かめる。

### 8. 実装と配備

- 実装は PR 1 本（サーバー・画面・オプション・テスト）。
- 作者の了承までアルファ版には配備しない（2026-12-25 時点で未確認）。`main` へのマージで Studio には同期される。マージ後、Studio の Manage game でゲームオプションの再読み込みが必要。

### 9. 実装の PR で直す既存の仕様書の箇所

回答（Q-27〜Q-31）を反映して、次に値 2 の扱いを足す。本書の PR では本文を変えない。

| 仕様書 | 箇所 |
| --- | --- |
| 001 | §3（オプションの追加）、§6-1（値 2 は回収の手順 2 を行わない、プロットの枚数、横向きから 1 枚）、§7-1（ボーナス 2 つ）、エッジケースの表と受け入れ条件の I の回収 |
| 004 | §7（オプションの表に 106） |
| 007 | `PL1`・`PL2` と §10-1 の P001〜P003 の行 |
| 008 | §3-1（2 枚の操作、回収）、§9-1（zombie は I の 1 枚。横向きの I も選ぶ） |
| 009 | 状態 22・23 の行 |
| 010 | §6.1（縦向きが 2 枚）、§9.3（`actions`）、`getAllDatas` の `actionPicks`、22 の args の `reusable` |
| 011 | 条件 K10（一覧どうしの比較） |
| 017 | §4-2 の `NO_REPEAT`（値 2 の文と、A001 にも出すこと） |
| 012 | 横向きのカードの説明（値 2 は I も横向きになり、1 枚選べる） |
| `docs/publishing/rules-summary.md` | ゲームオプションの節（英語・日本語） |

## エッジケース

| 状況 | 挙動 |
| --- | --- |
| 第 1 ラウンド | 横向きは無く、5 枚から 2 枚 |
| 選んだ 2 枚に I がある | I も横向きになる。次のラウンドは I ともう 1 枚のうち 1 枚だけを選び直せる（Q-28） |
| P001・P002 で戻った | 手札のカードになり、横向きの 1 枚の枠を使わない（Q-29） |
| 2 人が同じ 2 枚 | 実施するフェイズは 2 つ。両方でお互いがボーナスを持つ |
| zombie | I の 1 枚だけ。次のラウンドも I だけ（横向きから公開する） |
| 観戦者・リプレイ | 公開まで何を選んだかは見えない。公開後は今と同じ |
| 進行中の卓 | オプションは卓を作るときに決まるので影響しない（§2） |

## 未確定事項

未確定の事項はない。[rule-questions.md](../development/rule-questions.md) の第 3 弾と同じ。

| No. | 質問 | 案 | 回答（作者、2026-12-25） |
| --- | --- | --- | --- |
| Q-27 | 手札に戻す 1 枚を、いつ選ぶか | 案 A: 次の計画フェイズでまとめて選ぶ（§3）。案 B: ラウンドの終わりに手順を足し、戻したカードを相手にも見せる | 案 A |
| Q-28 | 2 枚の片方が I のとき、もう 1 枚も戻せるか | 戻せる | 案と違う。「これはこのオプションルールでは予算発行を選ばないと戻せないようにしましょう」。確認した意味: I も自動では戻らず、戻す 1 枚に I を選んだときだけ戻る（§1・§3） |
| Q-29 | P001・P002 で戻るカードは、戻す 1 枚に数えるか | 数えない | 案のとおり |
| Q-30 | オプションの名前と既定値 | §2 の英語の案。既定は通常（1 枚）、2 人の卓だけ | 案のとおり |
| Q-31 | P001・P002 の対象の 2 枚を両方選んだとき（II と III、IV と V）、両方とも手札に戻るか | 両方戻る | 案のとおり |

## 受け入れ条件

- [ ] 2 人の卓だけで値 2 を選べ、3・4 人では開始できない（§2）
- [ ] 値 2 で、2 人が 2 枚ずつ選んで同時に公開し、4 枚の和集合のフェイズを I → V で行い、2 枚の両方のボーナスを得られる（§4）
- [ ] 前のラウンドのカードを 1 枚までもう一度選べ、§3 の表のとおりに手札が変わる
- [ ] I も自動では手札に戻らず、I ともう 1 枚のうち 1 枚だけを続けて選べる（§3）
- [ ] P001〜P003 と EUROPA が §5 のとおりに働く
- [ ] zombie は I の 1 枚で、ゲームが止まらない（§4.4）
- [ ] 画面の文と操作が §6 のとおりで、相手の未公開の選択はどの経路にも出ない
- [ ] 値 1（オプションの無い卓を含む）の画面と動きが変わらず、既存のテストが変更なしで通る
- [ ] `npm run lint`、`npm run test:js`、PHP のテスト、`npm run check:ui` が通る
