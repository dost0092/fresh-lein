import Link from "next/link";
import { icons, type IconName } from "./icons";

export type { IconName };

// One icon grid: 12 · 14 · 16 · 20 · 24. Strokes are absolute (they don't thicken or thin
// with size): 1.5px up to 16, 1.75px at 20 and 24, so small icons stay crisp next to Geist.
//   xs 12 — inside chips and badges
//   sm 14 — inline with 13–14px text, small buttons
//   md 16 — default buttons, menus, nav
//   lg 20 — feature cards
//   xl 24 — empty states
const PX = { xs: 12, sm: 14, md: 16, lg: 20, xl: 24 } as const;
export type IconSize = keyof typeof PX;

type Props = {
  name: IconName;
  size?: IconSize;
  /** Required when the icon is the only content of a button or link. */
  label?: string;
  className?: string;
  style?: React.CSSProperties;
};

export function Icon({ name, size = "md", label, className, style }: Props) {
  const Glyph = icons[name];
  const px = PX[size];
  // lucide scales strokeWidth by 24/size when absoluteStrokeWidth is set, so this is in screen px.
  return (
    <Glyph
      size={px}
      absoluteStrokeWidth
      strokeWidth={px >= 20 ? 1.75 : 1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      color="currentColor"
      className={`icon${className ? ` ${className}` : ""}`}
      style={style}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
      focusable="false"
    />
  );
}

/** The little bordered square that holds an icon on cards, nodes and empty states. */
export function IconTile({ name, size = "md", tone = "ink", className = "" }: {
  name: IconName; size?: "sm" | "md" | "lg"; tone?: "ink" | "solid"; className?: string;
}) {
  return (
    <span className={`icon-tile icon-tile-${size} ${tone === "solid" ? "icon-tile-solid" : ""} ${className}`} aria-hidden="true">
      <Icon name={name} size={size === "lg" ? "xl" : size === "sm" ? "sm" : "md"} />
    </span>
  );
}

/**
 * Stripe's small square button in a card's top-right corner. As a link or button it is
 * focusable and needs a label; `as="span"` makes a decorative one for inside a clickable row.
 */
export function CornerAction({ href, onClick, label, icon = "arrow-up-right", as, className = "" }: {
  href?: string; onClick?: () => void; label?: string; icon?: IconName; as?: "span"; className?: string;
}) {
  const cls = `corner-action ${className}`;
  const glyph = <Icon name={icon} size="sm" />;
  if (as === "span" || (!href && !onClick)) return <span className={cls} aria-hidden="true">{glyph}</span>;
  if (href) return <Link href={href} className={cls} aria-label={label}>{glyph}</Link>;
  return <button type="button" className={cls} aria-label={label} onClick={onClick}>{glyph}</button>;
}
