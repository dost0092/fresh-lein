"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { integrations } from "@/lib/site";
import { Brand, brandFor } from "@/components/ui/Brand";
import a from "@/components/app/app.module.css";
import s from "@/components/app/pages.module.css";

const NOTIFY = "fl-notify.v1";
const mcpTools = ["list_campaigns", "get_replies", "get_hot_leads", "get_analytics", "search_people"];

export default function Integrations() {
  const [origin, setOrigin] = useState("https://your-domain.com");
  const [copied, setCopied] = useState(false);
  const [notify, setNotify] = useState<string[]>([]);

  useEffect(() => {
    setOrigin(window.location.origin);
    try { setNotify(JSON.parse(localStorage.getItem(NOTIFY) ?? "[]")); } catch { /* ignore */ }
  }, []);

  const config = JSON.stringify({ mcpServers: { freshlien: { url: `${origin}/mcp`, headers: { Authorization: "Bearer YOUR_FRESHLIEN_MCP_TOKEN" } } } }, null, 2);

  function toggle(name: string) {
    const next = notify.includes(name) ? notify.filter((n) => n !== name) : [...notify, name];
    setNotify(next);
    try { localStorage.setItem(NOTIFY, JSON.stringify(next)); } catch { /* ignore */ }
  }

  const live = integrations.filter((i) => i.status === "live");
  const soon = integrations.filter((i) => i.status === "soon");

  return (
    <div className={a.page}>
      <div className={a.pageHead}>
        <div>
          <h1 className={a.pageTitle}>Integrations</h1>
          <p className={a.pageSub}>Exports, reports and an MCP server today. CRMs and chat tools next.</p>
        </div>
      </div>

      <section id="mcp" className={s.mcp}>
        <div className={s.mcpText}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}><span className={s.intMark}><Brand id="mcp" size={18} /></span><span className="badge badge-signal">Live</span></div>
          <h2>MCP server</h2>
          <p className="muted" style={{ margin: 0, fontSize: 14 }}>Ask Claude, Cursor or any MCP client about your campaigns, replies and hot leads. It can read — it can’t send or spend.</p>
          <ol>
            <li>Set <code>FRESHLIEN_MCP_TOKEN</code> in your deployment’s environment.</li>
            <li>Paste this config into your MCP client, using that token.</li>
            <li>Ask: “Which leads replied this week?”</li>
          </ol>
          <div className={s.tools}>{mcpTools.map((t) => <code key={t}>{t}</code>)}</div>
          <div className="muted" style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 12.5 }}>Works with <Brand id="claude" size={15} /> Claude <Brand id="cursor" size={15} /> Cursor</div>
        </div>
        <pre className={s.code}>
          <button className={`btn btn-ghost btn-sm ${s.copy}`} onClick={() => { navigator.clipboard?.writeText(config); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
            {copied ? <><Icon name="check" size="sm" /> Copied</> : <><Icon name="copy" size="sm" /> Copy</>}
          </button>
          {config}
        </pre>
      </section>

      <h2 className={s.sectionTitle}>Built in</h2>
      <div className={s.intGrid}>
        {live.filter((i) => i.name !== "MCP server").map((i) => (
          <Link key={i.name} href={i.href ?? "#"} className={s.int}>
            <div className={s.intTop}><span className={s.intMark}><Brand id={brandFor(i.name)} size={18} title={i.name} /></span><span className="badge badge-signal">Live</span></div>
            <h3>{i.name}</h3><p>{i.body}</p>
          </Link>
        ))}
      </div>

      <h2 className={s.sectionTitle}>Coming soon</h2>
      <div className={s.intGrid}>
        {soon.map((i) => {
          const on = notify.includes(i.name);
          return (
            <div key={i.name} className={s.int}>
              <div className={s.intTop}><span className={s.intMark}><Brand id={brandFor(i.name)} size={18} title={i.name} /></span><span className="badge">{i.category}</span></div>
              <h3>{i.name}</h3><p>{i.body}</p>
              <button className={`btn btn-sm ${on ? "btn-ghost" : "btn-quiet"}`} style={{ justifySelf: "start" }} onClick={() => toggle(i.name)}>
                {on ? <><Icon name="check" size="sm" /> On your list</> : <><Icon name="notify" size="sm" /> Want this</>}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
