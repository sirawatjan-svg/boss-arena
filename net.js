'use strict';
// ช่องรับส่งข้อความ 3 ทาง:
//  1) เซิร์ฟเวอร์เกมในเครื่องครู (node server.js) · 2) เว็บ: ฐานข้อมูล Firebase ใต้ mh/b<รหัสห้อง> · 3) แท็บในเครื่องเดียว (ไว้ลอง)
const Net = (() => {
  const CFG = { apiKey: 'AIzaSyC1wA3pAmEgj9G4R15D_ay057T-P8MvcGc', authDomain: 'ayutthaya-game.firebaseapp.com', databaseURL: 'https://ayutthaya-game-default-rtdb.firebaseio.com', projectId: 'ayutthaya-game', appId: '1:442772422256:web:e15fda9d9a7b68c0c73eb5' };
  const mode = new URLSearchParams(location.search);
  async function info() { try { const r = await fetch('/api/info', { cache: 'no-store' }); if (r.ok && (r.headers.get('content-type') || '').includes('json')) return await r.json(); } catch {} return null; }

  const load = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('load ' + src)); }; document.head.appendChild(s); });
  let fb = null;
  async function firebaseReady() {
    if (!fb) fb = (async () => {
      const base = 'https://www.gstatic.com/firebasejs/10.14.1/firebase-';
      if (!window.firebase) await load(base + 'app-compat.js');
      await Promise.all([load(base + 'database-compat.js'), load(base + 'auth-compat.js')]);
      if (!firebase.apps.length) firebase.initializeApp(CFG);
      const user = (await firebase.auth().signInAnonymously()).user;
      return { db: firebase.database(), uid: user.uid };
    })().catch((e) => { fb = null; throw e; });
    return fb;
  }
  const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);

  let seq = 0; const stamp = () => Date.now() * 100 + (seq = (seq + 1) % 100);
  const pack = (msg) => JSON.stringify({ n: stamp(), m: msg }), unpack = (s) => { try { return JSON.parse(s); } catch { return null; } };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  // ฝั่งจอครู: จองห้อง (ถ้ารหัสถูกคนอื่นใช้อยู่ สุ่มรหัสใหม่)
  async function claim(db, uid, room) {
    for (let i = 0; i < 6; i++) {
      const ref = db.ref('mh/b' + room);
      try {
        const meta = (await within(ref.child('meta').get(), 9000)).val();
        if (!meta || meta.hostUid === uid) { await within(ref.child('meta').set({ hostUid: uid, ts: Date.now() }), 9000); await Promise.all(['s', 'me', 'msg'].map((k) => ref.child(k).remove())); return { ref, room }; }
      } catch (e) { if (e.message === 'timeout') throw e; }
      room = String(1000 + Math.floor(Math.random() * 9000));
    }
    throw new Error('no room');
  }

  async function openFire(room, id, onMsg, onState) {
    const { db, uid } = await within(firebaseReady(), 15000), host = id === 'host', offs = [];
    const listen = (ref, ev, fn) => { ref.on(ev, fn); offs.push(() => ref.off(ev, fn)); };
    let ref, up = true, send;
    listen(db.ref('.info/connected'), 'value', (s) => { up = !!s.val(); onState(up); });

    if (host) {
      ({ ref, room } = await claim(db, uid, room));
      const seen = {};
      const take = (snap) => { const pid = snap.key, v = snap.val() || {}, mem = seen[pid] || (seen[pid] = {});
        for (const k of ['h', 'j', 'a', 'l', 'm', 'b']) { const d = v[k] && unpack(v[k]); if (d && mem[k] !== d.n) { mem[k] = d.n; onMsg(pid, d.m); } } };
      listen(ref.child('msg'), 'child_added', take); listen(ref.child('msg'), 'child_changed', take);
      listen(ref.child('msg'), 'child_removed', (snap) => { delete seen[snap.key]; onMsg(snap.key, { t: 'gone' }); });
      let lastS = null, lastAt = 0; const lastMe = {};
      send = (to, msg) => {
        const now = Date.now();
        if (to === '*') {
          // สถานะรวม: ส่งเมื่อเปลี่ยน ไม่ถี่กว่า 6 ครั้งต่อวินาที (ฉากเปลี่ยนส่งทันที) และอย่างน้อยทุก 1.5 วินาที
          const jump = !lastS || lastS.sc !== msg.sc || lastS.paused !== msg.paused || !same(lastS.drive && [lastS.drive.kind, lastS.drive.over], msg.drive && [msg.drive.kind, msg.drive.over]);
          if (!jump && (now - lastAt < 160 || (now - lastAt < 1500 && same(lastS, msg)))) return;
          lastS = JSON.parse(JSON.stringify(msg)); lastAt = now; ref.child('s').set(pack(msg)).catch(() => {});
        } else {
          const key = JSON.stringify(msg), old = lastMe[to]; if (old && old.key === key && now - old.at < 4000) return;
          lastMe[to] = { key, at: now }; ref.child('me/' + to).set(pack(msg)).catch(() => {});
        }
      };
    } else {
      ref = db.ref('mh/b' + room);
      let exists = false; listen(ref.child('meta'), 'value', (s) => { exists = s.exists(); onState(up, exists); });
      listen(ref.child('s'), 'value', (s) => { const d = s.val() && unpack(s.val()); if (d) onMsg('host', d.m); });
      let first = true; listen(ref.child('me/' + id), 'value', (s) => { const d = s.val() && unpack(s.val()); if (d && !(first && d.m.t === 'kick')) onMsg('host', d.m); first = false; });
      const mine = ref.child('msg/' + id); mine.onDisconnect().remove();
      // หลุดแล้วต่อใหม่ ต้องตั้งคำสั่งลบตอนหลุดใหม่
      listen(db.ref('.info/connected'), 'value', (s) => { if (s.val()) mine.onDisconnect().remove(); });
      let joyAt = 0, joyKey = '';
      send = (to, msg) => {
        if (!exists) return;   // ยังไม่มีห้อง ห้ามเขียน ไม่งั้นครูจองรหัสนี้ไม่ได้
        if (msg.t === 'joy') { const now = Date.now(), key = msg.x + ',' + msg.y + ',' + msg.px + ',' + msg.py, stop = !msg.x && !msg.y; if (!stop && (now - joyAt < 110 || (key === joyKey && now - joyAt < 350))) return; joyAt = now; joyKey = key; }
        const k = { hello: 'h', joy: 'j', ans: 'a', leave: 'l', mini: 'm', shield: 'b' }[msg.t]; if (k) mine.child(k).set(pack(msg)).catch(() => {});
      };
    }
    return { local: false, online: true, info: null, room, send, close: () => { for (const off of offs) off(); if (!host) ref.child('msg/' + id).remove().catch(() => {}); } };
  }

  function openRelay(srv, room, id, onMsg, onState) {
    const es = new EventSource(`/api/events?room=${encodeURIComponent(room)}&id=${encodeURIComponent(id)}`); es.onmessage = (e) => { const d = JSON.parse(e.data); onMsg(d.from, d.msg); }; es.onopen = () => onState(true); es.onerror = () => onState(false);
    // รวมข้อความที่รอส่งเป็นคำขอเดียว และรอคำขอก่อนหน้าจบก่อน (เน็ตช้าจะไม่กองคิว)
    let queue = [], busy = false;
    const pump = async () => { if (busy || !queue.length) return; busy = true; const batch = queue; queue = []; try { await fetch('/api/send', { method: 'POST', body: JSON.stringify(batch) }); } catch { queue = batch.filter((m) => !m.msg.drop).concat(queue); await new Promise((r) => setTimeout(r, 500)); } busy = false; pump(); };
    return { local: false, info: srv, room, send: (to, msg) => { if (msg.drop) queue = queue.filter((q) => !(q.to === to && q.msg.t === msg.t)); queue.push({ room, from: id, to, msg }); pump(); }, close: () => es.close() };
  }

  function openTab(room, id, onMsg, onState) {
    const ch = new BroadcastChannel('boss-room-' + room); ch.onmessage = (e) => { const d = e.data; if (d.from !== id && (d.to === '*' || d.to === id)) onMsg(d.from, d.msg); }; onState(true);
    return { local: true, info: null, room, send: (to, msg) => ch.postMessage({ from: id, to, msg }), close: () => ch.close() };
  }

  // onState(ต่ออยู่ไหม, มีห้องไหม)
  async function open(room, id, onMsg, onState = () => {}) {
    if (mode.has('local')) return openTab(room, id, onMsg, onState);
    const srv = mode.has('online') ? null : await info();
    if (srv) return openRelay(srv, room, id, onMsg, onState);
    try { return await openFire(room, id, onMsg, onState); }
    catch (e) { console.warn('online unavailable', e.message); return { ...openTab(room, id, onMsg, () => {}), failed: true }; }
  }
  return { open, info };
})();
