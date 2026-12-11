"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, Suspense, useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import { refreshAccount, useAccount } from "@/components/app/useAccount";
import { useProfile } from "@/components/app/useProfile";
import { CompanyLogo, Flag, Person as PersonMark, domainOf } from "@/components/ui/Identity";
import { PLANS } from "@/lib/plans";
import type { Person, Proposal } from "@/lib/types";
import { FIELD_LABEL, sequence, tokens } from "@/lib/messages";
import s from "@/components/app/new.module.css";

type Playbook = "raise" | "re_buyers" | "re_partners" | "customers" | "partners";
type Plan = { company: string; oneLiner: string; sector: string; proposal: Proposal; people: Person[]; total: number };

const BOOKS: { id: Playbook; icon: IconName; title: string; sub: string; vertical: string; goal: string }[] = [
  { id: "raise", icon: "raise", title: "Raise money", sub: "Angels, seed funds and VCs who back companies like yours.", vertical: "fundraising", goal: "investors" },
  { id: "re_buyers", icon: "company", title: "Sell property", sub: "Family offices, wealth managers and investors who buy.", vertical: "real_estate", goal: "buyers" },
  { id: "re_partners", icon: "partners", title: "Find property partners", sub: "Brokerages abroad whose clients buy where you build.", vertical: "real_estate", goal: "partners" },
  { id: "customers", icon: "target", title: "Find customers", sub: "Decision makers at companies that need what you sell.", vertical: "sales", goal: "customers" },
  { id: "partners", icon: "integrations", title: "Find partners", sub: "Companies that serve the same customers as you.", vertical: "partners", goal: "partners" },
];

const MARKETS: { id: string; label: string }[] = [
  { id: "US", label: "United States" },
  { id: "gcc", label: "Gulf (GCC)" },
  { id: "AE", label: "UAE" },
  { id: "SA", label: "Saudi Arabia" },
  { id: "GB", label: "United Kingdom" },
  { id: "IN", label: "India" },
  { id: "europe", label: "Europe" },
  { id: "worldwide", label: "Worldwide" },
];
const DEFAULT_MARKET: Record<Playbook, string> = { raise: "US", re_buyers: "gcc", re_partners: "IN", customers: "US", partners: "US" };
const STAGES = ["Pre-seed", "Seed", "Series A"];

/** The three emails, with the parts filled per person highlighted. */
function EmailPreview({ book, plan, sender, market }: { book: Playbook; plan: Plan; sender: string; market: string }) {
  const [n, setN] = useState(0);
  const seq = sequence(book, { company: plan.company, oneLiner: plan.oneLiner, sector: plan.sector, sender, market: MARKETS.find((m) => m.id === market)?.label ?? "" });
  if (plan.proposal.sampleFirstEmail) seq[0] = { ...seq[0], ...plan.proposal.sampleFirstEmail };
  const e = seq[n];
  return (
    <div className={`card ${s.panel}`}>
      <div className={s.mailHead}>
        <h3>The emails</h3>
        <div className={s.mailTabs} role="tablist">
          {seq.map((x, i) => <button key={i} role="tab" aria-selected={n === i} onClick={() => setN(i)}>{i === 0 ? "First" : `Day ${x.day}`}</button>)}
        </div>
      </div>
      <div className={s.mail}>
        <p className={s.mailSubject}><span>Subject</span>{e.subject.replace("{first}", "Maya").replace("{their_company}", "their company")}</p>
        <p className={s.mailBody}>
          {tokens(e.body).map((x, i) => x.kind === "text" ? <Fragment key={i}>{x.t}</Fragment>
            : x.kind === "field" ? <mark key={i} className={s.field} title="Filled in for each person">{FIELD_LABEL[x.t] ?? x.t.slice(1, -1)}</mark>
            : <mark key={i} className={s.note} title="The agent fills this from your website and notes">{x.t.slice(1, -1)}</mark>)}
        </p>
      </div>
      <p className={s.legend}><mark className={s.field}>blue</mark> filled in for each person · <mark className={s.note}>orange</mark> taken from your website and notes</p>
      <div className={s.rules}>
        <p><Icon name="pen" size="sm" />Every email is rewritten for one person from their role, company and what they&apos;ve backed or bought.</p>
        <p><Icon name="check" size="sm" />Plain text, under 90 words, no links in the first email, signed by {sender.split(" ")[0] || "you"}.</p>
        <p><Icon name="block" size="sm" />Anyone who replies or opts out gets nothing more.</p>
      </div>
    </div>
  );
}

function NewCampaign() {
  const router = useRouter();
  const { account, loaded, project, pickProject } = useAccount();
  const { profile } = useProfile();
  const [step, setStep] = useState<"goal" | "about" | "plan">("goal");
  const [book, setBook] = useState<Playbook>("raise");
  const [newProject, setNewProject] = useState(false);
  const [website, setWebsite] = useState("");
  const [describe, setDescribe] = useState(false);
  const [description, setDescription] = useState("");
  const [market, setMarket] = useState("US");
  const [stage, setStage] = useState("Seed");
  const [sender, setSender] = useState("");
  const [plan, setPlan] = useState<Plan | null>(null);
  const [pace, setPace] = useState(30);
  const [autopilot, setAutopilot] = useState(true);
  const [busy, setBusy] = useState<"" | "plan" | "launch">("");
  const [error, setError] = useState<{ text: string; upgrade?: boolean } | null>(null);

  // Start from the current project unless the user asked for a new one.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setNewProject(q.get("project") === "new");
  }, []);
  useEffect(() => {
    if (newProject || !project) return;
    setWebsite((w) => w || project.website);
    setDescription((d) => d || project.summary || project.offer);
    const b = BOOKS.find((x) => x.vertical === project.vertical && x.goal === project.goal);
    if (b) setBook(b.id);
  }, [project, newProject]);
  useEffect(() => { setSender((v) => v || profile.name || account.name); }, [profile.name, account.name]);
  useEffect(() => { setMarket(DEFAULT_MARKET[book]); }, [book]);

  const usingProject = !newProject && project;
  const days = plan ? Math.max(1, Math.ceil(account.balance / Math.max(1, pace))) : 0;

  async function build(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    if (!website.trim() && description.trim().length < 12) { setError({ text: "Add your website, or describe what you offer in a sentence." }); return; }
    setBusy("plan");
    try {
      const r = await fetch("/api/plan", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playbook: book, website: describe ? "" : website, description, market, stage: book === "raise" ? stage : "" }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Couldn't build the plan.");
      setPlan(j as Plan);
      setStep("plan");
    } catch (err) {
      setError({ text: (err as Error).message });
    } finally {
      setBusy("");
    }
  }

  async function launch() {
    if (!plan) return;
    setError(null);
    setBusy("launch");
    try {
      let projectId = usingProject ? project!.id : "";
      const meta = BOOKS.find((b) => b.id === book)!;
      if (!projectId && account.signedIn) {
        const r = await fetch("/api/projects", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: plan.company, website: describe ? "" : website, summary: plan.oneLiner || description, offer: plan.proposal.offer, goal: meta.goal, vertical: meta.vertical, senderName: sender }),
        });
        const j = await r.json();
        if (!r.ok) { setError({ text: j.error ?? "Couldn't save the project.", upgrade: j.upgrade }); return; }
        projectId = j.project.id;
        pickProject(projectId);
      }
      const r = await fetch("/api/campaigns", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proposal: plan.proposal, approved: true, projectId: projectId || undefined, autopilot, pace }),
      });
      const j = await r.json();
      if (!r.ok) { setError({ text: j.error ?? "Couldn't start the campaign.", upgrade: j.upgrade }); return; }
      refreshAccount();
      router.push("/app?launched=1");
    } catch (err) {
      setError({ text: (err as Error).message });
    } finally {
      setBusy("");
    }
  }

  if (!loaded) return <div className={s.wrap}><div className="skel" style={{ height: 320, borderRadius: 14 }} /></div>;

  const steps = ["Goal", "Your company", "Plan"];
  const at = step === "goal" ? 0 : step === "about" ? 1 : 2;

  return (
    <div className={s.wrap}>
      <ol className={s.steps} aria-label="Progress">
        {steps.map((label, i) => (
          <li key={label} data-state={i < at ? "done" : i === at ? "now" : "next"}>
            <span>{i < at ? <Icon name="check" size="xs" /> : i + 1}</span>{label}
          </li>
        ))}
      </ol>

      <div className={s.layout}>
      <div className={s.mainCol}>
      {!account.ready.sending && (
        <div className={s.notice} role="note"><Icon name="info" size="sm" />Sending isn&apos;t connected on this server yet, so plans can&apos;t be built. Add the sending key in your environment.</div>
      )}

      {step === "goal" && (
        <section className="fade-up">
          <p className="eyebrow-brand">New campaign</p>
          <h1 className={s.title}>Who do you need to <em>reach?</em></h1>
          <p className={s.sub}>Pick one. You give us your website, we find the people, write to each one and bring you the replies.</p>
          <div className={s.books}>
            {BOOKS.map((b) => (
              <button key={b.id} className={s.book} data-on={book === b.id || undefined} onClick={() => setBook(b.id)} aria-pressed={book === b.id}>
                <span className={s.bookIcon}><Icon name={b.icon} size="md" /></span>
                <b>{b.title}</b>
                <span>{b.sub}</span>
              </button>
            ))}
          </div>
          <div className={s.actions}>
            <span className={s.hint}>{usingProject ? <>For <b>{project!.name}</b> · <Link href="/app/new?project=new" onClick={() => setNewProject(true)}>new project instead</Link></> : "A new project for this company"}</span>
            <button className="btn btn-signal btn-lg" onClick={() => setStep("about")}>Continue <Icon name="arrow-right" size="sm" /></button>
          </div>
        </section>
      )}

      {step === "about" && (
        <form className="fade-up" onSubmit={build}>
          <p className="eyebrow-brand">{BOOKS.find((b) => b.id === book)!.title}</p>
          <h1 className={s.title}>Tell us about <em>you.</em></h1>
          <p className={s.sub}>Your website is enough. We read it to understand what you do and who should hear about it.</p>
          <div className={s.form}>
            {!describe ? (
              <label className="field">
                <span className="label">Your website</span>
                <div className="input-wrap"><Icon name="company" size="sm" /><input className="input" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="yourcompany.com" autoFocus inputMode="url" /></div>
                <button type="button" className={s.link} onClick={() => setDescribe(true)}>No website yet? Describe it instead</button>
              </label>
            ) : (
              <label className="field">
                <span className="label">What you offer, in a sentence or two</span>
                <textarea className="textarea" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} autoFocus
                  placeholder={book.startsWith("re_") ? "Off-plan 1–3 bed apartments in Dubai Hills, from AED 1.4M, 60/40 payment plan, handover 2028." : "We help clinics cut no-shows with SMS reminders. 40 clinics use it today."} />
                <button type="button" className={s.link} onClick={() => setDescribe(false)}>Use my website instead</button>
              </label>
            )}
            {!describe && (
              <label className="field">
                <span className="label">Anything we should know? <span className="muted">(optional)</span></span>
                <input className="input" value={description} onChange={(e) => setDescription(e.target.value)} placeholder={book === "raise" ? "Raising $1.5M seed, $40k MRR, growing 12% a month" : book.startsWith("re_") ? "Project, price range, payment plan, commission" : "Who buys from you today"} />
              </label>
            )}
            <div className="field">
              <span className="label">Where should we look?</span>
              <div className={s.chips}>
                {MARKETS.map((m) => <button type="button" key={m.id} className={s.chip} data-on={market === m.id || undefined} onClick={() => setMarket(m.id)}>{m.label}</button>)}
              </div>
            </div>
            {book === "raise" && (
              <div className="field">
                <span className="label">Round</span>
                <div className={s.chips}>{STAGES.map((x) => <button type="button" key={x} className={s.chip} data-on={stage === x || undefined} onClick={() => setStage(x)}>{x}</button>)}</div>
              </div>
            )}
            <label className="field">
              <span className="label">Emails are signed by</span>
              <input className="input" value={sender} onChange={(e) => setSender(e.target.value)} placeholder="Your name" autoComplete="name" />
              <span className="field-help"><Icon name="info" size="sm" />People answer a person. Use your real name.</span>
            </label>
          </div>
          {error && <p className="field-error" role="alert"><Icon name="alert" size="sm" />{error.text}</p>}
          <div className={s.actions}>
            <button type="button" className="btn btn-ghost btn-lg" onClick={() => setStep("goal")}><Icon name="arrow-left" size="sm" />Back</button>
            <button className="btn btn-signal btn-lg" disabled={busy === "plan" || !account.ready.sending}>
              {busy === "plan" ? <><Icon name="loader" size="sm" className="spin" />Reading and searching…</> : <>Build my campaign <Icon name="arrow-right" size="sm" /></>}
            </button>
          </div>
        </form>
      )}

      {step === "plan" && plan && (
        <section className="fade-up">
          <p className="eyebrow-brand">Your plan</p>
          <h1 className={s.title}><span className="num">{plan.total.toLocaleString()}</span> people <em>fit.</em></h1>
          <p className={s.sub}>{plan.company}{plan.oneLiner ? `: ${plan.oneLiner}` : ""}</p>

          <div className={s.planGrid}>
            <div className={`card ${s.panel}`}>
              <h3>Who we&apos;ll write to</h3>
              <p className={s.audience}>{plan.proposal.audienceSummary}</p>
              <ul className={s.people}>
                {plan.people.slice(0, 6).map((p, i) => (
                  <li key={i}>
                    <PersonMark name={p.name} size={30} />
                    <span><b>{p.name}</b><small>{[p.title, p.company].filter(Boolean).join(" · ")}</small></span>
                    {p.location && <small className={s.where}>{p.location}</small>}
                  </li>
                ))}
                {!plan.people.length && <li className={s.muted}>No sample came back. Try another market or describe your offer.</li>}
              </ul>
            </div>

            <EmailPreview book={book} plan={plan} sender={sender} market={market} />
          </div>

          <div className={`card ${s.launch}`}>
            <div className={s.launchRow}>
              <label className={s.pace}>
                <span>Emails a day</span>
                <input type="range" min={10} max={100} step={5} value={pace} onChange={(e) => setPace(Number(e.target.value))} aria-label="Emails a day" />
                <b className="num">{pace}</b>
              </label>
              <p className={s.cost}>
                {account.signedIn ? <>You have <b className="num">{account.balance.toLocaleString()}</b> emails · about <b className="num">{days}</b> {days === 1 ? "day" : "days"} at this pace</> : <>Sign in to keep track of your emails</>}
              </p>
            </div>
            <label className={s.toggle}>
              <input type="checkbox" checked={autopilot} onChange={(e) => setAutopilot(e.target.checked)} />
              <span className={s.switch} aria-hidden="true" />
              <span><b>Autopilot</b>{autopilot ? "Finds, writes, sends and follows up on its own. Pause any time." : "Stops after finding people so you can approve the list first."}</span>
            </label>
            {book === "raise" && (
              <p className={s.legal}><Icon name="shield" size="sm" />First emails never mention round terms. If you&apos;re raising under Rule 506(b), check with your lawyer before reaching out to investors you don&apos;t know.</p>
            )}
            {error && (
              <p className="field-error" role="alert"><Icon name="alert" size="sm" />{error.text}{error.upgrade && <> <Link href="/app/billing#emails" className="link">See plans</Link></>}</p>
            )}
            <div className={s.actions}>
              <button className="btn btn-ghost btn-lg" onClick={() => setStep("about")}><Icon name="arrow-left" size="sm" />Change</button>
              <button className="btn btn-signal btn-lg" onClick={launch} disabled={busy === "launch" || (account.signedIn && account.balance <= 0)}>
                {busy === "launch" ? <><Icon name="loader" size="sm" className="spin" />Starting…</> : <><Icon name="launch" size="sm" />{autopilot ? "Start autopilot" : "Find people first"}</>}
              </button>
            </div>
            {busy === "launch" && <p className={s.hint} role="status">Setting up your own sending workspace and starting the search. The first launch can take up to two minutes; please keep this tab open.</p>}
            {account.signedIn && account.balance <= 0 && <p className={s.hint}>You&apos;re out of emails. <Link href="/app/billing#emails" className="link">Add emails</Link> to start. {PLANS[account.plan].name} plan.</p>}
          </div>
        </section>
      )}
      </div>
      <aside className={s.summary} aria-label="Campaign summary">
        {(() => {
          const goal = BOOKS.find((b) => b.id === book)!;
          const site = usingProject ? project!.website : website;
          const dom = domainOf(site);
          const company = plan?.company || (usingProject ? project!.name : "") || dom;
          const day = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }); };
          return (
            <>
              <header className={s.sheetHead}>
                <CompanyLogo domain={dom} name={company || "Your company"} size={40} />
                <span className={s.sheetName}><b>{company || "Your company"}</b><small>{dom || "Add your website"}</small></span>
              </header>
              <dl className={s.sheet}>
                <div><dt className="ledger-label">Goal</dt><dd><span className={s.goalMark}><Icon name={goal.icon} size="xs" /></span>{goal.title}</dd></div>
                <div><dt className="ledger-label">Market</dt><dd><Flag market={market} size={18} />{MARKETS.find((m) => m.id === market)?.label}</dd></div>
                {book === "raise" && <div><dt className="ledger-label">Round</dt><dd>{stage}</dd></div>}
                <div><dt className="ledger-label">Signed by</dt><dd>{sender ? <><PersonMark name={sender} photo={account.avatar} size={20} />{sender}</> : <span className={s.unset}>Your name</span>}</dd></div>
              </dl>
              {plan && (
                <div className={s.sheetFigures}>
                  <div><span className="ledger-label">People found</span><b className="figure">{plan.total.toLocaleString()}</b></div>
                  <div><span className="ledger-label">Per day</span><b className="figure">{pace}</b></div>
                </div>
              )}
              <div className={s.sumNext}>
                <p className="ledger-label">What happens next</p>
                <ol>
                  <li><time>{day(0)}</time><span>We find the people and write each first email.</span></li>
                  <li><time>{day(1)}</time><span>Emails go out from warmed inboxes, a few at a time.</span></li>
                  <li><time>{day(3)}</time><span>Replies land in your Inbox, sorted, with answers drafted.</span></li>
                </ol>
              </div>
              <p className={s.sumFoot}><Icon name="shield" size="xs" />Pause or stop any time, in one click.</p>
            </>
          );
        })()}
      </aside>
      </div>
    </div>
  );
}

export default function NewCampaignPage() {
  return <Suspense fallback={null}><NewCampaign /></Suspense>;
}
