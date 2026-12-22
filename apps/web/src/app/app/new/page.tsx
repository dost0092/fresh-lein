"use client";

import { PageTitle } from "@/components/app/Sheet";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, Suspense, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { WALKTHROUGH, WatchButton } from "@/components/Walkthrough";
import type { IconName } from "@/components/icons";
import { refreshAccount, useAccount } from "@/components/app/useAccount";
import { refreshJourney } from "@/components/app/useJourney";
import { useProfile } from "@/components/app/useProfile";
import { Field, Notice, Panel, Section, Sheet, sheet } from "@/components/app/Sheet";
import { productDomain } from "@/lib/productDomain";
import { Flag, Person as PersonMark } from "@/components/ui/Identity";
import { downloadFile } from "@/components/app/ui";
import { markets as MARKETS, defaultMarket, suggestBrief, takeBrief } from "@/lib/brief";
import { PLANS, PRICE_PER_EMAIL } from "@/lib/plans";
import type { Person, Proposal } from "@/lib/types";
import { FIELD_LABEL, sequence, tokens } from "@/lib/messages";
import { templates as audiences } from "@/lib/starters";
import s from "@/components/app/new.module.css";
import { draftFor } from "@/lib/scanAudience";
import { ScanRun } from "@/components/marketing/scan/Scan";
import type { Analysis, Segment } from "@/lib/scan";

type Playbook = "raise" | "re_buyers" | "re_partners" | "customers" | "partners";
type Plan = { company: string; oneLiner: string; sector: string; proposal: Proposal; people: Person[]; total: number };

const BOOKS: { id: Playbook; icon: IconName; title: string; who: string; reach: string; vertical: string; goal: string; hint: string }[] = [
  { id: "raise", icon: "raise", title: "Raise capital", who: "investors", reach: "Angels, seed funds and family offices that back your stage and sector", vertical: "fundraising", goal: "investors",
    hint: "We help clinics cut no-shows with SMS reminders. 40 clinics use it, no-shows down 31%. Raising a $1.5M seed." },
  { id: "re_buyers", icon: "company", title: "Sell property", who: "buyers", reach: "Investors, family offices and wealth managers who buy what you're selling", vertical: "real_estate", goal: "buyers",
    hint: "Off-plan 1–3 bed apartments in Dubai Hills, from AED 1.4M, 60/40 payment plan, handover 2028." },
  { id: "re_partners", icon: "partners", title: "Property partners", who: "brokerages", reach: "Brokerages abroad whose clients buy where you build", vertical: "real_estate", goal: "partners",
    hint: "Developer of branded residences in Dubai Marina. 7% commission for partner agencies, launch in March." },
  { id: "customers", icon: "target", title: "Find clients", who: "decision-makers", reach: "People who decide whether to buy your product or service", vertical: "sales", goal: "customers",
    hint: audiences[0].brief },
  { id: "partners", icon: "integrations", title: "Find partners", who: "partners", reach: "Agencies, platforms and resellers that serve the same customers", vertical: "partners", goal: "partners",
    hint: "We do bookkeeping for dental clinics and want agencies that build their websites to refer us." },
];

const STAGES = ["Pre-seed", "Seed", "Series A"];

/** A chip that opens a small menu, like the model picker in a chat box. */
function Picker<T extends string>({ label, value, options, onChange, icon }: {
  label: string; value: T; icon?: React.ReactNode;
  options: { id: T; label: string; sub?: string; icon?: React.ReactNode }[]; onChange: (v: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); ref.current?.querySelector("button")?.focus(); } };
    document.addEventListener("pointerdown", off);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", off); document.removeEventListener("keydown", esc); };
  }, [open]);
  const matches = options.filter((o) => (o.label + " " + o.id).toLowerCase().includes(filter.toLowerCase().trim()));
  const cur = options.find((o) => o.id === value);
  return (
    <div className={s.picker} ref={ref} onBlur={(event) => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <button type="button" className={s.chip} aria-haspopup="dialog" aria-expanded={open} aria-label={`${label}: ${cur?.label}`} onClick={() => { setFilter(""); setOpen(!open); }}>
        {icon ?? cur?.icon}<span>{cur?.label}</span><Icon name="chevron-down" size="xs" />
      </button>
      {open && (
        <div className={s.menu} role="dialog" aria-label={label}>
          <p className={s.menuLabel}>{label}</p>
          {options.length > 12 && <input type="search" aria-label="Search markets" autoFocus className="input" placeholder="Search markets" value={filter} onKeyDown={(e) => {
            if (e.key === "Enter") { e.preventDefault(); if (matches.length === 1) { onChange(matches[0].id); setOpen(false); ref.current?.querySelector("button")?.focus(); } }
          }} onChange={(e) => setFilter(e.target.value)} />}
          {!matches.length && <p className={s.menuLabel}>No markets found</p>}
          {matches.map((o) => (
            <button key={o.id} type="button" aria-pressed={o.id === value} className={s.menuItem} onClick={() => { onChange(o.id); setOpen(false); ref.current?.querySelector("button")?.focus(); }}>
              {o.icon && <span className={s.menuIcon}>{o.icon}</span>}
              <span className={s.menuText}><b>{o.label}</b>{o.sub && <small>{o.sub}</small>}</span>
              {o.id === value && <Icon name="check" size="sm" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function CampaignProgress({ review }: { review: boolean }) {
  return (
    <ol className={s.progress} aria-label="Campaign progress">
      {["Brief", "Review", "Launch"].map((label, index) => (
        <li key={label} aria-current={index === Number(review) ? "step" : undefined} data-done={review && index === 0 || undefined}>
          <span>{review && !index ? <Icon name="check" size="xs" /> : index + 1}</span>{label}
        </li>
      ))}
    </ol>
  );
}

function previewSequence(book: Playbook, plan: Plan, sender: string, market: string, stage: string) {
  const emails = sequence(book, {
    stage, company: plan.company, sector: plan.sector, sender, market,
    oneLiner: book === "customers" ? plan.proposal.offer || plan.oneLiner : plan.oneLiner,
  });
  const first = plan.proposal.sampleFirstEmail;
  if (!first) return emails;
  return emails.map((email, i) => i === 0
    ? { ...email, ...first }
    : { ...email, subject: `Re: ${first.subject}` });
}

/** The three emails, with the parts filled per person highlighted. */
function EmailPreview({ book, plan, sender, market, stage }: { stage: string; book: Playbook; plan: Plan; sender: string; market: string }) {
  const [n, setN] = useState(0);
  const seq = previewSequence(book, plan, sender, MARKETS.find((m) => m.id === market)?.label ?? "", stage);
  const e = seq[n];
  return (
    <Panel>
      <div className={s.mailTabs} role="group" aria-label="Emails in the sequence">
        {seq.map((x, i) => <button key={i} type="button" aria-pressed={n === i} onClick={() => setN(i)}>{i === 0 ? "First email" : `Follow-up · day ${x.day}`}</button>)}
      </div>
      <div className={s.mail}>
        <p className={s.mailSubject}><span>Subject</span>{e.subject.replace("{first}", "Maya").replace("{their_company}", "their company")}</p>
        <p className={s.mailBody}>
          {tokens(e.body).map((x, i) => x.kind === "text" ? <Fragment key={i}>{x.t}</Fragment>
            : x.kind === "field" ? <mark key={i} className={s.field} title="Filled in for each person">{FIELD_LABEL[x.t] ?? x.t.slice(1, -1)}</mark>
            : <mark key={i} className={s.note} title="Your autopilot fills this from your website and notes">{x.t.slice(1, -1)}</mark>)}
        </p>
      </div>
      <div className={sheet.cardFoot}>
        <span><mark className={s.field}>Blue</mark> is written for each person · <mark className={s.note}>orange</mark> comes from your brief</span>
        <span>Plain text, under 90 words</span>
      </div>
    </Panel>
  );
}

function NewCampaign() {
  const router = useRouter();
  const { account, loaded, project, pickProject } = useAccount();
  const { profile } = useProfile();
  const [step, setStep] = useState<"brief" | "plan">("brief");
  const [book, setBook] = useState<Playbook>("customers");
  const [newProject, setNewProject] = useState(false);
  const [website, setWebsite] = useState("");
  const [details, setDetails] = useState(false);
  const [reading, setReading] = useState(false);
  const [deckName, setDeckName] = useState("");
  const [description, setDescription] = useState("");
  const [deckText, setDeckText] = useState("");
  const brief = [description.trim(), deckText].filter(Boolean).join("\n\n");
  const [market, setMarket] = useState("US");
  const marketChosen = useRef(false);
  const [stage, setStage] = useState("Seed");
  const [sender, setSender] = useState("");
  const [editSender, setEditSender] = useState(false);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [pace, setPace] = useState(30);
  const [autopilot, setAutopilot] = useState(true);
  const [busy, setBusy] = useState<"" | "plan" | "launch">("");
  // A website with no brief first goes through the live scan, which picks the segment to target.
  const scanSample = useRef<{ subject: string; body: string } | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<{ name: string; product: string; brief: string; site: string; query: string; titles: string[]; summary: string } | null>(null);
  const [scanSite, setScanSite] = useState("");
  const [error, setError] = useState<{ text: string; upgrade?: boolean } | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const text = useRef<HTMLTextAreaElement>(null);

  const initialized = useRef(false);
  const [autoBuild, setAutoBuild] = useState(false);
  const createdProject = useRef("");
  const [origin, setOrigin] = useState("");
  const [suggested, setSuggested] = useState(false);
  useEffect(() => {
    if (!loaded || initialized.current) return;
    initialized.current = true;
    const q = new URLSearchParams(window.location.search);
    const fresh = q.get("project") === "new";
    setNewProject(fresh);
    const source = fresh ? null : project;
    setOrigin(source?.id ?? "");
    const reuse = q.get("from") === "reuse";
    const request = reuse || q.get("from") === "autopilot" ? takeBrief(account.email, source?.id ?? "") : "";
    const submittedDomain = fresh && !reuse ? productDomain(request) : "";
    const site = submittedDomain || (fresh ? productDomain(q.get("site") ?? "") : "");
    let confirmed = false;
    if (site && q.get("from") === "website") {
      try {
        confirmed = sessionStorage.getItem("fl:website") === site;
        sessionStorage.removeItem("fl:website");
      } catch { /* A deep link only prefills the website. */ }
    }
    const preset = BOOKS.find((b) => b.id === q.get("book")) ??
      BOOKS.find((b) => b.vertical === source?.vertical && b.goal === source?.goal);
    const selected = preset?.id ?? "customers";
    const choice = submittedDomain || confirmed ? suggestBrief("") : request ? suggestBrief(request) : { book: selected, market: defaultMarket[selected], stage: "Seed" };
    setBook(choice.book);
    setMarket(choice.market);
    marketChosen.current = Boolean(request && !submittedDomain);
    setStage(choice.stage);
    const copy = submittedDomain ? "" : request || source?.summary || source?.offer || "";
    setWebsite(source?.website ?? site);
    setDescription(copy);
    setDetails(Boolean(copy) || choice.book !== "customers");
    setSender(source?.senderName || profile.name || account.name);
    setSuggested(Boolean(request));
    setAutoBuild(confirmed || (!reuse && Boolean(request)));
  }, [loaded, account, project, profile.name]);

  useEffect(() => {
    if (!autoBuild) return;
    setAutoBuild(false);
    void build();
    // Only a one-use submission from Home or the signed-in landing page starts a search.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoBuild]);

  function startFresh() {
    createdProject.current = "";
    setSelectedGroup(null); scanSample.current = null;
    setOrigin("");
    setBook("customers"); setMarket("US");
    marketChosen.current = false;
    setWebsite(""); setDetails(false); setDeckName(""); setDeckText(""); setDescription(""); setCompanyName("");
    setError(null); setNewProject(true); setSuggested(false); setPlan(null);
    setSender(profile.name || account.name);
  }

  // The box grows with what you write.
  useEffect(() => { const t = text.current; if (t) { t.style.height = "auto"; t.style.height = `${Math.min(260, t.scrollHeight)}px`; } }, [description, step, details]);

  const [companyName, setCompanyName] = useState("");
  const usingProject = !newProject && project?.id === origin ? project : null;
  const templateButton = (a: (typeof audiences)[number], photo?: string) => (
    <button key={a.slug} type="button" aria-pressed={book === "customers" && description === a.brief}
    className={photo ? s.sample : s.goal} onClick={() => {
      setBook("customers");
      setDetails(true);
      setDescription(a.brief);
      setMarket(a.market);
      marketChosen.current = true;
      setSuggested(false);
      requestAnimationFrame(() => text.current?.focus());
    }}>
    {photo ? <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/photos/${photo}.webp`} width={240} height={110} alt="" />
      <b>{a.name}<Icon name="arrow-right" size="xs" /></b>
      <small>{a.short}</small>
    </> : <><Icon name={a.icon} size="lg" /><span>{a.name}</span></>}
  </button>
  );
  const goal = BOOKS.find((b) => b.id === book)!;
  const dom = productDomain(website);
  const badSite = Boolean(website.trim() && !dom);
  const ready = !badSite && (Boolean(dom) || brief.length >= 12) && brief.length <= 1200;
  const days = plan ? Math.ceil(account.balance / Math.max(1, pace)) : 0;
  const marketLabel = MARKETS.find((m) => m.id === market)?.label ?? "";
  const willScan = book === "customers" && !!dom && !deckText && !description.trim();

  const audience = book === "customers" && selectedGroup?.brief === brief && selectedGroup.site === dom ? selectedGroup.name : "";
  const saveBrief = loaded && !account.ready.sending && !willScan && brief.length >= 12;

  function clearScan(next: string) {
    if (!selectedGroup || selectedGroup.site === productDomain(next)) return;
    if (description === selectedGroup.brief) {
      setDescription("");
      setDetails(false);
    }
    if (companyName === selectedGroup.product) setCompanyName("");
    setSelectedGroup(null);
    scanSample.current = null;
    setSuggested(false);
  }

  async function readDeck(f: File) {
    setError(null); setDeckText(""); setDeckName(f.name); setReading(true);
    try {
      const fd = new FormData(); fd.append("file", f);
      const r = await fetch("/api/intake", { method: "POST", body: fd });
      const j = await r.json();
      if (r.status === 401) { router.replace("/demo"); return; }
      if (!r.ok) throw new Error(j.error ?? "Couldn't read that file.");
      const a = j.asset as { company?: string; oneLiner?: string; claims?: string[] };
      const read = [a.company && a.oneLiner ? `${a.company}: ${a.oneLiner}` : a.oneLiner, ...(a.claims ?? []).slice(0, 4)].filter(Boolean).join(". ").replace(/\.\./g, ".");
      if (!read.trim()) throw new Error("No text found. Try another file or enter your brief.");
      setDeckText(read.trim());
    } catch (err) {
      setDeckName(""); setError({ text: (err as Error).message });
    } finally {
      setReading(false);
    }
  }

  async function build(e?: React.FormEvent) {
    e?.preventDefault();
    if (busy || reading || (!account.ready.sending && !willScan)) return;
    setError(null);
    if (brief.length > 1200) return;
    if (!ready) { setError({ text: "Add your website or a deck, or describe what you offer in a sentence." }); text.current?.focus(); return; }
    if (willScan) {
      setScanSite(dom);
      window.scrollTo({ top: 0 });
      return;
    }
    setBusy("plan");
    try {
      const r = await fetch("/api/plan", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playbook: book, companyName: usingProject?.name || companyName, summary: usingProject?.summary, website: dom, description: brief, segment: selectedGroup && selectedGroup.brief === brief && selectedGroup.site === dom && book === "customers" ? selectedGroup : undefined, market, stage: book === "raise" ? stage : "" }),
      });
      const j = await r.json();
      if (r.status === 401) { router.replace("/demo"); return; }
      if (!r.ok && j.needsBrief) {
        setDetails(true);
        requestAnimationFrame(() => text.current?.focus());
      }
      if (!r.ok) throw new Error(j.error ?? "Couldn't build the plan.");
      if (book === "customers" && selectedGroup?.brief === brief && selectedGroup.site === dom && scanSample.current) {
        j.proposal.sampleFirstEmail = scanSample.current;
      }
      setPlan(j as Plan);
      setStep("plan");
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError({ text: (err as Error).message });
    } finally {
      setBusy("");
    }
  }

  /** The scan's chosen segment becomes the brief, then the usual plan is built from it. */
  function applySegment(a: Analysis, seg: Segment) {
    const text = [
      `${seg.name}: ${seg.pitch}`,
      `Their problem: ${seg.pain}`,
      `Reach ${seg.titles.join(", ")} at companies that match: ${seg.criteria.join("; ")}.`,
      `What we sell: ${a.oneLiner}`,
    ].join("\n").slice(0, 1200);
    setBook("customers");
    // Never reuse a named recipient or a personal observation for every lead.
    const example = draftFor(a, seg);
    scanSample.current = seg.angle ? {
      subject: example.subject,
      body: example.body.replace("Hi there,", "Hi {first},").replace("{Your name}", sender.trim().split(/\s+/)[0] || a.product),
    } : null;
    setSelectedGroup({ name: seg.name, product: a.product.slice(0, 80), brief: text, site: dom, query: seg.search || seg.name, titles: seg.titles, summary: a.oneLiner });
    setDescription(text);
    setDetails(true);
    if (!usingProject && !companyName.trim()) setCompanyName(a.product.slice(0, 80));
    if (!marketChosen.current) setMarket(suggestBrief(`customers in ${seg.geography}`).market);
    setSuggested(true);
    setScanSite("");
    window.scrollTo(0, 0);
    setAutoBuild(account.ready.sending);
  }

  async function launch() {
    if (!plan || busy || !plan.total) return;
    if (origin && !usingProject) {
      setError({ text: "Your project changed. Switch back or start a new plan before launching." });
      return;
    }
    setError(null);
    setBusy("launch");
    try {
      let projectId = usingProject?.id || createdProject.current;
      if (!projectId && account.signedIn) {
        const r = await fetch("/api/projects", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: plan.company, website: dom, summary: plan.oneLiner || brief, offer: plan.proposal.offer, goal: goal.goal, vertical: goal.vertical, senderName: sender }),
        });
        const j = await r.json();
        if (!r.ok) { setError({ text: j.error ?? "Couldn't save the project.", upgrade: j.upgrade }); return; }
        projectId = j.project.id;
        createdProject.current = projectId;
        pickProject(projectId);
      }
      const r = await fetch("/api/campaigns", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proposal: { ...plan.proposal, brief: brief || plan.oneLiner }, approved: true, projectId: projectId || undefined, autopilot, pace }),
      });
      const j = await r.json();
      if (!r.ok) { setError({ text: j.error ?? "Couldn't start the campaign.", upgrade: j.upgrade }); return; }
      refreshAccount(); refreshJourney();
      router.push(`/app?launched=${!autopilot ? "review" : j.started === false ? "queued" : "1"}`);
    } catch (err) {
      setError({ text: (err as Error).message });
    } finally {
      setBusy("");
    }
  }

  if (!loaded) return <div className={sheet.page} role="status">Loading your workspace…</div>;
  function editBrief() {
    setStep("brief");
    setDetails(true);
    setError(null);
    window.scrollTo(0, 0);
    requestAnimationFrame(() => text.current?.focus({ preventScroll: true }));
  }

  if (scanSite) return <ScanRun key={scanSite} domain={scanSite} canSearch={account.ready.sending} onUse={applySegment} onChange={() => {
    setScanSite("");
    requestAnimationFrame(() => document.getElementById("campaign-website")?.focus());
  }} />;

  if (step === "plan" && plan) {
    const summary = [goal.title, marketLabel, book === "raise" && stage, pace + " emails/day", autopilot ? "Autopilot" : "Manual review"].filter(Boolean).join(" · ");
    function exportPlan(value: Plan) {
      const preview = previewSequence(book, value, sender, marketLabel, stage);
      const report = [value.proposal.name, "Draft for review · " + new Date().toISOString(), summary,
        "Sender: " + sender, "Brief: " + (brief || value.oneLiner), "Audience: " + value.proposal.audienceSummary,
        "Potential matches: " + value.total, "Sample messages · Each recipient’s email is personalized",
        ...preview.map((m) => `Day ${m.day} · ${m.subject}\n${m.body}`)];
      downloadFile("freshlien-plan.txt", report.join("\n\n"), "text/plain;charset=utf-8");
    }
    return (
      <div className={`${sheet.page} ${s.reviewPage}`}>
        <header className={sheet.head}>
          <div>
            <p className={sheet.eyebrow}><button type="button" className={s.back} disabled={!!busy} onClick={editBrief}><Icon name="arrow-left" size="xs" />Back to brief</button></p>
            <PageTitle icon="launch">Review your campaign</PageTitle>
            <p className={sheet.sub}>{plan.company} · {goal.title} · {marketLabel}</p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => exportPlan(plan)}><Icon name="export" size="sm" />Download plan</button>
        </header>
        <div className={sheet.body}>
          <CampaignProgress review />
          <nav className={s.band} aria-label="Review campaign">
            <a href="#contacts"><Icon name="people" size="sm" />Contacts</a>
            <a href="#emails"><Icon name="mail" size="sm" />Emails</a>
            <a href="#controls"><Icon name="settings" size="sm" />Sending controls</a>
          </nav>
          <section className={s.summary} aria-label="Campaign settings">
            <div><small>Potential matches</small><strong>{plan.total.toLocaleString()}</strong></div>
            <div><small>{suggested ? "Suggested audience" : "Audience"}</small><b>{book === "raise" ? stage + " investors" : audience || goal.who}</b></div>
            <div><small>Daily pace</small><b>{pace} emails</b></div>
            <div><small>Mode</small><b>{autopilot ? "Autopilot" : "Manual review"}</b></div>
            <button type="button" className="btn btn-ghost btn-xs" disabled={!!busy} onClick={editBrief}>Edit</button>
          </section>
          {!plan.total && <Notice tone="warn">No matches yet. Change your brief or market before launching.</Notice>}
          {plan.company === "Your company" && <Notice tone="warn">Use Edit to enter your company name before starting.</Notice>}
          <Section id="contacts" title="Sample contacts" note={marketLabel}>
            <Panel>
              {plan.proposal.audienceSummary && <div className={s.audience}>{plan.proposal.audienceSummary}</div>}
              {plan.people.slice(0, 6).map((p, i) => (
                <div key={i} className={s.person}>
                  <PersonMark name={p.name} size={32} />
                  <span className={sheet.rowText}><b>{p.name}</b><small>{[p.title, p.company].filter(Boolean).join(" · ")}</small></span>
                  {p.location && <small className={s.where}>{p.location}</small>}
                </div>
              ))}
              {!plan.people.length && <p className={s.audience}>No sample came back. Try another market, or add a line about who buys from you.</p>}
              {plan.total > 6 && <div className={sheet.cardFoot}><span>A sample of {plan.total.toLocaleString()}. Each one is checked against your do-not-contact list.</span></div>}
            </Panel>
          </Section>

          <Section id="emails" title="Email sequence" note={`signed by ${sender.split(" ")[0] || "you"}`}>
            <EmailPreview book={book} plan={plan} sender={sender} market={market} stage={stage} />
          </Section>

          <Section id="controls" title="Sending controls">
            <Panel>
              <Field label="Emails a day" help="Sent a few at a time in working hours, in each person's time zone.">
                <input className={s.range} type="range" min={10} max={100} step={5} disabled={!!busy} value={pace} onChange={(e) => setPace(Number(e.target.value))} aria-label="Emails a day" />
                <span className={sheet.value} style={{ minWidth: 28 }}>{pace}</span>
              </Field>
              <Field label="Autopilot" help={autopilot ? "Finds, writes, sends and follows up on its own. Pause any time." : "Stops after finding people, so you approve the list first."}>
                <label className={s.toggle}><input type="checkbox" aria-label="Autopilot" disabled={!!busy} checked={autopilot} onChange={(e) => setAutopilot(e.target.checked)} /><span aria-hidden="true" /></label>
              </Field>
              <Field label="Your emails" help={account.signedIn ? `About ${days} ${days === 1 ? "day" : "days"} of sending at this pace. Sending pauses when you run out.` : "Sign in to keep track of your emails."}>
                <span className={sheet.value}>{account.balance.toLocaleString()}<small>left</small></span>
              </Field>
              <Field label="Email usage" help="Each introduction and follow-up uses one email from your balance.">
                <span className={sheet.value}>Up to {pace} / day<small>· ${PRICE_PER_EMAIL.toFixed(2)} per extra email</small></span>
              </Field>
              {book === "raise" && (
                <div className={sheet.cardFoot}><span><Icon name="shield" size="xs" /> First emails never mention round terms. Raising under Rule 506(b)? Check with your lawyer before writing to investors you don&apos;t know.</span></div>
              )}
            </Panel>
          </Section>

          {error && <Notice tone="warn" icon="alert">{error.text}{error.upgrade && <> <Link href="/app/billing#emails" className="link">See plans</Link></>}</Notice>}
          {account.signedIn && account.balance <= 0 && <Notice tone="warn" icon="billing" action={<Link href="/app/billing#emails" className="btn btn-signal btn-xs">Add emails</Link>}>You&apos;re out of emails on the {PLANS[account.plan].name} plan.</Notice>}

          <div className={s.launchBar}>
            <span role="status">{busy === "launch" ? "Setting up your sending and starting the search. The first launch can take up to two minutes." : autopilot ? `Approving starts outreach at up to ${pace} emails per day. Pause anytime.` : "You’ll review the people before any email goes out."}</span>
            <button type="button" className="btn btn-ghost" disabled={!!busy} onClick={editBrief}>Change brief</button>
            <button type="button" className={s.execute} onClick={launch} disabled={plan.company === "Your company" || !plan.total || busy === "launch" || (account.signedIn && account.balance <= 0)}>
              {busy === "launch" ? <><Icon name="loader" size="sm" className="spin" />Starting…</> : <><Icon name="play" size="sm" />{autopilot ? "Start Autopilot" : "Find people first"}</>}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Sheet title="New campaign" sub="Start with a website or a brief. You’ll review the audience and emails before launch."
      actions={<>
        <WatchButton className="btn btn-ghost btn-sm"><Icon name="play" size="sm" />Tutorial · {WALKTHROUGH.length}</WatchButton>
        {usingProject && <Link className="btn btn-ghost btn-sm" href="/app/new?project=new" onClick={startFresh}><Icon name="plus" size="sm" />New project</Link>}
      </>}>
      <form className={s.stage} onSubmit={build}>
        <CampaignProgress review={false} />
        <div className={s.grid}>
        <div className={s.entry}>
        <fieldset className={s.fields} disabled={!!busy || reading}>
        <div className={s.composer} data-busy={busy === "plan" || undefined}>
          <div className={s.heading}><h2><Icon name="pen" size="sm" />{usingProject?.name || "Campaign brief"}</h2><span>{goal.title}</span></div>
          <label htmlFor="campaign-website" className={s.domainLabel}>Product website</label>
          <div className={s.domain}>
            <Icon name="link" size="sm" />
            <input id="campaign-website" value={website} onChange={(e) => {
              const next = e.target.value;
              if (usingProject && productDomain(next) !== productDomain(usingProject.website ?? "")) {
                const custom = description !== (usingProject.summary || usingProject.offer || "");
                setNewProject(true);
                createdProject.current = "";
                setOrigin("");
                if (!custom) {
                  setDescription("");
                  setBook("customers");
                }
                setSender(profile.name || account.name);
                setSuggested(false);
              }
              clearScan(next);
              setWebsite(next);
              setError(null);
            }} placeholder="yourcompany.com" spellCheck={false} autoCapitalize="none" inputMode="url" aria-invalid={badSite} aria-describedby={badSite ? "domain-error" : undefined} />
            {website && <button type="button" aria-label="Remove website" onClick={() => {
              if (usingProject?.website) startFresh();
              else { clearScan(""); setWebsite(""); }
            }}><Icon name="x" size="sm" /></button>}
          </div>
          {badSite && <small id="domain-error" role="status" className={s.domainHint}>Enter a public domain like example.com, or clear this field to use a brief.</small>}
          {!details && <button type="button" className={s.addBrief} onClick={() => {
            setDetails(true);
            requestAnimationFrame(() => text.current?.focus());
          }}>{website ? "Add context or narrow your audience" : "No website? Describe your offer"}</button>}
          {details && !usingProject && <label className={s.companyRow}>
            <Icon name="company" size="sm" />
            <input aria-label="Company name" className={s.companyName} value={companyName} maxLength={80} placeholder="Company name (optional with a website)" onChange={(e) => setCompanyName(e.target.value)} />
          </label>}
          {deckName && <div className={s.attachments}>
              <span className={s.fileChip}>
                  <span className={s.fileIcon}>{reading ? <Icon name="loader" size="sm" className="spin" /> : <Icon name="file" size="sm" />}</span>
                  <span><b>{deckName}</b><small>{reading ? "Reading…" : "Read into your brief"}</small></span>
                  {!reading && <button type="button" onClick={() => { setDeckName(""); setDeckText(""); }} aria-label="Remove deck"><Icon name="x" size="xs" /></button>}
              </span>
          </div>}

          {deckName && !reading && <details className={s.extract}>
            <summary>Review text from deck</summary>
            <textarea aria-label="Text from deck" rows={4} value={deckText} onChange={(e) => setDeckText(e.target.value)} />
          </details>}
          {details && <label className={s.domainLabel} htmlFor="campaign-brief">What you offer</label>}
          {details && <textarea id="campaign-brief" ref={text} className={s.input} rows={3} value={description} onChange={(e) => { setDescription(e.target.value); setError(null); }}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); void build(); } }}
            placeholder={`Describe your offer and who you want to reach.\n\n${goal.hint}`} maxLength={1200} aria-label="What you offer" />}

          {brief.length > 1050 && <small className={s.limit} role="status">{brief.length > 1200 ? `Shorten your brief or deck text by ${brief.length - 1200} characters.` : `${brief.length} / 1,200 characters`}</small>}
          <div className={s.bar}>
            <div className={s.tools}>
              <button type="button" className={s.tool} onClick={() => file.current?.click()} disabled={reading} title="Add a deck or brochure"><Icon name="upload" size="sm" /><span>Add file</span></button>
              <input ref={file} type="file" hidden accept=".pdf,.pptx,.docx,.txt,.md" onChange={(e) => { const f = e.target.files?.[0]; if (f) void readDeck(f); e.target.value = ""; }} />
              <span className={s.sep} aria-hidden="true" />
              <Picker label="Where to look" value={market} onChange={(value) => { marketChosen.current = true;
                if (value !== market && audiences.some(a => a.brief === description)) {
                  setDescription(description.replace(/ in (?:the United States|the UK|Dubai)\./, "."));
                }
                setMarket(value); }} icon={<Flag market={market} size={14} />}
                options={MARKETS.map((m) => ({ id: m.id, label: m.label, icon: <Flag market={m.id} size={15} /> }))} />
              {book === "raise" && <Picker label="Your round" value={stage} onChange={setStage} icon={<Icon name="raise" size="xs" />} options={STAGES.map((x) => ({ id: x, label: x }))} />}
            </div>
            {saveBrief ? (
              <button type="button" className={s.go} disabled={!ready} onClick={() =>
                downloadFile("freshlien-brief.txt", [goal.title, dom, marketLabel, brief].filter(Boolean).join("\n\n"), "text/plain;charset=utf-8")
              }><Icon name="file" size="sm" />Download brief</button>
            ) : <button className={s.go} disabled={!!busy || reading || (!account.ready.sending && !willScan) || !ready} title={brief.length > 1200 ? "Shorten your brief or deck text" : willScan ? "Scan website" : ready ? "Build the plan" : "Add your website, a deck or a sentence first"}>
              {busy === "plan" ? <Icon name="loader" size="sm" className="spin" /> : <Icon name="arrow-right" size="sm" />}
              <span>{busy === "plan" ? "Building…" : willScan || (!website && !details && !deckName && book === "customers") ? "Scan website" : "Build plan"}</span>
            </button>}
          </div>
        </div>

        <div className={s.meta}>
          <span className={s.signed}>
            Signed by{" "}
            {usingProject ? <Link className="link" href="/app/settings" title="Manage the sender in settings">{sender || "you"}</Link> : editSender
              ? <input value={sender} onChange={(e) => setSender(e.target.value)} onBlur={() => setEditSender(false)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); setEditSender(false); } }} autoFocus aria-label="Emails are signed by" className={s.signInput} />
              : <button type="button" onClick={() => setEditSender(true)} title="Change who the emails are from"><PersonMark name={sender || "You"} photo={account.avatar} size={18} />{sender || "you"}</button>}
          </span>
          {!loaded ? null : account.ready.sending
            ? <span><Icon name="shield" size="xs" />Nothing sends until you approve the plan.</span>
            : <span data-tone="warn"><Icon name="info" size="xs" />Matching is pending. <Link href="/book" className="link" target="_blank" rel="noopener">Get setup help</Link></span>}
        </div>

        {!description && !website && !deckName && book === "customers" && (
          <section className={s.samples} aria-label="Example briefs">
            <h2>Start with an example</h2>
            <p>Choose a brief to edit. Nothing sends when you select one.</p>
            <div>{audiences.slice(0, 3).map((a, i) => templateButton(a, ["agencies", "real-estate", "focus"][i]))}</div>
          </section>
        )}
        <details className={s.more}>
          <summary>Templates and campaign goals <Icon name="chevron-down" size="sm" /></summary>
          <p className={s.templateNote}>An example replaces your description and market.</p>
          <div className={s.goals}>{audiences.slice(0, 4).map(a => templateButton(a))}
            <button type="button" className={s.goal} onClick={() => {
              setBook("customers");
              setDetails(true);
              if (audiences.some(a => a.brief === description)) setDescription("");
              requestAnimationFrame(() => text.current?.focus());
            }}><Icon name="pen" size="lg" /><span>Custom brief</span></button>
          </div>
          <div className={s.goals}>{audiences.slice(4).map(a => templateButton(a))}</div>
          <p className={s.templateNote}>Campaign goal</p>
          <div className={s.goals}>
            {BOOKS.map(b => <button key={b.id} type="button" aria-pressed={book === b.id} className={s.goal}
              onClick={() => {
                setBook(b.id); setDetails(true);
                if (b.id !== "customers" && audiences.some(a => a.brief === description)) setDescription("");
                if (!marketChosen.current) setMarket(defaultMarket[b.id]);
                setSuggested(false);
              }}><Icon name={b.icon} size="lg" /><span>{b.title}</span></button>)}
          </div>
        </details>
        </fieldset>

        {busy === "plan" && <p role="status" className={s.pending}><Icon name="loader" size="sm" className="spin" />Finding matches and preparing a draft…</p>}

        {error && <p className={s.error} role="alert"><Icon name="alert" size="sm" />{error.text}{error.upgrade && <> <Link href="/app/billing#emails" className="link">See plans</Link></>}</p>}

        </div>
        <aside className={s.aside} aria-label="Plan summary">
          <div className={s.heading}><h2><Icon name="file" size="sm" />Plan summary</h2></div>
          <dl>
            {dom && <div><dt>Website</dt><dd>{dom}</dd></div>}
            <div><dt>Goal</dt><dd>{goal.title}</dd></div>
            {audience && <div><dt>Audience</dt><dd>{audience}</dd></div>}
            <div><dt>Market</dt><dd>{marketLabel || "Worldwide"}</dd></div>
            <div><dt>Plan preview</dt><dd>Free</dd></div>
            {account.signedIn && <div><dt>Available</dt><dd>{account.balance.toLocaleString()} emails</dd></div>}
          </dl>
          <div className={s.explain}>
            <b>What happens next?</b>
            {!account.ready.sending
              ? <p>Scan a website or write a brief. Download your brief to keep it while matching is being set up.</p>
              : <p>We’ll look for {audience || goal.who} and draft your first email. You can edit the brief or set a daily limit before you start.</p>}
          </div>
          <Link href="/app/billing">Usage and billing <Icon name="arrow-right" size="xs" /></Link>
        </aside>
        </div>
      </form>
    </Sheet>
  );
}

export default function NewCampaignPage() {
  return <Suspense fallback={null}><NewCampaign /></Suspense>;
}
