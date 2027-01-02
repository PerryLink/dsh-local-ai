# dsh-local-ai — 本地模型路由与 Ollama 集成

把本机 Ollama 及任意 OpenAI 兼容本地推理后端（LM Studio、vLLM、llama.cpp）接进 DeepSeek Harness 作为一等 `LlmAdapter` 提供方，按规则自动分流本地，首个 token 前失败自动回退云端。

## 安装

```sh
dsh plugin --profile <name> add dsh-local-ai
```

## 核心亮点

- **一等本地提供方**：注册 `ollama` 与 `openai:<name>`，内置 `ollama_list`、`ollama_show`、`ollama_pull`、`ollama_remove`、`ollama_health` 五大工具与 `/ollama` 状态命令。
- **规则路由与自动回退**：支持按 `purpose`（`compaction` / `session-title`）、`keywords` 或 `always` 分流本地，首个 token 前不可用或超时自动回退云端。
- **并发与显存保护**：分离常规与压缩超时预算，并通过 `maxConcurrentRequests` 与 `queueTimeoutMs` 限制本地并发。

## 安全与隐私边界

- **声明权限**：`network:outbound`、`native-code:none`，仅访问显式配置的 `baseURL` 与 `backends[].baseURL`，不读写本地文件、不建存储、不存凭据。
- **变更审批（fail-closed）**：`modelChangeApproval` 默认开启，拉取或删除本地模型需经用户审批；错误与端点输出自动剥离 userinfo、密钥查询参数与控制字符。
- **零侵入默认态与图片防外泄**：`route` 默认为空数组；标记 `IMAGE_OFFLOAD_REQUIRED` 的错误直接抛出，不静默回退云端。

## 文档与合规

- 完整文档：[README.md](../README.md) · [English](../README-en.md)
- 全部 30 项配置：[docs/configuration.md](configuration.md)
- 隐私与安全：[PRIVACY.md](../PRIVACY.md) · [SECURITY.md](../SECURITY.md) · [LICENSE](../LICENSE)
