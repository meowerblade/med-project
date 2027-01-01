// The doctor's hands. Each hand is a skinned mesh with 25 bones; poses bend every finger joint.
// Drawn in their own pass after the room, so they never poke through walls or furniture.
import * as THREE from 'three';
import * as MODELS from './hand-models.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const SKIN = '#c98f6d', COAT = '#f3f4f2', SCRUBS = '#2f6f86';
const FINGERS = ['index', 'middle', 'ring', 'pinky'];

// Per finger: knuckle bend, middle joint bend, end joint bend, sideways spread. Thumb: base bend, base swing in, middle bend, end bend.
export const POSES = {
  relax: { index: [0.22, 0.38, 0.2, 0.03], middle: [0.32, 0.46, 0.24, 0], ring: [0.4, 0.52, 0.28, -0.03], pinky: [0.44, 0.52, 0.28, -0.08], thumb: [0.1, 0.12, 0.15, 0.2] },
  open: { index: [-0.1, 0.03, 0.02, 0.14], middle: [-0.08, 0.03, 0.02, 0.02], ring: [-0.08, 0.03, 0.02, -0.1], pinky: [-0.08, 0.05, 0.02, -0.24], thumb: [-0.12, -0.25, -0.05, -0.05] },
  point: { index: [0.02, 0.06, 0.04, 0], middle: [1.25, 1.5, 0.8, 0], ring: [1.3, 1.5, 0.8, 0], pinky: [1.3, 1.45, 0.8, 0], thumb: [0.35, 0.45, 0.5, 0.6] },
  grip: { index: [0.85, 1.05, 0.55, 0.02], middle: [0.92, 1.1, 0.6, 0], ring: [0.98, 1.1, 0.6, -0.02], pinky: [1.02, 1.05, 0.6, -0.05], thumb: [0.3, 0.4, 0.35, 0.4] },
  fist: { index: [1.3, 1.6, 0.9, 0], middle: [1.35, 1.6, 0.9, 0], ring: [1.38, 1.6, 0.9, 0], pinky: [1.4, 1.55, 0.9, 0], thumb: [0.4, 0.55, 0.6, 0.75] },
  pinch: { index: [0.72, 0.82, 0.42, 0], middle: [0.45, 0.5, 0.25, 0], ring: [0.38, 0.45, 0.22, -0.04], pinky: [0.32, 0.4, 0.2, -0.1], thumb: [0.28, 0.42, 0.18, 0.28] },
};
// Where each wrist sits in view (x, y, z), then arm tilt up, turn in, roll, then wrist bend. Written for the right; the left mirrors it.
const PLACES = {
  side: [0.3, -0.52, -0.24, -0.35, 0, -0.9, 0], // hanging at the doctor's sides, out of view
  show: [0.15, -0.13, -0.46, 0.55, 0.2, -0.35, 0.1],
  push: [0.13, -0.2, -0.46, -0.1, 0.1, 0.0, 0.45],
};

async function loadHand(data, m, mats) { // m: 1 right, -1 left
  const root = (await new GLTFLoader().parseAsync(Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer, '')).scene, bones = {};
  root.updateMatrixWorld(true);
  let mesh;
  root.traverse(o => { if (o.isBone) bones[o.name] = o; if (o.isSkinnedMesh) mesh = o; });
  // The file keeps all bones side by side; link them into real chains so a bend carries the rest of the finger.
  const chain = [];
  for (const f of FINGERS) chain.push(['wrist', `${f}-finger-metacarpal`, `${f}-finger-phalanx-proximal`, `${f}-finger-phalanx-intermediate`, `${f}-finger-phalanx-distal`, `${f}-finger-tip`]);
  chain.push(['wrist', 'thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip']);
  for (const c of chain) for (let i = 1; i < c.length; i++) bones[c[i - 1]].attach(bones[c[i]]);
  root.updateMatrixWorld(true);

  mesh.material = mats.skin; mesh.frustumCulled = false;
  // Redder fingertips and knuckles, painted from how close each point is to those bones.
  const P = mesh.geometry.attributes.position, col = new Float32Array(P.count * 3), v = new THREE.Vector3(), q = new THREE.Vector3(), c = new THREE.Color();
  const warm = Object.values(bones).filter(b => /tip|intermediate|proximal/.test(b.name)).map(b => [b.getWorldPosition(new THREE.Vector3()), /tip/.test(b.name) ? 0.016 : 0.012]);
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i).applyMatrix4(mesh.matrixWorld);
    let k = 0; for (const [p, r] of warm) k = Math.max(k, 1 - q.copy(v).distanceTo(p) / r);
    c.setRGB(1, 1 - 0.17 * Math.max(0, k), 1 - 0.2 * Math.max(0, k)).toArray(col, i * 3);
  }
  mesh.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
  // Fingernails sit on the end bones; the skin surface is measured so they rest on it.
  for (const [f, w] of [['index-finger', 0.0092], ['middle-finger', 0.0096], ['ring-finger', 0.009], ['pinky-finger', 0.0076], ['thumb', 0.0118]]) {
    const b = bones[`${f}-phalanx-distal`], tip = bones[`${f}-tip`].position.z, inv = b.matrixWorld.clone().invert();
    let top = 0; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(mesh.matrixWorld).applyMatrix4(inv); if (Math.abs(v.x) < 0.004 && Math.abs(v.z - tip * 0.85) < 0.005) top = Math.max(top, v.y); }
    const n = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 12), mats.nail); n.scale.set(w, 0.002, w * 1.28); n.position.set(0, top - 0.0006, tip * 0.88); n.rotation.x = -0.16; b.add(n);
  }

  // arm > wrist > hand. The hand is moved so its wrist bone sits exactly at the wrist pivot, fingers toward -z, back of hand up.
  const arm = new THREE.Group(), wrist = new THREE.Group(), fit = new THREE.Group(); arm.add(wrist); wrist.add(fit);
  fit.matrixAutoUpdate = false; fit.matrix.copy(bones.wrist.matrixWorld).invert(); fit.add(root);
  const part = (g, mat, z) => { const o = new THREE.Mesh(g, mat); o.rotation.x = Math.PI / 2; o.position.z = z; o.scale.x = 1.18; arm.add(o); };
  part(new THREE.CylinderGeometry(0.037, 0.0255, 0.1, 28), mats.skin2, 0.04);
  part(new THREE.CylinderGeometry(0.044, 0.0375, 0.06, 32, 1, true), mats.scrubs, 0.068);
  part(new THREE.CylinderGeometry(0.056, 0.045, 0.42, 36, 1, true), mats.coat, 0.29);
  part(new THREE.TorusGeometry(0.0445, 0.0028, 10, 40), mats.coat, 0.081); arm.children.at(-1).rotation.x = 0;
  part(new THREE.TorusGeometry(0.0475, 0.0009, 6, 40), mats.seam, 0.106); arm.children.at(-1).rotation.x = 0;

  const rest = {}; for (const k in bones) rest[k] = bones[k].quaternion.clone();
  return { m, arm, wrist, bones, rest, now: structuredClone(POSES.relax), place: [...PLACES.side], mesh };
}

const E = new THREE.Euler(), Q = new THREE.Quaternion();
function bend(h, bone, x, y = 0, z = 0) { h.bones[bone].quaternion.copy(h.rest[bone]).multiply(Q.setFromEuler(E.set(x, y, z, 'YXZ'))); }

export async function makeHands(env) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, 0.02, 4);
  scene.environment = env; scene.environmentIntensity = 0.45;
  scene.add(new THREE.HemisphereLight('#fff6ea', '#a87c62', 0.75));
  const key = new THREE.DirectionalLight('#fff3e2', 1.35); key.position.set(0.4, 1.2, 0.35); scene.add(key);
  const mats = {
    skin: new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.58, vertexColors: true }), skin2: new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.58 }),
    nail: new THREE.MeshStandardMaterial({ color: '#d8a18a', roughness: 0.35 }), coat: new THREE.MeshStandardMaterial({ color: COAT, roughness: 0.9, side: THREE.DoubleSide }),
    scrubs: new THREE.MeshStandardMaterial({ color: SCRUBS, roughness: 0.9, side: THREE.DoubleSide }), seam: new THREE.MeshStandardMaterial({ color: '#c9ccca', roughness: 1 }),
  };
  const [L, R] = await Promise.all([loadHand(MODELS.left, -1, mats), loadHand(MODELS.right, 1, mats)]);
  scene.add(L.arm, R.arm);

  const s = { visible: true, gesture: 'relax', L, R };
  let act = null, t = 0, walk = 0, lagX = 0, lagY = 0, yaw0 = 0, pitch0 = 0;
  // kind: 'use' reach and grip, 'tap' point and touch, 'push' both palms down.
  // where() gives the thing's place on screen (x and y from -1 to 1) and its distance d; it is asked every frame, so the hand follows a moving door.
  s.play = (kind, where) => { const p = where?.(); act = { kind, t: 0, where, m: p && p.x < -0.12 ? -1 : 1 }; s.gesture = 'relax'; };
  const lim = (v, a) => Math.max(-a, Math.min(a, v));
  function reachTo(h, p, length, narrow) {
    const depth = Math.max(0.42, Math.min(0.6, p.d)), k = Math.tan(cam.fov * Math.PI / 360) * depth;
    const x = lim(p.x, cam.aspect < 1 ? 0.45 : 0.75) * k * cam.aspect, y = lim(p.y, 0.7) * k; // where the palm should end up
    const dx = x - h.m * 0.2 * narrow, dy = y + 0.3, turn = Math.atan2(-dx, depth) * 0.7, up = Math.atan2(dy, Math.hypot(dx, depth)) * 0.6; // arm comes from the shoulder
    return [(x + Math.sin(turn) * Math.cos(up) * length) * h.m / narrow, y - Math.sin(up) * length + 0.02, -depth + Math.cos(turn) * Math.cos(up) * length, up, turn * h.m, -0.5, 0.05];
  }
  s.toggle = () => { s.visible = !s.visible; };

  s.update = (dt, { speed, yaw, pitch }) => {
    t += dt; walk += speed * dt * 5.2;
    const follow = 1 - Math.exp(-9 * dt), d = Math.atan2(Math.sin(yaw - yaw0), Math.cos(yaw - yaw0));
    lagX += (Math.max(-0.05, Math.min(0.05, d * 0.5)) - lagX) * follow; lagY += (Math.max(-0.04, Math.min(0.04, (pitch - pitch0) * 0.5)) - lagY) * follow; yaw0 = yaw; pitch0 = pitch;
    if (act && (act.t += dt) > 1.5) act = null;
    const near = act && act.t < (act.kind === 'use' ? 0.95 : 0.7), narrow = Math.min(1, 0.45 + cam.aspect * 0.42);
    for (const h of [L, R]) {
      const right = h.m > 0, mine = act && act.m === h.m;
      let pose = s.gesture, place = PLACES[s.gesture === 'relax' ? 'side' : 'show'];
      if (mine && near && act.where && act.kind !== 'push') place = reachTo(h, act.where(), act.kind === 'tap' ? 0.17 : 0.1, narrow);
      if (act?.kind === 'use' && mine) pose = act.t < 0.22 ? 'open' : near ? 'grip' : 'relax';
      if (act?.kind === 'tap' && mine) pose = act.t < 0.8 ? 'point' : 'relax';
      if (act?.kind === 'push') { if (near) place = PLACES.push; pose = near ? 'open' : 'relax'; }
      const kp = 1 - Math.exp(-(near ? 13 : 7) * dt), kf = 1 - Math.exp(-13 * dt);
      for (const f in h.now) h.now[f].forEach((x, i) => { h.now[f][i] += (POSES[pose][f][i] - x) * kf; });
      place.forEach((x, i) => { h.place[i] += (x - h.place[i]) * kp; });

      // fingers, each with a little life of its own
      FINGERS.forEach((f, i) => {
        const [a, b, c, sp] = h.now[f], w = 0.025 * Math.sin(t * 1.1 + i * 0.8 + h.m);
        bend(h, `${f}-finger-phalanx-proximal`, -(a + w), sp * h.m); bend(h, `${f}-finger-phalanx-intermediate`, -(b + w)); bend(h, `${f}-finger-phalanx-distal`, -c);
      });
      const [a, b, c, e] = h.now.thumb;
      bend(h, 'thumb-metacarpal', -a, b * h.m); bend(h, 'thumb-phalanx-proximal', -c); bend(h, 'thumb-phalanx-distal', -e);

      const [x, y, z, up, turn, roll, wr] = h.place, sway = Math.min(1, speed) * 0.012;
      h.arm.position.set(h.m * x * narrow + lagX + Math.sin(walk) * sway, y + lagY * -0.6 + Math.sin(t * 1.4) * 0.0025 + Math.abs(Math.cos(walk + (right ? 0 : 0.5))) * -sway, z + Math.sin(walk + (right ? 0 : Math.PI)) * sway * 1.6);
      h.arm.rotation.set(up, turn * h.m, roll * h.m, 'YXZ'); h.wrist.rotation.set(wr + 0.015 * Math.sin(t * 0.9 + h.m), 0, 0);
    }
  };
  s.render = (renderer, aspect) => {
    if (cam.aspect !== aspect) { cam.aspect = aspect; cam.updateProjectionMatrix(); }
    if (!s.visible || (!act && s.gesture === 'relax' && Math.max(L.place[1], R.place[1]) < -0.48)) return; // nothing in view
    renderer.autoClear = false; renderer.clearDepth(); renderer.render(scene, cam); renderer.autoClear = true;
  };
  return s;
}
