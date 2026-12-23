"use client";

import { workspaceFetch } from "@/lib/sampleClient";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, Suspense, useEffect, useRef, useState } from "react";
import { GoalPicker } from "@/components/GoalPicker";
import { goalIds, goals, playbookFor, type OutreachGoal } from "@/lib/outreach";
import { Icon } from "@/components/Icon";
import { WALKTHROUGH, WatchButton } from "@/components/Walkthrough";
import type { IconName } from "@/components/icons";
import { refreshAccount, useAccount } from "@/components/app/useAccount";
import { refreshJourney } from "@/components/app/useJourney";
import { useProfile } from "@/components/app/useProfile";
import { PageTitle, Notice, Panel, Section, Sheet, sheet } from "@/components/app/Sheet";
import { productDomain } from "@/lib/productDomain";
import { Flag, Person as PersonMark } from "@/components/ui/Identity";
import { downloadFile } from "@/components/app/ui";
import { CampaignOutline, CampaignPath } from "@/components/app/CampaignOutline";
import { BriefReview } from "@/components/app/BriefReview";
import { clearDraft, loadDraft, saveDraft, type BriefDraft } from "@/lib/briefDraft";
import { SETUP_PROMISE } from "@/lib/setup";
import { splitBrief, markets as MARKETS, defaultMarket, suggestBrief, takeBrief } from "@/lib/brief";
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
            : <mark key={i} className={s.note} title="We fill this in from your website and notes">{x.t.slice(1, -1)}</mark>)}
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
  const [step, setStep] = useState<"brief" | "review" | "plan">("brief");
  const [intent, setIntent] = useState<OutreachGoal>("customers");
  const book = playbookFor(intent);
  const b2b = intent === "b2b";
  const [companies, setCompanies] = useState("");
  const [roles, setRoles] = useState("");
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
  const [draft, setDraft] = useState<BriefDraft | null>(null);
  const [unfinished, setUnfinished] = useState<BriefDraft | null>(null);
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
    const explicit = goalIds.find(id => id === q.get("book"));
    const preset = BOOKS.find(b => b.vertical === source?.vertical && b.goal === source?.goal);
    const choice = suggestBrief(submittedDomain ? "" : request, request ? "customers" : preset?.id, explicit && playbookFor(explicit));
    const initialGoal = explicit ?? choice.book;
    setIntent(initialGoal);
    setMarket(choice.market);
    marketChosen.current = Boolean(request && !submittedDomain);
    setStage(choice.stage);
    let asked = "";
    try { asked = request ? "" : sessionStorage.getItem("fl:prompt") ?? ""; sessionStorage.removeItem("fl:prompt"); } catch { /* storage unavailable */ }
    if (!request && !site) setUnfinished(loadDraft(account.email));
    const copy = submittedDomain ? "" : request || asked || source?.summary || source?.offer || "";
    setWebsite(source?.website ?? site);
    setDescription(copy);
    setDetails(Boolean(copy) || initialGoal !== "customers");
    setSender(source?.senderName || profile.name || account.name);
    setSuggested(Boolean(request));
    setAutoBuild(confirmed || (!reuse && Boolean(request)));
  }, [loaded, account, project, profile.name]);

  useEffect(() => {
    if (!autoBuild) return;
    setAutoBuild(false);
    void build();
    // Only a one-use submission from Home or the signed-in landing page starts a search, for any goal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoBuild]);

  // Every change to the brief is kept at once: no save button to forget.
  const [savedDraft, setSavedDraft] = useState<BriefDraft | null>(null);
  useEffect(() => {
    if (draft && step === "review") setSavedDraft(saveDraft(account.email, draft) ? draft : null);
  }, [draft, step, account.email]);

  function startFresh() {
    createdProject.current = "";
    setSelectedGroup(null); scanSample.current = null;
    setOrigin("");
    setIntent("customers"); setRoles(""); setCompanies(""); setMarket("US");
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
      setIntent("customers");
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
  const base = BOOKS.find((b) => b.id === book)!;
  const goal = b2b ? { ...base, title: goals.b2b.label, hint: goals.b2b.example } : base;
  const titles = roles.split(",").map(t => t.trim()).filter(Boolean);
  const invalidRoles = b2b && (titles.length > 4 || titles.some(t => t.length > 80));
  function chooseGoal(next: OutreachGoal) {
    if (next === intent) return;
    if (audiences.some(a => a.brief === description) || description === selectedGroup?.brief) setDescription("");
    setSelectedGroup(null);
    scanSample.current = null;
    setIntent(next);
    setDetails(true);
    if (!marketChosen.current) setMarket(defaultMarket[playbookFor(next)]);
    setSuggested(false);
    setError(null);
  }
  const dom = productDomain(website);
  const badSite = Boolean(website.trim() && !dom);
  const ready = !invalidRoles && !badSite && (Boolean(dom) || brief.length >= 12) && brief.length <= 1200;
  const days = plan ? Math.ceil(account.balance / Math.max(1, pace)) : 0;
  const marketLabel = MARKETS.find((m) => m.id === market)?.label ?? "";
  const willScan = intent === "customers" && !!dom && !deckText && !description.trim();

  const audience = b2b ? [titles.join(", "), companies.trim()].filter(Boolean).join(" · ") : intent === "customers" && selectedGroup?.brief === brief && selectedGroup.site === dom ? selectedGroup.name : "";
  // Without live matching here, the team finds the people: the next step is reviewing the brief.
  const byTeam = loaded && !account.ready.sending && !willScan;

  function reviewBrief(from: Partial<BriefDraft> = {}) {
    const company = (usingProject?.name || companyName || (dom ? dom.split(".")[0].replace(/^./, (c) => c.toUpperCase()) : "")).trim();
    const split = splitBrief(brief);
    const offer = from.offer ?? split.offer;
    const who: Record<Playbook, string> = {
      raise: `Angels, seed funds and family offices that invest at ${stage}`, re_buyers: "Investors, family offices and wealth managers who buy property like this",
      re_partners: "Brokerages whose clients buy in this market", partners: "", customers: "",
    };
    const emails = sequence(book, { stage, company, sector: "", sender, market: MARKETS.find((m) => m.id === market)?.label ?? "", oneLiner: offer });
    const next: BriefDraft = {
      goal: intent, website: dom, market, stage, company, problem: "", sender, titles: b2b ? titles : [], query: "", text: brief, pace, autopilot,
      audience: b2b ? [titles.join(", "), companies.trim()].filter(Boolean).join(" at ") : split.audience || who[book],
      subject: emails[0].subject, body: emails[0].body, followUps: emails.slice(1).map((m) => ({ day: m.day, body: m.body })),
      ...from, offer,
    };
    setDraft(next); setStep("review"); setError(null);
    window.scrollTo(0, 0);
  }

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
      if (r.status === 401) { router.replace("/login?next=/app/new"); return; }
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
    if (busy || reading) return;
    setError(null);
    if (brief.length > 1200 || invalidRoles) return;
    if (!ready) { setError({ text: "Add your website, a deck or one sentence about what you sell." }); text.current?.focus(); return; }
    if (willScan) {
      setScanSite(dom);
      window.scrollTo({ top: 0 });
      return;
    }
    if (byTeam) { reviewBrief(); return; }
    setBusy("plan");
    try {
      const r = await fetch("/api/plan", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playbook: book, b2b: b2b ? { companies, titles } : undefined, companyName: usingProject?.name || companyName, summary: usingProject?.summary, website: dom, description: brief, segment: selectedGroup && selectedGroup.brief === brief && selectedGroup.site === dom && intent === "customers" ? selectedGroup : undefined, market, stage: book === "raise" ? stage : "" }),
      });
      const j = await r.json();
      if (r.status === 401) { router.replace("/login?next=/app/new"); return; }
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
  function applySegment(a: Analysis, seg: Segment, edited?: { subject: string; body: string }) {
    const text = [
      `${seg.name}: ${seg.pitch}`,
      `Their problem: ${seg.pain}`,
      `Reach ${seg.titles.join(", ")} at companies that match: ${seg.criteria.join("; ")}.`,
      `What we sell: ${a.oneLiner}`,
    ].join("\n").slice(0, 1200);
    setIntent("customers");
    // Never reuse a named recipient or a personal observation for every lead.
    const example = draftFor(a, seg);
    const mail = edited ?? example;
    // An edited email keeps every word; only a sample recipient's name becomes each person's own.
    const own = { subject: mail.subject, body: mail.body.replace(/^Hi [^,\n]{1,40},/, "Hi {first},").replace("{Your name}", sender.trim() || a.product) };
    scanSample.current = edited || seg.angle ? own : null;
    setSelectedGroup({ name: seg.name, product: a.product.slice(0, 80), brief: text, site: dom, query: seg.search || seg.name, titles: seg.titles, summary: a.oneLiner });
    setDescription(text);
    setDetails(true);
    if (!usingProject && !companyName.trim()) setCompanyName(a.product.slice(0, 80));
    if (!marketChosen.current) setMarket(suggestBrief(`customers in ${seg.geography}`).market);
    setSuggested(true);
    setScanSite("");
    window.scrollTo(0, 0);
    if (account.ready.sending) { setAutoBuild(true); return; }
    reviewBrief({
      goal: "customers", company: usingProject?.name || companyName.trim() || a.product.slice(0, 80), offer: a.oneLiner, problem: seg.pain.endsWith("?") ? "" : seg.pain,
      audience: `${seg.titles.slice(0, 4).join(", ")} at ${seg.name.charAt(0).toLowerCase()}${seg.name.slice(1)}`, titles: seg.titles, query: seg.search || seg.name, text, ...own,
      ...(marketChosen.current ? {} : { market: suggestBrief(`customers in ${seg.geography}`).market }),
    });
  }

  /** The approved campaign goes to the team. The project it belongs to is created on the way. */
  async function submit(input: { proposal: Proposal; company: string; summary: string; website: string; sender: string; problem?: string; market: string; kind: string; text: string; autopilot: boolean; pace: number }) {
    let projectId = usingProject?.id || createdProject.current;
    if (!projectId && account.signedIn) {
      const r = await fetch("/api/projects", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: input.company, website: input.website, summary: input.summary, offer: input.proposal.offer, goal: goal.goal, vertical: goal.vertical, senderName: input.sender }),
      });
      const j = await r.json();
      if (!r.ok) { setError({ text: j.error ?? "Couldn't save the project.", upgrade: j.upgrade }); return; }
      projectId = j.project.id;
      createdProject.current = projectId;
      refreshAccount();
      pickProject(projectId);
    }
    const r = await workspaceFetch("/api/campaigns", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ proposal: input.proposal, approved: true, projectId: projectId || undefined, autopilot: input.autopilot, pace: input.pace,
        details: { text: input.text, website: input.website, market: input.market, kind: input.kind, problem: input.problem, sender: input.sender } }),
    });
    const j = await r.json();
    if (!r.ok) { setError({ text: j.error ?? "Couldn't send the campaign.", upgrade: j.upgrade }); return; }
    clearDraft(); refreshAccount(); refreshJourney();
    router.push(j.id ? `/app/campaigns/${j.id}?sent=1` : "/app?launched=1");
  }

  async function sendDraft() {
    if (!draft || busy) return;
    setError(null); setBusy("launch");
    try {
      const place = MARKETS.find((m) => m.id === draft.market)?.label ?? "";
      const kind = goals[draft.goal as OutreachGoal]?.label ?? goal.title;
      await submit({
        company: draft.company.trim(), summary: draft.offer, website: draft.website, sender: draft.sender.trim(), problem: draft.problem, market: place, text: draft.text, autopilot: draft.autopilot, pace: draft.pace,
        kind: playbookFor(draft.goal as OutreachGoal) === "raise" ? `${kind} (${draft.stage})` : kind,
        proposal: {
          brief: draft.text || draft.offer, name: `${draft.company.trim()} · ${draft.audience.trim().slice(0, 60)}`, goal: goal.goal as Proposal["goal"], audienceSummary: draft.audience.trim(),
          targetTitles: draft.titles, targetIndustries: [], locations: place ? [place] : [], searchQuery: draft.query || draft.audience.trim(), offer: draft.offer.trim(),
          emailPlan: draft.followUps.map((f) => ({ day: f.day, angle: f.body })), sampleFirstEmail: { subject: draft.subject.trim(), body: draft.body.trim() }, dailyBudgetUsd: 0,
        },
      });
    } catch {
      setError({ text: "Couldn’t connect. Your brief is saved here, so try again." });
    } finally { setBusy(""); }
  }

  async function launch() {
    if (!plan || busy || !plan.total) return;
    if (origin && !usingProject) {
      setError({ text: "You switched projects. Switch back or start a new plan." });
      return;
    }
    setError(null);
    setBusy("launch");
    try {
      await submit({
        proposal: { ...plan.proposal, brief: brief || plan.oneLiner }, company: plan.company, summary: plan.oneLiner || brief, website: dom, sender, market: marketLabel,
        kind: book === "raise" ? `${goal.title} (${stage})` : goal.title, text: brief, autopilot, pace,
      });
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

  if (scanSite) return <ScanRun key={scanSite} domain={scanSite} canSearch={account.ready.sending} sender={sender} onUse={applySegment} onChange={() => {
    setScanSite("");
    requestAnimationFrame(() => document.getElementById("campaign-website")?.focus());
  }} />;

  if (step === "review" && draft) return <BriefReview saved={savedDraft === draft} draft={draft} onChange={setDraft} onSubmit={sendDraft} busy={busy === "launch"} error={error}
    balance={account.balance} market={MARKETS.find((m) => m.id === draft.market)?.label ?? ""} onBack={editBrief} />;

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
            <PageTitle>Review campaign</PageTitle>
            <p className={sheet.sub}>{plan.company} · {goal.title} · {marketLabel}</p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => exportPlan(plan)}><Icon name="export" size="sm" />Download plan</button>
        </header>
        <CampaignPath review managed={false} />
        <div className={s.review}>
          <div className={s.reviewMain}>
          {!plan.total && <Notice tone="warn">Nobody matches yet. Try another brief or market.</Notice>}
          {plan.company === "Your company" && <Notice tone="warn">Go back and add your company name first.</Notice>}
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
              {!plan.people.length && <p className={s.audience}>No sample came back. Try another market, or say who buys from you.</p>}
              {plan.total > 6 && <div className={sheet.cardFoot}><span>A sample of {plan.total.toLocaleString()}. Each one is checked against your do-not-contact list.</span></div>}
            </Panel>
          </Section>

          <Section id="emails" title="Email sequence" note={`signed by ${sender.split(" ")[0] || "you"}`}>
            <EmailPreview book={book} plan={plan} sender={sender} market={market} stage={stage} />
          </Section>
          </div>
          <aside className={s.launch} aria-label="Launch settings">
            <div className={s.matches}><strong>{plan.total.toLocaleString()}</strong><span>potential {plan.total === 1 ? "match" : "matches"} in {marketLabel || "all markets"}</span></div>
            <div className={s.control}>
              <label htmlFor="pace">Emails a day<b>{pace}</b></label>
              <input id="pace" className={s.range} type="range" min={10} max={100} step={5} disabled={!!busy} value={pace} onChange={(e) => setPace(Number(e.target.value))} />
              <small>{account.signedIn ? `${account.balance.toLocaleString()} emails left, about ${days} ${days === 1 ? "day" : "days"} at this pace. Each introduction or follow-up uses one.` : "Sign in to keep track of your emails."}</small>
            </div>
            <div className={s.control}>
              <label>Autopilot<span className={s.toggle}><input type="checkbox" aria-label="Autopilot" disabled={!!busy} checked={autopilot} onChange={(e) => setAutopilot(e.target.checked)} /><span aria-hidden="true" /></span></label>
              <small>{autopilot ? "Finds, writes, sends, follows up. Pause any time." : "Finds people, then waits for your OK."}</small>
            </div>
            {book === "raise" && <small className={s.legal}>First emails never mention round terms. Raising under Rule 506(b)? Check with your lawyer before writing to investors you don&apos;t know.</small>}
            {error && <Notice tone="warn" icon="alert">{error.text}{error.upgrade && <> <Link href="/app/billing#emails" className="link">See plans</Link></>}</Notice>}
            {account.signedIn && account.balance <= 0 && <Notice tone="warn" icon="billing" action={<Link href="/app/billing#emails" className="btn btn-signal btn-xs">Add emails</Link>}>You&apos;re out of emails on the {PLANS[account.plan].name} plan.</Notice>}
            <button type="button" className={s.execute} onClick={launch} disabled={plan.company === "Your company" || !plan.total || busy === "launch" || (account.signedIn && account.balance <= 0)}>
              {busy === "launch" ? <><Icon name="loader" size="sm" className="spin" />Sending…</> : "Approve and send for setup"}
            </button>
            <p role="status">{busy === "launch" ? "Sending your campaign to our team." : autopilot ? `Approving sends it to our team. We set it up ${SETUP_PROMISE}, then it runs at up to ${pace} emails a day. Extra emails cost $${PRICE_PER_EMAIL.toFixed(2)} each.` : `We set it up ${SETUP_PROMISE} and check the people with you before any email goes out.`}</p>
          </aside>
        </div>
      </div>
    );
  }

  return (
    <Sheet title="New campaign" sub="Choose who to reach, then add your website or describe your offer."
      actions={<>
        <WatchButton className="btn btn-ghost btn-sm"><Icon name="play" size="sm" />Tutorial · {WALKTHROUGH.length}</WatchButton>
        {usingProject && <Link className="btn btn-ghost btn-sm" href="/app/new?project=new" onClick={startFresh}><Icon name="plus" size="sm" />New project</Link>}
      </>}>
      {unfinished && <Notice icon="draft" onClose={() => { setUnfinished(null); clearDraft(); }} action={<button type="button" className="btn btn-signal btn-xs" onClick={() => {
        setIntent(unfinished.goal as OutreachGoal); setDraft(unfinished); setUnfinished(null); setStep("review"); window.scrollTo(0, 0);
      }}>Continue</button>}>You have an unfinished brief for <b>{unfinished.company || unfinished.website || "your company"}</b>.</Notice>}
      <form className={s.stage} onSubmit={build}>
        <CampaignPath managed={!account.ready.sending} />
        <fieldset className={s.audience} disabled={!!busy || reading}>
          <legend>Who do you want to reach?</legend>
          <GoalPicker compact value={intent} onChange={chooseGoal} />
        </fieldset>
        <div className={s.grid}>
        <div className={s.entry}>
        <fieldset className={s.fields} disabled={!!busy || reading}>
        <div className={s.composer} data-busy={busy === "plan" || undefined}>
          <label htmlFor="campaign-website" className={s.domainLabel}>{usingProject ? `${usingProject.name} website` : "Your website"}</label>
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
          {b2b && <div className={s.filters}>
            <label>Target companies
              <input value={companies} maxLength={220} onChange={e => setCompanies(e.target.value)} placeholder="Logistics firms with 50–200 staff" />
            </label>
            <label>Buyer job titles
              <input value={roles} maxLength={324} onChange={e => setRoles(e.target.value)} placeholder="CFO, VP of Finance" aria-invalid={invalidRoles} />
            </label>
            <small role="status">{invalidRoles ? "Enter up to four titles, each 80 characters or fewer." : "Commas between titles. Leave it blank and we’ll suggest some."}</small>
          </div>}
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
            <button className={s.go} disabled={!!busy || reading || !ready} title={brief.length > 1200 ? "Shorten your brief or deck text" : willScan ? "Scan website" : ready ? byTeam ? "Review your brief" : "Build the plan" : "Add your website, a deck or a sentence first"}>
              {busy === "plan" ? <Icon name="loader" size="sm" className="spin" /> : <Icon name="arrow-right" size="sm" />}
              <span>{busy === "plan" ? "Building…" : willScan || (!website && !details && !deckName && book === "customers") ? "Scan website" : byTeam ? "Review your brief" : "Build plan"}</span>
            </button>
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
            ? <span><Icon name="shield" size="xs" />You approve before sending.</span>
            : <span><Icon name="shield" size="xs" />You check the brief next. Then we set it up {SETUP_PROMISE}.</span>}
        </div>

        {intent === "customers" && <details className={s.more}>
          <summary>Customer brief templates <Icon name="chevron-down" size="sm" /></summary>
          <p className={s.templateNote}>Picking one replaces your description and market.</p>
          <div className={s.goals}>{audiences.slice(0, 4).map(a => templateButton(a))}
            <button type="button" className={s.goal} onClick={() => {
              setIntent("customers");
              setDetails(true);
              if (audiences.some(a => a.brief === description)) setDescription("");
              requestAnimationFrame(() => text.current?.focus());
            }}><Icon name="pen" size="lg" /><span>Custom brief</span></button>
          </div>
          <div className={s.goals}>{audiences.slice(4).map(a => templateButton(a))}</div>
        </details>}
        </fieldset>

        {busy === "plan" && <p role="status" className={s.pending}><Icon name="loader" size="sm" className="spin" />Finding people and drafting the email…</p>}

        {error && <p className={s.error} role="alert"><Icon name="alert" size="sm" />{error.text}{error.upgrade && <> <Link href="/app/billing#emails" className="link">See plans</Link></>}</p>}

        </div>
        <CampaignOutline site={dom} invalid={badSite} audience={audience || goals[intent].label} market={marketLabel}
          sender={sender} brief={brief} ready={ready} managed={!account.ready.sending} scanning={willScan} />
        </div>
      </form>
    </Sheet>
  );
}

export default function NewCampaignPage() {
  return <Suspense fallback={null}><NewCampaign /></Suspense>;
}
