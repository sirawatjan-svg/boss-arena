'use strict';
// ฉากหน้ารวมพลัง: นักเรียนทุกคนยืนหน้าประตู ตอบถูกแล้วตัวใหญ่ ยิงลำแสงใส่หลุมดำ (วาดลงผืนฉากหลัง 640×360)
const Rite = (() => {
  const CX = 320, CY = 162, FIRE = 4;   // ยิงครั้งละ 4 วิ แล้วตัวเล็กลงเหมือนเดิม
  let recs = new Map(), last = 0, clock = 0;
  const add = (m) => { const c = recs.get(m) || { s: 1 }; c.until = clock + FIRE; c.woke = true; recs.set(m, c); };
  const reset = () => { recs = new Map(); };
  // ตำแหน่งยืน: แถวล่างเต็มก่อน แถวบนซ้อนเหลื่อมกัน
  function spot(i, n) {
    const cols = Math.max(8, Math.ceil(n / 4)), rows = Math.ceil(n / cols), row = Math.floor(i / cols), inRow = row === rows - 1 ? n - row * cols : cols, col = i - row * cols, vis = Math.min(640, 360 * innerWidth / Math.max(1, innerHeight)), gap = Math.min(76, (vis - 40) / cols);   // จอ 4:3 ตัดขอบซ้ายขวา ต้องบีบแถวให้พอดีจอ
    return [CX + (col - (inRow - 1) / 2) * gap + (row % 2 ? gap * 0.22 : -gap * 0.22), 310 - (rows - 1 - row) * 33];
  }
  function beam(q, now, x, y, col, k, phase, lite) {
    const wave = (u) => Math.sin(u * 11 - now * 14 + phase) * 4 * Math.sin(u * Math.PI);
    const path = () => { q.beginPath(); for (let i = 0; i <= 12; i++) { const u = i / 12; q.lineTo(x + (CX - x) * u + wave(u), y + (CY - y) * u + wave(u) * 0.5); } };
    q.save(); q.globalCompositeOperation = 'lighter'; q.lineCap = 'round';
    if (lite) { path(); q.strokeStyle = col; q.globalAlpha = 0.75 * k; q.lineWidth = 6; q.stroke(); q.strokeStyle = '#fff'; q.lineWidth = 1.6; q.stroke(); q.restore(); return; }   // ยิงพร้อมกันหลายคน วาดแบบเบาเครื่อง
    path(); q.strokeStyle = col; q.globalAlpha = 0.45 * k; q.lineWidth = 11; q.stroke(); q.globalAlpha = 0.9 * k; q.lineWidth = 5; q.stroke(); path(); q.strokeStyle = '#fff'; q.lineWidth = 1.8; q.stroke();
    q.globalAlpha = 1; Gate.glow(q, x, y, 14, col, k); Gate.glow(q, CX + Math.sin(now * 9 + phase) * 8, CY + Math.cos(now * 7 + phase) * 8, 22, col, 0.8 * k);
    q.restore();
  }
  // ตัวที่ยังหลับ: อบภาพสีหม่นไว้ครั้งเดียว (ใช้ filter ทุกเฟรมจะหน่วง)
  const DIM = [];
  function dim(sheets, e) {
    if (!DIM[e]) { const c = document.createElement('canvas'); c.width = 108; c.height = 140; const x = c.getContext('2d'); x.filter = 'grayscale(.75) brightness(.72)'; x.drawImage(sheets[e], 0, 140, 108, 140, 0, 0, 108, 140); DIM[e] = c; }
    return DIM[e];
  }
  function crowd(q, now, dt, sheets, classes, list, won) {
    const at = list.map((m, i) => { let c = recs.get(m); if (!c) recs.set(m, c = { s: 1 }); const left = (c.until || 0) - now, fire = left > 0; c.s += ((fire ? (swallow.firing > 6 ? 1.35 : 1.75) : 1) - c.s) * Math.min(1, dt * 9); const [x, y] = spot(i, list.length); return { m, c, x, y, fire, k: Math.min(1, left * 2) }; });
    swallow.firing = at.filter((p) => p.fire).length;
    for (const p of at) if (p.fire) beam(q, now, p.x + 11 * p.c.s, p.y - 30 * p.c.s, classes[p.m.el].col, p.k, p.x, swallow.firing > 8);
    if (swallow.firing > 8) Gate.glow(q, CX, CY, 60, '#fff0b0', 0.8);
    const names = [], busy = at.filter((p) => p.fire).length;
    for (const p of [...at].sort((u, v) => (u.fire - v.fire) || (u.y - v.y))) {
      const { m, c, x, y, fire } = p, s = 0.36 * c.s, col = classes[m.el].col, bob = fire ? Math.sin(now * 18 + x) * 1.2 : Math.sin(now * 2.6 + x) * 0.8;
      q.save(); q.globalAlpha = 0.9; q.fillStyle = 'rgba(0,0,0,.45)'; q.beginPath(); q.ellipse(x, y, 15 * c.s, 4 * c.s, 0, 0, 7); q.fill(); q.strokeStyle = won.has(m) ? '#ffe070' : col; q.lineWidth = won.has(m) ? 2.4 : 1.1; q.globalAlpha = c.woke || won.has(m) ? 1 : 0.3; q.stroke(); q.restore();
      if (c.woke) q.drawImage(sheets[m.el], 0, 140, 108, 140, x - 54 * s, y - 132 * s + bob, 108 * s, 140 * s); else q.drawImage(dim(sheets, m.el), x - 54 * s, y - 132 * s + bob, 108 * s, 140 * s);
      names.push({ text: m.name, x, y: fire ? y - 54 * c.s : y + 8, fire, woke: c.woke, won: won.has(m) });
    }
    q.save(); q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round';
    for (const n of names.sort((u, v) => u.fire - v.fire)) {
      q.font = n.fire ? (busy > 6 ? '900 10px "Leelawadee UI", Tahoma, sans-serif' : '900 14px "Leelawadee UI", Tahoma, sans-serif') : '700 8px "Leelawadee UI", Tahoma, sans-serif';
      const t = n.text.length > 12 ? n.text.slice(0, 11) + '…' : n.text;
      q.lineWidth = n.fire ? 4 : 2.5; q.strokeStyle = '#10021f'; q.strokeText(t, n.x, n.y); q.fillStyle = n.fire ? (n.won ? '#ffe070' : '#ffffff') : n.woke ? '#e8dcff' : '#8a84a0'; q.fillText(t, n.x, n.y);
    }
    q.restore();
  }
  function draw(q, now, bar, sheets, classes, st = {}) {
    const dt = Math.min(0.05, Math.max(0, now - last)); last = now; clock = now; const k = Math.min(1, bar / 100);
    shadow(q, now, st);
    q.save(); q.globalCompositeOperation = 'lighter'; Gate.glow(q, CX, CY, 70 + k * 80, '#8a4ae0', 0.25 + k * 0.3); q.globalCompositeOperation = 'source-over';
    // วงเวทผนึก: ขอบหมุน + ส่วนที่เติมแล้วเรืองทอง
    q.translate(CX, CY);
    for (const [r, w, sp] of [[70, 2, 0.25], [56, 1, -0.4], [30, 1.5, 0.7]]) { q.save(); q.rotate(now * sp); q.strokeStyle = 'rgba(190,150,255,.55)'; q.lineWidth = w; q.beginPath(); q.arc(0, 0, r, 0, 7); q.stroke(); for (let i = 0; i < 12; i++) { q.rotate(Math.PI / 6); q.fillStyle = i / 12 < k ? '#ffe070' : '#6a4aa0'; q.fillRect(r - 2, -2, 4, 4); } q.restore(); }
    q.save(); q.rotate(now * 0.15); q.strokeStyle = 'rgba(255,214,90,' + (0.25 + k * 0.6) + ')'; q.lineWidth = 1.5; q.beginPath(); for (let i = 0; i <= 5; i++) { const a = i * Math.PI * 0.8 - Math.PI / 2; q.lineTo(Math.cos(a) * 56, Math.sin(a) * 56); } q.stroke(); q.restore();
    q.strokeStyle = '#ffd65a'; q.lineWidth = 5; q.lineCap = 'round'; q.beginPath(); q.arc(0, 0, 63, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); q.stroke();
    q.restore();
    cracks(q, st.cracks || 0);
    if (st.recoil > 0) { const z = 1 - st.recoil / 1.6; q.save(); q.globalCompositeOperation = 'lighter'; q.globalAlpha = 1 - z; q.strokeStyle = '#fff0b0'; q.lineWidth = 6 * (1 - z) + 1; q.beginPath(); q.arc(CX, CY, 40 + z * 260, 0, 7); q.stroke(); Gate.glow(q, CX, CY, 150, '#ffe890', 1 - z); q.restore(); }
    if (st.atk || st.danger) { const p = 0.5 + 0.5 * Math.sin(now * (st.atk && st.atk.t < 5 ? 14 : 7)), gr = q.createRadialGradient(320, 180, 130, 320, 180, 380); gr.addColorStop(0, 'rgba(200,0,30,0)'); gr.addColorStop(1, 'rgba(220,0,30,' + (0.25 + p * 0.35) + ')'); q.fillStyle = gr; q.fillRect(0, 0, 640, 360); }
    hole(q, now, (st.hole || 0) * (1 - Math.min(0.25, (swallow.firing || 0) * 0.02)), CX, CY);   // ลำแสงช่วยกันดันหลุมดำให้หดลง
    if (st.count > 0) { const f = 1 - (now % 1), s = 46 + f * 14; q.save(); q.font = '900 ' + s + 'px sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineWidth = 6; q.strokeStyle = '#1a0008'; q.strokeText(st.count, CX, CY); q.fillStyle = st.count <= 3 ? '#ff4060' : '#ffffff'; q.fillText(st.count, CX, CY); q.restore(); }
    if (sheets && st.actors) crowd(q, now, dt, sheets, classes, st.actors, st.won || new Set());
  }
  // เงาหัวมังกรชะโงกเหนือประตู ยิ่งอันตรายยิ่งใหญ่และชัด
  function shadow(q, now, st) {
    const t = st.threat || 0; if (t < 0.05) return; const a = Math.min(1, t * 1.3) * (1 - Math.min(1, st.recoil || 0)), bob = Math.sin(now * 2) * 3;
    q.save(); q.translate(CX, 128 - t * 20 + bob); q.scale(0.55 + t * 0.75, 0.55 + t * 0.75); q.globalAlpha = a * 0.92;
    for (const d of [-1, 0, 1]) { const hx = d * 112, hy = d ? 16 + Math.sin(now * 2.4 + d) * 6 : -14;
      q.strokeStyle = '#07010f'; q.lineWidth = d ? 26 : 36; q.lineCap = 'round'; q.beginPath(); q.moveTo(d * 34, 92); q.quadraticCurveTo(d * 130, 60, hx, hy + 8); q.stroke();
      q.save(); q.translate(hx, hy); q.rotate(d * 0.28); const s = d ? 0.72 : 1; q.scale(s, s); q.fillStyle = '#07010f';
      q.beginPath(); q.moveTo(-30, -8); q.lineTo(-56, -52); q.lineTo(-18, -28); q.lineTo(0, -40); q.lineTo(18, -28); q.lineTo(56, -52); q.lineTo(30, -8); q.lineTo(22, 20); q.lineTo(8, 34 + t * 10); q.lineTo(-8, 34 + t * 10); q.lineTo(-22, 20); q.closePath(); q.fill();
      q.strokeStyle = 'rgba(190,60,255,' + (0.5 * t) + ')'; q.lineWidth = 2; q.stroke();
      for (const e of [-1, 1]) { Gate.glow(q, e * 13, -8, 9 + t * 7, '#ff1040', a); q.fillStyle = '#ffe0e8'; q.fillRect(e * 13 - 4, -9, 8, 3); }
      q.restore(); }
    q.restore();
  }
  function cracks(q, n) {
    q.save(); q.strokeStyle = '#ff5070'; q.lineWidth = 2;
    for (let i = 0; i < Math.min(n, 6); i++) { let x = CX, y = CY, a = i * 2.4 + 0.5; q.beginPath(); q.moveTo(x, y); for (let j = 1; j <= 6; j++) { a += Math.sin(i * 7 + j * 3) * 0.6; x += Math.cos(a) * 12; y += Math.sin(a) * 12; q.lineTo(x, y); } q.stroke(); }
    q.restore();
  }
  // หลุมดำเวท: จานหมุนรอบขอบ เส้นพลังถูกดูดเข้า ยิ่ง g สูงยิ่งใหญ่
  function hole(q, now, g, x, y, R) {
    if (!R && g < 0.03) return; const r = R || 12 + g * 118;
    q.save();
    q.globalCompositeOperation = 'lighter'; Gate.glow(q, x, y, r * 2.1, '#7a20d0', 0.55); Gate.glow(q, x, y, r * 1.45, '#ff3080', 0.2 + g * 0.2);
    q.translate(x, y);
    for (let i = 0; i < 46; i++) { const k = 1 - (now * (0.35 + (i % 5) * 0.08) + i * 0.217) % 1, a = i * 2.4 + (1 - k) * 4 + now * 0.6, d = r + k * r * 1.5; q.strokeStyle = i % 3 ? '#b070ff' : '#ff70b0'; q.globalAlpha = (1 - k) * 0.9; q.lineWidth = 1.5; q.beginPath(); q.arc(0, 0, d, a, a + 0.25 + (1 - k) * 0.5); q.stroke(); }
    q.globalAlpha = 1; q.globalCompositeOperation = 'source-over';
    const gr = q.createRadialGradient(0, 0, r * 0.55, 0, 0, r * 1.12); gr.addColorStop(0, '#000'); gr.addColorStop(0.75, '#08000f'); gr.addColorStop(1, 'rgba(60,0,100,0)'); q.fillStyle = gr; q.beginPath(); q.arc(0, 0, r * 1.12, 0, 7); q.fill();
    q.globalCompositeOperation = 'lighter';
    for (const [m, w, sp, col] of [[1, 4, 2.2, '#e0a0ff'], [1.14, 2, -1.6, '#ff4090'], [1.3, 1.2, 1.1, '#8050ff']]) { q.strokeStyle = col; q.lineWidth = w; for (let j = 0; j < 3; j++) { const a = now * sp + j * 2.1; q.beginPath(); q.arc(0, 0, r * m, a, a + 1.3); q.stroke(); } }
    q.restore();
  }
  // ฉากกลืน: หลุมขยายเต็มจอ ตัวละครถูกดูดหมุนเข้าไป แล้ว (ถ้าไม่ใช่ครั้งสุดท้าย) ดีดกลับออกมา
  function swallow(q, now, t, lose, sheets) {
    const back = !lose && t > 3.8, z = back ? Math.max(0, 1 - (t - 3.8) / 1.1) : Math.min(1, t / 1.6), R = 20 + z * z * 420;
    if (z > 0) hole(q, now, 1, CX, CY, R);
    const list = swallow.actors || [], u = back ? z : Math.min(1, t / 1.5);
    if (sheets && u < 1) list.forEach((m, i) => { const [x, y] = spot(i, list.length), a = u * u * 6 + (i % 5) * u * 0.3, dx = (x - CX) * (1 - u), dy = (y - 20 - CY) * (1 - u), s = 0.36 * (1 - u * 0.8); q.save(); q.translate(CX + dx * Math.cos(a) - dy * Math.sin(a), CY + dx * Math.sin(a) + dy * Math.cos(a)); q.rotate(a); q.drawImage(sheets[m.el], 0, 140, 108, 140, -54 * s, -70 * s, 108 * s, 140 * s); q.restore(); });
    if (back && t < 4.4) { q.fillStyle = 'rgba(255,240,200,' + (1 - (t - 3.8) / 0.6) * 0.8 + ')'; q.fillRect(0, 0, 640, 360); }
  }
  const woke = (m) => !!recs.get(m)?.woke;
  return { add, draw, reset, swallow, woke };
})();
