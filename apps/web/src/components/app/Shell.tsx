"use client";

import { GuidePanel } from "./Guide";
import { useReplyCount } from "./Sidebar";

export { useReplyCount };

/** The guide panel, mounted at the app root so it can cover the viewport. */
export function AppGuide() {
  return <GuidePanel replies={useReplyCount()} />;
}
