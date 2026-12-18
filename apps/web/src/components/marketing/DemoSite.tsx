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
    We’ll choose your first audience and draft an email together. Share your site on the call or send it using the email form below.
  </aside>;
}
