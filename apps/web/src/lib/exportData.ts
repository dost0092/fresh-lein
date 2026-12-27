"use client";

const PARTS = [["account", "/api/me"], ["campaigns", "/api/campaigns"], ["replies", "/api/inbox"], ["interested", "/api/leads"], ["doNotContact", "/api/sending/suppress"]] as const;

/** Everything the account can read about itself, in one file. All of it or an error, never half. */
export async function downloadMyData() {
  const parts = await Promise.all(PARTS.map(async ([name, url]) => {
    const r = await fetch(url, { cache: "no-store" });
    if (!r.ok) throw new Error("Some of it didn’t load, so nothing was saved. Try again in a minute.");
    const body = r.status === 204 ? null : await r.json();
    return [name, body && typeof body === "object" && "data" in body ? body.data : body] as const;
  }));
  const day = new Date().toLocaleDateString("en-CA");
  const url = URL.createObjectURL(new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), ...Object.fromEntries(parts) }, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url; a.download = `freshlien-data-${day}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
