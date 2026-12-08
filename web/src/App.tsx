import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { STOPS } from './data/stops';
import { tour } from './scene/tour';
import { LAST } from './scene/focus';
import Nav from './ui/Nav';
import Stops from './ui/Stops';
import Works from './ui/Works';
import Faq from './ui/Faq';
import Contact from './ui/Contact';
import Footer from './ui/Footer';
import { useReveal } from './ui/useReveal';

const Scene = lazy(() => import('./scene/Scene'));

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}

export default function App() {
  const [webgl] = useState(hasWebGL);
  const [active, setActive] = useState(0);
  const [interest, setInterest] = useState('Campus tour pilot');
  const heroRef = useRef<HTMLElement>(null);
  const worksRef = useRef<HTMLElement>(null);
  useReveal();

  // Scroll → tour.progress. Anchors are the hero, each stop panel, and the Works section;
  // being scrolled to anchor k means progress k, linear in between.
  useEffect(() => {
    const panels = () => [heroRef.current, ...document.querySelectorAll<HTMLElement>('.stop'), worksRef.current]
      .filter(Boolean) as HTMLElement[];
    let tops: number[] = [];
    const measure = () => { tops = panels().map(el => el.getBoundingClientRect().top + scrollY); };
    let last = -1;
    const onScroll = () => {
      const y = scrollY;
      let p = 0;
      if (y >= tops[tops.length - 1]) p = tops.length - 1;
      else for (let k = 0; k < tops.length - 1; k++) {
        if (y < tops[k + 1]) { p = k + (y - tops[k]) / Math.max(1, tops[k + 1] - tops[k]); break; }
      }
      tour.progress = Math.max(0, Math.min(LAST, p));
      const r = Math.round(tour.progress);
      const a = r >= 1 && r <= STOPS.length ? r : 0;
      if (a !== last) { last = a; setActive(a); }
    };
    const onResize = () => { measure(); onScroll(); };
    const onPointer = (e: PointerEvent) => {
      tour.pointerX = (e.clientX / innerWidth) * 2 - 1;
      tour.pointerY = (e.clientY / innerHeight) * 2 - 1;
    };
    measure(); onScroll();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onResize);
    addEventListener('pointermove', onPointer, { passive: true });
    const ro = new ResizeObserver(onResize);
    ro.observe(document.body);
    return () => {
      removeEventListener('scroll', onScroll);
      removeEventListener('resize', onResize);
      removeEventListener('pointermove', onPointer);
      ro.disconnect();
    };
  }, []);

  const pick = (v: string) => setInterest(v);

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Nav />

      <div className={`stage${webgl ? '' : ' stage--static'}`} aria-hidden="true">
        {webgl && <Suspense fallback={null}><Scene /></Suspense>}
        <div className="stage__shade" />
      </div>

      <main id="main">
        <section className="hero" ref={heroRef} aria-labelledby="hero-title">
          <div className="wrap hero__inner">
            <p className="kicker">Playable campus tours</p>
            <h1 id="hero-title">Your campus, scanned.<br /><span className="grad">Now they can play it.</span></h1>
            <p className="hero__lede">We turn your real campus into a photoreal 3D world that prospective students explore as your mascot, on their phone. Your story at every stop. Request Info, Visit, and Apply one tap away.</p>
            <div className="actions">
              <a className="btn" href="#tour">Take the tour <span aria-hidden="true">↓</span></a>
              <a className="btn btn--ghost" href="#contact">Book a walkthrough <span aria-hidden="true">→</span></a>
            </div>
          </div>
          <div className="hero__corner">
            <strong>LAZT Studios</strong>
            <span>Gaussian-splat capture · Unreal Engine 5</span>
            <span>Fairfield, Connecticut</span>
          </div>
          <div className="hero__scroll" aria-hidden="true"><span />Scroll to tour</div>
        </section>

        <Stops active={active} />

        <Works ref={worksRef} onPick={pick} />
        <Faq />
        <Contact interest={interest} setInterest={setInterest} />
      </main>

      <Footer />
    </>
  );
}
