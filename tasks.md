# MVP Task Plan

## Phase 1: Project Scaffold
1. **Create `package.json`**  
   Start: Repository root has no Node project metadata.  
   End: `package.json` exists with project name, `start` script (`apify run`), and `test` script (`jest`). Verification: `cat package.json` shows the scripts.

2. **Install base dependencies**  
   Start: `package.json` lists dependencies but `node_modules/` is absent.  
   End: `npm install apify axios dotenv jest nock` completes without errors. Verification: `npm ls apify` succeeds.

3. **Add `apify.json` actor manifest**  
   Start: No Apify actor configuration.  
   End: `apify.json` declares actor name, build command, and references `schemas/inputSchema.json`. Verification: `apify validate` passes.

4. **Create `.env.example`**  
   Start: No documented environment variables.  
   End: `.env.example` lists `APIFY_TOKEN` placeholder and comments for optional webhook URL. Verification: File contents reviewed via `cat`.

5. **Configure Jest**  
   Start: Testing framework not wired.  
   End: `jest.config.js` exists and `package.json` `test` script runs Jest in Node environment. Verification: `npm test` exits with status 0 (no tests found).

## Phase 2: Configuration & Schema
6. **Implement `config/roles.js`**  
   Start: File absent.  
   End: `config/roles.js` exports canonical role map per `architecture.md`. Verification: `node -e "console.log(require('./config/roles'))"` prints expected keys.

7. **Define `schemas/inputSchema.json`**  
   Start: Schema placeholder missing.  
   End: JSON schema enforces required fields (`companyName`, `targetRoles`) and default-able options. Verification: `node scripts/validateInput.js` (simple script) validates `test/fixtures/sampleInput.json` without errors.

8. **Add `test/fixtures/sampleInput.json`**  
   Start: No sample input for local runs.  
   End: Fixture matches schema and targets at least one canonical role. Verification: `apify run -p test/fixtures/sampleInput.json` loads input successfully (expects later tasks for full run).

## Phase 3: Utility Modules
9. **Implement `src/logger.js`**  
   Start: No shared logging helper.  
   End: Module exports `info`, `warn`, `error` wrappers tagging `actorRunId`. Verification: `node -e "const log=require('./src/logger'); log.info('test');"` logs with expected format.

10. **Implement `src/requestBuilder.js`**  
    Start: Payload translation missing.  
    End: Function builds payload for `microworlds~leads-generator` using role synonyms and limits. Verification: Unit test stub prints expected payload when run with sample input.

11. **Implement `src/apifyClient.js`**  
    Start: No REST integration.  
    End: Module exports `runExternalActor(payload)` using `axios` to call `run-sync-get-dataset-items`. Verification: Jest test with `nock` confirms correct endpoint and headers.

12. **Implement `src/leadFilter.js`**  
    Start: No filtering layer.  
    End: Function filters dataset items by canonical roles, dedupes, and applies schema defaults. Verification: Jest unit test covers inclusion/exclusion cases.

13. **Implement `src/outputWriter.js`**  
    Start: No dataset persistence.  
    End: Module pushes filtered leads via `Apify.pushData` and optionally writes CSV using `Apify.setValue`. Verification: Jest test mocks `Apify.pushData` and asserts calls.

## Phase 4: Orchestration
14. **Wire `src/main.js`**  
    Start: Entry point absent.  
    End: `Apify.main` orchestrates validation, payload build, external run, filtering, output writing, and optional webhook notification. Verification: `node src/main.js` with mocked environment (using `jest` integration test) completes without uncaught exceptions.

15. **Implement webhook notification helper**  
    Start: No webhook support.  
    End: Helper in `main.js` (or separate module) posts summary via `axios` when `webhookUrl` present. Verification: Jest test with `nock` asserts payload structure and conditional execution.

## Phase 5: Testing & QA
16. **Write `requestBuilder` unit tests**  
    Start: No tests.  
    End: `test/requestBuilder.test.js` covers payload composition and role synonym expansion. Verification: `npm test -- requestBuilder` passes.

17. **Write `leadFilter` unit tests**  
    Start: No tests.  
    End: `test/leadFilter.test.js` validates deduplication, canonical role tagging, and schema compliance. Verification: `npm test -- leadFilter` passes.

18. **Write `main` integration test**  
    Start: Only unit tests exist.  
    End: `test/main.test.js` mocks Apify storage and HTTP layer to assert end-to-end flow. Verification: `npm test -- main` passes.

19. **Smoke-test actor locally**  
    Start: Code implemented but unverified in runtime.  
    End: `apify run -p test/fixtures/sampleInput.json` completes, dataset contains filtered leads (mocked or real). Verification: Inspect dataset items via `apify datasets get-data`.

20. **Document run instructions**  
    Start: README lacks usage guidance.  
    End: `README.md` updated with setup, environment, test, and run commands referencing MVP flow. Verification: Manual review ensures instructions mirror actual commands.
