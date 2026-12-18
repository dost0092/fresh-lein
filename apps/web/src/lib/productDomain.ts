// A lookup key, never a URL to fetch. Discard paths, tracking and fragments.
export function productDomain(raw: string): string {
  if (typeof raw !== "string") return "";
  const input = raw.trim();
  if (!input || input.length > 4096 || /[\s\\]/.test(input)) return "";
  const bare = input.replace(/^https?:\/\//i, "");
  if (!bare || /[:@%]/.test(bare.split(/[/?#]/)[0]) || bare.startsWith("/")) return "";
  try {
    const host = new URL("https://" + bare).hostname.replace(/^www\./, "").replace(/\.$/, "");
    if (host.length > 253 || !/\.(?:[a-z]{2,63}|xn--[a-z0-9-]+)$/.test(host)) return "";
    if (/\.(?:internal|localhost|test|example|local|invalid|onion|arpa|lan|home)$/.test(host)) return "";
    return host.split(".").every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) ? host : "";
  } catch {
    return "";
  }
}
