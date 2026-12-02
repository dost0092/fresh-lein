"use client";

import { useCallback, useEffect, useState } from "react";
import { PROFILE_EVENT, PROFILE_KEY, pullAccount, pushProfile } from "@/lib/accountSync";

// Company profile: kept in this browser and synced to the account when signed in.
export type Profile = {
  name: string;
  email: string;
  company: string;
  website: string;
  offer: string;
  signature: string;
  defaultBudget: number;
  maxBudget: number;
};

const KEY = PROFILE_KEY;
const EVENT = PROFILE_EVENT;
const empty: Profile = { name: "", email: "", company: "", website: "", offer: "", signature: "", defaultBudget: 15, maxBudget: 50 };

function read(): Profile {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...empty, ...JSON.parse(raw) } : empty;
  } catch {
    return empty;
  }
}

export function useProfile() {
  const [profile, setProfile] = useState<Profile>(empty);
  useEffect(() => {
    const sync = () => setProfile(read());
    sync();
    void pullAccount();
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);

  const save = useCallback((p: Profile) => {
    setProfile(p);
    try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* storage unavailable */ }
    window.dispatchEvent(new Event(EVENT));
    pushProfile(p);
  }, []);

  return { profile, save };
}

export function profileText(p: Profile) {
  return [
    p.name && `Name: ${p.name}`,
    p.company && `Company: ${p.company}`,
    p.website && `Website: ${p.website}`,
    p.offer && `What they offer: ${p.offer}`,
    p.signature && `Email signature: ${p.signature}`,
    `Default daily budget: $${p.defaultBudget}. Never propose more than $${p.maxBudget}/day.`,
  ].filter(Boolean).join("\n");
}
