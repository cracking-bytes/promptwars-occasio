import type { ProfileId } from "@/lib/profiles";

/** Simple line icons per occasion (stroke = currentColor). */
const PATHS: Record<ProfileId, string> = {
  // mandap canopy
  indian_wedding: "M4 20h16M6 20V11M18 20V11M10 20v-6M14 20v-6M3 11c3-6 15-6 18 0zM12 5V3",
  // two rings
  wedding: "M9 15a5 5 0 1 0 0-.01zM15 15a5 5 0 1 0 0-.01zM9 6l1.5-2h3L15 6",
  // cake
  personal: "M4 20h16M5 20v-7h14v7M5 16c2 1.5 4 1.5 7 0s5-1.5 7 0M12 13V9M12 6.5c.8-1 .8-2 0-3-.8 1-.8 2 0 3z",
  // diya lamp
  religious_cultural: "M3 14c2 4 16 4 18 0zM7 14c0-1.5 2-2.5 5-2.5s5 1 5 2.5M12 11.5V9M12 8c1.4-1.6 1.4-3.2 0-5-1.4 1.8-1.4 3.4 0 5z",
  // briefcase
  corporate: "M4 8h16v11H4zM9 8V5h6v3M4 13h16",
  // graduation cap
  educational: "M2 9l10-5 10 5-10 5zM6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6",
  // sparkle
  custom: "M12 3v5M12 16v5M3 12h5M16 12h5M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18",
};

export function OccasionIcon({ id, size = 28, className = "" }: { id: ProfileId; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d={PATHS[id]} />
    </svg>
  );
}
