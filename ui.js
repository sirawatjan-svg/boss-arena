'use strict';
// ของใช้ร่วมจอครูและมือถือ: ตัวอักษรพิกเซลแบบตัดบรรทัดได้ ข้อมูลอาชีพ และรูปตัวละคร
const CLASSES = [
  { n: 'นักเวทสายฟ้า', el: 'สายฟ้า', role: 'สายว่องไว', col: '#ffd21f', desc: 'ชุดเบา วิ่งเร็วที่สุด หลบท่ามังกรได้สบาย', skill: 'ท่าสวน: อสนีบาตทลายฟ้า', stat: [5, 3, 2, 2] },
  { n: 'นักเวทไฟ', el: 'ไฟ', role: 'สายโจมตี', col: '#ff5a26', desc: 'ฮูดมีเขา กำลูกไฟ ยิ่งทีมมีเยอะ ยิ่งตีบอสแรง', skill: 'ท่าสวน: ปักษาเพลิงพิโรธ', stat: [3, 5, 2, 2] },
  { n: 'นักรบน้ำแข็ง', el: 'น้ำแข็ง', role: 'สายป้องกัน', col: '#43d4ff', desc: 'เกราะหนา ถือหอกผลึก ชะลอมังกร ให้ทีมมีเวลาหลบเพิ่ม', skill: 'ท่าสวน: เหมันต์ผนึกมังกร', stat: [2, 3, 5, 2] },
  { n: 'นักบุญแสง', el: 'แสง', role: 'สายช่วยเพื่อน', col: '#fff0b8', desc: 'มีวงตะวัน ตอนสวนกลับจะชุบเพื่อนที่ล้มให้ลุกขึ้นได้ (อาชีพเดียวที่ชุบได้ ต้องยังยืนอยู่)', skill: 'ท่าสวน: ดาบสวรรค์พิพากษา', stat: [3, 2, 2, 5] }];
const STATN = ['เร็ว', 'โจมตี', 'ป้องกัน', 'ช่วยทีม'];
const PXW = {}, THSEG = window.Intl && Intl.Segmenter ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
const PXPAL = { gold: ['#fff6d0', '#ffd65a', '#e89a24'], white: ['#ffffff', '#f4ecff', '#cfbcee'], fire: ['#fff4b0', '#ffb030', '#f0501c'], green: ['#eafff4', '#9dffc8', '#35d089'], red: ['#ffe8e8', '#ff9a9a', '#ff4a5a'], violet: ['#ffffff', '#e8c0ff', '#a860f0'] };
function pxWord(word, pal) {
  const key = pal + '|' + word; let c = PXW[key]; if (c) return c;
  const cols = PXPAL[pal] || pal.split(','), size = 17, f = 'bold ' + size + 'px "Leelawadee UI", Tahoma, sans-serif', m = document.createElement('canvas'), q = m.getContext('2d', { willReadFrequently: true });
  q.font = f; const sp = /^\s+$/.test(word), w = Math.ceil(q.measureText(word).width) + (sp ? 0 : 4), h = Math.ceil(size * 1.75), base = Math.round(size * 1.28);
  m.width = Math.max(1, w); m.height = h; q.font = f; q.fillStyle = '#fff'; q.fillText(word, 2, base);
  const d = q.getImageData(0, 0, m.width, h).data, on = (x, y) => x >= 0 && y >= 0 && x < m.width && y < h && d[(y * m.width + x) * 4 + 3] > 105;
  c = document.createElement('canvas'); c.width = m.width; c.height = h; const r = c.getContext('2d');
  for (let y = 0; y < h; y++) for (let x = 0; x < m.width; x++) {
    let col = null; if (on(x, y)) { const v = (y - base + size * 0.95) / size; col = cols[v < 0.36 ? 0 : v < 0.72 ? 1 : 2]; } else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1) || on(x - 1, y - 1) || on(x + 1, y + 1) || on(x + 1, y - 1) || on(x - 1, y + 1)) col = '#10040c';
    if (col) { r.fillStyle = col; r.fillRect(x, y, 1, 1); } }
  return (PXW[key] = c);
}
// ใส่ข้อความพิกเซลลงในกล่อง ตัดบรรทัดตามคำไทย · ขนาดตาม font-size ของกล่อง
function PX(el, text, pal = 'gold') {
  text = String(text); const key = pal + '|' + text; if (el.dataset.k === key) return el; el.dataset.k = key; el.classList.add('px'); el.setAttribute('aria-label', text);
  let words = THSEG ? [...THSEG.segment(text)].map((s) => s.segment) : text.split(/(\s+)/);
  const out = []; for (const w of words) { if (out.length && /^[?!.,:;)ๆฯ%…”"’]+$/.test(w)) out[out.length - 1] += w; else if (w) out.push(w); }
  el.replaceChildren(...out.map((w) => { const src = pxWord(w, pal), c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); return c; })); return el;
}
function h(tag, props, ...kids) { const e = document.createElement(tag); for (const [k, v] of Object.entries(props || {})) { if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k.startsWith('on')) e[k] = v; else e.setAttribute(k, v); } e.append(...kids.flat().filter((x) => x !== null && x !== undefined && x !== false)); return e; }
const T = (text, pal, style, cls) => PX(h('div', { style: style || '', class: cls || '' }), text, pal);
let MAGEIMG = null;
function mageImages() { return MAGEIMG || (MAGEIMG = Promise.all([0, 1, 2, 3].map(async (e) => createImageBitmap(await (await fetch('img/mage' + e + '.webp')).blob())))); }
// รูปตัวละครขยับได้ (เฟรมเดินหันหน้า) บนฐานวงเวทสีธาตุ
function mageCard(e, walking = true) {
  const c = document.createElement('canvas'); c.width = 132; c.height = 156; c.dataset.mage = e; const q = c.getContext('2d'); c.style.cssText = 'width:100%;height:auto;image-rendering:pixelated';
  mageImages().then((imgs) => { const draw = (now) => { if (!c.isConnected && c.dataset.seen) return; if (c.isConnected) c.dataset.seen = 1; const t = now / 1000, col = CLASSES[e].col; q.clearRect(0, 0, 132, 156);
      const gr = q.createRadialGradient(66, 128, 2, 66, 128, 62); gr.addColorStop(0, col + 'aa'); gr.addColorStop(1, col + '00'); q.fillStyle = gr; q.fillRect(0, 60, 132, 96);
      q.strokeStyle = col; q.lineWidth = 2; q.beginPath(); q.ellipse(66, 134, 48, 14, 0, 0, 7); q.stroke(); for (let i = 0; i < 8; i++) { const a = t * 0.8 + i * 0.785; q.fillStyle = col; q.fillRect(66 + Math.cos(a) * 48 - 2, 134 + Math.sin(a) * 14 - 2, 4, 4); }
      const f = walking ? 1 + (Math.floor(t * 8) % 6) : 0; q.imageSmoothingEnabled = false; q.drawImage(imgs[e], f * 108, 0, 108, 140, 12, 2, 108, 140);
      for (let i = 0; i < 10; i++) { const k = (t * 0.5 + i / 10) % 1; q.globalAlpha = 1 - k; q.fillStyle = col; q.fillRect(20 + ((i * 37) % 92), 140 - k * 110, 3, 3); } q.globalAlpha = 1;
      setTimeout(() => requestAnimationFrame(draw), 60); }; requestAnimationFrame(draw); });
  return c;
}
