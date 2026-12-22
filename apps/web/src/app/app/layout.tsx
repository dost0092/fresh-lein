import type { Metadata } from "next";
import { CommandPalette } from "@/components/app/CommandPalette";
import { UpgradeProvider } from "@/components/app/Upgrade";
import { AppGuide } from "@/components/app/Shell";
import { cookies } from "next/headers";
import { InitialAccount } from "@/components/app/useAccount";
import { isOperator } from "@/lib/account";
import { accountSummary } from "@/lib/billing";
import { SIDEBAR_COOKIE, WORK_COOKIE } from "@/lib/sidebar";
import { currentUser } from "@/lib/supabase/server";
import type { AccountSummary } from "@/lib/types";
import { WorkspaceFrame } from "@/components/app/WorkspaceFrame";
import { ToastProvider } from "@/components/ui/kit";

export const metadata: Metadata = { title: { default: "Home", template: "%s · FreshLien" }, robots: { index: false, follow: false } };

/** The account for the first paint. A slow database never holds the page: the browser loads it instead. */
async function firstAccount(): Promise<AccountSummary | null> {
  const { user } = await currentUser();
  if (!user) return null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>((done) => { timer = setTimeout(() => done(null), 1500); });
  return Promise.race([accountSummary(user).catch(() => null), late]).finally(() => clearTimeout(timer));
}

// Name, admin link, emails left and the sidebar's state come with the page, so nothing moves after it loads.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [account, samples, jar] = await Promise.all([firstAccount().catch(() => null), isOperator().catch(() => false), cookies()]);
  const seen = jar.get(WORK_COOKIE)?.value;
  // The sample is for admins only, whatever an old cookie says.
  const shape = seen === "1" ? "own" : samples && seen !== "0" ? "sample" : "new";
  return (
    <InitialAccount value={account} shape={shape}>
    <UpgradeProvider>
      <ToastProvider>
        <span hidden data-fresh-console="" />
        <WorkspaceFrame samples={samples} startHidden={jar.get(SIDEBAR_COOKIE)?.value === "1"}>{children}</WorkspaceFrame>
        <CommandPalette />
        <AppGuide />
      </ToastProvider>
    </UpgradeProvider>
    </InitialAccount>
  );
}
