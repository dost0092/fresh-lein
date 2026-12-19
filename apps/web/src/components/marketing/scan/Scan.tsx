"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { ArrowRight, Building2, CalendarCheck, Check, Globe2, Lock, Mail, Search, Sparkles, Target, Users } from "lucide-react";
import { FREE_EMAILS } from "@/lib/plans";
import { productDomain } from "@/lib/productDomain";
import type { Analysis, Company, Email, Person, ScanEvent, Segment, SiteFacts } from "@/lib/scan";
import { useSignedIn } from "../Nav";
import s from "./scan.module.css";

const STEPS = [
  { key: "research", label: "Reading your website", icon: Globe2, working: ["Opening the homepage", "Reading what you sell", "Looking up your company"] },
  { key: "product", label: "Understanding your product", icon: Sparkles, working: ["Finding the problem you solve", "Noting how buyers search"] },
  { key: "segments", label: "Choosing who buys", icon: Target, working: ["Comparing customer segments", "Ranking where to start"] },
  { key: "companies", label: "Finding matching companies", icon: Building2, working: ["Searching 105M+ companies", "Removing poor fits"] },
  { key: "people", label: "Finding decision makers", icon: Users, working: ["Searching 80M+ decision makers", "Picking one person per company"] },
  { key: "email", label: "Writing your first email", icon: Mail, working: ["Picking the best first lead", "Reading their company", "Writing the opener"] },
] as const;

type State = {
  site?: SiteFacts; analysis?: Analysis;
  companies?: { list: Company[]; total: number | null; live: boolean; segment: number };
  people?: { list: Person[]; live: boolean };
  email?: Email; done?: boolean; error?: string;
};

/** Index of the step being worked on (STEPS.length when finished). */
const progress = (st: State, shown: number) => Math.min(shown, st.done ? STEPS.length : STEPS.length - 1);

export function Scan() {
  return <Suspense fallback={<section className={s.page} />}><ScanFromUrl /></Suspense>;
}

/** Follows ?site= in the address, so changing the website starts a fresh scan instead of
 *  leaving the previous results on screen. */
function ScanFromUrl() {
  const site = productDomain(useSearchParams().get("site") ?? "");
  return site ? <ScanRun key={site} domain={site} /> : <Start />;
}

type RunProps = {
  domain: string;
  /** In the workspace: follows the app theme and ends with building the campaign, not a demo. */
  onUse?: (analysis: Analysis, segment: Segment) => void;
  onChange?: () => void;
};

function Start({ initial = "", message }: { initial?: string; message?: string }) {
  const router = useRouter();
  const [error, setError] = useState(message ?? "");
  return (
    <section className={s.page}>
      <div className={`container ${s.intro}`}>
        <span className={s.kicker}><Sparkles size={15} /> Free website scan</span>
        <h1>See who buys from you, <span>in about a minute.</span></h1>
        <p>Enter your website. FreshLien reads it, picks your best customer segments, finds the companies and decision makers, and writes your first email.</p>
        <form className={s.form} onSubmit={e => {
          e.preventDefault();
          const domain = productDomain(e.currentTarget.querySelector("input")?.value ?? "");
          if (!domain) return setError("Enter a public website like yourcompany.com.");
          router.push("/scan?site=" + encodeURIComponent(domain));
        }}>
          <label><Globe2 size={18} aria-hidden="true" />
            <input aria-label="Your product website" defaultValue={initial} placeholder="yourstartup.ai" inputMode="url" autoCapitalize="none" spellCheck={false} maxLength={300} onChange={() => setError("")} />
          </label>
          <button type="submit">Scan my website <ArrowRight size={17} /></button>
        </form>
        <div className={s.help} role={error ? "alert" : undefined}>{error || "Free · No sign-up · Nothing is sent"}</div>
      </div>
    </section>
  );
}

export function ScanRun({ domain, onUse, onChange }: RunProps) {
  const inApp = Boolean(onUse);
  const [st, setSt] = useState<State>({});
  const [picked, setPicked] = useState<number | null>(null);
  const [shown, setShown] = useState(0); // steps revealed so far, paced so each one lands
  const queue = useRef<number[]>([]);
  const me = useSignedIn();
  const router = useRouter();

  useEffect(() => {
    const ctl = new AbortController();
    const reached = (n: number) => { queue.current.push(n); };
    (async () => {
      try {
        const res = await fetch("/api/scan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ site: domain }), signal: ctl.signal });
        const reader = res.body?.getReader();
        if (!reader) throw new Error("no stream");
        const dec = new TextDecoder();
        let buf = "";
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          let nl: number;
          while ((nl = buf.indexOf("\n")) >= 0) {
            const raw = buf.slice(0, nl); buf = buf.slice(nl + 1);
            if (!raw.trim()) continue;
            const e = JSON.parse(raw) as ScanEvent;
            if (e.step === "research") { setSt(x => ({ ...x, site: e.site })); reached(1); }
            else if (e.step === "segments") { setSt(x => ({ ...x, analysis: e.analysis })); reached(2); reached(3); }
            else if (e.step === "companies") { setSt(x => ({ ...x, companies: { list: e.companies, total: e.total, live: e.live, segment: e.segment } })); reached(4); }
            else if (e.step === "people") { setSt(x => ({ ...x, people: { list: e.people, live: e.live } })); reached(5); }
            else if (e.step === "email") { setSt(x => ({ ...x, email: e.email })); reached(6); }
            else if (e.step === "done") setSt(x => ({ ...x, done: true }));
            else if (e.step === "error") setSt(x => ({ ...x, error: e.message }));
          }
        }
      } catch (err) {
        if (!ctl.signal.aborted) setSt(x => ({ ...x, error: "The scan stopped partway. Try again, or book a demo and we'll run it with you." }));
      }
    })();
    // Reveal one finished step at a time, at least 900 ms apart.
    const timer = setInterval(() => {
      const next = queue.current.shift();
      if (next !== undefined) setShown(n => Math.max(n, next));
    }, 900);
    return () => { ctl.abort(); clearInterval(timer); };
  }, [domain]);

  const at = progress(st, shown);
  const finished = st.done && shown >= STEPS.length;
  const pick = picked ?? st.companies?.segment ?? 0;
  const chosen = st.analysis?.segments[pick];
  const use = () => { if (st.analysis && chosen) onUse?.(st.analysis, chosen); };
  const book = () => {
    try { sessionStorage.setItem("fl:demoSite", domain); } catch { /* the demo page still works */ }
    router.push("/demo?from=website");
  };

  return (
    <section className={`${s.page} ${inApp ? s.inApp : ""}`}>
      <div className={`${inApp ? "" : "container"} ${s.layout}`}>
        <aside className={s.rail}>
          <div className={s.target}><Globe2 size={16} /> {domain} {onChange ? <button type="button" onClick={onChange}>Change</button> : <Link href="/scan">Change</Link>}</div>
          <ol className={s.steps}>
            {STEPS.map((step, i) => {
              const state = st.error && i >= at ? "stopped" : i < at || finished ? "done" : i === at ? "active" : "waiting";
              return (
                <li key={step.key} data-state={state}>
                  <span className={s.dot}>{state === "done" ? <Check size={14} strokeWidth={3} /> : <step.icon size={14} />}</span>
                  <div><b>{step.label}</b>{state === "active" && <Working lines={step.working} />}</div>
                </li>
              );
            })}
          </ol>
          <p className={s.now}>{st.error ? "Stopped" : finished ? "Done. Your campaign is drafted." : `${STEPS[at].label}…`}</p>
          {finished && (inApp
            ? <button className={s.railCta} onClick={use} disabled={!chosen}><Sparkles size={17} /> Build this campaign</button>
            : <button className={s.railCta} onClick={book}><CalendarCheck size={17} /> Book a demo to launch</button>)}
        </aside>

        <div className={s.results} aria-live="polite">
          {st.error && (
            <div className={`${s.card} ${s.errorCard}`}>
              <h2>{st.error}</h2>
              <div className={s.ctaRow}>
                {inApp ? <button className={s.primary} onClick={onChange}>Back to the brief <ArrowRight size={16} /></button>
                  : <button className={s.primary} onClick={book}>Book a demo <ArrowRight size={16} /></button>}
                {!inApp && <Link className={s.secondary} href="/scan">Try another website</Link>}
              </div>
            </div>
          )}
          {!st.site && !st.error && <Skeleton />}
          {st.site && shown >= 1 && <Research site={st.site} />}
          {st.analysis && shown >= 2 && <Product a={st.analysis} inApp={inApp} />}
          {st.analysis && shown >= 3 && <Segments a={st.analysis} best={st.companies?.segment ?? 0} pick={pick} onPick={inApp && finished ? setPicked : undefined} />}
          {st.companies && shown >= 4 && <Companies c={st.companies} segment={st.analysis?.segments[st.companies.segment]?.name ?? ""} inApp={inApp} />}
          {st.people && shown >= 5 && <People p={st.people} inApp={inApp} />}
          {st.email && shown >= 6 && <EmailCard email={st.email} inApp={inApp} />}
          {finished && inApp && chosen && (
            <div className={`${s.card} ${s.final}`}>
              <span className={s.kicker}><Sparkles size={15} /> Ready to build</span>
              <h2>Build the campaign for {chosen.name}.</h2>
              <p>We’ll search the full audience for this segment, show you sample contacts and the email sequence, and nothing sends until you approve. Pick another segment above to change it.</p>
              <div className={s.ctaRow}>
                <button className={s.primary} onClick={use}>Build this campaign <ArrowRight size={16} /></button>
                <button type="button" className={s.secondary} onClick={onChange}>Change website</button>
              </div>
            </div>
          )}
          {finished && !inApp && (
            <div className={`${s.card} ${s.final}`}>
              <span className={s.kicker}><CalendarCheck size={15} /> Ready to launch</span>
              <h2>Your first campaign is drafted. Let’s launch it together.</h2>
              <p>Book a 30-minute demo. We’ll check this audience with you, unlock the contacts, connect sending, and your first {FREE_EMAILS} emails are on us.</p>
              <div className={s.ctaRow}>
                <button className={s.primary} onClick={book}>Book my demo <ArrowRight size={16} /></button>
                {me && <Link className={s.secondary} href={"/app/new?project=new&book=customers&from=website&site=" + encodeURIComponent(domain)}>Build it in my workspace</Link>}
                <Link className={s.secondary} href="/scan">Scan another website</Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function Working({ lines }: { lines: readonly string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI(n => (n + 1) % lines.length), 1600); return () => clearInterval(t); }, [lines]);
  return <span className={s.working}>{lines[i]}…</span>;
}

function Skeleton() {
  return <div className={`${s.card} ${s.skeleton}`} aria-hidden="true"><i /><i /><i /></div>;
}

function Head({ n, title, note }: { n: number; title: string; note?: string }) {
  return <header className={s.head}><span>{n}</span><h2>{title}</h2>{note && <small>{note}</small>}</header>;
}

function Research({ site }: { site: SiteFacts }) {
  const facts = [site.industry, site.location, site.size && `${site.size} employees`, site.funding].filter(Boolean) as string[];
  return (
    <article className={s.card}>
      <Head n={1} title="Your company" />
      <div className={s.company}>
        <span className={s.logo}>{site.logo ? <img src={site.logo} alt="" referrerPolicy="no-referrer" onError={e => { e.currentTarget.style.display = "none"; }} /> : null}<b>{site.name.charAt(0)}</b></span>
        <div><strong>{site.name}</strong><a href={`https://${site.domain}`} target="_blank" rel="noopener noreferrer nofollow">{site.domain}</a></div>
      </div>
      {site.description ? <p className={s.lead}>{site.description}</p>
        : !site.reachable && <p className={s.lead}>Your homepage blocks automated readers, so we looked your company up on the web instead.</p>}
      {facts.length > 0 && <ul className={s.chips}>{facts.map(f => <li key={f}>{f}</li>)}</ul>}
      {site.headings.length > 0 && <div className={s.quote}><small>What your site leads with</small>{site.headings.slice(0, 3).map(h => <q key={h}>{h.length > 110 ? h.slice(0, 107).trimEnd() + "…" : h}</q>)}</div>}
    </article>
  );
}

function Product({ a, inApp }: { a: Analysis; inApp: boolean }) {
  return (
    <article className={s.card}>
      <Head n={2} title="What you sell" note={a.source === "basic" ? (inApp ? "Quick read · add a line about your buyers to sharpen it" : "Quick read · the full AI read runs on your demo") : undefined} />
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
    <article className={s.card}>
      <Head n={3} title="Who to contact first" note={onPick ? "Click a segment to choose it" : `${a.segments.length} segments, best first`} />
      <div className={s.segments}>
        {a.segments.map((g, i) => {
          const Tag = onPick ? "button" : "div";
          return (
          <Tag key={g.name} className={s.segment} data-pick={i === pick || undefined} {...(onPick ? { type: "button" as const, onClick: () => onPick(i), "aria-pressed": i === pick } : {})}>
            {i === best && <em>{onPick && i !== pick ? "Recommended" : "Start here"}</em>}
            <strong>{g.name}</strong>
            <p>{g.pitch}</p>
            <div className={s.pain}><small>Pain</small>{g.pain}</div>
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
    <article className={s.card}>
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
      ) : <Locked text={inApp ? "The full company search runs when you build the campaign, with this segment already set up."
        : c.live ? "No close matches in a quick search. On your demo we widen the search together." : "Live search across 105M+ companies runs on your demo, with this segment already set up."} />}
    </article>
  );
}

function People({ p, inApp }: { p: { list: Person[]; live: boolean }; inApp: boolean }) {
  return (
    <article className={s.card}>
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
      ) : <Locked text={inApp ? "Sample decision makers come up on the next screen, when you build the campaign."
        : p.live ? "We'll pick the right people with you on the demo." : "We find the founder or buyer at each company (80M+ decision makers) on your demo."} />}
    </article>
  );
}

function EmailCard({ email, inApp }: { email: Email; inApp: boolean }) {
  const [body, setBody] = useState(email.body);
  return (
    <article className={s.card}>
      <Head n={6} title="Your first email" note={inApp ? "A first draft. Each person gets their own version after you approve." : "Edit it. Nothing is sent from this page."} />
      <div className={s.mail}>
        <div><span>To</span>{email.to}</div>
        <div><span>Subject</span><b>{email.subject}</b></div>
        <textarea aria-label="Email text" value={body} onChange={e => setBody(e.target.value)} rows={Math.min(14, body.split("\n").length + 3)} />
      </div>
      {email.why.length > 0 && <div className={s.why}><small>Why this person first</small><ul>{email.why.map(w => <li key={w}><Check size={13} />{w}</li>)}</ul></div>}
    </article>
  );
}
