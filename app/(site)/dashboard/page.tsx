import type { Metadata } from "next";
import { Suspense } from "react";
import { EventDashboard } from "@/components/EventDashboard";

export const metadata: Metadata = { title: "Dashboard | Occasio", description: "Your saved event plans at a glance: countdown, budget, checklist, schedule, risks and vendors." };

export default function DashboardPage() {
  return (
    <main className="relative overflow-x-clip">
      <Suspense>
        <EventDashboard />
      </Suspense>
    </main>
  );
}
