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
    This website stays in this tab. Share it on the call or use the email request below to send it to us.
  </aside>;
}
