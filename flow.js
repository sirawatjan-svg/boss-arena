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
    if (drive && drive.kind === 'gather') { st.bar = Math.min(100, st.bar + st.per * 4); Rite.add(m); fx('boom', { g: 0.5, rate: 1.5 }); }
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
    for (const m of mages) if (!m.human && !(drive.kind === 'gather' && players.size) && canAsk(m) && drive.el >= m.next) { m.next = drive.el + 9 + Math.random() * 8; answered(m, Math.random() < m.skill, null); }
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
    if (d.t === 'joy') { const m = mages[p.mi]; if (m && m.ctrl) { const lock = scene !== 'boss' && scene !== 'lobby'; m.ctrl.x = lock ? 0 : Math.max(-1, Math.min(1, +d.x || 0)); m.ctrl.y = lock ? 0 : Math.max(-1, Math.min(1, +d.y || 0)); p.joyAt = performance.now(); if (scene === 'boss' && isFinite(d.px) && isFinite(d.py)) m.remote = { x: +d.px, y: +d.py, at: p.joyAt }; } return; }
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
        if (drive.kind !== 'counter' || m.hp > 0) drive.got++;
    if (drive.kind === 'fallen' && m.hp <= 0) { m.hp = 1; m.inv = 3; }
    if (p) { drive.names.unshift(p.name); drive.names.length = Math.min(6, drive.names.length); }
    if (drive.el - drive.sfx > 0.25) { drive.sfx = drive.el; fx('safe', { g: 0.12, rate: 1.4 }); }
  }

  function broadcast() {
    if (!net) return; const msg = { t: 's', drop: true, sc: scene, paused, n: players.size };
    msg.drive = drive ? { kind: drive.kind, bar: Math.floor(barPct()), over: drive.over, atk: null } : null;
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
    PX(lob.start.firstChild, list.length || cfg.total ? 'เริ่มศึก!' : 'รอนักเรียน...', 'white'); lob.start.disabled = !list.length && !cfg.total;
  }
  function toLobby() {
    stopGame(); buildPool(); music('lobby'); wrong = {}; for (const p of players.values()) Object.assign(p, { score: 0, correct: 0, asked: 0, deck: null, pq: null, mi: -1, streak: 0, shield: 0, missions: 0, mini: null, miniDue: false });
    const url = joinURL(), full = url + '?room=' + room, local = net && net.local, noLan = !local && net && net.info && (!net.info.ips || !net.info.ips.length) && /^(localhost|127\.)/.test(location.hostname);
    lob = { num: h('div', { style: 'font-size:1.25em' }), start: btn('เริ่มศึก!', startGather, 'big') };
    show('lobby',
      h('div', { class: 'lobtop rise' },
        h('div', { class: 'panel joinbox' }, h('div', {}, T('เข้าร่วมด้วยมือถือ', 'violet', 'font-size:1.2em'), h('div', { class: 'url' }, url.replace(/^https?:\/\//, '')), T('รหัสห้อง', 'white', 'font-size:1em;margin-top:.3em'), T(room, 'gold', 'font-size:3.4em'), lob.num), h('div', { class: 'qrwrap', onclick: () => qrZoom(full, url) }, qrCanvas(full), h('button', { class: 'btn qrbtn' }, T('ขยาย QR เต็มจอ', 'gold', 'font-size:1em')))),
        ),
      (!net || local || noLan) && h('div', { class: 'warnbox' }, !net ? 'กำลังเชื่อมต่อห้องออนไลน์...' : net.failed ? 'ต่ออินเทอร์เน็ตไม่สำเร็จ มือถือจริงยังเข้าไม่ได้ ตรวจเน็ตแล้วกดรีเฟรชหน้านี้' : local ? 'โหมดเครื่องเดียว: มือถือจริงเข้าไม่ได้' : 'เซิร์ฟเวอร์เปิดเฉพาะเครื่องนี้ มือถือจริงยังเข้าไม่ได้'),
      h('div', { class: 'grow' }),
      h('div', { class: 'row rise' }, btn('ตั้งค่า', settings), lob.start,
        btn('จอมือถือทดลอง', () => window.open('play.html?room=' + room, '_blank', 'width=390,height=780'))));
    lobbyList(); sendMe();
  }

  // ---------- ช่วงที่ 1: รวมพลังเปิดผนึก ----------
  // รวมพลัง 3 หลอด หลอดละหนึ่งช่วงเวลา: เต็มก่อนหมดเวลา = ไปหลอดต่อไปทันที · ไม่เต็ม = หลุมดำกลืนทันที
  const SEG = 3, segTime = () => cfg.gather / SEG, target = () => (st.seg + 1) * 100 / SEG;
  const crew = () => Math.max(1, players.size || mages.length);   // นับเฉพาะนักเรียนจริง (ไม่มีใครเข้าห้อง = ให้ตัวคอมสาธิต)
  function startGather() {
    lob = null; setRoster(); music('quiz');
    st = { bar: 0, el: 0, seg: 0, segEl: 0, per: (100 / SEG) / (crew() * 2.5 * segTime() / 60), warnMod: 0, swallows: 0, cracks: 0, beat: 0 };
    const bar = h('div', { class: 'power tri' }, h('div', { class: 'powfill' }), ...[1, 2].map((n) => h('div', { class: 'mark', style: `left:${n * 100 / SEG}%` })), h('div', { class: 'powtxt' }));
    st.bars = { fill: bar.firstChild, txt: bar.lastChild, time: h('div', { style: 'font-size:2em' }), next: h('div', { style: 'font-size:1em' }) };
    st.box = h('div', { class: 'panel qbox' }); st.walls = []; Rite.reset();
    show('gather', h('div', { class: 'gtop' }, T('รวมพลังผนึกประตู', 'gold', 'font-size:1.7em'), bar, h('div', { class: 'row tight' }, st.bars.time, st.bars.next)), h('div', { class: 'grow' }), st.box, ...st.walls);
    gatherAsk();
  }
  function gatherAsk() { drawDrive(st.box, 'หยิบมือถือ! ตอบคำถามของตัวเอง', 'ตอบถูกครบ 3 ข้อติดกัน ตัวละครจะใหญ่ขึ้นและยิงพลังเข้าผนึก · ได้โล่ผู้พิทักษ์', false); st.dui.stars = h('div', { class: 'stars' }); st.dui.wall = st.walls; st.box.append(st.dui.stars); startDrive('gather', cfg.gather, 100); }
  // คนที่ยืนหน้าประตู: นักเรียนจริง (ห้องทดลองรวมตัวคอมด้วย)
  function actorsNow() {
    st.actors = players.size ? mages.filter((m) => m.human) : mages;
    st.won = new Set([...players.values()].filter((p) => p.missions > 0).map((p) => mages[p.mi]));
    st.asleep = st.actors.filter((m) => !Rite.woke(m)).length; Rite.swallow.actors = st.actors;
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
    if (scene === 'gather') actorsNow();
    if (u.stars) { const top = [...players.values(), ...(testing() ? mages.filter((m) => !m.human) : [])].filter((a) => a.score > 0).sort((a, b) => b.score - a.score).slice(0, 3), k2 = top.map((a) => a.name + a.score + a.streak + a.missions).join(); if (u.skey !== k2) { u.skey = k2; u.stars.replaceChildren(...top.map((a, i) => h('div', { class: 'star s' + i }, h('b', {}, i + 1), h('span', {}, a.name), h('em', {}, a.score + (a.missions ? ' · ภารกิจ ' + a.missions : '') + (a.streak >= 2 ? ' · ติดกัน ' + a.streak : ''))))); } }
    const key = drive.names.join(); if (u.key !== key) { u.key = key; u.feed.replaceChildren(...drive.names.map((n) => h('span', { class: 'chip' }, '✓ ' + n))); }
  }
  // หลุมดำโตตามเวลาของหลอดปัจจุบัน ยิ่งหลอดขาดมากยิ่งโตเร็ว
  function pressure(dt) {
    const left = segTime() - st.segEl, seg = st.segEl / segTime(), got = Math.max(0, Math.min(1, (st.bar - st.seg * 100 / SEG) / (100 / SEG)));
    const grow = 0.06 + seg * (0.95 - 0.45 * got) + (left < 10 ? (10 - Math.max(0, left)) * 0.015 : 0);
    st.hole = (st.hole || 0) + (grow - (st.hole || 0)) * Math.min(1, dt * 2);
    st.danger = left < 20; st.count = left <= 10 && left > 0 ? Math.ceil(left) : 0;
    if (st.danger && (st.beat -= dt) <= 0) { st.beat = left < 5 ? 0.5 : 1; fx('land', { g: 0.35, rate: 0.55 }); }
  }
  function gatherHud() {
    const left = Math.max(0, segTime() - st.segEl);
    st.bars.fill.style.width = st.bar + '%'; PX(st.bars.txt, Math.floor(st.bar) + '%', 'white');
    PX(st.bars.time, `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`, left < 20 ? 'red' : 'gold');
    if (st.el < (st.noteUntil || 0)) return PX(st.bars.next, `หลอดที่ ${st.seg} เต็ม! ไปต่อหลอดที่ ${st.seg + 1}`, 'green');
    PX(st.bars.next, `หลอดที่ ${Math.min(SEG, st.seg + 1)}/${SEG} · เต็มไม่ทัน หลุมดำกลืน · โอกาสเหลือ ${3 - st.swallows}`, left < 20 ? 'fire' : 'white');
  }
  function gatherTick(dt) {
    if (st.full !== undefined) { st.full += dt; if (st.full > 3.5) startCineScene(); return; }
    st.el += dt; st.segEl += dt; driveTick(dt); st.bar = Math.min(st.bar, target()); pressure(dt); updateDrive(`ตอบถูกรวม ${drive.got} ครั้ง`);
    if (st.bar >= target() - 0.01) {   // หลอดเต็ม ไปหลอดต่อไปเลย ไม่ต้องรอหมดเวลา
      st.bar = target(); st.seg++; st.segEl = 0; st.count = 0; st.danger = false; gate.flash = 0.45; fx('safe', { g: 1 }); fx('boom', { g: 0.6, rate: 1.4 });
      if (st.seg >= SEG) { gatherHud(); st.full = 0; st.bonus = !st.swallows; endDrive(); fx('boom', { g: 0.9 }); gate.flash = 1; st.box.replaceChildren(T(st.bonus ? 'พลังเต็มผนึก!' : 'ผนึกสำเร็จ!', 'gold', 'font-size:3.4em', 'pop'), T(st.bonus ? 'ไม่โดนกลืนเลย! มังกรออกมาพร้อมบาดแผล' : 'พร้อมเผชิญหน้ามังกรแล้ว', 'green', 'font-size:1.3em')); return; }
      st.noteUntil = st.el + 2.5;
    }
    gatherHud();
    if (st.segEl >= segTime()) punish();
  }
  // ไม่ทัน = หลุมดำกลืน แล้วย้อนเวลากลับมาเริ่มหลอดเดิมใหม่ (พลังที่สะสมยังอยู่) · ครั้งที่สามแพ้
  function punish() {
    st.swallows++; st.cracks = st.swallows; st.count = 0; st.danger = false;
    const n = st.swallows - 1, lose = st.swallows >= 3 && !!cfg.hard; st.pun = { n, t: 0, lose, stage: 0 }; if (st.swallows >= 3 && !cfg.hard) st.warnMod = -1;
    endDrive();
    show('punish', h('div', { class: 'grow' }), h('div', { class: 'punish' }), h('div', { class: 'grow' }));
    fx('growl', { g: 1, rate: 0.55 }); fx('boom', { g: 0.9, rate: 0.45 });
  }
  function punishTick(dt) {
    const p = st.pun; p.t += dt;
    const box = document.querySelector('#fui .punish'), say = (title, col, sub) => box && box.replaceChildren(T(title, col, 'font-size:4.2em', 'pop'), T(sub, 'white', 'font-size:1.6em;margin-top:.5em'));
    if (p.stage === 0 && p.t > 1.6) { p.stage = 1; say(p.lose ? 'หลุมดำกลืนสนาม!' : 'หลุมดำกลืนทุกคน!', p.lose ? 'red' : 'violet', p.lose ? 'ถูกกลืนครบสามครั้ง ศึกนี้จบแล้ว' : 'ครั้งที่ ' + st.swallows + ' จาก 3'); fx('boom', { g: 1, rate: 0.6 }); fx('roar_big', { g: 0.8, rate: 0.8 }); }
    if (p.stage === 1 && !p.lose && p.t > 3.8) {   // อาจารย์จอมเวทมาย้อนเวลา
      p.stage = 2; const n = st.swallows, line = n === 1 ? 'ข้าจะให้โอกาสเจ้าอีกครั้ง' : n === 2 ? 'ครั้งนี้เป็นครั้งสุดท้ายแล้วนะ!' : 'ข้าช่วยได้เพียงเท่านี้ จงสู้ต่อไป';
      const sub = n === 1 ? 'เริ่มหลอดเดิมใหม่ · เหลืออีก 2 ครั้ง' : n === 2 ? 'ถ้าไม่ทันอีก จะไม่มีใครช่วยได้' : 'ประตูจะเปิด แต่เวลาหลบจะสั้นลง';
      box && box.classList.add('sageon'); box && box.replaceChildren(h('div', { class: 'who' }, 'อาจารย์จอมเวท'), h('div', { class: 'line' }, line), h('div', { class: 'sub' }, sub)); fx('safe', { g: 1 }); fx('ui', { g: 1, rate: 0.5 }); gate.flash = 0.5;
    }
    if (!p.lose && p.t > 3.8 && p.t < 7.2 && (p.tick = (p.tick || 0) - dt) <= 0) { const k = (p.t - 3.8) / 3.4; p.tick = 0.26 - 0.18 * Math.sin(k * Math.PI); fx('ui', { g: 0.55, rate: 1.6 - k }); }   // เสียงติ๊กย้อนเข็ม
    if (!p.lose && !p.met && p.t >= 7.2) { p.met = true; fx('safe', { g: 1 }); fx('boom', { g: 0.5, rate: 1.3 }); }
    Rite.swallow.segTime = Math.round(segTime());
    if (p.t < (p.lose ? 5 : 11)) return;

    if (p.lose) return results(false, 'gate');
    st.segEl = 0; st.hole = 0;
    const left = st; show('gather', h('div', { class: 'gtop' }, T('รวมพลังผนึกประตู', 'gold', 'font-size:1.7em'), left.bars.fill.parentNode, h('div', { class: 'row tight' }, left.bars.time, left.bars.next)), h('div', { class: 'grow' }), left.box, ...left.walls); st.pun = null; gatherAsk(); gatherHud();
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
  function startBoss() { st = { ...st, b: 'wait', salvo: null, wait: 14, prep: 14, round: 0, time: 0, asking: false }; show('boss'); st.panel = h('div', { class: 'panel qbox boss' }); st.info = h('div', { class: 'binfo' }); st.count = h('div', { class: 'bcount' }); st.sec = h('div'); st.prepBox = h('div', { class: 'prep panel' }, T('เตรียมตัว!', 'gold', 'font-size:2.6em'), T('ลองขยับจอย แล้วหาชื่อตัวเองบนจอใหญ่', 'white', 'font-size:1.3em'), h('div', { class: 'preprow' }, h('div', { class: 'tip ok' }, T('วงเขียว = เข้าไปยืน', 'green')), h('div', { class: 'tip no' }, T('วงแดง = หนีออกมา', 'red')), h('div', { class: 'tip star' }, T('ตอบถูก 3 ข้อติด = ได้โล่', 'gold'))), st.sec); hud.replaceChildren(st.info, st.count, st.panel, st.prepBox); st.panel.hidden = true; }
  const alive = () => mages.filter((m) => m.hp > 0).length;
  function ask(kind, time, need, title, sub) { st.asking = true; st.panel.hidden = false; drawDrive(st.panel, title, sub, true); startDrive(kind, time, need); music(null); }
  const askCounter = () => { const need = Math.max(1, Math.ceil(cfg.pass * alive() * 1.5)); ask('counter', cfg.qTime + 10, need, 'สวนกลับ! ตอบบนมือถือของตัวเอง', 'หลอดเต็มก่อนหมดเวลา = ปล่อยท่าสวน'); };
  function closeAsk() { endDrive(); st.asking = false; st.panel.hidden = true; }
  function bossTick(dt) {
    st.time += dt;
    PX(st.info, `รอบ ${Math.max(1, st.round)}` + (st.salvo && st.salvo.n > 1 ? ` · ท่า ${Math.max(1, st.salvo.i)}/${st.salvo.n}` : ''), 'gold'); PX(st.count, `ยืนอยู่ ${alive()}/${mages.length}`, alive() * 2 < mages.length ? 'red' : 'green');
    if (finale()) { if (st.b !== 'finale') { st.b = 'finale'; closeAsk(); } else if (S.mt > (S.mode === 'win' ? WT.end : LT.end) + 1.5) results(S.mode === 'win'); return; }
    if (st.b === 'wait') {
      if (st.prep > 0) { st.prep -= dt; if (st.prep <= 0) { st.prepBox.remove(); fx('tick_last', { g: 0.5 }); } else PX(st.sec, 'มังกรจะโจมตีใน ' + Math.ceil(st.prep), 'fire'); }
      st.wait -= dt; if (st.wait > 0 || (S.mode !== 'idle' && S.mode !== 'after')) return;
      if (st.round >= cfg.rounds * 3 + 6) return startFinale('lose');
      if (st.time > 720 && S.phase < 3) { S.msg = 'มังกรหมดความอดทน!'; st.wait = 2; return startPhase(3); }
      const sv = st.salvo || (st.salvo = { n: S.phase, i: 0 }); if (!sv.i) st.round++;   // เฟส 1/2/3 ปล่อย 1/2/3 ท่าติดกันแล้วจึงให้สวน
      window.WARN_MOD = cfg.easy + st.warnMod * (S.phase === 1 ? 1 : 0) + iceBonus(); closeAsk(); mages.forEach((m) => { m.hpBefore = m.hp; }); cast(); if (S.mode === 'warn') { sv.i++; st.b = 'dodge'; st.botShield = testing() ? 2.5 : 0; } else { if (!sv.i) { st.round--; st.salvo = null; } st.wait = 0.5; }
      return;
    }
    if (st.b === 'dodge') {
      if (st.botShield > 0) { st.botShield -= dt; if (st.botShield <= 0) { const bots = mages.filter((m) => !m.human && m.hp > 0); if (bots.length) shield(bots[Math.random() * bots.length | 0]); } }
      if (S.mode !== 'after') return; for (const p of players.values()) { const m = mages[p.mi]; if (m && m.hp > 0 && m.hp >= m.hpBefore) p.score += 40; } sendMe();
      const left = st.salvo ? st.salvo.n - st.salvo.i : 0;
      if (left > 0 && alive() * 2 >= mages.length) { st.b = 'wait'; st.wait = 1.8; S.msg = `ยังไม่จบ! อีก ${left} ท่า`; fx('growl', { g: 0.8 }); return; }
      st.salvo = null;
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
    if (sc === 'lobby') { o.lift = true; o.shake = Math.min(1, players.size / 30); }
    if (sc === 'gather') { o.lift = true; o.shake = 0.2 + 0.6 * (st.segEl || 0) / segTime(); o.rage = st.seg >= 2 || st.danger ? 0.4 : 0; if (st.full !== undefined) { o.shake = 1; o.rage = 1; o.quake = 3; } }
    if (sc === 'punish' && st.pun) { o.lift = true; o.rage = 0.5; o.shake = 1; o.quake = st.pun.t < 2 ? 2.5 : 0; }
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
  // นักเรียนในห้องยืนบนลาน ชื่ออยู่บนหัว สายเวทอยู่ใต้เท้า (กดที่ตัวเพื่อเอาออกจากห้อง)
  let lobbyAt = [];
  function lobbyMages(now) {
    const list = [...players.values()].slice(0, 48); lobbyAt = []; if (!SHEETS || !list.length) return;
    const n = list.length, rows = n <= 8 ? 1 : n <= 20 ? 2 : n <= 33 ? 3 : 4, cols = Math.ceil(n / rows), vis = Math.min(640, 360 * innerWidth / Math.max(1, innerHeight)), gap = Math.min(80, (vis - 20) / cols), step = rows > 3 ? 38 : 46;
    const s = rows === 1 ? 0.42 : rows === 2 ? 0.34 : rows === 3 ? 0.27 : 0.23, size = rows < 3 ? 10 : gap < 50 ? 7 : 8;
    bq.save(); bq.textAlign = 'center'; bq.textBaseline = 'middle'; bq.lineJoin = 'round';
    list.forEach((p, i) => {
      const row = Math.floor(i / cols), inRow = row === rows - 1 ? n - row * cols : cols, x = 320 + (i - row * cols - (inRow - 1) / 2) * gap + (rows > 1 ? (row % 2 ? gap * 0.14 : -gap * 0.14) : 0), y = (rows === 1 ? 286 : 308) - (rows - 1 - row) * step, c = CLASSES[p.cls];
      Gate.glow(bq, x, y - 6, 20, c.col, 0.6);
      // หันหน้าออกจอเป็นหลัก นาน ๆ หมุนตัวโชว์ข้างและหลังทีหนึ่ง (แต่ละคนไม่พร้อมกัน)
      const turn = (now + i * 1.7) % 9, row2 = turn < 7 ? 0 : turn < 7.4 || turn > 8.6 ? 2 : 1, flip = turn > 8.6;
      bq.save(); bq.translate(x, 0); if (flip) bq.scale(-1, 1); bq.drawImage(SHEETS[p.cls], 0, row2 * 140, 108, 140, -54 * s, y - 132 * s + Math.sin(now * 2.4 + i) * 0.8, 108 * s, 140 * s); bq.restore();
      lobbyAt.push({ p, x, y: y - 60 * s, rx: Math.min(gap / 2, 30), ry: 66 * s });
      // ป้ายบนหัว 2 บรรทัด: ชื่อ + สายเวท
      const small = size - 1.5, th = size + small + 4, ty = y - 118 * s - th - 1, fit = (str, px) => { bq.font = '800 ' + px + 'px "Leelawadee UI", Tahoma, sans-serif'; let t2 = str; while (t2.length > 3 && bq.measureText(t2).width > gap - 6) t2 = t2.slice(0, -2) + '…'; return [t2, bq.measureText(t2).width]; };
      const [nm, w1] = fit(p.name, size), [el, w2] = fit(c.el, small), w = Math.max(w1, w2) + 8;
      bq.fillStyle = 'rgba(10,4,24,.88)'; bq.fillRect(x - w / 2, ty, w, th); bq.fillStyle = c.col; bq.fillRect(x - w / 2, ty + th - 1.5, w, 1.5);
      bq.fillStyle = c.col; bq.fillText(el, x, ty + size + small / 2 + 2); bq.font = '800 ' + size + 'px "Leelawadee UI", Tahoma, sans-serif'; bq.fillStyle = '#fff'; bq.fillText(nm, x, ty + size / 2 + 2);
    });
    bq.restore();
  }
  addEventListener('click', (e) => {
    if (scene !== 'lobby' || e.target.closest('button, .panel, #qrbig')) return;
    const k = Math.max(innerWidth / 640, innerHeight / 360), x = (e.clientX - (innerWidth - 640 * k) / 2) / k, y = (e.clientY - (innerHeight - 360 * k) / 2) / k;
    const hit = lobbyAt.find((o) => Math.abs(o.x - x) < o.rx && Math.abs(o.y - y) < o.ry); if (!hit || !confirm('เอา "' + hit.p.name + '" ออกจากห้อง?')) return;
    players.delete(hit.p.id); net.send(hit.p.id, { t: 'kick' }); lobbyList();
  });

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
