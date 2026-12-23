import * as THREE from 'three';

// A stand-in mascot: an original character in Lazt blue. A school's own mascot takes its place in a real tour.
export function makeMascot(blue, red) {
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const skin = new THREE.MeshPhysicalMaterial({ color: '#5f9fe0', roughness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.4 });
  const ink = new THREE.MeshStandardMaterial({ color: '#0a0a0b', roughness: 0.55 });
  const white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 });
  const redM = new THREE.MeshStandardMaterial({ color: red, roughness: 0.5 });
  const add = (g, m, x, y, z, p = body) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };

  const torso = add(new THREE.SphereGeometry(0.46, 40, 30), skin, 0, 0.82, 0);
  torso.scale.set(1, 1.18, 0.92);
  const belly = add(new THREE.SphereGeometry(0.34, 30, 22), white, 0, 0.7, 0.15);
  belly.scale.set(0.92, 0.95, 0.84);
  for (const s of [-1, 1]) {
    const eye = add(new THREE.SphereGeometry(0.115, 22, 18), white, s * 0.16, 1.08, 0.34); eye.scale.z = 0.6;
    add(new THREE.SphereGeometry(0.058, 16, 12), ink, s * 0.15, 1.08, 0.405);
  }
  const limb = (x, y, len, r) => {
    const p = new THREE.Group(); p.position.set(x, y, 0); body.add(p);
    add(new THREE.CapsuleGeometry(r, len, 6, 16), skin, 0, -len / 2, 0, p);
    return p;
  };
  const armL = limb(-0.45, 0.95, 0.3, 0.095), armR = limb(0.45, 0.95, 0.3, 0.095);
  const legL = limb(-0.19, 0.36, 0.2, 0.12), legR = limb(0.19, 0.36, 0.2, 0.12);
  for (const l of [legL, legR]) { const f = add(new THREE.SphereGeometry(0.15, 20, 14), redM, 0, -0.26, 0.06, l); f.scale.set(0.9, 0.6, 1.35); }

  const cap = new THREE.Group(); cap.position.set(0, 1.33, -0.02); cap.rotation.set(-0.08, 0.2, 0.06); body.add(cap);
  add(new THREE.CylinderGeometry(0.27, 0.3, 0.16, 28), ink, 0, 0, 0, cap);
  add(new THREE.BoxGeometry(0.74, 0.04, 0.74), ink, 0, 0.1, 0, cap);
  const tassel = new THREE.Group(); tassel.position.set(0.34, 0.12, 0.34); cap.add(tassel);
  add(new THREE.CylinderGeometry(0.014, 0.014, 0.24, 8), redM, 0, -0.12, 0, tassel);
  add(new THREE.CylinderGeometry(0.02, 0.045, 0.14, 10), redM, 0, -0.29, 0, tassel);

  let ph = 0, amp = 0;
  return {
    root,
    animate(dt, speed, air, time) {
      ph += dt * (4 + speed * 2.1);
      amp += (Math.min(speed / 4, 1) - amp) * Math.min(dt * 10, 1);
      const s = Math.sin(ph) * amp;
      legL.rotation.x = air ? 0.7 : s * 0.95; legR.rotation.x = air ? -0.4 : -s * 0.95;
      armL.rotation.set(air ? -2.4 : -s * 0.9, 0, -0.35 - amp * 0.15 - (air ? 0.4 : 0));
      armR.rotation.set(air ? -2.4 : s * 0.9, 0, 0.35 + amp * 0.15 + (air ? 0.4 : 0));
      body.position.y = 0.03 + Math.abs(Math.cos(ph)) * 0.09 * amp;
      const br = Math.sin(time * 2.2) * 0.012 * (1 - amp);
      body.scale.set(1 - br, 1 + br, 1 - br);
      body.rotation.set(amp * 0.12, 0, s * 0.05);
      tassel.rotation.z = Math.sin(ph * 0.9) * 0.35 * amp;
    },
  };
}
