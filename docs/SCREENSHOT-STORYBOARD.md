# dsh-local-ai — 实拍截图分镜脚本（Screenshot Storyboard）

> 既有视觉资产核查：当前仓库 `docs/assets/` 已包含真实工具结果卡片截图 `dsh-local-ai-tool-card-2026-12-13.png`、架构流程图 `dsh-local-ai-flow-v5-{light,dark}.svg` 及多语 Hero 图，均保留不动。以下为后续补充 3 张 1440x900 脱敏实拍图的标准分镜。

## Shot 1：`/ollama` 一键健康与模型总览（1440x900）

- **场景**：本机运行 Ollama（含 2–3 个公开小模型如 `llama3.2:3b`、`qwen2.5:7b`）并在 DSH Web UI 执行 `/ollama`。
- **画面焦点**：清晰展示 API 版本、运行中模型、已安装列表体积及当前路由规则状态。
- **脱敏要求**：仅展示本地回环端点与公开开源模型名，不出现任何私密内网 IP 或凭据。

## Shot 2：`ollama_list` + `ollama_show` 工具卡片展开态（1440x900）

- **场景**：Agent 调用 `ollama_list` 与 `ollama_show` 查看参数量、量化格式与上下文窗口（对应 `dsh-local-ai-tool-card-2026-12-13.png` 的 0.4.x 复拍）。
- **画面焦点**：突出结构化返回字段与 PTC 并发只读标注。

## Shot 3：`ollama_pull` Fail-Closed 审批卡片（1440x900）

- **场景**：保持 `modelChangeApproval: true` 默认态，触发 `ollama_pull` 拉取小型测试模型。
- **画面焦点**：清晰呈现写入审批拦截卡片，体现模型变更默认受人工确认保护的安全边界。
