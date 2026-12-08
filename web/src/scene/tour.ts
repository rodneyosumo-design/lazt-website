/* Shared, mutable scroll state. The DOM writes it on scroll; the scene reads it every
   frame. Kept outside React so scrolling never re-renders the 3D tree. */
export const tour = {
  progress: 0,        // 0 = hero, 1..N = stickers, N+1 = Works pull-back
  pointerX: 0,        // -1..1, for a little parallax
  pointerY: 0,
  reduceMotion: typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches,
};
