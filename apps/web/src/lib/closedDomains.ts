/** Never scanned, and never shown as a lead (competitors and domains closed to FreshLien). */
const NEVER = ["litehaus.co", "zoneomics.com"];
const extra = () => (process.env.FRESHLIEN_BLOCKED_DOMAINS ?? "").split(",").map(d => d.trim().toLowerCase()).filter(Boolean);
export const isClosedDomain = (domain: string) => {
  const d = domain.toLowerCase();
  return [...NEVER, ...extra()].some(x => d === x || d.endsWith(`.${x}`));
};
