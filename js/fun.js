// REDLINE - things to do just for fun. Nobody makes you, and nobody pays you much for it.
//   pool.js    pool halls: play the locals for cash, or a friend        arcade.js  the three machines along the wall
//   fish.js    fishing off any pier                                      fight.js   the fight club, at night
// This file has the places, the big screen the games are played on, and what friends tell each other.
'use strict';
const FUN = { on: null, open: {}, cv: null, x: null, w: 1, h: 1, dpr: 1, t: 0, live: {}, b: '', msg: '', msgT: 0, p: null };
const NEWFUN = () => ({ hi: {}, top: {}, fish: {}, junk: {}, pool: {}, pw: 0, pl: 0, lv: 0, fw: 0, fl: 0, fd: -1, fn: 0 });
const funSt = () => { const f = st.fun = st.fun || NEWFUN(); for (const [k, v] of Object.entries(NEWFUN())) if (f[k] === undefined) f[k] = v; return f; };
const funCash = v => Math.round(v * (1 + st.hm * .55) / 5) * 5; // bets grow a little with every home, so they stay worth it, but never enough to live on

/* ---------- where ---------- */
const hallAt = () => { const b = buildings[bAt(P.x, P.y)]; return b && b.plan === 'hall' ? b : null; };
const hallSpots = b => { if (b.fs && b.fsN === layN) return b.fs; b.fsN = layN; b.fs = { t: ['1', '2'].map(c => markOf(b, c)).filter(Boolean), m: ['3', '4', '5'].map((c, i) => { const p = markOf(b, c); if (!p) return null; const up = solid0Up(b, p); return { x: p.x, y: p.y, g: ARCADES[i], up }; }).filter(Boolean) }; return b.fs; };
const solid0Up = (b, p) => { const r = b.rows[(p.y / T | 0) - b.y - 1]; return r && r[(p.x / T | 0) - b.x] === '%' ? 1 : -1; };
const funLv = () => st.hm; // what's open to you
const fightLot = () => { if (nightNow() < .75 || titleish() || live() || inRedJob()) return null; const l = world.rings.filter(r => r.t <= Math.max(1, st.hm) && isOpenAt(r.x, r.y)); return l.length && st.hm > 0 ? l[raceSt().d % l.length] : null; };
function funMarks() { // the closest one of each
  const o = [], near1 = (l, c, n, ic) => { let b = null, bd = 1e9; for (const q of l) if (isOpenAt(q.x, q.y)) { const d = hyp(q.x - P.x, q.y - P.y); if (d < bd) { bd = d; b = q; } } if (b) o.push({ x: b.x, y: b.y, c, l: n, ic }); }; near1(world.halls.map(b => ({ x: (b.x + b.w / 2) * T, y: (b.y + b.h / 2) * T })), '#7ff0dc', 'Pool and arcade', 'ball'); near1(world.piers, '#7fb8ff', 'Fishing', 'fish'); const f = fightLot(); if (f) o.push({ x: f.x, y: f.y, c: '#ff8a5a', l: 'Fight club', ic: 'fist' }); return o;
}

/* ---------- what you can do right here ---------- */
function funAct() {
  if (P !== ME || P.dead || P.car || mini || live() || inRedJob()) return null; const w = (k, x, y, label, o) => ({ k: 'fun', w: k, x, y, label, hold: 0, ...o }), at = (q, r) => hyp(P.x - q.x, P.y - q.y) < r, no = (x, y) => hunted() ? w('no', x, y, 'Not with cops around') : null; const b = hallAt();
  if (b) { const s = hallSpots(b); for (const m of s.m) if (at(m, 17)) return no(m.x, m.y) || w('arcade', m.x, m.y - m.up * 6, 'Play ' + ARC[m.g].n, { g: m.g }); for (let i = 0; i < s.t.length; i++) if (Math.abs(P.x - s.t[i].x) < 62 && Math.abs(P.y - s.t[i].y) < 44) { const q = funWho('pool', b.id + '.' + i); return no(s.t[i].x, s.t[i].y) || w('pool', s.t[i].x, s.t[i].y, q ? 'Play pool against ' + q.name : 'Play pool', { id: b.id + '.' + i, q }); } return null; }
  const f = fightLot(); if (f && FC.here && hyp(P.x - f.x, P.y - f.y) < 122) { const q = funWho('fight', f.i), m = ringSpots(f)[MAMA]; return no(m.x, m.y) || w('fight', m.x, m.y, q ? 'Fight ' + q.name : 'Talk to Mama Dukes', { id: f.i, q }); }
  const p = fishSpot(); if (p) return no(P.x, P.y) || w('fish', P.x, P.y, 'Fish here'); return null;
}
function funDo(a) { if (a.w === 'no') { hooks.toast(a.label); return; } if (P.gun !== 'fists' && a.w !== 'fish') P.gun = 'fists'; if (a.w === 'arcade') arcadeOpen(a.g); else if (a.w === 'fish') fishStart(); else if (a.w === 'pool') a.q ? poolJoin(a.q, a.id) : poolMenu(a.id); else if (a.w === 'fight') a.q ? fightJoin(a.q, a.id) : fightMenu(a.id); }

/* ---------- friends ---------- */
const funTell = (q, o) => NET.to(q, 'fu', ME.pid || 0, o), funAll = o => { for (const q of MATES) funTell(q, o); }; // straight to one friend, or to all of them
const funWho = (k, id) => MATES.find(q => { const o = FUN.open[q.pid || 0]; return o && o.k === k && o.id === id; }); // somebody's standing here, waiting for you
function funOffer(k, id, where) { FUN.mine = { k, id }; funAll({ m: 'open', k, id }); hooks.others(k === 'pool' ? 'is waiting at a pool table in ' + where + '. Go play them.' : 'is waiting for a fight at the fight club.'); }
function funOff() { if (FUN.mine) { FUN.mine = null; funAll({ m: 'open' }); } }
function funGot(pid, o) {
  const q = NET.pal(pid); if (!q || q === ME) return; if (o.m === 'open') { if (o.k) FUN.open[pid] = o; else delete FUN.open[pid]; return; } if (o.m === 'hi') { arcadeHi(q, o); return; } if (o.m === 'fi') { FISHN[pid] = o.s ? { ...o, t: 0 } : null; return; } if (o.m === 'ar') { FUN.live[pid] = { g: o.g, s: o.s, t: 0 }; return; }
  if (o.m === 'join') { if (FUN.mine && FUN.mine.k === o.k && FUN.mine.id === o.id) { FUN.mine = null; funAll({ m: 'open' }); (o.k === 'pool' ? poolVs : fightVs)(q, 0, o); funTell(q, { m: 'go', k: o.k, s: FUN.on && FUN.on.seed }); } else funTell(q, { m: 'late' }); return; }
  if (o.m === 'late') { if (FUN.on && FUN.on.wait) { funClose(); hooks.toast('Too late. They left.'); } return; } if (FUN.on && FUN.on.net && FUN.on.q === q) FUN.on.net(o);
}
function funLost(q) { if (!q) return; delete FUN.open[q.pid || 0]; FISHN[q.pid || 0] = null; if (FUN.on && FUN.on.q === q) FUN.on.net({ m: 'quit' }); }

/* ---------- the big screen ---------- */
function funOpen(G) {
  if (mini) mini = null; keys.eUsed = 1; FUN.on = G; FUN.msg = ''; FUN.b = ''; FUN.p = null; FUN.t = 0; setMode('fun', 'fun'); if (document.activeElement) document.activeElement.blur(); funSize(); $('funt').textContent = G.title; $('funs').textContent = tt(G.sub || ''); funBar();
}
function funTalk(s, t = 3) { if (VOICE[s] && snd.voice) snd.say(s); return [s, Math.max(t, snd.dur(s) + .4)]; } // the pool players and the fighters, out loud. Gives back the words and how long they stay up
function funClose() { const G = FUN.on; if (!G) return; if (G.leave && G.leave() === false) return; FUN.on = null; snd.hush(); funOff(); setMode('play'); keys.eUsed = 1; keys.escape = false; hooks.changed(); }
function funEnd() { if (FUN.on) { FUN.on = null; funOff(); if (mode === 'fun') setMode('play'); } } // the game was closed from outside: you got busted, or left the match
function funSize() { const c = FUN.cv = $('funcv'), w = window.FIT ? FIT.w : innerWidth, h = window.FIT ? FIT.h : innerHeight, d = Math.min(quality ? 2 : 1.25, devicePixelRatio || 1); if (FUN.w !== w || FUN.h !== h || c.width !== Math.round(w * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); FUN.w = w; FUN.h = h; FUN.dpr = d; FUN.on && FUN.on.size && FUN.on.size(w, h); } FUN.x = c.getContext('2d'); }
const funSay = (s, t = 2.4, c = '#fff3da') => { FUN.msg = s; FUN.msgT = t; FUN.msgC = c; };
function funBar() { const G = FUN.on; if (!G) return; const l = G.btns ? G.btns() : [], j = JSON.stringify(l) + TC.on; if (j === FUN.b) return; FUN.b = j; $('funbar').className = G.bar || ''; $('funbar').innerHTML = l.map(b => `<button data-k="${b.k}" class="${b.c || ''}"${b.off ? ' disabled' : ''}>${b.kb && !TC.on ? `<kbd>${b.kb}</kbd>` : ''}${b.l}</button>`).join(''); }
function funTick(dt) {
  const G = FUN.on; if (!G) { if (mode === 'fun') setMode('play'); return; } if (ME.dead) { funEnd(); return; } FUN.t += dt; for (const k in FUN.live) if ((FUN.live[k].t += dt) > 6) delete FUN.live[k]; funSize(); G.tick(Math.min(dt, .05)); if (FUN.on !== G) return; funBar(); const c = FUN.x, w = FUN.w, h = FUN.h; c.setTransform(FUN.dpr, 0, 0, FUN.dpr, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; G.draw(c, w, h);
  if (FUN.msgT > 0) { FUN.msgT -= dt; const a = clamp(FUN.msgT * 3, 0, 1), y = G.msgY ? G.msgY(w, h) : h * .3; c.globalAlpha = a; ftext(c, FUN.msg, w / 2, y, Math.min(46, w / 18), FUN.msgC, 'center', 800, 1); c.globalAlpha = 1; }
}
const ftext = (c, s, x, y, n, col, al = 'left', wt = 700, it = 0) => { c.font = `${wt} ${it ? 'italic ' : ''}${n}px "Saira Condensed","Arial Narrow",sans-serif`; c.textAlign = al; c.lineJoin = 'round'; c.lineWidth = Math.max(2.4, n * .14); c.strokeStyle = 'rgba(8,7,10,.8)'; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); };
const fbox = (c, x, y, w, h, r, f) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = f; c.fill(); };
const funFace = {}; function funPic(name, q) { const k = name + (q ? q.pid : ''); if (funFace[k]) return funFace[k]; const s = name === 'You' || q ? LOOK.face('you', { shirt: (q || ME).shirt, hair: (q || ME).hair, skin: (q || ME).skin }, 'fun' + k) : faceOf(name), i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s.includes('xmlns=') ? s : s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="240"')); return funFace[k] = i; }
function drawPic(c, i, x, y, w, col) { c.save(); c.beginPath(); c.roundRect(x, y, w, w, w * .12); c.fillStyle = col || '#2a2f36'; c.fill(); c.clip(); if (i.complete && i.naturalWidth) c.drawImage(i, x, y + w * .04, w, w * i.naturalHeight / i.naturalWidth); c.restore(); }
function funKey(e, down) { const G = FUN.on; if (!G) return; const k = keyOf(e); if (down && k === 'escape') { e.preventDefault(); funClose(); return; } if (e.ctrlKey || e.metaKey || e.altKey) return; if (k !== 'tab') e.preventDefault(); if (down && e.repeat && !G.rep) return; if (G.key) G.key(k, down, e); }
function funInit() {
  const c = $('funcv'), xy = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * FUN.w / r.width, (e.clientY - r.top) * FUN.h / r.height]; };
  c.addEventListener('pointerdown', e => { e.preventDefault(); snd.start(); const G = FUN.on; if (!G || FUN.p !== null && FUN.p !== e.pointerId) return; FUN.p = e.pointerId; try { c.setPointerCapture(e.pointerId); } catch (x) { } G.down && G.down(...xy(e), e); });
  c.addEventListener('pointermove', e => { const G = FUN.on; if (!G || e.pointerType !== 'mouse' && FUN.p !== e.pointerId) return; G.move && G.move(...xy(e), FUN.p === e.pointerId); }); for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, e => { if (FUN.p !== e.pointerId) return; FUN.p = null; const G = FUN.on; G && G.up && G.up(...xy(e), n === 'pointercancel'); });
  const bar = $('funbar'), hit = (e, d) => { const b = e.target.closest('button'); if (!b || b.disabled) return; e.preventDefault(); snd.start(); const G = FUN.on; if (!G) return; b.classList.toggle('dn', d); if (d) { try { b.setPointerCapture(e.pointerId); } catch (x) { } } G.key && G.key(b.dataset.k, d); }; bar.addEventListener('pointerdown', e => hit(e, true)); bar.addEventListener('pointerup', e => hit(e, false)); bar.addEventListener('pointercancel', e => hit(e, false)); bar.addEventListener('contextmenu', e => e.preventDefault()); c.addEventListener('contextmenu', e => e.preventDefault()); $('funx').onclick = () => funClose();
}
/* ---------- small sounds: the machines, and balls hitting each other ---------- */
function bleep(f, d = .08, type = 'square', v = .12, to = 0, at = 0) { const A = snd.ctx; if (!A || !snd.bus || snd.vol <= 0) return; const t = A.currentTime + at, o = A.createOscillator(), q = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(v, t + .004); q.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(q).connect(snd.bus); o.start(t); o.stop(t + d + .02); }
const jingle = (l, v = .1, type) => l.forEach(([f, at, d]) => bleep(f, d || .1, type || 'square', v, 0, at));
const clack = v => { bleep(1750 + R() * 260, .035, 'triangle', Math.min(.5, .1 + v * .5), 900); bleep(3300, .012, 'square', Math.min(.12, v * .14)); };

/* ---------- in the city ---------- */
const HALLC = { car: '#ff5a48', safe: '#ffd23a', snake: '#6dff8a' };
function drawFun(on) { // pool tables, machines, the piers, and the ring
  for (const b of near.buildings) if (b.plan === 'hall' && on((b.x + b.w / 2) * T, (b.y + b.h / 2) * T, b.w * 10)) { const s = hallSpots(b);
    s.t.forEach((q, i) => { g.save(); g.translate(q.x, q.y); g.fillStyle = 'rgba(0,0,0,.4)'; rr(g, -38, -20, 82, 48, 4); g.fill(); g.fillStyle = '#5a3420'; rr(g, -40, -24, 80, 48, 4); g.fill(); g.fillStyle = '#7a4a2c'; rr(g, -39, -23, 78, 46, 3.4); g.fill(); g.fillStyle = i ? '#1d5a86' : '#1d6b46'; g.fillRect(-34, -18, 68, 36); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(-34, -18, 68, 14); g.fillStyle = '#0c0b0d'; for (const a of [-33, 0, 33]) for (const c of [-17.500, 17.500]) { g.beginPath(); g.arc(a, c, 2.700, 0, TAU); g.fill(); } const n = h2(b.id, i, 3) > .4; for (let k = 0; k < (n ? 6 : 9); k++) { g.fillStyle = POOLC[k + 1]; g.beginPath(); n ? g.arc(-26 + h2(b.id, i, k) * 52, -12 + h2(b.id, i, k + 9) * 24, 1.900, 0, TAU) : g.arc(14 + [0, 1, 1, 2, 2, 2, 3, 3, 4][k] * 3.400, [0, -2, 2, -4, 0, 4, -2, 2, 0][k], 1.900, 0, TAU); g.fill(); } g.fillStyle = '#f6f0e2'; g.beginPath(); g.arc(-20, 3, 1.900, 0, TAU); g.fill(); g.strokeStyle = '#d8b27a'; g.lineWidth = 1.400; g.beginPath(); g.moveTo(-36, 21); g.lineTo(8, 22); g.stroke(); g.restore(); });
    for (const m of s.m) { const c = HALLC[m.g], y = m.y - m.up * 17, f = .75 + .25 * Math.sin(blink * 7 + m.x); g.save(); g.translate(m.x + 8, y); if (m.up < 0) g.rotate(Math.PI); g.translate(m.up < 0 ? 16 : 0, 0); g.translate(-8, 0); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(-11, -8, 26, 19); g.fillStyle = '#1b1a20'; rr(g, -13, -9, 26, 18, 2); g.fill(); g.fillStyle = c; g.fillRect(-12, -8, 24, 3.400); g.fillStyle = '#0a0f14'; g.fillRect(-9, -3.400, 18, 6); g.globalAlpha = f; g.fillStyle = c; const q = blink * 9 | 0; for (let k = 0; k < 7; k++) g.fillRect(-8 + h2(k, q, m.x | 0) * 15, -3 + h2(k, q, 4) * 5, 1.600, 1.200); g.globalAlpha = 1; g.fillStyle = '#33323c'; g.fillRect(-10, 4, 20, 4); g.fillStyle = '#e0382a'; g.beginPath(); g.arc(-4, 6, 1.500, 0, TAU); g.fill(); g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(4, 6, 1.200, 0, TAU); g.fill(); g.restore(); } }
  for (const p of world.piers) if (on(p.x, p.y, 330)) { g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = 'rgba(0,0,0,.35)'; for (let k = 0; k < 7; k++) for (const s of [-1, 1]) g.fillRect(-p.len + 26 + k * 34, s * 38 + 1, 6, 6); g.fillStyle = '#4a3322'; for (let k = 0; k < 7; k++) for (const s of [-1, 1]) g.fillRect(-p.len + 24 + k * 34, s * 38 - 2, 5, 5); g.strokeStyle = 'rgba(226,214,188,.55)'; g.lineWidth = 1.200; for (const s of [-1, 1]) { g.beginPath(); for (let k = 0; k < 6; k++) { g.moveTo(-p.len + 27 + k * 34, s * 38); g.quadraticCurveTo(-p.len + 44 + k * 34, s * 38 + 3, -p.len + 61 + k * 34, s * 38); } g.stroke(); } g.translate(-26, 26); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(1.500, 2, 6, 0, TAU); g.fill(); g.fillStyle = '#3f6f8f'; g.beginPath(); g.arc(0, 0, 6, 0, TAU); g.fill(); g.fillStyle = '#16242c'; g.beginPath(); g.arc(0, 0, 4.300, 0, TAU); g.fill(); g.fillStyle = '#9fb7c0'; g.beginPath(); g.ellipse(.6, .4, 2.800, 1.100, .6, 0, TAU); g.fill(); g.restore(); }
  drawRing(on);
}
function funLights(lit) { const night = mood.night; for (const b of near.buildings) if (b.plan === 'hall' && !noPower(b)) { const s = hallSpots(b); for (const q of s.t) lit('lamp', q.x, q.y, 92, .75, .1); for (const m of s.m) lit(m.g === 'car' ? 'red' : m.g === 'safe' ? 'lamp' : 'green', m.x, m.y, 44, .75, .16); } ringLights(lit, night); }
function hallFolk(b) { // a few people hanging around, and the locals you can play
  const s = hallSpots(b), put = (x, y, o) => { if (blocksWalk(tileAt(x, y))) return; mkP('ped', x, y, { b: b.id, st: 'stand', hx: x, hy: y, hood: false, umb: false, told: 0, shirt: pick(['#7a3b2c', '#2f5a6a', '#5a4a7a', '#4a5a34', '#8a6a3a']), ...o }); }; s.t.forEach((q, i) => { const n = POOLP[i ? 1 : 0]; put(q.x + 52, q.y - 4, { a: Math.PI, shirt: n.shirt, skin: n.skin, hair: n.hair }); if (i) put(q.x - 14, q.y + 34, { a: -Math.PI / 2, shirt: POOLP[2].shirt, skin: POOLP[2].skin, hair: POOLP[2].hair }); }); if (s.m[0]) put(s.m[R() * s.m.length | 0].x + 2, s.m[0].y + s.m[0].up * 5, { a: -s.m[0].up * Math.PI / 2 });
}
document.readyState === 'loading' ? addEventListener('DOMContentLoaded', funInit) : funInit();
