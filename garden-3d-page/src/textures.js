// Procedural textures: everything is painted on canvases so the page needs no image files.
import * as THREE from 'three';

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function tex(c, { repeat = false, srgb = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

const grey = (l) => { const v = Math.max(0, Math.min(255, Math.round(l * 2.55))); return `rgb(${v},${v},${v})`; };

// ---------- ground ----------

// Tiling gravel: many small stones with a soft shadow under each one.
export function gravel(seed, base, tones, { size = 1024, stones = 15000, rmin = 1.6, rmax = 4.6 } = {}) {
  const r = rng(seed);
  const [c, g] = canvas(size, size);
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  const [cb, gb] = canvas(size, size);
  gb.fillStyle = grey(35); gb.fillRect(0, 0, size, size);
  for (let i = 0; i < stones; i++) {
    const x = r() * size, y = r() * size, a = r() * Math.PI;
    const rx = rmin + r() * (rmax - rmin), ry = rx * (0.55 + r() * 0.4);
    const tone = tones[(r() * tones.length) | 0];
    const l = 62 + r() * 38;
    for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) {
      if (x + ox < -8 || x + ox > size + 8 || y + oy < -8 || y + oy > size + 8) continue;
      g.fillStyle = 'rgba(60,48,34,0.35)';
      g.beginPath(); g.ellipse(x + ox + 0.9, y + oy + 1.1, rx, ry, a, 0, 7); g.fill();
      g.fillStyle = tone; g.globalAlpha = 0.55 + r() * 0.45;
      g.beginPath(); g.ellipse(x + ox, y + oy, rx, ry, a, 0, 7); g.fill();
      g.globalAlpha = 1;
      gb.fillStyle = grey(l);
      gb.beginPath(); gb.ellipse(x + ox, y + oy, rx, ry, a, 0, 7); gb.fill();
    }
  }
  return { map: tex(c, { repeat: true }), bump: tex(cb, { repeat: true, srgb: false }) };
}

export function soil(seed) {
  const r = rng(seed);
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#4a3828'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) {
    const l = 14 + r() * 22;
    g.fillStyle = `hsl(${24 + r() * 10} ${28 + r() * 14}% ${l}%)`;
    const s = 1 + r() * 4;
    g.beginPath(); g.ellipse(r() * 512, r() * 512, s, s * (0.5 + r() * 0.5), r() * 3, 0, 7); g.fill();
  }
  return tex(c, { repeat: true });
}

// Pale stone slabs with joints, one tile = one slab module.
export function slabs(seed, n = 4) {
  const r = rng(seed);
  const S = 1024, [c, g] = canvas(S, S), [cb, gb] = canvas(S, S);
  const m = S / n;
  gb.fillStyle = grey(20); gb.fillRect(0, 0, S, S);
  g.fillStyle = '#8f887b'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const l = 74 + r() * 8;
    g.fillStyle = `hsl(${36 + r() * 8} ${10 + r() * 6}% ${l}%)`;
    g.fillRect(i * m + 3, j * m + 3, m - 6, m - 6);
    gb.fillStyle = grey(80); gb.fillRect(i * m + 3, j * m + 3, m - 6, m - 6);
  }
  for (let i = 0; i < 26000; i++) {
    g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(70,60,45,0.05)';
    const s = 1 + r() * 5;
    g.fillRect(r() * S, r() * S, s, s);
  }
  return { map: tex(c, { repeat: true }), bump: tex(cb, { repeat: true, srgb: false }) };
}

export function stone(seed) {
  const r = rng(seed);
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#cfc8b8'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) {
    g.fillStyle = `hsla(${34 + r() * 12},${8 + r() * 10}%,${55 + r() * 35}%,0.18)`;
    const s = 1 + r() * 6;
    g.beginPath(); g.ellipse(r() * 256, r() * 256, s, s * 0.6, r() * 3, 0, 7); g.fill();
  }
  return tex(c, { repeat: true });
}

export function corten(seed) {
  const r = rng(seed);
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#7b4a2c'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `hsla(${14 + r() * 16},${45 + r() * 25}%,${20 + r() * 26}%,0.22)`;
    const s = 2 + r() * 12;
    g.beginPath(); g.ellipse(r() * 256, r() * 256, s * 0.5, s, 0, 0, 7); g.fill();
  }
  return tex(c, { repeat: true });
}

export function wood(seed, base = '#a98a62') {
  const r = rng(seed);
  const [c, g] = canvas(256, 256);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 240; i++) {
    g.strokeStyle = r() > 0.5 ? 'rgba(60,40,20,0.14)' : 'rgba(255,235,200,0.10)';
    g.lineWidth = 0.6 + r() * 2;
    const y = r() * 256;
    g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + r() * 6 - 3, 170, y + r() * 6 - 3, 256, y); g.stroke();
  }
  return tex(c, { repeat: true });
}

// ---------- bark ----------

export function bark(style, color, seed) {
  const r = rng(seed);
  const W = 256, H = 512;
  const [c, g] = canvas(W, H), [cb, gb] = canvas(W, H);
  g.fillStyle = color; g.fillRect(0, 0, W, H);
  gb.fillStyle = grey(55); gb.fillRect(0, 0, W, H);
  const both = (fn) => { fn(g, false); fn(gb, true); };
  const wrapX = (fn) => { for (const o of [-W, 0, W]) fn(o); };
  if (style === 'smooth' || style === 'citrus') {
    for (let i = 0; i < 370; i++) {
      const x = r() * W, y = r() * H, rx = 1 + r() * 6, ry = 0.5 + r() * 1.6;
      g.fillStyle = i % 2 ? 'rgba(56,48,40,0.14)' : 'rgba(245,239,225,0.22)';
      wrapX((o) => { g.beginPath(); g.ellipse(x + o, y, rx, ry, r() * 0.25, 0, 7); g.fill(); });
    }
  }
  if (style === 'furrow' || style === 'plate' || style === 'smooth' || style === 'citrus' || style === 'cherry') {
    // fine vertical fibres first
    const n = style === 'smooth' || style === 'cherry' ? 260 : style === 'citrus' ? 400 : 520;
    for (let i = 0; i < n; i++) {
      const x = r() * W, y = r() * H, len = 30 + r() * 150, wob = r() * 10 - 5;
      const dark = r() > 0.45, lw = 0.8 + r() * (style === 'smooth' ? 1.6 : 3.2);
      both((k, isB) => {
        k.strokeStyle = isB ? grey(dark ? 18 + r() * 14 : 70 + r() * 25) : dark ? `rgba(28,20,12,${style === 'smooth' ? 0.045 + r() * 0.08 : style === 'citrus' ? 0.08 + r() * 0.11 : 0.18 + r() * 0.3})` : `rgba(255,240,215,${0.07 + r() * 0.14})`;
        k.lineWidth = lw;
        wrapX((o) => { k.beginPath(); k.moveTo(x + o, y); k.quadraticCurveTo(x + o + wob, y + len / 2, x + o + wob * 0.4, y + len); k.stroke(); });
      });
    }
  }
  if (style === 'furrow') {
    for (let i = 0; i < 46; i++) {
      const x = r() * W, y = r() * H, len = 90 + r() * 260, wob = r() * 26 - 13, lw = 3 + r() * 6;
      both((k, isB) => {
        k.strokeStyle = isB ? grey(4) : 'rgba(20,14,8,0.6)';
        k.lineWidth = lw; k.lineCap = 'round';
        wrapX((o) => { k.beginPath(); k.moveTo(x + o, y); k.bezierCurveTo(x + o + wob, y + len * 0.3, x + o - wob, y + len * 0.7, x + o + wob * 0.3, y + len); k.stroke(); });
      });
    }
  }
  if (style === 'plate') {
    // stone pine: large red-brown plates split by dark fissures
    for (let i = 0; i < 70; i++) {
      const x = r() * W, y = r() * H, w = 24 + r() * 34, h = 110 + r() * 150;
      const hue = 14 + r() * 12, l = 30 + r() * 11;
      both((k, isB) => {
        k.fillStyle = isB ? grey(60 + r() * 35) : `hsl(${hue} ${22 + r() * 12}% ${l}%)`;
        wrapX((o) => {
          k.beginPath(); k.moveTo(x + o, y);
          k.bezierCurveTo(x + o + w * 0.6, y + h * 0.1, x + o + w * 0.6, y + h * 0.9, x + o, y + h);
          k.bezierCurveTo(x + o - w * 0.6, y + h * 0.9, x + o - w * 0.6, y + h * 0.1, x + o, y); k.fill();
        });
        k.strokeStyle = isB ? grey(2) : 'rgba(24,14,8,0.4)'; k.lineWidth = 2;
        wrapX((o) => {
          k.beginPath(); k.moveTo(x + o, y);
          k.bezierCurveTo(x + o + w * 0.6, y + h * 0.1, x + o + w * 0.6, y + h * 0.9, x + o, y + h);
          k.bezierCurveTo(x + o - w * 0.6, y + h * 0.9, x + o - w * 0.6, y + h * 0.1, x + o, y); k.stroke();
        });
      });
    }
  }
  if (style === 'mottle') {
    // plane tree: cream, olive and grey patches where bark has flaked off
    const cols = ['#d9d2bb', '#b9b596', '#8f9070', '#c9c0a3', '#a39d86', '#e4dfcb'];
    for (let i = 0; i < 150; i++) {
      const x = r() * W, y = r() * H, s = 10 + r() * 34, col = cols[(r() * cols.length) | 0], lv = 40 + r() * 40;
      both((k, isB) => {
        k.fillStyle = isB ? grey(lv) : col;
        wrapX((o) => {
          k.beginPath();
          for (let a = 0; a < 7; a++) {
            const an = (a / 7) * 6.283, rr = s * (0.6 + r() * 0.7);
            const px = x + o + Math.cos(an) * rr * 0.7, py = y + Math.sin(an) * rr * 1.3;
            a ? k.lineTo(px, py) : k.moveTo(px, py);
          }
          k.closePath(); k.fill();
          if (!isB) { k.strokeStyle = 'rgba(70,64,44,0.35)'; k.lineWidth = 1; k.stroke(); }
        });
      });
    }
  }
  if (style === 'cherry') {
    // horizontal lenticel bands on glossy red-brown bark
    for (let i = 0; i < 90; i++) {
      const x = r() * W, y = r() * H, len = 14 + r() * 46;
      both((k, isB) => {
        k.strokeStyle = isB ? grey(88) : 'rgba(214,180,150,0.6)'; k.lineWidth = 1.5 + r() * 2.2; k.lineCap = 'round';
        wrapX((o) => { k.beginPath(); k.moveTo(x + o, y); k.lineTo(x + o + len, y + r() * 2 - 1); k.stroke(); });
      });
    }
  }
  return { map: tex(c, { repeat: true }), bump: tex(cb, { repeat: true, srgb: false }) };
}

// ---------- foliage sprites: luminance + alpha, tinted per plant ----------

function leaf(g, x, y, a, len, width, light, gloss = 0, tip = 0.55, tone = grey) {
  g.save(); g.translate(x, y); g.rotate(a);
  const w = width * 0.5;
  g.beginPath(); g.moveTo(0, 0);
  g.bezierCurveTo(len * 0.16, -w, len * tip, -w * 1.7, len, 0);
  g.bezierCurveTo(len * tip, w * 1.7, len * 0.16, w, 0, 0);
  const gr = g.createLinearGradient(0, -w, 0, w);
  gr.addColorStop(0, tone(light * 0.84));
  gr.addColorStop(0.32, tone(light + gloss));
  gr.addColorStop(0.51, tone(light));
  gr.addColorStop(1, tone(light * 0.79));
  g.fillStyle = gr; g.fill();
  if (width > 8) {
    g.strokeStyle = tone(light + gloss * 0.48); g.lineWidth = Math.max(0.7, width * 0.035);
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.52, -w * 0.08, len * 0.91, 0); g.stroke();
  }
  g.restore();
}

function broadLeaves(g, S, r, count, length, width, gloss, tones) {
  for (let i = 0; i < count; i++) {
    const [x, y] = scatter(S, r, 0.29);
    const a = Math.atan2(y - S / 2, x - S / 2) + (r() - 0.5) * 2.5;
    const l = S * length * (0.76 + r() * 0.45);
    leaf(g, x - Math.cos(a) * l * 0.48, y - Math.sin(a) * l * 0.48, a, l,
      l * width * (0.77 + r() * 0.28), 58 + r() * 30, gloss, 0.55, tones?.[i % tones.length]);
  }
}

function leafTone(red, green, blue) {
  return (light) => {
    const scale = light / 100;
    const sheen = Math.max(0, light - 85) * 0.42;
    return `rgb(${red * scale + sheen},${green * scale + sheen},${blue * scale + sheen})`;
  };
}

const photiniaTones = [
  leafTone(71, 111, 51), leafTone(145, 67, 50), leafTone(79, 113, 51), leafTone(158, 73, 52), leafTone(138, 76, 52),
];

function rachis(g, length, light, width) {
  g.strokeStyle = grey(light);
  g.lineWidth = width;
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(length * 0.52, 2, length, 0); g.stroke();
}

function pairedShoots(g, S, r, { count, length, leafLength, width, pairs, gloss, angle }) {
  for (let i = 0; i < count; i++) {
    const [x, y] = scatter(S, r, 0.31);
    const a = Math.atan2(y - S / 2, x - S / 2) + (r() - 0.5) * 3;
    const l = S * length * (0.79 + r() * 0.39);
    const light = 59 + r() * 29;
    g.save(); g.translate(x - Math.cos(a) * l * 0.5, y - Math.sin(a) * l * 0.5); g.rotate(a);
    rachis(g, l, light * 0.73, 1.4);
    for (let j = 0; j < pairs; j++) {
      // Alternate broad and edge-on pairs for the four-ranked shoots.
      const breadth = j % 2 ? 0.70 : 1;
      for (const side of [-1, 1]) {
        const ll = S * leafLength * (1.12 - 0.40 * j / pairs) * (0.81 + r() * 0.39);
        leaf(g, l * (0.16 + j / pairs * 0.84), 0, side * (angle + (r() - 0.5) * 0.29),
          ll, ll * width * breadth, light + r() * 13, gloss);
      }
    }
    g.restore();
  }
}

function nandina(g, S, r) {
  // Each spray has secondary axes and narrow leaflets with a terminal leaflet.
  g.save(); g.translate(S * 0.12, S * 0.71); g.rotate(-0.45);
  const length = S * 0.69;
  rachis(g, length, 61, 1.9);
  for (let j = 0; j < 4; j++) {
    for (const side of [-1, 1]) {
      const axis = S * (0.28 - j * 0.036) * (0.87 + r() * 0.22);
      g.save(); g.translate(length * (0.23 + j * 0.20), 0); g.rotate(side * (0.63 + r() * 0.26));
      rachis(g, axis, 67, 1.15);
      for (let k = 0; k < 3; k++) for (const d of [-1, 1]) {
        const l = S * (0.094 + r() * 0.053);
        leaf(g, axis * (0.23 + k * 0.24), 0, d * (0.52 + r() * 0.43), l, l * 0.24, 69 + r() * 25, 6);
      }
      leaf(g, axis * 0.92, 0, 0, S * 0.14, S * 0.043, 89, 5);
      g.restore();
    }
  }
  leaf(g, length * 0.87, 0, 0, S * 0.16, S * 0.045, 92, 6);
  g.restore();
}

function lobed(g, x, y, a, s, L) {
  g.save(); g.translate(x, y); g.rotate(a);
  g.beginPath();
  const lobes = 5;
  for (let i = 0; i <= lobes * 2; i++) {
    const an = -Math.PI * 0.62 + (i / (lobes * 2)) * Math.PI * 1.24 * 2 * 0.5 * 2 - 0;
    const ang = (i / (lobes * 2)) * Math.PI * 1.5 - Math.PI * 0.75;
    const rr = i % 2 === 0 ? s * 0.42 : s * (i === lobes ? 1 : 0.82);
    const px = Math.cos(ang) * rr + s * 0.1, py = Math.sin(ang) * rr;
    i ? g.lineTo(px, py) : g.moveTo(px, py);
    void an;
  }
  g.lineTo(-s * 0.25, 0); g.closePath();
  g.fillStyle = grey(L); g.fill();
  g.strokeStyle = grey(Math.min(100, L * 1.15)); g.lineWidth = 1;
  for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(-s * 0.2, 0); g.lineTo(Math.cos(i * 0.55) * s * 0.8, Math.sin(i * 0.55) * s * 0.8); g.stroke(); }
  g.restore();
}

function flower(g, x, y, s, L, r) {
  const a0 = r() * 6.283;
  for (let p = 0; p < 5; p++) {
    const a = a0 + (p / 5) * 6.283;
    g.fillStyle = grey(L * (0.86 + r() * 0.14));
    g.beginPath(); g.ellipse(x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55, s * 0.55, s * 0.4, a, 0, 7); g.fill();
  }
  g.fillStyle = grey(L * 0.6); g.beginPath(); g.arc(x, y, s * 0.22, 0, 7); g.fill();
}

// Whorled pittosporum leaves widen towards their blunt tips.
function obov(g, x, y, a, len, width, light) {
  g.save(); g.translate(x, y); g.rotate(a);
  const w = width * 0.5;
  g.beginPath(); g.moveTo(0, 0);
  g.bezierCurveTo(len * 0.34, -w * 0.42, len * 0.67, -w * 1.55, len * 0.91, -w * 0.64);
  g.quadraticCurveTo(len * 1.05, 0, len * 0.91, w * 0.64);
  g.bezierCurveTo(len * 0.67, w * 1.55, len * 0.34, w * 0.42, 0, 0);
  const sheen = g.createLinearGradient(0, -w, 0, w);
  sheen.addColorStop(0, grey(light * 0.82)); sheen.addColorStop(0.43, grey(light + 12));
  sheen.addColorStop(1, grey(light * 0.81));
  g.fillStyle = sheen; g.fill();
  g.strokeStyle = grey(light + 8); g.lineWidth = 0.9;
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.5, w * 0.12, len * 0.94, 0); g.stroke();
  g.restore();
}
// kidney / heart leaf of the Judas tree
function heartLeaf(g, x, y, a, s, L) {
  g.save(); g.translate(x, y); g.rotate(a);
  g.beginPath(); g.moveTo(0, 0);
  g.bezierCurveTo(-s * 0.28, -s * 0.8, s * 0.9, -s * 0.78, s * 0.96, 0);
  g.bezierCurveTo(s * 0.9, s * 0.78, -s * 0.28, s * 0.8, 0, 0);
  g.fillStyle = grey(L); g.fill();
  g.strokeStyle = grey(Math.min(100, L * 1.15)); g.lineWidth = 1;
  for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(i * 0.5) * s * 0.85, Math.sin(i * 0.5) * s * 0.6); g.stroke(); }
  g.restore();
}
const scatter = (S, r, k) => { const rad = S * k * Math.sqrt(r()), th = r() * 6.283; return [S / 2 + Math.cos(th) * rad, S / 2 + Math.sin(th) * rad]; };

const painters = {
  heart: (g, S, r) => { for (let i = 0; i < 24; i++) { const [x, y] = scatter(S, r, 0.32); heartLeaf(g, x, y, r() * 6.283, S * 0.17 * (0.8 + r() * 0.4), 46 + (i / 24) * 40 + r() * 12); } },
  citrus: (g, S, r) => broadLeaves(g, S, r, 9, 0.47, 0.47, 21),
  ficus: (g, S, r) => broadLeaves(g, S, r, 15, 0.33, 0.50, 19),
  photinia: (g, S, r) => broadLeaves(g, S, r, 12, 0.47, 0.37, 24),
  photiniaFlush: (g, S, r) => broadLeaves(g, S, r, 11, 0.47, 0.37, 24, photiniaTones),
  hebe: (g, S, r) => {
    for (let i = 0; i < 10; i++) {
      const [x, y] = scatter(S, r, 0.34), a = r() * 6.283, light = 55 + r() * 29;
      // Look into the four ranks of a shoot, with each younger pair crossing the last.
      for (let pair = 0; pair < 3; pair++) {
        const len = S * (0.167 - pair * 0.038) * (0.83 + r() * 0.32);
        for (const turn of [0, Math.PI]) {
          leaf(g, x, y, a + turn + pair * Math.PI / 2, len, len * 0.53, light + pair * 5, 13);
        }
      }
    }
  },
  myrtleLeaf: (g, S, r) => {
    for (const [y, length, angle] of [[0.83, 0.63, 0.77], [0.53, 0.51, 0.99], [0.27, 0.24, 0.48]]) {
      for (const side of [-1, 1]) {
        const len = length * S * (0.92 + r() * 0.12);
        leaf(g, S * 0.5, y * S, -Math.PI / 2 + side * angle,
          len, len * (0.31 + r() * 0.08), 64 + r() * 32, 24, 0.47);
      }
    }
  },
  salviaLeaf: (g, S, r) => {
    for (const side of [-1, 1]) {
      const len = (0.56 + r() * 0.13) * S;
      leaf(g, S * 0.5, S * 0.67, -Math.PI / 2 + side * (0.68 + r() * 0.08),
        len, len * (0.60 + r() * 0.06), 79 + r() * 12, 4, 0.72);
    }
  },
  salviaShoot: (g, S, r) => {
    g.save();
    // Work at the shoot card's aspect ratio so the small oval leaves keep their proportions.
    g.scale(S / 39, S / 88);
    g.strokeStyle = grey(60);
    g.lineWidth = 0.85;
    g.beginPath(); g.moveTo(19.5, 88); g.quadraticCurveTo(17.5, 42, 20.5, 1); g.stroke();
    for (let pair = 0; pair < 3; pair++) {
      const y = 74 - pair * 24 + (r() - 0.5) * 5;
      for (const side of [-1, 1]) {
        const len = (24 - pair * 1.05) * (0.93 + r() * 0.13);
        leaf(g, 19, y, -Math.PI / 2 + side * (0.67 + r() * 0.29), len,
          len * (0.56 + r() * 0.09), 76 + r() * 17, 4, 0.72);
      }
    }
    g.restore();
  },
  erigeron: (g, S, r) => pairedShoots(g, S, r, { count: 7, length: 0.57, leafLength: 0.133, width: 0.29, pairs: 4, gloss: 1, angle: 0.82 }),
  linear: (g, S, r) => pairedShoots(g, S, r, { count: 14, length: 0.53, leafLength: 0.26, width: 0.105, pairs: 5, gloss: 0, angle: 0.56 }),
  // Lentisk's even-pinnate leaves have a bare rachis tip.
  pinnate: (g, S, r) => {
    for (let i = 0; i < 7; i++) {
      const [x, y] = scatter(S, r, 0.28), a = r() * 6.283;
      const length = S * (0.33 + r() * 0.12), light = 57 + r() * 28;
      const pairs = 3 + (r() > 0.55 ? 1 : 0);
      g.save(); g.translate(x - Math.cos(a) * length * 0.54, y - Math.sin(a) * length * 0.54); g.rotate(a);
      rachis(g, length, light * 0.83, 1.7);
      for (let j = 0; j < pairs; j++) for (const side of [-1, 1]) {
        const len = S * (0.17 + r() * 0.06);
        obov(g, length * (0.16 + 0.77 * j / (pairs - 1)), 0, side * (0.59 + r() * 0.22),
          len, len * 0.48, light + r() * 13);
      }
      g.restore();
    }
  },
  nandina,
  whorl: (g, S, r) => {
    for (const [ox, oy] of [[0.34, 0.35], [0.66, 0.66], [0.54, 0.37]]) {
      const a0 = r() * Math.PI * 2, count = r() < 0.5 ? 5 : 6;
      for (let k = 0; k < count; k++) {
        const a = a0 + k * Math.PI * 2 / count + (r() - 0.5) * 0.33;
        obov(g, (ox + (r() - 0.5) * 0.03) * S, (oy + (r() - 0.5) * 0.03) * S, a,
          S * (0.25 + r() * 0.15), S * (0.11 + r() * 0.063), 63 + r() * 32);
      }
    }
  },
  // centaurea: felted leaf cut into rounded lobes
  pinnatifid: (g, S, r) => {
    for (let i = 0; i < 16; i++) {
      const [x, y] = scatter(S, r, 0.24), a = r() * 6.283, L = S * (0.3 + r() * 0.08), lum = 52 + (i / 16) * 40 + r() * 8;
      g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = grey(lum);
      g.fillRect(0, -1.6, L * 0.9, 3.2);
      for (let p = 1; p <= 4; p++) for (const sgn of [-1, 1]) { g.beginPath(); g.ellipse(L * p * 0.19, sgn * L * 0.1, L * 0.075, L * 0.12, sgn * 0.5, 0, 7); g.fill(); }
      g.beginPath(); g.ellipse(L * 0.92, 0, L * 0.14, L * 0.1, 0, 0, 7); g.fill();
      g.restore();
    }
  },
  // rock samphire: fleshy forked segments
  fleshy: (g, S, r) => {
    g.lineCap = 'round';
    for (let i = 0; i < 46; i++) {
      const [x, y] = scatter(S, r, 0.32), a = r() * 6.283, l = S * (0.07 + r() * 0.04);
      g.strokeStyle = grey(46 + (i / 46) * 40 + r() * 14); g.lineWidth = 4.2;
      const bx = x + Math.cos(a) * l, by = y + Math.sin(a) * l;
      g.beginPath(); g.moveTo(x, y); g.lineTo(bx, by); g.stroke();
      for (const d of [-0.55, 0, 0.55]) { g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + Math.cos(a + d) * l * 0.9, by + Math.sin(a + d) * l * 0.9); g.stroke(); }
    }
  },
  // eryngium: branched stems, many small heads each with a ruff of spiny bracts
  thistle: (g, S, r) => {
    for (let s = 0; s < 2; s++) {
      const x0 = S * (0.36 + s * 0.28), topY = S * (0.3 + r() * 0.08);
      g.strokeStyle = grey(62); g.lineWidth = 2.2; g.beginPath(); g.moveTo(x0, S); g.lineTo(x0 + (r() - 0.5) * 8, topY); g.stroke();
      for (let h = 0; h < 6; h++) {
        const by = topY + r() * S * 0.22, hx = x0 + (r() - 0.5) * S * 0.36, hy = by - S * (0.1 + r() * 0.16);
        g.strokeStyle = grey(62); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0, by); g.quadraticCurveTo((x0 + hx) / 2, by, hx, hy); g.stroke();
        g.strokeStyle = grey(84); g.lineWidth = 1.2;
        for (let b = 0; b < 9; b++) { const a = (b / 9) * 6.283; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + Math.cos(a) * S * 0.042, hy + Math.sin(a) * S * 0.042); g.stroke(); }
        g.fillStyle = grey(96); g.beginPath(); g.ellipse(hx, hy, S * 0.02, S * 0.025, 0, 0, 7); g.fill();
      }
    }
  },
  // round-headed leek: small egg-shaped heads on thin stems
  drum: (g, S, r) => {
    for (let s = 0; s < 4; s++) {
      const x0 = S * (0.2 + s * 0.2), lean = (r() - 0.5) * S * 0.14, top = S * (0.08 + r() * 0.2);
      g.strokeStyle = grey(52); g.lineWidth = 1.8; g.beginPath(); g.moveTo(x0, S); g.quadraticCurveTo(x0, S * 0.5, x0 + lean, top); g.stroke();
      const gr = g.createLinearGradient(0, top - S * 0.055, 0, top + S * 0.055); gr.addColorStop(0, grey(100)); gr.addColorStop(1, grey(70));
      g.fillStyle = gr; g.beginPath(); g.ellipse(x0 + lean, top, S * 0.036, S * 0.052, 0, 0, 7); g.fill();
    }
  },
  // euphorbia: one big rounded head of small cup flowers on a leafy upright stem
  cyme: (g, S, r) => {
    const x0 = S / 2;
    g.strokeStyle = grey(50); g.lineWidth = 5; g.beginPath(); g.moveTo(x0, S); g.lineTo(x0 + (r() - 0.5) * 10, S * 0.42); g.stroke();
    for (let i = 0; i < 26; i++) { const y = S * (0.48 + r() * 0.5), side = r() < 0.5 ? 1 : -1; leaf(g, x0, y, (side > 0 ? 0 : Math.PI) - side * (0.25 + r() * 0.5), S * 0.2, S * 0.022, 40 + r() * 14); }
    g.fillStyle = grey(70); g.beginPath(); g.ellipse(x0, S * 0.25, S * 0.17, S * 0.2, 0, 0, 7); g.fill();
    for (let i = 0; i < 240; i++) {
      const a = r() * 6.283, rad = Math.sqrt(r());
      const px = x0 + Math.cos(a) * rad * S * 0.19, py = S * 0.25 + Math.sin(a) * rad * S * 0.22;
      g.fillStyle = grey(72 + r() * 28); g.beginPath(); g.arc(px, py, S * 0.022, 0, 7); g.fill();
      g.fillStyle = grey(62); g.beginPath(); g.arc(px, py, S * 0.005, 0, 7); g.fill();
    }
  },
  // rock rose and sun rose: five broad crinkled petals around a yellow boss of stamens (own colours in the centre)
  rock: (g, S, r) => {
    for (let i = 0; i < 9; i++) {
      const [x, y] = scatter(S, r, 0.34), s = S * (0.075 + r() * 0.025), a0 = r() * 6.283;
      for (let p = 0; p < 5; p++) {
        const a = a0 + (p / 5) * 6.283;
        g.fillStyle = grey(86 + r() * 14); g.beginPath();
        for (let q = 0; q <= 10; q++) { const b = a - 0.72 + (q / 10) * 1.44, rad = s * (0.92 + 0.1 * Math.sin(q * 2.3 + p) + r() * 0.06); g.lineTo(x + Math.cos(b) * rad, y + Math.sin(b) * rad); }
        g.lineTo(x, y); g.closePath(); g.fill();
      }
      g.fillStyle = '#f2c21c'; g.beginPath(); g.arc(x, y, s * 0.3, 0, 7); g.fill();
      g.fillStyle = '#d99a10'; for (let q = 0; q < 9; q++) { const b = r() * 6.283; g.beginPath(); g.arc(x + Math.cos(b) * s * 0.2, y + Math.sin(b) * s * 0.2, s * 0.05, 0, 7); g.fill(); }
    }
  },
  // very small flowers scattered over the shoots (germander, westringia, sea heath, abelia)
  tiny: (g, S, r) => {
    for (let i = 0; i < 42; i++) {
      const [x, y] = scatter(S, r, 0.4), s = S * (0.016 + r() * 0.012), a0 = r() * 6.283;
      g.fillStyle = grey(82 + r() * 18);
      for (let p = 0; p < 4; p++) { const a = a0 + (p / 4) * 6.283; g.beginPath(); g.ellipse(x + Math.cos(a) * s * 0.7, y + Math.sin(a) * s * 0.7, s * 0.75, s * 0.45, a, 0, 7); g.fill(); }
    }
  },
  // flat heads made of many specks (yarrow, rock samphire, golden germander)
  umbel: (g, S, r) => {
    for (let i = 0; i < 6; i++) {
      const [x, y] = scatter(S, r, 0.3), R = S * (0.085 + r() * 0.035);
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * 6.283 + r(), d = k ? R * (0.45 + r() * 0.5) : 0, cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d;
        for (let q = 0; q < 7; q++) { const b = r() * 6.283, e = r() * R * 0.26; g.fillStyle = grey(78 + r() * 22); g.beginPath(); g.arc(cx + Math.cos(b) * e, cy + Math.sin(b) * e, S * 0.011, 0, 7); g.fill(); }
      }
    }
  },
  // short bunches of pea flowers (tree medick)
  pea: (g, S, r) => {
    for (let i = 0; i < 8; i++) {
      const [x, y] = scatter(S, r, 0.33);
      for (let k = 0; k < 7; k++) {
        const a = r() * 6.283, d = r() * S * 0.05, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, s = S * (0.024 + r() * 0.01);
        g.fillStyle = grey(84 + r() * 16); g.beginPath(); g.ellipse(px, py, s, s * 0.62, a, 0, 7); g.fill();
        g.fillStyle = grey(66); g.beginPath(); g.ellipse(px + Math.cos(a) * s * 0.3, py + Math.sin(a) * s * 0.3, s * 0.5, s * 0.28, a, 0, 7); g.fill();
      }
    }
  },
  // caper flower: four white petals and a brush of long violet stamens (own colours)
  caper: (g, S, r) => {
    for (let i = 0; i < 5; i++) {
      const [x, y] = scatter(S, r, 0.3), s = S * (0.1 + r() * 0.02), a0 = r() * 6.283;
      for (let p = 0; p < 4; p++) { const a = a0 + (p / 4) * 6.283; g.fillStyle = p % 2 ? '#fbf8f4' : '#f1ece6'; g.beginPath(); g.ellipse(x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55, s * 0.6, s * 0.46, a, 0, 7); g.fill(); }
      g.lineWidth = 1.1; g.lineCap = 'round';
      for (let q = 0; q < 26; q++) { const b = r() * 6.283, e = s * (0.5 + r() * 0.5); g.strokeStyle = r() < 0.5 ? '#9a5fb0' : '#c59ad0'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * e, y + Math.sin(b) * e); g.stroke(); }
    }
  },
  // Jerusalem sage: upright shoot, felted leaf pairs, two or three tiers of hooded yellow flowers (own colours)
  tier: (g, S, r) => {
    for (let s = 0; s < 2; s++) {
      const x0 = S * (0.32 + s * 0.36) + (r() - 0.5) * 10, top = S * (0.1 + r() * 0.08);
      g.strokeStyle = '#8a9072'; g.lineWidth = 3.2; g.beginPath(); g.moveTo(x0, S); g.lineTo(x0, top + 8); g.stroke();
      for (let k = 0; k < 4; k++) {
        const y = S * (0.5 + k * 0.13);
        for (const sgn of [-1, 1]) { g.fillStyle = k % 2 ? '#9aa583' : '#aab592'; g.beginPath(); g.ellipse(x0 + sgn * S * 0.085, y - S * 0.02, S * 0.085, S * 0.032, sgn * -0.35, 0, 7); g.fill(); }
      }
      for (let k = 0; k < 3 - s; k++) {
        const y = top + S * 0.04 + k * S * 0.14, R = S * (0.075 - k * 0.006);
        for (const sgn of [-1, 1]) { g.fillStyle = '#a3ad8a'; g.beginPath(); g.ellipse(x0 + sgn * R * 1.5, y + R * 0.75, R * 0.9, R * 0.3, sgn * -0.3, 0, 7); g.fill(); }
        for (let q = 0; q < 16; q++) {
          const a = (q / 16) * 6.283, px = x0 + Math.cos(a) * R * 0.95, py = y + Math.sin(a) * R * 0.5;
          g.fillStyle = ['#e8c21e', '#f2d23a', '#d9ae14'][q % 3]; g.beginPath(); g.ellipse(px, py - R * 0.2, R * 0.3, R * 0.42, Math.cos(a) * 0.5, 0, 7); g.fill();
        }
        g.fillStyle = '#b7a64a'; g.beginPath(); g.ellipse(x0, y, R * 0.7, R * 0.36, 0, 0, 7); g.fill();
      }
    }
  },
  // Russian sage: thin pale stems that branch into an airy haze of small flowers
  panicle: (g, S, r) => {
    g.lineCap = 'round';
    for (let s = 0; s < 3; s++) {
      const x0 = S * (0.28 + s * 0.22), lean = (s - 1) * S * 0.09 + (r() - 0.5) * S * 0.05, top = S * (0.03 + r() * 0.08);
      const at = (t) => [x0 + lean * (1 - t), top + t * (S - top)];
      g.strokeStyle = grey(96); g.lineWidth = 1.6; g.beginPath(); g.moveTo(x0, S); g.lineTo(x0 + lean, top); g.stroke();
      for (let b = 0; b < 15; b++) {
        const t = (b / 15) * 0.62, [bx, by] = at(t), side = b % 2 ? 1 : -1, bl = S * (0.03 + t * 0.2), ex = bx + side * bl * 0.62, ey = by - bl * 0.78;
        g.strokeStyle = grey(92); g.lineWidth = 1; g.beginPath(); g.moveTo(bx, by); g.lineTo(ex, ey); g.stroke();
        for (let q = 0; q < 8; q++) { const u = r(), px = bx + (ex - bx) * u + (r() - 0.5) * 4, py = by + (ey - by) * u + (r() - 0.5) * 4; g.fillStyle = grey(58 + r() * 26); g.beginPath(); g.ellipse(px, py, 2.6, 1.9, r() * 3, 0, 7); g.fill(); }
      }
    }
  },
  lav: (g, S, r) => {
    const x = S * 0.50, y = S * 0.065;
    g.strokeStyle = '#8d996d';
    g.lineWidth = S * 0.074;
    g.beginPath(); g.moveTo(x, S); g.lineTo(x, y + S * 0.18); g.stroke();
    for (let j = 0; j < 6; j++) {
      const py = y + S * (j * 0.036 + (j > 3 ? 0.02 : 0));
      const width = S * (0.16 + Math.sin(j * 0.52) * 0.105);
      for (const side of [-1, 1]) {
        g.fillStyle = ['#716097', '#9480b7', '#af99cb'][(r() * 3) | 0];
        g.beginPath();
        g.ellipse(x + side * width * 0.62, py, width, S * 0.019, side * 0.047, 0, 7);
        g.fill();
      }
    }
  },
  hebeSpike: (g, S, r) => {
    g.strokeStyle = grey(60); g.lineWidth = 3;
    g.beginPath(); g.moveTo(S * 0.46, S); g.lineTo(S * 0.53, S * 0.18); g.stroke();
    for (let j = 0; j < 8; j++) for (const side of [-1, 1]) {
      const y = S * (0.12 + 0.079 * j), x = S * (0.53 - j * 0.006 + side * (0.035 + 0.012 * j));
      flower(g, x, y, S * (0.044 + 0.003 * j), 90 + r() * 10, r);
    }
  },
  daisy: (g, S, r) => {
    const heads = [[0.24, 0.23, 0.16], [0.70, 0.42, 0.165], [0.43, 0.68, 0.145]];
    for (const [x, y] of heads) {
      g.strokeStyle = '#798553'; g.lineWidth = 2.3;
      g.beginPath(); g.moveTo(S * 0.50, S * 0.50); g.quadraticCurveTo(S * x, S * 0.55, S * x, S * y); g.stroke();
    }
    for (const [x, y, rad] of heads) {
      const a0 = r() * Math.PI, pink = (y > 0.60 ? r() < 0.82 : r() < 0.13);
      for (let i = 0; i < 14; i++) {
        const a = a0 + i * 2 * Math.PI / 14;
        g.fillStyle = pink ? '#e5adbf' : '#fff9f0';
        g.beginPath();
        g.ellipse(S * (x + rad * 0.58 * Math.cos(a)), S * (y + rad * 0.58 * Math.sin(a)), rad * S * 0.45, rad * S * 0.12, a, 0, 7);
        g.fill();
      }
      g.fillStyle = '#e8bc42'; g.beginPath(); g.arc(x * S, y * S, S * rad * 0.23, 0, 7); g.fill();
    }
  },
  cream: (g, S, r) => {
    for (let i = 0; i < 8; i++) {
      const [x, y] = scatter(S, r, 0.31);
      flower(g, x, y, S * (0.091 + r() * 0.036), 90 + r() * 10, r);
    }
  },
  salvia: (g, S, r) => {
    const x = S * 0.49, top = S * (0.11 + r() * 0.05), lean = 0.10 * S;
    g.strokeStyle = '#7a7a4c'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(x, S); g.quadraticCurveTo(x, S * 0.52, x + lean, top); g.stroke();
    for (let j = 0; j < 3; j++) {
      const side = j % 2 ? -1 : 1;
      g.save(); g.translate(x + lean * (1 - j * 0.13), top + j * S * (0.17 + r() * 0.035)); g.scale(side, 1);
      g.fillStyle = '#894044'; g.beginPath(); g.ellipse(S * 0.025, -S * 0.004, S * 0.068, S * 0.023, -0.18, 0, 7); g.fill();
      g.fillStyle = '#c52835';
      g.beginPath(); g.moveTo(S * 0.045, -S * 0.015);
      g.bezierCurveTo(S * 0.17, -S * 0.035, S * 0.21, -S * 0.058, S * 0.29, -S * 0.07);
      g.bezierCurveTo(S * 0.32, -S * 0.11, S * 0.38, -S * 0.075, S * 0.35, -S * 0.052);
      g.quadraticCurveTo(S * 0.19, S * 0.039, S * 0.045, S * 0.012); g.fill();
      g.fillStyle = j === 1 ? '#ed4551' : '#e63241';
      g.beginPath(); g.ellipse(S * 0.33, -S * 0.006, S * 0.098, S * 0.047, 0.62, 0, 7); g.fill();
      g.restore();
    }
  },
  myrtle: (g, S, r) => {
    for (const [x, y] of [[0.36, 0.39], [0.65, 0.65]]) {
      flower(g, x * S, y * S, S * 0.149, 89, r);
      for (let j = 0; j < 37; j++) {
        const a = r() * 6.283, d = (0.045 + r() * 0.119) * S;
        g.strokeStyle = grey(93 + r() * 7); g.lineWidth = 1.65;
        g.beginPath(); g.moveTo(x * S, y * S); g.lineTo(x * S + Math.cos(a) * d, y * S + Math.sin(a) * d); g.stroke();
      }
    }
  },
  lettuce: (g, S) => {
    for (const a of [-0.55, 0, 0.55]) {
      const x = S * (0.51 + a * 0.24);
      lobed(g, x, S * 0.52, a + 4.71, S * 0.33, 83);
    }
  },
  plane: (g, S, r) => { for (let i = 0; i < 13; i++) { const rad = S * 0.3 * Math.sqrt(r()), th = r() * 6.283; lobed(g, S / 2 + Math.cos(th) * rad, S / 2 + Math.sin(th) * rad, r() * 6.283, S * 0.17 * (0.8 + r() * 0.4), 48 + (i / 13) * 38 + r() * 12); } },
  needle: (g, S, r) => {
    for (let t = 0; t < 9; t++) {
      const rad = S * 0.27 * Math.sqrt(r()), th = r() * 6.283, cx = S / 2 + Math.cos(th) * rad, cy = S / 2 + Math.sin(th) * rad;
      for (let i = 0; i < 46; i++) {
        const a = r() * 6.283, l = S * (0.1 + r() * 0.1);
        g.strokeStyle = grey(42 + (t / 9) * 36 + r() * 22); g.lineWidth = 1.5 + r() * 1.2;
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l); g.stroke();
      }
    }
  },
  scale: (g, S, r) => { // juniper-like sprays
    for (let t = 0; t < 16; t++) {
      const rad = S * 0.24 * Math.sqrt(r()), th = r() * 6.283, cx = S / 2 + Math.cos(th) * rad, cy = S / 2 + Math.sin(th) * rad, a0 = r() * 6.283;
      for (let b = -3; b <= 3; b++) {
        const a = a0 + b * 0.28, l = S * 0.2 * (1 - Math.abs(b) * 0.12);
        g.strokeStyle = grey(46 + (t / 16) * 36 + r() * 16); g.lineWidth = 4.5; g.lineCap = 'round';
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l); g.stroke();
      }
    }
  },
  blossom: (g, S, r) => { for (let i = 0; i < 46; i++) { const rad = S * 0.36 * Math.sqrt(r()), th = r() * 6.283; flower(g, S / 2 + Math.cos(th) * rad, S / 2 + Math.sin(th) * rad, S * (0.035 + r() * 0.03), 72 + r() * 28, r); } },
  dots: (g, S, r) => { for (let i = 0; i < 20; i++) { const rad = S * 0.4 * Math.sqrt(r()), th = r() * 6.283; flower(g, S / 2 + Math.cos(th) * rad, S / 2 + Math.sin(th) * rad, S * (0.03 + r() * 0.022), 80 + r() * 20, r); } },
  // bottom-anchored cards
  spike: (g, S, r) => {
    for (let s = 0; s < 3; s++) {
      const x0 = S * (0.3 + s * 0.2), lean = (s - 1) * S * 0.1 + (r() - 0.5) * S * 0.06, top = S * (0.04 + r() * 0.12);
      g.strokeStyle = grey(52); g.lineWidth = 2.4;
      g.beginPath(); g.moveTo(x0, S); g.quadraticCurveTo(x0, S * 0.5, x0 + lean, top); g.stroke();
      for (let i = 0; i < 34; i++) {
        const t = i / 34, y = top + t * S * 0.5, x = x0 + lean * (1 - t * 0.55), w = (2 + t * 6) * (0.7 + r() * 0.6);
        g.fillStyle = grey(74 + r() * 26);
        g.beginPath(); g.ellipse(x + (r() - 0.5) * w * 1.6, y, w, 3.2, 0, 0, 7); g.fill();
      }
    }
  },
  ball: (g, S, r) => {
    for (let s = 0; s < 3; s++) {
      const x0 = S * (0.28 + s * 0.22), lean = (s - 1) * S * 0.12 + (r() - 0.5) * S * 0.08, top = S * (0.12 + r() * 0.16), rad = S * (0.075 + r() * 0.03);
      g.strokeStyle = grey(50); g.lineWidth = 2.6;
      g.beginPath(); g.moveTo(x0, S); g.quadraticCurveTo(x0, S * 0.5, x0 + lean, top); g.stroke();
      const gr = g.createRadialGradient(x0 + lean - rad * 0.3, top - rad * 0.3, 1, x0 + lean, top, rad);
      gr.addColorStop(0, grey(100)); gr.addColorStop(1, grey(66));
      g.fillStyle = gr; g.beginPath(); g.arc(x0 + lean, top, rad, 0, 7); g.fill();
      for (let i = 0; i < 26; i++) { const a = r() * 6.283; g.strokeStyle = grey(88); g.lineWidth = 1.3; g.beginPath(); g.moveTo(x0 + lean, top); g.lineTo(x0 + lean + Math.cos(a) * rad * 1.22, top + Math.sin(a) * rad * 1.22); g.stroke(); }
    }
  },
  blade: (g, S, r) => {
    for (let i = 0; i < 46; i++) {
      const a = (r() - 0.5) * 1.5, l = S * (0.55 + r() * 0.42), bend = (r() - 0.3) * a * 0.9;
      const x1 = S / 2 + Math.sin(a) * l * 0.55, y1 = S - Math.cos(a) * l * 0.6;
      const x2 = S / 2 + Math.sin(a + bend) * l, y2 = S - Math.cos(a + bend) * l * 0.98;
      g.strokeStyle = grey(46 + r() * 54); g.lineWidth = 1.6 + r() * 2.4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(S / 2 + (r() - 0.5) * S * 0.08, S); g.quadraticCurveTo(x1, y1, x2, y2); g.stroke();
    }
  },
  plume: (g, S, r) => {
    for (let i = 0; i < 9; i++) {
      const a = (r() - 0.5) * 1.1, l = S * (0.7 + r() * 0.28);
      const x1 = S / 2 + Math.sin(a) * l * 0.5, y1 = S - l * 0.62;
      const x2 = S / 2 + Math.sin(a * 2.1) * l * 0.62, y2 = S - Math.cos(a) * l * 0.95;
      g.strokeStyle = grey(60); g.lineWidth = 1.4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(S / 2, S); g.quadraticCurveTo(x1, y1, x2, y2); g.stroke();
      for (let k = 0; k < 30; k++) {
        const t = 0.55 + (k / 30) * 0.45, mt = 1 - t;
        const px = mt * mt * (S / 2) + 2 * mt * t * x1 + t * t * x2, py = mt * mt * S + 2 * mt * t * y1 + t * t * y2;
        g.strokeStyle = `rgba(255,255,255,${0.35 + r() * 0.4})`; g.lineWidth = 1;
        const fa = r() * 6.283, fl = 5 + r() * 9;
        g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(fa) * fl, py + Math.sin(fa) * fl); g.stroke();
      }
    }
  },
};

export const BOTTOM = new Set(['spike', 'ball', 'blade', 'plume', 'thistle', 'drum', 'cyme', 'tier', 'panicle', 'lav', 'salvia', 'hebeSpike']);

export function sprite(key, seed) {
  const S = 256, [c, g] = canvas(S, S);
  painters[key](g, S, rng(seed));
  const t = tex(c);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

export function myrtleInterior() {
  const S = 256, [c, g] = canvas(S, S), r = rng(453);
  const background = leafTone(37, 58, 27), foliage = leafTone(62, 90, 44);
  g.fillStyle = background(84);
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 560; i++) {
    const x = r() * S, y = r() * S, a = r() * 2 * Math.PI;
    const len = 12 + r() * 12, width = len * (0.29 + r() * 0.10), light = 45 + r() * 46;
    for (const dx of x < 28 ? [0, S] : x > S - 28 ? [0, -S] : [0]) {
      for (const dy of y < 28 ? [0, S] : y > S - 28 ? [0, -S] : [0]) {
        leaf(g, x + dx, y + dy, a, len, width, light, 12, 0.48, foliage);
      }
    }
  }
  return tex(c, { repeat: true });
}

export function contactShadow() {
  const [c, g] = canvas(64, 64);
  const shade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  shade.addColorStop(0, 'rgba(255,255,255,0.60)');
  shade.addColorStop(0.36, 'rgba(255,255,255,0.43)');
  shade.addColorStop(0.76, 'rgba(255,255,255,0.13)');
  shade.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = shade;
  g.fillRect(0, 0, 64, 64);
  return tex(c);
}

export function sky() {
  const [c, g] = canvas(16, 512);
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#8fb4d6'); gr.addColorStop(0.3, '#b6cfe2'); gr.addColorStop(0.47, '#e2e8e6');
  gr.addColorStop(0.5, '#e9ebe4'); gr.addColorStop(1, '#e9ebe4');
  g.fillStyle = gr; g.fillRect(0, 0, 16, 512);
  const t = tex(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}
