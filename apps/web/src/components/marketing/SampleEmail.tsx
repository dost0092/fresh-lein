import { Icon } from "@/components/Icon";
import type { Solution } from "@/lib/site";
import s from "./marketing.module.css";

export function SampleEmail({ email }: { email: Solution["email"] }) {
  return (
    <article className={s.sampleMail} aria-label="Example email">
      <div className={s.sampleMeta}>
        <span><Icon name="mail" />Example email</span>
        <span>{email.recipient}</span>
      </div>
      <h3>{email.subject}</h3>
      <p>{email.opening}</p>
      <p>{email.ask}</p>
    </article>
  );
}
