import { describe, expect, it } from "vitest";
import { EMPTY_FORM, exampleCollege, exampleWedding, toPayload, validate } from "@/lib/planForm";
import { EventInputSchema, checkInputConsistency } from "@/lib/schemas";
import { funnyError } from "@/lib/funnyError";

const TODAY = "2026-12-09";

describe("planner form", () => {
  it("both examples are valid on the client and accepted by the server schema", () => {
    for (const ex of [exampleWedding(TODAY), exampleCollege(TODAY)]) {
      expect(validate(ex, TODAY)).toEqual({});
      const parsed = EventInputSchema.parse(toPayload(ex));
      expect(checkInputConsistency(parsed, TODAY)).toEqual([]);
    }
  });
  it("flags missing essentials with friendly messages", () => {
    const e = validate(EMPTY_FORM, TODAY);
    expect(Object.keys(e)).toEqual(expect.arrayContaining(["eventType", "eventDate", "budget", "guests"]));
  });
  it("catches function mistakes before they reach the server", () => {
    const w = exampleWedding(TODAY);
    expect(validate({ ...w, functions: [...w.functions, { ...w.functions[0] }] }, TODAY).functions).toMatch(/twice/);
    expect(validate({ ...w, functions: [{ name: "Reception", day: "9", guests: "10", budget: "" }] }, TODAY).functions).toMatch(/day between/);
    expect(validate({ ...w, budget: "100" }, TODAY).functions).toMatch(/more than the total/);
  });
  it("only sends hamper details when hampers are switched on", () => {
    const w = exampleWedding(TODAY);
    expect(toPayload({ ...w, wantsHampers: false }).hamperCount).toBe(0);
    expect(toPayload(w).hamperCount).toBe(350);
  });
});

describe("funny error messages", () => {
  it("maps each failure to a matching headline, with a sensible default", () => {
    expect(funnyError("AI provider rate limit reached. Please retry in a minute.").title).toMatch(/chai/);
    expect(funnyError("AI provider is unavailable right now.").title).toMatch(/baraat/);
    expect(funnyError("The workhorse agent returned malformed output twice").title).toMatch(/crayon/);
    expect(funnyError("something odd").title).toMatch(/didn't go to plan/);
  });
});
