'use strict';
// โหลดภาพที่อบไว้แล้ว (ต้นฉบับโค้ดวาดอยู่ที่ art.js · อบใหม่ด้วย gen.html + tools/save-server.js)
const W = 640, H = 360, HD = 2;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const hash = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
const DRG = [{ n: 'สายฟ้า', glow: '#ffc91f', hot: '#fff6b0' }, { n: 'ไฟ', glow: '#ff5418', hot: '#ffd898' }, { n: 'น้ำแข็ง', glow: '#38ccff', hot: '#e4fcff' }, { n: 'ดารา', glow: '#c8ccff', hot: '#ffffff' }, { n: 'มืด', glow: '#b030ff', hot: '#f0c0ff' }];
const ELEM = [{ n: 'สายฟ้า', m: '#ffd21f', l: '#fff7a8' }, { n: 'ไฟ', m: '#ff5a26', l: '#ffc46b' }, { n: 'น้ำแข็ง', m: '#43d4ff', l: '#d8f8ff' }, { n: 'แสง', m: '#fff0b8', l: '#ffffff' }];
const NECKPT = [74, 128], HINGE = [118, 138], SHOULDER = [604, 290], ORB = [[0, -16], [0, -13], [0, -18], [0, -16]], STAFFX = { down: 84, up: 20, side: 80 }, STAFFY = 122;
const FLOOR = { cx: 320, cy: 268, rx: 306, ry: 75 }, ZONE = { rx: 64, ry: 27 };
const PXC = {};
function pixText(el, text, o = {}) {
  const { size = 17, k = 1, colors = ['#fff6d0', '#ffd65a', '#e89a24'], line = '#10040c', drop = '#5a1408' } = o, unit = Math.max(1, Math.round(innerHeight / 480 * k)), key = [text, size, colors, unit].join('|');
  if (el.dataset.px === key) return; el.dataset.px = key;
  let c = PXC[key]; if (!c) {
    const f = 'bold ' + size + 'px "Leelawadee UI", Tahoma, sans-serif', t = canvas(8, 8).getContext('2d'); t.font = f; const w = Math.ceil(t.measureText(text).width) + 6, hh = Math.ceil(size * 1.75) + 4, base = Math.round(size * 1.28) + 2, m = canvas(w, hh), q = m.getContext('2d', { willReadFrequently: true }); q.font = f; q.fillStyle = '#fff'; q.fillText(text, 3, base);
    const d = q.getImageData(0, 0, w, hh).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < hh && d[(y * w + x) * 4 + 3] > 105; c = canvas(w, hh); const r = c.getContext('2d', { willReadFrequently: true }), im = r.createImageData(w, hh), rgb = {}; const hex = (h) => rgb[h] || (rgb[h] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) { let col = null; if (on(x, y)) { const v = (y - base + size * 0.95) / size; col = colors[v < 0.36 ? 0 : v < 0.72 ? 1 : 2]; } else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1) || on(x - 1, y - 1) || on(x + 1, y - 1) || on(x - 1, y + 1) || on(x + 1, y + 1)) col = line; else if (on(x, y - 2) || on(x - 1, y - 2) || on(x + 1, y - 2)) col = drop; if (col) { const p = hex(col), i = (y * w + x) * 4; im.data[i] = p[0]; im.data[i + 1] = p[1]; im.data[i + 2] = p[2]; im.data[i + 3] = 255; } } r.putImageData(im, 0, 0);
    PXC[key] = c;
  }
  const v = canvas(c.width, c.height); v.getContext('2d').drawImage(c, 0, 0); v.style.cssText = 'width:' + c.width * unit + 'px;height:' + c.height * unit + 'px;image-rendering:pixelated;display:inline-block;vertical-align:middle;max-width:96vw;object-fit:contain'; el.replaceChildren(v); el.setAttribute('aria-label', text);
}
const ART = { stars: Array.from({ length: 150 }, (_, i) => ({ x: hash(i, 1) * W, y: hash(i, 2) * 140, p: hash(i, 3) * 6, s: hash(i, 4) > 0.85 ? 1 : 0.5 })) };
const flip = (s) => { const c = canvas(s.width, s.height), q = c.getContext('2d'); q.translate(s.width, 0); q.scale(-1, 1); q.drawImage(s, 0, 0); return c; };
// หมุนหัวมุมหน้าให้เฉียง: จมูกยื่นออกมาหากล้องจึงเลื่อนไปทางที่หันมากกว่ากะโหลก
function yaw(x, y, back) { const dx = x - 220, t = clamp((y - 150) / 120), sn = t * t * (3 - 2 * t), z = back ? back(x, y) : 60 * Math.sqrt(Math.max(0, 1 - (dx / 88) ** 2)) + 92 * sn * Math.max(0, 1 - (dx / 84) ** 4); return [220 + dx * (dx > 0 ? 0.9 : 0.95) + z * 0.17, y + (z - 60) * 0.1]; }
// รูปหน้าต่างกันตามธาตุ: [ความกว้าง, ความยาวจมูก] สายฟ้าเพรียวแหลม · ไฟกว้างบึกบึน · น้ำแข็งเรียบคม · ดาราสง่า
const QSH = [[0.92, 1.04], [1.14, 0.93], [0.98, 1], [0.92, 1.02]];
const yk = (k, x, y, back) => { const p = yaw(220 + (x - 220) * QSH[k][0], y > 190 ? 190 + (y - 190) * QSH[k][1] : y, back); p[0] += 30; p[1] += 50; return p; };   // เผื่อขอบภาพ 500x520
const loadArt = async () => {
  const L = async (n) => { const r = await fetch('img/' + n + '.webp'); if (!r.ok) throw new Error(n); return createImageBitmap(await r.blob()); };
  const FB = (x) => createImageBitmap(flip(x));
  const one = ['sky', 'peaks', 'floor', 'pillar', 'zone', 'body', 'legs', 'grip'].map(async (n) => { ART[n] = await L(n); });
  ART.extra = Promise.all(['tailtip', 'crag', 'tuck', 'vortex', 'runes'].map(async (x) => { ART[x] = await L(x);  }));
  ART.quart = []; ART.heads = []; ART.seg = []; ART.mage = []; ART.front = {};
  await Promise.all([...one,
    L('wing').then(async (c) => { ART.wingL = c; ART.wingR = await FB(c); }), L('grip').then(async (c) => { ART.gripR = await FB(c); }),
    L('front-up').then((c) => { ART.front.up = c; }), L('front-jaw').then((c) => { ART.front.jaw = c; }),
    ...[0, 1, 2, 3, 4].map(async (k) => { ART.heads[k] = { up: await L('head' + k + '-up'), jaw: await L('head' + k + '-jaw') }; }),
    ...[0, 1, 2, 3].map(async (k) => { const [up, jaw] = await Promise.all([L('quart' + k + '-up'), L('quart' + k + '-jaw')]); ART.quart[k] = { up, jaw }; }),
    ART.extra, ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(async (k) => { ART.seg[k] = [await L('seg' + k + '-0'), await L('seg' + k + '-1')]; }),
    ...[0, 1, 2, 3].map(async (e) => { const c = await L('mage' + e), s = {}; for (const [r, d] of ['down', 'up', 'side'].entries()) s[d] = await Promise.all(Array.from({ length: 7 }, (_, k) => createImageBitmap(c, k * 108, r * 140, 108, 140))); s.left = await Promise.all(s.side.map(FB)); ART.mage[e] = s; }),
  ]);
};
