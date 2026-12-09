import Link from "next/link";

/** A friendly, funny error scene. The joke comes first; the real explanation and a way out always follow. */
export function FunnyError({
  code,
  title,
  joke,
  detail,
  actions,
}: {
  code: string;
  title: string;
  joke: string;
  detail?: string;
  actions: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-[70vh] items-center justify-center overflow-hidden px-6 py-16">
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 h-[30rem] w-[44rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(91,157,255,.22),transparent)]" />
      <div className="relative max-w-xl text-center">
        <Scene />
        <p className="display mt-6 text-sm font-bold tracking-wide text-[#ffb400]">{code}</p>
        <h1 className="display mt-2 text-4xl font-extrabold leading-tight text-[#f4f2ff] sm:text-5xl">{title}</h1>
        <p className="mt-4 text-lg text-[#c3c0e0]">{joke}</p>
        {detail && <p className="mt-3 text-sm text-[#8e8ab3]">{detail}</p>}
        <div className="mt-8 flex flex-wrap justify-center gap-3">{actions}</div>
      </div>
    </div>
  );
}

/** A deflating balloon drifting off from an empty calendar. */
function Scene() {
  return (
    <svg viewBox="0 0 240 150" className="mx-auto h-36 w-auto" aria-hidden>
      <g className="lantern">
        <path d="M168 18c14 0 24 11 24 25 0 17-15 29-24 33-9-4-24-16-24-33 0-14 10-25 24-25z" fill="#ffb400" />
        <path d="M164 76h8l-2 5h-4z" fill="#d99400" />
        <path d="M168 81c-6 14 8 22-2 36" stroke="#8e8ab3" strokeWidth="1.5" fill="none" />
        <path d="M158 30c3-5 8-7 12-7" stroke="#fff" strokeOpacity=".6" strokeWidth="3" strokeLinecap="round" fill="none" />
      </g>
      <rect x="34" y="52" width="86" height="80" rx="12" fill="#1a1738" stroke="#5b9dff" strokeWidth="3" />
      <path d="M34 66a12 12 0 0 1 12-12h62a12 12 0 0 1 12 12v8H34z" fill="#1d4ed8" />
      <rect x="52" y="44" width="7" height="18" rx="3.5" fill="#5b9dff" />
      <rect x="95" y="44" width="7" height="18" rx="3.5" fill="#5b9dff" />
      <text x="77" y="114" textAnchor="middle" fontSize="30" fontWeight="800" fill="#5b9dff" fontFamily="system-ui">?</text>
    </svg>
  );
}

export function HomeButton() {
  return (
    <Link href="/" className="rounded-full bg-[#f4f2ff] px-6 py-3 font-bold text-[#1a1c29] transition-transform hover:-translate-y-0.5">
      Take me home
    </Link>
  );
}
export function PlanButton() {
  return (
    <Link href="/plan" className="rounded-full px-6 py-3 font-bold text-[#f4f2ff] ring-1 ring-[#ffffff33] hover:bg-[#ffffff14]">
      Plan an event instead
    </Link>
  );
}
