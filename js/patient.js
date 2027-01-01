// A seated patient: breathes, blinks, looks at the doctor, moves the mouth and hands while talking.
// data is a file made by tools/make-patient.mjs, so another person is only another data file.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
const UPPER = /Clavicle|Arm|Hand|Finger/;

function readClip(name, c, only) {
  const tracks = [];
  for (const [id, text] of Object.entries(c.tracks)) {
    if (!only(id)) continue;
    const raw = new Int16Array(bytes(text)), pos = id.endsWith('.position'), v = Float32Array.from(raw, n => n / (pos ? 10000 : 32767));
    const times = Float32Array.from({ length: c.keys }, (_, i) => i / c.fps);
    tracks.push(new (pos ? THREE.VectorKeyframeTrack : THREE.QuaternionKeyframeTrack)(id, times, v));
  }
  return new THREE.AnimationClip(name, -1, tracks);
}

export async function makePatient(scene, data, { x, z, ry }) {
  // With createImageBitmap out of sight, the loader reads pictures through <img>, which the published page allows.
  const cib = window.createImageBitmap; window.createImageBitmap = undefined;
  let loading; try { loading = new GLTFLoader().parseAsync(bytes(data.model), ''); } finally { window.createImageBitmap = cib; }
  const root = (await loading).scene, bones = {}, faces = [];
  root.traverse(o => {
    if (o.isBone) bones[o.name.replace('Bip01_', '')] = o;
    if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; if (o.morphTargetDictionary) faces.push(o); }
  });
  const place = new THREE.Group(); place.position.set(x, 0, z); place.rotation.y = ry; place.add(root); scene.add(place);

  const stand = Object.fromEntries(Object.entries(bones).map(([n, b]) => [n, b.quaternion.clone()])); // the model as made: standing
  const mix = new THREE.AnimationMixer(root), upper = id => UPPER.test(id);
  const play = clip => { const a = mix.clipAction(clip); a.play(); return a; };
  play(readClip('sit', data.clips.sit_chair_idle, id => !upper(id)));
  const rest = play(readClip('rest', data.clips.sit_chair_idle, upper)), chat = play(readClip('chat', data.clips.talk, upper));
  chat.setEffectiveWeight(0);

  // ---------- face ----------
  const names = Object.keys(faces[0]?.morphTargetDictionary || {}), full = k => names.find(n => n.endsWith(k));
  const face = {}, set = (k, v) => { const n = full(k); if (n) for (const f of faces) if (n in f.morphTargetDictionary) f.morphTargetInfluences[f.morphTargetDictionary[n]] = v; };
  const MOODS = {
    calm: {},
    uneasy: { BrowInnerUp: 0.55, BrowDownLeft: 0.15, BrowDownRight: 0.15, MouthFrownLeft: 0.3, MouthFrownRight: 0.3 },
    warm: { MouthSmileLeft: 0.4, MouthSmileRight: 0.4, EyeSquintLeft: 0.2, EyeSquintRight: 0.2 },
  };
  const MOUTH = { a: 'VI_10_aa', e: 'VI_11_E', i: 'VI_11_E', o: 'VI_13_O', u: 'VI_14_U', w: 'VI_14_U', m: 'VI_01_PP', b: 'VI_01_PP', p: 'VI_01_PP', s: 'VI_07_SS', z: 'VI_07_SS', t: 'VI_04_DD', d: 'VI_04_DD', n: 'VI_04_DD', l: 'VI_04_DD' };
  const SHAPES = [...new Set(Object.values(MOUTH))], MOODKEYS = [...new Set(Object.values(MOODS).flatMap(Object.keys))];

  // ---------- one hand to the chest ----------
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), q = new THREE.Quaternion(), w = new THREE.Quaternion(), pw = new THREE.Quaternion();
  const swing = (bone, from, to) => { // turn bone so that the world direction from becomes to
    q.setFromUnitVectors(from.normalize(), to.normalize()); bone.getWorldQuaternion(w); bone.parent.getWorldQuaternion(pw).invert();
    bone.quaternion.copy(pw.multiply(q).multiply(w)); bone.updateMatrixWorld(true);
  };
  const ARM = ['R_UpperArm', 'R_Forearm', 'R_Hand'], CURL = Object.keys(bones).filter(b => /^R_Finger[1-4]/.test(b)), before = {};
  const toChest = (k, spot) => {
    for (const b of [...ARM, ...CURL]) before[b] = (before[b] || new THREE.Quaternion()).copy(bones[b].quaternion);
    const [up, fore, hand] = ARM.map(b => bones[b]);
    up.getWorldPosition(A); fore.getWorldPosition(B); hand.getWorldPosition(C);
    const l1 = A.distanceTo(B), l2 = B.distanceTo(C);
    place.localToWorld(P.copy(spot)).sub(A); const d = Math.min(P.length(), (l1 + l2) * 0.98); P.normalize();
    const cos = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
    D.set(-0.75, -0.65, 0.1).applyQuaternion(place.quaternion); D.addScaledVector(P, -D.dot(P)).normalize(); // elbow out and down
    const elbow = P.clone().multiplyScalar(cos * l1).addScaledVector(D, Math.sqrt(Math.max(0, 1 - cos * cos)) * l1).add(A), goal = P.clone().multiplyScalar(d).add(A);
    swing(up, B.clone().sub(A), elbow.clone().sub(A)); fore.getWorldPosition(B); hand.getWorldPosition(C);
    swing(fore, C.clone().sub(B), goal.sub(B));
    for (const b of CURL) bones[b].quaternion.multiply(q.setFromAxisAngle(P.set(0, 0, 1), s.curl));
    for (const b of [...ARM, ...CURL]) bones[b].quaternion.copy(before[b].slerp(bones[b].quaternion, k));
  };

  const s = { place, bones, stand, swing, pose: null, mood: 'calm', voiced: false, thinking: false, saying: '', at: 0, chest: 0, curl: 1.0, spot: new THREE.Vector3(-0.1, 1.0, 0.2) };
  let t = 0, talk = 0, hold = 0, blink = 2, look = 0, tilt = 0, hand = 0;
  // Say text: the mouth follows its letters and the hands move. gesture 'chest' brings a fist to the breastbone.
  s.say = (text, { mood = 'calm', gesture } = {}) => { s.saying = text; s.at = 0; s.mood = mood; if (gesture === 'chest') s.chest = 3.6; };
  Object.defineProperty(s, 'heard', { get: () => Math.min(s.saying.length, Math.floor(s.at)) }); // letters spoken so far

  s.update = (dt, eye) => {
    t += dt; const busy = s.voiced || s.at < s.saying.length;
    if (busy) { s.at += dt * (s.voiced ? 15 : 26); if (s.voiced && s.at >= s.saying.length) s.at = 0; // the mouth keeps going until the voice ends
      hold = 0.5; } else hold -= dt;
    talk += ((hold > 0 ? 1 : 0) - talk) * (1 - Math.exp(-4 * dt));
    chat.setEffectiveWeight(talk * 0.75); rest.setEffectiveWeight(1 - talk * 0.75);
    mix.update(dt); place.updateMatrixWorld(true); s.pose?.(); // pose: while he walks in, js/arrival.js moves the body

    // head and neck turn toward the doctor, as far as a neck comfortably goes
    const h = bones.Head.getWorldPosition(A), d = B.copy(eye).sub(h).applyQuaternion(q.copy(place.quaternion).invert());
    const yaw = Math.atan2(d.x, d.z), seen = Math.abs(yaw) < 2, kl = 1 - Math.exp(-5 * dt);
    look += ((seen ? Math.max(-0.95, Math.min(0.95, yaw)) : 0) - look) * kl;
    tilt += ((seen ? Math.max(-0.4, Math.min(0.4, Math.atan2(d.y, Math.hypot(d.x, d.z)))) : 0) - tilt) * kl;
    for (const [b, k] of [['Neck', 0.4], ['Head', 0.6]]) {
      const bone = bones[b], parent = bone.parent.getWorldQuaternion(pw).invert();
      const nod = s.thinking ? 0.05 : busy ? Math.sin(t * 5.1) * 0.02 + Math.sin(t * 2.3) * 0.025 : 0;
      C.set(1, 0, 0).applyQuaternion(place.quaternion); q.setFromAxisAngle(C, -(tilt * k) + nod); D.set(0, 1, 0);
      w.setFromAxisAngle(D, look * k).multiply(q); bone.getWorldQuaternion(q); bone.quaternion.copy(parent.multiply(w).multiply(q)); bone.updateMatrixWorld(true);
    }
    if (s.chest > 0) s.chest -= dt;
    hand += ((s.chest > 0 ? 1 : 0) - hand) * (1 - Math.exp(-5 * dt)); if (hand > 0.01) toChest(hand, s.spot);

    const kf = 1 - Math.exp(-6 * dt), km = 1 - Math.exp(-22 * dt), want = MOODS[s.mood] || {}, shape = busy ? MOUTH[s.saying[Math.floor(s.at)]?.toLowerCase()] : '';
    for (const k of MOODKEYS) { face[k] = (face[k] || 0) + ((want[k] || 0) - (face[k] || 0)) * kf; set(k, face[k]); }
    for (const k of SHAPES) { face[k] = (face[k] || 0) + ((k === shape ? 0.75 : 0) - (face[k] || 0)) * km; set(k, face[k]); }
    if ((blink -= dt) < -0.16) blink = 2 + Math.random() * 3.5;
    const lid = blink < 0 ? Math.sin(Math.min(1, -blink / 0.16) * Math.PI) : 0; set('EyeBlinkLeft', lid); set('EyeBlinkRight', lid);
  };
  return s;
}
