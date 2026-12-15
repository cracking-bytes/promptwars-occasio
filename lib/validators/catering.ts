/**
 * Food paid for twice: a venue whose price already includes food (an Indian banquet/lawn priced "per plate", or a line
 * that says so) plus a separate catering line — or a second food-inclusive venue line — for the same guests.
 *
 * Objective, not a judgement: both lines are in the plan, for the same function (or one isn't tied to a function).
 * The finding is filed under the CATERING line's task, because that's the task the correction loop rewrites — the fix
 * (drop the line, or keep only extras) is then within reach of the revision instead of locked in another task.
 */
import type { BudgetLine, EventInput, EventPlan, ValidationFinding } from "../schemas";
import { type Catalog, findVendor } from "../catalog";
import { fmtMoney } from "./money";

const VENUE_WORDS = /\b(venue|banquet|hall|lawns?|marriage garden|garden|resort|palace|farm ?house|haveli|hotel)\b/i;
/** Guest stays aren't venue bookings. */
const STAY_WORDS = /\b(stay|accommodation|rooms?|hotel block|lodging|room block)\b/i;
const FOOD_INCLUDED =
  /\b(incl\w*|inclusive of|with)\b\.?[^;,]{0,15}\b(catering|food|meals?|buffet|dinner|lunch|menu)\b|(\band\b|\bplus\b|&|\+)\s*(in-house\s+)?(catering|food|meals?)\b|\bper[ -]?plate\b|\bfood package\b|\b(veg|non-veg|jain) package\b|\ball[- ]inclusive\b/i;
const FOOD_EXCLUDED = /\b(excl\w*|without|no)\b\.?[^;,]{0,25}\b(catering|food|meals?)\b|\b(rental only|venue only|dry rental|space only)\b/i;
const CATERING_WORDS = /\b(cater\w*|food|meals?|buffet|dinner|lunch|breakfast|brunch|plates?|menu)\b/i;
/** Legitimate add-ons next to an in-house menu. */
const EXTRAS = /\b(cake|bar|beverages?|drinks|liquor|alcohol|mocktails?|tea|coffee|counters?|desserts?|sweets?|mithai|paan|ice[- ]?cream|chaat|staff|crew|vendors?|volunteers?|drivers?|tasting|water)\b/i;

const norm = (s: string) => s.toLowerCase().trim();

/** Why this line's price includes food, or null if it doesn't (as far as the plan shows). */
function foodIncluded(l: BudgetLine, catalog: Catalog): string | null {
  const v = l.sourceId ? findVendor(catalog, l.sourceId) : undefined;
  if (v) return v.category === "venue" && v.priceType === "per_plate" ? `${v.name} is listed per plate, so its price includes food` : null;
  const name = `${l.category} ${l.item}`;
  if (!VENUE_WORDS.test(name) || STAY_WORDS.test(name)) return null;
  const text = `${l.item} ${l.basis}`;
  if (FOOD_EXCLUDED.test(text) || !FOOD_INCLUDED.test(text)) return null;
  return `"${l.item}" is budgeted as including food`;
}

function isSeparateCatering(l: BudgetLine, catalog: Catalog): boolean {
  if (l.amount <= 0) return false;
  const v = l.sourceId ? findVendor(catalog, l.sourceId) : undefined;
  if (v) return v.category === "caterer" && !EXTRAS.test(l.item);
  const name = `${l.category} ${l.item}`;
  if (VENUE_WORDS.test(l.item) && !/cater/i.test(l.item)) return false; // a venue line, not a food line
  return CATERING_WORDS.test(name) && !EXTRAS.test(l.item);
}

export function checkDoubleCatering(plan: EventPlan, input: EventInput, catalog: Catalog): ValidationFinding[] {
  const lines = plan.budget.lines;
  const venues = lines.map((l) => ({ l, why: foodIncluded(l, catalog) })).filter((x): x is { l: BudgetLine; why: string } => x.why !== null);
  if (!venues.length) return [];
  const m = (n: number) => fmtMoney(n, input.currency);
  const out: ValidationFinding[] = [];
  const sameGuests = (a: BudgetLine, b: BudgetLine) => !a.function || !b.function || norm(a.function) === norm(b.function);
  // two food-inclusive venue lines for the same guests: the menu is in both prices
  venues.forEach((v, i) => {
    const earlier = venues.slice(0, i).find((u) => sameGuests(u.l, v.l));
    if (!earlier) return;
    out.push({
      code: "CATERING_DOUBLE_COUNTED",
      severity: "major",
      taskId: v.l.taskId,
      message: `"${v.l.item}" and "${earlier.l.item}" both include food for the same guests.`,
      evidence: `${earlier.why}; ${v.why} (${earlier.l.id} ${m(earlier.l.amount)} + ${v.l.id} ${m(v.l.amount)})`,
      suggestedFix: `Keep one food-inclusive venue booking per function: remove "${v.l.item}", or tag each line with the function it is for.`,
      kind: "rule",
    });
  });
  for (const c of lines) {
    if (venues.some((v) => v.l.id === c.id) || !isSeparateCatering(c, catalog)) continue;
    // same guests: same function, or either line covers the whole event
    const hit = venues.find((v) => sameGuests(v.l, c));
    if (!hit) continue;
    const scope = c.function || hit.l.function ? ` for ${c.function || hit.l.function}` : "";
    out.push({
      code: "CATERING_DOUBLE_COUNTED",
      severity: "major",
      taskId: c.taskId,
      message: `"${c.item}" pays for food${scope} that "${hit.l.item}" already includes.`,
      evidence: `${hit.why}; ${c.id} adds ${m(c.amount)} of catering on top (${hit.l.id} ${m(hit.l.amount)})`,
      suggestedFix: `Remove "${c.item}" or cut it to extras the venue doesn't serve (a live counter, cake, bar)${
        hit.l.sourceId
          ? `, or replace the per-plate listing in "${hit.l.item}" with a rental-only estimate (no sourceId, "rental only" in its item).`
          : `, or book the venue without food and write "rental only" in "${hit.l.item}".`
      }`,
      kind: "rule",
    });
  }
  return out;
}
