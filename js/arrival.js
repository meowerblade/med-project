// How the patient comes in: he opens the door, walks to his chair, sits down and pulls it up to the desk.
// There is no walking clip. Each foot stays exactly where it was put down, and the legs are bent to reach.
// Everything follows from the time alone, so any moment can be drawn on its own.
import * as THREE from 'three';

const PULL = 0.6;                       // how far the chair stands back from the desk until he sits in it
const OPEN = 0.85, PACE = 1.9, STEP = 0.42, SIT = 1.5, SCOOT = 1.5; // seconds, steps a second, metres, seconds, seconds
const UPPER = /Clavicle|Arm|Hand|Finger/;
const ease = (a, b, t) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const mixn = (a, b, k) => a + (b - a) * k;

// chair(back) moves his chair that far from the desk. handle() is where the door handle is, and doorway() how far it has opened, 0 to 1.
export function makeArrival(patient, seat, { chair, handle, doorway }) {
  const { place, bones, stand, swing } = patient, names = Object.keys(bones);
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
  const a = V(), b = V(), c = V(), d = V(), e = V(), q = Q(), q2 = Q(), UP = V(0, 1, 0), clip = {}, walk = {}, foot0 = {};

  // Where his feet rest when he sits. He stands over that spot before he sits down.
  const rest = {}; place.position.set(seat.x, 0, seat.z); place.rotation.y = seat.ry; place.updateMatrixWorld(true);
  for (const s of ['L', 'R']) rest[s] = place.worldToLocal(bones[`${s}_Foot`].getWorldPosition(V()));
  // His own measurements, taken from his bones as he stands: never typed in, or his feet miss the floor.
  const keep = o => { for (const n of names) (o[n] ||= Q()).copy(bones[n].quaternion); };
  keep(walk); for (const n of names) if (stand[n]) bones[n].quaternion.copy(stand[n]); place.updateMatrixWorld(true);
  for (const s of ['L', 'R']) foot0[s] = place.getWorldQuaternion(Q()).invert().multiply(bones[`${s}_Foot`].getWorldQuaternion(Q()));
  const [hipB, kneeB, footB, toeB] = ['Thigh', 'Calf', 'Foot', 'Toe0'].map(n => place.worldToLocal(bones[`L_${n}`].getWorldPosition(V())));
  const LEG = hipB.distanceTo(kneeB) + kneeB.distanceTo(footB), ANKLE = footB.y - toeB.y, BALL = toeB.z - footB.z, HEEL = BALL * 0.48, WIDE = hipB.x, NARROW = WIDE * 0.7;
  const HIP = ANKLE + LEG * 0.99, STRIDE = ANKLE + LEG * 0.976;
  for (const n of names) bones[n].quaternion.copy(walk[n]); place.updateMatrixWorld(true);
  const over = (rest.L.z + rest.R.z) / 2, sitZ = seat.z + PULL, end = V(seat.x, 0, sitZ - over);
  const path = new THREE.CatmullRomCurve3([V(0.39, 0, 2.86), V(0.39, 0, 2.4), V(0.24, 0, 1.95), V(-0.25, 0, 1.64), V(-0.85, 0, 1.53), V(-1.33, 0, 1.6), end], false, 'centripetal');
  const N = Math.round(path.getLength() / STEP), T1 = OPEN + (N + 1.7) / PACE, T2 = T1 + SIT, T3 = T2 + SCOOT;
  const at = (k, out) => path.getPointAt(Math.max(0, Math.min(1, k / N)), out);
  const facing = k => { const u = Math.max(0, Math.min(1, k / N)), t = path.getTangentAt(Math.min(1, u + 0.03), c); let h = Math.atan2(t.x, t.z); if (h < 0) h += Math.PI * 2; return mixn(Math.min(h, 4.75), seat.ry, ease(0.62, 1, u)); };

  // Footprints: odd ones left, even ones right. The last two are where his feet will rest when he sits.
  const prints = [];
  for (let k = -1; k <= N + 1; k++) {
    const side = k % 2 ? 'L' : 'R', p = at(k, V()), h = k >= N ? seat.ry : facing(k);
    if (k >= N) p.set(rest[side].x, 0, rest[side].z).applyAxisAngle(UP, seat.ry).add(V(seat.x, 0, sitZ));
    else p.add(V(side === 'L' ? NARROW : -NARROW, 0, 0).applyAxisAngle(UP, h));
    prints[k + 1] = { p, h };
  }

  const turnBy = (bone, axis, angle) => { q.setFromAxisAngle(axis, angle); bone.getWorldQuaternion(q2); bone.parent.getWorldQuaternion(foot0.pw ||= Q()).invert(); bone.quaternion.copy(foot0.pw).multiply(q).multiply(q2); bone.updateMatrixWorld(true); };
  const local = (x, y, z) => a.set(x, y, z).applyQuaternion(place.quaternion); // a direction as he sees it
  // Bends a limb of two parts so that its end comes to goal, with the joint toward pole.
  function reach(up, low, tip, goal, pole) {
    const A = up.getWorldPosition(V()), B = low.getWorldPosition(V()), C = tip.getWorldPosition(V()), l1 = A.distanceTo(B), l2 = B.distanceTo(C);
    const to = goal.clone().sub(A), far = Math.min(to.length(), (l1 + l2) * 0.999); to.normalize();
    const cos = Math.min(1, (l1 * l1 + far * far - l2 * l2) / (2 * l1 * far)), out = pole.clone().addScaledVector(to, -pole.dot(to)).normalize();
    const joint = to.clone().multiplyScalar(cos * l1).addScaledVector(out, Math.sqrt(Math.max(0, 1 - cos * cos)) * l1);
    swing(up, B.sub(A), joint.clone()); low.getWorldPosition(B); tip.getWorldPosition(C);
    swing(low, C.sub(B), to.multiplyScalar(far).add(A).sub(B));
  }

  // One foot at step count p: where the ankle is, which way the foot points and how far the heel is up.
  function foot(side, p) {
    let k = side === 'L' ? -1 : 0; while (k + 2 <= N + 1 && p > k + 0.6) k += 2; // the print it is going to or standing on
    const to = prints[k + 1], from = prints[k - 1], w = from ? Math.max(0, Math.min(1, (p - (k - 1.4)) / 0.8)) : 1;
    const out = { p: to.p.clone(), h: to.h, pitch: 0, lift: 0 }, moves = !from || from.p.distanceTo(to.p) > 0.2;
    if (w < 1) { const g = ease(0, 1, w) + (w ** 3 - w * w) * (moves ? 0.35 : 0); out.p.lerpVectors(from.p, to.p, g); /* still moving forward as it lands */ out.h = mixn(from.h, to.h, g); out.lift = Math.sin(w * Math.PI) * 0.03; out.pitch = mixn(0.5, moves ? -0.2 : 0, ease(0, 0.85, w)); }
    else { const on = p - (k - 0.6); if (from && moves) out.pitch = -0.2 * (1 - ease(0, 0.2, on)); if (k + 2 <= N + 1) out.pitch += 0.5 * ease(0.65, 1.2, on); }
    const up = Math.max(0, out.pitch), dig = Math.max(0, -out.pitch); // the heel comes up around the ball of the foot, and lands first
    out.y = ANKLE * Math.cos(up) + BALL * Math.sin(up) + HEEL * Math.sin(dig) + out.lift; out.p.add(b.set(0, 0, BALL - BALL * Math.cos(up) + ANKLE * Math.sin(up)).applyAxisAngle(UP, out.h)); out.p.y = out.y;
    return out;
  }

  // Where the body is after p steps, and how high the hips are. Each foot lands just ahead of the body, and the
  // hips follow one smooth line under what both legs can reach: he must never drop and spring back.
  const stepAt = t => Math.min(N + 0.8, -0.9 + Math.max(0, t - OPEN) * PACE);
  const glide = (x, y1, m0, m1, len) => (x ** 3 - 2 * x * x + x) * m0 * len + (3 * x * x - 2 * x ** 3) * y1 + (x ** 3 - x * x) * m1 * len;
  const along = p => p < 0.6 ? glide((p + 0.9) / 1.5, 0.65, 0, 1, 1.5) : p < N - 0.6 ? p + 0.05 : N - 0.55 + glide((p - N + 0.6) / 1.4, 0.55, 1, 0, 1.4);
  const striding = p => ease(-0.9, 0.5, p) * (1 - ease(N - 0.5, N + 0.7, p));
  const FINE = 50, heights = []; {
    const raw = [], n = Math.ceil((N + 1.7) * FINE), R = Math.round(FINE * 0.25), near = (l, i) => l[Math.max(0, Math.min(n, i))];
    for (let i = 0; i <= n; i++) {
      const p = -0.9 + i / FINE, k = along(p), body = at(k, V()), h = facing(k); let y = mixn(HIP, STRIDE + 0.006 * Math.cos(2 * Math.PI * p), striding(p));
      for (const s of ['L', 'R']) { const f = foot(s, p).p, hip = V(s === 'L' ? WIDE : -WIDE, 0, 0).applyAxisAngle(UP, h).add(body); y = Math.min(y, f.y - 0.005 + Math.sqrt(Math.max(0.3, LEG * LEG - (hip.x - f.x) ** 2 - (hip.z - f.z) ** 2))); }
      raw[i] = y;
    }
    const low = raw.map((_, i) => { let m = 9; for (let j = -R; j <= R; j++) m = Math.min(m, near(raw, i + j)); return m; });
    for (let i = 0; i <= n; i++) { let sum = 0, all = 0; for (let j = -R; j <= R; j++) { const g = 1 + Math.cos(Math.PI * j / (R + 1)); sum += g * near(low, i + j); all += g; } heights[i] = sum / all; }
  }
  const hipAt = p => { const x = Math.max(0, Math.min(heights.length - 1, (p + 0.9) * FINE)), i = Math.min(heights.length - 2, Math.floor(x)); return mixn(heights[i], heights[i + 1], x - i); };

  function pose(t) {
    keep(clip); const pelvis = bones.Pelvis, seatP = place.worldToLocal(pelvis.getWorldPosition(V()));
    // weight: 1 with his weight on the left foot, -1 on the right. lead: 1 with the left foot in front, -1 with the right.
    const p = stepAt(t), k = along(p), down = ease(T1, T2, t), going = striding(p), weight = -Math.cos(p * Math.PI) * going, lead = Math.sin(p * Math.PI) * going;
    if (down > 0) { place.position.set(seat.x, 0, sitZ); place.rotation.y = seat.ry; } else { at(k, place.position); place.rotation.y = facing(k); }
    for (const n of names) if (stand[n] && !/Finger/.test(n)) bones[n].quaternion.copy(stand[n]);
    place.updateMatrixWorld(true);

    const feet = { L: foot('L', p), R: foot('R', p) };
    d.set(0.016 * weight, hipAt(p), down > 0 ? over : 0); if (down > 0) d.lerp(seatP, down);
    pelvis.position.copy(pelvis.parent.worldToLocal(place.localToWorld(d))); place.updateMatrixWorld(true);
    // the hips turn with the leading leg and dip a little on the free side; the chest turns back and stays level
    const ahead = local(0, 0, 1).clone(), side = local(1, 0, 0).clone();
    turnBy(pelvis, UP, -0.07 * lead); turnBy(pelvis, ahead, 0.025 * weight); turnBy(bones.Spine, ahead, -0.025 * weight); turnBy(bones.Spine, side, 0.03 * going); turnBy(bones.Spine1, UP, 0.12 * lead);

    // arms hang and swing against the legs
    for (const [s, m] of [['L', 1], ['R', -1]]) {
      const [u, f, h] = ['UpperArm', 'Forearm', 'Hand'].map(n => bones[`${s}_${n}`]), g = -0.27 * m * lead;
      swing(u, f.getWorldPosition(V()).sub(u.getWorldPosition(b)), local(0.2 * m, -1, g - 0.02).clone());
      swing(f, h.getWorldPosition(V()).sub(f.getWorldPosition(b)), local(0.02 * m, -1, 0.2 + g + Math.max(0, g) * 0.5).clone());
    }
    const push = ease(0.1, 0.5, t) * (1 - ease(0.15, 0.6, doorway())) * (t < OPEN + 0.6 ? 1 : 0);
    if (push > 0.01) { const arm = ['L_UpperArm', 'L_Forearm', 'L_Hand'].map(n => bones[n]), was = arm.map(o => o.quaternion.clone()); reach(...arm, handle(), local(0.5, -0.8, -0.2).clone()); arm.forEach((o, i) => o.quaternion.copy(was[i].slerp(o.quaternion, push))); place.updateMatrixWorld(true); }

    // sitting down: lean forward, then settle into the seated pose
    if (down > 0) {
      for (const n of names) if (!/Thigh|Calf|Foot|Toe/.test(n)) bones[n].quaternion.slerp(clip[n], UPPER.test(n) ? ease(0.25, 1, down) : down);
      place.updateMatrixWorld(true); turnBy(bones.Spine, local(1, 0, 0).clone(), 0.55 * Math.sin(Math.PI * Math.min(1, down * 1.02)) ** 1.5);
    }
    const last = ease(0.55, 1, down);
    for (const s of ['L', 'R']) {
      const [th, ca, fo] = ['Thigh', 'Calf', 'Foot'].map(n => bones[`${s}_${n}`]), f = feet[s];
      reach(th, ca, fo, f.p, local(s === 'L' ? 0.12 : -0.12, 0, 1).clone());
      // the sole: as he stands, turned to the footprint and tipped by the heel
      q.setFromAxisAngle(UP, f.h).multiply(q2.setFromAxisAngle(e.set(1, 0, 0), f.pitch)).multiply(foot0[s]);
      fo.quaternion.copy(fo.parent.getWorldQuaternion(q2).invert().multiply(q)); fo.updateMatrixWorld(true);
      if (f.pitch > 0 && !last) turnBy(bones[`${s}_Toe0`], e.set(1, 0, 0).applyAxisAngle(UP, f.h).clone(), -f.pitch); // the toes stay flat as the heel lifts
      if (last) { // into the seated pose, with the ankle still held where the floor needs it
        for (const n of ['Thigh', 'Calf']) bones[`${s}_${n}`].quaternion.slerp(clip[`${s}_${n}`], last);
        th.updateMatrixWorld(true); const sole = q.clone(), knee = ca.getWorldPosition(V()).sub(th.getWorldPosition(b));
        reach(th, ca, fo, f.p.lerp(place.localToWorld(b.copy(rest[s])), last), knee);
        fo.quaternion.copy(fo.parent.getWorldQuaternion(q2).invert().multiply(sole)).slerp(clip[`${s}_Foot`], last); bones[`${s}_Toe0`].quaternion.slerp(clip[`${s}_Toe0`], last);
      }
    }
    place.updateMatrixWorld(true);
  }

  const v = { t: 0, active: false, length: T3, T: [OPEN, T1, T2, T3] };
  v.wait = () => { v.active = false; patient.pose = null; place.visible = false; chair(PULL); };
  v.start = () => { v.t = 0; v.active = true; place.visible = true; chair(PULL); patient.pose = () => { if (v.t < T2) pose(v.t); }; };
  v.seat = () => { v.active = false; patient.pose = null; place.visible = true; place.position.set(seat.x, 0, seat.z); place.rotation.y = seat.ry; chair(0); };
  v.update = dt => { // true on the moment he is settled
    if (!v.active) return false;
    v.t += dt;
    if (v.t >= T3) { v.seat(); return true; }
    if (v.t >= T2) { // two short pulls up to the desk
      const k = (v.t - T2) / SCOOT, back = PULL * (1 - (ease(0.1, 0.48, k) + ease(0.56, 0.94, k)) / 2);
      place.position.set(seat.x, 0, seat.z + back); place.rotation.y = seat.ry; chair(back);
    }
    return false;
  };
  v.head = out => bones.Head.getWorldPosition(out);
  return v;
}
