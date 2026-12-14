import Link from "next/link";
import { Marquee, SpotlightGroup } from "@/components/fx";
import { HeroWaves } from "@/components/HeroWaves";
import { Soft, Unfold } from "@/components/Type";
import { OccasionIcon } from "@/components/OccasionIcon";
import { PROFILES, type ProfileId } from "@/lib/profiles";

const OCCASIONS: { id: ProfileId; blurb: string }[] = [
  { id: "indian_wedding", blurb: "Mehendi to reception, across days" },
  { id: "personal", blurb: "Birthdays, anniversaries, showers" },
  { id: "educational", blurb: "Fests, workshops, hackathons" },
  { id: "corporate", blurb: "Offsites, launches, conferences" },
  { id: "religious_cultural", blurb: "Pujas, festivals, community events" },
  { id: "wedding", blurb: "Ceremony and reception, any tradition" },
];

const FAQ = [
  {
    q: "How is this different from asking a chatbot?",
    a: "A chatbot writes one draft and stops. Occasio splits the job across three planners. One of them only looks for mistakes, and code recalculates every total, timing and deadline. Problems go back to be fixed before you see the plan.",
  },
  {
    q: "Are the prices real quotes?",
    a: "No. Where Occasio has a published listing (a caterer's per-plate price, a product's store price) it uses it and links to the source, with the date it was checked. Everything else is marked as an AI estimate. Only a vendor can give you a quote, and you can record it on the plan when you get one.",
  },
  {
    q: "What if my budget is too small?",
    a: "We still plan, scaled to what's realistic, and we tell you plainly. If a problem can't be solved within your numbers, the plan is marked 'Unresolved constraints' and the problem is named, never hidden.",
  },
  {
    q: "Will it assume our wedding customs?",
    a: "No. You describe your own traditions and choose your own functions. The suggestions are only a starting point, and anything you write takes priority.",
  },
  {
    q: "Do you store my event?",
    a: "No accounts, no database. Your plan stays in your browser; download or print it to keep it.",
  },
];

const btnPrimary =
  "inline-flex items-center rounded-full bg-[linear-gradient(100deg,#ffd9a8,#ff8fbf_55%,#9db7ff)] px-6 py-3 text-base font-bold sm:px-7 sm:py-3.5 sm:text-lg text-[#1a1530] shadow-[0_14px_40px_-14px_rgba(255,95,162,.9)] transition-transform hover:-translate-y-0.5";
const btnGhost = "inline-flex items-center rounded-full px-5 py-3 text-base font-semibold sm:px-6 sm:py-3.5 sm:text-lg text-ink ring-1 ring-white/25 backdrop-blur-sm transition-colors hover:bg-white/10";

export default function Home() {
  return (
    <main className="[--color-white:#ffffff]">
      {/* HERO: the ribbons are the festival lights; type unfolds over them once, on load */}
      <section className="relative isolate -mt-[76px] flex min-h-[100svh] flex-col overflow-hidden bg-[#0d0b1e]">
        <div aria-hidden className="absolute inset-0 -z-20 bg-[radial-gradient(80%_60%_at_60%_85%,rgba(255,95,162,.22),transparent_70%),radial-gradient(60%_50%_at_15%_90%,rgba(91,140,255,.2),transparent_70%)]" />
        <HeroWaves className="!absolute inset-0 -z-10" />
        {/* keeps the headline readable where the ribbons rise */}
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(13,11,30,.55)_0%,rgba(13,11,30,.1)_45%,rgba(13,11,30,0)_70%,rgba(13,11,30,.7)_100%)]" />

        <div className="mx-auto w-full max-w-7xl flex-1 px-5 pb-[14svh] pt-[max(7.5rem,15svh)] sm:px-8">
          <Soft onLoad delay={80}>
            <Link href="/plan?example=wedding" className="inline-flex items-center gap-2.5 rounded-full bg-white/[.07] py-1.5 pl-1.5 pr-4 text-sm text-ink-2 ring-1 ring-white/15 backdrop-blur-sm transition-colors hover:text-ink">
              <span className="rounded-full bg-[#ffd9a8] px-2 py-0.5 text-xs font-extrabold text-[#1a1530]">2.0</span>
              Real prices, real products, real vendors
            </Link>
          </Soft>
          <h1 className="display mt-6 text-[clamp(2.9rem,min(9.5vw,12.5svh),8.4rem)] font-semibold leading-[0.9] tracking-[-0.025em] text-[#f5f1ff]">
            <Unfold as="span" onLoad delay={150} text="Every occasion." className="block" />
            <Unfold as="span" onLoad delay={520} text="Every detail." className="block text-[#ffd9a8]" />
          </h1>
          <div className="mt-10 flex flex-col gap-7 rounded-[1.75rem] bg-[#0d0b1e]/50 p-5 ring-1 ring-white/10 backdrop-blur-2xl sm:p-8 lg:flex-row lg:items-center lg:justify-between">
            <Soft onLoad delay={900}>
              <p className="max-w-[46ch] leading-relaxed text-[#ddd8f2] sm:text-xl">
                Tell Occasio what you&apos;re celebrating. Three AI planners build the schedule, the budget, the checklist and the hampers, argue over every detail, and hand you a plan that actually adds up.
              </p>
            </Soft>
            <Soft onLoad delay={1050} className="flex shrink-0 flex-col items-start gap-3 lg:items-end">
              <div className="flex flex-wrap gap-3">
                <Link href="/plan?example=wedding" className={btnGhost}>
                  Plan a 3-day wedding
                </Link>
                <Link href="/plan" className={btnPrimary}>
                  Start planning, free
                </Link>
              </div>
              <p className="text-sm text-ink-3">No sign-up. A checked plan in about a minute.</p>
            </Soft>
          </div>
        </div>

        {/* occasions marquee, riding the bottom edge of the light */}
        <div className="relative border-t border-white/10 bg-[#0d0b1e]/40 py-4 backdrop-blur-md">
          <Marquee
            items={["Indian weddings", "Mehendi & Sangeet", "College tech fests", "Birthday parties", "Corporate offsites", "Ganesh utsav", "Anniversaries", "Hackathons", "Baby showers", "Product launches", "Receptions", "Workshops"].map((t) => (
              <span key={t} className="display flex items-center gap-4 px-3 text-xl italic text-ink-2">
                <span aria-hidden className="size-1.5 rotate-45 bg-[#ff5fa2]" />
                {t}
              </span>
            ))}
          />
        </div>
      </section>

      {/* REAL PRICES (2.0) */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:items-end">
          <div>
            <Unfold text="Real prices. Real products. Real vendors." className="display text-[2.6rem] font-semibold leading-[1] sm:text-[3.6rem]" />
            <Soft as="p" className="mt-6 max-w-[52ch] text-lg leading-relaxed text-ink-2">
              Plans use published prices instead of guesses: branded hamper items picked to fit your per-hamper budget, caterers, venues, decorators and photographers in your city, and supplies with links to buy them. Code recalculates every listed price, so the AI can choose items but never misquote them.
            </Soft>
            <Soft delay={120}>
              <Link href="/plan?example=wedding" className={`${btnGhost} mt-8 text-base`}>
                See a wedding priced with real listings
              </Link>
            </Soft>
          </div>
          <Soft as="ul" delay={150} className="grid gap-px overflow-hidden rounded-[1.75rem] bg-white/10 ring-1 ring-white/10 sm:grid-cols-2">
            {[
              ["Branded hampers", "Ferrero, Haldiram's, dry fruits and more, packed to your per-hamper budget. Swap any item and totals update instantly."],
              ["Vendors in your city", "Venues, caterers, decorators and photographers with their published prices and capacity."],
              ["Request a quote", "One click drafts a specific quote request with your date, guests and functions."],
              ["Honest labels", "Every price says where it's from and when it was checked. Anything else is marked as an AI estimate."],
            ].map(([t, d]) => (
              <li key={t} className="bg-[#14112d] p-6">
                <p className="display text-xl font-semibold">{t}</p>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{d}</p>
              </li>
            ))}
          </Soft>
        </div>
      </section>

      {/* WHY: generic vs Occasio */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.4fr]">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <Unfold text="AI planning is easy. Until it's an Indian wedding." className="display text-[2.6rem] font-semibold leading-[1] sm:text-[3.4rem]" />
            <Soft as="p" className="mt-6 text-lg leading-relaxed text-ink-2">
              Any chatbot can plan a birthday. A wedding with five functions, three days, 350 guests, 140 of them flying in, families with their own jobs and hampers for everyone breaks generic planners. That&apos;s exactly what Occasio is built for.
            </Soft>
            <Soft delay={100}>
              <Link href="/plan?example=wedding" className={`${btnPrimary} mt-8 text-base`}>
                See it plan a 3-day wedding
              </Link>
            </Soft>
          </div>
          <Soft delay={100} className="overflow-hidden rounded-[1.75rem] bg-[#14112d] ring-1 ring-white/10">
            <div className="grid grid-cols-[1fr_1fr] border-b border-white/10 text-sm font-semibold sm:grid-cols-[1.1fr_1fr_1fr]">
              <span className="hidden px-5 py-3.5 text-ink-3 sm:block">What it takes</span>
              <span className="px-5 py-3.5 text-ink-3">A generic AI planner</span>
              <span className="px-5 py-3.5 text-[#ffd9a8]">Occasio</span>
            </div>
            <ul className="divide-y divide-white/10">
              {[
                ["Multiple functions", "One event, one timeline", "Every function on its own day and time, with changeover between them"],
                ["Different crowds", "One guest count for everything", "80 at Haldi, 350 at the reception: catering scales per function"],
                ["Money per function", "One budget total", "A function-wise split, each checked against its own budget by code"],
                ["Family roles", "\"Someone will handle it\"", "Tasks assigned to the relatives you name"],
                ["Out-of-town guests", "Forgotten", "Room blocks, rooming list, pickups and shuttles"],
                ["Hampers and giveaways", "\"Gifts\" as a vague line item", "Welcome hampers and return gifts: who, how many, what's inside, when handed over, and fully budgeted"],
                ["Vendor payments", "Ignored", "What's due as an advance and what's left to pay, vendor by vendor"],
                ["Your customs", "Assumes a template wedding", "Follows the traditions you describe, and never plans dowry"],
                ["Getting the maths right", "Trusts its own arithmetic", "Code recalculates every total, overlap and deadline"],
              ].map(([k, a, b]) => (
                <li key={k} className="grid grid-cols-[1fr_1fr] text-[15px] sm:grid-cols-[1.1fr_1fr_1fr]">
                  <span className="display col-span-2 px-5 pt-4 text-lg font-semibold sm:col-span-1 sm:py-4">{k}</span>
                  <span className="flex gap-2 px-5 py-3 text-ink-3 sm:py-4">
                    <span aria-hidden className="text-critic">✕</span>
                    <span>
                      <span className="sr-only">Generic planner: </span>
                      {a}
                    </span>
                  </span>
                  <span className="flex gap-2 px-5 py-3 sm:py-4">
                    <span aria-hidden className="text-validator">✓</span>
                    <span>
                      <span className="sr-only">Occasio: </span>
                      {b}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </Soft>
        </div>
      </section>

      {/* OCCASIONS */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <Unfold text="Built for the way you celebrate" className="display text-[2.4rem] font-semibold leading-[1] sm:text-5xl" />
            <Soft as="p" className="mt-4 max-w-[52ch] text-lg text-ink-2">
              Each occasion has its own planning know-how. A wedding isn&apos;t a fest, and Occasio doesn&apos;t plan it like one.
            </Soft>
          </div>
          <Link href="/occasions" className="font-semibold text-[#ffd9a8] underline-offset-4 hover:underline">
            Explore occasions
          </Link>
        </div>
        <SpotlightGroup>
          <Soft as="ul" delay={100} className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {OCCASIONS.map((o) => (
              <li key={o.id}>
                <Link
                  href={`/plan?occasion=${o.id}`}
                  className="spotlight group flex items-center gap-4 rounded-2xl bg-[#14112d] p-5 ring-1 ring-white/10 transition-[transform,box-shadow] hover:-translate-y-0.5 hover:ring-white/25"
                >
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white/[.06] text-[#ffd9a8] transition-colors group-hover:bg-[#ffd9a8] group-hover:text-[#1a1530]">
                    <OccasionIcon id={o.id} size={26} />
                  </span>
                  <span className="flex-1">
                    <span className="display block text-xl font-semibold">{PROFILES[o.id].label}</span>
                    <span className="block text-[15px] text-ink-2">{o.blurb}</span>
                  </span>
                </Link>
              </li>
            ))}
          </Soft>
        </SpotlightGroup>
      </section>

      {/* HOW: a real sequence, so it's numbered */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <Unfold text="Three planners. One checked plan." className="display text-[2.4rem] font-semibold leading-[1] sm:text-5xl" />
        <ol className="mt-12 grid gap-px overflow-hidden rounded-[1.75rem] bg-white/10 ring-1 ring-white/10 lg:grid-cols-4">
          {[
            { c: "#5b8cff", n: "Mastermind", t: "Breaks it down", d: "Turns your occasion into a short list of planning tasks and works out what has to happen first." },
            { c: "#ffd9a8", n: "Workhorse", t: "Builds the plan", d: "Writes the schedule, splits the budget with a reserve, dates every checklist item and lists the risks." },
            { c: "#ff5fa2", n: "Devil's Advocate", t: "Finds the problems", d: "Looks for clashes, overspending and anything you'd forget, then sends the work back until it's fixed." },
            { c: "#4fd6c6", n: "Code checks", t: "Checks every number", d: "Totals, reserves, overlapping timings, deadlines and per-function budgets are recalculated by rules, not guessed by AI." },
          ].map((s, i) => (
            <Soft as="li" key={s.n} delay={i * 110} className="relative bg-[#14112d] p-7">
              <span className="display block text-6xl font-light leading-none" style={{ color: s.c }}>
                {i + 1}
              </span>
              <p className="mt-6 text-sm font-semibold" style={{ color: s.c }}>
                {s.n}
              </p>
              <p className="display mt-1 text-2xl font-semibold">{s.t}</p>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-2">{s.d}</p>
            </Soft>
          ))}
        </ol>
        <Soft className="mt-6">
          <Link href="/how-it-works" className="font-semibold text-[#ffd9a8] underline-offset-4 hover:underline">
            How it works, step by step
          </Link>
        </Soft>
      </section>

      {/* WHAT YOU GET */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <Unfold text="Everything you need to run the day" className="display text-[2.4rem] font-semibold leading-[1] sm:text-5xl" />
        <div className="mt-12 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { t: "Budget", q: "Can I afford this?", d: "Itemised costs with their reasoning, a contingency reserve, a function-wise split and vendor advances." },
            { t: "Schedule", q: "What happens when?", d: "A day-by-day timeline with real dates, setup and changeover time, and no clashes." },
            { t: "Checklist", q: "What do I prepare?", d: "Tasks with owners, priorities and due dates counted back from your event. Tick them off as you go." },
            { t: "Risks", q: "What could go wrong?", d: "Event-specific risks with a plan B, plus every assumption we made, out in the open." },
            { t: "Hampers", q: "Who gets what?", d: "Welcome hampers, return gifts and favours: recipients, quantities, contents and handover, all inside your budget." },
          ].map((f, i) => (
            <Soft key={f.t} delay={i * 80} className="border-t border-white/15 pt-5">
              <p className="display text-3xl font-semibold">{f.t}</p>
              <p className="mt-1 font-semibold text-[#ff8fbf]">{f.q}</p>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-2">{f.d}</p>
            </Soft>
          ))}
        </div>
      </section>

      {/* WEDDING SPOTLIGHT */}
      <section className="px-3 py-16 sm:px-6">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2.25rem] bg-[linear-gradient(140deg,#2a1240,#1a1538_50%,#121a3d)] p-8 ring-1 ring-white/10 sm:p-14">
          <div aria-hidden className="pointer-events-none absolute -right-32 -top-32 size-[28rem] rounded-full bg-[#ff5fa2]/25 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-40 left-10 size-[24rem] rounded-full bg-[#ffd9a8]/15 blur-3xl" />
          <div className="relative grid gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <Unfold text="Indian weddings, function by function" className="display text-[2.6rem] font-semibold leading-[1] sm:text-6xl" />
              <Soft as="p" className="mt-6 max-w-[46ch] text-lg leading-relaxed text-ink-2">
                Five functions over three days, a different guest count for each, family members with their own jobs, out-of-town guests to house and move, and vendors who want advances. Occasio keeps all of it in one plan.
              </Soft>
              <Soft delay={100}>
                <Link href="/plan?example=wedding" className={`${btnPrimary} mt-8 text-base`}>
                  Plan the example wedding
                </Link>
              </Soft>
            </div>
            <Soft delay={150} className="pb-16 lg:px-6">
              <PlanPreview />
            </Soft>
          </div>
            <Soft as="ul" delay={150} className="relative mt-12 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
              {[
                ["Function-wise budgets", "Mehendi, Sangeet, Pheras: each with its own spend, checked by code"],
                ["Multi-day timeline", "Real dates, changeover time, no venue double-booked"],
                ["Family responsibilities", "Tasks assigned to the people you name"],
                ["Stay and transport", "Room blocks, pickups and shuttles for outstation guests"],
                ["Hampers and giveaways", "Welcome hampers and return gifts, counted, filled and budgeted"],
                ["Vendor payments", "What's due at booking, what's left to pay"],
              ].map(([t, d]) => (
                <li key={t} className="border-t border-white/15 py-4">
                  <p className="display text-lg font-semibold">{t}</p>
                  <p className="mt-1 text-sm text-ink-2">{d}</p>
                </li>
              ))}
            </Soft>
        </div>
      </section>

      {/* HONEST VERDICTS */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <div>
            <Unfold text="An honest verdict on every plan" className="display text-[2.4rem] font-semibold leading-[1] sm:text-5xl" />
            <Soft as="p" className="mt-5 max-w-[46ch] text-lg leading-relaxed text-ink-2">
              We don&apos;t tell you everything is fine when it isn&apos;t. Each plan ends with one of three outcomes, decided by what&apos;s actually left unresolved.
            </Soft>
          </div>
          <ul className="space-y-3">
            {[
              { i: "✓", t: "Validated", d: "Every check passed and the reviewer had nothing left to raise.", c: "#4fd6c6" },
              { i: "≈", t: "Feasible with compromises", d: "No real problems left; small trade-offs are listed so you can decide.", c: "#ffc23d" },
              { i: "!", t: "Unresolved constraints", d: "Something couldn't be solved within your numbers, and we name it.", c: "#ff7a8a" },
            ].map((v, k) => (
              <Soft as="li" key={v.t} delay={k * 110} className="flex items-start gap-5 rounded-2xl bg-[#14112d] p-5 ring-1 ring-white/10">
                <span className="display grid size-11 shrink-0 place-items-center rounded-full text-2xl font-bold" style={{ color: v.c, boxShadow: `inset 0 0 0 2px ${v.c}` }} aria-hidden>
                  {v.i}
                </span>
                <span>
                  <span className="display block text-xl font-semibold" style={{ color: v.c }}>
                    {v.t}
                  </span>
                  <span className="mt-0.5 block text-ink-2">{v.d}</span>
                </span>
              </Soft>
            ))}
          </ul>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-5 pb-10 pt-16 sm:px-8">
        <Unfold text="Questions" className="display text-center text-[2.4rem] font-semibold sm:text-5xl" />
        <Soft className="mt-10 divide-y divide-white/10 border-y border-white/10">
          {FAQ.map((f) => (
            <details key={f.q} className="group py-5">
              <summary className="display flex cursor-pointer list-none items-center justify-between gap-4 text-xl font-semibold">
                {f.q}
                <span aria-hidden className="text-2xl font-light text-[#ffd9a8] transition-transform duration-300 group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-3 leading-relaxed text-ink-2">{f.a}</p>
            </details>
          ))}
        </Soft>
      </section>
    </main>
  );
}

/** Illustrative product preview (static, labelled as an example). */
function PlanPreview() {
  return (
    <div className="relative" aria-label="Example of an Occasio plan">
      <div className="rounded-[1.75rem] bg-[#14112d]/80 p-5 ring-1 ring-white/15 shadow-[0_40px_100px_-30px_rgba(255,95,162,.45)] backdrop-blur-xl">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm text-ink-3">Example plan</span>
          <span className="stamp display rounded-lg border-2 border-[#ffc23d] px-2.5 py-0.5 text-sm font-bold text-[#ffc23d]">≈ Feasible with compromises</span>
        </div>
        <p className="display mt-3 text-[1.7rem] font-semibold">Riya &amp; Kabir&apos;s wedding</p>
        <p className="text-sm text-ink-2">3 days, 350 guests, Jaipur</p>
        <div className="mt-4 grid grid-cols-3 gap-px overflow-hidden rounded-xl bg-white/10 text-sm">
          {[
            ["Planned", "₹23.4L"],
            ["Reserve", "₹2L"],
            ["Fixed", "4 issues"],
          ].map(([k, v]) => (
            <div key={k} className="bg-[#14112d] px-3 py-2">
              <p className="text-ink-3">{k}</p>
              <p className="display text-lg font-semibold">{v}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex h-2 overflow-hidden rounded-full" aria-hidden>
          <span className="bg-[#5b8cff]" style={{ width: "50%" }} />
          <span className="bg-[#ffd9a8]" style={{ width: "24%" }} />
          <span className="bg-[#ff5fa2]" style={{ width: "10%" }} />
          <span className="bg-[#4fd6c6]" style={{ width: "8%" }} />
          <span className="bg-white/15" style={{ width: "8%" }} />
        </div>
        <ol className="mt-4 space-y-2 text-sm">
          {[
            ["Day 1", "16:00", "Mehendi", "Lawn"],
            ["Day 2", "19:00", "Sangeet", "Banquet hall"],
            ["Day 3", "07:30", "Pheras", "Mandap"],
          ].map(([d, t, f, v]) => (
            <li key={f} className="flex items-center gap-3 rounded-xl bg-white/[.04] px-3 py-2">
              <span className="w-12 font-semibold text-ink-3">{d}</span>
              <span className="w-12 font-semibold tabular-nums">{t}</span>
              <span className="rounded bg-[#ffd9a8]/15 px-1.5 py-0.5 text-xs font-bold text-[#ffd9a8]">{f}</span>
              <span className="text-ink-2">{v}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="absolute -bottom-16 -left-8 max-w-[17rem] -rotate-2 rounded-2xl bg-[#1d1838]/90 p-3.5 text-sm ring-1 ring-white/15 backdrop-blur-xl">
        <p className="font-semibold text-[#ff8fbf]">Devil&apos;s Advocate</p>
        <p className="text-ink-2">Sangeet ends at 23:00 but pheras start at 07:30. Move setup to the night before.</p>
        <p className="mt-1 font-semibold text-validator">✓ Fixed in round 2</p>
      </div>
    </div>
  );
}
