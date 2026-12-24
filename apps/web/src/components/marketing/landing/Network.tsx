import Link from "next/link";
import { ArrowRight, FileText, Webhook } from "lucide-react";
import { Brand, brandColor } from "@/components/ui/Brand";
import s from "./network.module.css";

const tools = [
  { id: "slack", marks: ["slack"], title: "Slack", body: "Notify a channel when a buyer replies.", setup: "Create an incoming webhook for your channel. Paste its URL in FreshLien and send a test message." },
  { id: "booking", marks: ["calendly", "cal"], title: "Calendly & Cal.com", body: "Your booking link, already in the reply.", setup: "Copy your public event link into Integrations. Review the draft in your inbox before you send it." },
  { id: "mcp", marks: ["mcp", "claude", "cursor"], title: "Claude & Cursor", body: "Ask it who replied this week.", setup: "Use the MCP server address and credentials from Integrations in your client. Your assistant can read results. Sending and launching stay in FreshLien." },
  { id: "sheets", marks: ["sheets"], title: "Google Sheets", body: "Your leads as a CSV.", setup: "Filter Interested by company or campaign, export the CSV, then import it in Sheets. Export again when you need an updated list." },
  { id: "report", marks: ["pdf"], title: "PDF reports", body: "Export a client summary with private details hidden.", setup: "Choose Client summary to hide contact details, campaign names and spend. Use Save as PDF in the print window." },
  { id: "webhook", marks: ["webhook"], title: "Webhooks", body: "Send replies to your own system.", setup: "Connect a receiving URL in Integrations. Check that your system receives the test event before using it for team alerts." },
];

function Mark({ id }: { id: string }) {
  if (id === "pdf") return <FileText size={30} color="#c13a31" />;
  if (id === "webhook") return <Webhook size={30} />;
  return <Brand id={id} size={30} title="" />;
}

/** The tools you already use, on one line. The full guide is /integrations. */
export function Network() {
  return (
    <section id="network" className={s.strip}>
      <div className="container">
        <h2 className="h-section">It works with what you use.</h2>
        <ul>
          {tools.map(tool => <li key={tool.id}><Link href={`/integrations#${tool.id}`}><Marks marks={tool.marks} />{tool.title}</Link></li>)}
        </ul>
      </div>
    </section>
  );
}

function Marks({ marks }: { marks: string[] }) {
  return <span className={s.marks} aria-hidden="true">{marks.map(id => <span key={id} style={{ color: (id !== "cal" && brandColor(id)) || "var(--fg)" }}><Mark id={id} /></span>)}</span>;
}

export function Integrations({ approved }: { approved: boolean }) {
  return (
    <section className={s.guide}>
      <div className={s.photo}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/photos/doors/bell.webp" alt="A hand pressing an old brass doorbell" width={1100} height={1375} />
      </div>
      <div className={s.words}>
        <h1>Someone replies. You hear about it.</h1>
        <p className={s.lead}>Send replies to the tools you already have open.</p>
        <ul className={s.tools}>
          {tools.map(tool => {
            const target = tool.id === "sheets" ? "/app/leads" : tool.id === "report" ? "/app/report" : tool.id === "mcp" ? "/app/integrations#mcp" : `/app/integrations?connect=${tool.id}`;
            return (
              <li key={tool.id} id={tool.id}>
                <Marks marks={tool.marks} />
                <h2>{tool.title}</h2>
                <p>{tool.body}</p>
                <details>
                  <summary>How to set it up</summary>
                  <p>{tool.setup}</p>
                  <Link href={approved ? target : `/signup?${new URLSearchParams({ next: target })}`}>{approved ? "Open in FreshLien" : "Start free"} <ArrowRight size={15} aria-hidden="true" /></Link>
                </details>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
