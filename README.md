# dsh-local-ai

**把 Ollama 接进 DeepSeek Harness，让本地模型成为可路由的一等提供方——请求按规则走本地，失败自动回退云端。**

**简体中文** · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md) · [快速上手](#快速上手) · [配置](#配置) · [FAQ](#faq)

[![npm](https://img.shields.io/npm/v/dsh-local-ai?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-local-ai) [![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-local-ai/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-local-ai/actions/workflows/ci.yml) [![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE) [![npm downloads](https://img.shields.io/npm/dm/dsh-local-ai?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-local-ai) [![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-local-ai?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-local-ai?ref=badge)

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0`（已对齐 `0.4.1-alpha.1` PTC 默认模式：只读工具标注 `isConcurrencySafe` 与 scoped Abort 守卫）· Node `^24.22.3 || >=26.13.1` · Apache-2.0 · 最近核验 `dsh-v0.4.1-alpha.1`（2026-12-29）· 社区插件，与 DeepSeek 官方无关
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm 累计下载量：**25,858**（2026-08-17 至 2026-12-21，[官方 API 核验](https://api.npmjs.org/downloads/point/2026-08-17:2026-12-21/dsh-local-ai)；npm 官方口径，含 CI/镜像/爬虫）
<!-- /automd:npm-downloads -->

![dsh-local-ai 真实工具结果卡片](docs/assets/dsh-local-ai-tool-card-2026-12-13.png)

*真实工具结果卡片（2026-12-13，DSH `dsh-v0.3.0-rc.1`）：`ollama_list` 列出本机 3 个本地模型（共 6.6 GB，`llama3.2:3b` 运行中）；同一轮还真实调用了 `ollama_show`（3.2B / Q4_K_M / context 131072）与 `ollama_health`（API ok v0.5.1；进程未探测到）。*


### 装完后第一句试试

> 输入 `/ollama` 查看本机 Ollama API 连通性与运行中的模型，或调用 `ollama_list` 列出本地可用模型清单。

## 简介

`dsh-local-ai` 是面向 DeepSeek Harness 的无 UI 纯 host 本地模型插件。它通过 `ctx.llm.registerAdapter` 将本机 Ollama 与任意 OpenAI 兼容本地后端（LM Studio、vLLM、llama.cpp）注册为一等提供方，提供 5 个模型管理工具、`/ollama` 状态总览命令以及按任务类型或关键词分流的本地路由规则。

当本地后端在首个 token 输出前不可用或超时时，请求会自动回退到云端，确保本地服务重启或离线不会打断正常对话。

## 快速上手

### 1. 安装

```sh
dsh plugin --profile <name> add dsh-local-ai
```

### 2. 配置本地后端与路由规则（可选）

默认连接 `http://127.0.0.1:11434` 且不主动劫持任何请求（`route: []`）。如需按关键词或任务分流到本地，或接入 LM Studio 等 OpenAI 兼容后端，在 profile patch 中配置：

```yaml
- insert:
    - id: dsh-local-ai
      name: dsh-local-ai
      config:
        baseURL: http://127.0.0.1:11434
        backends:
          - name: lmstudio
            baseURL: http://127.0.0.1:1234/v1
        route:
          - model: llama3.2
            keywords: ["confidential", "offline"]
          - model: qwen2.5-7b
            provider: openai:lmstudio
            always: true
```

### 3. 检查本地模型状态

重启目标 profile 后，输入斜杠命令 `/ollama`，或直接让 agent 调用 `ollama_list` / `ollama_health` 查看本机模型与运行状态。


### 从 DSH Desktop 市场安装

所有 PerryLink 插件均可在 DSH Desktop 内置市场中浏览：**市场 → 来源 → 添加来源 → 粘贴** `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json` **→ 选中**。安装仍需通过市场的 npm 身份校验与你的确认。

## 核心能力

- **一等本地 `LlmAdapter` 提供方**：通过 `ctx.llm.registerAdapter` 注册 `ollama` 以及每个配置项对应的 `openai:<name>` 后端（LM Studio、vLLM、llama.cpp），无需修改宿主内核。
- **规则驱动分流与自动回退**：支持按 `purpose`（`compaction` / `session-title`）、不区分大小写的 `keywords` 或 `always` 将请求路由到本地模型；首个 token 产出前失败自动回退云端（`next()`）。
- **五个本地模型管理工具**：内置 `ollama_list`、`ollama_show`、`ollama_pull`、`ollama_remove` 与 `ollama_health`，覆盖发现、详情、拉取、清理与健康检查。
- **一键状态总览命令**：`/ollama` 以 best-effort 方式汇总 API 版本、运行中模型、已安装列表与路由状态，即使本地服务宕机也不会抛错。
- **并发与超时治理**：独立区分常规推理超时（`requestTimeoutMs`）与会话压缩超时（`compactionTimeoutMs`），并通过 `maxConcurrentRequests` 与 `queueTimeoutMs` 防止并发打爆本地显存。
- **默认审批与输出脱敏**：`modelChangeApproval: true` 对 `ollama_pull` / `ollama_remove` 启用 fail-closed 审批；所有返回给模型或用户的错误信息与端点均会剥离 userinfo、密钥查询参数与控制字符。

## 工作原理

![dsh-local-ai 工作流](docs/assets/dsh-local-ai-flow-v5-light.svg)

插件启动时向 `ctx.llm` 注册 `ollama` 与 `openai:<name>` 适配器，并按 `route` 挂载路由监听器。每次推理请求按规则顺序取首个命中；本地后端受并发队列与超时预算保护。若本地调用在首个 delta 前失败，则自动交还 `next()` 回退云端（携带 `IMAGE_OFFLOAD_REQUIRED` 的明确策略错误除外）。

## 命令、工具与界面

| 表面 | 类型 | 说明 |
|---|---|---|
| `/ollama` | Command | 一键展示 Ollama API 健康、当前运行模型与本地模型列表（best-effort） |
| `ollama_list` | Tool | 列出本机已安装的 Ollama 模型、体积与运行状态 |
| `ollama_show` | Tool | 查看指定模型的参数规模、量化格式与上下文窗口 |
| `ollama_pull` | Tool | 拉取新的 Ollama 模型（默认受 `modelChangeApproval` 保护） |
| `ollama_remove` | Tool | 删除指定本地模型（默认受 `modelChangeApproval` 保护） |
| `ollama_health` | Tool | 检查 Ollama HTTP API 连通性、版本与本地进程状态 |
| `ollama` / `openai:<name>` | LlmAdapter | 面向宿主与路由规则的一等本地模型提供方 |

## 配置

以下列出最高频的 11 个配置键；完整 30 个键（含 `models[]`、`backends[]`、`route[]` 子字段）见 [docs/configuration.md](docs/configuration.md)。

| 键 | 默认值 | 含义 |
|---|---|---|
| `baseURL` | `http://127.0.0.1:11434` | Ollama HTTP 服务地址 |
| `requestTimeoutMs` | `30000` | 单次常规推理或 API 请求超时（毫秒） |
| `compactionTimeoutMs` | `1800000` | 会话压缩（`compaction`）请求的超时上限（毫秒） |
| `maxConcurrentRequests` | `2` | 发往本地后端的最大并发请求数 |
| `queueTimeoutMs` | `30000` | 并发满额时的排队等待超时（毫秒） |
| `defaultContextWindow` | `8192` | 模型未声明上下文窗口时的默认容量 |
| `maxTokens` | `4096` | 全局默认单次最大输出 token 数 |
| `vision` | `true` | 是否允许将图片附件转发至支持视觉的本地模型 |
| `models` | `[]` | 显式声明的 Ollama 模型映射与参数覆盖 |
| `backends` | `[]` | OpenAI 兼容的本地后端列表（注册为 `openai:<name>`） |
| `route` | `[]` | 本地模型路由规则列表（首个命中生效） |

## 安全边界、权限与已知限制

- **声明权限**：`network:outbound`、`native-code:none`。仅向用户在 `baseURL` 与 `backends[].baseURL` 中显式配置的地址发起请求，不读写本地文件系统，不建持久化存储，不保存凭据。
- **变更审批（fail-closed）**：`modelChangeApproval` 默认为 `true`，执行 `ollama_pull` 与 `ollama_remove` 必须经过用户审批；无审批应答方时拒绝执行。
- **回退边界**：仅在本地模型产出首个 token 之前失败时回退云端；首个 token 之后的中断原样透传。标记为 `IMAGE_OFFLOAD_REQUIRED` 的错误会直接抛出而不回退云端，防止私密图片意外外发。
- **零侵入默认态**：`route` 默认为空数组，未配置规则或未显式选择本地 provider 时不会静默改写任何请求。

## 兼容性

| 维度 | 要求 |
|---|---|
| DeepSeek Harness | `>=0.3.0-rc.4 <0.4.0-0 \|\| >=0.4.0-rc.1 <0.5.0-0`（历史验证覆盖 `0.1.2-rc.1` 至 `0.4.0-rc.1`） |
| Node.js | `^24.22.3 || >=26.13.1` |
| 依赖插件 | `@deepseek-ai/dsh-attachment`、`@deepseek-ai/dsh-commands`、`@deepseek-ai/dsh-llm`、`@deepseek-ai/dsh-subprocess`、`@deepseek-ai/dsh-timeout`、`@deepseek-ai/dsh-tools` |
| 生命周期 | 事务式 profile-bundle 安装，重启 profile 生效，支持 `dispose` 清理 |

## 扩展与进阶

- **接入 LM Studio / vLLM / llama.cpp**：在 `backends` 中添加带 `/v1` 的地址即可自动注册为 `openai:<name>`，并在 `route[].provider` 中直接引用。
- **将长会话压缩卸载到本地**：设置 `route: [{ model: "llama3.2", purpose: "compaction" }]`，并借助 `compactionTimeoutMs` 放宽本地长文本摘要耗时。
- **纯离线隐私分流**：结合 `keywords: ["confidential", "offline"]` 将包含敏感关键词的请求固定路由到本地模型。

## FAQ

### Ollama 挂了或端点不通，会把对话搞崩吗？

不会。路由监听器在本地模型产出首个 token 前失败时自动回退云端（`next()`），`/ollama` 也是 best-effort 执行。唯一例外是 `IMAGE_OFFLOAD_REQUIRED` 错误会被直接抛出以防止图片外泄；首个 token 之后发生的失败则原样透传。

### 请求发到哪里？插件会存我的数据吗？

只发往你在 `baseURL` 与 `backends[].baseURL` 中配置的端点。插件不读本地文件、不建存储、不存凭据，并在展示错误和模型元数据时自动剥离 URL userinfo、密钥查询参数与控制字符。

### 默认会不会把请求偷偷改走本地？

不会。`route` 默认为空；只有显式规则命中，或你主动选择 `ollama` / `openai:<name>` provider 时，请求才会发往本地模型。

### 支持哪些非 Ollama 的本地推理引擎？

任何提供 OpenAI 兼容 `/v1` 接口的本地或局域网服务（如 LM Studio、vLLM、llama.cpp）均可通过 `backends` 接入。

## 生态与互操作

- 纯 host 服务插件，不占用前端 UI slot 或 `webServer` 路由；工具名统一带 `ollama_` 前缀，避免与其他插件冲突。
- 可与 [dsh-mask](https://github.com/PerryLink/dsh-mask) 搭配使用：敏感数据先脱敏或直接按关键词分流至本地模型。
- 完整 99 个插件列表见 [docs/family.md](docs/family.md)。

## 开发与许可证

唯一主仓库：[PerryLink/dsh-local-ai](https://github.com/PerryLink/dsh-local-ai)（[Gitee 镜像](https://gitee.com/perrylink/dsh-local-ai)），问题反馈请提交至 [Issues](https://github.com/PerryLink/dsh-local-ai/issues)。

```sh
pnpm run check
pnpm run verify:readme-sync
```

许可证：[Apache-2.0](LICENSE)。

<!-- automd:footer -->
<!-- /automd:footer -->
