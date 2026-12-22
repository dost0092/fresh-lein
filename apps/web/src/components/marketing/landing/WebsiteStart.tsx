"use client";

import { useState, useTransition } from "react";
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
  const [pending, navigate] = useTransition();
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
          sessionStorage.setItem("fl:website", domain);
          sessionStorage.setItem("fl:demoSite", domain);
        } catch { /* Without storage the next screen remains usable. */ }
        // Visitors watch the free scan first; it ends at a free account.
        navigate(() => router.push(me ? "/app/new?project=new&book=customers&from=website&site=" + encodeURIComponent(domain) : "/scan?site=" + encodeURIComponent(domain)));
      }}>
        <label><Globe2 size={19} aria-hidden="true" />
          <input aria-label="Your product website" name="site" type="text" inputMode="url" autoComplete="url" autoCapitalize="none"
            placeholder="Enter your website" spellCheck={false} maxLength={4096}
            onChange={() => setError(false)} aria-invalid={error} aria-describedby="website-help" />
        </label>
        <button type="submit" disabled={pending} aria-busy={pending}><span>{pending ? "Opening scan…" : me ? "Build my plan" : "Find my customers"}</span> <ArrowRight size={18} /></button>
      </form>
      <div id="website-help" className={s.help} >
        {error ? <span role="alert">Enter a public website like yourcompany.com.</span>
          : me ? "We’ll show you who we’d write to and what we’d say." : "It’s free, no account needed. Our research providers read your public homepage."}
      </div>
      <div className={s.actions}>
        <WatchButton className={s.watch}><CirclePlay size={18} />See how it works · 28 sec</WatchButton>
        <Link href={me ? "/app/new?project=new&book=customers" : "/signup?next=" + encodeURIComponent("/app/new?project=new&book=customers")}>No website? Describe it</Link>
      </div>
    </>
  );
}
