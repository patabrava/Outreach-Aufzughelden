# Apify Lead Scraper Architecture

## Context and Goals

- **Objective:** Build an Apify Actor that accepts a company name (and optional metadata) as input and returns enriched lead data for the target company.
- **Target Personas:**
  - `GF`, `Vorstand`
  - `Technischer Leiter`, `Technischer Objektleiter`, `Technischer Property Manager`
  - `Immobilienverwalter`, `Technical Property Manager`
- **Success Criteria:** Structured, deduplicated lead entries with contact details, role classification, and sourcing metadata stored in Apify Dataset for downstream consumption.

## Technology Stack and Runtime Environment

- **Platform:** [Apify Actor runtime](https://docs.apify.com/platform/actors/running) on Node.js 18+.
- **Primary Libraries:**
  - `apify` SDK for Actor lifecycle, storage access, request queues, proxies, and logging.
  - `axios` or `node-fetch` for HTTP requests to third-party services (LinkedIn, corporate sites, enrichment APIs).
  - `cheerio` for HTML parsing when scraping public pages.
  - `p-limit` or custom rate limiter for concurrent external requests.
- **Configuration:** Managed via `INPUT` schema, environment variables, and Apify key-value store records.

## High-Level Data Flow

1. **Script Boot:** `src/main.js` starts via `Apify.main`, validates raw `INPUT` against `schemas/inputSchema.json`, and loads defaults from `config/roles.js`.
2. **Input Normalization:** `normalizeInput` (within `main.js`) trims strings, expands missing roles with canonical defaults, and prepares request metadata.
3. **Request Assembly:** `requestBuilder.js` converts normalized input into the payload expected by the external Apify Actor (`microworlds~leads-generator`).
4. **Actor Invocation:** `apifyClient.js` runs the external Actor using the REST `run-sync-get-dataset-items` endpoint, handling retries and timeout windows.
5. **Lead Filtering:** The returned dataset is filtered in-memory by `leadFilter.js` to keep only the targeted German executive and technical roles.
6. **Formatting & Output:** `outputWriter.js` persists filtered leads to the Actor dataset (for pipeline consumption) and exports optional summaries or CSV for local debugging.
7. **Run Summary:** Logging and metrics are flushed, and optional webhook notifications are triggered if `webhookUrl` is provided.

## Directory and File Structure

```
/apify-lead-scraper/
├── apify.json
├── package.json
├── README.md
├── config/
│   └── roles.js
├── schemas/
│   └── inputSchema.json
├── src/
│   ├── main.js
│   ├── apifyClient.js
│   ├── requestBuilder.js
│   ├── leadFilter.js
│   ├── outputWriter.js
│   └── logger.js
├── test/
│   └── main.test.js
└── .env.example
```

### Explanation of Key Areas

- **`apify.json`:** Declares Actor metadata, default build, and input schema wiring.
- **`config/`:** Holds the canonical role list and simple feature flags consumed by the script. Only the `roles.js` map is required for expansion and filtering logic.
- **`schemas/`:** Minimal JSON Schema used to validate incoming actor input, ensuring the script always receives required fields.
- **`src/main.js`:** Single entry point invoked by Apify. Handles input validation, orchestrates API calls, and coordinates filtering/output.
- **`src/apifyClient.js`:** Thin REST client that calls the external Apify Actor endpoints (`run-sync` or `run-sync-get-dataset-items`) with retry logic.
- **`src/requestBuilder.js`:** Translates normalized input into the payload expected by the external leads generator actor, including job title filters and limits.
- **`src/leadFilter.js`:** Applies canonical role filters, deduplicates records, and enriches them with run metadata.
- **`src/outputWriter.js`:** Persists filtered leads back into the current Actor dataset, and optionally writes summary artifacts (CSV/JSON) for debugging.
- **`src/logger.js`:** Configures structured logging that all modules share.
- **`test/`:** Contains a lightweight Jest test (`main.test.js`) that mocks the Apify API to validate end-to-end orchestration logic.
- **`.env.example`:** Documents optional environment variables (API tokens for enrichment, webhooks, concurrency overrides).

## Component Responsibilities and Interactions

### `main.js`
- Validates and normalizes input, stitches together helper modules, and manages the control flow for invoking the external leads Actor.
- Captures errors to ensure the Apify run fails fast with informative logs.

### `apifyClient.js`
- Handles authenticated HTTP calls to the Apify API using the stored token.
- Supports synchronous executions to retrieve dataset items in a single round trip.

### `requestBuilder.js`
- Maps the internal config (company name, target roles, limits) into the exact payload schema required by `microworlds~leads-generator`.
- Injects German role synonyms sourced from `config/roles.js`.

### `leadFilter.js`
- Filters the dataset response to roles of interest, deduplicating by `(companyName, fullName, canonicalRole)`.
- Adds a `matchedRole` field to indicate which canonical role triggered inclusion.

### `outputWriter.js`
- Writes filtered leads into the Actor dataset via `Apify.pushData`.
- Produces optional CSV/JSON artifacts (controlled by `INPUT.output` flags) for immediate download from the run.

### `logger.js`
- Provides consistent logging helpers (`info`, `warn`, `error`) for the small set of modules.

## State Management Strategy

| State Type | Storage Layer | Owner | Description |
|------------|---------------|-------|-------------|
| **Run Configuration** | Actor `INPUT` (validated by `schemas/inputSchema.json`) | `main.js` | Defines company name, role filters, optional webhook, and export options. |
| **Role Definitions** | In-memory map from `config/roles.js` | `requestBuilder` | Used to expand job title permutations for the external Actor payload. |
| **API Session State** | In-memory | `apifyClient` | Tracks request metadata (run IDs, retry counters) during a single execution. |
| **Lead Results** | Apify Actor dataset response (in-memory array) | `leadFilter` | Temporary snapshot of leads returned by the `run-sync-get-dataset-items` call. |
| **Filtered Output** | Current Actor Dataset (`Apify.pushData`) | `outputWriter` | Final list of leads scoped to requested roles and company. |
| **Diagnostics & Summary** | Logs + optional webhook payload | `main.js` | Contains counts, filtered roles, and API timing for observability. |
| **Secrets** | Apify Secrets store / env vars | `apifyClient` | Stores API token for authenticating external Actor runs. |

- **Mutation Rules:**
  - Services never mutate state directly; they call storage adapters through well-defined interfaces.
## Service Interaction Overview

```
┌────────┐      ┌──────────────────┐      ┌───────────────────┐
│ INPUT  │ ───▶ │ main.js          │ ───▶ │ requestBuilder.js │
└────────┘      └────────┬─────────┘      └────────┬──────────┘
                         │ payload                          │
                         ▼                                  ▼
                ┌──────────────────┐             ┌──────────────────┐
                │ apifyClient.js   │────────────▶│ External Actor   │
                └────────┬─────────┘             │ (run-sync API)   │
                         │ dataset items         └────────┬──────────┘
                         ▼                                  │ raw leads
                ┌──────────────────┐                        ▼
                │ leadFilter.js    │──────────────────────▶┌──────────────────┐
                └────────┬─────────┘ filtered leads        │ outputWriter.js │
                         │                                  └────────┬────────┘
                         ▼                                           │ persist
                    ┌───────────────┐                                ▼
                    │ Dataset / CSV │◀───────────────────────────────┘
                    └───────────────┘
```

## Observability, Error Handling, and Retries

- **Structured Logging:** All modules share `logger.js`, tagging entries with `runId` and API latency.
- **Metrics:** `main.js` derives simple counts (total leads returned, leads after filtering, API duration) and surfaces them in logs/webhook payloads.
- **Retry Policies:** HTTP calls inside `apifyClient.js` use exponential backoff with a configurable max attempt count. Dataset parsing failures trigger warnings but do not crash the run unless no leads remain.
- **Alerts:** If `webhookUrl` is configured, the script posts a compact payload summarizing counts, filter criteria, and any warnings.

## Security and Compliance

- API tokens stored in Apify Secrets; `secrets.js` injects them into services.
- Request queue metadata avoids storing PII unless required; lead PII persists only in dataset with purpose limitation.
- Configurable compliance guard (GDPR note) to exclude specific roles or countries if mandated.

## Extensibility Roadmap

- **Additional Sources:** Add new clients under `services/search/` with minimal changes elsewhere thanks to strategy + parser abstractions.
- **Machine Learning Role Classification:** Plug-in optional classifier in `leadFactory` for ambiguous titles.
- **CRM Integration:** Extend `notifications/` to push leads directly into CRM via API post-run.
- **Caching:** Introduce `externalCache` adapter (Redis or Apify dataset) for reusing enrichment results across runs.

## Operational Considerations

- **Local Development:** Use `apify run` with mock inputs from `test/fixtures/`.
- **Deployment:** Commit to Git, push to Apify via CLI or UI. `apify.json` ensures correct build command and storages.
- **Versioning:** Tag releases; maintain change log in `README.md` and mirror schema version in `leadSchema.json`.

## Input Schema Definition (`schemas/inputSchema.json`)

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `companyName` | `string` | ✅ | Primary company identifier. Used to seed search strategies and dedupe keys. |
| `targetRoles` | `array<string>` | ✅ | Explicit list of German/English role labels to prioritize. Defaults to canonical list defined in `config/roles.js`. |
| `roleExpansion` | `boolean` | ❌ (default `true`) | Enables automatic synonym expansion and seniority inference. |
| `locations` | `array<string>` | ❌ | Optional filters for HQ or branch locations (e.g., `"Germany"`, `"Berlin"`). |
| `includeDomains` | `array<string>` | ❌ | Preferred company domains for enrichment heuristics. |
| `maxLeads` | `number` | ❌ (default `500`) | Hard cap for leads persisted to dataset per run. |
| `webhookUrl` | `string` | ❌ | If provided, `webhookNotifier` posts run summaries to this endpoint. |
| `enrichment` | `object` | ❌ | Fine-grained toggles, e.g., `{ verifyEmails: true, phoneLookup: false }`. |
| `runtime` | `object` | ❌ | Overrides for concurrency, proxy groups, or request throttling. |

### Input Validation Flow

1. `main.js` loads `INPUT` and validates it against `schemas/inputSchema.json` via Apify's built-in `Apify.utils.validateInput`. 
2. The script trims strings, lowercases role labels, and backfills defaults (roles, limits) inline within `main.js`.
3. The normalized payload is passed directly to `requestBuilder.js` without creating additional global state.

## Output Schema & Data Contract (`schemas/leadSchema.json`)

| Field | Type | Description |
|-------|------|-------------|
| `leadId` | `string` | Deterministic identifier (`companyName + normalizedName + role`). |
| `firstName` / `lastName` | `string` | Parsed from profile sources; retains original casing. |
| `fullName` | `string` | Convenience field for downstream exports. |
| `jobTitle` | `string` | Latest known title; accompanies `titleConfidence` score. |
| `roleCanonical` | `string` | Canonical role label from `config/roles.js` (e.g., `GF`, `Technischer Leiter`). |
| `emails` | `array<object>` | Each entry contains `{ value, type, confidence, source }`. |
| `phones` | `array<object>` | Structured as `{ value, formatted, type, source }`. |
| `linkedinUrl` / `companyLinkedinUrl` | `string` | Social profiles discovered. |
| `company` | `object` | `{ name, domain, website, headquarters, employeeRange }`. |
| `source` | `object` | `{ url, sourceType, retrievedAt }` metadata for traceability. |
| `enrichmentTrace` | `array<string>` | Steps executed by `leadEnrichmentService` (e.g., `emailPatternGenerated`, `emailVerified`). |
| `runId` | `string` | Actor run identifier for lineage. |

Schema enforcement occurs prior to persistence—`leadRepository` rejects non-conforming payloads to keep dataset consistency.
Filtered leads are validated against this schema inside `leadFilter.js` before being written out.

## Configuration & Role Taxonomy (`config/roles.js`)

```js
module.exports = {
  GF: {
    synonyms: ["Geschäftsführer", "Managing Director", "CEO"],
    departments: ["executive"],
    seniority: "c_suite",
    negativeKeywords: ["assistant", "stellvertretend"],
  },
  TechnischerLeiter: {
    synonyms: [
      "Technischer Leiter",
      "Technischer Objektleiter",
      "Technical Property Manager",
      "Immobilienverwalter"
    ],
    departments: ["operations", "engineering"],
    seniority: "director",
    negativeKeywords: ["junior", "student"],
  },
  // ...additional canonical roles
};
```

- Role synonyms are the single source of truth for the job title permutations injected into the external Actor payload.
- Changes to the list are versioned within Git and referenced directly by `requestBuilder.js` for deterministic behavior.

## Apify API Integration & Automation

- **Primary Invocation:** The Actor is triggered through Apify Console, schedule, or REST `POST https://api.apify.com/v2/acts/<user>~lead-scraper/runs?token=...`.
- **Synchronous Execution:** `apifyClient.js` prefers `run-sync-get-dataset-items` to immediately return dataset items for in-run filtering.
- **Run Metadata:** `main.js` reads `Apify.getEnv()` to capture `actorRunId` for logging and webhook payloads.
- **Automation Hooks:** Optional Apify webhooks can be configured to hit the Actor's default webhook handler; payloads are produced inline within `main.js`.
- **Operational Limits:** Timeout, memory, and concurrency are governed by Actor settings; no additional rate-limiting layer is required for this delegated approach.

## Workflow Pseudocode (`src/main.js`)

```javascript
Apify.main(async () => {
  const rawInput = await Apify.getInput();
  const input = validateAndNormalize(rawInput); // local helper in main.js

  const payload = buildMicroworldsPayload(input); // requestBuilder.js
  const { items, runId } = await runExternalActor(payload); // apifyClient.js

  const filtered = filterLeads(items, input); // leadFilter.js
  await writeOutput(filtered, { input, runId }); // outputWriter.js

  await maybeNotifyWebhook({ filtered, input, runId });
});
```

All helpers invoked above are imported from the lightweight modules in `src/`, keeping the Actor script concise and testable.

---

This architecture keeps the Actor lean while still delivering reliable Apify API orchestration to surface executive and technical leads for German-speaking markets.
