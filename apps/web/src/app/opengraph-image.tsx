import { SITE_TITLE } from "@/lib/seo";
import { letterSets } from "@/lib/letters";
import { FREE_EMAILS } from "@/lib/plans";
import { ImageResponse } from "next/og";

// The share card for every page: the promise beside an email it wrote.
export const alt = SITE_TITLE;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#131a16";
const GROUND = "#254db5";

export default function OpengraphImage() {
  const l = letterSets[0].letters[0];
  const paper = { position: "absolute", width: 430, height: 450, borderRadius: 8, background: "#ffffff", display: "flex" } as const;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: GROUND, color: INK, position: "relative" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 640, padding: "56px 0 56px 60px", color: "#ffffff" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <svg width="62" height="42" viewBox="0 0 166 98">
              <path fill="#99baff" d="M1 41 165 1 29 95 23 63Z" />
              <path fill="#bed3ff" d="M1 41 165 1 23 63Z" />
              <path fill="#ffffff" d="M35 67 165 1 72 94Z" />
              <path fill="#7ea2f0" d="M23 63 165 1 35 67 29 95Z" />
            </svg>
            <span style={{ fontSize: 32, letterSpacing: -1 }}>FreshLien</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 74, lineHeight: 1.02, letterSpacing: -3 }}>
            <span>Find customers,</span><span>investors and</span><span>property buyers</span>
          </div>
          <span style={{ fontSize: 26 }}>{`${FREE_EMAILS} free emails. Nothing sends until you approve.`}</span>
        </div>
        <div style={{ ...paper, left: 790, top: 96, transform: "rotate(7deg)", opacity: 0.6 }} />
        <div style={{ ...paper, left: 710, top: 84, transform: "rotate(-2deg)", flexDirection: "column", padding: 34 }}>
          <span style={{ fontSize: 26 }}>{l.name}</span>
          <span style={{ fontSize: 20, color: "#5f6a64" }}>{`${l.role}, ${l.org}`}</span>
          <span style={{ fontSize: 27, lineHeight: 1.4, marginTop: 26 }}>{l.draft}</span>
        </div>
      </div>
    ),
    size,
  );
}
