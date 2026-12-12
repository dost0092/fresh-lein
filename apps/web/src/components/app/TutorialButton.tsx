"use client";

import { usePathname } from "next/navigation";
import { Icon } from "@/components/Icon";
import { openWalkthrough } from "@/components/Walkthrough";
import { tutorials } from "@/components/tutorials";
import s from "./topbar.module.css";

export function TutorialButton() {
  const path = usePathname();
  const video = tutorials.find((item) => item.path === path);
  if (!video) return null;
  return (
    <button type="button" className={s.tutorial} onClick={() => openWalkthrough(0, video)}
      aria-haspopup="dialog" aria-label={`Watch ${video.title} tutorial, ${video.length}`}>
      <Icon name="play" size="xs" />Tutorial
    </button>
  );
}
