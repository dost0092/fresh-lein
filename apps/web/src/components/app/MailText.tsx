import { Fragment } from "react";
import { FIELD_LABEL, tokens } from "@/lib/messages";
import s from "./mailText.module.css";

/** An email with the parts written for each person marked. */
export function MailText({ text }: { text: string }) {
  return <>{tokens(text).map((x, i) => x.kind === "field"
    ? <mark key={i} className={s.field} title="Written for each person">{FIELD_LABEL[x.t] ?? x.t.slice(1, -1).replace(/_/g, " ")}</mark>
    : <Fragment key={i}>{x.t}</Fragment>)}</>;
}
