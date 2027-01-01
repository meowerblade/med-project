// The exam room. Units are metres; x = right, y = up, z = toward the door.
// Each item() is one named thing the player can point at, so later features
// (examining, ordering tests) can attach to items by id.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from './textures.js';

export const ROOM = { x: 2.1, z: 2.5, h: 2.7 };
export const TABLE = { x: 1.0, z: -0.95, ry: Math.PI + 0.977 };
// Floor areas nobody can enter: centre, half sizes, rotation.
const area = (x0, x1, z0, z1) => ({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: (x1 - x0) / 2, d: (z1 - z0) / 2, ry: 0 });
export const BLOCKS = [
  { x: TABLE.x + Math.cos(TABLE.ry) * 0.08, z: TABLE.z - Math.sin(TABLE.ry) * 0.08, w: 0.94, d: 0.33, ry: TABLE.ry },
  area(-2.1, -1.02, 0.55, 1.2),   // desk: set back on the doctor's side, so knees fit under it
  area(-2.1, -1.52, -2.5, -1.05), // sink cabinets
  area(-1.78, -1.22, 1.2, 1.8),   // guest chair across the desk
  area(-2.1, -1.64, -1.05, -0.56), // printer stand
  area(1.74, 2.1, 0.76, 1.97),     // slim desk
  area(1.54, 2.1, 1.96, 2.5),      // filing cabinet
];
// The door leaf is a moving block; setDoorAngle keeps it in step with the picture (0 = shut).
export const HINGE = { x: 0.87, z: 2.44 }, DOOR_OPEN = -1.54;
const leaf = { x: 0, z: 0, w: 0.5, d: 0.022, ry: 0 };
BLOCKS.push(leaf);
export function setDoorAngle(a) { leaf.ry = a; leaf.x = HINGE.x - Math.cos(a) * 0.5; leaf.z = HINGE.z + Math.sin(a) * 0.5; }
setDoorAngle(0);

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildRoom(scene) {
  const std = (color, roughness = 0.6, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const dark = T.woodTex('#54433b', '#2a1d18'), cherry = T.woodTex('#6b3d28', '#3a1a10');
  const wallMap = T.wallTex(); wallMap.repeat.set(2.5, 2.5);
  const M = {
    wall: std('#fff', 0.85, { map: wallMap }), ceil: std('#efeae0', 0.95, { emissive: '#8d867a', emissiveIntensity: 0.35 }),
    base: std('#33221c', 0.5), blue: std('#5c86a3', 0.8), corridor: std('#a9967c', 0.5), alu: std('#a9b0b3', 0.35, { metalness: 0.5 }),
    wallTrim: std('#dcd3ba', 0.85), stone: std('#ece5d3', 0.32), linen: std('#fbfbfa', 0.95), charcoal: std('#3c3e42', 0.75), wood: std('#fff', 0.45, { map: dark }), cherry: std('#fff', 0.35, { map: cherry }),
    vinyl: std('#a3947f', 0.42), shell: std('#ddd6c6', 0.42), shellDark: std('#b3aa98', 0.5),
    white: std('#eef0f0', 0.35), grey: std('#b9bec0', 0.4), black: std('#17181a', 0.5), rubber: std('#26282b', 0.85),
    steel: std('#d4d7d8', 0.22, { metalness: 0.95 }), navy: std('#1c2f4c', 0.8), 
    glove: std('#2456c8', 0.6), red: std('#d8402f', 0.5), smoke: std('#30383a', 0.25),
    paper: std('#f4f3ee', 0.9, { side: THREE.DoubleSide }), purple: std('#4b3b8f', 0.5),
  };
  const pic = (tex, glow) => glow
    ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
    : std('#fff', 0.8, { map: tex });

  // ---------- building helpers; they add to the current group ----------
  let cur;
  const put = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.rotation.set(rx, ry, rz); cur.add(m); return m;
  };
  // Rounded box with texture scaled to real size. grain=true lays wood grain sideways.
  const box = (w, h, d, mat, x, y, z, { r = 0.006, grain = false, rot = [0, 0, 0] } = {}) => {
    const g = new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
    if (mat.map) {
      const uv = g.attributes.uv, per = uv.count / 6, o = T.rnd(), dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
      for (let i = 0; i < uv.count; i++) {
        const [a, b] = dims[Math.floor(i / per)], u = uv.getX(i) * a, v = uv.getY(i) * b;
        grain ? uv.setXY(i, v * 1.6 + o, u + o) : uv.setXY(i, u * 1.6 + o, v + o);
      }
    }
    return put(g, mat, x, y, z, ...rot);
  };
  const cyl = (r1, r2, h, mat, x, y, z, rx = 0, rz = 0, seg = 24) => put(new THREE.CylinderGeometry(r1, r2, h, seg), mat, x, y, z, rx, 0, rz);
  const ball = (r, mat, x, y, z) => put(new THREE.SphereGeometry(r, 20, 14), mat, x, y, z);
  const tube = (pts, r, mat, seg = 40) => put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), seg, r, 8), mat);
  const coil = (a, b, rad, turns, r, mat) => {
    const A = V(...a), B = V(...b), pts = [];
    for (let i = 0; i <= turns * 8; i++) {
      const t = i / (turns * 8), p = A.clone().lerp(B, t), k = t * turns * Math.PI * 2;
      pts.push([p.x + Math.cos(k) * rad, p.y, p.z + Math.sin(k) * rad]);
    }
    tube(pts, r, mat, turns * 10);
  };
  const plane = (w, h, mat, x, y, z, rx = 0, ry = 0, rz = 0) => put(new THREE.PlaneGeometry(w, h), mat, x, y, z, rx, ry, rz);
  // Side profile pushed through depth d, centred on z.
  const extrude = (pts, d, mat, z, bevel = 0.02) => {
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p)));
    return put(new THREE.ExtrudeGeometry(s, { depth: d - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 12 }), mat, 0, 0, z - d / 2 + bevel);
  };

  const items = [];
  const item = (id, name, pos, ry, build) => {
    const g = new THREE.Group(); cur = g; build();
    g.position.set(...pos); g.rotation.y = ry; g.updateMatrixWorld(true);
    // Merge by material: far fewer draw calls, which matters on an iPad.
    const by = new Map();
    g.traverse(o => { if (o.isMesh) by.set(o.material, [...(by.get(o.material) || []), o]); });
    const out = new THREE.Group(); out.userData = { id, name };
    for (const [mat, ms] of by) {
      const geo = mergeGeometries(ms.map(m => { const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry; q.clearGroups(); return q.applyMatrix4(m.matrixWorld); }));
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = !mat.isMeshBasicMaterial; mesh.receiveShadow = true; out.add(mesh);
    }
    scene.add(out); items.push(out); return out;
  };

  const { x: X, z: Z, h: H } = ROOM;
  const wallUV = (geo, w, h) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h); };
  // Wall with a rectangular opening [x0, x1, y0, y1], in the wall's own coordinates.
  const holed = (w, [a, b, c, d]) => {
    const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, H], [-w / 2, H]].map(p => new THREE.Vector2(...p)));
    s.holes.push(new THREE.Path([[a, c], [a, d], [b, d], [b, c]].map(p => new THREE.Vector2(...p))));
    return new THREE.ShapeGeometry(s);
  };
  const WIN = [-1.95, -0.45, 1.05, 2.4];          // on the right wall, along z
  const DOOR = [-0.12, 0.9]; // corridor door, along x

  // ---------- shell ----------
  item('shell', '', [0, 0, 0], 0, () => {
    wallUV(plane(X * 2, Z * 2, std('#fff', 0.38, { map: T.floorTex() }), 0, 0, 0, -Math.PI / 2).geometry, X * 2, Z * 2);
    plane(X * 2, Z * 2, M.ceil, 0, H, 0, Math.PI / 2);
    wallUV(plane(X * 2, H, M.wall, 0, H / 2, -Z).geometry, X * 2, H);
    put(holed(X * 2, [-DOOR[1], -DOOR[0], 0.001, 2.1]), M.wall, 0, 0, Z, 0, Math.PI);
    wallUV(plane(Z * 2, H, M.wall, -X, H / 2, 0, 0, Math.PI / 2).geometry, Z * 2, H);
    put(holed(Z * 2, WIN), M.blue, X, 0, 0, 0, -Math.PI / 2);
    box(X * 2, 0.11, 0.022, M.base, 0, 0.055, -Z);
    for (const x of [-X, X]) box(0.022, 0.11, Z * 2, M.base, x, 0.055, 0);
    box(X + DOOR[0] - 0.06, 0.11, 0.022, M.base, (DOOR[0] - 0.06 - X) / 2, 0.055, Z); box(X - DOOR[1] - 0.06, 0.11, 0.022, M.base, (X + DOOR[1] + 0.06) / 2, 0.055, Z);
    // corridor glimpsed through the open door
    plane(7, 1.5, M.corridor, 1, -0.002, Z + 0.75, -Math.PI / 2); plane(7, H, M.wall, 1, H / 2, Z + 1.5, 0, Math.PI); plane(7, 1.5, M.ceil, 1, 2.5, Z + 0.75, Math.PI / 2);
  });
  item('lights', '', [0, 0, 0], 0, () => {
    const glow = new THREE.MeshBasicMaterial({ color: '#fbfcff' });
    for (const x of [-0.95, 0.95]) { box(0.62, 0.03, 1.22, M.white, x, H - 0.012, 0); plane(0.56, 1.16, glow, x, H - 0.029, 0, Math.PI / 2); }
  });

  // ---------- window ----------
  item('window', 'Window', [X, 0, 0], -Math.PI / 2, () => {
    const [a, b, c, d] = WIN, cx = (a + b) / 2, cy = (c + d) / 2, w = b - a, h = d - c, split = cx;
    plane(6, 3.75, new THREE.MeshBasicMaterial({ map: T.outsideTex(), toneMapped: false }), -1.0, 1.75, -1.4);
    for (const x of [a, b]) box(0.02, h, 0.18, M.wallTrim, x, cy, -0.09); box(w, 0.02, 0.18, M.wallTrim, cx, d, -0.09);
    box(w + 0.12, 0.035, 0.26, M.stone, cx, c - 0.01, -0.06, { r: 0.012 });
    for (const x of [a + 0.03, split, b - 0.03]) box(0.05, h, 0.06, M.alu, x, cy, -0.13);
    for (const y of [c + 0.03, d - 0.03]) box(w, 0.05, 0.06, M.alu, cx, y, -0.13);
    // both sashes shut, with glass and a latch where they meet
    const glass = new THREE.MeshBasicMaterial({ map: T.glassTex(), transparent: true, depthWrite: false });
    for (const [l, r] of [[a, split], [split, b]]) {
      plane(r - l - 0.05, h - 0.09, glass, (l + r) / 2, cy, -0.12);
      for (const x of [l + 0.065, r - 0.045]) box(0.03, h - 0.1, 0.035, M.alu, x, cy, -0.115); for (const y of [c + 0.07, d - 0.07]) box(r - l - 0.06, 0.03, 0.035, M.alu, (l + r) / 2, y, -0.115);
    }
    box(0.03, 0.09, 0.02, M.steel, split, cy - 0.1, -0.088); box(0.022, 0.075, 0.016, M.black, split, cy - 0.075, -0.074, { r: 0.006 });
  });

  // ---------- curtains: two panels, each anchored at its outer end and stretched by main.js ----------
  const RAIL = [-2.17, -0.27], half = (RAIL[1] - RAIL[0]) / 2;
  item('curtains', 'Curtains', [X, 2.5, 0], -Math.PI / 2, () => {
    cyl(0.011, 0.011, RAIL[1] - RAIL[0] + 0.06, M.steel, (RAIL[0] + RAIL[1]) / 2, 0, 0.13, 0, Math.PI / 2);
    for (const x of RAIL) { ball(0.02, M.steel, x + (x < -1 ? -0.035 : 0.035), 0, 0.13); box(0.02, 0.03, 0.13, M.steel, x, 0, 0.065); }
  });
  const curtainMat = std('#fff', 0.95, { map: T.curtainTex(), side: THREE.DoubleSide });
  const curtains = [1, -1].map(dir => {
    const panel = item('curtains', 'Curtains', [0, 0, 0], 0, () => {
      const g = new THREE.PlaneGeometry(half + 0.02, 1.6, 120, 1), P = g.attributes.position;
      g.translate((half + 0.02) / 2, 0, 0);
      for (let i = 0; i < P.count; i++) { const u = P.getX(i) / half; P.setZ(i, 0.036 * Math.sin(u * Math.PI * 18) * (1 + 0.25 * Math.sin(u * 11)) * (P.getY(i) > 0 ? 0.75 : 1)); }
      g.computeVertexNormals(); put(g, curtainMat);
    });
    panel.position.set(X - 0.13, 1.7, dir > 0 ? RAIL[0] : RAIL[1]); panel.rotation.y = -Math.PI / 2; panel.userData.dir = dir;
    return panel;
  });

  // ---------- back wall, beside the sink ----------
  item('gloves', 'Gloves', [-1.0, 1.62, -Z], 0, () => {
    for (let i = 0; i < 3; i++) {
      const y = 0.13 - i * 0.13;
      box(0.25, 0.115, 0.085, M.white, 0, y, 0.05); box(0.252, 0.05, 0.087, M.purple, 0, y - 0.03, 0.05, { r: 0.004 });
      const o = cyl(0.045, 0.045, 0.004, M.navy, 0, y + 0.012, 0.0935, Math.PI / 2); o.scale.set(1.5, 1, 0.55);
      const q = ball(0.024, M.glove, 0, y + 0.012, 0.094); q.scale.set(1.7, 0.6, 0.5);
    }
    for (const y of [-0.195, -0.065, 0.065, 0.195]) box(0.29, 0.007, 0.11, M.white, 0, y, 0.055, { r: 0.003 });
    for (const x of [-0.142, 0.142]) for (const z of [0.004, 0.106]) box(0.007, 0.42, 0.007, M.white, x, 0, z, { r: 0.003 });
  });
  item('sharps', 'Sharps bin', [-1.0, 1.14, -Z], 0, () => {
    box(0.3, 0.23, 0.14, M.white, 0, -0.05, 0.07, { r: 0.02 }); box(0.29, 0.13, 0.13, M.smoke, 0, 0.115, 0.066, { r: 0.03 }); box(0.31, 0.025, 0.15, M.white, 0, 0.07, 0.075);
    box(0.1, 0.06, 0.006, M.red, -0.06, -0.05, 0.141); cyl(0.012, 0.012, 0.012, M.grey, 0.1, -0.05, 0.142, Math.PI / 2);
  });
  const outlet = (id, pos, ry, sw) => item(id, sw ? 'Light switch' : '', pos, ry, () => {
    box(0.075, 0.12, 0.008, M.steel, 0, 0, 0.004);
    if (sw) box(0.02, 0.045, 0.014, M.white, 0, 0, 0.01); else for (const y of [-0.026, 0.026]) box(0.036, 0.034, 0.008, M.smoke, 0, y, 0.007);
  });
  outlet('outlet-1', [1.75, 0.42, -Z], 0); outlet('outlet-2', [X, 0.42, 0.3], -Math.PI / 2); outlet('switch', [-0.36, 1.2, Z], Math.PI, true);

  // ---------- eye chart: built at the origin, hung on a wall by main.js ----------
  const eyeChart = item('eye-chart', 'Eye chart', [0, 0, 0], 0, () => {
    box(0.345, 0.545, 0.014, M.alu, 0, 0, 0.007, { r: 0.004 }); plane(0.32, 0.52, pic(T.eyeTex()), 0, 0, 0.0146);
  });

  // ---------- sink run on the left wall: local x runs from the doctor's chair to the back corner ----------
  const left = [-X, 0, -1.05], LY = Math.PI / 2, S0 = 0, S1 = Z - 1.05;
  const handle = (x, y, z, v = true) => tube(v ? [[x, y - 0.06, z], [x, y - 0.05, z + 0.03], [x, y + 0.05, z + 0.03], [x, y + 0.06, z]] : [[x - 0.06, y, z], [x - 0.05, y, z + 0.03], [x + 0.05, y, z + 0.03], [x + 0.06, y, z]], 0.0055, M.steel, 20);
  const slab = (x0, x1, y0, y1, z) => box(x1 - x0 - 0.006, y1 - y0 - 0.006, 0.018, M.wood, (x0 + x1) / 2, (y0 + y1) / 2, z + 0.009, { r: 0.003 });

  // Desk juts out from the left wall with a rounded end, so doctor and patient sit around it.
  item('desk', 'Desk', [-X, 0, 0.8], 0, () => {
    const s = new THREE.Shape(); s.moveTo(0, -0.45); s.lineTo(0.7, -0.45); s.absarc(0.7, 0, 0.45, -Math.PI / 2, Math.PI / 2, false); s.lineTo(0, 0.45); s.closePath();
    put(new THREE.ExtrudeGeometry(s, { depth: 0.024, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 3, curveSegments: 32 }), M.stone, 0, 0.751, 0, Math.PI / 2);
    box(0.03, 0.68, 0.6, M.wood, 0.016, 0.38, 0); box(0.75, 0.3, 0.02, M.wood, 0.4, 0.57, 0.12, { grain: true });
    cyl(0.04, 0.04, 0.7, M.steel, 0.8, 0.37, 0); cyl(0.2, 0.21, 0.02, M.steel, 0.8, 0.012, 0, 0, 0, 36);
    box(0.3, 0.38, 0.16, M.black, 0.24, 0.22, 0.24);
  });
  item('computer', 'Clinic computer', [-X, 0.757, 0.8], 0, () => {
    // screen on a wall arm, turned to the doctor but visible to the patient
    box(0.02, 0.16, 0.1, M.black, 0.01, 0.36, 0.08); tube([[0.02, 0.36, 0.08], [0.12, 0.36, 0.16], [0.24, 0.36, 0.09]], 0.014, M.black);
    const g = cur, s = new THREE.Group(); g.add(s); cur = s; s.position.set(0.28, 0.36, 0.06); s.rotation.y = 2.35;
    box(0.53, 0.34, 0.032, M.black, 0, 0, 0, { r: 0.008 }); plane(0.49, 0.294, pic(T.pcTex(), true), 0, 0.004, 0.017); box(0.14, 0.14, 0.04, M.black, 0, 0, -0.03, { r: 0.015 });
    s.position.set(0.3, 0.36, 0.05);
    const k = new THREE.Group(); g.add(k); cur = k; k.position.set(0.62, 0, -0.27); k.rotation.y = Math.PI - 0.06;
    box(0.44, 0.018, 0.15, M.black, 0, 0.012, 0, { rot: [0.05, 0, 0] });
    for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) box(0.024, 0.008, 0.021, M.rubber, -0.187 + c * 0.0287, 0.026 - (r - 2) * 0.0013, -0.054 + r * 0.026, { r: 0.002, rot: [0.05, 0, 0] });
    box(0.06, 0.03, 0.1, M.black, 0.32, 0.016, 0, { r: 0.014 }); cur = g;
  });
  item('charts', 'Patient charts', [-X, 1.35, -0.45], LY, () => {
    box(0.3, 0.42, 0.012, M.smoke, 0, 0, 0.006);
    for (let i = 0; i < 3; i++) { const y = -0.14 + i * 0.13; box(0.3, 0.1, 0.008, M.smoke, 0, y, 0.075, { rot: [0.18, 0, 0] }); box(0.3, 0.008, 0.07, M.smoke, 0, y - 0.05, 0.035); box(0.23, 0.17, 0.014, i === 1 ? M.stone : M.linen, 0.01 * i, y + 0.035, 0.045, { rot: [0.14, 0, 0] }); }
  });
  item('cabinets', 'Supply cupboards', left, LY, () => {
    const F = 0.56, c = 0.72, G = F - 0.02;
    box(c, 0.76, G, M.wood, c / 2, 0.48, G / 2); box(c, 0.1, F - 0.08, M.base, c / 2, 0.05, F / 2 - 0.04);
    slab(0.36, c, 0.11, 0.69, G); handle(0.41, 0.57, G + 0.016); slab(0.36, c, 0.69, 0.86, G); handle(0.54, 0.775, G + 0.016, false);
    slab(0.01, 0.36, 0.11, 0.86, G);
    box(S1 - c, 0.17, 0.02, M.wood, (S1 + c) / 2, 0.775, F - 0.01, { grain: true }); // rail above the open knee space
    box(S1 - c, 0.73, 0.02, M.wood, (S1 + c) / 2, 0.365, 0.24); box(S1 - c, 0.11, 0.02, M.base, (S1 + c) / 2, 0.055, 0.255);
  });
  item('waste', 'Waste bin', left, LY, () => {
    box(0.24, 0.2, 0.012, M.steel, 0.185, 0.7, 0.562); box(0.2, 0.15, 0.012, M.alu, 0.185, 0.695, 0.57, { rot: [-0.06, 0, 0] });
  });
  item('printer-stand', 'Printer stand', [-X, 0, -0.8], LY, () => {
    for (const x of [-0.21, 0.21]) for (const z of [0.04, 0.42]) { box(0.03, 0.57, 0.03, M.black, x, 0.335, z, { r: 0.004 }); cyl(0.024, 0.024, 0.022, M.rubber, x, 0.024, z, 0, Math.PI / 2); }
    box(0.47, 0.025, 0.44, M.wood, 0, 0.63, 0.23, { grain: true }); box(0.44, 0.02, 0.41, M.wood, 0, 0.17, 0.23, { grain: true });
    box(0.44, 0.1, 0.4, M.wood, 0, 0.565, 0.225, { grain: true }); box(0.43, 0.09, 0.016, M.wood, 0, 0.565, 0.433, { grain: true }); handle(0, 0.565, 0.44, false);
    for (const [y, a] of [[0.207, 0.04], [0.262, -0.06]]) { box(0.3, 0.05, 0.215, M.linen, 0, y, 0.24, { rot: [0, a, 0] }); box(0.12, 0.051, 0.216, M.navy, 0, y, 0.24, { rot: [0, a, 0] }); } // paper packs
  });
  item('printer', 'Printer', [-X, 0.643, -0.8], LY, () => {
    box(0.4, 0.09, 0.36, M.grey, 0, 0.05, 0.22, { r: 0.012 }); box(0.36, 0.06, 0.012, M.white, 0, 0.05, 0.402); box(0.1, 0.014, 0.012, M.smoke, 0, 0.072, 0.405); // paper drawer
    box(0.4, 0.15, 0.36, M.white, 0, 0.165, 0.22, { r: 0.02 }); box(0.3, 0.035, 0.02, M.black, 0, 0.215, 0.394); // slot
    box(0.4, 0.045, 0.28, M.white, 0, 0.262, 0.18, { r: 0.016 }); box(0.29, 0.008, 0.13, M.smoke, 0, 0.243, 0.34, { r: 0.003 });
    plane(0.21, 0.13, M.paper, 0, 0.249, 0.35, -Math.PI / 2 + 0.06, 0, 0.03);
    box(0.09, 0.012, 0.06, M.black, 0.13, 0.288, 0.27, { rot: [0.25, 0, 0] }); plane(0.066, 0.036, new THREE.MeshBasicMaterial({ color: '#7fc4e8' }), 0.13, 0.2955, 0.272, -Math.PI / 2 + 0.25);
    cyl(0.006, 0.006, 0.006, M.red, 0.05, 0.286, 0.29); ball(0.004, new THREE.MeshBasicMaterial({ color: '#58d977' }), 0.03, 0.286, 0.29);
    tube([[-0.15, 0.06, 0.04], [-0.24, 0.0, 0.03], [-0.25, -0.35, 0.03], [-0.27, -0.6, 0.04]], 0.004, M.black);
  });
  item('wall-cupboards', 'Wall cupboards', left, LY, () => {
    const D = 0.33, a = S0, b = 0.86, top = 2.34, m = (a + b) / 2, n = (b + S1) / 2;
    box(b - a, top - 1.86, D, M.wood, m, (top + 1.86) / 2, D / 2); box(S1 - b, top - 1.5, D, M.wood, n, (top + 1.5) / 2, D / 2);
    slab(a, m, 1.86, top, D); slab(m, b, 1.86, top, D); handle(m - 0.045, 1.98, D + 0.016); handle(m + 0.045, 1.98, D + 0.016);
    slab(b, n, 1.5, top, D); slab(n, S1 - 0.01, 1.5, top, D); handle(n - 0.045, 1.64, D + 0.016); handle(n + 0.045, 1.64, D + 0.016);
    box(S1 - a, H - top, D + 0.03, M.wallTrim, (a + S1) / 2, (H + top) / 2, (D + 0.03) / 2, { r: 0.003 }); // soffit
  });
  item('sink', 'Sink', left, LY, () => {
    const y = 0.885, D = 0.6, a = 0.84, b = 1.32, f = 0.48, k = 0.14, e = { r: 0.003 }, cx = (a + b) / 2, cz = (k + f) / 2, w = b - a, d = f - k;
    box(a - S0 + 0.01, 0.04, D, M.stone, (a + S0 - 0.01) / 2, y, D / 2, e); box(S1 - b, 0.04, D, M.stone, (S1 + b) / 2, y, D / 2, e);
    box(w, 0.04, D - f, M.stone, cx, y, (D + f) / 2, e); box(w, 0.04, k, M.stone, cx, y, k / 2, e);
    box(S1 - S0, 0.1, 0.018, M.stone, (S0 + S1) / 2, 0.955, 0.009); box(0.018, 0.1, D, M.stone, S1 - 0.009, 0.955, D / 2);
    for (const s of [-1, 1]) { box(0.012, 0.16, d + 0.02, M.stone, cx + s * w / 2, 0.82, cz); box(w + 0.02, 0.16, 0.012, M.stone, cx, 0.82, cz + s * d / 2); }
    box(w, 0.012, d, M.stone, cx, 0.745, cz); cyl(0.032, 0.032, 0.006, M.steel, cx, 0.754, cz);
    box(0.24, 0.018, 0.05, M.steel, cx, 0.914, 0.08, { r: 0.008 });
    tube([[cx, 0.915, 0.08], [cx, 1.13, 0.08], [cx, 1.21, 0.125], [cx, 1.2, 0.21], [cx, 1.13, 0.235]], 0.011, M.steel);
    for (const s of [-1, 1]) { cyl(0.013, 0.017, 0.05, M.steel, cx + s * 0.095, 0.945, 0.08); box(0.02, 0.011, 0.11, M.steel, cx + s * 0.115, 0.977, 0.125, { r: 0.005, rot: [-0.2, s * 0.5, 0] }); }
  });
  item('sanitiser', 'Soap and hand sanitiser', left, LY, () => {
    for (const x of [0.13, 0.31]) { box(0.13, 0.25, 0.1, M.white, x, 1.42, 0.05, { r: 0.03 }); box(0.055, 0.1, 0.008, M.smoke, x, 1.44, 0.1, { r: 0.003 }); box(0.08, 0.04, 0.07, M.grey, x, 1.29, 0.04, { r: 0.01 }); }
  });
  item('towels', 'Paper towels', left, LY, () => {
    box(0.32, 0.25, 0.2, M.smoke, 0.62, 1.43, 0.1, { r: 0.045 }); box(0.27, 0.025, 0.16, M.grey, 0.62, 1.305, 0.085); plane(0.2, 0.06, M.paper, 0.62, 1.27, 0.12, 0.1);
  });
  item('clipboard', 'Clipboard', [-X + 0.34, 0.907, -1.42], 1.2, () => {
    box(0.22, 0.005, 0.31, M.smoke, 0, 0.003, 0, { r: 0.002 }); plane(0.2, 0.28, M.paper, 0, 0.0065, 0.005, -Math.PI / 2);
    for (let i = 0; i < 8; i++) box(0.15, 0.0004, 0.003, M.grey, 0, 0.007, -0.07 + i * 0.025, { r: 0.0001 });
    box(0.08, 0.012, 0.025, M.steel, 0, 0.01, -0.145); cyl(0.004, 0.004, 0.14, M.navy, 0.05, 0.012, 0.03, 0, 1.2);
  });

  // ---------- exam table: foot is local +x, head is local -x ----------
  item('exam-table', 'Exam table', [TABLE.x, 0, TABLE.z], TABLE.ry, () => {
    // up = lift the line of the cushion by this much; th = thickness below it
    const seatLine = (up, th) => [[-0.1, 0.77 + up], [0.84, 0.755 + up], [0.86, 0.73 + up], [0.86, 0.755 + up - th], [-0.1, 0.77 + up - th]];
    const backLine = (up, th) => { const nx = 0.574, ny = 0.819, p = (x, y, k) => [x + nx * k, y + ny * k]; return [p(-0.1, 0.77, up), p(-0.84, 1.29, up), p(-0.84, 1.29, up - th), p(-0.1, 0.77, up - th)]; };
    extrude(seatLine(-0.02, 0.09), 0.66, M.vinyl, 0, 0.018); extrude(backLine(-0.02, 0.09), 0.66, M.vinyl, 0, 0.018);
    for (const z of [-0.3, 0.3]) { extrude(seatLine(0.005, 0.1), 0.12, M.vinyl, z, 0.024); extrude(backLine(0.005, 0.1), 0.12, M.vinyl, z, 0.024); }
    // disposable paper
    extrude(seatLine(0.006, 0.012), 0.47, M.paper, 0, 0.002); extrude(backLine(0.006, 0.012), 0.47, M.paper, 0, 0.002);
    // pillow: a squared-off ellipsoid with thin edges
    const pg = new THREE.SphereGeometry(1, 40, 28), P = pg.attributes.position, sq = (v, k) => Math.sign(v) * Math.abs(v) ** k;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = Math.hypot(x, z) || 1; P.setXYZ(i, sq(x / r, 0.5) * r ** 0.8 * 0.2, y * 0.075 * (1 + 0.06 * Math.sin(z * 9 + x * 5)), sq(z / r, 0.5) * r ** 0.8 * 0.31); }
    pg.computeVertexNormals(); put(pg, M.linen, -0.6, 1.2, 0, 0, 0, -0.611);
    // base
    box(1.0, 0.06, 0.5, M.smoke, 0.02, 0.03, 0); box(1.08, 0.44, 0.58, M.shell, 0.02, 0.28, 0, { r: 0.02 }); box(1.02, 0.1, 0.5, M.shellDark, 0.05, 0.55, 0, { r: 0.012 });
    extrude([[-0.52, 0.66], [0.8, 0.66], [0.72, 0.58], [-0.42, 0.58]], 0.6, M.shell, 0, 0.012);
    box(0.02, 0.15, 0.5, M.shell, 0.568, 0.39, 0, { r: 0.006 }); box(0.02, 0.17, 0.5, M.shell, 0.568, 0.2, 0, { r: 0.006 });
    box(0.03, 0.022, 0.3, M.shellDark, 0.58, 0.44, 0); box(0.03, 0.022, 0.3, M.shellDark, 0.58, 0.26, 0);
    for (const z of [-0.292, 0.292]) { box(0.12, 0.075, 0.012, M.white, 0.42, 0.44, z); for (const x of [0.39, 0.45]) box(0.026, 0.03, 0.016, M.black, x, 0.44, z); }
    // pull-out step at the foot
    box(0.42, 0.07, 0.44, M.shell, 0.78, 0.17, 0, { r: 0.01 }); box(0.38, 0.012, 0.4, M.rubber, 0.78, 0.21, 0);
    for (const z of [-0.2, 0.2]) box(0.45, 0.03, 0.03, M.shellDark, -0.45, 0.83, z, { rot: [0, 0, -0.75] });
    cyl(0.05, 0.05, 0.48, M.paper, -0.9, 1.22, 0, Math.PI / 2);
  });
  item('otoscope', 'Otoscope and ophthalmoscope', [1.1, 1.42, -Z], 0, () => {
    box(0.17, 0.12, 0.05, M.white, 0, 0, 0.025, { r: 0.015 });
    for (const [x, head] of [[-0.045, 0], [0.045, 1]]) {
      box(0.045, 0.03, 0.05, M.white, x, 0.02, 0.065, { r: 0.01 });
      cyl(0.012, 0.014, 0.13, M.black, x, 0, 0.075); 
      if (head) { cyl(0.02, 0.016, 0.03, M.black, x, 0.08, 0.075); cyl(0.004, 0.016, 0.045, M.black, x + 0.028, 0.09, 0.08, 0, -1.4); }
      else { box(0.03, 0.055, 0.022, M.black, x, 0.09, 0.075, { r: 0.01 }); cyl(0.008, 0.008, 0.024, M.grey, x, 0.1, 0.075, Math.PI / 2); }
    }
    coil([-0.045, -0.07, 0.07], [-0.045, -0.46, 0.05], 0.009, 26, 0.0035, M.black);
    coil([0.045, -0.07, 0.07], [0.06, -0.5, 0.05], 0.009, 28, 0.0035, M.black);
    tube([[-0.045, -0.46, 0.05], [-0.03, -0.58, 0.05], [0, -0.3, 0.03], [-0.02, -0.06, 0.02]], 0.0035, M.black);
    tube([[0.06, -0.5, 0.05], [0.04, -0.6, 0.05], [0.015, -0.3, 0.03], [0.02, -0.06, 0.02]], 0.0035, M.black);
    tube([[0, -0.06, 0.015], [0, -0.7, 0.012], [0.01, -1.1, 0.015], [-0.05, -1.33, 0.03]], 0.004, M.white);
  });

  // ---------- right wall ----------
  item('blood-pressure', 'Blood pressure cuff', [X, 1.45, -0.08], -Math.PI / 2, () => {
    box(0.17, 0.17, 0.05, M.smoke, 0, 0.12, 0.03, { r: 0.02 }); cyl(0.072, 0.072, 0.012, M.linen, 0, 0.12, 0.058, Math.PI / 2, 0, 40);
    for (let i = 0; i < 11; i++) { const a = -2.3 + i * 0.46; box(0.004, 0.014, 0.003, M.black, Math.sin(a) * 0.058, 0.12 + Math.cos(a) * 0.058, 0.0655, { r: 0.001, rot: [0, 0, -a] }); }
    box(0.005, 0.055, 0.003, M.red, -0.015, 0.103, 0.067, { r: 0.001, rot: [0, 0, 2.45] }); cyl(0.008, 0.008, 0.006, M.black, 0, 0.12, 0.066, Math.PI / 2);
    for (const y of [-0.17, -0.05]) box(0.24, 0.006, 0.12, M.alu, 0, y, 0.06); for (const x of [-0.12, 0.12]) box(0.006, 0.12, 0.12, M.alu, x, -0.11, 0.06); box(0.24, 0.05, 0.006, M.alu, 0, -0.145, 0.12);
    cyl(0.05, 0.05, 0.19, M.navy, 0, -0.08, 0.062, 0, Math.PI / 2); ball(0.026, M.black, 0.07, -0.03, 0.09);
    coil([0.05, 0.04, 0.05], [0.09, -0.32, 0.05], 0.011, 20, 0.0035, M.black); tube([[0.09, -0.32, 0.05], [0.03, -0.38, 0.06], [-0.05, -0.28, 0.07], [-0.06, -0.1, 0.07]], 0.0035, M.black);
  });
  item('slim-desk', 'Slim desk', [X, 0, 1.367], -Math.PI / 2, () => {
    const w = 1.2, d = 0.35;
    box(w, 0.028, d, M.stone, 0, 0.755, d / 2 + 0.005, { r: 0.008 }); box(w - 0.04, 0.1, d - 0.03, M.wood, 0, 0.69, d / 2, { grain: true });
    for (const k of [-1, 1]) {
      box(w / 2 - 0.03, 0.088, 0.016, M.wood, k * (w / 4 - 0.008), 0.69, d - 0.008, { r: 0.003, grain: true }); handle(k * (w / 4 - 0.008), 0.69, d, false);
      for (const z of [0.03, d - 0.03]) box(0.026, 0.64, 0.026, M.black, k * (w / 2 - 0.035), 0.32, z, { r: 0.003 });
      box(0.02, 0.02, d - 0.07, M.black, k * (w / 2 - 0.035), 0.12, d / 2, { r: 0.003 });
    }
    box(w - 0.08, 0.02, 0.02, M.black, 0, 0.12, 0.03, { r: 0.003 });
  });

  // ---------- guest chair, across the desk from the doctor ----------
  const guestChair = item('guest-chair', 'Guest chair', [-1.5, 0, 1.5], Math.PI, () => {
    box(0.5, 0.07, 0.48, M.charcoal, 0, 0.45, 0.02, { r: 0.03 }); box(0.48, 0.4, 0.05, M.charcoal, 0, 0.72, -0.24, { r: 0.024, rot: [-0.14, 0, 0] });
    for (const s of [-1, 1]) {
      const x = s * 0.28;
      tube([[x, 0, 0.27], [x, 0.4, 0.25], [x, 0.62, 0.23], [x, 0.665, 0.17], [x, 0.67, -0.1], [x, 0.64, -0.22]], 0.016, M.black);
      tube([[x, 0, -0.3], [x, 0.42, -0.22], [x * 0.93, 0.9, -0.29]], 0.014, M.black);
    }
    for (const z of [-0.2, 0.22]) cyl(0.012, 0.012, 0.56, M.black, 0, 0.4, z, 0, Math.PI / 2);
  });

  // ---------- rolling desk chair: built at the origin, moved by controls.js ----------
  const base = item('desk-chair', 'Desk chair', [0, 0, 0], 0, () => {
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2 + 0.3, c = Math.cos(a), s = Math.sin(a);
      box(0.22, 0.028, 0.042, M.black, c * 0.12, 0.09, s * 0.12, { r: 0.012, rot: [0, -a, 0] });
      cyl(0.029, 0.029, 0.04, M.rubber, c * 0.225, 0.029, s * 0.225, Math.PI / 2, a); cyl(0.01, 0.01, 0.05, M.steel, c * 0.222, 0.07, s * 0.222);
    }
    cyl(0.032, 0.042, 0.07, M.black, 0, 0.11, 0); cyl(0.025, 0.025, 0.16, M.black, 0, 0.21, 0); cyl(0.014, 0.014, 0.18, M.steel, 0, 0.34, 0);
  });
  const seat = item('desk-chair', 'Desk chair', [0, 0, 0], 0, () => { // faces -z, like the camera
    box(0.2, 0.025, 0.2, M.black, 0, 0.425, 0); box(0.46, 0.085, 0.44, M.charcoal, 0, 0.475, 0, { r: 0.038 });
    tube([[0, 0.425, 0.06], [0, 0.42, 0.24], [0, 0.48, 0.29], [0, 0.76, 0.285]], 0.015, M.black);
    box(0.42, 0.36, 0.055, M.charcoal, 0, 0.8, 0.25, { r: 0.026, rot: [0.1, 0, 0] });
    for (const x of [-0.26, 0.26]) { tube([[x * 0.7, 0.43, 0.04], [x, 0.44, 0.04], [x, 0.52, 0.04], [x, 0.63, 0.02]], 0.012, M.black); box(0.05, 0.025, 0.24, M.black, x, 0.64, 0, { r: 0.012 }); }
  });

  // ---------- corridor door: the leaf is built at its hinge and swung by main.js ----------
  item('door-frame', '', [DOOR[1] - 0.01, 0, Z - 0.02], 0, () => {
    const a = DOOR[0] - DOOR[1] + 0.01;
    for (const x of [a - 0.03, 0.04]) box(0.07, 2.14, 0.16, M.alu, x, 1.07, 0.04); box(0.14 - a, 0.07, 0.16, M.alu, a / 2 + 0.005, 2.135, 0.04);
  });
  const doorLeaf = item('door', 'Door', [0, 0, 0], 0, () => {
    box(0.99, 2.08, 0.042, M.cherry, -0.495, 1.05, 0);
    for (const k of [-1, 1]) { box(0.05, 0.17, 0.006, M.steel, -0.92, 1.0, k * 0.024); cyl(0.011, 0.011, 0.05, M.steel, -0.92, 1.02, k * 0.045, Math.PI / 2); box(0.13, 0.02, 0.016, M.steel, -0.865, 1.02, k * 0.07, { r: 0.007 }); }
  });
  doorLeaf.position.set(HINGE.x, 0, HINGE.z);

  // ---------- wall computer above the slim desk, and the filing cabinet in the corner ----------
  item('wall-computer', 'Wall computer', [X, 0, 1.367], -Math.PI / 2, () => {
    box(0.4, 0.26, 0.04, M.black, 0, 1.46, 0.02); box(1.04, 0.61, 0.036, M.black, 0, 1.46, 0.056, { r: 0.01 });
    plane(1.0, 0.5625, pic(T.wallPcTex(), true), 0, 1.464, 0.0747); ball(0.004, M.steel, 0, 1.169, 0.074);
    tube([[0.12, 1.2, 0.03], [0.13, 1.0, 0.014], [0.12, 0.85, 0.014], [0.14, 0.776, 0.03]], 0.005, M.black);
    const g = cur, k = new THREE.Group(); g.add(k); cur = k; k.position.set(-0.06, 0.769, 0.235);
    box(0.44, 0.016, 0.145, M.black, 0, 0.011, 0, { rot: [0.05, 0, 0] });
    for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) box(0.024, 0.008, 0.021, M.rubber, -0.187 + c * 0.0287, 0.024 - (r - 2) * 0.0013, -0.053 + r * 0.026, { r: 0.002, rot: [0.05, 0, 0] });
    box(0.22, 0.003, 0.19, M.charcoal, 0.38, 0.002, 0, { r: 0.001 }); box(0.06, 0.03, 0.1, M.black, 0.38, 0.018, 0, { r: 0.014, rot: [0, 0.12, 0] }); box(0.008, 0.01, 0.018, M.grey, 0.376, 0.031, -0.026, { r: 0.003, rot: [0, 0.12, 0] });
    cur = g;
  });
  item('filing-cabinet', 'Filing cabinet', [X, 0, 2.2], -Math.PI / 2, () => {
    const w = 0.46, d = 0.54;
    box(w, 1.3, d - 0.02, M.grey, 0, 0.67, (d - 0.02) / 2 + 0.003, { r: 0.008 }); box(w - 0.04, 0.04, d - 0.06, M.black, 0, 0.02, d / 2 - 0.02);
    for (let i = 0; i < 4; i++) {
      const y = 0.195 + i * 0.315;
      box(w - 0.03, 0.3, 0.02, M.alu, 0, y, d - 0.008, { r: 0.006 });
      box(0.13, 0.022, 0.022, M.steel, 0, y + 0.02, d + 0.012, { r: 0.007 }); box(0.1, 0.045, 0.004, M.steel, 0, y + 0.09, d + 0.003, { r: 0.001 }); box(0.088, 0.034, 0.004, M.linen, 0, y + 0.09, d + 0.005, { r: 0.001 });
    }
    cyl(0.011, 0.011, 0.012, M.steel, w / 2 - 0.05, 1.255, d + 0.004, Math.PI / 2);
  });

  // ---------- soft shadows under furniture ----------
  const ct = new THREE.MeshBasicMaterial({ map: T.contactTex(), transparent: true, depthWrite: false });
  const patch = (x, z, w, d, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), ct); m.rotation.set(-Math.PI / 2, 0, ry); m.position.set(x, 0.003, z); scene.add(m); return m; };
  patch(TABLE.x, TABLE.z, 1.35, 0.85, TABLE.ry); patch(-1.82, -1.4, 0.75, 0.85); patch(-1.87, -0.8, 0.56, 0.6); patch(1.9, 1.367, 0.48, 1.35); patch(1.82, 2.2, 0.7, 0.62); patch(-1.3, 0.8, 0.6, 0.6);
  const guestUnder = patch(-1.5, 1.5, 0.72, 0.72), under = patch(0, 0, 0.62, 0.62); under.position.y = 0.004;
  return { items, eyeChart, doorLeaf, curtains, deskChair: { base, seat, under }, moveGuestChair: back => { guestChair.position.z = back; guestUnder.position.z = 1.5 + back; } };
}
