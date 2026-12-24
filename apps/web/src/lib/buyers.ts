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

/** What each group calls its own workplace, so an email to a salon says "at your salon". */
export const PLACE: Record<BuyerKind, string> = {
  dental: "practice", clinic: "clinic", restaurant: "restaurant", cafe: "café", hotel: "hotel", estate: "agency", property: "company",
  law: "firm", accounting: "firm", recruiting: "agency", software: "company", agency: "agency", architect: "studio", insurance: "agency",
  consulting: "firm", logistics: "company", finance: "firm", gym: "gym", school: "school", childcare: "nursery", coworking: "space",
  venue: "venue", garage: "garage", dealer: "dealership", beauty: "salon", fashion: "store", home: "showroom", grocery: "food store",
  bakery: "bakery", pet: "practice", pharmacy: "pharmacy", nonprofit: "organization", builder: "construction company", trades: "business", travel: "travel agency",
  museum: "museum", maker: "workshop", gift: "shop", electronics: "electronics store", company: "office",
};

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
  [/recruit(ing|ment)|\bhire\b|talent acquisition|applicant tracking|candidates?\b|hiring|interview notes|job (?:board|listings?|search)|employment website/gi, "Hiring", "hiring and candidate screening", ["recruiting", "software", "consulting", "clinic"]],
  [/payroll|\bhr\b|human resources|employee (engagement|benefits|onboarding)|workforce|people ops/gi, "HR and people", "payroll and staff admin", ["company", "software", "restaurant", "clinic"]],
  [/payments?\b|get(?:ting)? paid|sell anywhere|checkout|billing|invoic\w+|point of sale|\bpos\b|merchant/gi, "Payments and billing", "taking payments and sending invoices", ["software", "restaurant", "fashion", "travel"]],
  [/accounting|bookkeep\w*|expense|tax (filing|returns?)|financial report\w*|month.end/gi, "Accounting", "month-end bookkeeping", ["accounting", "agency", "restaurant", "builder"]],
  [/\bcrm\b|sales (team|pipeline|reps?)|lead gen\w*|prospect\w*|outbound|\bgtm\b|go.to.market|sales (?:platform|software|engagement|automation)|close deals|revenue (?:teams?|system|platform|intelligence)/gi, "Sales tools", "finding and following up with leads", ["agency", "software", "estate", "insurance"]],
  [/\bseo\b|social media|content (creation|marketing)|ad campaigns?|marketing|branding|newsletters?|email campaigns?/gi, "Marketing", "bringing in new customers", ["agency", "dental", "estate", "gym"]],
  [/customer (support|service)|support (?:platform|software|teams?|tools?|agents?)|shared inbox|help ?desk|chat ?bots?|live chat|support tickets|ticketing|contact center/gi, "Customer support", "answering customer questions", ["hotel", "travel", "software", "electronics"]],
  [/cloud storage|file (?:sharing|storage|sync\w*)|project management|task management|work management|manag\w+ (?:any |your |all |every )?(?:projects?|tasks|work)|projects? and tasks|to.?do lists?|shared brain|company.s knowledge|second brain|collaborat\w+|workspace|docs?, projects|knowledge base|wikis?|productivity|meeting notes|whiteboard/gi, "Team productivity", "keeping projects and notes in one place", ["agency", "software", "consulting", "architect"]],
  [/cyber ?security|passwords?|password manager|secrets management|access management|vulnerabilit\w+|compliance|soc ?2|penetration|threats?\b|identity|zero trust/gi, "Security and compliance", "keeping client data secure", ["finance", "law", "software", "clinic"]],
  [/\bapis?\b|developers?|devops|deploy\w*|databases?|full.stack|(?:ci|continuous integration)\b|cloud (platform|infrastructure|hosting|computing)|(?:native|developer|private|public) cloud|software engineering|(?:run|deploy|host)\w* (?:your )?apps?|hosting|observability|\bsdk\b|codebase|pull requests?|code reviews?|software (?:teams|delivery)|(?:build|ship|review)\w* software|(?:cloud|developer|agentic|serverless) infrastructure|issue tracking/gi, "Developer tools", "building and running software", ["software", "agency", "finance", "consulting"]],
  [/analytics|dashboards?|business intelligence|data (platform|warehouse|pipeline)|reporting/gi, "Data and analytics", "pulling reports together", ["software", "agency", "finance", "logistics"]],
  [/\bai\b|artificial intelligence|machine learning|\bllms?\b|agents?\b|automat\w+|workflows?/gi, "AI and automation", "repetitive admin work", ["software", "agency", "consulting", "law"]],
  [/software reviews?|marketplace for software|compare software|review platform/gi, "Software reviews", "getting found by software buyers", ["software", "agency", "consulting", "finance"]],
  [/scheduling|(?:prendre|prenez|prise de) rendez.vous|rendez.vous en ligne|termine? (?:online )?buchen|cita (?:online|previa)|appointments?|bookings?|reservations?|calendar/gi, "Scheduling", "bookings and no-shows", ["dental", "beauty", "clinic", "gym"]],
  [/e.?signatures?|electronic signatures?|documents? signed|contracts?|agreements?|document (management|automation)|paperwork/gi, "Documents and contracts", "contracts and paperwork", ["law", "estate", "property", "recruiting"]],
  [/e.?commerce|electronic commerce|(?<!-)commerce (?:platform|built|solution)|online stores?|shopify|storefront|dropship\w*|fulfil?ment|inventory|online shopping|shop online|retailer|(?:super|hyper)market chains?|retail chains?|low prices|wide range of (?:\w+ )?products/gi, "Online retail", "stock and online orders", ["fashion", "home", "gift", "grocery"]],
  [/(?:video|audio)(?: & | and )?(?:audio|video)?.{0,14}(?:edit\w*|platform|production)|design tools?|design (?:platform|canvas|software)|canvas for design|canvas where design|prototyp\w+|transcrib\w+|(?:make|create|generate|edit)\w* (?:\w+ ){0,2}videos?|graphic design|templates|illustration|photo ?editing|animation/gi, "Creative tools", "producing visuals for clients", ["agency", "estate", "architect", "venue"]],
  [/surveys?|user research|form builder|online forms?|(?:build|create)\w* forms?|quizzes|feedback|usability/gi, "Customer research", "collecting customer feedback", ["software", "agency", "consulting", "hotel"]],
  // Services
  [/law firms?|legal practice|attorneys?|solicitors?|lawyers?|legal (advice|services|counsel|technology|tech|software|ai|teams?)|litigation|immigration/gi, "Legal services", "contracts and disputes", ["estate", "builder", "software", "restaurant"]],
  [/consult(ing|ancy|ants?)|advisory|strategy|transformation|coaching|leadership/gi, "Consulting", "planning a change without extra staff", ["software", "maker", "nonprofit", "finance"]],
  [/web ?(design|development)|(?:build|design|make|create)\w* (?:\w+ )?websites?|(?:website|web ?site|site) builder|app development|software development|digital agency|creative agency|design studio/gi, "Web and design services", "keeping the website up to date", ["law", "dental", "restaurant", "builder"]],
  [/insurance|insurers?|insured|underwrit\w+|policyholders?/gi, "Insurance", "reviewing business cover", ["builder", "restaurant", "logistics", "property"]],
  [/loans?\b|lending|(?:transfer|send|move)\w* money|money transfers?|(?:business|current|savings|international) accounts?|mortgages?|business (funding|finance|credit)|wealth|invest(ing|ments?)\b|\bbank(ing)?\b|crypto|trading/gi, "Finance", "funding and cash flow", ["estate", "builder", "accounting", "dealer"]],
  [/clean(ing|ers?)\b|\bclean (?:offices?|homes?|houses?|carpets?|windows?|buildings?)|janitorial|housekeeping|laundry|waste|pest control|disaster restoration|maid service|home services/gi, "Cleaning and upkeep", "keeping the premises clean", ["property", "clinic", "gym", "school"]],
  [/security guards?|cctv|surveillance|alarm systems?|access control/gi, "Premises security", "security at the premises", ["property", "hotel", "dealer", "school"]],
  [/printing|signage|packag\w+|labels?|promotional products|merch(andise)?/gi, "Print and packaging", "packaging and signage orders", ["bakery", "fashion", "gift", "maker"]],
  [/translation|locali[sz]ation|interpreters?|language services/gi, "Languages", "working across languages", ["law", "travel", "school", "software"]],
  [/courses?\b|education(?:al)?\b|lessons?\b|e.?learning|training|certificat\w+|bootcamps?|tutor\w*|students?|curriculum|\blms\b|learn (a )?(new )?languages?|language learning/gi, "Training and education", "training new staff", ["school", "consulting", "clinic", "nonprofit"]],
  [/virtual assistants?|outsourc\w+|\bbpo\b|call cent(er|re)|answering service/gi, "Outsourced support", "covering calls and admin", ["dental", "law", "estate", "trades"]],
  // Property, building, transport
  [/real estate|property (search|listings?|investment)|homes? for (sale|rent)|apartments?|villas?|off.plan|realtors?|(?:holiday|home|property|apartment|residential) rentals?|rental (?:homes?|propert\w+|listings?)/gi, "Real estate", "finding buyers and tenants", ["estate", "property", "finance", "law"]],
  [/property management|tenants?|landlords?|facilit(y|ies) management/gi, "Property management", "tenant requests across buildings", ["property", "estate", "coworking", "hotel"]],
  [/construction|contractors?|job ?sites?|renovat\w+|remodel\w*|roofing|(?:home|house|master|local|custom|general) ?builders?|builders? (?:in|near)|building (?:company|contractor|firm)|landscap\w+|flooring|concrete/gi, "Construction", "finding a reliable contractor", ["property", "architect", "hotel", "restaurant"]],
  [/plumb\w+|\bhvac\b|heating|air condition\w+|electricians?|boilers?|field service|(?:home|commercial|service) (?:& commercial )?service (?:software|business(?:es)?)|service business(?:es)?|tradespeople/gi, "Building services", "repairs and maintenance", ["property", "restaurant", "hotel", "school"]],
  [/solar|renewable|energy (efficien\w+|storage|management)|\bev charg\w+|carbon/gi, "Energy", "energy bills", ["maker", "hotel", "grocery", "property"]],
  [/architect(s|ure|ural)?\b|interior design\w*|floor ?plans?/gi, "Architecture and interiors", "planning a fit-out", ["builder", "hotel", "restaurant", "coworking"]],
  [/logistics|freight|(?<!free |fast |& )shipping|couriers?|warehous\w+|supply chain|fleet|last.mile|trucking|parcels?|(?<!free )(?:food|same.day|next.day|package|local|route|home) deliver(y|ies)|delivery (?:service|company|drivers?|routes?)/gi, "Logistics", "deliveries and freight", ["maker", "home", "grocery", "logistics"]],
  [/car (repair|rental|wash)|rental cars?|auto(motive)?\b|vehicles?|tyres?|tires?|mechanics?|motorcycles?/gi, "Automotive", "keeping vehicles on the road", ["garage", "dealer", "logistics", "trades"]],
  // Health, food, retail, leisure
  [/(?:tele)?dent(al|ists?|istry)|orthodont\w*|zahnarzt|dentiste|dentista/gi, "Dental care", "staff dental benefits", ["company", "school", "software", "hotel"]],
  [/medical devices?|clinical|patients?|telehealth|\behr\b|healthcare|hospitals?|physicians?|biotech|pharma\w*/gi, "Healthcare", "patient admin", ["clinic", "dental", "pharmacy", "insurance"]],
  [/wellness|therap(y|ist|ists)|mental health|physio\w*|massage|supplements?|nutrition|skincare|vitamins?/gi, "Health and wellness", "staff and member wellbeing", ["gym", "beauty", "pharmacy", "hotel"]],
  [/fitness|gyms?\b|yoga|pilates|personal train\w*|workouts?|sportswear/gi, "Fitness", "staff or guest fitness perks", ["company", "hotel", "coworking", "school"]],
  [/salons?\b|haircuts?|barbers?|nails?\b|cosmetics?|makeup|beauty|perfumes?/gi, "Beauty", "beauty products and guest perks", ["beauty", "hotel", "pharmacy", "gift"]],
  [/baker(y|ies)|cakes?\b|pastr(y|ies)|bread|cookies? (delivered|gift|box)|desserts?|chocolates?|bäckerei|boulangerie|panader[ií]a/gi, "Baked goods", "pastries for guests and meetings", ["cafe", "hotel", "venue", "company"]],
  [/coffee|roaster\w*|espresso|\bteas?\b/gi, "Coffee and tea", "coffee supply", ["cafe", "company", "hotel", "coworking"]],
  [/cater\w*|meal (?:prep|kits?|delivery)|food service|chef|private dining/gi, "Catering", "catering for meetings and events", ["venue", "company", "coworking", "school"]],
  [/restaurants?|\bmenus?\b|pizza|burgers?|sushi|dine|takeaway|cuisine|ristorante|restaurante|sandwich(es)?|breakfast|lunch|fast food/gi, "Restaurant", "team lunches and group bookings", ["company", "hotel", "venue", "travel"]],
  [/snacks?|beverages?|wines?\b|beers?\b|brewery|organic food|sauces?|juice|gourmet|spirits\b/gi, "Food and drink", "finding new products to stock", ["grocery", "restaurant", "hotel", "cafe"]],
  [/furniture|sofas?|mattress\w*|home (?:decor|accessories|furnishings)|lighting|rugs?\b|kitchens?\b/gi, "Furniture and home", "furnishing rooms", ["hotel", "architect", "home", "coworking"]],
  [/clothing|apparel|fashion|shoes|sneakers|dresses|t.?shirts?|jewel(le)?ry|handbags?|leather|bags\b|backpacks?|(?<!home |phone |car |pet )accessories|watch(es)?\b|clothes|eyewear|(?:sun)?glasses\b/gi, "Fashion", "finding new brands to stock", ["fashion", "gift", "hotel", "gym"]],
  [/uniforms?|workwear|\bppe\b|safety (equipment|gear)/gi, "Workwear", "staff uniforms and safety gear", ["builder", "maker", "hotel", "clinic"]],
  [/toys?\b|gifts?\b|flowers?\b|florist|candles?|handmade|stationery|books?\b(?! a)/gi, "Gifts", "client and guest gifts", ["gift", "hotel", "venue", "estate"]],
  [/electronics|smartphones?|laptops?|headphones|gadgets|cameras?|sensors?|hardware/gi, "Electronics", "buying equipment", ["electronics", "company", "school", "hotel"]],
  [/\bpets?\b|pet (items|food|supplies)|\bdogs?\b|\bcats?\b|veterinar\w*|animals?/gi, "Pets", "pet products and services", ["pet", "hotel", "property", "gift"]],
  [/hotels?\b|resorts?|vacation|holiday (homes?|rentals?)|guest ?house|places to stay|bed and breakfast/gi, "Accommodation", "rooms for visiting staff and guests", ["travel", "company", "venue", "consulting"]],
  [/travel|(?:train|rail|bus|coach|flight|plane) (?:tickets?|travel)|railways|railway (?:company|operator|line)|(?<!product |a |the |our |quick |guided product )tours?\b|flights?|trips?\b|itinerar\w+|visa services|safari/gi, "Travel", "planning group trips", ["travel", "hotel", "school", "company"]],
  [/weddings?|(?:local|live|upcoming|private|corporate) events?|event tickets|events? (planning|management|platform)|\bvenues?\b|conferences?|photograph\w+|\bdjs?\b|exhibitions?/gi, "Events", "planning events", ["venue", "hotel", "company", "nonprofit"]],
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
  trade: i >= FIRST_TRADE, weight: i >= FIRST_TRADE ? 1.4 : 1 }));

/** How a business names itself: "the easiest project management platform", "a family-run cleaning company". */
const NOUN = "platform|software|app|tool|system|suite|service|services|solution|solutions|marketplace|company|agency|firm|studio|shop|store|provider|manager|builder|bank|charity|organi[sz]ation";
const SELF = new RegExp(`(?:[\\p{L}\\p{N}&'’/-]+ ){1,5}(?:${NOUN})(?!\\p{L})`, "giu");
/** The words right before that noun say the most: "open-source ecommerce platform" is ecommerce. */
const CORE = new RegExp(`(?:[\\p{L}\\p{N}&'’/-]+ ){1,2}(?:${NOUN})(?!\\p{L})`, "giu");

export type Match = { category: string; task: string; buyers: BuyerKind[]; sure: boolean };

/** Scores every seller type. The title and description count most, then how the site names itself; body text mostly breaks ties. */
export function matchSeller(primary: string, headings: string, text: string): Match {
  const all = (re: RegExp, s: string) => [...s.matchAll(re)].map(m => m[0].toLowerCase());
  const hits = (re: RegExp, s: string) => new Set(all(re, s)).size;
  // A description names the main thing first: "clothing and perfumes" is a fashion store.
  const lead = (re: RegExp) => { const at = primary.search(re); return at < 0 ? 0 : 4 * (1 - Math.min(at, 240) / 240); };
  const self = [...new Set([...`${headings}. ${text}`.matchAll(SELF)].map(m => m[0].toLowerCase()))].slice(0, 40).join(". ");
  const core = [...primary.matchAll(CORE)].map(m => m[0]).join(". ");
  const ranked = RULES.map(({ x, re, weight, trade }, i) => {
    const said = hits(re, primary), named = all(re, self).length, times = all(re, text).length;
    const head = Math.min(6, hits(re, headings) * 2);
    // One passing mention ("Streamlining a warehouse" in a list of examples) is not a business.
    if (!said && trade && head + named + times < 5) return { x, i, said, main: 0, score: 0 };
    const main = weight * (said * 5 + Math.min(1, hits(re, core)) * 4 + head + lead(re) + (said || times > 1 ? Math.min(6, named * 2) : 0));
    return { x, i, said, main, score: main + weight * Math.min(6, 1.5 * Math.log2(1 + times)) };
  }).filter(r => r.score > 0).sort((a, b) => b.score - a.score || a.i - b.i);
  const solid = (r?: { main: number; score: number }) => Boolean(r && (r.main > 2 || r.score >= 4));
  // Every product says "AI" and "agents" now, so that is the answer only when nothing else is.
  const other = ranked.find(r => r.x[1] !== "AI and automation");
  const ai = ranked[0]?.x[1] === "AI and automation";
  // A workflow tool that only mentions other work further down the page is still a workflow tool.
  const best = ai && solid(other) && (other!.said || other!.main * 2 > ranked[0].main) ? other : solid(ranked[0]) ? ranked[0] : undefined;
  const [, category, task, buyers] = best?.x ?? GENERAL;
  const own = best?.said && TOOL.test(primary) ? VERTICAL[category] : undefined;
  if (own) return { category: category + " software", task: own[1], buyers: [own[0], ...(COUSINS[own[0]] ?? [])], sure: true };
  return { category, task, buyers, sure: Boolean(best && best.main > 0) };
}
