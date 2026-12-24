/** Never scanned, never a campaign's website, never written to. Add more without a code change:
 *  FRESHLIEN_BLOCKED_DOMAINS="a.com,b.io" (that list also stops sign-in). */
export const NEVER = ["litehaus.co", "zoneomics.com"];
const extra = () => (process.env.FRESHLIEN_BLOCKED_DOMAINS ?? "").split(",").map(d => d.trim().toLowerCase()).filter(Boolean);
export const isClosedDomain = (domain: string) => {
  const d = domain.toLowerCase();
  return [...NEVER, ...extra()].some(x => d === x || d.endsWith(`.${x}`));
};

export const CLOSED_MESSAGE = "We can’t work with that website. Enter your own company’s.";
