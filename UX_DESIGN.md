# UX DESIGN — decisions, principles, findings

**Who it's for:** a first-time organiser (a student running a fest, a parent planning a party) who feels swamped by scheduling, money and logistics.
**Secondary user:** a hackathon judge who has a few seconds to understand the product and try it.

> These decisions draw on established HCI principles. They have **not** been validated with user research. The findings at the end come from my own heuristic review and a cognitive walkthrough.

## Design decisions
| User problem | Principle | What we built | Intended benefit |
|---|---|---|---|
| "What is this and why is it different?" | Aesthetic-usability, clear value proposition | One headline ("Plan an event. Then watch it get argued over."), one sentence on the self-checking agents, and three agent cards on the empty workspace | Purpose and differentiator are clear within seconds, with no onboarding wall |
| Too many fields scare people off | Hick's Law, progressive disclosure | Only 4 required fields visible; location, days, hours and preferences sit behind "Add optional details" | Fewer choices up front, so starting is faster |
| Judges and first-timers don't know what to type | Recognition over recall | "Fill in an example" button; event-type suggestions via `<datalist>` | Testing takes one click, with nothing to make up |
| Forms usually work a familiar way | Jakob's Law | Native date/number/time inputs, a label above every field, a primary button at the bottom | No learning curve |
| Big, obvious primary action | Fitts's Law | Full-width "Plan my event" button with a distinct colour, and the example button right under it | Easy to hit on desktop and mobile |
| Waiting 30–60 s feels broken | Visibility of system status, goal-gradient | A stage stepper (Plan → Build → Check → Audit → Revise → Verdict) plus a live feed of **real** agent events with timestamps. No fake ETA or progress bar | Users can see progress and what each agent is doing |
| "Can I trust AI output?" | Calibrated trust, explainable AI | Every issue is tagged *code-verified* or *AI judgement*; the verdict is computed by code; unresolved issues are listed by name in the banner; costs are labelled estimates with their reasoning (`basis`); assumptions are shown | Trust in proportion to the evidence, never more |
| Results overload | Information architecture by user priority, progressive disclosure | Tabs ordered by the user's questions: *Can I afford this? → What happens when? → What do I prepare? → What could go wrong? → What did the AI check?* Technical audit detail comes last | Essential information first |
| Grouping related info | Gestalt (proximity, common region, similarity) | Each agent has a consistent colour and initial in the feed, intro and audit; metrics sit in one bordered group | Easy to tell who said what |
| Errors leave users stuck | Error prevention and recovery (Nielsen #5, #9) | Client and server validation with field-level messages (`aria-invalid` + described-by); past dates blocked with `min`; on failure: a plain explanation, inputs kept, "Try again"; no partial plan shown | Mistakes are prevented or easy to recover from |
| Users want control | User control and freedom | Cancel while running; "Edit inputs and re-plan" keeps values; tickable checklist saved locally; Copy / Download .md / Print | The plan belongs to the user |
| End on a strong note | Peak-end rule | The run ends on a clear verdict stamp (icon + text + colour) and a replayable story of how the agents got there | A memorable, honest ending |

## Ethical guardrails
No dark patterns, fake urgency, fake social proof, confidence percentages or trust scores. The status can't be "Validated" unless code and critic both agree. Unresolved problems are shown prominently.

## Accessibility
- Labels on every input. Field errors are announced (`role="alert"`) and linked with `aria-describedby`.
- Status is never shown by colour alone: the verdict has an icon and text, and severity tags carry words.
- Tabs follow the WAI-ARIA tab pattern (`role="tab"`, arrow-key navigation, roving `tabIndex`).
- The live feed is an `aria-live="polite"` region.
- Visible 3 px focus ring. `prefers-reduced-motion` disables all animation.
- Typeface: **Atkinson Hyperlegible**, designed by the Braille Institute for low-vision readability. Display face: Bricolage Grotesque.
- Responsive layout: a single column on mobile, with a sticky form column on desktop at 1024 px and up.

## Visual identity
- **Concept:** three voices around a table. Each agent has its own colour: Mastermind indigo `#3D3BBF`, Workhorse marigold `#D98E04` (festival decor), Devil's Advocate crimson `#B42335`, code checks teal `#0B7A6F`. They sit on cool paper `#F6F7FB` with ink `#1A1C29`.
- **The one bold element:** the live, colour-coded agent transcript and the verdict stamp. Everything else stays quiet.

## Heuristic review and cognitive walkthrough (self-conducted)
| Check | Finding | Action |
|---|---|---|
| Steps to first plan | 2 clicks (example, then Plan) | — |
| Form clarity | Required fields obvious; optional ones hidden | — |
| System status | Stepper + live feed update on every backend event | — |
| Discoverability of corrections | Revision events in the feed; Audit tab with "fixed in round N" | Added unresolved issues by name to the verdict banner plus a link to Audit |
| Layout at ~1000 px | Horizontal page scroll (tab strip widened the grid track) | Fixed with `minmax(0,1fr)` tracks |
| Error recovery | Server 400s map back onto the form fields; network/LLM failures show a retry | — |
