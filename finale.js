'use strict';
// ฉากจบสองแบบ: นักเรียนชนะ (หัวมังกรล้มทีละหัว → ร่างแตกเป็นแสง → ฟ้าสาง) · แพ้ (มังกรรวมพลังความมืดถล่มลาน)
// ชนะ: มังกรฮึดสู้ → โค่นทีละหัวด้วยธาตุของนักเรียน → ดวลลำแสงกับหัวมืด → ระเบิดเป็นชุด → ฟ้าสาง
const WT = { rage: 0.7, heads: [4.4, 6.2, 8.0, 9.8], orb: 11.2, clash: 13.2, pierce: 18.0, sword: 19.3, strike: 20.8, die: 21.5, burst: 23.6, dawn: 26.2, title: 27.6, end: 34 };
// แพ้: ห้าหัวอ้าปากรวมลำแสงเป็นก้อนเดียว → ยิงถล่มทีเดียว → ทุกคนสลาย
const LT = { charge: 1.0, full: 4.6, drop: 5.6, hit: 6.2, rise: 9.0, title: 10.0, end: 15.5 };
const HCOL = ['#ffd21f', '#ff5a26', '#43d4ff', '#e8eeff', '#c050ff'];
const FIN = { fired: {}, bits: [], shots: [], rings: [], saved: 0, gone: 0, left: 0 };
const finale = () => (S.mode === 'win' || S.mode === 'lose' ? S.mode : null);
function startFinale(kind) {
  if (finale() || S.cine < CINE || S.full) return;
  mages.forEach((m) => { m.burn = undefined; });
  FIN.fired = {}; FIN.bits = []; FIN.gone = 0; FIN.shots = []; FIN.rings = []; FIN.saved = mages.filter((m) => m.hp > 0).length; FIN.left = Math.round(S.boss);
  if (kind === 'win') { S.boss = 0; S.phase = 3; }
  S.safes = []; S.hz = []; S.fx = []; S.bolts = []; S.msg = ''; S.freeze = 0; S.charge = 0; mages.forEach((m) => { m.ice = 0; m.goal = null; m.z = 0; m.down = 0; m.inv = 0; });
  $('title').classList.remove('show'); setMode(kind);
}
function resetGame() {
  mages.forEach((m) => { m.burn = undefined; });
  FIN.fired = {}; FIN.bits = []; FIN.gone = 0; FIN.shots = []; FIN.rings = []; S.boss = 100; S.bossShow = 100; S.phase = 1; S.pick = 0; S.bag = []; S.safes = []; S.hz = []; S.fx = []; S.bolts = []; S.msg = ''; S.hurt = 0;
  mages.forEach((m) => { const p = onFloor(0.8); Object.assign(m, { x: p.x, y: p.y, vx: 0, vy: 0, hp: 2, inv: 0, ice: 0, z: 0, down: 0 }); });
  $('title').classList.remove('show', 'end'); setMode('idle'); S.freeze = 0; C.pops = []; C.bits = []; C.ban = null; PH.bits = [];
}
function finBurst(x, y, col, n, v) { for (let i = 0; i < n; i++) { const a = rand(0, 6.283), s = rand(v * 0.2, v); FIN.bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.7, g: 90, life: rand(0.5, 1.3), s: rand(1.5, 4), c: i % 3 ? col : '#ffffff' }); } }
function endTitle(a, b, colors) { pixText($('t1'), a, { size: 20, k: 2, colors }); pixText($('t2'), b, { size: 15, k: 1.3, colors: WHITE }); $('title').classList.add('show', 'end'); }
function finaleUpdate(dt) {
  const T = S.mt, once = (id, at, fn) => { if (T >= at && !FIN.fired[id]) { FIN.fired[id] = 1; fn(); } };
  for (const b of FIN.bits) { b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += (b.g || 0) * dt; } FIN.bits = FIN.bits.filter((b) => b.life > 0);
  if (S.mode === 'win') winUpdate(dt, T, once); else loseUpdate(dt, T, once);
}
// ตำแหน่งจุดปะทะลำแสงระหว่างดวลพลัง (เวลา, y): นักเรียนโดนกดลงสองครั้ง แล้วดันสวนทะลุ
const CLASH = [[13.2, 178], [14.4, 218], [15.2, 196], [16.3, 232], [17.0, 204], [18.0, 112]];
const clashY = (T) => { let i = 1; while (i < CLASH.length - 1 && T > CLASH[i][0]) i++; const [a, ya] = CLASH[i - 1], [b, yb] = CLASH[i]; return lerp(ya, yb, ease((T - a) / (b - a))) + Math.sin(T * 27) * 3; };
const teamOf = (el) => { const all = mages.filter((m) => m.el === el), alive = all.filter((m) => m.hp > 0); return alive.length ? alive : all; };
function winUpdate(dt, T, once) {
  if (T < WT.burst) { S.shake = Math.max(S.shake, 0.14); if (T > WT.orb) S.shake = Math.max(S.shake, 0.3 + 0.5 * clamp((T - WT.pierce) / 2)); }
  once('hit', 0, () => { S.flash = 1; S.shake = 1.2; S.hurt = 1; sfx('boom', { g: 1 }); voice('growl', { g: 1, rate: 0.7, stop: 1.4 }); });
  once('rage', WT.rage, () => { S.msg = 'มังกรยังไม่ยอมแพ้!'; S.flash = 0.8; S.shake = 1.8; voice('roar_big', { g: 1, rate: 1.06, duck: 0.3, stop: 3 }); sfx('erupt', { g: 1 }); thunder(1); finBurst(320, 180, '#ff2050', 140, 420);
    mages.forEach((m) => { const dx = m.x - FLOOR.cx; m.vx = (dx < 0 ? -1 : 1) * rand(30, 90); m.vy = rand(20, 60); }); });
  WT.heads.forEach((at, k) => {
    once('s' + k, at - 1.2, () => { S.msg = ['พลังสายฟ้า!', 'พลังเพลิง!', 'พลังน้ำแข็ง!', 'พลังแสง!'][k]; sfx('charge', { g: 0.8, rate: 1.3 }); if (k === 2) sfx('icecrack', { g: 0.7 }); if (k === 1) sfx('flame', { g: 0.8 }); if (k === 0) sfx('bolt', { g: 0.8 });
      teamOf(k).forEach((m, i) => FIN.shots.push({ m, k, t0: at - 1.1 + i * 0.07 })); });
    once('h' + k, at, () => { const [hx, hy] = headAt(k); finBurst(hx, hy, HCOL[k], 90, 300); finBurst(hx, hy, '#ffffff', 30, 180); FIN.rings.push({ x: hx, y: hy, t: T, c: HCOL[k] }); S.flash = 0.85; S.shake = 1.5; sfx('boom', { g: 1, rate: 1.15 - k * 0.08, pan: (hx - 320) / 420 }); sfx(k === 2 ? 'icecrack' : 'thunder', { g: 0.8 }); voice('growl', { who: k, g: 0.9, rate: 0.8 - k * 0.04, stop: 1.2 }); });
  });
  once('orb', WT.orb, () => { S.msg = 'ราชันย์ทุ่มพลังสุดท้าย!'; voice('roar_big', { g: 1, rate: 0.8, duck: 0.3, stop: 2.6 }); sfx('void', { g: 1, rate: 0.8 }); sfx('charge', { g: 1, rate: 0.6 }); });
  once('clash', WT.clash, () => { S.msg = 'ทุกคนรวมพลัง!!'; S.flash = 0.8; S.shake = 1.4; sfx('boom', { g: 1 }); thunder(1); sfx('flame', { g: 0.8, rate: 0.7 }); mages.forEach((m) => { if (m.hp <= 0) m.hp = 1; }); });
  once('push1', 14.4, () => { sfx('boom', { g: 0.8, rate: 0.7 }); voice('roar_cast', { g: 0.9, rate: 0.85 }); });
  once('push2', 16.3, () => { S.msg = 'อย่าถอย!!'; sfx('boom', { g: 0.9, rate: 0.6 }); sfx('safe', { g: 0.8 }); });
  once('surge', 17.0, () => { S.msg = 'ดันกลับไป!!!'; sfx('charge', { g: 1, rate: 1.5 }); });
  once('pierce', WT.pierce, () => { S.msg = ''; S.flash = 1; S.shake = 2; sfx('boom', { g: 1, rate: 0.6 }); voice('roar_big', { g: 1, rate: 0.66, duck: 0.3, stop: 3 }); });
  if (T > WT.pierce + 0.6 && T < WT.sword) S.hurt = Math.max(S.hurt, 0.5);
  once('hush', WT.pierce + 0.5, () => { S.voice = null; });
  once('sword', WT.sword, () => { S.msg = 'ดาบแห่งผู้พิทักษ์!'; sfx('charge', { g: 0.9, rate: 1.2 }); sfx('safe', { g: 0.9, rate: 0.8 }); });
  once('strike', WT.strike, () => { S.msg = ''; S.flash = 1; S.shake = 2.6; S.hurt = 1; sfx('boom', { g: 1, rate: 0.55 }); sfx('bolt', { g: 0.8, rate: 0.7 }); FIN.rings.push({ x: 320, y: 196, t: T, c: '#ffd65a' }); finBurst(320, 196, '#ffd65a', 150, 430); });
  once('calm', WT.strike + 0.05, () => { S.phase = 1; });
  once('die', WT.die, () => { S.msg = 'ราชันย์มังกรสิ้นชีพแล้ว...'; S.shake = 1.2; sfx('land', { g: 0.9, rate: 0.7 }); });
  if (T < WT.pierce + 1.3 && T > WT.pierce) S.shake = 0;
  once('ascend', WT.burst, () => { S.msg = ''; S.flash = 0.45; sfx('safe', { g: 1, rate: 0.7 }); sfx('portal', { g: 0.7 }); });
  if (T > WT.burst && T < WT.dawn) { const edge = 20 + 280 * ease((T - WT.burst) / 2.2); for (let i = 0; i < dt * 150; i++) FIN.bits.push({ x: 320 + rand(-270, 270), y: edge + rand(-8, 10), vx: rand(-14, 14), vy: rand(30, 110), g: 90, life: rand(0.8, 2.2), s: rand(1, 3), c: Math.random() < 0.4 ? '#ffffff' : Math.random() < 0.5 ? '#ffd65a' : HCOL[Math.random() * 5 | 0] }); }
  if (T > WT.burst) { FIN.gone = clamp((T - WT.burst) / 2.2); S.hurt = 0; }
  once('rise', WT.dawn, () => { S.msg = ''; sfx('safe', { g: 0.9 }); mages.forEach((m) => { if (m.hp <= 0) { m.hp = 1; finBurst(m.x, m.y - 14, '#9dffc8', 12, 60); } }); });
  if (T > WT.dawn + 0.4) mages.forEach((m, i) => { m.z = Math.max(0, Math.sin((S.t * 3.2 + i * 0.37) * Math.PI)) * (6 + (i % 4) * 2); m.dir = 'down'; });
  once('title', WT.title, () => { S.flash = 0.9; S.shake = 1.6; sfx('boom', { g: 1, rate: 0.9 }); thunder(0.5); for (const x of [200, 440]) { finBurst(x, 90, '#ffd65a', 90, 300); FIN.rings.push({ x, y: 90, t: T, c: '#ffd65a' }); } });
  if (T > WT.dawn && T < WT.end + 4 && Math.random() < dt * 3.2) { const x = rand(50, 590), y = rand(34, 160), c = HCOL[Math.random() * 4 | 0]; finBurst(x, y, c, 34, 130); FIN.bits.push({ x, y, vx: 0, vy: 0, life: 0.35, s: 0, c, halo: 46 }); if (Math.random() < 0.45) sfx('thunder', { g: 0.14, rate: 1.7, pan: (x - 320) / 420 }); }
}
function loseUpdate(dt, T, once) {
  once('roar', 0, () => { voice('roar_big', { g: 1, rate: 0.95, duck: 0.35, stop: 1.6 }); S.roar = 1.0; });
  once('charge', LT.charge, () => { S.msg = 'ราชันย์กำลังรวมพลังทั้งห้าธาตุ...'; sfx('charge', { g: 1, rate: 0.55 }); sfx('void', { g: 0.8, rate: 0.9 }); sfx('flame', { g: 0.5 }); sfx('icecrack', { g: 0.5 }); });
  once('mid', 2.8, () => { sfx('charge', { g: 1, rate: 0.85 }); thunder(0.6); });
  once('full', LT.full, () => { S.msg = ''; voice('roar_big', { g: 1, rate: 0.82, duck: 0.3, stop: 2.4 }); });
  if (T > LT.charge && T < LT.hit) S.shake = Math.max(S.shake, 0.1 + 0.8 * clamp((T - LT.charge) / 4.5));
  once('drop', LT.drop, () => { sfx('meteor', { g: 1, rate: 0.7 }); });
  once('hit', LT.hit, () => { S.flash = 1; S.shake = 2.6; sfx('boom', { g: 1, rate: 0.5 }); sfx('erupt', { g: 1, rate: 0.75 }); thunder(1); finBurst(320, 262, '#c050ff', 90, 460);
    mages.forEach((m) => { m.hp = 0; m.burn = LT.hit + 0.2 + Math.hypot(m.x - FLOOR.cx, (m.y - FLOOR.cy) * 2.4) / 260; }); });
  mages.forEach((m) => { const q = burnOf(m); if (q <= 0 || q >= 1) return; const col = ELEM[m.el].m; if (Math.random() < dt * 55) FIN.bits.push({ x: m.x + rand(-12, 12), y: m.y - rand(0, 40), vx: rand(10, 80) * (m.x < 320 ? -1 : 1), vy: -rand(14, 80), g: -14, life: rand(0.6, 1.7), s: rand(1, 2.8), c: Math.random() < 0.55 ? '#a89cb0' : Math.random() < 0.7 ? col : '#ffffff' }); });
  once('laugh', LT.rise, () => voice('roar_face', { g: 1, rate: 0.75, duck: 0.35, stop: 3 }));
  once('title', LT.title, () => endTitle('พ่ายแพ้...', `ราชันย์เหลือพลังอีก ${FIN.left}% · ลุกขึ้นสู้ใหม่!`, ['#ffe0e0', '#ff6a7a', '#c01840']));
  if (T > LT.hit && Math.random() < dt * 24) FIN.bits.push({ x: rand(0, W), y: rand(250, 360), vx: rand(-8, 8), vy: -rand(14, 40), life: rand(1, 2.4), s: rand(1, 2.6), c: Math.random() < 0.6 ? '#b040ff' : '#ff3050' });
}
// ท่าหัวมังกรในฉากจบ
function finalePose(k, s, q) {
  if (!finale()) return q; const T = S.mt, j = (a, f) => Math.sin(S.t * f + k * 2) * a;
  if (S.mode === 'win') {
    if (T >= WT.rage && T < WT.orb - 0.2) { const r = ease((T - WT.rage) / 0.3); q.y -= 16 * r; q.x += j(5, 17); q.open = 0.6 + j(0.2, 9); q.tilt = -0.2 + j(0.06, 7); }
    if (k < 4) { const at = WT.heads[k], d = ease((T - at) / 0.9);
      if (T > at - 1.0 && T < at) { const w = clamp((T - at + 1.0) / 0.5); q.x += j(11 * w, 31); q.y += j(8 * w, 37) + 6 * w; q.open = 0.8; q.tilt = j(0.12, 23); }
      if (T >= at) { q.x += s * 36 * d; q.y += 190 * d * d; q.tilt = lerp(q.tilt, 0.8, d); q.open = lerp(0.75, 0.15, d); }
    } else {
      if (T >= WT.orb - 0.2 && T < WT.pierce) { const c = ease((T - WT.orb) / 0.6); q.x += j(2 + 3 * clamp(T - 16), 41); q.y -= 6 * c; q.tilt = j(0.02, 29); q.open = 0.92; }
      if (T >= WT.strike) {   // โดนดาบ: สะดุ้งเฮือกเดียว แล้วทรุดลงตาย ไม่ลุกขึ้นอีก
        const flinch = Math.sin(clamp((T - WT.strike) / 0.7) * Math.PI), fall = ease((T - WT.strike - 0.5) / 1.3); q.y += 14 - 30 * flinch + 58 * fall; q.tilt = lerp(-0.34 * flinch, 0.46, fall); q.open = lerp(0.95, 0, fall); }
      else if (T >= WT.pierce) { const c = ease((T - WT.pierce) / 0.4); q.x += j(14, 33) * c; q.y += 14 * c + j(8, 27); q.tilt = j(0.22, 13); q.open = 0.8 + j(0.2, 19); }
    }
    return q; }
  if (T < LT.charge) { q.open = 0.7; q.tilt = -0.28; q.y -= 14; }
  else if (T < LT.drop) { const c = ease((T - LT.charge) / 1.0), tr = clamp((T - LT.full + 1) / 1); q.x = lerp(q.x, 320 + (q.x - 320) * 0.9, c) + j(2 + 3 * tr, 41); q.y -= 8 * c; q.tilt = 0.08 + j(0.015, 31); q.open = 0.95; }
  else if (T < LT.rise) { const c = ease((T - LT.drop) / 0.25); q.y += 26 * c; q.tilt = 0.3 * c; q.open = 0.8; }
  else { const c = ease((T - LT.rise) / 1.2); q.x += s * 16 * c; q.y -= 14 * c; q.tilt = -0.2 + j(0.015, 14); q.open = 0.45 + j(0.2, 9); }
  return q;
}
const burnOf = (m) => (S.mode === 'lose' && m.burn !== undefined ? clamp((S.mt - m.burn) / 1.2) : 0);
// ฟ้าสาง (วาดทับมังกรที่สลายไป)
let DAWN = null;
function dawnSky() {
  if (DAWN) return DAWN; DAWN = canvas(W, H); const q = DAWN.getContext('2d'), gr = q.createLinearGradient(0, 0, 0, 290); gr.addColorStop(0, '#1c2a6e'); gr.addColorStop(0.42, '#7a4c9c'); gr.addColorStop(0.68, '#f0807a'); gr.addColorStop(0.9, '#ffc76a'); gr.addColorStop(1, '#fff0b8'); q.fillStyle = gr; q.fillRect(0, 0, W, H);
  return DAWN;
}
function finaleDissolve() {
  if (S.mode !== 'win') return; const T = S.mt, grey = ease((T - WT.die) / 1.6) * (FIN.gone < 1 ? 1 : 0);
  if (grey > 0.01) { flush(); g.globalCompositeOperation = 'saturation'; g.globalAlpha = 0.85 * grey; g.fillStyle = '#808080'; g.fillRect(-10, -10, W + 20, H + 20); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
  if (!FIN.gone) return; flush(); const up = ease((T - WT.dawn) / 4), edge = -10 + 320 * FIN.gone, a = 1;
  g.save(); if (FIN.gone < 1) { g.beginPath(); g.moveTo(-10, -20); g.lineTo(-10, edge); for (let x = 0; x <= W + 16; x += 16) g.lineTo(x, edge + Math.sin(x * 0.11 + S.t * 7) * 7 + (hash(x, 3) - 0.5) * 12); g.lineTo(W + 10, -20); g.clip(); }
  g.globalAlpha = a; g.drawImage(dawnSky(), -8, -8, W + 16, H + 16);
  const sy = 258 - 66 * up; g.save(); g.translate(320, sy); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 18; i++) { g.rotate(Math.PI / 9); g.fillStyle = `rgba(255,214,130,${0.05 * a * up})`; g.beginPath(); g.moveTo(0, 0); g.lineTo(520, -26 - 10 * Math.sin(S.t + i)); g.lineTo(520, 26); g.fill(); } g.restore();
  glow(320, sy, 130, '#ff9040', 0.4 * a); glow(320, sy, 52, '#ffd070', 0.55 * a); g.fillStyle = '#fff8dc'; g.beginPath(); g.arc(320, sy, 27, 0, 7); g.fill();
  Castle.draw(g, S.t, { cine: null, dawn: true }); flush(); g.restore();
  if (FIN.gone < 1) { g.globalCompositeOperation = 'lighter'; for (const [w, al] of [[20, 0.25], [7, 0.55], [2, 1]]) { g.fillStyle = `rgba(255,236,170,${al})`; g.fillRect(-10, edge - w / 2, W + 20, w); } g.globalCompositeOperation = 'source-over'; }
  // แก้วธาตุทั้งห้าลอยลงมา
  const d = ease((T - WT.dawn) / 2.2); if (d > 0) for (let i = 0; i < 5; i++) { const x = 320 + (i - 2) * 66, y = lerp(-30, 146 + Math.abs(i - 2) * 10, d) + Math.sin(S.t * 2.4 + i) * 4; glow(x, y, 34, HCOL[i], 0.9); g.fillStyle = HCOL[i]; g.beginPath(); g.moveTo(x, y - 13); g.lineTo(x + 8, y); g.lineTo(x, y + 13); g.lineTo(x - 8, y); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(x, y - 13); g.lineTo(x - 8, y); g.lineTo(x - 1, y - 1); g.fill(); } flush();
}
// ลูกพลัง: แกนดำหรือขาว มีสายฟ้าเกาะรอบ
function finOrb(x, y, r, outer, inner, core) {
  glow(x, y, r * 3.2, outer, 0.95); glow(x, y, r * 1.8, inner, 0.85); flush(); g.fillStyle = core; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, r + 2, 0, 7); g.stroke();
  for (let i = 0; i < 4; i++) { const a = S.t * 5 + i * 1.57, z = zig(x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(a + 0.9) * r * 1.9, y + Math.sin(a + 0.9) * r * 1.9, 6, 9); poly(z, 2.4, outer + 'bb'); poly(z, 0.8, '#ffffff'); }
}
function suck(x, y, r, k, c1, c2) { for (let i = 0; i < 46; i++) { const u = (S.t * (0.9 + i % 5 * 0.2) + i * 0.137) % 1, a = i * 2.399, d = (1 - u) * (r * 3.6); g.globalAlpha = u * k; g.fillStyle = i % 2 ? c1 : c2; g.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, 2.4, 2.4); } g.globalAlpha = 1; }
function thickBeam(x0, y0, x1, y1, w, col, a) {
  const L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L; g.globalCompositeOperation = 'lighter';
  for (const [f, c, al] of [[1, col, 0.3], [0.62, col, 0.7], [0.34, col, 0.95], [0.16, '#ffffff', 1]]) { const h = w * f * (1 + 0.12 * Math.sin(S.t * 40 + f * 20)) / 2; g.globalAlpha = al * a; g.fillStyle = c; g.beginPath(); g.moveTo(x0 + nx * h * 0.5, y0 + ny * h * 0.5); g.lineTo(x1 + nx * h, y1 + ny * h); g.lineTo(x1 - nx * h, y1 - ny * h); g.lineTo(x0 - nx * h * 0.5, y0 - ny * h * 0.5); g.fill(); }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  for (let i = 0; i < 26; i++) { const u = (S.t * 2.6 + i / 26) % 1, o = (hash(i, 9) - 0.5) * w * 1.3; g.globalAlpha = a * (1 - u * 0.5); g.fillStyle = i % 2 ? col : '#ffffff'; g.fillRect(lerp(x0, x1, u) + nx * o, lerp(y0, y1, u) + ny * o, 2.6, 2.6); } g.globalAlpha = 1;
}
let WORD = null;
function word() { if (!WORD) { const d = document.createElement('div'); pixText(d, 'ชนะ!', { size: 46, k: 3, colors: ['#ffffff', '#ffe060', '#ff9a18'], line: '#3a0c00', drop: '#8a2408' }); WORD = d.firstChild; } return WORD; }
const COUNT = {};
function countImg() { const n = FIN.saved; if (!COUNT[n]) { const d = document.createElement('div'); pixText(d, `ผู้พิทักษ์รอดชีวิต ${n} / ${mages.length} คน`, { size: 17, k: 2, colors: WHITE, drop: '#10040c' }); COUNT[n] = d.firstChild; } return COUNT[n]; }
// ฉลองชัย: เสาแสงธาตุ กระดาษสี แล้วคำว่า "ชนะ!" กระแทกลงกลางจอ
function celebrate(T) {
  const d = T - WT.dawn; if (d < 0.3) return; flush(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, x = 320 + s * (120 + (i >> 1) * 82), a = ease((d - 0.3 - (i >> 1) * 0.25) / 0.6), w = 26 + 5 * Math.sin(S.t * 5 + i), col = HCOL[i % 4]; if (a <= 0) continue; const gr = g.createLinearGradient(x - w, 0, x + w, 0); gr.addColorStop(0, col + '00'); gr.addColorStop(0.5, col + 'bb'); gr.addColorStop(1, col + '00'); g.globalAlpha = 0.24 * a; g.fillStyle = gr; g.fillRect(x - w, 275 - 290 * a, w * 2, 290 * a); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  const p = T - WT.title;
  if (p > -0.05) { const cx = 320, cy = 86, in1 = clamp(p / 0.28), sc = p < 0.28 ? 3.4 - 2.4 * in1 * in1 : 1 + 0.16 * Math.exp(-(p - 0.28) * 7) * Math.sin((p - 0.28) * 26) + 0.012 * Math.sin(S.t * 4), c = word(), w = 250 * sc, h = w * c.height / c.width;
    g.save(); g.translate(cx, cy); g.globalCompositeOperation = 'lighter'; g.rotate(S.t * 0.25); for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.fillStyle = `rgba(255,200,70,${0.09 * in1})`; g.beginPath(); g.moveTo(0, 0); g.lineTo(330, -24); g.lineTo(330, 24); g.fill(); } g.restore();
    glow(cx, cy, 150, '#ff9020', 0.3 * in1); flush();
    g.imageSmoothingEnabled = false; g.globalAlpha = in1; g.drawImage(c, cx - w / 2, cy - h / 2, w, h); g.globalAlpha = 1; g.imageSmoothingEnabled = true;
    const q = ease((p - 0.9) / 0.4); if (q > 0) { const n = countImg(), nh = 19, nw = nh * n.width / n.height; g.globalAlpha = q * 0.55; g.fillStyle = '#10021c'; g.fillRect(cx - nw / 2 - 8, 132, nw + 16, nh + 4); g.globalAlpha = q; g.imageSmoothingEnabled = false; g.drawImage(n, cx - nw / 2, 134, nw, nh); g.imageSmoothingEnabled = true; g.globalAlpha = 1; }
    if (p > 0.3) for (let i = 0; i < 14; i++) { const u = (S.t * 0.8 + hash(i, 60)) % 1, x = cx + (hash(i, 61) - 0.5) * 290, y = cy + (hash(i, 62) - 0.5) * 80, r = 7 * Math.sin(u * Math.PI); g.fillStyle = '#ffffff'; g.fillRect(x - r, y - 0.7, r * 2, 1.4); g.fillRect(x - 0.7, y - r, 1.4, r * 2); } }
  if (p > 0) for (let i = 0; i < 90; i++) { const v = 45 + hash(i, 70) * 70, y = -10 + p * v - hash(i, 71) * 260; if (y < -8) continue; const yy = y % 370, x = (hash(i, 72) * 660 - 10 + Math.sin(S.t * 2 + i) * 14), f = Math.abs(Math.sin(S.t * 6 + i)); g.save(); g.translate(x, yy); g.rotate(S.t * 2 + i); g.fillStyle = ['#ffd21f', '#ff5a26', '#43d4ff', '#ffffff', '#ff60b0'][i % 5]; g.fillRect(-3.2, -1.6 * f, 6.4, 3.2 * f + 0.4); g.restore(); }
  flush();
}
const mouthOf = (k) => { const [hx, hy] = headAt(k); return [hx, hy + (k === 4 ? 42 : 17)]; };
// ดาบแห่งผู้พิทักษ์: พลังของทุกคนก่อเป็นดาบเดียว เงื้อค้างกลางฟ้า แล้วปักกลางอกมังกร
function finalSword(T) {
  holySprites(); const form = ease((T - WT.sword) / 1.1), dive = clamp((T - WT.strike + 0.22) / 0.22), hover = 96 - 8 * ease((T - WT.strike + 0.6) / 0.4), tip = lerp(hover, 232, dive * dive) + 190 * ease((T - WT.burst) / 2.2), h = 190 * (0.5 + 0.5 * form), w = h * SWORD.width / SWORD.height * 1.25, a = form * (1 - ease((T - WT.burst - 1.3) / 0.9)), entry = 198;
  if (a <= 0) return; flush();
  if (T < WT.strike) { for (const m of mages) { g.globalAlpha = 0.55 * (1 - dive); poly([[m.x, m.y - 34], [lerp(m.x, 320, 0.55), m.y - 110], [320, tip - h * 0.55]], 1.3, ELEM[m.el].l); } g.globalAlpha = 1; suck(320, tip - h * 0.5, 60, form, '#ffd65a', '#ffffff'); }
  g.save(); g.translate(320, tip - h / 2); g.globalCompositeOperation = 'lighter'; g.rotate(S.t * 0.5); if (T < WT.strike + 0.8) for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.fillStyle = `rgba(255,215,110,${0.14 * a})`; g.beginPath(); g.moveTo(0, 0); g.lineTo(150, -9); g.lineTo(150, 9); g.fill(); } g.restore();
  glow(320, tip - h * 0.5, 120, '#ffc030', 0.8 * a); flush();
  g.globalAlpha = a; g.save(); g.beginPath(); g.rect(-10, -200, W + 20, entry + 200); g.clip(); g.drawImage(SWORD, 320 - w / 2, tip - h, w, h); g.restore(); if (dive > 0 && dive < 1) { g.globalAlpha = 0.4; g.drawImage(SWORD, 320 - w / 2, tip - h - 46, w, h); } g.globalAlpha = 1;
  for (let i = 0; i < 5; i++) { const an = S.t * 3 + i * 1.2566, y = tip - h * (0.2 + i * 0.15); glow(320 + Math.cos(an) * 34, y + Math.sin(an) * 7, 9, HCOL[i], a); }
  if (T > WT.strike) { glow(320, entry, 26 + 4 * Math.sin(S.t * 7), '#ffffff', a); glow(320, entry, 58, '#ff3050', 0.8 * a); const k = clamp((T - WT.strike) / 0.5); for (let i = 0; i < 8; i++) { const an = -Math.PI / 2 + (i - 3.5) * 0.52, z = zig(320, entry, 320 + Math.cos(an) * 190 * k, entry + Math.sin(an) * 130 * k, 7, 9); g.globalAlpha = a * (0.4 + 0.6 * (1 - k)); poly(z, 3.4, '#ffc03088'); poly(z, 1.2, '#ffffff'); } g.globalAlpha = 1; glow(320, entry, 80, '#ffffff', a * (1 - k)); }
  flush();
}
// ดวงวิญญาณห้าธาตุหลุดจากร่าง วนเป็นเกลียวขึ้นฟ้า
function spirits(T) {
  for (let i = 0; i < 5; i++) { const u = (T - WT.burst - 0.3 - i * 0.2) / 2.0; if (u <= 0 || u >= 1) continue; const sx = 320 + (i - 2) * 100, pos = (v) => { const e = v * v * (3 - 2 * v), an = v * 9 + i * 1.256, rad = 60 * Math.sin(v * Math.PI); return [lerp(sx, 320 + (i - 2) * 66, e) + Math.cos(an) * rad, lerp(150 + (i % 2) * 26, -40, e) + Math.sin(an) * rad * 0.35]; };
    g.lineCap = 'round'; const p = []; for (let j = 0; j <= 14; j++) p.push(pos(Math.max(0, u - j * 0.016))); g.globalAlpha = 0.5; poly(p.slice(0, 15), 7, HCOL[i]); g.globalAlpha = 0.9; poly(p.slice(0, 9), 2.6, '#ffffff'); g.globalAlpha = 1; g.lineCap = 'butt'; glow(p[0][0], p[0][1], 30, HCOL[i], 1); glow(p[0][0], p[0][1], 11, '#ffffff', 1); }
  flush();
}
function winFront(T) {
  if (T > WT.dawn) celebrate(T);
  // ออร่าโกรธสีแดงตอนฮึดสู้
  if (T > WT.rage && T < WT.pierce) for (let k = 0; k < 5; k++) { if (k < 4 && T > WT.heads[k]) continue; const [hx, hy] = headAt(k); glow(hx, hy - 6, k === 4 ? 62 : 44, '#ff1840', 0.45 + 0.25 * Math.sin(S.t * 11 + k)); }
  if (T > WT.rage && T < WT.rage + 0.9) { const k = (T - WT.rage) / 0.9; for (const m of [1, 0.65]) { const r = 30 + k * 520 * m; g.globalAlpha = 1 - k; g.drawImage(RING, 320 - r, 200 - r * 0.5, r * 2, r); } g.globalAlpha = 1; }
  // พลังธาตุพุ่งจากนักเรียนเข้าหัว แล้วผลึกเกาะก่อนแตก
  for (const sh of FIN.shots) { const u = (T - sh.t0) / 0.55; if (u <= 0 || u >= 1) continue; const [hx, hy] = headAt(sh.k), col = HCOL[sh.k], at = (v) => [lerp(sh.m.x, hx, v) + Math.sin(v * 3.14) * (sh.m.x - 320) * 0.25, lerp(sh.m.y - 34, hy, v * v)];
    const p = [0, 1, 2, 3, 4, 5].map((i) => at(clamp(u - i * 0.045))); g.lineCap = 'round'; poly(p, 6, col + '66'); poly(p, 3, col); poly(p.slice(0, 3), 1.4, '#ffffff'); g.lineCap = 'butt'; glow(p[0][0], p[0][1], 15, col, 1); }
  WT.heads.forEach((at, k) => {
    if (T < at - 0.75 || T > at) return; const u = (T - at + 0.75) / 0.75, [hx, hy] = headAt(k), col = HCOL[k], team = teamOf(k), cx = team.reduce((a, m) => a + m.x, 0) / team.length, cy = team.reduce((a, m) => a + m.y, 0) / team.length - 44;
    thickBeam(cx, cy, hx, hy, 10 + 22 * u, col, clamp(u * 3)); glow(cx, cy, 30, col, 1); glow(hx, hy, 40 + 60 * u, col, u); flush();
    for (let i = 0; i < 9; i++) { const a = i * 0.7 + k, r0 = 10, r1 = 16 + 40 * u * (0.6 + hash(i, k) * 0.6); g.fillStyle = i % 2 ? col : '#ffffff'; g.globalAlpha = 0.9; g.beginPath(); g.moveTo(hx + Math.cos(a - 0.22) * r0, hy + Math.sin(a - 0.22) * r0); g.lineTo(hx + Math.cos(a) * r1, hy + Math.sin(a) * r1); g.lineTo(hx + Math.cos(a + 0.22) * r0, hy + Math.sin(a + 0.22) * r0); g.fill(); } g.globalAlpha = 1;
  });
  // ดวลลำแสง
  if (T > WT.orb && T < WT.pierce + 0.5) {
    const k = ease((T - WT.orb) / 2), [mx, my] = mouthOf(4), r = 10 + 30 * k;
    if (T < WT.clash) { finOrb(320, my + 30, r, '#9020ff', '#ff2060', '#08000f'); suck(320, my + 30, r, k, '#c060ff', '#ff4060');
      const u = clamp((T - WT.orb - 0.3) / 1.6); for (const m of mages) { g.globalAlpha = 0.55 * u; poly([[m.x, m.y - 30], [lerp(m.x, 320, u), lerp(m.y - 30, 244, u)]], 1.4, ELEM[m.el].l); } g.globalAlpha = 1; finOrb(320, 244, 4 + 20 * u, '#ffc040', '#fff4b0', '#fffbe8'); }
    else {
      const cy = clashY(Math.min(T, WT.pierce)), a = 1 - clamp((T - WT.pierce) / 0.5), push = clamp((T - 17) / 1);
      for (const m of mages) { g.globalAlpha = 0.7 * a; poly([[m.x, m.y - 30], [320, 246]], 1.6 + push, ELEM[m.el].l); } g.globalAlpha = 1;
      thickBeam(mx, my, 320, cy, 58 - 24 * push, '#a020ff', a); const sw = 36 + 30 * push; thickBeam(320, 246, 320, cy, sw, '#ffc030', a);
      ELEM.forEach((e, i) => { const p = []; for (let j = 0; j <= 14; j++) { const v = j / 14; p.push([320 + Math.sin(v * 9 - S.t * 16 + i * 1.57) * sw * 0.42, lerp(246, cy, v)]); } g.globalAlpha = a; poly(p, 2, e.m); }); g.globalAlpha = 1;
      finOrb(320, 246, 17 + 6 * push, '#ffc040', '#fff4b0', '#fffbe8');
      glow(320, cy, 90 + 20 * Math.sin(S.t * 30), '#ffffff', a); glow(320, cy, 150, '#ff40c0', 0.7 * a);
      for (let i = 0; i < 7; i++) { const an = hash(i, Math.floor(S.t * 18)) * 6.283, len = 40 + hash(i, 5) * 70, z = zig(320, cy, 320 + Math.cos(an) * len * 1.6, cy + Math.sin(an) * len * 0.7, 6, 11); g.globalAlpha = a; poly(z, 2.6, i % 2 ? '#d060ff' : '#ffd040'); poly(z, 0.9, '#ffffff'); } g.globalAlpha = 1;
      const rr = 20 + ((S.t * 3) % 1) * 90; g.globalAlpha = a * (1 - (S.t * 3) % 1); g.drawImage(RING, 320 - rr, cy - rr * 0.35, rr * 2, rr * 0.7); g.globalAlpha = 1;
    }
  }
  // ลำแสงทะลุร่าง: รอยแตกเรืองและลำแสงทิ่มออกจากตัว
  if (T > WT.pierce && T < WT.sword + 0.6) {
    const k = clamp((T - WT.pierce) / (WT.sword - WT.pierce)), fade = 1 - clamp((T - WT.sword) / 0.6);
    if (T < WT.sword) { thickBeam(320, 246, 320, 70, 60 * (1 - k) + 12, '#ffc030', 1 - k * 0.6); }
    g.save(); g.translate(320, 165); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 20; i++) { if (k * 20 < i * 0.8) continue; const a = i * 2.399 + Math.sin(S.t * 0.7 + i) * 0.12, len = (60 + 430 * clamp(k * 1.6 - i * 0.03)) * (0.6 + hash(i, 4) * 0.6), w = 0.01 + 0.03 * k; g.fillStyle = `rgba(255,240,190,${(0.16 + 0.36 * k) * fade})`; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * len, Math.sin(a - w) * len); g.lineTo(Math.cos(a + w) * len, Math.sin(a + w) * len); g.fill(); }
    g.restore(); glow(320, 165, 40 + 180 * k * k, '#fff0b0', (0.3 + 0.7 * k) * fade);
    for (let i = 0; i < 9; i++) { if (k < i * 0.09) continue; let x = 320 + (hash(i, 1) - 0.5) * 340, y = 90 + hash(i, 2) * 130; const p = [[x, y]]; for (let j = 0; j < 5; j++) { x += (hash(i, j + 3) - 0.5) * 46; y += (hash(j, i + 7) - 0.4) * 30; p.push([x, y]); } g.globalAlpha = fade; poly(p, 5, 'rgba(255,190,60,0.6)'); poly(p, 1.8, '#ffffff'); } g.globalAlpha = 1;
  }
  if (T > WT.sword && T < WT.dawn) finalSword(T);
  if (T > WT.burst) spirits(T);
  for (const r of FIN.rings) { const k = (T - r.t) / (r.small ? 0.45 : 0.8); if (k < 0 || k >= 1) continue; const R = 12 + (1 - (1 - k) ** 3) * (r.small ? 80 : 210); g.globalAlpha = 1 - k; g.drawImage(RING, r.x - R, r.y - R * 0.6, R * 2, R * 1.2); g.strokeStyle = r.c; g.lineWidth = 5 * (1 - k); g.beginPath(); g.arc(r.x, r.y, R * 0.7, 0, 7); g.stroke(); g.globalAlpha = 1; glow(r.x, r.y, R, r.c, 1 - k); glow(r.x, r.y, R * 0.4, '#ffffff', 1 - k * 1.6); }
}
function loseFront(T) {
  if (T > LT.charge && T < LT.hit - 0.2) {
    const k = ease((T - LT.charge) / (LT.full - LT.charge)), f = clamp((T - LT.drop) / (LT.hit - LT.drop - 0.2)), oy = 172, y = oy, r = (8 + 56 * k + Math.sin(S.t * 26) * 2) * (1 - 0.86 * ease(f));
    mergeCharge(T, k, f, oy, r);
  }
  if (T > LT.hit - 0.2 && T < LT.hit + 2.8) annihilate(T - LT.hit);
}
// ลำแสงจากปาก: เรียวที่ปาก บานที่ปลาย มีอนุภาคของธาตุตัวเอง
// ร่างที่กำลังสลาย: หลุดเป็นแถบ ๆ ปลิวออกไป
function drawFallen(m, s, k, w, h) {
  const q = burnOf(m); 
  for (let i = 0; i < 20; i++) { const keep = 0.15 + 0.85 * hash(i, m.ph * 7 | 0); if (q > keep) continue; const lost = clamp(1 - (keep - q) * 3); g.globalAlpha = 0.85 * (1 - lost * 0.7); g.drawImage(s, 0, i * s.height / 20, s.width, s.height / 20, -26 * k + (m.x < 320 ? -1 : 1) * lost * 18 * hash(i, 3), -63 * k + i * h / 20 - lost * 10, w, h / 20 + 0.3); }
  g.globalAlpha = 1; glow(m.x, m.y - 26, 24, ELEM[m.el].m, Math.sin(q * Math.PI));
}
// ลำแสงจากปาก: เรียวที่ปาก บานที่ปลาย มีอนุภาคของธาตุตัวเอง
// ภาพเอฟเฟกต์ระเบิดอบไว้ครั้งเดียว: เนื้อลำแสง (ต่อกันได้) · โดมคลื่นกระแทก · วงกระแทกพื้น · รอยแตก
let BLAST = null;
function bakeBlast() {
  if (BLAST) return BLAST;
  const beam = canvas(128, 512), q = beam.getContext('2d'); q.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 520; i++) { const u = (hash(i, 1) + hash(i, 2)) / 2, x = u * 128, mid = 1 - Math.abs(u - 0.5) * 2, len = 30 + hash(i, 3) * 130, y = hash(i, 4) * 512, w = 0.8 + hash(i, 5) * 3.2, c = mid > 0.72 ? '255,240,255' : mid > 0.4 ? '255,110,235' : '140,50,255';
    for (const yy of [y, y - 512]) { const gr = q.createLinearGradient(0, yy, 0, yy + len); gr.addColorStop(0, `rgba(${c},0)`); gr.addColorStop(0.7, `rgba(${c},${0.2 + mid * 0.55})`); gr.addColorStop(1, `rgba(${c},0)`); q.fillStyle = gr; q.fillRect(x - w / 2, yy, w, len); } }
  const dome = canvas(512, 280), d = dome.getContext('2d'); d.save(); d.translate(256, 256); d.scale(1, 0.95);
  { const gr = d.createRadialGradient(0, 0, 0, 0, 0, 252); [[0, 'rgba(120,30,220,0)'], [0.55, 'rgba(130,40,230,0.06)'], [0.8, 'rgba(190,60,255,0.34)'], [0.92, 'rgba(255,110,225,0.85)'], [0.965, 'rgba(255,245,255,1)'], [1, 'rgba(255,120,240,0)']].forEach(([p, c]) => gr.addColorStop(p, c)); d.fillStyle = gr; d.beginPath(); d.arc(0, 0, 252, Math.PI, 0); d.fill(); }
  d.globalCompositeOperation = 'lighter'; d.lineCap = 'round';
  for (let i = 0; i < 110; i++) { const an = Math.PI + hash(i, 7) * Math.PI, r = 170 + hash(i, 8) * 76; d.strokeStyle = `rgba(255,200,255,${0.12 + hash(i, 9) * 0.45})`; d.lineWidth = 0.6 + hash(i, 10) * 2; d.beginPath(); d.arc(0, 0, r, an, an + 0.04 + hash(i, 11) * 0.2); d.stroke(); }
  d.restore();
  const ring = canvas(512, 192), w = ring.getContext('2d'); w.save(); w.translate(256, 96); w.scale(1, 0.36);
  { const gr = w.createRadialGradient(0, 0, 150, 0, 0, 254); [[0, 'rgba(120,20,255,0)'], [0.6, 'rgba(160,60,255,0.45)'], [0.84, 'rgba(255,120,230,0.95)'], [0.9, 'rgba(255,255,255,1)'], [1, 'rgba(255,80,200,0)']].forEach(([p, c]) => gr.addColorStop(p, c)); w.fillStyle = gr; w.beginPath(); w.arc(0, 0, 254, 0, 7); w.arc(0, 0, 148, 0, 7, true); w.fill(); }
  w.restore();
  const crack = canvas(W * 2, H * 2), c = crack.getContext('2d'); c.scale(2, 2); c.lineCap = 'round';
  for (let i = 0; i < 17; i++) { let an = i * 0.3696 + hash(i, 20) * 0.2, x = 320, y = 262; const pts = [[x, y]]; for (let j = 0; j < 8; j++) { an += (hash(i, j + 21) - 0.5) * 0.9; x += Math.cos(an) * 40; y += Math.sin(an) * 11.5; pts.push([x, y]); }
    for (const [lw, col] of [[7, HCOL[i % 5] + '55'], [3, HCOL[i % 5]], [1, '#ffffff']]) { c.strokeStyle = col; for (let j = 1; j < pts.length; j++) { c.lineWidth = lw * (1 - j / 10); c.beginPath(); c.moveTo(...pts[j - 1]); c.lineTo(...pts[j]); c.stroke(); } } }
  return (BLAST = { beam, dome, ring, crack });
}
// ลำแสงกวาดล้าง (k = วินาทีนับจากกระทบพื้น เริ่มติดลบตอนลำแสงพุ่งลง)
function annihilate(k) {
  const B = bakeBlast(), t = S.t, top = 172, floor = 262, reach = ease((k + 0.2) / 0.2), life = 1 - clamp((k - 1.0) / 0.8), W0 = (26 + 150 * ease((k + 0.05) / 0.35)) * life, y1 = lerp(top, floor, reach);
  flush(); g.save();
  // รอยแตกห้าสีวิ่งออกจากจุดกระทบ
  if (k > 0) { const R = 40 + 420 * ease(k / 0.7); g.save(); g.beginPath(); g.ellipse(320, floor, R, R * 0.29, 0, 0, 7); g.clip(); g.globalAlpha = 1 - clamp((k - 1.7) / 1.0); g.drawImage(B.crack, 0, 0, W, H); g.restore(); }
  g.globalCompositeOperation = 'lighter';
  if (W0 > 2) {
    // ขอบลำแสงปั่นป่วน
    for (const [f, col, al] of [[1.35, '#4a10b0', 0.55], [1.0, '#b028ff', 0.6]]) { g.globalAlpha = al * life; g.fillStyle = col; g.beginPath(); const n = 16, side = (s) => { for (let i = 0; i <= n; i++) { const u = s > 0 ? i / n : 1 - i / n, y = lerp(-20, y1, u), wob = 1 + 0.16 * Math.sin(u * 23 - t * 42 + s) + 0.1 * Math.sin(u * 51 - t * 67), flare = 1 + 0.7 * Math.pow(u, 6); g[i || s < 0 ? 'lineTo' : 'moveTo'](320 + s * W0 * f * 0.5 * wob * flare, y); } }; side(1); side(-1); g.fill(); }
    // เนื้อลำแสงไหลลง
    const off = (t * 1500) % 512; g.globalAlpha = life; for (const f of [1, 0.55]) { g.drawImage(B.beam, 0, 512 - off, 128, Math.max(1, off), 320 - W0 * f / 2, -20, W0 * f, off * (y1 + 20) / 512); g.drawImage(B.beam, 0, 0, 128, 512 - off, 320 - W0 * f / 2, -20 + off * (y1 + 20) / 512, W0 * f, (512 - off) * (y1 + 20) / 512); }
    // แกนขาวร้อน
    for (const [f, col, al] of [[0.34, '#ffc0f4', 0.9], [0.17, '#ffffff', 1]]) { g.globalAlpha = al * life; g.fillStyle = col; const w = W0 * f * (1 + 0.14 * Math.sin(t * 55)); g.fillRect(320 - w / 2, -20, w, y1 + 20); }
    // แถบห้าธาตุพันเกลียวรอบลำ
    g.lineCap = 'round'; for (let i = 0; i < 5; i++) { for (const [lw, al] of [[6, 0.35], [2.2, 1]]) { g.strokeStyle = HCOL[i]; g.lineWidth = lw; g.beginPath(); let pen = false; for (let j = 0; j <= 24; j++) { const u = j / 24, ph = u * 7.5 - t * 14 + i * 1.257; if (Math.cos(ph) < -0.25) { pen = false; continue; } const x = 320 + Math.sin(ph) * W0 * 0.56, y = lerp(-20, y1, u); g[pen ? 'lineTo' : 'moveTo'](x, y); pen = true; } g.globalAlpha = al * life; g.stroke(); } } g.lineCap = 'butt';
  }
  if (k > 0) {
    // สะเก็ดพุ่งกระเซ็นจากจุดกระทบ
    for (let i = 0; i < 46; i++) { const u = (t * (1.4 + hash(i, 30)) + hash(i, 31)) % 1, an = Math.PI + hash(i, 32) * Math.PI, sp = 60 + hash(i, 33) * 190, x = 320 + Math.cos(an) * sp * u, y = floor + Math.sin(an) * sp * u * 0.9 + 150 * u * u; g.globalAlpha = (1 - u) * life; g.strokeStyle = i % 3 ? HCOL[i % 5] : '#ffffff'; g.lineWidth = 2.6 * (1 - u) + 0.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x - Math.cos(an) * 16 * (1 - u), y - Math.sin(an) * 16 * (1 - u)); g.stroke(); }
    // โดมคลื่นกระแทกขยายสองชั้น + วงกวาดพื้น
    for (const [delay, size] of [[0.05, 1], [0.38, 0.8]]) { const p = (k - delay) / 1.5; if (p <= 0 || p >= 1) continue; const R = (30 + 520 * (1 - (1 - p) ** 2.6)) * size; g.globalAlpha = (1 - p) ** 0.8; g.drawImage(B.dome, 320 - R, floor - R * 1.0, R * 2, R * 280 / 256); g.drawImage(B.ring, 320 - R * 1.15, floor - R * 0.43, R * 2.3, R * 0.86); }
    // เสาพลังธาตุปะทุตามหลังคลื่น
    const F = bakeFx(); for (let i = 0; i < 14; i++) { const an = i * 0.449 * 2 + 0.2, rad = 0.28 + (i % 3) * 0.24, at = 0.1 + rad * 0.7, p = (k - at) / 0.9; if (p <= 0 || p >= 1) continue; const x = 320 + Math.cos(an) * 290 * rad, y = floor + Math.sin(an) * 72 * rad, h = (70 + 80 * hash(i, 40)) * Math.sin(Math.min(1, p * 2.2) * Math.PI / 2); g.globalAlpha = 1 - p * p; g.drawImage((i % 2 ? F.tendril : F.flame)[((t * 14 | 0) + i) % 8], x - 22, y - h, 44, h); glow(x, y, 30, HCOL[i % 5], 1 - p); }
  }
  g.restore();
  // เศษหินลอยกระเด็น
  if (k > 0) for (let i = 0; i < 34; i++) { const an = hash(i, 50) * 6.283, sp = 70 + hash(i, 51) * 230, x = 320 + Math.cos(an) * sp * k, y = floor + Math.sin(an) * sp * 0.28 * k - (120 + hash(i, 52) * 170) * k + 190 * k * k, z = 2 + hash(i, 53) * 5; if (y > 380 || k > 2) continue; g.save(); g.translate(x, y); g.rotate(k * 9 + i); g.fillStyle = '#1c1028'; g.fillRect(-z / 2, -z / 2, z, z); g.fillStyle = HCOL[i % 5]; g.fillRect(-z / 2, z / 2 - 1.2, z, 1.2); g.restore(); }
  if (k > 0 && life > 0) { glow(320, floor, 190 * life, '#ff60e0', 1); glow(320, floor, 90 * life, '#ffffff', 1); }
  glow(320, 200, 340, '#ffffff', k > 0 ? 0.9 - k * 3.5 : 0); flush();
}
// ลูกพลังรวมห้าธาตุ: ภาพก้นหอยห้าสีอบไว้ หมุนซ้อนกันสองชั้นให้ดูเป็นลูกกลมมีมิติ
let SWIRL = null;
function swirlSprite() {
  if (SWIRL) return SWIRL; SWIRL = canvas(256, 256); const q = SWIRL.getContext('2d'); q.translate(128, 128); q.globalCompositeOperation = 'lighter'; q.lineCap = 'round';
  for (let i = 0; i < 5; i++) for (let n = 0; n < 9; n++) { const off = i * 1.2566 + (hash(i, n) - 0.5) * 0.7, len = 2.2 + hash(n, i) * 1.8; let px = 0, py = 0;
    for (let j = 0; j <= 22; j++) { const u = j / 22, an = off + u * len, rad = 10 + u * (88 + hash(i, n + 9) * 26), x = Math.cos(an) * rad, y = Math.sin(an) * rad; if (j) { q.globalAlpha = (1 - u) * 0.55; q.strokeStyle = n % 4 === 0 ? '#ffffff' : HCOL[i]; q.lineWidth = 1 + (1 - u) * (n % 3 ? 3 : 7); q.beginPath(); q.moveTo(px, py); q.lineTo(x, y); q.stroke(); } px = x; py = y; } }
  return SWIRL;
}
function mergeCharge(T, k, f, oy, r) {
  const t = S.t, x = 320, sw = swirlSprite(), squeeze = 1 - 0.5 * ease(f);
  // พื้นลานสะท้อนแสงห้าสี หินลอยขึ้น
  flush(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) { const an = t * 1.3 + i * 1.2566; glow(x + Math.cos(an) * 90, 262 + Math.sin(an) * 24, 74, HCOL[i], 0.4 * k); }
  flush(); g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 26; i++) { const u = (t * (0.35 + hash(i, 80) * 0.4) + hash(i, 81)) % 1, sx = 40 + hash(i, 82) * 560, px = lerp(sx, x, u * u), py = lerp(300 - hash(i, 83) * 40, oy, u * u), z = (2 + hash(i, 84) * 4) * (1 - u * 0.7); g.globalAlpha = k * Math.sin(u * Math.PI); g.save(); g.translate(px, py); g.rotate(t * 5 + i); g.fillStyle = '#2a1640'; g.fillRect(-z / 2, -z / 2, z, z); g.fillStyle = HCOL[i % 5]; g.fillRect(-z / 2, z / 2 - 1, z, 1); g.restore(); } g.globalAlpha = 1;
  // ลำแสงจากปากทั้งห้า พร้อมเส้นเกลียวไหลเข้าลูกกลาง
  if (T < LT.drop) for (const i of [0, 1, 2, 3, 4]) { const [hx, hy] = mouthOf(i), grow = ease((T - LT.charge - i * 0.12) / 0.6); if (grow <= 0) continue; breathBeam(i, hx, hy, x, oy, grow, 1);
    const L = Math.hypot(x - hx, oy - hy) || 1, nx = -(oy - hy) / L, ny = (x - hx) / L; g.globalCompositeOperation = 'lighter';
    for (const dir of [0, Math.PI]) { const p = []; for (let j = 0; j <= 20; j++) { const u = j / 20 * grow, a = Math.sin(u * 24 - t * 22 + dir + i) * (7 + 13 * u) * (1 - u * u * u); p.push([lerp(hx, x, u) + nx * a, lerp(hy, oy, u) + ny * a]); } poly(p, 3.4, HCOL[i] + 'aa'); poly(p, 1.1, '#ffffff'); }
    g.globalCompositeOperation = 'source-over'; }
  // แขนก้นหอยรอบนอกถูกดูดเข้า
  flush(); g.globalCompositeOperation = 'lighter'; g.save(); g.translate(x, oy);
  g.globalAlpha = 0.55 * k; g.rotate(t * 2.2); const R = r * 2.5 * squeeze; g.drawImage(sw, -R, -R, R * 2, R * 2); g.restore(); g.globalAlpha = 1;
  glow(x, oy, r * 3.1, '#8020ff', 0.8); glow(x, oy, r * 1.9, '#ff40b0', 0.7); flush();
  // ตัวลูกกลม: เงาเข้ม ขอบสว่าง ก้นหอยสองชั้นหมุนสวนกัน แกนขาว
  g.globalCompositeOperation = 'source-over';
  { const gr = g.createRadialGradient(x - r * 0.3, oy - r * 0.35, r * 0.1, x, oy, r * 1.08); gr.addColorStop(0, '#7a30c0'); gr.addColorStop(0.55, '#2a0858'); gr.addColorStop(0.86, '#4a10a0'); gr.addColorStop(0.95, '#e070ff'); gr.addColorStop(1, 'rgba(255,160,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, oy, r * 1.08, 0, 7); g.fill(); }
  g.save(); g.beginPath(); g.arc(x, oy, r, 0, 7); g.clip(); g.globalCompositeOperation = 'lighter';
  for (const [sp, sc, fy] of [[5.5, 1.15, 1], [-3.8, 0.85, -1]]) { g.save(); g.translate(x, oy); g.scale(fy, 1); g.rotate(t * Math.abs(sp)); g.drawImage(sw, -r * sc * 1.1, -r * sc * 1.1, r * 2.2 * sc, r * 2.2 * sc); g.restore(); }
  g.restore(); g.globalCompositeOperation = 'lighter';
  glow(x, oy, r * (0.85 + 0.1 * Math.sin(t * 31)), '#ffffff', 0.5 + 0.5 * k); flush(); g.globalCompositeOperation = 'lighter';
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, oy, r * (0.2 + 0.25 * ease(f)) * (1 + 0.12 * Math.sin(t * 40)), 0, 7); g.fill();
  // ประกายแฉกและสายฟ้าเกาะผิว วงโคจรเอียง
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.2, L = r * (1.6 + 0.5 * Math.sin(t * 9 + i)); g.globalAlpha = 0.6 * k; g.fillStyle = '#ffd8ff'; g.beginPath(); g.moveTo(x + Math.cos(a) * L, oy + Math.sin(a) * L); g.lineTo(x + Math.cos(a + 1.57) * 3, oy + Math.sin(a + 1.57) * 3); g.lineTo(x + Math.cos(a - 1.57) * 3, oy + Math.sin(a - 1.57) * 3); g.fill(); } g.globalAlpha = 1;
  for (let i = 0; i < 6; i++) { const a = hash(i, Math.floor(t * 16)) * 6.283, z = zig(x + Math.cos(a) * r * 0.9, oy + Math.sin(a) * r * 0.9, x + Math.cos(a + 0.5) * r * 1.9, oy + Math.sin(a + 0.5) * r * 1.9, 6, 9); poly(z, 2.8, HCOL[i % 5] + 'bb'); poly(z, 0.9, '#ffffff'); }
  for (let i = 0; i < 3; i++) { g.save(); g.translate(x, oy); g.rotate(i * 1.05 + t * (0.8 + i * 0.3)); g.strokeStyle = HCOL[[0, 2, 1][i]]; g.lineWidth = 2; g.globalAlpha = 0.85 * k; g.beginPath(); g.ellipse(0, 0, r * 1.45 * squeeze, r * 0.42 * squeeze, 0, 0, 7); g.stroke(); g.restore(); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
function breathBeam(k, hx, hy, tx, ty, grow, a) {
  const col = HCOL[k], t = S.t, ex = lerp(hx, tx, grow), ey = lerp(hy, ty, grow), L = Math.hypot(ex - hx, ey - hy) || 1, nx = -(ey - hy) / L, ny = (ex - hx) / L;
  g.globalCompositeOperation = 'lighter';
  for (const [w0, w1, c, al] of [[11, 34, col, 0.28], [7, 21, col, 0.55], [3.5, 10, col, 0.95], [1.6, 4.5, '#ffffff', 0.95]]) { const f = 1 + Math.sin(t * 34 + k + w1) * 0.14; g.globalAlpha = al * a; g.fillStyle = c; g.beginPath(); g.moveTo(hx + nx * w0 / 2, hy + ny * w0 / 2); g.lineTo(ex + nx * w1 * f / 2, ey + ny * w1 * f / 2); g.lineTo(ex - nx * w1 * f / 2, ey - ny * w1 * f / 2); g.lineTo(hx - nx * w0 / 2, hy - ny * w0 / 2); g.fill(); }
  g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 16; i++) { const u = (t * 2.2 + i * 0.0625 + k * 0.13) % 1, off = (hash(i, k) - 0.5) * (8 + u * 30), x = lerp(hx, ex, u) + nx * off, y = lerp(hy, ey, u) + ny * off; g.globalAlpha = a * (1 - u * 0.4);
    if (k === 2) { g.fillStyle = i % 2 ? '#d8f8ff' : col; g.save(); g.translate(x, y); g.rotate(t * 7 + i); g.beginPath(); g.moveTo(0, -5 - u * 4); g.lineTo(2.2, 0); g.lineTo(0, 5 + u * 4); g.lineTo(-2.2, 0); g.fill(); g.restore(); }
    else if (k === 3) { const r = 2 + u * 3; g.fillStyle = '#ffffff'; g.fillRect(x - r, y - 0.6, r * 2, 1.2); g.fillRect(x - 0.6, y - r, 1.2, r * 2); }
    else { g.fillStyle = k === 4 ? (i % 3 ? '#14001f' : '#ff60d0') : i % 3 ? col : '#fff4c0'; const r = 1.6 + u * (k === 1 ? 5 : 3.4); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }
  g.globalAlpha = 1;
  if (k === 0 || k === 4) for (let i = 0; i < 2; i++) { const z = zig(hx, hy, ex, ey, 9, 15); poly(z, 2.6, col + '99'); poly(z, 0.9, '#ffffff'); }
  glow(hx, hy, 26, col, a); glow(ex, ey, 44, col, a * grow); glow(ex, ey, 18, '#ffffff', a * grow);
}
function finaleFront() {
  if (!finale()) return; flush(); if (S.mode === 'win') winFront(S.mt); else loseFront(S.mt); flush();
}
// ความมืดกลืนลาน (แพ้) — วาดหลังตัวละคร
function finaleShade() {
  if (!finale()) return; flush(); const T = S.mt;
  const a = S.mode === 'lose' ? 0.36 * ease((T - LT.charge) / 3) + 0.34 * ease((T - LT.rise + 0.6) / 1.4) : 0.42 * ease((T - WT.orb) / 1) * (1 - 0.6 * ease((T - WT.strike) / 0.6)) * (1 - ease((T - WT.burst) / 0.3));
  if (a > 0.01) { g.fillStyle = `rgba(6,0,14,${a})`; g.fillRect(-10, -10, W + 20, H + 20); }
  if (S.mode === 'lose' && T > LT.rise) { const e = ease((T - LT.rise) / 1); for (let i = 0; i < 5; i++) { const [hx, hy] = headAt(i); for (const s of [-1, 1]) glow(hx + s * 8, hy - 10, 11 + Math.sin(S.t * 6 + i) * 2, '#ff2050', e); glow(hx, hy, 46, '#8020d0', 0.5 * e); } }
  flush();
}
function finaleBits() {
  if (!finale()) return; flush(); for (const b of FIN.bits) { if (b.halo) { glow(b.x, b.y, b.halo, b.c, b.life * 2.6); continue; } g.globalAlpha = clamp(b.life * 2); g.fillStyle = b.c; g.fillRect(b.x, b.y, b.s, b.s); } g.globalAlpha = 1; flush();
}
// กล้องซูม: พุ่งเข้าหาหัวที่กำลังถูกโค่น เข้าใกล้จุดปะทะ และขยับเข้าหามังกรตอนผงาด
const CAM = { x: 320, y: 180, z: 1, t: 0 };
function finaleZoom() {
  if (!finale()) { CAM.x = 320; CAM.y = 180; CAM.z = 1; if (cv.style.transform) cv.style.transform = ''; return; } const T = S.mt; let x = 320, y = 180, z = 1;
  if (S.mode === 'win') {
    if (T < WT.rage + 0.2) z = 1.12;
    WT.heads.forEach((at, k) => { if (T > at - 1.1 && T < at + 0.5) { const [hx, hy] = headAt(k); x = lerp(320, hx, 0.7); y = 150; z = 1.3; } });
    if (T > WT.orb && T < WT.clash) { y = 175; z = 1.16; } else if (T >= WT.clash && T < WT.pierce) { y = 190; z = 1.1 + 0.07 * clamp((T - 16) / 2); } else if (T >= WT.pierce && T < WT.sword) { y = 165; z = 1.14; } else if (T >= WT.sword && T < WT.strike) { y = 150; z = 1.04; } else if (T >= WT.strike && T < WT.burst) { y = 185; z = 1.26 - 0.16 * ease((T - WT.die) / 1.6); }
  } else { if (T > LT.charge && T < LT.drop) { y = 165; z = 1 + 0.14 * ease((T - LT.charge) / 4); } else if (T > LT.rise) { y = 150; z = 1 + 0.2 * ease((T - LT.rise) / 3); } }
  const dt = clamp(Math.abs(S.t - CAM.t), 0, 0.1), k = 1 - Math.exp(-dt * 7); CAM.t = S.t; CAM.x = lerp(CAM.x, x, k); CAM.y = lerp(CAM.y, y, k); CAM.z = lerp(CAM.z, z, k);
  // ซูมด้วย CSS ให้การ์ดจอขยายเอง ไม่ต้องคัดลอกทั้งจอทุกเฟรม
  const fx = clamp(CAM.x, 320 / CAM.z, 640 - 320 / CAM.z) / 640, fy = clamp(CAM.y, 180 / CAM.z, 360 - 180 / CAM.z) / 360;
  cv.style.transformOrigin = '0 0'; cv.style.transform = CAM.z < 1.004 ? '' : `translate(${(0.5 - fx * CAM.z) * 100}%, ${(0.5 - fy * CAM.z) * 100}%) scale(${CAM.z})`;
}
