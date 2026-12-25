# 開発用ドキュメント

PROJECT EDGEWORTH の BGA 実装に関する開発用ドキュメントの索引です。

## 構成

| パス | 内容 |
| --- | --- |
| [tasks.md](tasks.md) | タスク一覧と進捗（作者の作業を含む） |
| [specs/](specs/README.md) | 仕様書。実装の前に必ずここへ作成する |
| [development/git-workflow.md](development/git-workflow.md) | Git 運用ルール（ブランチ・ワークツリー・コミット・PR・後始末） |
| [development/task-workflow.md](development/task-workflow.md) | タスクの進め方とサブエージェントへの委託方法 |
| [development/cicd.md](development/cicd.md) | CI/CD の方針（lint の段階導入、マージの運用、Studio 同期の予定） |
| [development/rule-questions.md](development/rule-questions.md) | 作者への質問（処理順・同時処理・アナログ特有の操作）と回答 |
| [development/faq-workflow.md](development/faq-workflow.md) | FAQ（専用サイトのリポジトリの `faq.xlsx`）の起票・改修の手順 |
| [development/ui-conventions.md](development/ui-conventions.md) | UI を変えるときの決まり（使わないもの、5 つのクラス、ツールチップとトレイ、`preview:shots` と `check:ui`） |
| [publishing/game-description.md](publishing/game-description.md) | 英語のゲーム紹介文と BGG 登録の手順 |
| [publishing/bga-license.md](publishing/bga-license.md) | BGA のライセンス申請（作者が権利者として許諾する）の手順とメールの文面 |
| [publishing/rules-summary.md](publishing/rules-summary.md) | BGA のルール概要（wiki の Gamehelp）の英語・日本語の文面と掲載手順 |
| [publishing/rulebook-en.md](publishing/rulebook-en.md) | 英語版ルールブック（PDF）の翻訳の方針・用語集・作り方（原稿とビルドは `tools/rulebook-en/`） |
| [publishing/alpha-review-response.md](publishing/alpha-review-response.md) | BGA の Public Alpha の審査への再審査の依頼の文面（英語）と日本語の説明 |
| [publishing/card-images-consultation.md](publishing/card-images-consultation.md) | BGA へのカード画像の差し替え（文字なしの画像 + 翻訳できる文字の重ね）の相談の文面（英語）と日本語訳 |
| [publishing/alpha-announcement.md](publishing/alpha-announcement.md) | Public Alpha の告知文の案（レビュアーに試遊を頼む。英語と日本語訳）と投稿の前後の手順 |

## 一次情報

- ルールブック: `data/rulebooks/`（ページ画像。作者の手元だけにあり、Git では管理しない）
- カード画像: `data/cards/`（同上）。プロジェクトカードとアクションカード IV は、2026-12-25 に印刷に出した入稿データ（作者の手元の `.ai`）から描き直した。正は入稿データと仕様書 [002](specs/002-card-data.md)（追補 2026-12-25）
- FAQ: <https://project-edgeworth.pages.dev/faq/>（原本は `../project-edgeworth-homepage/data/faq.xlsx`）
- エラッタ: <https://project-edgeworth.pages.dev/errata/>
- BGA Studio 公式ドキュメント: <https://en.doc.boardgamearena.com/Studio>
- 姉妹リポジトリ（運用・CI/CD・BGA の知見）: `../minimum-journey-bga`

## ドキュメントを書くときのルール

- 日本語で書く。
- 仕様書と印刷物・FAQ が食い違う場合は印刷物・FAQ が正。どれにも記載のない点は「未確定事項」として明記し、作者に確認する。
- BGA フレームワークに関する記述には、確認した公式ドキュメントの URL を添える。
