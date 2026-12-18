"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { productDomain } from "@/lib/productDomain";
import s from "./demo.module.css";

export function demoSite() {
  if (new URLSearchParams(window.location.search).get("from") !== "website") return "";
  try { return productDomain(sessionStorage.getItem("fl:demoSite") ?? ""); } catch { return ""; }
}

export function DemoSite() {
  const [site, setSite] = useState("");
  useEffect(() => { setSite(demoSite()); }, []);
  if (!site) return null;
  return <aside className={s.siteNote}>
    <div><strong>Your demo for {site}</strong> <Link className="link" href="/">Change</Link></div>
    We’ll go through the segments, companies and first email from your scan, unlock the contacts and launch it together. Pick a time below.
  </aside>;
}
