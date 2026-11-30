import type { Metadata } from "next";
import { CommandPalette } from "@/components/app/CommandPalette";
import { UpgradeProvider } from "@/components/app/Upgrade";
import { MobileTabs, Sidebar, TopBar } from "@/components/app/Sidebar";
import s from "@/components/app/app.module.css";

export const metadata: Metadata = { title: "Workspace" };

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <UpgradeProvider>
    <div className={s.shell}>
      <Sidebar />
      <div className={s.main}>
        <TopBar />
        {children}
      </div>
      <MobileTabs />
      <CommandPalette />
    </div>
    </UpgradeProvider>
  );
}
