// Proof slots on the front page: backers, customer logos, partners, testimonials and events.
// Each list starts empty. A section only appears on the live site once its list has real
// entries — nothing here is ever invented. In development the empty slots show as dashed
// placeholders so you can see where each one goes.
//
// To fill one: add entries below (logos go in /public/proof/), then deploy.

export type ProofLogo = { name: string; src: string; href?: string };

export type Partner = {
  name: string;
  body: string;
  stats: { label: string; value: string }[]; // up to 4, e.g. Portfolio, Region, Focus, Founded
  href?: string;
  image?: string;
};

export type Testimonial = {
  name: string;
  role: string; // "Founder, Acme"
  quote: string;
  photo: string; // square, black and white looks best
  stat?: { label: string; value: string }; // e.g. { label: "Raised", value: "$1.5M" }
};

export type EventItem = {
  title: string;
  body: string;
  date: string; // "Jan 14, 2027"
  href: string;
  image?: string;
};

export const backers: ProofLogo[] = [];
export const customers: ProofLogo[] = [];
// Anonymous client history supplied by the founder, separate from product adoption.
export const founderClients = [
  { region: "Europe", count: "5+", label: "startups", art: "europe" },
  { region: "United States", count: "10+", label: "clients", art: "usa" },
  { region: "Dubai", count: "20+", label: "real estate clients", art: "dubai" },
] as const;

export const partners: Partner[] = [];
export const testimonials: Testimonial[] = [];
export const events: EventItem[] = [];

/** Show dashed placeholder slots where proof is still missing. Off by default so local
 *  previews look like the live site; set NEXT_PUBLIC_SHOW_PROOF_SLOTS=1 to see them. */
export const showSlots = process.env.NEXT_PUBLIC_SHOW_PROOF_SLOTS === "1";
