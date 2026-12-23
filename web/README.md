# Lazt Studios website

Three.js + Spark (Gaussian splats) + Vite. No framework.

    npm install
    npm run dev      # http://localhost:5188
    npm run build    # static site in dist/

| Path | What it is |
|---|---|
| `index.html` | All page copy |
| `src/world.js` | 3D scene: scan shader, letters, camera shots (`SHOTS`), heatmap (`HOT`), game |
| `src/main.js` | Scroll, phone frame, controls, contact form |
| `src/mascot.js` | The stand-in character |
| `public/scene/` | The courtyard scan: 900K splats for desktop, 350K for phones |
| `tools/` | Scripts that made the scan, logo outlines and walkable ground |

Regenerate the scan from a 3DGS PLY:

    npx @playcanvas/splat-transform -w scene.ply -N -H 0 -d 900000 hi.ply
    npx @playcanvas/splat-transform -w hi.ply --sog-version 2 public/scene/courtyard-hi.sog

`node tools/check-reach.mjs` confirms every hidden letter can be reached on foot.

The contact form posts to FormSubmit, which emails rodney@laztstudios.com.
