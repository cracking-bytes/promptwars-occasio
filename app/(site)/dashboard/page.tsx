import type { Metadata } from "next";
import { Suspense } from "react";
import { EventDashboard } from "@/components/EventDashboard";

export const metadata: Metadata = { title: "Dashboard | Occasio", description: "Your saved event plans at a glance: countdown, budget, checklist, schedule, risks and vendors." };

export default function DashboardPage() {
  return (
    <main className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-[26rem] bg-[radial-gradient(60%_80%_at_70%_0%,rgba(255,95,162,.16),transparent_70%),radial-gradient(50%_70%_at_10%_0%,rgba(91,140,255,.16),transparent_70%)]" />
      <Suspense>
        <EventDashboard />
      </Suspense>
    </main>
  );
}
