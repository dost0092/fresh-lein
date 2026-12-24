"use client";

import { useState } from "react";
import Link from "next/link";
import { Doorway } from "@/components/doors/Doorway";
import s from "./dataroom.module.css";

const PAPERS = [["Pitch deck", "Read to slide 9"], ["Pricing", "Opened twice"], ["Contract", "Not opened yet"]];

/** The Data Room is a room: open while the link works, shut when you switch it off. */
export function DealRoomIntro() {
  const [open, setOpen] = useState(true);
  return (
    <section data-flush id="data-room" className={s.section}>
      <div className={`container ${s.grid}`}>
        <div className={s.copy}>
          <h2 className="h-section">Your deck, pricing and contract behind one private link.</h2>
          <p>Send the link instead of attachments. See which pages they read. Switch it off when the deal is done.</p>
          <div className={s.act}>
            <button type="button" className="btn btn-primary btn-lg" onClick={() => setOpen(!open)}>{open ? "Switch the link off" : "Switch it back on"}</button>
            <Link href="/demo?note=I%20want%20to%20see%20the%20data%20room">Book a Data Room demo</Link>
          </div>
          <p role="status" className={s.status}>{open ? "In this example, Jo can read all three." : "Off. Jo now finds a closed door."}</p>
        </div>
        <Doorway door="oak" open={open} className={s.door}>
          <ul>{PAPERS.map(([name, seen]) => <li key={name}><b>{name}</b><span>{seen}</span></li>)}</ul>
        </Doorway>
      </div>
    </section>
  );
}
