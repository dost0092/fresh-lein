// Reads the people and companies out of a spreadsheet saved as CSV, or a plain list.

const EMAIL = /[^\s@<>",;:()]+@(?:[a-z0-9-]+\.)+[a-z]{2,}/gi;
const DOMAIN = /^(?:https?:\/\/)?(?:www\.)?((?:[a-z0-9-]+\.)+[a-z]{2,})(?:\/\S*)?$/i;
/** Blocking one of these would block half the world. */
const SHARED = new Set(["gmail.com", "googlemail.com", "outlook.com", "hotmail.com", "live.com", "yahoo.com", "icloud.com", "me.com", "aol.com", "proton.me", "protonmail.com", "gmx.com", "linkedin.com", "facebook.com", "instagram.com", "x.com", "twitter.com"]);

/** A website counts only when it is alone in its cell, so a sentence with a dot in it is never a company. */
export function readBlockFile(text: string): { emails: string[]; domains: string[] } {
  const emails = new Set((text.match(EMAIL) ?? []).map((e) => e.toLowerCase()));
  const domains = new Set<string>();
  for (const cell of text.split(/[\r\n,;\t]+/)) {
    const domain = DOMAIN.exec(cell.trim().replace(/^"|"$/g, "").trim())?.[1].toLowerCase();
    if (domain && !SHARED.has(domain)) domains.add(domain);
  }
  return { emails: [...emails], domains: [...domains] };
}

/** The server takes up to 500 of each kind and 20,000 characters at a time. */
export function inBatches(list: string[]): string[] {
  const out: string[] = [];
  let now: string[] = [], size = 0;
  for (const item of list) {
    if (now.length && (now.length >= 400 || size + item.length + 1 > 18_000)) { out.push(now.join("\n")); now = []; size = 0; }
    now.push(item); size += item.length + 1;
  }
  if (now.length) out.push(now.join("\n"));
  return out;
}
