# ARCHITECTURE

## System
```mermaid
flowchart LR
  U[Browser<br/>React app] -- "POST /api/plan (JSON)" --> R[Next.js route handler<br/>Node runtime on Cloud Run]
  R -- "NDJSON event stream" --> U
  U <--> LS[(localStorage<br/>plans, edits, ticks)]
  U <--> SL[Share link<br/>plan in the # fragment]
  R --> V0[Input validation<br/>Zod + date rules + rate limit]
  V0 --> O[Orchestrator<br/>lib/orchestrator.ts]
  O <--> L[LLM layer<br/>lib/llm.ts]
  L <-- "JSON-schema constrained" --> G[(Gemini API<br/>gemini-3.5-flash-lite<br/>fallback 3.1-flash-lite)]
  L <-. "retryable failure only" .-> GQ[(Groq<br/>gpt-oss-120b backup)]
  O <--> D[Deterministic validators<br/>lib/validators, 35 rule codes]
  O <--> S[Sourcing<br/>lib/catalog + lib/live]
  S <--> CAT[(data/catalog<br/>101 vendors, 38 products)]
  S <-. "optional live lookup" .-> T[(Tavily search +<br/>gpt-oss-20b scout)]
```

- **One endpoint.** `POST /api/plan` streams `application/x-ndjson`, one `OrchestrationEvent` per line, and ends with a `result` or `error` event.
- **No database, no auth.** Plans, the organiser's edits and checklist ticks live in the browser's `localStorage`; sharing puts them in a link.
- **API keys are server-side only.** `GEMINI_API_KEY`, `GROQ_API_KEY` and `TAVILY_API_KEY` are read from `process.env` inside server modules imported only by the route.

## Agent workflow (as implemented)
```mermaid
flowchart TD
  A[Validated input] --> M[Mastermind<br/>TaskPlan: 5–8 tasks + dependsOn]
  M --> GV{Task graph valid?<br/>ids, deps, cycles}
  GV -- no --> M2[Mastermind re-plan once<br/>then drop bad edges in code] --> W
  GV -- yes --> SRC[Sourcing in code<br/>city vendors, products, starter hamper<br/>+ optional live lookup]
  SRC --> W[Workhorse<br/>full EventPlan, every item tagged with taskId<br/>may cite catalog ids]
  W --> RP[Code recomputes every cited amount<br/>from the catalog]
  RP --> C[Code validators<br/>35 rule codes]
  C --> DA[Devil's Advocate<br/>review + code findings as facts]
  DA --> LED[Issue ledger<br/>new / still open / resolved]
  LED --> Q{Open critical/major?}
  Q -- no --> F[Final status computed in code]
  Q -- "yes & rounds < 2" --> AFF[affectedTasks = flagged + transitive dependents]
  AFF --> WR[Workhorse revise<br/>only affected tasks, locked totals given]
  WR --> MG[mergeRevision in code<br/>keep untouched tasks, renumber ids]
  MG --> RP
  Q -- "yes & rounds = 2" --> F
```

**Final status rules** (`lib/orchestrator.ts`):
| Status | Condition |
|---|---|
| Validated | No open critical/major issues, no minor notes, no accepted trade-offs |
| Feasible with compromises | No open critical/major issues, but minor notes or trade-offs recorded by the critic |
| Unresolved constraints | Any critical/major issue (from code or AI) still open after 2 revision rounds, or after the 200 s time budget |

**Call budget:** 1 Mastermind + 1 Workhorse + at most 3 Critic + at most 2 Revise = **at most 7 calls**, plus at most one repair call per malformed response, plus one scout call when the live lookup runs. Real runs took 24–90 s (see TEST_CASES.md).

**Where a finding is filed matters.** The loop rewrites only the tasks named on blocking issues (plus their dependents). So a rule files its finding under the task that can actually fix it: `CATERING_DOUBLE_COUNTED` goes to the catering line's task, because filing it under the venue task left the catering line locked through both rounds in a real run.

## Event stream contract
```ts
type OrchestrationEvent =
  | { type: "stage"; stage: "plan"|"source"|"execute"|"check"|"review"|"revise"|"final"; agent; message; round? }
  | { type: "tasks"; tasks: Task[]; summary }            // Mastermind's assignment
  | { type: "findings"; round; findings: ValidationFinding[] }   // code checks
  | { type: "review"; round; issues: CriticIssue[]; summary }    // Devil's Advocate
  | { type: "revision"; round; tasks: string[]; changes: string[] }
  | { type: "log"; agent; message; level? }
  | { type: "result"; result: PlanResult }
  | { type: "error"; message; retryable }
```
Every event is produced by an actual step in the orchestrator. The UI never synthesises progress.

## API
### `POST /api/plan`
Request body:
```json
{ "eventType": "College tech fest", "eventDate": "2027-01-23", "budget": 150000, "guests": 400,
  "currency": "INR", "location": "Pune", "durationDays": 1, "startTime": "09:00", "endTime": "18:00",
  "preferences": "Hackathon, two workshops" }
```
Only the first four fields are required. Bounds: budget is greater than 0 and at most 1e9; guests is an integer from 1 to 100,000; the date falls between today (IST) and 2 years out; days run from 1 to 7; end time is after start time; strings are capped (80, 120 and 400 characters).

| Status | Meaning |
|---|---|
| 200 | NDJSON stream (see above) |
| 400 | `{error, fields:[{field, message}]}`: invalid input |
| 413 | Body larger than 8 KB |
| 429 | Rate limit (6 plans per 10 min per IP per instance), `retry-after` header |
| 503 | More than 4 concurrent plans on this instance |
| 500 | Server misconfigured (no API key) |

## Failure handling
| Failure | Behaviour |
|---|---|
| Transient provider error (429/5xx/timeout) | Retry with backoff, then fall back to the second Gemini model (4 attempts total, 90 s timeout each), then, when `GROQ_API_KEY` is set and the request fits Groq's per-minute token limit, the `gpt-oss-120b` backup. The feed says which model answered |
| Live lookup fails or finds nothing verifiable | The plan uses the curated catalog; the reason is shown in the feed |
| Schema too complex for Gemini | Bounds/patterns are stripped from the schema *sent to Gemini*; Zod still enforces them |
| Malformed JSON / schema mismatch | One repair call that includes the invalid output and the exact Zod errors; a second failure ends in an `error` event |
| Invalid task graph | One re-plan, then deterministic removal of unknown/forward edges |
| Time budget (200 s) exceeded | No further revisions; remaining issues are reported as unresolved |
| Any failure | The UI shows the error and a retry button, and **never** shows a partial or unchecked plan |

## Files
| Path | Responsibility |
|---|---|
| `app/api/plan/route.ts` | Input validation, rate limiting, streaming |
| `lib/catalog/*` · `data/catalog/*` | Catalog schema and data, selectors, deterministic hamper builder |
| `lib/live/*` · `lib/prompts/scout.ts` | Tavily search, the scout model, and page verification for live vendors |
| `lib/validators/catalog.ts` · `catering.ts` | Listed-price rules · food paid twice |
| `lib/planEdits.ts` | What-if, vendor swaps and quotes, applied and re-checked by code in the browser |
| `lib/share.ts` · `lib/reminders.ts` · `lib/ics.ts` | Share links · WhatsApp reminder text · calendar export |
| `lib/orchestrator.ts` | State machine, issue ledger, dependency-aware revisions, final status |
| `lib/validators/index.ts` | Pure deterministic rules, task-graph validation, `affectedTasks` |
| `lib/llm.ts` | Gemini client, retries/fallback, schema conversion, parse + repair |
| `lib/prompts/*.ts` | Versioned system prompts and user templates |
| `lib/schemas.ts` | Zod schemas and shared types |
| `components/*` | Planner wizard, live agent feed, results tabs, event dashboard, site pages |
| `tests/*` | 147 tests in 17 files (see TEST_CASES.md) |

## Event Intelligence Profiles (added for Occasio)
- `lib/profiles.ts` is a registry of plain-data profiles (Indian wedding, wedding, personal, religious/cultural, corporate, educational, custom). Each holds planning requirements, contextual knowledge, checklist requirements, risks, guardrails, the optional input groups to show, and the extra validators to enable.
- The orchestrator resolves the profile (explicit `category` or a guess from the event type) and injects it into all three agents as `<event_profile>`.
- `lib/validators/profile.ts` adds the category rules: functions on their declared day and within their own budget, venue double-booking, vendor advances, hampers (count + covered by gift budget lines), prohibited items (dowry).
- Plan items carry `function` tags (schedule, budget) and `advance` (budget). `hampers[]` is a first-class plan section and is merged by task like the other sections.

## App structure
- `app/(site)`: marketing site (night theme) with a floating glass header, a WebGL hero, How it works, Built by, and the event dashboard page (`/dashboard`, saved plans with deep links into plan tabs).
- `app/(app)/plan`: the planner web app, with a sidebar shell, saved plans in localStorage (`lib/savedPlans.ts`) and User/Judge views (`lib/useMode.ts`).
- Results and charts are lazy-loaded (`next/dynamic`) so the first page load stays light.
- `app/(app)/plan/shared`: opens a share link (see below).

## Browser-only features (no server state)
| Feature | How it works | Trust boundary |
|---|---|---|
| Organiser edits (`lib/planEdits.ts`) | What-if, swaps and quotes are stored per plan in `localStorage` and applied by code; the same validators re-run on the edited plan | The AI verdict is never recomputed: it stays labelled as the verdict on the original plan |
| Share link (`lib/share.ts`) | `{result, edits, ticks}` → JSON → `CompressionStream("deflate")` → base64url → `/plan/shared#p1.…`. The fragment never reaches the server | On open: link length cap, inflation stops at 400 KB, then a full Zod schema of `PlanResult` (catalog schemas require https links). Anything else shows "This shared plan can't be opened" |
| WhatsApp reminders (`lib/reminders.ts`) | Builds the message text and a `https://wa.me/?text=…` link; the user picks the contact in WhatsApp | No phone numbers collected; nothing sent by Occasio |
| Calendar (`lib/ics.ts`) | RFC 5545 `.ics` of the schedule and checklist deadlines | Generated locally |
