import type { Metadata } from "next";
import { FunnyError, HomeButton, PlanButton } from "@/components/FunnyError";

export const metadata: Metadata = { title: "Page not found | Occasio" };

export default function NotFound() {
  return (
    <main className="theme-night min-h-screen">
      <FunnyError
        code="404 · GUEST NOT FOUND"
        title="This page RSVP'd “maybe” and never showed up."
        joke="We checked the guest list twice, called its cousin and even saved it a seat near the dance floor. Nothing."
        detail="The link may be old, or the address has a typo."
        actions={
          <>
            <HomeButton />
            <PlanButton />
          </>
        }
      />
    </main>
  );
}
