// Small cookies the server reads to draw the first paint in its final shape.

/** Whether the sidebar is hidden. A cookie, so the server draws it right the first time. */
export const SIDEBAR_COOKIE = "fl-sidebar-hidden";
/** Whether this browser last saw campaigns on Home, so the figures get their space at once. */
export const WORK_COOKIE = "fl-has-work";

export function rememberCookie(name: string, on: boolean) {
  document.cookie = `${name}=${on ? 1 : 0}; path=/; max-age=31536000; samesite=lax`;
}
