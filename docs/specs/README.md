# 仕様書

実装の前に、必ずここへ仕様書を作成します。作り方は [../development/task-workflow.md](../development/task-workflow.md) を参照してください。

- ファイル名: `NNN-<slug>.md`（`NNN` は 3 桁の連番、`slug` は英小文字とハイフン）
- 雛形: [_template.md](_template.md)
- ステータス: `Draft`（作成中）→ `Approved`（PR マージ済み）→ `Implemented`（実装済み）

## 一覧

| No. | タイトル | ステータス | 対応タスク |
| --- | --- | --- | --- |
| 001 | [ゲームルール仕様](001-game-rules.md) | Approved | T-001 |
| 002 | [カードデータ仕様](002-card-data.md) | Approved | T-002 |
| 003 | [盤面データ](003-board-data.md) | Approved | T-003 |
| 004 | [BGA プロジェクト構成・技術方針](004-bga-architecture.md) | Approved | T-004 |
| 005 | [CI（lint）](005-ci-lint.md) | Approved | T-005 |
| 006 | [BGA Studio への自動同期](006-bga-sync.md) | Approved | T-006 |
| 007 | [効果の処理順と同時処理](007-effect-order.md) | Approved | T-007 |
| 008 | [アナログ特有の操作の BGA での表現](008-analog-operations.md) | Approved | T-008 |
| 009 | [状態遷移の設計](009-state-machine.md) | Approved | T-009 |
| 010 | [データモデル・通知の設計](010-data-model.md) | Approved | T-010 |
| 011 | [カード効果の実装方針](011-card-effects.md) | Approved | T-011 |
| 012 | [UI・アセットの設計](012-ui-assets.md) | Approved | T-012 |
| 013 | [初期手札のドラフト](013-starting-hand-draft.md) | Approved | I-22 |
| 014 | [UI の再設計（Public Alpha 審査の指摘への対応）](014-ui-redesign.md) | Implemented | I-23 |
| 015 | [BGA 用カード面（文字なしの画像と翻訳できる文字の重ね）](015-bga-card-faces.md) | Implemented | I-24 |
| 016 | [BGA 用カード面の改訂（カード番号・3 アイコン・効果アイコンの枠、英語名の意訳、効果文の短縮）](016-bga-card-faces-v2.md) | Implemented | I-25 |
| 017 | [カードのツールチップ](017-card-tooltips.md) | Approved | I-28 |
| 018 | [BGA 版の遊び方動画（英語）](018-bga-how-to-play-video.md) | Approved | I-30 |
| 019 | [2 人用オプションルール（アクションカードを 2 枚ずつ選ぶ）](019-two-action-cards.md) | Implemented | I-32 |

各仕様書は別ブランチ（`docs/spec-NNN-<slug>`）で作成し、PR のマージで `main` に入る。
