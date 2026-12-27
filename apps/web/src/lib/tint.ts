/** The same name always gets the same pale door colour. Set in console.css; without it, initials stay grey. */
export function tint(name: string): React.CSSProperties {
  let h = 2166136261;
  for (const c of name.trim().toLowerCase()) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h ^= h >>> 15;
  const n = ((h >>> 0) % 5) + 1;
  return { "--av-bg": `var(--t${n}, var(--bg-4))`, "--av-fg": `var(--t${n}-ink, var(--fg-2))` } as React.CSSProperties;
}
