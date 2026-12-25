'use strict';
// ฉากพิธีผนึกประตูหน้ารวมพลัง: วงเวทบนประตู นักเวทสี่ธาตุยิงพลังเข้าผนึก (วาดลงผืนฉากหลัง 640×360)
const Rite = (() => {
  const CX = 320, CY = 180, POS = [[206, 246], [258, 262], [382, 262], [434, 246]];   // สายฟ้า ไฟ น้ำแข็ง แสง
  const shots = [], power = [0, 0, 0, 0]; let last = 0;
  const add = (e) => { if (shots.length < 40) shots.push({ e, t: 0, bend: Math.random() * 2 - 1 }); power[e] = 1; };
  const reset = () => { shots.length = 0; power.fill(0); };
  function draw(q, now, bar, sheets, classes, st = {}) {
    const dt = Math.min(0.05, Math.max(0, now - last)); last = now; const k = Math.min(1, bar / 100);
    shadow(q, now, st);
    q.save(); q.globalCompositeOperation = 'lighter'; Gate.glow(q, CX, CY, 70 + k * 80, '#8a4ae0', 0.25 + k * 0.3); q.globalCompositeOperation = 'source-over';
    // วงเวทผนึก: ขอบหมุน + ส่วนที่เติมแล้วเรืองทอง
    q.translate(CX, CY);
    for (const [r, w, sp] of [[70, 2, 0.25], [56, 1, -0.4], [30, 1.5, 0.7]]) { q.save(); q.rotate(now * sp); q.strokeStyle = 'rgba(190,150,255,.55)'; q.lineWidth = w; q.beginPath(); q.arc(0, 0, r, 0, 7); q.stroke(); for (let i = 0; i < 12; i++) { q.rotate(Math.PI / 6); q.fillStyle = i / 12 < k ? '#ffe070' : '#6a4aa0'; q.fillRect(r - 2, -2, 4, 4); } q.restore(); }
    q.save(); q.rotate(now * 0.15); q.strokeStyle = 'rgba(255,214,90,' + (0.25 + k * 0.6) + ')'; q.lineWidth = 1.5; q.beginPath(); for (let i = 0; i <= 5; i++) { const a = i * Math.PI * 0.8 - Math.PI / 2; q.lineTo(Math.cos(a) * 56, Math.sin(a) * 56); } q.stroke(); q.restore();
    q.strokeStyle = '#ffd65a'; q.lineWidth = 5; q.lineCap = 'round'; q.beginPath(); q.arc(0, 0, 63, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); q.stroke();
    q.restore();
    q.save(); q.globalCompositeOperation = 'lighter'; Gate.glow(q, CX, CY, 14 + k * 34 + Math.sin(now * 5) * 2, '#ffe890', 0.35 + k * 0.5);
    for (let e = 0; e < 4; e++) {   // ลำพลังต่อเนื่อง แรงขึ้นเมื่อธาตุนั้นเพิ่งตอบถูก
      const [x, y] = POS[e], col = classes[e].col, p = power[e] = Math.max(0, power[e] - dt * 0.6), sx = x, sy = y - 44;
      q.strokeStyle = col; q.globalAlpha = 0.18 + p * 0.55; q.lineWidth = 1.5 + p * 5; q.beginPath();
      for (let i = 0; i <= 14; i++) { const u = i / 14, w = Math.sin(u * 9 - now * 9 + e) * 5 * Math.sin(u * Math.PI); q.lineTo(sx + (CX - sx) * u + w * 0.5, sy + (CY - sy) * u + w - Math.sin(u * Math.PI) * 18); } q.stroke(); q.globalAlpha = 1;
      Gate.glow(q, sx, sy, 10 + p * 14, col, 0.5 + p * 0.4);
    }
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i]; s.t += dt * 1.5; const [x, y] = POS[s.e], col = classes[s.e].col;
      if (s.t < 1) { const at = (u) => [x + (CX - x) * u + Math.sin(u * Math.PI) * s.bend * 46, y - 44 + (CY - y + 44) * u - Math.sin(u * Math.PI) * 52]; for (let j = 0; j < 6; j++) { const [px, py] = at(Math.max(0, s.t - j * 0.04)); Gate.glow(q, px, py, 11 - j * 1.4, col, 0.9 - j * 0.13); } const [px, py] = at(s.t); q.fillStyle = '#fff'; q.fillRect(px - 2, py - 2, 4, 4); }
      else if (s.t < 1.5) { const z = (s.t - 1) / 0.5; q.globalAlpha = 1 - z; q.strokeStyle = col; q.lineWidth = 3 * (1 - z) + 0.5; q.beginPath(); q.arc(CX, CY, 14 + z * 66, 0, 7); q.stroke(); q.globalAlpha = 1; Gate.glow(q, CX, CY, 36, col, 0.7 * (1 - z)); }
      else shots.splice(i, 1);
    }
    q.restore();
    cracks(q, st.cracks || 0);
    if (st.recoil > 0) { const z = 1 - st.recoil / 1.6; q.save(); q.globalCompositeOperation = 'lighter'; q.globalAlpha = 1 - z; q.strokeStyle = '#fff0b0'; q.lineWidth = 6 * (1 - z) + 1; q.beginPath(); q.arc(CX, CY, 40 + z * 260, 0, 7); q.stroke(); Gate.glow(q, CX, CY, 150, '#ffe890', 1 - z); q.restore(); }
    if (st.atk || st.danger) { const p = 0.5 + 0.5 * Math.sin(now * (st.atk && st.atk.t < 5 ? 14 : 7)), gr = q.createRadialGradient(320, 180, 130, 320, 180, 380); gr.addColorStop(0, 'rgba(200,0,30,0)'); gr.addColorStop(1, 'rgba(220,0,30,' + (0.25 + p * 0.35) + ')'); q.fillStyle = gr; q.fillRect(0, 0, 640, 360); }
    hole(q, now, st.hole || 0, CX, CY);
    if (st.count > 0) { const f = 1 - (now % 1), s = 46 + f * 14; q.save(); q.font = '900 ' + s + 'px sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineWidth = 6; q.strokeStyle = '#1a0008'; q.strokeText(st.count, CX, CY); q.fillStyle = st.count <= 3 ? '#ff4060' : '#ffffff'; q.fillText(st.count, CX, CY); q.restore(); }
    if (sheets) for (let e = 0; e < 4; e++) { const [x, y] = POS[e], s = 0.58; q.strokeStyle = classes[e].col; q.lineWidth = 1.5; q.beginPath(); q.ellipse(x, y, 24 + power[e] * 6, 7 + power[e] * 2, 0, 0, 7); q.stroke(); q.drawImage(sheets[e], 0, 140, 108, 140, x - 54 * s, y - 132 * s - power[e] * 4 + Math.sin(now * 2.4 + e) * 1.2, 108 * s, 140 * s); }
  }
  // เงาหัวมังกรชะโงกเหนือประตู ยิ่งอันตรายยิ่งใหญ่และชัด
  function shadow(q, now, st) {
    const t = st.threat || 0; if (t < 0.05) return; const a = Math.min(1, t * 1.3) * (1 - Math.min(1, st.recoil || 0)), bob = Math.sin(now * 2) * 3;
    q.save(); q.translate(CX, 146 - t * 20 + bob); q.scale(0.55 + t * 0.75, 0.55 + t * 0.75); q.globalAlpha = a * 0.92;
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
    if (sheets) for (let i = 0; i < 4; i++) { const [x, y] = POS[i], u = back ? z : Math.min(1, t / 1.5); if (u >= 1) continue; const a = u * u * 6, px = CX + (x - CX) * (1 - u) * Math.cos(a) - (y - 40 - CY) * (1 - u) * Math.sin(a), py = CY + (x - CX) * (1 - u) * Math.sin(a) + (y - 40 - CY) * (1 - u) * Math.cos(a), s = 1 - u * 0.85; q.save(); q.translate(px, py); q.rotate(a); q.scale(s, s); q.drawImage(sheets[i], 0, 0, 108, 140, -30, -40, 60, 78); q.restore(); }
    if (back && t < 4.4) { q.fillStyle = 'rgba(255,240,200,' + (1 - (t - 3.8) / 0.6) * 0.8 + ')'; q.fillRect(0, 0, 640, 360); }
  }
  return { add, draw, reset, swallow };
})();
