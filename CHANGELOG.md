# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.2.49] - 2027-01-02

- Docs: standardize the 11-language READMEs, market docs, and documentation gate.
- Release: patch version bump.

## [0.2.48] - 2026-12-27

- Compatibility: support DeepSeek Harness `0.4.0-rc.1` and Node `>=24.9.0 <25 || >=26.13.1`.

## [0.2.47] - 2026-12-26

- fix(test): wrap ctx.fiber.dispose() in Promise.resolve for #13691 safety

## [0.2.46] - 2026-12-24

- Compatibility: align with DeepSeek Harness 0.4.0-alpha.1 (`dsh-v0.4.0-alpha.1`); refresh devDependencies/toolchain pins, append-only peer/engines clauses, and the five-language README verification stamps.

## [0.2.45] - 2026-12-23

- Maintenance release: sync the latest repository state, metadata and documentation.

## [0.2.44] - 2026-12-21

- Maintenance release: sync the latest repository state, metadata and documentation.

## [0.2.43] - 2026-12-20

- Add v2 modules, tests and main-entry wiring.

## [0.2.42] - 2026-12-18

- Compatibility: verify against DeepSeek Harness 0.3.0-rc.4 and refresh the README verification stamps; devDependencies/toolchain pins are aligned to 0.3.0-rc.4 (engines.dsh/peers only append >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.2.41] - 2026-12-15

### Fixed

- Security, correctness, documentation, and DSH 0.3.x compatibility fixes from the 2026-12-14 audit; peer dependencies aligned to the 0.3 line.

## [0.2.40] - 2026-12-13

### Changed

- Docs: the five-language README hero is now a **real tool-result-card screenshot** instead of an illustrative banner — `docs/assets/dsh-local-ai-tool-card-2026-12-13.png`, captured with Playwright from the live DeepSeek Harness `dsh-v0.3.0-rc.1` Web UI rendering a fixture session whose tool results are this plugin's genuine `ollama_list` output (empty/single-name documented arguments; the Ollama HTTP edge is a scripted local stub (no daemon on the capture host)). Because this repository ships no `samples/quickstart`, the fixture input is the smallest legal input constructed from the tool schema/README and is flagged `input_constructed: true` in the spec. `capture.json` and `screenshots.json` record the capture as `real: true` together with the session fixture, generation command, selectors, assertions and sha256. README version lines synced to 0.2.40. Generated banner/flow/demo images stay in docs/assets. No code/API change.

## [0.2.39] - 2026-12-13

### Changed

- Image assets are now labelled as **Illustrative mockup** (frames rendered from real command output, not screenshots): README captions/alt text were corrected, and `capture.json`/`screenshots.json` record the illustrative flag. No code/API change.

## [0.2.38] - 2026-12-13

### Changed

- README language filenames switched from `README.<lang>.md` to `README-<lang>.md` so the npm package page selects `README.md` (npm takes the alphabetically last `README*` file). Five-language switch links, `package.json#files`, and packaging checks were updated accordingly. No code/API change.

## [0.2.37] - 2026-12-12

- Compatibility: verify against DeepSeek Harness 0.3.0-rc.1 and refresh the five-language README verification stamps; declared ranges are aligned to 0.3.0-rc.1 (engines.dsh/peers only gain >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.2.36] - 2026-12-12

- Compatibility: verify against DeepSeek Harness 0.3.0-alpha.1 and refresh the five-language README verification stamps; declared ranges are aligned to 0.3.0-alpha.1 (engines.dsh/peers only gain >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.2.35] - 2026-12-09

### Fixed

- Isolate the compaction timeout from `requestTimeoutMs`, add a local-provider concurrency gate (2 by default) with a compaction-priority queue, and fall back to the cloud on queue timeout (#30).
- Single-source the README version stamps from `package.json` and check them in CI.

## [0.2.34] - 2026-12-09

### Changed

- Compatibility: declare DeepSeek Harness 0.2.3-alpha.4 support (>=0.2.3-0 <0.3.0-0 in engines.dsh and every @deepseek-ai/dsh-* peer range) and refresh README verification stamps.

### Fixed

- **Compaction no longer times out on the chat deadline (#30).** A compaction request carries `purpose: 'compaction'`; both adapters now apply the independent `compactionTimeoutMs` (default 30 minutes) to it instead of `requestTimeoutMs` (default 30 seconds), so a busy local server cannot kill the one call a session needs to recover.
- **Local providers admit a bounded number of generations (#30).** A per-provider semaphore caps concurrent streams at `maxConcurrentRequests` (default 2); excess requests queue with compaction ahead of chat, give up after `queueTimeoutMs` (default 30 seconds), and fall back to the cloud before any content exists, so a saturated provider can no longer park a session. Regression coverage includes saturated local providers with a compaction fallback and recovery.

## [0.2.33] - 2026-11-26

### Fixed

- **The published 0.2.32 artifact carried the previous version constant.** 0.2.32 was published with lifecycle scripts skipped, so its tarball shipped the pre-bump `lib/` and read `VERSION` 0.2.31 in `lib/index.js`, `lib/types/version.js` and `src/version.ts` while `package.json` said 0.2.32. The repository source was already synced; this patch republishes the same code with `prepare` rebuilding `lib/` during publish, so every copy of the constant reads 0.2.33. No behaviour change.

## [0.2.32] - 2026-11-24

### Changed

- **`engines.dsh` is a single `>=0.2.0-0 <0.4.0-0` range.** The append-only union of the 0.1.x/0.2.0/0.2.1/0.2.2/0.2.3 clauses is replaced by one range that admits every 0.2.x-0.3.x host line, so the community plugin index's `0.2.0-0` admission line accepts the published package. Peer dependency ranges and devDependency pins are unchanged; no source or behaviour change.
- Sync `src/version.ts` with the package version so `test/version.spec.ts` passes again.

## [0.2.31] - 2026-11-22

### Changed

- Marketplace display metadata: icon, localized title/description, author.

## [0.2.30] - 2026-11-22

- Compatibility: declare DeepSeek Harness 0.2.3-alpha.1 support (>=0.2.3-0 <0.3.0-0 in engines.dsh and every @deepseek-ai/dsh-* peer range) and refresh README verification stamps.

## [0.2.29] - 2026-11-20

### Fixed

- **A vLLM/Qwen thinking model's chain of thought was silently dropped when the server used the `delta.reasoning` spelling instead of `delta.reasoning_content` (#31).** The OpenAI-compatible adapter only read `delta.reasoning_content`, so `--reasoning-parser qwen3` streams (which use `delta.reasoning`) produced no `reasoning-delta` chunks; the tokens still arrived and counted towards the response, but nothing rendered and the reported time-to-first-token excluded them. Both spellings are now accepted (preferring `reasoning_content` when both appear), with a regression case covering a reasoning-only SSE stream.

## [0.2.28] - 2026-11-18

### Fixed

- **The declared host corridor was narrower than the ecosystem's, and the
  ecosystem's own tripwire rejects it.** `engines.dsh` and all
  `@deepseek-ai/dsh-*` peer bands ended the 0.2 line with
  `>=0.2.0-rc.1 <0.3.0-0`, which admits only the 0.2.0 prerelease tuple. Under
  the loader's `semver.satisfies(runtime, range, { includePrerelease: true })`
  (node-semver keys the prerelease rule on the exact [major, minor, patch]
  tuple) the published `alpha` dist-tag was **not admitted**:
  `node scripts/check-peer-range-latest.mjs --range '<old range>'` printed
  `alpha 0.2.1-alpha.2  NOT ADMITTED` and exited 1. The bands now carry the
  family's canonical six-clause range, so `latest`, `next` and `alpha` are all
  admitted; nothing was narrowed, and every 0.1.x clause down to
  `0.1.2-rc.1` is unchanged. Verified against the host's own gate
  (`evaluatePluginCompatibility` from `dsh-app-boot`) on both
  `0.2.1-alpha.1` and `0.2.0-rc.2`.

## [0.2.26] - 2026-11-13

### Fixed

- **A malformed tool-call argument no longer bricks the session.** `serializeAssistant` replayed the recorded argument string verbatim. When one generation stopped mid-JSON (the vLLM `qwen3_xml` parser can emit that), every later request carried invalid arguments and the backend answered with a permanent `400`; the only way out was discarding the session. Historical arguments now go through the same `{ value: <raw> }` degradation the Ollama wire already used (`parseToolArguments`), so the log stays replayable. Fixes #28.

## [0.2.25] - 2026-11-05

### Changed

- **Host 0.2.2 line support.** devDependencies move from 0.2.1-rc.2 to 0.2.2-rc.1, cordis to 4.1.0 / include 1.1.0 / loader 1.1.0, and schemastery to ~3.19.0 so a single copy resolves against `@deepseek-ai/dsh-llm` 0.2.2. `engines.dsh` appends `>=0.2.2-0 <0.3.0` (append-only) and `engines.node` becomes `^22.19.0 || >=24.9.0`.

### Fixed

- **Tool dispatch test uses the 0.2.2 batch executor.** `ctx.tools.execute()` now takes `{ calls, signal }` and returns `{ results }`; the native executor is mounted in the test harness because raw batch execution moved behind a pluggable executor in 0.2.2.
- **Retired custom request purposes are no longer assignable.** 0.2.2 replaced the hard-coded `'compaction' | 'session-title'` union with the augmentable `LlmRequestPurposeMap`; the routing seam now accepts `GenerateOptions<string>` because routing is purpose-agnostic.
- **Loader composition surfaces row failures again.** cordis 4.1.0 settles a failed row on its fiber instead of rejecting `loader.await()`; the runner awaits every row fiber so the invalid-config and missing-inject regressions still fail for their expected reason.

## [0.2.23] - 2026-10-18

### Changed

- Move `tsdown`/`typescript` (and `@types/react` where present) from runtime dependencies to devDependencies. Git installs still build: pnpm installs devDependencies for a git dependency and runs `prepare`; npm tarballs ship the built `lib/`. The runtime tree no longer carries the build chain.

## [0.2.22] - 2026-10-18

### Changed

- Add a 1280×720 hero and a 960×540, 4-second terminal GIF rendered from the test run; `screenshots.json` is an object array and `capture.json` records the command.

## [0.2.21] - 2026-10-17

### Fixed

- **Thinking models now receive Ollama's `think` flag.** `/api/chat` omitted it, so reasoning was never produced for local thinking models even though the NDJSON reader already mapped `message.thinking` to a reasoning block. The flag is inferred from the model id (`r1`/`qwen3`/`think`/`reasoning`) and can be overridden per model mapping with `think: true|false`.
- Compatibility: add `@deepseek-ai/dsh-working-directory` to devDependencies; keep the existing 0.2.x engines/peer bands.

## [0.2.19] - 2026-10-10

### Changed

- The README now carries the terminal demo and an animated version of it: the same
  real run, shown assembling line by line. The static image stays as the primary
  one, because a crawler or an assistant can read a PNG and cannot read a GIF.

  Both frames are that plugin's own output — the card is generated by running its
  code over its own fixture, not drawn by hand.

## [0.2.18] - 2026-10-05

### Changed

- Correct the release date in the previous section, which was stamped with the literal string `undefined` by the release stamper. No content or behaviour change; the version is bumped only because npm will not republish an existing version.

## [0.2.17] - 2026-10-05

undefined

## [0.2.16] - 2026-10-05

### Added

- **Versioned interoperability declaration in all five READMEs.** Each file now records, against DSH `0.2.0-rc.2`, the injection points this plugin owns and why none of them collide with another plugin: no tool-name, service-key, slot, HTTP-route, patch-layer or global-mutation overlap, and — for every ordering-sensitive event it listens on (`llm/stream`) — that the listener delegates through `next()`, so a shared waterfall chain is never short-circuited. The section also names the surveyed high-star plugin that shares that event, so the claim is checkable rather than asserted. Verified by `dsh-plugin-doctor` K10–K14 (checkset `R0-R8+K1-K14+D0-D3,D9+CC1-CC5/3`). Documentation only; no behaviour change.

## [0.2.15] - 2026-10-04

### Changed

- **Widen the declared host line to `0.2.x` and re-verify against it.** `engines.dsh` and all six `@deepseek-ai/dsh-*` peer bands gain the `|| >=0.2.0-rc.1 <0.3.0-0` arm — the previous four-clause union ended at `<0.2.0`, so a `0.2.x` host disabled the plugin — and the fourteen `@deepseek-ai/dsh-*` dev/test pins move from `0.1.7-rc.1` to the published `0.2.0-rc.2` line. `dshWorkshop.compatibility.dshVersions` appends `0.2.0-rc.2` and `0.2.1-alpha.1`, the five READMEs name the `dsh-v0.2.1-alpha.1` host line, the CI and compat workflow labels follow, and the compat workflow installs the `0.2.0-rc.2` host (`@deepseek-ai/dsh`, `dsh-base`, `dsh-headless`). `pnpm-lock.yaml` is regenerated with the declared `pnpm@11.7.0`. **No existing arm was removed or narrowed**: the declared union still admits every supported `0.1.x` line down to `0.1.2-rc.1`, and the runtime fallbacks for the pre-`0.1.7` `tool-result` wrapper are untouched — this is a host-line widening, not a behaviour rewrite.
- Re-verified against the local `dsh-v0.2.1-alpha.1` harness checkout (`5badb15`): `typecheck`, `typecheck:ci` and `typecheck:checkout` (the checkout ruler) plus 142 tests, the coverage gate, the build, `verify:self-contained`, `verify:artifacts`, `check:lockfile`, the five-language README gate and `pnpm pack` all pass with the `0.2.0-rc.2` peers installed.

## [0.2.14] - 2026-09-24

### Fixed

- **Adapt to the `0.1.7` message-content block union: a tool result is a message, not a content block.** Harness `0.1.7` promotes a tool result to a first-class `tool`-role message carrying `toolCallId` and an optional `isError`, and removed `tool-result` from the message-content block union, so the retired wrapper can no longer be expressed as a `ContentBlock` at all. Both serializers (`src/serialize.ts`, `src/openai-serialize.ts`) had two defects from that change. First, `block.type === 'tool-result'` became an impossible comparison (`TS2367`) that narrowed the block to `never` and broke every field access behind it. Second, and worse, `serializeMessages` had no `tool`-role arm: a first-class tool result fell through to the user-role path and reached the wire as a spurious `role: 'user'` message carrying neither `tool_name` (Ollama) nor `tool_call_id` (OpenAI), so a local tool turn could not be replayed. Both serializers now accept `RequestMessage` — the request-only, identity-free user turn `GenerateOptions.messages` admits beside durable messages, whose `id` and `source` are `never` — emit a proper `role: 'tool'` message for a first-class tool result, ignore the `developer` tool-bookkeeping role instead of emitting an empty user message, and read the retired wrapper through a wide runtime view (`src/legacy-blocks.ts`) so a log written before `0.1.7` keeps its tool turns. The plugin only ever consumes that wrapper; it never writes one.

### Changed

- Move the `@deepseek-ai/dsh-*` pins from `0.1.7-alpha.2` to `0.1.7-rc.1` and re-verify against that host line. `dshWorkshop.compatibility.dshVersions` records `0.1.7-rc.1` alongside the earlier lines, the five READMEs name `dsh-v0.1.7-rc.1`, and the compat workflow installs the `0.1.7-rc.1` host (`@deepseek-ai/dsh`, `dsh-base`, `dsh-headless`). The declared peer ranges and `engines.dsh` are deliberately **unchanged**: the existing four-clause union already admits `0.1.7-rc.1`, and the family convention keeps the declared range wider than the verified line. `0.1.7-rc.1` **does** carry one plugin-facing change over `0.1.7-alpha.2` — the message-content block union above — so the pin move and the source adaptation have to land together; the pin move on its own leaves `typecheck`, `typecheck:ci` and the suite red. The read-only fallback keeps the earlier lines genuinely supported: a `0.1.6` log's `tool-result` wrapper is still read, so the widened peer range stays truthful.
- CI runs the repo-tsconfig `pnpm run typecheck` beside `typecheck:ci`, so both rulers the READMEs and `AGENTS.md` name are enforced rather than merely documented. `tsconfig.checkout.json`, which `package.json` already declared through `typecheck:checkout`, is restored: the third ruler had no config file, so the declared script exited `TS5058` instead of type-checking anything. It stays out of CI by design — it maps `@deepseek-ai/*` to a sibling `deepseek-harness` checkout and is a developer-local ruler.
- The four translations carry the star-CTA section that only `README.md` had. `scripts/check-readme-sync.mjs` compares `## ` headings for exact equality, so an English-only section had been failing the five-language gate on `main`.

## [0.2.12] - 2026-09-19

### Added

- `pnpm run check:lockfile` (`scripts/check-lockfile-drift.mjs`) fails fast when `package.json` and `pnpm-lock.yaml` disagree. The probe is read-only (`--frozen-lockfile --lockfile-only`), and the documented checks chain runs it alongside the other gates.

### Changed

- The release workflow now publishes through **npm trusted publishing** (OIDC) instead of the long-lived `NPM_TOKEN` secret: npm is upgraded to >= 11.5.1 first, the publish step reads no secret, and the "NPM_TOKEN is not set -> skip" guard was removed so a missing publisher can no longer turn a release into a silent no-op.

## [0.2.11] - 2026-09-18

### Fixed

- **A local route is never silently moved to the cloud by the image-offload circuit.** When the local stream failed with `IMAGE_OFFLOAD_REQUIRED` before producing content, the routing fallback treated it like any other failure and re-ran the request on the cloud — skipping the official offload circuit and leaking a local-only request to a remote provider. That code is now rethrown unchanged (both the finish-reason and the thrown-error paths), so the caller can offload the cited images and retry the same local route. Every other pre-content failure still falls back to the cloud.

### Changed

- Migrate to the renamed attachment contract: `@deepseek-ai/dsh-attachment` replaced `ImageRequestPolicy` (`maxPixels`/`maxBytes`) with a per-route `ImageRequestTarget` (`width`/`height`/`maxBytes`). The adapter now requests a 2048×2048 target with a 10 MiB byte cap, which preserves the previous 4 Mi-pixel / 10 MiB projection exactly (a target at or above the source keeps the source dimensions).
- `/api/show` capability probes are cached for `visionCacheTtlMs` (default 30 s, `0` disables caching) instead of being issued once per request; `ollama_pull` and `ollama_remove` invalidate the cached entry for the affected model, and failures are cached for the window too so a down server is not probed per request.
- Align the dev/test dependency graph to `0.1.6-alpha.2`: `dsh-agent`, `dsh-user-approval`, `dsh-invariants` and `dsh-scope` were still resolving to `0.1.1-rc.2` as transitive peers, which broke the strict published-types pass (`CallId` no longer exists on `dsh-llm`). Declaring them explicitly removes the mixed-generation graph.
- Declare `dsh.manifestVersion: 1` and the canonical three-clause `engines.dsh`; refresh the `AGENTS.md`/CI baseline wording to the pinned line.

## [0.2.10] - 2026-09-12

### Changed

- Rename the four translated READMEs to `README-<lang>.md`. npm selects the package-page readme as the first markdown file matching its `{README,README.*}` glob (`@npmcli/package-json`, publish path), and that glob order puts `README.<lang>.md` ahead of `README.md` — so npm was serving the Simplified-Chinese file for this package too (measured on 15/15 sampled packages of the family). The new names sit outside the glob, so the English source is served again. No content changed apart from the language-switcher link each translation holds to its siblings, and the repo readme gate still passes. Takes effect with the next release; an already-published version cannot gain a corrected readme retroactively.
- Pin the `@deepseek-ai/dsh-*` dev/test dependencies to the published `0.1.5-rc.2` line and record `0.1.5-rc.2` in `dshWorkshop.compatibility.dshVersions`; the monthly Compat workflow now runs against `0.1.5-rc.2`. The peer range `>=0.1.2-rc.1 <0.2.0 || >=0.1.5-alpha.1 <0.2.0` is unchanged, so no supported host line is dropped.

### Fixed

- The release workflow claimed provenance but never passed the flag: it runs `npm publish --access public`, and npm only attests a token-based publish when `--provenance` is given explicitly. The publish step is now `npm publish --access public --provenance`, matching `dsh-github` and `dsh-plugin-guide`. Takes effect from the next release; an already-published version cannot gain attestations retroactively.

## [0.2.9] - 2026-09-10

### Fixed

- The monthly **Endpoint liveness** workflow never probed anything: `actions/setup-node@v5`
  auto-enables package-manager caching from `package.json#packageManager` (pnpm here), so the
  step failed with `Unable to locate executable file: pnpm` and the probe step was skipped on
  every scheduled run (observed on the 2026-09-01 run). The job only runs `node`, so the
  automatic cache is now disabled with `package-manager-cache: false` instead of installing a
  package manager it does not use.

## [0.2.8] - 2026-09-10

### Changed

- Pin the `@deepseek-ai/dsh-*` dev/test dependencies to the published `0.1.5-rc.1` line and record `0.1.5-rc.1` in `dshWorkshop.compatibility.dshVersions`; the monthly Compat workflow now runs against `0.1.5-rc.1`. The peer range `>=0.1.2-rc.1 <0.2.0 || >=0.1.5-alpha.1 <0.2.0` is unchanged, so no supported host line is dropped.

### Docs

- Refresh the five-language README compatibility baseline to `dsh-v0.1.5-rc.1` (verified 2026-09-10).

## [0.2.7] - 2026-09-09

### Changed

- Align the `@deepseek-ai/dsh-*` peer ranges to `>=0.1.2-rc.1 <0.2.0 || >=0.1.5-alpha.1 <0.2.0` and pin the dev/test dependencies to the published `0.1.5-alpha.1` line: adaptation to DeepSeek Harness `dsh-v0.1.5-alpha.1` (session format V3, `ctx.agent` removal, `Inbox` type-only interface); runtime behavior is unchanged for every supported host line.
- Record `0.1.5-alpha.1` in `dshWorkshop.compatibility.dshVersions`.

### Docs

- Refresh the five-language README compatibility baseline to `dsh-v0.1.5-alpha.1` (verified 2026-09-09).

## [0.2.6] - 2026-09-07

### Docs

- Fix the DSH plugin badge URL: shields.io rejects the four-segment static badge form with "404 badge not found"; the label now uses the documented double-dash form (`dsh--plugin`), rendering identically; no behavior change.

## [0.2.5] - 2026-09-07

### Fixed

- Align the `@deepseek-ai/dsh-*` peer ranges to `>=0.1.2-rc.1 <0.2.0`: the older `>=0.1.0-rc.8 <0.2.0` band resolved to only the `0.1.0-rc.8` prerelease under registry-driven resolution and broke fresh tarball installs; no behavior change.

### Docs

- Refresh the five-language README support-version wording: the verified GitHub tag `dsh-v0.1.3-alpha.1` now leads the compatibility claim, while npm `0.1.2-rc.1` stays the published dependency-pin line (peers `>=0.1.2-rc.1 <0.2.0`); no behavior change.

## [0.2.4] - 2026-09-04

### Changed

- Align the devDependency pins to the published dsh `0.1.2-rc.1` line (10 `@deepseek-ai/dsh-*` packages), the `dshWorkshop` compatibility list, and the compat/CI probes; the five-language READMEs record the rc.1 facts. No behavior change (the seam re-check on the 0.1.3-alpha.1 checkout found no consumer-facing break; `llm` stream/type faces are additive only).

## [0.2.3] - 2026-09-02

### Changed

- Align the devDependency pins to the published dsh 0.1.2-alpha.5 line and re-verify the adaptation claims; no behavior change.

## [0.2.2] - 2026-09-01

### Changed

- Upgrade the `@deepseek-ai/dsh-*` dev dependencies from `0.1.2-alpha.2` to `0.1.2-alpha.3` (peer ranges stay `>=0.1.0-rc.8 <0.2.0`), align the `@deepseek-ai/cordis` / `@deepseek-ai/schemastery` carets to `^4.0.2` / `^3.18.2`, and refresh `dshWorkshop.compatibility.dshVersions` and the five-language README adaptation notes to `0.1.2-alpha.3`.

## [0.2.1] - 2026-08-30

### Fixed

- Stop importing the `CallId` runtime value from `@deepseek-ai/dsh-llm` (removed in DeepSeek Harness `0.1.2-alpha.1`; renamed `ToolCallId`): tool-call ids are now minted through a local identity helper typed from the `@deepseek-ai/dsh-tools` execution contract, so the published bundle stays compatible with both release lines.

## [0.2.0] - 2026-08-26

### Added

- OpenAI-compatible multi-backend provider (LM Studio / vLLM / llama.cpp) with route-provider routing.

## [0.1.5] - 2026-08-23

### Added

- Endpoint liveness (M3): `scripts/check-endpoints.mjs` probes the configured Ollama HTTP endpoint (`/api/version`; 2xx = alive, any transport error or non-2xx = fail) with `OLLAMA_HOST` / `CHECK_ENDPOINTS` / `TIMEOUT_MS` overrides, and `.github/workflows/check-endpoints.yml` runs it monthly and on demand against a throwaway local Ollama; `test/check-endpoints.spec.ts` covers the endpoint-resolution, verdict, error-classification, and timeout helpers plus a plain-Node syntax check.

## [0.1.4] - 2026-08-22

### Added

- **Vision support (issue #5)** — models whose `/api/show` capabilities include `vision` now declare `inputModalities: ['text', 'image']` and carry base64 image payloads on user messages (resolved through the optional `attachments` service); the `vision` config knob (default `true`) keeps the route text-only on opt-out, and text-only models still reject image content loudly (`UNSUPPORTED_CONTENT`).


### Changed

- Upgraded every `@deepseek-ai/dsh-*` dev dependency from `0.1.0-rc.8` to `0.1.1-rc.2` for DeepSeek Harness `0.1.1-rc.2` compatibility. Peer ranges stay `>=0.1.0-rc.8 <0.2.0`: no adapter, routing, tool, or command code uses an rc2-only API.
- Repinned `minimumReleaseAgeExclude` to the whole `@deepseek-ai/*` scope and synchronized the `0.1.1-rc.2` baseline across the five-language READMEs, AGENTS.md, THIRD_PARTY_NOTICES.md, the CI workflow name, and the compat workflow.

## [0.1.3] - 2026-08-21

### Changed

- Upgraded every `@deepseek-ai/dsh-*` peer and dev dependency from `0.1.0-rc.6` to `0.1.0-rc.8` (peer ranges now `>=0.1.0-rc.8 <0.2.0`) for DeepSeek Harness rc8 compatibility; no adapter, routing, or tool API changes were required.
- Workspace build policy: allowed the `koffi` native build (introduced by the rc8 `dsh-subprocess-local` dependency chain) and repinned `minimumReleaseAgeExclude` to the rc.8 peer family.
- Synchronized rc.8 baseline references across the five-language READMEs, AGENTS.md, THIRD_PARTY_NOTICES.md, the CI workflow name, and the compat workflow baseline.
- Merged the 0.1.2 bug-fix line (tool-call id minting and slot-reuse block handling) so this release carries both fixes.

## [0.1.2] - 2026-08-20

### Fixed

- Tool calls are emitted with a minted `CallId` instead of an empty one. Ollama's `/api/chat` wire format carries no tool-call id, so `OpenBlock.callId` was never assigned and both the `tool-call-delta` chunks and the closed block ended up as `CallId('')`. Live turns still paired the call with its result positionally, but the persisted `tool/result` carried an empty `source.callId` and the session failed validation on resume (`message must have tool source`).
- A tool-call array slot reused for a second, unrelated call now opens its own block instead of being diffed as a continuation. Ollama can reuse the same slot across chunks, and the longest-common-prefix diff previously emitted a fragment that reconstructed into invalid JSON while collapsing the two calls into one block.

## [0.1.1] - 2026-08-19

### Fixed

- The adapter's streaming `request()` catch re-threw normalized `LlmError`s (HTTP_401/NOT_FOUND) instead of rewrapping them as `TRANSPORT`, so authentication and missing-model failures keep their status code instead of degrading to a generic transport error.

### Added

- Loader-composition, lifecycle (fiber-dispose), and sealed fake-server suites; lint gate in CI; declaration specifier rewrite for NodeNext consumers.

## [0.1.0] - 2026-08-17

### Added

- `ollama_list` / `ollama_show` / `ollama_pull` / `ollama_remove` tools plus a health check (process liveness and API responsiveness) over the Ollama HTTP API and the real subprocess seam.
- `OllamaAdapter` registered under the `ollama` provider route, with configurable model mapping and temperature / max-tokens / stop translation.
- `model_route` rules (task type via `purpose`, case-insensitive keywords, or `always`) that route requests to local models with automatic fallback to the cloud when the local route fails before producing content.
- `/ollama` one-shot status command (models, disk usage, health, suggestions).
- Display/log sanitization for endpoint addresses and local paths.
- Five-language README, CI / compat / release workflows, and the full gate (typecheck, test, build, verify, pack).
