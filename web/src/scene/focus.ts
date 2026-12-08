/* Camera stops, in scroll order: hero, one per sticker, then a wide pull-back for Works.
   Derived from STOPS so the 3D tour and the text panels can never fall out of step. */
import { STOPS, type Vec3 } from '../data/stops';

export interface FocusPoint {
  pos: Vec3;      // camera position
  target: Vec3;   // what the camera looks at
}

const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

export const FOCUS_POINTS: FocusPoint[] = [
  { pos: [14, 8, 22.5], target: [0, 4.6, 0] },
  ...STOPS.map((s): FocusPoint => {
    // A three-quarter view: back along the normal, a little up and to the side.
    const side: Vec3 = s.normal[0] !== 0 ? [0, 0, 1] : [1, 0, 0];
    const pos = add(add(add(s.anchor, s.normal, 5.6), [0, 0.6, 0]), side, 1.4);
    return { pos, target: s.anchor };
  }),
  { pos: [-13, 9, 21], target: [0, 0.6, 0] },
];

export const LAST = FOCUS_POINTS.length - 1;
