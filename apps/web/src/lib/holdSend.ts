"use client";

// "Undo send": a reply waits a few seconds before it leaves. Leaving the page sends it at once,
// so a reply you pressed Send on is never lost.

const held = new Map<string, { until: number; finish: (send: boolean) => void }>();

/** Resolves true when it is time to send, false if it was taken back. */
export function holdSend(id: string, seconds: number): Promise<boolean> {
  if (!seconds) return Promise.resolve(true);
  return new Promise((resolve) => {
    const finish = (send: boolean) => { clearTimeout(timer); held.delete(id); resolve(send); };
    const timer = setTimeout(() => finish(true), seconds * 1000);
    held.set(id, { until: Date.now() + seconds * 1000, finish });
  });
}
export const undoSend = (id: string) => held.get(id)?.finish(false);
export const sendNow = (id: string) => held.get(id)?.finish(true);
export const sendAllHeld = () => [...held.values()].forEach((h) => h.finish(true));
/** Whole seconds left to take it back. */
export const secondsLeft = (id: string) => Math.max(0, Math.ceil(((held.get(id)?.until ?? 0) - Date.now()) / 1000));
