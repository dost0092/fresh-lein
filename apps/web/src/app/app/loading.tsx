import s from "@/components/app/app.module.css";

export default function Loading() {
  return (
    <div className={s.page} aria-busy aria-label="Loading">
      <div style={{ display: "grid", gap: 10, marginBottom: 28 }}>
        <div className="skel" style={{ width: 180, height: 28 }} />
        <div className="skel" style={{ width: 320, height: 14 }} />
      </div>
      <div className="skel" style={{ height: 112, borderRadius: 10, marginBottom: 16 }} />
      <div className="skel" style={{ height: 300, borderRadius: 10 }} />
    </div>
  );
}
