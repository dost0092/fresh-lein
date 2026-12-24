"use client";

import { workspaceFetch } from "@/lib/sampleClient";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, Suspense, useEffect, useRef, useState } from "react";
import { CLOSED_MESSAGE, isClosedDomain } from "@/lib/closedDomains";
import { goalIds, goals, playbookFor, type OutreachGoal } from "@/lib/outreach";
import { Icon } from "@/components/Icon";
import { WALKTHROUGH, WatchButton } from "@/components/Walkthrough";
import type { IconName } from "@/components/icons";
import { refreshAccount, useAccount } from "@/components/app/useAccount";
import { refreshJourney } from "@/components/app/useJourney";
import { useProfile } from "@/components/app/useProfile";
import { Notice, Panel, Section, Sheet, sheet } from "@/components/app/Sheet";
import { productDomain } from "@/lib/productDomain";
import { Flag, Person as PersonMark } from "@/components/ui/Identity";
import { downloadFile } from "@/components/app/ui";
import { ComposeSteps, SendPanel, StampPicker } from "@/components/app/Compose";
import { BLANK_POST, Envelope, GOAL_POST } from "@/components/post/Post";
import c from "@/components/app/compose.module.css";
import { BriefReview } from "@/components/app/BriefReview";
import { clearDraft, loadDraft, saveDraft, type BriefDraft } from "@/lib/briefDraft";
import { splitBrief, markets as MARKETS, defaultMarket, suggestBrief, takeBrief } from "@/lib/brief";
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

const QUESTION: Record<OutreachGoal, string> = {
  customers: "What do you sell?", b2b: "What do you sell?", raise: "What are you raising for?", partners: "What do you do?", re_buyers: "What’s for sale?", re_partners: "What would they be selling?",
};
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
      <div>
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
  // One question on screen at a time: who, then what.
  const [ask, setAsk] = useState<"who" | "what">("who");
  const [intent, setIntent] = useState<OutreachGoal>("customers");
  const book = playbookFor(intent);
  const b2b = intent === "b2b";
  const [picked, setPicked] = useState(false);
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
    if (explicit || request || site || asked) setAsk("what");
    setDetails(Boolean(copy) || initialGoal !== "customers");
    setSender(source?.senderName || profile.name || account.name);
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
    setAsk("who"); setError(null); setNewProject(true); setPlan(null);
    setSender(profile.name || account.name);
  }

  // The box grows with what you write.
  useEffect(() => { const t = text.current; if (t) { t.style.height = "auto"; t.style.height = `${Math.min(260, t.scrollHeight)}px`; } }, [description, step, details]);

  const [companyName, setCompanyName] = useState("");
  const usingProject = !newProject && project?.id === origin ? project : null;
  const templateButton = (a: (typeof audiences)[number]) => (
    <button key={a.slug} type="button" aria-pressed={description === a.brief} className={s.goal} onClick={() => {
      setDetails(true); setDescription(a.brief); setMarket(a.market);
      marketChosen.current = true;
      requestAnimationFrame(() => text.current?.focus());
    }}>{a.name}</button>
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
    setError(null);
  }
  const dom = productDomain(website);
  const closed = isClosedDomain(dom);
  const badSite = Boolean(website.trim() && !dom) || closed;
  const ready = !invalidRoles && !badSite && (Boolean(dom) || brief.length >= 12) && brief.length <= 1200;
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

  // Called, not mounted: the page keeps its place instead of fading in twice.
  if (!loaded) return Waiting();
  function editBrief(to: 0 | 1 = 1) {
    setStep("brief"); setAsk(to ? "what" : "who");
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
      <Sheet title="New campaign" actions={<button type="button" className="btn btn-ghost btn-sm" onClick={() => exportPlan(plan)}><Icon name="export" size="sm" />Download plan</button>}>
        <ComposeSteps at={2} disabled={!!busy} onGo={editBrief} />
        <div className={c.review}>
          <div className={c.main}>
          <div className={c.ask}><h2>{plan.total ? `${plan.total.toLocaleString("en-US")} people to write to.` : "Nobody matches yet."}</h2>
            <p>{plan.total ? "Here are a few of them, and what they’ll get from you." : "Go back a step and try another country, or say who buys from you."}</p></div>
          {plan.company === "Your company" && <Notice tone="warn">Go back and add your company name first.</Notice>}
          <Section id="contacts" title="Some of them" note={marketLabel}>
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

          <Section id="emails" title="Your emails" note={`signed by ${sender.split(" ")[0] || "you"}`}>
            <EmailPreview book={book} plan={plan} sender={sender} market={market} stage={stage} />
          </Section>
          </div>
          <SendPanel goal={intent} to={plan.proposal.audienceSummary || goals[intent].label} where={marketLabel} from={sender} company={plan.company}
            pace={pace} onPace={setPace} autopilot={autopilot} onAutopilot={setAutopilot} balance={account.balance} signedIn={account.signedIn}
            busy={busy === "launch"} disabled={plan.company === "Your company" || !plan.total} error={error} onSend={launch}
            note={book === "raise" && <small>First emails never mention round terms. Raising under Rule 506(b)? Check with your lawyer before writing to investors you don’t know.</small>} />
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet title="New campaign" actions={<>
      <WatchButton className="btn btn-ghost btn-sm"><Icon name="play" size="sm" />Tutorial · {WALKTHROUGH.length}</WatchButton>
      {usingProject && <Link className="btn btn-ghost btn-sm" href="/app/new?project=new" onClick={startFresh}><Icon name="plus" size="sm" />New project</Link>}
    </>}>
      {unfinished && <Notice icon="draft" onClose={() => { setUnfinished(null); clearDraft(); }} action={<button type="button" className="btn btn-signal btn-xs" onClick={() => {
        setIntent(unfinished.goal as OutreachGoal); setDraft(unfinished); setUnfinished(null); setStep("review"); window.scrollTo({ top: 0 });
      }}>Continue</button>}>You have an unfinished campaign for <b>{unfinished.company || unfinished.website || "your company"}</b>.</Notice>}
      <ComposeSteps at={ask === "who" ? 0 : 1} disabled={!!busy || reading} onGo={() => { setAsk("who"); setError(null); }} />
      <div className={c.desk} data-step={ask}>
        {ask === "who" ? <section className={c.ask} key="who">
          <h2>Who should hear from you?</h2>
          <StampPicker value={picked ? intent : null} onPick={(goal) => { setPicked(true); chooseGoal(goal); setAsk("what"); window.scrollTo({ top: 0 }); }} />
        </section> : <form className={c.ask} key="what" onSubmit={build}>
          <h2>{QUESTION[intent]}</h2>
          <p>{intent === "customers" ? "Give us your website. We read it and tell you who’s likely to buy." : "Your website, a sentence, or both. Plain words are fine."}</p>
          <fieldset className={c.fields} disabled={!!busy || reading}>
            <div className={c.field}>
              <label htmlFor="campaign-website">{usingProject ? `${usingProject.name} website` : "Your website"}</label>
              <div className={c.site}>
                <input id="campaign-website" className="input" value={website} onChange={(e) => {
                  const next = e.target.value;
                  if (usingProject && productDomain(next) !== productDomain(usingProject.website ?? "")) {
                    const custom = description !== (usingProject.summary || usingProject.offer || "");
                    setNewProject(true);
                    createdProject.current = "";
                    setOrigin("");
                    if (!custom) setDescription("");
                    setSender(profile.name || account.name);
                  }
                  clearScan(next);
                  setWebsite(next);
                  setError(null);
                }} placeholder="yourcompany.com" spellCheck={false} autoCapitalize="none" autoComplete="url" inputMode="url" aria-invalid={badSite || undefined} aria-describedby={badSite ? "domain-error" : undefined} />
                {website && <button type="button" aria-label="Remove website" onClick={() => {
                  if (usingProject?.website) { startFresh(); setAsk("what"); }
                  else { clearScan(""); setWebsite(""); }
                }}><Icon name="x" size="sm" /></button>}
              </div>
              {badSite && <small id="domain-error" role="status" data-bad>{closed ? CLOSED_MESSAGE : "Enter an address like example.com, or leave this empty and describe your offer."}</small>}
            </div>

            {details && <div className={c.field}>
              <label htmlFor="campaign-brief">In your own words</label>
              <textarea id="campaign-brief" ref={text} className="textarea" rows={3} value={description} onChange={(e) => { setDescription(e.target.value); setError(null); }}
                onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); void build(); } }} placeholder={goal.hint} maxLength={1200} />
              {brief.length > 1050 && <small role="status" data-bad={brief.length > 1200 || undefined}>{brief.length > 1200 ? `Shorten this by ${brief.length - 1200} characters.` : `${brief.length} of 1,200 characters`}</small>}
            </div>}
            {deckName && <div className={c.field}>
              <span className={s.fileChip}>
                <span className={s.fileIcon}><Icon name={reading ? "loader" : "file"} size="sm" className={reading ? "spin" : undefined} /></span>
                <span><b>{deckName}</b><small>{reading ? "Reading it…" : "Read. Check what we took from it below."}</small></span>
                {!reading && <button type="button" onClick={() => { setDeckName(""); setDeckText(""); }} aria-label="Remove file"><Icon name="x" size="xs" /></button>}
              </span>
              {!reading && <textarea className="textarea" aria-label="What we took from your file" rows={3} value={deckText} onChange={(e) => setDeckText(e.target.value)} />}
            </div>}
            <div className={c.others}>
              {!details && <button type="button" className={c.text} onClick={() => { setDetails(true); requestAnimationFrame(() => text.current?.focus()); }}><Icon name="pen" size="sm" />{website ? "Add a sentence" : "No website? Describe it"}</button>}
              {!deckName && <button type="button" className={c.text} onClick={() => file.current?.click()}><Icon name="upload" size="sm" />Use a deck or brochure</button>}
              <input ref={file} type="file" hidden accept=".pdf,.pptx,.docx,.txt,.md" onChange={(e) => { const f = e.target.files?.[0]; if (f) void readDeck(f); e.target.value = ""; }} />
              {intent === "customers" && details && <details className={c.examples}><summary>Start from an example</summary><div>{audiences.map(templateButton)}</div></details>}
            </div>

            {b2b && <div className={c.field}>
              <div className={c.pair}>
                <div className={c.field}><label htmlFor="b2b-companies">Which companies?</label><input id="b2b-companies" className="input" value={companies} maxLength={220} onChange={e => setCompanies(e.target.value)} placeholder="Logistics firms, 50–200 staff" /></div>
                <div className={c.field}><label htmlFor="b2b-roles">Which job titles?</label><input id="b2b-roles" className="input" value={roles} maxLength={324} onChange={e => setRoles(e.target.value)} placeholder="CFO, VP of Finance" aria-invalid={invalidRoles || undefined} aria-describedby="b2b-help" /></div>
              </div>
              <small id="b2b-help" role="status" data-bad={invalidRoles || undefined}>{invalidRoles ? "Up to four titles, 80 characters each." : "Put a comma between titles, or leave it empty and we’ll suggest some."}</small>
            </div>}

            <div className={c.pair}>
              <div className={c.field}><span className={c.label}>Where are they?</span>
                <Picker label="Where are they?" value={market} onChange={(value) => { marketChosen.current = true;
                  if (value !== market && audiences.some(a => a.brief === description)) setDescription(description.replace(/ in (?:the United States|the UK|Dubai)\./, "."));
                  setMarket(value); }} icon={<Flag market={market} size={16} />}
                  options={MARKETS.map((m) => ({ id: m.id, label: m.label, icon: <Flag market={m.id} size={15} /> }))} />
              </div>
              {book === "raise" && <div className={c.field}><span className={c.label}>Which round?</span>
                <Picker label="Which round?" value={stage} onChange={setStage} options={STAGES.map((x) => ({ id: x, label: x }))} /></div>}
              <div className={c.field}><label htmlFor="campaign-sender">Who signs it?</label>
                <input id="campaign-sender" className="input" value={sender} maxLength={80} autoComplete="name" onChange={(e) => setSender(e.target.value)} placeholder="Your name" /></div>
              {details && !usingProject && <div className={c.field}><label htmlFor="campaign-company">Company name</label>
                <input id="campaign-company" className="input" value={companyName} maxLength={80} autoComplete="organization" placeholder={dom ? "We take it from the website" : "Acme"} onChange={(e) => setCompanyName(e.target.value)} /></div>}
            </div>

            {error && <p className={c.error} role="alert"><Icon name="alert" size="sm" /><span>{error.text}{error.upgrade && <> <Link href="/app/billing#emails" className="link">See plans</Link></>}</span></p>}
            <div className={c.next}>
              <button type="submit" className="btn btn-lg btn-primary" disabled={!!busy || reading || !ready} aria-busy={busy === "plan"}>
                {busy === "plan" ? <><Icon name="loader" size="sm" className="spin" />Finding people…</> : willScan || (!website && !details && !deckName && book === "customers") ? "Read my website" : byTeam ? "Write the email" : "Find people"}
              </button>
              <p role="status">{busy === "plan" ? "Looking for matches and writing your first email." : ready ? "You read everything before it goes out." : "Add a website or a sentence to go on."}</p>
            </div>
          </fieldset>
        </form>}
        <aside aria-label="Your envelope so far">
          <Envelope look={picked || ask === "what" ? GOAL_POST[intent] : BLANK_POST} to={picked || ask === "what" ? audience || goals[intent].label : undefined} where={ask === "what" ? marketLabel : undefined} from={sender} company={usingProject?.name || companyName || dom} />
        </aside>
      </div>
    </Sheet>
  );
}

/** The shape of the first question, so nothing jumps when the account arrives. */
function Waiting() {
  return (
    <Sheet title="New campaign" actions={<span className="btn btn-ghost btn-sm" style={{ visibility: "hidden" }}>Tutorial</span>}>
      <ComposeSteps at={0} />
      <div className={c.desk} data-step="who" inert aria-busy="true">
        <div className={c.ask}><h2>Who should hear from you?</h2><StampPicker value={null} onPick={() => {}} /></div>
        <aside><Envelope look={BLANK_POST} /></aside>
      </div>
    </Sheet>
  );
}

export default function NewCampaignPage() {
  return <Suspense fallback={<Waiting />}><NewCampaign /></Suspense>;
}
