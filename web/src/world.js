import * as THREE from 'three';
import { SparkRenderer, SplatMesh, dyno } from '@sparkjsdev/spark';
import logo from './logo.json';
import { ground, walkable } from './ground.js';
import { makeMascot } from './mascot.js';

const SKY = new THREE.Color('#8eb5db');
const BLUE = '#8eb5db';
const LETTER_BLUE = '#6ea6e0';
const RED = '#d22f27';
const { lerp, clamp, smoothstep } = THREE.MathUtils;

/* ---------- Scan shader: point-cloud reveal, heatmap, contact shadows ---------- */
const U = {
  reveal: dyno.dynoFloat(0),
  heat: dyno.dynoFloat(0),
  hero: dyno.dynoVec4(new THREE.Vector4(0, 0, 0, 0)),
  l0: dyno.dynoVec4(new THREE.Vector4()),
  l1: dyno.dynoVec4(new THREE.Vector4()),
  l2: dyno.dynoVec4(new THREE.Vector4()),
  l3: dyno.dynoVec4(new THREE.Vector4()),
};
// Where the sample heatmap is hottest: x, z, radius (m), weight.
export const HOT = [
  [-8.5, 7, 5.5, 1],
  [12.5, -6, 5, 0.85],
  [3, -4.5, 4.5, 0.6],
  [16, 8, 3.8, 0.5],
];
const hotGLSL = HOT.map(([x, z, r, w]) => `h += ${w.toFixed(2)} * exp(-dot(p.xz - vec2(${x.toFixed(1)}, ${z.toFixed(1)}), p.xz - vec2(${x.toFixed(1)}, ${z.toFixed(1)})) / ${(r * r).toFixed(1)});`).join('\n');

const scanModifier = dyno.dynoBlock({ gsplat: dyno.Gsplat }, { gsplat: dyno.Gsplat }, ({ gsplat }) => {
  const d = new dyno.Dyno({
    inTypes: { gsplat: dyno.Gsplat, reveal: 'float', heat: 'float', hero: 'vec4', l0: 'vec4', l1: 'vec4', l2: 'vec4', l3: 'vec4' },
    outTypes: { gsplat: dyno.Gsplat },
    globals: () => [dyno.unindent(`
      float laztHash(int n) { uint h = uint(n) * 2654435761u; h ^= h >> 15; h *= 2246822519u; h ^= h >> 13; return float(h >> 8) / 16777216.0; }
      float laztBlob(vec3 p, vec4 s) {
        if (s.w <= 0.0) return 0.0;
        vec2 q = p.xz - s.xz;
        return exp(-dot(q, q) / (s.w * s.w)) * (1.0 - smoothstep(0.25, 0.8, abs(p.y - s.y)));
      }
    `)],
    statements: ({ inputs: i, outputs: o }) => dyno.unindentLines(`
      ${o.gsplat} = ${i.gsplat};
      {
        vec3 p = ${i.gsplat}.center;
        vec3 c = ${i.gsplat}.rgba.rgb;
        float n = laztHash(${i.gsplat}.index);
        float r = length(p.xz - vec2(3.0, 4.0)) + n * 5.0;
        float front = ${i.reveal} * 60.0;
        float solid = 1.0 - smoothstep(front - 5.0, front, r);
        float wave = smoothstep(front - 6.0, front - 1.0, r) * (1.0 - smoothstep(front - 1.0, front + 2.0, r)) * step(0.001, ${i.reveal}) * step(${i.reveal}, 0.999);
        float dotSize = 0.03 + 0.03 * n;
        ${o.gsplat}.scales = mix(vec3(dotSize), ${i.gsplat}.scales, solid);
        c = mix(mix(vec3(1.0), c, 0.55), c, solid) + wave * vec3(0.35, 0.4, 0.45);
        float keep = mix(step(0.12, n), 1.0, solid);
        ${o.gsplat}.rgba.a = mix(0.95, ${i.gsplat}.rgba.a, solid) * keep;

        float sh = laztBlob(p, ${i.hero}) + laztBlob(p, ${i.l0}) + laztBlob(p, ${i.l1}) + laztBlob(p, ${i.l2}) + laztBlob(p, ${i.l3});
        c *= 1.0 - 0.62 * min(sh, 1.0);

        if (${i.heat} > 0.0) {
          float h = 0.0;
          ${hotGLSL}
          h = clamp(h, 0.0, 1.0);
          float low = 1.0 - smoothstep(0.1, 1.1, p.y);
          vec3 ramp = h < 0.5 ? mix(vec3(0.16, 0.38, 0.86), vec3(1.0, 0.82, 0.25), h * 2.0) : mix(vec3(1.0, 0.82, 0.25), vec3(0.90, 0.16, 0.12), h * 2.0 - 1.0);
          float grey = dot(c, vec3(0.3, 0.6, 0.1));
          vec3 toned = mix(vec3(grey) * vec3(0.75, 0.85, 1.0), ramp * (0.55 + grey), low * smoothstep(0.04, 0.3, h));
          c = mix(c, toned, ${i.heat});
        }
        ${o.gsplat}.rgba.rgb = c;
      }
    `),
  });
  return { gsplat: d.apply({ gsplat, ...U }).gsplat };
});

/* ---------- The Lazt letters, inflated from the hand-drawn logo ---------- */
const LS = 0.03; // metres per logo pixel
function letterGeometry(glyph, height) {
  const S = LS; // logo pixels -> letter units
  const toV = ([x, y]) => new THREE.Vector2(x * S, -y * S);
  const shape = new THREE.Shape();
  shape.setFromPoints(glyph.o.map(toV));
  shape.closePath();
  glyph.h.forEach((h) => shape.holes.push(new THREE.Path(h.map(toV))));
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.7, bevelEnabled: true, bevelThickness: 0.5, bevelSize: 0.3, bevelOffset: -0.3, bevelSegments: 8, curveSegments: 1 });
  g.computeBoundingBox();
  const b = g.boundingBox;
  const info = { cx: (b.min.x + b.max.x) / 2, base: b.min.y, h: b.max.y - b.min.y, w: b.max.x - b.min.x };
  g.translate(-info.cx, -info.base, -0.35);
  if (height) g.scale(height / info.h, height / info.h, height / info.h);
  return { g, info };
}

export const LETTERS = ['L', 'a', 'z', 't'];
// Hiding places in play mode (x, z), all on walkable ground.
const HIDE = [[-10.5, -12], [18.5, 11], [15.5, -11], [-2, 21]];

const smooth = (t) => t * t * (3 - 2 * t);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- Camera shots along the scroll ---------- */
const SHOTS = {
  wide: [
    { p: V(-23, 6.2, 16), t: V(2.5, 4.4, 3), side: -0.2 },      // hero
    { p: V(-31, 21, 25), t: V(4, 1.5, 1.5), side: -0.15 },            // capture
    { p: V(-8.5, 3.3, 16), t: V(6, 1.0, 0.5), side: -0.2 },       // build
    { p: V(1.2, 2.7, 6.4), t: V(9.2, 0.35, -4.6), side: -0.22 },           // launch
    { p: V(-3, 37, 9), t: V(3.5, -1, 2), side: -0.2 },             // measure
  ],
  tall: [
    { p: V(-30.5, 8, 19.5), t: V(2.5, 3.4, 3.4), side: 0, lift: 0.19 },
    { p: V(-38, 30, 31), t: V(5, 1, 1), side: 0, lift: 0.19 },
    { p: V(-9.5, 3.6, 16.8), t: V(-0.5, 0.9, 7), side: 0, lift: 0.2 },
    { p: V(0.6, 3.2, 7.2), t: V(8.6, 0.2, -3.6), side: 0, lift: 0.155 },
    { p: V(-2.5, 60, 9), t: V(2.6, -1, 1.6), side: 0, lift: 0.17 },
  ],
};

export function createWorld(canvas, { small, reduced, onProgress, onReady, onFind, onWin }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  let dpr = Math.min(devicePixelRatio, small ? 1.6 : 1.5);
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene();
  scene.background = SKY;
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 300);
  const spark = new SparkRenderer({ renderer, maxStdDev: small ? Math.sqrt(6) : Math.sqrt(8), minSortIntervalMs: small ? 60 : 0 });
  scene.add(spark);

  scene.add(new THREE.HemisphereLight('#eaf4ff', '#6f8a52', 2.1));
  const sun = new THREE.DirectionalLight('#fff3df', 2.6);
  sun.position.set(-14, 22, 18);
  scene.add(sun);

  /* scan */
  const scan = new SplatMesh({
    url: `${import.meta.env.BASE_URL}scene/courtyard-${small ? 'lo' : 'hi'}.sog`,
    worldModifier: scanModifier,
    onProgress: (e) => e.lengthComputable && onProgress(e.loaded / e.total),
  });
  scan.quaternion.set(1, 0, 0, 0);
  scan.scale.setScalar(6);
  scene.add(scan);
  let ready = false, revealT = 0;
  scan.initialized.then(() => { ready = true; onReady(); });

  /* letters */
  const letterMat = new THREE.MeshPhysicalMaterial({ color: LETTER_BLUE, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.35 });
  const all = logo.lazt.flatMap((g) => g.o);
  const midX = (Math.min(...all.map((p) => p[0])) + Math.max(...all.map((p) => p[0]))) / 2;
  const facing = -1.13; // letters look back at the hero camera
  const right = V(Math.cos(facing), 0, -Math.sin(facing));
  const letters = logo.lazt.map((glyph, i) => {
    const { g, info } = letterGeometry(glyph);
    const m = new THREE.Mesh(g, letterMat);
    const off = info.cx - midX * LS;
    const home = V(2.5, 0, 3.4).addScaledVector(right, off * 1.08);
    home.y = ground(home.x, home.z) - 0.05;
    const [hx, hz] = HIDE[i];
    const hide = V(hx, ground(hx, hz), hz);
    m.position.copy(home);
    m.rotation.y = facing;
    scene.add(m);
    return { m, home, hide, info, found: false, k: 0, pop: 0, lift: Math.random() * 6 };
  });
  const shadowU = [U.l0, U.l1, U.l2, U.l3];

  /* tour trail + stop marker */
  const trail = new THREE.Group();
  const path = new THREE.CatmullRomCurve3([[-7, 14], [-3.5, 10], [1.5, 6.5], [6, 1], [9.5, -4.5], [12.5, -7]].map(([x, z]) => V(x, ground(x, z), z)));
  const dotG = new THREE.CylinderGeometry(0.13, 0.13, 0.03, 20);
  const dotM = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const dots = [];
  for (let i = 0; i < 24; i++) {
    const m = new THREE.Mesh(dotG, dotM);
    path.getPointAt(i / 23, m.position);
    m.position.y = ground(m.position.x, m.position.z) + 0.07;
    trail.add(m); dots.push(m);
  }
  const stop = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.07, 10, 48), new THREE.MeshBasicMaterial({ color: RED }));
  ring.rotation.x = Math.PI / 2;
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 18), new THREE.MeshStandardMaterial({ color: RED, roughness: 0.4 }));
  const pinTip = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.5, 20), pin.material);
  pinTip.rotation.x = Math.PI; pinTip.position.y = -0.38;
  const pinG = new THREE.Group(); pinG.add(pin, pinTip);
  stop.add(ring, pinG);
  const end = path.getPointAt(1);
  stop.position.copy(end); stop.position.y = ground(end.x, end.z) + 0.12;
  trail.add(stop);
  scene.add(trail);

  /* mascot */
  const mascot = makeMascot(BLUE, RED);
  scene.add(mascot.root);

  /* confetti */
  const CN = 160, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.26), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), CN);
  const cs = [...Array(CN)].map(() => ({ p: V(0, -50, 0), v: V(0, 0, 0), r: Math.random() * 6 }));
  const cc = ['#ffffff', RED, LETTER_BLUE, '#f5c542'];
  cs.forEach((_, i) => conf.setColorAt(i, new THREE.Color(cc[i % 4])));
  conf.frustumCulled = false; conf.visible = false;
  let confT = 0;
  scene.add(conf);
  function burst(at) {
    conf.visible = true; confT = 4;
    cs.forEach((c) => { c.p.copy(at).add(V(0, 1.5, 0)); c.v.set((Math.random() - 0.5) * 9, 5 + Math.random() * 6, (Math.random() - 0.5) * 9); });
  }

  /* ---------- state ---------- */
  let mode = 'tour', scroll = 0, shown = 0, W = 1, H = 1, tall = false, active = true;
  const cam = { p: SHOTS.wide[0].p.clone(), t: SHOTS.wide[0].t.clone(), side: 0, lift: 0 };
  const hero = { p: V(-7, 0, 14), vy: 0, yaw: 2.4, speed: 0, air: false };
  const look = { yaw: 0, pitch: 0.24 };
  const input = { x: 0, y: 0, jump: false };
  const tmp = V(0, 0, 0), tmp2 = V(0, 0, 0), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), ONE = V(1, 1, 1);

  function resize() {
    W = innerWidth; H = canvas.clientHeight || innerHeight; tall = W / H < 0.85;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.fov = tall ? 50 : 42;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  const band = (t, a, b, c, d) => clamp(Math.min((t - a) / (b - a), (d - t) / (d - c)), 0, 1);
  let lastKey = '';
  function setUniforms(reveal, heat) {
    U.reveal.value = reveal;
    U.heat.value = heat;
    const m = mascot.root;
    U.hero.value.set(m.position.x, ground(m.position.x, m.position.z), m.position.z, m.visible ? 0.62 * m.scale.x : 0);
    letters.forEach((l, i) => {
      const s = l.m.scale.x;
      shadowU[i].value.set(l.m.position.x, ground(l.m.position.x, l.m.position.z), l.m.position.z, l.m.visible ? Math.max(l.info.w * 0.52 * s, 0.01) : 0);
    });
    const key = [reveal, heat, ...U.hero.value.toArray(), ...shadowU.flatMap((u) => u.value.toArray())].map((v) => v.toFixed(2)).join();
    if (key !== lastKey) { lastKey = key; scan.updateVersion(); }
  }

  function tourFrame(dt, time) {
    shown = reduced ? scroll : lerp(shown, scroll, 1 - Math.exp(-dt * 5));
    const S = tall ? SHOTS.tall : SHOTS.wide;
    const i = clamp(Math.floor(shown), 0, S.length - 2), f = smooth(clamp(shown - i, 0, 1));
    const a = S[i], b = S[i + 1];
    const k = reduced ? 1 : 1 - Math.exp(-dt * 7);
    cam.p.lerp(tmp.lerpVectors(a.p, b.p, f), k);
    cam.t.lerp(tmp2.lerpVectors(a.t, b.t, f), k);
    cam.side = lerp(cam.side, lerp(a.side, b.side, f), k);
    cam.lift = lerp(cam.lift, lerp(a.lift || 0, b.lift || 0, f), k);
    camera.position.copy(cam.p);
    if (!reduced) { camera.position.x += Math.sin(time * 0.17) * 0.5; camera.position.y += Math.sin(time * 0.23) * 0.18; }
    camera.lookAt(cam.t);

    // Capture: the courtyard falls back to raw points, then resolves again as you scroll.
    let reveal = revealT;
    if (shown > 0.3 && shown < 1.75) reveal = Math.min(revealT, shown < 0.75 ? 1 - smoothstep(shown, 0.3, 0.7) : smoothstep(shown, 0.75, 1.62) * 1);
    const heat = smoothstep(shown, 3.35, 3.85);

    // Letters stand in the hero, then sink away once the tour starts.
    letters.forEach((l, n) => {
      const up = clamp(revealT * 3.2 - 0.5 - n * 0.28, 0, 1) * (1 - smoothstep(shown, 0.3 + n * 0.07, 0.62 + n * 0.07));
      l.k = reduced ? up : lerp(l.k, up, 1 - Math.exp(-dt * 9));
      const s = l.k < 0.01 ? 0 : l.k * (1 + Math.sin(l.k * Math.PI) * 0.16);
      l.m.visible = s > 0;
      l.m.scale.set(s || 0.001, (s || 0.001) * (1 + (reduced ? 0 : Math.sin(time * 1.4 + l.lift) * 0.012)), s || 0.001);
      l.m.position.copy(l.home);
      l.m.rotation.y = facing;
    });

    // Build + launch: the character auto-walks the trail.
    const on = band(shown, 1.35, 1.7, 3.3, 3.6);
    trail.visible = on > 0;
    dots.forEach((d, n) => d.scale.setScalar(Math.max(clamp(on * 2.2 - n * 0.05, 0, 1), 0.001)));
    stop.scale.setScalar(Math.max(on, 0.001));
    pinG.position.y = 1.55 + (reduced ? 0 : Math.sin(time * 2.4) * 0.1);
    mascot.root.visible = on > 0;
    mascot.root.scale.setScalar(Math.max(on, 0.001));
    const u = clamp((shown - 1.45) / 2.05, 0, 0.94);
    path.getPointAt(u, tmp);
    const target = Math.atan2(path.getTangentAt(u, tmp2).x, tmp2.z);
    const moved = Math.hypot(tmp.x - mascot.root.position.x, tmp.z - mascot.root.position.z) / Math.max(dt, 0.001);
    mascot.root.position.set(tmp.x, ground(tmp.x, tmp.z), tmp.z);
    mascot.root.rotation.y = target;
    mascot.animate(dt, Math.min(moved, 5), false, time);
    setUniforms(reveal, heat);
  }

  function playFrame(dt, time) {
    // Move relative to the camera; slide along anything solid.
    const mag = Math.min(Math.hypot(input.x, input.y), 1);
    if (mag > 0.08) {
      const a = Math.atan2(input.x, input.y) + look.yaw;
      let d = a - hero.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      hero.yaw += d * (1 - Math.exp(-dt * 12));
      hero.speed = lerp(hero.speed, 5.6 * mag, 1 - Math.exp(-dt * 8));
      const dx = Math.sin(a) * hero.speed * dt, dz = Math.cos(a) * hero.speed * dt;
      if (walkable(hero.p.x + dx, hero.p.z)) hero.p.x += dx;
      if (walkable(hero.p.x, hero.p.z + dz)) hero.p.z += dz;
      look.yaw += Math.sin(a - look.yaw) * dt * 0.55 * mag;
    } else hero.speed = lerp(hero.speed, 0, 1 - Math.exp(-dt * 12));
    const g = ground(hero.p.x, hero.p.z);
    if (input.jump && !hero.air) { hero.vy = 5.4; hero.air = true; }
    input.jump = false;
    if (hero.air) { hero.vy -= 15 * dt; hero.p.y += hero.vy * dt; if (hero.p.y <= g) { hero.p.y = g; hero.air = false; } } else hero.p.y = lerp(hero.p.y, g, 1 - Math.exp(-dt * 14));
    mascot.root.visible = true; mascot.root.scale.setScalar(1);
    mascot.root.position.copy(hero.p); mascot.root.rotation.y = hero.yaw;
    mascot.animate(dt, hero.speed, hero.air, time);

    letters.forEach((l, n) => {
      if (!l.found) {
        l.k = lerp(l.k, 1, 1 - Math.exp(-dt * 3));
        const s = lerp(l.fromS, 1.5 / l.info.h, l.k);
        l.m.visible = true; l.m.scale.setScalar(s);
        tmp.lerpVectors(l.from, l.hide, l.k); tmp.y += Math.sin(l.k * Math.PI) * 7 + 0.45 + Math.sin(time * 2 + n) * 0.12;
        l.m.position.copy(tmp);
        l.m.rotation.y = time * 1.3 + n;
        if (l.k > 0.95 && Math.hypot(hero.p.x - l.hide.x, hero.p.z - l.hide.z) < 1.5) {
          l.found = true; l.k = 0; l.from.copy(l.m.position); l.fromS = s;
          const count = letters.filter((q) => q.found).length;
          onFind(n, count);
          if (count === 4) { burst(hero.p); onWin(); }
        }
      } else {
        // Found letters fly home and stand back up on the lawn.
        l.k = lerp(l.k, 1, 1 - Math.exp(-dt * 2.4));
        l.m.scale.setScalar(lerp(l.fromS, 1, l.k));
        l.m.position.lerpVectors(l.from, l.home, l.k); l.m.position.y += Math.sin(l.k * Math.PI) * 6;
        l.m.rotation.y = facing + (1 - l.k) * 9;
      }
    });

    const dist = tall ? 7.5 : 6, cp = Math.cos(look.pitch);
    tmp.set(hero.p.x - Math.sin(look.yaw) * dist * cp, hero.p.y + 1.35 + Math.sin(look.pitch) * dist, hero.p.z - Math.cos(look.yaw) * dist * cp);
    tmp.y = Math.max(tmp.y, ground(tmp.x, tmp.z) + 0.6);
    const k = 1 - Math.exp(-dt * 9);
    cam.p.lerp(tmp, k); cam.t.lerp(tmp2.set(hero.p.x, hero.p.y + 1.35, hero.p.z), k);
    cam.side = lerp(cam.side, 0, k); cam.lift = lerp(cam.lift, 0, k);
    camera.position.copy(cam.p); camera.lookAt(cam.t);
    trail.visible = false;
    setUniforms(1, 0);
  }

  /* ---------- loop, with resolution that adapts to the device ---------- */
  let last = performance.now(), slow = 0, fast = 0, frames = 0;
  function frame(now) {
    const raw = (now - last) / 1000; last = now;
    if (!active || document.hidden) return;
    const dt = clamp(raw, 0, 0.05), time = now / 1000;
    if (ready) revealT = reduced ? 1 : Math.min(revealT + dt / 3.4, 1);
    (mode === 'play' ? playFrame : tourFrame)(dt, time);
    if (confT > 0) {
      confT -= dt;
      cs.forEach((c, i) => {
        c.v.y -= 7 * dt; c.v.multiplyScalar(1 - dt * 0.8); c.p.addScaledVector(c.v, dt);
        M4.compose(c.p, Q.setFromEuler(E.set(time * 5 + c.r, c.r, time * 3)), ONE); conf.setMatrixAt(i, M4);
      });
      conf.instanceMatrix.needsUpdate = true;
      if (confT <= 0) conf.visible = false;
    }
    const sx = cam.side * W, sy = cam.lift * H;
    if (Math.abs(sx) + Math.abs(sy) > 0.5) camera.setViewOffset(W, H, sx, sy, W, H); else if (camera.view) camera.clearViewOffset();
    renderer.render(scene, camera);
    if (ready && revealT >= 1 && ++frames > 40) {
      if (raw > 1 / 28) slow++; else if (raw < 1 / 50) slow = Math.max(slow - 0.5, 0);
      if (slow > 25 && dpr > 0.8) { dpr = Math.max(dpr * 0.82, 0.8); renderer.setPixelRatio(dpr); resize(); slow = 0; frames = 0; }
    }
  }
  renderer.setAnimationLoop(frame);

  return {
    setScroll: (t) => { scroll = t; },
    // Portrait screens: keep the subject centred in the space above each card.
    setLift: (v) => { SHOTS.tall.forEach((s, i) => { s.lift = v[i]; }); },
    setActive: (v) => { active = v; },
    look, input, hero,
    get shown() { return shown; },
    get mode() { return mode; },
    get ready() { return ready; },
    letters,
    project(x, y, z) { tmp.set(x, y, z).project(camera); return { x: (tmp.x + 1) / 2 * W, y: (1 - tmp.y) / 2 * H, on: tmp.z < 1 }; },
    play() {
      mode = 'play';
      hero.p.set(-2.5, ground(-2.5, 11), 11); hero.yaw = look.yaw = 2.35; look.pitch = 0.24; hero.speed = 0; hero.air = false;
      letters.forEach((l) => { l.found = false; l.k = 0; l.from = l.home.clone(); l.fromS = l.m.visible ? l.m.scale.x : 0.01; });
    },
    exit() { mode = 'tour'; letters.forEach((l) => { l.k = l.m.scale.x > 0.9 ? 1 : 0; }); Object.assign(input, { x: 0, y: 0, jump: false }); },
    debug: { renderer, scene, camera, scan, get dpr() { return dpr; } },
  };
}
