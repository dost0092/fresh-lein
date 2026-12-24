"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, useTransition } from "react";
import { ArrowRight, Check, LoaderCircle } from "lucide-react";
import { draftFor } from "@/lib/scanAudience";
import { FREE_EMAILS } from "@/lib/plans";
import { productDomain } from "@/lib/productDomain";
import type { Analysis, Company, Email, Person, ScanEvent, Segment, SiteFacts } from "@/lib/scan";
import type { MarketSize } from "@/lib/marketSize";
import { useSignedIn } from "../Nav";
import s from "./scan.module.css";

const notices = {
  offline: "Live matching is unavailable. You can still review your buyer groups and edit the sample email.",
  paused: "Live matching is paused. You can still review your audience and draft.",
  busy: "Search is busy. Try again in a few minutes.",
  unavailable: "Some matching results couldn’t load. Please try again.",
};
/** What is happening while no line of the log says so yet. */
const WORKING = ["Reading your website", "Working out what you sell", "Working out who buys it", "Looking for matching companies", "Looking for the people who decide", "Writing your first email"];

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
        <h1>See who would buy from you.</h1>
        <p>Enter your website. FreshLien reads it, works out who to contact and writes the first email. Free, no account, and nothing is sent.</p>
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
          <label htmlFor="scan-site">Your website</label>
          <div>
            <input name="site" id="scan-site" defaultValue={initial} placeholder="yourcompany.com" inputMode="url" autoCapitalize="none" spellCheck={false} maxLength={4096} aria-invalid={error} aria-describedby="site-help" onChange={() => setError(false)} />
            <button type="submit" disabled={pending} aria-busy={pending} className={s.primary}>{pending ? "Opening scan…" : "Scan my website"}</button>
          </div>
          <small id="site-help" role={error ? "alert" : undefined}>{error ? "Enter a public website like yourcompany.com." : "Other services help us read your public homepage. We remove paths and tracking details from the address first."}</small>
        </form>
        <p className={s.aside}>No website yet? <Link href="/signup?next=%2Fapp%2Fnew%3Fproject%3Dnew%26book%3Dcustomers">Create a free account</Link> and describe what you sell.</p>
      </div>
    </section>
  );
}

/** Results can arrive all at once. Show them one after another, at a pace people can follow. */
const PACE: Partial<Record<ScanEvent["step"], number>> = { log: 320, research: 350, segments: 500, companies: 500, people: 400, email: 400 };
const pause = (ms: number) => new Promise(r => setTimeout(r, ms));

export function ScanRun({ domain, onUse, onChange, canSearch = true, sender }: RunProps) {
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
  const running = !st.error && !finished;
  const say = (line: string) => { setSt({}); setPicked(null); setAbout(line); if (line === about) setAttempt(n => n + 1); };
  const again = () => { setPicked(null); setSt({}); setAttempt(n => n + 1); };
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

  const a = st.analysis;
  const name = st.site?.name || domain;
  const go = inApp
    ? <button className={s.primary} onClick={use} disabled={!chosen}>Use this audience <ArrowRight size={16} /></button>
    : <button className={s.primary} onClick={start}>Start this campaign free <ArrowRight size={16} /></button>;

  return (
    <section className={`${s.page} ${inApp ? s.inApp : ""}`}>
      <div className={s.wrap}>
        <header className={s.heading}>
          <div>
            <h1>{running ? `Scanning ${domain}` : name}</h1>
            <p className={s.target}>
              {!running && st.site && <><a href={`https://${st.site.domain}`} target="_blank" rel="noopener noreferrer nofollow">{st.site.domain}</a>{a?.category && <span>{a.category}</span>}</>}
              {onChange ? <button type="button" onClick={onChange}>Change website</button> : <Link href="/scan">Change website</Link>}
            </p>
          </div>
          {finished && go}
        </header>

        {running && <Progress key={attempt} at={at} log={st.log ?? []} />}

        {st.error && (
          <div className={s.problem} role="alert">
            <h2>{st.ask ? "One quick question" : st.closed ? "Try your own website" : "The scan didn’t finish"}</h2>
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

        {!running && a && <>
          <section className={s.offer}>
            <p>{a.oneLiner}</p>
            {finished && <details><summary>Not right? Tell us what you sell</summary><AboutForm about={about} submit={say} /></details>}
          </section>

          <div className={s.desk}>
            <Segments a={a} market={st.market} people={st.people?.total} pick={pick} onPick={finished ? setPicked : undefined} />
            {preview && chosen && <EmailCard email={preview} group={chosen} index={pick} edited={edits[pick] !== undefined} onEdit={(body) => setEdits({ ...edits, [pick]: body })} />}
          </div>

          {changedAudience ? (
            <section className={s.block}>
              <h2>Companies that match</h2>
              <p>{inApp ? "Use this audience and we find companies for " : "Start a campaign and we find companies for "}{chosen?.name}. <button type="button" className={s.secondary} onClick={() => setPicked(null)}>See the group we already searched</button></p>
            </section>
          ) : st.companies && <Companies c={st.companies} segment={a.segments[st.companies.segment]?.name ?? ""} inApp={inApp} issue={finished ? st.issue : undefined} retry={again} />}
          {!changedAudience && !!st.people?.list.length && <People list={st.people.list} />}

          {finished && (
            <section className={s.final}>
              <h2>Write to {chosen?.name ?? "your buyers"}</h2>
              <p>{inApp
                ? canSearch ? "We’ll find contacts for this group and prepare a sequence. Review the list and emails before you approve sending." : "Next, check the audience, the offer and the first email. Send it to our team and we find the people and set it up within 1 day."
                : `Create an account, check the audience and email, and our team sets the campaign up within 1 day. Your first ${FREE_EMAILS} emails are free, no card.`}</p>
              <div className={s.ctaRow}>
                {go}
                {inApp ? <button type="button" className={s.secondary} onClick={onChange}>Change website</button> : <Link className={s.secondary} href="/demo">Book a demo</Link>}
              </div>
            </section>
          )}
        </>}

        {!running && (st.log?.length ?? 0) > 0 && <details className={s.trail}>
          <summary>What the scan did</summary>
          <LogList lines={st.log!} />
        </details>}
      </div>
    </section>
  );
}

function LogList({ lines, busy }: { lines: string[]; busy?: boolean }) {
  return <ol className={s.log} aria-live={busy ? "polite" : undefined}>{lines.map((l, i) => {
    const now = busy && i === lines.length - 1;
    return <li key={i + l} data-now={now || undefined}>{now ? <LoaderCircle size={16} className={s.spin} aria-hidden /> : <Check size={16} aria-hidden />}{l}</li>;
  })}</ol>;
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
        <button type="submit" className={s.primary}>Scan my website</button>
      </div>
      {bad && <small id="scan-other-error" role="alert">Enter a public website like yourcompany.com.</small>}
    </form>
  );
}

/** The scan says what it is doing, one line at a time. The report takes its place when it is ready. */
function Progress({ at, log }: { at: number; log: string[] }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const id = window.setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(id);
  }, []);
  return <div className={s.progress}>
    <LogList lines={log.length ? log : [WORKING[at] ?? "Finishing your report"]} busy />
    <p>{at === 0 && seconds >= 12 ? "This homepage is taking longer than usual to load. Keep this page open." : "This usually takes under a minute. Nothing is sent."}</p>
  </div>;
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
        <button type="submit" className={s.primary}>Continue</button>
      </div>
    </form>
  );
}

const roles = (titles: string[]) => titles.slice(0, 2).join(" or ");

/** The groups to write to, how many there are, and who to ask for. Picking one changes the email beside it. */
function Segments({ a, market, people, pick, onPick }: { a: Analysis; market?: MarketSize | null; people?: number | null; pick: number; onPick?: (i: number) => void }) {
  return (
    <section className={s.groups} aria-labelledby="scan-groups">
      <h2 id="scan-groups">{people ? `${people.toLocaleString("en-US")} people you can contact` : market ? `${market.total.toLocaleString("en-US")} businesses you could sell to` : "Who to contact first"}</h2>
      <p>{market ? `In ${market.place}, ${market.each.some(n => !n) ? "counting the groups with official figures" : "across the groups most likely to buy"}.` : "The groups most likely to buy."} Pick one to see its email.</p>
      <ul>
        {a.segments.map((g, i) => (
          <li key={g.name}>
            <button type="button" aria-pressed={i === pick} disabled={!onPick} onClick={() => onPick?.(i)}>
              <span><strong>{g.name}</strong><small>Ask for the {roles(g.titles)}</small></span>
              {market?.each[i] ? <b>{market.each[i]!.toLocaleString("en-US")}</b> : null}
            </button>
          </li>
        ))}
      </ul>
      {market && <small className={s.credit}>Business counts: {market.source}.</small>}
    </section>
  );
}

function Companies({ c, segment, inApp, issue, retry }: { c: { list: Company[]; total: number | null; live: boolean; open?: boolean }; segment: string; inApp: boolean; issue?: keyof typeof notices; retry: () => void }) {
  // A column that says the same thing on every row says nothing.
  const about = c.list.map(x => x.description || x.industry);
  const varied = new Set(about).size > 1;
  return (
    <section className={s.block}>
      <h2>Companies that match</h2>
      <p>{c.list.length
        ? c.total ? `${c.total.toLocaleString("en-US")} found for ${segment}. Here are ${c.list.length}.` : c.open ? `Real businesses in the group ${segment}, as examples. The full list comes with your campaign.` : `For ${segment}.`
        : issue ? notices[issue]
        : inApp && c.live ? "The full company search runs when you build the campaign, with this group already set up."
        : c.live ? "No close matches in a quick search. We widen the search with you on a demo." : "Company search is unavailable here. We can review matches with you on a demo."}
        {issue && !c.open && ["busy", "unavailable"].includes(issue) && <> <button type="button" className={s.secondary} onClick={retry}>Try again</button></>}</p>
      {c.list.length > 0 && <ul className={s.rows} data-short={!varied || undefined}>
        {c.list.map((x, i) => (
          <li key={x.domain}>
            <div><strong>{x.name}</strong><a href={`https://${x.domain}`} target="_blank" rel="noopener noreferrer nofollow">{x.domain}</a></div>
            {varied && <p>{about[i]}</p>}
            <span>{[x.location, x.size && `${x.size} people`].filter(Boolean).join(", ")}</span>
          </li>
        ))}
      </ul>}
      {c.open && <small className={s.credit}>Data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a> (ODbL).</small>}
    </section>
  );
}

function People({ list }: { list: Person[] }) {
  return (
    <section className={s.block}>
      <h2>People who decide</h2>
      <p>Their email addresses unlock when you launch.</p>
      <ul className={s.rows}>
        {list.map((x, i) => (
          <li key={`${x.first}-${x.company}-${i}`}>
            <div><strong>{x.first} {x.initial}.</strong></div>
            <p>{x.title}</p>
            <span>{[x.company, x.location].filter(Boolean).join(", ")}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function EmailCard({ email, group, index, edited, onEdit }: { email: Email; group: Segment; index: number; edited: boolean; onEdit: (body: string) => void }) {
  const [copyState, setCopyState] = useState("");
  const body = email.body;
  useEffect(() => setCopyState(""), [index]);
  return (
    <section className={s.mail} aria-label={`First email to ${group.name}`}>
      <header>
        <p><span>To</span>{email.to}</p>
        <p><span>Subject</span><b>{email.subject}</b></p>
      </header>
      <textarea aria-label="Email text" value={body} onChange={e => { onEdit(e.target.value); setCopyState(""); }} rows={Math.min(16, body.split("\n").length + 4)} />
      <footer>
        <span role="status">{copyState || (edited ? "Your edits go with you to the next step." : "Click the text to edit it.")}</span>
        <button className={s.secondary} type="button" onClick={async () => {
          try {
            await navigator.clipboard.writeText(email.subject + "\n\n" + body);
            setCopyState("Copied");
          } catch {
            setCopyState("Select the text to copy it manually.");
          }
        }}>Copy</button>
      </footer>
    </section>
  );
}
