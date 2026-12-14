"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Slide } from "@/components/room/Slide";
import type { Deck } from "@/lib/rooms";
import s from "@/components/room/deck.module.css";

/** Every slide, one per landscape page, then the print dialog. The deck comes from the builder via sessionStorage. */
export default function PrintDeck() {
  const [deck, setDeck] = useState<Deck | null>(null);
  useEffect(() => {
    try { setDeck(JSON.parse(sessionStorage.getItem("fl-print-deck") ?? "null")); } catch { /* nothing to print */ }
  }, []);
  useEffect(() => {
    if (!deck) return;
    document.title = deck.company;
    const t = setTimeout(() => window.print(), 400);
    return () => clearTimeout(t);
  }, [deck]);
  if (!deck) return <main className={s.noRoom}>
    <span className="icon-tile icon-tile-lg"><Icon name="slides" size="lg" /></span>
    <h1>No deck selected</h1>
    <p>Choose a deck in the builder to preview or print it.</p>
    <Link className="btn btn-primary" href="/app/room/deck">Open deck builder</Link>
  </main>;
  return (
    <div className={s.printPages}>
      {deck.slides.map((sl, i) => <div key={i} className={s.printPage}><Slide deck={deck} slide={sl} index={i} /></div>)}
    </div>
  );
}
