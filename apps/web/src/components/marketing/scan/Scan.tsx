"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, useTransition } from "react";
import { ArrowRight, Check, LoaderCircle, Mail, UsersRound } from "lucide-react";
import { draftFor } from "@/lib/scanAudience";
import { FREE_EMAILS } from "@/lib/plans";
import { productDomain } from "@/lib/productDomain";
import type { Analysis, Company, Email, Person, ScanEvent, Segment, SiteFacts } from "@/lib/scan";
import type { MarketSize } from "@/lib/marketSize";
import { CompanyLogo } from "@/components/ui/Identity";
import { useSignedIn } from "../Nav";
import { Steps } from "./Steps";
import s from "./scan.module.css";

const notices = {
  offline: "Live matching is unavailable. You can still review your buyer groups and edit the sample email.",
  paused: "Live matching is paused. You can still review your audience and draft.",
  busy: "Search is busy. Try again in a few minutes.",
  unavailable: "Some matching results couldn’t load. Please try again.",
};
type State = {
  issue?: keyof typeof notices;
  site?: SiteFacts; analysis?: Analysis;
  companies?: { list: Company[]; total: number | null; live: boolean; segment: number; open?: boolean };
  people?: { list: Person[]; total?: number | null; live: boolean };
  market?: MarketSize | null; log?: string[]; /** The latest line for each step. */ says?: string[]; closed?: boolean;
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
      <div className={`${s.wrap} ${s.intro}`}>
        <h1>See who would buy from you.</h1>
        <p>Enter your website. FreshLien reads it, works out who to contact and writes the first email. Free, no account, and nothing is sent.</p>
        <form className={`${s.form} ${s.ask}`} action="/scan" onSubmit={e => {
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
      <Steps />
    </section>
  );
}

/** Results can arrive all at once. Show them one after another, at a pace people can follow. */
const PACE: Partial<Record<ScanEvent["step"], number>> = { log: 380, research: 350, segments: 900, companies: 500, people: 400, email: 1500 };
const pause = (ms: number) => new Promise(r => setTimeout(r, ms));

export function ScanRun({ domain, onUse, onChange, canSearch = true, sender }: RunProps) {
  const inApp = Boolean(onUse);
  const [st, setSt] = useState<State>({});
  const [picked, setPicked] = useState<number | null>(null);
  // The page moves on by itself until someone opens a door.
  const [opened, setOpened] = useState<number | null>(null);
  const [read, setRead] = useState(false);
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
            if (e.step === "log") setSt(x => {
              const says = [...(x.says ?? [])];
              says[x.people ? 2 : x.site ? 1 : 0] = e.text;
              return { ...x, says, log: [...(x.log ?? []), e.text] };
            });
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

  const ready = st.email ? 3 : st.people ? 2 : st.site ? 1 : 0;
  const finished = Boolean(st.done && !st.error);
  const running = !st.error && !finished;
  const reset = () => { setSt({}); setPicked(null); setOpened(null); setRead(false); setEdits({}); };
  const say = (line: string) => { reset(); setAbout(line); if (line === about) setAttempt(n => n + 1); };
  const again = () => { reset(); setAttempt(n => n + 1); };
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
  const view = opened ?? (st.email ? 2 : a ? 1 : 0);
  const panel = useRef<HTMLDivElement>(null);
  const show = (i: number) => {
    setOpened(i);
    // From a button below the fold, bring the new step's heading back into view.
    requestAnimationFrame(() => { if ((panel.current?.getBoundingClientRect().top ?? 0) < 0) panel.current?.scrollIntoView({ block: "start" }); });
  };
  const lines = [
    st.site ? a?.category ?? "Website read" : st.says?.[0],
    st.people && a ? st.people.total ? `${st.people.total.toLocaleString("en-US")} people fit` : st.market ? `${st.market.total.toLocaleString("en-US")} businesses in ${st.market.place}` : `${a.segments.length} ${a.segments.length === 1 ? "group" : "groups"} to write to` : st.site && running ? st.says?.[1] ?? "Working out what you sell" : undefined,
    preview ? `To ${chosen?.name}` : st.people && running ? "Writing it now" : undefined,
  ];
  const go = inApp
    ? <button className={s.primary} onClick={use} disabled={!chosen}>Use this audience <ArrowRight size={16} /></button>
    : <button className={s.primary} onClick={start}>Start this campaign free <ArrowRight size={16} /></button>;

  const found = st.companies?.list.slice(0, 3) ?? [];
  const rooms = [
    <CompanyLogo key="you" domain={domain} name={name} size={42} />,
    found.length ? found.map(c => <CompanyLogo key={c.domain} domain={c.domain} name={c.name} size={30} />) : <UsersRound key="who" size={34} strokeWidth={1.6} />,
    <Mail key="mail" size={36} strokeWidth={1.5} />,
  ];

  return (
    <section className={`${s.page} ${inApp ? s.inApp : ""}`}>
      <header className={`${s.wrap} ${s.heading}`}>
        <CompanyLogo key={domain} domain={domain} name={name} size={52} />
        <div>
          <h1 data-long={name.length > 24 || undefined}>{name}</h1>
          <p className={s.target}>
            {name.toLowerCase() !== domain && <a href={`https://${domain}`} target="_blank" rel="noopener noreferrer nofollow">{domain}</a>}
            {onChange ? <button type="button" onClick={onChange}>Change website</button> : <Link href="/scan">Change website</Link>}
          </p>
        </div>
        {finished && view < 2 && go}
      </header>
      <p className="sr-only" role="status">{finished ? "Scan finished. Your first email is ready." : running ? st.log?.at(-1) : ""}</p>

      {(!st.error || a) && <Steps ready={ready} view={view} busy={running} lines={lines} rooms={rooms} onView={i => { if (i <= view || i < ready) show(i); }} />}

      <div className={`${s.wrap} ${s.panel}`} ref={panel}>
        {st.error && (
          <div className={s.problem} role="alert">
            <h2>{st.ask ? "One quick question" : st.closed ? "Try your own website" : "The scan didn’t finish"}</h2>
            <p>{st.error}</p>
            {st.ask && <AboutForm about={about} submit={say} />}
            {st.closed && !inApp && <SiteForm label="Your website" />}
            <div className={s.ctaRow}>
              {st.closed ? inApp && <button type="button" className={s.primary} onClick={onChange}>Enter another website</button> : <button type="button" className={st.ask ? s.secondary : s.primary} onClick={again}>Try again</button>}
              {inApp ? !st.closed && <button className={s.secondary} onClick={onChange}>Back to the brief</button>
                : <Link className={s.secondary} href="/demo">Book a demo</Link>}
            </div>
          </div>
        )}

        {!st.error && !st.site && <Opening log={st.log ?? []} />}

        {view === 0 && st.site && (!st.error || a) && (
          <Business site={st.site} a={a}>
            {finished && <details><summary>Not right? Tell us what you sell</summary><AboutForm about={about} submit={say} /></details>}
            {finished && <button type="button" className={s.next} onClick={() => show(1)}>See who buys <ArrowRight size={16} /></button>}
          </Business>
        )}

        {view === 1 && a && (
          <div className={s.desk}>
            <div>
              <Segments a={a} market={st.market} people={st.people?.total} pick={pick} onPick={finished ? setPicked : undefined} />
              {finished && <button type="button" className={s.next} onClick={() => show(2)}>Read the email to them <ArrowRight size={16} /></button>}
            </div>
            <div>
              {chosen && <Why group={chosen} />}
              {changedAudience ? (
                <section className={s.block}>
                  <h3>Companies that match</h3>
                  <p>{inApp ? "Use this audience and we find companies for " : "Start a campaign and we find companies for "}{chosen?.name}. <button type="button" className={s.secondary} onClick={() => setPicked(null)}>See the group we already searched</button></p>
                </section>
              ) : st.companies ? <Companies c={st.companies} segment={a.segments[st.companies.segment]?.name ?? ""} inApp={inApp} issue={finished ? st.issue : undefined} retry={again} />
                : running && <p className={s.wait}><LoaderCircle size={16} className={s.spin} aria-hidden />Looking for companies that match</p>}
              {!changedAudience && !!st.people?.list.length && <People list={st.people.list} />}
            </div>
          </div>
        )}

        {view === 2 && a && preview && chosen && (
          <div className={`${s.desk} ${s.letter}`}>
            <section className={s.groups} aria-labelledby="scan-to">
              <h2 id="scan-to">Who it goes to</h2>
              <p>Pick a group and the email changes with it.</p>
              <Groups a={a} pick={pick} onPick={finished ? i => { setPicked(i); setRead(true); } : undefined} />
            </section>
            <div>
              <EmailCard email={preview} group={chosen} index={pick} edited={edits[pick] !== undefined} write={!read} onWritten={() => setRead(true)} onEdit={(body) => setEdits({ ...edits, [pick]: body })} action={finished ? go : null} />
              {finished && <p className={s.after}>{inApp
                ? canSearch ? "We’ll find contacts for this group and prepare a sequence. Review the list and emails before you approve sending." : "Next, check the audience, the offer and the first email. Send it to our team and we find the people and set it up within 1 day."
                : <>Create an account, check the audience and email, and our team sets the campaign up within 1 day. Your first {FREE_EMAILS} emails are free, no card. <Link className={s.secondary} href="/demo">Book a demo</Link></>}</p>}
            </div>
          </div>
        )}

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

/** Before the website has answered, the page says what is happening. */
function Opening({ log }: { log: string[] }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setSlow(true), 12_000);
    return () => clearTimeout(id);
  }, []);
  return <section className={s.progress}>
    <h2>Reading your website</h2>
    <LogList lines={log.length ? log : ["Opening the homepage"]} busy />
    <p>{slow ? "This homepage is taking longer than usual to load. Keep this page open." : "This usually takes under a minute. Nothing is sent."}</p>
  </section>;
}

const country = (code: string) => { try { return new Intl.DisplayNames(["en"], { type: "region" }).of(code.toUpperCase()) ?? code; } catch { return code; } };

/** What we understood, beside the words on their own homepage it came from. */
function Business({ site, a, children }: { site: SiteFacts; a?: Analysis; children: React.ReactNode }) {
  const facts = [
    ["Offer", a?.category], ["Main market", site.country && country(site.country)], ["Industry", site.industry],
    ["Based in", site.location && (/^[A-Z]{2}$/.test(site.location) ? country(site.location) : site.location)],
    ["Team", site.size && `${site.size} people`], ["Funding", site.funding], ["Buyers search for", a?.buyerSearches.slice(0, 3).join(", ")],
  ].filter((f): f is [string, string] => Boolean(f[1]));
  const said = site.headings.filter(h => h.length > 8).slice(0, 5);
  return (
    <div className={s.desk}>
      <section className={s.business}>
        <h2>What you sell</h2>
        <p className={s.offer}>{a?.oneLiner || site.description || site.title}</p>
        {facts.length > 0 && <dl>{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
        {children}
      </section>
      {said.length > 0 && <section className={s.said}>
        <h3>In your own words</h3>
        <p>Headlines we read on {site.domain}.</p>
        <ul>{said.map(h => <li key={h}>{h}</li>)}</ul>
      </section>}
    </div>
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
      <p>{market ? `In ${market.place}, ${market.each.some(n => !n) ? "counting the groups with official figures" : "across the groups most likely to buy"}.` : "The groups most likely to buy."} {onPick && "Pick one to see why."}</p>
      <Groups a={a} market={market} pick={pick} onPick={onPick} />
      {market && <small className={s.credit}>Business counts: {market.source}.</small>}
    </section>
  );
}

function Groups({ a, market, pick, onPick }: { a: Analysis; market?: MarketSize | null; pick: number; onPick?: (i: number) => void }) {
  return (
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
  );
}

/** Why this group: one sentence and the signs to look for. */
function Why({ group }: { group: Segment }) {
  const signs = group.criteria.filter(c => c !== group.geography && c !== group.pitch);
  return (
    <section className={s.why}>
      <h3>Why {group.name}</h3>
      <p>{group.pitch}</p>
      {signs.length > 0 && <ul>{signs.map(c => <li key={c}><Check size={16} aria-hidden />{c}</li>)}</ul>}
    </section>
  );
}

function Companies({ c, segment, inApp, issue, retry }: { c: { list: Company[]; total: number | null; live: boolean; open?: boolean }; segment: string; inApp: boolean; issue?: keyof typeof notices; retry: () => void }) {
  return (
    <section className={s.block}>
      <h3>Companies that match</h3>
      <p>{c.list.length
        ? c.total ? `${c.total.toLocaleString("en-US")} found for ${segment}. Here are ${c.list.length}.` : c.open ? `Real businesses in the group ${segment}, as examples. The full list comes with your campaign.` : `For ${segment}.`
        : issue ? notices[issue]
        : inApp && c.live ? "The full company search runs when you build the campaign, with this group already set up."
        : c.live ? "No close matches in a quick search. We widen the search with you on a demo." : "Company search is unavailable here. We can review matches with you on a demo."}
        {issue && !c.open && ["busy", "unavailable"].includes(issue) && <> <button type="button" className={s.secondary} onClick={retry}>Try again</button></>}</p>
      {c.list.length > 0 && <ul className={s.rows}>
        {c.list.map(x => (
          <li key={x.domain}>
            <CompanyLogo domain={x.domain} name={x.name} size={32} />
            <div><strong>{x.name}</strong><a href={`https://${x.domain}`} target="_blank" rel="noopener noreferrer nofollow">{x.domain}</a>{x.description && <p>{x.description}</p>}</div>
            <span>{x.location}{x.size && <small>{x.size} people</small>}</span>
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
      <h3>People who decide</h3>
      <p>Their email addresses unlock when you launch.</p>
      <ul className={s.rows}>
        {list.map((x, i) => (
          <li key={`${x.first}-${x.company}-${i}`}>
            <CompanyLogo domain={x.companyDomain} name={x.company} size={32} />
            <div><strong>{x.first} {x.initial}.</strong><p>{x.title}</p></div>
            <span>{[x.company, x.location].filter(Boolean).join(", ")}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function EmailCard({ email, group, index, edited, write, onWritten, onEdit, action }: { email: Email; group: Segment; index: number; edited: boolean; write: boolean; onWritten: () => void; onEdit: (body: string) => void; action: React.ReactNode }) {
  const [copyState, setCopyState] = useState("");
  const body = email.body;
  // The first time, the email is written in front of you. A click or a key shows all of it.
  const [typed, setTyped] = useState(write ? 0 : body.length);
  const writing = write && typed < body.length;
  const written = useRef(onWritten);
  useEffect(() => { written.current = onWritten; });
  useEffect(() => {
    if (!write) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { written.current(); return; }
    let frame = 0;
    const from = performance.now();
    const length = body.length;
    const tick = (now: number) => {
      const n = Math.floor(((now - from) / 2600) * length);
      if (n >= length) { written.current(); return; }
      setTyped(Math.max(0, n));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [write, body]);
  useEffect(() => setCopyState(""), [index]);
  return (
    <section className={s.mail} aria-label={`First email to ${group.name}`}>
      <header>
        <p><span>To</span>{email.to}</p>
        <p><span>Subject</span><b>{email.subject}</b></p>
      </header>
      <div className={s.sheet} data-text={body + "\n"}>
        <textarea aria-label="Email text" data-writing={writing || undefined} readOnly={writing} value={writing ? body.slice(0, typed) : body} onPointerDown={() => writing && onWritten()} onFocus={() => writing && onWritten()} onChange={e => { onEdit(e.target.value); setCopyState(""); }} />
      </div>
      <footer>
        {action}
        <button className={s.secondary} type="button" onClick={async () => {
          try {
            await navigator.clipboard.writeText(email.subject + "\n\n" + body);
            setCopyState("Copied");
          } catch {
            setCopyState("Select the text to copy it manually.");
          }
        }}>Copy</button>
        <span role="status">{copyState || (edited ? "Your edits go with you to the next step." : "Click the text to edit it.")}</span>
      </footer>
    </section>
  );
}
