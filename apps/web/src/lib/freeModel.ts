import "server-only";

/**
 * Optional free AI for the website scan: Google's Gemini Flash-Lite on its free tier (no card).
 * Set GEMINI_API_KEY (aistudio.google.com) to turn it on. Google may use free-tier prompts to
 * improve its products, so only public homepage text, public business names and the visitor's own line are ever sent.
 * Without the key, or when the daily limit is used up, the scan uses its own rules instead.
 */
const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const key = () => (process.env.GEMINI_API_KEY || "").trim();
export const hasFreeModel = () => Boolean(key());

let pausedUntil = 0;

export async function askFreeModel<T>(system: string, text: string, schema: object, ms = 20_000): Promise<T | null> {
  if (!hasFreeModel() || Date.now() < pausedUntil) return null;
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent`, {
      method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(ms),
      headers: { "x-goog-api-key": key(), "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text }] }],
        generationConfig: { responseMimeType: "application/json", responseJsonSchema: schema },
      }),
    });
    if (!res.ok) {
      if (res.status === 429) pausedUntil = Date.now() + 60_000;
      console.warn(`[scan] Free model: HTTP ${res.status}`);
      return null;
    }
    const data = await res.json() as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
    const out = (data.candidates?.[0]?.content?.parts ?? []).filter(p => !p.thought).map(p => p.text ?? "").join("");
    return out ? JSON.parse(out) as T : null;
  } catch (e) {
    console.warn("[scan] Free model unavailable:", (e as Error).name);
    return null;
  }
}
