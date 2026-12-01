import type { Metadata } from "next";
import { CommandPalette } from "@/components/app/CommandPalette";
import { UpgradeProvider } from "@/components/app/Upgrade";
import { CommandBar, MobileTabs } from "@/components/app/Shell";
import { ToastProvider } from "@/components/ui/kit";
import s from "@/components/app/app.module.css";

export const metadata: Metadata = { title: "Canvas", robots: { index: false, follow: false } };

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <UpgradeProvider>
      <ToastProvider>
        <div className={s.shell}>
          <CommandBar />
          <main className={s.main}>{children}</main>
          <MobileTabs />
          <CommandPalette />
        </div>
      </ToastProvider>
    </UpgradeProvider>
  );
}
