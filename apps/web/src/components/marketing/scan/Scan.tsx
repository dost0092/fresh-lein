"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Building2, Package, Target, Users, Mail, ArrowRight, Check, CircleAlert, Clipboard, Globe2, Lock, Search } from "lucide-react";
import { FREE_EMAILS } from "@/lib/plans";
import { productDomain } from "@/lib/productDomain";
import type { Analysis, Company, Email, Person, ScanEvent, Segment, SiteFacts } from "@/lib/scan";
import { useSignedIn } from "../Nav";
import s from "./scan.module.css";

const marks = [Globe2, Package, Target, Building2, Users, Mail];
const notices = {
  offline: "Live matching isn’t connected. Review your audience and draft below, or book a demo for help.",
  paused: "Live matching is paused. You can still review your audience and draft.",
  busy: "Search is busy. Try again in a few minutes.",
  unavailable: "Some matching results couldn’t load. Please try again.",
};
const STEPS = [
  { key: "research", label: "Website", working: "Reading your website" },
  { key: "product", label: "Offer", working: "Identifying your offer and potential buyers" },
  { key: "segments", label: "Buyer groups", working: "Grouping potential buyers" },
  { key: "companies", label: "Companies", working: "Checking company matches" },
  { key: "people", label: "Contacts", working: "Checking decision makers" },
  { key: "email", label: "Email", working: "Drafting your first email" },
];

type State = {
  issue?: keyof typeof notices;
  site?: SiteFacts; analysis?: Analysis;
  companies?: { list: Company[]; total: number | null; live: boolean; segment: number };
  people?: { list: Person[]; live: boolean };
  email?: Email; done?: boolean; error?: string;
};

export function Scan() {
  return (
    <Suspense fallback={<div className={s.page} role="status"><div className="container">Loading website scan…</div></div>}>
      <ScanRoute />
    </Suspense>
  );
}

function ScanRoute() {
  const raw = useSearchParams().get("site") || "";
  const site = productDomain(raw);
  return site ? <ScanRun key={site} domain={site} /> : <Start initial={raw} />;
}

type RunProps = {
  domain: string;
  /** In the workspace: follows the app theme and ends with building the campaign, not a demo. */
  onUse?: (analysis: Analysis, segment: Segment) => void;
  onChange?: () => void;
};

function Start({ initial }: { initial: string }) {
  const router = useRouter();
  const [error, setError] = useState(Boolean(initial));
  return (
    <section className={s.page}>
      <div className={s.intro}>
        <h1>Website scan</h1>
        <p>Find potential customers for your startup and preview a first email. Nothing gets sent during a scan.</p>
        <div className={s.card}>
          <header className={s.head}><Globe2 size={16} /><h2>Your website</h2><small>Free · No account required</small></header>
          <form className={s.form} action="/scan" onSubmit={e => {
            e.preventDefault();
            const field = e.currentTarget.querySelector("input");
            const domain = productDomain(field?.value ?? "");
            if (!domain) {
              setError(true);
              field?.focus();
              return;
            }
            router.push("/scan?site=" + encodeURIComponent(domain));
          }}>
            <label htmlFor="scan-site">Public website</label>
            <div>
              <input name="site" id="scan-site" defaultValue={initial} placeholder="yourcompany.com" inputMode="url" autoCapitalize="none" spellCheck={false} maxLength={4096} aria-invalid={error} aria-describedby="site-help" onChange={() => setError(false)} />
              <button type="submit" className={s.primary}><Search size={16} /> Scan website</button>
            </div>
            <small id="site-help" role={error ? "alert" : undefined}>{error ? "Enter a public website like yourcompany.com." : "Third-party providers help us read your public homepage. We remove paths and tracking details."}</small>
          </form>
        </div>
        <p>No website yet? <Link href="/demo">Book a demo</Link> and describe what you sell.</p>
      </div>
    </section>
  );
}

export function ScanRun({ domain, onUse, onChange }: RunProps) {
  const inApp = Boolean(onUse);
  const [st, setSt] = useState<State>({});
  const [picked, setPicked] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);
  const me = useSignedIn();
  const router = useRouter();

  useEffect(() => {
    const ctl = new AbortController();
    const timeout = window.setTimeout(() => {
      ctl.abort();
      setSt(x => ({ ...x, error: "The scan took too long. Check the website address or try again." }));
    }, 100_000);

    async function run() {
      try {
        const res = await fetch("/api/scan", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ site: domain }), signal: ctl.signal,
        });
        const reader = res.body?.getReader();
        if (!reader) throw new Error("No scan data");
        const dec = new TextDecoder();
        let buf = "";
        while (!ctl.signal.aborted) {
          const { done, value } = await reader.read();
          if (ctl.signal.aborted) return;
          buf += dec.decode(value, { stream: !done });
          const lines = buf.split("\n");
          buf = done ? "" : lines.pop() ?? "";
          for (const raw of lines) {
            if (!raw.trim()) continue;
            const e = JSON.parse(raw) as ScanEvent;
            if (e.step === "research") setSt(x => ({ ...x, site: e.site }));
            else if (e.step === "segments") setSt(x => ({ ...x, analysis: e.analysis }));
            else if (e.step === "companies") setSt(x => ({ ...x, issue: e.issue, companies: { list: e.companies, total: e.total, live: e.live, segment: e.segment } }));
            else if (e.step === "people") setSt(x => ({ ...x, issue: e.issue ?? x.issue, people: { list: e.people, live: e.live } }));
            else if (e.step === "email") setSt(x => ({ ...x, email: e.email }));
            else if (e.step === "done" || e.step === "error") {
              if (e.step === "done") setSt(x => ({ ...x, done: true }));
              else setSt(x => ({ ...x, error: e.message }));
              return;
            }
          }
          if (done) throw new Error("Incomplete scan");
        }
      } catch {
        if (!ctl.signal.aborted) setSt(x => ({ ...x, error: "The connection closed before the scan finished. Try again." }));
      } finally {
        clearTimeout(timeout);
      }
    }
    // Avoid making a chargeable request on a discarded strict-mode mount.
    const start = window.setTimeout(run, 0);
    return () => { ctl.abort(); clearTimeout(start); clearTimeout(timeout); };
  }, [domain, attempt]);

  const at = st.email ? 6 : st.people ? 5 : st.companies ? 4 : st.analysis ? 3 : st.site ? 1 : 0;
  const finished = Boolean(st.done && !st.error);
  const unavailable = (i: number) => (i === 3 && st.companies?.live === false) || (i === 4 && st.people?.live === false);
  const missing = STEPS.filter((_, i) => unavailable(i)).length;
  const status = st.error ? "Stopped" : !finished ? "Running" : missing ? "Partial results" : "Complete";
  const jump = (key: string) => {
    const el = document.getElementById("scan-" + key);
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: "start" });
  };
  const pick = picked ?? st.companies?.segment ?? 0;
  const chosen = st.analysis?.segments[pick];
  const changedAudience = inApp && pick !== (st.companies?.segment ?? 0);
  const use = () => { if (st.analysis && chosen) onUse?.(st.analysis, chosen); };
  const book = () => {
    try { sessionStorage.setItem("fl:demoSite", domain); } catch { /* the demo page still works */ }
    router.push("/demo?from=website");
  };

  return (
    <section className={`${s.page} ${inApp ? s.inApp : ""}`}>
      <div className={s.wrap}>
        <header className={s.heading}>
          <div>
            <div className={s.title}>
              <h1>Website scan</h1>
              <span className={s.status} data-status={status}>{status}</span>
            </div>
            <div className={s.target}>
              <Globe2 size={14} /><code>{domain}</code>
              {onChange ? <button type="button" onClick={onChange}>Change</button> : <Link href="/scan">Change</Link>}
            </div>
          </div>
          {finished && (inApp
            ? <button className={s.primary} onClick={use} disabled={!chosen}>Build this campaign <ArrowRight size={16} /></button>
            : <button className={s.primary} onClick={book}>Book a demo <ArrowRight size={16} /></button>)}
        </header>
        <div className={s.layout}>
          <aside className={s.rail}>
            <div className={s.summary}>
              <strong>Scan results</strong>
              <span>{at - missing} / {STEPS.length}</span>
            </div>
            <ol className={s.steps}>
              {STEPS.map(({ label, key }, i) => {
                const ready = i < at;
                const current = !finished && i === at;
                const count = i === 2 ? st.analysis?.segments.length : i === 3 ? st.companies?.list.length : i === 4 ? st.people?.list.length : null;
                return (
                  <li key={key}>
                    <button type="button" aria-current={current ? "step" : undefined} disabled={!ready} onClick={() => jump(key)}>
                      <span className={s.dot} data-missing={unavailable(i) || undefined}>{unavailable(i) ? <CircleAlert size={14} /> : ready ? <Check size={13} /> : i + 1}</span>
                      <span>{label}</span>
                      {unavailable(i) ? <small aria-label="Search unavailable">—</small> : count != null && <small>{count}</small>}
                    </button>
                  </li>
                );
              })}
            </ol>
            <div className={s.activity} role="status">
              {st.error ? "Scan stopped" : finished ? missing ? "Some searches were unavailable. No emails sent." : "Scan complete. No emails sent." : (STEPS[at]?.working ?? "Finishing your scan") + "…"}
            </div>
          </aside>
          <div className={s.results}>
            {finished && st.issue && <div className={s.notice} role="status">
              <CircleAlert size={16} /><span>{notices[st.issue]}</span>
              {["busy", "unavailable"].includes(st.issue) && <button className={s.secondary} onClick={() => { setPicked(null); setSt({}); setAttempt(n => n + 1); }}>Retry scan</button>}
            </div>}
            {st.error && (
              <div className={s.errorCard} role="alert">
                <h2><CircleAlert size={16} /> Scan interrupted</h2>
                <p>{st.error}</p>
                <div className={s.ctaRow}>
                  <button type="button" className={s.primary} onClick={() => { setSt({}); setAttempt(n => n + 1); }}>Try again</button>
                  {inApp ? <button className={s.secondary} onClick={onChange}>Back to the brief</button>
                    : <button className={s.secondary} onClick={book}>Book a demo</button>}
                </div>
              </div>
            )}
            {st.site && <Research site={st.site} />}
            {st.analysis && <Product a={st.analysis} />}
            {st.analysis && <Segments a={st.analysis} best={st.companies?.segment ?? 0} pick={pick} onPick={inApp && finished ? setPicked : undefined} />}
            {changedAudience && <div role="status" className={s.notice}><Target size={16} />Build the campaign to search for this group. The preview below is for {st.analysis?.segments[st.companies?.segment ?? 0]?.name}.</div>}
            {st.companies && <Companies c={st.companies} segment={st.analysis?.segments[st.companies.segment]?.name ?? ""} inApp={inApp} />}
            {st.people && <People p={st.people} inApp={inApp} />}
            {st.email && <EmailCard email={st.email} />}
            {!finished && !st.error && <Skeleton />}
            {finished && inApp && chosen && (
              <div className={`${s.card} ${s.final}`}>
                <h2>Build a campaign for {chosen.name}</h2>
                <p>We’ll find contacts for this group and prepare a sequence. Review the list and emails before you approve sending.</p>
                <div className={s.ctaRow}>
                  <button className={s.primary} onClick={use}>Build this campaign <ArrowRight size={16} /></button>
                  <button type="button" className={s.secondary} onClick={onChange}>Change website</button>
                </div>
              </div>
            )}
            {finished && !inApp && (
              <div className={`${s.card} ${s.final}`}>
                <h2>Review your audience with us</h2>
                <p>In a 30-minute demo, we’ll choose who to contact and draft your first email together. Your first {FREE_EMAILS} emails are free.</p>
                <div className={s.ctaRow}>
                  <button className={s.primary} onClick={book}>Book a demo <ArrowRight size={16} /></button>
                  {me && <Link className={s.secondary} href={"/app/new?project=new&book=customers&from=website&site=" + encodeURIComponent(domain)}>Build in my workspace</Link>}
                  <Link className={s.secondary} href="/scan">Scan another website</Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function Skeleton() {
  return <div className={`${s.card} ${s.skeleton}`} aria-hidden="true"><i /><i /><i /></div>;
}

function Head({ n, title, note }: { n: number; title: string; note?: string }) {
  const Mark = marks[n - 1];
  return <header className={s.head}><Mark className={s.sectionMark} aria-hidden="true" size={16} /><h2>{title}</h2>{note && <small>{note}</small>}</header>;
}

function Research({ site }: { site: SiteFacts }) {
  const facts = [site.industry, site.location, site.size && `${site.size} employees`, site.funding].filter(Boolean) as string[];
  return (
    <article className={s.card} tabIndex={-1} id="scan-research">
      <Head n={1} title="Your company" note={site.rendered ? "Rendered homepage" : site.reachable ? "Website" : "Public sources"} />
      <div className={s.company}>
        <span className={s.logo}>{site.logo ? <img src={site.logo} alt="" referrerPolicy="no-referrer" onError={e => { e.currentTarget.style.display = "none"; }} /> : null}<b>{site.name.charAt(0)}</b></span>
        <div><strong>{site.name}</strong><a href={`https://${site.domain}`} target="_blank" rel="noopener noreferrer nofollow">{site.domain}</a></div>
      </div>
      {site.description ? <p className={s.lead}>{site.description}</p>
        : !site.reachable && <p className={s.lead}>We couldn’t read your homepage. Check the details below before using them.</p>}
      {facts.length > 0 && <ul className={s.chips}>{facts.map(f => <li key={f}>{f}</li>)}</ul>}
      {site.headings.length > 0 && <div className={s.quote}><small>What your site leads with</small>{site.headings.slice(0, 3).map(h => <q key={h}>{h.length > 110 ? h.slice(0, 107).trimEnd() + "…" : h}</q>)}</div>}
    </article>
  );
}

function Product({ a }: { a: Analysis }) {
  return (
    <article className={s.card} tabIndex={-1} id="scan-product">
      <Head n={2} title="What you sell" note={a.source === "basic" ? "Preliminary · review before use" : undefined} />
      <p className={s.big}>{a.oneLiner}</p>
      <div className={s.kv}><span>Category</span><b>{a.category}</b></div>
      {a.buyerSearches.length > 0 && <>
        <small className={s.label}><Search size={13} /> How buyers look for this</small>
        <ul className={s.chips}>{a.buyerSearches.map(q => <li key={q}>“{q}”</li>)}</ul>
      </>}
    </article>
  );
}

function Segments({ a, best, pick, onPick }: { a: Analysis; best: number; pick: number; onPick?: (i: number) => void }) {
  return (
    <article className={s.card} tabIndex={-1} id="scan-segments">
      <Head n={3} title="Who to contact first" note={onPick ? "Choose a group for your campaign" : "Suggested groups"} />
      <div className={s.segments}>
        {a.segments.map((g, i) => {
          const Tag = onPick ? "button" : "div";
          return (
          <Tag key={g.name} className={s.segment} data-pick={i === pick || undefined} {...(onPick ? { type: "button" as const, onClick: () => onPick(i), "aria-pressed": i === pick } : {})}>
            {i === best && <em>{onPick && i !== pick ? "Recommended" : "Suggested"}</em>}
            <strong>{g.name}</strong>
            <p>{g.pitch}</p>
            <div className={s.pain}><small>Problem to address</small>{g.pain}</div>
            <ul>{g.criteria.map(c => <li key={c}><Check size={13} />{c}</li>)}</ul>
            <div className={s.titles}>{g.titles.join(" · ")} · {g.geography}</div>
          </Tag>
          );
        })}
      </div>
    </article>
  );
}

function Locked({ text }: { text: string }) {
  return <div className={s.locked}><Lock size={16} /> {text}</div>;
}

function Companies({ c, segment, inApp }: { c: { list: Company[]; total: number | null; live: boolean }; segment: string; inApp: boolean }) {
  return (
    <article className={s.card} tabIndex={-1} id="scan-companies">
      <Head n={4} title="Companies that match" note={c.total ? `${c.total.toLocaleString()} found for ${segment} · showing ${c.list.length}` : segment} />
      {c.list.length ? (
        <ul className={s.rows}>
          {c.list.map(x => (
            <li key={x.domain}>
              <span className={s.avatar}>{x.name.charAt(0)}</span>
              <div><strong>{x.name}</strong><small>{x.domain}</small>{x.description && <p>{x.description}</p>}</div>
              <div className={s.meta}>{[x.industry, x.location, x.size && `${x.size} people`].filter(Boolean).map(m => <span key={m}>{m}</span>)}</div>
            </li>
          ))}
        </ul>
      ) : <Locked text={inApp && c.live ? "The full company search runs when you build the campaign, with this segment already set up."
        : c.live ? "No close matches in a quick search. On your demo we widen the search together." : "Company search is unavailable here. We can review matches on your demo."} />}
    </article>
  );
}

function People({ p, inApp }: { p: { list: Person[]; live: boolean }; inApp: boolean }) {
  return (
    <article className={s.card} tabIndex={-1} id="scan-people">
      <Head n={5} title="Decision makers" note={p.list.length ? "Contact details unlock when you launch" : undefined} />
      {p.list.length ? (
        <ul className={s.rows}>
          {p.list.map((x, i) => (
            <li key={`${x.first}-${x.company}-${i}`}>
              <span className={s.avatar} data-tone={i % 3}>{x.first.charAt(0)}{x.initial}</span>
              <div><strong>{x.first} {x.initial}.</strong><small>{x.title}</small></div>
              <div className={s.meta}><span>{x.company}</span>{x.location && <span>{x.location}</span>}<span className={s.lock}><Lock size={12} /> email</span></div>
            </li>
          ))}
        </ul>
      ) : <Locked text={inApp && p.live ? "Sample decision makers come up on the next screen, when you build the campaign."
        : p.live ? "We'll pick the right people with you on the demo." : "Contact search is unavailable here. We can review potential buyers on your demo."} />}
    </article>
  );
}

function EmailCard({ email }: { email: Email }) {
  const [copyState, setCopyState] = useState("");
  const [body, setBody] = useState(email.body);
  return (
    <article className={s.card} tabIndex={-1} id="scan-email">
      <Head n={6} title="Your first email" note="Preview only · copy your edits to keep them" />
      <div className={s.mail}>
        <div><span>To</span>{email.to}</div>
        <div><span>Subject</span><b>{email.subject}</b></div>
        <textarea aria-label="Email text" value={body} onChange={e => { setBody(e.target.value); setCopyState(""); }} rows={Math.min(14, body.split("\n").length + 3)} />
      </div>
      <div className={s.ctaRow}>
        <button className={s.secondary} type="button" onClick={async () => {
          try {
            await navigator.clipboard.writeText(email.subject + "\n\n" + body);
            setCopyState("Copied");
          } catch {
            setCopyState("Select the text to copy it manually.");
          }
        }}><Clipboard size={14} /> Copy draft</button>
        <small role="status">{copyState}</small>
      </div>
      {email.why.length > 0 && <div className={s.why}><small>Why this audience</small><ul>{email.why.map(w => <li key={w}><Check size={13} />{w}</li>)}</ul></div>}
    </article>
  );
}
