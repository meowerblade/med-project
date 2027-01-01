// Turns people from the Rocketbox library into the patients of js/looks.js and makes one finished model for each: face
// shape, build, age, hair, skin, clothes and the signs of the illness that anybody could see. Open make-people.html to run it.
//
// All men share one skeleton, and so do all women and all children. Standing as they were made, the eyes, mouth and
// joints are always in the same place, so everything here is placed in metres from those landmarks.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const bump = (d, r) => Math.exp(-(d * d) / (r * r)); // 1 in the middle, fading out over r metres
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const HIDE = /helmet|tool|pistol|steto|equip|mask|flash|knife|gun/i; // things people carry that no patient brings along

export const library = { folder: '' }; // where the unpacked library is
async function open(name) {
  const r = await fetch(`${library.folder}${name}.mid.glb`); if (!r.ok) throw new Error(`Not in the library folder: ${name}`);
  const loading = loader.parseAsync(await r.arrayBuffer(), '');
  const root = (await loading).scene; root.updateMatrixWorld(true); return root;
}

// Every mesh in metres, as the person stands, on one set of bones.
function settle(root, from, keep) {
  const bones = {}, meshes = []; root.traverse(o => { if (o.isBone) bones[o.name] = o; });
  from.traverse(o => { if (o.isSkinnedMesh) meshes.push(o); });
  const out = [], a = V(), m = new THREE.Matrix4(), n3 = new THREE.Matrix3();
  for (const o of meshes) {
    if (!keep(o.material.name) || HIDE.test(o.material.name)) { o.removeFromParent(); continue; }
    const g = o.geometry, sk = o.skeleton;
    m.copy(sk.bones[0].matrixWorld).multiply(sk.boneInverses[0]).multiply(o.bindMatrix); n3.setFromMatrix4(m);
    const pos = g.attributes.position, nor = g.attributes.normal, P = new Float32Array(pos.count * 3), N = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { a.fromBufferAttribute(pos, i).applyMatrix4(m).toArray(P, i * 3); a.fromBufferAttribute(nor, i).applyMatrix3(n3).normalize().toArray(N, i * 3); }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    if (g.morphAttributes.position) { // the face shapes move in metres too
      g.morphAttributes.position = g.morphAttributes.position.map(t => { const D = new Float32Array(t.count * 3); for (let i = 0; i < t.count; i++) a.fromBufferAttribute(t, i).applyMatrix3(n3).toArray(D, i * 3); return new THREE.BufferAttribute(D, 3); });
      delete g.morphAttributes.normal;
    }
    const names = sk.bones.map(b => b.name); o.removeFromParent(); o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.set(1, 1, 1);
    const own = names.map(n => bones[n] || bones.Bip01_Head); root.add(o); o.updateMatrixWorld(true);
    o.bind(new THREE.Skeleton(own, own.map(b => b.matrixWorld.clone().invert())), new THREE.Matrix4()); out.push(o);
  }
  return out;
}

// ---------- shape ----------
// Numbers run from about -1 to 1, and 0 leaves the person as made. age is 0 for the young and 1 at eighty.
function makeShape(at, s, age) {
  const { eye, nose, mouth, brow, chin, head, k } = at, f = (n, d = 0) => s[n] ?? d;
  return (p, n, part) => { // moves the point p; n is which way its surface faces
    const x = Math.abs(p.x), side = Math.sign(p.x) || 1, face = smooth(head.y - 0.03 * k, head.y + 0.03 * k, p.y), front = smooth(head.z + 0.03 * k, head.z + 0.1 * k, p.z);
    const limb = x > 0.2 * k && p.y > 0.6 * k && p.y < at.shoulder + 0.05 * k;
    if (face > 0 || part === 'hair') {
      const low = 1 - smooth(mouth.y - 0.005 * k, eye.y, p.y), w = f('wide') * 0.07 + low * (f('jaw') * 0.1 + f('fat') * 0.07);
      p.x *= 1 + w * face; p.y += (p.y - nose.y) * f('long') * 0.07 * low * face; // a wider head, a heavier jaw, a longer lower face
      const d = (q, r, sx = 1) => bump(Math.hypot((x - q.x) * sx, p.y - q.y, (p.z - q.z) * 0.6), r * k), push = (w, dx, dy, dz) => { p.x += side * dx * k * w; p.y += dy * k * w; p.z += dz * k * w; };
      const no = d(nose, 0.02); p.x += p.x * no * (f('nose') * 0.3 + age * 0.06); p.z += no * (f('nose') * 0.004 + f('beak') * 0.007) * k; p.y -= no * (age * 0.0035 + f('beak') * 0.003) * k;
      const bridge = bump(Math.hypot(x, p.y - (nose.y + eye.y) / 2 - 0.006 * k), 0.012 * k) * front; p.z += bridge * f('beak') * 0.006 * k;
      push(d({ x: 0.012 * k, y: mouth.y, z: mouth.z }, 0.015), 0, 0, f('lips') * 0.004 - age * 0.003);
      push(d({ x: 0.0, y: chin.y, z: chin.z }, 0.022), 0, -f('chin') * 0.006, f('chin') * 0.008);
      push(d({ x: 0.046 * k, y: nose.y - 0.004 * k, z: nose.z - 0.035 * k }, 0.024), f('cheek') * 0.007 + f('fat') * 0.007 - age * f('gaunt', 0.6) * 0.007 - Math.max(0, f('gaunt')) * 0.004, -age * 0.002, f('fat') * 0.004 + f('cheek') * 0.004 - age * 0.003);
      push(d({ x: 0.047 * k, y: mouth.y - 0.022 * k, z: mouth.z - 0.04 * k }, 0.02), age * 0.004 + f('fat') * 0.006, -age * 0.007, 0); // jowls
      push(d({ x: 0.066 * k, y: brow.y + 0.012 * k, z: eye.z - 0.02 * k }, 0.022), -age * 0.005 - f('gaunt') * 0.004, 0, -age * 0.002); // temples
      push(d({ x: 0.036 * k, y: brow.y - 0.003 * k, z: brow.z }, 0.012), 0, -age * 0.0025 - f('brow') * 0.002, f('brow') * 0.005);
      push(d({ x: 0, y: chin.y - 0.02 * k, z: chin.z - 0.045 * k }, 0.028), 0, -f('fat') * 0.01 - age * 0.005, 0.003 * f('fat')); // under the chin
      if (x > 0.068 * k && p.y < eye.y + 0.03 * k && p.y > mouth.y - 0.01 * k && p.z < eye.z - 0.045 * k && part !== 'hair') { p.y -= age * 0.004 * k; p.x += side * (age * 0.003 + f('ears') * 0.006) * k; }
      if (f('puffy')) { const u = d({ x: 0.03 * k, y: eye.y - 0.012 * k, z: eye.z + 0.012 * k }, 0.014) * 0.6 + d({ x: 0.04 * k, y: nose.y, z: nose.z - 0.03 * k }, 0.03); push(u, f('puffy') * 0.005, 0, f('puffy') * 0.004); }
    }
    if (part === 'hair') return;
    const body = 1 - smooth(at.shoulder + 0.02 * k, head.y, p.y), flat = V(n.x, n.y * 0.3, n.z);
    if (body > 0) {
      const torso = limb ? 0 : smooth(at.hip - 0.12 * k, at.hip, p.y), arm = limb ? 1 - smooth(at.hand - 0.01 * k, at.hand - 0.05 * k, x < 0.3 * k ? 9 : p.y) : 0, leg = limb ? 0 : 1 - smooth(at.hip - 0.15 * k, at.hip - 0.02 * k, p.y);
      const hand = limb ? smooth(at.hand + 0.02 * k, at.hand - 0.03 * k, p.y) : 0;
      const up = s.bare ? 0.055 * k : 0, belly = torso * bump(Math.hypot(x * 0.75, p.y - at.belly - up, 0), (s.bare ? 0.175 : 0.155) * k), round = f('fat') * 0.018 + f('thin') * -0.011;
      p.addScaledVector(flat, k * body * (round * (torso * 0.9 + arm * 0.6 * (1 - hand) + leg * 0.6 * smooth(0.08 * k, 0.2 * k, p.y))));
      if (n.z > -0.35) { const b = (Math.max(0, f('fat')) * 0.045 + f('belly') * 0.12) * belly * smooth(-0.35, 0.35, n.z) * k; p.z += b; p.x += side * b * 0.22 * smooth(0.02, 0.1, x); }
      if (f('legs')) { const w = leg * (1 - smooth(0.3 * k, 0.5 * k, p.y)), toe = smooth(0.03 * k, 0.1 * k, p.z) * (1 - smooth(0.07 * k, 0.12 * k, p.y)); p.addScaledVector(V(n.x, Math.max(0, n.y) * 0.5, n.z), w * (1 - toe * 0.6) * f('legs') * 0.017 * k * smooth(-0.01, 0.06 * k, p.y)); }
      if (limb && f('arms')) p.addScaledVector(n, f('arms') * 0.01 * k * (1 - hand));
      for (const [jx, jy, jz, r, by] of s.lumps || []) { const d = Math.hypot(p.x - jx, p.y - jy, p.z - jz); p.addScaledVector(n, bump(d, r) * by); } // a swollen joint, a nodule
    }
  };
}

function reshape(g, move, part) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, count = P.length / 3, rest = new Float32Array(P), a = V(), b = V(), c = V(), q = new THREE.Quaternion();
  const key = new Int32Array(count), seen = new Map(); // points that lie on top of each other belong together
  for (let i = 0; i < count; i++) { const h = `${Math.round(rest[i * 3] * 2e4)},${Math.round(rest[i * 3 + 1] * 2e4)},${Math.round(rest[i * 3 + 2] * 2e4)}`; if (!seen.has(h)) seen.set(h, i); key[i] = seen.get(h); }
  const ids = g.index.array, sum = pts => { const S = new Float32Array(count * 3); for (let t = 0; t < ids.length; t += 3) { const [i, j, k] = [key[ids[t]], key[ids[t + 1]], key[ids[t + 2]]]; a.fromArray(pts, i * 3); b.fromArray(pts, j * 3).sub(a); c.fromArray(pts, k * 3).sub(a); b.cross(c); for (const v of [i, j, k]) { S[v * 3] += b.x; S[v * 3 + 1] += b.y; S[v * 3 + 2] += b.z; } } return S; };
  const before = sum(rest), moved = new Map();
  for (let i = 0; i < count; i++) { // the same move for points that belong together, so no seam opens
    const m = key[i]; if (!moved.has(m)) { a.fromArray(rest, m * 3); b.fromArray(before, m * 3).normalize(); move(a, b, part); moved.set(m, a.clone().sub(c.fromArray(rest, m * 3))); }
    a.fromArray(rest, i * 3).add(moved.get(m)).toArray(P, i * 3);
  }
  const after = sum(P);
  for (let i = 0; i < count; i++) { const m = key[i]; b.fromArray(before, m * 3).normalize(); c.fromArray(after, m * 3).normalize(); if (b.lengthSq() < 0.5 || c.lengthSq() < 0.5) continue; q.setFromUnitVectors(b, c); a.fromArray(N, i * 3).applyQuaternion(q).toArray(N, i * 3); }
  g.setAttribute('aRest', new THREE.BufferAttribute(rest, 3)); g.computeBoundingSphere();
}

// ---------- colours ----------
const sketch = document.createElement('canvas'), lin = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
function pixels(map) { const w = sketch.width = 256, h = sketch.height = 256, g = sketch.getContext('2d', { willReadFrequently: true }); g.clearRect(0, 0, w, h); g.drawImage(map.image, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; }
// The usual colour of the points for which want(x, y, z) is true.
function sample(mesh, want, px = pixels(mesh.material.map)) {
  const P = mesh.geometry.attributes.aRest, U = mesh.geometry.attributes.uv, got = [];
  for (let i = 0; i < P.count; i++) if (want(P.getX(i), P.getY(i), P.getZ(i))) { const o = ((Math.floor(clamp(((U.getY(i) % 1) + 1) % 1, 0, 0.999) * 256)) * 256 + Math.floor(clamp(((U.getX(i) % 1) + 1) % 1, 0, 0.999) * 256)) * 4; if (px[o + 3] > 200) got.push([lin(px[o]), lin(px[o + 1]), lin(px[o + 2])]); }
  if (!got.length) return null; got.sort((a, b) => a[1] - b[1]); return V(...got[got.length >> 1]);
}
const rgb = c => { const o = new THREE.Color(c); return V(o.r, o.g, o.b); };

const FRAG = `precision highp float; varying vec3 vR; varying vec2 vUv; uniform sampler2D tMap,tNormal,tRough; uniform vec2 uHas; uniform float uRough,uMode;
uniform vec3 uEye,uNose,uMouth,uBrow,uChin,uHead,uSkinRef,uSkinMul,uNeckMul,uHair,uNeck,uTop,uLegs,uTop2; uniform vec4 uSigns,uSigns2,uSigns3,uVein,uMisc; uniform vec2 uHairMix; uniform vec3 uHead3; uniform vec4 uDevice; uniform vec2 uBare; uniform float uAge,uK,uPart,uHairL,uTopMix,uLegMix,uHip; uniform vec4 uSpot[8]; uniform vec4 uSpotC[8];
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return ns(p)*.55+ns(p*2.1)*.3+ns(p*4.3)*.15;}
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float line(float d,float w){return exp(-d*d/(w*w));}
float veinAt(vec3 P,float wide){ // the big vein from the collarbone to the angle of the jaw, a little crooked
  float t=clamp((P.y-uNeck.y)/uNeck.z,0.,1.), x=mix(uTop2.x,uTop2.y,t)+sin(t*9.)*.0012*uK; return line(abs(P.x)-x,.0034*uK*wide)*step(uNeck.x,P.z)*smoothstep(uNeck.y-.01*uK,uNeck.y+.01*uK,P.y)*(1.-smoothstep(uNeck.y+uNeck.z*.78,uNeck.y+uNeck.z*.98,P.y)); }
float folds(vec3 P){ // creases of an aging face: 1 in the depth of a crease
  float k=uK; vec2 p=vec2(abs(P.x),P.y)/k; vec2 e=vec2(uEye.x,uEye.y)/k, no=vec2(0.,uNose.y/k), mo=vec2(uMouth.x,uMouth.y)/k; float b=uBrow.y/k; float fr=smoothstep(uEye.z-.035*k,uEye.z-.01*k,P.z); float w=0.; vec3 n=P/k;
  float wob=(ns(n*38.)-.5)*.006+(ns(n*11.)-.5)*.007;
  float fh=smoothstep(b+.006,b+.016,p.y)*(1.-smoothstep(b+.042,b+.056,p.y))*(1.-smoothstep(.038,.058,p.x));
  w+=fh*pow(.5+.5*sin((p.y+wob+p.x*p.x*1.6)*6.2832/.0118),7.)*.75*(.55+.45*ns(n*22.));
  w+=line(p.x-.0065-(ns(n*45.)-.5)*.002,.0016)*smoothstep(b-.012,b-.004,p.y)*(1.-smoothstep(b+.008,b+.018,p.y))*.8;
  vec2 o=p-vec2(e.x+.0165,e.y-.001); float ro=length(o); float an=atan(o.y,o.x); w+=smoothstep(.004,.009,ro)*(1.-smoothstep(.016,.03,ro))*(1.-smoothstep(.9,1.25,abs(an)))*pow(.5+.5*cos(an*9.+ns(n*60.)*1.6),5.)*.75;
  vec2 q=(p-vec2(e.x+.0015,e.y-.0035))/vec2(.0185,.0165); w+=line(length(q)-1.,.1)*smoothstep(.05,-.35,q.y)*.75; w+=line(length(q)-1.42,.12)*smoothstep(-.3,-.7,q.y)*.4;
  w+=line(min(seg(p,vec2(.0165,no.y-.001),vec2(.0265,mo.y+.014)),seg(p,vec2(.0265,mo.y+.014),vec2(.0345,mo.y-.006))),.0019)*1.05;
  w+=line(seg(p,vec2(mo.x+.0035,mo.y-.004),vec2(mo.x+.003,mo.y-.026)),.0016)*.75;
  w+=pow(.5+.5*sin((p.x+wob*.5)*6.2832/.0048),4.)*(smoothstep(mo.y+.0055,mo.y+.008,p.y)*(1.-smoothstep(mo.y+.0115,mo.y+.016,p.y)))*(1.-smoothstep(.016,.024,p.x))*.4;
  w*=fr; float nk=1.-smoothstep(uChin.y/k-.018,uChin.y/k-.008,p.y); w+=nk*pow(.5+.5*sin((p.y+wob*1.6+abs(p.x)*.12)*6.2832/.017),8.)*.6;
  return w; }
`;
const PAINT = `{
  vec3 P=vR, c=diffuseColor.rgb; float k=uK, L=lum(c), head=step(uPart,.5)+step(1.5,uPart); vec3 n=P/k;
  vec3 r0=uSkinRef/(uSkinRef.r+uSkinRef.g+uSkinRef.b), r1=c/max(.004,c.r+c.g+c.b); float far=length((r1-r0)*vec3(1.,1.,.8));
  float skin=(1.-smoothstep(uPart<.5?.075:.05,uPart<.5?.15:.1,far))*smoothstep(.06,.22,L/max(.02,lum(uSkinRef))); if(uPart>1.5) skin=0.; if(uPart>.5&&(P.y<uNeck.y-.03*k||abs(P.x)>.08*k)&&abs(P.x)<uBare.y) skin=0.;
  vec2 f=vec2(abs(P.x),P.y); float de=length((f-vec2(uEye.x+.001*k,uEye.y))/vec2(.0128,.0058)/k); float eye=uPart<1.5&&P.z>uEye.z-.02*k?1.-smoothstep(.85,1.1,de):0.;
  float dark0=1.-smoothstep(.3,.6,L/max(.02,lum(uSkinRef))); float crown=max(smoothstep(uBrow.y+.045*k,uBrow.y+.062*k,P.y+max(0.,abs(P.x)-.045*k)*.5),(1.-smoothstep(uEye.z-.07*k,uEye.z-.05*k,P.z))*max(smoothstep(uNose.y-.02*k,uNose.y,P.y),step(.5,uMisc.y)*dark0*smoothstep(uChin.y-.06*k,uChin.y-.04*k,P.y)));
  crown*=1.-uHead3.y; float beard=uHead3.x*smoothstep(uChin.y-.03*k,uChin.y-.016*k,P.y)*smoothstep(uNose.y-.008*k,uNose.y-.016*k,P.y)*smoothstep(uEye.z-.09*k,uEye.z-.06*k,P.z), browr=(1.-smoothstep(.009*k,.015*k,abs(P.y-uBrow.y-.001*k)))*(1.-smoothstep(.05*k,.062*k,f.x))*step(uEye.z,P.z);
  float dark=1.-smoothstep(.3,.72,L/max(.02,lum(uSkinRef))), hr=0.; vec2 lp=(f-vec2(0.,uMouth.y+.0005*k))/vec2(.028,.0105)/k; float lips=uPart<.5&&P.z>uMouth.z-.03*k?1.-smoothstep(.75,1.1,length(lp)):0.;
  if(uPart>1.5) hr=1.-smoothstep(.9,1.3,length((f-vec2(uEye.x,uEye.y))/vec2(.026,.016)/k)); if(uPart>1.5) hr=1.-hr;
  if(uPart<.5){ float rim=smoothstep(.9,1.08,length((f-vec2(0.,uNose.y+.012*k))/vec2(.062,.074)/k))*step(uNose.y-.02*k,P.y)*(1.-uHead3.y); float odd=max(max(dark,smoothstep(.05,.11,far)*(1.-uBare.x)),uHead3.z*smoothstep(uBrow.y+.05*k,uBrow.y+.075*k,P.y+max(0.,uEye.z-.03*k-P.z)*1.2)); hr=max(max(crown*odd,rim*smoothstep(.25,.6,dark)),max(beard*(1.-lips)*max(dark,smoothstep(.03,.08,far)*.8),browr*dark*.5*smoothstep(.55,.95,uAge))); hr*=1.-eye; }
  // skin
  if(uPart<.5&&uMisc.z>0.) c=mix(c,uSkinRef*mix(1.,clamp(L/lum(uSkinRef),.5,1.3),.35),uMisc.z*(1.-hr)*(1.-lips)*(1.-smoothstep(uEye.y-.012*k,uEye.y-.006*k,P.y)));
  if(uPart<.5&&uMisc.x>0.) c*=mix(1.,uMisc.x,smoothstep(.013*k,.021*k,P.y-uBrow.y)*(1.-crown*step(.8,dark)));
  float sk=skin*(1.-hr)*(1.-eye); c=mix(c,c*mix(uSkinMul,uNeckMul,uPart<.5?1.-smoothstep(1.5*k,1.57*k,P.y):smoothstep(1.41*k,1.48*k,P.y)),uPart<.5?(1.-hr)*(1.-eye)*max(skin,.85*step(P.y,uBrow.y+.045*k)):skin);
  float onskin=uPart<.5?(1.-hr)*(1.-eye):sk, l2=lum(c); // pallor, ashen, flush, blue
  vec3 pale=mix(vec3(l2),c,.52)*vec3(1.02,1.05,1.05); pale+=(.62-min(.62,l2))*.13*step(.16,lum(uSkinRef*uSkinMul)); c=mix(c,pale,uSigns.x*.8*onskin);
  c=mix(c,vec3(l2)*vec3(.95,.95,.95),uSigns.y*.66*onskin);
  float ck=exp(-dot((f-vec2(.043*k,uNose.y+.004*k))/k,(f-vec2(.043*k,uNose.y+.004*k))/k)/.0005)+.45*exp(-dot((f-vec2(0.,uNose.y-.002*k))/k,(f-vec2(0.,uNose.y-.002*k))/k)/.0002);
  if(uPart<.5){ c=mix(c,c*vec3(1.2,.62,.62),uSigns.z*min(1.,ck*(.75+.5*ns(n*90.)))*onskin); c=mix(c,c*vec3(1.12,.8,.78),uSigns3.x*onskin*(.35+.65*min(1.,ck+crown*.3))); }
  float blue=uSigns.w; if(uPart<.5){ c=mix(c,vec3(.33,.3,.47)*(lum(c)*1.9+.03),blue*lips*.85); c=mix(c,c*vec3(.72,.78,1.08),blue*.5*onskin*exp(-dot((P-uNose)/k,(P-uNose)/k)/.0003)); }
  float tip=uPart>.5&&uPart<1.5&&P.y>.6*k?smoothstep(.62*k,.655*k,abs(P.x)*uMisc.w)*sk:0.; c=mix(c,c*vec3(.66,.72,1.02),blue*tip*.8);
  // dark rings under the eyes
  float ring=uPart<.5?exp(-dot((f-vec2(uEye.x-.002*k,uEye.y-.0115*k))/vec2(.016,.0075)/k,(f-vec2(uEye.x-.002*k,uEye.y-.0115*k))/vec2(.016,.0075)/k)):0.; c*=1.-vec3(.3,.42,.34)*ring*uSigns2.x*(1.-eye);
  // age: creases, blotches, spots
  if(uAge>0.){ float w=uPart<.5?folds(P)*onskin*(1.-lips*.7):0.; c*=1.-vec3(.3,.4,.43)*min(1.,w)*uAge; if(uPart<.5) c=mix(c,vec3(lum(c))*vec3(1.1,.99,.92),.16*uAge*onskin);
    c*=1.+(fbm(n*55.)-.5)*.2*uAge*onskin; float sp=smoothstep(.7,.78,fbm(n*70.+7.))*onskin*(uPart<.5?smoothstep(uNose.y,uBrow.y,P.y)*.7+.3*smoothstep(.04*k,.06*k,f.x):1.); c=mix(c,c*vec3(.68,.55,.45),sp*.75*smoothstep(.55,1.,uAge)); if(uPart<.5) c=mix(c,mix(c,vec3(lum(c))*vec3(1.05,.96,.95)*1.02,.45),lips*uAge*.6); }
  // hair
  if(uHairMix.x>0.){ float v=clamp(lum(diffuseColor.rgb)/max(.006,uHairL),.15,2.6); vec3 to=uHair*mix(.55,pow(v,.6),.75); float gr=uHairMix.y<1.?smoothstep(1.-uHairMix.y-.34,1.-uHairMix.y+.34,ns(vec3(P.x*900.,P.y*60.,P.z*900.)*(.3/k))*.6+.4*ns(n*25.)):1.; c=mix(c,to,uHairMix.x*gr*hr); }
  // clothes
  if(uPart>.5&&uPart<1.5){ float cl=1.-skin*step(.0,1.); float up=P.y>uHip||abs(P.x)>.24*k?1.:0.; float v=lum(diffuseColor.rgb); c=mix(c,uTop*(.12+1.5*pow(v,.8)),uTopMix*cl*up*(uBare.y>0.?step(abs(P.x),uBare.y):1.)); c=mix(c,uLegs*(.12+1.5*pow(v,.8)),uLegMix*cl*(1.-up)); }
  // the distended vein
  { float v=veinAt(P,1.), s=veinAt(P,2.4)-v; c=mix(c,c*vec3(.5,.6,.86),clamp(v*.85+s*.35,0.,1.)*uVein.x*onskin); }
  if(uDevice.w>0.&&P.z>0.){ float s=seg(P.xy+vec2(0.,(ns(n*90.)-.5)*.0015),uDevice.xy+vec2(-.034,.041),uDevice.xy+vec2(.026,.034)); c=mix(c,c*vec3(1.04,.7,.7),line(s,.0042)*.6); c=mix(c,vec3(lum(c))*vec3(1.35,1.12,1.05),line(s,.0017)*.8); } // the scar where the pacemaker went in
  // mottled skin, and marks in one place
  if(uSigns2.y>0.){ float m=smoothstep(.46,.56,fbm(n*26.))*(1.-smoothstep(.6,.68,fbm(n*26.))); c=mix(c,c*vec3(.72,.56,.74),m*uSigns2.y*onskin*(uPart<.5?.35:1.)); }
  for(int i=0;i<8;i++){ if(uSpot[i].w<=0.) continue; float d=length(P-uSpot[i].xyz)/uSpot[i].w, m=1.-smoothstep(.55,1.05,d+(ns(n*180.)-.5)*.35); c=mix(c,uSpotC[i].w>1.?uSpotC[i].rgb:c*uSpotC[i].rgb,m*min(1.,uSpotC[i].w)); }
  diffuseColor.rgb=c; }
`;
const SHEEN = `{ // sweat: a wet film with beads on the forehead, temples, upper lip and neck
  vec3 P=vR; float k=uK; float wet=uSigns2.z*(uPart<.5?1.:.6); if(wet>0.){ float z=uPart<.5?.55+.45*max(smoothstep(uBrow.y,uBrow.y+.01*k,P.y),max(1.-smoothstep(.0,.014*k,abs(P.y-uMouth.y-.014*k)),smoothstep(.05*k,.065*k,abs(P.x)))):1.;
    vec3 r0=uSkinRef/(uSkinRef.r+uSkinRef.g+uSkinRef.b), c0=texture2D(tMap,vUv).rgb, t=c0/max(.004,c0.r+c0.g+c0.b); float s=uPart<.5?1.:1.-smoothstep(.05,.1,length(t-r0)); float bead=smoothstep(.72,.8,ns(P/k*260.)); rough=mix(rough,mix(.34,.1,bead),wet*z*s); } }
`;
const RELIEF = `{ float ht=-folds(vR)*.0011*uAge*uK; ht+=smoothstep(.7,.85,ns(vR/uK*260.))*.00045*uSigns2.z*uK*smoothstep(uMouth.y+.008*uK,uMouth.y+.016*uK,vR.y); if(uPart>.5) ht=0.; if(uDevice.w>0.){ vec2 q=(vR.xy-uDevice.xy)/vec2(1.,.82); ht+=smoothstep(uDevice.w*1.05,uDevice.w*.6,length(q)+(ns(vR*60.)-.5)*.004)*.0075*step(0.,vR.z); } if(uPart<1.5) ht+=veinAt(vR,1.2)*.0062*uVein.x*uK;
  float mu=max(1e-6,length(dFdx(vR))), mv=max(1e-6,length(dFdy(vR))); vec2 gr=clamp(vec2(dFdx(ht)/mu,dFdy(ht)/mv),-1.2,1.2); nn.xy+=vec2(-gr.x,gr.y); nn=normalize(nn); /* down the picture is up in a normal map */ }
`;
const SHADER = new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
  vertexShader: `attribute vec3 aRest; attribute vec2 aAt; varying vec3 vR; varying vec2 vUv; void main(){ vR=aRest; vUv=aAt; gl_Position=vec4(aAt*2.-1.,0.,1.); }`,
  fragmentShader: `${FRAG}
  void main(){
    if(uMode<.5){ vec4 diffuseColor=texture2D(tMap,vUv); ${PAINT} vec3 o=clamp(diffuseColor.rgb,0.,1.); gl_FragColor=vec4(mix(o*12.92,1.055*pow(o,vec3(1./2.4))-.055,step(.0031308,o)),1.); }
    else if(uMode<1.5){ vec3 nn=uHas.x>.5?texture2D(tNormal,vUv).xyz*2.-1.:vec3(0.,0.,1.); ${RELIEF} gl_FragColor=vec4(nn*.5+.5,1.); }
    else { float rough=uRough*(uHas.y>.5?texture2D(tRough,vUv).g:1.); ${SHEEN} gl_FragColor=vec4(1.,rough,0.,1.); }
  }` });

// Paints one picture over the old one. Each island of the picture is widened a little, so no seam shows from far away.
const gpu = new THREE.WebGLRenderer(), flat = new THREE.OrthographicCamera(), stage = new THREE.Scene();
function bake(mesh, uniforms, mode, size) {
  const g = new THREE.BufferGeometry(), uv = mesh.geometry.attributes.uv, R = mesh.geometry.attributes.aRest, ids = mesh.geometry.index.array, at = [], pos = [];
  for (let t = 0; t < ids.length; t += 3) { // a picture may repeat: bring every triangle back onto the sheet
    const U = [0, 1, 2].map(c => uv.getX(ids[t + c])), W = [0, 1, 2].map(c => uv.getY(ids[t + c])), lo = a => Math.floor(Math.min(...a) + 1e-4), hi = a => Math.floor(Math.max(...a) - 1e-4);
    for (let du = lo(U); du <= hi(U); du++) for (let dw = lo(W); dw <= hi(W); dw++) for (let c = 0; c < 3; c++) { at.push(U[c] - du, W[c] - dw); for (let a = 0; a < 3; a++) pos.push(R.getComponent(ids[t + c], a)); }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aRest', g.attributes.position); g.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 2));
  const mat = mesh.material, all = { ...uniforms, tMap: mat.map, tNormal: mat.normalMap, tRough: mat.roughnessMap, uHas: new THREE.Vector2(+!!mat.normalMap, +!!mat.roughnessMap), uRough: mat.roughness, uMode: mode };
  for (const [n, v] of Object.entries(all)) (SHADER.uniforms[n] ||= {}).value = v; SHADER.uniformsNeedUpdate = true; // the same slots every time, or the first person is painted again
  const o = new THREE.Mesh(g, SHADER); o.frustumCulled = false; stage.add(o); const rt = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false });
  gpu.setRenderTarget(rt); gpu.setClearColor(0, 0); gpu.clear(); gpu.render(stage, flat); const px = new Uint8Array(size * size * 4); gpu.readRenderTargetPixels(rt, 0, 0, size, size, px); gpu.setRenderTarget(null); stage.remove(o); rt.dispose(); g.dispose();
  const c = picture([mat.map, mat.normalMap, mat.roughnessMap][mode], size), ctx = c.getContext('2d'), im = ctx.getImageData(0, 0, size, size), D = im.data;
  for (let pass = 0; pass < 5; pass++) { const was = px.slice(); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = (y * size + x) * 4; if (was[i + 3]) continue; let n = 0, r = 0, gg = 0, b = 0; for (const [dx, dy] of NEXT) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= size || Y >= size) continue; const j = (Y * size + X) * 4; if (was[j + 3]) { n++; r += was[j]; gg += was[j + 1]; b += was[j + 2]; } } if (n) { px[i] = r / n; px[i + 1] = gg / n; px[i + 2] = b / n; px[i + 3] = 255; } } }
  for (let i = 0; i < px.length; i += 4) if (px[i + 3]) { D[i] = px[i]; D[i + 1] = px[i + 1]; D[i + 2] = px[i + 2]; if (mode) D[i + 3] = 255; }
  ctx.putImageData(im, 0, 0); return c;
}
const NEXT = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function picture(map, size) { const c = document.createElement('canvas'); c.width = c.height = size; if (map) c.getContext('2d', { willReadFrequently: true }).drawImage(map.image, 0, 0, size, size); return c; }
// ---------- the whole person ----------
export async function makeBody(look) {
  const two = look.body && look.body !== look.base, [bodyRoot, headRoot, legsRoot] = await Promise.all([open(look.body || look.base), two ? open(look.base) : null, look.legs ? open(look.legs) : null]);
  const isBody = n => /_body/.test(n), root = bodyRoot, meshes = [...settle(root, root, n => !two || isBody(n) || (look.bare && /_head/.test(n))), ...(two ? settle(root, headRoot, n => !isBody(n)) : [])];
  const keep = (m, want) => { const P = m.geometry.attributes.position, I = m.geometry.index.array, out = []; for (let t = 0; t < I.length; t += 3) { const v = [I[t], I[t + 1], I[t + 2]], y = (P.getY(v[0]) + P.getY(v[1]) + P.getY(v[2])) / 3, arm = Math.abs(P.getX(v[0])) > 0.28; if (want(y, arm, Math.abs(P.getX(v[0]) + P.getX(v[1]) + P.getX(v[2])) / 3)) out.push(...v); } m.geometry.setIndex(out); };
  if (look.bare) { const m = meshes.find(m => /_head/.test(m.material.name)); m.userData.as = 1; m.userData.bib = true; } // a bare chest and neck were modelled together with that person's head
  if (legsRoot) { // above the belt one person, below it the trousers of another
    for (const m of meshes) if (isBody(m.material.name)) keep(m, (y, arm) => arm || y > look.belt - 0.06);
    for (const m of settle(root, legsRoot, isBody)) { keep(m, (y, arm) => !arm && y < look.belt); m.userData.cloth = true; meshes.push(m); }
  }
  const bones = {}; root.traverse(o => { if (o.isBone) bones[o.name.replace('Bip01_', '')] = o; });
  const B = (n, d = V()) => bones[n] ? bones[n].getWorldPosition(V()) : d, head = B('Head'), child = head.y < 1.4, k = child ? 0.79 : 1;
  const eye = B('LEyeBlinkBottom').add(B('LEyeBlinkTop')).multiplyScalar(0.5), nose = B('MNose'), mouth = B('MBottomLip').add(B('MUpperLip')).multiplyScalar(0.5), brow = B('LInnerEyebrow'), corner = B('LMouthCorner');
  const at = { k, head, eye, nose, mouth, brow, chin: V(0, mouth.y - 0.042 * k, mouth.z - 0.008 * k), shoulder: B('L_UpperArm').y, hip: B('Pelvis').y, belly: (B('Spine').y + B('Spine1').y) / 2 - 0.02 * k, hand: B('L_Hand').y };
  look.bare && (look.shape = { ...look.shape, bare: true }); // without a belt to hold it, a belly is round from the ribs down
  const age = clamp(look.old ?? ((look.age || 30) - 36) / 44, 0, 1.1), signs = look.signs || {}, shape = { ...look.shape };
  if (signs.belly) shape.belly = (shape.belly || 0) + signs.belly; if (signs.legs) shape.legs = signs.legs; if (signs.puffy) shape.puffy = signs.puffy;
  const spots = [...(look.spots || [])].map(s => typeof s.at === 'function' ? { ...s, at: s.at(B, at) } : s); if (look.lumps) shape.lumps = look.lumps(B, at);

  // A mark given without a depth lies on the skin in front.
  const ray = new THREE.Raycaster(), skins = meshes.filter(m => m.userData.bib || isBody(m.material.name)).map(m => new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })));
  for (const s of spots) if (!s.at.z) { ray.set(V(s.at.x, s.at.y, 1), V(0, 0, -1)); s.at.z = ray.intersectObjects(skins)[0]?.point.z ?? 0.08; }
  const move = makeShape(at, shape, age), part = m => m.userData.as ?? (/_body/.test(m.material.name) ? 1 : /_opacity/.test(m.material.name) ? 2 : /glass/.test(m.material.name) ? 3 : 0);
  for (const m of meshes) { const p = part(m); reshape(m.geometry, move, p === 2 || p === 3 ? 'hair' : ''); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; }

  { const b = meshes.find(m => m.userData.bib), d = b && meshes.find(m => isBody(m.material.name) && !m.userData.cloth); if (b) { // the two pieces of skin meet in the same points, so no seam opens
    const G = d.geometry.attributes, K = b.geometry.attributes, near = new Map(), key = (A, i) => `${Math.round(A.getX(i) * 1000)},${Math.round(A.getY(i) * 1000)},${Math.round(A.getZ(i) * 1000)}`; for (let i = 0; i < G.aRest.count; i++) near.set(key(G.aRest, i), i);
    for (let i = 0; i < K.aRest.count; i++) { const j = near.get(key(K.aRest, i)); if (j !== undefined) for (const n of ['position', 'normal']) K[n].setXYZ(i, G[n].getX(j), G[n].getY(j), G[n].getZ(j)); }
  } }
  const H = meshes.find(m => part(m) === 0 && /_head/.test(m.material.name)), D = meshes.find(m => part(m) === 1 && !m.userData.bib), O = meshes.find(m => part(m) === 2);
  const cheek = sample(H, (x, y, z) => Math.hypot(Math.abs(x) - 0.042 * k, y - nose.y, z - nose.z + 0.03 * k) < 0.03 * k) || V(0.5, 0.3, 0.2), wrist = (D && sample(D, (x, y) => Math.abs(x) > Math.abs(B('L_Hand').x) - 0.01 && y < at.hand + 0.02)) || cheek;
  const bib = meshes.find(m => m.userData.bib), over = (a, b) => V(a.x / b.x, a.y / b.y, a.z / b.z), front = (y0, y1, w, from = 0) => (x, y, z) => y > y0 && y < y1 && Math.abs(x) < w && Math.abs(x) >= from && z > 0;
  const other = bib && sample(bib, front(1.3, 1.42, 0.1)), chest = bib && sample(D, front(1.3, 1.43, 0.17, 0.085)), nape = bib && sample(bib, front(1.45, 1.51, 0.06)), throatOf = bib && sample(H, front(1.45, 1.525, 0.06)); // matched to the skin on either side of it
  if (bib) { keep(bib, y => y < look.bare); keep(H, y => y > look.bare - 0.03); bib.geometry.morphAttributes = {}; bib.morphTargetDictionary = undefined; bib.morphTargetInfluences = undefined; }
  const goal = look.skin ? rgb(look.skin) : cheek, mul = V(goal.x / cheek.x, goal.y / cheek.y, goal.z / cheek.z), ratio = V(goal.x / wrist.x, goal.y / wrist.y, goal.z / wrist.z), same = !look.skin && !two;
  const lum = c => c.x * 0.2126 + c.y * 0.7152 + c.z * 0.0722, strands = O && sample(O, (x, y, z) => y > eye.y + 0.03 * k || z < eye.z - 0.05 * k), scalp = sample(H, (x, y, z) => y > brow.y + 0.075 * k || (z < eye.z - 0.11 * k && y > nose.y));
  const hair = look.hair ? [].concat(look.hair) : null, [hue, much = 1, grey = 1] = hair || ['#888', 0, 1], V4 = a => new THREE.Vector4(...[0, 1, 2, 3].map(i => a[i] || 0));
  const throat = [0.038, 0.055].map(x => x * (child ? 0.79 : head.y < 1.56 ? 0.86 : 1)); // where the vein crosses the collarbone, and the jaw
  const all = {
    uHead3: V(+!!look.beard, +!!look.hat, +!!look.fair), uDevice: V4(look.device || []), uBare: new THREE.Vector2(+!!look.bald, look.cover || 0),    uEye: eye, uNose: nose, uMouth: mouth.clone().setX(corner.x), uBrow: brow, uChin: at.chin, uHead: head, uHair: rgb(hue), uHairMix: new THREE.Vector2(much, grey), uAge: age, uK: k, uHip: look.hem ?? at.hip + 0.05 * k,
    uSigns: V4([signs.pale, signs.ashen, signs.malar, signs.blue]), uSigns2: V4([(signs.rings || 0) + age * 0.35, signs.mottled, signs.sweat]), uSigns3: V4([signs.flush]), uVein: V4([signs.vein || 0]), uMisc: V4([look.shade || 0, +!!look.long, look.clean || 0, 0.655 * k / Math.abs(B('L_Finger22').x)]),
    uNeck: V(head.z + 0.002 * k, at.shoulder + 0.045 * k, 0.116 * k), uTop: rgb(look.top?.[0] || '#888'), uTopMix: look.top?.[1] ?? 0, uLegs: rgb(look.trousers?.[0] || '#888'), uLegMix: look.trousers?.[1] ?? 0, uTop2: V(throat[0], throat[1], 0),
    uSpot: Array.from({ length: 8 }, (_, i) => spots[i] ? new THREE.Vector4(...spots[i].at.toArray(), spots[i].r) : new THREE.Vector4(0, 0, 0, 0)), uSpotC: Array.from({ length: 8 }, (_, i) => { const s = spots[i]; if (!s) return new THREE.Vector4(0, 0, 0, 0); const c = s.solid ? rgb(s.solid) : V(...s.tint); return new THREE.Vector4(c.x, c.y, c.z, s.solid ? 2 : s.much ?? 1); }),
  };
  for (const m of meshes) {
    const p = part(m); if (p === 3) continue;
    const u = { ...all, uPart: p }; if (m.userData.cloth) u.uBare = new THREE.Vector2(0, 9);
    u.uSkinRef = m.userData.bib ? other : p === 1 ? wrist : cheek; u.uSkinMul = m.userData.bib ? over(chest, other).multiply(same ? V(1, 1, 1) : ratio) : p === 1 ? (same ? V(1, 1, 1) : ratio) : mul; u.uNeckMul = !bib || (p && !m.userData.bib) ? u.uSkinMul : over(chest, p ? nape : throatOf).multiply(same ? V(1, 1, 1) : ratio); u.uHairL = Math.max(0.006, lum((p === 2 && strands) || scalp || V(0.1, 0.1, 0.1)));
    m.userData.pictures = [bake(m, u, 0, 1024)]; if (p !== 2) { m.userData.pictures[1] = bake(m, u, 1, p && !look.bare ? 512 : 1024); m.userData.pictures[2] = bake(m, u, 2, 512); }
  }
  // the neck vein, as a shape that the game can swell with each beat
  const swell = m => {
    const P = m.geometry.attributes.aRest, N = m.geometry.attributes.normal, D = new Float32Array(P.count * 3), h = 0.116 * k, y0 = at.shoulder + 0.045 * k; let any = false;
    for (let i = 0; i < P.count; i++) {
      const y = P.getY(i), t = clamp((y - y0) / h), x = Math.abs(P.getX(i)), w = bump(x - throat[0] - (throat[1] - throat[0]) * t, 0.011 * k) * smooth(head.z - 0.005 * k, head.z + 0.01 * k, P.getZ(i)) * smooth(y0 - 0.005, y0 + 0.015, y) * (1 - smooth(y0 + h * 0.75, y0 + h, y)) * 0.011 * k;
      if (w > 1e-4) { any = true; D[i * 3] = N.getX(i) * w; D[i * 3 + 1] = N.getY(i) * w; D[i * 3 + 2] = N.getZ(i) * w; }
    }
    return any ? new THREE.BufferAttribute(D, 3) : null;
  };
  for (const m of meshes) { const p = m.userData.part = part(m); m.userData.vein = p < 2 ? swell(m) : null; m.userData.pictures ||= [picture(m.material.map, 512)]; }
  const dispose = () => { for (const r of [root, headRoot, legsRoot]) r?.traverse(o => { if (o.isMesh) { o.geometry.dispose(); for (const t of [o.material.map, o.material.normalMap, o.material.roughnessMap]) t?.dispose(); o.material.dispose(); } }); for (const m of meshes) m.geometry.dispose(); };
  return { root, meshes, dispose };
}

// ---------- the file ----------
// The face shapes the game uses; the rest would only make the file bigger.
const KEEP = /VI_(01|04|07|10|11|13|14)_|BrowDown|BrowInnerUp|BrowOuterUp|EyeBlink|EyeSquint|EyeWide|CheekSquint|MouthFrown|MouthPress|MouthSmile|MouthStretch|MouthLeft|MouthRight|NoseSneer|JawOpen/;
export async function writeModel({ root, meshes }) {
  const parts = []; let size = 0; const j = { asset: { version: '2.0', generator: 'med-project make-people; Microsoft Rocketbox, MIT, (c) 2020 Microsoft' }, extensionsUsed: ['KHR_mesh_quantization', 'EXT_texture_webp'], extensionsRequired: ['KHR_mesh_quantization', 'EXT_texture_webp'], scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], skins: [], materials: [], textures: [], images: [], samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }], accessors: [], bufferViews: [] };
  const view = (data, more = {}) => { const b = new Uint8Array(data.buffer, data.byteOffset, data.byteLength), pad = (4 - b.length % 4) % 4; j.bufferViews.push({ buffer: 0, byteOffset: size, byteLength: b.length, ...more }); parts.push(b, new Uint8Array(pad)); size += b.length + pad; return j.bufferViews.length - 1; };
  const TYPE = { Float32Array: 5126, Uint16Array: 5123, Uint32Array: 5125, Uint8Array: 5121, Int8Array: 5120 };
  const acc = (data, type, n, more = {}, v = {}) => { j.accessors.push({ bufferView: view(data, v), componentType: TYPE[data.constructor.name], count: data.length / n, type, ...more }); return j.accessors.length - 1; };
  const box = (d, n) => { const min = Array(n).fill(Infinity), max = Array(n).fill(-Infinity); for (let i = 0; i < d.length; i++) { const c = i % n; if (d[i] < min[c]) min[c] = d[i]; if (d[i] > max[c]) max[c] = d[i]; } return { min, max }; };

  const ids = new Map(), bones = [], node = o => { const n = { name: o.name, translation: o.position.toArray(), rotation: o.quaternion.toArray(), scale: o.scale.toArray() }, i = j.nodes.push(n) - 1; ids.set(o, i); if (o.isBone) bones.push(o); const kids = o.children.filter(c => !c.isMesh).map(node); if (kids.length) n.children = kids; return i; };
  j.scenes[0].nodes.push(node(root));
  const inv = new Float32Array(bones.length * 16); bones.forEach((b, i) => b.matrixWorld.clone().invert().toArray(inv, i * 16)); j.skins.push({ joints: bones.map(b => ids.get(b)), inverseBindMatrices: acc(inv, 'MAT4', 16) });

  const image = async (c, q) => { const b = new Uint8Array(await (await new Promise(f => c.toBlob(f, 'image/webp', q))).arrayBuffer()); j.images.push({ mimeType: 'image/webp', bufferView: view(b) }); j.textures.push({ sampler: 0, extensions: { EXT_texture_webp: { source: j.images.length - 1 } } }); return { index: j.textures.length - 1 }; };
  for (const m of meshes) {
    const g = m.geometry, count = g.attributes.position.count, P = g.attributes.position.array, prim = { attributes: {}, mode: 4 }, [col, nor, rough] = m.userData.pictures;
    prim.attributes.POSITION = acc(P, 'VEC3', 3, box(P, 3), { target: 34962 });
    const N = new Int8Array(count * 4); for (let i = 0; i < count; i++) for (let c = 0; c < 3; c++) N[i * 4 + c] = Math.round(g.attributes.normal.array[i * 3 + c] * 127);
    j.accessors.push({ bufferView: view(N, { byteStride: 4, target: 34962 }), componentType: 5120, normalized: true, count, type: 'VEC3' }); prim.attributes.NORMAL = j.accessors.length - 1;
    const U = new Float32Array(count * 2); for (let i = 0; i < count; i++) { U[i * 2] = g.attributes.uv.getX(i); U[i * 2 + 1] = g.attributes.uv.getY(i); }
    if (U.every(v => v >= 0 && v <= 1)) prim.attributes.TEXCOORD_0 = acc(Uint16Array.from(U, v => Math.round(v * 65535)), 'VEC2', 2, { normalized: true }, { target: 34962 }); else prim.attributes.TEXCOORD_0 = acc(U, 'VEC2', 2, {}, { target: 34962 });
    const J = new Uint8Array(count * 4), W = new Uint8Array(count * 4), own = m.skeleton.bones.map(b => bones.indexOf(b));
    for (let i = 0; i < count; i++) { const w = [0, 1, 2, 3].map(c => g.attributes.skinWeight.getComponent(i, c)), all = w.reduce((a, b) => a + b, 0) || 1, r = w.map(v => Math.round(v / all * 255)); r[w.indexOf(Math.max(...w))] += 255 - r.reduce((a, b) => a + b, 0); for (let c = 0; c < 4; c++) { W[i * 4 + c] = r[c]; J[i * 4 + c] = r[c] ? own[g.attributes.skinIndex.getComponent(i, c)] : 0; } }
    prim.attributes.JOINTS_0 = acc(J, 'VEC4', 4, {}, { target: 34962 }); prim.attributes.WEIGHTS_0 = acc(W, 'VEC4', 4, { normalized: true }, { target: 34962 });
    const I = g.index.array; prim.indices = acc(count < 65536 ? Uint16Array.from(I) : Uint32Array.from(I), 'SCALAR', 1, {}, { target: 34963 });
    const names = [], shapes = []; for (const [n, i] of Object.entries(m.morphTargetDictionary || {})) if (KEEP.test(n)) { names.push(n.replace(/^A[AK]_(\d\d_)?/, '')); shapes.push(g.morphAttributes.position[i].array); } if (m.userData.vein) { names.push('Vein'); shapes.push(m.userData.vein.array); }
    if (shapes.length) prim.targets = shapes.map(d => { // only the points that move
      const at = []; for (let i = 0; i < count; i++) if (Math.abs(d[i * 3]) + Math.abs(d[i * 3 + 1]) + Math.abs(d[i * 3 + 2]) > 2e-5) at.push(i); if (!at.length) at.push(0);
      const v = new Float32Array(at.length * 3); at.forEach((i, n) => { for (let c = 0; c < 3; c++) v[n * 3 + c] = d[i * 3 + c]; });
      j.accessors.push({ componentType: 5126, count, type: 'VEC3', ...box(d, 3), sparse: { count: at.length, indices: { bufferView: view(Uint16Array.from(at)), componentType: 5123 }, values: { bufferView: view(v) } } }); return { POSITION: j.accessors.length - 1 };
    });
    const mat = { name: m.material.name, doubleSided: m.material.side === THREE.DoubleSide, pbrMetallicRoughness: { baseColorTexture: await image(col, 0.82), metallicFactor: 0, roughnessFactor: rough ? 1 : m.material.roughness } };
    if (nor) mat.normalTexture = await image(nor, 0.72); if (rough) mat.pbrMetallicRoughness.metallicRoughnessTexture = await image(rough, 0.6); if (m.material.transparent) mat.alphaMode = 'BLEND';
    prim.material = j.materials.push(mat) - 1; j.meshes.push({ name: m.material.name, primitives: [prim], ...(names.length && { extras: { targetNames: names } }) });
    j.nodes[j.scenes[0].nodes[0]].children.push(j.nodes.push({ name: m.material.name, mesh: j.meshes.length - 1, skin: 0 }) - 1);
  }
  j.buffers = [{ byteLength: size }];
  let js = new TextEncoder().encode(JSON.stringify(j)); js = new Uint8Array([...js, ...Array((4 - js.length % 4) % 4).fill(32)]);
  const head = new DataView(new ArrayBuffer(20)), bin = new DataView(new ArrayBuffer(8)); [0x46546c67, 2, 28 + js.length + size, js.length, 0x4e4f534a].forEach((v, i) => head.setUint32(i * 4, v, true)); bin.setUint32(0, size, true); bin.setUint32(4, 0x4e4942, true);
  return new Blob([head, js, bin, ...parts]);
}