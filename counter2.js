'use strict';
// ท่าสวนแบบที่ 2 และ 3 ของแต่ละธาตุ (ใช้จังหวะเวลาเดียวกับแบบแรก จึงไม่กระทบความเสียหาย)
const CNAME = [   // สายฟ้า ไฟ น้ำแข็ง แสง
  ['อสนีบาตทลายฟ้า!', 'ทัณฑ์อัสนีห้าสาย!', 'มังกรอัสนีคำราม!'],
  ['ปักษาเพลิงพิโรธ!', 'อุกกาบาตเพลิงถล่ม!', 'พายุเพลิงเกลียวนรก!'],
  ['เหมันต์ผนึกมังกร!', 'พายุหิมะคลั่ง!', 'หอกเหมันต์ถล่มฟ้า!'],
  ['ดาบสวรรค์พิพากษา!', 'ฝนศรแสงพันดอก!', 'สุริยันจุติ!'],
];
const VLAST = [-1, -1, -1, -1];
function pickVariants() { return VLAST.map((last, e) => (VLAST[e] = last < 0 ? Math.random() * 3 | 0 : (last + 1 + (Math.random() * 2 | 0)) % 3)); }
const HS = [2, 0, 4, 1, 3];
const zbolt = (p, q, w, a) => { const z = zig(p[0], p[1], q[0], q[1], 9, 16); poly(z, w * 3, `rgba(255,190,30,${0.34 * a})`); poly(z, w, `rgba(255,240,140,${a})`); poly(z, w * 0.35, `rgba(255,255,255,${a})`); };
const ringAt = (x, y, r, a, flat = 0.45) => { if (a <= 0) return; g.globalAlpha = a; g.drawImage(RING, x - r, y - r * flat, r * 2, r * flat * 2); g.globalAlpha = 1; };

function boltAlt(v, T, t, a) {
  const k = T - CT.bolt - 0.15; if (k < 0 || T >= CT.big) return;
  if (v === 1) {   // สายฟ้าเส้นยักษ์ฟาดลงทีละหัว แล้วค้างเป็นเสาคุกสายฟ้า
    HS.forEach((hk, i) => { const age = k - i * 0.2; if (age < 0) return; const [x, y] = headAt(hk), f = clamp(1 - age / 0.4);
      for (let j = 0; j < 3; j++) zbolt([x + rand(-8, 8), -10], [x, y], 7 * f + 1.2, a);
      if (f > 0) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,220,90,${0.45 * f})`; g.fillRect(x - 22 * f, -10, 44 * f, y + 10); g.globalCompositeOperation = 'source-over'; }
      glow(x, y, 34 + 50 * f, '#ffd21f', a); ringAt(x, y + 6, 20 + age * 110, (1 - age * 1.6) * a);
    });
  } else {   // มังกรสายฟ้าเลื้อยร้อยทุกหัว
    const path = (u) => [320 + Math.sin(u * 5.2 + 1.4) * 250 * (1 - u * 0.35), 30 + u * 110 + Math.sin(u * 11) * 46], head = clamp(k / 1.05), pts = [];
    for (let i = 0; i < 24; i++) { const u = head - i * 0.022; if (u < 0) break; pts.push(path(u)); }
    g.globalCompositeOperation = 'lighter';
    for (let i = pts.length - 1; i >= 0; i--) { const [x, y] = pts[i], r = 30 - i * 0.9; g.globalAlpha = a * (1 - i / 30); g.drawImage(glowSprite('#ffd21f'), x - r, y - r, r * 2, r * 2); if (i % 3 === 0) zbolt([x, y], [x + rand(-34, 34), y + rand(-30, 30)], 1.4, a); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (pts.length > 1) { poly(pts, 13, `rgba(255,200,40,${0.55 * a})`); poly(pts, 6, `rgba(255,245,160,${a})`); poly(pts, 2, `rgba(255,255,255,${a})`); const [x, y] = pts[0], [bx, by] = pts[1], an = Math.atan2(y - by, x - bx);
      for (const d of [-1, 1]) { zbolt([x, y], [x + Math.cos(an + d * 0.5) * 40, y + Math.sin(an + d * 0.5) * 40], 3, a); zbolt([x, y], [x - Math.cos(an - d * 0.9) * 46, y - Math.sin(an - d * 0.9) * 46], 2, a); } glow(x, y, 46, '#ffffff', a); }
  }
}

function fireAlt(v, T, t) {
  const F = bakeFx(), k = T - CT.fire, born = ease(k / 0.6), dive = clamp((T - CT.dive) / (CT.hitFire - CT.dive));
  g.fillStyle = `rgba(40,4,0,${0.34 * born})`; g.fillRect(-10, -10, W + 20, H + 20);
  const ball = bakeBall().ball, rock = (x, y, r, dx, dy) => { const an = Math.atan2(dy, dx); g.save(); g.translate(x, y); g.rotate(an + Math.PI / 2); g.drawImage(F.flame[(x + t * 14 | 0) % 8 & 7], -r * 0.9, -r * 0.4, r * 1.8, r * 4); g.restore(); g.drawImage(ball, x - r * 1.5, y - r * 1.5, r * 3, r * 3); glow(x, y, r * 2.4, '#ff7a10', 0.8); };
  if (v === 1) {   // ฝนอุกกาบาต แล้วลูกยักษ์ปิดท้าย
    for (let i = 0; i < 12; i++) { const at = 0.1 + i * 0.1, q = (k - at) / 0.42; if (q < 0) continue; const [hx, hy] = headAt(HS[i % 5]), sx = hx + (i % 2 ? 190 : -190), sy = -60;
      if (q < 1) rock(lerp(sx, hx, q * q), lerp(sy, hy, q * q), 11, hx - sx, hy - sy); else if (q < 1.8) { const z = (q - 1) / 0.8; ringAt(hx, hy, 14 + z * 70, 1 - z); glow(hx, hy, 30 + z * 40, '#ff6a10', 1 - z); } }
    if (dive > 0) rock(320, lerp(-90, CHEST[1], dive * dive), 26 + dive * 16, 0, 1); else if (T > CT.dive - 0.6) { const c = clamp((T - CT.dive + 0.6) / 0.6); glow(320, 0, 60 + c * 130, '#ff7a10', c); }
  } else {   // เสาเพลิงหมุนรอบ บีบเข้าหากลางอก
    const squeeze = dive * dive, spin = k * 2.6 + k * k * 1.2;
    const col = Array.from({ length: 6 }, (_, i) => { const an = spin + i * Math.PI / 3; return { x: 320 + Math.cos(an) * 260 * (1 - squeeze * 0.92) * born, y: 262 + Math.sin(an) * 46 * (1 - squeeze), z: Math.sin(an), i }; }).sort((p, q) => p.z - q.z);
    for (const c of col) { const h = (150 + c.z * 34 + squeeze * 90) * born, w = 46 + c.z * 10; glow(c.x, c.y, 40, '#ff5a10', 0.7); g.globalAlpha = 0.95; for (let j = 0; j < 3; j++) g.drawImage(F.flame[(c.i + j * 2 + (t * 14 | 0)) % 8], c.x - w / 2 + Math.sin(t * 9 + c.i + j) * 7, c.y - h * (0.55 + j * 0.3), w * (1 - j * 0.18), h * 0.62); g.globalAlpha = 1;
      if (Math.random() < 0.5) C.bits.push({ x: c.x, y: c.y - rand(10, h), vx: rand(-20, 20), vy: rand(-70, -20), g: -20, life: rand(0.3, 0.7), c: '#ffc040', s: rand(1.5, 3) }); }
    for (let i = 0; i < 3; i++) ringAt(320, 262 - i * 52, (250 - i * 40) * (1 - squeeze * 0.8) * born, 0.6, 0.2);
    glow(...CHEST, 30 + squeeze * 190, '#ffd040', squeeze);
  }
}

function iceAlt(v, T, t) {
  const F = bakeFx(), k = T - CT.ice; if (T >= CT.freeze + 0.2) return; const fade = clamp((CT.freeze + 0.2 - T) / 0.3);
  if (v === 1) {   // พายุหมุนเกล็ดน้ำแข็งกลืนมังกร
    const rise = ease(k / 0.7), items = [];
    for (let i = 0; i < 46; i++) { const u = i / 46, an = t * (4.2 - u * 2) + i * 2.4, r = (70 + u * 250) * rise, x = 320 + Math.cos(an) * r, y = 268 - u * 230 * rise + Math.sin(an) * r * 0.16; items.push({ x, y, z: Math.sin(an), an, i }); }
    for (let i = 0; i < 6; i++) ringAt(320, 262 - i * 40 * rise, (80 + i * 46) * rise, 0.45 * fade, 0.18);
    for (const s of items.sort((p, q) => p.z - q.z)) { const h = 20 + s.z * 9 + (s.i % 3) * 6, w = h * 0.46; g.globalAlpha = fade * (0.7 + s.z * 0.3); g.save(); g.translate(s.x, s.y); g.rotate(s.an + Math.PI); g.drawImage(F.spike[s.i % 3], -w / 2, -h / 2, w, h); g.restore(); if (s.i % 4 === 0) glow(s.x, s.y, 16, '#7fdcff', fade); }
    g.globalAlpha = 1; glow(320, 150, 190 * rise, '#8fe4ff', 0.45 * fade);
  } else {   // หอกน้ำแข็งยักษ์ร่วงจากฟ้าปักทุกหัว
    const lance = bakeBall().lance;
    for (let i = 0; i < 10; i++) { const at = i * 0.085, q = (k - at) / 0.3; if (q < 0) continue; const hk = HS[i % 5], [hx, hy] = headAt(hk), side = i < 5 ? -1 : 1, sx = hx + side * 130, sy = -70, f = Math.min(1, q * q), x = lerp(sx, hx + side * 12, f), y = lerp(sy, hy + 6, f);
      g.globalAlpha = fade; g.save(); g.translate(x, y); g.rotate(Math.atan2(hy - sy, hx - sx)); const s = hk === 4 ? 0.8 : 0.6; g.drawImage(lance, -236 * s, -32 * s, 240 * s, 64 * s); g.restore(); g.globalAlpha = 1;
      glow(x, y, 24, '#7fdcff', fade); if (q >= 1 && q < 2.2) { const z = (q - 1) / 1.2; ringAt(hx, hy + 8, 12 + z * 80, (1 - z) * fade); } }
  }
}

function holyAlt(v, T, t, a) {
  const k = T - CT.swords;
  if (v === 1) {   // ลูกศรแสงร่วงเป็นสายจากวงเวทบนฟ้า
    if (k < 0 || T > CT.pillar + 0.5) return; g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 90; i++) { const at = (i % 30) * 0.03 + Math.floor(i / 30) * 0.14, q = (k - at) / 0.34; if (q < 0 || q > 1.5) continue; const [hx, hy] = headAt(HS[i % 5]), tx = hx + (hash(i, 2) - 0.5) * 60, ty = hy + (hash(i, 4) - 0.5) * 40, sx = 320 + (hash(i, 6) - 0.5) * 300, sy = 34;
      if (q < 1) { const p = (u) => [lerp(sx, tx, u) + Math.sin(u * Math.PI) * (tx - 320) * 0.5, lerp(sy, ty, u * u)]; const [x1, y1] = p(q), [x0, y0] = p(Math.max(0, q - 0.16)); g.strokeStyle = 'rgba(255,215,90,.55)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 1.5; g.stroke(); }
      else glow(tx, ty, 18 * (1.5 - q) * 2, '#ffe070', a * (1.5 - q) * 2); }
    g.globalCompositeOperation = 'source-over';
  } else {   // ดวงตะวันศักดิ์สิทธิ์ลงจุติ แผ่รัศมีเผาทุกหัว
    if (T < CT.light + 0.3 || T > CT.pillar + 0.6) return; const born = ease((T - CT.light - 0.3) / 1.0), down = ease((T - CT.swords) / (CT.pillar - CT.swords)), y = lerp(30, 118, down), r = 18 + born * 34 + down * 16;
    g.globalCompositeOperation = 'lighter'; g.save(); g.translate(320, y); g.rotate(t * 0.5); for (let i = 0; i < 16; i++) { const len = (i % 2 ? 210 : 340) * born * (0.85 + 0.15 * Math.sin(t * 7 + i)); g.rotate(Math.PI / 8); g.fillStyle = `rgba(255,220,110,${0.17 * a})`; g.beginPath(); g.moveTo(0, -r * 0.3); g.lineTo(len, 0); g.lineTo(0, r * 0.3); g.fill(); } g.restore();
    if (k > 0) for (const hk of HS) { const [hx, hy] = headAt(hk), w = 5 + 3 * Math.sin(t * 30 + hk), reach = clamp(k / 0.35); g.strokeStyle = `rgba(255,205,80,${0.45 * a})`; g.lineWidth = w * 2.4; g.beginPath(); g.moveTo(320, y); g.lineTo(lerp(320, hx, reach), lerp(y, hy, reach)); g.stroke(); g.strokeStyle = `rgba(255,255,230,${a})`; g.lineWidth = w * 0.7; g.stroke(); if (reach >= 1) glow(hx, hy, 34 + w * 2, '#ffe070', a); }
    g.globalCompositeOperation = 'source-over'; glow(320, y, r * 3.4, '#ffd040', a); g.fillStyle = `rgba(255,244,190,${a})`; g.beginPath(); g.arc(320, y, r, 0, 7); g.fill(); glow(320, y, r * 1.6, '#ffffff', a);
  }
}
