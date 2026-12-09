// Connectivity smoke test: one tiny structured-output call per candidate model.
import { GoogleGenAI } from "@google/genai";
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const models = process.argv.slice(2);
for (const model of models) {
  const t = Date.now();
  try {
    const r = await ai.models.generateContent({
      model,
      contents: "Return a JSON object with a field ok=true and three event types.",
      config: { thinkingConfig: process.env.TL ? { thinkingLevel: process.env.TL } : undefined, responseMimeType: "application/json", responseJsonSchema: { type: "object", properties: { ok: { type: "boolean" }, types: { type: "array", items: { type: "string" } } }, required: ["ok", "types"] } },
    });
    console.log(model, "OK", Date.now() - t, "ms", r.text.slice(0, 100));
  } catch (e) {
    console.log(model, "FAIL", Date.now() - t, "ms", String(e.message).slice(0, 160));
  }
}
