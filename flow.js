'use strict';
// จอครู (โปรเจกเตอร์): หน้าแรก → ตั้งค่า → ล็อบบี้ → รวมพลังตอบคำถาม → สู้บอส → ประกาศผล
window.FLOW_ON = true;
pauseGame(); S.cine = CINE;
const FT = (() => {
  const $f = (id) => document.getElementById(id), root = $f('flow'), ui = $f('fui'), bg = $f('fbg'), bq = bg.getContext('2d'), hud = $f('fhud');
  const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('boss.' + k)); localStorage.setItem('boss.' + k, JSON.stringify(v)); } catch { return null; } };
  const cfg = Object.assign({ sets: ['exam-soc-01', 'exam-soc-02', 'exam-soc-03'], custom: [], gather: 180, qTime: 20, rounds: 3, pass: 0.6, easy: 0, total: 32, music: true, hard: 1 }, store('cfg') || {});
  let room = String(store('hostroom') || 1000 + Math.floor(Math.random() * 9000)); store('hostroom', room);
  const players = new Map();   // id → {id,name,cls,score,correct,asked,ans,ansAt,mi,seen}
  let net = null, scene = 'home', t = 0, paused = false, st = {}, drive = null, pool = [], qSeq = 0, gate = {}, wrong = {}, lastSend = 0, lastMe = 0;

  // ---------- เสียงเพลงประจำหน้า ----------
  let ac = null, mbuf = {}, cur = null, want = null, mg = null;
  async function music(name) {
    want = name; if (!ac) return;
    if (cur && cur.name === name) return; if (cur) { const c = cur; c.g.gain.setTargetAtTime(0, ac.currentTime, 0.3); c.s.stop(ac.currentTime + 1.5); cur = null; }
    if (!name) return; if (!mbuf[name]) mbuf[name] = fetch('snd/' + name + '.mp3').then((r) => r.arrayBuffer()).then((b) => ac.decodeAudioData(b)).catch(() => null);
    const b = await mbuf[name]; if (!b || want !== name || (cur && cur.name === name)) return;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = 0.25; s.loopEnd = b.duration - 0.3; g.gain.value = 0; g.gain.setTargetAtTime(0.6, ac.currentTime, 0.4); s.connect(g); g.connect(mg); s.start(0, 0.25); cur = { s, g, name };
  }
  function unlock() { SND.unlock(); if (!ac) { ac = new AudioContext(); mg = ac.createGain(); mg.gain.value = cfg.music ? 1 : 0; mg.connect(ac.destination); music(want); } else if (ac.state === 'suspended') ac.resume(); }
  addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
  const fx = (n, o) => SND.play(n, o);
  function toggleMusic() { cfg.music = !cfg.music; store('cfg', cfg); if (mg) mg.gain.value = cfg.music ? 1 : 0; if (SND.on !== cfg.music) SND.toggle(); corner(); }

  // ---------- ประกาศว่าใครทำอะไร ----------
  const toasts = h('div', { id: 'toasts' }); root.append(toasts);
  let news = [], newsAt = 0;
  function announce(cls2, who, text, pal = 'white') { news.push([cls2, who, text, pal]); if (news.length > 6) news.shift(); }
  function newsTick() {
    if (scene === 'gather') { news = []; return; }   // หน้ารวมพลังมีกระดานชื่อแล้ว
    if (!news.length || performance.now() - newsAt < 650) return; newsAt = performance.now(); const [c, who, text, pal] = news.shift();
    const e = h('div', { class: 'toast', style: 'border-color:' + CLASSES[c].col }, h('div', { class: 'tpic' }, mageCard(c)), h('div', { class: 'ttx' }, T(who, 'gold', 'font-size:1.5em'), T(text, pal, 'font-size:.95em')));
    toasts.prepend(e); while (toasts.children.length > 3) toasts.lastChild.remove(); setTimeout(() => e.remove(), 3400); fx('safe', { g: 0.35, rate: 1.25 });
  }
  // ชื่อคนทำภารกิจสำเร็จ ตัวใหญ่ให้เห็นทั้งห้อง (ตอนสู้บอสย้ายขึ้นบน ไม่บังลาน)
  const heroBox = h('div', { id: 'hero' }); root.append(heroBox);
  let wins = [], winUntil = 0;
  function heroTick() {
    const now = performance.now(); if (!wins.length || now < winUntil) return;
    const many = wins.length >= 3 ? wins.filter((x) => x.title === wins[0].title).slice(0, 6) : null;
    if (many && many.length >= 3) { wins = wins.filter((x) => !many.includes(x)); winUntil = now + 3200; const e2 = h('div', { class: 'herocard multi' + (scene === 'boss' ? ' top' : ''), style: '--c:#ffd65a' }, h('div', { class: 'rays' }), h('div', { class: 'htx' }, T(many[0].title + ' ' + many.length + ' คน!', 'white', 'font-size:1.6em'), h('div', { class: 'mgrid' }, ...many.map((x) => h('div', { class: 'mcell' }, h('div', { class: 'hpic' }, mageCard(x.cls)), T(x.who, 'gold', 'font-size:2em')))))); heroBox.replaceChildren(e2); setTimeout(() => e2.remove(), 3120); fx('safe', { g: 0.9 }); return; }
    const w = wins.shift(), c = CLASSES[w.cls]; winUntil = now + (wins.length > 1 ? 1700 : 2600);
    const e = h('div', { class: 'herocard' + (scene === 'boss' ? ' top' : ''), style: '--c:' + c.col }, h('div', { class: 'rays' }), h('div', { class: 'hpic' }, mageCard(w.cls)),
      h('div', { class: 'htx' }, T(w.title, 'white', 'font-size:1.35em'), T(w.who, 'gold', 'font-size:' + (w.who.length > 9 ? 4.2 : 5.6) + 'em'), T(w.sub, 'green', 'font-size:1.25em')));
    heroBox.replaceChildren(e); setTimeout(() => e.remove(), winUntil - now - 80); fx('safe', { g: 0.9 }); fx('boom', { g: 0.3, rate: 1.5 });
  }
  function hero(cls2, who, title, sub) { wins.push({ cls: cls2, who, title, sub }); if (wins.length > 48) wins.shift(); }
  // ห้องที่มีนักเรียนจริงไม่เกิน 2 คน = กำลังลองเล่น ให้บอทมีชื่อและโชว์ผลงานด้วย
  const testing = () => players.size <= 2;
  function reward(m, p) {
    const who = p || m; if (drive && !drive.over) { if (drive.kind === 'gather') st.bar = Math.min(100, st.bar + st.per * 1.5); else if (drive.kind === 'counter') drive.got += 2; }
    who.score += 150; who.missions = (who.missions || 0) + 1; if (p) p.shield = Math.min(3, p.shield + 1); hero(m.el, who.name, 'ภารกิจสำเร็จ!', 'ครั้งที่ ' + who.missions + ' · ได้โล่ผู้พิทักษ์');
  }
  function streak(m, p, ok) {
    const who = p || m; if (!ok) { who.streak = 0; return; } who.streak = (who.streak || 0) + 1; if (who.streak % 3 || (!p && !testing())) return;
    announce(m.el, who.name, 'ตอบถูก ' + who.streak + ' ข้อติดกัน!', 'fire');
    if (drive && drive.kind !== 'fallen') { if (p) p.miniDue = true; else if (Math.random() < 0.7) reward(m, null); }
  }
  function shield(m, p) { m.shield = (S.mode === 'warn' ? Math.max(0, S.warn - S.mt) : 0) + 8; hero(m.el, (p || m).name, 'โล่ผู้พิทักษ์!', 'เข้ามายืนชิด จะไม่โดนโจมตี'); fx('safe', { g: 0.6, rate: 0.8 }); }

  // ---------- คำถาม ----------
  const allSets = () => [...EXAM_SETS, ...cfg.custom];
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function buildPool() { pool = shuffle(allSets().filter((s) => cfg.sets.includes(s.id)).flatMap((s) => s.questions)); if (!pool.length) pool = shuffle(EXAM_SETS[0].questions.slice()); }
  // คำถามของใครของมัน: แต่ละคนมีกองคำถามของตัวเอง จอใหญ่เห็นแค่หลอด
  function nextFor(p) {
    if (!p.deck || !p.deck.length) p.deck = shuffle(pool.map((_, i) => i)); const src = pool[p.deck.pop()] || pool[0];
    const right = [src.a, src.b, src.c, src.d][src.correct], c = shuffle([src.a, src.b, src.c, src.d].filter((x) => x !== undefined && x !== ''));
    p.pq = { id: ++qSeq, text: src.text, c, correct: c.indexOf(right), explain: src.explain || '', src, el: 0, pick: null, ok: false, gain: 0, wait: 0 };
    sendOne(p);
  }
  function startMini(p) { p.miniDue = false; p.pq = null; p.mini = { id: ++qSeq, el: 0, time: 9 }; sendOne(p); }
  // หลอดสวนกลับนับเฉพาะคนที่ยังยืน ด่านชุบถามเฉพาะคนล้ม
  const canAsk = (m) => !!drive && !drive.over && (drive.kind !== 'fallen' || m.hp <= 0);
  function startDrive(kind, time, need) {
    drive = { kind, time, el: 0, need, got: 0, over: false, names: [], sfx: 0 };
    mages.forEach((m) => { m.next = 2.5 + Math.random() * (kind === 'gather' ? 12 : 9); });
    for (const p of players.values()) { p.pq = null; const m = mages[p.mi]; if (!m || !canAsk(m)) continue; if (p.miniDue && kind !== 'fallen') startMini(p); else nextFor(p); }
    broadcast();
  }
  function endDrive() { if (!drive) return; drive = null; for (const p of players.values()) { p.pq = null; if (p.mini) { p.mini = null; p.miniDue = true; } } sendMe(); broadcast(); }
  function finishDrive() { drive.over = true; fx('tick_last', { g: 0.4 }); sendMe(); broadcast(); }
  function driveTick(dt) {
    if (!drive || drive.over) return; drive.el += dt;
    for (const p of players.values()) {
      const m = mages[p.mi]; if (!m) continue; const a = p.pq;
      if (p.mini) { p.mini.el += dt; if (p.mini.el >= p.mini.time) { p.mini = null; if (canAsk(m)) nextFor(p); else sendOne(p); } continue; }
      if (!a) { if (canAsk(m)) nextFor(p); continue; }
      if (a.pick === null) { a.el += dt; if (a.el >= cfg.qTime) { a.pick = -1; a.wait = 2.5; p.streak = 0; sendOne(p); } }
      else { a.wait -= dt; if (a.wait <= 0) { if (p.miniDue && canAsk(m)) { startMini(p); } else if (canAsk(m)) nextFor(p); else { p.pq = null; sendOne(p); } } }
    }
    for (const m of mages) if (!m.human && canAsk(m) && drive.el >= m.next) { m.next = drive.el + 9 + Math.random() * 8; answered(m, Math.random() < m.skill, null); }
  }
  const barPct = () => !drive ? 0 : drive.kind === 'gather' ? st.bar : drive.kind === 'counter' ? Math.min(100, drive.got / drive.need * 100) : Math.min(100, alive() / Math.ceil(mages.length / 2) * 100);

  // ---------- รายชื่อนักเวทในสนาม ----------
  function mageFor(p, i) {
    const m = i === 0 ? me : mages[i] && mages[i] !== me ? mages[i] : {}, el = p ? p.cls : i % 4;
    Object.assign(m, { el, me: false, human: !!p, name: p ? p.name : 'บอท ' + (i + 1), streak: 0, score: 0, shield: 0, missions: 0, ctrl: p ? { x: 0, y: 0 } : null, speed: p ? (el === 0 ? 102 : 88) : (el === 0 ? 62 : 46) + Math.random() * 10, skill: 0.5 + Math.random() * 0.35, dir: 'up', walk: Math.random() * 6, move: 0, ph: Math.random() * 6, delay: 0, goal: null, vx: 0, vy: 0, x: 320, y: 268, off: { s: 0, x: 0, y: 0 } });
    return m;
  }
  function setRoster() {
    const list = [...players.values()], n = Math.max(cfg.total, list.length, list.length ? 1 : 8), next = [];
    for (let i = 0; i < n; i++) { const p = list[i] || null; next.push(mageFor(p, i)); if (p) p.mi = i; }
    mages.length = 0; mages.push(...next); resetGame(); sendMe();
  }
  function addLate(p) { const free = mages.findIndex((m) => !m.human); const i = free >= 0 && mages.length >= cfg.total ? free : mages.length; const old = mages[i]; const m = mageFor(p, i); Object.assign(m, { x: 320, y: 300, hp: old ? old.hp : 2, inv: 2, ice: 0, z: 0, down: 0 }); mages[i] = m; p.mi = i; }
  window.FLOW_DMG = (who, n) => { const got = [0.25, 0.4, 0.15, 0.2].reduce((a, s, i) => a + (n[i] ? s : 0), 0); return Math.round((33.4 / cfg.rounds) * (0.7 + 0.3 * who.length / mages.length) * (1 + 0.4 * n[1] / who.length) / got); };  // อาชีพไหนไม่มีคนเลือก พลังไม่หาย
  const iceBonus = () => { const a = mages.filter((m) => m.hp > 0); return a.length ? Math.min(2, Math.round(4 * a.filter((m) => m.el === 2).length / a.length)) : 0; };
  // ป้ายชื่อใต้เท้านักเรียนจริง
  const TAGS = {};
  function tag(name) { let c = TAGS[name]; if (!c) { c = document.createElement('canvas'); const x = c.getContext('2d'); x.font = 'bold 15px "Leelawadee UI",Tahoma'; c.width = Math.ceil(x.measureText(name).width) + 8; c.height = 22; x.font = 'bold 15px "Leelawadee UI",Tahoma'; x.lineWidth = 4; x.strokeStyle = '#08040f'; x.strokeText(name, 4, 16); x.fillStyle = '#fff'; x.fillText(name, 4, 16); TAGS[name] = c; } return c; }
  window.FLOW_TAGS = () => { for (const m of mages) if (m.human || (m.shield > 0 && testing())) { const fast = m.shield > 0, c = tag(m.name), z = fast ? 0.75 : st.prep > 0 ? (players.size > 20 ? 0.55 : 0.85) : players.size > 20 ? 0.36 : 0.5; if (fast) { g.fillStyle = '#ffd21f'; g.fillRect(m.x - c.width * z / 2, m.y + 6, c.width * z, c.height * z - 4); } g.drawImage(c, m.x - c.width * z / 2, m.y + 4, c.width * z, c.height * z); } };

  // ---------- เครือข่าย ----------
  const rank = () => [...players.values()].sort((a, b) => b.score - a.score);
  function sendOne(p, order = rank()) {
    if (!net) return; const a = p.pq, done = a && a.pick !== null;
    net.send(p.id, { t: 'me', drop: true, mi: p.mi, name: p.name, cls: p.cls, score: p.score, rank: order.indexOf(p) + 1, of: order.length, shield: p.shield, streak: p.streak, mini: p.mini ? { id: p.mini.id, need: 5, time: p.mini.time, left: Math.max(0, p.mini.time - p.mini.el) } : null,
      q: a ? { id: a.id, text: a.text, c: a.c, left: Math.max(0, cfg.qTime - a.el), time: cfg.qTime, pick: a.pick, ans: done ? a.correct : -1, explain: done ? a.explain : '', gain: a.gain } : null });
  }
  function sendMe() { const order = rank(); for (const p of players.values()) sendOne(p, order); }
  function onMsg(from, d) {
    let p = players.get(from);
    if (d.t === 'hello') {
      const name = String(d.name || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 14); if (!name) return; const cls = [0, 1, 2, 3].includes(d.cls) ? d.cls : 0;
      if (!p) { if (players.size >= 48) return; p = { id: from, name, cls, score: 0, correct: 0, asked: 0, pq: null, mi: -1, streak: 0, shield: 0, missions: 0, mini: null }; players.set(from, p); fx('ui', { g: 0.6 }); if (['gather', 'punish', 'gate', 'cine', 'boss'].includes(scene)) addLate(p); if (scene === 'lobby') lobbyList(); }
      else if (scene === 'lobby' && (p.cls !== cls || p.name !== name)) { p.cls = cls; p.name = name; fx('ui', { g: 0.3 }); lobbyList(); }
      p.seen = performance.now(); return;
    }
    if (!p) return; p.seen = performance.now();
    if (d.t === 'joy') { const m = mages[p.mi]; if (m && m.ctrl) { const lock = scene !== 'boss' && scene !== 'lobby'; m.ctrl.x = lock ? 0 : Math.max(-1, Math.min(1, +d.x || 0)); m.ctrl.y = lock ? 0 : Math.max(-1, Math.min(1, +d.y || 0)); p.joyAt = performance.now(); } return; }
    if (d.t === 'ans' && drive && !drive.over && !paused && p.pq && d.q === p.pq.id && p.pq.pick === null && d.i >= 0 && d.i < p.pq.c.length) { const m = mages[p.mi]; if (!m) return; p.pq.pick = d.i; answered(m, d.i === p.pq.correct, p); sendOne(p); }
    if (d.t === 'mini' && drive && !drive.over && !paused && p.mini && d.id === p.mini.id) { const m = mages[p.mi]; p.mini = null; if (!m) return; reward(m, p); if (canAsk(m)) nextFor(p); else sendOne(p); return; }
    if (d.t === 'shield' && scene === 'boss' && !paused) { const m = mages[p.mi]; if (m && m.hp > 0 && p.shield > 0 && !(m.shield > 0) && (S.mode === 'warn' || S.mode === 'strike')) { p.shield--; shield(m, p); sendOne(p); } return; }
    if (d.t === 'leave' && scene === 'lobby') { players.delete(from); lobbyList(); }
    if (d.t === 'gone' && p) p.seen = performance.now() - 4000;
  }
  function answered(m, ok, p) {
    if (p) { const a = p.pq; a.ok = ok; a.gain = ok ? 100 + Math.round(50 * Math.max(0, 1 - a.el / cfg.qTime)) : 0; a.wait = ok ? 1.6 : 4; p.asked++; if (ok) { p.score += a.gain; p.correct++; } else wrong[a.src.text] = (wrong[a.src.text] || 0) + 1; }
    streak(m, p, ok); if (!p && ok) m.score += 100;
    if (!ok || !drive) return;
    if (drive.kind === 'gather') { st.bar = Math.min(100, st.bar + st.per); Rite.add(m.el); if (st.atk) st.atk.got++; }
    if (drive.kind !== 'counter' || m.hp > 0) drive.got++;
    if (drive.kind === 'fallen' && m.hp <= 0) { m.hp = 1; m.inv = 3; }
    if (p) { drive.names.unshift(p.name); drive.names.length = Math.min(6, drive.names.length); }
    if (drive.el - drive.sfx > 0.25) { drive.sfx = drive.el; fx('safe', { g: 0.12, rate: 1.4 }); }
  }

  function broadcast() {
    if (!net) return; const msg = { t: 's', drop: true, sc: scene, paused, n: players.size };
    msg.drive = drive ? { kind: drive.kind, bar: Math.floor(barPct()), over: drive.over, atk: scene === 'gather' && st.atk ? [Math.max(0, st.atk.need - st.atk.got), Math.ceil(st.atk.t)] : null } : null;
    if (scene === 'gather') msg.bar = Math.round(st.bar);
    if (scene === 'boss') {
      const r = (v) => Math.round(v), T0 = skClock(), humans = new Set([...players.values()].map((p) => p.mi)), live = T0 >= 0 && S.skill !== 'bolt' && S.skill !== 'void' ? S.hz.filter((z) => T0 >= z.show && T0 < z.at + z.dur).map((z) => ({ k: z.k, x: r(z.x || 0), y: r(z.y || 0), rx: z.rx, ry: z.ry, r0: z.r0, r1: z.r1, a0: z.a0, a1: z.a1, c: z.c, p: Math.round(z.p * 10) / 10, on: z.on })) : [];
      msg.g = { prep: st.prep > 0 ? 1 : 0, mode: S.mode, sk: S.skill, hz: live, counter: S.mode === 'counter' ? 1 : -1, cine: S.mode === 'phase' || S.cine < CINE, finale: finale() || '', left: Math.ceil(S.warn - S.mt), msg: S.msg, boss: S.boss, phase: S.phase, safes: S.mode === 'warn' || S.mode === 'strike' ? S.safes.map((s) => [r(s.x), r(s.y)]) : [] };
      msg.m = mages.map((m, i) => { const a = [r(m.x), r(m.y), m.el, m.hp, m.dir, m.move > 5 ? 1 : 0]; if (humans.has(i)) { const safe = T0 >= 0 && skSafe(m.x, m.y, T0), near = T0 >= 0 && !safe ? skNear(m.x, m.y, T0) : null; a.push(safe ? 1 : 0, near ? r(near[0]) : 0, near ? r(near[1]) : 0, m.ice > 0 ? 1 : 0, Math.round(((suckPose(m) || { k: 0 }).k) * 10) / 10, m.shield > 0 ? 1 : 0); } return a; });
    }
    if (scene === 'results') msg.res = { win: st.win, top: rank().slice(0, 3).map((p) => [p.name, p.score]) };
    net.send('*', msg);
  }

  // ---------- หน้าจอ ----------
  const btn = (label, fn, cls = '') => { const b = h('button', { class: 'btn ' + cls, onclick: (e) => { e.currentTarget.blur(); unlock(); fx('ui', { g: 0.5 }); fn(); } }); b.append(T(label, 'white')); return b; };
  function show(name, ...kids) { scene = name; root.className = 'ui s-' + name; ui.replaceChildren(...kids.filter(Boolean)); hud.replaceChildren(); corner(); broadcast(); }
  function corner() {
    const c = $f('fcorner'), game = scene === 'boss' || scene === 'cine', small = (l, fn) => btn(l, fn, 'sm');
    c.replaceChildren(...[scene === 'cine' && small('ข้ามฉาก', () => { S.cine = CINE; }), (game || scene === 'gather') && small(paused ? 'เล่นต่อ' : 'หยุดชั่วคราว', togglePause), (game || scene === 'gather' || scene === 'punish' || scene === 'gate') && small(st.quit ? 'กดอีกครั้งเพื่อออก' : 'กลับล็อบบี้', () => { if (st.quit) return toLobby(); st.quit = true; corner(); setTimeout(() => { st.quit = false; corner(); }, 2500); }), small(cfg.music ? 'เสียง: เปิด' : 'เสียง: ปิด', toggleMusic), small('เต็มจอ', () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()))].filter(Boolean));
  }
  function togglePause() { paused = !paused; if (scene === 'boss' || scene === 'cine') paused ? (pauseGame(), SND.hush()) : runGame(); corner(); broadcast(); }
  function stopGame() { document.getElementById('qrbig')?.remove(); pauseGame(); SND.hush(); paused = false; news = []; toasts.replaceChildren(); wins = []; winUntil = 0; heroBox.replaceChildren(); $f('title').classList.remove('show', 'end'); S.cine = CINE; resetGame(); drive = null; for (const p of players.values()) p.pq = null; st = {}; }

  function home() {
    stopGame(); music('theme');
    show('home', h('div', { class: 'title rise' }, T('ศึกราชันย์', 'gold', 'font-size:5.6em'), T('เวทมนต์', 'violet', 'font-size:6.6em;margin-top:-.1em')),
      T('มีบางสิ่งกำลังกระแทกประตูจากข้างใน...', 'white', 'font-size:1.35em;margin-top:.4em', 'rise'),
      h('div', { class: 'row', style: 'margin-top:1.6em' }, btn('เข้าสู่ศึก', settings, 'big')));
  }
  function settings() {
    stopGame(); music('theme');
    const setList = h('div', { class: 'sets' }), total = h('div', { style: 'font-size:.95em;margin:.3em 0' });
    const tally = () => { const n = allSets().filter((s) => cfg.sets.includes(s.id)).reduce((a, s) => a + s.questions.length, 0); PX(total, `เลือกไว้ ${n} ข้อ`, n ? 'green' : 'red'); go.disabled = !n; store('cfg', cfg); };
    const list = () => setList.replaceChildren(...[['สังคมศึกษา ม.2', (s) => s.subject === 'สังคมศึกษา'], ['ประวัติศาสตร์ ม.2', (s) => s.subject !== 'สังคมศึกษา' && !s.custom], ['ชุดที่เพิ่มเอง', (s) => s.custom]].flatMap(([head, f]) => { const sets = allSets().filter(f); if (!sets.length) return []; const all = sets.every((s) => cfg.sets.includes(s.id));
      return [h('div', { class: 'sethead' }, T(head, 'gold'), h('button', { class: 'mini', onclick: () => { cfg.sets = cfg.sets.filter((id) => !sets.some((s) => s.id === id)); if (!all) cfg.sets.push(...sets.map((s) => s.id)); list(); tally(); } }, all ? 'ไม่เลือกทั้งหมด' : 'เลือกทั้งหมด')),
        ...sets.map((s) => { const c = h('input', { type: 'checkbox' }); c.checked = cfg.sets.includes(s.id); c.onchange = () => { cfg.sets = cfg.sets.filter((x) => x !== s.id); if (c.checked) cfg.sets.push(s.id); tally(); }; return h('label', { class: 'set' }, c, h('span', {}, s.name.replace(/^(สังคม|ประวัติศาสตร์|ประวัติ) ม\.2 · /, ''))); })]; }));
    const pick = (label, key, opts) => { const row = h('div', { class: 'opts' }); const draw = () => row.replaceChildren(...opts.map(([v, l]) => h('button', { class: 'mini' + (cfg[key] === v ? ' on' : ''), onclick: () => { cfg[key] = v; store('cfg', cfg); draw(); fx('ui', { g: 0.4 }); } }, l))); draw(); return h('div', { class: 'opt' }, T(label, 'white'), row); };
    const file = h('input', { type: 'file', accept: '.csv,.txt', style: 'display:none', onchange: async (e) => { const f = e.target.files[0]; if (!f) return; const qs = parseCSV(await f.text()); if (!qs.length) { PX(total, 'อ่านคำถามจากไฟล์นี้ไม่ได้', 'red'); return; } const id = 'my-' + Date.now(); cfg.custom.push({ id, custom: true, subject: 'เพิ่มเอง', name: f.name.replace(/\.\w+$/, '') + ` (${qs.length} ข้อ)`, questions: qs }); cfg.sets.push(id); list(); tally(); } });
    const go = btn('เปิดห้องรอ', toLobby, 'big');
    show('settings', T('เตรียมศึก', 'gold', 'font-size:2.6em', 'rise'),
      h('div', { class: 'cols rise' },
        h('div', { class: 'panel colq' }, T('เลือกชุดคำถาม', 'violet', 'font-size:1.3em'), total, setList, h('div', { class: 'row' }, h('button', { class: 'mini', onclick: () => file.click() }, 'เพิ่มไฟล์ CSV ของครู'), file), h('div', { class: 'hint' }, 'คอลัมน์: คำถาม, ก, ข, ค, ง, เฉลย, คำอธิบาย')),
        h('div', { class: 'panel colo' }, T('กติกาและเวลา', 'violet', 'font-size:1.3em'),
          pick('ช่วงรวมพลัง', 'gather', [[120, '2 นาที'], [180, '3 นาที'], [240, '4 นาที'], [300, '5 นาที']]),
          pick('เวลาตอบต่อข้อ', 'qTime', [[15, '15 วิ'], [20, '20 วิ'], [30, '30 วิ']]),
          pick('รอบต่อเฟส (มังกรมี 3 เฟส)', 'rounds', [[2, '2'], [3, '3'], [4, '4']]),
          pick('หลอดสวนกลับ', 'pass', [[0.5, 'เต็มง่าย'], [0.6, 'ปานกลาง'], [0.7, 'เต็มยาก']]),
          pick('พลาดขีดสุดท้าย', 'hard', [[1, 'แพ้ทันที'], [0, 'ยังได้สู้บอส']]),
          pick('เวลาหลบ (เฟส 1/2/3)', 'easy', [[0, '10/7/5 วิ'], [3, 'ผ่อน 13/10/8 วิ']]),
          pick('เติมผู้ช่วยจำลองให้ครบ', 'total', [[0, 'ไม่เติม'], [16, '16 คน'], [32, '32 คน']]))),
      h('div', { class: 'row rise' }, btn('กลับหน้าแรก', home), go));
    list(); tally();
  }
  function parseCSV(text) {
    const rows = []; let row = [], cell = '', inq = false; text = text.replace(/^﻿/, '');
    for (let i = 0; i < text.length; i++) { const c = text[i]; if (inq) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else inq = false; } else cell += c; } else if (c === '"') inq = true; else if (c === ',') { row.push(cell); cell = ''; } else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; } else cell += c; }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    if (!rows.length) return []; const head = rows[0].map((s) => s.trim()), hi = head.indexOf('คำถาม'), at = hi >= 0 ? hi : 0, ex = head.indexOf('คำอธิบาย');
    return rows.slice(hi >= 0 || /question|คำถาม/i.test(head[0]) ? 1 : 0).map((r) => { const [text2, a, b, c, d, ans] = r.slice(at, at + 6).map((s) => (s || '').trim()); const correct = { 'ก': 0, 'ข': 1, 'ค': 2, 'ง': 3, a: 0, b: 1, c: 2, d: 3, 1: 0, 2: 1, 3: 2, 4: 3 }[(ans || '').toLowerCase()]; return text2 && a && b && correct !== undefined ? { text: text2, a, b, c, d, correct, explain: (r[ex >= 0 ? ex : at + 6] || '').trim() } : null; }).filter(Boolean);
  }

  // ---------- ล็อบบี้ ----------
  function joinURL() { const i = net && net.info; const base = i && i.ips && i.ips.length && /^(localhost|127\.)/.test(location.hostname) ? `http://${i.ips[0]}:${i.port}/` : location.href.replace(/[^/]*(\?.*)?$/, ''); return base + 'play.html'; }
  function qrCanvas(text) { const code = qrcodegen_default.QrCode.encodeText(text, qrcodegen_default.QrCode.Ecc.MEDIUM), n = code.size + 8, c = h('canvas', { width: n * 6, height: n * 6, class: 'qr' }), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, n * 6, n * 6); x.fillStyle = '#12062a'; for (let y = 0; y < code.size; y++) for (let i = 0; i < code.size; i++) if (code.getModule(i, y)) x.fillRect((i + 4) * 6, (y + 4) * 6, 6, 6); return c; }
  let lob = null;
  function qrZoom(full, url) {
    const old = document.getElementById('qrbig'); if (old) { old.remove(); return; }
    const close = () => { document.getElementById('qrbig')?.remove(); removeEventListener('keydown', key); }, key = (e) => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', key);
    root.append(h('div', { id: 'qrbig', onclick: close }, qrCanvas(full), h('div', { class: 'qrside' }, T('สแกนเข้าห้อง', 'violet', 'font-size:2.2em'), T('รหัสห้อง', 'white', 'font-size:1.6em'), T(room, 'gold', 'font-size:7em'), h('div', { class: 'url' }, url.replace(/^https?:\/\//, '')), h('button', { class: 'btn' }, T('ปิด', 'white', 'font-size:1.4em')))));
  }
  function lobbyList() {
    if (!lob) return; const list = [...players.values()];
    PX(lob.num, `เข้าร่วมแล้ว ${list.length} คน`, list.length ? 'green' : 'white');
    lob.cls.forEach((e, i) => PX(e, String(list.filter((p) => p.cls === i).length), 'gold'));
    lob.names.classList.toggle('many', list.length > 30); lob.names.replaceChildren(...list.map((p) => h('button', { class: 'chip', style: `border-color:${CLASSES[p.cls].col}`, title: 'กดเพื่อเอาออกจากห้อง', onclick: () => { players.delete(p.id); net.send(p.id, { t: 'kick' }); lobbyList(); } }, p.name)));
    PX(lob.start.firstChild, list.length || cfg.total ? 'เริ่มศึก!' : 'รอนักเรียน...', 'white'); lob.start.disabled = !list.length && !cfg.total;
  }
  function toLobby() {
    stopGame(); buildPool(); music('lobby'); wrong = {}; for (const p of players.values()) Object.assign(p, { score: 0, correct: 0, asked: 0, deck: null, pq: null, mi: -1, streak: 0, shield: 0, missions: 0, mini: null, miniDue: false });
    const url = joinURL(), full = url + '?room=' + room, local = net && net.local, noLan = !local && net && net.info && (!net.info.ips || !net.info.ips.length) && /^(localhost|127\.)/.test(location.hostname);
    lob = { num: h('div', { style: 'font-size:1.5em' }), cls: CLASSES.map(() => h('div', { style: 'font-size:1.7em' })), names: h('div', { class: 'names' }), start: btn('เริ่มศึก!', startGather, 'big') };
    show('lobby',
      h('div', { class: 'lobtop rise' },
        h('div', { class: 'panel joinbox' }, h('div', {}, T('เข้าร่วมด้วยมือถือ', 'violet', 'font-size:1.2em'), h('div', { class: 'url' }, url.replace(/^https?:\/\//, '')), T('รหัสห้อง', 'white', 'font-size:1em;margin-top:.3em'), T(room, 'gold', 'font-size:4.2em')), h('div', { class: 'qrwrap', onclick: () => qrZoom(full, url) }, qrCanvas(full), h('button', { class: 'btn qrbtn' }, T('ขยาย QR เต็มจอ', 'gold', 'font-size:1em')))),
        h('div', { class: 'panel classbox' }, T('อาชีพในทีม', 'violet', 'font-size:1.2em'), h('div', { class: 'classrow' }, ...CLASSES.map((c, i) => h('div', { class: 'classcell' }, mageCard(i), T(c.el, 'white', 'font-size:.9em'), lob.cls[i]))))),
      (!net || local || noLan) && h('div', { class: 'warnbox' }, !net ? 'กำลังเชื่อมต่อห้องออนไลน์...' : net.failed ? 'ต่ออินเทอร์เน็ตไม่สำเร็จ มือถือจริงยังเข้าไม่ได้ ตรวจเน็ตแล้วกดรีเฟรชหน้านี้' : local ? 'โหมดเครื่องเดียว: มือถือจริงเข้าไม่ได้' : 'เซิร์ฟเวอร์เปิดเฉพาะเครื่องนี้ มือถือจริงยังเข้าไม่ได้'),
      h('div', { class: 'grow' }), lob.num, lob.names,
      h('div', { class: 'row rise' }, btn('ตั้งค่า', settings), lob.start,
        btn('จอมือถือทดลอง', () => window.open('play.html?room=' + room, '_blank', 'width=390,height=780'))));
    lobbyList(); sendMe();
  }

  // ---------- ช่วงที่ 1: รวมพลังเปิดผนึก ----------
  const MARKS = [{ at: 1 / 3, need: 30 }, { at: 2 / 3, need: 60 }, { at: 1, need: 85 }];
  function startGather() {
    lob = null; setRoster(); music('quiz');
    const nq = Math.max(5, Math.round(cfg.gather / 13));
    st = { bar: 0, el: 0, mark: 0, per: 100 / (mages.length * nq * 0.5), warnMod: 0, atk: null, atkAt: 22, army: null, cracks: 0, recoil: 0, threat: 0, beat: 0 };
    st.alarm = h('div', { class: 'alarm', hidden: true }, h('div', { class: 'afill' }), h('b'));
    const bar = h('div', { class: 'power' }, h('div', { class: 'powfill' }), ...MARKS.map((m) => h('div', { class: 'mark', style: `left:${m.need}%` })), h('div', { class: 'powtxt' }));
    st.bars = { fill: bar.firstChild, txt: bar.lastChild, time: h('div', { style: 'font-size:1.6em' }), next: h('div', { style: 'font-size:1em' }) };
    st.box = h('div', { class: 'panel qbox' }); st.walls = [h('div', { class: 'wall wl' }), h('div', { class: 'wall wr' })]; Rite.reset();
    show('gather', h('div', { class: 'gtop' }, T('รวมพลังผนึกประตู', 'gold', 'font-size:1.9em'), bar, h('div', { class: 'row tight' }, st.bars.time, st.bars.next)), h('div', { class: 'grow' }), st.box, ...st.walls);
    gatherAsk();
  }
  function gatherAsk() { drawDrive(st.box, 'หยิบมือถือ! ตอบคำถามของตัวเอง', 'ตอบถูก 3 ข้อติดกัน = ภารกิจพิเศษ · ได้เติมพลังเพิ่มและโล่ผู้พิทักษ์', false); st.dui.stars = h('div', { class: 'stars' }); st.dui.wall = st.walls; st.box.insertBefore(st.alarm, st.box.children[1]); st.box.append(st.dui.stars); startDrive('gather', cfg.gather, 100); }
  // กองทัพนักเวทสองข้าง: ใครยังไม่ตอบ = หลับตัวเทา · ตอบถูก = ตื่น กระโดดปล่อยพลัง · ทำภารกิจ = ออร่าทอง
  const FACE = [];
  function face(e) {
    if (!FACE[e] && SHEETS) { const c = document.createElement('canvas'); c.width = 108; c.height = 140; c.getContext('2d').drawImage(SHEETS[e], 0, 0, 108, 140, 0, 0, 108, 140); FACE[e] = c.toDataURL(); }
    return FACE[e] || '';
  }
  function army(walls) {
    const all = testing() ? [...players.values(), ...mages.filter((m) => !m.human)] : [...players.values()], half = Math.ceil(all.length / 2);
    st.army = st.army || new Map();
    all.forEach((a, i) => {
      const cls2 = a.cls ?? a.el, side = i < half ? 0 : 1; let n = st.army.get(a);
      if (!n) { const img = h('img', { alt: '' }), pips = h('i'), star = h('b'), el = h('div', { class: 'hm', style: `--c:${CLASSES[cls2].col};--d:${(i % 7) * -0.23}s` }, h('em', {}, 'z z'), pips, h('div', { class: 'body' }, h('u'), img), h('span', {}, a.name), star); n = { el, img, pips, star, k: '', good: a.correct || 0, streak: a.streak || 0, seen: false }; st.army.set(a, n); walls[side].append(el); }
      if (!n.img.src && face(cls2)) n.img.src = face(cls2);
      const good = a.correct || 0, streak = a.streak || 0, busy = !!(a.mini || a.miniDue), awake = good > 0 || streak > 0 || a.missions > 0 || (!a.human && a.score > 0), k = [awake, streak, good, busy, a.missions].join();
      if (k === n.k) return; const up = good > n.good || streak > n.streak, miss = n.seen && !up && streak < n.streak; n.k = k; n.good = good; n.streak = streak; n.seen = true;
      n.el.classList.toggle('sleep', !awake); n.el.classList.toggle('busy', busy); n.el.classList.toggle('won', a.missions > 0);
      const p = busy ? 3 : streak % 3; n.pips.textContent = '●'.repeat(p); n.star.textContent = a.missions ? '★' + a.missions : '';
      if (up || miss) { const c = up ? 'hit' : 'miss'; n.el.classList.remove('hit', 'miss'); void n.el.offsetWidth; n.el.classList.add(c); }
    });
    walls.forEach((w) => { w.classList.toggle('few', all.length <= 16); w.classList.toggle('rally', !!st.atk); });
  }
  function drawDrive(box, title, sub, own) {
    const ui2 = { count: h('div', { class: 'done' }), feed: h('div', { class: 'feed' }) };
    if (own) { ui2.fill = h('div', { class: 'powfill' }); ui2.txt = h('div', { class: 'powtxt' }); ui2.prog = h('div'); }
    box.replaceChildren(...[h('div', { class: 'qhead' }, T(title, 'gold', 'font-size:1.25em'), ui2.count), h('div', { class: 'dsub' }, sub), own && h('div', { class: 'power' }, ui2.fill, ui2.txt), own && h('div', { class: 'timer' }, ui2.prog), ui2.feed].filter(Boolean));
    box.classList.remove('rise'); void box.offsetWidth; box.classList.add('rise'); st.dui = ui2;
  }
  function updateDrive(countText) {
    const u = st.dui; if (!u || !drive) return; u.count.textContent = countText;
    if (u.fill) { u.fill.style.width = barPct() + '%'; u.prog.style.width = Math.max(0, 1 - drive.el / drive.time) * 100 + '%'; PX(u.txt, Math.floor(barPct()) + '%', 'white'); }
    if (u.wall) army(u.wall);
    if (u.stars) { const top = [...players.values(), ...(testing() ? mages.filter((m) => !m.human) : [])].filter((a) => a.score > 0).sort((a, b) => b.score - a.score).slice(0, 3), k2 = top.map((a) => a.name + a.score + a.streak + a.missions).join(); if (u.skey !== k2) { u.skey = k2; u.stars.replaceChildren(...top.map((a, i) => h('div', { class: 'star s' + i }, h('b', {}, i + 1), h('span', {}, a.name), h('em', {}, a.score + (a.missions ? ' · ภารกิจ ' + a.missions : '') + (a.streak >= 2 ? ' · ติดกัน ' + a.streak : ''))))); } }
    const key = drive.names.join(); if (u.key !== key) { u.key = key; u.feed.replaceChildren(...drive.names.map((n) => h('span', { class: 'chip' }, '✓ ' + n))); }
  }
  // แรงกดดัน: เงามังกรกัดกินผนึกตลอดเวลา และจู่โจมเป็นระยะ ทั้งห้องต้องตอบถูกให้ทันเพื่อปัดป้อง
  function pressure(dt) {
    const k = st.el / cfg.gather, m = MARKS[st.mark]; st.recoil = Math.max(0, st.recoil - dt);
    if (st.el > 10) st.bar = Math.max(0, st.bar - (0.04 + 0.08 * k) * dt * (180 / cfg.gather));
    const late = m ? m.at * cfg.gather - st.el : 99, danger = m && st.bar < m.need && late < 20;
    if (!st.atk && st.el >= st.atkAt && cfg.gather - st.el > 12) { const need = Math.max(1, Math.round(mages.length * (0.25 + 0.15 * k))); st.atk = { t: 10, got: 0, need }; st.alarm.hidden = false; fx('growl', { g: 0.9, rate: 0.75 }); fx('boom', { g: 0.5, rate: 0.6 }); }
    const a = st.atk;
    if (a) {
      a.t -= dt; st.alarm.className = 'alarm'; st.alarm.firstChild.style.width = Math.min(100, a.got / a.need * 100) + '%';
      const asleep = st.army ? [...st.army.values()].filter((n) => n.el.classList.contains('sleep')).length : 0;
      st.alarm.lastChild.textContent = `เงามังกรจู่โจม! ตอบถูกอีก ${Math.max(0, a.need - a.got)} ครั้ง` + (asleep ? ` · ยังหลับ ${asleep} คน!` : '');
      if (a.got >= a.need) { st.atk = null; st.atkAt = st.el + 18; st.recoil = 1.6; st.bar = Math.min(100, st.bar + 3); st.alarm.className = 'alarm win'; st.alarm.firstChild.style.width = '100%'; st.alarm.lastChild.textContent = 'ปัดป้องสำเร็จ! ผนึกแกร่งขึ้น'; st.hideAt = st.el + 2.5; gate.flash = 0.35; fx('safe', { g: 1 }); fx('boom', { g: 0.6, rate: 1.4 }); }
      else if (a.t <= 0) { st.atk = null; st.atkAt = st.el + 20; st.cracks++; st.bar = Math.max(0, st.bar - 7); st.alarm.className = 'alarm lose'; st.alarm.lastChild.textContent = 'ผนึกร้าว! พลังหาย 7%'; st.hideAt = st.el + 2.5; gate.strike = { x: 320, t: 0, seed: st.cracks * 13 }; root.classList.remove('quake'); void root.offsetWidth; root.classList.add('quake'); fx('thunder', { g: 1 }); fx('roar_face', { g: 0.8 }); }
    } else if (st.hideAt && st.el > st.hideAt) { st.alarm.hidden = true; st.hideAt = 0; }
    const from = st.mark ? MARKS[st.mark - 1].at * cfg.gather : 0, seg = m ? Math.max(0, Math.min(1, (st.el - from) / (m.at * cfg.gather - from))) : 0;
    const grow = !m ? 0 : st.bar >= m.need ? 0.06 : Math.min(1, seg * (0.55 + 0.6 * (1 - st.bar / m.need)) + (late < 10 ? (10 - late) * 0.03 : 0));
    st.hole = (st.hole || 0) + (grow - (st.hole || 0)) * Math.min(1, dt * 2);
    const want = a ? 1 - a.t / 10 * 0.6 : danger ? 0.75 : 0.12 + k * 0.3;
    st.threat += (want - st.threat) * Math.min(1, dt * 3); st.danger = danger;
    st.count = a && st.atk ? Math.ceil(a.t) : danger && late <= 10 && late > 0 ? Math.ceil(late) : 0;
    if ((a || danger) && (st.beat -= dt) <= 0) { st.beat = (a ? a.t : late) < 5 ? 0.5 : 1; fx('land', { g: 0.35, rate: 0.55 }); }
  }
  function gatherTick(dt) {
    if (st.full !== undefined) { st.full += dt; if (st.full > 3.5) startCineScene(); return; }
    st.el += dt; driveTick(dt); pressure(dt); updateDrive(`ตอบถูกรวม ${drive.got} ครั้ง`);
    const m = MARKS[st.mark], left = Math.max(0, cfg.gather - st.el);
    st.bars.fill.style.width = st.bar + '%'; PX(st.bars.txt, Math.floor(st.bar) + '%', 'white'); PX(st.bars.time, `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`, left < 30 ? 'red' : 'gold');
    if (m) PX(st.bars.next, st.bar >= m.need ? 'ผ่านขีดนี้แล้ว' : `ต้องถึง ${m.need}% ใน ${Math.max(0, Math.ceil(m.at * cfg.gather - st.el))} วิ`, st.bar >= m.need ? 'green' : 'fire');
    const passed = st.el >= cfg.gather && st.bar >= MARKS[MARKS.length - 1].need && st.mark >= MARKS.length - 1;
    if (st.bar >= 100 || passed) { st.full = 0; st.bonus = st.bar >= 100; st.atk = null; st.alarm.hidden = true; st.threat = 0; st.count = 0; endDrive(); fx('boom', { g: 0.9 }); fx('safe', { g: 1 }); gate.flash = 1; st.box.replaceChildren(T(st.bonus ? 'พลังเต็มผนึก!' : 'ผนึกสำเร็จ!', 'gold', 'font-size:3.4em', 'pop'), T(st.bonus ? 'มังกรออกมาพร้อมบาดแผล พลังชีวิตลดทันที' : 'พร้อมเผชิญหน้ามังกรแล้ว', 'green', 'font-size:1.3em')); return; }
    if (m && st.el >= m.at * cfg.gather) { if (st.bar < m.need) return punish(st.mark); st.mark++; fx('safe', { g: 0.6 }); }
  }
  // พลาดขีด = หลุมดำกลืนทุกคน · สองครั้งแรกชุบกลับมา (พลังที่สะสมยังอยู่) · ครั้งที่สามแพ้จริง
  function punish(n) {
    st.mark = n + 1; st.atk = null; st.threat = 0; st.count = 0; if (st.alarm) st.alarm.hidden = true;
    st.swallows = (st.swallows || 0) + 1; const lose = n === 2 && !!cfg.hard; st.pun = { n, t: 0, lose, stage: 0 }; if (n === 2 && !cfg.hard) st.warnMod = -1;
    endDrive();
    show('punish', h('div', { class: 'grow' }), h('div', { class: 'punish' }), h('div', { class: 'grow' }));
    fx('growl', { g: 1, rate: 0.55 }); fx('boom', { g: 0.9, rate: 0.45 });
  }
  function punishTick(dt) {
    const p = st.pun; p.t += dt;
    const box = document.querySelector('#fui .punish'), say = (title, col, sub) => box && box.replaceChildren(T(title, col, 'font-size:4.2em', 'pop'), T(sub, 'white', 'font-size:1.6em;margin-top:.5em'));
    if (p.stage === 0 && p.t > 1.6) { p.stage = 1; say(p.lose ? 'หลุมดำกลืนสนาม!' : 'หลุมดำกลืนทุกคน!', p.lose ? 'red' : 'violet', p.lose ? 'ถูกกลืนครบสามครั้ง ศึกนี้จบแล้ว' : 'ความมืดปิดล้อม...'); fx('boom', { g: 1, rate: 0.6 }); fx('roar_big', { g: 0.8, rate: 0.8 }); }
    if (p.stage === 1 && !p.lose && p.t > 3.8) { p.stage = 2; say('ชุบชีวิต!', 'gold', p.n === 0 ? 'พลังที่สะสมยังอยู่ · โดนกลืนได้อีก 2 ครั้ง' : p.n === 1 ? 'พลังที่สะสมยังอยู่ · โอกาสสุดท้ายแล้ว!' : 'ฝ่าออกมาได้ แต่เวลาหลบจะสั้นลง'); fx('safe', { g: 1 }); gate.flash = 0.6; }
    if (p.t < (p.lose ? 5 : 6.5)) return;
    if (p.lose) return results(false, 'gate');
    if (p.n === 2) return startCineScene();
    const left = st; show('gather', h('div', { class: 'gtop' }, T('รวมพลังผนึกประตู', 'gold', 'font-size:1.9em'), left.bars.fill.parentNode, h('div', { class: 'row tight' }, left.bars.time, left.bars.next)), h('div', { class: 'grow' }), left.box, ...left.walls); st.pun = null; gatherAsk();
  }

  // ---------- ประตูเปิด → ฉากมังกรปรากฏ → สู้บอส ----------
  function startCineScene() {
    const keep = { bonus: st.bonus, warnMod: st.warnMod }; st = { ...keep, gate: 0 }; endDrive();
    show('gate', h('div', { class: 'grow' }), T('ประตูเปิดแล้ว...', 'fire', 'font-size:3.4em', 'pop'), h('div', { class: 'grow' })); music(null); fx('land', { g: 0.8, rate: 0.7 }); fx('boom', { g: 0.5, rate: 0.6 });
  }
  function startCineNow() {
    const hearts = mages.map((m) => m.hp); resetGame(); mages.forEach((m, i) => { m.hp = hearts[i]; });
    if (st.bonus) { S.boss = 92; S.bossShow = 92; }
    show('cine'); startCine(); runGame();
  }
  function startBoss() { st = { ...st, b: 'wait', wait: 14, prep: 14, round: 0, time: 0, asking: false }; show('boss'); st.panel = h('div', { class: 'panel qbox boss' }); st.info = h('div', { class: 'binfo' }); st.count = h('div', { class: 'bcount' }); st.sec = h('div'); st.prepBox = h('div', { class: 'prep panel' }, T('เตรียมตัว!', 'gold', 'font-size:2.6em'), T('ลองขยับจอย แล้วหาชื่อตัวเองบนจอใหญ่', 'white', 'font-size:1.3em'), h('div', { class: 'preprow' }, h('div', { class: 'tip ok' }, T('วงเขียว = เข้าไปยืน', 'green')), h('div', { class: 'tip no' }, T('วงแดง = หนีออกมา', 'red')), h('div', { class: 'tip star' }, T('ตอบถูก 3 ข้อติด = ได้โล่', 'gold'))), st.sec); hud.replaceChildren(st.info, st.count, st.panel, st.prepBox); st.panel.hidden = true; }
  const alive = () => mages.filter((m) => m.hp > 0).length;
  function ask(kind, time, need, title, sub) { st.asking = true; st.panel.hidden = false; drawDrive(st.panel, title, sub, true); startDrive(kind, time, need); music(null); }
  const askCounter = () => { const need = Math.max(1, Math.ceil(cfg.pass * alive() * 1.5)); ask('counter', cfg.qTime + 10, need, 'สวนกลับ! ตอบบนมือถือของตัวเอง', 'หลอดเต็มก่อนหมดเวลา = ปล่อยท่าสวน'); };
  function closeAsk() { endDrive(); st.asking = false; st.panel.hidden = true; }
  function bossTick(dt) {
    st.time += dt;
    PX(st.info, `รอบ ${Math.max(1, st.round)}`, 'gold'); PX(st.count, `ยืนอยู่ ${alive()}/${mages.length}`, alive() * 2 < mages.length ? 'red' : 'green');
    if (finale()) { if (st.b !== 'finale') { st.b = 'finale'; closeAsk(); } else if (S.mt > (S.mode === 'win' ? WT.end : LT.end) + 1.5) results(S.mode === 'win'); return; }
    if (st.b === 'wait') {
      if (st.prep > 0) { st.prep -= dt; if (st.prep <= 0) { st.prepBox.remove(); fx('tick_last', { g: 0.5 }); } else PX(st.sec, 'มังกรจะโจมตีใน ' + Math.ceil(st.prep), 'fire'); }
      st.wait -= dt; if (st.wait > 0 || (S.mode !== 'idle' && S.mode !== 'after')) return;
      if (st.round >= cfg.rounds * 3 + 6) return startFinale('lose');
      if (st.time > 720 && S.phase < 3) { S.msg = 'มังกรหมดความอดทน!'; st.wait = 2; return startPhase(3); }
      st.round++; window.WARN_MOD = cfg.easy + st.warnMod * (S.phase === 1 ? 1 : 0) + iceBonus(); closeAsk(); mages.forEach((m) => { m.hpBefore = m.hp; }); cast(); if (S.mode === 'warn') { st.b = 'dodge'; st.botShield = testing() ? 2.5 : 0; } else { st.round--; st.wait = 0.5; }
      return;
    }
    if (st.b === 'dodge') {
      if (st.botShield > 0) { st.botShield -= dt; if (st.botShield <= 0) { const bots = mages.filter((m) => !m.human && m.hp > 0); if (bots.length) shield(bots[Math.random() * bots.length | 0]); } }
      if (S.mode !== 'after') return; for (const p of players.values()) { const m = mages[p.mi]; if (m && m.hp > 0 && m.hp >= m.hpBefore) p.score += 40; } sendMe();
      st.b = 'breath'; st.wait = 2.5; return;
    }
    if (st.b === 'breath') {
      st.wait -= dt; if (st.wait > 0) return;
      if (alive() * 2 < mages.length) { st.b = 'danger'; fx('roar_cast', { g: 0.7 }); ask('fallen', 18, 0, 'ด่านชุบชีวิต!', 'คนที่ล้มตอบคำถามของตัวเองถูก = ลุกขึ้นได้ · ต้องยืนให้ถึงครึ่งห้อง'); } else { st.b = 'ask'; askCounter(); }
      return;
    }
    if (st.b === 'danger') {
      driveTick(dt); updateDrive(`ยืนแล้ว ${alive()}/${mages.length}`); const safe = alive() * 2 >= mages.length;
      if (!drive.over) { if (drive.el >= drive.time || (safe && drive.el > 8)) { finishDrive(); updateDrive(safe ? 'รอดแล้ว สู้ต่อ!' : 'คนยืนไม่ถึงครึ่ง...'); st.wait = 3; } return; }
      st.wait -= dt; if (st.wait <= 0) { closeAsk(); if (!safe) startFinale('lose'); else { st.b = 'ask'; askCounter(); } }
      return;
    }
    if (st.b === 'ask') {
      driveTick(dt);
      if (!drive.over) {
        updateDrive(`พลังสวน ${Math.min(drive.got, drive.need)}/${drive.need}`);
        if (drive.got >= drive.need || drive.el >= drive.time) { st.pass = drive.got >= drive.need; finishDrive(); updateDrive(st.pass ? 'พลังเต็ม สวนกลับ!' : `พลังไม่พอ ขาดอีก ${drive.need - drive.got}`); st.wait = st.pass ? 2 : 3.5; }
        return;
      }
      st.wait -= dt; if (st.wait > 0) return; closeAsk(); if (st.pass) { counterStart(); st.b = 'counter'; } else { S.msg = 'มังกรหัวเราะเยาะ...'; fx('growl', { g: 0.7 }); st.b = 'wait'; st.wait = 2; }
      return;
    }
    if (st.b === 'counter' && S.mode !== 'counter' && S.mode !== 'phase') { st.b = 'wait'; st.wait = 2.5; }
  }

  // ---------- ประกาศผล ----------
  function results(win, why) {
    const order = rank(), saved = alive(), total = mages.length, bad = Object.entries(wrong).sort((a, b) => b[1] - a[1]).slice(0, 4);
    pauseGame(); SND.hush(); $f('title').classList.remove('show', 'end'); endDrive(); st = { win };  news = []; wins = []; winUntil = 0; toasts.replaceChildren(); heroBox.replaceChildren(); gate.flash = 0; gate.strike = null; music(win ? 'lobby' : 'theme');
    const stand = (p, place) => h('div', { class: 'stand p' + place + ' rise', style: `animation-delay:${(4 - place) * 0.5}s` }, h('div', { class: 'who' }, p ? mageCard(p.cls, place === 1) : null), T(p ? p.name : '—', place === 1 ? 'gold' : 'white', 'font-size:1.5em'), T(p ? `${p.score} คะแนน` : '', 'violet'), h('div', { class: 'block' }, T(String(place), 'gold', 'font-size:2.8em')));
    show('results', T(win ? 'ชัยชนะ!' : why === 'gate' ? 'หลุมดำกลืนแล้ว!' : 'ศึกนี้พ่ายแพ้', win ? 'gold' : 'red', 'font-size:3.2em', 'pop'), T(win ? `ผู้พิทักษ์ปราบมังกรห้าธาตุได้ เหลือรอด ${saved}/${total} คน` : why === 'gate' ? 'พลังไม่พอครบสามครั้ง ยังไม่ได้เจอมังกรตัวจริง ช่วยกันใหม่อีกรอบ!' : `มังกรยังเหลือพลัง ${Math.round(S.boss || 0)}% ลองใหม่อีกครั้ง!`, 'white', 'font-size:1.2em'),
      order.length ? h('div', { class: 'podium' }, stand(order[1], 2), stand(order[0], 1), stand(order[2], 3)) : h('div', { class: 'panel', style: 'margin:2em' }, T('รอบนี้ไม่มีนักเรียนจริงเข้าร่วม จึงไม่มีอันดับ', 'white')),
      order.some((p) => p.missions) ? h('div', { class: 'stars' }, T('ยอดนักทำภารกิจ', 'fire'), ...[...order].filter((p) => p.missions).sort((a, b) => b.missions - a.missions).slice(0, 4).map((p) => h('div', { class: 'star' }, h('span', {}, p.name), h('em', {}, p.missions + ' ครั้ง')))) : null,
      h('div', { class: 'cols' }, order.length > 3 ? h('div', { class: 'panel others' }, ...order.slice(3).map((p, i) => h('div', {}, h('b', {}, i + 4 + '.'), ' ' + p.name, h('span', {}, p.score)))) : null,
        bad.length ? h('div', { class: 'panel missed' }, T('ข้อที่ห้องตอบผิดบ่อย', 'fire'), ...bad.map(([text, n]) => h('div', {}, `✗${n} · ${text}`))) : null),
      h('div', { class: 'row' }, btn('หน้าแรก', home), btn('เล่นอีกรอบ', toLobby, 'big')));
    st.win = win; fx('safe', { g: 1 }); sendMe();
  }

  // ---------- ฉากหลังหน้าจอครู ----------
  function drawBg(now) {
    const sc = scene; if (sc === 'boss' || sc === 'cine') return;
    const o = {};
    if (sc === 'lobby') o.shake = Math.min(1, players.size / 30);
    if (sc === 'gather') { o.eyes = Math.max(0, st.threat || 0) * 0.9; o.quake = st.atk ? 1.2 : 0; o.shake = 0.2 + 0.6 * st.el / cfg.gather; o.rage = st.mark >= 2 ? 0.4 : 0; if (st.full !== undefined) { o.shake = 1; o.rage = 1; o.quake = 3; } }
    if (sc === 'punish' && st.pun) { o.rage = 0.5; o.shake = 1; o.quake = st.pun.t < 2 ? 2.5 : 0; }
    if (sc === 'gate') { o.open = Math.min(1, st.gate / 2.6); o.rage = 1; o.shake = 1; o.quake = 1 + st.gate; o.eyes = Math.min(1, st.gate / 1.5); }
    if (sc === 'results') { o.shake = st.win ? 0 : 0.5; o.rage = st.win ? 0 : 0.7; o.eyes = st.win ? 0 : 1; }
    bq.setTransform(2, 0, 0, 2, 0, 0); bq.imageSmoothingEnabled = false;
    const info = Gate.draw(bq, now / 1000, o);
    if (info.bolt >= 0 && info.bolt !== gate.bolt && (sc === 'home' || sc === 'settings')) { gate.bolt = info.bolt; fx('thunder', { g: 0.25 }); }
    if (info.beat !== gate.beat && info.hit > 0.05 && sc !== 'results' && sc !== 'settings') { gate.beat = info.beat; fx('land', { g: 0.1 + (o.shake || 0) * 0.2, rate: 0.6 }); }
    if (sc === 'results' && st.win) { bq.fillStyle = 'rgba(22,8,44,0.55)'; bq.fillRect(0, 0, 640, 360); Gate.glow(bq, 320, 120, 300, '#ffc040', 0.3); for (let i = 0; i < 90; i++) { const k = (now / 1000 * (0.12 + (i % 7) * 0.02) + i * 0.137) % 1; bq.fillStyle = ['#ffd65a', '#ff5a26', '#43d4ff', '#fff0b8', '#c070ff'][i % 5]; bq.fillRect((i * 73 + Math.sin(now / 500 + i) * 12) % 640, k * 380 - 10, 3, 2 + (i % 3)); } }
    if (sc === 'gather') Rite.draw(bq, now / 1000, st.bar, SHEETS, CLASSES, st);
    if (sc === 'punish' && st.pun) Rite.swallow(bq, now / 1000, st.pun.t, st.pun.lose, SHEETS);
    if (gate.strike) { const s = gate.strike; s.t += 0.033; if (s.t > 0.45) gate.strike = null; else { bq.globalAlpha = 1 - s.t * 2; Gate.bolt(bq, s.x + 40, -10, s.x, 318, s.seed, 2.2); bq.globalAlpha = 1; Gate.glow(bq, s.x, 318, 90, '#b890ff', 1 - s.t * 2); } }
    if (gate.spark > 0) { gate.spark -= 0.08; Gate.glow(bq, 320, 210, 130, '#5affc0', gate.spark * 0.4); }
    if (gate.flash > 0) { gate.flash -= 0.03; bq.fillStyle = `rgba(255,230,170,${Math.max(0, gate.flash)})`; bq.fillRect(0, 0, 640, 360); }
    if (sc === 'lobby') lobbyMages(now / 1000);
    if (sc === 'gate' && st.gate > 2.2) { bq.fillStyle = `rgba(255,240,220,${Math.min(1, (st.gate - 2.2) / 0.8)})`; bq.fillRect(0, 0, 640, 360); }
  }
  let SHEETS = null; mageImages().then((s) => { SHEETS = s; });
  function lobbyMages(now) {   // นักเรียนที่เข้าห้องแล้วมายืนรอหน้าประตู
    if (!SHEETS) return; const list = [...players.values()]; list.slice(0, 40).forEach((p, i) => { const row = Math.floor(i / 10), col = i % 10, x = 320 + (col % 2 ? 1 : -1) * (Math.ceil(col / 2) * 46 - (col % 2 ? 23 : 0) + 10) + (row % 2) * 12, y = 200 + row * 13, k = 0.34 + row * 0.015;   // ชื่ออยู่ที่ป้ายด้านล่าง ไม่เขียนซ้ำใต้ตัว
      Gate.glow(bq, x, y - 4, 22, CLASSES[p.cls].col, 0.55); bq.drawImage(SHEETS[p.cls], 0, 140, 108, 140, x - 54 * k, y - 134 * k + Math.sin(now * 2.4 + i) * 0.8, 108 * k, 140 * k); });
  }

  // ---------- จังหวะหลัก ----------
  let last = performance.now();
  function tick(dt) {
    t += dt; newsTick(); heroTick(); if (paused) return;
    for (const p of players.values()) { const m = mages[p.mi]; if (m && m.ctrl && performance.now() - (p.joyAt || 0) > 700) m.ctrl.x = m.ctrl.y = 0; }
    if (scene === 'gather') gatherTick(dt);
    else if (scene === 'punish') punishTick(dt);
    else if (scene === 'gate') { st.gate += dt; if (st.gate > 3.2) startCineNow(); }
    else if (scene === 'cine') { if (S.cine >= CINE) startBoss(); }
    else if (scene === 'boss') bossTick(dt);
  }
  setInterval(() => { const now = performance.now(), dt = Math.min(0.25, (now - last) / 1000); last = now; tick(dt); if (now - lastSend > (scene === 'boss' && !st.asking ? 90 : 400)) { lastSend = now; broadcast(); } if (now - lastMe > 2000) { lastMe = now; sendMe(); } }, 50);
  let lastBg = 0; const bgLoop = (now) => { requestAnimationFrame(bgLoop); if (now - lastBg > 32) { lastBg = now; drawBg(now); } }; requestAnimationFrame(bgLoop);
  addEventListener('keydown', (e) => { if (e.key === ' ' && scene === 'cine') S.cine = CINE; });

  Gate.warm(); if (!cfg.music && SND.on) SND.toggle();
  Net.open(room, 'host', onMsg).then((n) => { net = n; if (n.room && n.room !== room) { room = n.room; store('hostroom', room); } if (scene === 'lobby') toLobby(); });
  home(); $f('load') && $f('load').remove();
  // กันเผลอรีเฟรชหรือปิดจอครูกลางเกม
  addEventListener('beforeunload', (e) => { if (['gather', 'punish', 'gate', 'cine', 'boss'].includes(scene)) { e.preventDefault(); e.returnValue = ''; } });
  // สำหรับทดสอบ: เดินเวลาเองโดยไม่พึ่งเฟรมของจอ
  function step(sec) { pauseGame(); const m0 = mute; for (let i = 0; i < sec * 10; i++) { tick(0.1); if ((scene === 'boss' || scene === 'cine') && !paused) { mute = true; for (let k = 0; k < 6; k++) update(1 / 60); mute = m0; } } if (scene === 'boss' || scene === 'cine') { guard(render); } drawBg(performance.now()); broadcast(); return { scene, b: st.b, mode: S.mode, boss: S.boss, phase: S.phase, round: st.round, alive: mages.filter((x) => x.hp > 0).length, n: mages.length, bar: Math.round(st.bar || 0), err: window.ERR || [] }; }
  return { step, cfg, players, home, settings, toLobby, onMsg, get st() { return st; }, get scene() { return scene; }, get drive() { return drive; } };
})();
window.FT = FT;
