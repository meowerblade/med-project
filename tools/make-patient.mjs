// Turns one Rocketbox avatar (.glb) and a few shared clips into js/patients/<name>.js, so a patient loads as plain code.
// Run where three 0.170 is installed: node make-patient.mjs <avatar.glb> <animations.glb> <out.js>
// Avatars and clips: https://github.com/ch-bas/rocketbox-threejs/releases ("mid" and "animations" zips), MIT, (c) 2020 Microsoft.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const at = p => import(pathToFileURL(createRequire(process.cwd() + '/x.js').resolve('three/examples/jsm/' + p)).href);
const { MeshoptDecoder } = await at('libs/meshopt_decoder.module.js'), { GLTFLoader } = await at('loaders/GLTFLoader.js');
await MeshoptDecoder.ready;
const [, , src, anims, out] = process.argv;

const KEEP = /VI_(01|04|07|10|11|13|14)_|BrowDown|BrowInnerUp|EyeBlink|EyeLook|EyeSquint|MouthFrown|MouthPress|MouthSmile|JawOpen/;
const file = fs.readFileSync(src), jl = file.readUInt32LE(12), j = JSON.parse(file.subarray(20, 20 + jl)), bin = file.subarray(28 + jl);
for (const m of j.materials) delete m.pbrMetallicRoughness.metallicRoughnessTexture;
for (const m of j.materials) m.pbrMetallicRoughness.roughnessFactor = 0.78;
for (const m of j.meshes) {
  const names = m.extras?.targetNames; if (!names) continue;
  const ids = names.map((n, i) => KEEP.test(n) ? i : -1).filter(i => i >= 0);
  m.extras.targetNames = ids.map(i => names[i]); delete m.weights;
  for (const p of m.primitives) p.targets = ids.map(i => ({ POSITION: p.targets[i].POSITION }));
}
// Copy across only what is still used, unpacking the compressed views.
const parts = []; let size = 0; const views = [], vmap = new Map();
const view = i => {
  if (vmap.has(i)) return vmap.get(i);
  const v = j.bufferViews[i], c = v.extensions?.EXT_meshopt_compression, o = { buffer: 0, byteOffset: size, byteLength: v.byteLength };
  let d;
  if (c) { d = new Uint8Array(c.count * c.byteStride); MeshoptDecoder.decodeGltfBuffer(d, c.count, c.byteStride, new Uint8Array(bin.subarray(c.byteOffset || 0, (c.byteOffset || 0) + c.byteLength)), c.mode, c.filter); }
  else d = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
  if (v.byteStride) o.byteStride = v.byteStride; if (v.target) o.target = v.target;
  parts.push(d, Buffer.alloc((4 - d.length % 4) % 4)); size += Math.ceil(d.length / 4) * 4;
  vmap.set(i, views.push(o) - 1); return vmap.get(i);
};
const accs = [], amap = new Map();
const acc = i => {
  if (amap.has(i)) return amap.get(i);
  const a = structuredClone(j.accessors[i]);
  if (a.bufferView !== undefined) a.bufferView = view(a.bufferView);
  if (a.sparse) { a.sparse.indices.bufferView = view(a.sparse.indices.bufferView); a.sparse.values.bufferView = view(a.sparse.values.bufferView); }
  amap.set(i, accs.push(a) - 1); return amap.get(i);
};
for (const m of j.meshes) for (const p of m.primitives) {
  if (p.indices !== undefined) p.indices = acc(p.indices);
  for (const k in p.attributes) p.attributes[k] = acc(p.attributes[k]);
  for (const t of p.targets || []) for (const k in t) t[k] = acc(t[k]);
}
for (const s of j.skins) if (s.inverseBindMatrices !== undefined) s.inverseBindMatrices = acc(s.inverseBindMatrices);
const used = new Set(j.materials.flatMap(m => [m.pbrMetallicRoughness.baseColorTexture, m.normalTexture].filter(Boolean).map(t => t.index)));
j.images = j.images.map((im, i) => { const u = j.textures.some((t, k) => used.has(k) && (t.extensions?.EXT_texture_webp?.source ?? t.source) === i); return u ? { ...im, bufferView: view(im.bufferView) } : { uri: 'data:,' }; });
// Drop the unused textures and renumber.
const keepT = j.textures.map((_, i) => i).filter(i => used.has(i)), im2 = [];
j.textures = keepT.map(i => { const t = j.textures[i], e = t.extensions?.EXT_texture_webp, s = e ? e.source : t.source, n = im2.push(j.images[s]) - 1; if (e) e.source = n; else t.source = n; return t; });
j.images = im2;
for (const m of j.materials) for (const t of [m.pbrMetallicRoughness.baseColorTexture, m.normalTexture]) if (t) t.index = keepT.indexOf(t.index);
Object.assign(j, { accessors: accs, bufferViews: views, buffers: [{ byteLength: size }] });
for (const k of ['extensionsUsed', 'extensionsRequired']) j[k] = j[k]?.filter(e => e !== 'EXT_meshopt_compression');
let js = Buffer.from(JSON.stringify(j)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]);
const head = Buffer.alloc(20), bh = Buffer.alloc(8), total = 28 + js.length + size;
head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(total, 8); head.writeUInt32LE(js.length, 12); head.write('JSON', 16);
bh.writeUInt32LE(size, 0); bh.write('BIN\0', 4);
const glb = Buffer.concat([head, js, bh, ...parts]);

// Clips: 10 keys a second, rotations as 16-bit numbers. The face is left to the game.
const raw = fs.readFileSync(anims);
const lib = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), '');
const FPS = 10, clips = {};
for (const [name, only] of [['sit_chair_idle', /./], ['talk', /Clavicle|Arm|Forearm|Hand|Finger|Neck|Head/]]) {
  const c = lib.animations.find(a => a.name === name), n = Math.min(300, Math.floor(c.duration * FPS)), tracks = {};
  for (const t of c.tracks) {
    const [bone, prop] = t.name.split('.'); if (!only.test(bone) || !['quaternion', 'position'].includes(prop) || /Eye|Mouth|Jaw|Lip|Cheek|Brow|Tongue|Nose|Caninus|Masseter/.test(bone)) continue;
    const f = t.createInterpolant(), k = prop === 'position' ? 10000 : 32767, a = new Int16Array(n * t.getValueSize());
    for (let i = 0; i < n; i++) f.evaluate(i / FPS).forEach((v, m) => { a[i * t.getValueSize() + m] = Math.round(v * k); });
    tracks[t.name] = Buffer.from(a.buffer).toString('base64');
  }
  clips[name] = { fps: FPS, keys: n, tracks };
}
fs.writeFileSync(out, `// Made by tools/make-patient.mjs. Microsoft Rocketbox avatar and clips, MIT licence, (c) 2020 Microsoft: see models/LICENSE-ROCKETBOX.md.\nexport const clips = ${JSON.stringify(clips)};\nexport const model = '${glb.toString('base64')}';\n`);
console.log('glb', glb.length, 'js', fs.statSync(out).size, Object.entries(clips).map(([k, c]) => [k, c.keys, Object.keys(c.tracks).length]));
