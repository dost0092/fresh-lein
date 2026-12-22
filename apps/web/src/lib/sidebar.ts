// Small cookies the server reads to draw the first paint in its final shape.

/** Whether the sidebar is hidden. A cookie, so the server draws it right the first time. */
export const SIDEBAR_COOKIE = "fl-sidebar-hidden";
/** What Home last showed in this browser, so the next load has that shape at once: 0 nothing yet, 1 own campaigns, 2 the sample. */
export const WORK_COOKIE = "fl-has-work";
export type HomeShape = "new" | "own" | "sample";

export function rememberCookie(name: string, value: boolean | number) {
  document.cookie = `${name}=${Number(value)}; path=/; max-age=31536000; samesite=lax`;
}
