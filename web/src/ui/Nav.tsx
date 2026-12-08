import { useEffect, useState } from 'react';

const LINKS = [
  { href: '#tour', label: 'How it works' },
  { href: '#work', label: 'Work' },
  { href: '#faq', label: 'FAQ' },
  { href: '#contact', label: 'Contact' },
];

export function Brand() {
  return (
    <a className="brand" href="#top" aria-label="LAZT Studios, back to top">
      <span className="brand__mark">LAZT</span><span className="brand__sub">Studios</span>
    </a>
  );
}

export default function Nav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(scrollY > 12);
    on();
    addEventListener('scroll', on, { passive: true });
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    addEventListener('keydown', key);
    return () => { removeEventListener('scroll', on); removeEventListener('keydown', key); };
  }, []);
  useEffect(() => { document.body.style.overflow = open ? 'hidden' : ''; }, [open]);

  return (
    <>
      <header className={`nav${scrolled ? ' is-scrolled' : ''}${open ? ' is-open' : ''}`} id="top">
        <div className="nav__inner wrap">
          <Brand />
          <nav className="nav__links" aria-label="Primary">
            {LINKS.map(l => <a key={l.href} href={l.href}>{l.label}</a>)}
          </nav>
          <a className="btn btn--sm nav__cta" href="#contact">Book a walkthrough <span aria-hidden="true">→</span></a>
          <button className="nav__toggle" type="button" aria-expanded={open} aria-controls="menu"
            aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(o => !o)}><span /><span /></button>
        </div>
      </header>
      <div className="menu" id="menu" hidden={!open} onClick={e => { if ((e.target as HTMLElement).closest('a')) setOpen(false); }}>
        <nav className="wrap menu__inner" aria-label="Menu">
          {LINKS.map(l => <a key={l.href} className="menu__link" href={l.href}>{l.label}</a>)}
          <a className="btn menu__cta" href="#contact">Book a walkthrough <span aria-hidden="true">→</span></a>
        </nav>
      </div>
    </>
  );
}
