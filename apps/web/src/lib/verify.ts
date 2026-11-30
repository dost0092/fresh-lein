import "server-only";

import { resolveMx } from "node:dns/promises";
import type { ReceiptCheck } from "./types";

/** Real DNS lookup: does the recipient's domain accept mail at all? */
export async function checkMailbox(email?: string): Promise<ReceiptCheck> {
  const label = "Recipient mail server";
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return { label, state: "pending", detail: "resolved at send" };
  }
  const domain = email.split("@")[1].toLowerCase();
  try {
    const mx = (await resolveMx(domain)).sort((a, b) => a.priority - b.priority);
    if (!mx.length) return { label, state: "fail", detail: `${domain} has no MX record` };
    return { label, state: "pass", detail: `MX ${mx[0].exchange}` };
  } catch {
    return { label, state: "fail", detail: `${domain} does not resolve` };
  }
}
