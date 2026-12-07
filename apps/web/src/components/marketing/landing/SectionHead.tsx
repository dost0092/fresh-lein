import s from "./landing.module.css";

/** A section header: a short eyebrow, the title, an optional line under it, and room for controls on the right. */
export function SectionHead({ eyebrow, title, sub, children, center = false }: {
  eyebrow?: string;
  title: React.ReactNode;
  sub?: React.ReactNode;
  children?: React.ReactNode;
  center?: boolean;
}) {
  return (
    <div className={`${s.head} ${center ? s.headCenter : ""}`} data-reveal>
      <div className={s.headText}>
        {eyebrow && <p className={s.eyebrow}>{eyebrow}</p>}
        <h2 className="h-section">{title}</h2>
        {sub && <p className={s.headSub}>{sub}</p>}
      </div>
      {children && <div className={s.headAside}>{children}</div>}
    </div>
  );
}
