import Link from "next/link";
import { ArrowIcon } from "@/components/ArrowIcon";
import s from "./landing.module.css";

/** A full-width photo banner: where every campaign is meant to end up. */
export function PhotoBanner() {
  return (
    <section className={s.photoBanner}>
      <img src="/photos/handshake.webp" alt="" width={2000} height={900} loading="lazy" decoding="async" />
      <div className={`container ${s.photoBannerInner}`} data-reveal>
        <p className={s.photoBannerEyebrow}>The point of all of it</p>
        <h2 className="h-section">Less time on lists. <span>More time in the room.</span></h2>
        <Link href="/signup" className={`btn ${s.btnInvert} ${s.ctaBtn}`}>Start your first campaign <ArrowIcon size={11} /></Link>
      </div>
    </section>
  );
}
