import Link from "next/link";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import s from "./overview.module.css";

type Item = {
  label: string;
  icon: IconName;
  value: React.ReactNode;
  hint?: React.ReactNode;
  tone?: "green" | "violet" | "amber";
  href?: string;
  select?: () => void;
  selected?: boolean;
};

export function Overview({ label, items, square }: { label: string; items: readonly Item[]; /** Two by two, for beside a chart. */ square?: boolean }) {
  return (
    <div role="group" aria-label={label} className={s.cards} data-count={items.length} data-square={square || undefined}>
      {items.map(item => {
        const content = <>
          <span className={s.caption}>
            {item.label}
            {item.href && <span className={s.go}><Icon name="arrow-right" size="xs" /></span>}
          </span>
          <strong>{item.value}</strong>
          {item.hint != null && <span className={s.hint}>{item.hint}</span>}
        </>;
        if (item.href) return <Link key={item.label} className={s.card} data-tone={item.tone} href={item.href}>{content}</Link>;
        if (item.select) return <button key={item.label} className={s.card} data-tone={item.tone} type="button" aria-pressed={item.selected} onClick={item.select}>{content}</button>;
        return <div key={item.label} className={s.card} data-tone={item.tone}>{content}</div>;
      })}
    </div>
  );
}

/** Count named companies in the visible records only. Never guess from an address. */
export function companyCount(records: readonly { company?: string; locked?: boolean }[]) {
  return new Set(records.filter(r => !r.locked).map(r => r.company?.trim().replace(/\s+/g, " ").toLowerCase()).filter(Boolean)).size;
}
