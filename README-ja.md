# dsh-local-ai

**Ollama を DeepSeek Harness に統合し、ローカルモデルをルーティング可能な第一級プロバイダーに — ルールに応じてローカル実行し、失敗時はクラウドへ自動フォールバック。**

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · **日本語** · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0`（`0.4.1-alpha.1` PTC 既定モード対応）· Node `^24.22.3 || >=26.13.1` · Apache-2.0 · コミュニティプラグイン（DeepSeek 公式とは無関係）
<!-- /automd:compat -->

![dsh-local-ai の実機ツール結果カード](docs/assets/dsh-local-ai-tool-card-2026-12-13.png)

## 概要

`dsh-local-ai` は DeepSeek Harness 向けのヘッドレス・ホスト専用ローカルモデルプラグインです。`ctx.llm.registerAdapter` を通じてローカルの Ollama や OpenAI 互換サーバー（LM Studio・vLLM・llama.cpp）を第一級プロバイダーとして登録し、5 つのモデル管理ツール、`/ollama` 状態コマンド、目的やキーワードに応じたローカルルーティングを提供します。

最初のトークンが返る前にローカルバックエンドが応答不可またはタイムアウトになった場合、自動的にクラウドへフォールバックするため会話が途切れません。

## クイックスタート

### 1. インストール

```sh
dsh plugin --profile <name> add dsh-local-ai
```

### 2. ローカルバックエンドとルーティング設定（任意）

既定ではローカルループバック `127.0.0.1:11434`（HTTP）を参照し、`route: []` のため自動で通信を乗っ取りません。キーワードや用途別にローカルへ振り分けたり LM Studio 等を追加する場合は、profile patch で `baseURL`・`backends`・`route` を設定します。

### 3. ローカルモデル状態の確認

プロファイル再起動後、`/ollama` を実行するか、エージェントに `ollama_list` / `ollama_health` を呼び出させて状態を確認します。

## 主な機能

- **第一級ローカル `LlmAdapter`**：`ctx.llm.registerAdapter` により `ollama` と任意の `openai:<name>` バックエンドを登録します。
- **ルールベースルーティングと自動フォールバック**：`purpose`（`compaction` / `session-title`）、大文字小文字非区別の `keywords`、`always` で一致判定し、最初のトークン前に失敗した場合は `next()` へフォールバックします。
- **5 つのモデル管理ツール**：`ollama_list`・`ollama_show`・`ollama_pull`・`ollama_remove`・`ollama_health` を同梱します。
- **ワンショット状態確認**：`/ollama` はデーモン停止時でも例外を投げず best-effort で API 状態・稼働モデル・導入一覧を要約します。
- **同時実行・タイムアウト制御**：通常推論（`requestTimeoutMs`）と会話圧縮（`compactionTimeoutMs`）のタイムアウトを分離し、`maxConcurrentRequests` と `queueTimeoutMs` でローカル GPU 負荷を保護します。
- **既定承認ゲートと出力マスキング**：`modelChangeApproval: true` により `ollama_pull` / `ollama_remove` を fail-closed 承認制とし、エラーや URL から userinfo・秘密クエリ・制御文字を除去します。

## 仕組み

![dsh-local-ai ワークフロー](docs/assets/dsh-local-ai-flow-v5-light.svg)

起動時に `ollama` と `openai:<name>` アダプターを `ctx.llm` へ登録し、`route` 用のリスナーを接続します。各リクエストは先頭一致ルールでローカル並列キューに入り、最初の delta 前に失敗した場合はクラウドへフォールバックします（`IMAGE_OFFLOAD_REQUIRED` エラーを除く）。

## コマンド・ツール・UI

| サーフェス | 種別 | 説明 |
|---|---|---|
| `/ollama` | Command | Ollama API 健全性・稼働中モデル・ローカル一覧の best-effort 概要 |
| `ollama_list` | Tool | 導入済み Ollama モデル・容量・稼働状態を一覧表示 |
| `ollama_show` | Tool | 指定モデルのパラメータ規模・量子化形式・コンテキスト長を表示 |
| `ollama_pull` | Tool | 新規 Ollama モデルを取得（既定で `modelChangeApproval` 保護） |
| `ollama_remove` | Tool | 指定ローカルモデルを削除（既定で `modelChangeApproval` 保護） |
| `ollama_health` | Tool | Ollama HTTP API 疎通・バージョン・ローカルプロセス状態を確認 |
| `ollama` / `openai:<name>` | LlmAdapter | ホストとルーティングから選択可能な第一級ローカルプロバイダー |

## 設定

主要な 11 キーを示します。全 30 キーの詳細は [docs/configuration.md](docs/configuration.md) を参照してください。

| キー | 既定値 | 説明 |
|---|---|---|
| `baseURL` | `127.0.0.1:11434` (HTTP) | Ollama HTTP サーバーアドレス |
| `requestTimeoutMs` | `30000` | 通常推論および API 呼び出しのタイムアウト（ミリ秒） |
| `compactionTimeoutMs` | `1800000` | セッション圧縮（`compaction`）要求のタイムアウト（ミリ秒） |
| `maxConcurrentRequests` | `2` | ローカルバックエンドへの最大同時リクエスト数 |
| `queueTimeoutMs` | `30000` | 同時実行枠が満杯のときの待機タイムアウト（ミリ秒） |
| `defaultContextWindow` | `8192` | モデル未宣言時の既定コンテキスト長 |
| `maxTokens` | `4096` | 1 回の応答あたりの既定最大出力トークン数 |
| `vision` | `true` | 画像添付をビジョン対応ローカルモデルへ転送するか |
| `models` | `[]` | 明示的な Ollama モデル定義・パラメータ上書き |
| `backends` | `[]` | `openai:<name>` として登録する OpenAI 互換バックエンド一覧 |
| `route` | `[]` | 評価順に先頭一致するローカルルーティング規則 |

## セキュリティ境界・権限・既知の制限

- **宣言権限**：`network:outbound`、`native-code:none`。通信先は明示設定した `baseURL` と `backends[].baseURL` のみで、ローカルファイルの読み書き・永続化・認証情報保存は行いません。
- **変更承認（fail-closed）**：`modelChangeApproval` は既定 `true` で、`ollama_pull` / `ollama_remove` に承認を必須化します。
- **フォールバック境界**：自動フォールバックは最初のトークン出力前のみ。`IMAGE_OFFLOAD_REQUIRED` は機密画像の意図せぬクラウド送信を防ぐためそのままエラー送出します。
- **非侵入の既定動作**：`route: []` の状態では明示選択しない限りトラフィックを書き換えません。

## 互換性

| 項目 | 要件 |
|---|---|
| DeepSeek Harness | `>=0.3.0-rc.4 <0.4.0-0 \|\| >=0.4.0-rc.1 <0.5.0-0` |
| Node.js | `^24.22.3 \|\| >=26.13.1` |
| ピア依存 | `@deepseek-ai/dsh-attachment`, `@deepseek-ai/dsh-commands`, `@deepseek-ai/dsh-llm`, `@deepseek-ai/dsh-subprocess`, `@deepseek-ai/dsh-timeout`, `@deepseek-ai/dsh-tools` |
| ライフサイクル | トランザクション型 profile-bundle 導入、再起動で有効化、`dispose` 対応 |

## 拡張と応用

- **LM Studio / vLLM / llama.cpp 接続**：`backends` に `/v1` エンドポイントを追加すると `openai:<name>` として利用できます。
- **会話圧縮のローカル化**：`route: [{ model: "llama3.2", purpose: "compaction" }]` と `compactionTimeoutMs` を組み合わせて長文要約をオフロードします。
- **プライバシーキーワード分離**：`keywords: ["confidential", "offline"]` で機密ターンをローカル固定にできます。

## FAQ

### Ollama が停止しているとセッションが壊れますか？

いいえ。最初のトークン前に失敗すれば自動でクラウドへフォールバックし、`/ollama` も best-effort で動作します（`IMAGE_OFFLOAD_REQUIRED` を除く）。

### 通信先とデータ保存はどうなっていますか？

設定した `baseURL` と `backends[].baseURL` のみに送信され、ファイル読み書きや認証情報保存は行いません。

### 既定で勝手にローカルへ転送されますか？

いいえ。`route` は既定で空のため、明示ルールまたはプロバイダー選択時のみローカルへ送られます。

## エコシステムと連携

- ホスト専用サービスプラグインであり UI スロットや `webServer` ルートを占有しません。ツール名は `ollama_` プレフィックスで衝突を回避します。
- **dsh-mask** との併用により、マスキングとキーワードベースのローカルルーティングを組み合わせられます。
- 全プラグイン一覧は [docs/family.md](docs/family.md) を参照してください。

## 開発とライセンス

```sh
pnpm run check
pnpm run verify:readme-sync
```

ライセンス：[Apache-2.0](LICENSE)。
