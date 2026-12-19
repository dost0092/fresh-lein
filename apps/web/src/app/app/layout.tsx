import type { Metadata } from "next";
import { CommandPalette } from "@/components/app/CommandPalette";
import { UpgradeProvider } from "@/components/app/Upgrade";
import { AppGuide } from "@/components/app/Shell";
import { WorkspaceFrame } from "@/components/app/WorkspaceFrame";
import { ToastProvider } from "@/components/ui/kit";

export const metadata: Metadata = { title: { default: "Home", template: "%s · FreshLien" }, robots: { index: false, follow: false } };

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <UpgradeProvider>
      <ToastProvider>
        <span hidden data-fresh-console="" />
        <WorkspaceFrame>{children}</WorkspaceFrame>
        <CommandPalette />
        <AppGuide />
      </ToastProvider>
    </UpgradeProvider>
  );
}
