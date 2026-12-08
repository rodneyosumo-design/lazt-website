import { forwardRef, useState } from 'react';
import { DEMO, SERVICES, USE_CASES } from '../data/works';

function Demo() {
  const [state, setState] = useState<'idle' | 'loading' | 'loaded'>('idle');
  return (
    <div className="demo reveal">
      <div className={`demo__frame is-${state}`}>
        <img src={DEMO.poster} alt={DEMO.alt} width={755} height={960} loading="lazy" decoding="async" />
        <span className="demo__tag">Gaussian splat · live in browser</span>
        {state === 'idle' && (
          <button className="demo__play" type="button" onClick={() => setState('loading')}>
            <span className="demo__icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg></span>
            <span className="demo__label">Load the 3D demo</span>
            <span className="demo__hint">Best on Wi-Fi</span>
          </button>
        )}
        {state !== 'idle' && (
          <iframe src={DEMO.src} title="3D campus courtyard demo" allow="fullscreen; xr-spatial-tracking"
            onLoad={() => setState('loaded')} />
        )}
      </div>
      <div className="demo__bar">
        <span>Drag to look around · Scroll or pinch to zoom</span>
        <a href={DEMO.src} target="_blank" rel="noopener">Open full screen <span aria-hidden="true">↗</span></a>
      </div>
    </div>
  );
}

const Works = forwardRef<HTMLElement, { onPick: (interest: string) => void }>(function Works({ onPick }, ref) {
  return (
    <section className="works" id="work" ref={ref} aria-labelledby="work-title">
      <div className="works__intro wrap">
        <p className="kicker">The work</p>
        <h2 id="work-title">Walk a real campus courtyard.</h2>
        <p className="lead">Captured with Gaussian splatting and running right in your browser. In a full LAZT tour, students explore spaces like this as your mascot, with tour stops, quests, and next steps built in.</p>
      </div>

      <div className="works__body">
        <div className="wrap works__grid">
          <Demo />
          <div className="services">
            {SERVICES.map(s => (
              <article key={s.title} className="card service reveal">
                <p className="card__k">{s.k}</p>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
                <ul className="tags">{s.tags.map(t => <li key={t}>{t}</li>)}</ul>
                <a className="link" href="#contact" onClick={() => onPick(s.cta.interest)}>{s.cta.label} <span aria-hidden="true">→</span></a>
              </article>
            ))}
          </div>
        </div>

        <div className="wrap">
          <div className="section__head reveal">
            <p className="kicker">Beyond admissions</p>
            <h2>One campus, four teams.</h2>
          </div>
          <div className="cards cards--4 reveal">
            {USE_CASES.map(u => (
              <article key={u.k} className="card">
                <p className="card__k">{u.k}</p>
                <h3>{u.t}</h3>
                <p>{u.d}</p>
              </article>
            ))}
          </div>
          <p className="fine reveal">Features vary by pilot scope. Also available: browser walkthrough links, website embeds, and video flythroughs.</p>
        </div>
      </div>
    </section>
  );
});

export default Works;
