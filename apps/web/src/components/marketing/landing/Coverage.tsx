import s from "./story.module.css";

export function Coverage() {
  return (
    <section className={s.coverage} aria-label="Search coverage">
      <div className="container">
        <div className={s.numbers}>
          <h2>Where your search <em>starts.</em></h2>
          <dl>
            <div><dt>Company profiles</dt><dd>105M+</dd></div>
            <div><dt>Decision makers</dt><dd>80M+</dd></div>
            <div><dt>Industry sectors</dt><dd>21</dd></div>
          </dl>
        </div>
        <p>Source data from <a href="https://explee.com/b2b-database">Explee’s company database</a> and <a href="https://explee.com/">people index</a>. Your shortlist depends on your market, brief and email checks.</p>
      </div>
    </section>
  );
}
