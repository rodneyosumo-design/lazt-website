import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, MathUtils, Mesh, MeshBasicMaterial,
  PerspectiveCamera, ShaderMaterial, Vector3,
} from 'three';
import { buildCampus } from './campus';
import { FOCUS_POINTS, LAST } from './focus';
import { makeStickerTexture } from './sticker';
import { tour } from './tour';
import { STOPS } from '../data/stops';

const compact = typeof window !== 'undefined' &&
  (Math.min(innerWidth, innerHeight) < 600 || matchMedia('(pointer: coarse)').matches);

/* ------------------------------------------------------------- point cloud */
const vert = /* glsl */ `
  attribute vec3 aScatter;
  attribute vec3 aColor;
  attribute vec2 aSeed;
  uniform float uTime, uAssemble, uScale, uSize;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float r = aSeed.x;
    float t = clamp((uAssemble - r * 0.45) / 0.55, 0.0, 1.0);
    t = 1.0 - pow(1.0 - t, 3.0);
    vec3 p = mix(aScatter, position, t);
    p.y += sin(uTime * 0.7 + r * 40.0) * 0.012;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float depth = max(0.1, -mv.z);
    gl_PointSize = clamp(uSize * aSeed.y * uScale / depth, 1.0, 26.0);
    vColor = aColor;
    vAlpha = mix(0.25, 1.0, t) * (1.0 - smoothstep(40.0, 80.0, depth));
  }`;

const frag = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = dot(c, c) * 4.0;
    if (d > 1.0) discard;
    float a = exp(-d * 3.2) * vAlpha;
    gl_FragColor = vec4(vColor * a * 0.8, a);
  }`;

function Campus({ onAssembled }: { onAssembled: () => void }) {
  const { geometry, material } = useMemo(() => {
    const d = buildCampus(compact ? 0.55 : 1);
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(d.position, 3));
    geo.setAttribute('aScatter', new BufferAttribute(d.scatter, 3));
    geo.setAttribute('aColor', new BufferAttribute(d.color, 3));
    geo.setAttribute('aSeed', new BufferAttribute(d.seed, 2));
    geo.computeBoundingSphere();
    const mat = new ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: {
        uTime: { value: 0 },
        uAssemble: { value: tour.reduceMotion ? 1 : 0 },
        uScale: { value: 1 },
        uSize: { value: compact ? 0.15 : 0.12 },
      },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    return { geometry: geo, material: mat };
  }, []);

  const done = useRef(false);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);

  useFrame((state, dt) => {
    const u = material.uniforms;
    u.uTime.value = state.clock.elapsedTime;
    const cam = state.camera as PerspectiveCamera;
    u.uScale.value = (state.size.height * state.viewport.dpr) / (2 * Math.tan(MathUtils.degToRad(cam.fov) / 2));
    if (u.uAssemble.value < 1) u.uAssemble.value = Math.min(1, u.uAssemble.value + dt / 2.8);
    if (!done.current && u.uAssemble.value >= 0.85) { done.current = true; onAssembled(); }
  });

  return <points geometry={geometry} material={material} renderOrder={2} frustumCulled={false} />;
}

/* --------------------------------------------------------------- stickers */
function Sticker({ index, visible }: { index: number; visible: boolean }) {
  const stop = STOPS[index];
  const mesh = useRef<Mesh>(null);
  const appear = useRef(0);
  const material = useMemo(() => new MeshBasicMaterial({
    map: makeStickerTexture(stop), transparent: true, alphaTest: 0.03, toneMapped: false,
  }), [stop]);
  useEffect(() => () => { material.map?.dispose(); material.dispose(); }, [material]);

  const anchor = useMemo(() => new Vector3(...stop.anchor).addScaledVector(new Vector3(...stop.normal), 0.07), [stop]);
  const look = useMemo(() => anchor.clone().add(new Vector3(...stop.normal)), [anchor, stop]);

  useFrame((state, dt) => {
    const m = mesh.current;
    if (!m) return;
    // Pop in one after another once the cloud has assembled
    const goal = visible ? 1 : 0;
    appear.current = tour.reduceMotion ? goal : MathUtils.damp(appear.current, goal, 5, dt * (visible ? Math.max(0, 1 - index * 0.18) : 1));
    const focus = Math.max(0, 1 - Math.abs(tour.progress - (index + 1)));
    const pop = appear.current < 0.999 ? Math.sin(appear.current * Math.PI) * 0.18 : 0;
    m.scale.setScalar(Math.max(0.0001, appear.current * (1 + pop + focus * 0.1)));
    m.position.copy(anchor);
    m.lookAt(look);
    m.rotateZ((tour.reduceMotion ? 0 : Math.sin(state.clock.elapsedTime * 0.9 + index) * 0.035) - 0.06 + index * 0.04);
  });

  return (
    <mesh ref={mesh} renderOrder={1} material={material}>
      <planeGeometry args={[1.3, 1.3]} />
    </mesh>
  );
}

/* ------------------------------------------------------------- camera rig */
const UP = new Vector3(0, 1, 0);
function CameraRig() {
  const { camera, size } = useThree();
  const cur = useRef({ pos: new Vector3(...FOCUS_POINTS[0].pos), target: new Vector3(...FOCUS_POINTS[0].target) });
  const tmp = useMemo(() => ({
    pos: new Vector3(), target: new Vector3(), b: new Vector3(), right: new Vector3(), dir: new Vector3(),
  }), []);

  useFrame((state, dt) => {
    const p = MathUtils.clamp(tour.progress, 0, LAST);
    const i = Math.min(Math.floor(p), LAST - 1);
    const f = MathUtils.smoothstep(p - i, 0.12, 0.88);
    const A = FOCUS_POINTS[i], B = FOCUS_POINTS[i + 1];
    const { pos, target, b, right, dir } = tmp;
    pos.fromArray(A.pos).lerp(b.fromArray(B.pos), f);
    target.fromArray(A.target).lerp(b.fromArray(B.target), f);

    const portrait = size.width / size.height < 0.85;
    // How much of the current view is "a sticker close-up" vs "the hero wide shot".
    const isStop = (k: number) => (k >= 1 && k <= LAST - 1 ? 1 : 0);
    const atStop = MathUtils.lerp(isStop(i), isStop(i + 1), f);
    const heroW = i === 0 ? 1 - f : 0;

    dir.subVectors(target, pos).normalize();
    right.crossVectors(dir, UP).normalize();

    if (portrait) {
      // Phones: pull back, and lift the subject above the text panel at the bottom.
      const back = 1 + 0.5 * atStop + 0.5 * heroW;
      pos.sub(target).multiplyScalar(back).add(target);
      const drop = 0.85 * atStop + 7.0 * heroW;
      pos.y -= drop; target.y -= drop;
    } else {
      // Desktop: pan so the subject sits right of centre and the copy sits left.
      const shift = 1.5 * atStop + 5.4 * heroW;
      pos.addScaledVector(right, -shift); target.addScaledVector(right, -shift);
    }

    // Gentle idle drift on the hero, and pointer parallax everywhere
    if (!tour.reduceMotion) {
      const t = state.clock.elapsedTime;
      pos.addScaledVector(right, Math.sin(t * 0.18) * 0.7 * heroW + tour.pointerX * 0.22);
      pos.y += Math.sin(t * 0.23) * 0.25 * heroW - tour.pointerY * 0.14;
    }

    const k = tour.reduceMotion ? 1 : 1 - Math.exp(-dt * 4.2);
    cur.current.pos.lerp(pos, k);
    cur.current.target.lerp(target, k);
    camera.position.copy(cur.current.pos);
    camera.lookAt(cur.current.target);
  });
  return null;
}

/* ------------------------------------------------------------------ scene */
export default function Scene() {
  const [assembled, setAssembled] = useState(tour.reduceMotion);
  return (
    <Canvas
      dpr={[1, compact ? 1.5 : 1.75]}
      camera={{ fov: 38, near: 0.1, far: 200, position: FOCUS_POINTS[0].pos }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      aria-hidden="true"
    >
      <Campus onAssembled={() => setAssembled(true)} />
      {STOPS.map((s, i) => <Sticker key={s.id} index={i} visible={assembled} />)}
      <CameraRig />
    </Canvas>
  );
}
