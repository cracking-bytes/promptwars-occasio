import type { Metadata } from "next";
import Link from "next/link";
import { Reveal, SpotlightGroup } from "@/components/fx";

export const metadata: Metadata = { title: "Built by | Occasio", description: "The team behind Occasio: one human and three AIs." };

const TEAM = [
  {
    name: "Bhavika Nagdeo",
    role: "Founder · Product & design",
    kind: "Human",
    initials: "BN",
    photo: "/team/bhavika.webp",
    tone: "from-[#ffb400] to-[#ff7a8a]",
    did: [
      "Owns the product: what Occasio is, who it's for, and every final call",
      "Spotted the real gap: Indian weddings, functions, family roles, hampers",
      "Designed the brand and the logo, and directed the look and feel",
      "Decided the User and Judge views, and what ships",
    ],
    links: [
      ["Portfolio", "https://bhavika-nagdeo.vercel.app/"],
      ["GitHub", "https://github.com/cracking-bytes"],
      ["LinkedIn", "https://in.linkedin.com/in/bhavikanagdeo"],
      ["Instagram", "https://www.instagram.com/cracking.bytes/"],
    ],
  },
  {
    name: "Claude",
    role: "Developer",
    kind: "AI · Anthropic",
    initials: "C",
    photo: "/team/claude.webp",
    tone: "from-[#5b9dff] to-[#1d4ed8]",
    did: [
      "Wrote the code in Claude Code: the three agents, orchestrator and correction loop",
      "Built the deterministic validators and the automated test suite",
      "Designed and built this website and the planning app",
      "Deployed it to Google Cloud Run",
    ],
    links: [],
  },
  {
    name: "ChatGPT",
    role: "Planner",
    kind: "AI · OpenAI",
    initials: "G",
    photo: "/team/chatgpt.webp",
    tone: "from-[#4fd6c6] to-[#0b7a6f]",
    did: [
      "Shaped the product strategy and the structured build brief",
      "Planned the architecture and how each judging criterion is met",
      "Helped frame the user-experience principles",
    ],
    links: [],
  },
  {
    name: "Muse",
    role: "Tester",
    kind: "AI",
    initials: "M",
    photo: "/team/muse.webp",
    tone: "from-[#c084fc] to-[#7c3aed]",
    did: ["Tested Occasio's flows before launch and reported what needed fixing"],
    links: [],
  },
];

export default function Team() {
  return (
    <main className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-[-12rem] h-[34rem] w-[60rem] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(91,157,255,.25),transparent)]" />
      <section className="relative mx-auto max-w-7xl px-4 pb-10 pt-16 sm:px-6 lg:pt-24">
        <Reveal>
          <p className="font-bold text-workhorse-bright">Built by</p>
          <h1 className="display mt-2 max-w-4xl text-5xl font-extrabold leading-[0.98] tracking-tight sm:text-7xl">
            One human.
            <br />
            <span className="text-glow">Three AIs.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-ink-2 sm:text-xl">
            Occasio is about planners working together and checking each other&apos;s work. It was built the same way: each teammate had one job, and a human made the calls.
          </p>
        </Reveal>
      </section>

      <SpotlightGroup className="relative mx-auto grid max-w-7xl gap-5 px-4 pb-16 sm:px-6 md:grid-cols-2">
        {TEAM.map((m, i) => (
          <Reveal key={m.name} delay={i * 0.08} className={`spotlight rounded-[1.75rem] bg-white p-7 ring-1 ring-line ${i === 0 ? "md:col-span-2" : ""}`}>
            <div className={`flex flex-col gap-6 ${i === 0 ? "md:flex-row md:items-start" : ""}`}>
              <div className="flex items-center gap-4 md:min-w-[18rem]">
                <span className={`relative size-20 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br ${m.tone} p-[2px] shadow-[0_12px_30px_-12px_rgba(0,0,0,.6)]`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.photo} alt={`${m.name}`} width={80} height={80} loading="lazy" className="size-full rounded-[14px] object-cover" />
                </span>
                <div>
                  <p className="display text-2xl font-extrabold">{m.name}</p>
                  <p className="font-bold text-mastermind">{m.role}</p>
                  <p className="text-sm text-ink-3">{m.kind}</p>
                </div>
              </div>
              <div className="flex-1">
                <ul className="space-y-2">
                  {m.did.map((d) => (
                    <li key={d} className="flex gap-2.5 text-ink-2">
                      <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-workhorse-bright" />
                      {d}
                    </li>
                  ))}
                </ul>
                {m.links.length > 0 && (
                  <div className="mt-5 flex flex-wrap gap-2">
                    {m.links.map(([t, h]) => (
                      <a key={t} href={h} target="_blank" rel="noreferrer" className="rounded-full px-4 py-2 text-sm font-bold ring-1 ring-line transition-colors hover:bg-ink hover:text-paper">
                        {t}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </Reveal>
        ))}
      </SpotlightGroup>

      <section className="mx-auto max-w-7xl px-4 pb-10 sm:px-6">
        <Reveal className="rounded-[1.75rem] bg-white p-7 ring-1 ring-line sm:p-10">
          <h2 className="display text-3xl font-extrabold sm:text-4xl">How we worked</h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-4">
            {[
              ["Plan", "ChatGPT and Bhavika turned the problem into a product brief and a plan."],
              ["Build", "Claude wrote, tested and deployed the code, one checked step at a time."],
              ["Test", "Muse and real runs put the planner through its paces; every failure became a fix."],
              ["Decide", "Bhavika reviewed every step and made the final call on what ships."],
            ].map(([t, d], i) => (
              <li key={t} className="rounded-2xl p-5 ring-1 ring-line">
                <span className="text-sm font-bold text-ink-3">Step {i + 1}</span>
                <p className="display mt-1 text-xl font-bold">{t}</p>
                <p className="mt-1 text-ink-2">{d}</p>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-ink-2">
            The full build story, including the actual prompts, is open source:{" "}
            <a className="font-bold text-mastermind hover:underline" href="https://github.com/cracking-bytes/promptwars-occasio/blob/main/BUILD_LOG.md" target="_blank" rel="noreferrer">
              read the build log
            </a>
            .
          </p>
          <Link href="/plan" className="mt-6 inline-block rounded-full bg-ink px-6 py-3 font-bold text-paper hover:-translate-y-0.5">
            Try what we built
          </Link>
        </Reveal>
      </section>
    </main>
  );
}
