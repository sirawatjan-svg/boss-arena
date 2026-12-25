'use strict';
// ท่าของมังกรทั้ง 5 หัว · โหลดก่อน game.js (เรียกใช้ตัวแปรของเกมเฉพาะตอนเล่น) · จอมือถือใช้แค่ drawHazard
const SKILLS = [
  { id: 'bolt', head: 0, name: 'สายฟ้าพิพากษา', short: 'ฟ้าผ่า', warn: (n) => `รีบเข้าวงสีเขียว! ฟ้าจะผ่าใน ${n} วินาที`, verb: 'ฟ้าจะผ่าใน', hit: 'โดนฟ้าผ่า!', tip: 'วิ่งเข้าวงสีเขียว!', safeTip: 'เข้าวงแล้ว ยืนไว้!' },
  { id: 'fire', head: 1, name: 'เพลิงอเวจีประทุ', short: 'ไฟประทุ', warn: (n) => `หนีออกจากวงแดง! เพลิงจะประทุใน ${n} วินาที`, verb: 'ไฟจะประทุใน', hit: 'โดนไฟคลอก!', tip: 'ออกจากวงแดง!', safeTip: 'ตรงนี้ปลอดภัย' },
  { id: 'ice', head: 2, name: 'เหมันต์แช่แข็ง', short: 'น้ำแข็ง', warn: (n) => `หาพื้นที่ไม่มีเกล็ดน้ำแข็ง! อีก ${n} วินาที`, verb: 'น้ำแข็งจะมาใน', hit: 'ถูกแช่แข็ง!', tip: 'หลบพื้นสีฟ้า!', safeTip: 'ตรงนี้ปลอดภัย' },
  { id: 'star', head: 3, name: 'ฝนดาวตก', short: 'ดาวตก', warn: (n) => `เป้าเล็งตามตัว! วิ่งหนีเมื่อเป้าเป็นสีแดง ${n}`, verb: 'ดาวจะตกใน', hit: 'โดนดาวตก!', tip: 'หนีออกจากเป้า!', safeTip: 'ตรงนี้ปลอดภัย' },
  { id: 'void', head: 4, name: 'รัตติกาลกลืนสนาม', short: 'ความมืด', warn: (n) => `หลุมดำ! โดนดูดล้มทันที เข้าวงแสง ${n}`, verb: 'ความมืดจะกลืนใน', hit: 'ถูกความมืดกลืน!', tip: 'โดนดูด = ล้มทันที!', safeTip: 'อยู่ในแสง ปลอดภัย' },
];
// ---------- รูปร่างพื้นอันตราย: พิกัด u,v = เทียบกับรัศมีสนาม ----------
const TAU2 = Math.PI * 2;
const uv = (x, y) => [(x - FLOOR.cx) / FLOOR.rx, (y - FLOOR.cy) / FLOOR.ry];
function inHaz(h, x, y, pad = 0) {
  if (h.k === 'ell') return ((x - h.x) / (h.rx + pad)) ** 2 + ((y - h.y) / (h.ry + pad * 0.45)) ** 2 <= 1;
  const [u, v] = uv(x, y), r = Math.hypot(u, v), p = pad / FLOOR.rx;
  if (h.k === 'ring') return r >= h.r0 - p && r < h.r1 + p;
  if (r < 0.14 - p) return false;
  const a = ((Math.atan2(v, u) - h.a0) % TAU2 + TAU2) % TAU2, q = pad / (FLOOR.ry * Math.max(0.3, r));
  return a < h.a1 - h.a0 + q || a > TAU2 - q;
}
function hazPath(q, h) {
  const { cx, cy, rx, ry } = FLOOR; q.beginPath();
  if (h.k === 'ell') q.ellipse(h.x, h.y, h.rx, h.ry, 0, 0, TAU2);
  else if (h.k === 'ring') { q.ellipse(cx, cy, rx * Math.min(0.97, h.r1), ry * Math.min(0.97, h.r1), 0, 0, TAU2); if (h.r0 > 0) q.ellipse(cx, cy, rx * h.r0, ry * h.r0, 0, 0, TAU2, true); }
  else { q.ellipse(cx, cy, rx * 0.97, ry * 0.97, 0, h.a0, h.a1); q.ellipse(cx, cy, rx * 0.14, ry * 0.14, 0, h.a1, h.a0, true); q.closePath(); }
}
const HZC = { fire: ['#ff2a10', '#ffb030'], ice: ['#38bfff', '#e4fbff'], star: ['#ffc83c', '#fff4c0'], lock: ['#ff2a30', '#ffd0d0'], void: ['#7a18c0', '#e0a0ff'] };
// h.p = ความคืบหน้าการเตือน 0..1 · h.on = กำลังโจมตี
const HZS = {};   // วงกลมเตือนอบเป็นภาพครั้งเดียว (วาดเส้นทางสดทุกเฟรมกินแรงเครื่อง)
function hazSprite(col, rx, ry) { const key = col + rx + ',' + ry; if (!HZS[key]) { const [c, e] = HZC[col], mk = (fn) => { const cv2 = canvas(rx * 4 + 12, ry * 4 + 12), q = cv2.getContext('2d'); q.scale(2, 2); q.translate(3, 3); q.beginPath(); q.ellipse(rx, ry, rx, ry, 0, 0, TAU2); fn(q); return cv2; };
  HZS[key] = { fill: mk((q) => { q.fillStyle = c; q.fill(); }), ring: mk((q) => { q.strokeStyle = c; q.lineWidth = 2.4; q.stroke(); q.strokeStyle = e; q.lineWidth = 0.9; q.stroke(); }) }; } return HZS[key]; }
function drawHazard(q, h, now) {
  const [c, e] = HZC[h.c], p = h.p, pulse = 0.5 + 0.5 * Math.sin(now * (5 + p * 14));
  if (h.k === 'ell') { const sp = hazSprite(h.c, h.rx, h.ry), at = (img, k) => q.drawImage(img, h.x - (h.rx + 3) * k, h.y - (h.ry + 3) * k, img.width / 2 * k, img.height / 2 * k);
    q.globalAlpha = h.on ? 0.7 : 0.16 + p * 0.14 + p * pulse * 0.16; at(sp.fill, 1); if (!h.on && p > 0.02) { q.globalAlpha = 0.34; at(sp.fill, p); q.globalAlpha = 0.6; at(sp.ring, p); } q.globalAlpha = 0.95; at(sp.ring, 1); }
  else {
  hazPath(q, h); q.fillStyle = c; q.globalAlpha = h.on ? 0.7 : 0.16 + p * 0.14 + p * pulse * 0.16; q.fill('evenodd');
  q.globalAlpha = 0.95; q.strokeStyle = c; q.lineWidth = 2.2; q.stroke(); q.strokeStyle = e; q.lineWidth = 0.9; q.setLineDash([7, 6]); q.lineDashOffset = -now * 26; q.stroke(); q.setLineDash([]);
  }
  if (h.c === 'star' || h.c === 'lock') { q.globalAlpha = 0.9; q.strokeStyle = e; q.lineWidth = 1.6; for (let i = 0; i < 4; i++) { const a = now * (h.c === 'lock' ? 0 : 2.2) + i * Math.PI / 2; q.beginPath(); q.moveTo(h.x + Math.cos(a) * h.rx * 0.55, h.y + Math.sin(a) * h.ry * 0.55); q.lineTo(h.x + Math.cos(a) * h.rx * 1.22, h.y + Math.sin(a) * h.ry * 1.22); q.stroke(); } }
  q.globalAlpha = 1;
}

// ================= ส่วนของโปรเจกเตอร์: ตัวคุมท่า =================
const skClock = () => (S.mode === 'warn' ? S.mt : S.mode === 'strike' ? S.warn + S.mt : -1);
const skNow = () => SKILLS.find((s) => s.id === S.skill) || SKILLS[0];
const toXY = (u, v) => [FLOOR.cx + u * FLOOR.rx, FLOOR.cy + v * FLOOR.ry];
// จุดยืนทั่วสนามไว้ให้ตัวละครบอตเลือก
const SPOTS = (() => { const a = []; for (let j = -5; j <= 5; j++) for (let i = -9; i <= 9; i++) { const u = (i + (j & 1) * 0.5) / 10.4, v = j / 6.2; if (Math.hypot(u, v) < 0.86) a.push(toXY(u, v)); } return a; })();
const spread = (n, min) => { const p = []; for (let k = 0; k < 300 && p.length < n; k++) { const s = SPOTS[Math.random() * SPOTS.length | 0]; if (p.every((q) => Math.hypot(q[0] - s[0], (q[1] - s[1]) * 3) > min)) p.push(s); } return p; };
// วงอันตรายเต็มสนาม เว้นช่องรอดไว้รอบจุดสมอ
function fieldOf(rx, ry, anchors, gapx, gapy) {
  const out = []; for (let j = -3; j <= 3; j++) for (let i = -6; i <= 6; i++) { const x = FLOOR.cx + (i + (j & 1) * 0.5) * rx * 1.75 + rand(-7, 7), y = FLOOR.cy + j * ry * 1.6 + rand(-3, 3), [u, v] = uv(x, y); if (Math.hypot(u, v) > 0.93) continue;
    if (anchors.some(([ax, ay]) => ((x - ax) / gapx) ** 2 + ((y - ay) / gapy) ** 2 < 1)) continue; out.push({ k: 'ell', x, y, rx, ry }); }
  return out;
}
function skillStart(id) {
  const sk = SKILLS.find((s) => s.id === id), W0 = S.warn; S.skill = id; S.hz = []; S.safes = []; S.fx = []; S.fired = {}; mages.forEach((m) => { m.inv = 0; m.ice = 0; m.shield = 0; m.key = null; m.goal = null; });
  const add = (list, o) => list.forEach((h) => S.hz.push({ ...h, ...o, p: 0, on: false }));
  if (id === 'bolt' || id === 'void') {
    const n = id === 'bolt' ? 4 : 3, a0 = rand(0, TAU2), rad = 0.58;
    S.safes = Array.from({ length: n }, (_, i) => { const a = a0 + i * TAU2 / n, [x, y] = toXY(Math.cos(a) * rad, Math.sin(a) * rad * 0.97); return { x, y, a, rx: id === 'void' ? 58 : ZONE.rx, ry: id === 'void' ? 25 : ZONE.ry }; });
    mages.forEach((m, i) => { const k = Math.floor(i / n), a = k * 2.4 + 0.5, r = Math.sqrt((k + 0.4) / Math.ceil(mages.length / n)) * 0.82; m.off = { s: i % n, x: Math.cos(a) * r, y: Math.sin(a) * r }; m.delay = i % 9 === 4 ? W0 - 1 : rand(0.3, W0 * 0.35); });
    S.end = W0 + (id === 'bolt' ? 1.7 : 3.2);
  } else if (id === 'fire') {
    for (let w = 0; w < 3; w++) add(fieldOf(46, 19, spread(3, 190), 74, 33), { c: 'fire', show: w ? W0 + (w - 1) * 3.2 + 0.9 : 0.2, at: W0 + w * 3.2, dur: 0.8, wave: w });
    S.end = W0 + 2 * 3.2 + 1.8;
  } else if (id === 'ice') {
    const type = Math.random() * 3 | 0, a0 = rand(0, TAU2), pat = (alt) => type === 0 ? (alt ? [{ k: 'ring', r0: 0, r1: 0.4 }, { k: 'ring', r0: 0.68, r1: 1.02 }] : [{ k: 'ring', r0: 0.34, r1: 0.76 }]) : type === 1 ? [0, 1, 2].map((i) => { const s = a0 + i * TAU2 / 3 + (alt ? Math.PI / 3 : 0); return { k: 'sec', a0: s % TAU2, a1: s % TAU2 + Math.PI / 3 * 1.12 }; }) : fieldOf(40, 17, spread(4, 170), 70, 31);
    add(pat(false), { c: 'ice', show: 0.2, at: W0, dur: 0.7, wave: 0 }); S.two = Math.random() < 0.6; if (S.two) add(pat(true), { c: 'ice', show: W0 + 0.8, at: W0 + 3.6, dur: 0.7, wave: 1 });
    S.end = W0 + (S.two ? 5.6 : 2.2);
  } else {
    const volley = (w, show, lock, at) => { // ล็อกเป้าได้ไม่เกินจำนวนคนในสนาม (เดิมวนหา 11 คนไม่รู้จบเมื่อคนน้อยกว่า 11 จอค้าง) ที่เหลือตกสุ่มลงลาน
      const t = [0], rest = mages.map((_, i) => i).slice(1); while (t.length < 11 && rest.length) t.push(rest.splice(Math.random() * rest.length | 0, 1)[0]); t.forEach((i) => S.hz.push({ k: 'ell', x: mages[i].x, y: mages[i].y, rx: 40, ry: 17, c: 'star', follow: i, show, lockAt: lock, at, dur: 0.3, wave: w, p: 0, on: false })); for (let n = t.length; n < 11; n++) { const q = onFloor(0.85); S.hz.push({ k: 'ell', x: q.x, y: q.y, rx: 40, ry: 17, c: 'star', show, lockAt: lock, at, dur: 0.3, wave: w, p: 0, on: false }); } };
    volley(0, 0.3, W0 - 2.1, W0); volley(1, W0 + 0.15, W0 + 0.8, W0 + 2.4); volley(2, W0 + 2.2, W0 + 2.9, W0 + 4.5);
    S.end = W0 + 5.6;
  }
}
// จุดนี้ปลอดภัยจากคลื่นถัดไปไหม
function nextAt(T) { let n = 1e9; for (const h of S.hz) if (h.at + h.dur > T && h.at < n && (h.follow === undefined || T >= h.lockAt)) n = h.at; return n; }
function skSafe(x, y, T, pad = 0) {
  if (S.skill === 'bolt' || S.skill === 'void') return S.safes.some((s) => ((x - s.x) / (s.rx - pad)) ** 2 + ((y - s.y) / (s.ry - pad * 0.45)) ** 2 <= 1);
  const n = nextAt(T); return !S.hz.some((h) => h.at <= n + 0.6 && h.at + h.dur > T && (h.follow === undefined || T >= h.lockAt) && inHaz(h, x, y, pad));
}
// จุดปลอดภัยใกล้ที่สุด (ใช้ทั้งบอตและลูกศรช่วยบนมือถือ)
function skNear(x, y, T, jit = 0) {
  if (S.safes.length) { const s = S.safes.reduce((a, b) => (Math.hypot(a.x - x, (a.y - y) * 2) < Math.hypot(b.x - x, (b.y - y) * 2) ? a : b)); return [s.x, s.y]; }
  let best = null, bd = 1e9; for (const [px, py] of SPOTS) { if (!skSafe(px, py, T, 9)) continue; const d = Math.hypot(px - x, (py - y) * 1.6) + Math.random() * jit; if (d < bd) { bd = d; best = [px, py]; } } return best;
}
function botGoal(m, i) {
  const T = skClock(); if (T < 0) return null;
  if (S.safes.length) { if (T < m.delay) return null; const s = S.safes[m.off.s]; return { x: s.x + m.off.x * s.rx, y: s.y + m.off.y * s.ry }; }
  const n = nextAt(T), key = n + (S.skill === 'star' ? ':' + Math.floor(T * 2) : ''); if (m.key !== key) { const fresh = m.wave !== n; m.key = key; m.wave = n; if (fresh) m.react = T + (i % 11 === 5 ? 2.6 : S.skill === 'star' ? rand(0.15, 0.7) : rand(0.25, 1.3)); if (!skSafe(m.x, m.y, T, 7)) { const p = skNear(m.x, m.y, T, 46); m.next = p && { x: p[0] + rand(-6, 6), y: p[1] + rand(-3, 3) }; } else if (fresh) m.next = null; }
  return T < m.react ? null : m.next;
}
const skillSfx = (n, o, gap = 0.12) => { if (S.t - (S.fired[n] || -9) < gap) return; S.fired[n] = S.t; sfx(n, o); };
const addFx = (t, x, y, life, o = {}) => S.fx.push({ t, x, y, born: S.t + (o.delay || 0), life, seed: Math.random() * 8 | 0, ...o });
const shard = (x, y, n, cols, up = 160, g0 = 320) => { for (let i = 0; i < n; i++) S.bits.push({ x: x + rand(-14, 14), y: y - rand(0, 14), vx: rand(-90, 90), vy: -rand(30, up), g: g0, life: rand(0.3, 0.9), c: cols[Math.random() * cols.length | 0], s: rand(1, 2.8) }); };
function skillUpdate(dt) {
  for (const m of mages) m.ice = Math.max(0, (m.ice || 0) - dt);
  S.fx = (S.fx || []).filter((f) => S.t < f.born + f.life);
  const T = skClock(); if (T < 0) return;
  if (S.skill === 'void') {   // วงแสงเลื่อนหนี แล้วหยุดก่อนความมืดมา 3 วิ
    const q = Math.min(T, S.warn - 3), drift = Math.sin(q * 0.55) * 1.05 * clamp(q / 1.5); for (const s of S.safes) [s.x, s.y] = toXY(Math.cos(s.a + drift) * 0.58, Math.sin(s.a + drift) * 0.56);
    if (!S.fired.open) { S.fired.open = 1; sfx('portal', { g: 0.55, rate: 1.1 }); mages.forEach((m) => { m.suckT = -1; }); }
    if (T >= S.warn - 3.2 && !S.fired.rise) { S.fired.rise = 1; sfx('void', { g: 0.5, rate: 0.7 }); }
    S.shake = Math.max(S.shake, S.mode === 'strike' ? (S.mt < SUCK ? 0.35 : 0) : 0.16 * clamp(T / S.warn));
    if (T >= S.warn && !S.fired.v) { S.fired.v = 1; S.shake = 1; S.flash = 0.6; sfx('void', { g: 1 }); }
    if (T >= S.warn && T < S.warn + SUCK - 0.2) mages.forEach((m) => { if (m.suckT < 0 && m.hp > 0 && !shielded(m) && !S.safes.some((o) => inEll(m.x, m.y, o, m.human ? 1.15 : 1))) { m.suckT = S.mt + rand(0, 0.25); m.hp = 0; m.inv = 2; if (m.me) sfx('hurt', { g: 0.9 }); } });   // หลุมดำ: โดนดูดแล้วล้มทันที
    if (T >= S.warn + NOVA && !S.fired.nova) { S.fired.nova = 1; S.shake = 1.5; S.flash = 1; sfx('boom', { g: 1, rate: 0.7 }); sfx('erupt', { g: 0.6, rate: 1.2 }); }
    return;
  }
  for (const h of S.hz) {
    if (h.follow !== undefined) { if (T < h.lockAt) { h.x = mages[h.follow].x; h.y = mages[h.follow].y; } else h.c = 'lock'; }
    h.p = clamp((T - h.show) / (h.at - h.show)); h.on = T >= h.at && T < h.at + h.dur;
    if (S.skill === 'star' && !h.fell && T >= h.at - 0.62) { h.fell = 1; addFx('meteor', h.x, h.y, 0.62); skillSfx('meteor', { g: 0.55, rate: rand(0.9, 1.1) }, 0.6); }
    if (!h.fired && T >= h.at) {
      h.fired = 1; const key = 'w' + h.wave;
      if (S.skill === 'fire') { for (const [dx, dy, k] of [[rand(-6, 6), 2, rand(0.82, 1.05)], [(Math.random() < 0.5 ? -1 : 1) * rand(18, 28), rand(-6, 7), rand(0.36, 0.55)]]) addFx('flame', h.x + dx, h.y + dy, rand(1.05, 1.35), { delay: rand(0, 0.12), k }); S.scorch.push({ x: h.x, y: h.y, life: 2 }); shard(h.x, h.y, 5, ['#ffd860', '#ff7a20', '#ff3a10'], 200, 120); if (!S.fired[key]) { S.fired[key] = 1; sfx('flame', { g: 1 }); S.shake = 0.8; S.flash = 0.45; } }
      else if (S.skill === 'ice') { const got = []; for (let k = 0; k < 700 && got.length < 62 / (S.hz.filter((o) => o.wave === h.wave).length) + 1; k++) { const p = h.k === 'ell' ? { x: h.x + rand(-0.6, 0.6) * h.rx, y: h.y + rand(-0.6, 0.6) * h.ry } : onFloor(0.95); if (!inHaz(h, p.x, p.y, -5) || got.some((q) => Math.hypot(q.x - p.x, (q.y - p.y) * 2) < 17)) continue; got.push(p); addFx('spike', p.x, p.y, rand(1.3, 1.6), { delay: Math.hypot(p.x - 320, (p.y - 190) * 2) / 900, k: rand(0.6, 1.15) }); } if (!S.fired[key]) { S.fired[key] = 1; sfx('icecrack', { g: 1 }); S.shake = 0.8; S.flash = 0.55; } }
      else { addFx('boom', h.x, h.y, 0.55); S.scorch.push({ x: h.x, y: h.y, life: 2.4 }); shard(h.x, h.y, 12, ['#fff4c0', '#ffb030', '#8a6a50'], 230); skillSfx('boom', { g: 0.8, rate: rand(0.85, 1.2), pan: clamp((h.x - 320) / 380, -0.8, 0.8) }, 0.2); S.shake = Math.max(S.shake, 0.55); S.flash = Math.max(S.flash, 0.18); }
    }
    if (h.on) for (const m of mages) if (m.hp > 0 && m.inv <= 0 && inHaz(h, m.x, m.y, m.human ? -6 : 0)) { if (hit(m) && S.skill === 'ice') m.ice = 2.6; }
  }
}

// ================= ภาพเอฟเฟกต์ (วาดครั้งเดียว แล้วแปะซ้ำ) =================
let ART_FX = null;
function bakeFx() {
  if (ART_FX) return ART_FX;
  const rnd = (i, k) => hash(i * 3.1 + 7, k * 5.7 + 1);
  // เปลวเพลิง 8 เฟรม
  const flame = Array.from({ length: 8 }, (_, f) => { const c = canvas(96, 220), q = c.getContext('2d'), ph = f / 8 * TAU2;
    for (const [w, top, col, n] of [[46, 14, '#7a0c06cc', 0], [40, 26, '#d2230ae0', 1], [31, 52, '#ff6a0ef2', 2], [21, 88, '#ffb21c', 3], [12, 128, '#fff0a0', 4], [6, 160, '#ffffff', 5]]) {
      const tip = 48 + Math.sin(ph + n * 1.7) * w * 0.45, th = top + Math.sin(ph * 2 + n) * 9; q.fillStyle = col; q.beginPath(); q.moveTo(48 - w, 206);
      q.bezierCurveTo(48 - w - 6, 160 + Math.sin(ph + n) * 8, 48 - w * 0.25 + Math.sin(ph + n * 2) * 12, 130, 48 - w * 0.55 + Math.sin(ph * 2 + n) * 9, th + 62);
      q.quadraticCurveTo(48 - w * 0.1, th + 80, tip, th); q.quadraticCurveTo(48 + w * 0.05, th + 66, 48 + w * 0.6 + Math.cos(ph + n) * 9, th + 44);
      q.bezierCurveTo(48 + w * 0.2, 128 + Math.cos(ph + n * 3) * 10, 48 + w + 6, 158, 48 + w, 206); q.quadraticCurveTo(48, 222, 48 - w, 206); q.fill(); }
    for (let i = 0; i < 9; i++) { const k = (rnd(i, 1) + f / 8) % 1; q.fillStyle = k < 0.5 ? '#ffd860' : '#ff6a1c'; const s = 5 * (1 - k) + 1; q.fillRect(12 + rnd(i, 2) * 72, 110 - k * 100, s, s * 1.6); }
    return c; });
  // แท่งผลึกน้ำแข็ง 3 แบบ
  const spike = [0, 1, 2].map((v) => { const c = canvas(70, 130), q = c.getContext('2d');
    const gem = (x, h, w, lean) => { const b = 122, tx = x + lean, ty = b - h; const face = (pts, col) => { q.fillStyle = col; q.beginPath(); pts.forEach(([a, d], i) => (i ? q.lineTo(a, d) : q.moveTo(a, d))); q.fill(); };
      face([[x - w, b], [x - w * 0.82 + lean * 0.7, ty + h * 0.28], [tx, ty], [x - 1 + lean * 0.5, b + 4]], '#bdf0ff'); face([[x - 1 + lean * 0.5, b + 4], [tx, ty], [x + w * 0.86 + lean * 0.7, ty + h * 0.3], [x + w, b]], '#2f8fd8'); face([[x - 1 + lean * 0.5, b + 4], [tx, ty], [x + w * 0.3 + lean * 0.7, ty + h * 0.3], [x + w * 0.35, b + 2]], '#6cc8f4');
      q.strokeStyle = '#ffffff'; q.lineWidth = 1.4; q.beginPath(); q.moveTo(x - w, b); q.lineTo(x - w * 0.82 + lean * 0.7, ty + h * 0.28); q.lineTo(tx, ty); q.lineTo(x + w * 0.86 + lean * 0.7, ty + h * 0.3); q.stroke(); q.beginPath(); q.moveTo(tx, ty); q.lineTo(x - 1 + lean * 0.5, b + 4); q.stroke(); };
    gem(18 + v * 2, 46 + v * 8, 10, -9); gem(52 - v * 2, 56 - v * 6, 11, 10); gem(35, 104 - v * 14, 15 + v, (v - 1) * 6);
    q.fillStyle = '#e8fbff'; for (let i = 0; i < 7; i++) { q.beginPath(); q.ellipse(8 + i * 9.5, 122 + rnd(i, v) * 4, 8, 4, 0, 0, TAU2); q.fill(); } return c; });
  // หนามความมืด 8 เฟรม
  const tendril = Array.from({ length: 8 }, (_, f) => { const c = canvas(90, 190), q = c.getContext('2d'), ph = f / 8 * TAU2;
    for (const [dx, h, w, o] of [[-24, 96, 15, 2.1], [26, 118, 16, 4.2], [0, 170, 25, 0]]) { const L = [], R2 = []; for (let i = 0; i <= 12; i++) { const k = i / 12, x = 45 + dx * (1 - k * 0.3) + Math.sin(ph + k * 6 + o) * 13 * k, y = 180 - h * k, ww = w * (1 - k) + 0.6; L.push([x - ww, y]); R2.unshift([x + ww, y]); }
      const path = () => { q.beginPath(); [...L, ...R2].forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.closePath(); };
      path(); q.strokeStyle = '#8a20d855'; q.lineWidth = 11; q.stroke(); const gr = q.createLinearGradient(0, 180 - h, 0, 180); gr.addColorStop(0, '#c060ff'); gr.addColorStop(0.35, '#4a0c78'); gr.addColorStop(1, '#0a0012'); q.fillStyle = gr; q.fill(); q.strokeStyle = '#e8a8ff'; q.lineWidth = 1.2; q.stroke(); }
    q.fillStyle = '#0a0114'; q.beginPath(); q.ellipse(45, 180, 40, 9, 0, 0, TAU2); q.fill(); q.strokeStyle = '#9020e0'; q.lineWidth = 2; q.stroke(); return c; });
  // อุกกาบาต: หินลาวา + หางไฟ (หัวอยู่มุมขวาล่าง)
  const meteor = (() => { const c = canvas(220, 220), q = c.getContext('2d'); q.lineCap = 'round';
    for (const [w, col, s] of [[56, '#ff3a0838', 20], [38, '#ff6a1070', 44], [24, '#ffa51ccc', 80], [13, '#ffe070', 112], [6, '#ffffff', 140]]) { const gr = q.createLinearGradient(s, s, 176, 176); gr.addColorStop(0, col.slice(0, 7) + '00'); gr.addColorStop(1, col); q.strokeStyle = gr; q.lineWidth = w; q.beginPath(); q.moveTo(s, s); q.lineTo(176, 176); q.stroke(); }
    for (let i = 0; i < 26; i++) { const k = rnd(i, 3); q.fillStyle = k > 0.6 ? '#fff0a0' : '#ff8a28'; const x = 30 + k * 130 + (rnd(i, 4) - 0.5) * 46, y = 30 + k * 130 - (rnd(i, 4) - 0.5) * 46; q.fillRect(x, y, 3 + k * 3, 3 + k * 3); }
    q.fillStyle = '#3a241c'; q.strokeStyle = '#ffd060'; q.lineWidth = 3; q.beginPath(); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU2, r = 24 + rnd(i, 5) * 9; q[i ? 'lineTo' : 'moveTo'](178 + Math.cos(a) * r, 178 + Math.sin(a) * r); } q.closePath(); q.fill(); q.stroke();
    q.strokeStyle = '#ff7a18'; q.lineWidth = 2.6; q.beginPath(); q.moveTo(164, 170); q.lineTo(177, 180); q.lineTo(172, 196); q.moveTo(177, 180); q.lineTo(194, 176); q.moveTo(182, 162); q.lineTo(177, 180); q.stroke(); return c; })();
  return (ART_FX = { flame, spike, tendril, meteor });
}
// ---------- พื้น: เตือนและเขตอันตราย ----------
function skillGround() {
  const T = skClock(); if (T < 0) return;
  if (S.skill === 'void') { const d = S.mode === 'warn' ? 0.58 * ease(S.mt / S.warn) : 0.74 * (1 - ease((S.mt - NOVA) / 0.8)); g.fillStyle = `rgba(8,0,18,${d})`; g.fillRect(-20, -220, W + 40, H + 260);
    holeFloor(); return; }
  for (const h of S.hz) if (T >= h.show && T < h.at + h.dur && (S.skill !== 'star' || T < h.at + 0.05)) drawHazard(g, h, S.t);
}
// ---------- ของที่ตั้งบนพื้น (เรียงหน้าหลังกับตัวละคร) ----------
function skillItems() {
  const out = [], A = S.fx && S.fx.length ? bakeFx() : null; if (!A) return out;
  for (const f of S.fx) { const age = S.t - f.born; if (age < 0 || (f.t !== 'flame' && f.t !== 'spike' && f.t !== 'tendril')) continue;
    out.push({ y: f.y, f: () => { const k = age / f.life, z = f.k || 1;
      if (f.t === 'flame') { const s = z * (age < 0.14 ? age / 0.14 * 1.15 : 1.15 - Math.min(0.15, age - 0.14)) * (k > 0.7 ? 1 - (k - 0.7) / 0.5 : 1), w = 46 * s, h = 104 * s * (1 + 0.08 * Math.sin(S.t * 23 + f.seed)); g.globalAlpha = k > 0.75 ? (1 - k) * 4 : 1; g.drawImage(A.flame[(Math.floor(S.t * 16) + f.seed) % 8], f.x - w / 2, f.y - h * 0.935, w, h); g.globalAlpha = 1; glow(f.x, f.y - h * 0.3, 46 * s, '#ff6a10', 0.7 * (1 - k)); glow(f.x, f.y, 38 * s, '#ffb020', 0.8 * (1 - k)); }
      else if (f.t === 'spike') { const up = age < 0.16 ? ease(age / 0.16) * 1.18 : 1.18 - Math.min(0.18, (age - 0.16) * 1.4), fade = k > 0.8 ? (1 - k) * 5 : 1, w = 33 * z, h = 52 * z * up; g.globalAlpha = fade * 0.96; g.drawImage(A.spike[f.seed % 3], f.x - w / 2, f.y - h * 0.93, w, h); g.globalAlpha = 1; if (age < 0.4) glow(f.x, f.y - h * 0.5, 30 * z, '#60d8ff', (0.4 - age) * 1.8); }
      else { const up = age < 0.2 ? ease(age / 0.2) : k > 0.75 ? 1 - (k - 0.75) * 3 : 1, w = 46 * z, h = 98 * z * Math.max(0.05, up); g.drawImage(A.tendril[(Math.floor(S.t * 12) + f.seed) % 8], f.x - w / 2, f.y - h * 0.945, w, h); glow(f.x, f.y - h * 0.4, 30 * z, '#8a20e0', 0.45 * (1 - k)); }
    } }); }
  return out;
}
// ---------- เอฟเฟกต์ที่อยู่หน้าสุด ----------
function skillAir() {
  const T = skClock();
  if (S.fx && S.fx.length) { const A = bakeFx();
    for (const f of S.fx) { const age = S.t - f.born; if (age < 0) continue; const k = age / f.life;
      if (f.t === 'meteor') { const q = k * k * 0.35 + k * 0.65, x = f.x - (1 - q) * 330, y = f.y - (1 - q) * 330; g.drawImage(A.meteor, x - 89, y - 97, 110, 110); glow(x, y - 8, 44, '#ff9020', 0.9); }
      else if (f.t === 'boom') { const e = 1 - (1 - k) ** 3, r = 14 + e * 62; g.globalAlpha = 1 - k; g.drawImage(RING, f.x - r, f.y - r * 0.41, r * 2, r * 0.82); g.drawImage(RING, f.x - r * 0.6, f.y - r * 0.25, r * 1.2, r * 0.5); g.globalAlpha = 1; glow(f.x, f.y - 6, 22 + e * 30, '#ff8a20', (1 - k) * 0.7); glow(f.x, f.y - 10, 14 + e * 10, '#ffffff', 0.6 - k * 2); if (k < 0.3) { g.fillStyle = '#fff4c0'; g.beginPath(); g.ellipse(f.x, f.y - 6, 20 * (1 - k * 2), 15 * (1 - k * 2), 0, 0, TAU2); g.fill(); } }
    }
  }
  if (T < 0) return; const id = S.skill;
  if (id === 'fire' && S.mode === 'warn') for (const h of S.hz) if (T >= h.show && T < h.at && h.wave === 0) { const A = bakeFx(); for (let i = 0; i < 2; i++) { const x = h.x + Math.sin(i * 3.3 + h.x) * h.rx * 0.5, y = h.y + Math.cos(i * 2.1 + h.y) * h.ry * 0.5, s = 0.14 + h.p * 0.2; g.drawImage(A.flame[(Math.floor(S.t * 14) + i + (h.x | 0)) % 8], x - 29 * s, y - 124 * s, 58 * s, 132 * s); } }
  if (id === 'ice') { g.fillStyle = '#e8fbff'; for (let i = 0; i < 46; i++) { const x = (i * 71 + S.t * (26 + i % 5 * 9)) % W, y = (i * 47 + S.t * (38 + i % 4 * 12)) % 340; g.globalAlpha = 0.55; g.fillRect(x, y, 1.4 + i % 3 * 0.5, 1.4 + i % 3 * 0.5); } g.globalAlpha = 1; }
  drawHole();
  if (S.skill === 'void' && (S.mode === 'warn' || (S.mode === 'strike' && S.mt < NOVA))) drawVoidFront();
  if (id === 'never') { const k = S.mt / 1.5; for (let i = 0; i < 7; i++) { const x = rand(40, 600); poly(zig(320 + (x - 320) * 0.2, 150, x, rand(230, 340), 9, 16), 2.4 * (1 - k) + 0.4, '#d890ff'); } glow(320, 160, 190 * (0.5 + k), '#8020d0', 0.8 * (1 - k)); }
}
// ---------- ลูกพลังในปากและลมหายใจของหัวที่ร่าย ----------
function skillMouth() {
  const T = skClock(); if (T < 0) return; const k = skNow().head, d = DRG[k], ch = S.charge;
  const m = k === 4 ? [B.front.x, B.front.y + B.front.rise + 58] : B.heads[k].mouth; if (!m) return;
  if (S.mode === 'warn' && ch > 0.1 && !(k === 4 && S.mt > 1.9)) { const r = 2 + ch * 9; g.fillStyle = d.glow; g.beginPath(); g.arc(m[0], m[1], r, 0, TAU2); g.fill(); g.fillStyle = k === 4 ? '#1a0230' : d.hot; g.beginPath(); g.arc(m[0], m[1], r * 0.6, 0, TAU2); g.fill(); glow(m[0], m[1], r * 5, d.glow);
    for (let i = 0; i < 16; i++) { const q = 1 - (S.t * 1.4 + i / 16) % 1, a = i * 2.4 + S.t; dot(m[0] + Math.cos(a) * q * 46, m[1] + Math.sin(a) * q * 34, (1 - q) * 2.4 + 0.5, i % 2 ? d.glow : d.hot); }
    if (k === 0) for (let i = 0; i < 4; i++) { g.save(); g.translate(m[0], m[1]); g.rotate(rand(0, TAU2)); g.drawImage(SPARK[Math.random() * 8 | 0], 2, -8, r + 20, 16); g.restore(); } }
  if (k !== 4 && S.mode === 'strike' && S.mt < 1.15) {
    if (k === 0) { g.save(); g.translate(m[0], m[1]); g.rotate(2.62); g.drawImage(BOLT[Math.random() * 8 | 0], -50, 0, 100, 150); g.restore(); glow(m[0], m[1], 80, '#ffc91f'); return; }
    const dir = k === 4 ? [0, -1] : [(m[0] < 320 ? -1 : 1) * 0.55, -0.84], fade = 1 - ease((S.mt - 0.7) / 0.45);
    for (let i = 0; i < 30; i++) { const q = (S.t * 2.6 + i / 30) % 1, w = 4 + q * 30, off = Math.sin(i * 7.3 + S.t * 9) * w * 0.55, x = m[0] + dir[0] * q * 190 - dir[1] * off, y = m[1] + dir[1] * q * 190 + dir[0] * off; g.globalAlpha = (1 - q) * fade; dot(x, y, 2 + q * 7, i % 3 ? d.glow : d.hot); } g.globalAlpha = 1; glow(m[0] + dir[0] * 40, m[1] + dir[1] * 40, 90, d.glow, fade); glow(m[0], m[1], 56, d.hot, fade);
  }
}
// ผู้ที่โดนแช่แข็ง
function iceBlock(m) { const A = bakeFx(), a = Math.min(1, m.ice); g.globalAlpha = 0.62 * a; g.drawImage(A.spike[1], m.x - 26, m.y - 58, 52, 70); g.globalAlpha = 1; glow(m.x, m.y - 24, 24, '#60d8ff', 0.5 * a); }

// ================= หลุมดำ (ท่าธาตุมืด) =================
const HOLE = { x: 320, y: 128 }, SUCK = 1.75, NOVA = 2.0;
let BH = null;
function bakeHole() {
  if (BH) return BH; const rnd = (i, k) => hash(i * 1.7 + 3, k * 9.1 + 2);
  const disk = (() => { const c = canvas(512, 512), q = c.getContext('2d'); q.translate(256, 256); q.globalCompositeOperation = 'lighter'; q.lineCap = 'round';
    for (let i = 0; i < 520; i++) { const k = Math.pow(rnd(i, 1), 1.5), r = 82 + k * 165, a = rnd(i, 2) * TAU2, len = 0.25 + rnd(i, 3) * 1.3;
      q.strokeStyle = k < 0.1 ? '#fff6e8' : k < 0.25 ? '#ffc070' : k < 0.45 ? '#ff5aa0' : k < 0.72 ? '#a038ff' : '#4a18a0'; q.globalAlpha = (k < 0.25 ? 0.55 : 0.34) * (1 - k * 0.55); q.lineWidth = 2 + rnd(i, 4) * 9 * (1 - k * 0.5); q.beginPath(); q.arc(0, 0, r, a, a + len); q.stroke(); }
    return c; })();
  const halo = (() => { const c = canvas(256, 256), q = c.getContext('2d'), gr = q.createRadialGradient(128, 128, 66, 128, 128, 124); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.1, '#ffd8a0ee'); gr.addColorStop(0.3, '#ff5ab0aa'); gr.addColorStop(0.62, '#8a2cff55'); gr.addColorStop(1, '#4010a000'); q.fillStyle = gr; q.beginPath(); q.arc(128, 128, 126, 0, TAU2); q.arc(128, 128, 66, 0, TAU2, true); q.fill();
    q.globalCompositeOperation = 'destination-out'; const lg = q.createLinearGradient(0, 0, 0, 256); lg.addColorStop(0, '#00000000'); lg.addColorStop(1, '#000000c8'); q.fillStyle = lg; q.fillRect(0, 0, 256, 256); return c; })();   // แสงโค้งข้ามด้านบนสว่างกว่าด้านล่าง
  const swirl = (() => { const c = canvas(512, 512), q = c.getContext('2d'); q.translate(256, 256); q.lineCap = 'round';
    for (let arm = 0; arm < 7; arm++) for (const [w, col] of [[30, '#3a086a66'], [13, '#8a20e088'], [4, '#e0a0ffcc']]) { q.strokeStyle = col; for (let i = 0; i < 34; i++) { const p = (j) => { const k = j / 34, r = 250 - k * 225, a = arm * TAU2 / 7 + k * 3.6; return [Math.cos(a) * r, Math.sin(a) * r]; }; q.lineWidth = w * (0.25 + i / 34); q.beginPath(); q.moveTo(...p(i)); q.lineTo(...p(i + 1)); q.stroke(); } }
    const gr = q.createRadialGradient(0, 0, 0, 0, 0, 120); gr.addColorStop(0, '#000000'); gr.addColorStop(0.55, '#08000fcc'); gr.addColorStop(1, '#08000f00'); q.fillStyle = gr; q.beginPath(); q.arc(0, 0, 120, 0, TAU2); q.fill(); return c; })();
  const jet = (() => { const c = canvas(64, 256), q = c.getContext('2d'); for (const [w, col] of [[30, '#7a20ff'], [14, '#c880ff'], [4, '#ffffff']]) { const gr = q.createLinearGradient(0, 256, 0, 0); gr.addColorStop(0, col); gr.addColorStop(1, col + '00'); q.fillStyle = gr; q.globalAlpha = w > 20 ? 0.4 : 0.85; q.beginPath(); q.moveTo(32 - w / 4, 256); q.lineTo(32 - w, 0); q.lineTo(32 + w, 0); q.lineTo(32 + w / 4, 256); q.fill(); } return c; })();
  return (BH = { disk, halo, swirl, jet });
}
// ขนาดและตำแหน่งของหลุมตามจังหวะ
function holeState() {
  const T = skClock(); if (T < 0.25 || S.skill !== 'void') return null; const W0 = S.warn, open = ease((T - 0.25) / 1.6), grow = clamp((T - 0.25) / (W0 - 0.25));
  const [mx, my] = dpt(B.front.x, B.front.y + B.front.rise + 58); let r = (7 + 17 * open + 15 * grow) * (1 + 0.03 * Math.sin(S.t * 9)), a = 1;
  if (S.mode === 'strike') { if (S.mt < SUCK) r = 39 + 15 * ease(S.mt / 0.35) + Math.sin(S.t * 26) * 1.8; else if (S.mt < NOVA) r = lerp(54, 3, ease((S.mt - SUCK) / (NOVA - SUCK))); else return { x: HOLE.x, y: HOLE.y, r: 0, a: 0, nova: (S.mt - NOVA) / 0.9, pow: 1 }; }
  return { x: lerp(mx, HOLE.x, open), y: lerp(my, HOLE.y, open), r, a, nova: -1, pow: S.mode === 'strike' ? 1 : grow };
}
function holeFloor() {
  const H0 = holeState(); if (!H0 || H0.nova > 0.4) return; const A = bakeHole(), a = S.mode === 'strike' ? 0.95 : 0.25 + 0.6 * H0.pow;
  g.save(); g.translate(FLOOR.cx, FLOOR.cy); g.scale(1, FLOOR.ry / FLOOR.rx); g.rotate(-S.t * (0.7 + H0.pow * 1.4)); g.globalAlpha = a; const R = FLOOR.rx * 0.97; g.drawImage(A.swirl, -R, -R, R * 2, R * 2); g.restore(); g.globalAlpha = 1;
}
function diskHalf(A, H0, front) {
  const Rd = H0.r * 3.7; g.save(); g.translate(H0.x, H0.y); g.rotate(-0.13); g.scale(1, 0.27); g.beginPath(); g.rect(-Rd - 4, front ? 0 : -Rd - 4, Rd * 2 + 8, Rd + 4); g.clip();
  g.rotate(S.t * (1.6 + H0.pow * 2.4)); g.globalCompositeOperation = 'lighter'; g.drawImage(A.disk, -Rd, -Rd, Rd * 2, Rd * 2); if (H0.pow > 0.5) { g.rotate(1.9); g.globalAlpha = 0.6; g.drawImage(A.disk, -Rd * 0.86, -Rd * 0.86, Rd * 1.72, Rd * 1.72); } g.restore();
}
let LENS = null;
function lens(H0, t) {
  if (H0.pow < 0.15) return; const R = Math.min(H0.r * 2.4, 92), N = 192; if (!LENS) LENS = canvas(N, N); const q = LENS.getContext('2d');
  q.clearRect(0, 0, N, N); q.drawImage(cv, (H0.x - R) * HD, (H0.y - R) * HD, R * 2 * HD, R * 2 * HD, 0, 0, N, N);
  for (const [rad, k, a] of [[1, 1.14, 0.42], [0.72, 1.3, 0.8]]) { g.save(); g.beginPath(); g.arc(H0.x, H0.y, R * rad, 0, TAU2); g.clip(); g.translate(H0.x, H0.y); g.rotate(a * H0.pow * (1 + 0.12 * Math.sin(t * 3))); g.scale(k, k); g.drawImage(LENS, -R, -R, R * 2, R * 2); g.restore(); }
  const sh = g.createRadialGradient(H0.x, H0.y, H0.r, H0.x, H0.y, R); sh.addColorStop(0, 'rgba(0,0,0,0.75)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.beginPath(); g.arc(H0.x, H0.y, R, 0, TAU2); g.fill();
}
function drawHole() {
  const H0 = holeState(); if (!H0) return; const A = bakeHole(), t = S.t;
  if (H0.nova >= 0) {   // ระเบิดแสงหลังหลุมยุบ
    const k = clamp(H0.nova); if (k >= 1) return; const e = 1 - (1 - k) ** 3; g.globalAlpha = 1 - k; for (const [m, s] of [[1, 0.42], [0.72, 0.3], [0.5, 1]]) { const r = 30 + e * 520 * m; g.drawImage(RING, H0.x - r, H0.y + (s < 1 ? 110 * e : 0) - r * s * 0.6, r * 2, r * s * 1.2); }
    g.drawImage(A.halo, H0.x - 30 - e * 230, H0.y - 30 - e * 230, 60 + e * 460, 60 + e * 460); g.globalAlpha = 1; glow(H0.x, H0.y, 90 + e * 260, '#b060ff', (1 - k) * 1.2); glow(H0.x, H0.y, 70 + e * 60, '#ffffff', 1 - k * 2.2); return;
  }
  const r = H0.r, floorY0 = 290;
  // ลำพลังพุ่งขึ้นลงจากขั้วหลุม
  if (H0.pow > 0.25) { const h = r * 5.2 * (0.9 + 0.1 * Math.sin(t * 31)); g.globalCompositeOperation = 'lighter'; g.globalAlpha = (H0.pow - 0.25) * 1.1; for (const d of [-1, 1]) { g.save(); g.translate(H0.x, H0.y); g.scale(1, d < 0 ? 1 : -1); const len = d < 0 ? h : h * 0.45; g.drawImage(A.jet, -r * 0.55, -len, r * 1.1, len); g.restore(); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  lens(H0, t);
  diskHalf(A, H0, false);
  g.globalCompositeOperation = 'lighter'; const hr = r * 1.95; g.drawImage(A.halo, H0.x - hr, H0.y - hr, hr * 2, hr * 2); g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#000000'; g.beginPath(); g.arc(H0.x, H0.y, r, 0, TAU2); g.fill(); g.strokeStyle = '#ffe8f8'; g.lineWidth = 1.3 + H0.pow; g.beginPath(); g.arc(H0.x, H0.y, r * 1.03, 0, TAU2); g.stroke();
  diskHalf(A, H0, true); glow(H0.x, H0.y, r * 4.6, '#6a18c8', 0.55);
  // เศษหินและแสงถูกดูดจากพื้นขึ้นไปวนเข้าหลุม
  const at = (i, k) => { const q = k * k, rad = lerp(150 + (i % 7) * 30, r * 0.9, q), a = i * 2.399 + k * (4 + H0.pow * 3) + t * 0.8, lift = (1 - q) * (floorY0 - H0.y) * (0.35 + (i % 5) * 0.16); return [H0.x + Math.cos(a) * rad, H0.y + Math.sin(a) * rad * 0.27 + lift]; };
  const n = 36 + H0.pow * 60 | 0; g.lineCap = 'round';
  for (let i = 0; i < n; i++) { const k = (t * (0.32 + (i % 4) * 0.07) * (1 + H0.pow) + i * 0.0618) % 1, p = at(i, k), q = at(i, Math.max(0, k - 0.05)); g.globalAlpha = Math.min(1, k * 3) * 0.85; g.strokeStyle = i % 5 === 0 ? '#ffffff' : i % 2 ? '#d080ff' : '#ff6ab8'; g.lineWidth = 0.7 + (i % 3) * 0.5; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(p[0], p[1]); g.stroke(); }
  g.lineCap = 'butt';
  for (let i = 0; i < 22; i++) { const k = (t * (0.16 + (i % 3) * 0.04) * (1 + H0.pow) + i * 0.137) % 1, p = at(i * 3 + 1, k), s = (2.5 + (i % 4) * 1.6) * (1 - k * 0.7); g.globalAlpha = Math.min(1, k * 4) * H0.pow; g.save(); g.translate(p[0], p[1]); g.rotate(t * 3 + i); g.fillStyle = '#171026'; g.strokeStyle = '#a050e0'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-s, -s * 0.3); g.lineTo(-s * 0.2, -s); g.lineTo(s, -s * 0.4); g.lineTo(s * 0.7, s * 0.8); g.lineTo(-s * 0.6, s * 0.7); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  g.globalAlpha = 1;
  if (H0.pow > 0.45) for (let i = 0; i < (S.mode === 'strike' ? 4 : 2); i++) { const [x, y] = toXY(rand(-0.85, 0.85), rand(-0.6, 0.7)), z = zig(H0.x, H0.y + r * 0.7, x, y, 9, 13); poly(z, 3.2, '#8a20e088'); poly(z, 1, '#f4d8ff'); glow(x, y, 16, '#a040ff', 0.8); }
}
// ตัวละครที่ถูกดูด: ลอยวนขึ้นไปในหลุม แล้วตกกลับลงมา
function suckPose(m) {
  if (S.skill !== 'void' || S.mode !== 'strike' || m.suckT === undefined || m.suckT < 0) return null;
  const up = ease((S.mt - m.suckT) / 1.1); if (up <= 0) return null; const down = clamp((S.mt - NOVA - 0.05) / 0.5), k = up * (1 - down * down); if (k <= 0.001) return null;
  const a = m.ph + up * 6 + S.mt * 2.6, rad = 118 * k * (1 - k * 0.45) * (S.mt > SUCK ? 1 - ease((S.mt - SUCK) / (NOVA - SUCK)) * 0.8 : 1);
  return { x: lerp(m.x, HOLE.x, k) + Math.cos(a) * rad, y: lerp(m.y, HOLE.y + 16, k) + Math.sin(a) * rad * 0.4, s: 1 - 0.42 * k, r: down > 0 ? down * TAU2 : up * 9 * (m.ph > 3 ? 1 : -1), k };
}
function drawVoidFront() {
  const H0 = holeState(); if (H0 && H0.pow > 0.2) { g.lineWidth = 2; for (const o of S.safes) { g.globalAlpha = 0.55 + 0.35 * Math.sin(S.t * 6); g.strokeStyle = '#6dffc0'; g.beginPath(); g.ellipse(o.x, o.y, ZONE.rx - 7, ZONE.ry - 2, 0, 0, TAU2); g.stroke(); } g.globalAlpha = 1; }
  for (const m of mages) { const q = suckPose(m); if (!q) continue; glow(q.x, q.y - 22 * q.s, 26, '#ffffff', q.k * 0.32); g.save(); g.translate(q.x, q.y - 26 * q.s); g.rotate(q.r); g.scale(q.s, q.s); g.translate(-m.x, -m.y + 26); const hp = m.hp, inv = m.inv; m.hp = 2; m.inv = 0; drawMage(m); m.hp = hp; m.inv = inv; g.restore(); }
}
