# dsh-local-ai

**Hook Ollama into DeepSeek Harness so local models become a routable first-class provider — requests go local by rule and fall back to the cloud when they fail.**

[简体中文](README.md) · **English** · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md) · [Quick Start](#quick-start) · [Configuration](#configuration) · [FAQ](#faq)

[![npm](https://img.shields.io/npm/v/dsh-local-ai?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-local-ai) [![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-local-ai/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-local-ai/actions/workflows/ci.yml) [![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE) [![npm downloads](https://img.shields.io/npm/dm/dsh-local-ai?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-local-ai) [![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-local-ai?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-local-ai?ref=badge)

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` (verified `0.1.2-rc.1` through `0.4.0-rc.1`) · Node `>=24.9.0 <25 || >=26.13.1` · Apache-2.0 · Community plugin, unaffiliated with DeepSeek
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm total downloads: **25,858** (2026-08-17 to 2026-12-21, [official API](https://api.npmjs.org/downloads/point/2026-08-17:2026-12-21/dsh-local-ai); raw npm count incl. CI/mirrors/bots)
<!-- /automd:npm-downloads -->

![dsh-local-ai real tool-result card](docs/assets/dsh-local-ai-tool-card-2026-12-13.png)

*Real tool-result card (2026-12-13, DSH `dsh-v0.3.0-rc.1`): `ollama_list` lists 3 local models (6.6 GB total, `llama3.2:3b` running); the same turn also ran `ollama_show` (3.2B / Q4_K_M / context 131072) and `ollama_health` (API ok v0.5.1, process not detected).*

## Overview

`dsh-local-ai` is a headless, host-only local-model plugin for DeepSeek Harness. It registers Ollama and any OpenAI-compatible local server (LM Studio, vLLM, llama.cpp) as first-class providers via `ctx.llm.registerAdapter`, bundles five model-management tools and the `/ollama` status command, and routes requests locally by task purpose or keyword.

If a local backend is unreachable or times out before emitting its first token, the router falls back cleanly to the cloud so an offline daemon never breaks a session.

## Quick Start

### 1. Install

```sh
dsh plugin --profile <name> add dsh-local-ai
```

### 2. Configure Local Backends and Routing Rules (Optional)

By default the plugin targets `http://127.0.0.1:11434` and routes nothing automatically (`route: []`). Add routing rules or OpenAI-compatible backends in your profile patch:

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

### 3. Check Local Model Status

Restart the profile and run `/ollama`, or ask the agent to call `ollama_list` and `ollama_health`.

## Core Capabilities

- **First-Class Local `LlmAdapter` Providers**: Registers `ollama` plus `openai:<name>` for each configured OpenAI-compatible backend (LM Studio, vLLM, llama.cpp) through `ctx.llm.registerAdapter`.
- **Rule-Based Routing with Automatic Fallback**: Matches requests by `purpose` (`compaction` / `session-title`), case-insensitive `keywords`, or `always`, falling back via `next()` if a local call fails before the first token.
- **Five Model-Management Tools**: Ships `ollama_list`, `ollama_show`, `ollama_pull`, `ollama_remove`, and `ollama_health` for discovery, inspection, pulling, cleanup, and diagnostics.
- **One-Shot Status Command**: `/ollama` reports API health, running models, installed inventory, and routing state on a best-effort basis without throwing when the daemon is down.
- **Concurrency & Timeout Controls**: Separates standard `requestTimeoutMs` from long-running `compactionTimeoutMs`, and bounds concurrent GPU/RAM load via `maxConcurrentRequests` and `queueTimeoutMs`.
- **Fail-Closed Approval & Redacted Output**: `modelChangeApproval: true` gates `ollama_pull` and `ollama_remove` behind user approval; all errors and endpoint strings strip userinfo, secret query parameters, and control characters.

## How It Works

![dsh-local-ai workflow](docs/assets/dsh-local-ai-flow-v5-light.svg)

On startup, the plugin registers `ollama` and `openai:<name>` adapters with `ctx.llm` and attaches the routing listener for `route`. Each request takes the first matching rule and enters a bounded concurrency queue. Any pre-delta failure delegates back to `next()` for cloud fallback (except explicit `IMAGE_OFFLOAD_REQUIRED` errors).

## Commands, Tools, and UI

| Surface | Kind | Purpose |
|---|---|---|
| `/ollama` | Command | Best-effort overview of Ollama API health, running models, and local inventory |
| `ollama_list` | Tool | List installed Ollama models, disk footprint, and running status |
| `ollama_show` | Tool | Inspect parameter count, quantization, and context window for a model |
| `ollama_pull` | Tool | Pull an Ollama model (gated by `modelChangeApproval` by default) |
| `ollama_remove` | Tool | Remove a local Ollama model (gated by `modelChangeApproval` by default) |
| `ollama_health` | Tool | Check Ollama HTTP API reachability, version, and local process state |
| `ollama` / `openai:<name>` | LlmAdapter | First-class local model providers selectable by users or routing rules |

## Configuration

The 11 most common keys are shown below; see [docs/configuration.md](docs/configuration.md) for all 30 keys including nested `models[]`, `backends[]`, and `route[]` fields.

| Key | Default | Meaning |
|---|---|---|
| `baseURL` | `http://127.0.0.1:11434` | Ollama HTTP server base URL |
| `requestTimeoutMs` | `30000` | Timeout in milliseconds for standard inference and API calls |
| `compactionTimeoutMs` | `1800000` | Timeout in milliseconds for session `compaction` requests |
| `maxConcurrentRequests` | `2` | Maximum concurrent requests sent to local backends |
| `queueTimeoutMs` | `30000` | Wait timeout in milliseconds when the concurrency queue is full |
| `defaultContextWindow` | `8192` | Fallback context window when a model does not declare one |
| `maxTokens` | `4096` | Global default maximum output tokens |
| `vision` | `true` | Forward image attachments to vision-capable local models |
| `models` | `[]` | Explicit Ollama model overrides and metadata |
| `backends` | `[]` | OpenAI-compatible local backends registered as `openai:<name>` |
| `route` | `[]` | Local routing rules evaluated in order (first match wins) |

## Security Boundaries, Permissions, and Limitations

- **Declared Permissions**: `network:outbound`, `native-code:none`. Outbound requests go exclusively to `baseURL` and `backends[].baseURL`; the plugin reads no local files, creates no storage, and stores no credentials.
- **Fail-Closed Model Changes**: `modelChangeApproval` defaults to `true`, requiring user approval for `ollama_pull` and `ollama_remove` and failing closed when no approver is available.
- **Fallback Boundaries**: Automatic cloud fallback applies only before the first token arrives; mid-stream failures propagate directly. Errors marked `IMAGE_OFFLOAD_REQUIRED` are rethrown rather than falling back to the cloud so private images are not sent off-host unexpectedly.
- **Non-Intrusive Defaults**: With `route: []`, no traffic is redirected locally unless a rule matches or you explicitly select `ollama` or `openai:<name>`.

## Compatibility

| Dimension | Requirement |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0` (verified `0.1.2-rc.1` through `0.4.0-rc.1`) |
| Node.js | `>=24.9.0 <25 || >=26.13.1` |
| Peer Dependencies | `@deepseek-ai/dsh-attachment`, `@deepseek-ai/dsh-commands`, `@deepseek-ai/dsh-llm`, `@deepseek-ai/dsh-subprocess`, `@deepseek-ai/dsh-timeout`, `@deepseek-ai/dsh-tools` |
| Lifecycle | Transactional profile-bundle install, activates on profile restart, supports `dispose` |

## Extensions and Advanced Usage

- **LM Studio, vLLM, and llama.cpp**: Add any `/v1` OpenAI-compatible server under `backends` to register `openai:<name>` and target it in `route[].provider`.
- **Offload Session Compaction Locally**: Configure `route: [{ model: "llama3.2", purpose: "compaction" }]` and let `compactionTimeoutMs` handle longer local summaries.
- **Keyword-Triggered Privacy Routing**: Match `keywords: ["confidential", "offline"]` to keep sensitive turns on local hardware.

## FAQ

### Will a down or unreachable Ollama daemon crash my session?

No. Pre-delta failures fall back automatically to the cloud via `next()`, and `/ollama` runs best-effort without throwing. The sole exception is `IMAGE_OFFLOAD_REQUIRED`, which rethrows instead of falling back to the cloud; failures after the first token propagate as-is.

### Where do requests go, and does the plugin store my data?

Requests go only to your configured `baseURL` and `backends[].baseURL`. The plugin does not read files, persist storage, or store credentials, and sanitizes endpoint userinfo, secret query parameters, and control characters from outputs.

### Will it silently reroute my requests locally by default?

No. `route` defaults to empty; requests reach a local model only when an explicit rule matches or you choose `ollama` or `openai:<name>`.

### Which non-Ollama local servers are supported?

Any local or LAN server exposing an OpenAI-compatible `/v1` API (such as LM Studio, vLLM, or llama.cpp) works through `backends`.

## Ecosystem and Interoperability

- Host-only service plugin with no UI slots or `webServer` routes; all tools are prefixed with `ollama_` to avoid collisions.
- Composes smoothly with [dsh-mask](https://github.com/PerryLink/dsh-mask) to combine redaction with keyword-based local routing.
- See all 99 plugins in the family at [docs/family.md](docs/family.md).

## Development and License

Canonical repository: [PerryLink/dsh-local-ai](https://github.com/PerryLink/dsh-local-ai) ([Gitee mirror](https://gitee.com/perrylink/dsh-local-ai)). Report issues at [Issues](https://github.com/PerryLink/dsh-local-ai/issues).

```sh
pnpm run check
pnpm run verify:readme-sync
```

License: [Apache-2.0](LICENSE).

<!-- automd:footer -->
<!-- /automd:footer -->
