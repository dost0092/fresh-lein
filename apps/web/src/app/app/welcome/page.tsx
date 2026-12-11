"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// The setup wizard is gone: the deck answers its questions.
// Links from sign-up still land here and go to Home, which walks a new account through setup.
export default function Welcome() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/app");
  }, [router]);
  return null;
}
