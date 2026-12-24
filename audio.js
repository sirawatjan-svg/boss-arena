'use strict';
// ระบบเสียง: โหลดไฟล์ใน snd/ · เพลงผูกกับเวลาในฉาก · เสียงเอฟเฟกต์ · หรี่เพลงเมื่อมังกรคำราม
const SND = (() => {
  const SFX = ['roar_big', 'roar_face', 'roar_cast', 'growl', 'flap', 'flyby', 'thunder', 'bolt', 'erupt', 'land', 'whip', 'tail', 'portal', 'charge', 'tick', 'tick_last', 'hurt', 'safe', 'ui', 'ambience', 'flame', 'icecrack', 'meteor', 'boom', 'void'], MUS = ['intro', 'battle', 'win', 'lose'];
  const LOOP = 54.857143, PRE = 0.25, buf = {}; let ac = null, bus = null, on = true, cur = null, amb = null, chg = null, vt = null, live = 0;
  const dec = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100);
  const ready = Promise.all([...SFX, ...MUS].map(async (n) => { try { buf[n] = await dec.decodeAudioData(await (await fetch('snd/' + n + '.mp3?v=6')).arrayBuffer()); if (n.startsWith('roar') || n === 'growl') envelope(n); } catch (e) { console.warn('เสียงโหลดไม่ได้', n); } }));
  const ENV = {}, RATE = 30;   // ความดังตามเวลา 0..1 ของเสียงมังกร
  function envelope(n) { const d = buf[n].getChannelData(0), step = Math.floor(buf[n].sampleRate / RATE), e = []; let top = 1e-6; for (let i = 0; i + step <= d.length; i += step) { let s = 0; for (let j = i; j < i + step; j += 4) s += d[j] * d[j]; e.push(Math.sqrt(s * 4 / step)); top = Math.max(top, e[e.length - 1]); } ENV[n] = e.map((r) => Math.max(0, Math.min(1, (20 * Math.log10(r / top + 1e-6) + 17) / 15))); }
  const env = (n, t) => { const e = ENV[n]; if (!e) return 0; const q = t * RATE, i = q | 0; return i < 0 || i + 1 >= e.length ? 0 : e[i] + (e[i + 1] - e[i]) * (q - i); };
  const now = () => (vt === null ? ac.currentTime : vt);
  function graph(c) { const comp = c.createDynamicsCompressor(); comp.threshold.value = -9; comp.knee.value = 6; comp.ratio.value = 8; comp.attack.value = 0.003; comp.release.value = 0.22; const out = c.createGain(); out.gain.value = on || vt !== null ? 0.82 : 0; comp.connect(out); out.connect(c.destination); const mk = (v) => { const n = c.createGain(); n.gain.value = v; n.connect(comp); return n; }; return { out, duck: mk(1), sfx: mk(0.85) }; }
  function unlock() { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); bus = graph(ac); } if (ac.state === 'suspended' && !document.hidden) ac.resume(); }
  const ok = () => ac && (vt !== null || ac.state === 'running');
  function play(n, o = {}) { if (!ok() || !buf[n] || live > 26) return null; const s = ac.createBufferSource(), g = ac.createGain(), t = now() + (o.delay || 0); s.buffer = buf[n]; s.playbackRate.value = o.rate || 1; g.gain.value = o.g ?? 1; let tail = g; if (o.pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = o.pan; g.connect(p); tail = p; } if (o.flip) { const sp = ac.createChannelSplitter(2), m = ac.createChannelMerger(2); g.connect(sp); sp.connect(m, 0, 1); sp.connect(m, 1, 0); tail = m; } s.connect(g); tail.connect(bus.sfx); s.start(t); if (o.stop) { g.gain.setValueAtTime(o.g ?? 1, t + Math.max(0.05, o.stop - 0.6)); g.gain.linearRampToValueAtTime(0.0001, t + o.stop); s.stop(t + o.stop + 0.05); } live++; s.onended = () => live--; return { s, g }; }
  function duck(to, hold) { if (!ok()) return; const p = bus.duck.gain, t = now(); p.cancelScheduledValues(t); p.setTargetAtTime(to, t, 0.05); p.setTargetAtTime(1, t + hold, 0.45); }
  const stop = (h, d = 0.4) => { if (!h) return; const t = now(); h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(0, t, d / 3); try { h.s.stop(t + d + 0.1); } catch (e) {} };
  function loop(n, vol, dest, a = 0, b = 0) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[n]; s.loop = true; if (b) { s.loopStart = a; s.loopEnd = b; } g.gain.value = 0; g.gain.setTargetAtTime(vol, now(), 0.4); s.connect(g); g.connect(dest); s.start(now(), a); return { s, g }; }
  // เรียกทุกเฟรม: ให้เพลงตรงกับฉากเสมอ
  function sync(cine, end, full, charge, fin, ft) {
    if (!ok()) return; const t = now(); if (!amb && buf.ambience) amb = loop('ambience', 0.32, bus.sfx, 0.05, 15.95);
    if (amb) amb.g.gain.setTargetAtTime(fin ? 0 : 0.32, t, 0.6);   // ฉากจบไม่ให้มีเสียงลมหายใจมังกรค้าง
    const want = fin || (cine < end ? 'intro' : full ? null : 'battle');
    if (cur && cur.n === 'intro' && want === 'intro' && Math.abs(t - cur.t0 - cine) > 0.5) { stop(cur, 0.15); cur = null; }
    if ((cur && cur.n) !== want && !(cur === null && want === null)) { if (cur) stop(cur, cur.n === 'intro' && want === 'battle' ? 2 : 0.7); cur = null; if (want && buf[want]) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[want]; g.gain.value = want === 'intro' ? 0.46 : fin ? 0.7 : 0.62; if (want === 'battle') { s.loop = true; s.loopStart = PRE; s.loopEnd = PRE + LOOP; s.start(t, PRE); } else s.start(t, Math.max(0, fin ? ft : cine)); s.connect(g); g.connect(bus.duck); cur = { n: want, s, g, t0: t - cine }; } }
    if (cur && cur.n === 'intro') cur.g.gain.setTargetAtTime(cine < 1.4 ? 0.22 : cine < 6.5 ? 0.3 : cine < 7.78 ? 0.08 : cine < 8.6 ? 0.82 : cine < 10.4 ? 0.55 : cine < 11.4 ? 0.82 : cine < 13.4 ? 0.5 : 0.68, t, cine < 7.78 ? 0.15 : 0.02);   // เบาตอนบิน เงียบก่อนทะลุพื้น แล้วเต็มแรง
    if (charge > 0.02 && !chg && buf.charge) chg = loop('charge', 0.0001, bus.sfx); if (chg) { if (charge <= 0.02) { stop(chg, 0.25); chg = null; } else { chg.g.gain.setTargetAtTime(charge * charge * 0.4, t, 0.1); chg.s.playbackRate.setTargetAtTime(0.75 + charge * 0.65, t, 0.1); } }
  }
  function hush() { if (!ac) return; stop(cur, 0.3); stop(amb, 0.3); stop(chg, 0.2); cur = amb = chg = null; }
  function toggle() { on = !on; unlock(); bus.out.gain.setTargetAtTime(on ? 0.82 : 0, ac.currentTime, 0.05); return on; }
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
  // เรนเดอร์ออฟไลน์ไว้ให้ earshot ตรวจ: เดินเกมทีละเฟรมบนนาฬิกาเสมือน
  async function record(sec, step) { await ready; const keep = [ac, bus, cur, amb, chg]; ac = new OfflineAudioContext(2, sec * 44100, 44100); vt = 0; bus = graph(ac); cur = amb = chg = null; live = 0; for (let i = 0; i < sec * 60; i++) { vt = i / 60; live = 0; step(i); } const c = ac; vt = null; const b = await c.startRendering(); [ac, bus, cur, amb, chg] = keep; live = 0; return b; }
  return { play, env, duck, sync, hush, unlock, toggle, record, ready, get on() { return on; } };
})();
