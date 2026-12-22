import type { IconName } from "@/components/icons";
import type { Playbook } from "./messages";

// B2B uses the sales sequence with an explicit company profile and buyer roles.
export const goals = {
  customers: { photo: "sales", label: "Customers", icon: "people", hint: "Find people who need what you sell.", example: "We turn interview notes into candidate summaries for recruiting agencies." },
  b2b: { photo: "focus", label: "B2B sales", icon: "company", hint: "Choose the companies and job titles you want to reach.", example: "We help finance teams at logistics companies reconcile freight invoices." },
  raise: { photo: "fundraising", label: "Investors", icon: "raise", hint: "Reach angels and funds that invest in your sector and round.", example: "We’re raising a seed round for a platform that helps clinics reduce missed appointments." },
  partners: { photo: "handshake", label: "Partners", icon: "partners", hint: "Find agencies and resellers serving the same customers.", example: "We offer bookkeeping for dentists and want referrals from dental marketing agencies." },
  re_buyers: { photo: "real-estate", label: "Property buyers", icon: "home", hint: "Reach property investors, wealth managers and family offices.", example: "We’re selling new apartments in Dubai Hills and want to reach property investors in the Gulf." },
  re_partners: { photo: "agencies", label: "Brokerages", icon: "integrations", hint: "Find brokers whose clients buy in your market.", example: "We build homes in Dubai Marina and want to partner with brokerages in India." },
} as const satisfies Record<Playbook | "b2b", { photo: string; label: string; icon: IconName; hint: string; example: string }>;

export type OutreachGoal = keyof typeof goals;
export const goalIds = Object.keys(goals) as OutreachGoal[];
export const playbookFor = (goal: OutreachGoal): Playbook => goal === "b2b" ? "customers" : goal;
