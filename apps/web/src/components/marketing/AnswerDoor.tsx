"use client";

import { useEffect, useState } from "react";
import { Doorway } from "@/components/doors/Doorway";
import type { DoorName } from "@/lib/doorArt";
import s from "./solution.module.css";

/** A door that opens as the page arrives, with the example email to that buyer inside. */
export function AnswerDoor({ door, who, subject, lines }: { door: DoorName; who: string; subject: string; lines: string[] }) {
  const [open, setOpen] = useState(false);
  useEffect(() => { const t = setTimeout(() => setOpen(true), 450); return () => clearTimeout(t); }, []);
  return (
    <div className={s.door} aria-label="Example email" role="group">
      <Doorway door={door} open={open}>
        <p className={s.to}>Example email to: {who}</p>
        <h2>{subject}</h2>
        {lines.map(line => <p key={line}>{line}</p>)}
      </Doorway>
    </div>
  );
}
