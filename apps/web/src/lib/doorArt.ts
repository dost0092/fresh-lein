import type { OutreachGoal } from "@/lib/outreach";
import type { Goal } from "@/lib/types";

// The photographed doors in public/photos/doors, and which door stands for which kind of person.

/** Width over height, so a door never stretches. `s/` holds small copies for the app. */
export const DOOR_RATIO = {
  azure: 436 / 880, pink: 390 / 880, lagoon: 353 / 880, oak: 434 / 880, navy: 336 / 880,
  signal: 363 / 880, mint: 453 / 880, ruby: 290 / 880, teal: 347 / 880,
} as const;
export type DoorName = keyof typeof DOOR_RATIO;

/** The door for each kind of person, the same on the site and in the app. */
export const GOAL_DOOR: Record<OutreachGoal, DoorName> = { customers: "azure", b2b: "oak", raise: "lagoon", partners: "mint", re_buyers: "navy", re_partners: "ruby" };
export const CAMPAIGN_DOOR: Record<Goal, DoorName> = { customers: "azure", investors: "lagoon", partners: "mint", buyers: "navy", hiring: "oak" };

/** The door on each solution page. */
export const SOLUTION_DOOR: Record<string, DoorName> = {
  "ai-tools": "ruby", websites: "pink", services: "mint", "b2b-sales": "oak", investors: "lagoon", property: "navy",
  dental: "azure", "home-services": "teal", "auto-service": "signal", salons: "pink",
};
