import Link from "next/link";
import { ArrowRight, FileText, Webhook } from "lucide-react";
import { Brand, brandColor } from "@/components/ui/Brand";
import { SectionHead } from "./SectionHead";
import s from "./story.module.css";

const tools = [
  { id: "slack", marks: ["slack"], title: "Slack", body: "Notify a channel when a buyer replies.", setup: "Create an incoming webhook for your channel. Paste its URL in FreshLien and send a test message." },
  { id: "booking", marks: ["calendly", "cal"], title: "Calendly & Cal.com", body: "Your booking link, already in the reply.", setup: "Copy your public event link into Integrations. Review the draft in your inbox before you send it." },
  { id: "mcp", marks: ["mcp", "claude", "cursor"], title: "Claude & Cursor", body: "Ask it who replied this week.", setup: "Use the MCP server address and credentials from Integrations in your client. Your assistant can read results. Sending and launching stay in FreshLien." },
  { id: "sheets", marks: ["sheets"], title: "Google Sheets", body: "Your leads as a CSV.", setup: "Filter Interested by company or campaign, export the CSV, then import it in Sheets. Export again when you need an updated list." },
  { id: "report", marks: ["pdf"], title: "PDF reports", body: "Export a client summary with private details hidden.", setup: "Choose Client summary to hide contact details, campaign names and spend. Use Save as PDF in the print window." },
  { id: "webhook", marks: ["webhook"], title: "Webhooks", body: "Send replies to your own system.", setup: "Connect a receiving URL in Integrations. Check that your system receives the test event before using it for team alerts." },
];

function Mark({ id }: { id: string }) {
  if (id === "slack") return (
    <svg width="26" height="26" viewBox="0 0 124 124" aria-hidden="true">
      {["#36C5F0", "#2EB67D", "#ECB22E", "#E01E5A"].map((fill,i) => (
        <g key={fill} fill={fill} transform={`rotate(${90*i} 62 62)`}>
          <rect x="1" y="33" width="58" height="26" rx="13" />
          <path d="M59 27H46a13 13 0 1 1 13-13Z" />
        </g>
      ))}
    </svg>
  );
  if (id === "pdf") return <FileText color="#c13a31" />;
  if (id === "webhook") return <Webhook />;
  return <Brand id={id} size={25} title="" />;
}

export function Network({ guide = false, approved = false }: { guide?: boolean; approved?: boolean }) {
  return (
    <section id="network" className={s.network}>
      <div className="container">
        {guide ? <header className={s.intro}>
          <p>Integrations &amp; MCP</p>
          <h1>Works with what you use</h1>
          <span>Get replies where you already work.</span>
        </header> : <SectionHead title="Bring replies into your workflow" sub="Get alerts, share campaign reports and offer buyers a time to talk.">
          <Link href="/integrations" className="btn btn-ghost">Explore integrations <ArrowRight size={15} /></Link>
        </SectionHead>}
        <div className={s.tools}>
          {tools.map(tool => {
            const summary = <>
              <div className={s.marks} aria-hidden="true">{tool.marks.map(id => <span key={id} style={{ color: brandColor(id) ?? "var(--fg)" }}><Mark id={id} /></span>)}</div>
              <h3>{tool.title}</h3>
              <p>{tool.body}</p>
            </>;
            if (!guide) return <Link className={s.tool} key={tool.id} href={`/integrations#${tool.id}`}>{summary}<ArrowRight size={16} /></Link>;
            const target = tool.id === "sheets" ? "/app/leads" : tool.id === "report" ? "/app/report" : tool.id === "mcp" ? "/app/integrations#mcp" : `/app/integrations?connect=${tool.id}`;
            return <article className={s.tool} key={tool.id} id={tool.id}>
              {summary}<p className={s.setup}>{tool.setup}</p>
              <Link className="link" href={approved ? target : `/signup?${new URLSearchParams({ next: target })}`}>
                {approved ? "Open in FreshLien" : "Start free"} <ArrowRight size={14} />
              </Link>
            </article>;
          })}
        </div>
        {guide && <div className={s.actions}><Link href="/signup" className="btn btn-primary">Start free <ArrowRight size={15} /></Link><Link href="/product" className="btn btn-ghost">Take the tour</Link></div>}
      </div>
    </section>
  );
}
