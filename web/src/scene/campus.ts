/* A campus hall with a chapel tower, sampled as a cloud of soft points
   (a nod to Gaussian-splat capture). Pure data: no three.js objects here. */

const BLD = 0, EDGE = 1, GROUND = 2, TREE = 3, WALK = 4, DUST = 5, ROOF = 6;
type V = [number, number, number];

export interface CloudData {
  count: number;
  position: Float32Array;
  scatter: Float32Array;
  color: Float32Array;
  seed: Float32Array;   // x: random 0..1, y: size scale
}

export function buildCampus(density = 1): CloudData {
  let s = 20260918;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const rr = (a: number, b: number) => a + (b - a) * rnd();

  const P: number[] = [];
  const K: number[] = [];
  const push = (x: number, y: number, z: number, k: number) => { P.push(x, y, z); K.push(k); };
  const count = (c: number) => Math.max(1, Math.round(c * density));
  const J = 0.018;

  const quad = (o: V, u: V, v: V, c: number, k: number, hole?: (a: number, b: number) => boolean) => {
    for (let i = 0, N = count(c); i < N; i++) {
      const a = rnd(), b = rnd();
      if (hole && hole(a, b)) continue;
      push(o[0] + a * u[0] + b * v[0] + rr(-J, J), o[1] + a * u[1] + b * v[1] + rr(-J, J), o[2] + a * u[2] + b * v[2] + rr(-J, J), k);
    }
  };
  const tri = (p: V, q: V, r: V, c: number, k: number) => {
    for (let i = 0, N = count(c); i < N; i++) {
      let a = rnd(), b = rnd();
      if (a + b > 1) { a = 1 - a; b = 1 - b; }
      push(p[0] + a * (q[0] - p[0]) + b * (r[0] - p[0]), p[1] + a * (q[1] - p[1]) + b * (r[1] - p[1]), p[2] + a * (q[2] - p[2]) + b * (r[2] - p[2]), k);
    }
  };
  const seg = (p: V, q: V, c: number, k: number) => {
    for (let i = 0, N = count(c); i < N; i++) {
      const t = rnd();
      push(p[0] + (q[0] - p[0]) * t + rr(-0.02, 0.02), p[1] + (q[1] - p[1]) * t + rr(-0.02, 0.02), p[2] + (q[2] - p[2]) * t + rr(-0.02, 0.02), k);
    }
  };
  const windows = (cols: number, rows: number, extra?: (a: number, b: number) => boolean) => (a: number, b: number) => {
    if (extra && extra(a, b)) return true;
    const la = (a * cols) % 1, lb = (b * rows) % 1;
    return Math.abs(la - 0.5) < 0.21 && Math.abs(lb - 0.53) < 0.25;
  };

  const D = 52; // points per square unit

  // Main hall: x[-5,5] y[0,3.4] z[-1.6,1.6], pitched roof along x
  const HX = 5, HY = 3.4, HZ = 1.6, RIDGE = 4.9;
  quad([-HX, 0, HZ], [2 * HX, 0, 0], [0, HY, 0], 34 * D, BLD, windows(10, 3, a => Math.abs(a - 0.5) < 0.115));
  quad([-HX, 0, -HZ], [2 * HX, 0, 0], [0, HY, 0], 14 * D, BLD, windows(10, 3));
  quad([-HX, HY, HZ], [2 * HX, 0, 0], [0, RIDGE - HY, -HZ], 22 * D, ROOF);
  quad([-HX, HY, -HZ], [2 * HX, 0, 0], [0, RIDGE - HY, HZ], 12 * D, ROOF);
  for (const sx of [-1, 1]) {
    quad([sx * HX, 0, -HZ], [0, 0, 2 * HZ], [0, HY, 0], 11 * D, BLD, windows(3, 3));
    tri([sx * HX, HY, -HZ], [sx * HX, HY, HZ], [sx * HX, RIDGE, 0], 3 * D, BLD);
  }
  // Edges: eaves, ridge, corners
  seg([-HX, HY, HZ], [HX, HY, HZ], 420, EDGE);
  seg([-HX, RIDGE, 0], [HX, RIDGE, 0], 420, EDGE);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) seg([sx * HX, 0, sz * HZ], [sx * HX, HY, sz * HZ], 140, EDGE);

  // Chapel tower + spire
  const TX = 1.1, TZ0 = 0.4, TZ1 = 2.6, TY = 7.2, APEX = 10.4, TZM = (TZ0 + TZ1) / 2;
  const towerFront = (a: number, b: number) =>
    (Math.abs(a - 0.5) < 0.17 && b < 0.2) ||
    (Math.abs(a - 0.5) < 0.1 && b > 0.28 && b < 0.48) ||
    (b > 0.8 && b < 0.93 && Math.abs(Math.abs(a - 0.5) - 0.21) < 0.1);
  quad([-TX, 0, TZ1], [2 * TX, 0, 0], [0, TY, 0], 16 * D, BLD, towerFront);
  for (const sx of [-1, 1]) quad([sx * TX, HY, TZ0], [0, 0, TZ1 - TZ0], [0, TY - HY, 0], 8 * D, BLD, (a, b) => b > 0.72 && b < 0.88 && Math.abs(a - 0.5) < 0.22);
  quad([-TX, HY, TZ0], [2 * TX, 0, 0], [0, TY - HY, 0], 5 * D, BLD);
  for (const sx of [-1, 1]) for (const z of [TZ0, TZ1]) seg([sx * TX, 0, z], [sx * TX, TY, z], 160, EDGE);
  seg([-TX, TY, TZ1], [TX, TY, TZ1], 90, EDGE);
  const top: V = [0, APEX, TZM];
  const c: V[] = [[-TX, TY, TZ0], [TX, TY, TZ0], [TX, TY, TZ1], [-TX, TY, TZ1]];
  for (let i = 0; i < 4; i++) { tri(c[i], c[(i + 1) % 4], top, 4 * D, ROOF); seg(c[i], top, 90, EDGE); }

  // Side wings, lower, set back
  for (const sx of [-1, 1]) {
    const x0 = sx > 0 ? HX + 0.3 : -HX - 4.3;
    quad([x0, 0, 0.6], [4, 0, 0], [0, 2.2, 0], 10 * D, BLD, windows(5, 2));
    quad([x0, 2.2, 0.6], [4, 0, 0], [0, 0.6, -1.3], 6 * D, ROOF);
    quad([sx > 0 ? x0 + 4 : x0, 0, -2.6], [0, 0, 3.2], [0, 2.2, 0], 4 * D, BLD);
  }

  // Ground: a disk that fades out
  for (let i = 0, N = count(9000); i < N; i++) {
    const r = Math.sqrt(rnd()) * 15, th = rnd() * Math.PI * 2;
    push(Math.cos(th) * r, rr(-0.03, 0.03), Math.sin(th) * r * 0.85 + 1.5, GROUND);
  }
  // Walkways: a path to the tower door and a cross path
  for (let i = 0, N = count(1800); i < N; i++) {
    const z = rr(TZ1 + 0.1, 13), t = (z - TZ1) / 10;
    push(Math.sin(t * Math.PI * 1.1) * 1.3 * t + rr(-0.42, 0.42), 0.02, z, WALK);
  }
  for (let i = 0, N = count(1200); i < N; i++) {
    const x = rr(-12, 12);
    push(x, 0.02, 7.4 + Math.sin(x * 0.28) * 0.6 + rr(-0.38, 0.38), WALK);
  }
  // Trees
  const trees: V[] = [[-7.2, 0, 4.2], [-4.4, 0, 6.2], [4.6, 0, 5.6], [7.6, 0, 3.8], [-9.5, 0, 0.6], [9.7, 0, 0.2], [-2.6, 0, 9.8], [3.4, 0, 10.4]];
  for (const [tx, , tz] of trees) {
    const R = rr(1.1, 1.5), cy = rr(2.4, 3.0);
    seg([tx, 0, tz], [tx, cy - R * 0.55, tz], 34, TREE);
    for (let i = 0, N = count(900); i < N; i++) {
      const u = rr(-1, 1), th = rnd() * Math.PI * 2, r = R * Math.cbrt(rr(0.35, 1)), sq = Math.sqrt(1 - u * u);
      push(tx + Math.cos(th) * sq * r, cy + u * r * 0.85, tz + Math.sin(th) * sq * r, TREE);
    }
  }
  // Floating dust
  for (let i = 0, N = count(1400); i < N; i++) push(rr(-16, 16), rr(0.2, 12), rr(-10, 14), DUST);

  // Colours: cyan → violet by height, like the brand gradient
  const C1: V = [0.133, 0.827, 0.933], C2: V = [0.655, 0.545, 0.98], TEAL: V = [0.2, 0.75, 0.62];
  const mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  const n = K.length;
  const position = new Float32Array(P);
  const scatter = new Float32Array(n * 3);
  const color = new Float32Array(n * 3);
  const seed = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const y = P[i * 3 + 1], h = Math.min(1, Math.max(0, y / APEX));
    let col: V, lum: number, size: number;
    switch (K[i]) {
      case EDGE: col = mix(mix(C1, C2, h), [1, 1, 1], 0.25); lum = rr(0.95, 1.2); size = rr(0.75, 1); break;
      case ROOF: col = mix(C2, C1, h * 0.4); lum = rr(0.45, 0.75); size = rr(0.9, 1.2); break;
      case GROUND: col = mix(C1, [0.2, 0.25, 0.4], 0.55); lum = rr(0.16, 0.34); size = rr(0.9, 1.5); break;
      case WALK: col = mix(C1, [0.85, 0.95, 1], 0.35); lum = rr(0.32, 0.52); size = rr(0.8, 1.2); break;
      case TREE: col = mix(TEAL, C1, rnd() * 0.5); lum = rr(0.32, 0.62); size = rr(1.2, 2); break;
      case DUST: col = mix(C1, C2, rnd()); lum = rr(0.25, 0.55); size = rr(0.5, 1); break;
      default: col = mix(C1, C2, Math.pow(h * 1.6, 0.85) > 1 ? 1 : Math.pow(h * 1.6, 0.85)); lum = rr(0.62, 0.98); size = rr(1, 1.5);
    }
    color[i * 3] = col[0] * lum; color[i * 3 + 1] = col[1] * lum; color[i * 3 + 2] = col[2] * lum;
    // Scatter: a loose shell around the scene, points fly in from here
    const th = rnd() * Math.PI * 2, u = rr(-1, 1), r = rr(14, 30), sq = Math.sqrt(1 - u * u);
    scatter[i * 3] = Math.cos(th) * sq * r;
    scatter[i * 3 + 1] = 4 + u * r * 0.6;
    scatter[i * 3 + 2] = Math.sin(th) * sq * r;
    seed[i * 2] = rnd();
    seed[i * 2 + 1] = size;
  }
  return { count: n, position, scatter, color, seed };
}
