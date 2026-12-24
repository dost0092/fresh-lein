"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, CirclePlay, Globe2 } from "lucide-react";
import { WatchButton } from "@/components/Walkthrough";
import { FREE_EMAILS } from "@/lib/plans";
import { productDomain } from "@/lib/productDomain";
import { useSignedIn } from "../Nav";
import s from "./hero.module.css";

/** `simple`: one field and one quiet link, for the first screen. */
export function WebsiteStart({ simple }: { simple?: boolean }) {
  const me = useSignedIn();
  const router = useRouter();
  const [pending, navigate] = useTransition();
  const [error, setError] = useState(false);
  return (
    <>
      <div className={s.row}>
      <form className={simple ? `${s.start} ${s.doorway}` : s.start} action="/scan" onSubmit={event => {
        event.preventDefault();
        const domain = productDomain(event.currentTarget.querySelector("input")?.value || "");
        if (!domain) {
          setError(true);
          event.currentTarget.querySelector("input")?.focus();
          return;
        }
        try {
          sessionStorage.setItem("fl:website", domain);
          sessionStorage.setItem("fl:demoSite", domain);
        } catch { /* Without storage the next screen remains usable. */ }
        // Visitors watch the free scan first; it ends at a free account.
        navigate(() => router.push(me ? "/app/new?project=new&book=customers&from=website&site=" + encodeURIComponent(domain) : "/scan?site=" + encodeURIComponent(domain)));
      }}>
        <label>{!simple && <Globe2 size={19} aria-hidden="true" />}
          <input aria-label="Your product website" name="site" type="text" inputMode="url" autoComplete="url" autoCapitalize="none"
            placeholder="yourcompany.com" spellCheck={false} maxLength={4096}
            onChange={() => setError(false)} aria-invalid={error} aria-describedby="website-help" />
        </label>
        <button type="submit" disabled={pending} aria-busy={pending}><span>{pending ? "Opening scan…" : me ? "Build my plan" : "Scan my website"}</span>{!simple && <ArrowRight size={18} />}</button>
      </form>
      {!simple && <Link href="/demo" className={s.book}>Book a demo</Link>}
      </div>
      <div className={simple ? `${s.under} ${s.plain}` : s.under}>
      <div id="website-help" className={s.help} >
        {error ? <span role="alert">Enter a public website like yourcompany.com.</span>
          : me ? "You see everything before it sends." : simple ? `We search 105M+ companies and 80M+ decision makers. The scan is free, and so are your first ${FREE_EMAILS} emails.`
          : `Free scan. Then ${FREE_EMAILS} emails free, no card.`}
      </div>
      <div className={s.actions}>
        <WatchButton className={s.watch}>{!simple && <CirclePlay size={18} />}Watch the demo</WatchButton>
        {!simple && <Link href={me ? "/app/new?project=new&book=customers" : "/signup?next=" + encodeURIComponent("/app/new?project=new&book=customers")}>Start without a website</Link>}
      </div>
      </div>
    </>
  );
}
