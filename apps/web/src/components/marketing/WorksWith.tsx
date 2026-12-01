import { Brand, brandColor } from "@/components/ui/Brand";
import styles from "./marketing.module.css";

// Only tools FreshLien works with today. CRMs, Slack and mail clients join this row when they ship.
export const WORKS_WITH = [
  { id: "claude", name: "Claude", how: "MCP server" },
  { id: "cursor", name: "Cursor", how: "MCP server" },
  { id: "mcp", name: "Any MCP client", how: "MCP server" },
  { id: "stripe", name: "Stripe", how: "Deal Room, read-only" },
  { id: "github", name: "GitHub", how: "Deal Room, public repos" },
  { id: "sheets", name: "Google Sheets", how: "CSV export" },
];

export function WorksWith() {
  return (
    <div className={`container ${styles.works}`}>
      <span className="label-mono">Works with</span>
      <ul className={styles.worksList}>
        {WORKS_WITH.map((b) => (
          <li key={b.id} className={styles.worksItem} style={{ ["--brand" as string]: brandColor(b.id) ?? "var(--fg)" }} title={`${b.name} · ${b.how}`}>
            <Brand id={b.id} size={20} title="" />
            <span>{b.name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
