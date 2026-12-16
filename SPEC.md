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
| A13 | Public deployment | Live on Google Cloud Run (see README) |

## Later additions (Occasio)
| # | Criterion | Status |
|---|---|---|
| B1 | Event Intelligence Profiles injected into all agents; category validators (functions, venue double-booking, advances, hampers, dowry) | Implemented + tested |
| B2 | Hampers & giveaways as a first-class plan section, covered by the gift budget | Implemented + tested |
| B3 | User and Judge views; saved plans in the browser | Implemented |
| B4 | Real published prices: catalog of vendors and products with source links; cited amounts recomputed by code | Implemented + tested |
| B5 | Optional live vendor lookup, kept only when name, price and city are on the page; Groq backup model | Implemented + tested |
| B6 | What-if, vendor swaps, quote tracker, re-checked by code without a model call | Implemented + tested |
| B7 | Event dashboard (tab and `/dashboard` page) | Implemented |
| B8 | No catering paid twice (`CATERING_DOUBLE_COUNTED`) | Implemented + tested |
| B9 | Share link with no server storage, validated on open | Implemented + tested |
| B10 | WhatsApp reminders per checklist item and as a digest | Implemented + tested |
| B11 | Calendar export (.ics) | Implemented + tested |
