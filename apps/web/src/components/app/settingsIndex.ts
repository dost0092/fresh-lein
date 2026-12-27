export const TABS = [
  ["general", "General"], ["profile", "Profile"], ["company", "Company"], ["campaigns", "Campaigns"],
  ["replies", "Replies"], ["alerts", "Alerts"], ["data", "Your data"], ["account", "Account"],
] as const;
export type SettingsTab = (typeof TABS)[number][0];
export const isTab = (v: string | null): v is SettingsTab => TABS.some(([id]) => id === v);

/** What search can find inside Settings. Keep it in step with the rows on the page. */
export const SETTINGS: { tab: SettingsTab; label: string; keywords: string }[] = [
  { tab: "general", label: "Theme", keywords: "dark light mode appearance system computer" },
  { tab: "general", label: "Spacing", keywords: "density compact rows size" },
  { tab: "profile", label: "Your name and signature", keywords: "sign email profile" },
  { tab: "company", label: "Company and offer", keywords: "website project sender business" },
  { tab: "campaigns", label: "Usual emails a day", keywords: "pace limit default autopilot approve schedule" },
  { tab: "replies", label: "Undo send", keywords: "cancel seconds delay take back" },
  { tab: "replies", label: "Greeting and sign-off", keywords: "tone voice hi hello best regards words draft" },
  { tab: "alerts", label: "Reply alerts", keywords: "notifications desktop browser slack" },
  { tab: "data", label: "Download your data", keywords: "export privacy json copy gdpr" },
  { tab: "data", label: "Delete account", keywords: "remove close privacy" },
  { tab: "account", label: "Log out everywhere", keywords: "devices sessions security sign out" },
];
