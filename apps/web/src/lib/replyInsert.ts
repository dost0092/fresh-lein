// A line another screen hands to a reply, such as the data room link just made for that person.
const KEY = "fl:reply-insert";
export function handToReply(id: string, text: string) {
  try { sessionStorage.setItem(KEY, JSON.stringify({ id, text })); } catch { /* they can paste the link */ }
}
export function takeForReply(id: string): string {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) || "null") as { id?: string; text?: string } | null;
    if (v?.id !== id || !v.text) return "";
    sessionStorage.removeItem(KEY);
    return v.text;
  } catch { return ""; }
}
