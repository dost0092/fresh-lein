// Who buys from whom. Used by the website scan so that any business, from a SaaS to a bakery,
// gets buyer groups to start from. Works without an AI key; an AI read replaces it when there is one.

export type BuyerKind = keyof typeof BUYERS;
type Buyer = { name: string; titles: string[]; signal: string; match: RegExp };

/** Groups of real businesses. The keys match lib/businesses.json. */
export const BUYERS = {
  dental: { name: "Dental practices", titles: ["Practice Manager", "Practice Owner"], signal: "Accept new patients", match: /dent(al|ist)|orthodont/i },
  clinic: { name: "Medical clinics", titles: ["Practice Manager", "Clinic Director"], signal: "Run appointments every day", match: /clinic|medical|healthcare|doctor|physio|hospital|med ?spa/i },
  restaurant: { name: "Independent restaurants", titles: ["Owner", "General Manager"], signal: "Serve guests every day", match: /restaurant|dining|food service|hospitality/i },
  cafe: { name: "Cafés and coffee shops", titles: ["Owner", "Store Manager"], signal: "Run a busy counter", match: /caf[eé]|coffee/i },
  hotel: { name: "Hotels", titles: ["General Manager", "Operations Manager"], signal: "Host guests and events", match: /hotel|resort|lodging/i },
  estate: { name: "Real estate agencies", titles: ["Broker", "Managing Director"], signal: "List properties for sale or rent", match: /real.?estate|estate agen|brokerage|realtor/i },
  property: { name: "Property managers", titles: ["Property Manager", "Managing Director"], signal: "Manage rental portfolios", match: /property manag|landlord|facilit/i },
  law: { name: "Law firms", titles: ["Managing Partner", "Office Manager"], signal: "Handle client cases", match: /law|legal|attorney|solicitor/i },
  accounting: { name: "Accounting firms", titles: ["Managing Partner", "Practice Manager"], signal: "Manage client accounts", match: /account(ing|ant)|bookkeep|tax/i },
  recruiting: { name: "Recruiting agencies", titles: ["Managing Director", "Recruitment Director"], signal: "Fill roles for clients", match: /recruit|staffing|talent agen/i },
  software: { name: "Software and IT companies", titles: ["Founder", "Head of Operations"], signal: "Build or run software for clients", match: /software|saas|\bit\b|tech|startup|developer|engineering team|product team|cloud/i },
  agency: { name: "Marketing and creative agencies", titles: ["Agency Owner", "Managing Director"], signal: "Deliver projects for several clients", match: /agenc(y|ies)|marketing|creative|advertis|design studio/i },
  architect: { name: "Architecture and engineering firms", titles: ["Principal", "Studio Director"], signal: "Plan and deliver building projects", match: /architect|engineering firm|interior design/i },
  insurance: { name: "Insurance agencies", titles: ["Agency Owner", "Principal"], signal: "Serve policyholders locally", match: /insur/i },
  consulting: { name: "Consulting firms", titles: ["Managing Partner", "Operations Director"], signal: "Run client engagements", match: /consult|professional service|advisory/i },
  logistics: { name: "Logistics and moving companies", titles: ["Operations Manager", "Logistics Director"], signal: "Move goods for customers", match: /logistic|freight|warehouse|courier|moving|distribut|shipping|fleet/i },
  finance: { name: "Financial firms", titles: ["Chief Operating Officer", "Finance Director"], signal: "Manage money for clients", match: /financ|bank|wealth|lend|credit|fintech/i },
  gym: { name: "Gyms and fitness studios", titles: ["Owner", "General Manager"], signal: "Sell memberships or classes", match: /gym|fitness|yoga|sport/i },
  school: { name: "Schools and colleges", titles: ["Head of Operations", "Principal"], signal: "Run classes and events", match: /school|colleg|universit|educat|training/i },
  childcare: { name: "Nurseries and childcare centers", titles: ["Director", "Owner"], signal: "Care for children every weekday", match: /nurser|childcare|daycare|kindergarten|preschool/i },
  coworking: { name: "Coworking spaces", titles: ["Community Manager", "Founder"], signal: "Host teams and events", match: /cowork|office space|flexible office/i },
  venue: { name: "Event venues", titles: ["Events Manager", "Venue Manager"], signal: "Host private and public events", match: /venue|event|wedding|conference|theat/i },
  garage: { name: "Auto repair shops", titles: ["Owner", "Service Manager"], signal: "Repair vehicles daily", match: /auto(motive)? (repair|shop|service)|garage|mechanic|collision/i },
  dealer: { name: "Car dealerships", titles: ["General Manager", "Sales Manager"], signal: "Sell cars locally", match: /dealer|car sales/i },
  beauty: { name: "Salons and beauty studios", titles: ["Owner", "Salon Manager"], signal: "Take bookings every day", match: /salon|beauty|spa\b|barber|cosmetic/i },
  fashion: { name: "Fashion and accessory stores", titles: ["Owner", "Buyer"], signal: "Stock independent brands", match: /fashion|clothing|apparel|boutique|jewel|shoe/i },
  home: { name: "Home and furniture stores", titles: ["Owner", "Buyer"], signal: "Sell products for the home", match: /furniture|home ?(goods|ware|decor)|interior/i },
  grocery: { name: "Grocery and specialty food stores", titles: ["Owner", "Buyer"], signal: "Stock food and drink", match: /grocer|supermarket|food (store|retail)|deli\b/i },
  bakery: { name: "Bakeries", titles: ["Owner", "Head Baker"], signal: "Bake and sell daily", match: /baker|pastry|confection/i },
  pet: { name: "Vets and pet stores", titles: ["Practice Manager", "Owner"], signal: "Serve local pet owners", match: /\bvet|pet\b|animal/i },
  pharmacy: { name: "Pharmacies", titles: ["Pharmacy Manager", "Owner"], signal: "Serve patients locally", match: /pharmac|chemist/i },
  nonprofit: { name: "Nonprofits and associations", titles: ["Executive Director", "Operations Manager"], signal: "Run programs and events", match: /non.?profit|charit|\bngo|association|foundation|public sector|government/i },
  builder: { name: "Construction companies", titles: ["Owner", "Project Manager"], signal: "Run several job sites", match: /construct|contractor|builder|roof/i },
  trades: { name: "Plumbers, electricians and HVAC firms", titles: ["Owner", "Office Manager"], signal: "Send crews to customers", match: /plumb|electric(al|ian)|hvac|trades|home service|field service/i },
  travel: { name: "Travel agencies", titles: ["Owner", "Operations Manager"], signal: "Plan trips for clients", match: /travel|tour/i },
  museum: { name: "Museums and galleries", titles: ["Director", "Head of Visitor Services"], signal: "Welcome visitors", match: /museum|galler/i },
  maker: { name: "Manufacturers and workshops", titles: ["Operations Manager", "Plant Manager"], signal: "Make products on site", match: /manufactur|factory|industrial|plant|producer|brewer/i },
  gift: { name: "Gift, book and hobby stores", titles: ["Owner", "Buyer"], signal: "Stock independent products", match: /gift|book ?(shop|store)|statione|toy|hobby/i },
  electronics: { name: "Electronics stores", titles: ["Owner", "Buyer"], signal: "Sell devices and accessories", match: /electronic|gadget|phone (shop|store)/i },
  company: { name: "Local offices", titles: ["Office Manager", "Operations Manager"], signal: "Run an office team", match: /office|corporate|employer|business(es)?|compan(y|ies)|enterprise/i },
} satisfies Record<string, Buyer>;

/** The closest group of businesses for a segment, named by us or by a model. */
export function buyerKind(name: string, search = ""): BuyerKind | null {
  const keys = Object.keys(BUYERS) as BuyerKind[];
  return keys.find(k => BUYERS[k].name.toLowerCase() === name.toLowerCase())
    ?? keys.find(k => BUYERS[k].match.test(name)) ?? keys.find(k => BUYERS[k].match.test(search)) ?? null;
}

/** What a website sells: words that give it away, a short label, the job it helps with, and who buys. */
type Seller = [words: RegExp, category: string, task: string, buyers: BuyerKind[]];

const SELLERS: Seller[] = [
  // Software and online tools
  [/recruit(ing|ment)|applicant tracking|candidates?\b|hiring|interview notes|job board/gi, "Hiring", "hiring and candidate screening", ["recruiting", "software", "consulting", "clinic"]],
  [/payroll|\bhr\b|human resources|employee (engagement|benefits|onboarding)|workforce|people ops/gi, "HR and people", "payroll and staff admin", ["company", "software", "restaurant", "clinic"]],
  [/payments?\b|checkout|billing|invoic\w+|point of sale|\bpos\b|merchant/gi, "Payments and billing", "taking payments and sending invoices", ["software", "restaurant", "fashion", "travel"]],
  [/accounting|bookkeep\w*|expense|tax (filing|returns?)|financial report\w*|month.end/gi, "Accounting", "month-end bookkeeping", ["accounting", "agency", "restaurant", "builder"]],
  [/\bcrm\b|sales (team|pipeline|reps?)|lead gen\w*|prospect\w*|outbound/gi, "Sales tools", "finding and following up with leads", ["agency", "software", "estate", "insurance"]],
  [/\bseo\b|social media|content (creation|marketing)|ad campaigns?|marketing|branding|newsletters?|email campaigns?/gi, "Marketing", "bringing in new customers", ["agency", "dental", "estate", "gym"]],
  [/customer (support|service)|help ?desk|chat ?bots?|live chat|tickets|contact center/gi, "Customer support", "answering customer questions", ["hotel", "travel", "software", "electronics"]],
  [/project management|task management|collaborat\w+|workspace|docs?, projects|knowledge base|wikis?|productivity|meeting notes|whiteboard/gi, "Team productivity", "keeping projects and notes in one place", ["agency", "software", "consulting", "architect"]],
  [/cyber ?security|vulnerabilit\w+|compliance|soc ?2|penetration|threats?\b|identity|zero trust/gi, "Security and compliance", "keeping client data secure", ["finance", "law", "software", "clinic"]],
  [/\bapis?\b|developers?|devops|deploy\w*|databases?|open.source|cloud (platform|infrastructure)|hosting|observability|\bsdk\b|codebase/gi, "Developer tools", "building and running software", ["software", "agency", "finance", "consulting"]],
  [/analytics|dashboards?|business intelligence|data (platform|warehouse|pipeline)|reporting/gi, "Data and analytics", "pulling reports together", ["software", "agency", "finance", "logistics"]],
  [/\bai\b|artificial intelligence|machine learning|\bllms?\b|agents?\b|automat\w+|workflows?/gi, "AI and automation", "repetitive admin work", ["software", "agency", "consulting", "law"]],
  [/software reviews?|marketplace for software|compare software|review platform/gi, "Software reviews", "getting found by software buyers", ["software", "agency", "consulting", "finance"]],
  [/scheduling|appointments?|bookings?|reservations?|calendar/gi, "Scheduling", "bookings and no-shows", ["dental", "beauty", "clinic", "gym"]],
  [/e.?signature|contracts?|agreements?|document (management|automation)|paperwork/gi, "Documents and contracts", "contracts and paperwork", ["law", "estate", "property", "recruiting"]],
  [/e.?commerce|online stores?|shopify|storefront|dropship\w*|fulfil?ment|inventory|online shopping|shop online|retailer|low prices/gi, "Online retail", "stock and online orders", ["fashion", "home", "gift", "grocery"]],
  [/video (editing|platform|production)|design tool|graphic design|templates|illustration|photo ?editing|animation/gi, "Creative tools", "producing visuals for clients", ["agency", "estate", "architect", "venue"]],
  [/surveys?|user research|feedback|usability|product (teams?|managers?)/gi, "Customer research", "collecting customer feedback", ["software", "agency", "consulting", "hotel"]],
  // Services
  [/law firms?|attorneys?|solicitors?|lawyers?|legal (advice|services|counsel|technology|tech|software|ai|teams?)|litigation|immigration/gi, "Legal services", "contracts and disputes", ["estate", "builder", "software", "restaurant"]],
  [/consult(ing|ancy|ants?)|advisory|strategy|transformation|coaching|leadership/gi, "Consulting", "planning a change without extra staff", ["software", "maker", "nonprofit", "finance"]],
  [/web ?(design|development)|app development|software development|digital agency|creative agency|design studio/gi, "Web and design services", "keeping the website up to date", ["law", "dental", "restaurant", "builder"]],
  [/insurance|coverage|underwrit\w+|policyholders?/gi, "Insurance", "reviewing business cover", ["builder", "restaurant", "logistics", "property"]],
  [/loans?\b|lending|mortgages?|business (funding|finance|credit)|wealth|invest(ing|ments?|ors?)\b|\bbank(ing)?\b|crypto|trading/gi, "Finance", "funding and cash flow", ["estate", "builder", "accounting", "dealer"]],
  [/clean(ing|ers?)\b|janitorial|housekeeping|laundry|waste|pest control/gi, "Cleaning and upkeep", "keeping the premises clean", ["property", "clinic", "gym", "school"]],
  [/security guards?|cctv|surveillance|alarm systems?|access control/gi, "Premises security", "security at the premises", ["property", "hotel", "dealer", "school"]],
  [/printing|signage|packag\w+|labels?|promotional products|merch(andise)?/gi, "Print and packaging", "packaging and signage orders", ["bakery", "fashion", "gift", "maker"]],
  [/translation|locali[sz]ation|interpreters?|language services/gi, "Languages", "working across languages", ["law", "travel", "school", "software"]],
  [/courses?\b|e.?learning|training|certificat\w+|bootcamps?|tutor\w*|students?|curriculum|\blms\b|learn (a )?(new )?languages?|language learning/gi, "Training and education", "training new staff", ["school", "consulting", "clinic", "nonprofit"]],
  [/virtual assistants?|outsourc\w+|\bbpo\b|call cent(er|re)|answering service/gi, "Outsourced support", "covering calls and admin", ["dental", "law", "estate", "trades"]],
  // Property, building, transport
  [/real estate|property (search|listings?|investment)|homes? for (sale|rent)|apartments?|villas?|off.plan|realtors?|rentals?/gi, "Real estate", "finding buyers and tenants", ["estate", "property", "finance", "law"]],
  [/property management|tenants?|landlords?|facilit(y|ies) management/gi, "Property management", "tenant requests across buildings", ["property", "estate", "coworking", "hotel"]],
  [/construction|contractors?|renovat\w+|remodel\w*|roofing|builders?|landscap\w+|flooring|concrete/gi, "Construction", "finding a reliable contractor", ["property", "architect", "hotel", "restaurant"]],
  [/plumb\w+|\bhvac\b|heating|air condition\w+|electricians?|boilers?/gi, "Building services", "repairs and maintenance", ["property", "restaurant", "hotel", "school"]],
  [/solar|renewable|energy (efficien\w+|storage|management)|\bev charg\w+|carbon|sustainab\w+/gi, "Energy", "energy bills", ["maker", "hotel", "grocery", "property"]],
  [/architect(s|ure|ural)?\b|interior design\w*|floor ?plans?/gi, "Architecture and interiors", "planning a fit-out", ["builder", "hotel", "restaurant", "coworking"]],
  [/logistics|freight|shipping|couriers?|warehous\w+|supply chain|fleet|last.mile|trucking|deliver(y|ies)/gi, "Logistics", "deliveries and freight", ["maker", "home", "grocery", "logistics"]],
  [/car (repair|rental|wash)|auto(motive)?\b|vehicles?|tyres?|tires?|mechanics?|motorcycles?/gi, "Automotive", "keeping vehicles on the road", ["garage", "dealer", "logistics", "trades"]],
  // Health, food, retail, leisure
  [/dent(al|ists?)|orthodont\w*|zahnarzt|dentiste|dentista/gi, "Dental care", "staff dental benefits", ["company", "school", "software", "hotel"]],
  [/medical devices?|clinical|patients?|telehealth|\behr\b|healthcare|hospitals?|physicians?|biotech|pharma\w*/gi, "Healthcare", "patient admin", ["clinic", "dental", "pharmacy", "insurance"]],
  [/wellness|therap(y|ist|ists)|mental health|physio\w*|massage|supplements?|nutrition|skincare|vitamins?/gi, "Health and wellness", "staff and member wellbeing", ["gym", "beauty", "pharmacy", "hotel"]],
  [/fitness|gyms?\b|yoga|pilates|personal train\w*|workouts?|sportswear/gi, "Fitness", "staff or guest fitness perks", ["company", "hotel", "coworking", "school"]],
  [/salons?\b|haircuts?|barbers?|nails?\b|cosmetics?|makeup|beauty|perfumes?/gi, "Beauty", "beauty products and guest perks", ["beauty", "hotel", "pharmacy", "gift"]],
  [/baker(y|ies)|cakes?\b|pastr(y|ies)|bread|cookies? (delivered|gift|box)|desserts?|chocolates?|bäckerei|boulangerie|panader[ií]a/gi, "Baked goods", "pastries for guests and meetings", ["cafe", "hotel", "venue", "company"]],
  [/coffee|roaster\w*|espresso|\bteas?\b/gi, "Coffee and tea", "coffee supply", ["cafe", "company", "hotel", "coworking"]],
  [/cater\w*|meal prep|food service|chef|private dining/gi, "Catering", "catering for meetings and events", ["venue", "company", "coworking", "school"]],
  [/restaurants?|\bmenus?\b|pizza|burgers?|sushi|dine|takeaway|cuisine|ristorante|restaurante|sandwich(es)?|breakfast|lunch|fast food/gi, "Restaurant", "team lunches and group bookings", ["company", "hotel", "venue", "travel"]],
  [/snacks?|beverages?|wines?\b|beers?\b|brewery|organic food|sauces?|juice|gourmet|spirits\b/gi, "Food and drink", "finding new products to stock", ["grocery", "restaurant", "hotel", "cafe"]],
  [/furniture|sofas?|mattress\w*|home decor|lighting|rugs?\b|kitchens?\b/gi, "Furniture and home", "furnishing rooms", ["hotel", "architect", "home", "coworking"]],
  [/clothing|apparel|fashion|shoes|sneakers|dresses|t.?shirts?|jewel(le)?ry|handbags?|leather|bags\b|backpacks?|accessories|watch(es)?\b|clothes/gi, "Fashion", "finding new brands to stock", ["fashion", "gift", "hotel", "gym"]],
  [/uniforms?|workwear|\bppe\b|safety (equipment|gear)/gi, "Workwear", "staff uniforms and safety gear", ["builder", "maker", "hotel", "clinic"]],
  [/toys?\b|gifts?\b|flowers?\b|florist|candles?|handmade|stationery|books?\b(?! a)/gi, "Gifts", "client and guest gifts", ["gift", "hotel", "venue", "estate"]],
  [/electronics|smartphones?|laptops?|headphones|gadgets|cameras?|sensors?|hardware/gi, "Electronics", "buying equipment", ["electronics", "company", "school", "hotel"]],
  [/\bpets?\b|pet (items|food|supplies)|\bdogs?\b|\bcats?\b|veterinar\w*|animals?/gi, "Pets", "pet products and services", ["pet", "hotel", "property", "gift"]],
  [/hotels?\b|resorts?|vacation|holiday (homes?|rentals?)|guest ?house|places to stay|bed and breakfast/gi, "Accommodation", "rooms for visiting staff and guests", ["travel", "company", "venue", "consulting"]],
  [/travel|tours?\b|flights?|trips?\b|itinerar\w+|visa services|safari/gi, "Travel", "planning group trips", ["travel", "hotel", "school", "company"]],
  [/weddings?|events? (planning|management|platform)|\bvenues?\b|conferences?|photograph\w+|\bdjs?\b|exhibitions?/gi, "Events", "planning events", ["venue", "hotel", "company", "nonprofit"]],
  [/child ?care|nursery|daycare|kindergarten|preschool|kids\b/gi, "Childcare and kids", "childcare for staff", ["childcare", "company", "school", "clinic"]],
  [/donat\w+|non.?profit|charit(y|ies)|fundrais\w+|volunteers?|\bngo\b/gi, "Nonprofit", "finding partners and sponsors", ["company", "nonprofit", "school", "finance"]],
  [/manufactur\w+|machin(e|es|ery|ing)|industrial|factory|\bcnc\b|steel|metal|plastics?|components|robotics?|3d print\w*/gi, "Manufacturing", "sourcing parts and equipment", ["maker", "builder", "garage", "trades"]],
  [/farm(s|ing|ers?)?\b|agricultur\w+|crops?\b|agritech|irrigation|seeds?\b|livestock/gi, "Agriculture", "sourcing fresh produce", ["grocery", "restaurant", "maker", "hotel"]],
  [/news|magazine|journalis\w+|podcasts?|publish\w+|streaming|entertainment|movies?|gaming|games?\b|classifieds?|classified ad\w*|social network\w*|\bforums?\b/gi, "Media", "reaching a new audience", ["agency", "venue", "travel", "fashion"]],
  [/telecom\w*|broadband|internet provider|voip|mobile (network|plans?)|phone systems?/gi, "Telecoms", "phones and internet", ["company", "hotel", "clinic", "coworking"]],
];

/** Software made for one industry sells to that industry first. */
const VERTICAL: Record<string, [BuyerKind, string]> = {
  Construction: ["builder", "tracking jobs across sites"], "Building services": ["trades", "scheduling crews and quotes"], "Dental care": ["dental", "patient bookings and recalls"],
  Healthcare: ["clinic", "patient bookings and records"], Restaurant: ["restaurant", "orders and table bookings"], Fitness: ["gym", "memberships and class bookings"],
  "Legal services": ["law", "case and document work"], "Real estate": ["estate", "listings and buyer enquiries"], "Property management": ["property", "tenant requests across buildings"],
  Automotive: ["garage", "repair bookings and parts"], Beauty: ["beauty", "client bookings and no-shows"], Accommodation: ["hotel", "reservations and guest requests"],
  Nonprofit: ["nonprofit", "donors and volunteers"], "Childcare and kids": ["childcare", "enrolment and parent updates"], Pets: ["pet", "appointments and client reminders"],
  Insurance: ["insurance", "renewals and quotes"], Events: ["venue", "event enquiries and bookings"], Travel: ["travel", "client itineraries"], Logistics: ["logistics", "dispatch and delivery tracking"],
  Manufacturing: ["maker", "production planning"], "Training and education": ["school", "courses and student admin"], Accounting: ["accounting", "month-end across clients"],
};
/** Close cousins that share the same work, for software built for one trade. */
const COUSINS: Partial<Record<BuyerKind, BuyerKind[]>> = {
  builder: ["trades", "architect", "property"], trades: ["builder", "property", "garage"], dental: ["clinic", "beauty", "pet"], clinic: ["dental", "pharmacy", "pet"], restaurant: ["cafe", "bakery", "hotel"],
  gym: ["beauty", "school", "clinic"], law: ["accounting", "insurance", "consulting"], estate: ["property", "builder", "law"], property: ["estate", "coworking", "hotel"], garage: ["dealer", "trades", "logistics"],
  beauty: ["gym", "clinic", "pet"], hotel: ["venue", "travel", "restaurant"], nonprofit: ["school", "museum", "venue"], childcare: ["school", "gym", "nonprofit"], pet: ["clinic", "dental", "beauty"],
  insurance: ["finance", "accounting", "estate"], venue: ["hotel", "museum", "coworking"], travel: ["hotel", "venue", "museum"], logistics: ["maker", "trades", "grocery"], maker: ["logistics", "builder", "home"],
  school: ["childcare", "gym", "nonprofit"], accounting: ["finance", "law", "consulting"],
};
const TOOL = /\b(?:software|saas|platform|app|tool|system|\bai\b|crm|automat\w+)\b/i;

const GENERAL: Seller = [/$^/, "Business offer", "new suppliers", ["company", "agency", "consulting", "software"]];

// Whole words only, in any alphabet: "hospitality" is not "hospital".
const FIRST_TRADE = SELLERS.findIndex(x => x[1] === "Legal services");
const RULES = SELLERS.map((x, i) => ({ x, re: new RegExp(`(?<!\\p{L})(?:${x[0].source})(?!\\p{L})`, "giu"),
  // Every product says "AI" or "platform" now, so those words count for less than a real trade.
  weight: x[1] === "AI and automation" ? 0.5 : i >= FIRST_TRADE ? 1.4 : 1 }));

export type Match = { category: string; task: string; buyers: BuyerKind[]; sure: boolean };

/** Scores every seller type. The title and description count most; body text only breaks ties. */
export function matchSeller(primary: string, headings: string, text: string): Match {
  const hits = (re: RegExp, s: string) => new Set([...s.matchAll(re)].map(m => m[0].toLowerCase())).size;
  // A description names the main thing first: "clothing and perfumes" is a fashion store.
  const lead = (re: RegExp) => { const at = primary.search(re); return at < 0 ? 0 : 4 * (1 - Math.min(at, 240) / 240); };
  const ranked = RULES.map(({ x, re, weight }, i) => {
    const main = weight * (hits(re, primary) * 5 + Math.min(6, hits(re, headings) * 2) + lead(re));
    return { x, i, main, score: main + weight * Math.min(4, hits(re, text)) };
  })
    .filter(r => r.score > 0).sort((a, b) => b.score - a.score || a.i - b.i);
  const best = ranked[0];
  const [, category, task, buyers] = best && (best.main > 0 || best.score >= 2) ? best.x : GENERAL;
  const own = TOOL.test(primary) ? VERTICAL[category] : undefined;
  if (own) return { category: category + " software", task: own[1], buyers: [own[0], ...(COUSINS[own[0]] ?? [])], sure: true };
  return { category, task, buyers, sure: Boolean(best && best.main > 0) };
}
