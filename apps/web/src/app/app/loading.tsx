import s from "@/components/app/app.module.css";
import { WaitingRows } from "@/components/app/Sheet";

export default function Loading() {
  return (
    <div className={s.page} aria-busy>
      <div className="skel" style={{ width: 180, height: 28, marginBottom: 28 }} />
      <WaitingRows />
    </div>
  );
}
