import { OutreachIcon } from "@/components/marketing/landing/OutreachIcon";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import s from "./overview.module.css";

const artwork: Partial<Record<IconName, string>> = {
  campaign: "sales", send: "mail", reply: "replies", leads: "research",
  people: "research", company: "agencies", mail: "mail",
};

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

export function Overview({ label, items }: { label: string; items: readonly Item[] }) {
  return (
    <div role="group" aria-label={label} className={s.cards} data-count={items.length}>
      {items.map(item => {
        const art = artwork[item.icon];
        const content = <>
          <span className={s.caption}>
            <span className={s.mark} data-tone={art ? "art" : item.tone}>
              {art ? <OutreachIcon name={art} /> : <Icon name={item.icon} size="sm" />}
            </span>
            {item.label}
            {item.href && <Icon name="arrow-up-right" size="xs" />}
            {item.selected && <Icon name="check" size="xs" />}
          </span>
          <strong>{item.value}</strong>
          {item.hint != null && <span className={s.hint}>{item.hint}</span>}
        </>;
        if (item.href) return <Link key={item.label} className={s.card} href={item.href}>{content}</Link>;
        if (item.select) return <button key={item.label} className={s.card} type="button" aria-pressed={item.selected} onClick={item.select}>{content}</button>;
        return <div key={item.label} className={s.card}>{content}</div>;
      })}
    </div>
  );
}

/** Count named companies in the visible records only. Never guess from an address. */
export function companyCount(records: readonly { company?: string; locked?: boolean }[]) {
  return new Set(records.filter(r => !r.locked).map(r => r.company?.trim().replace(/\s+/g, " ").toLowerCase()).filter(Boolean)).size;
}
