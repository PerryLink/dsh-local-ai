# dsh-local-ai

**Ollama를 DeepSeek Harness에 연결해 로컬 모델을 라우팅 가능한 일급 제공자로 만듭니다 — 규칙에 따라 로컬로 보내고 실패 시 클라우드로 자동 폴백합니다.**

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · **한국어** · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` (`0.4.1-alpha.1` PTC 기본 모드 호환)· Node `^24.22.3 || >=26.13.1` · Apache-2.0 · 커뮤니티 플러그인(DeepSeek 공식 무관)
<!-- /automd:compat -->

![dsh-local-ai 실제 도구 결과 카드](docs/assets/dsh-local-ai-tool-card-2026-12-13.png)

## 개요

`dsh-local-ai`는 DeepSeek Harness용 헤드리스 호스트 전용 로컬 모델 플러그인입니다. `ctx.llm.registerAdapter`를 통해 로컬 Ollama와 OpenAI 호환 서버(LM Studio, vLLM, llama.cpp)를 일급 제공자로 등록하고, 5개 모델 관리 도구, `/ollama` 상태 명령, 목적/키워드 기반 로컬 라우팅을 제공합니다.

첫 토큰이 출력되기 전에 로컬 백엔드가 응답하지 않거나 시간 초과되면 클라우드로 자동 폴백하므로 세션이 끊기지 않습니다.

## 빠른 시작

### 1. 설치

```sh
dsh plugin --profile <name> add dsh-local-ai
```

### 2. 로컬 백엔드 및 라우팅 규칙 설정(선택)

기본적으로 로컬 루프백 `127.0.0.1:11434`(HTTP)를 대상으로 하며 `route: []`이므로 트래픽을 가로채지 않습니다. 키워드나 작업 유형별 로컬 라우팅 또는 LM Studio 연동을 원하면 profile patch에서 `baseURL`, `backends`, `route`를 설정하세요.

### 3. 로컬 모델 상태 확인

프로필 재시작 후 `/ollama`를 입력하거나 에이전트가 `ollama_list` / `ollama_health`를 호출하도록 해 상태를 확인합니다.

## 핵심 기능

- **일급 로컬 `LlmAdapter` 제공자**: `ctx.llm.registerAdapter`로 `ollama`와 각 `openai:<name>` 백엔드를 등록합니다.
- **규칙 기반 라우팅 및 자동 폴백**: `purpose`(`compaction` / `session-title`), 대소문자 무관 `keywords`, `always` 규칙을 지원하며 첫 토큰 이전 실패 시 `next()`로 폴백합니다.
- **5개 모델 관리 도구**: `ollama_list`, `ollama_show`, `ollama_pull`, `ollama_remove`, `ollama_health`를 제공합니다.
- **원샷 상태 명령**: `/ollama`는 데몬이 꺼져 있어도 예외 없이 best-effort로 API 상태, 실행 중 모델, 설치 목록을 보여줍니다.
- **동시성 및 타임아웃 제어**: 일반 추론(`requestTimeoutMs`)과 압축(`compactionTimeoutMs`) 타임아웃을 분리하고 `maxConcurrentRequests`, `queueTimeoutMs`로 로컬 자원 과부하를 방지합니다.
- **기본 승인 게이트 및 출력 마스킹**: `modelChangeApproval: true`로 `ollama_pull`/`ollama_remove`를 fail-closed 승인 보호하며 오류와 URL에서 userinfo·비밀 쿼리·제어 문자를 제거합니다.

## 동작 원리

![dsh-local-ai 워크플로](docs/assets/dsh-local-ai-flow-v5-light.svg)

시작 시 `ollama`와 `openai:<name>` 어댑터를 `ctx.llm`에 등록하고 `route` 리스너를 연결합니다. 각 요청은 첫 일치 규칙에 따라 제한된 동시성 큐로 들어가며, 첫 delta 이전 실패 시 클라우드로 자동 폴백합니다(`IMAGE_OFFLOAD_REQUIRED` 오류 제외).

## 명령어, 도구 및 UI

| 항목 | 유형 | 설명 |
|---|---|---|
| `/ollama` | Command | Ollama API 상태, 실행 중 모델, 로컬 목록 요약(best-effort) |
| `ollama_list` | Tool | 설치된 Ollama 모델, 용량 및 실행 상태 조회 |
| `ollama_show` | Tool | 지정 모델의 파라미터 크기, 양자화 형식, 컨텍스트 창 조회 |
| `ollama_pull` | Tool | 새 Ollama 모델 다운로드(기본 `modelChangeApproval` 보호) |
| `ollama_remove` | Tool | 로컬 Ollama 모델 삭제(기본 `modelChangeApproval` 보호) |
| `ollama_health` | Tool | Ollama HTTP API 연결성, 버전 및 로컬 프로세스 상태 확인 |
| `ollama` / `openai:<name>` | LlmAdapter | 호스트와 라우팅 규칙에서 선택 가능한 일급 로컬 제공자 |

## 설정

가장 자주 쓰는 11개 키입니다. 전체 30개 키는 [docs/configuration.md](docs/configuration.md)를 참고하세요.

| 키 | 기본값 | 설명 |
|---|---|---|
| `baseURL` | `127.0.0.1:11434` (HTTP) | Ollama HTTP 서버 주소 |
| `requestTimeoutMs` | `30000` | 일반 추론 및 API 호출 타임아웃(ms) |
| `compactionTimeoutMs` | `1800000` | 세션 압축(`compaction`) 요청 타임아웃(ms) |
| `maxConcurrentRequests` | `2` | 로컬 백엔드 최대 동시 요청 수 |
| `queueTimeoutMs` | `30000` | 동시성 큐 가득 참 대기 타임아웃(ms) |
| `defaultContextWindow` | `8192` | 모델 미선언 시 기본 컨텍스트 크기 |
| `maxTokens` | `4096` | 전역 기본 최대 출력 토큰 수 |
| `vision` | `true` | 이미지 첨부를 비전 지원 로컬 모델로 전달할지 여부 |
| `models` | `[]` | 명시적 Ollama 모델 매핑 및 파라미터 재정의 |
| `backends` | `[]` | `openai:<name>`으로 등록할 OpenAI 호환 로컬 백엔드 목록 |
| `route` | `[]` | 순서대로 평가되는 로컬 라우팅 규칙(첫 일치 적용) |

## 보안 경계, 권한 및 알려진 제한

- **선언 권한**: `network:outbound`, `native-code:none`. 명시적으로 설정된 `baseURL`과 `backends[].baseURL`로만 요청하며 파일 읽기/쓰기, 저장소 생성, 자격 증명 저장을 하지 않습니다.
- **변경 승인(fail-closed)**: `modelChangeApproval` 기본값은 `true`이며 `ollama_pull`과 `ollama_remove`에 사용자 승인을 요구합니다.
- **폴백 경계**: 자동 클라우드 폴백은 첫 토큰 출력 전까지만 적용됩니다. `IMAGE_OFFLOAD_REQUIRED` 오류는 민감 이미지 유출을 막기 위해 클라우드로 폴백하지 않고 그대로 예외를 던집니다.
- **비침습 기본값**: `route: []` 상태에서는 명시적 규칙이나 프로바이더 선택 없이 요청을 가로채지 않습니다.

## 호환성

| 항목 | 요구 사항 |
|---|---|
| DeepSeek Harness | `>=0.3.0-rc.4 <0.4.0-0 \|\| >=0.4.0-rc.1 <0.5.0-0` |
| Node.js | `^24.22.3 \|\| >=26.13.1` |
| 피어 의존성 | `@deepseek-ai/dsh-attachment`, `@deepseek-ai/dsh-commands`, `@deepseek-ai/dsh-llm`, `@deepseek-ai/dsh-subprocess`, `@deepseek-ai/dsh-timeout`, `@deepseek-ai/dsh-tools` |
| 수명 주기 | 트랜잭션 profile-bundle 설치, 프로필 재시작 후 활성화, `dispose` 지원 |

## 확장 및 고급 활용

- **LM Studio / vLLM / llama.cpp 연동**: `backends`에 `/v1` 엔드포인트를 추가하면 `openai:<name>`으로 자동 등록됩니다.
- **세션 압축 로컬 오프로드**: `route: [{ model: "llama3.2", purpose: "compaction" }]`와 `compactionTimeoutMs`를 활용합니다.
- **프라이버시 키워드 라우팅**: `keywords: ["confidential", "offline"]`로 민감 대화를 로컬에 고정할 수 있습니다.

## FAQ

### Ollama가 중단되면 세션이 깨지나요?

아니요. 첫 토큰 이전 실패는 자동으로 클라우드(`next()`)로 폴백하며 `/ollama`도 best-effort로 동작합니다(`IMAGE_OFFLOAD_REQUIRED` 제외).

### 요청은 어디로 가며 데이터를 저장하나요?

설정한 `baseURL`과 `backends[].baseURL`로만 전송되며 파일, 저장소, 자격 증명을 기록하지 않습니다.

### 기본적으로 요청을 몰래 로컬로 돌리나요?

아니요. `route`는 기본 빈 배열이므로 규칙이 일치하거나 직접 로컬 프로바이더를 선택한 경우에만 로컬로 전송됩니다.

## 생태계 및 상호 운용

- UI 슬롯이나 `webServer` 라우트를 차지하지 않는 순수 호스트 서비스 플러그인이며, 모든 도구는 `ollama_` 접두사를 사용합니다.
- **dsh-mask**와 함께 사용하면 민감 정보 마스킹과 키워드 기반 로컬 라우팅을 결합할 수 있습니다.
- 전체 PerryLink DSH 플러그인 목록은 [docs/family.md](docs/family.md)를 확인하세요.

## 개발 및 라이선스

```sh
pnpm run check
pnpm run verify:readme-sync
```

라이선스: [Apache-2.0](LICENSE).
