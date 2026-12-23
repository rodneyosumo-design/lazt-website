// Confirms every hidden letter can be reached on foot from the start point.
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../src/ground.js', import.meta.url), 'utf8').replace(/import map.*\n/, `const map=${fs.readFileSync(new URL('../src/walkmap.json', import.meta.url), 'utf8')};\n`);
const { walkable } = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
const world = fs.readFileSync(new URL('../src/world.js', import.meta.url), 'utf8');
const hide = JSON.parse(world.match(/const HIDE = (\[.*\]);/)[1]), [, sx, sz] = world.match(/hero\.p\.set\((-?[\d.]+), ground\(.*?\), (-?[\d.]+)\)/).map(Number);
const st = 0.5, key = (i, j) => `${i},${j}`;
export function route(ax, az, bx, bz) {
  const a = [Math.round(ax / st), Math.round(az / st)], q = [a], from = new Map([[key(...a), null]]);
  while (q.length) {
    const c = q.shift();
    if (Math.hypot(c[0] * st - bx, c[1] * st - bz) < 1) { const p = []; for (let k = c; k; k = from.get(key(...k))) p.unshift([k[0] * st, k[1] * st]); return p; }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [c[0] + dx, c[1] + dz]; if (!from.has(key(...n)) && walkable(n[0] * st, n[1] * st) && walkable((n[0] - dx / 2) * st, (n[1] - dz / 2) * st)) { from.set(key(...n), c); q.push(n); } }
  }
}
let [x, z] = [sx, sz]; const all = []; let bad = !walkable(sx, sz);
hide.forEach(([hx, hz], i) => { const r = route(x, z, hx, hz); console.log('Lazt'[i], r ? `${((r.length - 1) * st).toFixed(0)} m from previous` : 'UNREACHABLE'); if (r) { all.push(r); [x, z] = r.at(-1); } else bad = true; });
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(all));
process.exit(bad ? 1 : 0);
