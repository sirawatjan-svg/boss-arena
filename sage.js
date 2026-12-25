'use strict';
// อาจารย์จอมเวท: ปรากฏตอนหลุมดำกลืน เพื่อย้อนเวลาให้ศิษย์ (ตัวละครของเกมเราเอง วาดเป็นพิกเซลด้วยโค้ด)
const Sage = (() => {
  const W = 130, H = 170;
  let art = null;
  function build() {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const q = c.getContext('2d', { willReadFrequently: true });
    const P = (col, ...v) => { q.fillStyle = col; q.beginPath(); for (let i = 0; i < v.length; i += 2) q.lineTo(v[i], v[i + 1]); q.closePath(); q.fill(); };
    const E = (col, x, y, rx, ry) => { q.fillStyle = col; q.beginPath(); q.ellipse(x, y, rx, ry, 0, 0, 7); q.fill(); };
    const L = (col, w, ...v) => { q.strokeStyle = col; q.lineWidth = w; q.lineCap = 'round'; q.lineJoin = 'round'; q.beginPath(); for (let i = 0; i < v.length; i += 2) q.lineTo(v[i], v[i + 1]); q.stroke(); };
    const gem = (x, y, rx, ry) => { P('#0c5a34', x, y - ry, x + rx, y, x, y + ry, x - rx, y); P('#1fbf6a', x, y - ry + 2, x + rx - 2, y, x, y + ry - 2, x - rx + 2, y); P('#7dffb8', x, y - ry + 2, x, y, x - rx + 2, y); P('#eafff4', x - rx * 0.35, y - ry * 0.45, x - rx * 0.05, y - ry * 0.55, x - rx * 0.25, y - ry * 0.15); };
    // ผ้าคลุมหลังบาน
    P('#0b3a26', 62, 52, 20, 100, 4, 160, 30, 154, 40, 166, 62, 158, 84, 166, 96, 154, 122, 160, 104, 100);
    P('#10502f', 62, 56, 30, 100, 20, 148, 44, 140, 62, 150, 82, 140, 104, 148, 94, 100);
    // ตัวเสื้อคลุม
    P('#17703f', 46, 70, 80, 70, 92, 162, 34, 162); P('#1f8a4e', 48, 72, 62, 72, 56, 162, 38, 162);
    P('#0e4a2c', 57, 76, 69, 76, 74, 162, 52, 162);
    L('#e8b93c', 3, 57, 78, 52, 160); L('#e8b93c', 3, 69, 78, 74, 160); L('#e8b93c', 3, 34, 160, 92, 160);
    for (const y of [116, 132, 148]) { P('#ffd86a', 63, y - 4, 67, y, 63, y + 4, 59, y); }
    P('#8a5a18', 47, 104, 79, 104, 80, 112, 46, 112); L('#ffd86a', 1.5, 47, 105, 79, 105); gem(63, 108, 6, 7);
    // แขนซ้ายยกฝ่ามือร่ายเวท
    P('#17703f', 82, 72, 108, 66, 118, 76, 100, 98, 84, 96); P('#0e4a2c', 100, 98, 118, 76, 114, 100); L('#e8b93c', 3, 108, 66, 119, 77);
    E('#e8b48a', 117, 64, 5, 6); L('#e8b48a', 2.4, 114, 61, 111, 53); L('#e8b48a', 2.4, 117, 59, 117, 50); L('#e8b48a', 2.4, 120, 60, 123, 52); L('#e8b48a', 2.4, 121, 64, 126, 60);
    // ผ้าพาดบ่าขอบทอง
    P('#0f5a34', 63, 60, 96, 74, 86, 88, 63, 80, 40, 88, 30, 74); L('#f5c94a', 2.6, 30, 74, 40, 88, 63, 80, 86, 88, 96, 74);
    gem(40, 77, 4, 5); gem(86, 77, 4, 5);
    // หมวกคลุมศีรษะ
    P('#10502f', 63, 4, 80, 24, 86, 52, 76, 64, 50, 64, 40, 52, 46, 24); P('#1f8a4e', 63, 4, 50, 24, 44, 52, 52, 60, 56, 30); P('#062416', 63, 24, 76, 36, 76, 58, 50, 58, 50, 36);
    L('#e8b93c', 2.4, 50, 60, 49, 36, 63, 23, 77, 36, 76, 60); gem(63, 18, 4, 6);
    // ใบหน้า คิ้ว ดวงตา
    E('#e8b48a', 63, 43, 10, 11); P('#c98e68', 63, 40, 66, 49, 61, 49);
    P('#f2f4f8', 51, 38, 61, 39, 60, 42, 53, 42); P('#f2f4f8', 75, 38, 65, 39, 66, 42, 73, 42);
    q.fillStyle = '#10301e'; q.fillRect(56, 43, 4, 2); q.fillRect(67, 43, 4, 2);
    // หนวดเคราขาวยาว
    P('#c4cbd8', 52, 48, 74, 48, 76, 68, 70, 84, 66, 80, 63, 100, 58, 82, 55, 88, 50, 66); P('#f2f4f8', 54, 49, 72, 49, 70, 68, 63, 92, 56, 70);
    L('#c4cbd8', 1.2, 60, 56, 59, 76); L('#c4cbd8', 1.2, 66, 56, 67, 74); P('#ffffff', 63, 49, 76, 56, 64, 54, 50, 56);
    // คทาทอง: ด้าม กรอบทองล้อมอัญมณีเขียว
    L('#8a5a18', 6, 24, 44, 20, 166); L('#f5c94a', 3, 23.5, 44, 19.5, 166); L('#fff0b0', 1, 23, 46, 19.5, 160);
    for (const y of [70, 96, 140]) { const x = 24 - (y - 44) * 0.033; P('#ffd86a', x - 5, y, x + 5, y, x + 4, y + 5, x - 4, y + 5); }
    for (const s of [-1, 1]) { L('#8a5a18', 6, 24, 46, 24 + s * 16, 34, 24 + s * 15, 16, 24 + s * 5, 4); L('#f5c94a', 3.4, 24, 46, 24 + s * 16, 34, 24 + s * 15, 16, 24 + s * 5, 4); L('#f5c94a', 2.4, 24 + s * 15, 24, 24 + s * 22, 17); E('#1fbf6a', 24 + s * 22, 17, 2.6, 2.6); }
    gem(24, 24, 11, 17); E('#f5c94a', 24, 45, 7, 4);
    // มือกำคทา
    P('#17703f', 42, 74, 30, 82, 22, 92, 34, 100, 50, 92); L('#e8b93c', 3, 24, 88, 34, 101); E('#e8b48a', 23, 90, 6, 5);
    // ตัดขอบให้คมแบบพิกเซล แล้วล้อมเส้นเข้ม
    const im = q.getImageData(0, 0, W, H), d = im.data, solid = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) { solid[i] = d[i * 4 + 3] > 110 ? 1 : 0; d[i * 4 + 3] = solid[i] ? 255 : 0; }
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (!solid[i] && (solid[i - 1] || solid[i + 1] || solid[i - W] || solid[i + W])) { d[i * 4] = 4; d[i * 4 + 1] = 18; d[i * 4 + 2] = 12; d[i * 4 + 3] = 255; } }
    q.putImageData(im, 0, 0); return c;
  }
  // นาฬิกาเวทย้อนเข็มอยู่หลังอาจารย์
  function clock(q, x, y, r, t, a) {
    q.save(); q.globalCompositeOperation = 'lighter'; q.globalAlpha = a; q.translate(x, y); q.lineCap = 'round';
    for (const [k, w, col] of [[1, 3, '#7dffb8'], [0.88, 1, '#ffd86a'], [1.12, 1, '#1fbf6a']]) { q.strokeStyle = col; q.lineWidth = w; q.beginPath(); q.arc(0, 0, r * k, 0, 7); q.stroke(); }
    q.save(); q.rotate(-t * 0.5); q.strokeStyle = '#ffd86a'; q.lineWidth = 2.5; for (let i = 0; i < 12; i++) { q.rotate(Math.PI / 6); q.beginPath(); q.moveTo(0, -r * 0.76); q.lineTo(0, -r * (i % 3 ? 0.85 : 0.68)); q.stroke(); q.fillStyle = '#7dffb8'; q.fillRect(-2, -r * 1.06, 4, 4); } q.restore();
    const fast = Math.max(1.2, 9 - t * 2);
    for (const [len, w, sp] of [[0.72, 2.5, fast], [0.48, 4.5, fast / 12]]) { const g = -t * sp - 1.57; q.strokeStyle = '#eafff4'; q.lineWidth = w; q.beginPath(); q.moveTo(0, 0); q.lineTo(Math.cos(g) * r * len, Math.sin(g) * r * len); q.stroke(); }
    q.restore();
  }
  // t = เวลาตั้งแต่เริ่มปรากฏ · ยืนบนขอบหิน เท้าอยู่ที่ y 212 เหนือแถวนักเรียน
  function draw(q, now, t) {
    if (t <= 0) return; if (!art) art = build();
    const k = Math.min(1, t / 0.9), e = 1 - Math.pow(1 - k, 3), S2 = 1.2, x = 320, foot = 214 - Math.sin(now * 1.8) * 3 + (1 - e) * 30, top = foot - H * S2, gx = x + (24 - 63) * S2, gy = top + 24 * S2;
    q.save();
    Gate.glow(q, x, foot - 100, 190, '#0f8a4a', 0.55 * e);
    clock(q, x, foot - 112, 104 * e, t, 0.85 * e);
    q.globalCompositeOperation = 'lighter'; q.globalAlpha = 0.5 * (1 - Math.min(1, t / 1.4)); q.fillStyle = '#b8ffd8'; q.fillRect(x - 60 * (1 - k * 0.5), -8, 120 * (1 - k * 0.5), foot + 8);
    q.globalCompositeOperation = 'source-over'; q.globalAlpha = e; q.imageSmoothingEnabled = false; q.drawImage(art, x - 63 * S2, top, W * S2, H * S2);
    Gate.glow(q, gx, gy, 30 + Math.sin(now * 7) * 5, '#4dffa0', 0.9 * e); Gate.glow(q, x + (117 - 63) * S2, top + 58 * S2, 22, '#7dffb8', 0.8 * e);
    q.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 40; i++) { const p = (t * 0.5 + i * 0.137) % 1, a = i * 2.4 - t * 2, d = 30 + (1 - p) * 150; q.globalAlpha = p * e; q.fillStyle = i % 3 ? '#7dffb8' : '#ffd86a'; q.fillRect(gx + Math.cos(a) * d * (1 - p), gy + Math.sin(a) * d * (1 - p), 2.5, 2.5); }
    q.restore();
  }
  // เส้นเวลาขดวน: หมุนทวนเข็ม ดาวหางไหลย้อนจากวงนอกเข้าหาจุดเริ่ม แล้วบรรจบเป็นวงเดียว
  function rewind(q, now, t, dur, seg) {
    const p = Math.min(1, t / dur), done = t - dur, fade = done > 0 ? Math.max(0, 1 - done / 0.9) : 1;
    if (fade <= 0) return;
    const X = 320, Y = 118, TH = Math.PI * 7, at = (th) => { const rr = 6 + th * 8.6, a = th - now * 1.4 - t * 3; return [X + Math.cos(a) * rr * 1.25, Y + Math.sin(a) * rr * 0.78]; };
    q.save();
    q.globalAlpha = 0.14 * fade; q.fillStyle = '#2fe0a0'; q.fillRect(0, 0, 640, 360);
    q.globalAlpha = 0.2 * fade; q.fillStyle = '#001a10'; for (let y = 360 - (now * 240) % 9; y > 0; y -= 9) q.fillRect(0, y, 640, 2);   // เส้นกวาดเหมือนเทปกรอกลับ
    q.globalCompositeOperation = 'lighter'; q.lineCap = 'round'; q.lineJoin = 'round';
    const path = (a0, a1) => { q.beginPath(); for (let th = a0; th <= a1; th += 0.16) q.lineTo(...at(th)); q.stroke(); };
    const head = TH * (1 - p * p * (3 - 2 * p));
    q.globalAlpha = 0.35 * fade; q.strokeStyle = '#3fbf8a'; q.lineWidth = 1.5; path(0, head);
    q.globalAlpha = 0.45 * fade; q.strokeStyle = '#2fe0a0'; q.lineWidth = 7; path(head, TH); q.globalAlpha = 0.95 * fade; q.strokeStyle = '#d8ffe8'; q.lineWidth = 2; path(head, TH);
    for (let th = 0.6, i = 0; th < TH; th += 0.9, i++) { const [x, y] = at(th), lit = th >= head; q.globalAlpha = (lit ? 1 : 0.4) * fade; q.fillStyle = lit ? '#ffe070' : '#5fae8a'; q.beginPath(); q.moveTo(x, y - 4); q.lineTo(x + 4, y); q.lineTo(x, y + 4); q.lineTo(x - 4, y); q.fill(); }
    q.globalAlpha = 1; const [hx, hy] = at(head); if (p < 1) Gate.glow(q, hx, hy, 26, '#eafff4', 1);
    Gate.glow(q, X, Y, 24 + Math.sin(now * 9) * 4, '#ffd65a', 0.9 * fade);   // จุดเดิม
    if (done > 0) { const k = done / 0.9; q.globalAlpha = fade; q.strokeStyle = '#fff0b0'; q.lineWidth = 6 * fade + 1; q.beginPath(); q.ellipse(X, Y, k * 420, k * 260, 0, 0, 7); q.stroke(); Gate.glow(q, X, Y, 130, '#fff8d0', fade); }
    // เลขเวลาไหลกลับจาก 0:00 ไปเต็มหลอด
    q.globalCompositeOperation = 'source-over'; q.globalAlpha = fade; const sec = Math.round(seg * p), txt = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
    q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineWidth = 6; q.strokeStyle = '#03140d';
    q.font = '900 38px "Leelawadee UI", Tahoma, sans-serif'; q.strokeText(txt, 104, 66); q.fillStyle = done > 0 ? '#ffe070' : '#d8ffe8'; q.fillText(txt, 104, 66);
    q.font = '900 15px "Leelawadee UI", Tahoma, sans-serif'; const label = done > 0 ? 'กลับมาที่จุดเดิม' : 'ย้อนเวลา'; q.lineWidth = 4; q.strokeText(label, 104, 96); q.fillText(label, 104, 96);
    if (done <= 0) { q.fillStyle = '#7dffb8'; for (const x of [34, 46]) { q.beginPath(); q.moveTo(x, 96); q.lineTo(x + 11, 89); q.lineTo(x + 11, 103); q.fill(); } }
    q.restore();
  }
  return { draw, rewind };
})();
