// First-person movement. Mouse and keyboard, or touch: left thumb walks, right thumb looks.
import { ROOM, BLOCKS, setDoorAngle } from './room.js';

const R = 0.2, SPEED = 1.7, CR = 0.26, STAND = 1.62, SIT = 1.2; // CR: desk chair radius
const KEYS = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };

// How far a circle of radius r at (x, z) overlaps a block, as a push-out vector; null if clear.
const overlap = (x, z, r, b) => {
  const c = Math.cos(b.ry), s = Math.sin(b.ry), dx = x - b.x, dz = z - b.z;
  const u = dx * c - dz * s, v = dx * s + dz * c; // into the block's own axes
  const qu = u - Math.max(-b.w, Math.min(b.w, u)), qv = v - Math.max(-b.d, Math.min(b.d, v)), d = Math.hypot(qu, qv);
  if (d >= r) return null;
  let pu = 0, pv = 0;
  if (d > 1e-9) { pu = qu / d * (r - d); pv = qv / d * (r - d); }
  else if (b.w - Math.abs(u) < b.d - Math.abs(v)) pu = (u < 0 ? -1 : 1) * (b.w - Math.abs(u) + r);
  else pv = (v < 0 ? -1 : 1) * (b.d - Math.abs(v) + r);
  return [pu * c + pv * s, -pu * s + pv * c];
};
const free = (x, z, r = R) => Math.abs(x) <= ROOM.x - r + 1e-6 && Math.abs(z) <= ROOM.z - r + 1e-6 && !BLOCKS.some(b => overlap(x, z, r - 1e-4, b));

export function makeControls(camera, canvas, stick) {
  const s = { on: false, yaw: 0, pitch: 0, touch: false, lockable: true, seated: false, still: false, // still: look around, but stay where you are
    chair: { x: -1.42, z: -0.1, vx: 0, vz: 0, yaw: 2.9 }, free, STAND };
  let glide = null; // short move into or out of the chair
  const held = new Set(), knob = stick.firstElementChild;
  let walk = null, look = null, mx = 0, my = 0, vx = 0, vz = 0;

  const turn = (dx, dy, k) => {
    s.yaw -= dx * k;
    s.pitch = Math.max(-1.35, Math.min(1.35, s.pitch - dy * k));
  };
  s.lock = () => {
    if (s.touch || !s.lockable || !canvas.requestPointerLock) return;
    try { canvas.requestPointerLock()?.catch?.(() => { s.lockable = false; }); } catch { s.lockable = false; }
  };
  s.release = () => { held.clear(); if (document.pointerLockElement === canvas) document.exitPointerLock(); };
  const endWalk = () => { walk = null; mx = my = 0; knob.style.transform = ''; stick.style.cssText = ''; };

  addEventListener('keydown', e => { if (s.on && KEYS[e.code] && !e.ctrlKey && !e.metaKey) { held.add(e.code); e.preventDefault(); } });
  addEventListener('keyup', e => held.delete(e.code));
  addEventListener('blur', () => { held.clear(); endWalk(); look = null; });
  document.addEventListener('pointerlockerror', () => { s.lockable = false; });
  document.addEventListener('mousemove', e => { if (document.pointerLockElement === canvas) turn(e.movementX, e.movementY, 0.0022); });

  canvas.addEventListener('pointerdown', e => {
    if (!s.on) return;
    canvas.focus();
    if (e.pointerType === 'mouse') s.lock();
    if (document.pointerLockElement === canvas) return;
    canvas.setPointerCapture(e.pointerId);
    if (e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.45 && !walk) {
      walk = { id: e.pointerId, x: e.clientX, y: e.clientY };
      stick.style.cssText = `left:${e.clientX - 60}px;top:${e.clientY - 60}px;bottom:auto`;
    } else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener('pointermove', e => {
    if (walk?.id === e.pointerId) {
      let dx = (e.clientX - walk.x) / 50, dy = (e.clientY - walk.y) / 50;
      const l = Math.max(1, Math.hypot(dx, dy)); mx = dx / l; my = -dy / l;
      knob.style.transform = `translate(${mx * 40}px,${-my * 40}px)`;
    } else if (look?.id === e.pointerId && document.pointerLockElement !== canvas) {
      turn(e.clientX - look.x, e.clientY - look.y, 0.0045); look.x = e.clientX; look.y = e.clientY;
    }
  });
  const up = e => { if (walk?.id === e.pointerId) endWalk(); if (look?.id === e.pointerId) look = null; };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(t, up);

  s.sitOrStand = () => {
    const p = camera.position, c = s.chair;
    if (glide) return;
    if (!s.seated) { s.seated = true; c.vx = c.vz = vx = vz = 0; glide = { x: c.x, z: c.z, t: 0 }; return; }
    // Stand behind the chair if there is room, otherwise the nearest clear side.
    for (let i = 0; i < 16; i++) {
      const a = s.yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8, x = c.x + Math.sin(a) * 0.5, z = c.z + Math.cos(a) * 0.5;
      if (free(x, z)) { s.seated = false; c.vx = c.vz = vx = vz = 0; glide = { x, z, t: 0 }; return; }
    }
  };
  // Moves o by dx, dz, sliding along whatever it touches. Returns how far it really went.
  const step = (o, dx, dz, r) => {
    let x = o.x + dx, z = o.z + dz;
    for (let i = 0; i < 6; i++) {
      let hit = false;
      for (const b of BLOCKS) { const p = overlap(x, z, r, b); if (p) { x += p[0] * 1.0001; z += p[1] * 1.0001; hit = true; } }
      x = Math.max(r - ROOM.x, Math.min(ROOM.x - r, x)); z = Math.max(r - ROOM.z, Math.min(ROOM.z - r, z));
      if (!hit) break;
    }
    if (!free(x, z, r)) return [0, 0];
    const went = [x - o.x, z - o.z]; o.x = x; o.z = z; return went;
  };

  // Speed after a step: what was really covered, but never faster than intended.
  const speed = ([a, b], dx, dz, dt) => { const k = Math.min(1, Math.hypot(dx, dz) / (Math.hypot(a, b) || 1)) / dt; return [a * k, b * k]; };

  // Swings the door from angle a to b, nudging you or the chair aside. Returns false if something is stuck in the way.
  s.swingDoor = (a, b) => {
    const p = camera.position, c = s.chair, old = [p.x, p.z, c.x, c.z];
    setDoorAngle(b);
    step(c, 0, 0, CR); if (s.seated) { p.x = c.x; p.z = c.z; } else step(p, 0, 0, R);
    if (free(c.x, c.z, CR) && (s.seated || free(p.x, p.z))) return true;
    setDoorAngle(a); [p.x, p.z, c.x, c.z] = old; return false;
  };

  s.update = dt => {
    let x = mx, y = my;
    for (const k of held) { x += KEYS[k][0]; y += KEYS[k][1]; }
    if (s.still) x = y = 0;
    const l = Math.max(1, Math.hypot(x, y)), c = Math.cos(s.yaw), n = Math.sin(s.yaw);
    const wx = (x * c - y * n) / l, wz = (-x * n - y * c) / l, p = camera.position, ch = s.chair;
    if (s.on) p.y += ((s.seated ? SIT : STAND) - p.y) * (1 - Math.exp(-7 * dt));
    if (glide) {
      const k = 1 - Math.exp(-10 * dt);
      p.x += (glide.x - p.x) * k; p.z += (glide.z - p.z) * k;
      if ((glide.t += dt) > 0.45) { p.x = glide.x; p.z = glide.z; glide = null; }
    } else if (s.seated) { // push off with your feet: slower to start, rolls on a little
      const e = 1 - Math.exp(-(x || y ? 4 : 2.2) * dt);
      ch.vx += (wx * 1.4 - ch.vx) * e; ch.vz += (wz * 1.4 - ch.vz) * e;
      const dx = ch.vx * dt, dz = ch.vz * dt; [ch.vx, ch.vz] = speed(step(ch, dx, dz, CR), dx, dz, dt);
      p.x = ch.x; p.z = ch.z;
    } else {
      const e = 1 - Math.exp(-12 * dt);
      vx += (wx * SPEED - vx) * e; vz += (wz * SPEED - vz) * e;
      const dx = vx * dt, dz = vz * dt; [vx, vz] = speed(step(p, dx, dz, R), dx, dz, dt);
      // Walking into the empty chair rolls it away; against a wall it stops you instead.
      const near = () => { const dx = ch.x - p.x, dz = ch.z - p.z, d = Math.hypot(dx, dz) || 1e-6; return [dx / d, dz / d, R + CR - d]; };
      let [nx, nz, o] = near();
      if (o > 0) {
        step(ch, nx * o, nz * o, CR);
        const v = Math.max(0, vx * nx + vz * nz); ch.vx = nx * v; ch.vz = nz * v;
        [nx, nz, o] = near();
        if (o > 0) step(p, -nx * o, -nz * o, R);
      } else {
        const f = Math.exp(-2.5 * dt); ch.vx *= f; ch.vz *= f;
        const cx = ch.vx * dt, cz = ch.vz * dt; [ch.vx, ch.vz] = speed(step(ch, cx, cz, CR), cx, cz, dt);
      }
    }
    if (s.seated) { // the seat swivels with you
      const d = Math.atan2(Math.sin(s.yaw - ch.yaw), Math.cos(s.yaw - ch.yaw)); ch.yaw += d * (1 - Math.exp(-9 * dt));
    }
    camera.rotation.set(s.pitch, s.yaw, 0, 'YXZ');
  };
  return s;
}
