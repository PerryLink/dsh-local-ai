# dsh-local-ai

**Conecta Ollama a DeepSeek Harness para que los modelos locales sean un proveedor enrutable de primera clase: las solicitudes van en local según reglas y hacen respaldo en la nube cuando fallan.**

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · **Español** · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md) · [Inicio rápido](#inicio-rápido) · [Configuración](#configuración) · [Preguntas frecuentes](#preguntas-frecuentes)

[![npm](https://img.shields.io/npm/v/dsh-local-ai?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-local-ai) [![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-local-ai/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-local-ai/actions/workflows/ci.yml) [![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE) [![npm downloads](https://img.shields.io/npm/dm/dsh-local-ai?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-local-ai) [![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-local-ai?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-local-ai?ref=badge)

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` (verificado `0.1.2-rc.1` hasta `0.4.0-rc.1`) · Node `>=24.9.0 <25 || >=26.13.1` · Apache-2.0 · Plugin comunitario, sin afiliación con DeepSeek
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> Descargas acumuladas en npm: **25,858** (2026-08-17 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-08-17:2026-12-21/dsh-local-ai); conteo bruto de npm incl. CI/espejos/bots)
<!-- /automd:npm-downloads -->

![dsh-local-ai real tool-result card](docs/assets/dsh-local-ai-tool-card-2026-12-13.png)

*Tarjeta real de resultado de herramienta (2026-12-13, DSH `dsh-v0.3.0-rc.1`): `ollama_list` lista 3 modelos locales (6.6 GB en total, `llama3.2:3b` en ejecución); en el mismo turno también se ejecutaron `ollama_show` (3.2B / Q4_K_M / contexto 131072) y `ollama_health` (API ok v0.5.1, proceso no detectado).*

## Descripción general

`dsh-local-ai` es un plugin de modelos locales sin interfaz gráfica y solo en host para DeepSeek Harness. Registra Ollama y cualquier servidor local compatible con OpenAI (LM Studio, vLLM, llama.cpp) como proveedores de primera clase mediante `ctx.llm.registerAdapter`, incluye cinco herramientas de gestión de modelos y el comando de estado `/ollama`, y enruta solicitudes localmente según propósito de tarea o palabras clave.

Si un backend local no está disponible o agota el tiempo de espera antes de emitir su primer token, el enrutador recurre limpiamente a la nube para que un demonio sin conexión nunca rompa una sesión.

## Inicio rápido

### 1. Instalar

```sh
dsh plugin --profile <name> add dsh-local-ai
```

### 2. Configurar backends locales y reglas de enrutamiento (Opcional)

Por defecto, el plugin apunta a `http://127.0.0.1:11434` y no enruta nada automáticamente (`route: []`). Añade reglas de enrutamiento o backends compatibles con OpenAI en tu parche de perfil:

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

### 3. Comprobar el estado de modelos locales

Reinicia el perfil y ejecuta `/ollama`, o pide al agente que llame a `ollama_list` y `ollama_health`.

## Capacidades principales

- **Proveedores locales `LlmAdapter` de primera clase**: Registra `ollama` más `openai:<name>` por cada backend compatible con OpenAI configurado (LM Studio, vLLM, llama.cpp) mediante `ctx.llm.registerAdapter`.
- **Enrutamiento por reglas con respaldo automático**: Empareja solicitudes por `purpose` (`compaction` / `session-title`), `keywords` sin distinguir mayúsculas o `always`, recurriendo a `next()` si una llamada local falla antes del primer token.
- **Cinco herramientas de gestión de modelos**: Incluye `ollama_list`, `ollama_show`, `ollama_pull`, `ollama_remove` y `ollama_health` para descubrimiento, inspección, descarga, limpieza y diagnóstico.
- **Comando de estado inmediato**: `/ollama` informa salud de la API, modelos en ejecución, inventario instalado y estado de enrutamiento de forma tolerante sin lanzar errores cuando el demonio está caído.
- **Controles de concurrencia y tiempos de espera**: Separa `requestTimeoutMs` estándar de `compactionTimeoutMs` de larga duración, y limita la carga concurrente de GPU/RAM mediante `maxConcurrentRequests` y `queueTimeoutMs`.
- **Aprobación fail-closed y salida redactada**: `modelChangeApproval: true` exige aprobación del usuario para `ollama_pull` y `ollama_remove`; todos los errores y cadenas de endpoints eliminan userinfo, parámetros secretos de consulta y caracteres de control.

## Cómo funciona

![dsh-local-ai workflow](docs/assets/dsh-local-ai-flow-v5-light.svg)

Al iniciar, el plugin registra los adaptadores `ollama` y `openai:<name>` en `ctx.llm` y adjunta el listener de enrutamiento para `route`. Cada solicitud toma la primera regla coincidente y entra en una cola de concurrencia acotada. Cualquier fallo previo al primer delta delega de vuelta a `next()` para respaldo en la nube (excepto errores explícitos `IMAGE_OFFLOAD_REQUIRED`).

## Comandos, herramientas e interfaz

| Superficie | Tipo | Propósito |
|---|---|---|
| `/ollama` | Comando | Resumen best-effort de salud de la API de Ollama, modelos en ejecución e inventario local |
| `ollama_list` | Herramienta | Lista modelos de Ollama instalados, tamaño en disco y estado de ejecución |
| `ollama_show` | Herramienta | Inspecciona recuento de parámetros, cuantización y ventana de contexto de un modelo |
| `ollama_pull` | Herramienta | Descarga un modelo de Ollama (protegido por `modelChangeApproval` por defecto) |
| `ollama_remove` | Herramienta | Elimina un modelo local de Ollama (protegido por `modelChangeApproval` por defecto) |
| `ollama_health` | Herramienta | Comprueba accesibilidad HTTP de Ollama, versión y estado del proceso local |
| `ollama` / `openai:<name>` | LlmAdapter | Proveedores locales de primera clase seleccionables por usuarios o reglas de enrutamiento |

## Configuración

Las 11 claves más comunes se muestran abajo; consulta [docs/configuration.md](docs/configuration.md) para ver las 30 claves, incluidos los campos anidados `models[]`, `backends[]` y `route[]`.

| Clave | Predeterminado | Significado |
|---|---|---|
| `baseURL` | `http://127.0.0.1:11434` | URL base del servidor HTTP de Ollama |
| `requestTimeoutMs` | `30000` | Tiempo de espera en ms para inferencia estándar y llamadas API |
| `compactionTimeoutMs` | `1800000` | Tiempo de espera en ms para solicitudes de `compaction` de sesión |
| `maxConcurrentRequests` | `2` | Máximo de solicitudes concurrentes enviadas a backends locales |
| `queueTimeoutMs` | `30000` | Tiempo de espera en ms cuando la cola de concurrencia está llena |
| `defaultContextWindow` | `8192` | Ventana de contexto de respaldo cuando un modelo no declara una |
| `maxTokens` | `4096` | Máximo global predeterminado de tokens de salida |
| `vision` | `true` | Reenviar adjuntos de imagen a modelos locales con capacidad de visión |
| `models` | `[]` | Anulaciones explícitas y metadatos de modelos Ollama |
| `backends` | `[]` | Backends locales compatibles con OpenAI registrados como `openai:<name>` |
| `route` | `[]` | Reglas de enrutamiento local evaluadas en orden (gana la primera coincidencia) |

## Límites de seguridad, permisos y limitaciones

- **Permisos declarados**: `network:outbound`, `native-code:none`. Las solicitudes salientes van exclusivamente a `baseURL` y `backends[].baseURL`; el plugin no lee archivos locales, no crea almacenamiento ni guarda credenciales.
- **Cambios de modelo fail-closed**: `modelChangeApproval` es `true` por defecto, exigiendo aprobación del usuario para `ollama_pull` y `ollama_remove` y fallando de forma cerrada si no hay aprobador disponible.
- **Límites del respaldo**: El respaldo automático a la nube aplica solo antes de que llegue el primer token; los fallos en mitad del flujo se propagan directamente. Los errores marcados `IMAGE_OFFLOAD_REQUIRED` se relanzan en lugar de caer a la nube para no enviar imágenes privadas fuera del host inesperadamente.
- **Valores predeterminados no intrusivos**: Con `route: []`, ningún tráfico se redirige localmente a menos que coincida una regla o elijas explícitamente `ollama` u `openai:<name>`.

## Compatibilidad

| Dimensión | Requisito |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0` (verificado `0.1.2-rc.1` hasta `0.4.0-rc.1`) |
| Node.js | `>=24.9.0 <25 || >=26.13.1` |
| Dependencias peer | `@deepseek-ai/dsh-attachment`, `@deepseek-ai/dsh-commands`, `@deepseek-ai/dsh-llm`, `@deepseek-ai/dsh-subprocess`, `@deepseek-ai/dsh-timeout`, `@deepseek-ai/dsh-tools` |
| Ciclo de vida | Instalación transaccional de paquete de perfil, se activa al reiniciar el perfil, admite `dispose` |

## Extensiones y uso avanzado

- **LM Studio, vLLM y llama.cpp**: Añade cualquier servidor `/v1` compatible con OpenAI en `backends` para registrar `openai:<name>` y apuntarlo en `route[].provider`.
- **Descargar la compactación de sesión en local**: Configura `route: [{ model: "llama3.2", purpose: "compaction" }]` y deja que `compactionTimeoutMs` gestione resúmenes locales largos.
- **Enrutamiento de privacidad por palabras clave**: Empareja `keywords: ["confidential", "offline"]` para mantener turnos sensibles en hardware local.

## Preguntas frecuentes

### ¿Un demonio de Ollama caído o inaccesible hará fallar mi sesión?

No. Los fallos previos al primer delta recurren automáticamente a la nube mediante `next()`, y `/ollama` se ejecuta en modo best-effort sin lanzar excepciones. La única excepción es `IMAGE_OFFLOAD_REQUIRED`, que se relanza en lugar de recurrir a la nube; los fallos posteriores al primer token se propagan tal cual.

### ¿A dónde van las solicitudes y el plugin almacena mis datos?

Las solicitudes van únicamente a tu `baseURL` y `backends[].baseURL` configurados. El plugin no lee archivos, no persiste almacenamiento ni guarda credenciales, y sanea userinfo, parámetros secretos de consulta y caracteres de control en las salidas.

### ¿Redirigirá silenciosamente mis solicitudes localmente por defecto?

No. `route` está vacío por defecto; las solicitudes llegan a un modelo local solo cuando coincide una regla explícita o eliges `ollama` u `openai:<name>`.

### ¿Qué servidores locales distintos de Ollama son compatibles?

Cualquier servidor local o en LAN que exponga una API `/v1` compatible con OpenAI (como LM Studio, vLLM o llama.cpp) funciona mediante `backends`.

## Ecosistema e interoperabilidad

- Plugin de servicio solo en host sin slots de UI ni rutas `webServer`; todas las herramientas tienen el prefijo `ollama_` para evitar colisiones.
- Se combina sin problemas con [dsh-mask](https://github.com/PerryLink/dsh-mask) para unir anonimización con enrutamiento local basado en palabras clave.
- Consulta los 99 plugins de la familia en [docs/family.md](docs/family.md).

## Desarrollo y licencia

Repositorio canónico: [PerryLink/dsh-local-ai](https://github.com/PerryLink/dsh-local-ai) ([espejo Gitee](https://gitee.com/perrylink/dsh-local-ai)). Reporta problemas en [Issues](https://github.com/PerryLink/dsh-local-ai/issues).

```sh
pnpm run check
pnpm run verify:readme-sync
```

Licencia: [Apache-2.0](LICENSE).

<!-- automd:footer -->
<!-- /automd:footer -->
