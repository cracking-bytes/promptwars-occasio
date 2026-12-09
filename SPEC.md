# SPEC — Agent Trio (AI Event Planner)

## Problem
Organisers of college fests, workshops and parties must schedule, split a limited budget and track many small tasks. A single AI drafts quickly but doesn't catch its own mistakes (overspending, clashing timings, forgotten items).

## Product
A web app where the user enters **event type, date, budget, guests** (+ optional location, days, hours, preferences). Three agents collaborate:
- **Mastermind** decomposes the event into a dependency-ordered task plan.
- **Workhorse** executes tasks → schedule, budget (with contingency), checklist, risks, assumptions.
- **Devil's Advocate** audits against requirements, alongside deterministic code checks, and sends work back.

## Acceptance criteria
| # | Criterion | Status |
|---|---|---|
| A1 | Only 4 required inputs; optional details behind disclosure; example button | Implemented |
| A2 | Input validation client + server (bounds, past dates, inverted hours) | Implemented + tested |
| A3 | Three agents with separate system prompts and Zod-validated structured output | Implemented + tested (mock) |
| A4 | Mastermind tasks are dynamic with dependencies; graph validated in code | Implemented + tested |
| A5 | Deterministic validators: budget arithmetic/limit, non-negative values, contingency, required sections, start<end, exclusive overlaps, event window, checklist deadlines, task coverage, per-guest heuristic | Implemented + tested |
| A6 | Correction loop ≤2 rounds, dependency-aware (flagged + transitive dependents), full re-validation each round | Implemented + tested |
| A7 | Final status computed in code: Validated / Feasible with compromises / Unresolved constraints | Implemented + tested |
| A8 | Real orchestration events streamed live to an activity feed | Implemented |
| A9 | Dashboard: overview, Budget (chart+table), Schedule, Checklist (tickable), Risks, Audit | Implemented |
| A10 | Copy / download Markdown, print | Implemented |
| A11 | Errors (API failure, malformed output, rate limit) handled; no fake plan on failure | Implemented + tested |
| A12 | API key server-side only; rate limiting; input bounds | Implemented |
| A13 | Public deployment | See README |
