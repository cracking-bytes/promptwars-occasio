/**
 * Event Intelligence Profiles — a lightweight registry of category-specific planning knowledge.
 *
 * A profile is plain data. It is injected into all three agent prompts as <event_profile>, drives which
 * optional inputs the form shows, and enables category-specific deterministic validators.
 * Adding a category = adding one object here. No agent code changes.
 */

export const PROFILE_IDS = ["indian_wedding", "wedding", "personal", "religious_cultural", "corporate", "educational", "custom"] as const;
export type ProfileId = (typeof PROFILE_IDS)[number];

/** Optional input groups the form can reveal for a profile. */
export type ProfileField = "functions" | "traditions" | "accommodation" | "family" | "vendorPayments" | "hampers";

export type FunctionPreset = { name: string; day: number; share: number };

export type EventProfile = {
  id: ProfileId;
  label: string;
  short: string; // one-line description for the picker
  examples: string; // example event types
  fields: ProfileField[];
  /** Suggestions only — users choose, rename and remove. Never presented as "the" correct customs. */
  functionPresets?: FunctionPreset[];
  planningRequirements: string[];
  contextualKnowledge: string[];
  checklistRequirements: string[];
  riskConsiderations: string[];
  /** Guardrails specific to this category (ethics, sensitivity). */
  guardrails: string[];
  /** Ids of extra deterministic validators enabled for this profile (see lib/validators). */
  validators: ("functions" | "vendorPayments" | "prohibitedItems" | "hampers")[];
};

const COMMON_GUARDRAILS = [
  "Use the organiser's stated traditions and preferences; never assume customs from religion, region, caste or community.",
];

export const PROFILES: Record<ProfileId, EventProfile> = {
  indian_wedding: {
    id: "indian_wedding",
    label: "Indian wedding",
    short: "Multi-day functions, family roles, guest stay and travel, vendor advances",
    examples: "Wedding with Haldi, Mehendi, Sangeet, ceremony, reception — or your own set of functions",
    fields: ["traditions", "functions", "accommodation", "family", "vendorPayments", "hampers"],
    functionPresets: [
      { name: "Mehendi", day: 1, share: 0.1 },
      { name: "Haldi", day: 2, share: 0.06 },
      { name: "Sangeet", day: 2, share: 0.18 },
      { name: "Wedding ceremony", day: 3, share: 0.4 },
      { name: "Reception", day: 3, share: 0.26 },
    ],
    planningRequirements: [
      "Plan each function the organiser listed as its own block: date (day number), time window, venue/space, expected guests and its own budget.",
      "Respect per-function guest counts: catering, seating and decor for a function scale to that function's guests, not the total.",
      "Treat ritual preparation as explicit work: items, priest/officiant or elder coordination, muhurat/timing confirmation if the organiser follows one.",
      "Plan out-of-town guest accommodation (room blocks, rooming list, check-in/out) and local transport (airport/station pickups, venue shuttles) when requested.",
      "Assign responsibilities to family roles the organiser names (e.g. 'Bride's uncle — transport'); otherwise use neutral roles like 'Hospitality lead'.",
      "Track vendor payments: each major vendor line has an advance due at booking and a balance due before/at the event.",
      "Gifts are voluntary: plan return gifts/favours for guests if wanted; shagun/gift registers are optional bookkeeping, never income the plan relies on.",
      "Hampers and giveaways are a planning workstream of their own: welcome hampers for out-of-town guests at check-in, return gifts or favours per function, and any family gift trays the organiser mentions. Each needs a recipient list, quantity, contents, unit cost, packing/labelling, a delivery owner and a handover moment.",
    ],
    contextualKnowledge: [
      "Functions often run back-to-back; leave changeover time (decor reset, outfit change, guest movement) of at least 60–90 minutes between functions in the same venue.",
      "Vendors commonly ask for an advance (often 20–50%) at booking; balances are usually due on or before the event day.",
      "Catering is typically the largest cost; decor, venue and photography/videography follow.",
      "Hampers are usually ordered 3–4 weeks ahead; packing and labelling for hundreds of guests needs a volunteer team and a day before handover.",
      "Guest counts for close-family functions (e.g. Haldi) are often much smaller than for the reception.",
      "Practices vary widely across regions and families; follow the traditions text supplied by the organiser and keep anything else generic.",
    ],
    checklistRequirements: [
      "Book venue(s) and caterer early (months ahead where possible).",
      "Confirm ritual items list and officiant per function, if applicable.",
      "Send invitations/e-invites per function with RSVPs per function.",
      "Finalise rooming list and transport schedule for outstation guests.",
      "Pay vendor advances; schedule balance payments; keep receipts.",
      "Hand over a day-wise responsibility sheet to family members.",
      "Finalise hamper recipient lists, order contents, pack and label, and assign who hands them over.",
    ],
    riskConsiderations: [
      "Function overruns causing delays for the next function.",
      "Monsoon/heat for outdoor functions; power backup for lighting and music.",
      "Guest headcount swings between RSVP and actual attendance.",
      "Vendor no-shows after advance payment — keep written contracts.",
      "Elderly guests' comfort, medical needs and accessibility.",
    ],
    guardrails: [
      ...COMMON_GUARDRAILS,
      "Never plan, budget, list or normalise dowry or any demanded payment/gift from either family. Dowry is illegal in India (Dowry Prohibition Act, 1961). If the organiser's text mentions it, exclude it and add an assumption noting it was excluded.",
      "Do not assign roles by gender stereotype; use the roles the organiser names.",
    ],
    validators: ["functions", "vendorPayments", "prohibitedItems", "hampers"],
  },
  wedding: {
    id: "wedding",
    label: "Wedding (other)",
    short: "Ceremony and reception, any tradition",
    examples: "Church wedding, civil ceremony, destination wedding",
    fields: ["traditions", "functions", "accommodation", "vendorPayments", "hampers"],
    functionPresets: [
      { name: "Ceremony", day: 1, share: 0.35 },
      { name: "Reception", day: 1, share: 0.65 },
    ],
    planningRequirements: [
      "Plan ceremony and reception as separate blocks with their own guest counts and costs.",
      "Track vendor advances and balances.",
    ],
    contextualKnowledge: ["Leave changeover time between ceremony and reception; photography typically runs throughout."],
    checklistRequirements: ["Book officiant/registrar", "Marriage paperwork if applicable", "Seating plan", "Vendor contracts and advances"],
    riskConsiderations: ["Weather for outdoor ceremonies", "Timeline overruns", "Vendor no-shows"],
    guardrails: [...COMMON_GUARDRAILS],
    validators: ["functions", "vendorPayments", "prohibitedItems", "hampers"],
  },
  personal: {
    id: "personal",
    label: "Personal celebration",
    short: "Birthdays, anniversaries, baby showers, farewells",
    examples: "8th birthday party, 25th anniversary dinner",
    fields: ["hampers"],
    planningRequirements: [
      "Centre the plan on the guest of honour: a highlight moment (cake, speech, surprise) at a sensible time.",
      "For children's parties: adult supervision ratio, age-appropriate activities, allergy-aware food.",
    ],
    contextualKnowledge: ["Small budgets go further with DIY decor, home venues and potluck-style food."],
    checklistRequirements: ["Invitations and RSVPs", "Cake/food order", "Decor and supplies", "Return gifts if wanted"],
    riskConsiderations: ["Food allergies", "Weather if outdoors", "Kids' safety"],
    guardrails: [...COMMON_GUARDRAILS],
    validators: ["hampers"],
  },
  religious_cultural: {
    id: "religious_cultural",
    label: "Religious or cultural",
    short: "Festivals, pujas, community celebrations",
    examples: "Ganesh utsav pandal, Eid community iftar, Christmas carol night",
    fields: ["traditions", "functions", "hampers"],
    planningRequirements: [
      "Follow the organiser's described rituals and timings exactly; do not add or assume practices.",
      "Plan crowd flow, community volunteers and any required local permissions for public gatherings.",
    ],
    contextualKnowledge: ["Large community events often need police/municipal permission, sound-level limits and waste management."],
    checklistRequirements: ["Permissions if public", "Ritual items as described by organiser", "Volunteer roster", "Prasad/food safety"],
    riskConsiderations: ["Crowd management", "Fire safety around lamps/diyas", "Noise rules"],
    guardrails: [...COMMON_GUARDRAILS, "Be respectful and neutral; never compare or rank religions or traditions."],
    validators: ["functions", "hampers"],
  },
  corporate: {
    id: "corporate",
    label: "Corporate",
    short: "Offsites, conferences, launches, team days",
    examples: "Annual offsite, product launch, client meetup",
    fields: ["vendorPayments", "hampers"],
    planningRequirements: [
      "Define agenda sessions with owners, AV needs and buffer time.",
      "Separate fixed costs (venue, AV) from per-head costs (catering, kits).",
    ],
    contextualKnowledge: ["Invoices may need GST/tax handling and PO approvals; plan approval lead time."],
    checklistRequirements: ["Agenda sign-off", "AV test", "Attendee communications", "Invoice/PO approvals"],
    riskConsiderations: ["AV failure", "Speaker cancellation", "Low attendance"],
    guardrails: [...COMMON_GUARDRAILS],
    validators: ["vendorPayments", "hampers"],
  },
  educational: {
    id: "educational",
    label: "Educational",
    short: "College fests, workshops, hackathons, seminars",
    examples: "College tech fest, React workshop, inter-college hackathon",
    fields: [],
    planningRequirements: [
      "Plan registration/check-in sized to attendance, judging or evaluation criteria where relevant, and trainer/speaker logistics.",
      "Hands-on sessions need power sockets, Wi-Fi capacity and materials per participant.",
    ],
    contextualKnowledge: ["Student events often rely on volunteers and sponsorships; college permissions take time."],
    checklistRequirements: ["College permissions", "Registration form", "Volunteer roster", "Certificates/prizes"],
    riskConsiderations: ["Power/Wi-Fi failure", "Overcrowding", "Speaker no-show"],
    guardrails: [...COMMON_GUARDRAILS],
    validators: [],
  },
  custom: {
    id: "custom",
    label: "Something else",
    short: "Any other occasion — describe it",
    examples: "Reunion, charity run, housewarming",
    fields: ["functions"],
    planningRequirements: ["Infer requirements from the event type and preferences; state assumptions clearly."],
    contextualKnowledge: [],
    checklistRequirements: [],
    riskConsiderations: [],
    guardrails: [...COMMON_GUARDRAILS],
    validators: ["functions"],
  },
};

/** Compact JSON block injected into agent prompts. */
export function profileForPrompt(id: ProfileId): string {
  const p = PROFILES[id];
  return JSON.stringify(
    {
      category: p.label,
      planningRequirements: p.planningRequirements,
      contextualKnowledge: p.contextualKnowledge,
      checklistRequirements: p.checklistRequirements,
      riskConsiderations: p.riskConsiderations,
      guardrails: p.guardrails,
    },
    null,
    1,
  );
}

/** Best-effort category guess from free text (used only when the client sends none). */
export function guessProfile(eventType: string): ProfileId {
  const t = eventType.toLowerCase();
  if (/wedding|shaadi|vivah|nikah|sangeet|mehendi|haldi/.test(t) && /indian|hindu|sikh|punjabi|tamil|telugu|bengali|marathi|gujarati|nikah|shaadi|vivah|sangeet|mehendi|haldi/.test(t)) return "indian_wedding";
  if (/wedding|marriage|reception/.test(t)) return "wedding";
  if (/birthday|anniversary|shower|farewell|party/.test(t)) return "personal";
  if (/puja|pooja|festival|utsav|eid|iftar|diwali|christmas|church|temple|gurpurab|navratri/.test(t)) return "religious_cultural";
  if (/corporate|offsite|conference|launch|team|client|company/.test(t)) return "corporate";
  if (/college|school|fest|workshop|hackathon|seminar|bootcamp|lecture/.test(t)) return "educational";
  return "custom";
}
