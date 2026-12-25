'use strict';
// สกิลสวนกลับของนักเรียน 4 ธาตุ: รวมพลัง → น้ำแข็งแช่ → สายฟ้ารัว → อุกกาบาตเพลิง → เสาแสง (ชุบเพื่อน)
const CT = { ice: 2.0, freeze: 3.1, shatter: 4.5, bolt: 5.0, big: 6.3, fire: 7.0, dive: 8.1, hitFire: 8.7, light: 9.9, swords: 10.3, pillar: 11.2, heal: 11.5, end: 14.0 };
// แต่ละครั้งสลับลำดับธาตุ: ย้ายเวลาของทั้งชุดไปตามคิวใหม่ (ธาตุที่ไม่มีคนรอดถูกตัดออก)
const BASE = { ...CT, gather: 2.0 };
const SEG = [['bolt', 'big'], ['fire', 'dive', 'hitFire'], ['ice', 'freeze', 'shatter'], ['light', 'swords', 'pillar', 'heal']];   // สายฟ้า ไฟ น้ำแข็ง แสง
const SEGLEN = [2.0, 2.9, 3.0, 2.7], FINLEN = 2.4;
function schedule() {
  Object.assign(CT, BASE);
  const list = [0, 1, 2, 3].filter((e) => C.n[e]);
  do { for (let i = list.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [list[i], list[j]] = [list[j], list[i]]; } } while (list.length > 1 && list.join() === C.last);
  C.last = list.join(); C.order = list; C.shots = []; C.var = pickVariants();
  let at = BASE.gather;
  for (const e of list) { const keys = SEG[e], off = at - BASE[keys[0]]; for (const key of keys) CT[key] = BASE[key] + off; C.shots.push({ at, e, v: Math.random() * 3 | 0 }); at += SEGLEN[e]; }
  C.fin = S.phase >= 2 ? at : 0; if (C.fin) at += FINLEN;
  CT.end = at + 1.6; C.power = [1, 1.35, 1.8][S.phase - 1];
}
// มุมกล้อง [x, y, ซูม, เอียงองศา] ของแต่ละธาตุ สุ่มหนึ่งในสามแบบ
const SHOTS = [
  [[320, 120, 1.3, 0], [215, 140, 1.24, -2.5], [425, 140, 1.24, 2.5]],
  [[320, 175, 1.28, 0], [390, 165, 1.22, 3], [250, 165, 1.22, -3]],
  [[320, 150, 1.14, 0], [240, 170, 1.26, -2], [400, 130, 1.26, 2]],
  [[320, 130, 1.2, 0], [320, 230, 1.3, 0], [250, 150, 1.24, -2]],
];
const CCAM = { x: 320, y: 180, z: 1, r: 0, t: 0 };
function counterZoom() {
  if (S.mode !== 'counter') { C.view = null; CCAM.x = 320; CCAM.y = 180; CCAM.z = 1; CCAM.r = 0; return; }
  const T = S.mt; let x = 320, y = 180, z = 1, r = 0;
  if (T < CT.gather) { y = 215; z = 1 + 0.16 * ease(T / CT.gather); }
  else if (C.fin && T >= C.fin) { if (T < C.fin + 1.3) { y = 190; z = 1.06 + 0.1 * clamp((T - C.fin) / 1.3); } else if (T < C.fin + 2.2) z = 1.02; }
  else if (T < CT.end - 1.6) { const shot = [...C.shots].reverse().find((q) => T >= q.at); if (shot) [x, y, z, r] = SHOTS[shot.e][shot.v]; }
  x = 320 + (x - 320) * 0.25; y = 180 + (y - 180) * 0.4; z = 1 + (z - 1) * 0.25; r *= 0.35;   // ซูมแค่เบาๆ ต้องเห็นมังกรครบห้าหัวตลอดท่าสวน
  const dt = clamp(Math.abs(S.t - CCAM.t), 0, 0.1), k = 1 - Math.exp(-dt * 8); CCAM.t = S.t; CCAM.x = lerp(CCAM.x, x, k); CCAM.y = lerp(CCAM.y, y, k); CCAM.z = lerp(CCAM.z, z, k); CCAM.r = lerp(CCAM.r, r, k);
  if (CCAM.z < 1.004) { C.view = null; cv.style.transform = ''; return; }
  // ซูมเผื่อขอบตามมุมเอียง จะได้ไม่เห็นพื้นดำที่มุมจอ
  const Z = CCAM.z + Math.abs(CCAM.r) * 0.03, fx = clamp(CCAM.x, 320 / Z, 640 - 320 / Z) / 640, fy = clamp(CCAM.y, 180 / Z, 360 - 180 / Z) / 360;
  C.view = { x: fx * 640 - 320 / Z, y: fy * 360 - 180 / Z, s: 1 / Z };
  cv.style.transformOrigin = '0 0'; cv.style.transform = `translate(${(0.5 - fx * Z) * 100}%, ${(0.5 - fy * Z) * 100}%) scale(${Z}) translate(${fx * 100}%, ${fy * 100}%) rotate(${CCAM.r}deg) translate(${-fx * 100}%, ${-fy * 100}%)`;
}
// ท่าประสานตอนท้าย (เฟส 2 ขึ้นไป): ทุกธาตุยิงรวมที่กลางอกพร้อมกัน เฟส 3 มีวงระเบิดเพิ่ม
function fusionFx(T) {
  if (!C.fin || T < C.fin || T > C.fin + 2.3) return; const k = T - C.fin, big = S.phase >= 3;
  const grow = ease(k / 0.55), fade = 1 - clamp((k - 1.5) / 0.3), [tx, ty] = CHEST;
  if (k < 1.8) for (const e of C.order) { const sx = [96, 214, 426, 544][e], sy = e === 0 || e === 3 ? 214 : 268; flush(); breathBeam(e, sx, sy, tx, ty, grow, fade); g.globalAlpha = 1; glow(sx, sy, 34 * fade, HCOL[e], grow); glow(sx, sy, 12 * fade, '#ffffff', grow); }
  if (k < 1.5) { glow(tx, ty, 18 + 40 * ease(k / 1.4) * (big ? 1.4 : 1), '#ffffff', 0.7 * grow); for (let i = 0; i < (big ? 10 : 6); i++) { const a = hash(i, Math.floor(S.t * 18)) * 6.283, d = 40 + 90 * k / 1.4; poly(zig(tx, ty, tx + Math.cos(a) * d, ty + Math.sin(a) * d * 0.7, 6, 9), 1.6, HCOL[C.order[i % C.order.length]]); } }
  else { const u = clamp((k - 1.5) / 0.8); glow(tx, ty, 260 * ease(u * 2), '#ffffff', 1 - u); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < (big ? 5 : 2); i++) { const v = clamp(u * 1.5 - i * 0.12); if (v <= 0 || v >= 1) continue; g.globalAlpha = 1 - v; g.strokeStyle = HCOL[i % 4]; g.lineWidth = 9 * (1 - v) + 1; g.beginPath(); g.ellipse(tx, ty, 380 * ease(v), 220 * ease(v), 0, 0, 7); g.stroke(); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  flush();
}
const ORBX = [176, 272, 368, 464], ORBY = 190, CHEST = [320, 196];   // ลำดับธาตุ: สายฟ้า ไฟ น้ำแข็ง แสง
const C = { n: [0, 0, 0, 0], who: [], pops: [], bits: [], fired: {}, dmg: 0 };
const once = (id, at, fn) => { if (S.mt >= at && !C.fired[id]) { C.fired[id] = 1; fn(); } };
function counterStart() {
  if (finale() || S.mode === 'warn' || S.mode === 'strike' || S.mode === 'counter' || S.cine < CINE || S.full) return;
  C.who = mages.filter((m) => m.hp > 0); if (!C.who.length) return; C.n = [0, 1, 2, 3].map((e) => C.who.filter((m) => m.el === e).length);
  C.pops = []; C.bits = []; C.fired = {}; schedule(); C.total = 0; C.dmg = Math.max(3, window.FLOW_DMG ? window.FLOW_DMG(C.who, C.n) : Math.round(13 * C.who.length / mages.length)); if (S.boss <= 0) S.boss = 100;
  S.safes = []; S.hz = []; S.fx = []; mages.forEach((m) => { m.ice = 0; m.goal = null; }); setMode('counter'); S.msg = 'รวมพลังสวนกลับ!'; sfx('charge', { g: 0.9 }); if (!mute) SND.duck(0.6, 3);
}
// ตำแหน่งหัวมังกร (0–3 หัวข้าง, 4 หัวหน้า)
const headAt = (k) => (k === 4 ? dpt(B.front.x, B.front.y + B.front.rise) : dpt(B.heads[k].x, B.heads[k].y + B.heads[k].rise));
function banner(el, text) { const d = document.createElement('div'), c = ELEM[el]; pixText(d, text, { size: 24, colors: ['#ffffff', c.l, c.m], drop: '#10040c' }); C.ban = { img: d.firstChild, el, t: 0 }; }
function damage(share, x, y, colors) {
  let d = Math.max(1, Math.round(C.dmg * share)); d = Math.min(d, S.boss); S.boss -= d; C.total += d;
  const el = document.createElement('div'); pixText(el, '−' + d + '%', { size: 26, colors, drop: '#10040c' }); C.pops.push({ img: el.firstChild, x, y, t: 0 });
}
function burst(x, y, col, n, sp, g0 = 120) { n = Math.round(n * (C.power || 1)); for (let i = 0; i < n; i++) { const a = rand(0, 6.283), v = rand(sp * 0.3, sp); C.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, g: g0, life: rand(0.35, 0.9), c: col[i % col.length], s: rand(1.2, 3.4) }); } }
function counterUpdate(dt) {
  const T = S.mt, [nb, nf, ni, nl] = C.n;
  for (const p of C.pops) p.t += dt; C.pops = C.pops.filter((p) => p.t < 1.6);
  for (const b of C.bits) { b.life -= dt; if (b.bolt) continue; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.g * dt; } C.bits = C.bits.filter((b) => b.life > 0);
  S.shake = Math.max(S.shake, T < CT.gather ? 0.06 * T : 0); if (C.ban) C.ban.t += dt; for (const b of C.bits) if (b.shard) b.a += b.w * dt;
  // น้ำแข็ง: คลื่นน้ำค้างแข็ง → ผลึกผุดไล่ขึ้น → ผนึกทั้งตัว → แตกกระจาย
  if (ni) { once('i0', CT.ice, () => { banner(2, CNAME[2][C.var[2]]); sfx('icecrack', { g: 0.6, rate: 1.35 }); }); for (let i = 0; i < 4; i++) once('ic' + i, CT.ice + 0.35 + i * 0.18, () => { sfx('icecrack', { g: 0.4 + i * 0.08, rate: 1.2 - i * 0.08 }); S.shake = Math.max(S.shake, 0.3 + i * 0.1); });
    once('i1', CT.freeze, () => { sfx('icecrack', { g: 1, rate: 0.75 }); sfx('boom', { g: 0.5, rate: 1.3 }); S.freeze = CT.shatter - CT.freeze; S.hurt = 0.35; S.flash = 0.8; S.shake = 0.9; });
    once('i2', CT.shatter, () => { sfx('icecrack', { g: 1, rate: 1.1 }); sfx('boom', { g: 0.8, rate: 1.1 }); S.freeze = 0; S.hurt = 1; S.shake = 1.3; S.flash = 1;
      for (let i = 0; i < 90; i++) { const x = rand(50, 590), y = rand(40, 250); C.bits.push({ shard: rand(3, 11), x, y, vx: (x - 320) * rand(0.8, 2), vy: (y - 170) * rand(0.8, 2) - 60, g: 260, a: rand(0, 6), w: rand(-9, 9), life: rand(0.6, 1.2), c: ['#e8fbff', '#9fe8ff', '#43d4ff'][i % 3] }); } damage(0.15, 320, 120, ['#ffffff', '#bdf0ff', '#43d4ff']); }); }
  // สายฟ้า: พายุ → ฟาดรัว → สายฟ้าลูกโซ่ข้ามหัว → อสนีใหญ่
  if (nb) { once('bn', CT.bolt, () => { banner(0, CNAME[0][C.var[0]]); thunder(0.6); }); for (let i = 0; i < 8; i++) once('b' + i, CT.bolt + 0.2 + i * 0.13, () => { const k = [0, 1, 2, 3, 0, 3, 1, 2][i], [x, y] = headAt(k); C.bits.push({ bolt: 1, x, y, life: 0.3 }); sfx('bolt', { g: 0.55, rate: rand(0.9, 1.3), pan: (x - 320) / 400 }); S.shake = Math.max(S.shake, 0.4); S.flash = Math.max(S.flash, 0.3); S.hurt = Math.max(S.hurt, 0.45); burst(x, y, ['#ffffff', '#fff7a8', '#ffc91f'], 8, 130); });
    once('big', CT.big, () => { thunder(1); sfx('boom', { g: 0.9 }); S.hurt = 1; S.shake = 1.5; S.flash = 1; burst(...headAt(4), ['#ffffff', '#fff7a8', '#ffc91f'], 60, 280); damage(0.25, 250, 100, ['#fff7a8', '#ffd21f', '#e89a24']); }); }
  // ไฟ: ปักษาเพลิงก่อร่าง → บินวน → ดิ่งชนอก → ไฟลุกท่วม
  if (nf) { once('f0', CT.fire, () => { banner(1, CNAME[1][C.var[1]]); sfx('flame', { g: 0.9, rate: 0.8 }); sfx('erupt', { g: 0.4, rate: 1.3 }); }); once('fs', CT.dive, () => sfx('meteor', { g: 1, rate: 0.75 }));
    once('f1', CT.hitFire, () => { sfx('boom', { g: 1, rate: 0.85 }); sfx('flame', { g: 1 }); S.hurt = 1; S.shake = 1.8; S.flash = 1; burst(...CHEST, ['#ffffff', '#ffd24a', '#ff6a1a', '#c01808'], 120, 320, 160); voice('roar_face', { g: 0.85, duck: 0.4, rate: 1.12, stop: 2.4 }); damage(0.4, 390, 140, ['#fff4b0', '#ffb030', '#f0501c']); }); }
  // แสง: วงเวทสวรรค์ → ดาบแสงปักทุกหัว → เสาแสง + ชุบเพื่อน
  if (nl) { once('l0', CT.light, () => { banner(3, CNAME[3][C.var[3]]); sfx('portal', { g: 0.8, rate: 1.25 }); });
    for (let i = 0; i < 5; i++) once('sw' + i, CT.swords + i * 0.13 + 0.28, () => { const [x, y] = headAt([2, 0, 4, 1, 3][i]); sfx('meteor', { g: 0.35, rate: 1.8 }); sfx('bolt', { g: 0.4, rate: 1.6 }); S.shake = Math.max(S.shake, 0.6); S.flash = Math.max(S.flash, 0.35); S.hurt = Math.max(S.hurt, 0.6); burst(x, y, ['#ffffff', '#fff0b8', '#ffd65a'], 16, 160); });
    once('l1', CT.pillar, () => { sfx('erupt', { g: 0.6, rate: 1.4 }); sfx('boom', { g: 0.7, rate: 1.2 }); S.flash = 1; S.shake = 1.2; S.hurt = 1; damage(0.2, 320, 90, ['#ffffff', '#fff0b8', '#ffd65a']); });
    once('l2', CT.heal, () => { sfx('safe', { g: 1 }); let up = 0; const light = mages.some((m) => m.el === 3 && m.hp > 0), down = mages.filter((m) => m.hp <= 0).length; mages.forEach((m) => { if (light && m.hp <= 0) up++; if (light && m.hp < 2) { m.hp++; m.inv = 0; burst(m.x, m.y - 24, ['#ffffff', '#fff0b8', '#8dffc0'], 7, 40, -60); } }); C.up = up; if (up) S.msg = `แสงชุบชีวิตเพื่อน ${up} คน!`; else if (down) S.msg = 'ไม่มีธาตุแสงยืนอยู่ ชุบเพื่อนไม่ได้'; }); }
  if (C.fin) { once('fu', C.fin, () => { banner(3, S.phase >= 3 ? 'พลังราชันย์ผู้พิทักษ์!' : 'ผสานสี่ธาตุ!'); sfx('charge', { g: 0.9, rate: 1.25 }); });
    once('fuhit', C.fin + 1.5, () => { sfx('boom', { g: 1, rate: 0.7 }); thunder(1); S.flash = 1; S.shake = S.phase >= 3 ? 2.6 : 1.8; S.hurt = 1; voice('roar_face', { g: 0.9, duck: 0.4, rate: 0.95, stop: 1.6 }); burst(...CHEST, ['#ffffff', '#ffd65a', '#ff6a1a', '#9fe8ff'], 90, 360, 140); }); }
  once('end', CT.end - 1.6, () => { voice('roar_big', { g: 0.8, duck: 0.45, rate: 1.05, stop: 2.6 }); S.hurt = 1; S.shake = 1; { const el = document.createElement('div'); pixText(el, 'รวม −' + C.total + '%', { size: 26, colors: ['#ffffff', '#ffc0ee', '#ff5ac0'], drop: '#10040c' }); C.pops.push({ img: el.firstChild, x: 320, y: 140, t: 0, big: 2.1 }); } S.msg = `สวนสำเร็จ! พลังบอสเหลือ ${S.boss}%`; if (nf || nl) burst(320, 110, ['#ffffff', '#9fe8ff'], 40, 220); });
  if (T >= CT.end) { S.freeze = 0; C.pops = []; C.bits = []; C.ban = null; if (S.boss <= 0) { setMode('after'); startFinale('win'); } else if (phaseOf(S.boss) > S.phase) startPhase(phaseOf(S.boss)); else setMode('after'); }
}
let BALL = null;
function bakeBall() {   // ลูกอุกกาบาตเพลิงและหอกน้ำแข็ง อบครั้งเดียว
  if (BALL) return BALL; const ball = canvas(128, 128), q = ball.getContext('2d'), gr = q.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, '#fff0a0'); gr.addColorStop(0.5, '#ff8a1a'); gr.addColorStop(0.72, '#c81c08'); gr.addColorStop(1, '#60000000'); q.fillStyle = gr; q.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 26; i++) { const a = hash(i, 3) * 6.283, r = 10 + hash(i, 7) * 30; q.fillStyle = i % 3 ? '#4a0c04aa' : '#fff6c0'; q.beginPath(); q.arc(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 2 + hash(i, 9) * 5, 0, 7); q.fill(); }
  const lance = canvas(240, 64), l = lance.getContext('2d'), poly2 = (pts, c) => { l.fillStyle = c; l.beginPath(); pts.forEach(([x, y], i) => (i ? l.lineTo(x, y) : l.moveTo(x, y))); l.fill(); };
  poly2([[236, 32], [150, 6], [20, 22], [2, 32], [20, 42], [150, 58]], '#1a7fd0'); poly2([[236, 32], [150, 6], [40, 26], [40, 32]], '#d8f8ff'); poly2([[236, 32], [150, 58], [40, 38], [40, 32]], '#43d4ff'); poly2([[236, 32], [120, 28], [60, 32], [120, 36]], '#ffffff');
  for (const [x, s] of [[110, -1], [80, 1], [150, 1], [140, -1]]) poly2([[x, 32 + s * 18], [x - 34, 32 + s * 31], [x - 14, 32 + s * 12]], '#8fe4ff');
  return (BALL = { ball, lance });
}
function orb(e, x, y, r, t) {
  const c = ELEM[e]; g.fillStyle = 'rgba(6,0,20,0.6)'; g.beginPath(); g.arc(x, y, r * 2.1, 0, 7); g.fill(); g.fillStyle = c.m; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - r * 0.2, y - r * 0.25, r * 0.45, 0, 7); g.fill(); glow(x, y, r * 3.2, c.m, 0.9); glow(x, y, r * 1.3, '#ffffff', 0.55); flush();
  g.save(); g.translate(x, y); g.strokeStyle = c.l; g.lineWidth = 1.8; for (let i = 0; i < 2; i++) { g.save(); g.rotate(t * (i ? -2.4 : 1.8) + e); g.beginPath(); g.ellipse(0, 0, r * (1.7 + i * 0.5), r * (0.6 + i * 0.35), 0, 0, 7); g.stroke(); g.restore(); } g.restore();
}
function counterDraw() {
  if (S.mode !== 'counter') return; const T = S.mt, t = S.t, [nb, nf, ni, nl] = C.n, A = bakeBall();
  const dim = 0.34 * clamp(T / 0.8) * (1 - clamp((T - CT.end + 1) / 1)); g.fillStyle = `rgba(3,2,20,${dim})`; if (T < CT.gather) g.fillRect(-10, -10, W + 20, H + 20);
  // สายพลังจากนักเรียนแต่ละคนขึ้นไปรวมเป็นลูกแก้วธาตุ
  const fill = clamp(T / CT.gather), used = [CT.big, CT.fire + 0.2, CT.ice + 0.2, CT.swords];
  if (T < CT.gather + 0.3) { g.globalCompositeOperation = 'lighter'; C.who.forEach((m, i) => { const c = ELEM[m.el], tx = ORBX[m.el], at = (k) => { const u = 1 - k; return [u * u * m.x + 2 * u * k * (m.x + (tx - m.x) * 0.2) + k * k * tx, u * u * (m.y - 46) + 2 * u * k * (ORBY - 44) + k * k * ORBY]; };
      for (let j = 0; j < 3; j++) { const k = (t * 1.5 + j / 3 + i * 0.17) % 1, p = at(k), q = at(Math.max(0, k - 0.09)); g.strokeStyle = j ? c.m : c.l; g.lineWidth = 1.2 + k * 1.6; g.globalAlpha = 0.9 * clamp(T * 2) * clamp((CT.ice + 0.3 - T) * 3); g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(p[0], p[1]); g.stroke(); }
      glow(m.x, m.y - 44, 10, c.m, 0.8 * clamp((CT.gather - T) * 2)); }); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  for (let e = 0; e < 4; e++) if (C.n[e] && T < used[e]) orb(e, ORBX[e], ORBY + Math.sin(t * 4 + e) * 3, (6 + C.n[e] * 1.25) * ease(fill) * (1 + 0.08 * Math.sin(t * 16 + e)), t);
  if (ni) iceFx(T, t); if (nb) stormFx(T, t); if (nf) phoenixFx(T, t); if (nl) holyFx(T, t);
  fusionFx(T); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  if (nl && T >= CT.heal && T < CT.heal + 1.8) { const k = (T - CT.heal) / 1.8; g.fillStyle = '#eafff2'; for (const m of mages) for (let i = 0; i < 2; i++) { const q = (k * 1.6 + i * 0.5 + m.ph) % 1, x = m.x + Math.sin(m.ph * 3 + i * 4) * 9, y = m.y - 14 - q * 44; g.globalAlpha = (1 - q) * (1 - k); g.fillRect(x - 3, y - 1, 7, 2); g.fillRect(x - 1, y - 3, 2, 7); } g.globalAlpha = 1; for (const m of mages) glow(m.x, m.y - 22, 20, '#8dffc0', 0.6 * (1 - k)); }
  // สายฟ้ารัวและเศษประกาย
  for (const b of C.bits) if (b.bolt) { const a = clamp(b.life / 0.2), z = zig(ORBX[0], ORBY, b.x, b.y, 11, 20); poly(z, 9, `rgba(255,190,30,${0.35 * a})`); poly(z, 3.6, `rgba(255,232,110,${a})`); poly(z, 1.3, `rgba(255,255,255,${a})`); g.globalAlpha = a; g.drawImage(BOLT[(b.x | 0) % 8], b.x - 45, -12, 90, b.y + 20); g.globalAlpha = 1; glow(b.x, b.y, 56, '#ffc91f', a); }
    else if (b.shard) { g.globalAlpha = clamp(b.life * 2); g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.c; g.beginPath(); g.moveTo(0, -b.shard); g.lineTo(b.shard * 0.45, 0); g.lineTo(0, b.shard * 0.7); g.lineTo(-b.shard * 0.35, 0); g.fill(); g.restore(); }
    else { g.globalAlpha = clamp(b.life * 2.4); g.fillStyle = b.c; g.fillRect(b.x, b.y, b.s, b.s); } g.globalAlpha = 1; flush();
  const V = C.view || { x: 0, y: 0, s: 1 };
  if (C.ban && C.ban.t < 1.7) { g.save(); g.translate(V.x, V.y); g.scale(V.s, V.s); const p = C.ban.t, img = C.ban.img, a = clamp(p * 6) * clamp((1.7 - p) * 3), x = 320 - (1 - ease(p * 4)) * 240; g.globalAlpha = 0.72 * a; g.fillStyle = '#08021a'; g.fillRect(-10, 322, W + 20, 30); g.fillStyle = ELEM[C.ban.el].m; g.fillRect(-10, 321, W + 20, 2); g.fillRect(-10, 351, W + 20, 2); g.globalAlpha = a; g.drawImage(img, x - img.width * 0.55, 337 - img.height * 0.55, img.width * 1.1, img.height * 1.1); g.globalAlpha = 1; g.restore(); }
}
// ตัวเลขความเสียหายและหลอดพลังบอส
const PHIMG = {};
function bossBar() {
  if (S.cine < CINE || S.full || S.mode === 'warn') return; const x = 208, y = 6, w = 224;
  S.bossShow = lerp(S.bossShow === undefined ? S.boss : S.bossShow, S.boss, 0.06);
  g.fillStyle = '#10021c'; g.fillRect(x - 3, y - 3, w + 6, 13); g.fillStyle = '#ffd97a'; g.fillRect(x - 2, y - 2, w + 4, 11); g.fillStyle = '#1a0626'; g.fillRect(x, y, w, 7);
  g.fillStyle = '#ffffff'; g.fillRect(x, y, w * S.bossShow / 100, 7); g.fillStyle = '#c0208c'; g.fillRect(x, y, w * S.boss / 100, 7); g.fillStyle = '#ff7ad0'; g.fillRect(x, y, w * S.boss / 100, 2);
  g.fillStyle = '#10021c'; for (let i = 1; i < 3; i++) g.fillRect(x + w * i / 3 - 1, y, 2, 7);
  { if (!PHIMG[S.phase]) { const el = document.createElement('div'); pixText(el, 'เฟส ' + S.phase, { size: 13, colors: WHITE, drop: '#10040c' }); PHIMG[S.phase] = el.firstChild; } const im = PHIMG[S.phase]; g.drawImage(im, x - im.width - 6, y + 4 - im.height / 2); }
  const P = C.view || { x: 0, y: 0, s: 1 };
  for (const p of C.pops) { const k = p.t / 1.6, s = (p.big || 1.45) + 0.9 * Math.max(0, 1 - p.t * 6); g.globalAlpha = clamp((1 - k) * 2.5); g.drawImage(p.img, clamp(p.x, P.x + 70 * P.s, P.x + (W - 70) * P.s) - p.img.width * s / 2, Math.max(P.y + 42 * P.s, p.y - k * 34) - p.img.height * s / 2, p.img.width * s, p.img.height * s); } g.globalAlpha = 1;
}

// ---------- น้ำแข็ง ----------
function iceFx(T, t) {
  if (T < CT.ice || T > CT.shatter + 0.3) return; const F = bakeFx(), k = T - CT.ice;
  const frost = clamp(k / 1.1) * clamp((CT.shatter + 0.3 - T) / 0.3);
  g.fillStyle = `rgba(120,200,255,${0.2 * frost})`; g.fillRect(-10, -10, W + 20, H + 20);
  // คลื่นแข็งบนพื้นจากหน้าลานเข้าหามังกร และผลึกยักษ์ผุดไล่ตามสองข้าง
  if (C.var[2]) iceAlt(C.var[2], T, t);
  if (!C.var[2] && T < CT.shatter) { for (let i = 0; i < 3; i++) { const z = clamp(k * 1.3 - i * 0.22); if (z > 0 && z < 1) { g.globalAlpha = 1 - z; g.strokeStyle = '#d8f8ff'; g.lineWidth = 4 - i; g.beginPath(); g.ellipse(320, 320, 340 * z, 130 * z, 0, Math.PI, Math.PI * 2); g.stroke(); } } g.globalAlpha = 1;
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const at = 0.25 + i * 0.1, up = ease((k - at) / 0.22); if (up <= 0) continue; const x = 320 + s * (268 - i * 33), y = 322 - i * 15, h = (58 + i * 13) * up * (1 + 0.06 * Math.sin(i * 9)), w = h * 0.46; g.save(); g.translate(x, y); g.rotate(-s * (0.3 - i * 0.02)); g.drawImage(F.spike[(i + (s > 0 ? 1 : 0)) % 3], -w / 2, -h, w, h); g.drawImage(F.spike[(i + 2) % 3], -w * 0.95, -h * 0.55, w * 0.7, h * 0.55); g.restore(); glow(x, y - h * 0.5, h * 0.45, '#43d4ff', 0.5); } }
  // ธารน้ำค้างแข็งพุ่งจากลูกแก้ว
  if (!C.var[2] && T < CT.freeze + 0.2) for (const hk of [0, 1, 2, 3, 4]) { const [hx, hy] = headAt(hk), reach = clamp((k - 0.5) / 0.5); if (reach <= 0) continue; g.globalCompositeOperation = 'lighter'; for (let j = 0; j < 9; j++) { const q = ((t * 2.2 + j / 9 + hk * 0.3) % 1) * reach, x = lerp(ORBX[2], hx, q) + Math.sin(q * 9 + j) * 14 * q, y = lerp(ORBY, hy, q) - Math.sin(q * Math.PI) * 36, r = 5 + q * 17; g.globalAlpha = 0.55; g.drawImage(glowSprite('#7fdcff'), x - r, y - r, r * 2, r * 2); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  // ผนึก: ธารน้ำแข็งใสก้อนใหญ่ครอบทั้งตัว แล้วร้าว
  if (T >= CT.freeze && T < CT.shatter) { const up = ease((T - CT.freeze) / 0.3); g.globalAlpha = 0.5 * up;
    for (const [x, y, h, a] of [[320, 262, 230, 0], [252, 260, 190, -0.32], [388, 260, 190, 0.32], [176, 250, 168, -0.55], [464, 250, 168, 0.55], [104, 232, 130, -0.8], [536, 232, 130, 0.8]]) { g.save(); g.translate(x, y); g.rotate(a); const hh = h * up, w = h * 0.42; g.drawImage(F.spike[(x | 0) % 3], -w / 2, -hh, w, hh); g.restore(); }
    g.globalAlpha = 0.9 * up; for (const hk of [0, 1, 2, 3, 4]) { const [hx, hy] = headAt(hk); for (let j = -1; j <= 1; j++) { const h = 58 - Math.abs(j) * 16, w = h * 0.5; g.drawImage(F.spike[(hk + j + 3) % 3], hx + j * 24 - w / 2, hy + 46 - h, w, h); } glow(hx, hy, 40, '#8fe4ff', 0.5); } g.globalAlpha = 1;
    const cr = clamp((T - CT.shatter + 0.65) / 0.65); if (cr > 0) { for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3, n = 3 + (cr * 7 | 0); let x = 320, y = 140; g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); for (let j = 1; j <= n; j++) { x += Math.cos(a) * 24 + (hash(i, j) - 0.5) * 22; y += Math.sin(a) * 13 + (hash(j, i) - 0.5) * 18; g.lineTo(x, y); } g.stroke(); } glow(320, 140, 60 + cr * 130, '#ffffff', cr * 0.8); } }
  // เกล็ดหิมะหมุนรอบจอ
  g.strokeStyle = '#eafcff'; g.lineWidth = 1; for (let i = 0; i < 40; i++) { const x = (i * 83 + t * (90 + i % 5 * 30)) % 700 - 30, y = (i * 47 + t * (40 + i % 7 * 12) + Math.sin(t * 3 + i) * 12) % 340, r = 1.5 + i % 4; g.globalAlpha = frost * 0.9; g.beginPath(); for (let j = 0; j < 3; j++) { const a = j * 1.047 + t * 2 + i; g.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.stroke(); } g.globalAlpha = 1;
}
// ---------- สายฟ้า ----------
let CLOUD = null;
function cloudSprite() { if (!CLOUD) { CLOUD = canvas(256, 96); const q = CLOUD.getContext('2d'); for (let i = 0; i < 46; i++) { const x = 30 + hash(i, 1) * 196, y = 30 + hash(i, 2) * 36, r = 14 + hash(i, 3) * 22, gr = q.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, i % 3 ? '#1a1430' : '#3a2c62'); gr.addColorStop(1, '#0a061800'); q.fillStyle = gr; q.fillRect(x - r, y - r, r * 2, r * 2); } } return CLOUD; }
function stormFx(T, t) {
  if (T < CT.bolt || T > CT.big + 0.7) return; const a = clamp((T - CT.bolt) / 0.3) * clamp((CT.big + 0.7 - T) / 0.4), cl = cloudSprite();
  g.fillStyle = `rgba(4,2,26,${0.34 * a})`; g.fillRect(-10, -10, W + 20, H + 20);
  g.globalAlpha = a; for (let i = 0; i < 7; i++) { const x = ((i * 137 + t * (30 + i * 9)) % 860) - 180; g.drawImage(cl, x, -34 + (i % 3) * 9, 250, 92); } g.globalAlpha = 1;
  const arc = (p, q, w) => { const z = zig(p[0], p[1], q[0], q[1], 9, 15); poly(z, w * 3, `rgba(255,190,30,${0.34 * a})`); poly(z, w, `rgba(255,240,140,${a})`); poly(z, w * 0.35, `rgba(255,255,255,${a})`); };
  if (C.var[0]) boltAlt(C.var[0], T, t, a);
  if (!C.var[0] && T > CT.bolt + 0.5) { const hs = [2, 0, 4, 1, 3]; for (let i = 0; i < 4; i++) if (Math.random() < 0.85) arc(headAt(hs[i]), headAt(hs[i + 1]), 2.4); for (const hk of hs) { const [hx, hy] = headAt(hk); glow(hx, hy, 40, '#ffd21f', 0.6 * a); for (let j = 0; j < 2; j++) arc([hx, hy], [hx + rand(-46, 46), hy + rand(-40, 40)], 1.3); } }
  if (T >= CT.big - 0.35 && T < CT.big) { const k = (T - CT.big + 0.35) / 0.35; glow(320, 10, 40 + 90 * k, '#fff7a8', k); for (let i = 0; i < 8; i++) arc([rand(20, 620), rand(0, 50)], [320, 14], 1.6); }
  if (T >= CT.big && T < CT.big + 0.45) { const k = (T - CT.big) / 0.45, to = [headAt(4)[0], 232]; g.globalCompositeOperation = 'lighter'; const w = 46 * (1 - k); g.fillStyle = `rgba(255,220,80,${0.4 * (1 - k)})`; g.fillRect(to[0] - w, -10, w * 2, to[1] + 10); g.globalCompositeOperation = 'source-over'; for (let i = 0; i < 3; i++) arc([320 + rand(-30, 30), -10], to, 9 * (1 - k) + 1); for (let i = 0; i < 9; i++) { const an = Math.PI * (i / 8); arc(to, [to[0] + Math.cos(an) * 230 * (0.3 + k), to[1] + Math.sin(an) * 60], 2); } const r = 30 + k * 320; g.globalAlpha = 1 - k; g.drawImage(RING, to[0] - r, to[1] - r * 0.3, r * 2, r * 0.6); g.globalAlpha = 1; glow(to[0], to[1], 150, '#ffe060', 1 - k); }
}
// ---------- ไฟ: ปักษาเพลิง ----------
let WING = null;
function wingSprite() { if (!WING) { WING = canvas(260, 190); const q = WING.getContext('2d');   // ปีกขวา โคนที่ (10,110)
  for (const [col, sc] of [['#8a1006', 1], ['#e0300c', 0.86], ['#ff7a10', 0.68], ['#ffc020', 0.46], ['#fff2a0', 0.26]]) { q.fillStyle = col; for (let i = 0; i < 9; i++) { const a = -0.95 + i * 0.17, len = (238 - i * 13) * sc * (i % 2 ? 0.9 : 1), bx = 10 + i * 5, by = 110 + i * 3, ex = bx + Math.cos(a) * len, ey = by + Math.sin(a) * len * 0.72; q.beginPath(); q.moveTo(bx, by - 12 * sc); q.quadraticCurveTo(bx + (ex - bx) * 0.55, by + (ey - by) * 0.55 - 26 * sc, ex, ey); q.quadraticCurveTo(bx + (ex - bx) * 0.45, by + (ey - by) * 0.45 + 18 * sc, bx, by + 14 * sc); q.fill(); } } } return WING; }
function drawPhoenix(x, y, s, flap, ang, t) {
  const F = bakeFx(), w = wingSprite(); g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
  g.globalAlpha = 0.95; for (let i = 0; i < 5; i++) { g.save(); g.rotate((i - 2) * 0.22 + Math.sin(t * 7 + i) * 0.08); g.scale(1, -1); g.drawImage(F.flame[(i + (t * 14 | 0)) % 8], -15, -150 - (2 - Math.abs(i - 2)) * 24, 30, 140 + (2 - Math.abs(i - 2)) * 26); g.restore(); }
  for (const d of [-1, 1]) { g.save(); g.scale(d, 1); g.translate(6, -6); g.rotate(flap); g.drawImage(w, -10, -110, 260, 190); g.restore(); }
  g.globalAlpha = 1; const body = (col, k) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, -46 * k); g.quadraticCurveTo(22 * k, -14 * k, 12 * k, 20 * k); g.quadraticCurveTo(4 * k, 40 * k, 0, 56 * k); g.quadraticCurveTo(-4 * k, 40 * k, -12 * k, 20 * k); g.quadraticCurveTo(-22 * k, -14 * k, 0, -46 * k); g.fill(); };
  body('#c02808', 1); body('#ff9a18', 0.72); body('#fff0a0', 0.42);
  g.fillStyle = '#ffd040'; g.beginPath(); g.ellipse(0, -52, 11, 14, 0, 0, 7); g.fill(); for (const d of [-1, 0, 1]) { g.fillStyle = '#ff6a10'; g.beginPath(); g.moveTo(d * 7, -62); g.quadraticCurveTo(d * 20, -88, d * 13, -102 + Math.abs(d) * 14); g.quadraticCurveTo(d * 4, -80, d * 2, -62); g.fill(); } g.fillStyle = '#ffffff'; for (const d of [-1, 1]) g.fillRect(d * 5 - 2, -56, 4, 3); g.fillStyle = '#fff6c0'; g.beginPath(); g.moveTo(-4, -46); g.lineTo(4, -46); g.lineTo(0, -34); g.fill();
  g.restore();
}
function phoenixFx(T, t) {
  if (C.var[1] && T >= CT.fire && T < CT.hitFire) fireAlt(C.var[1], T, t);
  if (!C.var[1] && T >= CT.fire && T < CT.hitFire) { const born = ease((T - CT.fire) / 0.6), fly = clamp((T - CT.fire - 0.55) / (CT.dive - CT.fire - 0.55)), dive = clamp((T - CT.dive) / (CT.hitFire - CT.dive));
    g.fillStyle = `rgba(40,4,0,${0.34 * born})`; g.fillRect(-10, -10, W + 20, H + 20);
    let x, y, s, ang = 0; if (dive <= 0) { x = lerp(ORBX[1], 320, ease(fly)) - Math.sin(fly * Math.PI) * 170; y = lerp(ORBY, 62, ease(fly)); s = 0.15 + born * 0.55 + fly * 0.3; ang = Math.sin(fly * Math.PI) * -0.5; }
    else { const k = dive * dive; x = 320; y = lerp(62, CHEST[1], k) - Math.sin(Math.min(1, dive * 2.2) * Math.PI) * 34; s = 1 + 0.3 * k; ang = Math.PI * ease(dive * 1.8); }
    glow(x, y, 170 * s, '#ff6a10', 0.85); flush(); drawPhoenix(x, y, s, dive > 0.2 ? 0.55 : Math.sin(t * 11) * 0.42 - 0.08, ang, t); glow(x, y, 60 * s, '#ffe070', 0.7);
    if (Math.random() < 0.9) for (let i = 0; i < 4; i++) C.bits.push({ x: x + rand(-90, 90) * s, y: y + rand(-30, 50) * s, vx: rand(-30, 30), vy: rand(10, 70), g: 30, life: rand(0.3, 0.7), c: ['#fff0a0', '#ffa020', '#ff4a10'][i % 3], s: rand(1.5, 3.5) }); }
  if (T >= CT.hitFire && T < CT.hitFire + 1.15) { const k = (T - CT.hitFire) / 1.15, F = bakeFx(), e = 1 - (1 - k) ** 3;
    g.globalAlpha = clamp((1 - k) * 1.5); for (let i = 0; i < 13; i++) { const x = 320 + (i - 6) * 40 * (0.35 + e * 0.75), h = (170 - Math.abs(i - 6) * 13) * Math.sin(Math.min(1, k * 1.5 + 0.25) * Math.PI) * (0.85 + hash(i, 5) * 0.3); if (h > 4) g.drawImage(F.flame[(i + (t * 14 | 0)) % 8], x - 30, 262 - h, 60, h); }
    for (const hk of [0, 1, 2, 3, 4]) { const [hx, hy] = headAt(hk); g.drawImage(F.flame[(hk * 3 + (t * 14 | 0)) % 8], hx - 20, hy - 52, 40, 76); } g.globalAlpha = 1;
    for (const m of [1, 0.66]) { const r = 20 + e * 390 * m; g.globalAlpha = 1 - k; g.drawImage(RING, CHEST[0] - r, CHEST[1] - r * 0.55, r * 2, r * 1.1); } g.globalAlpha = 1; glow(...CHEST, 120 + e * 210, '#ff7a10', 1 - k); glow(...CHEST, 90 + e * 60, '#ffffff', 1 - k * 2.4); }
}
// ---------- แสง: วงเวทสวรรค์ ดาบแสง และเสาแสง ----------
let SWORD = null, HALOC = null;
function holySprites() { if (SWORD) return; SWORD = canvas(80, 260); const q = SWORD.getContext('2d'), P = (pts, c) => { q.fillStyle = c; q.beginPath(); pts.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.fill(); };
  const gr = q.createRadialGradient(40, 140, 4, 40, 140, 120); gr.addColorStop(0, '#ffe89088'); gr.addColorStop(1, '#ffe89000'); q.fillStyle = gr; q.fillRect(0, 0, 80, 260);
  P([[40, 256], [26, 214], [28, 72], [40, 66], [52, 72], [54, 214]], '#e8a820'); P([[40, 250], [31, 212], [33, 72], [40, 68]], '#fff8d0'); P([[40, 250], [49, 212], [47, 72], [40, 68]], '#ffd858'); P([[37, 76], [43, 76], [41, 230], [39, 230]], '#ffffff');
  P([[8, 58], [30, 64], [40, 56], [50, 64], [72, 58], [56, 76], [24, 76]], '#f0b828'); P([[35, 24], [45, 24], [44, 58], [36, 58]], '#a86c10'); P([[40, 4], [50, 18], [40, 30], [30, 18]], '#ffffff');
  HALOC = canvas(480, 480); const h = HALOC.getContext('2d'); h.translate(240, 240); h.strokeStyle = '#ffe070'; for (const [r, w] of [[232, 5], [214, 1.5], [160, 3], [66, 2]]) { h.lineWidth = w; h.beginPath(); h.arc(0, 0, r, 0, 7); h.stroke(); }
  h.lineWidth = 2; for (const off of [0, Math.PI / 4]) { h.beginPath(); for (let i = 0; i <= 4; i++) { const a = i * Math.PI / 2 + off; h.lineTo(Math.cos(a) * 214, Math.sin(a) * 214); } h.stroke(); } h.fillStyle = '#fff6c0'; for (let i = 0; i < 24; i++) { h.save(); h.rotate(i * Math.PI / 12); h.fillRect(-2.5, -228, 5, 11); if (i % 2) h.fillRect(-7, -190, 14, 3); h.fillRect(-1.5, -154, 3, 90); h.restore(); } }
function holyFx(T, t) {
  if (T < CT.light || T > CT.pillar + 1.7) return; holySprites(); const a = clamp((T - CT.light) / 0.4) * clamp((CT.pillar + 1.7 - T) / 0.5);
  g.fillStyle = `rgba(20,10,50,${0.3 * a})`; g.fillRect(-10, -10, W + 20, H + 20);
  const grow = ease((T - CT.light) / 0.55); g.save(); g.translate(320, 34); g.scale(1, 0.3); g.rotate(t * 0.8); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.9 * a; g.drawImage(HALOC, -300 * grow, -300 * grow, 600 * grow, 600 * grow); g.rotate(-t * 2.1); g.globalAlpha = 0.55 * a; g.drawImage(HALOC, -170 * grow, -170 * grow, 340 * grow, 340 * grow); g.restore(); glow(320, 34, 180 * grow, '#ffe890', 0.6 * a);
  if (C.var[3]) holyAlt(C.var[3], T, t, a); else [2, 0, 4, 1, 3].forEach((hk, i) => { const start = CT.swords + i * 0.13; if (T < start || T > CT.pillar + 0.9) return; const fall = clamp((T - start) / 0.28), [hx, hy] = headAt(hk), y = lerp(-150, hy + 16, fall * fall), x = lerp(320 + (hx - 320) * 0.55, hx, fall), h = hk === 4 ? 170 : 132, w = h * 0.31;
    g.globalAlpha = a; g.drawImage(SWORD, x - w / 2, y - h, w, h); if (fall < 1) { g.globalAlpha = 0.45; g.drawImage(SWORD, x - w / 2, y - h - 36, w, h); } g.globalAlpha = 1; glow(x, y, fall < 1 ? 26 : 44, '#ffe070', 0.9 * a);
    if (fall >= 1) { const q = clamp((T - start - 0.28) / 0.4); if (q < 1) { g.globalAlpha = 1 - q; const r = 12 + q * 66; g.drawImage(RING, x - r, y - r * 0.45, r * 2, r * 0.9); g.globalAlpha = 1; } } });
  if (T >= CT.pillar && T < CT.pillar + 1.6) { const k = (T - CT.pillar) / 1.6, al = clamp(k * 8) * clamp((1 - k) * 3), w = 92 * ease(k * 5) * (1 + 0.06 * Math.sin(t * 40)); g.globalCompositeOperation = 'lighter';
    for (const [m, col] of [[2, `rgba(255,190,60,${0.14 * al})`], [1, `rgba(255,225,130,${0.28 * al})`], [0.3, `rgba(255,255,240,${0.85 * al})`]]) { g.fillStyle = col; g.fillRect(320 - w * m, -10, w * m * 2, 262); g.beginPath(); g.ellipse(320, 252, w * m, w * m * 0.3, 0, 0, 7); g.fill(); }
    g.strokeStyle = '#fff6c0'; g.lineWidth = 1.5; for (let i = 0; i < 24; i++) { const x = 320 + Math.sin(i * 12.9) * w * 2, y = 260 - ((t * (160 + i * 13) + i * 57) % 280); g.globalAlpha = al; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 16); g.stroke(); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 3; i++) { const z = (k * 2 + i / 3) % 1, r = 20 + z * 320; g.globalAlpha = (1 - z) * al; g.drawImage(RING, 320 - r, 252 - r * 0.3, r * 2, r * 0.6); } g.globalAlpha = 1; glow(320, 130, 170, '#ffe890', al); }
}
