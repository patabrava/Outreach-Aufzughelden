# Apify Lead Scraper

Node.js utility that delegates to the hosted `microworlds~leads-generator` actor via the Apify API, filters the returned leads by canonical German executive/technical roles, and writes aggregated results.

## Project Structure

```
apify-lead-scraper/
├── package.json
├── config/
│   └── roles.js
├── src/
│   ├── apifyClient.js
│   ├── requestBuilder.js
│   ├── leadFilter.js
│   ├── webhookNotifier.js
│   └── logger.js
└── test/
    ├── requestBuilder.test.js
    ├── leadFilter.test.js
    └── apifyClient.test.js
```

## Prerequisites

* Node.js 18+
* npm 9+
* Apify API token with access to `microworlds~leads-generator`

## Setup

```bash
npm install
cp .env.example .env
# Edit .env and set APIFY_TOKEN
```

## Running Tests

All tests run under ESM mode:

```bash
npm test
```

To target a specific suite:

```bash
npm test -- requestBuilder
npm test -- leadFilter
npm test -- apifyClient
```

## Configuration

* `config/roles.js` lists canonical roles and synonyms used during filtering.
* `src/requestBuilder.js` maps normalized inputs to the external actor payload documented in the OpenAPI definition.

### Batch from Excel

Run the leads workflow for every company listed in `Spannende Firmen Berlin (1).xlsx`:

```bash
npm start
# or
npm run batch
```

Pass a custom worksheet path if needed:

```bash
npm run batch -- path/to/companies.xlsx
```

The script writes aggregated results to `batch-output-<timestamp>.json` in the project root.
