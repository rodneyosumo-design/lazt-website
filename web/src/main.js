import './style.css';
import logo from './logo.json';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const small = coarse || Math.min(screen.width, screen.height) < 700 || (navigator.deviceMemory || 8) < 4;
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), lerp = (a, b, t) => a + (b - a) * t;
const ss = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* ---------- loading ---------- */
const plays = $$('[data-play]');
const setPlay = (text, p) => plays.forEach((b) => { $('[data-play-label]', b).textContent = text; b.style.setProperty('--p', `${p}%`); });
let world = null;

async function start() {
  try {
    const { createWorld } = await import('./world.js');
    world = createWorld($('#world'), {
      small, reduced,
      onProgress: (p) => setPlay(`Loading the courtyard ${Math.round(p * 100)}%`, Math.round(p * 100)),
      onReady: () => { root.classList.add('live'); setPlay('Play the courtyard', 100); plays.forEach((b) => { b.disabled = false; }); onScroll(); },
      onFind, onWin,
    });
    if (import.meta.env.DEV) window.__world = world;
    measure();
    onScroll();
    requestAnimationFrame(overlay);
  } catch (err) {
    // No WebGL: the page still works, with a still image behind it.
    console.warn('3D courtyard unavailable', err);
    root.classList.add('no3d');
    plays.forEach((b) => b.remove());
  }
}

/* ---------- scroll to tour position ---------- */
const cards = $$('.card'), stops = $$('[data-stop]'), tour = $('#tour'), after = $('.try'), phone = $('.phone'), tags = $$('.tags p');
let centers = [];
function measure() {
  centers = stops.map((s) => s.offsetTop + s.offsetHeight / 2);
  centers[0] = innerHeight / 2;
  cards.forEach((c) => c.style.setProperty('--h', `${c.offsetHeight}px`));
  const H = $('#world').clientHeight || innerHeight, copy = $('.hero-copy');
  const tops = [copy.offsetTop, ...cards.map((c) => innerHeight - c.offsetHeight - 18)];
  world?.setLift(tops.map((t) => 0.5 - (82 + t) / 2 / H));
}
function onScroll() {
  const y = scrollY + innerHeight / 2;
  let t = 0;
  for (let i = 0; i < centers.length - 1; i++) if (y > centers[i]) t = i + clamp((y - centers[i]) / (centers[i + 1] - centers[i]));
  const covered = (after.offsetParent ? after : $('#work')).getBoundingClientRect().top;
  root.classList.toggle('solid', covered < 70);
  world?.setScroll(t);
  world?.setActive(root.classList.contains('playing') || covered > 0);
}
const HOTSPOTS = [[-8.5, 7], [12.5, -6], [3, -4.5], [16, 8]];
function overlay() {
  requestAnimationFrame(overlay);
  if (!world || world.mode === 'play') return;
  const t = world.shown, W = innerWidth, H = $('#world').clientHeight, tall = W / H < 0.85;
  const leaving = clamp((innerHeight - after.getBoundingClientRect().top) / 200);
  const k = Math.min(ss(t, 2.4, 2.86), 1 - ss(t, 3.14, 3.55));
  phone.style.visibility = k > 0.001 ? 'visible' : 'hidden';
  if (k > 0.001) {
    const h1 = tall ? Math.min(innerHeight - cards[2].offsetHeight - 146, 520) : Math.min(H * 0.78, 680), w1 = h1 * (tall ? 0.56 : 0.475);
    const w = lerp(W * 1.1, w1, k), h = lerp(H * 1.1, h1, k), cx = tall ? W / 2 : W * lerp(0.5, 0.72, k), cy = tall ? lerp(H / 2, 92 + h1 / 2, k) : H * 0.5;
    phone.style.width = `${w}px`; phone.style.height = `${h}px`;
    phone.style.transform = `translate(${cx - w / 2}px,${cy - h / 2}px)`;
    for (const c of phone.children) c.style.opacity = ss(k, 0.8, 1);
  }
  const show = ss(t, 3.7, 3.95) * (1 - leaving);
  tags.forEach((el, i) => {
    el.style.opacity = show;
    if (!show) return;
    const p = world.project(HOTSPOTS[i][0], 0, HOTSPOTS[i][1]);
    const x = clamp(p.x - el.offsetWidth / 2, 12, W - el.offsetWidth - 12);
    // On phones the card sits below the map, so keep every tag clear of it.
    const y = tall ? Math.min(p.y - el.offsetHeight / 2, innerHeight - cards[3].offsetHeight - 30 - el.offsetHeight) : p.y - el.offsetHeight / 2;
    el.style.transform = `translate(${x}px,${y}px)`;
  });
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { measure(); onScroll(); });
document.fonts?.ready.then(() => { measure(); onScroll(); });
measure();

/* ---------- play mode ---------- */
const ui = $('.play'), hint = $('.hint'), win = $('.win'), found = $('.found'), stick = $('.stick'), knob = $('.stick i');
found.innerHTML = logo.lazt.map((g) => {
  const xs = g.o.map((p) => p[0]), ys = g.o.map((p) => p[1]), x = Math.min(...xs), y = Math.min(...ys);
  const d = [g.o, ...g.h].map((l) => `M${l.map((p) => p.join(' ')).join('L')}Z`).join('');
  return `<svg viewBox="${x} ${y} ${Math.max(...xs) - x} ${Math.max(...ys) - y}" aria-hidden="true"><path fill-rule="evenodd" d="${d}"/></svg>`;
}).join('');
let returnFocus = null, keepScroll = 0;
if (coarse) root.classList.add('touch');

const say = (text, ms = 6000) => { hint.textContent = text; hint.classList.remove('off'); clearTimeout(say.t); say.t = setTimeout(() => hint.classList.add('off'), ms); };
function enter(e) {
  if (!world?.ready) return;
  returnFocus = e.currentTarget; keepScroll = scrollY;
  root.classList.add('playing'); ui.hidden = false; win.hidden = true;
  $$('svg', found).forEach((s) => s.classList.remove('got'));
  found.setAttribute('aria-label', 'Letters found: 0 of 4');
  world.setActive(true); world.play();
  say(coarse ? 'Find the four letters. Drag to look around.' : 'Find the four letters. WASD or arrows to walk, drag to look, space to jump.', 9000);
  (coarse ? ui : $('#exit')).focus({ preventScroll: true });
}
function leave(target) {
  world.exit(); keys.clear();
  root.classList.remove('playing'); ui.hidden = true;
  scrollTo({ top: keepScroll, behavior: 'instant' });
  onScroll();
  if (target) $(target).scrollIntoView(); else returnFocus?.focus({ preventScroll: true });
}
function onFind(i, n) {
  $$('svg', found)[i].classList.add('got');
  found.setAttribute('aria-label', `Letters found: ${n} of 4`);
  if (n < 4) say(n === 3 ? 'One letter left.' : `${4 - n} letters left.`, 3000);
}
function onWin() { hint.classList.add('off'); setTimeout(() => { if (root.classList.contains('playing')) { win.hidden = false; $('#win-book').focus(); } }, 1900); }
plays.forEach((b) => b.addEventListener('click', enter));
$('#exit').addEventListener('click', () => leave());
$('#win-book').addEventListener('click', () => leave('#contact'));
$('#win-stay').addEventListener('click', () => { win.hidden = true; });

const keys = new Set();
const MAP = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
const applyKeys = () => { world.input.x = (keys.has('l') ? 1 : 0) - (keys.has('r') ? 1 : 0); world.input.y = (keys.has('u') ? 1 : 0) - (keys.has('d') ? 1 : 0); };
addEventListener('keydown', (e) => {
  if (ui.hidden) return;
  if (e.code === 'Escape') return leave();
  if (e.code === 'Tab') {
    const f = $$('button', ui).filter((b) => b.offsetParent), i = f.indexOf(document.activeElement);
    e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length]?.focus(); return;
  }
  if (!win.hidden) return;
  if (MAP[e.code]) { keys.add(MAP[e.code]); applyKeys(); e.preventDefault(); }
  if (e.code === 'Space') { world.input.jump = true; e.preventDefault(); }
});
addEventListener('keyup', (e) => {
  if (ui.hidden) return;
  if (MAP[e.code]) { keys.delete(MAP[e.code]); applyKeys(); }
  if (e.code === 'Space' && win.hidden) e.preventDefault();
});
addEventListener('blur', () => { keys.clear(); if (world) world.input.x = world.input.y = 0; });

const drag = new Map();
ui.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button,.win')) return;
  const isStick = !!e.target.closest('.stick');
  drag.set(e.pointerId, { stick: isStick, x: e.clientX, y: e.clientY });
  ui.setPointerCapture(e.pointerId);
  if (isStick) moveStick(e);
});
function moveStick(e) {
  const r = stick.getBoundingClientRect();
  let x = (e.clientX - r.left - r.width / 2) / 46, y = (e.clientY - r.top - r.height / 2) / 46;
  const m = Math.max(Math.hypot(x, y), 1); x /= m; y /= m;
  knob.style.transform = `translate(${x * 40}px,${y * 40}px)`;
  world.input.x = -x; world.input.y = -y;
}
ui.addEventListener('pointermove', (e) => {
  const d = drag.get(e.pointerId);
  if (!d) return;
  if (d.stick) return moveStick(e);
  world.look.yaw -= (e.clientX - d.x) * 0.0052;
  world.look.pitch = clamp(world.look.pitch + (e.clientY - d.y) * 0.004, 0.02, 1.1);
  d.x = e.clientX; d.y = e.clientY;
});
const up = (e) => { const d = drag.get(e.pointerId); drag.delete(e.pointerId); if (d?.stick) { knob.style.transform = ''; world.input.x = world.input.y = 0; } };
ui.addEventListener('pointerup', up);
ui.addEventListener('pointercancel', up);
$('.jump').addEventListener('pointerdown', (e) => { e.preventDefault(); world.input.jump = true; });

/* ---------- contact form ---------- */
const form = $('#form'), status = $('#form-status');
$$('[data-interest]').forEach((a) => a.addEventListener('click', () => { $(`input[value="${a.dataset.interest}"]`, form).checked = true; }));
const MAIL = 'rodney@laztstudios.com';
function report(text, after) {
  status.textContent = text;
  if (after === undefined) return;
  const a = document.createElement('a');
  a.href = `mailto:${MAIL}`; a.textContent = MAIL;
  status.append(' ', a, after);
}
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const v = Object.fromEntries(new FormData(form)), btn = $('button', form);
  const badName = !v.name.trim(), badMail = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email);
  form.elements.name.setAttribute('aria-invalid', badName); form.elements.email.setAttribute('aria-invalid', badMail);
  if (badName || badMail) {
    status.textContent = badName ? 'Add your name so we know who to reply to.' : 'Enter a valid email so we can reply.';
    (badName ? form.elements.name : form.elements.email).focus();
    return;
  }
  if (v._honey) return;
  delete v._honey;
  btn.disabled = true; report('Sending…');
  // The form service is sometimes slow: it has taken most of a minute to answer.
  const slow = setTimeout(() => report('Still sending. This can take up to a minute, so please keep this page open.'), 8000);
  const stop = new AbortController(), limit = setTimeout(() => stop.abort(), 90000);
  try {
    const r = await fetch(`https://formsubmit.co/ajax/${MAIL}`, {
      method: 'POST', signal: stop.signal, headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ ...v, _subject: `Lazt site: ${v.interest}${v.organization ? ` · ${v.organization}` : ''}`, _replyto: v.email, _template: 'table', _captcha: 'false' }),
    });
    const ok = r.ok ? String(JSON.parse(await r.text())?.success) : 'false';
    if (ok === 'true') { form.reset(); report('Thanks. Your message is on its way and we’ll reply by email.'); }
    else if (ok === 'false') report('That didn’t send. Please email', ' instead.');
    else throw new SyntaxError('unclear reply');
  } catch (err) {
    // A TypeError means the request failed. Anything else (timeout, unreadable reply) may still have been delivered.
    if (err instanceof TypeError) report('That didn’t send. Please email', ' instead.');
    else report('We couldn’t confirm that your message arrived. To be safe, please email', '.');
  }
  clearTimeout(slow); clearTimeout(limit);
  btn.disabled = false;
});

start();
