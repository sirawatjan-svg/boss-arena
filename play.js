'use strict';
// มือถือนักเรียน: เข้าห้อง → เลือกอาชีพ → ตอบคำถาม → เดินหลบ → ดูอันดับ
(() => {
  const app = document.getElementById('app'), bg = document.getElementById('bg'), bq = bg.getContext('2d'), cv = document.getElementById('cv'), g = cv.getContext('2d', { alpha: false });
  const SHIELD = { x: 312, y: 560, r: 40 };
  const PW = 360, PH = 640, ZOOM = 1.08, VIEW = { y: 96, h: 272 }, STICK = { x: 180, y: 508, r: 80 };
  const fit = () => { const k = Math.min(innerWidth / PW, innerHeight / PH); cv.style.width = PW * k + 'px'; cv.style.height = PH * k + 'px'; };
  addEventListener('resize', fit); fit();
  const store = (k, v) => { try { if (v === undefined) return sessionStorage.getItem('boss.' + k) || localStorage.getItem('boss.' + k); sessionStorage.setItem('boss.' + k, v); if (k !== 'id') localStorage.setItem('boss.' + k, v); } catch { return null; } };
  let id = store('id'); if (!id) { id = 'u' + Math.random().toString(36).slice(2, 10); store('id', id); }
  const url = new URLSearchParams(location.search);
  let name = store('name') || '', cls = +(store('cls') || 0), room = url.get('room') || store('room') || '', joined = false, net = null, S = null, me = null, got = 0, meAt = 0, view = '', picked = null, pickedQ = 0, hp = 2, hurtT = 0, t = 0, cam = null, warned = '', kicked = false, noRoom = false, offline = false;
  const joy = { x: 0, y: 0, id: null }, keys = {}, pos = [], art = { mage: [] };
  const vib = (p) => navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive) && navigator.vibrate(p);
  const send = (msg) => net && net.send('host', msg);
  const hello = () => { if (joined && !kicked) send({ t: 'hello', name, cls }); };

  const mark = (v) => { try { v ? sessionStorage.setItem('boss.joined', v) : sessionStorage.removeItem('boss.joined'); } catch {} };
  async function join() {
    mark(room); if (net) net.close(); S = null; me = null; got = 0;
    noRoom = offline = false; net = await Net.open(room, id, onMsg, (up, exists) => { const n = exists === false; if (n !== noRoom) { noRoom = n; if (!n) hello(); render(true); } }); offline = !!net.failed; joined = true; kicked = false; store('name', name); store('room', room); store('cls', String(cls)); setTimeout(hello, 250); setTimeout(hello, 1200); render(true);
    try { await navigator.wakeLock.request('screen'); } catch {}
  }
  function onMsg(from, d) {
    if (from !== 'host') return;
    if (d.t === 'kick') { mark(''); kicked = true; joined = false; render(true); return; }
    if (d.t === 'me') { me = d; meAt = performance.now(); return; }
    if (d.t !== 's') return; S = d; got = performance.now();
    if (d.g && me && d.m && d.m[me.mi]) { const h2 = d.m[me.mi][3]; if (h2 < hp) { hurtT = 0.7; vib(200); } hp = h2; }
  }
  setInterval(hello, 2000);
  setInterval(() => { const q = me && me.q; if (joined && q && picked !== null && pickedQ === q.id && q.pick === null && performance.now() - meAt > 600) send({ t: 'ans', q: q.id, i: picked }); }, 1500);
  setInterval(() => { if (!joined) return; const [x, y] = stick(), moving = !!(x || y);
    if (moving) report(); else if (joy.was) { report(); setTimeout(report, 250); } else if (own && view === 'dodge' && performance.now() - sentAt > 500) report();   // ยืนนิ่งก็ย้ำตำแหน่งไว้
    joy.was = moving; }, 66);

  // ---------- หน้าจอแบบข้อความ ----------
  const btn = (label, fn, cls2 = '') => { const b = h('button', { class: 'btn ' + cls2, onclick: () => { vib(15); fn(); } }); b.append(T(label, 'white')); return b; };
  function joinScreen() {
    const rc = h('input', { inputmode: 'numeric', maxlength: 4, placeholder: 'รหัส 4 ตัว', value: room }), nm = h('input', { maxlength: 14, placeholder: 'ชื่อเล่นของเรา', value: name }), msg = h('div', { class: 'info', style: 'color:#ff9a9a' }, kicked ? 'ครูนำชื่อนี้ออกจากห้อง ลองใช้ชื่อจริง' : '');
    const go = () => { room = rc.value.replace(/\D/g, ''); name = nm.value.trim(); if (room.length !== 4) { msg.textContent = 'ใส่รหัสห้อง 4 ตัวจากจอใหญ่'; return; } if (!name) { msg.textContent = 'ใส่ชื่อเล่นก่อนนะ'; return; } join(); };
    return [h('div', { class: 'grow' }), T('ศึกราชันย์', 'gold', 'font-size:2.6em'), T('เวทมนต์', 'violet', 'font-size:3em'), h('div', { class: 'panel full field rise' }, T('รหัสห้อง', 'white'), rc, T('ชื่อของเรา', 'white'), nm, msg, btn('เข้าร่วมศึก', go, 'big')), h('div', { class: 'grow' })];
  }
  function lobbyScreen() {
    const c = CLASSES[cls];
    return [T('เลือกอาชีพของเรา', 'gold', 'font-size:1.6em'),
      h('div', { class: 'classes' }, ...CLASSES.map((k, i) => h('button', { class: 'card' + (i === cls ? ' sel' : ''), style: `--c:${k.col}`, onclick: () => { if (cls === i) return; cls = i; store('cls', String(i)); vib(20); hello(); render(true); } }, h('div', { class: 'pic' }, mageCard(i, i === cls)), T(k.el, i === cls ? 'gold' : 'white', 'font-size:1.05em')))),
      h('div', { class: 'panel info', style: `--c:${c.col}` }, T(c.n, 'gold', 'font-size:1.35em'), T(c.role, 'violet'), h('div', {}, c.desc), ...c.stat.map((v, i) => h('div', { class: 'stat' }, h('span', {}, STATN[i]), h('div', {}, ...[1, 2, 3, 4, 5].map((n) => h('i', { class: n <= v ? 'on' : '' }))))), h('div', { style: 'color:#ffd97a;margin-top:.3em' }, c.skill)),
      T(`${name} เข้าห้องแล้ว รอครูเริ่ม`, 'green', 'font-size:1em'), h('div', { style: 'font-weight:700;font-size:.85em;text-align:center;opacity:.8' }, 'เปลี่ยนอาชีพได้จนกว่าเกมจะเริ่ม')];
  }
  const hero = (big) => h('div', { class: 'hero' }, mageCard(me ? me.cls : cls, big));
  // แตะแล้วติดทันที: นิ้วขยับได้เล็กน้อยก็ยังนับ (click ของเบราว์เซอร์ทิ้งการแตะที่นิ้วไถลนิดเดียว)
  function tap(el, fn) {
    let at = null;
    el.addEventListener('pointerdown', (e) => { at = [e.clientX, e.clientY]; el.classList.add('down'); });
    el.addEventListener('pointerup', (e) => { el.classList.remove('down'); if (at && Math.hypot(e.clientX - at[0], e.clientY - at[1]) < 32) fn(); at = null; });
    el.addEventListener('pointercancel', () => { el.classList.remove('down'); at = null; });
    el.addEventListener('click', (e) => { if (e.detail === 0) fn(); });   // คีย์บอร์ด
    return el;
  }
  function questionScreen(q) {
    const mine = q.pick !== null ? q.pick : pickedQ === q.id ? picked : null, shown = q.ans >= 0, ok = shown && mine === q.ans, kind = S.drive.kind;
    return [T(shown ? (ok ? 'ถูกต้อง!' : mine < 0 ? 'หมดเวลา' : 'ยังไม่ถูก') : kind === 'counter' && hp <= 0 ? 'ล้มแล้ว ตอบเก็บคะแนน รอธาตุแสง' : kind === 'gather' ? 'ตอบเพื่อเติมพลัง' : 'ตอบเพื่อสวนกลับ', shown ? (ok ? 'green' : 'red') : 'gold', 'font-size:1.5em', shown ? 'pop' : ''),
      kind === 'gather' && me ? h('div', { class: 'info', style: 'color:#ffe070;font-weight:800' }, shown && ok && me.streak && me.streak % 3 === 0 ? 'ครบ 3 ข้อ! ปล่อยพลังแล้ว ดูบนจอ' : `ตอบถูกติดกันอีก ${3 - (me.streak || 0) % 3} ข้อ จะปล่อยพลัง ` + '●'.repeat((me.streak || 0) % 3) + '○'.repeat(3 - (me.streak || 0) % 3)) : null,
      shown && ok ? T(`+${q.gain} คะแนน`, 'fire', 'font-size:1.3em', 'pop') : null,
      h('div', { class: 'qtext' }, q.text),
      h('div', { class: 'choices' }, ...q.c.map((c, i) => tap(h('button', { class: 'choice c' + i + (shown ? (i === q.ans ? ' right' : ' dim') : mine !== null ? (i === mine ? ' picked' : ' dim') : ''), }, h('b', {}, h('i', {}, 'กขคง'[i])), h('span', {}, c)), () => { if (shown || picked !== null && pickedQ === q.id || q.pick !== null || S.paused) return; picked = i; pickedQ = q.id; vib(25); send({ t: 'ans', q: q.id, i }); render(true); }))),
      S.paused ? T('ครูหยุดเกมชั่วคราว', 'white') : shown ? h('div', { class: 'info', style: 'color:#ffe9b0' }, (q.explain ? q.explain + ' · ' : '') + 'ข้อต่อไปกำลังมา') : null,
      h('div', { class: 'grow' }), shown ? null : h('div', { class: 'timer' }, h('div', { id: 'tm' }))];
  }
  // ได้โล่ใหม่ = ฉลองบนมือถือตัวเอง ชื่อตัวใหญ่
  let lastShield = null;
  function cheer() {
    const n = me ? me.shield || 0 : null; if (n === null) { lastShield = null; return; }
    if (lastShield !== null && n > lastShield) { const el = h('div', { class: 'cheer' }, T('ภารกิจสำเร็จ!', 'white', 'font-size:1.6em'), T(me.name, 'gold', 'font-size:3em'), T('ได้โล่ผู้พิทักษ์ +1', 'green', 'font-size:1.3em')); document.body.append(el); vib([60, 40, 120]); setTimeout(() => el.remove(), 2200); }
    lastShield = n;
  }
  let mini = { id: 0, n: 0, x: 50, y: 50 };
  function miniScreen() {
    const M = me.mini; if (mini.id !== M.id) mini = { id: M.id, n: 0, x: 50, y: 50 };
    const done = () => mini.n >= M.need, count = T(done() ? 'สำเร็จ!' : `${mini.n}/${M.need}`, done() ? 'green' : 'gold', 'font-size:2.4em'), orb = h('button', { class: 'orb' }), place = () => { orb.style.left = mini.x + '%'; orb.style.top = mini.y + '%'; orb.style.setProperty('--c', CLASSES[mini.n % 4].col); };
    orb.addEventListener('pointerdown', (e) => { e.preventDefault(); if (done() || S.paused) return; mini.n++; vib(30); if (done()) { send({ t: 'mini', id: M.id }); orb.remove(); PX(count, 'สำเร็จ!', 'green'); return; } mini.x = 12 + Math.random() * 76; mini.y = 12 + Math.random() * 76; place(); PX(count, `${mini.n}/${M.need}`, 'gold'); });
    place();
    return [T('ภารกิจพิเศษ!', 'fire', 'font-size:2em', 'pop'), h('div', { class: 'info' }, 'แตะดวงธาตุให้ครบ ' + M.need + ' ดวง'), count, h('div', { class: 'pad' }, done() ? null : orb), h('div', { class: 'timer' }, h('div', { id: 'tm' }))];
  }
  function textScreen(title, sub, pal = 'gold', extra) { return [h('div', { class: 'grow' }), T(title, pal, 'font-size:2.3em', 'pop'), sub ? h('div', { class: 'info mid' }, sub) : null, hero(true), extra || null, me ? T(`คะแนน ${me.score}`, 'violet', 'font-size:1.2em') : null, h('div', { class: 'grow' })]; }
  function resultScreen() {
    const r = S.res || { top: [] }, top3 = me && me.rank <= 3;
    return [h('div', { class: 'grow' }), T(r.win ? 'ชนะแล้ว!' : 'พ่ายแพ้...', r.win ? 'gold' : 'red', 'font-size:2.8em', 'pop'), hero(!!r.win), me ? h('div', { class: 'panel full', style: 'text-align:center' }, T(`อันดับ ${me.rank} จาก ${me.of}`, top3 ? 'gold' : 'white', 'font-size:1.8em'), T(`${me.score} คะแนน`, 'violet', 'font-size:1.3em')) : null, T(top3 ? 'สุดยอด! ติดหนึ่งในสาม' : 'ดูอันดับบนจอใหญ่', 'green', 'font-size:1.15em'), h('div', { class: 'grow' })];
  }
  function which() {
    if (!joined) return 'join';
    if (!S || noRoom || performance.now() - got > (net && net.online ? 9000 : 5000)) return 'wait';
    if (S.sc === 'results') return 'results';
    if (S.drive && !S.drive.over && me && me.mini) return 'mini';
    if (S.drive) return S.drive.over ? 'over' : me && me.q ? 'q' : 'help';
    if (S.sc === 'boss' && S.g && !S.g.cine && !S.g.finale) return 'dodge';
    if (['home', 'settings', 'lobby'].includes(S.sc)) return 'lobby';
    return S.sc;
  }
  let key = '';
  function render(force) {
    const v = which(), q = me && me.q;
    cheer();
    const still = v === 'q' || v === 'mini' || v === 'join';   // หน้าที่มีปุ่มให้แตะ ห้ามวาดใหม่เพราะคะแนน/อันดับเปลี่ยน
    const k = [v, noRoom, offline, q && q.id, q && q.ans, pickedQ, still ? '' : me && me.score, still ? '' : me && me.rank, hp <= 0, S && S.paused, S && S.g && S.g.finale, v === 'lobby' ? cls : '', me && me.mini && me.mini.id].join('|');
    if (force || k !== key) {
      const same = v === view; key = k; view = v;
      const dodge = v === 'dodge'; cv.style.display = dodge ? 'block' : 'none'; app.style.display = dodge ? 'none' : 'flex'; if (!dodge) { joy.x = joy.y = 0; own = null; }
      if (!dodge) {
        const kids = v === 'join' ? joinScreen() : v === 'wait' ? [h('div', { class: 'grow' }), T(offline ? 'ต่อเน็ตไม่ได้' : noRoom ? 'ไม่พบห้องนี้' : 'กำลังเชื่อมต่อ...', offline || noRoom ? 'red' : 'white', 'font-size:1.8em'), h('div', { class: 'info' }, offline ? 'ตรวจอินเทอร์เน็ต แล้วรีเฟรชหน้านี้' : noRoom ? 'ตรวจรหัส ' + room + ' กับจอใหญ่อีกครั้ง' : 'รอสัญญาณจากจอใหญ่ ห้อง ' + room), btn('เปลี่ยนรหัสห้อง', () => { mark(''); joined = false; render(true); }), h('div', { class: 'grow' })]
          : v === 'lobby' ? lobbyScreen() : v === 'mini' ? miniScreen() : v === 'q' ? questionScreen(q) : v === 'results' ? resultScreen()
          : v === 'over' ? textScreen(S.drive.bar >= 100 ? 'พลังเต็มแล้ว!' : 'พลังยังไม่พอ', 'ดูบนจอ!', S.drive.bar >= 100 ? 'green' : 'red') : v === 'help' ? textScreen(S.drive.kind === 'fallen' ? 'เพื่อนกำลังตอบ' : 'เตรียมตอบ', S.drive.kind === 'fallen' ? 'ส่งใจให้เพื่อนที่ล้ม!' : 'คำถามกำลังมา', 'violet')
          : v === 'gather' ? textScreen('เตรียมรวมพลัง', 'ดูคำถามข้อต่อไป') : v === 'punish' ? textScreen('ดูบนจอ!', 'หลุมดำกลืน! มองจอใหญ่', 'violet') : v === 'gate' || v === 'cine' ? textScreen('ดูบนจอ!', 'ประตูเปิดแล้ว...', 'fire')
          : S && S.g && S.g.finale ? textScreen('ดูบนจอ!', 'ฉากตัดสินศึก', 'gold') : textScreen('ดูบนจอ!', 'มังกรกำลังเปลี่ยนร่าง', 'fire');
        const top = app.scrollTop; app.replaceChildren(...kids.filter(Boolean)); app.scrollTop = same ? top : 0;
        if (S && S.drive && (v === 'q' || v === 'help' || v === 'over' || v === 'mini')) app.prepend(h('div', { class: 'power' }, h('div', { id: 'pw' }), h('b', { id: 'pwt' })));
      }
    }
    if (S) { const pw = document.getElementById('pw'), tm = document.getElementById('tm'); if (pw && S.drive) { pw.style.width = S.drive.bar + '%'; document.getElementById('pwt').textContent = (S.drive.kind === 'gather' ? 'พลังผนึก ' : S.drive.kind === 'counter' ? 'พลังสวนกลับ ' : 'คนที่ยืนได้ ') + S.drive.bar + '%'; if (S.drive.atk) document.getElementById('pwt').textContent = 'เงาจู่โจม! ห้องต้องตอบถูกอีก ' + S.drive.atk[0] + ' ใน ' + S.drive.atk[1] + ' วิ'; pw.parentNode.classList.toggle('atk', !!S.drive.atk); } const c = view === 'mini' ? me && me.mini : q; if (tm && c) tm.style.width = Math.max(0, c.left - (S.paused ? 0 : (performance.now() - meAt) / 1000)) / c.time * 100 + '%'; }
  }
  setInterval(() => render(false), 100);
  // รีเฟรชหรือเผลอปิดแอปกลางเกม กลับเข้าห้องเดิมเองไม่ต้องกดใหม่
  try { if (name && room && sessionStorage.getItem('boss.joined') === room) join(); } catch {}

  // ---------- จอเดินหลบ ----------
  const TXT = {};
  function say(str, x, y, size = 18, pal = 'gold') { const k = str + pal; let c = TXT[k]; if (!c) { const ws = THSEG ? [...THSEG.segment(str)].map((s) => s.segment) : [str], parts = ws.map((w) => pxWord(w, pal)), w = parts.reduce((a, p, i) => a + p.width - (i ? 4 : 0), 0); c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = 30; const q = c.getContext('2d'); let px = 0; for (const p of parts) { q.drawImage(p, px, 0); px += p.width - 4; } TXT[k] = c; } const z = Math.min(size / 17, (PW - 12) / c.width); g.imageSmoothingEnabled = false; g.drawImage(c, x - c.width * z / 2, y - 15 * z, c.width * z, 30 * z); g.imageSmoothingEnabled = true; }
  const area = (x, y) => { const a = x < FLOOR.cx - FLOOR.rx / 4 ? 'ซ้าย' : x > FLOOR.cx + FLOOR.rx / 4 ? 'ขวา' : 'กลาง', b = y < FLOOR.cy - FLOOR.ry / 4 ? 'บน' : y > FLOOR.cy + FLOOR.ry / 4 ? 'ล่าง' : ''; return a === 'กลาง' && !b ? 'กลางสนาม' : a + b; };
  function heart(x, y, s) { g.beginPath(); g.moveTo(x, y + s * 0.9); g.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.7, y - s * 1.1, x, y - s * 0.35); g.bezierCurveTo(x + s * 0.7, y - s * 1.1, x + s * 1.4, y - s * 0.1, x, y + s * 0.9); g.fill(); }
  // ตำแหน่งของเราถือตามมือถือ: ขยับทันที หยุดทันที แล้วส่งตำแหน่งให้จอใหญ่เดินตาม (ไม่ดึงกลับ)
  let own = null, sentAt = 0;
  const stick = () => { let x = joy.x + (keys.d || keys.arrowright || 0) - (keys.a || keys.arrowleft || 0), y = joy.y + (keys.s || keys.arrowdown || 0) - (keys.w || keys.arrowup || 0); const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } return [Math.round(x * 100) / 100, Math.round(y * 100) / 100]; };
  const report = () => { const [x, y] = stick(); sentAt = performance.now(); send({ t: 'joy', x, y, px: own ? Math.round(own.x * 10) / 10 : undefined, py: own ? Math.round(own.y * 10) / 10 : undefined, drop: true }); return x || y; };
  function predict(dt, mm, my, ice, suck) {
    const G = S.g, walk = ['idle', 'warn', 'strike', 'after'].includes(G.mode) && mm[3] > 0 && !(suck > 0);
    if (!walk) { own = null; return; }   // ล้ม โดนดูด หรือฉากพิเศษ: ตามจอใหญ่
    if (!own || Math.hypot(own.x - mm[0], own.y - mm[1]) > 130) own = { x: mm[0], y: mm[1] };
    const [x, y] = stick(), sp = (mm[2] === 0 ? 102 : 88) * (ice ? 0.35 : 1);
    own.x += x * sp * dt; own.y += y * sp * 0.72 * dt; if (x || y) my.walk += dt * 9;
    if (G.sk === 'void' && G.mode === 'warn' && !mm[6]) { const dx = FLOOR.cx - own.x, dy = FLOOR.cy - own.y, d = Math.hypot(dx, dy) || 1, pull = 12 * Math.min(1, d / 30); own.x += dx / d * pull * dt; own.y += dy / d * pull * 0.72 * dt; }
    const u = (own.x - FLOOR.cx) / (FLOOR.rx * 0.9), v = (own.y - FLOOR.cy) / (FLOOR.ry * 0.88), r = Math.hypot(u, v); if (r > 1) { own.x = FLOOR.cx + u / r * FLOOR.rx * 0.9; own.y = FLOOR.cy + v / r * FLOOR.ry * 0.88; }
    for (const [a, b] of [[-0.95, 0.02], [0.95, 0.02], [-0.78, 0.54], [0.78, 0.54]]) { const px = FLOOR.cx + a * FLOOR.rx, py = FLOOR.cy + b * FLOOR.ry, dx = (own.x - px) / 24, dy = (own.y - py + 3) / 10, d = Math.hypot(dx, dy); if (d < 1 && d > 0.01) { own.x = px + dx / d * 24; own.y = py - 3 + dy / d * 10; } }
    for (const hx of [76, 564]) { const dx = (own.x - hx) / 52, dy = (own.y - 236) / 22, d = Math.hypot(dx, dy); if (d < 1 && d > 0.01) { own.x = hx + dx / d * 52; own.y = 236 + dy / d * 22; } }
    my.x = own.x; my.y = own.y;
  }
  function dodge(dt) {
    const G = S.g, M = S.m, mi = me ? me.mi : -1; if (!M || !M[mi]) return;
    g.setTransform(2, 0, 0, 2, 0, 0); g.fillStyle = '#040814'; g.fillRect(0, 0, PW, PH);
    while (pos.length < M.length) pos.push({ x: M[pos.length][0], y: M[pos.length][1], walk: 0 });
    M.forEach((m, i) => { const p = pos[i], k = Math.min(1, dt * 14); p.x += (m[0] - p.x) * k; p.y += (m[1] - p.y) * k; p.walk += dt * (m[5] ? 9 : 0); });
    const mm = M[mi], my = pos[mi], safe = !!mm[6] || !!mm[11], near = mm[7] ? [mm[7], mm[8]] : null, ice = !!mm[9], suck = mm[10] || 0;
    predict(dt, mm, my, ice, suck);
    const tx = my.x, ty = 264 + (my.y - 264) * 0.2; if (!cam) cam = { x: tx, y: ty }; cam.x += (tx - cam.x) * Math.min(1, dt * 8); cam.y += (ty - cam.y) * Math.min(1, dt * 8);
    const sx = (x) => 180 + (x - cam.x) * ZOOM, sy = (y) => VIEW.y + VIEW.h / 2 + (y - cam.y) * ZOOM;
    g.save(); g.beginPath(); g.rect(0, VIEW.y, PW, VIEW.h); g.clip(); g.translate(180, VIEW.y + VIEW.h / 2); if (suck > 0) { g.rotate(Math.sin(suck * 3) * suck * 1.4); g.scale(1 - suck * 0.35, 1 - suck * 0.35); } g.scale(ZOOM, ZOOM); g.translate(-cam.x, -cam.y);
    g.fillStyle = '#120822'; g.fillRect(cam.x - 200, cam.y - 200, 400, 400); g.drawImage(art.floor, 0, 0, 640, 360);
    for (const hz of G.hz || []) drawHazard(g, hz, t);
    for (const s of G.safes) { const z = art.zone; g.globalAlpha = 0.82 + 0.18 * Math.sin(t * 5); g.drawImage(z, s[0] - z.width / 4, s[1] - z.height / 4, z.width / 2, z.height / 2); } g.globalAlpha = 1;
    M.map((m, i) => i).sort((a, b) => pos[a].y - pos[b].y).forEach((i) => { const m = M[i], p = pos[i], set = art.mage[m[2]][m[4]] || art.mage[m[2]].down, img = set[m[5] ? 1 + (Math.floor(p.walk) % 6) : 0]; if (i === mi) { g.strokeStyle = '#ffffff'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(p.x, p.y, 17, 7, 0, 0, 7); g.stroke(); g.fillStyle = ELEM[m[2]].m + '40'; g.fill(); } g.globalAlpha = m[3] <= 0 ? 0.35 : i === mi ? 1 : 0.8; const z = m[11] ? 1.45 : 1; if (m[11]) { g.fillStyle = '#ffe06040'; g.strokeStyle = '#ffe27a'; g.lineWidth = 2; g.beginPath(); g.ellipse(p.x, p.y, 46, 28, 0, 0, 7); g.fill(); g.stroke(); } g.drawImage(img, p.x - 22.4 * z, p.y - 54 * z, 46.4 * z, 60.2 * z); g.globalAlpha = 1; });
    g.fillStyle = '#ffd65a'; const ay = my.y - 58 + Math.sin(t * 5) * 1.5; g.beginPath(); g.moveTo(my.x - 6, ay); g.lineTo(my.x + 6, ay); g.lineTo(my.x, ay + 7); g.fill();
    g.restore();
    const warn = G.mode === 'warn', strike = G.mode === 'strike', sk = SKILLS.find((k) => k.id === G.sk) || SKILLS[0], danger = (warn || (strike && G.sk !== 'bolt')) && !safe;
    if (G.sk === 'void' && (warn || strike)) { g.fillStyle = 'rgba(10,0,22,0.28)'; g.fillRect(0, VIEW.y, PW, VIEW.h); }
    if (suck > 0.02) { g.fillStyle = `rgba(90,20,160,${suck * 0.45})`; g.fillRect(0, VIEW.y, PW, VIEW.h); }
    if (ice) { g.fillStyle = 'rgba(90,190,255,0.3)'; g.fillRect(0, VIEW.y, PW, VIEW.h); }
    if (danger && near && hp > 0) { const a = Math.atan2(near[1] - my.y, near[0] - my.x), r = 62 + Math.sin(t * 9) * 6; g.save(); g.translate(sx(my.x) + Math.cos(a) * r, sy(my.y) - 24 + Math.sin(a) * r); g.rotate(a); g.beginPath(); g.moveTo(22, 0); g.lineTo(-10, -18); g.lineTo(-4, 0); g.lineTo(-10, 18); g.closePath(); g.fillStyle = '#4dffa0'; g.strokeStyle = '#04140c'; g.lineWidth = 4; g.stroke(); g.fill(); g.restore(); }
    g.strokeStyle = warn || strike ? (safe ? '#35d089' : '#ff4a5a') : '#ffd97a'; g.lineWidth = 4; g.strokeRect(2, VIEW.y, PW - 4, VIEW.h);
    if (G.counter >= 0) { const col = ELEM[mm[2]]; g.fillStyle = col.m; g.globalAlpha = 0.16 + 0.1 * Math.sin(t * 8); g.fillRect(0, VIEW.y, PW, VIEW.h); g.globalAlpha = 1; say(mm[3] > 0 ? 'ส่งพลัง' + col.n + '!' : 'รอแสงชุบชีวิต', 180, 30, 27); say('ดูบนจอ!', 180, 68, 19, 'white'); }
    else if (warn || strike) { say(safe ? sk.safeTip : sk.tip, 180, 30, 26, safe ? 'green' : 'red'); say(warn ? sk.verb + ' ' + G.left : sk.name, 180, 68, 20, warn ? 'white' : 'fire'); if (warned !== G.sk + G.mode) { warned = G.sk + G.mode; vib(warn ? [60, 60, 60] : 120); } }
    else if (G.mode === 'after') say(hp === 2 ? 'รอดแล้ว เก่งมาก!' : hp === 1 ? 'เหลือหัวใจดวงเดียว!' : 'ล้มแล้ว รอแสงชุบ', 180, 46, 25, hp === 2 ? 'green' : 'red');
    else if (G.prep) { warned = ''; say('ลองขยับจอยดู!', 180, 30, 26, 'gold'); say('หาตัวเองบนจอใหญ่', 180, 68, 19, 'white'); }
    else { warned = ''; say(hp > 0 ? 'เตรียมตัว! ดูบนจอ' : 'ล้มแล้ว รอแสงชุบ', 180, 46, 23, hp > 0 ? 'gold' : 'red'); }
    say('คุณอยู่: ' + area(mm[0], mm[1]), 112, 390, 17, 'white');
    for (let i = 0; i < 2; i++) { g.fillStyle = i < hp ? '#ff4668' : '#4a2440'; heart(292 + i * 36, 390, 13); }
    g.beginPath(); g.arc(STICK.x, STICK.y, STICK.r, 0, 7); g.fillStyle = '#ffffff14'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#ffd97a99'; g.stroke(); g.beginPath(); g.arc(STICK.x + joy.x * 46, STICK.y + joy.y * 46, 31, 0, 7); g.fillStyle = '#ffd97acc'; g.fill();
    say(me.name, mm[11] ? 150 : 180, 616, mm[11] ? 30 : 18, mm[11] ? 'gold' : 'violet');
    if ((warn || strike) && hp > 0 && (me.shield > 0 || mm[11])) { if (!mm[11]) say('กดโล่ = คุ้มกันจนจบท่านี้', 180, 414, 14, 'gold'); const on = me.shield > 0 && !mm[11]; g.beginPath(); g.arc(SHIELD.x, SHIELD.y, SHIELD.r + (on ? Math.sin(t * 8) * 2 : 0), 0, 7); g.fillStyle = mm[11] ? '#ffe060' : on ? '#e8761c' : '#3a2a4a'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#ffd97a'; g.stroke(); say(mm[11] ? 'กางอยู่' : 'โล่', SHIELD.x, SHIELD.y - 7, 17, 'white'); say('x' + (me.shield || 0), SHIELD.x, SHIELD.y + 17, 16, 'gold'); }
    if (S.paused) { g.fillStyle = 'rgba(4,8,20,0.7)'; g.fillRect(0, 0, PW, PH); say('ครูหยุดเกมชั่วคราว', 180, 300, 28, 'white'); }
    if (hurtT > 0) { g.fillStyle = `rgba(255,40,60,${hurtT * 0.6})`; g.fillRect(0, 0, PW, PH); }
  }
  const point = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * PW / r.width, (e.clientY - r.top) * PH / r.height]; };
  const drag = (e) => { const [px, py] = point(e); let x = (px - STICK.x) / 56, y = (py - STICK.y) / 56; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } joy.x = x; joy.y = y; };
  cv.addEventListener('pointerdown', (e) => { const [bx, by] = point(e); if (Math.hypot(bx - SHIELD.x, by - SHIELD.y) < SHIELD.r + 8) { if (me && me.shield > 0 && S && S.g && (S.g.mode === 'warn' || S.g.mode === 'strike')) { vib([40, 30, 60]); send({ t: 'shield' }); } return; } if (by < VIEW.y + VIEW.h) return; joy.id = e.pointerId; cv.setPointerCapture(e.pointerId); drag(e); });
  cv.addEventListener('pointermove', (e) => { if (e.pointerId === joy.id) drag(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => cv.addEventListener(n, (e) => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; } }));
  addEventListener('keydown', (e) => { keys[e.key.toLowerCase()] = 1; }); addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });

  // ---------- ภาพและจังหวะ ----------
  const load = async (n) => createImageBitmap(await (await fetch('img/' + n + '.webp')).blob());
  (async () => {
    art.floor = await load('floor'); art.zone = await load('zone');
    const sheets = await mageImages();
    await Promise.all(sheets.map(async (c, e) => { const s = {}; for (const [r, d] of ['down', 'up', 'side'].entries()) s[d] = await Promise.all(Array.from({ length: 7 }, (_, k) => createImageBitmap(c, k * 108, r * 140, 108, 140))); s.left = await Promise.all(s.side.map((x) => { const f = canvas(x.width, x.height), q = f.getContext('2d'); q.translate(x.width, 0); q.scale(-1, 1); q.drawImage(x, 0, 0); return createImageBitmap(f); })); art.mage[e] = s; }));
    let last = performance.now(), lastBg = 0;
    const frame = (dt) => { t += dt; hurtT = Math.max(0, hurtT - dt); if (view === 'dodge' && S && S.g) dodge(dt); };
    const loop = (now) => { requestAnimationFrame(loop); const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; frame(dt);
      if (view !== 'dodge' && now - lastBg > 90) { lastBg = now; bq.setTransform(1, 0, 0, 1, -140, 280); bq.imageSmoothingEnabled = false; const sky = '#04030d'; bq.fillStyle = sky; bq.fillRect(140, -280, 360, 640); Gate.draw(bq, now / 1000, { shake: 0.2, rage: view === 'punish' || view === 'gate' ? 1 : 0, open: view === 'gate' || view === 'cine' ? 1 : 0 }); bq.setTransform(1, 0, 0, 1, 0, 0); bq.fillStyle = 'rgba(4,3,14,0.45)'; bq.fillRect(0, 0, 360, 640); } };
    requestAnimationFrame(loop); window.draw = () => { render(false); frame(1 / 30); };
  })();
  render(true);
})();
