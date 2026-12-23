import { Select } from "@/components/ui/Select";
import Link from "next/link";
import { ArrowUpDown, ListFilter } from "lucide-react";
import { Icon } from "@/components/Icon";
import type { Tile } from "./Sheet";
import css from "./records.module.css";

export function ViewSelect({label, value, onChange, options, sort = false}: {
  label: string; value: string; onChange: (value: string) => void;
  options: [string, string][]; sort?: boolean;
}) {
  const Mark = sort ? ArrowUpDown : ListFilter;
  return (
    <Select className={css.choice} label={label} value={value} onChange={onChange} options={options} icon={<Mark size={14} aria-hidden />} />
  );
}

export function RecordGuide({items}: {items: Tile[]}) {
  return (
    <ul className={css.guide}>
      {items.map((item, i) => (
        <li key={i}>
          <Icon name={item.icon} size="sm" />
          <strong>{item.title}</strong>
          <span>{item.text}</span>
          {item.href && <Link href={item.href}>{item.foot}</Link>}
        </li>
      ))}
    </ul>
  );
}
