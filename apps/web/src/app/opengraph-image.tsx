import { ImageResponse } from "next/og";

// The share card for every page (LinkedIn, X, Slack, iMessage, email): ink on paper,
// the logo, the line, and the campaign graph from the hero.
export const alt = "FreshLien — Say who. We handle the rest.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#0d0e11";
const PAPER = "#fafafa";
const MUTED = "#6b6e77";
const LINE = "#e6e6e9";

const nodes = [
  { x: 0, y: 0, name: "Brief", meta: "pre-seed · proptech · US", fill: 100, lit: true },
  { x: 150, y: 112, name: "Research", meta: "12 sources read", fill: 100, lit: true },
  { x: 10, y: 224, name: "People", meta: "100 found · 5 picked", fill: 100, lit: true },
  { x: 140, y: 336, name: "Replies", meta: "2 interested", fill: 40, lit: false },
];

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", background: PAPER, color: INK, padding: "64px 72px",
          backgroundImage: "radial-gradient(#d9dade 1.4px, transparent 1.4px)", backgroundSize: "24px 24px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 600 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <svg width="52" height="52" viewBox="0 0 24 24">
              <rect x="1" y="1" width="22" height="22" rx="6" fill={INK} />
              <path d="M7 17V7h6.2a3.3 3.3 0 0 1 0 6.6H10" stroke={PAPER} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="16.6" cy="16.6" r="2.3" fill={PAPER} />
            </svg>
            <span style={{ fontSize: 34, fontWeight: 700, letterSpacing: -1 }}>FreshLien</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 92, fontWeight: 700, lineHeight: 0.95, letterSpacing: -5 }}>
            <div style={{ display: "flex" }}>Say&nbsp;<span style={{ color: MUTED }}>who.</span></div>
            <div style={{ display: "flex" }}>We handle</div>
            <div style={{ display: "flex" }}>the rest.</div>
          </div>
          <div style={{ display: "flex", fontSize: 26, color: MUTED, lineHeight: 1.35 }}>
            The outreach agent that finds the right people, writes to them, follows up and hands you the replies.
          </div>
        </div>
        <div style={{ display: "flex", position: "relative", width: 420, height: 500, marginLeft: 36, marginTop: 6 }}>
          <svg width="420" height="500" style={{ position: "absolute", left: 0, top: 0 }}>
            <path d="M 210 46 C 260 46, 270 112, 300 120" stroke={INK} strokeWidth="2" fill="none" strokeDasharray="5 8" />
            <path d="M 300 196 C 300 230, 120 214, 120 232" stroke={INK} strokeWidth="2" fill="none" strokeDasharray="5 8" />
            <path d="M 220 270 C 280 270, 280 330, 290 344" stroke={LINE} strokeWidth="2" fill="none" />
          </svg>
          {nodes.map((n) => (
            <div
              key={n.name}
              style={{
                position: "absolute", left: n.x + 40, top: n.y + 10, width: 236, display: "flex", flexDirection: "column", gap: 8,
                padding: "16px 18px", borderRadius: 16, background: "#ffffff", border: `1.5px solid ${n.lit ? "#c9cad0" : LINE}`,
                boxShadow: "0 2px 4px rgba(13,14,17,0.04), 0 16px 40px rgba(13,14,17,0.08)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 21, fontWeight: 600 }}>
                  <div style={{ width: 26, height: 26, borderRadius: 7, background: n.lit ? INK : "#f3f3f4", border: `1px solid ${n.lit ? INK : LINE}`, display: "flex" }} />
                  {n.name}
                </div>
                <div style={{ width: 10, height: 10, borderRadius: 99, background: n.lit ? "#047857" : "#a7a9b0" }} />
              </div>
              <div style={{ display: "flex", fontSize: 15, color: MUTED }}>{n.meta}</div>
              <div style={{ display: "flex", height: 5, borderRadius: 99, background: "#f3f3f4" }}>
                <div style={{ width: `${n.fill}%`, height: 5, borderRadius: 99, background: INK }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
