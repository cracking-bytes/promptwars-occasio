import type { Metadata } from "next";
import Link from "next/link";
import { Soft, Unfold } from "@/components/Type";

export const metadata: Metadata = { title: "Built by | Occasio", description: "The team behind Occasio: one human and three AIs." };

const TEAM = [
  {
    name: "Bhavika Nagdeo",
    role: "Founder · Product & design",
    kind: "Human",
    initials: "BN",
    photo: "/team/bhavika.webp",
    tone: "from-[#ffd9a8] to-[#ff5fa2]",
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
    tone: "from-[#9db7ff] to-[#5b8cff]",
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

const ROLE_COLOR: Record<string, string> = { "Bhavika Nagdeo": "#ffd9a8", Claude: "#9db7ff", ChatGPT: "#4fd6c6", Muse: "#c9a8ff" };

const btnPrimary =
  "inline-flex items-center rounded-full bg-[linear-gradient(100deg,#ffd9a8,#ff8fbf_55%,#9db7ff)] px-6 py-3 font-bold text-[#1a1530] shadow-[0_12px_32px_-14px_rgba(255,95,162,.9)] transition-transform hover:-translate-y-0.5";

export default function Team() {
  const [lead, ...ais] = TEAM;
  return (
    <main className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[30rem] bg-[radial-gradient(55%_80%_at_20%_0%,rgba(255,217,168,.14),transparent_70%),radial-gradient(45%_70%_at_90%_10%,rgba(255,95,162,.16),transparent_70%)]" />

      <section className="relative mx-auto max-w-7xl px-5 pb-12 pt-16 sm:px-8 lg:pt-24">
        <h1 className="display text-[3.2rem] font-semibold leading-[0.92] tracking-[-0.02em] sm:text-8xl">
          <Unfold as="span" onLoad text="One human." className="block" />
          <Unfold as="span" onLoad delay={350} text="Three AIs." className="block text-[#ffd9a8]" />
        </h1>
        <Soft onLoad delay={700} as="p" className="mt-7 max-w-[52ch] text-lg leading-relaxed text-ink-2 sm:text-xl">
          Occasio is about planners working together and checking each other&apos;s work. It was built the same way: each teammate had one job, and a human made the calls.
        </Soft>
      </section>

      {/* the human lead */}
      <section className="relative mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <Soft className="grid gap-8 rounded-[2rem] bg-[#14112d] p-6 ring-1 ring-[#ffffff1a] sm:p-10 md:grid-cols-[16rem_1fr] md:items-center">
          <span className={`relative block aspect-square w-40 overflow-hidden rounded-[1.6rem] bg-gradient-to-br ${lead.tone} p-[3px] md:w-full`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={lead.photo} alt={lead.name} width={256} height={256} className="size-full rounded-[1.45rem] object-cover" />
          </span>
          <div>
            <p className="text-sm font-semibold" style={{ color: ROLE_COLOR[lead.name] }}>
              {lead.kind}, {lead.role}
            </p>
            <h2 className="display mt-1 text-4xl font-semibold sm:text-5xl">{lead.name}</h2>
            <ul className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {lead.did.map((d) => (
                <li key={d} className="border-l-2 pl-4 text-ink-2" style={{ borderColor: ROLE_COLOR[lead.name] }}>
                  {d}
                </li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap gap-2">
              {lead.links.map(([t, h]) => (
                <a key={t} href={h} target="_blank" rel="noreferrer" className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[#ffffff33] transition-colors hover:bg-[#f5f1ff] hover:text-[#1a1530]">
                  {t}
                </a>
              ))}
            </div>
          </div>
        </Soft>
      </section>

      {/* the three AIs */}
      <section className="relative mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <ul className="grid gap-px overflow-hidden rounded-[2rem] bg-[#ffffff1a] ring-1 ring-[#ffffff1a] md:grid-cols-3">
          {ais.map((m, i) => (
            <Soft as="li" key={m.name} delay={i * 110} className="flex flex-col bg-[#14112d] p-7 sm:p-8">
              <div className="flex items-center gap-4">
                <span className={`relative size-16 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br ${m.tone} p-[2px]`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.photo} alt={m.name} width={64} height={64} loading="lazy" className="size-full rounded-[14px] object-cover" />
                </span>
                <div>
                  <h2 className="display text-3xl font-semibold leading-none">{m.name}</h2>
                  <p className="mt-1 text-sm font-semibold" style={{ color: ROLE_COLOR[m.name] }}>
                    {m.role}, {m.kind}
                  </p>
                </div>
              </div>
              <ul className="mt-6 space-y-3">
                {m.did.map((d) => (
                  <li key={d} className="border-l-2 pl-4 text-[15px] leading-relaxed text-ink-2" style={{ borderColor: ROLE_COLOR[m.name] }}>
                    {d}
                  </li>
                ))}
              </ul>
            </Soft>
          ))}
        </ul>
      </section>

      {/* how the build ran: a real sequence */}
      <section className="relative mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <Unfold text="How we worked" className="display text-[2.6rem] font-semibold leading-none sm:text-6xl" />
        <ol className="mt-10 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Plan", "ChatGPT and Bhavika turned the problem into a product brief and a plan.", "#4fd6c6"],
            ["Build", "Claude wrote, tested and deployed the code, one checked step at a time.", "#9db7ff"],
            ["Test", "Muse and real runs put the planner through its paces; every failure became a fix.", "#c9a8ff"],
            ["Decide", "Bhavika reviewed every step and made the final call on what ships.", "#ffd9a8"],
          ].map(([t, d, c], i) => (
            <Soft as="li" key={t} delay={i * 90} className="border-t border-[#ffffff26] pt-5">
              <span className="display block text-5xl font-light leading-none" style={{ color: c }} aria-hidden>
                {i + 1}
              </span>
              <p className="display mt-4 text-2xl font-semibold">{t}</p>
              <p className="mt-2 leading-relaxed text-ink-2">{d}</p>
            </Soft>
          ))}
        </ol>
        <Soft className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-4">
          <Link href="/plan" className={btnPrimary}>
            Try what we built
          </Link>
          <p className="text-ink-2">
            The full build story, including the actual prompts, is open source:{" "}
            <a className="font-semibold text-[#ffd9a8] underline-offset-4 hover:underline" href="https://github.com/cracking-bytes/promptwars-occasio/blob/main/BUILD_LOG.md" target="_blank" rel="noreferrer">
              read the build log
            </a>
            .
          </p>
        </Soft>
      </section>
    </main>
  );
}
