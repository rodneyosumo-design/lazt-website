import map from './walkmap.json';

// Ground heights and walkable cells, measured from the scan by tools/walkmap.py.
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const { n, cell, x0, z0, lo } = map;
const H = new Uint16Array(bytes(map.h).buffer);
const B = bytes(map.w);
const at = (i, j) => H[Math.min(Math.max(j, 0), n - 1) * n + Math.min(Math.max(i, 0), n - 1)] / 1000 + lo;

export function ground(x, z) {
  const u = (x - x0) / cell - 0.5, v = (z - z0) / cell - 0.5;
  const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j;
  return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g;
}

const free = (x, z) => {
  const i = Math.floor((x - x0) / cell), j = Math.floor((z - z0) / cell);
  if (i < 0 || j < 0 || i >= n || j >= n) return false;
  const k = j * n + i;
  return (B[k >> 3] >> (7 - (k & 7))) & 1;
};
export const walkable = (x, z) => free(x, z) && free(x + 0.25, z) && free(x - 0.25, z) && free(x, z + 0.25) && free(x, z - 0.25);
