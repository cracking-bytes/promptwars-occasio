"use client";

import { FunnyError, HomeButton } from "@/components/FunnyError";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="theme-night min-h-screen">
      <FunnyError
        code="500 · TECHNICAL DIFFICULTIES"
        title="Someone tripped over the sound-system cable."
        joke="The music stopped, the uncles are staring, and the DJ is pretending it was on purpose. Give it a second go."
        detail="Something broke on our side. Your saved plans are safe in this browser."
        actions={
          <>
            <button onClick={reset} className="rounded-full bg-[#ffb400] px-6 py-3 font-bold text-[#1a1c29] transition-transform hover:-translate-y-0.5">
              Plug it back in
            </button>
            <HomeButton />
          </>
        }
      />
    </main>
  );
}
