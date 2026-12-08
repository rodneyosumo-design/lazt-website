/* Die-cut sticker textures, drawn on a canvas at runtime (no image files to manage). */
import { CanvasTexture, SRGBColorSpace } from 'three';
import type { IconKind, Stop } from '../data/stops';

const ICONS: Record<IconKind, string[]> = {
  capture: ['M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3', 'M15.2 12a3.2 3.2 0 1 1-6.4 0a3.2 3.2 0 1 1 6.4 0'],
  build: ['M7 8h10a4 4 0 0 1 4 4v2.5a2.5 2.5 0 0 1-4.6 1.4L15 14H9l-1.4 1.9A2.5 2.5 0 0 1 3 14.5V12a4 4 0 0 1 4-4z', 'M8 11v2M7 12h2M15.5 11.5h.01M17 13h.01'],
  launch: ['M8 3h8a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 8 3z', 'M11 18h2'],
  measure: ['M4 20h16M7 16v-4M12 16V8M17 16v-7'],
};

export function makeStickerTexture(stop: Stop): CanvasTexture {
  const S = 512, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  const cx = S / 2, cy = S / 2;

  // Soft drop shadow + white die-cut border
  g.save();
  g.shadowColor = 'rgba(0,0,0,.55)';
  g.shadowBlur = 22;
  g.shadowOffsetY = 8;
  g.fillStyle = '#f4f7fb';
  g.beginPath(); g.arc(cx, cy, 228, 0, Math.PI * 2); g.fill();
  g.restore();

  // Gradient face
  const grad = g.createLinearGradient(60, 60, 452, 452);
  grad.addColorStop(0, stop.hue[0]);
  grad.addColorStop(1, stop.hue[1]);
  g.fillStyle = grad;
  g.beginPath(); g.arc(cx, cy, 206, 0, Math.PI * 2); g.fill();

  // Glossy highlight
  const gloss = g.createLinearGradient(0, 60, 0, 300);
  gloss.addColorStop(0, 'rgba(255,255,255,.35)');
  gloss.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gloss;
  g.beginPath(); g.ellipse(cx, 175, 165, 110, 0, Math.PI, Math.PI * 2); g.fill();

  // Icon (24-unit SVG paths, scaled)
  g.save();
  g.translate(cx - 84, 128);
  g.scale(7, 7);
  g.strokeStyle = '#ffffff';
  g.lineWidth = 1.9;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const d of ICONS[stop.icon]) g.stroke(new Path2D(d));
  g.restore();

  // Number + label
  g.fillStyle = 'rgba(255,255,255,.85)';
  g.font = '500 30px "JetBrains Mono", ui-monospace, monospace';
  g.textAlign = 'center';
  g.fillText(stop.n, cx, 112);
  g.fillStyle = '#ffffff';
  g.font = '700 52px "Space Grotesk", system-ui, sans-serif';
  g.fillText(stop.label, cx, 382);

  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
