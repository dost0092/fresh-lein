import s from "./story.module.css";

export function Coverage() {
  return (
    <section className={s.coverage} aria-label="Getting started">
      <div className="container">
        <div className={s.numbers}>
          <h2>Your first <em>campaign</em></h2>
          <dl>
            <div><dt>Website to start</dt><dd>1</dd></div>
            <div><dt>Emails included free</dt><dd>100</dd></div>
            <div><dt>Per additional email</dt><dd>$0.08</dd></div>
          </dl>
        </div>
        <p>If we can’t identify a new product from its domain, we’ll ask for a sentence about it. Your first two replies are free to read in full.</p>
      </div>
    </section>
  );
}
