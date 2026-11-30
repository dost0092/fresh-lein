import { CircleAlert, CircleDashed, ShieldCheck } from "lucide-react";
import { Brand } from "@/components/ui/Brand";
import type { RoomPayload } from "@/lib/types";
import s from "./room.module.css";

type Seal = "valid" | "tampered" | "sample";

const money = (n: number, cur: string) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: cur || "USD", maximumFractionDigits: 0 }).format(n);
const pct = (n: number) => `${(n * 100).toFixed(n < 0.1 && n > -0.1 ? 1 : 0)}%`;
const mon = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleString("en-US", { month: "short", timeZone: "UTC" });
const utc = (iso: string) => iso.replace("T", " ").slice(0, 16) + " UTC";

/** Vertical bars: 4px rounded top, flat on the baseline, 2px gaps, hover readout per bar. */
function Bars({ data, label, format }: { data: { x: string; y: number; tip: string }[]; label: string; format: (n: number) => string }) {
  const W = 600, H = 180, pad = 22;
  const max = Math.max(1, ...data.map((d) => d.y));
  const bw = (W - (data.length - 1) * 2) / data.length;
  return (
    <figure className={s.fig}>
      <svg viewBox={`0 0 ${W} ${H + pad}`} className={s.svg} role="img" aria-label={label}>
        {[0.5, 1].map((t) => <line key={t} x1={0} x2={W} y1={H - H * t} y2={H - H * t} className={s.grid} />)}
        <text x={0} y={H - H + 11} className={s.axis}>{format(max)}</text>
        {data.map((d, i) => {
          const h = Math.max(d.y > 0 ? 2 : 0, (d.y / max) * (H - 16));
          const x = i * (bw + 2);
          const r = Math.min(4, bw / 2, h);
          const y = H - h;
          return (
            <g key={d.x} className={s.bar} tabIndex={0}>
              <title>{d.tip}</title>
              <rect x={x} y={0} width={bw} height={H} className={s.hit} />
              <path className={s.barMark} d={`M${x},${H} V${y + r} Q${x},${y} ${x + r},${y} H${x + bw - r} Q${x + bw},${y} ${x + bw},${y + r} V${H} Z`} />
              <text x={x + bw / 2} y={H + 16} textAnchor="middle" className={s.axis}>{d.x}</text>
            </g>
          );
        })}
        <line x1={0} x2={W} y1={H} y2={H} className={s.base} />
      </svg>
    </figure>
  );
}

/** 2px line with ≥8px hover markers and native readouts. */
function Line({ data, label, min = 0, max = 1, format }: { data: { x: string; y: number }[]; label: string; min?: number; max?: number; format: (n: number) => string }) {
  const W = 600, H = 160, pad = 22;
  if (data.length < 2) return <p className={s.muted}>Not enough months yet.</p>;
  const sx = (i: number) => 6 + (i / (data.length - 1)) * (W - 12);
  const sy = (v: number) => H - ((v - min) / (max - min || 1)) * (H - 12) - 6;
  const d = data.map((p, i) => `${i ? "L" : "M"}${sx(i).toFixed(1)},${sy(p.y).toFixed(1)}`).join(" ");
  return (
    <figure className={s.fig}>
      <svg viewBox={`0 0 ${W} ${H + pad}`} className={s.svg} role="img" aria-label={label}>
        {[min, (min + max) / 2, max].map((t) => (
          <g key={t}><line x1={0} x2={W} y1={sy(t)} y2={sy(t)} className={s.grid} /><text x={W} y={sy(t) - 4} textAnchor="end" className={s.axis}>{format(t)}</text></g>
        ))}
        <path d={d} className={s.line} />
        {data.map((p, i) => (
          <g key={p.x} className={s.pt} tabIndex={0}>
            <title>{`${p.x}: ${format(p.y)}`}</title>
            <rect x={sx(i) - 14} y={0} width={28} height={H} className={s.hit} />
            <circle cx={sx(i)} cy={sy(p.y)} r={4} className={s.dot} />
            {(i === 0 || i === data.length - 1 || i % 3 === 0) && <text x={sx(i)} y={H + 16} textAnchor="middle" className={s.axis}>{mon(p.x)}</text>}
          </g>
        ))}
      </svg>
    </figure>
  );
}

export function RoomView({ p, seal }: { p: RoomPayload; seal: Seal }) {
  const st = p.metrics.stripe;
  const gh = p.metrics.github;
  const ageDays = Math.floor((Date.now() - Date.parse(p.issuedAt)) / 86400_000);
  const lastRet = st?.retention[st.retention.length - 1];

  return (
    <div className={`${s.room} dots`}>
      <div className={s.wrap}>
        <header className={s.head}>
          <span className="label-mono">Deal room</span>
          {seal === "valid" && (
            <span className={`${s.seal} ${ageDays > 30 ? s.sealWarn : s.sealOk}`}>
              {ageDays > 30 ? <CircleAlert size={13} /> : <ShieldCheck size={13} />}
              Signature valid · read from source {utc(p.issuedAt)}{ageDays > 30 ? ` · ${ageDays} days old` : ""}
            </span>
          )}
          {seal === "sample" && <span className={`${s.seal} ${s.sealWarn}`}><CircleDashed size={13} /> Sample room — not verified</span>}
        </header>

        <h1 className={s.title}>{p.company}</h1>
        {p.oneLiner && <p className={s.lead}>{p.oneLiner}</p>}

        {st && (
          <section className={s.section}>
            <div className={s.sectionHead}>
              <h2>Revenue</h2>
              <span className={`${s.badge} ${seal === "sample" ? s.badgeWarn : s.badgeOk}`}><Brand id="stripe" size={12} /> {seal === "sample" ? "Sample data" : "Stripe-verified revenue"}</span>
            </div>
            <div className={s.tiles}>
              <div className={s.tile}><span>Revenue, last full month</span><b className="num">{money(st.mrr, st.currency)}</b></div>
              <div className={s.tile}><span>Avg. month-over-month, 3 mo</span><b className="num">{st.momGrowth === null ? "—" : `${st.momGrowth >= 0 ? "+" : ""}${pct(st.momGrowth)}`}</b></div>
              <div className={s.tile}><span>Paying customers</span><b className="num">{st.payingCustomers.toLocaleString()}</b></div>
              <div className={s.tile}><span>Customer retention, last month</span><b className="num">{lastRet ? pct(lastRet.rate) : "—"}</b></div>
            </div>
            <h3 className={s.chartTitle}>Paid invoices per month · {st.currency}</h3>
            <Bars
              label="Paid invoice revenue per month, last 12 months"
              format={(n) => money(n, st.currency)}
              data={st.months.map((m) => ({ x: mon(m.month), y: m.revenue, tip: `${m.month}: ${money(m.revenue, st.currency)} · ${m.customers} customers` }))}
            />
            <h3 className={s.chartTitle}>Customer retention · share of last month&apos;s paying customers who paid again</h3>
            <Line label="Monthly customer retention" data={st.retention.map((r) => ({ x: r.month, y: r.rate }))} min={Math.min(0.5, ...st.retention.map((r) => r.rate))} max={1} format={pct} />
            <details className={s.table}>
              <summary>View as table</summary>
              <table>
                <thead><tr><th>Month</th><th>Revenue</th><th>Customers</th></tr></thead>
                <tbody>{st.months.map((m) => <tr key={m.month}><td className="num">{m.month}</td><td className="num">{money(m.revenue, st.currency)}</td><td className="num">{m.customers}</td></tr>)}</tbody>
              </table>
            </details>
          </section>
        )}

        {gh && (
          <section className={s.section}>
            <div className={s.sectionHead}>
              <h2>Engineering</h2>
              <span className={`${s.badge} ${seal === "sample" ? s.badgeWarn : s.badgeOk}`}><Brand id="github" size={12} /> {seal === "sample" ? "Sample data" : `GitHub · ${gh.repo}`}</span>
            </div>
            <div className={s.tiles}>
              <div className={s.tile}><span>Commits, last 12 weeks</span><b className="num">{gh.weeks.reduce((a, w) => a + w.commits, 0).toLocaleString()}</b></div>
              <div className={s.tile}><span>Contributors</span><b className="num">{gh.contributors >= 100 ? "100+" : gh.contributors}</b></div>
              <div className={s.tile}><span>Stars</span><b className="num">{gh.stars.toLocaleString()}</b></div>
              <div className={s.tile}><span>Last push</span><b className="num">{gh.lastPush.slice(0, 10)}</b></div>
            </div>
            {gh.weeks.length > 0 && (
              <>
                <h3 className={s.chartTitle}>Commits per week</h3>
                <Bars label="Commits per week, last 12 weeks" format={(n) => String(n)} data={gh.weeks.map((w) => ({ x: w.week.slice(5), y: w.commits, tip: `Week of ${w.week}: ${w.commits} commits` }))} />
              </>
            )}
          </section>
        )}

        {p.claims.length > 0 && (
          <section className={s.section}>
            <div className={s.sectionHead}><h2>Stated by the founder</h2><span className={s.badge}>Not verified</span></div>
            <ul className={s.claims}>{p.claims.map((c) => <li key={c}>{c}</li>)}</ul>
          </section>
        )}

        <footer className={s.foot}>
          <p>Numbers above were read directly from {[st && "Stripe", gh && "GitHub"].filter(Boolean).join(" and ") || "the source"} with read-only access, then sealed with a signature. Changing any part of this link breaks the seal. Statements under “Stated by the founder” were not checked.</p>
          <span className="label-mono">FreshLien Deal Room</span>
        </footer>
      </div>
    </div>
  );
}

export function BrokenRoom({ reason }: { reason: "tampered" | "malformed" | "disabled" }) {
  return (
    <div className={`${s.room} dots`}>
      <div className={s.wrap}>
        <header className={s.head}><span className="label-mono">Deal room</span></header>
        <div className={s.broken}>
          <CircleAlert size={18} />
          <h1>{reason === "tampered" ? "This room's seal is broken" : reason === "disabled" ? "Deal rooms aren't enabled here" : "This link is incomplete"}</h1>
          <p>{reason === "tampered"
            ? "The numbers in this link were changed after they were read from the source. Don't rely on them — ask the sender for a fresh link."
            : reason === "disabled"
              ? "The site owner hasn't turned on verified rooms yet."
              : "Part of the link is missing. Ask the sender to share it again."}</p>
        </div>
      </div>
    </div>
  );
}
