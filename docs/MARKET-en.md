# dsh-local-ai — Local Model & Ollama Integration

Connect Ollama and any OpenAI-compatible local inference server (LM Studio, vLLM, llama.cpp) to DeepSeek Harness as first-class `LlmAdapter` providers with rule-based local routing and automatic cloud fallback before the first token.

## Install

```sh
dsh plugin --profile <name> add dsh-local-ai
```

## Highlights

- **First-Class Local Providers**: Registers `ollama` and `openai:<name>` adapters alongside five management tools (`ollama_list`, `ollama_show`, `ollama_pull`, `ollama_remove`, `ollama_health`) and `/ollama`.
- **Rule-Based Routing & Cloud Fallback**: Routes by `purpose` (`compaction` / `session-title`), case-insensitive `keywords`, or `always`, falling back cleanly to the cloud if a local call fails before the first token.
- **Concurrency & Timeout Governance**: Separates `requestTimeoutMs` from `compactionTimeoutMs` and guards local hardware with `maxConcurrentRequests` and `queueTimeoutMs`.

## Security & Privacy Boundaries

- **Declared Permissions**: `network:outbound` and `native-code:none`; calls only configured `baseURL` and `backends[].baseURL` with no file I/O, storage, or credential persistence.
- **Fail-Closed Model Changes**: `modelChangeApproval` defaults to `true` for `ollama_pull` and `ollama_remove`; outputs strip userinfo, secret query parameters, and control characters.
- **Non-Intrusive Defaults**: Empty `route` by default; `IMAGE_OFFLOAD_REQUIRED` rethrows rather than falling back to the cloud so private images stay local.

## Documentation

- Full README: [README-en.md](../README-en.md) · [简体中文](../README.md)
- All 30 configuration keys: [docs/configuration.md](configuration.md)
- Privacy & Security: [PRIVACY.md](../PRIVACY.md) · [SECURITY.md](../SECURITY.md) · [LICENSE](../LICENSE)
