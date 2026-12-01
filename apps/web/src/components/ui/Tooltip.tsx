"use client";

import { useId, cloneElement, isValidElement } from "react";

/**
 * One tooltip: ink background, 12px text, radius 6, shown after 150ms on hover or keyboard
 * focus (pure CSS, see .tip in globals.css). The child gets aria-describedby; icon-only
 * buttons should still carry their own aria-label.
 */
export function Tooltip({ label, children, side = "top", align }: {
  label: string; children: React.ReactElement<{ "aria-describedby"?: string }>; side?: "top" | "bottom"; align?: "end";
}) {
  const id = useId();
  const child = isValidElement(children) ? cloneElement(children, { "aria-describedby": id }) : children;
  return (
    <span className="tip-host">
      {child}
      <span role="tooltip" id={id} className="tip" data-side={side} data-align={align}>{label}</span>
    </span>
  );
}
