"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, CirclePlay, Globe2 } from "lucide-react";
import { WatchButton } from "@/components/Walkthrough";
import { productDomain } from "@/lib/productDomain";
import { useSignedIn } from "../Nav";
import s from "./hero.module.css";

export function WebsiteStart() {
  const me = useSignedIn();
  const router = useRouter();
  const [error, setError] = useState(false);
  return (
    <>
      <form className={s.start} action="/scan" onSubmit={event => {
        event.preventDefault();
        const domain = productDomain(event.currentTarget.querySelector("input")?.value || "");
        if (!domain) {
          setError(true);
          event.currentTarget.querySelector("input")?.focus();
          return;
        }
        try {
          sessionStorage.setItem(me ? "fl:website" : "fl:demoSite", domain);
        } catch { /* Without storage the next screen remains usable. */ }
        // Visitors watch the free scan first; it ends at Book a demo.
        router.push(me ? "/app/new?project=new&book=customers&from=website&site=" + encodeURIComponent(domain) : "/scan?site=" + encodeURIComponent(domain));
      }}>
        <label><Globe2 size={19} aria-hidden="true" />
          <input aria-label="Your product website" name="site" type="text" inputMode="url" autoComplete="url" autoCapitalize="none"
            placeholder="Paste your website, e.g. acme.ai" spellCheck={false} maxLength={4096}
            onChange={() => setError(false)} aria-invalid={error} aria-describedby="website-help" />
        </label>
        <button type="submit" aria-label={me ? "Build my plan" : "Find my first customers"}><span>{me ? "Build my plan" : "Find my first customers"}</span> <ArrowRight size={18} /></button>
      </form>
      <div id="website-help" className={s.help}>
        {error ? <span role="alert">Enter a public website like yourcompany.com.</span>
          : me ? "Review the audience and first email before sending." : "Free · No card · See your first customers in about a minute"}
      </div>
      <div className={s.actions}>
        <WatchButton className={s.watch}><CirclePlay size={18} />Watch the film · 0:28</WatchButton>
        <Link href={me ? "/app/new?project=new&book=customers" : "/demo"}>No website yet?</Link>
      </div>
    </>
  );
}
