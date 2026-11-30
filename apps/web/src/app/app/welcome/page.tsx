"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// The setup wizard is gone: the deck answers its questions.
// Links from sign-up still land here; a typed goal goes to the agent, everything else to the dropzone.
export default function Welcome() {
  const router = useRouter();
  useEffect(() => {
    const prompt = new URLSearchParams(window.location.search).get("prompt");
    router.replace(prompt ? `/app/agent?prompt=${encodeURIComponent(prompt)}&auto=1` : "/app?new=1");
  }, [router]);
  return null;
}
