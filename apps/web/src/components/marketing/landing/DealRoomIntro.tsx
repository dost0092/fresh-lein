"use client";

import { useState } from "react";
import { LockKeyhole, FileText, Presentation, Sheet, Eye, Link2Off, RotateCcw } from "lucide-react";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { SectionHead } from "./SectionHead";
import story from "./story.module.css";
import s from "./landing.module.css";

const documents = [
  { icon: Presentation, name: "Product tour", type: "Slides" },
  { icon: FileText, name: "Implementation guide", type: "PDF" },
  { icon: Sheet, name: "Pricing by team size", type: "Spreadsheet" },
];

function RoomPreview() {
  const [active, setActive] = useState(true);
  return (
    <section className={story.preview} aria-label="Example Data Room">
      <header><LockKeyhole size={16} /> Data Room <small>Interactive example</small></header>
      <div className={story.linkRow}>
        <span><b>Northstar proposal</b><small>Shared with Jo Stone</small></span>
        <button type="button" onClick={() => setActive(!active)}>
          {active ? <Link2Off size={15}/> : <RotateCcw size={15}/>}
          {active ? "Revoke link" : "Reset demo"}
        </button>
      </div>
      <div className={story.reader} aria-live="polite">
        <p><Eye size={15} /> Jo’s view</p>
        {active ? <ul>{documents.map(({ icon: Glyph, name, type }) => (
          <li key={name}><Glyph size={18}/>{name}<small>{type}</small></li>
        ))}</ul> : <div><LockKeyhole size={22}/><strong>This link is no longer active.</strong>Ask the sender for a new link.</div>}
      </div>
    </section>
  );
}

export function DealRoomIntro() {
  return (
    <section id="data-room" className={`${s.section} ${s.band}`}>
      <div className="container">
        <div className={s.split} data-reveal>
          <div className={`${s.splitCopy} ${story.copy}`}>
            <SectionHead title={<>Share a proposal. <em>Control access.</em></>}
              sub="Keep your demo, pricing and proposal in one private room. Try revoking the example link to see what changes for Jo." />
            <ul className={story.notes}>
              <li><Icon name="folder" /><div><b>No more attachments</b><p>Update a file. The link stays the same.</p></div></li>
              <li><Icon name="eye" /><div><b>See what they read</b><p>Which file, which slide, how long.</p></div></li>
              <li><Icon name="shield" /><div><b>Switch it off</b><p>Turn a link off when the deal’s over.</p></div></li>
            </ul>
            <Link href="/demo?note=I%20want%20to%20see%20the%20data%20room" className="btn btn-ghost">Book a Data Room demo <Icon name="arrow-right" size="xs" /></Link>
          </div>
          <div className={s.splitArt}><RoomPreview /></div>
        </div>
      </div>
    </section>
  );
}
