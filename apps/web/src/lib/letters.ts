// Example emails for the home page hero, sign-in and the share image.
// Everyone here is made up. Anywhere these appear on the site they are labelled "Example".

export type Letter = { name: string; role: string; org: string; why: string; source: string; draft: string };
export type LetterSet = { id: string; tab: string; brief: string; letters: Letter[] };

export const letterSets: LetterSet[] = [
  {
    id: "customers", tab: "Customers",
    brief: "Northstar, a tool that turns interview notes into candidate summaries",
    letters: [
      { name: "Jo Stone", role: "Owner", org: "Pine Search", why: "The team interviews candidates and writes each shortlist by hand.", source: "Agency website", draft: "Hi Jo, how do you turn interview notes into a shortlist? Northstar drafts a summary for each candidate. Can I send a sample?" },
      { name: "Amir Kane", role: "Managing director", org: "Kane & Rowe", why: "Hiring two coordinators to write candidate notes.", source: "Job posting", draft: "Hi Amir, you're hiring coordinators for candidate notes. Northstar writes the first draft of those. Would a sample from one of your roles help?" },
      { name: "Lucia Ferro", role: "Head of delivery", org: "Portside Staffing", why: "Fills high-volume roles with short interview windows.", source: "Company website", draft: "Hi Lucia, when a client needs ten people in a week, who writes up the interviews? Northstar can. May I show you one?" },
      { name: "Dev Malik", role: "Head of talent", org: "Hollis Health", why: "Several managers interview each candidate.", source: "Careers page", draft: "Hi Dev, when four managers interview one candidate, whose notes win? Northstar puts them in one summary. Want to see it?" },
      { name: "Nina Voss", role: "Partner", org: "Voss Partners", why: "Sends clients long written candidate reports.", source: "Company website", draft: "Hi Nina, your candidate reports are thorough, and probably slow to write. Northstar drafts them from the interview. Could I send an example?" },
    ],
  },
  {
    id: "fundraising", tab: "Investors",
    brief: "US angels and seed funds that back real-estate software",
    letters: [
      { name: "Alex Rivera", role: "Partner", org: "Northgate Seed", why: "Led two proptech rounds at your stage. Writes $500k to $1.5M first cheques.", source: "Podcast interview, 12 May", draft: "Hi Alex, you said most property data is “three spreadsheets and a phone call”. We replace the phone call. Raising $1.5M, 40 paying teams. Worth a look?" },
      { name: "Mina Castell", role: "Principal", org: "Fieldhouse", why: "Published a thesis on vertical data companies in March.", source: "Fund blog, 3 March", draft: "Hi Mina, your piece on vertical data companies describes what we're building for real estate. Raising $1.5M now. Could I send the deck?" },
      { name: "Sam Okafor", role: "Angel, ex-operator", org: "Independent", why: "Ran operations at a brokerage, now backs tools for them.", source: "Conference talk, 8 June", draft: "Hi Sam, you ran the workflow we're automating. I'd value ten minutes on what we've got wrong, and we're raising if it fits." },
      { name: "Jordan Miles", role: "Principal", org: "Miles Family Office", why: "Holds property and invests in software used on it.", source: "Interview, 21 April", draft: "Hi Jordan, you own the buildings our data describes, so you'd judge this faster than most. Raising a $1.5M pre-seed. Open to a short call?" },
      { name: "Priya Shah", role: "Head of ventures", org: "Brickline", why: "Two investments in listing data in the last year.", source: "Press release, 30 May", draft: "Hi Priya, we'd sit next to the two listing-data companies you backed, not on top of them. Could I show you where we fit?" },
    ],
  },
  {
    id: "real-estate", tab: "Property buyers",
    brief: "Buyers for a leased 24,000 sq ft warehouse in Tampa",
    letters: [
      { name: "Dana Brooks", role: "Owner", org: "Bayline Industrial", why: "Bought two warehouses within six miles this year.", source: "County records, May", draft: "Hi Dana, a 24,000 sq ft warehouse is for sale six miles from the one you bought in May. It's fully leased. Want the rent roll?" },
      { name: "Luis Ferrer", role: "Investor", org: "Gulf Door Capital", why: "Buys small industrial buildings with tenants in place.", source: "County records, April", draft: "Hi Luis, you buy small industrial with tenants in place. This one is 24,000 sq ft in Tampa, leased for four more years. Interested?" },
      { name: "Renee Walsh", role: "Head of acquisitions", org: "Tidewater Properties", why: "Raising a fund for Florida logistics space.", source: "Fund update, June", draft: "Hi Renee, your new fund is after Florida logistics space. I have a leased 24,000 sq ft warehouse in Tampa. Shall I send the offering memo?" },
      { name: "Omar Haddad", role: "Managing director", org: "Keystone Bridge", why: "Lends on industrial buildings in Florida.", source: "Lender directory", draft: "Hi Omar, a buyer for a leased Tampa warehouse will need terms this month. Do you quote on 24,000 sq ft industrial?" },
      { name: "Grace Lin", role: "Tenant and buyer broker", org: "Harbor & Main", why: "Represents three industrial buyers in the area.", source: "Listing history", draft: "Hi Grace, this may suit one of your industrial buyers: a leased 24,000 sq ft warehouse in Tampa. Who should I send it to?" },
    ],
  },
  {
    id: "sales", tab: "B2B sales",
    brief: "Heads of risk and compliance at US banks with 200 to 2,000 staff",
    letters: [
      { name: "Helen Marsh", role: "Chief compliance officer", org: "First Prairie Bank", why: "Hiring two analysts for the work the software does.", source: "Job posting, 2 June", draft: "Hi Helen, you're hiring two analysts for policy reviews. Our customers do that work with one. Could I show you how?" },
      { name: "Andre Cole", role: "Head of compliance", org: "Riverbend Trust", why: "Spoke about exam preparation taking a full quarter.", source: "Panel recording, May", draft: "Hi Andre, you said exam prep takes your team a quarter. We cut that to three weeks for banks your size. Worth a call?" },
      { name: "Sofia Lang", role: "Chief risk officer", org: "Lakeshore Savings", why: "New in role, reviewing vendors.", source: "Announcement, 14 May", draft: "Hi Sofia, congratulations on the new role. If vendor reviews are on your list this quarter, we'd like to be one of them." },
      { name: "Ben Ortiz", role: "COO", org: "Cedar Valley Bank", why: "Runs compliance and operations together.", source: "Annual report", draft: "Hi Ben, at your size compliance often sits with operations. We built this for exactly that set-up. Can I send a two-page summary?" },
      { name: "Tess Nolan", role: "Head of internal audit", org: "Granite State Bank", why: "Wrote about evidence collection by email.", source: "Article, April", draft: "Hi Tess, you wrote that audit evidence still arrives by email. Ours arrives already filed. Would a short demo help?" },
    ],
  },
  {
    id: "agencies", tab: "Partners",
    brief: "Marketing directors at European boutique hotel groups",
    letters: [
      { name: "Clara Nunes", role: "Marketing director", org: "Casa Alta Hotels", why: "Opening two hotels this year with no agency named.", source: "Trade press, May", draft: "Hi Clara, two openings in one year is a lot of design work. We're a Lisbon studio that has done it before. Could I show you one?" },
      { name: "Jonas Weber", role: "Brand lead", org: "Nordhaus", why: "Rebranding, looking for a studio.", source: "Interview, June", draft: "Hi Jonas, you said the rebrand should feel local in each city. That's the part we enjoy most. May I send three examples?" },
      { name: "Elisa Romano", role: "Commercial director", org: "Sette Stanze", why: "Moved from booking sites to direct sales.", source: "Conference talk, April", draft: "Hi Elisa, direct bookings depend on the site doing the selling. That's our work. Open to a short call next week?" },
      { name: "Marc Dubois", role: "Head of marketing", org: "Les Pins", why: "Seasonal campaigns run in-house.", source: "Company site", draft: "Hi Marc, your summer campaign was good. If next season needs an extra pair of hands, we'd love to help. Can I share our work?" },
      { name: "Ines Prado", role: "Project director", org: "Largo Living", why: "Three hotel projects in planning.", source: "Planning filing", draft: "Hi Ines, three hotels in planning means three identities to create. We'd like to pitch for one. Who should I speak to?" },
    ],
  },
];
