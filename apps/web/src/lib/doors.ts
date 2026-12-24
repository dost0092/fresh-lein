import "server-only";
import { marketSize } from "./marketSize";
import { draftFor, inferAudience } from "./scanAudience";
import { featuredSolutions } from "./site";

/** One door on the homepage street: a kind of buyer, and the first email FreshLien would write to them. */
export type Door = { id: string; photo: string; ratio: number; arch?: boolean; who: string; ask: string; count?: string; lines: string[] };

// A made-up booking app. Who to write to, how many there are and the email come from the scan itself.
const SAID = "We run online booking with text reminders, so fewer clients miss their appointment.";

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
    const [, question, offer] = draftFor(a, a.segments[i]).body.split("\n\n");
    const count = market?.each[i];
    return [{ id: look.photo, ...look, who, ask: a.segments[i].titles.join(" or "), count: count ? count.toLocaleString("en-US") : undefined, lines: [question, offer] }];
  };
  const job = (at: number, who: string, look: (typeof PHOTO)[keyof typeof PHOTO]): Door => {
    const { email } = featuredSolutions[at];
    return { id: look.photo, ...look, who, ask: email.recipient, lines: [email.opening, email.ask] };
  };
  return {
    source: market ? `Businesses in ${market.place}. ${market.source}.` : "",
    street: [
      ...shop(/dental/i, "Dentists", PHOTO.oak),
      job(3, "Property buyers", PHOTO.navy),
      ...shop(/salon/i, "Salons", PHOTO.pink),
      ...shop(/clinic/i, "Clinics", PHOTO.signal),
      job(2, "Investors", PHOTO.lagoon),
      ...shop(/gym/i, "Gyms", PHOTO.mint),
      job(1, "Finance teams", PHOTO.ruby),
    ],
  };
}
