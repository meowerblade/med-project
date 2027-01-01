// A person in the room: breathes, blinks, looks at the doctor, moves the mouth and hands while talking, and sits and moves
// the way the illness makes him. The model is a file in models/patients/, made by tools/make-people.html. look is his entry
// in js/looks.js: what it does to his body is painted into the model, and look.act is played here.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as CLIPS from './patients/clips.js';

const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
const UPPER = /Clavicle|Arm|Hand|Finger/;

// fix(track name, values) may change the numbers on the way in.
function readClip(name, c, only, fix) {
  const tracks = [];
  for (const [id, text] of Object.entries(c.tracks)) {
    if (!only(id)) continue;
    const raw = new Int16Array(bytes(text)), pos = id.endsWith('.position'), v = Float32Array.from(raw, n => n / (pos ? 10000 : 32767));
    const times = Float32Array.from({ length: c.keys }, (_, i) => i / c.fps); if (pos) fix?.(id, v);
    tracks.push(new (pos ? THREE.VectorKeyframeTrack : THREE.QuaternionKeyframeTrack)(id, times, v));
  }
  return new THREE.AnimationClip(name, -1, tracks);
}

// standing: he came along with the patient and stands beside the chair. quiet: somebody else does the talking.
export async function makePatient(scene, file, look, { x, y = 0, z, ry }, { standing = false, quiet = false } = {}) {
  const got = await fetch(`models/patients/${file}.glb`); if (!got.ok) throw new Error(`${file}: ${got.status}`);
  const model = await got.arrayBuffer(), act = look.act || {}, tall = look.height || 1;
  // With createImageBitmap out of sight, the loader reads pictures through <img>, which the published page allows.
  const cib = window.createImageBitmap; window.createImageBitmap = undefined;
  let loading; try { loading = new GLTFLoader().parseAsync(model, ''); } finally { window.createImageBitmap = cib; }
  const root = (await loading).scene, bones = {}, faces = [];
  root.traverse(o => {
    if (o.isBone) bones[o.name.replace('Bip01_', '')] = o;
    if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; if (o.morphTargetDictionary) faces.push(o); }
  });
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), q = new THREE.Quaternion(), w = new THREE.Quaternion(), pw = new THREE.Quaternion(), pq = new THREE.Quaternion();
  root.updateMatrixWorld(true); // men, women and children are each made to one size, which tells them apart
  const k = bones.Head.getWorldPosition(A).y < 1.4 ? 0.79 : 1, own = bones.Head.getWorldPosition(A).y > 1.4 && A.y < 1.56 ? CLIPS.female : CLIPS.male, size = k * tall;
  const place = new THREE.Group(); place.position.set(x, y, z); place.rotation.y = ry; root.scale.setScalar(tall); place.add(root); scene.add(place);

  const stand = Object.fromEntries(Object.entries(bones).map(([n, b]) => [n, b.quaternion.clone()])); // the model as made: standing
  const mix = new THREE.AnimationMixer(root), upper = id => UPPER.test(id), base = standing ? CLIPS.male.idle : own.sit;
  const play = clip => { const a = mix.clipAction(clip); a.play(); return a; };
  const fit = (id, v) => { for (let i = 0; i < v.length; i++) v[i] *= k; };
  play(readClip('sit', base, id => !upper(id), fit));
  const rest = play(readClip('rest', base, upper, fit)), chat = play(readClip('chat', own.talk, upper, fit));
  chat.setEffectiveWeight(0);
  // Anybody small still sits on top of the seat, with the feet off the floor if need be.
  let rise = 0; if (!standing && size < 1) { mix.update(0); place.updateMatrixWorld(true); const y = bones.Pelvis.getWorldPosition(A).y; rise = y / size - y; }

  // ---------- face ----------
  const names = [...new Set(faces.flatMap(f => Object.keys(f.morphTargetDictionary)))], full = k => names.find(n => n.endsWith(k));
  const face = {}, set = (k, v) => { const n = full(k); if (n) for (const f of faces) if (n in f.morphTargetDictionary) f.morphTargetInfluences[f.morphTargetDictionary[n]] = v; };
  const MOODS = {
    calm: {},
    uneasy: { BrowInnerUp: 0.55, BrowDownLeft: 0.15, BrowDownRight: 0.15, MouthFrownLeft: 0.3, MouthFrownRight: 0.3 },
    warm: { MouthSmileLeft: 0.4, MouthSmileRight: 0.4, EyeSquintLeft: 0.2, EyeSquintRight: 0.2 },
    pain: { BrowDownLeft: 0.6, BrowDownRight: 0.6, BrowInnerUp: 0.5, EyeSquintLeft: 0.45, EyeSquintRight: 0.45, MouthStretchLeft: 0.25, MouthStretchRight: 0.25, MouthFrownLeft: 0.35, MouthFrownRight: 0.35 },
  };
  const MOUTH = { a: 'VI_10_aa', e: 'VI_11_E', i: 'VI_11_E', o: 'VI_13_O', u: 'VI_14_U', w: 'VI_14_U', m: 'VI_01_PP', b: 'VI_01_PP', p: 'VI_01_PP', s: 'VI_07_SS', z: 'VI_07_SS', t: 'VI_04_DD', d: 'VI_04_DD', n: 'VI_04_DD', l: 'VI_04_DD' };
  const SHAPES = [...new Set(Object.values(MOUTH))], MOODKEYS = [...new Set(Object.values(MOODS).flatMap(Object.keys))];

  // ---------- moving the bones ----------
  const swing = (bone, from, to) => { // turn bone so that the world direction from becomes to
    q.setFromUnitVectors(from.normalize(), to.normalize()); bone.getWorldQuaternion(w); bone.parent.getWorldQuaternion(pw).invert();
    bone.quaternion.copy(pw.multiply(q).multiply(w)); bone.updateMatrixWorld(true);
  };
  const turn = (name, nod, yaw, tip) => { // as he sees it: nod forward, turn to his left, tip toward his right
    const bone = bones[name], a = Math.hypot(nod, yaw, tip); if (!bone || a < 1e-5) return;
    q.setFromAxisAngle(D.set(nod / a, yaw / a, tip / a).applyQuaternion(place.quaternion), a); bone.getWorldQuaternion(w); bone.parent.getWorldQuaternion(pw).invert();
    bone.quaternion.copy(pw.multiply(q).multiply(w)); bone.updateMatrixWorld(true);
  };
  const ARMS = Object.fromEntries(['L', 'R'].map(h => [h, { arm: ['UpperArm', 'Forearm', 'Hand'].map(b => bones[`${h}_${b}`]), fingers: Object.keys(bones).filter(b => new RegExp(`^${h}_Finger[1-4]`).test(b)).map(b => bones[b]), before: new Map() }]));
  // Brings a hand to a place in the world, k of the way, closes the fingers by curl, and points the hand along aim (as he sees it).
  const reach = (h, to, k, curl = 0, aim) => {
    const { arm: [up, fore, hand], fingers, before } = ARMS[h], all = [up, fore, hand, ...fingers];
    for (const b of all) { if (!before.has(b)) before.set(b, new THREE.Quaternion()); before.get(b).copy(b.quaternion); }
    up.getWorldPosition(A); fore.getWorldPosition(B); hand.getWorldPosition(C);
    const l1 = A.distanceTo(B), l2 = B.distanceTo(C);
    P.copy(to).sub(A); const d = Math.min(P.length(), (l1 + l2) * 0.98); P.normalize();
    const cos = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)));
    D.set(h === 'L' ? 0.75 : -0.75, -0.65, 0.1).applyQuaternion(place.quaternion); D.addScaledVector(P, -D.dot(P)).normalize(); // elbow out and down
    const elbow = P.clone().multiplyScalar(cos * l1).addScaledVector(D, Math.sqrt(Math.max(0, 1 - cos * cos)) * l1).add(A), goal = P.clone().multiplyScalar(d).add(A);
    swing(up, B.clone().sub(A), elbow.clone().sub(A)); fore.getWorldPosition(B); hand.getWorldPosition(C);
    swing(fore, C.clone().sub(B), goal.sub(B));
    if (aim) { hand.getWorldPosition(C); bones[`${h}_Finger2`].getWorldPosition(B); swing(hand, B.clone().sub(C), D.copy(aim).applyQuaternion(place.quaternion).clone()); }
    if (curl) for (const b of fingers) b.quaternion.multiply(q.setFromAxisAngle(P.set(0, 0, 1), curl));
    for (const b of all) b.quaternion.copy(before.get(b).slerp(b.quaternion, k));
    up.updateMatrixWorld(true);
  };
  const spotAt = (v, out) => { out.copy(v).multiplyScalar(size); out.y += rise; return place.localToWorld(out); }; // a place on or near his body
  const ACROSS = new THREE.Vector3(0.85, 0.2, -0.4), BROW = new THREE.Vector3(0.45, 0.85, -0.1), HEADHAND = new THREE.Vector3(-0.1, 0.06, 0.11), LAP = new THREE.Vector3(0.03, 0.74, 0.27);

  // Chorea: quick, aimless, never the same twice, worse on the right.
  const TWITCH = ['R_Forearm', 'R_Hand', 'R_UpperArm', 'R_Clavicle', 'R_Finger1', 'R_Finger2', 'R_Finger3', 'L_Hand', 'L_Forearm', 'Neck', 'Spine2'], FACES = ['MouthLeft', 'MouthRight', 'BrowOuterUpRight', 'EyeSquintRight', 'MouthStretchRight', 'NoseSneerRight', 'BrowInnerUp', 'JawOpen'];
  const jerks = [], twist = {}, wild = v => (Math.random() * 2 - 1) * v; let nextJerk = 0.5;
  const chorea = dt => {
    if ((nextJerk -= dt) < 0) {
      nextJerk = 0.12 + Math.random() * 0.6; const name = Math.random() < 0.3 ? '' : TWITCH[Math.floor(Math.random() ** 1.3 * TWITCH.length)], big = /Finger|Hand/.test(name) ? 0.7 : /Neck|Spine/.test(name) ? 0.16 : 0.4;
      jerks.push({ name, face: FACES[Math.floor(Math.random() * FACES.length)], v: [wild(big), wild(big), wild(big)], t: 0, len: 0.28 + Math.random() * 0.32 });
    }
    for (const f of FACES) twist[f] = 0;
    for (const j of jerks) { j.t += dt; const u = Math.min(1, j.t / j.len), e = u < 0.3 ? Math.sin(u / 0.3 * Math.PI / 2) : Math.cos((u - 0.3) / 0.7 * Math.PI / 2); if (j.name) turn(j.name, j.v[0] * e, j.v[1] * e, j.v[2] * e); else twist[j.face] = Math.max(twist[j.face], e * 0.8); }
    for (let i = jerks.length - 1; i >= 0; i--) if (jerks[i].t >= jerks[i].len) jerks.splice(i, 1);
  };

  const clean = new Map(Object.values(bones).map(b => [b, { q: b.quaternion.clone(), p: b.position.clone() }]));
  const s = { place, bones, stand, swing, pose: null, mood: 'calm', voiced: false, thinking: false, saying: '', at: 0, chest: 0, curl: 1.0, spot: new THREE.Vector3(-0.1, 1.0, 0.165) };
  s.remove = () => { scene.remove(place); mix.stopAllAction(); root.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); o.skeleton?.dispose(); const m = o.material; for (const p of [m.map, m.normalMap, m.roughnessMap, m.metalnessMap]) p?.dispose(); m.dispose(); }); };
  let t = Math.random() * 9, talk = 0, hold = 0, blink = 2, turned = 0, tilt = 0, hand = 0, sat = 1, air = 0, gasp = 0;
  const handL = new THREE.Vector3(), handR = new THREE.Vector3(), goal = new THREE.Vector3(), vein = look.signs?.vein || 0, pulse = act.pulse || 0;
  // Say text: the mouth follows its letters and the hands move. gesture 'chest' brings a fist to the breastbone.
  s.say = (text, { mood = 'calm', gesture } = {}) => { s.saying = text; s.at = 0; s.mood = mood; if (gesture === 'chest' && !standing) s.chest = 3.6; };
  Object.defineProperty(s, 'heard', { get: () => Math.min(s.saying.length, Math.floor(s.at)) }); // letters spoken so far

  s.update = (dt, eye) => {
    t += dt; const busy = s.voiced || s.at < s.saying.length;
    if (busy) { s.at += dt * (s.voiced ? 15 : 26); if (s.voiced && s.at >= s.saying.length) s.at = 0; // the mouth keeps going until the voice ends
      hold = 0.5; } else hold -= dt;
    talk += ((hold > 0 ? 1 : 0) - talk) * (1 - Math.exp(-4 * dt));
    const lively = quiet ? 0 : talk * 0.75; chat.setEffectiveWeight(lively); rest.setEffectiveWeight(1 - lively);
    // The mixer leaves a bone alone while its clip does not change, so the last frame's extra turns must go before it runs, or they pile up.
    for (const [b, c] of clean) { b.quaternion.copy(c.q); b.position.copy(c.p); } mix.update(dt); for (const [b, c] of clean) { c.q.copy(b.quaternion); c.p.copy(b.position); }
    if (rise) bones.Pelvis.position.y += rise / tall;
    place.updateMatrixWorld(true); s.pose?.(); // pose: while he walks in, js/arrival.js moves the body
    sat += ((s.pose ? 0 : 1) - sat) * (1 - Math.exp(-2.5 * dt));

    // ---------- how the illness makes him sit, breathe and move ----------
    const lean = (act.lean || 0) * 0.34 * sat, stoop = (act.stoop || 0) * 0.16, slump = (act.slump || 0) * sat, fret = (act.restless || 0) * sat, beat = s.heart ? s.heart.wave() : pulse ? Math.max(0, Math.sin(t * 7.6)) ** 3 : 0;
    bones.L_Hand.getWorldPosition(handL); bones.R_Hand.getWorldPosition(handR);
    turn('Spine', lean - slump * 0.1 + Math.sin(t * 0.9) * 0.03 * fret, Math.sin(t * 0.63) * 0.09 * fret, slump * 0.13 + Math.sin(t * 1.3) * 0.045 * fret);
    turn('Spine1', stoop * 0.5, 0, 0); turn('Spine2', stoop, 0, 0);
    if (act.breaths) { // faster and harder, with the shoulders helping
      air += dt * act.breaths / 60; const u = air % 1, b = u < 0.42 ? Math.sin(u / 0.42 * Math.PI / 2) : Math.cos((u - 0.42) / 0.58 * Math.PI / 2), e = act.shallow ? 0.25 : 0.35 + (act.effort || 0) * 0.65; gasp = b * (act.effort || 0);
      turn('Spine1', -0.035 * b * e, 0, 0); turn('L_Clavicle', 0, 0, 0.1 * b * e); turn('R_Clavicle', 0, 0, -0.1 * b * e);
    }
    if (s.heart) { const b = s.heart.air; turn('Spine1', -0.07 * b, 0, 0); turn('Spine2', -0.06 * b, 0, 0); turn('L_Clavicle', 0, 0, 0.17 * b); turn('R_Clavicle', 0, 0, -0.17 * b); } // his chest follows the breath that is heard
    if (!standing && sat > 0.01 && (lean || stoop || slump)) { reach('L', handL, sat); reach('R', handR, sat); } // the hands stay where they rest
    if (act.guard && sat > 0.01) { reach('L', spotAt(LAP, goal), sat); bones.L_Hand.getWorldPosition(goal); bones.L_Forearm.getWorldPosition(handL); reach('R', goal.lerp(handL, 0.22), sat, 0.35); } // one arm cradles the other
    if (act.chorea) chorea(dt);

    // head and neck turn toward the doctor, as far as a neck comfortably goes
    const h = bones.Head.getWorldPosition(A), d = B.copy(eye).sub(h).applyQuaternion(q.copy(place.quaternion).invert());
    const yaw = Math.atan2(d.x, d.z), seen = Math.abs(yaw) < 2, kl = 1 - Math.exp(-5 * dt);
    turned += ((seen ? Math.max(-0.95, Math.min(0.95, yaw)) * (1 - slump * 0.55) : 0) - turned) * kl;
    tilt += ((seen ? Math.max(-0.4, Math.min(0.4, Math.atan2(d.y, Math.hypot(d.x, d.z)))) : 0) - tilt) * kl;
    const droop = (act.drowsy || 0) * (0.3 + 0.1 * Math.sin(t * 0.7)) * sat + slump * 0.2 - lean * 0.85 - stoop * 1.2 + beat * 0.035 * pulse;
    for (const [b, k] of [['Neck', 0.4], ['Head', 0.6]]) {
      const bone = bones[b], parent = bone.parent.getWorldQuaternion(pw).invert();
      const nod = s.thinking ? 0.05 : busy ? Math.sin(t * 5.1) * 0.02 + Math.sin(t * 2.3) * 0.025 : 0;
      C.set(1, 0, 0).applyQuaternion(place.quaternion); q.setFromAxisAngle(C, -(tilt * k) + nod + droop * k); D.set(0, 1, 0);
      w.setFromAxisAngle(D, turned * k).multiply(q); if (slump) w.multiply(pq.setFromAxisAngle(D.set(0, 0, 1).applyQuaternion(place.quaternion), slump * 0.28 * k));
      bone.getWorldQuaternion(q); bone.quaternion.copy(parent.multiply(w).multiply(q)); bone.updateMatrixWorld(true);
    }
    if (s.chest > 0) s.chest -= dt;
    hand += ((s.chest > 0 || (act.hold && sat > 0.6) ? 1 : 0) - hand) * (1 - Math.exp(-5 * dt));
    if (hand > 0.01) {
      if (act.hold === 'head' && !(s.chest > 0)) reach('R', bones.Head.getWorldPosition(goal).add(D.copy(HEADHAND).multiplyScalar(size).applyQuaternion(place.quaternion)), hand, 0.25, BROW);
      else { spotAt(s.spot, goal); goal.add(D.set(0, -0.05 * lean, 0.5 * lean).applyQuaternion(place.quaternion)); reach('R', goal, hand, s.curl, ACROSS); }
    }

    // ---------- face ----------
    const kf = 1 - Math.exp(-6 * dt), km = 1 - Math.exp(-22 * dt), want = MOODS[s.mood === 'calm' ? act.mood || 'calm' : s.mood] || {}, shape = busy ? MOUTH[s.saying[Math.floor(s.at)]?.toLowerCase()] : '', hurt = (act.grimace || 0) * (0.55 + 0.45 * Math.sin(t * 1.7) * Math.sin(t * 0.61));
    for (const n of MOODKEYS) { face[n] = (face[n] || 0) + (Math.min(1, (want[n] || 0) + (MOODS.pain[n] || 0) * hurt) - (face[n] || 0)) * kf; set(n, face[n]); }
    for (const n of SHAPES) { face[n] = (face[n] || 0) + ((n === shape ? 0.75 : 0) - (face[n] || 0)) * km; set(n, face[n]); }
    set('JawOpen', gasp * 0.22 + slump * 0.12); set('Vein', vein * 0.75 + beat * pulse * 0.9);
    if (act.chorea) for (const f of FACES) set(f, Math.max(face[f] || 0, twist[f]));
    if ((blink -= dt) < -0.16) blink = 2 + Math.random() * 3.5;
    const lid = Math.max(blink < 0 ? Math.sin(Math.min(1, -blink / 0.16) * Math.PI) : 0, (act.drowsy || 0) * (0.9 + 0.25 * Math.sin(t * 0.5))); set('EyeBlinkLeft', lid); set('EyeBlinkRight', lid);
  };
  return s;
}
