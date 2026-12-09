import type { Metadata } from "next";
import Link from "next/link";
import { OccasionIcon } from "@/components/OccasionIcon";
import { PROFILES, type ProfileId } from "@/lib/profiles";

export const metadata: Metadata = { title: "Occasions | Occasio", description: "Planning know-how for weddings, celebrations, fests, corporate and cultural events." };

const ORDER: ProfileId[] = ["indian_wedding", "wedding", "personal", "educational", "corporate", "religious_cultural", "custom"];

export default function Occasions() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="max-w-3xl">
        <h1 className="display text-4xl font-extrabold tracking-tight sm:text-6xl">Every occasion plans differently</h1>
        <p className="mt-4 text-lg text-ink-2 sm:text-xl">
          Pick an occasion and Occasio loads its planning profile: what usually needs doing, what tends to go wrong, and extra checks that apply. Your own details and traditions always come first.
        </p>
      </div>

      <div className="mt-12 space-y-6">
        {ORDER.map((id, i) => {
          const p = PROFILES[id];
          const flagship = id === "indian_wedding";
          return (
            <article key={id} className={`grid gap-6 rounded-3xl p-6 sm:p-8 lg:grid-cols-[1fr_1.4fr] ${flagship ? "theme-day bg-[linear-gradient(135deg,#231d52,#1a1738_60%,#2a1630)] text-white ring-1 ring-white/10" : "bg-white ring-1 ring-line"}`}>
              <div>
                <span className={`grid size-14 place-items-center rounded-2xl ${flagship ? "bg-white/10 text-workhorse-bright" : "bg-mastermind-soft text-mastermind"}`}>
                  <OccasionIcon id={id} size={30} />
                </span>
                <h2 className="display mt-4 text-3xl font-extrabold">{p.label}</h2>
                <p className={`mt-1 ${flagship ? "text-white/70" : "text-ink-2"}`}>{p.short}</p>
                <p className={`mt-3 text-sm ${flagship ? "text-white/55" : "text-ink-3"}`}>e.g. {p.examples}</p>
                <Link
                  href={flagship ? "/plan?example=wedding" : `/plan?occasion=${id}`}
                  className={`mt-6 inline-block rounded-full px-5 py-2.5 font-bold ${flagship ? "bg-white text-ink hover:bg-workhorse-soft" : "bg-ink text-white hover:bg-mastermind"}`}
                >
                  {flagship ? "Plan the example wedding" : "Start planning"}
                </Link>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <Block dark={flagship} title="What we plan for" items={p.planningRequirements.slice(0, 4)} />
                <Block dark={flagship} title="On your checklist" items={p.checklistRequirements.slice(0, 5)} />
                {p.riskConsiderations.length > 0 && <Block dark={flagship} title="Risks we watch" items={p.riskConsiderations.slice(0, 4)} />}
                {(p.validators.length > 0 || i === 0) && (
                  <Block
                    dark={flagship}
                    title="Extra checks"
                    items={[
                      ...(p.validators.includes("functions") ? ["Each function on its day and within its own budget"] : []),
                      ...(p.validators.includes("vendorPayments") ? ["Vendor advances between zero and the cost"] : []),
                      ...(p.validators.includes("prohibitedItems") ? ["No dowry items, ever"] : []),
                      "No venue double-booked",
                    ]}
                  />
                )}
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}

function Block({ title, items, dark }: { title: string; items: string[]; dark: boolean }) {
  if (!items.length) return null;
  return (
    <div>
      <h3 className={`mb-2 font-bold ${dark ? "text-workhorse-bright" : "text-mastermind"}`}>{title}</h3>
      <ul className={`space-y-1.5 text-[15px] ${dark ? "text-white/75" : "text-ink-2"}`}>
        {items.map((t) => (
          <li key={t} className="flex gap-2">
            <span aria-hidden className={dark ? "text-white/40" : "text-ink-3"}>
              •
            </span>
            <span>{t}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
