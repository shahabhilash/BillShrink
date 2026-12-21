# ARCHITECTURE.md

## Overview

BillShrink runs in **zero-database, ephemeral browser mode**:

- All pricing lives in the verified static registry (`src/data/models.ts`).
- All token, cost, and savings calculations run deterministically in pure TypeScript (`src/lib/engine/`).
- Plain-English intake (`src/lib/intake/ruleParser.ts`) and OpenAI/Anthropic CSV import (`src/lib/csv/usage-csv.ts`) execute 100% client-side with zero uploads and zero LLM calls.
- Form drafts and the latest computed report live strictly in `window.sessionStorage` (`src/lib/storage/workload-storage.ts`) so everything vanishes when the browser tab closes.
- Shareable report links encode Zod-validated workload lines directly into the URL (`?d=<base64url>` via `src/lib/storage/share-url.ts`), recomputing the exact report deterministically on load.

## System Diagram

```mermaid
flowchart TD
  U["Browser Tab (No DB, No Secrets)"] --> LP["Landing Page (/)"]
  LP -->|"One-click demo or CTA"| CALC["Calculator (/calculate)"]

  CALC -->|"Plain English"| RULES["Rule Parser (src/lib/intake/ruleParser.ts)"]
  CALC -->|"Upload .csv"| CSV["CSV Importer (src/lib/csv/usage-csv.ts)"]
  RULES -->|"Editable review + inferred badges"| FORM["Manual Form (react-hook-form + zod)"]
  CSV -->|"Aggregated lines"| FORM

  FORM <-->|"Tab-only persistence"| SS[("sessionStorage (clears on tab close)")]
  FORM -->|"Calculate"| ENG["Deterministic Engine (src/lib/engine)"]
  ENG -->|"Report JSON"| RES["Results View (/calculate/results)"]
  RES <-->|"Stateless share link ?d=..."| URL["URL Query Param (Zod-validated)"]
  RES -->|"Lazy-loaded"| CHART["Recharts Bar Chart + Data Table"]
```

## Why Zero-DB Ephemeral Mode

- **Zero storage liability**: no emails, prompts, API bills, or user data ever hit a server.
- **Zero infrastructure cost / zero secrets**: deployable immediately with zero databases, API keys, rate-limit tables, or spend caps to maintain.
- **Deterministic & auditable**: same input always produces the exact same output, locally or via a shared `?d=` link.
