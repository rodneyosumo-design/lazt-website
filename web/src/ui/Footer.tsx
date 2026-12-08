import { Brand } from './Nav';
import { CONTACT_EMAIL } from '../data/works';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer__inner">
        <div>
          <Brand />
          <p>Playable campus tours and 3D capture.<br />Fairfield, Connecticut.</p>
        </div>
        <nav aria-label="Footer">
          <a href="#tour">How it works</a>
          <a href="#work">Work</a>
          <a href="#faq">FAQ</a>
          <a href="#contact">Contact</a>
        </nav>
        <div className="footer__social">
          <a href={`mailto:${CONTACT_EMAIL}`}>Email</a>
          <a href="https://www.instagram.com/lazt.studios/" target="_blank" rel="noopener">Instagram</a>
          <a href="https://www.tiktok.com/@laztstudios" target="_blank" rel="noopener">TikTok</a>
        </div>
      </div>
      <div className="wrap footer__base">
        <span>© {new Date().getFullYear()} Lazt Studios</span>
        <a href="#top">Back to top ↑</a>
      </div>
    </footer>
  );
}
