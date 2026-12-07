// The kinds of firms FreshLien users pitch, sell to and partner with: investors, funds and
// real-estate firms. Logos are public-domain files from Wikimedia Commons (Y Combinator's mark is
// from Simple Icons, CC0); the marks are trademarks of their owners. Shown as the firms our users
// reach, never as customers or endorsements. Sources: public/photos/CREDITS.md.
export type Firm = { name: string; sector: string; src: string; w: number; h: number; label?: string };

export const FIRMS: Firm[] = [
  { name: "Y Combinator", sector: "Accelerator", src: "/logos/ycombinator.svg", w: 24, h: 24, label: "Y Combinator" },
  { name: "CBRE", sector: "Commercial real estate", src: "/logos/cbre.svg", w: 196, h: 52 },
  { name: "Sequoia Capital", sector: "Venture capital", src: "/logos/sequoia.svg", w: 619, h: 81 },
  { name: "Blackstone", sector: "Private equity & real estate", src: "/logos/blackstone.svg", w: 521, h: 119 },
  { name: "JLL", sector: "Real estate services", src: "/logos/jll.svg", w: 625, h: 278 },
  { name: "Andreessen Horowitz", sector: "Venture capital", src: "/logos/a16z.svg", w: 436, h: 100 },
  { name: "Knight Frank", sector: "Property consultancy", src: "/logos/knight-frank.svg", w: 329, h: 135 },
  { name: "KKR", sector: "Private equity", src: "/logos/kkr.svg", w: 2133, h: 531 },
  { name: "RE/MAX", sector: "Residential brokerage", src: "/logos/remax.svg", w: 2038, h: 375 },
  { name: "Accel", sector: "Venture capital", src: "/logos/accel.svg", w: 2683, h: 860 },
  { name: "Savills", sector: "Real estate services", src: "/logos/savills.svg", w: 1042, h: 1042 },
  { name: "The Carlyle Group", sector: "Private equity", src: "/logos/carlyle.svg", w: 604, h: 130 },
  { name: "Keller Williams", sector: "Residential brokerage", src: "/logos/keller-williams.svg", w: 359, h: 164 },
  { name: "Lightspeed", sector: "Venture capital", src: "/logos/lightspeed.svg", w: 1250, h: 253 },
  { name: "Cushman & Wakefield", sector: "Commercial real estate", src: "/logos/cushman-wakefield.svg", w: 507, h: 109 },
  { name: "Brookfield", sector: "Asset management", src: "/logos/brookfield.svg", w: 625, h: 94 },
  { name: "500 Global", sector: "Seed investor", src: "/logos/500global.svg", w: 292, h: 100 },
  { name: "Colliers", sector: "Real estate services", src: "/logos/colliers.svg", w: 423, h: 241 },
  { name: "SoftBank Vision Fund", sector: "Growth investor", src: "/logos/softbank-vision-fund.svg", w: 935, h: 78 },
  { name: "Coldwell Banker", sector: "Residential brokerage", src: "/logos/coldwell-banker.svg", w: 1025, h: 140 },
];
