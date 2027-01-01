// The stethoscope: the doctor bends close, and the chestpiece follows the pointer over the patient's skin. It rests on a
// point of the skin itself, so it rises and falls with his breathing. What is heard there is in js/exams.js and js/heart.js.
import * as THREE from 'three';
import { AREAS } from './exams.js';

const $ = id => document.getElementById(id), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export function makeStethoscope(scene, canvas, camera, { start, stop }) {
  const s = { on: false, area: null, heard: new Set() }; let patient = null, heart = null, skins = [], spot = null, aim = null, blend = 0, still = 0;
  const from = { p: V(), q: new THREE.Quaternion(), f: 46 };

  // ---------- the chestpiece and its tube ----------
  const tool = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: '#c9ccd0', metalness: 0.9, roughness: 0.25 }), rubber = new THREE.MeshStandardMaterial({ color: '#1c2733', roughness: 0.55 }), rim = new THREE.MeshStandardMaterial({ color: '#10161d', roughness: 0.5 });
  const disc = (r0, r1, h, y, m) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 40), m); o.rotation.x = Math.PI / 2; o.position.z = y; o.castShadow = true; tool.add(o); };
  disc(0.0215, 0.0225, 0.005, 0.0025, rim); disc(0.0165, 0.021, 0.007, 0.0085, steel); disc(0.0075, 0.0085, 0.012, 0.018, steel); disc(0.0125, 0.0125, 0.004, 0.026, steel);
  const tube = new THREE.Mesh(new THREE.BufferGeometry(), rubber); tube.frustumCulled = false; tool.visible = tube.visible = false; scene.add(tool, tube);

  // ---------- finding a place on the skin ----------
  const ray = new THREE.Raycaster(), a = V(), b = V(), c = V(), n = V(), q = new THREE.Quaternion(), Z = V(0, 0, 1), turn = new THREE.Quaternion(), look = new THREE.Matrix4();
  const rest = (m, i, out) => out.fromBufferAttribute(m.geometry.attributes.position, i);
  const hitToSpot = h => { // remembers the three corners around the point, and how near it is to each
    const m = h.object, f = [h.face.a, h.face.b, h.face.c]; [a, b, c].forEach((v, i) => m.localToWorld(m.getVertexPosition(f[i], v)));
    const w = THREE.Triangle.getBarycoord(h.point, a, b, c, V()); return w && { m, f, w: [w.x, w.y, w.z] };
  };
  const mix = (sp, get, out) => { out.set(0, 0, 0); sp.f.forEach((i, k) => out.addScaledVector(get(sp.m, i, V()), sp.w[k])); return out; };
  const worldOf = (sp, out) => mix(sp, (m, i, v) => m.localToWorld(m.getVertexPosition(i, v)), out), restOf = (sp, out) => mix(sp, rest, out);
  // The skin in front at a place given as on the standing model.
  const spotAt = (x, y) => {
    let best = null, far = -9; for (const m of skins) { const I = m.geometry.index.array; for (let t = 0; t < I.length; t += 3) { const f = [I[t], I[t + 1], I[t + 2]]; rest(m, f[0], a); rest(m, f[1], b); rest(m, f[2], c); const d = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y); if (Math.abs(d) < 1e-9) continue; const u = ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / d, v = ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / d, w = 1 - u - v; if (u < 0 || v < 0 || w < 0) continue; const z = a.z * u + b.z * v + c.z * w; if (z > far) { far = z; best = { m, f, w: [u, v, w] }; } } }
    return best;
  };

  // ---------- moving it ----------
  const point = e => { const r = canvas.getBoundingClientRect(); aim = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); };
  canvas.addEventListener('pointermove', e => { if (s.on) point(e); }); canvas.addEventListener('pointerdown', e => { if (s.on) { point(e); heart.listen(); } });
  const name = () => {
    const p = spot && restOf(spot, V()); let near = null, d = 0.03; if (p) for (const x of AREAS) { const k = Math.hypot(p.x - x.at[0], p.y - x.at[1]); if (k < d) { d = k; near = x; } }
    if (near?.id !== s.area?.id) { s.area = near; still = 0; }
    const ph = heart.phase, label = ph === 'in' ? 'Breathing in…' : ph === 'hold' ? `Holding: ${heart.left()}` : ph === 'out' ? 'Breathing out…' : 'Breathe in and hold (B)'; if ($('breathe').textContent !== label) { $('breathe').textContent = label; $('breathe').setAttribute('aria-pressed', !!ph); }
    const text = ph === 'hold' && spot && near ? `He is holding his breath. ${near.name}: does it sound different?` : !spot ? 'The stethoscope is not touching him.' : near ? `${near.name}${near.id === 'erb' ? '' : ' area'}: ${near.where}.` : 'Between the areas.'; if ($('scopewhere').textContent !== text) $('scopewhere').textContent = text;
    for (const x of $('areas').children) { x.setAttribute('aria-pressed', x.dataset.id === near?.id); x.classList.toggle('heard', s.heard.has(x.dataset.id)); }
  };
  s.go = id => { const x = AREAS.find(x => x.id === id); aim = null; spot = spotAt(...x.at); heart.listen(); };
  $('areas').replaceChildren(...AREAS.map(x => { const o = document.createElement('button'); o.type = 'button'; o.dataset.id = x.id; o.textContent = x.name; o.title = x.where; o.onclick = () => s.go(x.id); return o; }));
  $('breathe').onclick = () => { heart.listen(); heart.hold(); }; $('scopedone').onclick = () => s.close();
  addEventListener('keydown', e => { if (!s.on || e.ctrlKey || e.metaKey) return; const i = +e.key - 1; if (AREAS[i]) s.go(AREAS[i].id); else if (e.code === 'KeyB') $('breathe').click(); else if (e.key === 'Escape') s.close(); else return; e.preventDefault(); e.stopPropagation(); }, true);

  s.set = (p, h, exam) => { if (s.on) s.close(); patient = p; heart = h; s.heard.clear(); s.exam = exam; skins = []; if (exam) p.place.traverse(o => { if (o.isSkinnedMesh && exam.skin.test(o.material.name)) skins.push(o); }); };
  s.open = () => {
    if (s.on || !skins.length) return; start(); s.on = true; s.anchor = null; blend = 0; from.p.copy(camera.position); from.q.copy(camera.quaternion); from.f = camera.fov; aim = null;
    document.body.classList.add('scope'); $('scope').hidden = false; tool.visible = tube.visible = true; s.go('aortic'); $('areas').firstElementChild.focus();
  };
  s.close = () => { if (!s.on) return; s.on = false; heart.quiet(); heart.held = 0; document.body.classList.remove('scope'); $('scope').hidden = true; tool.visible = tube.visible = false; camera.position.copy(from.p); camera.quaternion.copy(from.q); stop(); };

  // After the controls have had their turn: the camera moves in, then the chestpiece is laid on the skin.
  const eye = V(), chest = V(), ahead = V(), side = V();
  s.update = dt => {
    if (!s.on) return false;
    blend = Math.min(1, blend + dt / 0.9); const k = blend * blend * (3 - 2 * blend), { bones, place } = patient;
    ahead.set(0, 0, 1).applyQuaternion(place.quaternion); side.set(1, 0, 0).applyQuaternion(place.quaternion); if (!s.anchor) s.anchor = bones.Spine2.getWorldPosition(V()); chest.copy(s.anchor).addScaledVector(ahead, 0.13).add(a.set(0, -0.03, 0)); // the doctor keeps still, so his breathing shows
    eye.copy(chest).addScaledVector(ahead, 0.72).addScaledVector(side, 0.1).add(a.set(0, 0.1, 0)); look.lookAt(eye, chest, camera.up); turn.setFromRotationMatrix(look);
    camera.position.lerpVectors(from.p, eye, k); camera.quaternion.slerpQuaternions(from.q, turn, k); const f = from.f + (40 - from.f) * k; if (Math.abs(camera.fov - f) > 0.01) { camera.fov = f; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(true);

    if (aim && blend === 1) { for (const m of skins) { m.computeBoundingSphere(); m.boundingBox = null; } ray.setFromCamera(aim, camera); const h = ray.intersectObjects(skins)[0]; spot = h ? hitToSpot(h) : null; }
    if (spot) {
      worldOf(spot, tool.position); const p = spot.f.map(i => spot.m.localToWorld(spot.m.getVertexPosition(i, V()))); n.crossVectors(b.subVectors(p[1], p[0]), c.subVectors(p[2], p[0])).normalize(); if (n.dot(ahead) < 0) n.negate(); n.addScaledVector(ahead, 0.7).normalize(); // the skin gives way, so it never stands on an edge
      tool.quaternion.slerp(q.setFromUnitVectors(Z, n), 1 - Math.exp(-14 * dt)); tool.position.addScaledVector(n, -0.0015); const r = restOf(spot, V()); heart.move(r.x, r.y);
      if (s.area && (still += dt) > 3) s.heard.add(s.area.id);
    } else { heart.move(null); tool.position.copy(camera.position).addScaledVector(camera.getWorldDirection(a), 0.5).add(b.set(0, -0.1, 0)); }
    name();
    const out = V(0, 0, 1).applyQuaternion(tool.quaternion), p0 = tool.position.clone().addScaledVector(out, 0.022), down = V(0, -1, 0), end = camera.position.clone().add(V(0, -0.3, 0)).addScaledVector(ahead, 0.02);
    const way = new THREE.CatmullRomCurve3([p0, p0.clone().addScaledVector(out, 0.02).addScaledVector(down, 0.035), p0.clone().addScaledVector(out, 0.1).addScaledVector(down, 0.14), p0.clone().lerp(end, 0.62).addScaledVector(down, 0.09), end]); tube.geometry.dispose(); tube.geometry = new THREE.TubeGeometry(way, 36, 0.0046, 10);
    return true;
  };
  return s;
}
