# dsh-local-ai

**Integre o Ollama ao DeepSeek Harness para que modelos locais se tornem um provedor roteável de primeira classe — requisições vão para o local por regra e voltam para a nuvem quando falham.**

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · **Português** · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md) · [Início rápido](#início-rápido) · [Configuração](#configuração) · [Perguntas frequentes](#perguntas-frequentes)

[![npm](https://img.shields.io/npm/v/dsh-local-ai?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-local-ai) [![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-local-ai/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-local-ai/actions/workflows/ci.yml) [![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE) [![npm downloads](https://img.shields.io/npm/dm/dsh-local-ai?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-local-ai) [![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-local-ai?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-local-ai?ref=badge)

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` (verificado `0.1.2-rc.1` a `0.4.0-rc.1`) · Node `>=24.9.0 <25 || >=26.13.1` · Apache-2.0 · Plugin comunitário, sem afiliação com a DeepSeek
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> Downloads acumulados no npm: **25,858** (2026-08-17 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-08-17:2026-12-21/dsh-local-ai); contagem bruta do npm incl. CI/espelhos/bots)
<!-- /automd:npm-downloads -->

![dsh-local-ai real tool-result card](docs/assets/dsh-local-ai-tool-card-2026-12-13.png)

*Cartão real de resultado de ferramenta (2026-12-13, DSH `dsh-v0.3.0-rc.1`): `ollama_list` lista 3 modelos locais (6.6 GB no total, `llama3.2:3b` em execução); o mesmo turno também executou `ollama_show` (3.2B / Q4_K_M / contexto 131072) e `ollama_health` (API ok v0.5.1, processo não detectado).*

## Visão geral

`dsh-local-ai` é um plugin de modelos locais headless, somente no host, para o DeepSeek Harness. Ele registra o Ollama e qualquer servidor local compatível com OpenAI (LM Studio, vLLM, llama.cpp) como provedores de primeira classe via `ctx.llm.registerAdapter`, fornece cinco ferramentas de gestão de modelos e o comando de status `/ollama`, e roteia requisições localmente por finalidade ou palavras-chave.

Se um backend local estiver inacessível ou expirar antes de emitir o primeiro token, o roteador faz fallback limpo para a nuvem para que um daemon offline nunca quebre a sessão.

## Início rápido

### 1. Instalar

```sh
dsh plugin --profile <name> add dsh-local-ai
```

### 2. Configurar backends locais e regras de roteamento (Opcional)

Por padrão, o plugin aponta para `http://127.0.0.1:11434` e não roteia nada automaticamente (`route: []`). Adicione regras de roteamento ou backends compatíveis com OpenAI no patch do seu perfil:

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

### 3. Verificar o status dos modelos locais

Reinicie o perfil e execute `/ollama`, ou peça ao agente para chamar `ollama_list` e `ollama_health`.

## Recursos principais

- **Provedores locais `LlmAdapter` de primeira classe**: Registra `ollama` mais `openai:<name>` para cada backend compatível com OpenAI configurado (LM Studio, vLLM, llama.cpp) via `ctx.llm.registerAdapter`.
- **Roteamento baseado em regras com fallback automático**: Combina requisições por `purpose` (`compaction` / `session-title`), `keywords` sem distinção de maiúsculas ou `always`, retornando via `next()` se uma chamada local falhar antes do primeiro token.
- **Cinco ferramentas de gestão de modelos**: Inclui `ollama_list`, `ollama_show`, `ollama_pull`, `ollama_remove` e `ollama_health` para descoberta, inspeção, download, remoção e diagnóstico.
- **Comando de status instantâneo**: `/ollama` informa saúde da API, modelos em execução, inventário instalado e estado de roteamento em modo best-effort sem lançar erro quando o daemon está fora do ar.
- **Controles de concorrência e timeout**: Separa `requestTimeoutMs` padrão de `compactionTimeoutMs` de longa duração, e limita a carga simultânea de GPU/RAM via `maxConcurrentRequests` e `queueTimeoutMs`.
- **Aprovação fail-closed e saída sanitizada**: `modelChangeApproval: true` protege `ollama_pull` e `ollama_remove` com aprovação do usuário; todos os erros e strings de endpoint removem userinfo, parâmetros secretos de query e caracteres de controle.

## Como funciona

![dsh-local-ai workflow](docs/assets/dsh-local-ai-flow-v5-light.svg)

Na inicialização, o plugin registra os adaptadores `ollama` e `openai:<name>` em `ctx.llm` e anexa o listener de roteamento para `route`. Cada requisição usa a primeira regra correspondente e entra em uma fila de concorrência limitada. Qualquer falha pré-delta delega de volta para `next()` com fallback na nuvem (exceto erros explícitos `IMAGE_OFFLOAD_REQUIRED`).

## Comandos, ferramentas e interface

| Superfície | Tipo | Finalidade |
|---|---|---|
| `/ollama` | Comando | Visão geral best-effort da saúde da API do Ollama, modelos em execução e inventário local |
| `ollama_list` | Ferramenta | Lista modelos Ollama instalados, espaço em disco e status de execução |
| `ollama_show` | Ferramenta | Inspeciona contagem de parâmetros, quantização e janela de contexto de um modelo |
| `ollama_pull` | Ferramenta | Baixa um modelo Ollama (protegido por `modelChangeApproval` por padrão) |
| `ollama_remove` | Ferramenta | Remove um modelo local do Ollama (protegido por `modelChangeApproval` por padrão) |
| `ollama_health` | Ferramenta | Verifica acessibilidade HTTP do Ollama, versão e estado do processo local |
| `ollama` / `openai:<name>` | LlmAdapter | Provedores locais de primeira classe selecionáveis por usuários ou regras de roteamento |

## Configuração

As 11 chaves mais comuns estão abaixo; veja [docs/configuration.md](docs/configuration.md) para todas as 30 chaves, incluindo campos aninhados `models[]`, `backends[]` e `route[]`.

| Chave | Padrão | Significado |
|---|---|---|
| `baseURL` | `http://127.0.0.1:11434` | URL base do servidor HTTP do Ollama |
| `requestTimeoutMs` | `30000` | Tempo limite em ms para inferência padrão e chamadas de API |
| `compactionTimeoutMs` | `1800000` | Tempo limite em ms para requisições de `compaction` de sessão |
| `maxConcurrentRequests` | `2` | Máximo de requisições simultâneas enviadas a backends locais |
| `queueTimeoutMs` | `30000` | Tempo de espera em ms quando a fila de concorrência está cheia |
| `defaultContextWindow` | `8192` | Janela de contexto padrão quando um modelo não declara uma |
| `maxTokens` | `4096` | Máximo global padrão de tokens de saída |
| `vision` | `true` | Encaminhar anexos de imagem para modelos locais com suporte a visão |
| `models` | `[]` | Sobrescritas explícitas e metadados de modelos Ollama |
| `backends` | `[]` | Backends locais compatíveis com OpenAI registrados como `openai:<name>` |
| `route` | `[]` | Regras de roteamento local avaliadas em ordem (primeira correspondência vence) |

## Limites de segurança, permissões e limitações

- **Permissões declaradas**: `network:outbound`, `native-code:none`. Requisições externas vão exclusivamente para `baseURL` e `backends[].baseURL`; o plugin não lê arquivos locais, não cria armazenamento nem guarda credenciais.
- **Mudanças de modelo fail-closed**: `modelChangeApproval` é `true` por padrão, exigindo aprovação do usuário para `ollama_pull` e `ollama_remove` e falhando fechado quando não há aprovador disponível.
- **Limites de fallback**: O fallback automático para a nuvem se aplica apenas antes do primeiro token chegar; falhas no meio do stream propagam diretamente. Erros marcados com `IMAGE_OFFLOAD_REQUIRED` são relançados em vez de ir para a nuvem para que imagens privadas não saiam do host inesperadamente.
- **Padrões não intrusivos**: Com `route: []`, nenhum tráfego é redirecionado localmente a menos que uma regra corresponda ou você escolha explicitamente `ollama` ou `openai:<name>`.

## Compatibilidade

| Dimensão | Requisito |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0` (verificado `0.1.2-rc.1` a `0.4.0-rc.1`) |
| Node.js | `>=24.9.0 <25 || >=26.13.1` |
| Dependências peer | `@deepseek-ai/dsh-attachment`, `@deepseek-ai/dsh-commands`, `@deepseek-ai/dsh-llm`, `@deepseek-ai/dsh-subprocess`, `@deepseek-ai/dsh-timeout`, `@deepseek-ai/dsh-tools` |
| Ciclo de vida | Instalação transacional de bundle de perfil, ativa ao reiniciar o perfil, suporta `dispose` |

## Extensões e uso avançado

- **LM Studio, vLLM e llama.cpp**: Adicione qualquer servidor `/v1` compatível com OpenAI em `backends` para registrar `openai:<name>` e direcioná-lo em `route[].provider`.
- **Descarregar compactação de sessão localmente**: Configure `route: [{ model: "llama3.2", purpose: "compaction" }]` e deixe `compactionTimeoutMs` lidar com resumos locais mais longos.
- **Roteamento de privacidade por palavras-chave**: Use `keywords: ["confidential", "offline"]` para manter turnos sensíveis em hardware local.

## Perguntas frequentes

### Um daemon do Ollama fora do ar ou inacessível derruba minha sessão?

Não. Falhas pré-delta voltam automaticamente para a nuvem via `next()`, e `/ollama` roda em modo best-effort sem lançar erro. A única exceção é `IMAGE_OFFLOAD_REQUIRED`, que é relançado em vez de cair para a nuvem; falhas após o primeiro token propagam como estão.

### Para onde vão as requisições e o plugin armazena meus dados?

As requisições vão apenas para seus `baseURL` e `backends[].baseURL` configurados. O plugin não lê arquivos, não persiste armazenamento nem guarda credenciais, e remove userinfo, parâmetros secretos de query e caracteres de controle das saídas.

### Ele redireciona silenciosamente minhas requisições localmente por padrão?

Não. `route` começa vazio por padrão; requisições chegam a um modelo local apenas quando uma regra explícita corresponde ou você seleciona `ollama` ou `openai:<name>`.

### Quais servidores locais além do Ollama são suportados?

Qualquer servidor local ou na LAN que exponha uma API `/v1` compatível com OpenAI (como LM Studio, vLLM ou llama.cpp) funciona por meio de `backends`.

## Ecossistema e interoperabilidade

- Plugin de serviço somente no host, sem slots de UI nem rotas `webServer`; todas as ferramentas usam o prefixo `ollama_` para evitar colisões.
- Compõe bem com [dsh-mask](https://github.com/PerryLink/dsh-mask) para combinar anonimização com roteamento local por palavras-chave.
- Veja todos os 99 plugins da família em [docs/family.md](docs/family.md).

## Desenvolvimento e licença

Repositório canônico: [PerryLink/dsh-local-ai](https://github.com/PerryLink/dsh-local-ai) ([espelho Gitee](https://gitee.com/perrylink/dsh-local-ai)). Reporte problemas em [Issues](https://github.com/PerryLink/dsh-local-ai/issues).

```sh
pnpm run check
pnpm run verify:readme-sync
```

Licença: [Apache-2.0](LICENSE).

<!-- automd:footer -->
<!-- /automd:footer -->
