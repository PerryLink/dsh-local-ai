# dsh-local-ai

**把 Ollama 接進 DeepSeek Harness，讓本機模型成為可路由的一等提供方——請求按規則走本機，失敗自動回退雲端。**

[简体中文](README.md) · [English](README-en.md) · **繁體中文** · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0`（已對齊 `0.4.1-alpha.1` PTC 預設模式）· Node `^24.22.3 || >=26.13.1` · Apache-2.0 · 社群外掛，與 DeepSeek 官方無關
<!-- /automd:compat -->

![dsh-local-ai 真實工具結果卡片](docs/assets/dsh-local-ai-tool-card-2026-12-13.png)

## 簡介

`dsh-local-ai` 是面向 DeepSeek Harness 的無 UI 純 host 本機模型外掛。它透過 `ctx.llm.registerAdapter` 將本機 Ollama 與任意 OpenAI 相容本機後端（LM Studio、vLLM、llama.cpp）註冊為一等提供方，提供 5 個模型管理工具、`/ollama` 狀態總覽命令，以及按任務類型或關鍵字分流的本機路由規則。

當本機後端在首個 token 輸出前不可用或逾時時，請求會自動回退至雲端，確保本機服務重啟或離線不會中斷正常對話。

## 快速上手

### 1. 安裝

```sh
dsh plugin --profile <name> add dsh-local-ai
```

### 2. 設定本機後端與路由規則（可選）

預設連線本機回環 `127.0.0.1:11434`（HTTP）且不主動劫持任何請求（`route: []`）。如需按關鍵字或任務分流至本機，或接入 LM Studio 等 OpenAI 相容後端，可在 profile patch 中設定 `baseURL`、`backends` 與 `route`。

### 3. 檢查本機模型狀態

重啟目標 profile 後，輸入斜線命令 `/ollama`，或直接讓 agent 呼叫 `ollama_list` / `ollama_health` 查看本機模型與運行狀態。

## 核心能力

- **一等本機 `LlmAdapter` 提供方**：透過 `ctx.llm.registerAdapter` 註冊 `ollama` 以及每個設定項對應的 `openai:<name>` 後端（LM Studio、vLLM、llama.cpp），無需修改宿主核心。
- **規則驅動分流與自動回退**：支援按 `purpose`（`compaction` / `session-title`）、不分大小寫的 `keywords` 或 `always` 將請求路由至本機模型；首個 token 產出前失敗自動回退雲端（`next()`）。
- **五個本機模型管理工具**：內建 `ollama_list`、`ollama_show`、`ollama_pull`、`ollama_remove` 與 `ollama_health`，涵蓋發現、詳情、拉取、清理與健康檢查。
- **一鍵狀態總覽命令**：`/ollama` 以 best-effort 方式彙總 API 版本、運行中模型、已安裝清單與路由狀態，即使本機服務宕機也不會拋錯。
- **並發與逾時治理**：獨立區分常規推理逾時（`requestTimeoutMs`）與會話壓縮逾時（`compactionTimeoutMs`），並透過 `maxConcurrentRequests` 與 `queueTimeoutMs` 避免並發打爆本機顯存。
- **預設審批與輸出脫敏**：`modelChangeApproval: true` 對 `ollama_pull` / `ollama_remove` 啟用 fail-closed 審批；所有錯誤訊息與端點均會剝離 userinfo、金鑰查詢參數與控制字元。

## 工作原理

![dsh-local-ai 工作流](docs/assets/dsh-local-ai-flow-v5-light.svg)

外掛啟動時向 `ctx.llm` 註冊 `ollama` 與 `openai:<name>` 適配器，並按 `route` 掛載路由監聽器。每次推理請求按規則順序取首個命中；本機後端受並發佇列與逾時預算保護。若本機呼叫在首個 delta 前失敗，則自動交還 `next()` 回退雲端（攜帶 `IMAGE_OFFLOAD_REQUIRED` 的明確策略錯誤除外）。

## 命令、工具與介面

| 表面 | 類型 | 說明 |
|---|---|---|
| `/ollama` | Command | 一鍵展示 Ollama API 健康、目前運行模型與本機模型清單（best-effort） |
| `ollama_list` | Tool | 列出本機已安裝的 Ollama 模型、體積與運行狀態 |
| `ollama_show` | Tool | 查看指定模型的參數量、量化格式與上下文視窗 |
| `ollama_pull` | Tool | 拉取新的 Ollama 模型（預設受 `modelChangeApproval` 保護） |
| `ollama_remove` | Tool | 刪除指定本機模型（預設受 `modelChangeApproval` 保護） |
| `ollama_health` | Tool | 檢查 Ollama HTTP API 連通性、版本與本機程序狀態 |
| `ollama` / `openai:<name>` | LlmAdapter | 面向宿主與路由規則的一等本機模型提供方 |

## 設定

以下列出最高頻的 11 個設定鍵；完整 30 個鍵（含 `models[]`、`backends[]`、`route[]` 子欄位）見 [docs/configuration.md](docs/configuration.md)。

| 鍵 | 預設值 | 含義 |
|---|---|---|
| `baseURL` | `127.0.0.1:11434` (HTTP) | Ollama HTTP 服務位址 |
| `requestTimeoutMs` | `30000` | 單次常規推理或 API 請求逾時（毫秒） |
| `compactionTimeoutMs` | `1800000` | 會話壓縮（`compaction`）請求的逾時上限（毫秒） |
| `maxConcurrentRequests` | `2` | 發往本機後端的最大並發請求數 |
| `queueTimeoutMs` | `30000` | 並發滿額時的排隊等待逾時（毫秒） |
| `defaultContextWindow` | `8192` | 模型未宣告上下文視窗時的預設容量 |
| `maxTokens` | `4096` | 全域預設單次最大輸出 token 數 |
| `vision` | `true` | 是否允許將圖片附件轉發至支援視覺的本機模型 |
| `models` | `[]` | 顯式宣告的 Ollama 模型映射與參數覆蓋 |
| `backends` | `[]` | OpenAI 相容的本機後端清單（註冊為 `openai:<name>`） |
| `route` | `[]` | 本機模型路由規則清單（首個命中生效） |

## 安全邊界、權限與已知限制

- **宣告權限**：`network:outbound`、`native-code:none`。僅向使用者在 `baseURL` 與 `backends[].baseURL` 中顯式設定的位址發起請求，不讀寫本機檔案系統，不建持久化儲存，不保存憑證。
- **變更審批（fail-closed）**：`modelChangeApproval` 預設為 `true`，執行 `ollama_pull` 與 `ollama_remove` 必須經過使用者審批；無審批應答方時拒絕執行。
- **回退邊界**：僅在本機模型產出首個 token 之前失敗時回退雲端；首個 token 之後的中斷原樣透傳。標記為 `IMAGE_OFFLOAD_REQUIRED` 的錯誤會直接拋出而不回退雲端，防止私密圖片意外外發。
- **零侵入預設態**：`route` 預設為空陣列，未設定規則或未顯式選擇本機 provider 時不會靜默改寫任何請求。

## 相容性

| 維度 | 要求 |
|---|---|
| DeepSeek Harness | `>=0.3.0-rc.4 <0.4.0-0 \|\| >=0.4.0-rc.1 <0.5.0-0` |
| Node.js | `^24.22.3 \|\| >=26.13.1` |
| 依賴外掛 | `@deepseek-ai/dsh-attachment`、`@deepseek-ai/dsh-commands`、`@deepseek-ai/dsh-llm`、`@deepseek-ai/dsh-subprocess`、`@deepseek-ai/dsh-timeout`、`@deepseek-ai/dsh-tools` |
| 生命週期 | 事務式 profile-bundle 安裝，重啟 profile 生效，支援 `dispose` 清理 |

## 擴充與進階

- **接入 LM Studio / vLLM / llama.cpp**：在 `backends` 中加入帶 `/v1` 的位址即可自動註冊為 `openai:<name>`，並在 `route[].provider` 中直接引用。
- **將長會話壓縮卸載至本機**：設定 `route: [{ model: "llama3.2", purpose: "compaction" }]`，並藉由 `compactionTimeoutMs` 放寬本機長文摘要耗時。
- **純離線隱私分流**：結合 `keywords: ["confidential", "offline"]` 將包含敏感關鍵字的請求固定路由至本機模型。

## FAQ

### Ollama 掛了或端點不通，會把對話搞崩嗎？

不會。路由監聽器在本機模型產出首個 token 前失敗時自動回退雲端（`next()`），`/ollama` 也是 best-effort 執行。唯一例外是 `IMAGE_OFFLOAD_REQUIRED` 錯誤會直接拋出以防止圖片外洩；首個 token 之後的失敗則原樣透傳。

### 請求發到哪裡？外掛會存我的資料嗎？

只發往你在 `baseURL` 與 `backends[].baseURL` 中設定的端點。外掛不讀本機檔案、不建儲存、不存憑證，並在顯示錯誤與模型中繼資料時自動剝離 userinfo、金鑰查詢參數與控制字元。

### 預設會不會把請求偷偷改走本機？

不會。`route` 預設為空；只有顯式規則命中，或你主動選擇 `ollama` / `openai:<name>` provider 時，請求才會發往本機模型。

## 生態與互操作

- 純 host 服務外掛，不佔用前端 UI slot 或 `webServer` 路由；工具名統一帶 `ollama_` 前綴。
- 可與 **dsh-mask** 搭配使用：敏感資料先脫敏或直接按關鍵字分流至本機模型。
- 完整 PerryLink DSH 外掛家族目錄見 [docs/family.md](docs/family.md)。

## 開發與授權

```sh
pnpm run check
pnpm run verify:readme-sync
```

授權條款：[Apache-2.0](LICENSE)。
