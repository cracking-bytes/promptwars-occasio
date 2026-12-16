# SKILLS & TOOLS — what was actually used

This list covers only what was actually used. "Read and applied" means the agent read the skill's instructions and followed them by hand; nothing was installed and none of the skill's scripts ran.

## Agent skills
| Skill | Source | How it was used | What it contributed |
|---|---|---|---|
| **frontend-design** | [anthropics/skills — frontend-design](https://github.com/anthropics/skills/tree/main/skills/frontend-design) (installed in Claude Code as a plugin skill) | **Invoked** before building the UI | A written design plan before coding: a subject-grounded palette (one colour per agent: indigo, marigold, crimson, plus teal for code checks, on cool paper), avoiding the generic AI looks it lists (cream+terracotta, black+acid green, identical SaaS cards, ALL-CAPS eyebrows), distinct typefaces (first Bricolage Grotesque + Atkinson Hyperlegible; in the December redesign, Kalnia + Schibsted Grotesk), "spend boldness in one place" (the live agent transcript and verdict stamp), a single orchestrated motion, reduced-motion support, and self-critique through screenshots (which caught the overflow bug) |
| **test-driven-development** (obra/superpowers) | [obra/superpowers](https://github.com/obra/superpowers), `skills/test-driven-development/SKILL.md`, MIT. Read through raw.githubusercontent on 9 Dec 2026; commit SHA not visible | **Read and applied** | Validators and orchestrator behaviour got tests with a mocked LLM; the full suite runs before every commit; bugs found in real runs got a regression test before or alongside the fix (duplicate budget line, budget-task coverage, singleton issue matching). *Honest note:* the very first validator file was written together with its tests rather than strictly test-first |
| **systematic-debugging** (obra/superpowers) | [obra/superpowers](https://github.com/obra/superpowers), `skills/systematic-debugging/SKILL.md`, MIT | **Read and applied** | Gemini's "AI provider unavailable" error was traced to its root cause by adding logging at the provider boundary (it turned out to be "schema has too many states"). The fix (strip bounds from the schema sent to Gemini; Zod still enforces them) followed one hypothesis at a time |
| **react-best-practices** (vercel-labs/agent-skills) | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills), `skills/react-best-practices/SKILL.md`, MIT | **Read and applied** (partially) | Server-only data access (the LLM SDK never reaches the client bundle, which was verified), minimal props to client components, state derived during render, no components defined inside components |
| planning-with-files | [OthmanAdi/planning-with-files](https://github.com/OthmanAdi/planning-with-files) | **Not used.** Its SKILL.md paths returned 404 when fetched | The file-based planning idea (TASKS.md, BUILD_LOG.md, CLAUDE.md) was done independently and isn't attributed to this skill |

## Tools
| Tool / teammate | Use |
|---|---|
| ChatGPT | Planner: product strategy and the structured build brief |
| Muse | Tester |
| Clueso | Logo and logo animation (the official logo kit in `public/brand`) |
| Claude Code (desktop app), model Claude Opus 5.5 | Coding agent: plan mode, then implementation, tests, debugging, docs |
| Claude Code built-in browser | UI testing on desktop, at ~1000 px and on mobile (375 px) |
| Headless Chromium (DevTools Protocol) + sharp | Real screenshots and the demo GIF in the README (`scripts/screenshots.mjs` for a live run, `scripts/screenshots-site.mjs` for the site and organiser tools from a recorded run); pre-resized team photos |
| React Bits (*SlicedWaves*) | The home hero's WebGL light ribbons, ported to typed React and tuned for smoothness (`components/SlicedWaves.tsx`) |
| Tavily · Groq | Web search and open-weight models (`gpt-oss-20b` scout, `gpt-oss-120b` backup) for the optional live vendor lookup |
| Google Gemini API | Runtime model (`gemini-3.5-flash-lite`, fallback `gemini-3.1-flash-lite`) |
| Google Cloud Run + Cloud Build | Hosting (`gcloud run deploy --source`) |
| GitHub CLI | Repository creation |

## Open-source libraries
Next.js 15, React 19, Tailwind CSS 4, Motion, Zod 4, Recharts 3, `@google/genai`, Vitest, axe-core, sharp. No prebuilt project templates were used.
