"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, useTransition } from "react";
import { Radar, LoaderCircle, BriefcaseBusiness, ChartNoAxesCombined, Landmark, Rocket, ChevronDown, ArrowUpRight, ShieldCheck, Building2, Package, Target, Users, Mail, ArrowRight, Check, CircleAlert, Clipboard, Globe2, Lock, Search } from "lucide-react";
import { draftFor } from "@/lib/scanAudience";
import { FREE_EMAILS } from "@/lib/plans";
import { productDomain } from "@/lib/productDomain";
import type { Analysis, Company, Email, Person, ScanEvent, Segment, SiteFacts } from "@/lib/scan";
import type { MarketSize } from "@/lib/marketSize";
import { useSignedIn } from "../Nav";
import s from "./scan.module.css";

const hints = [
  "Looking for the product description and key messages on your homepage.",
  "Using your offer to suggest buyer groups and the roles to reach.",
  "Organizing potential buyers by role and business need.",
  "Looking for businesses that fit the suggested audience.",
  "Looking for people in relevant roles at matching companies.",
  "Preparing an editable introduction. Nothing will be sent.",
];
const marks = [Globe2, Package, Target, Building2, Users, Mail];
const notices = {
  offline: "Live matching is unavailable. You can still review your buyer groups and edit the sample email.",
  paused: "Live matching is paused. You can still review your audience and draft.",
  busy: "Search is busy. Try again in a few minutes.",
  unavailable: "Some matching results couldn’t load. Please try again.",
};
const STEPS = [
  { key: "research", label: "Website", working: "Reading your website" },
  { key: "product", label: "Offer", working: "Identifying your offer and potential buyers" },
  { key: "segments", label: "Buyers", working: "Grouping potential buyers" },
  { key: "companies", label: "Companies", working: "Checking company matches" },
  { key: "people", label: "Contacts", working: "Checking decision makers" },
  { key: "email", label: "Email", working: "Drafting your first email" },
];

type State = {
  issue?: keyof typeof notices;
  site?: SiteFacts; analysis?: Analysis;
  companies?: { list: Company[]; total: number | null; live: boolean; segment: number; open?: boolean };
  people?: { list: Person[]; total?: number | null; live: boolean };
  market?: MarketSize | null; log?: string[]; closed?: boolean;
  email?: Email; done?: boolean; error?: string; ask?: boolean;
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
  canSearch?: boolean;
  onUse?: (analysis: Analysis, segment: Segment, email?: { subject: string; body: string }) => void;
  /** Signs the sample email. */
  sender?: string;
  onChange?: () => void;
};

function Start({ initial }: { initial: string }) {
  const router = useRouter();
  const [pending, navigate] = useTransition();
  const [error, setError] = useState(Boolean(initial));
  return (
    <section className={s.page}>
      <div className={s.intro}>
        <span className={s.emblem}><Radar size={26} /></span><h1>Website scan</h1>
        <p>Find potential customers for your startup and preview a first email. Nothing gets sent during a scan.</p>
        <div className={s.card}>
          <header className={s.head}><Globe2 className={s.sectionMark} size={16} /><h2>Your website</h2><small>Free · No account required</small></header>
          <form className={s.form} action="/scan" onSubmit={e => {
            e.preventDefault();
            const field = e.currentTarget.querySelector("input");
            const domain = productDomain(field?.value ?? "");
            if (!domain) {
              setError(true);
              field?.focus();
              return;
            }
            navigate(() => router.push("/scan?site=" + encodeURIComponent(domain)));
          }}>
            <label htmlFor="scan-site">Public website</label>
            <div>
              <input name="site" id="scan-site" defaultValue={initial} placeholder="yourcompany.com" inputMode="url" autoCapitalize="none" spellCheck={false} maxLength={4096} aria-invalid={error} aria-describedby="site-help" onChange={() => setError(false)} />
              <button type="submit" disabled={pending} aria-busy={pending} className={s.primary}><Search size={16} /> {pending ? "Opening scan…" : "Scan website"}</button>
            </div>
            <small id="site-help" role={error ? "alert" : undefined}>{error ? "Enter a public website like yourcompany.com." : "Third-party providers help us read your public homepage. We remove paths and tracking details."}</small>
          </form>
        </div>
        <p>No website yet? <Link href="/signup?next=%2Fapp%2Fnew%3Fproject%3Dnew%26book%3Dcustomers">Create a free account</Link> and describe what you sell.</p>
      </div>
    </section>
  );
}

/** Results can arrive all at once. Show them one after another, at a pace people can follow. */
const PACE: Partial<Record<ScanEvent["step"], number>> = { log: 320, research: 350, segments: 500, companies: 500, people: 400, email: 400 };
const pause = (ms: number) => new Promise(r => setTimeout(r, ms));

export function ScanRun({ domain, onUse, onChange, canSearch = true, sender }: RunProps) {
  const action = "Use this audience";
  const inApp = Boolean(onUse);
  const [st, setSt] = useState<State>({});
  const [picked, setPicked] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [about, setAbout] = useState("");
  const me = useSignedIn();
  const router = useRouter();
  // What they changed in the sample email, per audience. It goes with them to the next step.
  const [edits, setEdits] = useState<Record<number, string>>({});

  useEffect(() => {
    const ctl = new AbortController();
    const timeout = window.setTimeout(() => {
      ctl.abort();
      setSt(x => ({ ...x, error: "The scan took too long. Check the website address or try again." }));
    }, 100_000);

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    async function run(again = true) {
      try {
        const res = await fetch("/api/scan", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ site: domain, about: about || undefined }), signal: ctl.signal,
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
            if (!still && PACE[e.step]) await pause(PACE[e.step]!);
            if (ctl.signal.aborted) return;
            if (e.step === "log") setSt(x => ({ ...x, log: [...(x.log ?? []), e.text] }));
            else if (e.step === "research") setSt(x => ({ ...x, site: e.site }));
            else if (e.step === "segments") setSt(x => ({ ...x, analysis: e.analysis, market: e.market }));
            else if (e.step === "companies") setSt(x => ({ ...x, issue: e.issue, companies: { list: e.companies, total: e.total, live: e.live, segment: e.segment, open: e.open } }));
            else if (e.step === "people") setSt(x => ({ ...x, issue: e.issue ?? x.issue, people: { list: e.people, total: e.total, live: e.live } }));
            else if (e.step === "email") setSt(x => ({ ...x, email: e.email }));
            else if (e.step === "done" || e.step === "error") {
              clearTimeout(timeout);
              if (e.step === "done") setSt(x => ({ ...x, done: true }));
              else setSt(x => ({ ...x, error: e.message, ask: e.ask, closed: e.closed }));
              return;
            }
          }
          if (done) throw new Error("Incomplete scan");
        }
      } catch {
        if (ctl.signal.aborted) return;
        // A dropped connection is usually gone a moment later: try once more before saying anything.
        if (again) {
          await pause(1200);
          if (ctl.signal.aborted) return;
          setSt({});
          return run(false);
        }
        setSt(x => ({ ...x, error: "The connection closed before the scan finished. Try again." }));
      }
      clearTimeout(timeout);
    }
    // Avoid making a chargeable request on a discarded strict-mode mount.
    const start = window.setTimeout(run, 0);
    return () => { ctl.abort(); clearTimeout(start); clearTimeout(timeout); };
  }, [domain, attempt, about]);

  const at = st.email ? 6 : st.people ? 5 : st.companies ? 4 : st.analysis ? 3 : st.site ? 1 : 0;
  const finished = Boolean(st.done && !st.error);
  const unavailable = (i: number) => (i === 3 && st.companies?.live === false) || (i === 4 && st.people?.live === false);
  const missing = STEPS.filter((_, i) => unavailable(i)).length;
  const running = !st.error && !finished;
  const combined = missing === 2;
  const say = (line: string) => { setSt({}); setPicked(null); setAbout(line); if (line === about) setAttempt(n => n + 1); };
  const status = st.ask ? "Needs a detail" : st.closed ? "Needs a website" : st.error ? "Stopped" : !finished ? "Running" : missing && !st.companies?.open ? "Preview ready" : "Complete";
  const jump = (key: string) => {
    const el = document.getElementById("scan-" + ((combined || changedAudience) && key === "people" ? "companies" : key));
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: "start" });
  };
  const pick = picked ?? st.companies?.segment ?? 0;
  const chosen = st.analysis?.segments[pick];
  const changedAudience = pick !== (st.companies?.segment ?? 0);
  const drafted = changedAudience && st.analysis && chosen ? draftFor(st.analysis, chosen) : st.email;
  const signed = sender?.trim() || me?.name;
  const preview = drafted && { ...drafted, body: edits[pick] ?? (signed ? drafted.body.replace("{Your name}", signed) : drafted.body) };
  const use = () => { if (st.analysis && chosen) onUse?.(st.analysis, chosen, preview && edits[pick] !== undefined ? { subject: preview.subject, body: preview.body } : undefined); };
  // The scan carries on in the app: the new campaign opens on this website.
  const start = () => {
    const to = "/app/new?project=new&book=customers&from=website&site=" + encodeURIComponent(domain);
    try { sessionStorage.setItem("fl:website", domain); } catch { /* the website is still filled in */ }
    router.push(me ? to : "/signup?next=" + encodeURIComponent(to));
  };

  return (
    <section className={`${s.page} ${inApp ? s.inApp : ""}`}>
      <div className={s.wrap}>
        <header className={s.heading}>
          <div>
            <div className={s.title}>
              <h1>{finished ? "Customer preview" : "Website scan"}</h1>
              <span className={s.status} data-status={status}>{status}</span>
            </div>
            <div className={s.target}>
              <Globe2 size={14} /><code>{domain}</code>
              {onChange ? <button type="button" onClick={onChange}>Change</button> : <Link href="/scan">Change</Link>}
            </div>
          </div>
          {finished && (inApp
            ? <button className={s.primary} onClick={use} disabled={!chosen}>{action} <ArrowRight size={16} /></button>
            : <button className={s.primary} onClick={start}>Start this campaign free <ArrowRight size={16} /></button>)}
        </header>
        <div className={s.layout}>
          <aside className={s.rail}>
            <div className={s.summary}>
              <strong>{running ? "Scan progress" : "Your report"}</strong>
              <span>{finished ? missing ? `${at - missing} ready` : "6 ready" : `${at} / 6`}</span>
            </div>
            <div className={s.meter} aria-hidden="true">{STEPS.map(({ key }, i) => <i key={key} data-phase={unavailable(i) ? "skipped" : i < at ? "done" : running && (i === at || (at === 1 && i === 2)) ? "now" : "later"} />)}</div>
            <ol className={s.steps}>
              {STEPS.map(({ label, key }, i) => {
                const ready = i < at;
                const current = running && (i === at || (at === 1 && i === 2));
                const Symbol = marks[i];
                const count = changedAudience && (i === 3 || i === 4) ? null : i === 2 ? st.analysis?.segments.length : i === 3 ? st.companies?.list.length : i === 4 ? st.people?.list.length : null;
                return (
                  <li key={key}>
                    <button type="button" data-active={current || undefined} aria-current={current && i === at ? "step" : undefined} disabled={!ready} onClick={() => jump(key)}>
                      <span className={s.dot} data-missing={unavailable(i) || undefined}>{current ? <LoaderCircle className={s.spin} size={16} /> : <Symbol size={15} />}</span>
                      <span>{label}</span>
                      {unavailable(i) || (changedAudience && (i === 3 || i === 4)) ? <small aria-label="Search unavailable">—</small> : count != null ? <small>{count}</small> : ready && <Check className={s.tick} size={15} />}
                    </button>
                  </li>
                );
              })}
            </ol>
            <div className={s.activity} role="status">
              {st.ask ? "Waiting for one line from you" : st.closed ? "Waiting for your website" : st.error ? "Scan stopped" : finished ? missing && !st.companies?.open ? "Audience and first email ready · No email sent." : "Scan complete · No email sent." : (STEPS[at]?.working ?? "Finishing your scan") + "…"}
            </div>
          </aside>
          <div className={s.results}>
            {running && <Progress key={attempt} at={at} log={st.log ?? []} />}
            {finished && st.issue && !combined && !st.companies?.open && <div className={s.notice} role="status">
              <CircleAlert size={16} /><span>{notices[st.issue]}</span>
              {["busy", "unavailable"].includes(st.issue) && <button className={s.secondary} onClick={() => { setPicked(null); setSt({}); setAttempt(n => n + 1); }}>Retry scan</button>}
            </div>}
            {st.error && (
              <div className={s.errorCard} role="alert">
                <h2><CircleAlert size={16} /> {st.ask ? "One quick question" : st.closed ? "Try your own website" : "The scan didn’t finish"}</h2>
                <p>{st.error}</p>
                {st.ask && <AboutForm about={about} submit={say} />}
                {st.closed && !inApp && <SiteForm label="Your website" />}
                <div className={s.ctaRow}>
                  {st.closed ? inApp && <button type="button" className={s.primary} onClick={onChange}>Enter another website</button> : <button type="button" className={st.ask ? s.secondary : s.primary} onClick={() => { setSt({}); setAttempt(n => n + 1); }}>Try again</button>}
                  {inApp ? !st.closed && <button className={s.secondary} onClick={onChange}>Back to the brief</button>
                    : <Link className={s.secondary} href="/demo">Book a demo</Link>}
                </div>
              </div>
            )}
            {st.analysis && (st.market || (st.people?.total ?? 0) > 0) && <Reach market={st.market} people={st.people?.total} roles={chosen?.titles ?? []} all={st.analysis.segments.length} />}
            {st.site && <Research site={st.site} />}
            {st.analysis && <Product a={st.analysis} about={about} submit={finished ? say : undefined} />}
            {st.analysis && <Segments a={st.analysis} best={st.companies?.segment ?? 0} pick={pick} onPick={finished ? setPicked : undefined} />}
            {changedAudience && <div role="status" className={s.context}>Draft updated for {chosen?.name}. <button className={s.secondary} onClick={() => jump("email")}>View email <ArrowRight size={14} /></button></div>}
            {changedAudience && !combined && <article className={s.card} tabIndex={-1} id="scan-companies">
              <Head n={4} title="Companies & contacts" note="Not searched" />
              <p className={s.lead}>{inApp ? "Use this audience and we find companies for " : "Start a campaign and we find companies for "}{chosen?.name}.</p>
              <button className={s.secondary} onClick={() => setPicked(null)}>Return to the original audience</button>
            </article>}
            {combined && <article className={s.card} id="scan-companies" tabIndex={-1}>
              <Head n={4} title="Companies & contacts" note="Unavailable" />
              <div className={s.locked}><CircleAlert size={17} /><span>{notices[st.issue ?? "unavailable"]}</span>
              {finished && (st.issue === "busy" || st.issue === "unavailable") && <button className={s.secondary} onClick={() => { setPicked(null); setSt({}); setAttempt(n => n + 1); }}>Retry scan</button>}</div>
            </article>}
            {!changedAudience && !combined && st.companies && <Companies c={st.companies} segment={st.analysis?.segments[st.companies.segment]?.name ?? ""} inApp={inApp} />}
            {!changedAudience && !combined && st.people && <People p={st.people} inApp={inApp} ask={st.companies?.open ? chosen?.titles : undefined} />}
            {preview && <EmailCard email={preview} index={pick} edited={edits[pick] !== undefined} onEdit={(body) => setEdits({ ...edits, [pick]: body })} />}

            {finished && (st.log?.length ?? 0) > 0 && <details className={`${s.card} ${s.trail}`}>
              <summary><ChevronDown size={16} />What the scan did<small>{st.log!.length} steps</small></summary>
              <LogList lines={st.log!} />
            </details>}
            {finished && inApp && chosen && (
              <div className={`${s.card} ${s.final}`}>
                <h2>Build a campaign for {chosen.name}</h2>
                <p>{canSearch ? "We’ll find contacts for this group and prepare a sequence. Review the list and emails before you approve sending." : "Next, check the audience, the offer and the first email. Send it to our team and we find the people and set it up within 1 day."}</p>
                <div className={s.ctaRow}>
                  <button className={s.primary} onClick={use}>{action} <ArrowRight size={16} /></button>
                  <button type="button" className={s.secondary} onClick={onChange}>Change website</button>
                </div>
              </div>
            )}
            {finished && !inApp && (
              <div className={`${s.card} ${s.final}`}>
                <h2>Send this to {chosen?.name ?? "your buyers"}</h2>
                <p>Create an account, check the audience and email, and our team sets the campaign up within 1 day. Your first {FREE_EMAILS} emails are free, no card.</p>
                <div className={s.ctaRow}>
                  <button className={s.primary} onClick={start}>Start this campaign free <ArrowRight size={16} /></button>
                  <Link className={s.secondary} href="/demo">Book a demo</Link>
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

function LogList({ lines, busy }: { lines: string[]; busy?: boolean }) {
  return <ol className={s.log} aria-live={busy ? "polite" : undefined}>{lines.map((l, i) => <li key={i + l}>{busy && i === lines.length - 1 ? <LoaderCircle size={14} className={s.spin} /> : <Check size={14} />}{l}</li>)}</ol>;
}

/** Counts up once, so the figure reads as a result. Screen readers get the final number only. */
function CountUp({ to }: { to: number }) {
  const [n, setN] = useState(to);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(to); return; }
    const start = performance.now();
    let id = requestAnimationFrame(function tick(now) {
      const t = Math.min(1, Math.max(0, now - start) / 900);
      setN(Math.round(to * (1 - (1 - t) ** 4)));
      if (t < 1) id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [to]);
  return <><span aria-hidden="true">{n.toLocaleString("en-US")}</span><span className="sr-only">{to.toLocaleString("en-US")}</span></>;
}

/** How many there are to contact. Matches from the live search first, official business counts otherwise. */
function Reach({ market, people, roles, all }: { market?: MarketSize | null; people?: number | null; roles: string[]; /** Groups suggested, with or without a figure. */ all: number }) {
  const top = Math.max(1, ...(market?.groups.map(g => g.count) ?? []));
  return (
    <article className={`${s.card} ${s.reach}`}>
      <h2>{people ? <><CountUp to={people} /> people you can contact</> : <><CountUp to={market!.total} /> businesses in your market</>}</h2>
      <p>{people ? `They fit your first group and work as ${roles.slice(0, 2).join(" or ")}.` : `That’s how many there are in ${market!.groups.length < all ? `${market!.groups.length} of the ${all} groups` : all === 1 ? "the group" : `the ${all} groups`} we’d contact first in ${market!.place}. FreshLien looks for the ${roles.slice(0, 2).join(" or ")} among 80M+ decision makers.`}</p>
      {market && <ul>{market.groups.map(g => <li key={g.name}><span>{g.name}</span><i aria-hidden="true"><b style={{ width: `${Math.max(3, (g.count / top) * 100)}%` }} /></i><strong>{g.count.toLocaleString("en-US")}</strong></li>)}</ul>}
      {market && <small className={s.credit}>Business counts for {market.place}: {market.source}.</small>}
    </article>
  );
}

function SiteForm({ label }: { label: string }) {
  const router = useRouter();
  const [bad, setBad] = useState(false);
  return (
    <form className={s.form} action="/scan" onSubmit={e => {
      e.preventDefault();
      const site = productDomain(String(new FormData(e.currentTarget).get("site") ?? ""));
      if (site) router.push("/scan?site=" + encodeURIComponent(site)); else setBad(true);
    }}>
      <label htmlFor="scan-other">{label}</label>
      <div>
        <input id="scan-other" name="site" placeholder="yourcompany.com" inputMode="url" autoCapitalize="none" spellCheck={false} maxLength={4096} aria-invalid={bad} aria-describedby={bad ? "scan-other-error" : undefined} onChange={() => setBad(false)} />
        <button type="submit" className={s.primary}><Search size={16} /> Scan website</button>
      </div>
      {bad && <small id="scan-other-error" role="alert">Enter a public website like yourcompany.com.</small>}
    </form>
  );
}

function Progress({ at, log }: { at: number; log: string[] }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const id = window.setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(id);
  }, []);
  const Mark = marks[at] ?? ShieldCheck;
  return <div className={s.progress}>
    <div className={s.progressTop}>
      <span className={s.emblem}><Mark size={22} /></span>
      <div><small>{at === 1 ? "Steps 2–3 of 6" : at < 6 ? `Step ${at + 1} of 6` : "Final checks"}</small>
        <h2>{STEPS[at]?.working ?? "Finishing your scan"}</h2></div>
      <span className={s.timer}><LoaderCircle size={15} className={s.spin} />{seconds}s</span>
    </div>
    <p>{at === 0 && seconds >= 12 ? "This homepage is taking a little longer to load. Keep this tab open while we check it." : hints[at] ?? "Preparing your report."}</p>
    {log.length > 0 ? <LogList lines={log} busy /> : <Skeleton />}
  </div>;
}

function Skeleton() {
  return <div className={s.skeleton} aria-hidden="true"><i /><i /><i /></div>;
}

function Head({ n, title, note }: { n: number; title: string; note?: string }) {
  const Mark = marks[n - 1];
  return <header className={s.head} data-step={n}><Mark className={s.sectionMark} aria-hidden="true" size={16} /><h2>{title}</h2>{note && <small>{note}</small>}</header>;
}

function Research({ site }: { site: SiteFacts }) {
  const facts = [site.industry, site.location, site.size && `${site.size} employees`, site.funding].filter(Boolean) as string[];
  return (
    <article className={s.card} tabIndex={-1} id="scan-research">
      <Head n={1} title="Website" note={site.said && !site.reachable ? "Your answer" : site.rendered ? "Homepage" : site.reachable ? "Website" : "Public sources"} />
      <div className={s.company}>
        <span className={s.logo}>{site.logo ? <img src={site.logo} alt="" referrerPolicy="no-referrer" onError={e => { e.currentTarget.style.display = "none"; }} /> : null}<b>{site.name.charAt(0)}</b></span>
        <div><strong>{site.name}</strong><a href={`https://${site.domain}`} target="_blank" rel="noopener noreferrer nofollow">{site.domain} <ArrowUpRight size={12} /></a></div>
      </div>
      {site.description ? <details className={s.quote}><summary><ChevronDown size={14} />Website description</summary><p>{site.description}</p></details>
        : !site.reachable && <p className={s.lead}>We couldn’t read your homepage. Check the details below before using them.</p>}
      {facts.length > 0 && <ul className={s.chips}>{facts.map(f => <li key={f}>{f}</li>)}</ul>}
      {site.headings.length > 0 && <details className={s.quote}><summary><ChevronDown size={14} />Homepage headlines</summary>{site.headings.slice(0, 3).map(h => <q key={h}>{h.length > 110 ? h.slice(0, 107).trimEnd() + "…" : h}</q>)}</details>}
    </article>
  );
}

function Product({ a, about, submit }: { a: Analysis; about: string; submit?: (line: string) => void }) {
  return (
    <article className={s.card} tabIndex={-1} id="scan-product">
      <Head n={2} title="What you sell" note={a.source === "basic" ? "Suggested · review before use" : undefined} />
      <p className={s.big}>{a.oneLiner}</p>
      <div className={s.kv}><span>Category</span><b>{a.category}</b></div>
      {a.buyerSearches.length > 0 && <>
        <small className={s.label}><Search size={13} /> How buyers look for this</small>
        <ul className={s.chips}>{a.buyerSearches.map(q => <li key={q}>“{q}”</li>)}</ul>
      </>}
      {submit && <details className={s.quote}><summary><ChevronDown size={14} />Not right? Tell us what you sell</summary><AboutForm about={about} submit={submit} /></details>}
    </article>
  );
}

function AboutForm({ about, submit }: { about: string; submit: (line: string) => void }) {
  return (
    <form className={s.form} onSubmit={e => {
      e.preventDefault();
      const line = (new FormData(e.currentTarget).get("about") as string).trim();
      if (line.length >= 8) submit(line);
    }}>
      <label htmlFor="scan-about">What do you sell, and to whom?</label>
      <div>
        <input id="scan-about" name="about" defaultValue={about} minLength={8} maxLength={300} required placeholder="We bake cakes for offices and events in Leeds" />
        <button type="submit" className={s.primary}>Continue <ArrowRight size={16} /></button>
      </div>
    </form>
  );
}

function Segments({ a, best, pick, onPick }: { a: Analysis; best: number; pick: number; onPick?: (i: number) => void }) {
  return (
    <article className={s.card} tabIndex={-1} id="scan-segments">
      <Head n={3} title="Who to contact first" note={onPick ? "Select a group to preview its email" : "Suggested groups"} />
      <div className={s.segments}>
        {a.segments.map((g, i) => {
          const Badge = /startup|founder/i.test(g.name) ? Rocket : /agenc|consult/i.test(g.name) ? BriefcaseBusiness : /growth|growing/i.test(g.name) ? ChartNoAxesCombined : /market|enterprise/i.test(g.name) ? Landmark : Building2;
          const Tag = onPick ? "button" : "div";
          return (
          <Tag key={g.name} className={s.segment} data-pick={i === pick || undefined} {...(onPick ? { type: "button" as const, onClick: () => onPick(i), "aria-pressed": i === pick } : {})}>
            <span className={s.groupTop}><Badge size={19} />{i === pick ? <em><Check size={12} />{onPick ? "Selected" : "Suggested"}</em> : i === best && <em>Suggested</em>}</span>
            <strong>{g.name}</strong>
            <p>{g.pitch}</p>
            {i === pick && <div className={s.pain}><small>What to ask about</small>{g.pain}</div>}
            {i === pick && <ul>{g.criteria.filter(c => c !== g.pitch).map(c => <li key={c}><Check size={13} />{c}</li>)}</ul>}
            <div className={s.titles}><Users size={14} /> {g.titles.join(" · ")}{!g.criteria.some(c => c.includes(g.geography)) && " · " + g.geography}</div>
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

function Companies({ c, segment, inApp }: { c: { list: Company[]; total: number | null; live: boolean; open?: boolean }; segment: string; inApp: boolean }) {
  return (
    <article className={s.card} tabIndex={-1} id="scan-companies">
      <Head n={4} title="Companies that match" note={c.total ? `${c.total.toLocaleString()} found for ${segment} · showing ${c.list.length}` : c.open ? `Examples · ${segment}` : segment} />
      {c.list.length ? (
        <ul className={s.rows}>
          {c.list.map(x => (
            <li key={x.domain}>
              <span className={s.avatar}>{x.name.charAt(0)}</span>
              <div><strong>{x.name}</strong><a href={`https://${x.domain}`} target="_blank" rel="noopener noreferrer nofollow">{x.domain}</a>{x.description && <p>{x.description}</p>}</div>
              <div className={s.meta}>{[x.industry, x.location, x.size && `${x.size} people`].filter(Boolean).map(m => <span key={m}>{m}</span>)}</div>
            </li>
          ))}
        </ul>
      ) : <Locked text={inApp && c.live ? "The full company search runs when you build the campaign, with this segment already set up."
        : c.live ? "No close matches in a quick search. On your demo we widen the search together." : "Company search is unavailable here. We can review matches on your demo."} />}
      {c.open && <small className={s.credit}>Real businesses, listed as examples. Data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a> (ODbL).</small>}
    </article>
  );
}

function People({ p, inApp, ask }: { p: { list: Person[]; live: boolean }; inApp: boolean; /** Roles to ask for when names aren’t part of the free scan. */ ask?: string[] }) {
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
      ) : ask?.length ? <Locked text={`Ask for the ${ask.join(" or ")}. Names and emails aren’t part of the free scan.`} />
        : <Locked text={inApp && p.live ? "Sample decision makers come up on the next screen, when you build the campaign."
        : p.live ? "We'll pick the right people with you on the demo." : "Contact search is unavailable here. We can review potential buyers on your demo."} />}
    </article>
  );
}

function EmailCard({ email, index, edited, onEdit }: { email: Email; index: number; edited: boolean; onEdit: (body: string) => void }) {
  const [copyState, setCopyState] = useState("");
  const body = email.body;
  useEffect(() => setCopyState(""), [index]);
  return (
    <article className={s.card} tabIndex={-1} id="scan-email">
      <Head n={6} title="Your first email" note={edited ? "Your edits are kept for the next step" : "Draft · Edit it right here"} />
      <div className={s.mail}>
        <div><span>To</span>{email.to}</div>
        <div><span>Subject</span><b>{email.subject}</b></div>
        <textarea aria-label="Email text" value={body} onChange={e => { onEdit(e.target.value); setCopyState(""); }} rows={Math.min(14, body.split("\n").length + 3)} />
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
