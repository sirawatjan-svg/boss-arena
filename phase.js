'use strict';
// มังกร 3 เฟส: ท่าทาง/ฉากหลังเปลี่ยนตามเฟส และฉากแปลงร่างตอนข้ามเฟส
const PHASE = [null,
  { name: 'มังกรตื่นจากนิทรา', speed: 1, sway: 1, zoom: 1, skills: ['bolt', 'fire'] },
  { name: 'มังกรพิโรธ', speed: 1.45, sway: 1.55, zoom: 1.02, skills: ['bolt', 'fire', 'ice', 'star'], tint: '150,20,0', glow: '#ff3a10', flame: true },
  { name: 'ราชันย์คลั่งไร้ขอบเขต', speed: 2, sway: 2.1, zoom: 1.04, skills: ['bolt', 'fire', 'ice', 'star', 'void'], tint: '40,0,90', glow: '#b030ff', flame: true }];
const phaseOf = (hp) => (hp > 67 ? 1 : hp > 34 ? 2 : 3);
const PT = { fall: 0, gather: 1.6, burst: 4.0, title: 4.5, end: 7.6 };
const PH = { to: 1, fired: {}, bits: [] };
function startPhase(n) {
  if (S.mode === 'warn' || S.mode === 'strike' || S.cine < CINE || S.full) return;
  PH.to = n; PH.fired = {}; PH.bits = []; S.safes = []; S.hz = []; setMode('phase'); S.msg = ''; S.hurt = 1; sfx('tail', { g: 0.9 }); voice('growl', { g: 0.9, rate: 0.7, stop: 2 }); if (!mute) SND.duck(0.35, 4);
}
// ปุ่มดูเฟสถัดไป (ไว้ลอง): 1 → 2 → 3 → กลับ 1
function nextPhase() {
  if (finale() || S.mode === 'warn' || S.mode === 'strike' || S.mode === 'counter' || S.mode === 'phase' || S.cine < CINE || S.full) return;
  if (S.phase >= 3) { S.phase = 1; S.boss = 100; S.pick = 0; setMode('idle'); return; }
  const n = S.phase + 1; S.boss = n === 2 ? 67 : 34; startPhase(n);
}
function phaseUpdate(dt) {
  const T = S.mt, once = (id, at, fn) => { if (T >= at && !PH.fired[id]) { PH.fired[id] = 1; fn(); } };
  for (const b of PH.bits) { b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; } PH.bits = PH.bits.filter((b) => b.life > 0);
  if (T < PT.gather) S.hurt = Math.max(S.hurt, 0.8 - T * 0.3);
  once('g', PT.gather, () => { sfx('charge', { g: 1, rate: 0.7 }); sfx('void', { g: 0.6, rate: 1.2 }); });
  if (T >= PT.gather && T < PT.burst) { const k = (T - PT.gather) / (PT.burst - PT.gather); S.shake = Math.max(S.shake, 0.12 + 0.5 * k); }
  once('b', PT.burst, () => { S.phase = PH.to; S.pick = 0; S.flash = 1; S.shake = 1.8; S.roar = 2.6; voice('roar_big', { g: 1, duck: 0.35, rate: PH.to === 3 ? 0.9 : 1, stop: 3.4 }); sfx('boom', { g: 1, rate: 0.8 }); sfx('erupt', { g: 0.8 }); thunder(1);
    for (let i = 0; i < 110; i++) { const a = rand(0, 6.283), v = rand(90, 420); PH.bits.push({ x: 320, y: 190, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, life: rand(0.5, 1.3), s: rand(1.5, 4), c: i % 3 ? PHASE[PH.to].glow : '#ffffff' }); } });
  once('t', PT.title, () => { pixText($('t1'), 'เฟส ' + PH.to, { size: 16, colors: FIRE }); pixText($('t2'), PHASE[PH.to].name, { size: 24, k: 2 }); $('title').classList.add('show'); S.msg = `เวลาหลบเหลือ ${S.lock || WARN[PH.to - 1]} วินาที`; sfx('flyby', { g: 0.4 }); });
  if (T >= PT.end) { $('title').classList.remove('show'); setMode('idle'); PH.bits = []; S.msg = ''; }
}
// ท่าทางหัวระหว่างแปลงร่าง: ทรุด → ขดเข้ารวมพลัง → สะบัดกางออกคำราม
function phasePose(k, s, q) {
  if (S.mode !== 'phase') return q; const T = S.mt;
  if (T < PT.gather) { const d = ease(T / 0.6); q.y += 56 * d; q.x += s * 12 * d; q.tilt += 0.34 * d; q.open = 0.3; }
  else if (T < PT.burst) { const c = ease((T - PT.gather) / 1.6), tr = c * c; q.x = lerp(q.x + s * 12, 320 + (q.x - 320) * 0.56, c) + Math.sin(S.t * 47 + k) * 3 * tr; q.y = lerp(q.y + 56, q.y + 26, c) + Math.cos(S.t * 53 + k) * 3 * tr; q.tilt = lerp(0.34, 0.22, c); q.open = 0.04; }
  else if (T < PT.end - 0.8) { const o = ease((T - PT.burst) / 0.18); q.x += s * 26 * o + Math.sin(S.t * 33 + k) * 2; q.y -= 24 * o; q.tilt = -0.34 + Math.sin(S.t * 29 + k) * 0.02; q.open = 0.72; }
  return q;
}
// ฉากหลังตามเฟส (วาดก่อนตัวมังกร)
let AURA = null;
function phaseBack() {
  if (S.cine < CINE || S.full) return; const P = PHASE[S.phase], t = S.t, charging = S.mode === 'phase' && S.mt >= PT.gather && S.mt < PT.burst;
  if (charging) { const k = (S.mt - PT.gather) / (PT.burst - PT.gather); g.fillStyle = `rgba(0,0,10,${0.62 * k})`; g.fillRect(-10, -10, W + 20, H + 20); }
  if (!P.tint) return;
  g.fillStyle = `rgba(${P.tint},0.34)`; g.fillRect(-10, -10, W + 20, H + 20);
  if (S.phase === 3) { const cl = cloudSprite(); g.globalAlpha = 0.85; for (let i = 0; i < 9; i++) { const x = ((i * 151 + t * (16 + i * 7) * (i % 2 ? 1 : -1)) % 900 + 900) % 900 - 220; g.drawImage(cl, x, -30 + (i % 4) * 16, 280, 104); } g.globalAlpha = 1;
    if ((t * 1.7 | 0) % 3 === 0 && (t * 1.7) % 1 < 0.22) { const n = t * 1.7 | 0, x = 40 + hash(n, 3) * 560, z = zig(x, 0, x + (hash(n, 5) - 0.5) * 130, 190, 11, 22); poly(z, 5, 'rgba(180,90,255,0.45)'); poly(z, 1.6, '#f4e4ff'); g.fillStyle = 'rgba(150,80,255,0.14)'; g.fillRect(-10, -10, W + 20, H + 20); }
    holySprites(); g.save(); g.translate(320, 132); g.rotate(-t * 0.35); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.34; if (!AURA) { AURA = canvas(480, 480); const q = AURA.getContext('2d'); q.drawImage(HALOC, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#b040ff'; q.fillRect(0, 0, 480, 480); } g.drawImage(AURA, -250, -250, 500, 500); g.restore(); }
  // เปลวออร่าพุ่งรอบตัวมังกร และเสาลาวาปะทุหลังภูเขา
  const F = bakeFx(); g.globalAlpha = 0.8; for (let i = 0; i < 17; i++) { const u = (i - 8) / 8, x = 320 + u * 318, h = (150 - Math.abs(u) * 50) * (0.8 + 0.25 * Math.sin(t * 3.1 + i * 2.3)) * (S.phase === 3 ? 1.25 : 1); if (S.phase === 2) g.drawImage(F.flame[((t * 11 | 0) + i * 3) % 8], x - 34, 232 - h, 68, h); else g.drawImage(F.tendril[((t * 11 | 0) + i * 3) % 8], x - 34, 236 - h * 1.15, 68, h * 1.15); } g.globalAlpha = 1;
  glow(320, 150, 300, P.glow, 0.3 + 0.1 * Math.sin(t * 2.4));
  for (let i = 0; i < 44; i++) { const x = (i * 79 + Math.sin(t + i) * 30) % W, y = 300 - ((t * (40 + i % 6 * 22) + i * 53) % 320); g.fillStyle = i % 3 ? P.glow : '#ffffff'; g.globalAlpha = 0.8; g.fillRect(x, y, 1.6, 4 + i % 3 * 2); } g.globalAlpha = 1;
}
// รอยแตกเรืองบนลานตามเฟส
const CRACK = {};
function phaseFloor() {
  if (S.phase < 2) return; const col = PHASE[S.phase].glow;
  if (!CRACK[S.phase]) { const c = CRACK[S.phase] = canvas(W * 2, H * 2), q = c.getContext('2d'); q.scale(2, 2); q.lineCap = 'round';
    for (let i = 0; i < (S.phase === 3 ? 13 : 8); i++) { let a = i * 2.4 + 0.3, x = FLOOR.cx, y = FLOOR.cy; const pts = [[x, y]]; for (let j = 1; j <= 7; j++) { a += (hash(i, j) - 0.5) * 1.1; x += Math.cos(a) * FLOOR.rx / 8.2; y += Math.sin(a) * FLOOR.ry / 8.2; pts.push([x, y]); }
      for (const [w, cc] of [[5, col + '55'], [2, col], [0.7, '#ffffff']]) { q.strokeStyle = cc; q.lineWidth = w * (1 - i % 3 * 0.18); q.beginPath(); pts.forEach(([px, py], k) => (k ? q.lineTo(px, py) : q.moveTo(px, py))); q.stroke(); } } }
  g.globalAlpha = 0.6 + 0.3 * Math.sin(S.t * (S.phase === 3 ? 5 : 3)); g.drawImage(CRACK[S.phase], 0, 0, W, H); g.globalAlpha = 1;
}
// เอฟเฟกต์ด้านหน้า: ประกายตาตามเฟส และการรวมพลังตอนแปลงร่าง
function phaseFront() {
  const P = PHASE[S.phase], t = S.t;
  if (S.cine >= CINE && !S.full && S.phase > 1 && S.mode !== 'counter') for (const hk of [0, 1, 2, 3, 4]) { const [hx, hy] = headAt(hk); glow(hx, hy - 8, hk === 4 ? 34 : 22, P.glow, 0.42 + 0.2 * Math.sin(t * 6 + hk)); }
  if (S.mode !== 'phase') return; const T = S.mt, col = PHASE[PH.to].glow;
  if (T >= PT.gather && T < PT.burst) { const k = (T - PT.gather) / (PT.burst - PT.gather); g.lineCap = 'round'; for (let i = 0; i < 70; i++) { const u = (t * (0.7 + (i % 5) * 0.14) * (1 + k) + i * 0.143) % 1, a = i * 2.399, r = (1 - u * u) * 390, r2 = r + 14 + 30 * u; g.globalAlpha = u * clamp(k * 3); g.strokeStyle = i % 3 ? col : '#ffffff'; g.lineWidth = 1 + u * 2; g.beginPath(); g.moveTo(320 + Math.cos(a) * r2, 190 + Math.sin(a) * r2 * 0.6); g.lineTo(320 + Math.cos(a) * r, 190 + Math.sin(a) * r * 0.6); g.stroke(); } g.globalAlpha = 1;
    const orbR = 6 + 34 * k * k + Math.sin(t * 30) * 2; g.fillStyle = '#10001c'; g.beginPath(); g.arc(320, 190, orbR * 0.8, 0, 7); g.fill(); glow(320, 190, orbR * 3.6, col, 1); glow(320, 190, orbR * 1.4, '#ffffff', k);
    if (k > 0.45) for (let i = 0; i < 5; i++) { const [hx, hy] = headAt(i), z = zig(320, 190, hx, hy, 9, 14); poly(z, 3.4, col + '88'); poly(z, 1.1, '#ffffff'); } }
  if (T >= PT.burst && T < PT.burst + 1) { const k = T - PT.burst; for (const m of [1, 0.7, 0.45]) { const r = 20 + (1 - (1 - k) ** 3) * 520 * m; g.globalAlpha = 1 - k; g.drawImage(RING, 320 - r, 190 - r * 0.55, r * 2, r * 1.1); } g.globalAlpha = 1; glow(320, 190, 120 + k * 320, col, 1 - k); glow(320, 190, 90 + k * 90, '#ffffff', 1 - k * 1.8); }
  for (const b of PH.bits) { g.globalAlpha = clamp(b.life * 2); g.fillStyle = b.c; g.fillRect(b.x, b.y, b.s, b.s); } g.globalAlpha = 1;
}
// ซูมกระแทกตอนแปลงร่าง
function phaseZoom() {
  if (S.mode !== 'phase') return; const T = S.mt, z = T < PT.gather ? 1 : T < PT.burst ? 1 + 0.2 * ease((T - PT.gather) / 2.2) : 1 + 0.2 * (1 - ease((T - PT.burst) / 0.35));
  if (z < 1.002) return; g.setTransform(1, 0, 0, 1, 0, 0); const w = cv.width / z, h = cv.height / z; g.drawImage(cv, (cv.width - w) / 2, (cv.height - h) * 0.36, w, h, 0, 0, cv.width, cv.height); g.setTransform(HD, 0, 0, HD, 0, 0);
}
// อาบสีตัวมังกรตามเฟส + เปลวลุกสองข้าง (วาดหลังมังกร ก่อนลาน)
function phaseMid() {
  if (S.cine < CINE || S.full || S.phase < 2) return; flush(); const t = S.t, hot = S.phase === 2, F = bakeFx(), pulse = 0.5 + 0.5 * Math.sin(t * (hot ? 3 : 5));
  g.globalCompositeOperation = 'multiply'; g.fillStyle = hot ? '#ffab90' : '#a890e8'; g.fillRect(-10, -10, W + 20, H + 20);
  g.globalCompositeOperation = 'lighter'; const gr = g.createLinearGradient(0, 90, 0, 270); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, hot ? `rgba(255,60,0,${0.34 + 0.14 * pulse})` : `rgba(120,20,255,${0.34 + 0.16 * pulse})`); g.fillStyle = gr; g.fillRect(-10, 90, W + 20, 200);
  g.globalAlpha = hot ? 0.72 : 0.85; const set = hot ? F.flame : F.tendril;
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const x = 320 + s * (316 - i * 26), h = (230 - i * 30) * (0.8 + 0.2 * Math.sin(t * 4 + i * 2 + s)) * (hot ? 1 : 1.2); g.drawImage(set[((t * 12 | 0) + i * 3 + (s > 0 ? 4 : 0)) % 8], x - 36, 275 - h, 72, h); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  for (const hk of [0, 1, 2, 3, 4]) { const [hx, hy] = headAt(hk); glow(hx, hy, hk === 4 ? 62 : 44, PHASE[S.phase].glow, 0.3 + 0.25 * pulse); }
  if (!hot) for (let i = 0; i < 2; i++) if (Math.random() < 0.5) { const a = headAt(Math.random() * 5 | 0), b = headAt(Math.random() * 5 | 0), z = zig(a[0], a[1], b[0], b[1], 8, 14); poly(z, 3, 'rgba(170,70,255,0.45)'); poly(z, 1, '#f0d8ff'); }
  flush();
}
