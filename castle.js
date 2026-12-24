'use strict';
// ลานปราสาทฉากสู้บอส: ปราสาทหลังเดียวกับหน้าแรก (ใช้หินและหอคอยชุดเดียวกันจาก scene.js)
// วาดในพิกัดโลกของสนาม กล้องซูมเข้าออกแล้วปราสาทขยับตาม · มังกรพังประตูกลางออกมาตอนเปิดตัว
const Castle = (() => {
  const { stones, tower, poly, rnd, STONE, STONE2, glow } = Gate;
  const X0 = -200, Y0 = -90, CW = 1040, CH = 570;
  const AX = 320, R = 104, SPRING = 150, FOOT = 252, BREAK = 0.9;
  const JEWEL = ['#ffc91f', '#ff5418', '#38ccff', '#e8e8ff', '#b030ff'];
  const archPath = (q, r) => { q.beginPath(); q.moveTo(AX - r, FOOT); q.lineTo(AX - r, SPRING); q.quadraticCurveTo(AX - r, SPRING - r, AX, SPRING - r * 1.15); q.quadraticCurveTo(AX + r, SPRING - r, AX + r, SPRING); q.lineTo(AX + r, FOOT); q.closePath(); };
  const layer = (fn) => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; const q = c.getContext('2d'); q.translate(-X0, -Y0); fn(q); return c; };
  function battlements(q, x0, x1, y, tone, seed) { for (let x = x0; x < x1; x += 26) stones(q, x, y - 13, 15, 14, tone, seed + x); }

  function buildWalls() {
    return layer((q) => {
      // กำแพงชั้นนอกและหอคอยไกล
      stones(q, X0, 150, CW, 104, STONE2, 3); battlements(q, X0, X0 + CW, 150, STONE2, 4);
      tower(q, -60, 92, 56, 254, 3); tower(q, 700, 92, 56, 254, 5); tower(q, 152, 84, 44, 254, 2); tower(q, 488, 84, 44, 254, 4);
      // ตัวปราสาทกลางหลังมังกร
      stones(q, 176, 52, 288, 202, STONE, 11); battlements(q, 176, 462, 52, STONE, 9);
      // หอใหญ่สองข้างลาน
      tower(q, 44, 66, 78, 262, 1); tower(q, 596, 66, 78, 262, 7); tower(q, -168, 40, 70, 262, 1); tower(q, 808, 40, 70, 262, 7);
      for (let i = 0; i < 34; i++) { const x = 190 + (i % 17) * 15.6, y = 74 + Math.floor(i / 17) * 34; if (rnd(i, 21) < 0.45 || Math.abs(x - AX) < R + 22) continue; q.fillStyle = '#05030c'; q.fillRect(x - 3, y - 2, 8, 14); q.fillStyle = rnd(i, 22) > 0.5 ? '#ffb040' : '#ff7a2a'; q.fillRect(x - 1, y, 4, 10); }
      // ธงห้าธาตุ
      for (const [x, i] of [[20, 0], [68, 2], [572, 3], [620, 1], [200, 4], [440, 4]]) { const y = x > 100 && x < 540 ? 70 : 96, h = 62; q.fillStyle = '#3a2c16'; q.fillRect(x - 11, y - 3, 22, 3); poly(q, [[x - 9, y], [x + 9, y], [x + 9, y + h], [x, y + h - 10], [x - 9, y + h]], '#150c28'); poly(q, [[x - 7, y], [x + 7, y], [x + 7, y + h - 5], [x, y + h - 13], [x - 7, y + h - 5]], JEWEL[i] + '66'); poly(q, [[x, y + 14], [x + 5, y + 23], [x, y + 32], [x - 5, y + 23]], JEWEL[i]); }
      // ซุ้มประตู
      archPath(q, R + 16); q.fillStyle = '#3b3070'; q.fill(); archPath(q, R + 10); q.fillStyle = '#0a0616'; q.fill(); archPath(q, R + 5); q.fillStyle = '#2a2250'; q.fill(); archPath(q, R); q.fillStyle = '#05020a'; q.fill();
      JEWEL.forEach((col, i) => { const x = AX + (i - 2) * 30, y = 14 + Math.abs(i - 2) * 7; poly(q, [[x, y - 9], [x + 6, y], [x, y + 9], [x - 6, y]], '#05030c'); poly(q, [[x, y - 6], [x + 4, y], [x, y + 6], [x - 4, y]], col); });
      // เงาด้านบนให้มังกรเด่นหน้าปราสาท
      const g2 = q.createLinearGradient(0, -40, 0, 254); g2.addColorStop(0, 'rgba(3,2,12,0.34)'); g2.addColorStop(1, 'rgba(3,2,12,0.1)'); q.globalCompositeOperation = 'source-atop'; q.fillStyle = g2; q.fillRect(X0, Y0, CW, 344); q.globalCompositeOperation = 'source-over';
    });
  }
  function buildCourt() {   // พื้นลานหินหน้าประตู ไล่ขนาดตามระยะ
    return layer((q) => {
      const g2 = q.createLinearGradient(0, 248, 0, 480); g2.addColorStop(0, '#221839'); g2.addColorStop(1, '#090614'); q.fillStyle = g2; q.fillRect(X0, 248, CW, 480 - 248);
      for (let row = 0, y = 250; y < 480; row++, y += 8 + row * 2.6) { const s = 28 + row * 10, h = 7 + row * 2.6; for (let x = AX - s * 30 - (row % 2) * s / 2; x < X0 + CW; x += s) { if (x + s < X0) continue; const k = rnd(Math.round(x), Math.round(y)); q.fillStyle = k > 0.7 ? '#2b2048' : k > 0.3 ? '#241a3f' : '#1d1534'; q.fillRect(x + 1, y, s - 2, h - 1); q.fillStyle = '#382c5e'; q.fillRect(x + 1, y, s - 2, 1); if (k > 0.93) { q.fillStyle = '#0a0616'; q.fillRect(x + s * 0.3, y + 2, s * 0.35, 1); } } }
      q.fillStyle = '#05030c'; q.fillRect(X0, 248, CW, 3);
      // พรมแดงจากประตูถึงลาน
      poly(q, [[AX - 52, 250], [AX + 52, 250], [AX + 80, 300], [AX - 80, 300]], '#4a0d1c'); poly(q, [[AX - 44, 250], [AX - 40, 250], [AX - 62, 300], [AX - 68, 300]], '#b4862c'); poly(q, [[AX + 40, 250], [AX + 44, 250], [AX + 68, 300], [AX + 62, 300]], '#b4862c');
    });
  }
  function buildDoor() {   // บานประตูปิดสนิท (ใช้ตัดเป็นชิ้นตอนพัง)
    return layer((q) => {
      q.save(); archPath(q, R - 2); q.clip();
      for (let x = AX - R, i = 0; x < AX + R; x += 16, i++) { q.fillStyle = i % 2 ? '#2e1b24' : '#25141d'; q.fillRect(x, 20, 15, FOOT - 20); q.fillStyle = '#472a30'; q.fillRect(x, 20, 1.5, FOOT - 20); q.fillStyle = '#10090f'; q.fillRect(x + 15, 20, 1, FOOT - 20); }
      for (const y of [86, 142, 200]) { q.fillStyle = '#171524'; q.fillRect(AX - R, y, R * 2, 14); q.fillStyle = '#56517a'; q.fillRect(AX - R, y, R * 2, 2); q.fillStyle = '#a49dd0'; for (let x = AX - R + 8; x < AX + R; x += 18) q.fillRect(x, y + 6, 3, 3); }
      q.fillStyle = '#05030a'; q.fillRect(AX - 1.5, 20, 3, FOOT - 20); q.strokeStyle = '#b88a3a'; q.lineWidth = 4; for (const s of [-1, 1]) { q.beginPath(); q.arc(AX + s * 18, 172, 10, 0, 7); q.stroke(); }
      q.restore();
    });
  }
  // ชิ้นประตูที่กระเด็น: ตารางชิ้นคงที่ คำนวณตำแหน่งจากเวลา จึงเล่นซ้ำได้ทุกครั้ง
  const PIECES = []; for (let i = 0, x = AX - R; x < AX + R; x += 23) for (let y = 34; y < FOOT; y += 36, i++) { const dx = (x + 11 - AX) / R; PIECES.push({ x, y, vx: dx * (120 + rnd(i, 1) * 180) + (rnd(i, 2) - 0.5) * 60, vy: -60 - rnd(i, 3) * 190 + (y - 140) * 0.3, va: (rnd(i, 4) - 0.5) * 9, grow: rnd(i, 5) * 0.45 - 0.2 }); }

  let walls = null, court = null, door = null;
  const warm = () => { if (!walls) { walls = buildWalls(); court = buildCourt(); door = buildDoor(); } };
  function torch(q, x, y, t, s = 1) { q.fillStyle = '#0a0614'; q.fillRect(x - 2.5 * s, y, 5 * s, 16 * s); q.fillRect(x - 7 * s, y - 3 * s, 14 * s, 4 * s); for (let i = 0; i < 8; i++) { const k = (t * 1.5 + i / 8 + x) % 1, z = (1 - k) * 6 * s + 1; q.fillStyle = k < 0.35 ? '#ffe9a0' : k < 0.65 ? '#ff8a28' : '#b02c14'; q.fillRect(x - z / 2 + Math.sin(t * 6 + i * 2) * 3 * k * s, y - 6 * s - k * 20 * s, z, z); } glow(q, x, y - 9 * s, 42 * s, '#ff7a2a', 0.42 + 0.1 * Math.sin(t * 13 + x)); }

  // o.cine = เวลาของฉากเปิดตัว (null = ฉากสู้ ประตูพังแล้ว) · o.fire = 0..1 ปราสาทไฟไหม้ (พ่ายแพ้) · o.dawn = แสงเช้า (ชนะ)
  function draw(q, t, o = {}) {
    warm(); const c = o.cine, shut = c !== null && c !== undefined && c < BREAK, age = c === null || c === undefined ? 99 : c - BREAK;
    q.drawImage(walls, X0, Y0);
    // ในซุ้มประตู: แสงแดงจากส่วนลึก
    q.save(); archPath(q, R - 1); q.clip();
    const pulse = 0.5 + 0.5 * Math.sin(t * 1.7); glow(q, AX, 190, 150, o.dawn ? '#ffb060' : '#8a1230', o.dawn ? 0.55 : 0.55 + 0.25 * pulse); glow(q, AX, 236, 70, o.dawn ? '#fff0b0' : '#ff5a20', 0.35 + 0.2 * pulse);
    if (shut) { const k = c / BREAK, j = Math.sin(t * 90) * 2.5 * k; q.drawImage(door, X0 + j, Y0); glow(q, AX, 190, 30 + k * 120, '#ff6a20', k); q.fillStyle = `rgba(255,220,150,${k * k})`; q.fillRect(AX - 1.5 - k * 3, 40, 3 + k * 6, FOOT - 40); }
    else { q.drawImage(door, AX - R - X0, 150 - Y0, 16, FOOT - 150, AX - R, 150, 16, FOOT - 150); q.drawImage(door, AX + R - 30 - X0, 176 - Y0, 30, FOOT - 176, AX + R - 30, 176, 30, FOOT - 176); }   // เศษบานที่ยังค้างบานพับ
    q.restore();
    for (const [x, y, s] of [[104, 182, 1.2], [536, 182, 1.2], [196, 196, 1], [444, 196, 1], [-112, 196, 1], [752, 196, 1]]) torch(q, x, y, t, s);
    if (o.fire > 0.02) for (const [x, y, s] of [[44, 40, 3.4], [596, 40, 3.4], [152, 62, 2.4], [488, 62, 2.4], [250, 40, 2.8], [390, 40, 2.8]]) torch(q, x, y + 10, t * 1.3, s * o.fire);
    q.drawImage(court, X0, Y0);
    // เศษหินหักหน้าประตู
    if (!shut) for (let i = 0; i < 26; i++) { const side = i % 2 ? 1 : -1, x = AX + side * (58 + rnd(i, 7) * 96), y = 250 + rnd(i, 8) * 14, s = 3 + rnd(i, 9) * 7; poly(q, [[x - s, y], [x - s * 0.3, y - s * 0.8], [x + s * 0.7, y - s * 0.5], [x + s, y]], i % 3 ? '#1b1432' : '#2e1c28'); q.fillStyle = '#4a3c72'; q.fillRect(x - s * 0.3, y - s * 0.8, s * 0.7, 1); }
  }
  // ชิ้นประตูและฝุ่นที่พุ่งมาข้างหน้า (วาดหลังมังกร)
  function debris(q, c) {
    warm(); const a = c - BREAK; if (a < 0 || a > 2.6) return;
    for (const p of PIECES) { const x = p.x + 11 + p.vx * a, y = p.y + 18 + p.vy * a + 330 * a * a, s = 1 + p.grow * a; if (y > 480) continue; q.save(); q.globalAlpha = Math.min(1, (2.6 - a) * 1.4); q.translate(x, y); q.rotate(p.va * a); q.scale(s, s); const j = (n) => rnd(p.x + p.y * 7, n) * 9; q.beginPath(); q.moveTo(-11 + j(1), -18); q.lineTo(11, -18 + j(2)); q.lineTo(11 - j(3), 4); q.lineTo(11 - j(4) * 0.5, 18 - j(5)); q.lineTo(-11 + j(6), 18); q.lineTo(-11, -18 + j(7) * 2); q.clip(); q.drawImage(door, p.x - X0, p.y - Y0, 23, 36, -11.5, -18, 23, 36); q.restore(); }
    if (a < 0.9) { glow(q, AX, 170, 90 + a * 300, '#ffb060', 1 - a / 0.9); for (let i = 0; i < 40; i++) { const an = rnd(i, 11) * 6.283, d = (30 + rnd(i, 12) * 240) * a; q.globalAlpha = 1 - a / 0.9; q.fillStyle = i % 2 ? '#ffd890' : '#ff7a2a'; q.fillRect(AX + Math.cos(an) * d, 170 + Math.sin(an) * d * 0.7, 3, 3); } q.globalAlpha = 1; }
  }
  let inlay = null;
  function floor(q) {
    if (!inlay) { inlay = document.createElement('canvas'); inlay.width = 1280; inlay.height = 720; const c = inlay.getContext('2d'); c.scale(2, 2); const { cx, cy, rx, ry } = FLOOR;
      const ring = (dx, dy, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(cx, cy + dy, rx + dx, ry + dx * ry / rx, 0, 0, 7); c.fill(); };
      ring(22, 3, 'rgba(3,1,10,0.55)'); ring(15, 2, '#0a0616'); ring(14, 0, '#43366e'); ring(11, 0, '#2c2150');
      for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283, x = Math.cos(a), y = Math.sin(a); c.strokeStyle = '#0d0820'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(cx + x * rx, cy + y * ry); c.lineTo(cx + x * (rx + 14), cy + y * (ry + 14 * ry / rx)); c.stroke(); }
      c.save(); c.beginPath(); c.ellipse(cx, cy, rx + 1, ry + 1, 0, 0, 7); c.clip(); c.drawImage(ART.floor, 0, 0, 640, 360); c.restore(); }
    q.drawImage(inlay, 0, 0, 640, 360);
  }
  return { draw, debris, floor, warm, BREAK };
})();
