// Every surface is drawn here on a canvas, so the game ships no image files.
import * as THREE from 'three';

let seed = 7;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function specks(g, w, h, n, colors, max) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[Math.floor(rnd() * colors.length)];
    const s = 0.6 + rnd() * max;
    g.fillRect(rnd() * w, rnd() * h, s, s * (0.6 + rnd()));
  }
}

export const wallTex = () => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#dcd3ba'; g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.12;
  specks(g, w, h, 2600, ['#e8e1cc', '#cbc1a5'], 2.4);
}, true);

export const woodTex = (base, dark) => canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  g.strokeStyle = dark;
  for (let i = 0; i < 110; i++) {
    const x = rnd() * w, a = 2 + rnd() * 7, p = rnd() * 6;
    g.globalAlpha = 0.05 + rnd() * 0.15; g.lineWidth = 0.6 + rnd() * 2.6;
    g.beginPath();
    for (let y = 0; y <= h; y += 16) g.lineTo(x + Math.sin(y / h * Math.PI * 2 + p) * a, y);
    g.stroke();
  }
}, true);

// Cherry planks, 1 m square, running left to right.
export const floorTex = () => canvasTex(1024, 1024, (g, w, h) => {
  const n = 8, ph = h / n;
  for (let r = 0; r < n; r++) {
    const cut = rnd() * w;
    for (const [x0, x1, c] of [[0, cut, 0], [cut, w, 1]]) {
      g.save(); g.beginPath(); g.rect(x0, r * ph, x1 - x0, ph); g.clip();
      g.fillStyle = ['#76432c', '#7d4830', '#6e3d29', '#834d34', '#734230'][Math.floor(rnd() * 5)]; g.fillRect(x0, r * ph, x1 - x0, ph);
      for (let i = 0; i < 26; i++) {
        const y = r * ph + rnd() * ph, a = 1 + rnd() * 4, p = rnd() * 6;
        g.globalAlpha = 0.06 + rnd() * 0.16; g.strokeStyle = rnd() > 0.35 ? '#4a1d10' : '#a06a4a'; g.lineWidth = 0.6 + rnd() * 2.4;
        g.beginPath(); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / w * Math.PI * 2 + p) * a); g.stroke();
      }
      g.restore();
      g.fillStyle = '#4a2013'; g.globalAlpha = 0.6; g.fillRect(x1 - 1.5, r * ph, 2, ph); g.globalAlpha = 1;
    }
    g.fillStyle = '#4a2013'; g.globalAlpha = 0.6; g.fillRect(0, r * ph, w, 2); g.globalAlpha = 1;
  }
}, true);

// Daytime view: sky, a line of trees, tall ornamental grass and a lamp post.
export const outsideTex = () => canvasTex(1024, 640, (g, w, h) => {
  const s = g.createLinearGradient(0, 0, 0, h * 0.6);
  s.addColorStop(0, '#8fb8e6'); s.addColorStop(1, '#dbe8f2'); g.fillStyle = s; g.fillRect(0, 0, w, h);
  for (const [n, y, r, cs] of [[90, 0.42, 46, ['#50703f', '#5d7d48', '#456238']], [150, 0.49, 34, ['#3c5a31', '#4a6b39', '#34502c', '#587a41']]])
    for (let i = 0; i < n; i++) { g.fillStyle = cs[i % cs.length]; g.beginPath(); g.arc(rnd() * w, h * (y + rnd() * 0.12 - 0.04 * Math.sin(i)), r * (0.4 + rnd() * 0.7), 0, 7); g.fill(); }
  g.fillStyle = '#33492a'; g.fillRect(0, h * 0.56, w, h * 0.08);
  g.fillStyle = '#8b9c58'; g.fillRect(0, h * 0.62, w, h);
  g.fillStyle = '#b9bcbb'; g.fillRect(0, h * 0.645, w, h * 0.022);
  g.fillStyle = '#7d7468'; g.fillRect(w * 0.6, h * 0.08, 7, h * 0.58); g.fillStyle = '#9aa0a3'; g.fillRect(w * 0.53, h * 0.14, 4, h * 0.5); g.fillRect(w * 0.51, h * 0.135, 24, 5);
  for (let i = 0; i < 1500; i++) {
    const x = rnd() * w, y = h * (0.72 + rnd() * 0.3), l = 40 + rnd() * 95, b = (rnd() - 0.5) * 26;
    g.globalAlpha = 0.75; g.lineWidth = 1 + rnd() * 2; g.strokeStyle = ['#b06a35', '#c98a4b', '#8b8a45', '#a3552e', '#d3a566', '#6f7d3c'][i % 6];
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - l * 0.6, x + b, y - l); g.stroke();
  }
});

const lines = (g, x, y, w, n, gap, c = '#777') => {
  g.fillStyle = c;
  for (let i = 0; i < n; i++) g.fillRect(x, y + i * gap, w * (i === n - 1 ? 0.55 : 0.85 + rnd() * 0.15), Math.max(2, gap * 0.2));
};
// Snellen-style chart. The board is 0.32 x 0.52 m, so letters are true size for reading at 6 m.
export const eyeTex = () => canvasTex(1024, 1664, (g, w, h) => {
  const mm = h / 520;
  g.fillStyle = '#fcfcf8'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.textAlign = 'center';
  let y = 22;
  [['E', 88, '6/60'], ['FP', 44, '6/30'], ['TOZ', 31, '6/21'], ['LPED', 22, '6/15'], ['PECFD', 17.6, '6/12'], ['EDFCZP', 13.2, '6/9'], ['FELOPZD', 11, '6/7.5'], ['DEFPOTEC', 8.8, '6/6']].forEach(([t, s, n], i) => {
    y += s; g.font = `700 ${s * mm / 0.716}px Arial, Helvetica, sans-serif`;
    const gap = Math.max(s * 1.75, 17) * mm;
    [...t].forEach((c, k) => g.fillText(c, w / 2 + (k - (t.length - 1) / 2) * gap, y * mm));
    g.font = `600 ${8 * mm}px Arial, Helvetica, sans-serif`; g.fillText(n, w - 20 * mm, y * mm);
    y += 27;
    if (i === 5 || i === 7) { g.fillStyle = i === 5 ? '#c8372d' : '#2e8b4f'; g.fillRect(40 * mm, (y - 15) * mm, w - 80 * mm, 3 * mm); g.fillStyle = '#111'; y += 3; }
  });
});

export const curtainTex = () => canvasTex(512, 64, (g, w, h) => {
  let x = 0;
  for (const [c, s] of [['#d9b65c', 56], ['#eee6d2', 38], ['#8fa3ad', 24], ['#f5efdf', 60], ['#c9a24a', 22], ['#eee6d2', 50], ['#7d929e', 36], ['#d9b65c', 44], ['#f5efdf', 72], ['#a9b7bd', 30], ['#eee6d2', 80]]) { g.fillStyle = c; g.fillRect(x, 0, s, h); x += s; }
  g.globalAlpha = 0.12; specks(g, w, h, 900, ['#fff', '#6a5c40'], 2);
}, true);

// Faint diagonal reflections, so the panes read as glass.
export const glassTex = () => canvasTex(256, 512, (g, w, h) => {
  g.fillStyle = 'rgba(205,228,236,0.10)'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.20)';
  for (const [a, b] of [[150, 70], [250, 22], [430, 46]]) { g.beginPath(); g.moveTo(0, a); g.lineTo(w, a - 190); g.lineTo(w, a - 190 + b); g.lineTo(0, a + b); g.fill(); }
});

export const wallPcTex = () => canvasTex(1280, 720, (g, w, h) => {
  g.fillStyle = '#e8eef2'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#1f4f73'; g.fillRect(0, 0, w, 84); g.fillStyle = '#fff'; g.font = '700 40px sans-serif'; g.fillText('Results and imaging', 36, 56);
  ['Blood tests', 'X-rays', 'Scans', 'ECG'].forEach((t, i) => {
    const x = 36 + (i % 2) * 612, y = 116 + (i >> 1) * 296;
    g.fillStyle = i === 1 || i === 2 ? '#13202b' : '#fff'; g.fillRect(x, y, 596, 272);
    g.fillStyle = i === 1 || i === 2 ? '#cfe0ec' : '#33485a'; g.font = '700 32px sans-serif'; g.fillText(t, x + 24, y + 48);
    g.globalAlpha = 0.65; g.font = '500 26px sans-serif'; g.fillText('Nothing to show yet', x + 24, y + 92); g.globalAlpha = 1;
  });
});

export const pcTex = () => canvasTex(640, 384, (g, w, h) => {
  g.fillStyle = '#e8eef2'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#1f4f73'; g.fillRect(0, 0, w, 52); g.fillRect(0, 52, 140, h);
  g.fillStyle = '#fff'; g.font = '700 25px sans-serif'; g.fillText('Patient records', 18, 35);
  g.font = '600 18px sans-serif'; ['Summary', 'History', 'Exam', 'Tests', 'Results'].forEach((t, i) => g.fillText(t, 18, 95 + i * 44));
  g.fillStyle = '#33485a'; g.font = '700 27px sans-serif'; g.fillText('No patient selected', 172, 110);
  g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) g.fillRect(172, 136 + i * 56, 440, 44);
  lines(g, 188, 154, 260, 1, 30, '#b9c6cf');
});

// Soft dark patch that grounds furniture on the floor.
export const contactTex = () => canvasTex(128, 128, (g, w) => {
  const im = g.createImageData(w, w);
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    const f = t => Math.min(1, Math.min(t, w - 1 - t) / 26), s = f(x) * f(y);
    im.data[(y * w + x) * 4 + 3] = 115 * s * s * (3 - 2 * s);
  }
  g.putImageData(im, 0, 0);
});
