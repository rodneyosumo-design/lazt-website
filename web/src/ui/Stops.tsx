import { STOPS } from '../data/stops';

/* One full-screen panel per sticker. The camera arrives at sticker k when panel k
   reaches the top of the viewport (see App.tsx), so order here = camera order. */
export default function Stops({ active }: { active: number }) {
  return (
    <section id="tour" className="tour" aria-label="How it works, in four stops">
      {STOPS.map((s, i) => (
        <article key={s.id} className={`stop${active === i + 1 ? ' is-active' : ''}`} id={`stop-${s.id}`} aria-labelledby={`stop-${s.id}-t`}>
          <div className="wrap stop__wrap">
            <div className="stop__card">
              <p className="kicker"><span className="stop__n">{s.n}</span> {s.label.toLowerCase()}</p>
              <h2 id={`stop-${s.id}-t`}>{s.title}</h2>
              <p>{s.body}</p>
              <ul className="ticks">{s.points.map(p => <li key={p}>{p}</li>)}</ul>
            </div>
          </div>
        </article>
      ))}

      <ol className={`rail${active ? ' is-visible' : ''}`} aria-hidden="true">
        {STOPS.map((s, i) => (
          <li key={s.id} className={active === i + 1 ? 'is-on' : ''}><span>{s.n}</span><em>{s.label.toLowerCase()}</em></li>
        ))}
      </ol>
    </section>
  );
}
