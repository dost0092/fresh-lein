import type { Metadata } from "next";
import Link from "next/link";
import { ArrowIcon } from "@/components/ArrowIcon";
import { CornerAction, Icon, IconTile, type IconName } from "@/components/Icon";
import { PromptMarquee } from "@/components/marketing/PromptMarquee";
import { FlightCanvas } from "@/components/marketing/FlightCanvas";
import { FreeCells } from "@/components/marketing/FreeCells";
import { HeroAsk } from "@/components/marketing/HeroAsk";
import { PricingDial } from "@/components/marketing/PricingDial";
import { Faq } from "@/components/marketing/Faq";
import { WorksWith } from "@/components/marketing/WorksWith";
import { AgentMini, ExportsMini, FollowupMini, InboxMini, PeopleMini } from "@/components/marketing/minis/Minis";
import { McpMini, VolumeMini } from "@/components/marketing/minis/Interactive";
import { Brand } from "@/components/ui/Brand";
import { examplePrompts, solutions } from "@/lib/site";
import { pageMeta } from "@/lib/seo";
import s from "@/components/marketing/marketing.module.css";

export const metadata: Metadata = pageMeta({ path: "/" });

const path = [
  { n: "1", title: "Say who", body: "Investors, buyers, customers, partners. One sentence is enough." },
  { n: "2", title: "It plans", body: "Researches your market, finds the people, writes the emails." },
  { n: "3", title: "You approve", body: "See the list, the message, the volume and the budget. One click." },
  { n: "4", title: "Replies land", body: "It sends, follows up and brings you the ones who said yes." },
];

function TileHead({ icon, href, label }: { icon: IconName; href: string; label: string }) {
  return (
    <div className={s.tileHead}>
      <IconTile name={icon} className={s.tileIcon} />
      <CornerAction href={href} label={label} />
    </div>
  );
}

export default function Home() {
  return (
    <>
      {/* ─── Hero ─── */}
      <section className={s.hero}>
        <div className={`${s.heroDots} dots dots-fade`} />
        <div className={`container ${s.heroGrid}`}>
          <div className={s.heroCopy}>
            <Link href="/solutions/fundraising" className="pill fade-up">
              <span className="dot dot-live" /> Free: 100 people found, 5 emailed <ArrowIcon />
            </Link>
            <h1 className={`${s.heroTitle} rise`} style={{ animationDelay: "60ms" }}>
              Say <em>who.</em><br />We handle<br />the rest.
            </h1>
            <p className="lead rise" style={{ maxWidth: 520, animationDelay: "120ms" }}>
              FreshLien is an outreach agent for founders, dealmakers and sellers. It finds the right people,
              writes to them, follows up — and hands you the replies.
            </p>
            <div className="fade-up" style={{ width: "100%", animationDelay: "180ms" }}><HeroAsk /></div>
          </div>
          <div className="fade-up" style={{ animationDelay: "240ms" }}><FlightCanvas /></div>
        </div>

        <PromptMarquee prompts={examplePrompts} />
      </section>

      <WorksWith />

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
      <section className={s.section}>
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
          <div className={s.index}>
            {solutions.map((sol, i) => (
              <Link key={sol.slug} href={`/solutions/${sol.slug}`} className={s.indexRow} data-reveal>
                <span className={s.indexNum}>0{i + 1}</span>
                <span className={s.indexName}>{sol.name}</span>
                <span className={s.indexShort}>{sol.short}</span>
                <CornerAction as="span" className={s.indexArrow} />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Everything ─── */}
      <section id="everything" className={s.section}>
        <div className="container">
          <div className={s.head} data-reveal>
            <span className="label-mono">Everything in one place</span>
            <h2 className="h-section">No tabs to juggle.<br /><span className="serif">It's all here.</span></h2>
          </div>
          <div className={s.every} data-reveal-group>
            <div className={`${s.tile} ${s.tileWide} tile-host`}>
              <TileHead icon="agent" href="/app/agent" label="Open the agent" />
              <h3 className="h-card">An agent, not a form</h3>
              <p>Talk to it like a colleague. It asks what it needs, researches the web, checks the people exist and hands you a plan you can approve in one click.</p>
              <AgentMini />
            </div>
            <div className={`${s.tile} tile-host`}>
              <TileHead icon="volume" href="/pricing" label="See pricing" />
              <h3 className="h-card">Any volume you want</h3>
              <p>Dial each campaign from 5 emails to 10,000. Pay for what you use.</p>
              <VolumeMini />
            </div>
            <div className={`${s.tile} tile-host`}>
              <TileHead icon="people" href="/app/leads" label="See people in the app" />
              <h3 className="h-card">Real people, verified</h3>
              <p>Millions of professional contacts. Emails checked before anything is sent.</p>
              <PeopleMini />
            </div>
            <div className={`${s.tile} tile-host`}>
              <TileHead icon="followup" href="/#how" label="How follow-ups work" />
              <h3 className="h-card">Follow-ups that think</h3>
              <p>Each follow-up brings a new angle instead of “just bumping this”.</p>
              <FollowupMini />
            </div>
            <div className={`${s.tile} tile-host`}>
              <TileHead icon="inbox" href="/app/inbox" label="Open the inbox" />
              <h3 className="h-card">One inbox, drafts ready</h3>
              <p>Every reply, sorted by intent. The agent writes your answer; you press send.</p>
              <InboxMini />
            </div>
            <div className={`${s.tile} ${s.tileHalf} tile-host`}>
              <TileHead icon="export" href="/app/report" label="See a sample report" />
              <h3 className="h-card">Exports for every format</h3>
              <p>Hand a report to your board or client, or take your list anywhere.</p>
              <ExportsMini />
            </div>
            <div id="integrations" className={`${s.tile} ${s.tileHalf} tile-host`}>
              <TileHead icon="integrations" href="/app/integrations#mcp" label="Set up the MCP server" />
              <h3 className="h-card">MCP & integrations</h3>
              <p>Ask Claude or Cursor “how are my campaigns?” — FreshLien answers. CRMs and Slack next.</p>
              <div className={s.chips}>
                <span><Brand id="claude" size={14} title="" />Claude</span>
                <span><Brand id="cursor" size={14} title="" />Cursor</span>
                <span><Brand id="mcp" size={14} title="" />Any MCP client</span>
                <span><Brand id="sheets" size={14} title="" />CSV & Sheets</span>
              </div>
              <McpMini />
            </div>
          </div>
        </div>
      </section>

      {/* ─── Control ─── */}
      <section className={s.section}>
        <div className="container">
          <div className={s.head} data-reveal>
            <span className="label-mono">You fly it</span>
            <h2 className="h-section">Autopilot. <span className="serif">Your hand on the switch.</span></h2>
          </div>
          <div className={s.control} data-reveal-group>
            <div className={s.controlItem}><IconTile name="control" /><h3 className="h-card">Nothing sends without you</h3><p>The agent plans freely. Launching is always your click.</p></div>
            <div className={s.controlItem}><IconTile name="budget" /><h3 className="h-card">Hard budget caps</h3><p>Daily limits per campaign the agent cannot exceed. Pause any time.</p></div>
            <div className={s.controlItem}><IconTile name="shield" /><h3 className="h-card">Clean sending</h3><p>Real sender, one-click opt-out, unsubscribes honoured everywhere.</p></div>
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
      <section className={s.section}>
        <div className="container"><Faq /></div>
      </section>

      {/* ─── CTA ─── */}
      <section className={`container ${s.ctaWrap}`}>
        <div className={s.cta} data-reveal>
          <div className={s.ctaTexture} aria-hidden="true" />
          <div className={s.ctaCopy}>
            <span className={s.ctaEyebrow}><Icon name="mail-check" size="xs" /> Your first 5 emails are free</span>
            <h2 className={s.ctaTitle}>Who do you<br />need to <em>reach?</em></h2>
            <div className={s.ctaActions}>
              <Link href="/signup" className={`btn btn-lg ${s.ctaBtn}`}>Start free <ArrowIcon size={11} /></Link>
              <Link href="/book" className={`btn btn-lg ${s.ctaGhost}`}><Icon name="calendar" size="sm" />Book a 30-min call</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
