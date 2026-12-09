# ARCHITECTURE

## System
```mermaid
flowchart LR
  U[Browser<br/>React dashboard] -- "POST /api/plan (JSON)" --> R[Next.js route handler<br/>Node runtime on Cloud Run]
  R -- "NDJSON event stream" --> U
  R --> V0[Input validation<br/>Zod + date rules + rate limit]
  V0 --> O[Orchestrator<br/>lib/orchestrator.ts]
  O <--> L[LLM layer<br/>lib/llm.ts]
  L <-- "JSON-schema constrained" --> G[(Gemini API<br/>gemini-3.5-flash-lite<br/>fallback 3.1-flash-lite)]
  O <--> D[Deterministic validators<br/>lib/validators]
```

- **One endpoint.** `POST /api/plan` streams `application/x-ndjson`, one `OrchestrationEvent` per line, and ends with a `result` or `error` event.
- **No database, no auth.** Plans live in the browser. Checklist ticks go to `localStorage`.
- **The API key is server-side only.** It's read from `process.env.GEMINI_API_KEY` inside `lib/llm.ts`, which is imported only by the route.

## Agent workflow (as implemented)
```mermaid
flowchart TD
  A[Validated input] --> M[Mastermind<br/>TaskPlan: 5–8 tasks + dependsOn]
  M --> GV{Task graph valid?<br/>ids, deps, cycles}
  GV -- no --> M2[Mastermind re-plan once<br/>then drop bad edges in code] --> W
  GV -- yes --> W[Workhorse<br/>full EventPlan, every item tagged with taskId]
  W --> C[Code validators<br/>11 rule groups]
  C --> DA[Devil's Advocate<br/>review + code findings as facts]
  DA --> LED[Issue ledger<br/>new / still open / resolved]
  LED --> Q{Open critical/major?}
  Q -- no --> F[Final status computed in code]
  Q -- "yes & rounds < 2" --> AFF[affectedTasks = flagged + transitive dependents]
  AFF --> WR[Workhorse revise<br/>only affected tasks, locked totals given]
  WR --> MG[mergeRevision in code<br/>keep untouched tasks, renumber ids]
  MG --> C
  Q -- "yes & rounds = 2" --> F
```

**Final status rules** (`lib/orchestrator.ts`):
| Status | Condition |
|---|---|
| Validated | No open critical/major issues, no minor notes, no accepted trade-offs |
| Feasible with compromises | No open critical/major issues, but minor notes or trade-offs recorded by the critic |
| Unresolved constraints | Any critical/major issue (from code or AI) still open after 2 revision rounds, or after the 200 s time budget |

**Call budget:** 1 Mastermind + 1 Workhorse + at most 3 Critic + at most 2 Revise = **at most 7 calls**, plus at most one repair call per malformed response. Real runs took 24–59 s (see TEST_CASES.md).

## Event stream contract
```ts
type OrchestrationEvent =
  | { type: "stage"; stage: "plan"|"execute"|"check"|"review"|"revise"|"final"; agent; message; round? }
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
| Transient provider error (429/5xx/timeout) | Retry with backoff, then fall back to the second model (4 attempts total, 90 s timeout each) |
| Schema too complex for Gemini | Bounds/patterns are stripped from the schema *sent to Gemini*; Zod still enforces them |
| Malformed JSON / schema mismatch | One repair call that includes the invalid output and the exact Zod errors; a second failure ends in an `error` event |
| Invalid task graph | One re-plan, then deterministic removal of unknown/forward edges |
| Time budget (200 s) exceeded | No further revisions; remaining issues are reported as unresolved |
| Any failure | The UI shows the error and a retry button, and **never** shows a partial or unchecked plan |

## Files
| Path | Responsibility |
|---|---|
| `app/api/plan/route.ts` | Input validation, rate limiting, streaming |
| `lib/orchestrator.ts` | State machine, issue ledger, dependency-aware revisions, final status |
| `lib/validators/index.ts` | Pure deterministic rules, task-graph validation, `affectedTasks` |
| `lib/llm.ts` | Gemini client, retries/fallback, schema conversion, parse + repair |
| `lib/prompts/*.ts` | Versioned system prompts and user templates |
| `lib/schemas.ts` | Zod schemas and shared types |
| `components/*` | Form, live agent feed, results dashboard |
| `tests/*` | 33 unit tests (validators + orchestrator with a mock LLM) |

## Event Intelligence Profiles (added for Occasio)
- `lib/profiles.ts` is a registry of plain-data profiles (Indian wedding, wedding, personal, religious/cultural, corporate, educational, custom). Each holds planning requirements, contextual knowledge, checklist requirements, risks, guardrails, the optional input groups to show, and the extra validators to enable.
- The orchestrator resolves the profile (explicit `category` or a guess from the event type) and injects it into all three agents as `<event_profile>`.
- `lib/validators/profile.ts` adds the category rules: functions on their declared day and within their own budget, venue double-booking, vendor advances, hampers (count + covered by gift budget lines), prohibited items (dowry).
- Plan items carry `function` tags (schedule, budget) and `advance` (budget). `hampers[]` is a first-class plan section and is merged by task like the other sections.

## App structure
- `app/(site)`: marketing site (night theme) with a header and painted footer.
- `app/(app)/plan`: the planner web app, with a sidebar shell, saved plans in localStorage (`lib/savedPlans.ts`) and User/Judge views (`lib/useMode.ts`).
- Results and charts are lazy-loaded (`next/dynamic`) so the first page load stays light.
