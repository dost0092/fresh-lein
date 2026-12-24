import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { solutions } from "@/lib/site";
import { SOLUTION_DOOR, type DoorName } from "@/lib/doorArt";
import { WatchButton } from "@/components/Walkthrough";
import { Doorway } from "@/components/doors/Doorway";
import { Faq } from "@/components/marketing/Faq";
import { AnswerDoor } from "@/components/marketing/AnswerDoor";
import { Welcome } from "@/components/marketing/landing/Welcome";
import m from "@/components/marketing/marketing.module.css";
import s from "@/components/marketing/solution.module.css";

export function generateStaticParams() {
  return solutions.map((x) => ({ slug: x.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const sol = solutions.find((x) => x.slug === slug);
  return sol ? pageMeta({ title: `${sol.name}: ${sol.headline} ${sol.headlineSerif}`, description: sol.sub, path: `/solutions/${sol.slug}` }) : {};
}

const OTHERS: DoorName[] = ["oak", "lagoon", "pink", "signal", "azure", "ruby"];

export default async function SolutionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const sol = solutions.find((x) => x.slug === slug);
  if (["fundraising", "real-estate", "sales", "agencies"].includes(slug)) permanentRedirect("/#use-cases");
  if (!sol) notFound();
  const start = `/signup?${new URLSearchParams({ prompt: sol.examplePrompt, next: `/app/new?book=${sol.goal ?? "customers"}` })}`;
  const door = SOLUTION_DOOR[sol.slug] ?? "signal";
  const more = OTHERS.filter(d => d !== door).slice(0, sol.audience.length);

  return (
    <>
      <section className={s.hero}>
        <div className={`container ${s.top}`}>
          <div className={s.copy}>
            <h1>{sol.headline} {sol.headlineSerif}</h1>
            <p>{sol.sub}</p>
            <div className={s.act}>
              <Link href={start} className="btn btn-primary btn-lg">Start free</Link>
              <WatchButton className={s.watch}>Watch how it works</WatchButton>
            </div>
          </div>
          <AnswerDoor door={door} who={sol.email.recipient} subject={sol.email.subject} lines={[sol.email.opening, sol.email.ask]} />
        </div>
      </section>

      <section className={s.people}>
        <div className="container">
          <h2 className="h-section">Who answers the door.</h2>
          <ul>
            {sol.audience.map((who, i) => <li key={who}><Doorway door={more[i]} /><b>{who}</b></li>)}
          </ul>
        </div>
      </section>

      <section className={s.how}>
        <div className="container">
          <h2 className="h-section">How you start.</h2>
          <blockquote>“{sol.examplePrompt}”<cite>An example of what you tell FreshLien</cite></blockquote>
          <ol>{sol.steps.map(step => <li key={step.title}><h3>{step.title}</h3><p>{step.body}</p></li>)}</ol>
        </div>
      </section>

      <section className={m.section}><div className="container"><Faq /></div></section>
      <Welcome />
    </>
  );
}
