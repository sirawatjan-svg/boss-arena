'use strict';
// ฉากประตูปราสาทใต้ฟ้ามืดครึ้ม (หน้าแรก ตั้งค่า ล็อบบี้ ช่วงรวมพลัง) · วาดด้วยโค้ด ไม่เผยตัวบอส
const Gate = (() => {
  const W = 640, H = 360, cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const rnd = (i, j = 0) => { const h = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return h - Math.floor(h); };
  const smooth = (t) => t * t * (3 - 2 * t);
  const noise = (x, y, px) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j), a = (i % px + px) % px, b = (a + 1) % px; return (rnd(a, j) * (1 - u) + rnd(b, j) * u) * (1 - v) + (rnd(a, j + 1) * (1 - u) + rnd(b, j + 1) * u) * v; };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.5);
  // แผ่นเมฆต่อกันได้แนวนอน ไล่สีแบบพิกเซล
  function clouds(w, h, seed, cols, cover) {
    const c = cv(w, h), q = c.getContext('2d'), im = q.createImageData(w, h), rgb = cols.map((s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let f = 0, amp = 0.55, cell = 96; for (let o = 0; o < 4; o++) { f += amp * noise(x / cell + seed, y / cell * 1.9 + seed * 3, Math.round(w / cell)); amp *= 0.52; cell /= 2; }
      const edge = Math.min(1, y / (h * 0.12), (h - y) / (h * 0.35)), d = (f - cover) * 3.2 * edge; if (d <= 0.04) continue;
      const k = Math.max(0, Math.min(rgb.length - 1, Math.floor(d * rgb.length + BAYER[(y % 4) * 4 + x % 4] * 0.9))), p = (y * w + x) * 4;
      im.data[p] = rgb[k][0]; im.data[p + 1] = rgb[k][1]; im.data[p + 2] = rgb[k][2]; im.data[p + 3] = Math.min(255, 90 + d * 260);
    }
    q.putImageData(im, 0, 0); return c;
  }
  const poly = (q, pts, fill) => { q.fillStyle = fill; q.beginPath(); pts.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.closePath(); q.fill(); };
  function stones(q, x, y, w, h, base, seed) {   // กำแพงหินก่อเป็นก้อน มีขอบแสง
    q.fillStyle = base[0]; q.fillRect(x, y, w, h);
    for (let row = 0, yy = y; yy < y + h; row++, yy += 9) for (let xx = x - (row % 2) * 9; xx < x + w; xx += 18) { const a = Math.max(x, xx + 1), b = Math.min(x + w, xx + 17); if (b <= a) continue; const s = rnd(xx + seed, yy); q.fillStyle = base[s > 0.72 ? 2 : s > 0.2 ? 1 : 0]; q.fillRect(a, yy + 1, b - a, Math.min(8, y + h - yy - 1)); q.fillStyle = base[3]; q.fillRect(a, yy + 1, b - a, 1); if (s > 0.9) { q.fillStyle = '#05030c'; q.fillRect(a + 3, yy + 3, 4, 1); q.fillRect(a + 6, yy + 4, 1, 3); } }
  }
  const STONE = ['#15102a', '#211a3d', '#2a2250', '#3b3070'], STONE2 = ['#0e0a1e', '#171230', '#1f183e', '#2d2458'];
  function tower(q, cx, top, w, base, seed) {
    stones(q, cx - w / 2, top, w, base - top, seed % 2 ? STONE : STONE2, seed); stones(q, cx - w / 2 - 5, top - 10, w + 10, 12, STONE, seed + 3);
    for (let x = cx - w / 2 - 5; x < cx + w / 2; x += 14) stones(q, x, top - 19, 9, 10, STONE, seed + x);
    poly(q, [[cx - w / 2 - 2, top - 18], [cx, top - 18 - w * 1.05], [cx + w / 2 + 2, top - 18]], '#120b24'); poly(q, [[cx, top - 18 - w * 1.05], [cx + w / 2 + 2, top - 18], [cx + 3, top - 18]], '#2a1848');
    q.fillStyle = '#4a2a70'; q.fillRect(cx - 1, top - 26 - w * 1.05, 2, 12);
    for (let i = 0; i < 3; i++) { const y = top + 14 + i * 40; q.fillStyle = '#05030c'; q.fillRect(cx - 3, y, 6, 13); q.fillRect(cx - 2, y - 2, 4, 2); }
  }
  function buildCastle() {
    const c = cv(W, H), q = c.getContext('2d');
    stones(q, 96, 176, 448, 130, STONE2, 5); for (let x = 96; x < 544; x += 24) stones(q, x, 165, 13, 12, STONE2, x);
    tower(q, 128, 128, 58, 308, 1); tower(q, 512, 128, 58, 308, 7); tower(q, 214, 108, 52, 308, 2); tower(q, 426, 108, 52, 308, 4);
    stones(q, 240, 96, 160, 212, STONE, 11); for (let x = 240; x < 400; x += 22) stones(q, x, 85, 13, 12, STONE, x + 9);
    // โค้งประตู
    const arch = (r, fill) => { q.fillStyle = fill; q.beginPath(); q.moveTo(320 - r, 308); q.lineTo(320 - r, 190); q.quadraticCurveTo(320 - r, 190 - r, 320, 190 - r * 1.15); q.quadraticCurveTo(320 + r, 190 - r, 320 + r, 190); q.lineTo(320 + r, 308); q.fill(); };
    arch(70, '#3b3070'); arch(65, '#0a0616'); arch(60, '#2a2250'); arch(55, '#030208');
    // เครื่องหมายอัญมณีห้าธาตุเหนือประตู
    ['#ffc91f', '#ff5418', '#38ccff', '#e8e8ff', '#b030ff'].forEach((col, i) => { const x = 276 + i * 22, y = 112 + Math.abs(i - 2) * 6; poly(q, [[x, y - 7], [x + 5, y], [x, y + 7], [x - 5, y]], '#05030c'); poly(q, [[x, y - 5], [x + 3, y], [x, y + 5], [x - 3, y]], col); });
    return c;
  }
  function buildDoor(side) {   // บานประตูไม้คาดเหล็ก
    const c = cv(60, 180), q = c.getContext('2d');
    for (let x = 0; x < 55; x += 11) { q.fillStyle = rnd(x, side) > 0.5 ? '#2c1a22' : '#24141d'; q.fillRect(x, 0, 10, 180); q.fillStyle = '#41262c'; q.fillRect(x, 0, 1, 180); q.fillStyle = '#120a10'; q.fillRect(x + 10, 0, 1, 180); }
    for (const y of [46, 92, 140]) { q.fillStyle = '#161422'; q.fillRect(0, y, 55, 9); q.fillStyle = '#4a4668'; q.fillRect(0, y, 55, 2); q.fillStyle = '#8c86b8'; for (let x = 5; x < 55; x += 12) q.fillRect(x, y + 4, 2, 2); }
    q.strokeStyle = '#8a6a30'; q.lineWidth = 3; q.beginPath(); q.arc(side < 0 ? 43 : 12, 118, 7, 0, 7); q.stroke();
    return c;
  }
  function buildGround() {
    const c = cv(W, H), q = c.getContext('2d'); const g = q.createLinearGradient(0, 296, 0, H); g.addColorStop(0, '#1c1430'); g.addColorStop(1, '#070410'); q.fillStyle = g; q.fillRect(0, 296, W, H - 296);
    for (let row = 0, y = 300; y < H; row++, y += 7 + row * 3) { const s = 26 + row * 9; for (let x = 320 - s * 14 - (row % 2) * s / 2; x < W; x += s) { q.fillStyle = rnd(x, y) > 0.5 ? '#231a3c' : '#1d1533'; q.fillRect(x + 1, y, s - 2, 6 + row * 3); q.fillStyle = '#342858'; q.fillRect(x + 1, y, s - 2, 1); } }
    return c;
  }
  function buildCrag() {   // โขดหินหน้าจอสองข้าง ให้ฉากมีชั้นลึก
    const c = cv(W, H), q = c.getContext('2d');
    for (const s of [1, -1]) { const X = (x) => (s > 0 ? x : W - x); poly(q, [[X(0), 190], [X(22), 214], [X(34), 205], [X(52), 262], [X(78), 286], [X(96), 330], [X(128), 360], [X(0), 360]], '#05030b'); poly(q, [[X(22), 214], [X(34), 205], [X(52), 262], [X(30), 250]], '#181032'); q.fillStyle = '#05030b'; q.fillRect(X(14) - 2, 150, 4, 66); poly(q, [[X(14), 160], [X(38), 148], [X(32), 154]], '#05030b'); }
    return c;
  }
  // ฉากรวมพลัง: ปราสาทยกขึ้นครึ่งบน ครึ่งล่างเป็นลานของนักเรียน แยกชั้นด้วยขอบหิน
  function buildWings() {   // กำแพงต่อสองข้าง เพราะปราสาทถูกย่อลง
    const c = cv(1000, H), q = c.getContext('2d'); q.translate(180, 0);
    for (const [a, b] of [[-180, 100], [540, 820]]) { stones(q, a, 196, b - a, 112, STONE2, 21); for (let x = a; x < b - 13; x += 24) stones(q, x, 185, 13, 12, STONE2, x); }
    tower(q, 24, 140, 54, 308, 3); tower(q, 616, 140, 54, 308, 5); tower(q, -92, 112, 60, 308, 2); tower(q, 732, 112, 60, 308, 4);
    return c;
  }
  function buildPlaza() {
    const c = cv(W, H), q = c.getContext('2d');
    const g = q.createLinearGradient(0, 214, 0, H); g.addColorStop(0, '#3a2c66'); g.addColorStop(0.5, '#2a1f4c'); g.addColorStop(1, '#130d26'); q.fillStyle = g; q.fillRect(0, 214, W, H - 214);
    for (let row = 0, y = 218; y < H; row++, y += 9 + row * 3) { const h2 = 8 + row * 3, t = 34 + row * 14; for (let x = 320 - t * 12 - (row % 2) * t / 2; x < W; x += t) { q.fillStyle = rnd(x, y) > 0.5 ? 'rgba(150,120,230,0.10)' : 'rgba(0,0,0,0.14)'; q.fillRect(x + 1, y, t - 2, h2); q.fillStyle = 'rgba(190,165,255,0.16)'; q.fillRect(x + 1, y, t - 2, 1); } }
    q.strokeStyle = 'rgba(255,214,110,0.28)'; q.lineWidth = 2; for (const [rx, ry] of [[250, 58], [206, 46]]) { q.beginPath(); q.ellipse(320, 282, rx, ry, 0, 0, 7); q.stroke(); }
    q.fillStyle = 'rgba(0,0,0,0.6)'; q.fillRect(0, 212, W, 9);   // เงาใต้ขอบ
    for (let x = -6; x < W; x += 34) { stones(q, x, 204, 33, 9, ['#2a2250', '#4a3c86', '#5c4aa0', '#6d5ab4'], x + 41); }
    q.fillStyle = '#c9b4ff'; q.fillRect(0, 203, W, 2); q.fillStyle = '#05030c'; q.fillRect(0, 213, W, 2);
    return c;
  }
  let ready = null;
  function assets() {
    if (ready) return ready;
    return (ready = { back: clouds(1024, 220, 3, ['#1a1436', '#261c4a', '#35265e'], 0.36), mid: clouds(1024, 200, 11, ['#221a42', '#382a62', '#523a80', '#715098'], 0.47), front: clouds(1024, 150, 23, ['#0c0820', '#150f30', '#231844'], 0.45), castle: buildCastle(), doorL: buildDoor(-1), doorR: buildDoor(1), ground: buildGround(), crag: buildCrag() });
  }
  const scroll = (g, img, y, x) => { const o = -(((x % img.width) + img.width) % img.width); for (let dx = o; dx < W; dx += img.width) g.drawImage(img, Math.round(dx * 2) / 2, y); };
  const glow = (g, x, y, r, col, a) => { if (a <= 0.01) return; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, a); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); };
  function bolt(g, x0, y0, x1, y1, seed, w) { const pts = [[x0, y0]]; for (let i = 1; i < 9; i++) { const k = i / 9; pts.push([x0 + (x1 - x0) * k + (rnd(seed, i) - 0.5) * 34, y0 + (y1 - y0) * k + (rnd(seed, i + 40) - 0.5) * 8]); } pts.push([x1, y1]);
    for (const [lw, col] of [[w * 4, 'rgba(150,110,255,0.3)'], [w * 2, '#c8b0ff'], [w, '#ffffff']]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); } }
  // t = เวลา · o: shake 0..1 ความแรงประตูสั่น · rage 0..1 โกรธ · open 0..1 ประตูเปิด · eyes 0..1 ดวงตาในฟ้า · quake ความสั่นทั้งจอ
  function draw(g, t, o = {}) {
    const a = assets(), rage = o.rage || 0, open = o.open || 0, beat = (t * (0.45 + rage * 0.5)) % 1, thud = beat < 0.22 ? Math.sin(beat / 0.22 * Math.PI) : 0, power = 0.35 + (o.shake || 0) * 0.65 + rage * 0.6, hit = thud * power;
    const q = (o.quake || 0) + hit * 1.6; g.save(); g.translate(Math.sin(t * 71) * q * 1.6, Math.cos(t * 83) * q * 1.2);
    const sky = g.createLinearGradient(0, 0, 0, 300); sky.addColorStop(0, '#04030d'); sky.addColorStop(0.6, rage > 0.5 ? '#2a0c2c' : '#161034'); sky.addColorStop(1, rage > 0.5 ? '#5a1424' : '#38205a'); g.fillStyle = sky; g.fillRect(-8, -8, W + 16, H + 16);
    scroll(g, a.back, -8, t * 4);
    // ฟ้าแลบเป็นระยะ
    const period = 3.6 - rage * 2, n = Math.floor(t / period), ft = t - n * period - rnd(n, 2) * period * 0.5, lit = ft > 0 && ft < 0.5 ? (ft < 0.08 ? 1 : ft < 0.16 ? 0.25 : ft < 0.24 ? 0.8 : 1 - ft / 0.5) : 0, lx = 60 + rnd(n, 5) * 520;
    glow(g, lx, 50, 260, '#8a6adc', lit * 0.75); if (lit > 0.2) bolt(g, lx, 0, lx + (rnd(n, 9) - 0.5) * 140, 120 + rnd(n, 4) * 60, n, 1.4);
    scroll(g, a.mid, 6, t * 11 + 300);
    if (o.eyes > 0.01) { const e = o.eyes; for (const [i, ex, ey, col] of [[0, 320, 56, '#d060ff'], [1, 210, 70, '#ffc91f'], [2, 430, 70, '#ff5418'], [3, 118, 98, '#38ccff'], [4, 522, 98, '#e8e8ff']]) { const k = Math.max(0, Math.min(1, e * 2 - i * 0.2)); if (!k) continue; for (const s of [-1, 1]) { glow(g, ex + s * 13, ey, 18, col, k * 0.9); g.globalAlpha = k; poly(g, [[ex + s * 6, ey + 2], [ex + s * 20, ey - 5], [ex + s * 17, ey + 3]], '#ffffff'); g.globalAlpha = 1; } } }
    scroll(g, a.front, -46, t * 24);
    glow(g, 320, 250, 250, rage > 0.3 ? '#ff2a1a' : '#8a2aa0', 0.28 + hit * 0.25 + rage * 0.2);
    if (o.lift) { if (!a.wings) { a.wings = buildWings(); a.plaza = buildPlaza(); } g.save(); g.translate(320, 206); g.scale(0.74, 0.74); g.translate(-320, -308); g.drawImage(a.wings, -180, 0); }
    g.drawImage(a.castle, 0, 0);
    // แสงแดงหลังประตู: รอดตามร่อง แรงขึ้นทุกครั้งที่กระแทก
    const red = Math.min(1, 0.4 + hit * 0.8 + rage * 0.4 + open);
    g.save(); g.beginPath(); g.moveTo(265, 308); g.lineTo(265, 190); g.quadraticCurveTo(265, 135, 320, 127); g.quadraticCurveTo(375, 135, 375, 190); g.lineTo(375, 308); g.clip();
    g.fillStyle = `rgb(${Math.round(90 + red * 160)},${Math.round(14 + open * 90)},${Math.round(20 + open * 30)})`; g.fillRect(265, 120, 110, 190); glow(g, 320, 230, 90, '#ffb040', open * 0.9 + hit * 0.4);
    const gap = 1 + hit * 3 + open * 52, j = hit * Math.sin(t * 90) * 1.5;
    g.drawImage(a.doorL, 265 - gap + j, 128); g.drawImage(a.doorR, 320 + gap - j, 128); g.restore();
    glow(g, 320, 225, 44 + hit * 30 + open * 90, '#ff3a20', red * 0.7);
    for (let i = 0; i < 7; i++) { const s = (rnd(i, 3) - 0.5) * 2, len = (0.3 + hit + rage * 0.5) * (30 + rnd(i) * 46); g.globalAlpha = Math.min(0.9, 0.2 + hit * 0.8 + rage * 0.3) * red; g.strokeStyle = '#ff7a3a'; g.lineWidth = 1; g.beginPath(); g.moveTo(320, 160 + i * 21); g.lineTo(320 + s * len, 160 + i * 21 + s * len * 0.35); g.stroke(); } g.globalAlpha = 1;
    if (!o.lift) {
    g.drawImage(a.ground, 0, 0);
    { const gr = g.createLinearGradient(0, 300, 0, 360); gr.addColorStop(0, `rgba(255,50,30,${0.2 + hit * 0.45})`); gr.addColorStop(1, 'rgba(255,50,30,0)'); g.save(); g.globalCompositeOperation = 'lighter'; poly(g, [[320 - 4 - gap, 300], [320 + 4 + gap, 300], [380 + gap * 2, 360], [260 - gap * 2, 360]], gr); g.restore(); }
    for (const [x, y] of [[238, 270], [402, 270], [150, 292], [490, 292]]) { g.fillStyle = '#0a0614'; g.fillRect(x - 2, y, 4, 26); g.fillRect(x - 6, y - 3, 12, 4); for (let i = 0; i < 9; i++) { const k = (t * 1.5 + i / 9 + x) % 1; g.fillStyle = k < 0.35 ? '#ffe9a0' : k < 0.65 ? '#ff8a28' : '#b02c14'; const s = (1 - k) * 6 + 1; g.fillRect(x - s / 2 + Math.sin(t * 6 + i * 2) * 3 * k, y - 6 - k * 22, s, s); } glow(g, x, y - 10, 46, '#ff7a2a', 0.4 + 0.1 * Math.sin(t * 13 + x)); }
    }
    // ฝุ่นร่วงจากซุ้มประตู และสะเก็ดไฟลอย
    for (let i = 0; i < 46; i++) { const k = (t * (0.35 + rnd(i) * 0.4) + rnd(i, 1)) % 1, x = 252 + rnd(i, 2) * 136; g.globalAlpha = (1 - k) * (0.15 + hit * 0.7 + rage * 0.3); g.fillStyle = '#b8a0c8'; g.fillRect(x + Math.sin(k * 6 + i) * 3, 128 + k * k * 176, rnd(i, 4) > 0.8 ? 2 : 1, 2); }
    if (o.lift) {
      g.restore(); g.drawImage(a.plaza, 0, 0);
      for (const x of [34, 176, 464, 606]) { g.fillStyle = '#0a0614'; g.fillRect(x - 2, 190, 4, 16); g.fillRect(x - 5, 188, 10, 3); for (let i = 0; i < 7; i++) { const k = (t * 1.5 + i / 7 + x) % 1; g.fillStyle = k < 0.35 ? '#fff0b0' : k < 0.7 ? '#ff9a30' : '#d03a18'; g.fillRect(x - 3 + Math.sin(i * 2 + t * 6) * 2, 187 - k * 13, 6 - k * 4, 3); } glow(g, x, 184, 26, '#ff8a20', 0.45); }
    }
    for (let i = 0; i < 50; i++) { const x = (rnd(i, 6) * W + Math.sin(t * 0.7 + i) * 18), y = H - ((t * (12 + rnd(i, 7) * 22) + rnd(i, 8) * 380) % 380); g.globalAlpha = 0.65; g.fillStyle = i % 3 ? '#ff7a3a' : '#c890ff'; g.fillRect(x, y, i % 8 ? 1 : 2, i % 8 ? 1 : 2); } g.globalAlpha = 1;
    if (!o.lift) g.drawImage(a.crag, 0, 0);
    if (lit > 0) { g.fillStyle = `rgba(190,170,255,${lit * 0.1})`; g.fillRect(-8, -8, W + 16, H + 16); }
    const v = g.createRadialGradient(320, 200, 150, 320, 180, 400); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,6,0.72)'); g.fillStyle = v; g.fillRect(-8, -8, W + 16, H + 16);
    g.restore();
    return { hit, lit, bolt: ft >= 0 && ft < 0.06 ? n : -1, beat: Math.floor(t * (0.45 + rage * 0.5)) };
  }
  return { draw, glow, bolt, warm: assets, stones, tower, poly, rnd, STONE, STONE2 };
})();
