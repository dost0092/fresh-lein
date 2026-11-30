import type { Metadata } from "next";
import { BrokenRoom, RoomView } from "@/components/room/RoomView";
import { openRoom, sampleRoom } from "@/lib/room";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ token: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params;
  const opened = token === "demo" ? { ok: true as const, payload: sampleRoom() } : openRoom(token);
  return {
    title: opened.ok ? `${opened.payload.company} · Deal Room` : "Deal Room",
    robots: { index: false, follow: false },
  };
}

export default async function RoomPage({ params }: Props) {
  const { token } = await params;
  if (token === "demo") return <RoomView p={sampleRoom()} seal="sample" />;
  const opened = openRoom(token);
  return opened.ok ? <RoomView p={opened.payload} seal="valid" /> : <BrokenRoom reason={opened.reason} />;
}
