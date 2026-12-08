import { FAQ } from '../data/works';

export default function Faq() {
  return (
    <section className="section" id="faq" aria-labelledby="faq-title">
      <div className="wrap split">
        <div className="split__head reveal">
          <p className="kicker">Got questions?</p>
          <h2 id="faq-title">What admissions teams ask first.</h2>
        </div>
        <div className="faq reveal">
          {FAQ.map(f => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
