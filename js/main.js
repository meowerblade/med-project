import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ROOM, TABLE, HINGE, DOOR_OPEN, setDoorAngle, buildRoom } from './room.js';
import { makeControls } from './controls.js';
import { makeHands } from './hands.js';
import { makePatient } from './patient.js';
import { makeArrival } from './arrival.js';
import { makeVisit } from './visit.js';
import { CASES, caseById } from './cases/index.js';
import { LOOKS } from './looks.js';
import { EXAMS } from './exams.js';
import { makeHeart } from './heart.js';
import { makeStethoscope } from './stethoscope.js';

const $ = id => document.getElementById(id);
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#33251b');
const pm = new THREE.PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.42;

scene.add(new THREE.HemisphereLight('#fff6ea', '#c9a784', 1.0));
for (const x of [-0.95, 0.95]) {
  const l = new THREE.SpotLight('#fff3e2', 6.5, 0, 1.35, 0.8, 1.6);
  l.position.set(x, 2.62, 0); l.target.position.set(x, 0, 0);
  l.castShadow = true; l.shadow.mapSize.set(2048, 2048);
  l.shadow.camera.near = 0.1; l.shadow.camera.far = 5; l.shadow.radius = 6; l.shadow.normalBias = 0.02;
  scene.add(l, l.target);
}

const day = new THREE.DirectionalLight('#dcebff', 0.5); day.position.set(4, 2, -1.2); scene.add(day);

const { items, eyeChart, doorLeaf, curtains, deskChair, moveGuestChair } = buildRoom(scene);
const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 20);
camera.position.set(0.2, 1.55, 2.2);
const ctl = makeControls(camera, canvas, $('stick'));
ctl.pitch = -0.17; ctl.yaw = 0.12;

// Shadows are redrawn only when something moves.
renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;

let lean = 0; // 0 looking round the room, 1 talking to the patient
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight, false);
  setLens();
}
function setLens() {
  camera.aspect = innerWidth / innerHeight;
  // Keep a wide sideways view on narrow screens without a fisheye look.
  const wide = Math.min(88, Math.max(66, 2 * Math.atan(Math.tan(0.7) / camera.aspect) * 180 / Math.PI));
  camera.fov = wide + (46 - wide) * lean; // lean in while talking
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------- the doctor's hands; the game still runs if they cannot load ----------
let hands = null;
makeHands(scene.environment).then(h => { hands = h; if (location.hostname === 'localhost') window.game.hands = h; }).catch(e => console.warn('Hands did not load', e));
const GESTURES = { Digit1: 'relax', Digit2: 'open', Digit3: 'point', Digit4: 'grip', Digit5: 'fist', Digit6: 'pinch' };
addEventListener('keydown', e => {
  if (!ctl.on || !hands || e.repeat || e.ctrlKey || e.metaKey) return;
  if (GESTURES[e.code]) hands.gesture = GESTURES[e.code];
  if (e.code === 'KeyH') hands.toggle();
});
const was0 = { x: 0, z: 0 };

// ---------- the patient, in the guest chair ----------
let patient = null, mate = null, arrival = null, wanted = 0; // mate: whoever came along to speak for the patient
const SEAT = { x: -1.5, z: 1.55, ry: Math.PI }, BESIDE = { x: -0.72, z: 2.15, ry: Math.PI + 0.12 };
// On the end of the exam table, legs over the edge, and where the doctor stands in front of him.
const OUT = { x: Math.cos(TABLE.ry), z: -Math.sin(TABLE.ry) }, onTable = d => ({ x: TABLE.x + OUT.x * d, z: TABLE.z + OUT.z * d });
const COUCH = { ...onTable(0.6), y: 0.3, ry: Math.atan2(OUT.x, OUT.z) }, FRONT = onTable(1.78);
let heart = null, couch = false; // couch: this patient sits on the exam table
let figure, CASE = caseById((() => { try { return localStorage.getItem('gp-case'); } catch { return ''; } })());
{ // an unseen shape to point at
  const g = figure = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.4, 0.6), new THREE.MeshBasicMaterial({ visible: false }));
  g.userData = { id: 'patient', name: CASE.sheet.short }; m.position.set(SEAT.x, 0.75, SEAT.z - 0.1); g.add(m); scene.add(g); g.updateMatrixWorld(true); items.push(g);
}
const visit = makeVisit(CASE, ctl, canvas, () => mate || patient, () => choose());

// ---------- which patient ----------
// The list shows a name, an age and the reason for the visit, in the order of the names. Never the diagnosis.
function pickCase(id) {
  CASE = caseById(id); $('pick').value = CASE.id; figure.userData.name = CASE.sheet.short; visit.load(CASE); bring();
  try { localStorage.setItem('gp-case', CASE.id); } catch { /* not remembered */ }
}
function choose() { // back to the start screen
  $('start').hidden = false; for (const id of ['dot', 'hang', 'stick', 'act', 'name']) $(id).hidden = true; shown = ''; if (!mate) arrival?.wait(); scope.close(); $('start').scrollTop = 0; $('pick').focus();
}
$('pick').replaceChildren(...CASES.map(c => new Option(`${c.name}, ${c.age}: ${c.reason.toLowerCase()}`, c.id))); $('pick').value = CASE.id;
$('pick').onchange = () => pickCase($('pick').value);
$('any').onclick = () => { const rest = CASES.filter(c => c.id !== CASE.id); pickCase(rest[Math.floor(Math.random() * rest.length)].id); };

// ---------- listening to his heart ----------
let talked = false;
const scope = makeStethoscope(scene, canvas, camera, { start() { talked = visit.talking; visit.walk(); ctl.release(); ctl.on = false; }, stop() { ctl.on = true; setLens(); if (talked) visit.talk(); else canvas.focus(); } });
$('steth').onclick = () => { if (ctl.on) scope.open(); };
addEventListener('keydown', e => { if (e.code === 'KeyX' && ctl.on && !visit.talking && !$('steth').hidden && !e.repeat && !e.ctrlKey && !e.metaKey) { e.preventDefault(); scope.open(); } });

const ray = new THREE.Raycaster(), mid = new THREE.Vector2(); ray.far = 2.6;
let spot = new THREE.Vector3(), shown = '', tick = 0, target = '';
// Looking out through the open doorway, with nothing beyond it close enough to point at.
const throughDoorway = () => {
  const { origin: o, direction: d } = ray.ray, t = (ROOM.z - o.z) / d.z, x = o.x + d.x * t, y = o.y + d.y * t;
  return t > 0 && t < ray.far && x < HINGE.x && x > HINGE.x - 1 && y > 0 && y < 2.1;
};
function point() {
  if (visit.arriving) { const label = coarse ? 'Skip' : 'Skip (E)'; if ($('act').textContent !== label) $('act').textContent = label; $('act').hidden = false; $('name').hidden = true; shown = ''; return; }
  ray.setFromCamera(mid, camera);
  const first = ray.intersectObjects(ctl.seated ? items.filter(i => i.userData.id !== 'desk-chair') : items)[0], hit = first?.object.parent.userData;
  if (first) spot = first.point;
  const n = hit?.name || '', c = ctl.chair;
  if (n !== shown) { shown = n; $('name').textContent = n; $('name').hidden = !n; }
  const near = Math.hypot(c.x - camera.position.x, c.z - camera.position.z) < 1 || hit?.id === 'desk-chair';
  target = hit?.id === 'patient' ? 'patient' : hit?.id === 'door' || first?.point.z > ROOM.z || (!first && throughDoorway()) ? /* the leaf, or through the doorway */ 'door' : hit?.id === 'curtains' || hit?.id === 'window' ? 'curtains' : 'chair';
  const act = target === 'patient' ? 'Talk' : target === 'door' ? (door.open ? 'Close door' : 'Open door') : target === 'curtains' ? (drape.shut ? 'Open curtains' : 'Close curtains')
    : ctl.seated ? 'Stand up' : near ? 'Sit down' : '', label = act && act + (coarse ? '' : ' (E)');
  if ($('act').textContent !== label) { $('act').textContent = label; $('act').hidden = !label; }
}

const coarse = matchMedia('(pointer: coarse)').matches;
if (coarse) $('how').textContent = 'Type your questions and tap Ask. To look around, tap the room: your left thumb walks and your right thumb looks. Point the dot at the chair, door, curtains or patient and tap the button to use them.';
// Where a point in the room appears on screen, for the hand to reach to.
const onScreen = v => { const d = v.distanceTo(camera.position), ahead = v.clone().applyMatrix4(camera.matrixWorldInverse).z < -0.05; v.project(camera); return ahead ? { x: v.x, y: v.y, d } : { x: 0.2, y: -0.2, d }; };
const handle = () => onScreen(doorLeaf.localToWorld(new THREE.Vector3(-0.865, 1.02, doorLeaf.worldToLocal(camera.position.clone()).z > 0 ? 0.07 : -0.07)));
const hem = () => { // the pulling edge of the curtain panel nearest the dot
  const c = curtains.reduce((a, b) => (Math.abs(a.position.z - spot.z) < Math.abs(b.position.z - spot.z) ? a : b));
  return () => onScreen(c.localToWorld(new THREE.Vector3(0.93, -0.35, 0)));
};
let hold = 0; // the door and curtains wait this long, until the hand has hold of them
const act = () => {
  if (!ctl.on) return;
  if (visit.arriving) { arrival.seat(); return settled(); }
  point();
  if ($('act').hidden) return;
  if (target === 'patient') return visit.talk();
  if (target === 'door') { door.open = !door.open; door.stuck = 0; } else if (target === 'curtains') drape.shut = !drape.shut; else ctl.sitOrStand();
  if (hands) { if (target === 'chair') hands.play('push'); else { hands.play('use', target === 'door' ? handle : hem()); hold = hands.visible ? 0.28 : 0; } }
  point(); canvas.focus();
};
$('act').onclick = act;
addEventListener('keydown', e => { if (e.code === 'KeyE' && !e.repeat && !e.ctrlKey && !e.metaKey) act(); });

// ---------- door and curtains ----------
const door = { open: false, angle: 0, stuck: 0, rate: 2.4 }, drape = { shut: false, k: 0.27 }; // k: how far each panel is stretched
const drawDrape = () => { for (const c of curtains) c.scale.x = c.userData.dir * drape.k; day.intensity = 0.5 - 0.42 * (drape.k - 0.27) / 0.73; renderer.shadowMap.needsUpdate = true; };
drawDrape();
function moveThings(dt) {
  if ((hold -= dt) > 0) return;
  const goal = door.open ? DOOR_OPEN : 0, gap = goal - door.angle;
  if (gap) {
    const next = door.angle + Math.sign(gap) * Math.min(Math.abs(gap), dt * door.rate);
    if (ctl.swingDoor(door.angle, next)) { door.angle = next; door.stuck = 0; doorLeaf.rotation.y = next; renderer.shadowMap.needsUpdate = true; }
    else if (!door.stuck) { door.stuck = 1; say('Something is in the way of the door', 3000); }
  }
  const want = drape.shut ? 1 : 0.27, d = want - drape.k;
  if (d) { drape.k += Math.sign(d) * Math.min(Math.abs(d), dt * 0.9); drawDrape(); }
}

// ---------- eye chart: P hangs it exactly where the dot points ----------
const hang = s => { eyeChart.position.set(s.x, s.y, s.z); eyeChart.rotation.y = s.ry; renderer.shadowMap.needsUpdate = true; };
hang({ x: -0.58, y: 1.62, z: -ROOM.z, ry: 0 }); // beside the gloves
// Change this key when the default spot changes, so an older saved spot does not override it.
const SPOT = 'gp-eye-chart-2';
try { const s = JSON.parse(localStorage.getItem(SPOT)); if (s && [s.x, s.y, s.z, s.ry].every(Number.isFinite)) hang(s); } catch { /* storage is optional */ }
let hintTimer;
const say = (t, ms) => { $('hint').textContent = t; $('hint').hidden = false; clearTimeout(hintTimer); hintTimer = setTimeout(() => { $('hint').hidden = true; }, ms); };
const aim = new THREE.Raycaster();
function hangHere() {
  if (!ctl.on) return;
  camera.updateMatrixWorld(); aim.setFromCamera(mid, camera);
  const h = aim.intersectObjects(items.filter(i => i !== eyeChart))[0], q = h?.point, n = h?.face.normal;
  const wall = h?.object.parent.userData.id === 'shell' && Math.abs(n.y) < 0.1 && (Math.abs(Math.abs(q.x) - ROOM.x) < 0.002 ? 'x' : Math.abs(Math.abs(q.z) - ROOM.z) < 0.002 ? 'z' : '');
  if (!wall) return say('Point the dot at an empty part of a wall', 4000);
  const lim = (v, m) => Math.max(-m, Math.min(m, v)), s = { x: q.x, y: Math.max(0.42, Math.min(ROOM.h - 0.3, q.y)), z: q.z, ry: Math.atan2(n.x, n.z) };
  if (wall === 'x') s.z = lim(s.z, ROOM.z - 0.18); else s.x = lim(s.x, ROOM.x - 0.18);
  hang(s); hands?.play('tap', () => onScreen(eyeChart.position.clone().setY(eyeChart.position.y - 0.17)));
  try { localStorage.setItem(SPOT, JSON.stringify(s)); } catch { /* not remembered */ }
  const name = wall === 'x' ? (s.x > 0 ? 'blue' : 'desk') : (s.z > 0 ? 'door' : 'back');
  say(`Eye chart spot: ${name} wall, ${(wall === 'x' ? s.z : s.x).toFixed(2)}, ${s.y.toFixed(2)}`, 12000);
}
$('hang').onclick = () => { hangHere(); canvas.focus(); };
if (coarse) $('hang').textContent = 'Hang eye chart here';
addEventListener('keydown', e => { if (e.code === 'KeyP' && !e.repeat && !e.ctrlKey && !e.metaKey) hangHere(); });

function enter() {
  visit.begin();
  ctl.on = true; ctl.touch = coarse;
  $('start').hidden = true; $('dot').hidden = false; $('hang').hidden = false; $('stick').hidden = !coarse;
  canvas.focus();
}
$('go').onclick = () => { // the visit begins in the desk chair, facing the patient
  enter(); arrive();
};

// ---------- he comes in ----------
const view = { time: 0, yaw: null }, face = new THREE.Vector3(); // the doctor's eyes follow him, until the player looks elsewhere
function arrive() {
  Object.assign(ctl.chair, { x: -1.12, z: -0.05, vx: 0, vz: 0 }); ctl.seated = true; camera.position.set(ctl.chair.x, 1.2, ctl.chair.z);
  ctl.yaw = ctl.chair.yaw = Math.PI - 0.2; ctl.pitch = -0.07;
  door.open = false; door.angle = doorLeaf.rotation.y = 0; setDoorAngle(0);
  if (couch) { ctl.seated = false; camera.position.set(FRONT.x, 1.58, FRONT.z); ctl.yaw = Math.atan2(FRONT.x - COUCH.x, FRONT.z - COUCH.z); ctl.pitch = -0.16; return settled(); }
  // With somebody beside him, both are already in the room.
  if (mate || matchMedia('(prefers-reduced-motion: reduce)').matches) { arrival.seat(); return settled(); }
  ctl.yaw = ctl.chair.yaw = Math.PI + 0.42; visit.arriving = ctl.still = true; document.body.classList.add('arriving'); Object.assign(view, { time: 99, yaw: ctl.yaw }); arrival.start(); point();
}
function settled() {
  visit.arriving = ctl.still = door.open = false; door.rate = 2.4; document.body.classList.remove('arriving'); Object.assign(view, { time: 1.2, yaw: ctl.yaw });
  renderer.shadowMap.needsUpdate = true; $('act').hidden = true; visit.talk(); // does nothing while the diagnosis form is open; closing that starts the talk
}
visit.again = () => arrive();
function welcome(dt) {
  if (arrival?.active) {
    const { t } = arrival, x = patient.place.position.x;
    door.rate = 1.9; door.open = t > 0.45 && x > -0.55; // it closes behind him
    renderer.shadowMap.needsUpdate = true; if (arrival.update(dt)) settled();
  }
  if (view.time > 0 && (view.time -= dt) > 0) {
    if (Math.abs(ctl.yaw - view.yaw) > 1e-6) { view.time = 0; return; }
    const to = visit.arriving ? arrival.head(face) : couch ? face.set(COUCH.x, 1.3, COUCH.z) : face.set(mate ? -1.27 : -1.53, 1.2, 1.6), want = Math.atan2(camera.position.x - to.x, camera.position.z - to.z), k = 1 - Math.exp(-3.5 * dt);
    ctl.yaw += Math.atan2(Math.sin(want - ctl.yaw), Math.cos(want - ctl.yaw)) * k; ctl.pitch += ((couch ? -0.16 : -0.07) - ctl.pitch) * k; view.yaw = ctl.yaw;
  }
}

// Keep your place in the room if the page updates while it is open.
const hot = window.claude?.hot;
const restore = d => {
  if (d?.visit?.id && d.visit.id !== CASE.id) pickCase(d.visit.id);
  visit.restore(d?.visit);
  if (d?.on) {
    if (d.door) { door.open = true; door.angle = DOOR_OPEN; doorLeaf.rotation.y = DOOR_OPEN; setDoorAngle(DOOR_OPEN); }
    if (d.drape) { drape.shut = true; drape.k = 1; drawDrape(); }
    if (d.chair && ctl.free(d.chair.x, d.chair.z, 0.26)) Object.assign(ctl.chair, d.chair);
    ctl.seated = !!d.seated;
    if (ctl.seated) camera.position.set(ctl.chair.x, 1.2, ctl.chair.z); else if (ctl.free(d.x, d.z)) camera.position.set(d.x, ctl.STAND, d.z);
    ctl.yaw = d.yaw; ctl.pitch = d.pitch; enter(); }
};
hot?.snapshot?.(() => ({ on: ctl.on, x: camera.position.x, z: camera.position.z, yaw: ctl.yaw, pitch: ctl.pitch, seated: ctl.seated, chair: { ...ctl.chair }, door: door.open, drape: drape.shut, visit: visit.save() }));
hot?.ready ? hot.ready(restore) : restore(hot?.data);

let was = '';
function placeChair() {
  const { x, z, yaw } = ctl.chair, now = `${x.toFixed(3)},${z.toFixed(3)},${yaw.toFixed(2)}`;
  if (now === was) return;
  was = now;
  for (const o of [deskChair.base, deskChair.seat, deskChair.under]) { o.position.x = x; o.position.z = z; }
  deskChair.seat.rotation.y = yaw; renderer.shadowMap.needsUpdate = true;
}

let last = performance.now();
renderer.setAnimationLoop(now => {
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now;
  welcome(dt); if (!scope.on) ctl.update(dt); heart?.update(dt);
  moveThings(dt);
  placeChair();
  if (patient) { patient.update(dt, camera.position); mate?.update(dt, camera.position); visit.update(dt); } scope.update(dt);
  const close = +(visit.talking && ctl.on); if (!scope.on)
  if (Math.abs(close - lean) > 0.001) { lean += (close - lean) * (1 - Math.exp(-4 * dt)); if (Math.abs(close - lean) < 0.002) lean = close; setLens(); }
  renderer.render(scene, camera);
  if (hands && ctl.on) {
    const p = camera.position, speed = Math.min(2, Math.hypot(p.x - was0.x, p.z - was0.z) / dt);
    hands.update(dt, { speed: ctl.seated ? 0 : speed, yaw: ctl.yaw, pitch: ctl.pitch }); hands.render(renderer, camera.aspect);
  }
  was0.x = camera.position.x; was0.z = camera.position.z;
  if (ctl.on && ++tick % 6 === 0) point();
});
// Everybody has a body of their own in models/patients/. It is fetched when the patient is chosen.
const button = (text, on) => { $('go').disabled = !on; $('go').textContent = text; };
async function bring() {
  const mine = ++wanted, { id } = CASE, look = LOOKS[id] || LOOKS.brooks, file = LOOKS[id] ? id : 'brooks'; button('Calling the patient…', false);
  try {
    const both = await Promise.all([look.alone ? makePatient(scene, file, look.with, SEAT) : makePatient(scene, file, look, look.table ? COUCH : SEAT, { quiet: !!look.with }), look.with && !look.alone ? makePatient(scene, `${file}-with`, look.with, BESIDE, { standing: true }) : null]);
    if (mine !== wanted) return both.forEach(p => p?.remove()); // somebody else was chosen meanwhile
    patient?.remove(); mate?.remove(); [patient, mate] = both; for (const p of both) p?.update(0.03, camera.position);
    const exam = EXAMS[file]; couch = !!look.table; heart = patient.heart = exam ? makeHeart(exam) : null; scope.set(patient, heart, exam); $('steth').hidden = !exam;
    figure.position.set(couch ? COUCH.x - SEAT.x : 0, couch ? COUCH.y : 0, couch ? COUCH.z - SEAT.z + 0.1 : 0); figure.updateMatrixWorld(true);
    moveGuestChair(0); arrival = couch ? { active: false, wait() {}, seat() {}, start() {} } : makeArrival(patient, SEAT, { chair: moveGuestChair, doorway: () => door.angle / DOOR_OPEN, handle: () => doorLeaf.localToWorld(new THREE.Vector3(-0.865, 1.08, 0.25)) });
    if (mate || couch) arrival.seat(); else if (!ctl.on) arrival.wait(); // he is outside until the visit starts
    renderer.shadowMap.needsUpdate = true; button('Start the visit', true); try { sessionStorage.removeItem('gp-tries'); } catch { /* not counted */ }
  } catch (e) { if (mine !== wanted) return; console.warn('The patient did not load', e); button('The patient could not load. Reload to try again.', false); }
}
bring();
if (location.hostname === 'localhost') window.game = { visit, pickCase, get kase() { return CASE; }, get patient() { return patient; }, get mate() { return mate; }, get heart() { return heart; }, scope, frame: () => { renderer.render(scene, camera); hands.render(renderer, camera.aspect); }, camera, ctl, renderer, door, drape, moveThings, get arrival() { return arrival; } };
