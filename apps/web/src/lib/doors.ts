import "server-only";
import { marketSize } from "./marketSize";
import { inferAudience } from "./scanAudience";
import { featuredSolutions } from "./site";

/** One door on the homepage street: a kind of buyer, and the first email FreshLien would write to them. */
export type Door = { id: string; photo: string; ratio: number; arch?: boolean; who: string; ask: string; count?: string; lines: string[] };

// A made-up booking app. Who to write to, how many there are and the email come from the scan itself.
const SAID = "We run online booking with text reminders, so fewer clients miss their appointment.";

// A made-up security firm writing to a startup's founder.
const STARTUP = ["Are bigger customers asking for a security review before they sign? We get small AI teams ready for SOC 2 and help answer the questionnaires.", "Could I send you our checklist?"];

const PHOTO = {
  oak: { photo: "oak", ratio: 434 / 880 },
  navy: { photo: "navy", ratio: 336 / 880, arch: true },
  pink: { photo: "pink", ratio: 390 / 880 },
  signal: { photo: "signal", ratio: 363 / 880 },
  lagoon: { photo: "lagoon", ratio: 353 / 880 },
  mint: { photo: "mint", ratio: 453 / 880 },
  ruby: { photo: "ruby", ratio: 290 / 880 },
};

export function doors(): { street: Door[]; source: string } {
  const a = inferAudience({ domain: "", name: "Booking app", title: "", description: SAID, headings: [], text: SAID, logo: null, industry: null, location: null, size: null, funding: null, reachable: true, said: SAID }, "United States");
  const market = marketSize(a.segments);
  const shop = (find: RegExp, who: string, look: (typeof PHOTO)[keyof typeof PHOTO]): Door[] => {
    const i = a.segments.findIndex(g => find.test(g.name));
    if (i < 0) return [];
    const lines = [a.segments[i].angle?.opening ?? "", `${a.oneLiner.replace(/[.!?]+$/, "")}.`].filter(Boolean);
    const count = market?.each[i];
    return [{ id: look.photo, ...look, who, ask: a.segments[i].titles.join(" or "), count: count ? count.toLocaleString("en-US") : undefined, lines }];
  };
  const job = (at: number, who: string, look: (typeof PHOTO)[keyof typeof PHOTO]): Door => {
    const { email } = featuredSolutions[at];
    return { id: look.photo, ...look, who, ask: email.recipient, lines: [email.opening, email.ask] };
  };
  return {
    source: market ? `Businesses in ${market.place}. ${market.source}.` : "",
    // Investors stand in the middle, with the other two main jobs on either side of them.
    street: [
      job(1, "Finance teams", PHOTO.oak),
      ...shop(/clinic/i, "Medical", PHOTO.signal),
      job(3, "Property buyers", PHOTO.navy),
      job(2, "Investors", PHOTO.lagoon),
      { id: "ruby", ...PHOTO.ruby, who: "AI startups", ask: "Founder", lines: STARTUP },
      ...shop(/gym/i, "Gyms", PHOTO.mint),
      ...shop(/salon/i, "Salons", PHOTO.pink),
    ],
  };
}
