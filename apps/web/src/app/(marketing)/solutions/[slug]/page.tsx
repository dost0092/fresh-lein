import { Coverage } from "@/components/marketing/landing/Coverage";
import Link from "next/link";
import { Play } from "lucide-react";
import { WatchButton } from "@/components/Walkthrough";
import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { ArrowIcon } from "@/components/ArrowIcon";
import { solutions } from "@/lib/site";
import { Faq } from "@/components/marketing/Faq";
import { SampleEmail } from "@/components/marketing/SampleEmail";
import { FreeCells } from "@/components/marketing/FreeCells";
import s from "@/components/marketing/marketing.module.css";

export function generateStaticParams() {
  return solutions.map((x) => ({ slug: x.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const sol = solutions.find((x) => x.slug === slug);
  return sol ? pageMeta({ title: `${sol.name}: ${sol.headline} ${sol.headlineSerif}`, description: sol.sub, path: `/solutions/${sol.slug}` }) : {};
}

export default async function SolutionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const sol = solutions.find((x) => x.slug === slug);
  if (["fundraising", "real-estate", "sales", "agencies"].includes(slug)) permanentRedirect("/#use-cases");
  if (!sol) notFound();
  const start = `/signup?${new URLSearchParams({ prompt: sol.examplePrompt, next: `/app/new?book=${sol.goal ?? "customers"}` })}`;

  return (
    <>
      <section className={s.solHero}>
        <div className={`container ${s.solution}`}>
          <div className={s.head}>
            <span className="eyebrow-brand">{sol.name}</span>
            <h1 className="h-display">{sol.headline}<br /><span>{sol.headlineSerif}</span></h1>
            <p className="lead" style={{ maxWidth: 640 }}>{sol.sub}</p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 8 }}>
              <Link href={start} className="btn btn-signal btn-lg">Start free <ArrowIcon size={11} /></Link>
              <WatchButton className="btn btn-ghost btn-lg"><Play size={14} fill="currentColor" />See how it works</WatchButton>
            </div>
          </div>
          <SampleEmail email={sol.email} />
        </div>
      </section>
      <Coverage goal={sol.goal ?? "customers"} />

      <section className={s.sectionTight}>
        <div className={`container ${s.split}`}>
          <div>
            <span className="label-mono">Who Autopilot reaches</span>
            <h2 className="h-section" style={{ margin: "16px 0 28px" }}>Choose your audience.</h2>
            <ul className={s.list} data-reveal-group>
              {sol.audience.map((a, i) => <li key={a}><span>{a}</span><span>0{i + 1}</span></li>)}
            </ul>
          </div>
          <div className={s.brief} data-reveal>
            <span className="label-mono">Example brief</span>
            <p className={s.briefQuote}>“{sol.examplePrompt}”</p>
            <ol className={s.briefSteps}>
              {sol.steps.map((st, i) => (
                <li key={st.title}><span>0{i + 1}</span><div><strong>{st.title}</strong><p>{st.body}</p></div></li>
              ))}
            </ol>
            <Link href={start} className="btn btn-primary">Discuss this brief <ArrowIcon /></Link>
          </div>
        </div>
      </section>

      <section className={s.sectionTight}>
        <div className={`container ${s.free}`}>
          <div>
            <span className="label-mono">Start free</span>
            <h2 className="h-section" style={{ marginTop: 16 }}>Your first 100 emails are free.</h2>
            <p className="lead" style={{ marginTop: 18 }}>Create an account and send us your campaign. We set it up within 1 day. No card needed, and you read the first two replies in full. <Link className="link" href="/pricing">See pricing</Link></p>
          </div>
          <FreeCells />
        </div>
      </section>

      <section className={s.section}><div className="container"><Faq /></div></section>
    </>
  );
}
