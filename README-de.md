# dsh-local-ai

**Ollama in DeepSeek Harness einbinden, damit lokale Modelle ein routbarer First-Class-Provider werden – Anfragen gehen regelbasiert lokal und fallen bei Fehlern automatisch auf die Cloud zurück.**

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · **Deutsch** · [Русский](README-ru.md)

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` (kompatibel mit `0.4.1-alpha.1` PTC-Standardmodus) · Node `^24.22.3 || >=26.13.1` · Apache-2.0 · Community-Plugin, unabhängig von DeepSeek
<!-- /automd:compat -->

![Echte dsh-local-ai Tool-Ergebniskarte](docs/assets/dsh-local-ai-tool-card-2026-12-13.png)

## Überblick

`dsh-local-ai` ist ein Headless-Host-Plugin für DeepSeek Harness. Es registriert Ollama sowie beliebige OpenAI-kompatible lokale Server (LM Studio, vLLM, llama.cpp) über `ctx.llm.registerAdapter` als First-Class-Provider und liefert fünf Modellverwaltungs-Tools, den Befehl `/ollama` und regelbasiertes lokales Routing nach Zweck oder Schlüsselwörtern.

Fällt das lokale Backend vor dem ersten Token aus oder läuft in ein Timeout, wechselt der Router sauber zurück zur Cloud.

## Schnellstart

### 1. Installation

```sh
dsh plugin --profile <name> add dsh-local-ai
```

### 2. Lokale Backends und Routing-Regeln konfigurieren (optional)

Standardmäßig nutzt das Plugin `127.0.0.1:11434` (HTTP) und leitet nichts automatisch um (`route: []`). Ergänzen Sie `baseURL`, `backends` und `route` im Profile-Patch für lokales Routing oder OpenAI-kompatible Backends.

### 3. Lokalen Modellstatus prüfen

Nach dem Profil-Neustart `/ollama` ausführen oder den Agenten `ollama_list` und `ollama_health` aufrufen lassen.

## Kernfunktionen

- **First-Class-`LlmAdapter`-Provider**: Registriert `ollama` und jedes `openai:<name>`-Backend über `ctx.llm.registerAdapter`.
- **Regelbasiertes Routing mit Auto-Fallback**: Filtert nach `purpose` (`compaction` / `session-title`), Groß-/Kleinschreibung-unabhängigen `keywords` oder `always` und fällt bei Fehlern vor dem ersten Token auf `next()` zurück.
- **Fünf Modellverwaltungs-Tools**: `ollama_list`, `ollama_show`, `ollama_pull`, `ollama_remove` und `ollama_health`.
- **Status-Kurzüberblick `/ollama`**: Best-effort-Übersicht zu API-Status, laufenden und installierten Modellen ohne Fehler bei gestopptem Dienst.
- **Nebenläufigkeits- und Timeout-Steuerung**: Trennt `requestTimeoutMs` von `compactionTimeoutMs` und begrenzt lokale Last über `maxConcurrentRequests` und `queueTimeoutMs`.
- **Fail-Closed-Freigabe & Bereinigung**: `modelChangeApproval: true` schützt `ollama_pull` und `ollama_remove`; Fehler- und Endpunkttexte entfernen Userinfo, geheime Query-Parameter und Steuerzeichen.

## Funktionsweise

![dsh-local-ai Workflow](docs/assets/dsh-local-ai-flow-v5-light.svg)

Beim Start werden `ollama` und `openai:<name>` bei `ctx.llm` registriert und der `route`-Listener eingehängt. Jede Anfrage nutzt die erste passende Regel in einer begrenzten Warteschlange; Fehler vor dem ersten Delta fallen auf die Cloud zurück (außer `IMAGE_OFFLOAD_REQUIRED`).

## Befehle, Tools und Oberfläche

| Oberfläche | Typ | Zweck |
|---|---|---|
| `/ollama` | Command | Best-effort-Überblick über Ollama-API, laufende und installierte Modelle |
| `ollama_list` | Tool | Installierte Ollama-Modelle, Speicherbedarf und Laufstatus auflisten |
| `ollama_show` | Tool | Parameterzahl, Quantisierung und Kontextfenster eines Modells anzeigen |
| `ollama_pull` | Tool | Neues Ollama-Modell laden (standardmäßig durch `modelChangeApproval` geschützt) |
| `ollama_remove` | Tool | Lokales Ollama-Modell entfernen (standardmäßig durch `modelChangeApproval` geschützt) |
| `ollama_health` | Tool | Ollama-HTTP-API, Version und lokalen Prozessstatus prüfen |
| `ollama` / `openai:<name>` | LlmAdapter | Direkt oder per Regel wählbare lokale First-Class-Provider |

## Konfiguration

Die 11 wichtigsten Schlüssel; alle 30 Parameter sind in [docs/configuration.md](docs/configuration.md) dokumentiert.

| Schlüssel | Standard | Bedeutung |
|---|---|---|
| `baseURL` | `127.0.0.1:11434` (HTTP) | Basisadresse des Ollama-HTTP-Servers |
| `requestTimeoutMs` | `30000` | Timeout (ms) für reguläre Inferenz- und API-Aufrufe |
| `compactionTimeoutMs` | `1800000` | Timeout (ms) für `compaction`-Anfragen |
| `maxConcurrentRequests` | `2` | Maximale gleichzeitige Anfragen an lokale Backends |
| `queueTimeoutMs` | `30000` | Warte-Timeout (ms) bei voller Warteschlange |
| `defaultContextWindow` | `8192` | Standard-Kontextfenster, falls vom Modell nicht gemeldet |
| `maxTokens` | `4096` | Globale Standard-Obergrenze für Ausgabetokens |
| `vision` | `true` | Bildanhänge an Vision-fähige lokale Modelle weiterleiten |
| `models` | `[]` | Explizite Ollama-Modellzuordnungen und Überschreibungen |
| `backends` | `[]` | OpenAI-kompatible lokale Backends als `openai:<name>` |
| `route` | `[]` | Lokale Routing-Regeln in Auswertungsreihenfolge (erster Treffer gewinnt) |

## Sicherheitsgrenzen, Berechtigungen und Einschränkungen

- **Deklarierte Berechtigungen**: `network:outbound`, `native-code:none`. Anfragen gehen ausschließlich an `baseURL` und `backends[].baseURL`; keine Dateisystemzugriffe, keine Persistenz, keine gespeicherten Zugangsdaten.
- **Fail-Closed-Freigabe**: `modelChangeApproval` ist standardmäßig `true` für `ollama_pull` und `ollama_remove`.
- **Fallback-Grenzen**: Cloud-Fallback greift nur vor dem ersten Token. `IMAGE_OFFLOAD_REQUIRED` wird direkt geworfen, damit private Bilder nicht ungefragt in die Cloud gelangen.
- **Unaufdringlicher Standard**: Mit `route: []` wird nichts ohne Regel oder explizite Provider-Wahl lokal umgeleitet.

## Kompatibilität

| Dimension | Anforderung |
|---|---|
| DeepSeek Harness | `>=0.3.0-rc.4 <0.4.0-0 \|\| >=0.4.0-rc.1 <0.5.0-0` |
| Node.js | `^24.22.3 \|\| >=26.13.1` |
| Peer-Abhängigkeiten | `@deepseek-ai/dsh-attachment`, `@deepseek-ai/dsh-commands`, `@deepseek-ai/dsh-llm`, `@deepseek-ai/dsh-subprocess`, `@deepseek-ai/dsh-timeout`, `@deepseek-ai/dsh-tools` |
| Lebenszyklus | Transaktionale Profile-Bundle-Installation, aktiv nach Neustart, `dispose` unterstützt |

## Erweiterungen und fortgeschrittene Nutzung

- **LM Studio, vLLM und llama.cpp**: Beliebige `/v1`-Endpunkte über `backends` als `openai:<name>` anbinden.
- **Compaction lokal auslagern**: `route: [{ model: "llama3.2", purpose: "compaction" }]` mit `compactionTimeoutMs` nutzen.
- **Datenschutz-Routing per Schlüsselwort**: Sensible Anfragen mit `keywords: ["confidential", "offline"]` lokal halten.

## FAQ

### Bringt ein gestoppter Ollama-Dienst meine Sitzung zum Absturz?

Nein. Fehler vor dem ersten Token fallen per `next()` auf die Cloud zurück, und `/ollama` läuft best-effort (Ausnahme: `IMAGE_OFFLOAD_REQUIRED`).

### Wohin gehen die Anfragen und speichert das Plugin Daten?

Nur an `baseURL` und `backends[].baseURL`. Keine Dateien, kein Speicher, keine Zugangsdaten.

### Werden Anfragen standardmäßig still lokal umgeleitet?

Nein. `route` ist standardmäßig leer; lokales Routing erfolgt nur bei Regel-Treffer oder expliziter Provider-Auswahl.

## Ökosystem und Interoperabilität

- Reines Host-Service-Plugin ohne UI-Slots oder `webServer`-Routen; alle Tools tragen das Präfix `ollama_`.
- Lässt sich ideal mit **dsh-mask** kombinieren, um Schwärzung und schlüsselwortbasiertes lokales Routing zu verbinden.
- Vollständige Plugin-Familie siehe [docs/family.md](docs/family.md).

## Entwicklung und Lizenz

```sh
pnpm run check
pnpm run verify:readme-sync
```

Lizenz: [Apache-2.0](LICENSE).
