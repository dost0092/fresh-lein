import Link from "next/link";
import {
  ArrowUpRight, FileSpreadsheet, FileText, Gauge, Hand, Inbox, MailCheck, PlugZap, Repeat2, Search, ShieldCheck, SquareTerminal, Wallet,
} from "lucide-react";
import { ArrowIcon } from "@/components/ArrowIcon";
import { PromptMarquee } from "@/components/marketing/PromptMarquee";
import { FlightCanvas } from "@/components/marketing/FlightCanvas";
import { FreeCells } from "@/components/marketing/FreeCells";
import { HeroAsk } from "@/components/marketing/HeroAsk";
import { PricingDial } from "@/components/marketing/PricingDial";
import { Faq } from "@/components/marketing/Faq";
import { examplePrompts, integrations, solutions } from "@/lib/site";
import s from "@/components/marketing/marketing.module.css";

const path = [
  { n: "1", title: "Say who", body: "Investors, buyers, customers, partners. One sentence is enough." },
  { n: "2", title: "It plans", body: "Researches your market, finds the people, writes the emails." },
  { n: "3", title: "You approve", body: "See the list, the message, the volume and the budget. One click." },
  { n: "4", title: "Replies land", body: "It sends, follows up and brings you the ones who said yes." },
];

export default function Home() {
  return (
    <>
      {/* ─── Hero ─── */}
      <section className={s.hero}>
        <div className={`${s.heroDots} dots dots-fade`} />
        <div className={`${s.heroGlow} signal-glow`} />
        <div className={`container ${s.heroGrid}`}>
          <div className={s.heroCopy}>
            <Link href="/solutions/fundraising" className="pill fade-up">
              <span className="dot dot-live" /> Free: 100 people found, 5 emailed <ArrowIcon />
            </Link>
            <h1 className={`${s.heroTitle} fade-up`} style={{ animationDelay: "60ms" }}>
              Say <em>who.</em><br />We handle<br />the rest.
            </h1>
            <p className="lead fade-up" style={{ maxWidth: 520, animationDelay: "120ms" }}>
              FreshLien is an outreach agent for founders, dealmakers and sellers. It finds the right people,
              writes to them, follows up — and hands you the replies.
            </p>
            <div className="fade-up" style={{ width: "100%", animationDelay: "180ms" }}><HeroAsk /></div>
          </div>
          <div className="fade-up" style={{ animationDelay: "240ms" }}><FlightCanvas /></div>
        </div>

        <PromptMarquee prompts={examplePrompts} />
      </section>

      {/* ─── How ─── */}
      <section id="how" className={s.section}>
        <div className="container">
          <div className={s.head} data-reveal>
            <span className="label-mono">The flight path</span>
            <h2 className="h-section">One sentence in.<br /><span className="serif">Conversations out.</span></h2>
          </div>
          <div className={s.path} data-reveal-group>
            {path.map((p) => (
              <div key={p.n} className={s.pathStep}>
                <span className={s.pathNum}>{p.n}</span>
                <h3 className="h-card" style={{ fontSize: 19 }}>{p.title}</h3>
                <p>{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Free ─── */}
      <section className={s.sectionTight}>
        <div className={`container ${s.free}`}>
          <div>
            <span className="label-mono">Start free</span>
            <h2 className="h-section" style={{ marginTop: 16 }}>100 found.<br />5 sent. <span className="serif signal">Free.</span></h2>
            <p className="lead" style={{ marginTop: 20, maxWidth: 480 }}>
              Your first campaign is on us. The agent finds 100 people who fit and emails the best five — for real.
              See genuine replies before you spend anything. The other 95 wait on your list.
            </p>
            <div className={s.bigStat}>
              <div><b>100</b><span>people found</span></div>
              <div><b className="signal">5</b><span>emailed, free</span></div>
              <div><b>95</b><span>ready to unlock</span></div>
            </div>
            <Link href="/signup" className="btn btn-signal btn-lg" style={{ marginTop: 32 }}>Run my free campaign <ArrowIcon size={11} /></Link>
          </div>
          <FreeCells />
        </div>
      </section>

      {/* ─── Use cases ─── */}
      <section className={s.section}>
        <div className="container">
          <div className={s.head} data-reveal>
            <span className="label-mono">Built for</span>
            <h2 className="h-section">Anyone who needs <span className="serif">a yes.</span></h2>
          </div>
          <div className={s.index} data-reveal-group>
            {solutions.map((sol, i) => (
              <Link key={sol.slug} href={`/solutions/${sol.slug}`} className={s.indexRow}>
                <span className={s.indexNum}>0{i + 1}</span>
                <span className={s.indexName}>{sol.name}</span>
                <span className={s.indexShort}>{sol.short}</span>
                <ArrowUpRight className={s.indexArrow} size={22} />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Everything ─── */}
      <section id="everything" className={s.section} style={{ paddingTop: 40 }}>
        <div className="container">
          <div className={s.head} data-reveal>
            <span className="label-mono">Everything in one place</span>
            <h2 className="h-section">No tabs to juggle.<br /><span className="serif">It's all here.</span></h2>
          </div>
          <div className={s.every} data-reveal-group>
            <div className={`${s.tile} ${s.tileWide}`}>
              <div className={s.tileIcon}><SquareTerminal size={16} /></div>
              <h3 className="h-card">An agent, not a form</h3>
              <p>Talk to it like a colleague. It asks what it needs, researches the web, checks the people exist and hands you a plan you can approve in one click.</p>
              <div className={s.code}>
                <i>you   </i>Find cash buyers for a duplex in Atlanta{"\n"}
                <b>agent </b>Researching Atlanta investors · 12 sources{"\n"}
                <b>agent </b>Found 180 active buyers · picked the best 5{"\n"}
                <b>agent </b>Plan ready — approve to send today
              </div>
            </div>
            <div className={s.tile}>
              <div className={s.tileIcon}><Gauge size={16} /></div>
              <h3 className="h-card">Any volume you want</h3>
              <p>Dial each campaign from 5 emails to 10,000. Pay for what you use.</p>
            </div>
            <div className={s.tile}>
              <div className={s.tileIcon}><Search size={16} /></div>
              <h3 className="h-card">Real people, verified</h3>
              <p>Millions of professional contacts. Emails checked before anything is sent.</p>
            </div>
            <div className={s.tile}>
              <div className={s.tileIcon}><Repeat2 size={16} /></div>
              <h3 className="h-card">Follow-ups that think</h3>
              <p>Each follow-up brings a new angle instead of “just bumping this”.</p>
            </div>
            <div className={s.tile}>
              <div className={s.tileIcon}><Inbox size={16} /></div>
              <h3 className="h-card">One inbox, drafts ready</h3>
              <p>Every reply, sorted by intent. The agent writes your answer; you press send.</p>
            </div>
            <div className={`${s.tile} ${s.tileHalf}`}>
              <div className={s.tileIcon}><FileText size={16} /></div>
              <h3 className="h-card">Exports for every format</h3>
              <p>Hand a report to your board or client, or take your list anywhere.</p>
              <div className={s.fileRow}>
                <span className={s.file}><FileText size={14} /> Campaign report <em>PDF</em></span>
                <span className={s.file}><FileSpreadsheet size={14} /> Hot leads <em>CSV</em></span>
                <span className={s.file}><FileSpreadsheet size={14} /> Replies <em>SHEET</em></span>
              </div>
            </div>
            <div id="integrations" className={`${s.tile} ${s.tileHalf}`}>
              <div className={s.tileIcon}><PlugZap size={16} /></div>
              <h3 className="h-card">MCP & integrations</h3>
              <p>Ask Claude or Cursor “how are my campaigns?” — FreshLien answers. CRMs and Slack next.</p>
              <div className={s.code}>{`{ "mcpServers": { "freshlien": {
    "url": "https://freshlien.com/mcp" } } }`}</div>
              <div className={s.chips}>
                {integrations.slice(0, 8).map((i) => <span key={i.name}>{i.name}</span>)}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Control ─── */}
      <section className={s.sectionTight}>
        <div className="container">
          <div className={s.head} data-reveal>
            <span className="label-mono">You fly it</span>
            <h2 className="h-section">Autopilot. <span className="serif">Your hand on the switch.</span></h2>
          </div>
          <div className={s.control} data-reveal-group>
            <div className={s.controlItem}><Hand size={20} /><h3 className="h-card">Nothing sends without you</h3><p>The agent plans freely. Launching is always your click.</p></div>
            <div className={s.controlItem}><Wallet size={20} /><h3 className="h-card">Hard budget caps</h3><p>Daily limits per campaign the agent cannot exceed. Pause any time.</p></div>
            <div className={s.controlItem}><ShieldCheck size={20} /><h3 className="h-card">Clean sending</h3><p>Real sender, one-click opt-out, unsubscribes honoured everywhere.</p></div>
          </div>
        </div>
      </section>

      {/* ─── Pricing ─── */}
      <section id="pricing" className={s.section}>
        <div className="container">
          <div className={`${s.head} ${s.headCenter}`} data-reveal>
            <span className="label-mono">Pricing</span>
            <h2 className="h-section">Turn the dial. <span className="serif">See the price.</span></h2>
          </div>
          <PricingDial />
        </div>
      </section>

      {/* ─── FAQ ─── */}
      <section className={s.sectionTight}>
        <div className="container"><Faq /></div>
      </section>

      {/* ─── CTA ─── */}
      <section className="container" style={{ marginTop: 40 }}>
        <div className={`${s.cta} grain`} data-reveal>
          <div className={`${s.ctaGlow} signal-glow`} />
          <div className="dots dots-fade" style={{ position: "absolute", inset: 0, zIndex: 0 }} />
          <span className="label-mono" style={{ position: "relative" }}><MailCheck size={12} style={{ display: "inline", verticalAlign: -1 }} /> Your first 5 emails are free</span>
          <h2 className={s.ctaTitle} style={{ position: "relative" }}>Who do you<br />need to <em>reach?</em></h2>
          <Link href="/signup" className="btn btn-signal btn-lg" style={{ position: "relative" }}>Start free <ArrowIcon size={11} /></Link>
        </div>
      </section>
    </>
  );
}
