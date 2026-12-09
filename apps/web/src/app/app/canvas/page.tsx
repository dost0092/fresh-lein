"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { DealCanvas } from "@/components/canvas/DealCanvas";
import { ACTIVE_BOARD, DropZone } from "@/components/canvas/DropZone";
import { useWorkspace } from "@/lib/workspace";

const ACTIVE = ACTIVE_BOARD;

function Home() {
  const ws = useWorkspace();
  const router = useRouter();
  const params = useSearchParams();
  const fresh = params.get("new") === "1";
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    try { setActive(localStorage.getItem(ACTIVE)); } catch { /* storage unavailable */ }
  }, []);

  const pick = (id: string) => {
    setActive(id);
    try { localStorage.setItem(ACTIVE, id); } catch { /* storage unavailable */ }
  };

  if (!ws.ready) return null;

  if (fresh || ws.boards.length === 0) {
    return <DropZone onReady={(id) => { pick(id); router.replace("/app/canvas"); }} />;
  }

  const board = ws.boards.find((b) => b.id === active) ?? ws.boards[0];
  return <DealCanvas key={board.id} board={board} boards={ws.boards} onSwitch={pick} />;
}

export default function CanvasPage() {
  return <Suspense fallback={null}><Home /></Suspense>;
}
