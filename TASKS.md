# TASKS (file-based plan; updated as work progresses)

## P0: the Agent Trio (9 Dec 2026)
- [x] Scaffold Next.js/TS/Tailwind/Zod/Vitest
- [x] Schemas (input, task plan, plan, revision, review, events)
- [x] Deterministic validators + unit tests
- [x] Gemini client (structured JSON, retries, fallback, repair)
- [x] Agent prompts (Mastermind, Workhorse + revise, Devil's Advocate)
- [x] Orchestrator + mocked-LLM tests
- [x] Streaming API route + rate limit
- [x] Frontend: form, live feed, results dashboard
- [x] Gemini connectivity verified with a real key
- [x] Real end-to-end scenarios recorded (`docs/runs/`)
- [x] GitHub repo + Google Cloud Run deployment

## P1: Occasio
- [x] Browser test desktop + mobile, a11y audit (0 axe violations)
- [x] Security review (CSP nonce, rate limit, secrets server-only)
- [x] Event Intelligence Profiles, Indian wedding specialisation, hampers
- [x] User and Judge views, saved plans
- [x] README, PROMPTS, ARCHITECTURE, SKILLS, TEST_CASES, UX_DESIGN

## P2: Occasio 2.0 (14–16 Dec 2026)
- [x] Curated real-price catalog, Sourcing step, listed-price rules
- [x] Live vendor lookup (Tavily + Groq scout) and Groq backup model
- [x] What-if, vendor swaps, quote tracker
- [x] Landing redesign, How it works, Built by, event dashboard page
- [x] `CATERING_DOUBLE_COUNTED` rule + Workhorse prompt 3.1
- [x] Share links and WhatsApp reminders

## Next
- [ ] Day-of Live Mode (run-sheet for the event day)
- [ ] Actual spend against each budget line
- [ ] Saved what-if scenarios, compared side by side
- [ ] Vendor pipeline (contacted → quoted → booked → paid)
- [ ] Per-section regenerate
