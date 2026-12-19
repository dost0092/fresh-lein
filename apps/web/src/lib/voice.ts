// Keep public examples, workspace shortcuts and campaign targeting in sync.
export const audiences = [
  {
    slug: "dental", name: "Dental clinics", icon: "company", market: "US",
    industry: "Dental practices", roles: ["Practice Manager", "Practice Owner", "Office Manager"],
    short: "Offer a demo for new patient calls.",
    scenario: "a new patient calling after closing time",
    brief: "We build virtual receptionists for dental practices. Find practice managers at independent dental clinics in the United States. Offer a demo of an after-hours appointment request.",
    subject: "after-hours appointments",
    opening: "When a new patient calls after closing, how do they request an appointment? We build virtual receptionists that take the request for your front desk.",
    ask: "Would you like to hear a sample call?",
  },
  {
    slug: "home-services", name: "Home services", icon: "home", market: "GB",
    industry: "Plumbing and HVAC services", roles: ["Owner", "Operations Manager", "Service Manager"],
    short: "Show how a job enquiry reaches dispatch.",
    scenario: "a homeowner requesting a callback while the crew is out",
    brief: "We build virtual receptionists for home services. Find owners of plumbing and HVAC companies in the UK. Offer a demo of a job enquiry being handed to dispatch.",
    subject: "calls from homeowners",
    opening: "Who picks up when everyone is out on a job? Our virtual receptionist can collect a caller’s postcode and job details for your dispatcher.",
    ask: "Could I send a short example of that handoff?",
  },
  {
    slug: "auto-service", name: "Auto repair", icon: "target", market: "AE",
    industry: "Automotive repair", roles: ["Workshop Manager", "Service Manager", "Owner"],
    short: "Walk through a service booking request.",
    scenario: "a driver asking for a service slot",
    brief: "We build virtual receptionists for auto repair shops. Find workshop managers at independent garages in Dubai. Offer a demo of a vehicle service booking request.",
    subject: "service booking calls",
    opening: "How does your team handle a service enquiry when the front desk is busy? Our virtual receptionist takes the vehicle details and preferred time for your team to confirm.",
    ask: "Would a sample booking call be useful?",
  },
  {
    slug: "salons", name: "Salons", icon: "people", market: "US",
    industry: "Hair salons", roles: ["Salon Owner", "Salon Manager", "General Manager"],
    short: "Demonstrate a change to an appointment.",
    scenario: "a client asking to reschedule an appointment",
    brief: "We build virtual receptionists for hair salons. Find salon owners in the United States. Offer a demo of a client calling to reschedule an appointment.",
    subject: "rescheduling by phone",
    opening: "When a client calls to move an appointment, who handles it during a treatment? Our virtual receptionist takes down the request for your team to confirm.",
    ask: "Can I send a sample conversation?",
  },
] as const;

export const isVoice = (text: string) => /\b(?:AI[- ](?:phone |voice |virtual )?(?:receptionists?|voice agents?|answering|call handlers?)|voice (?:ai|agents?)|virtual receptionists?)\b/i.test(text);
export function voiceAudience(text: string) {
  if (!isVoice(text)) return;
  const patterns = [/\b(?:dental|dentists?)\b/i, /\b(?:plumbing|plumbers?|hvac)\b/i, /\b(?:auto repair|garages?|workshops?)\b/i, /\bsalons?\b/i];
  const matches = audiences.filter((_, i) => patterns[i].test(text));
  return matches.length === 1 ? matches[0] : undefined;
}
export const voiceSteps = [
  { day: 0, angle: "Ask how calls are handled and offer a short demo" },
  { day: 3, angle: "Describe a realistic caller request and the handoff to staff" },
  { day: 8, angle: "Ask whether a demo would help, then close the conversation" },
];
