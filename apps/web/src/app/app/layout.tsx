import type { Metadata } from "next";
import { CommandPalette } from "@/components/app/CommandPalette";
import { UpgradeProvider } from "@/components/app/Upgrade";
import { AppGuide } from "@/components/app/Shell";
import { Sidebar } from "@/components/app/Sidebar";
import { Topbar } from "@/components/app/Topbar";
import { ToastProvider } from "@/components/ui/kit";
import s from "@/components/app/app.module.css";

export const metadata: Metadata = { title: { default: "Home", template: "%s · FreshLien" }, robots: { index: false, follow: false } };

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <UpgradeProvider>
      <ToastProvider>
        <div className={s.shell}>
          <Sidebar />
          <main className={s.main}><Topbar />{children}</main>
          <CommandPalette />
          <AppGuide />
        </div>
      </ToastProvider>
    </UpgradeProvider>
  );
}
