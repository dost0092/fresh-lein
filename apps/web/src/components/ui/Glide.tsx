"use client";

import { useAutoAnimate } from "@formkit/auto-animate/react";
import type { HTMLAttributes } from "react";

/** A list whose rows glide to their new place when they are filtered, sorted or moved. Still for reduced motion. */
export function Glide({ as: Tag = "div", ...rest }: HTMLAttributes<HTMLElement> & { as?: "div" | "ul" }) {
  const [list] = useAutoAnimate<HTMLElement>({ duration: 220, easing: "cubic-bezier(.22, 1, .36, 1)" });
  return <Tag ref={list as never} {...rest} />;
}
