'use strict';
const cv = document.getElementById('c'), g = cv.getContext('2d', { alpha: false });
const $ = (id) => document.getElementById(id);
function fit() { const k = Math.min(innerWidth / W, innerHeight / H); Object.assign($('wrap').style, { width: W * k + 'px', height: H * k + 'px' }); }
addEventListener('resize', fit); fit();
const lerp = (a, b, k) => a + (b - a) * k, R = (v) => Math.round(v * 2) / 2, rand = (a, b) => a + Math.random() * (b - a);
const ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const inEll = (x, y, e, k = 1) => ((x - e.x) / (e.rx * k)) ** 2 + ((y - e.y) / (e.ry * k)) ** 2 <= 1;
const POSTS = [[-0.95, 0.02], [0.95, 0.02], [-0.78, 0.54], [0.78, 0.54]].map(([u, v]) => [FLOOR.cx + u * FLOOR.rx, FLOOR.cy + v * FLOOR.ry]);
function onFloor(k = 0.86) { const a = rand(0, 6.283), r = Math.sqrt(Math.random()) * k; return { x: FLOOR.cx + Math.cos(a) * FLOOR.rx * r, y: FLOOR.cy + Math.sin(a) * FLOOR.ry * r }; }
const spr = (s, x, y) => g.drawImage(s, x, y, s.width / 2, s.height / 2);
const GLOW = {};
function glowSprite(c) { if (!GLOW[c]) { const s = canvas(64, 64), q = s.getContext('2d'), gr = q.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, c); gr.addColorStop(0.35, c + '88'); gr.addColorStop(1, c + '00'); q.fillStyle = gr; q.fillRect(0, 0, 64, 64); GLOW[c] = s; } return GLOW[c]; }
// แสงเรืองเก็บเข้าคิวแล้ววาดรวดเดียว (สลับโหมดผสมสีบ่อย ๆ ทำให้ช้า)
let GQ = [];
const glow = (x, y, r, c, a = 1) => { if (a > 0.02) GQ.push([x, y, r, c, a]); };
function flush() { if (!GQ.length) return; g.globalCompositeOperation = 'lighter'; const list = GQ; GQ = []; for (const [x, y, r, c, a] of list) { g.globalAlpha = Math.min(1, a); g.drawImage(glowSprite(c), x - r, y - r, r * 2, r * 2); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
function poly(p, w, c) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'miter'; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
const zig = (x0, y0, x1, y1, n, j) => { const p = [[x0, y0]]; for (let i = 1; i < n; i++) p.push([lerp(x0, x1, i / n) + rand(-j, j), lerp(y0, y1, i / n) + rand(-j, j)]); p.push([x1, y1]); return p; };

// ---------- ภาพเอฟเฟกต์สำเร็จรูป (วาดครั้งเดียวตอนเริ่ม แล้วแปะซ้ำ เครื่องจึงไม่หน่วง) ----------
const DOTS = {}; function dot(x, y, r, c) { let s = DOTS[c]; if (!s) { s = DOTS[c] = canvas(32, 32); const q = s.getContext('2d'); q.fillStyle = c; q.beginPath(); q.arc(16, 16, 15.5, 0, 7); q.fill(); } g.drawImage(s, x - r, y - r, r * 2, r * 2); }
const strokeOn = (q, p, w, c) => { q.strokeStyle = c; q.lineWidth = w; q.lineJoin = 'miter'; q.beginPath(); p.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.stroke(); };
const BOLT = Array.from({ length: 8 }, () => { const c = canvas(260, 640), q = c.getContext('2d'), m = zig(130 + rand(-70, 70), 2, 130, 632, 13, 24), br = []; for (let i = 2; i < 12; i += 2) { const [a, b] = m[i], d = Math.random() < 0.5 ? -1 : 1; const e = zig(a, b, clamp(a + d * rand(50, 110), 4, 256), b + rand(30, 100), 5, 10); br.push(e); const f = e[2]; br.push(zig(f[0], f[1], clamp(f[0] + d * rand(14, 40), 4, 256), f[1] + rand(30, 60), 3, 6)); }
  for (const [w, col] of [[40, '#ff7a0818'], [26, '#ff9a1030'], [15, '#ffb81870'], [9, '#ffdc40']]) strokeOn(q, m, w, col); br.forEach((b) => { strokeOn(q, b, 9, '#ffa01830'); strokeOn(q, b, 4.4, '#ffd040'); strokeOn(q, b, 1.6, '#fffbe0'); }); strokeOn(q, m, 4, '#ffffff'); return c; });
const SPARK = Array.from({ length: 8 }, () => { const c = canvas(56, 28), q = c.getContext('2d'), z = zig(3, 14, 53, 14, 6, 9); strokeOn(q, z, 5, '#ffb02050'); strokeOn(q, z, 2, '#fff0a0'); return c; });
const SHADOW = (() => { const c = canvas(64, 24), q = c.getContext('2d'); q.fillStyle = '#000000'; q.beginPath(); q.ellipse(32, 12, 31, 11, 0, 0, 7); q.fill(); return c; })();
const BEAM = (() => { const w = ZONE.rx * 2, h = 60 + ZONE.ry, c = canvas(w, h), q = c.getContext('2d'), gr = q.createLinearGradient(0, 0, 0, 60); gr.addColorStop(0, '#20e08a00'); gr.addColorStop(1, '#20e08a4a'); q.fillStyle = gr; q.beginPath(); q.moveTo(0, 60); q.lineTo(0, 0); q.lineTo(w, 0); q.lineTo(w, 60); q.ellipse(w / 2, 60, w / 2, ZONE.ry, 0, 0, Math.PI); q.fill(); return c; })();
const RING = (() => { const c = canvas(128, 52), q = c.getContext('2d'); q.strokeStyle = '#ffe070'; q.lineWidth = 3; q.beginPath(); q.ellipse(64, 26, 61, 23, 0, 0, 7); q.stroke(); return c; })();
const HAZ = canvas(W, H);
function bakeHazard() { const q = HAZ.getContext('2d'); q.clearRect(0, 0, W, H); q.fillStyle = '#ffa814'; q.beginPath(); q.ellipse(FLOOR.cx, FLOOR.cy, FLOOR.rx * 0.89, FLOOR.ry * 0.89, 0, 0, 7); q.fill(); q.globalCompositeOperation = 'destination-out'; for (const s of S.safes) { q.beginPath(); q.ellipse(s.x, s.y, s.rx, s.ry, 0, 0, 7); q.fill(); } q.globalCompositeOperation = 'source-over'; }

// ---------- เสียง (ดู audio.js) ----------
let mute = false; const sfx = (n, o) => (mute ? null : SND.play(n, o));
addEventListener('pointerdown', SND.unlock); addEventListener('keydown', SND.unlock);
const thunder = (v = 0.8) => sfx('thunder', { g: v, rate: rand(0.88, 1.1), pan: rand(-0.35, 0.35) });
// เสียงร้องมังกร: ปากแต่ละหัวอ้าตามความดังของเสียงจริง หัวข้างตามหลังหัวหลักนิดๆ
const LAG = [0.1, 0.2, 0.3, 0.42, 0];
function voice(n, o = {}) { S.voice = { n, t: 0, rate: o.rate || 1, stop: o.stop || 99, who: o.who ?? -1 }; sfx(n, o); if (o.duck && !mute) SND.duck(o.duck, o.hold || 1.5); }
function mouthAt(k) { const v = S.voice; if (!v || (v.who >= 0 && v.who !== k)) return 0; const t = v.t - (v.who >= 0 ? 0 : LAG[k]); if (t < 0 || t > v.stop) return 0; return SND.env(v.n, t * v.rate) * Math.min(1, (v.stop - t) / 0.5); }
let boltT = 0, flapT = 0, growlT = 0, wasSafe = false;
function soundtrack(dt) { // เสียงที่ผูกกับการเคลื่อนไหว เรียกทุกเฟรม
  if (mute) return; SND.sync(S.cine, CINE, S.full, S.mode === 'warn' && S.skill === 'bolt' ? S.charge : 0, finale(), S.mt); boltT -= dt; growlT -= dt;
  if (soaring() || (flying() && S.cine < LAND - 0.35)) { const n = Math.floor((beat() + 1.5) / (Math.PI * 2) + 0.5); if (n !== flapT) { flapT = n; const z = soaring() ? clamp(along(S.cine)[2] * 1.25, 0.12, 1) : 1; sfx('flap', { g: 0.1 + 0.42 * z, rate: rand(0.86, 0.98), pan: soaring() ? clamp((along(S.cine)[0] - 320) / 420, -0.7, 0.7) : 0 }); } }
  if (S.cine >= CINE && !S.full && !finale()) for (let k = 0; k < 5; k++) if (snarl[k] > 0.4 && growlT <= 0 && S.mode !== 'strike') { growlT = rand(5, 9); if (!S.voice) voice('growl', { who: k, g: 0.2, rate: [1.12, 1, 0.95, 1.2, 0.78][k], pan: [-0.35, 0.35, -0.7, 0.7, 0][k] }); }
  const safe = me.me && S.mode === 'warn' && S.safes.some((s) => inEll(me.x, me.y, s)); if (safe && !wasSafe) sfx('safe', { g: 0.45 }); wasSafe = safe;
}


// ---------- ผู้เล่น 32 คน ----------
const mages = Array.from({ length: 32 }, (_, i) => { const p = onFloor(0.8); return { x: p.x, y: p.y, vx: 0, vy: 0, el: i % 4, dir: 'down', walk: Math.random() * 6, move: 0, hp: 2, inv: 0, me: i === 0, speed: rand(46, 64), delay: 0, goal: null, ph: rand(0, 6) }; });
const me = mages[0]; me.x = 320; me.y = 314; me.dir = 'up'; me.speed = 88;
const keys = {}; addEventListener('keydown', (e) => { if (window.FLOW_ON) return; const k = e.key.toLowerCase(); keys[k] = 1; if (k === ' ') { if (S.cine < CINE && !S.full) S.cine = CINE; else cast(); } if (k === 'r') { startCine(); } if (k === 'f') toggleFull(); if ('1234'.includes(k)) me.el = +k - 1; }); addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = 0; });
const joy = { x: 0, y: 0, id: null }, remote = { x: 0, y: 0 };
const joyMove = (e) => { const r = $('joy').getBoundingClientRect(); let x = (e.clientX - r.left - 60) / 45, y = (e.clientY - r.top - 60) / 45; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } joy.x = x; joy.y = y; $('knob').style.transform = `translate(${x * 35}px,${y * 35}px)`; };
$('joy').addEventListener('pointerdown', (e) => { joy.id = e.pointerId; $('joy').setPointerCapture(e.pointerId); joyMove(e); });
$('joy').addEventListener('pointermove', (e) => { if (e.pointerId === joy.id) joyMove(e); });
['pointerup', 'pointercancel'].forEach((n) => $('joy').addEventListener(n, () => { joy.id = null; joy.x = joy.y = 0; $('knob').style.transform = ''; }));

// ---------- สถานะ ----------
const S = { phase: 1, pt: 0, freeze: 0, boss: 100, hurt: 0, skill: 'bolt', pick: 0, hz: [], fx: [], fired: {}, t: 0, mode: 'idle', mt: 0, intro: 0, cine: 0, full: false, unfold: 0, roar: 0, warn: 10, safes: [], bolts: [], bits: [], scorch: [], shake: 0, flash: 0, charge: 0, lastSec: 0, next: 0, slam: 0 };
// สปริง: ทำให้หัว ปาก ปีก เคลื่อนแบบมีน้ำหนัก ไม่กระตุก
const SP = {}; const spring = (n, target, k, c, dt) => { const s = SP[n] || (SP[n] = { x: target, v: 0 }); const steps = Math.max(1, Math.ceil(dt / 0.012)), h = dt / steps; for (let i = 0; i < steps; i++) { s.v += ((target - s.x) * k - s.v * c) * h; s.x += s.v * h; } return s.x; };
// [หัว, ด้าน, x, y, โคนคอ x, y]
const NECKS = [[2, -1, 66, 102, 230, 184], [3, 1, 574, 102, 410, 184], [0, -1, 152, 52, 264, 138], [1, 1, 488, 52, 376, 138]];
const snarl = [0, 0, 0, 0, 0];
function setMode(m) { S.mode = m; S.mt = 0; }
// สุ่มท่าแบบถุงไพ่: ครบทั้งห้าธาตุก่อนจึงวนใหม่ และไม่ซ้ำท่าติดกัน
function nextSkill() { if (!S.bag || !S.bag.length) { const a = ['bolt', 'fire', 'ice', 'star', 'void']; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } if (a[0] === S.skill) a.push(a.shift()); S.bag = a; } return S.bag[0]; }
function cast(kind) {
  if (finale() || S.mode === 'warn' || S.mode === 'strike' || S.mode === 'counter' || S.mode === 'phase' || S.cine < CINE || S.full) return;
  const id = typeof kind === 'string' ? kind : nextSkill(); if (typeof kind !== 'string') S.bag.shift();
  S.warn = (S.lock || WARN[S.phase - 1]) + (window.WARN_MOD || 0); skillStart(id); if (id === 'bolt') bakeHazard();
  S.lastSec = S.warn + 1; S.roar = 1.7; S.shake = 0.9; setMode('warn'); voice('roar_cast', { g: 0.7, duck: 0.45, rate: [1.12, 1, 0.95, 1.18, 0.78][skNow().head] }); S.msg = ''; labels();
}
$('cast').onclick = (e) => { e.currentTarget.blur(); cast(); };
$('counter').onclick = (e) => { e.currentTarget.blur(); counterStart(); };
addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'n' && !e.ctrlKey) counterStart(); });
$('phase').onclick = (e) => { e.currentTarget.blur(); nextPhase(); };
addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'p' && !e.ctrlKey) nextPhase(); });
// เวลาหลบสั้นลงตามเฟส (ปุ่มเวลาใช้ล็อกค่าเองได้ กดวนกลับมา "ตามเฟส")
const WARN = [10, 7, 5];
$('time').onclick = (e) => { S.lock = !S.lock ? 10 : S.lock === 10 ? 7 : S.lock === 7 ? 5 : 0; labels(); e.currentTarget.blur(); };
$('snd').onclick = (e) => { SND.toggle(); e.currentTarget.blur(); };
function newBolt(x, y, big) {
  S.bolts.push({ i: Math.random() * 8 | 0, f: Math.random() < 0.5 ? -1 : 1, x, y, life: 0.36, big }); S.scorch.push({ x, y, life: 2.4 }); if (boltT <= 0) { boltT = 0.1; sfx('bolt', { g: big ? 0.6 : 0.42, rate: rand(0.82, 1.25), pan: clamp((x - 320) / 380, -0.8, 0.8) }); }
  for (let i = 0; i < 10; i++) S.bits.push({ x, y, vx: rand(-80, 80), vy: rand(-130, -30), g: 280, life: rand(0.3, 0.7), c: Math.random() < 0.5 ? '#fff7a8' : '#ffb020', s: rand(1, 2.5) });
}
// โล่ผู้พิทักษ์ (รางวัลภารกิจ): คนกางโล่และเพื่อนที่ยืนชิดไม่โดนดาเมจ
const SHIELD_R = 46, shielded = (m) => mages.some((o) => o.shield > 0 && o.hp > 0 && Math.hypot(o.x - m.x, (o.y - m.y) / 0.6) <= SHIELD_R);
const hit = (m) => { if (m.inv > 0 || m.hp <= 0 || shielded(m)) return false; m.hp--; m.inv = 2; if (m.me) sfx('hurt', { g: 0.9 }); return true; };

function update(dt) {
  S.t += dt; S.mt += dt; S.shake = Math.max(0, S.shake - dt); S.roar = Math.max(0, S.roar - dt); S.flash = Math.max(0, S.flash - dt * 2.4);
  if (S.voice && (S.voice.t += dt) > Math.min(S.voice.stop, 6)) S.voice = null;
  if (S.voice && S.voice.who < 0) S.shake = Math.max(S.shake, mouthAt(4) * (S.cine < CINE ? 0.55 : 0.3));
  if (S.cine < CINE) { const p = S.cine; S.cine = Math.min(CINE, p + dt); const at = (x) => p < x && S.cine >= x; if (at(0.05)) { thunder(0.34); sfx('boom', { g: 0.4, rate: 0.6 }); S.shake = 0.5; } if (at(Castle.BREAK)) { sfx('erupt', { g: 0.9 }); sfx('boom', { g: 0.8, rate: 0.8 }); S.shake = 1.6; S.flash = 0.8; } if (at(1.5)) voice('roar_cast', { g: 0.24, rate: 0.86, stop: 1.6 }); if (at(2.35)) sfx('flyby', { g: 0.45, flip: 1 }); if (at(3.35) || at(5.1)) sfx('whip', { g: 0.55, rate: 0.8, pan: S.cine < 4 ? 0.4 : -0.5 }); if (at(4.35)) voice('roar_cast', { g: 0.42, rate: 0.92, pan: 0.3, stop: 1.7, duck: 0.65, hold: 1 }); if (at(3.85)) sfx('flyby', { g: 0.6, rate: 0.95 }); if (at(6.5)) S.shake = 0.5; if (at(6.4)) sfx('flyby', { g: 0.45, rate: 0.85, stop: 1.15 }); if (at(LAND)) land(); if (at(DROP + 0.12)) erupt(); if (at(APEX - 0.1)) skyRoar(); if (at(LAND + 1.1)) { voice('roar_face', { g: 0.95, stop: 2.5, duck: 0.35, hold: 1.8 }); S.roar = 2; S.shake = 1.1; } $('title').classList.toggle('show', S.cine > LAND + 3 && S.cine < CINE - 1.3); }
  S.unfold = 1; S.wig = lerp(S.wig || 3.5, flying() ? 15 : soaring() ? 7 : 3.5, Math.min(1, dt * 5));
  for (const d of DUST) { d.life -= dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vx *= 1 - dt * 1.6; d.vy *= 1 - dt * 1.2; } for (let i = DUST.length - 1; i >= 0; i--) if (DUST[i].life <= 0) DUST.splice(i, 1);
  S.unfold = 1;
  let ch = 0;
  if (S.mode === 'warn') {
    const left = S.warn - S.mt, sec = Math.ceil(left); ch = Math.min(1, S.mt / S.warn + 0.12); if (sec !== S.lastSec && sec <= 3 && sec > 0) sfx(sec === 1 ? 'tick_last' : 'tick', { g: 0.7 }); S.lastSec = sec;
    if (left <= 0) { setMode('strike'); S.next = 0; if (!mute) SND.duck(0.5, 1.8); if (S.skill === 'bolt') { S.flash = 1; S.shake = 0.6; thunder(1); sfx('bolt', { g: 0.9 }); } }
  } else if (S.mode === 'strike') {
    ch = 1; if (skClock() < S.end) {
      if (S.skill === 'bolt') { S.next -= dt; if (S.next <= 0) { S.next = 0.12; for (let n = 0, k = 0; n < 3 && k < 60; k++) { const p = onFloor(0.94); if (S.safes.some((s) => inEll(p.x, p.y, s, 1.12))) continue; newBolt(p.x, p.y, n === 0); n++; } S.shake = Math.max(S.shake, 0.18); S.flash = Math.max(S.flash, 0.3); if (Math.random() < 0.12) thunder(0.6); }
      mages.forEach((m) => { if (!S.safes.some((s) => inEll(m.x, m.y, s, m.human ? 1.15 : 1))) { if (m.inv <= 0 && m.hp > 0) newBolt(m.x, m.y, true); hit(m); } }); }
    } else { mages.forEach((m) => { m.shield = 0; }); setMode('after'); S.msg = `ยังยืนอยู่ ${mages.filter((m) => m.hp > 0).length} / ${mages.length} คน`; if (!window.FLOW_ON && mages.filter((m) => m.hp > 0).length * 2 < mages.length) startFinale('lose'); }
  } else if (S.mode === 'counter') counterUpdate(dt);
  else if (S.mode === 'phase') phaseUpdate(dt);
  else if (finale()) finaleUpdate(dt);
  else if (S.mode === 'after' && S.mt > 4) { setMode('idle'); S.msg = ''; S.safes = []; }
  S.hurt = Math.max(0, S.hurt - dt * 1.3); S.freeze = Math.max(0, S.freeze - dt); if (!S.freeze) S.pt += dt * PHASE[S.phase].speed;
  skillUpdate(dt);
  S.charge = lerp(S.charge, ch, Math.min(1, dt * 3));
  for (let k = 0; k < 5; k++) { snarl[k] -= dt; if (snarl[k] < -rand(3, 9)) snarl[k] = rand(0.5, 1); }
  for (const m of mages) {
    m.inv = Math.max(0, m.inv - dt); m.shield = Math.max(0, (m.shield || 0) - dt); let tx = 0, ty = 0;
    if (finale()) { if (S.mode === 'win') { m.x += m.vx * dt; m.y += m.vy * dt; const q = Math.exp(-dt * 4); m.vx *= q; m.vy *= q; const u = (m.x - FLOOR.cx) / (FLOOR.rx * 0.9), v = (m.y - FLOOR.cy) / (FLOOR.ry * 0.88), r = Math.hypot(u, v); if (r > 1) { m.x = FLOOR.cx + u / r * FLOOR.rx * 0.9; m.y = FLOOR.cy + v / r * FLOOR.ry * 0.88; } } if (S.mode === 'lose' || S.mt < WT.dawn) m.dir = 'up'; m.move = 0; continue; }
    if (m.me) { tx = (keys.d || keys.arrowright || 0) - (keys.a || keys.arrowleft || 0) + joy.x + remote.x; ty = (keys.s || keys.arrowdown || 0) - (keys.w || keys.arrowup || 0) + joy.y + remote.y; const d = Math.hypot(tx, ty); if (d > 1) { tx /= d; ty /= d; } }
    else if (m.remote && performance.now() - m.remote.at < 1200 && ['idle', 'warn', 'strike', 'after'].includes(S.mode)) {   // ตามตำแหน่งจากมือถือ
      const dx = m.remote.x - m.x, dy = m.remote.y - m.y, d = Math.hypot(dx, dy); if (d > 0.5) { const v = Math.min(2.2, d / Math.max(0.001, m.speed * dt * 3)); tx = dx / d * v; ty = dy / d * v / 0.72; } }
    else if (m.ctrl) { tx = m.ctrl.x; ty = m.ctrl.y; const d = Math.hypot(tx, ty); if (d > 1) { tx /= d; ty /= d; } }
    else if ((S.mode === 'warn' || S.mode === 'strike') && (m.goal = botGoal(m, mages.indexOf(m)))) { const dx = m.goal.x - m.x, dy = m.goal.y - m.y, d = Math.hypot(dx, dy), v = Math.min(1, d / 10); if (d > 0.8) { tx = dx / d * v; ty = dy / d * v; } }
    const k = 1 - Math.exp(-dt * 11), sp2 = m.speed * (m.ice > 0 ? 0.35 : 1); m.vx += (tx * sp2 - m.vx) * k; m.vy += (ty * sp2 * 0.72 - m.vy) * k; m.x += m.vx * dt; m.y += m.vy * dt;   // เร่งและเบรกนุ่ม ๆ
    if (S.skill === 'void' && S.mode === 'warn' && S.mt > 1.6 && !S.safes.some((o) => inEll(m.x, m.y, o))) { const dx = FLOOR.cx - m.x, dy = FLOOR.cy - m.y, d = Math.hypot(dx, dy) || 1, pull = 20 * ease((S.mt - 1.6) / (S.warn - 1.6)) * Math.min(1, d / 30); m.x += dx / d * pull * dt; m.y += dy / d * pull * 0.72 * dt; }
    if ((S.mode === 'counter' || S.mode === 'phase') && Math.hypot(m.vx, m.vy) < 5) m.dir = 'up';
    const sp = Math.hypot(m.vx, m.vy); m.move = sp; if (sp > 5) { m.walk += dt * sp * 0.13; if (Math.abs(m.vx) > Math.abs(m.vy) * 1.25) m.dir = m.vx > 0 ? 'side' : 'left'; else if (Math.abs(m.vy) > Math.abs(m.vx) * 0.95) m.dir = m.vy > 0 ? 'down' : 'up'; }
    else if (!m.me && S.mode !== 'idle') m.dir = 'up';
    const u = (m.x - FLOOR.cx) / (FLOOR.rx * 0.9), v = (m.y - FLOOR.cy) / (FLOOR.ry * 0.88), r = Math.hypot(u, v); if (r > 1) { m.x = FLOOR.cx + u / r * FLOOR.rx * 0.9; m.y = FLOOR.cy + v / r * FLOOR.ry * 0.88; }
    for (const [px, py] of POSTS) { const dx = (m.x - px) / 24, dy = (m.y - py + 3) / 10, d = Math.hypot(dx, dy); if (d < 1) { const k = d > 0.01 ? 1 / d : 0; m.x = px + (k ? dx * k : (px < 320 ? 1 : -1)) * 24; m.y = py - 3 + dy * k * 10; } }
    for (const hx of [76, 564]) { const dx = (m.x - hx) / 52, dy = (m.y - 236) / 22, d = Math.hypot(dx, dy); if (d < 1) { const k = d > 0.01 ? 1 / d : 0; m.x = hx + dx * k * 52; m.y = 236 + (k ? dy * k : 1) * 22; } }
  }
  if (S.full || S.cine > LAND) for (let k = 0; k < 4; k++) if (Math.random() < dt * 7) { const h = B.heads[k]; if (!h) break; const x = h.x + rand(-34, 34), y = h.y + rand(-46, 26);
    S.bits.push([{ x, y, vx: rand(-60, 60), vy: rand(-60, 60), g: 0, life: rand(0.12, 0.3), c: '#fff3a0', s: 1.6 }, { x, y, vx: rand(-8, 8), vy: rand(-34, -14), g: -14, life: rand(0.6, 1.3), c: k && Math.random() < 0.5 ? '#ffb040' : '#ff6a1c', s: rand(1, 2) }, { x, y, vx: rand(-9, 9), vy: rand(6, 16), g: 6, life: rand(0.8, 1.6), c: '#d8f6ff', s: rand(1, 1.8) }, { x, y, vx: 0, vy: -3, g: 0, life: rand(0.3, 0.9), c: '#ffffff', s: rand(1, 2) }][k]); }
  for (const b of S.bits) { b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.g * dt; } S.bits = S.bits.filter((b) => b.life > 0);
  for (const b of S.bolts) b.life -= dt; S.bolts = S.bolts.filter((b) => b.life > 0); for (const b of S.scorch) b.life -= dt; S.scorch = S.scorch.filter((b) => b.life > 0);
  pose(dt);
}

// ---------- กล้อง: ฉากเปิดตัว และมุมดูเต็มตัว ----------
const DROP = 7.7, APEX = 8.7, LAND = 10.5, CINE = 16.4, FULL = { z: 0.68, x: 320, y: 204, a: 0 }, BATTLE = { z: 1, x: 320, y: 180, a: 1 };
// [เวลา, x, y, ขนาด]: โผล่กลางวงม่วง → เฉี่ยวซ้าย → โฉบขวา → ดิ่งลงใต้จอ (แล้วพุ่งขึ้นกลางลานในช่วง DROP)
const PATH = [[0.9, 320, 182, 0.1], [1.6, 312, 126, 0.16], [2.25, 214, 150, 0.27], [2.95, 108, 138, 0.4], [3.55, 104, 224, 0.47], [4.4, 250, 246, 0.55], [5.25, 412, 184, 0.62], [5.95, 508, 204, 0.7], [6.55, 540, 330, 0.8], [7.1, 540, 540, 0.86], [7.7, 540, 860, 0.86]];
function along(t) {
  const n = PATH.length; if (t <= PATH[0][0]) return PATH[0].slice(1); if (t >= PATH[n - 1][0]) return PATH[n - 1].slice(1);
  let i = 0; while (PATH[i + 1][0] < t) i++;
  const p0 = PATH[Math.max(0, i - 1)], p1 = PATH[i], p2 = PATH[i + 1], p3 = PATH[Math.min(n - 1, i + 2)], w = p2[0] - p1[0], k = (t - p1[0]) / w, k2 = k * k, k3 = k2 * k;
  return [1, 2, 3].map((j) => { const m1 = (p2[j] - p0[j]) / (p2[0] - p0[0]) * w, m2 = (p3[j] - p1[j]) / (p3[0] - p1[0]) * w; return (2 * k3 - 3 * k2 + 1) * p1[j] + (k3 - 2 * k2 + k) * m1 + (-2 * k3 + 3 * k2) * p2[j] + (k3 - k2) * m2; });
}
// ตารางระยะทาง (หน่วยตัวมังกร) ให้ลำตัวและหางเลื้อยตามรอยที่หัวเพิ่งผ่าน
const TRAIL = (() => { const T = []; let L = 0, o = along(0.9); for (let t = 0.9; t <= DROP + 0.1; t += 0.015) { const p = along(t); L += Math.hypot(p[0] - o[0], p[1] - o[1]) / p[2]; T.push([L, p[0], p[1], p[2]]); o = p; } return T; })();
function trail(L) { if (L <= 0) return TRAIL[0].slice(1); let a = 0, b = TRAIL.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (TRAIL[m][0] < L) a = m; else b = m; } const p = TRAIL[a], q = TRAIL[b], k = clamp((L - p[0]) / (q[0] - p[0] || 1)); return [1, 2, 3].map((j) => lerp(p[j], q[j], k)); }
// พลิกตัว: -1 หันซ้าย → 0 เห็นท้อง → 1 หันขวา · ไล่จากหัวไปหาง จึงไม่กระโดดภาพ
const ROLL = (t) => -Math.cos(Math.PI * ease((t - 2.9) / 0.85));
// สะบัดหาง: เหวี่ยงจากโคนไล่ไปปลาย สองครั้ง (ตอนเลี้ยวซ้าย และก่อนดิ่ง)
const LASH = (t, u) => { let z = 0; for (const [t0, A] of [[3.0, 120], [4.75, 170]]) { const k = (t - t0) / 1.5; if (k > 0 && k < 1) z += A * Math.sin(Math.PI * k) * Math.sin(k * 11 - u * 3.4) * Math.pow(u, 1.5); } return z; };
const soaring = () => !S.full && S.cine < DROP, flying = () => !S.full && S.cine >= DROP && S.cine < LAND;
const beat = () => S.cine * 5.4 - Math.sin(S.cine * 1.7) * 0.9;     // จังหวะกระพือไม่เท่ากัน ดูมีแรง
function flight() {   // ช่วงทิ้งตัวลงกลางลานและแรงกระแทกตอนลง
  if (!flying()) { const d = S.full ? 9 : S.cine - LAND, sq = d >= 0 && d < 1.2 ? 0.12 * Math.exp(-4.5 * d) * Math.sin(15 * d) : 0; return { x: 320, y: 250, s: 1, sx: 1 + sq * 0.8, sy: 1 - sq, bank: 0, vx: 0 }; }
  const t = S.cine, k = clamp((t - DROP) / (APEX - DROP)), e = 1 - Math.pow(1 - k, 3), q = clamp((t - (LAND - 0.55)) / 0.55), hov = ease((t - APEX) / 0.6) * (1 - q);
  return { x: 320 + Math.sin(t * 2.2) * 7 * hov, y: lerp(860, 198, e) + (250 - 198) * q * q - Math.sin(beat()) * 11 * hov, s: 0.92 + 0.08 * e, sx: 1 - 0.1 * (1 - e), sy: 1 + 0.14 * (1 - e), bank: Math.sin(t * 2.2 + 1) * 0.045 * hov, vx: 0 };
}
const camMix = (p, q, k) => ({ z: lerp(p.z, q.z, k), x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k), a: lerp(p.a, q.a, k) });
function camera() {
  if (S.full) return FULL;
  const t = S.cine; if (t >= CINE) return BATTLE;
  const face = { z: 1.95, x: 320, y: 98, a: 0 }, d = t - LAND;
  if (t >= DROP && d < 0) { const o = ease((t - DROP) / 0.6) * (1 - ease((d + 0.6) / 0.6)); return { ...FULL, z: FULL.z - 0.09 * o, y: FULL.y + clamp((flight().y - 250) * 0.9, -46, 30) * ease((t - DROP) / 0.5) - 6 * o }; }
  if (d < 0) { const p = along(t - 0.3), k = ease((t - 6.9) / 0.8); return { z: 0.84 - 0.16 * k, x: 320 + clamp((p[0] - 320) * 0.18, -50, 50) * (1 - k), y: 196 + 8 * k + clamp((p[1] - 190) * 0.3, -26, 30) * (1 - k), a: 0 }; }
  if (d < 0.5) return FULL;
  if (d < 1) return camMix(FULL, face, ease((d - 0.5) / 0.5));
  if (d < 2.4) return { ...face, z: face.z + (d - 1) * 0.08 };
  if (d < 3.2) return camMix({ ...face, z: face.z + 0.112 }, FULL, ease((d - 2.4) / 0.8));
  if (t < CINE - 1.5) return { ...FULL, z: FULL.z + (d - 3.2) * 0.012 };
  return camMix({ ...FULL, z: FULL.z + (CINE - 1.5 - LAND - 3.2) * 0.012 }, BATTLE, ease((t - (CINE - 1.5)) / 1.5));
}
// ---------- ร่างบิน (มุมข้าง): ลำตัวเลื้อย ปีกพับตามแรงลม ห้าคอส่าย ขาพับแนบท้อง ----------
let WDARK = null; const HB = [0, 1, 2, 3, 4].map((k) => ({ k, s: -1, rise: 0, belly: 1 }));
function flapWing(img, ox, oy, ph, k, lean, b, side) { // side: +1 ปีกใกล้กล้อง, -1 ปีกไกล · b = มุมพลิกตัว
  const s = Math.sqrt(Math.max(0, 1 - b * b)), w = 20; k *= 1 - 0.26 * s;  let x = ox, y = oy * b; for (let j = 0; j < 30; j++) { const u = j / 30, th = Math.sin(ph - u * 1.35) * 0.86 + 0.36, vx = -Math.cos(th) * (1 + lean * 0.35) - 0.12 * u, vy = -Math.sin(th) * 1.05 * b - side * s * 0.92, l = Math.max(1, Math.hypot(vx, vy)), ax = vx / l * k, ay = vy / l * k; g.save(); g.transform(-ax, -ay, -0.86 * k, 0.24 * k * (b < 0 ? -1 : 1) * Math.abs(b), x, y); g.drawImage(img, 604 - (j + 1) * w, 0, w, 500, -w, -290, w + 1.5, 500); g.restore(); x += ax * w; y += ay * w; }
}
const rollMix = (b) => ease((Math.abs(b) - 0.12) / 0.6), flat = (b) => Math.tanh(b * 3.2) || 0.01;
function drawSoar() {
  const t = S.cine; if (t < 0.92) return; if (!WDARK) { WDARK = canvas(640, 500); const q = WDARK.getContext('2d'); q.drawImage(ART.wingL, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = '#04061299'; q.fillRect(0, 0, 640, 500); }
  const i0 = clamp((t - 0.9) / 0.015, 0, TRAIL.length - 1), L = lerp(TRAIL[i0 | 0][0], TRAIL[Math.min(TRAIL.length - 1, (i0 | 0) + 1)][0], i0 % 1), len = 640;
  // อกหนาแน่น เอวคอด หางยาวเรียว
  const rad = (u) => (u < 0.07 ? lerp(38, 47, u / 0.07) : u < 0.3 ? lerp(47, 27, ease((u - 0.07) / 0.23)) : lerp(27, 3, Math.pow((u - 0.3) / 0.7, 0.85)));
  const P = []; for (let d = 0; d <= len;) { const u = d / len, r = rad(u); P.push([...trail(L - d), r, u, d]); d += Math.max(4, r * 0.27, 1.5 / Math.max(0.05, along(t)[2])); } P.push([...trail(L - len), rad(1), 1, len]);
  for (let i = P.length - 1; i > 0; i--) { const p = P[i], o = P[i - 1], dx = o[0] - p[0], dy = o[1] - p[1], l = Math.hypot(dx, dy) || 1, w = (Math.sin(p[5] * 0.018 - t * 6.4) * 34 * Math.pow(p[4], 1.15) + LASH(t, p[4])) * p[2]; p[6] = -dy / l * w; p[7] = dx / l * w; } P[0][6] = P[0][7] = 0; for (const p of P) { p[0] += p[6]; p[1] += p[7]; }
  const c0 = P[0], c1 = P[Math.min(P.length - 1, 9)]; let fx = c0[0] - c1[0], fy = c0[1] - c1[1]; const fl = Math.hypot(fx, fy) || 1; fx /= fl; fy /= fl; const b = ROLL(t), sc = c0[2], ph = beat(), heave = Math.cos(ph) * 6 * b, m = g.getTransform();
  const local = (fn) => { g.save(); g.transform(fx * sc, fy * sc, -fy * sc, fx * sc, c0[0], c0[1]); g.translate(0, heave * 0.6); fn(); g.restore(); };
  const at = (u) => { let i = 1; while (i < P.length - 1 && P[i][4] < u) i++; const p = P[i - 1], q = P[i], f = clamp((u - p[4]) / (q[4] - p[4] || 1)); return p.map((v, j) => lerp(v, q[j], f)); }, leg = (u, dy, k) => { const p = at(u), q = at(Math.max(0, u - 0.045)), dx = q[0] - p[0], y = q[1] - p[1], l = Math.hypot(dx, y) || 1, z = p[2] * k, e = flat(ROLL(t - u * 0.4)); g.save(); g.transform(dx / l * z, y / l * z, -y / l * e * z, dx / l * e * z, p[0], p[1]); g.rotate(Math.sin(ph - 1.2) * 0.16); g.translate(0, dy); g.drawImage(ART.tuck, -82, -18, 124, 81); g.restore(); };
  const heads = (ks) => local(() => { for (const [k, x, y0, r0, r1] of ks) { const H2 = HB[k], w = t * 4.2 - k * 1.25, bk = ROLL(t + 0.1 - k * 0.05), y = y0 * (Math.abs(bk) < 0.3 ? bk + (bk < 0 ? -1 : 1) * 0 : bk); H2.view = 1; H2.bx = 0; H2.by = y * 0.12; H2.x = x + Math.sin(w * 0.8) * 10; H2.y = y + Math.sin(w) * 18; H2.sc = k === 4 ? 0.74 : 0.62; H2.mid = [x * 0.46 + Math.cos(w) * 10, y * 0.1 + (Math.sin(w + 1.5) * 30 - 20) * bk]; H2.r = [r0, r1]; H2.belly = bk; H2.fy = flat(bk); H2.tilt = Math.sin(w - 0.9) * 0.15 + y0 * 0.002; H2.open = 0.1 + Math.max(0, Math.sin(t * 2.6 + k * 1.7)) * 0.07 + mouthAt(k) * 0.5; drawSide(H2); } flush(); });
  local(() => flapWing(WDARK, 30, -30, ph + 0.4, 1.12, -0.42, b, -1)); leg(0.08, 14, 0.9); leg(0.27, 8, 1);
  heads([[1, 150, -200, 31, 13], [3, 246, -128, 31, 13]]);
  for (let i = P.length - 1; i > 0; i--) { const p = P[i], o = P[i - 1], dx = o[0] - p[0], dy = o[1] - p[1], l = Math.hypot(dx, dy) || 1, q = p[3] * p[2] / 40, bi = ROLL(t - p[4] * 0.4), e = bi < 0 ? -1 : 1, mx = rollMix(bi), A = dx / l * q, B2 = dy / l * q, D1 = -dy / l * e * q, D2 = dx / l * e * q; g.setTransform(m.a * A, m.d * B2, m.a * D1, m.d * D2, m.a * p[0] + m.e, m.d * p[1] + m.f); if (i === P.length - 1) g.drawImage(ART.tailtip, -720, -350, 740, 700); g.drawImage(ART.seg[5][i % 3 === 0 && mx > 0.4 ? 1 : 0], -54, -70); if (mx < 0.99) { g.globalAlpha = 1 - mx; g.drawImage(ART.seg[7][0], -54, -70); g.globalAlpha = 1; } } g.setTransform(m);
  heads([[4, 312, -26, 36, 16]]); leg(0.07, 20, 1.02); leg(0.25, 14, 1.14); heads([[0, 262, 84, 31, 13], [2, 160, 176, 31, 13]]);
  local(() => flapWing(ART.wingL, -4, -24, ph, 1.2, -0.78, b, 1));
}
const DUST = [];
function erupt() {
  S.shake = 1.5; S.flash = 0.6; sfx('erupt', { g: 1 }); thunder(0.5);
  for (let i = 0; i < 110; i++) DUST.push({ x: 320 + rand(-190, 190), y: rand(380, 420), vx: rand(-150, 150), vy: -rand(60, 330), life: rand(0.7, 2), r: rand(4, 18) });
  for (let i = 0; i < 150; i++) S.bits.push({ x: 320 + rand(-150, 150), y: 400, vx: rand(-260, 260), vy: -rand(220, 620), g: 620, life: rand(0.9, 2), ...(i % 3 ? { c: ['#141a28', '#232c40', '#35425a'][i % 3], s: rand(2.5, 8), rock: rand(0, 6) } : { c: i % 2 ? '#ff8a28' : '#ffc860', s: rand(1, 2.6) }) });
}
function skyRoar() { S.roar = 1.6; S.shake = 1.3; S.flash = 0.75; voice('roar_big', { g: 1.35, stop: 1.9, duck: 0.35, hold: 1.5 }); S.wave = S.cine; }
function land() {
  S.roar = 2.2; S.shake = 1.6; S.flash = 0.8; sfx('land', { g: 1 });
  for (let i = 0; i < 90; i++) { const d = i % 2 ? 1 : -1; DUST.push({ x: 320 + d * rand(20, 230), y: rand(392, 416), vx: d * rand(30, 200), vy: -rand(8, 90), life: rand(0.6, 1.8), r: rand(4, 17) }); }
}
function startCine() { if (finale() || S.mode !== 'idle' && S.mode !== 'after') return; DUST.length = 0; S.cine = 0; S.full = false; S.mode = 'idle'; S.safes = []; S.msg = ''; $('title').classList.remove('show'); }
function toggleFull() { if (finale() || S.mode === 'warn' || S.mode === 'strike') return; S.full = !S.full; S.cine = CINE; $('title').classList.toggle('show', S.full); }
$('full').onclick = (e) => { e.currentTarget.blur(); toggleFull(); };
$('intro').onclick = (e) => { e.currentTarget.blur(); if (S.full) toggleFull(); startCine(); };

// ---------- ท่าทางมังกร ----------
const B = { heads: [], front: {}, wing: 0, claw: 0 };
function pose(dt) {
  const t = S.pt, sw = PHASE[S.phase].sway, ro = S.roar > 0 ? 1 : 0, ch = S.charge, rise = (d) => (1 - ease((1 - S.intro - d) / (1 - d) * 1.05)) * 250;
  const V = S.full || S.cine < CINE ? 1 - camera().a : 0;
  for (const [k, s, hx0, hy0, bx, by] of NECKS) {
    const hx = k < 2 ? hx0 - s * 4 * V : hx0 + s * 4 * V, hy = k < 2 ? hy0 - 50 * V : hy0 - 38 * V;
    const n = NECKS.findIndex((q) => q[0] === k), act = k === skNow().head && (S.mode === 'warn' || S.mode === 'strike'), str = act && S.mode === 'strike';
    let x = hx + (Math.sin(t * 0.9 + k * 2.1) * 9 + Math.sin(t * 0.37 + k) * 5) * sw, y = hy + Math.cos(t * 0.75 + k * 1.3) * 7 * sw, tilt = Math.sin(t * 0.8 + k * 1.7) * 0.05 + 0.04, open = Math.max(0, Math.sin(t * 0.9 + k * 1.7)) * 0.05;
    if (snarl[k] > 0) { open = 0.26; tilt -= 0.06; } if (ro) { open = 0.6; tilt = -0.2 + Math.sin(t * 17 + k) * 0.01; y -= 8; x += s * 6; }
    if (act && !str && !ro) { open = 0.22 + ch * 0.3; tilt = -0.12; y -= 10; x -= s * 6; } if (str) { open = 0.66; tilt = -0.2 + Math.sin(t * 18) * 0.012; x -= s * 16; y -= 4; } else if (S.mode === 'warn' && !act) y += 4;
    if (flying()) { const f = S.cine * 7 - k * 1.3; x = hx + s * -18 + Math.sin(f) * 26; y = hy + 6 + Math.cos(f * 0.9) * 20 + Math.abs(s) * 8; tilt = Math.sin(f - 0.8) * 0.2; open = 0.08 + Math.max(0, Math.sin(S.cine * 2.7 + k * 1.9)) * 0.08; if (ro) { tilt = -0.24 + Math.sin(t * 17 + k) * 0.012; y -= 10; } }
    if (S.hurt > 0) { const hu = S.hurt; x += s * hu * 20 + Math.sin(t * 41 + k) * hu * 4; y += hu * 20; tilt -= hu * 0.3; open = Math.max(open, hu * 0.55); }
    const v = mouthAt(k); if (ro) open = 0.12; if (v > 0) { open = Math.max(open, 0.06 + 0.64 * v); tilt -= 0.16 * v * (ro ? 0.3 : 1); y -= 5 * v; }
    if (S.phase > 1 && !act && !ro && Math.sin(t * 1.3 + k * 2.7) > (S.phase === 3 ? 0.35 : 0.7)) open = Math.max(open, 0.3);
    { const q = phasePose(k, s, { x, y, tilt, open }); x = q.x; y = q.y; tilt = q.tilt; open = q.open; }
    { const q = finalePose(k, s, { x, y, tilt, open }); x = q.x; y = q.y; tilt = q.tilt; open = q.open; }
    B.heads[k] = { k, s, view: 1 - V, bx, by: by + Math.sin(t * 1.1) * 2, rise: rise(0.08 + n * 0.12), x: spring('x' + k, x, 34, 8, dt), y: spring('y' + k, y, 34, 8, dt), tilt: spring('t' + k, tilt, 60, 10, dt), open: spring('o' + k, open, 260, 26, dt) };
  }
  const fv = mouthAt(4), fo = fv > 0.02 ? 5 + 37 * fv : ro ? 8 : snarl[4] > 0 ? 17 : Math.max(0, Math.sin(t * 1.1)) * 2.5 + (S.mode === 'strike' ? 24 : 0), fk = flying() ? clamp((LAND - S.cine) / 0.5) : 0;
  B.front = { x: spring('fx', 320 + Math.sin(t * 0.6) * 5 + (me.x - 320) / 50, 26, 7, dt), y: spring('fy', 82 - 14 * V + Math.sin(t * 1.1) * 3 - ro * 6, 30, 8, dt), open: spring('fo', fo, 260, 26, dt), tilt: spring('ft', lerp(Math.sin(t * 0.7) * 0.025 + (me.x - 320) / 5200, Math.sin(S.cine * 3.4) * 0.1, fk), 40, 9, dt), rise: rise(0.55) };
  if (S.hurt > 0) { B.front.x += Math.sin(t * 46) * 7 * S.hurt; B.front.y += 16 * S.hurt; B.front.open = Math.max(B.front.open, 34 * S.hurt); }
  { const q = phasePose(4, 0, { x: B.front.x, y: B.front.y, tilt: B.front.tilt, open: B.front.open / 56 }); if (S.mode === 'phase') { B.front.x = q.x; B.front.y = q.y; B.front.tilt = q.tilt * 0.3; B.front.open = q.open * 56; } }
  if (finale()) { const q = finalePose(4, 0, { x: B.front.x, y: B.front.y, tilt: B.front.tilt, open: B.front.open / 56 }); B.front.x = q.x; B.front.y = q.y; B.front.tilt = q.tilt * 0.3; B.front.open = clamp(q.open, 0, 1) * 56; }
  if (flying()) { B.front.x += (Math.sin(S.cine * 7) + Math.sin(S.cine * 3.4) * 14) * fk; B.front.y += Math.cos(S.cine * 6.2) * 12 * fk; }
  spring('tl', tailSwing(), 120, 14, dt); { const d = S.full ? S.t % 6.5 : S.cine - LAND - 3.3; if (d >= 0.44 && d - dt < 0.44 && (S.full || S.cine < CINE)) sfx('whip', { g: 0.8, pan: 0.45 }); if (d >= 0.82 && d - dt < 0.82 && (S.full || S.cine < CINE)) { S.shake = Math.max(S.shake, 0.5); sfx('tail', { g: 0.95, pan: 0.45 }); for (let i = 0; i < 26; i++) DUST.push({ x: 590 + rand(-46, 46), y: rand(398, 414), vx: rand(-90, 90), vy: -rand(10, 90), life: rand(0.5, 1.2), r: rand(4, 13) }); } }
  B.wing = spring('w', Math.sin(t * 1.5) * 0.05 + (ro ? 0.13 : 0) + (S.mode === 'warn' ? 0.08 : 0) - (S.mode === 'strike' ? 0.16 : 0), 26, 6, dt);
  B.claw = spring('c', S.mode === 'warn' && S.warn - S.mt < 0.7 ? -30 : 0, S.mode === 'strike' ? 260 : 60, 15, dt);
}
const NSEG = {}; function segCount(k, p0, L) { const id = k + (soaring() ? 's' : flying() || S.cine < CINE || S.full ? 'c' : 'b') + (k === 5 ? (p0[2] || 0) : ''), w = Math.ceil(L / (soaring() ? 11 : 8)); let n = NSEG[id]; if (!n || w > n * 1.3 || w < n * 0.6) n = NSEG[id] = w; return n; }
function neck(k, p0, p1, p2, r0, r1, belly) {
  const seg = ART.seg[k], mx = Math.abs(belly) >= 1 ? 1 : rollMix(belly), under = ART.seg[k < 4 ? 8 + k : k === 4 ? 6 : 7]; belly = belly < 0 ? -1 : 1; const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), n = segCount(k, p0, L), m = g.getTransform();
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, dx = u * (p1[0] - p0[0]) + t * (p2[0] - p1[0]), dy = u * (p1[1] - p0[1]) + t * (p2[1] - p1[1]), l = Math.hypot(dx, dy) || 1, c = dx / l, s = dy / l, q = (r1 + (r0 - r1) * Math.pow(1 - t, 1.5)) / 40, w = (S.freeze ? 0 : S.wig || 0) * PHASE[S.phase].sway * Math.sin(t * 7 - S.pt * 6.5 + p0[0] * 0.02) * Math.sin(t * Math.PI), x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0] - s * w, y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1] + c * w, A = c * q, B2 = s * q, C = -s * q * belly, D = c * q * belly; g.setTransform(m.a * A + m.c * B2, m.b * A + m.d * B2, m.a * C + m.c * D, m.b * C + m.d * D, m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f); const ga = g.globalAlpha, si = k === 6 && t < 0.4 ? 0 : i % 2; if (k === 6 && t < 0.3) g.globalAlpha = ga * (0.1 + 0.9 * Math.pow(t / 0.3, 1.4)); g.drawImage(seg[si], -54, -70); if (k !== 5 && t < 0.5) { const o = g.globalAlpha; g.globalAlpha = o * Math.pow(1 - t / 0.5, 0.75); g.drawImage(ART.seg[k === 6 ? 7 : 5][si], -54, -70); } if (mx < 0.99) { g.globalAlpha = ga * (1 - mx); g.drawImage(under[0], -54, -70); } g.globalAlpha = ga; }
  g.setTransform(m);
}
// หัวเฉียงในมุมหน้า (h.r ไม่มี = ไม่ใช่ตอนบินด้านข้าง)
const QUP0 = [[172, 276], [186, 292], [204, 299], [220, 300], [236, 299], [254, 292], [268, 276]], QDN = [[272, 280], [260, 304], [240, 320], [220, 323], [200, 320], [180, 304], [168, 280]], QK = [0, 1, 2, 3].map((k) => ({ eye: [yk(k, 183, 177), yk(k, 257, 177)], up: QUP0.map((p) => yk(k, ...p)), dn: QDN.map((p) => yk(k, ...p)), tg: yk(k, 220, 306) }));
function drawQuarter(h) {
  const { eye: QEYE, up: QUP, dn: QD, tg: QTG } = QK[h.k], ty = QTG[1] + 2;
  const { k, s } = h, y = h.y + h.rise, d = DRG[k], by = h.by + h.rise * 0.6, act = k === skNow().head && S.charge > 0.1, sc = k < 2 ? 0.36 : 0.4, o = h.open * 118, v = 1 - (h.view ?? 1);
  neck(k, [h.bx, by], [lerp(h.bx, h.x, 0.6), Math.min(by, y) - (k < 2 ? 14 : -20 + 30 * v) - 24 * v], [h.x - s * 11, y - 1], 45, 22, s < 0 ? -1 : 1);
  g.save(); g.translate(h.x, y); g.scale(s < 0 ? sc : -sc, sc); g.rotate(h.tilt * 0.45); g.translate(-260, -250);
  { const gr = g.createLinearGradient(0, 340, 0, 380 + o); gr.addColorStop(0, '#1c0408'); gr.addColorStop(0.5, '#6a1420'); gr.addColorStop(1, '#22060a'); g.fillStyle = gr; g.beginPath(); QUP.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); QD.forEach((p) => g.lineTo(p[0], p[1] + o)); g.closePath(); g.fill();
    if (o > 14) { g.globalAlpha = clamp((o - 14) / 14); g.fillStyle = '#a82c3e'; g.beginPath(); g.ellipse(QTG[0] - 4 + Math.sin(S.t * 3 + k) * 2, ty + 4 + o * 0.8, 20, 8 + o * 0.14, -0.1, 0, 7); g.fill(); g.fillStyle = '#e0707a'; g.beginPath(); g.ellipse(QTG[0] - 7, ty + o * 0.78, 9, 3 + o * 0.05, -0.1, 0, 7); g.fill(); g.globalAlpha = 1; } }
  g.drawImage(ART.quart[k].jaw, 0, o); g.drawImage(ART.quart[k].up, 0, 0);
  const bl = ((S.t + k * 1.3) % 5) > 4.85 ? 0.15 : 1; QEYE.forEach((e, i) => { g.save(); g.translate(e[0], e[1]); g.scale(i ? 0.94 : 1, 1); g.rotate(i ? -0.48 : 0.5); g.fillStyle = d.glow; g.beginPath(); g.ellipse(0, 0, 17, 7.5 * bl, 0, 0, 7); g.fill(); g.fillStyle = d.hot; g.beginPath(); g.ellipse(0, 0, 10, 5.4 * bl, 0, 0, 7); g.fill(); g.fillStyle = '#080208'; g.fillRect(-1.5, -7 * bl, 3, 14 * bl); g.restore(); });
  g.restore();
  const cs = Math.cos(h.tilt * 0.45), sn = Math.sin(h.tilt * 0.45), at = (px, py) => { const a = px - 260, b = py - 250; return [h.x + (a * cs - b * sn) * sc * (s < 0 ? 1 : -1), y + (a * sn + b * cs) * sc]; };
  for (const e of QEYE) { const p = at(...e); glow(p[0], p[1], act ? 22 : 13, d.glow, 0.9); }
  h.mouth = at(QTG[0], ty + o * 0.55); if (o > 14) glow(h.mouth[0], h.mouth[1], 12 + o * 0.42, d.glow, Math.min(1, (o - 14) / 34));
}
function drawSide(h) {
  if (!h.r) return drawQuarter(h);
  const { k, s } = h, y = h.y + h.rise, d = DRG[k], by = h.by + h.rise * 0.6, up = k < 2, act = k === skNow().head && S.charge > 0.1;
  neck(k, [h.bx, by], h.mid || [lerp(h.bx, h.x, 0.52) + s * 4, Math.min(by, y) - (up ? 2 : 40 + 34 * (1 - (h.view ?? 1)))], [h.x, y], h.r ? h.r[0] : 45, h.r ? h.r[1] : 20, h.belly || (s < 0 ? -1 : 1));
  // เข้าสู่พิกัดของหัว: หัวซ้ายหันขวา หัวขวากลับด้าน
  const sx = s < 0 ? 0.5 : -0.5, H2 = ART.heads[k], lx = (px, py) => [px - NECKPT[0], py - NECKPT[1]];
  const inv = g.getTransform().inverse(); g.save(); g.translate(h.x, y); g.scale(sx * (h.sc || 1), 0.5 * (h.sc || 1) * (h.fy || 1)); g.rotate(h.tilt);
  const [hx, hy] = lx(...HINGE), o = h.open, co = Math.cos(o), si = Math.sin(o), J = (px, py) => { const a = px - HINGE[0], b = py - HINGE[1]; return [hx + a * co - b * si, hy + a * si + b * co]; };
  { // ในปาก: เพดาน เหงือก ลิ้น แสงธาตุจากลำคอ
    const U = [[112, 146], [160, 140], [216, 137], [276, 138]].map((p) => lx(...p)), D = [[272, 150], [216, 154], [160, 154], [114, 150]].map((p) => J(...p));
    g.beginPath(); U.concat(D).forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); const gr = g.createLinearGradient(hx, 0, hx + 150, 0); gr.addColorStop(0, d.glow); gr.addColorStop(0.3, '#5a1018'); gr.addColorStop(1, '#1c0408'); g.fillStyle = gr; g.fill();
    const lf = Math.min(1, o * 2.4), a = J(132, 150), b = J(182, 148 - 24 * lf - Math.sin(S.t * 3 + k) * 3), c = J(232, 150 - 15 * lf + Math.sin(S.t * 3.4 + k) * 4); g.lineCap = 'round'; for (const [w, col] of [[17, '#3a0810'], [12, '#a02c3c'], [5, '#d8606a']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...b, ...c); g.stroke(); } g.lineCap = 'butt';
  }
  g.save(); g.translate(hx, hy); g.rotate(o); g.drawImage(H2.jaw, -HINGE[0], -HINGE[1]); g.restore();
  g.drawImage(H2.up, -NECKPT[0], -NECKPT[1]);
  // ดวงตารูม่านตาแนวตั้ง
  const [ex, ey] = lx(164, 107), bl = ((S.t + k * 1.3) % 5) > 4.85 ? 0.15 : 1; g.save(); g.translate(ex, ey); g.rotate(0.2); g.fillStyle = d.glow; g.beginPath(); g.ellipse(0, 0, 13, 6 * bl, 0, 0, 7); g.fill(); g.fillStyle = d.hot; g.beginPath(); g.ellipse(1, 0, 7, 4.4 * bl, 0, 0, 7); g.fill(); g.fillStyle = '#080208'; g.fillRect(0, -5 * bl, 2.6, 10 * bl); g.restore();
  const M = inv.multiply(g.getTransform()), at = (p) => [M.a * p[0] + M.c * p[1] + M.e, M.b * p[0] + M.d * p[1] + M.f]; const eye = at([ex, ey]), u1 = at(lx(262, 138)), d1 = at(J(258, 152)), th = at(lx(150, 146)); g.restore();
  glow(eye[0], eye[1], act ? 24 : 15, d.glow, 0.95); if (o > 0.12) glow(th[0], th[1] + 3, 16 + o * 34, d.glow, Math.min(1, (o - 0.12) * 2.6));
  h.mouth = [(u1[0] + d1[0]) / 2, (u1[1] + d1[1]) / 2];
}
// ครึ่งล่าง (เห็นเฉพาะมุมกว้าง): โขดหินและหางที่โอบจากสะโพกมาด้านหน้า
function tailSwing() { // คืนมุมเหวี่ยง: ง้างขึ้น → ฟาดลง → เด้งกลับ
  const d = S.full ? (S.t % 6.5) : S.cine - LAND - 3.3; if (d < 0 || d > 1.9 || S.cine < LAND) return 0;
  return d < 0.6 ? -0.95 * ease(d / 0.6) : d < 0.82 ? lerp(-0.95, 1.0, Math.pow((d - 0.6) / 0.22, 2)) : 1.0 * (1 - ease((d - 1.05) / 0.85));
}
function drawLower() {
  const sw = tailSwing(), lag = SP.tl ? SP.tl.x : 0, rot = (p, a) => { const c = Math.cos(a), s = Math.sin(a), x = p[0] - 520, y = p[1] - 392; return [520 + x * c - y * s, 392 + x * s + y * c]; };
  const w = Math.sin(S.t * 0.9) * 12, P = (p0, p1, p2, t) => { const u = 1 - t; return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]; };
  const a = [[392, 350], [470, 424], [548, 396]], b = [[548, 396], rot([636, 366], lag * 0.55), rot([604 + w, 288 + w * 0.3], sw)]; a[2] = b[0] = rot([548, 396], lag * 0.3);
  if (flying()) { const m = ease((S.cine - LAND + 0.5) / 0.5), v = Math.sin(S.cine * 6) * 40, mix = (p, q) => { p[0] = lerp(q[0], p[0], m); p[1] = lerp(q[1], p[1], m); }; mix(a[0], [320, 334]); mix(a[1], [320 - v * 0.5, 384]); mix(a[2], [320 - v * 0.4, 420]); mix(b[1], [320 - v * 0.2, 462]); mix(b[2], [320 + v * 1.3, 484]); }   // ลอยอยู่ = หางห้อยแกว่ง แล้ววาดออกข้างก่อนเท้าแตะพื้น
  neck(5, a[0], a[1], a[2], 30, 19, 1); b[0][2] = 1; neck(5, b[0], b[1], b[2], 19, 8, 1);
  const p = P(...b, 1), q = P(...b, 0.92); g.save(); g.translate(p[0], p[1]); g.rotate(Math.atan2(p[1] - q[1], p[0] - q[0])); g.scale(0.4, 0.4); g.drawImage(ART.tailtip, -24, -85); g.restore();
}
function drawBoss() {
  const t = S.pt, ch = S.charge, sway = Math.sin(t * 1.1) * 2 * PHASE[S.phase].sway, body = 0, open = S.unfold, whole = camera().z < 0.995;
  glow(320, 110, 230, '#1c6ab0', 0.22); flush();
  { const fly = flying(), grow = PHASE[S.phase].zoom * (1 + (1 - camera().a) * (0.16 + 0.14 * (fly ? ease((LAND - S.cine) / 0.5) : 0))), settle = fly ? ease((LAND - S.cine) / 0.5) : 0, ph = beat(), ps = t * 1.5, STRIP = 16;
    for (const s of [-1, 1]) { const w = s < 0 ? ART.wingL : ART.wingR, sh = s < 0 ? SHOULDER[0] : 640 - SHOULDER[0]; g.save(); g.translate(320 + s * 34, 150 + sway); g.scale(grow, grow); g.rotate(-s * lerp(B.wing, Math.sin(ph) * 0.3, settle)); g.scale(0.5 * lerp(1 - Math.abs(B.wing) * 0.35, 1 - Math.max(0, Math.cos(ph)) * 0.26, settle), 0.5);
      for (let x = 0; x < 640; x += STRIP) { const u = clamp(Math.abs(x + STRIP / 2 - sh) / 604), dy = -lerp(Math.sin(ps - u * 1.9) * 24, Math.sin(ph - u * 1.9) * 214, settle) * Math.pow(u, 1.5); g.drawImage(w, x, 0, STRIP, 500, x - sh, dy - SHOULDER[1], STRIP + 1.5, 500); }
      g.restore(); } }
  const view = camera().a;
  if (whole || flying()) drawLower(); spr(ART.body, 60, 100 + sway * 0.4);
  drawSide(B.heads[0]); drawSide(B.heads[1]); flush();
  for (let k = 0; k < 5; k++) { const a = k * 1.25664 + t * 0.5, x = 320 + Math.sin(a) * 13, y = 244 + sway * 0.4 - Math.cos(a) * 12, r = 3 + (k === 0 ? ch * 2.5 : 0); g.fillStyle = DRG[k].glow; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = DRG[k].hot; g.beginPath(); g.arc(x - 0.6, y - 0.8, r * 0.45, 0, 7); g.fill(); glow(x, y, 11 + (k === 0 ? ch * 18 : 0), DRG[k].glow, 0.9); }
  if (view > 0.02) { g.globalAlpha = view; spr(ART.grip, 20, 110 + sway * 0.4 + B.claw * 0.25); spr(ART.gripR, 360, 110 + sway * 0.4 + B.claw * 0.25); g.globalAlpha = 1; } drawSide(B.heads[2]); drawSide(B.heads[3]); flush();
  if (view < 0.98) { g.globalAlpha = 1 - view; const tuck = flying() ? clamp((LAND - S.cine) / 0.35) : 0, kick = Math.sin(beat() - 1) * 0.06 * tuck; g.save(); g.translate(320, 205); g.scale(1 - 0.12 * tuck, 1 - 0.36 * tuck + kick); g.translate(-320, -205); spr(ART.legs, 140, 150 + sway * 0.3); g.restore(); g.globalAlpha = 1; }
  const f = B.front, fy = f.y + f.rise; neck(6, [320, 212], [320 - Math.sin(t * 0.8) * 16, 160], [f.x, fy + 14], 56, 31, 1);
  g.save(); g.translate(f.x, fy); g.rotate(f.tilt); g.scale(0.5, 0.5);
  { const o = f.open * 2; const gr = g.createLinearGradient(0, 90, 0, 128 + o); gr.addColorStop(0, '#22040e'); gr.addColorStop(0.55, '#7a1030'); gr.addColorStop(1, '#2a0410'); g.fillStyle = gr; g.beginPath(); g.moveTo(-44, 82); g.lineTo(44, 82); g.lineTo(40, 112 + o); g.quadraticCurveTo(0, 136 + o, -40, 112 + o); g.fill(); if (o > 12) { g.globalAlpha = clamp((o - 12) / 14); g.fillStyle = '#b03a50'; g.beginPath(); g.ellipse(Math.sin(t * 3) * 2, 118 + o * 0.86, 19, 9 + o * 0.16, 0, 0, 7); g.fill(); g.fillStyle = '#e07080'; g.beginPath(); g.ellipse(-2, 114 + o * 0.84, 9, 3 + o * 0.05, 0, 0, 7); g.fill(); g.globalAlpha = 1; } }
  g.drawImage(ART.front.jaw, -220, -200 + f.open * 2); g.drawImage(ART.front.up, -220, -200);
  const bl = (t % 5.3) > 5.15 ? 0.15 : 1; for (const s of [-1, 1]) { g.save(); g.translate(s * 37, -23); g.rotate(s * -0.5); g.fillStyle = '#d010b8'; g.beginPath(); g.ellipse(0, 0, 17, 7.5 * bl, 0, 0, 7); g.fill(); g.fillStyle = '#ffa0ff'; g.beginPath(); g.ellipse(0, 0, 10, 5.4 * bl, 0, 0, 7); g.fill(); g.fillStyle = '#0a0010'; g.fillRect(-1.5, -7 * bl, 3, 14 * bl); g.restore(); }
  g.restore();
  for (const s of [-1, 1]) glow(f.x + s * 18.5, fy - 11.5, 19 + 12 * clamp(S.roar * 4) * clamp(f.open / 20), '#e020c8', 0.95); if (f.open > 6) glow(f.x, fy + 55 + f.open * 0.5, 14 + f.open * 0.9, '#c030ff', Math.min(1, (f.open - 6) / 20)); glow(f.x, fy - 43, 12, '#c050ff', 0.5 + 0.3 * Math.sin(t * 3));
  skillMouth();
}

// ตอนสู้ ย่อมังกรลงให้เห็นปราสาทด้านหลัง (ฉากเปิดตัวและดูตัวเต็มยังขนาดเดิม) · จุดหมุนอยู่โคนตัวที่ขอบลาน
const DPY = 270, DSMALL = 0.76;
const DK = () => (S.full ? 1 : 1 - (1 - DSMALL) * (S.cine >= CINE ? 1 : ease((S.cine - (CINE - 1.5)) / 1.5)));
const dpt = (x, y) => { const k = DK(); return [320 + (x - 320) * k, DPY + (y - DPY) * k]; };
const dragonSpace = () => { const k = DK(); g.translate(320, DPY); g.scale(k, k); g.translate(-320, -DPY); };

function shieldDraw() {
  for (const m of mages) { if (!(m.shield > 0) || m.hp <= 0 || finale()) continue; const r = SHIELD_R, a = Math.min(1, m.shield * 2), c = ELEM[m.el], pulse = 1 + 0.03 * Math.sin(S.t * 9);
    g.save(); g.translate(m.x, m.y); g.scale(pulse, pulse); g.globalAlpha = 0.2 * a; g.fillStyle = c.l; g.beginPath(); g.ellipse(0, 0, r, r * 0.6, 0, 0, 7); g.ellipse(0, 0, r, r * 1.15, 0, Math.PI, 0); g.fill();
    g.globalAlpha = 0.95 * a; g.strokeStyle = '#ffe27a'; g.lineWidth = 1.8; g.beginPath(); g.ellipse(0, 0, r, r * 0.6, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(0, 0, r, r * 1.15, 0, Math.PI, 0); g.stroke();
    for (let i = 0; i < 8; i++) { const q = S.t * 1.6 + i * 0.785; g.fillStyle = '#fff6c0'; g.fillRect(Math.cos(q) * r - 1.5, Math.sin(q) * r * 0.6 - 1.5, 3, 3); } g.restore(); }
  g.globalAlpha = 1;
}

// ---------- ผู้เล่นและฉาก ----------
function drawMage(m) {
  const x = m.x, y = m.y, e = ELEM[m.el], mv = m.move > 5, set = ART.mage[m.el][m.dir], s = set[mv ? 1 + (Math.floor(m.walk) % 6 + 6) % 6 : 0], br = mv ? 0 : Math.sin(S.t * 2.4 + m.ph) * 0.7;
  if (m.me) { g.strokeStyle = '#ffffff'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, 17, 7, 0, 0, 7); g.stroke(); g.fillStyle = e.m + '40'; g.fill(); }
  if (!burnOf(m)) { g.globalAlpha = 0.5; g.drawImage(SHADOW, x - 14, y - 5, 28, 10); g.globalAlpha = 1; }
  g.globalAlpha = m.hp <= 0 && !finale() ? 0.35 : m.inv > 0 && (S.t * 12 | 0) % 2 ? 0.3 : 1;
  const fast = m.shield > 0 && m.hp > 0 && !finale(), k = SZ * (fast ? 1.45 : 1), w = 54 * k, h = 70 * k;
  if (burnOf(m) >= 1) { g.globalAlpha = 0.75; g.fillStyle = '#4a4252'; g.beginPath(); g.ellipse(x, y - 2, 9, 3, 0, 0, 7); g.fill(); g.fillStyle = e.m; g.globalAlpha = 0.5 + 0.3 * Math.sin(S.t * 4 + m.ph); g.fillRect(x - 3, y - 4, 2, 2); g.fillRect(x + 3, y - 2, 1.5, 1.5); g.globalAlpha = 1; return; }
  if (burnOf(m) > 0) { g.save(); g.translate(x, y); drawFallen(m, s, k, w, h); g.restore(); g.globalAlpha = 1; return; }
  const z = m.z || 0; if (fast) glow(x, y - 8, 34, '#ffe060', 0.75); g.drawImage(s, x - 26 * k, y - 63 * k - br - z, w, h + br); g.globalAlpha = 1;
  const L = m.dir === 'left', sx = (L ? 108 - STAFFX.side : STAFFX[m.dir]) / 2, o = ORB[m.el]; glow(x + (sx - 26 + o[0] / 2) * k, y - (63 - (STAFFY - 74 + o[1]) / 2) * k - br - z, 9 + Math.sin(S.t * 4 + m.ph) * 1.4, e.m, 0.8);
}
const SZ = 0.86;
function tagMe(m) { const y = m.y - 62 * SZ + Math.sin(S.t * 5) * 1.5; g.fillStyle = '#10021c'; g.beginPath(); g.moveTo(m.x - 7, y - 1); g.lineTo(m.x + 7, y - 1); g.lineTo(m.x, y + 8); g.fill(); g.fillStyle = '#ffd65a'; g.beginPath(); g.moveTo(m.x - 5, y); g.lineTo(m.x + 5, y); g.lineTo(m.x, y + 6); g.fill(); for (let i = 0; i < 2; i++) { const x = m.x - 6 + i * 12, z = y - 9; g.fillStyle = '#10021c'; heart(x, z, 6.4); g.fillStyle = i < m.hp ? '#ff4668' : '#4a2440'; heart(x, z, 5); if (i < m.hp) { g.fillStyle = '#ffc0cc'; g.fillRect(x - 2.6, z - 2.4, 1.6, 1.6); } } }
function heart(x, y, s) { g.beginPath(); g.moveTo(x, y + s * 0.9); g.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.7, y - s * 1.1, x, y - s * 0.35); g.bezierCurveTo(x + s * 0.7, y - s * 1.1, x + s * 1.4, y - s * 0.1, x, y + s * 0.9); g.fill(); }
const aur = canvas(160, 60), aq = aur.getContext('2d'); let aurT = -1;
function aurora() { if (S.t - aurT > 0.08 || S.t < aurT) { aurT = S.t; aq.clearRect(0, 0, 160, 60); for (let x = 0; x < 160; x++) for (const [c, y0, p] of [['42,255,190', 14, 0], ['90,120,255', 28, 2.4]]) { const y = y0 + Math.sin(x * 0.06 + S.t * 0.4 + p) * 7 + Math.sin(x * 0.17 - S.t * 0.7) * 3, h = 9 + Math.sin(x * 0.3 + S.t) * 4; aq.fillStyle = 'rgba(' + c + ',0.10)'; aq.fillRect(x, y, 1, h); aq.fillStyle = 'rgba(' + c + ',0.14)'; aq.fillRect(x, y + h - 3, 1, 3); } } g.drawImage(aur, -14, 0, W + 28, 150); }
function render() {
  const sh = Math.min(1, S.shake * 2.4), ox = sh * Math.sin(S.t * 41) * 3, oy = sh * Math.cos(S.t * 47) * 2.4; g.setTransform(HD, 0, 0, HD, ox * HD, oy * HD); g.imageSmoothingEnabled = true;
  const cam = camera(), world = () => g.setTransform(HD * cam.z, 0, 0, HD * cam.z, HD * (320 - cam.x * cam.z + ox), HD * (180 - cam.y * cam.z + oy)), screen = () => g.setTransform(HD, 0, 0, HD, ox * HD, oy * HD), floorY = (1 - cam.a) * 190;
  g.drawImage(ART.sky, -8, -8, W + 16, H + 16); g.fillStyle = '#cfe4ff'; for (const s of ART.stars) { const b = Math.sin(S.t * 1.6 + s.p); if (b > -0.2) { g.globalAlpha = 0.4 + b * 0.5; g.fillRect(s.x, s.y, s.s, s.s); } } g.globalAlpha = 1; aurora();
  flush(); world(); Castle.draw(g, S.t, { cine: !S.full && S.cine < CINE ? S.cine : null, fire: S.mode === 'lose' ? ease((S.mt - LT.rise + 1) / 2.5) : 0 }); screen();
  phaseBack();
  if (S.charge > 0.05) { g.fillStyle = `rgba(2,0,12,${0.36 * S.charge})`; g.fillRect(-10, -10, W + 20, H + 20); }
  world(); const fl = flight(); if (cam.a < 0.995) { const rise = S.full ? 1 : ease((S.cine - 5.6) / 1.4); S.crag = () => g.drawImage(ART.crag, -30, 362 + (1 - rise) * 220, 700, 150); if (!flying() || S.cine > APEX) S.crag(); if (flying()) { const gl = clamp((S.cine - DROP) * 5) * 0.9 * (1 - ease((S.cine - APEX + 0.5) / 1.1)); if (gl > 0.01) glow(320, 420, 240, '#ff6a1a', gl); } flush(); }
  if (soaring() && S.cine > 5.3) { g.fillStyle = '#d8c8ff'; for (let i = 0; i < 22; i++) { const k = (S.cine * 2.6 + i * 0.37) % 1, p = along(S.cine), q = along(S.cine - 0.05), an = Math.atan2(p[1] - q[1], p[0] - q[0]); g.save(); g.translate(320 + Math.sin(i * 7.7) * 360, 190 + Math.cos(i * 5.1) * 230); g.rotate(an); g.globalAlpha = 0.3 * Math.sin(k * Math.PI); g.fillRect(200 - k * 420, 0, 90 + (i % 4) * 30, 1.4); g.restore(); } g.globalAlpha = 1; }
  if (soaring()) { drawSoar(); flush(); }
  g.save(); dragonSpace(); g.translate(fl.x, fl.y); g.rotate(fl.bank); g.scale(fl.s * fl.sx, fl.s * fl.sy); g.translate(-320, -250); if (fl.sy !== 1 && !S.full) g.translate(0, (1 - fl.sy) * 150); if (!soaring()) drawBoss(); flush(); g.restore(); if (!S.full && S.cine < CINE) Castle.debris(g, S.cine); phaseMid(); finaleDissolve(); if (flying() && S.cine < APEX + 0.6) { g.globalAlpha = 1 - ease((S.cine - APEX) / 0.6); S.crag(); g.globalAlpha = 1; }
  if (S.wave && S.cine - S.wave < 1.3 && S.cine < CINE) { const k = (S.cine - S.wave) / 1.3; for (let i = 0; i < 3; i++) { const z = clamp(k * 1.4 - i * 0.16); if (z > 0 && z < 1) { g.globalAlpha = (1 - z) * 0.8; const r = 520 * z; g.drawImage(RING, 320 - r, 120 - r * 0.62, r * 2, r * 1.24); } } g.globalAlpha = 1; }
  for (const b of S.cine < CINE ? S.bits : []) { g.fillStyle = b.c; if (b.rock === undefined) { g.fillRect(b.x, b.y, b.s, b.s * 2); continue; } g.save(); g.translate(b.x, b.y); g.rotate(b.rock + S.t * 6); g.beginPath(); g.moveTo(-b.s, -b.s * 0.3); g.lineTo(-b.s * 0.2, -b.s); g.lineTo(b.s, -b.s * 0.4); g.lineTo(b.s * 0.7, b.s * 0.8); g.lineTo(-b.s * 0.6, b.s * 0.7); g.fill(); g.fillStyle = '#ff7a2a88'; g.fillRect(-b.s * 0.5, b.s * 0.45, b.s, 1); g.restore(); }
  if (DUST.length) { for (const d of DUST) { g.globalAlpha = Math.min(0.65, d.life * 0.6); dot(d.x, d.y, d.r * (1.6 - Math.min(1, d.life)), '#6a5660'); } g.globalAlpha = 1; const k = (S.cine - LAND) / 0.7; if (k >= 0 && k < 1) { g.globalAlpha = 1 - k; g.drawImage(RING, 320 - 380 * k, 404 - 70 * k, 760 * k, 140 * k); g.globalAlpha = 1; } }
  screen();
  if (cam.a >= 0.02) { g.save(); g.globalAlpha = Math.min(1, cam.a * 1.6); g.translate(0, floorY);
  Castle.floor(g);
  // ร่องดาวห้าแฉกเรืองตามพลังที่รวม
  glow(FLOOR.cx, FLOOR.cy, 40 + S.charge * 60, S.charge > 0.1 ? '#ffb020' : '#3a80d0', 0.25 + S.charge * 0.4);
  for (const s of S.scorch) { g.globalAlpha = Math.min(0.6, s.life * 0.35); g.drawImage(SHADOW, s.x - 17, s.y - 6.5, 34, 13); } g.globalAlpha = 1;
  phaseFloor(); skillGround();
  if (S.mode === 'warn' && S.skill === 'bolt') { const p = S.mt / S.warn, pu = 0.5 + 0.5 * Math.sin(S.mt * (3 + p * 12)); g.globalAlpha = 0.08 + p * 0.2 * (0.5 + pu); g.drawImage(HAZ, 0, 0); g.globalAlpha = 1; for (let i = 0; i < 3 + p * 8; i++) { const q = onFloor(0.86); if (!S.safes.some((s) => inEll(q.x, q.y, s, 1.2))) g.drawImage(SPARK[Math.random() * 8 | 0], q.x - 14, q.y - 7, 28, 14); } }
  if (S.mode === 'warn' || S.mode === 'strike') for (const s of S.safes) { const pop = S.mode === 'warn' ? ease(S.mt * 2.2) : 1, z = ART.zone; g.globalAlpha = 0.86 + 0.14 * Math.sin(S.t * 5); g.drawImage(z, s.x - z.width / 4 * pop, s.y - z.height / 4 * pop, z.width / 2 * pop, z.height / 2 * pop); g.globalAlpha = 1; g.drawImage(BEAM, s.x - s.rx, s.y - 60); g.fillStyle = '#c8ffe4'; for (let i = 0; i < 6; i++) { const k = (S.t * 0.5 + i / 6 + s.x * 0.01) % 1, a = i * 1.05 + 0.3; g.globalAlpha = 1 - k; g.fillRect(s.x + Math.cos(a) * s.rx * 0.8, s.y + Math.sin(a) * s.ry * 0.7 - k * 46, 1.5, 4); } g.globalAlpha = 1; }
  g.restore(); screen(); }
  const L = POSTS.map(([x, y]) => ({ y, f: () => { g.save(); g.translate(x, y); g.scale(0.78, 0.78); g.translate(-x, -y); g.globalAlpha *= 0.55; g.drawImage(SHADOW, x - 34, y - 11, 68, 18); g.globalAlpha /= 0.55; spr(ART.pillar, x - 23, y - 92); for (let i = 0; i < 6; i++) { const k = (S.t * 1.3 + i / 6 + x) % 1; dot(x + Math.sin(S.t * 5 + i * 2) * 3 * k, y - 72 - k * 17, (1 - k) * 4.6 + 0.4, k < 0.45 ? '#ffe08a' : k < 0.75 ? '#ff8a28' : '#a02a10'); } g.restore(); glow(x, y - 59, 20, '#ff7a2a', 0.7 + 0.15 * Math.sin(S.t * 9 + x)); } }));
  for (const m of mages) L.push({ y: m.y, f: () => { const q = suckPose(m); if (!q) { drawMage(m); if (m.ice > 0) iceBlock(m); return; } } }); L.push(...skillItems()); L.sort((a, b) => a.y - b.y); if (cam.a > 0.6) { g.save(); g.translate(0, floorY); g.globalAlpha = 1; for (const o of L) o.f(); flush(); if (me.me && !suckPose(me) && !finale()) tagMe(me); if (window.FLOW_TAGS && !finale()) window.FLOW_TAGS(); g.restore(); }
  finaleShade();
  for (const b of S.bolts) { const k = Math.min(1, b.life / 0.26), z = b.big ? 1.25 : 0.85, s = BOLT[(b.i + (b.life < 0.27 ? 3 : 0) + (b.life < 0.16 ? 2 : 0)) % 8], h = (b.y + 12) * 640 / 632; g.globalAlpha = k; g.save(); g.translate(b.x, -12); g.scale(b.f, 1); g.drawImage(s, -65 * z, 0, 130 * z, h); g.restore(); const r = 8 + (1 - k) * 26; g.drawImage(RING, b.x - r, b.y - r * 0.41, r * 2, r * 0.82); g.globalAlpha = 1; glow(b.x, b.y, 36 * z, '#ffc91f', k); glow(b.x, b.y * 0.45, 70, '#ffb020', k * 0.3); }
  if (cam.a > 0.6) { skillAir(); shieldDraw(); phaseFront(); counterDraw(); }
  for (const b of S.bits) { g.fillStyle = b.c; g.fillRect(b.x, b.y, b.s, b.s); }
  for (let i = 0; i < 60; i++) { const x = (i * 97 + Math.sin(S.t * 0.8 + i) * 14) % W, y = H - ((S.t * (14 + i % 5 * 7) + i * 41) % 320), s = i % 7 === 0 ? 1.5 : 1; g.fillStyle = i % 3 ? '#ff8a3a' : '#ffd890'; g.globalAlpha = 0.75; g.fillRect(x, y, s, s); } g.globalAlpha = 1; flush();
  if (S.flash > 0) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,220,130,${S.flash * 0.26})`; g.fillRect(-10, -10, W + 20, H + 20); g.globalCompositeOperation = 'source-over'; }
  finaleFront(); finaleBits(); phaseZoom(); finaleZoom(); counterZoom(); if (cam.a > 0.6 && !finale()) bossBar();
  $('joy').style.visibility = S.full || S.cine < CINE || finale() ? 'hidden' : 'visible'; $('name').style.opacity = S.full || S.cine < CINE || finale() || S.mode === 'counter' || S.mode === 'phase' ? 0 : 1;
  const on = S.mode === 'warn'; $('bar').style.opacity = on ? 1 : 0; if (on) { const left = Math.max(0, S.warn - S.mt), k = left / S.warn; $('fill').style.width = k * 100 + '%'; $('fill').style.background = k > 0.5 ? '#2fbf6b' : k > 0.25 ? '#e0a020' : '#e0304a'; pixText($('sec'), warnText(Math.ceil(left)), { size: 14, colors: WHITE, drop: '#10040c' }); }
  labels();
}
// ป้ายตัวอักษรพิกเซลทั้งหมด
const FIRE = ['#fff4b0', '#ffb030', '#f0501c'], WHITE = ['#ffffff', '#f4ecff', '#d8c8f0'];
const warnText = (n) => skNow().warn(n);
function labels() { pixText($('name'), 'จักรพรรดิมังกรห้าธาตุ', { size: 16 }); if (!finale() && S.mode !== 'phase') { pixText($('t1'), 'บอสสุดท้าย', { size: 16, colors: FIRE }); pixText($('t2'), 'จักรพรรดิมังกรห้าธาตุ', { size: 24, k: 2 }); } const b = (i, t) => pixText($(i), t, { size: 15, k: 0.7, colors: WHITE, drop: '#10040c' }); b('intro', 'ฉากเปิดตัว'); b('win', 'ฉากชนะ'); b('lose', 'ฉากแพ้'); b('reset', 'เริ่มใหม่'); b('counter', 'สวนกลับ!'); b('phase', S.phase < 3 ? 'ไปเฟส ' + (S.phase + 1) : 'กลับเฟส 1'); b('full', S.full ? 'กลับสนามรบ' : 'ดูตัวเต็ม'); b('cast', 'ร่าย: ' + SKILLS.find((s) => s.id === nextSkill()).short); b('time', S.lock ? 'เตือน ' + S.lock + ' วิ (ล็อก)' : 'เตือน ' + WARN[S.phase - 1] + ' วิ ตามเฟส'); b('snd', SND.on ? 'เสียง: เปิด' : 'เสียง: ปิด'); if (S.msg) pixText($('msg'), S.msg, { size: 18, k: 1.5 }); else if ($('msg').firstChild) { $('msg').replaceChildren(); delete $('msg').dataset.px; } }
let last = performance.now(), auto = true;
// ถ้าจุดไหนวาดพลาด ห้ามให้ทั้งเกมค้าง: จองเฟรมถัดไปก่อนเสมอ แล้วล้างสถานะพู่กันที่ค้างไว้
let oops = 0;
function guard(fn) { try { fn(); } catch (e) { if (oops++ < 20) { console.error(e); (window.ERR = window.ERR || []).push(String(e.message)); } for (let i = 0; i < 24; i++) g.restore(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; GQ = []; } }
function loop(now) { requestAnimationFrame(loop); const dt = Math.min(0.2, Math.max(0, (now - last) / 1000)); last = now; if (auto) { for (let r = dt; r > 0.0005; r -= 0.05) guard(() => update(Math.min(0.05, r)));   // เครื่องวาดช้าก็ยังเดินเวลาจริง ภาพไม่ตามหลังเสียง
    guard(() => soundtrack(dt)); guard(render); guard(buttons); } }
// ปุ่มที่กดตอนนี้ไม่ได้ให้จางลง จะได้ไม่เข้าใจว่าเกมค้าง
function buttons() { const busy = S.cine < CINE || S.full || S.mode === 'warn' || S.mode === 'strike', acting = finale() || S.mode === 'counter' || S.mode === 'phase'; $('cast').disabled = !!(busy || acting); $('counter').disabled = !!(busy || finale() || S.mode === 'counter' || S.mode === 'phase' || !mages.some((m) => m.hp > 0)); $('phase').disabled = !!(busy || acting); }
// ตรวจภาพ: sim(วินาที) เดินเกมเอง แล้วหยุดค้างไว้ถ่ายภาพ · play() เดินต่อ
window.sim = (sec) => { auto = false; mute = true; for (let i = 0; i < sec * 60; i++) update(1 / 60); mute = false; render(); buttons(); return S.mode + ' ' + S.mt.toFixed(1); }; window.play = () => { auto = true; };
window.REC = async (sec, setup) => { auto = false; mute = true; setup && setup(); mute = false; const b = await SND.record(sec, () => { update(1 / 60); soundtrack(1 / 60); }); auto = true; const n = b.length, L = b.getChannelData(0), R = b.getChannelData(1), o = new Int16Array(n * 2); for (let i = 0; i < n; i++) { o[i * 2] = Math.max(-1, Math.min(1, L[i])) * 32767; o[i * 2 + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; } return o; };
update(0.001); render(); $('load') && $('load').remove(); requestAnimationFrame(loop);
// อุ่นภาพเอฟเฟกต์เข้าการ์ดจอก่อน ฟ้าผ่าครั้งแรกจะได้ไม่สะดุด
bakeFx(); holySprites(); cloudSprite(); bakeBall(); wingSprite();
g.save(); g.globalAlpha = 0.004; for (const c of [SWORD, HALOC, CLOUD, WING]) g.drawImage(c, 0, 0, 40, 40); g.restore();
g.save(); g.globalAlpha = 0.004; for (const c of [...BOLT, ...SPARK, RING, BEAM, ART.zone]) if (c && c.width) g.drawImage(c, 0, 0, 40, 40); g.restore();

// เตรียมตัวหนังสือที่เปลี่ยนระหว่างสู้ไว้ก่อน จะได้ไม่สะดุดทุกวินาที
{ const d = document.createElement('div'); let n = -1; const next = () => { if (++n <= 10) pixText(d, warnText(n), { size: 14, colors: WHITE, drop: '#10040c' }); else if (n <= 43) pixText(d, `ยังยืนอยู่ ${n - 11} / ${mages.length} คน`, { size: 18, k: 1.5 }); else return; setTimeout(next, 15); }; setTimeout(next, 300); }

// ---------- เชื่อมกับจอมือถือ (ตัวอย่างในเครื่องเดียว ผ่าน BroadcastChannel · ของจริงจะเปลี่ยนเป็นห้องออนไลน์) ----------
{ const ch = new BroadcastChannel('boss-v2'), duo = location.search.includes('duo'); let help = true, seen = 0;
  const label = () => pixText($('help'), help ? 'ลูกศรช่วย: เปิด' : 'ลูกศรช่วย: ปิด', { size: 15, k: 0.7, colors: WHITE, drop: '#10040c' }); label(); addEventListener('resize', label);
  $('help').onclick = (e) => { help = !help; label(); e.currentTarget.blur(); };
  if (duo) { $('joy').style.display = 'none'; $('btns').style.zoom = 0.55; $('btns').style.top = 'auto'; $('btns').style.bottom = '2px'; $('name').style.display = 'none'; }
  ch.onmessage = (e) => { const d = e.data; if (d.t !== 'joy') return; const cine = S.full || S.cine < CINE; remote.x = cine ? 0 : clamp(d.x, -1, 1); remote.y = cine ? 0 : clamp(d.y, -1, 1); seen = performance.now(); };
  setInterval(() => { if (window.FLOW_ON) return; if (performance.now() - seen > 700) remote.x = remote.y = 0;   // มือถือหลุด ตัวละครหยุดเดิน
    const r = (v) => Math.round(v * 10) / 10;
    const T = skClock(), live = T >= 0 && S.skill !== 'bolt' && S.skill !== 'void' ? S.hz.filter((h) => T >= h.show && T < h.at + h.dur).map((h) => ({ k: h.k, x: r(h.x || 0), y: r(h.y || 0), rx: h.rx, ry: h.ry, r0: h.r0, r1: h.r1, a0: h.a0, a1: h.a1, c: h.c, p: r(h.p * 10) / 10, on: h.on })) : [], safe = T >= 0 && skSafe(me.x, me.y, T), near = T >= 0 && !safe ? skNear(me.x, me.y, T) : null;
    ch.postMessage({ t: 's', counter: S.mode === 'counter' ? r(S.mt) : -1, boss: S.boss, sk: S.skill, hz: live, safe, near, ice: me.ice > 0, suck: (suckPose(me) || { k: 0 }).k, cine: S.full || S.cine < CINE || S.mode === 'phase', mode: S.mode, saved: FIN.saved, left: Math.ceil(S.warn - S.mt), msg: S.msg, help, safes: S.mode === 'warn' || S.mode === 'strike' ? S.safes.map((s) => [r(s.x), r(s.y)]) : [], mages: mages.map((m) => [r(m.x), r(m.y), m.el, m.hp, m.dir, m.move > 5 ? 1 : 0]) }); }, 50);
}

window.pauseGame = () => { auto = false; }; window.runGame = () => { last = performance.now(); auto = true; };
for (const id of ['win', 'lose']) $(id).onclick = (e) => { e.currentTarget.blur(); startFinale(id); };
$('reset').onclick = (e) => { e.currentTarget.blur(); resetGame(); };
addEventListener('keydown', (e) => { if (window.FLOW_ON) return; const k = e.key.toLowerCase(); if (!e.ctrlKey && k === 'k') startFinale('win'); if (!e.ctrlKey && k === 'l') startFinale('lose'); if (!e.ctrlKey && k === 'o') resetGame(); });
addEventListener('keydown', (e) => { const i = 'zxcvb'.indexOf(e.key.toLowerCase()); if (i >= 0 && !e.ctrlKey) cast(SKILLS[i].id); });
