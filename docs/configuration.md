# dsh-local-ai 完整配置参考

本页列出 `dsh-local-ai` 支持的全部 30 个配置键，主 `README.md` 仅展示最高频的 11 个键。

## 全部配置键（30 个）

| 键 | 默认值 | 含义 |
|---|---|---|
| `baseURL` | `http://127.0.0.1:11434` | Ollama HTTP 服务地址 |
| `requestTimeoutMs` | `30000` | 单次常规推理或 API 请求超时（毫秒） |
| `compactionTimeoutMs` | `1800000` | 会话压缩（`compaction`）请求的超时上限（毫秒） |
| `maxConcurrentRequests` | `2` | 发往本地后端的最大并发请求数 |
| `queueTimeoutMs` | `30000` | 并发满额时的排队等待超时（毫秒） |
| `graceMs` | `15000` | 取消或关闭时的优雅收尾宽限时间（毫秒） |
| `defaultContextWindow` | `8192` | 模型未声明上下文窗口时的默认上下文容量 |
| `maxTokens` | `4096` | 全局默认单次最大输出 token 数 |
| `temperature` | *(无)* | 全局默认采样温度 |
| `vision` | `true` | 是否允许将图片附件转发至支持视觉的本地模型 |
| `visionCacheTtlMs` | `30000` | 视觉能力探测结果的缓存有效期（毫秒） |
| `modelChangeApproval` | `true` | 调用 `ollama_pull` / `ollama_remove` 时是否要求用户审批（无审批通道时 fail-closed） |
| `models` | `[]` | 显式声明的 Ollama 模型覆盖列表 |
| `models[].name` | *(必填)* | Harness 可见模型名（`GenerateOptions.model`） |
| `models[].model` | `= name` | 对应 Ollama 模型 ID |
| `models[].contextWindow` | *(无)* | 该模型的上下文容量 |
| `models[].maxTokens` | *(无)* | 该模型的输出上限 |
| `models[].temperature` | *(无)* | 该模型的采样温度 |
| `backends` | `[]` | OpenAI 兼容的本地后端列表（LM Studio / vLLM / llama.cpp） |
| `backends[].name` | *(必填)* | 后端名；注册为 provider ID `openai:<name>` |
| `backends[].baseURL` | *(必填)* | 后端 base URL（含 `/v1`），如 `http://127.0.0.1:1234/v1` |
| `backends[].apiKey` | *(无)* | 可选 bearer API key（多数本地服务器留空） |
| `backends[].models` | `[]` | Harness 可见名到后端模型 ID 的映射 |
| `backends[].maxTokens` | `4096` | 该后端未单独指定时的默认输出上限 |
| `backends[].temperature` | *(无)* | 该后端的默认采样温度 |
| `route` | `[]` | 本地模型路由规则列表（首个命中生效） |
| `route[].model` | *(必填)* | 目标本地模型名 |
| `route[].provider` | `ollama` | 目标 provider ID：`ollama` 或 `openai:<name>` |
| `route[].purpose` | *(无)* | 任务类型匹配：`compaction` / `session-title` |
| `route[].keywords` | `[]` | 不区分大小写的请求关键词列表 |
| `route[].always` | `false` | 将所有符合条件的请求路由到此模型 |

## Profile 配置示例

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
