# dsh-local-ai

**Intégrez Ollama à DeepSeek Harness pour faire des modèles locaux un fournisseur routable de premier plan — routage local par règles et bascule automatique vers le cloud en cas d'échec.**

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · **Français** · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` (compatible mode PTC `0.4.1-alpha.1`) · Node `^24.22.3 || >=26.13.1` · Apache-2.0 · Plugin communautaire, non affilié à DeepSeek
<!-- /automd:compat -->

![Carte réelle de résultat d'outil dsh-local-ai](docs/assets/dsh-local-ai-tool-card-2026-12-13.png)

## Présentation

`dsh-local-ai` est un plugin hôte sans interface graphique qui enregistre Ollama et tout serveur local compatible OpenAI (LM Studio, vLLM, llama.cpp) comme fournisseurs de premier plan via `ctx.llm.registerAdapter`. Il inclut cinq outils de gestion de modèles, la commande `/ollama` et un routage par règles selon l'usage ou les mots-clés.

Si le serveur local est indisponible ou expire avant le premier token, la requête bascule automatiquement vers le cloud sans interrompre la session.

## Démarrage rapide

### 1. Installation

```sh
dsh plugin --profile <name> add dsh-local-ai
```

### 2. Configurer les backends locaux et règles de routage (optionnel)

Par défaut, le plugin cible la boucle locale `127.0.0.1:11434` (HTTP) et ne détourne aucune requête (`route: []`). Ajoutez `baseURL`, `backends` et `route` dans le patch de profil pour activer le routage local ou des serveurs compatibles OpenAI.

### 3. Vérifier l'état des modèles locaux

Après redémarrage du profil, exécutez `/ollama` ou demandez à l'agent d'appeler `ollama_list` et `ollama_health`.

## Capacités principales

- **Fournisseurs `LlmAdapter` locaux de premier plan** : enregistre `ollama` et chaque backend `openai:<name>` via `ctx.llm.registerAdapter`.
- **Routage par règles avec bascule automatique** : correspondance sur `purpose` (`compaction` / `session-title`), `keywords` insensibles à la casse ou `always`, avec repli `next()` avant le premier token.
- **Cinq outils de gestion** : `ollama_list`, `ollama_show`, `ollama_pull`, `ollama_remove` et `ollama_health`.
- **Commande d'état `/ollama`** : vue synthétique best-effort de l'API, des modèles actifs et de l'inventaire sans lever d'exception si le démon est arrêté.
- **Gouvernance de concurrence et délais** : sépare `requestTimeoutMs` et `compactionTimeoutMs`, et limite la charge GPU via `maxConcurrentRequests` et `queueTimeoutMs`.
- **Approbation fail-closed et expurgation** : `modelChangeApproval: true` protège `ollama_pull` et `ollama_remove` ; les erreurs et URLs suppriment userinfo, paramètres secrets et caractères de contrôle.

## Fonctionnement

![Flux dsh-local-ai](docs/assets/dsh-local-ai-flow-v5-light.svg)

Au démarrage, le plugin enregistre les adaptateurs `ollama` et `openai:<name>` auprès de `ctx.llm` et attache l'écouteur de routage `route`. La première règle correspondante s'applique dans une file bornée, avec repli cloud avant le premier delta (sauf `IMAGE_OFFLOAD_REQUIRED`).

## Commandes, outils et interface

| Surface | Type | Rôle |
|---|---|---|
| `/ollama` | Command | Vue best-effort de la santé Ollama, des modèles actifs et installés |
| `ollama_list` | Tool | Liste les modèles Ollama installés, leur taille et leur état |
| `ollama_show` | Tool | Affiche paramètres, quantification et fenêtre de contexte d'un modèle |
| `ollama_pull` | Tool | Télécharge un modèle Ollama (protégé par `modelChangeApproval`) |
| `ollama_remove` | Tool | Supprime un modèle local (protégé par `modelChangeApproval`) |
| `ollama_health` | Tool | Vérifie l'API HTTP Ollama, la version et l'état du processus local |
| `ollama` / `openai:<name>` | LlmAdapter | Fournisseurs locaux sélectionnables par l'utilisateur ou les règles |

## Configuration

Les 11 clés principales figurent ci-dessous ; les 30 clés complètes sont détaillées dans [docs/configuration.md](docs/configuration.md).

| Clé | Défaut | Description |
|---|---|---|
| `baseURL` | `127.0.0.1:11434` (HTTP) | Adresse du serveur HTTP Ollama |
| `requestTimeoutMs` | `30000` | Délai maximal (ms) des appels d'inférence et d'API standard |
| `compactionTimeoutMs` | `1800000` | Délai maximal (ms) des requêtes de `compaction` |
| `maxConcurrentRequests` | `2` | Nombre maximal de requêtes simultanées vers les backends locaux |
| `queueTimeoutMs` | `30000` | Délai d'attente (ms) lorsque la file est pleine |
| `defaultContextWindow` | `8192` | Fenêtre de contexte par défaut si non déclarée par le modèle |
| `maxTokens` | `4096` | Limite globale par défaut des tokens en sortie |
| `vision` | `true` | Transmettre les pièces jointes image aux modèles locaux multimodaux |
| `models` | `[]` | Déclarations et surcharges explicites de modèles Ollama |
| `backends` | `[]` | Backends locaux compatibles OpenAI enregistrés en `openai:<name>` |
| `route` | `[]` | Règles de routage local évaluées dans l'ordre (première correspondance) |

## Limites de sécurité, permissions et restrictions

- **Permissions déclarées** : `network:outbound`, `native-code:none`. Requêtes uniquement vers `baseURL` et `backends[].baseURL` ; aucun accès fichier, aucun stockage persistant, aucun identifiant enregistré.
- **Approbation fail-closed** : `modelChangeApproval` vaut `true` par défaut pour `ollama_pull` et `ollama_remove`.
- **Limites du repli** : repli automatique uniquement avant le premier token. `IMAGE_OFFLOAD_REQUIRED` est propagé directement afin d'éviter l'envoi non voulu d'images privées vers le cloud.
- **Défaut non intrusif** : avec `route: []`, aucun trafic n'est redirigé sans règle ou sélection explicite.

## Compatibilité

| Dimension | Exigence |
|---|---|
| DeepSeek Harness | `>=0.3.0-rc.4 <0.4.0-0 \|\| >=0.4.0-rc.1 <0.5.0-0` |
| Node.js | `^24.22.3 \|\| >=26.13.1` |
| Dépendances peer | `@deepseek-ai/dsh-attachment`, `@deepseek-ai/dsh-commands`, `@deepseek-ai/dsh-llm`, `@deepseek-ai/dsh-subprocess`, `@deepseek-ai/dsh-timeout`, `@deepseek-ai/dsh-tools` |
| Cycle de vie | Installation profile-bundle transactionnelle, activation au redémarrage, support `dispose` |

## Extensions et usage avancé

- **LM Studio, vLLM et llama.cpp** : ajoutez un endpoint `/v1` dans `backends` pour exposer `openai:<name>`.
- **Décharger la compaction en local** : utilisez `route: [{ model: "llama3.2", purpose: "compaction" }]` avec `compactionTimeoutMs`.
- **Routage confidentialité par mots-clés** : associez `keywords: ["confidential", "offline"]` pour garder les tours sensibles sur votre machine.

## FAQ

### Un démon Ollama arrêté fait-il planter la session ?

Non. Les échecs avant le premier token basculent vers le cloud via `next()`, et `/ollama` s'exécute en best-effort (sauf `IMAGE_OFFLOAD_REQUIRED`).

### Où partent les requêtes et le plugin stocke-t-il mes données ?

Uniquement vers `baseURL` et `backends[].baseURL`. Aucun fichier lu, aucun stockage, aucun secret persisté.

### Les requêtes sont-elles redirigées en local par défaut ?

Non. `route` est vide par défaut ; le routage local exige une règle ou un choix explicite de fournisseur.

## Écosystème et interopérabilité

- Plugin de service hôte pur sans slot UI ni route `webServer` ; tous les outils utilisent le préfixe `ollama_`.
- Se combine naturellement avec **dsh-mask** pour associer masquage et routage local par mots-clés.
- Catalogue complet des plugins PerryLink DSH : [docs/family.md](docs/family.md).

## Développement et licence

```sh
pnpm run check
pnpm run verify:readme-sync
```

Licence : [Apache-2.0](LICENSE).
