// REDLINE - plays the cutscenes: one shot after another, with voices, words at the bottom, and a camera that moves.
// Click, tap or press Space to go on. Esc or the button skips the rest. The scenes are in cuts.js.
// Online, everybody watches at the same moment: see the part at the bottom.
'use strict';
const CUT = { on: null, i: 0, t: 0, want: -1, wait: 0, pick: -1, rain: 0, w: 0, h: 0, d: 1, g: null, nt: 0, ni: 0, mus: '' };
const CUTCOL = { Tino: '#8fe6ae', Gerald: '#f3b86e', 'The Landlord': '#ff7362', 'Detective Vance': '#a9c4ff', Ellis: '#9fdcf0' };
function cutEnv(hm) { return { hm: st.hm, met: !!st.met, dead: !!(st.hunt && st.hunt.dead), nick: nickName(), solved: !!tale().solved, end: tale().end, n: Math.min(12, NUMS.filter(k => didOf(k).n && JOBS[k].hm < hm).length), carc: (st.cars[st.car] || {}).c || '#6b4a34' }; }
function cutscene(id, then, all) { // then = what happens after, watched or skipped. all = when it starts on the host's clock, if everybody's watching it together
  const S = CUTS[id]; if (!S) { then(); return; } const env = all ? all.env : cutEnv(id === 'end' ? 99 : +id), l = [];
  for (const q of S) { if (q.if && !q.if(env)) continue; let t = 0; const L = []; for (const [w, s, o = {}] of q.l || []) { if (o.if && !o.if(env)) continue; const x = typeof s === 'function' ? s(env) : s, v = all || snd.voice ? snd.dur(x) : 0, a = t + (o.a === undefined ? L.length ? .3 : .55 : o.a), d = v ? v + .15 : 1.1 + x.length * .056; L.push({ w, s: x, a, d, fx: o.fx }); t = a + d + (o.e || 0); } l.push({ ...q, L, T: Math.max(q.d || 0, L.length ? t + .55 : 0, 1.2), cap: typeof q.cap === 'function' ? q.cap(env) : q.cap || '' }); }
  if (!l.length) { then(); return; } if (mini && !all) mini = null; snd.hush(); if (radioOn > 0) radioOff(); CA.clear(); CUT.on = { id, l, then, env, fade: 0 }; if (all) { let n = 0; Object.assign(CUT.on, { at: all.at, st: l.map(q => (n += q.T) - q.T), len: 0, votes: [] }); CUT.on.len = n; } $('cutwho').hidden = true; $('cutskip').disabled = false; CUT.i = -1; CUT.nt = 0; CUT.ni = 0; CUT.w = 0; for (const f of new Set(l.flatMap(q => q.L.map(x => VOICE[x.s] && VOICE[x.s][0])))) if (f && snd.voice && /^http/.test(location.protocol)) fetch('voice/' + f).catch(() => { }); setMode('cut', 'cut'); if (document.activeElement) document.activeElement.blur(); $('cutskip').innerHTML = (TC.on ? '' : '<kbd>Esc</kbd>') + 'Skip'; cutShot(0);
}
function cutShot(i) { const C0 = CUT.on; if (!C0) return; if (i >= C0.l.length) { cutEnd(); return; } snd.hush(); CUT.i = i; CUT.t = 0; const q = C0.l[i]; q.fi = 0; for (const x of q.L) x.on = x.fxd = 0; CUT.rain = q.rain || 0; if (q.mus) CUT.mus = q.mus; }
function cutEnd() { const C0 = CUT.on; if (!C0) return; CUT.on = null; CUT.rain = 0; snd.hush(); cutQuiet(); CA.clear(); mouse.down = false; keys.eUsed = 1; C0.then(); }
function cutNext() { // to the next line, or the next shot
  const C0 = CUT.on; if (C0 && cutSync()) { cutNote('You’re all watching this together. Press Skip if you want to skip it.', 3); return; } if (!C0 || CUT.t < .12 && CUT.i === 0) return; const q = C0.l[CUT.i], n = q.L.find(x => x.a > CUT.t); if (n && q.L.length) { snd.hush(); CUT.t = n.a; } else cutShot(CUT.i + 1);
}
function cutsTick(dt) {
  const C0 = CUT.on; if (!C0) { if (mode === 'cut') setMode('play'); return; } /* or a friend just started a heist */ if (C0.at !== undefined) { if (!cutClock(dt)) return; } else if (ME.dead || NET.live && C0.id !== 'end' && live()) { cutEnd(); return; } let q = C0.l[CUT.i]; if (C0.at === undefined) CUT.t += Math.min(dt, .1); C0.fade += dt; if (C0.at === undefined && CUT.t >= q.T) { cutShot(CUT.i + 1); if (!CUT.on) return; q = C0.l[CUT.i]; } const t = CUT.t; blink += dt;
  while (q.fx && q.fi < q.fx.length && q.fx[q.fi][0] <= t) { const z = q.fx[q.fi++]; if (t - z[0] < .5) snd.play(z[1]); } let li = -1; q.L.forEach((x, i) => { if (t >= x.a) { li = i; if (!x.on) { x.on = 1; const late = t - x.a; if (late < .3) snd.say(x.s); else if (late < x.d - .4) snd.say(x.s, late); } if (x.fx && !x.fxd && t >= x.a + x.fx[0]) { x.fxd = 1; if (t - x.a - x.fx[0] < .5) snd.play(x.fx[1]); } } }); cutMusic();
  const x = q.L[li], lt = x ? t - x.a : 0, live0 = !!x && lt < x.d, s = { t, k: clamp(t / q.T, 0, 1), li, lt, env: C0.env, tk: n => !live0 || !x || x.w !== n || lt > x.d - .25 ? 0 : .12 + .88 * Math.abs(Math.sin(lt * 11.3) * Math.sin(lt * 5.9 + 1)) * (Math.sin(lt * 2.3 + 2) > -.86 ? 1 : 0) }; cutDraw(q, t, s, x && lt < x.d + .25 ? x : null);
}
function cutDraw(q, t, s, line) {
  const cv0 = $('cutcv'), W0 = window.FIT ? FIT.w : innerWidth, H0 = window.FIT ? FIT.h : innerHeight, d = Math.min(quality ? 1.75 : 1, devicePixelRatio || 1); if (cv0.width !== Math.round(W0 * d) || cv0.height !== Math.round(H0 * d)) { cv0.width = Math.round(W0 * d); cv0.height = Math.round(H0 * d); CA.clear(); } const c = cv0.getContext('2d'), top = Math.round(H0 * .065), bot = Math.max(Math.round(H0 * .15), 78); let ph = H0 - top - bot, pw = W0; if (pw / ph > 2.36) pw = ph * 2.36; if (pw / ph < 1.62) ph = pw / 1.62; const px = (W0 - pw) / 2, py = Math.max(top, (H0 - bot - ph) / 2), u = ph / 900; CA.pr = Math.min(1.25, u * d * 1.15);
  c.setTransform(d, 0, 0, d, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = '#060507'; c.fillRect(0, 0, W0, H0); c.save(); c.beginPath(); c.rect(px, py, pw, ph); c.clip();
  if (!q.black) { const [x0, y0, z0, x1, y1, z1] = q.cam || [0, 0, 1, 0, 0, 1.06], k = s.k < .5 ? 2 * s.k * s.k : 1 - 2 * (1 - s.k) * (1 - s.k), z = lerp(z0, z1, k), hw = pw / u / 2 / z, lim = Math.max(0, 1285 - hw), cx = clamp(lerp(x0, x1, k) + Math.sin(t * .8) * 3, -lim, lim), hh = 450 / z, cy = clamp(450 + lerp(y0, y1, k) + Math.sin(t * 1.1) * 2, hh - 20, 905 - hh); c.save(); c.translate(px + pw / 2, py + ph / 2); c.scale(u * z, u * z); c.translate(-cx, -cy); q.draw(c, t, s); c.restore();
    const v = c.createRadialGradient(W0 / 2, py + ph * .5, ph * .42, W0 / 2, py + ph * .5, pw * .66); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.62)'); c.fillStyle = v; c.fillRect(px, py, pw, ph); if (quality) { c.globalCompositeOperation = 'overlay'; c.globalAlpha = .13; const ox = R() * 256 | 0, oy = R() * 256 | 0; for (let y = py - oy; y < py + ph; y += 512) for (let x = px - ox; x < px + pw; x += 512) c.drawImage(grit, x, y, 512, 512); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; } }
  const a = q.tr === 'cut' ? 1 : clamp(t / (CUT.i ? q.tr === 'fade' ? .9 : .35 : .9), 0, 1), nx = CUT.on.l[CUT.i + 1], b = nx && nx.tr === 'cut' ? 1 : clamp((q.T - t) / (nx ? .3 : .8), 0, 1), dk = 1 - Math.min(a, b); if (dk > 0) { c.fillStyle = `rgba(4,3,5,${dk})`; c.fillRect(px, py, pw, ph); }
  if (q.cap && t > .5) { const n = clamp(W0 / 44, 20, 34), l = Math.floor((t - .5) * 26); c.globalAlpha = clamp((q.T - t) * 3, 0, 1) * clamp((5.5 - t) * 1.5, 0, 1); ftext(c, q.cap.slice(0, l), px + Math.max(22, pw * .035), py + n * 1.7, n, '#fff3da', 'left', 800, 1); c.globalAlpha = 1; } c.restore();
  if (line) { const n = clamp(W0 / 48, H0 < 486 ? 23 : 19, 31), mw = Math.min(W0 * .84, n * 36), F = `600 ${n}px "Saira Condensed","Arial Narrow",sans-serif`; c.font = F; const wrap = m => { const l = ['']; for (const x of line.s.split(' ')) { const y = l[l.length - 1], z = y ? y + ' ' + x : x; if (c.measureText(z).width > m && y) l.push(x); else l[l.length - 1] = z; } return l; }; let l = wrap(mw), m = mw; if (l.length > 1) for (let q; m > mw * .5 && (q = wrap(m - n)).length === l.length; m -= n) l = q; const nm = line.w ? 1 : 0, tot = (l.length + nm * .82) * n * 1.22; let y = Math.min(H0 - 10 - tot + n, py + ph + n * 1.15); if (nm) { ftext(c, line.w, W0 / 2, y, n * .74, CUTCOL[line.w] || '#cfd6da', 'center', 700); y += n * 1.08; } for (const x of l) { ftext(c, x, W0 / 2, y, n, '#fff8ea', 'center', 600); y += n * 1.2; } }
}
/* ---------- a little music under it ---------- */
function cutQuiet() { const A = snd.ctx, o = CUT.g; if (o && A) { o.gain.cancelScheduledValues(A.currentTime); o.gain.setTargetAtTime(0, A.currentTime, .25); setTimeout(() => o.disconnect(), 1600); } CUT.g = null; }
function cutMusic() {
  const A = snd.ctx; if (!A || !snd.bus || A.state !== 'running') return; if (!CUT.g) { CUT.g = A.createGain(); CUT.g.gain.value = 0; CUT.g.connect(snd.bus); CUT.nt = A.currentTime + .1; } CUT.g.gain.setTargetAtTime(CUT.mus === 'low' ? .62 : .5, A.currentTime, .4); if (CUT.nt < A.currentTime - 1) CUT.nt = A.currentTime;
  const nt = (f, t, d, v, ty, cut, at0 = .02) => { const o = A.createOscillator(), k = A.createGain(), b = A.createBiquadFilter(); o.type = ty; o.frequency.value = f; b.type = 'lowpass'; b.frequency.value = cut; k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(v, t + at0); k.gain.exponentialRampToValueAtTime(.0006, t + d); o.connect(b).connect(k).connect(CUT.g); o.start(t); o.stop(t + d + .05); };
  while (CUT.nt < A.currentTime + .35) { const i = CUT.ni++, t = CUT.nt, m = CUT.mus; if (m === 'low') { const b = i % 8; if (b === 0) { nt(41.2, t, 6.2, .5, 'sawtooth', 130, 1.6); nt(61.7, t, 6, .2, 'sine', 300, 2); } if (b === 0 || b === 1) nt(b ? 46 : 52, t, .32, .55, 'sine', 200, .008); if (b === 4) nt([329.6, 311.1, 349.2, 311.1][(i >> 3) % 4], t, 4.6, .055, 'sine', 1600, 1.4); CUT.nt += b === 0 ? .42 : .74; }
    else { const W = m === 'warm', ch = (W ? [[130.8, 164.8, 196, 246.9], [110, 164.8, 196, 261.6], [87.3, 130.8, 174.6, 220], [98, 146.8, 196, 246.9]] : [[110, 164.8, 220, 261.6], [87.3, 130.8, 174.6, 261.6], [130.8, 164.8, 196, 329.6], [98, 146.8, 196, 293.7]])[(i >> 3) % 4], b = i % 8; if (b === 0) nt(ch[0] / 2, t, 4.6, .34, 'triangle', 420, .3); nt(ch[[0, 2, 3, 1, 2, 3, 2, 1][b]] * (b === 5 ? 4 : 2), t, 2.6, b === 5 ? .06 : .1, 'triangle', W ? 1500 : 1050); CUT.nt += .54; } }
}
/* ---------- when they play ---------- */
// Offline it plays right where you are. Online the host picks one moment for everybody, and the city holds still until it's over,
// so nobody gets shot, caught or left behind while they're watching. If somebody's in trouble or on a job, it waits for them first.
const CALL = { q: [], then: {}, t: 0, ok: 0, told: '', nt: 0 }; // q: what the host still has to start. then: what happens on this device after each one
const cutSync = () => NET.live && (CUT.on && CUT.on.at !== undefined || !!TLK.on); // everybody is watching or listening right now
function cutReset() { TLK.on = TLK.then = null; TLK.q = []; CALL.q = []; CALL.then = {}; CALL.t = CALL.ok = 0; CALL.told = ''; }
function cutWarm(id) { if (typeof fetch !== 'undefined' && CUTS[id]) snd.warm(CUTS[id].flatMap(q => q.l || []).map(x => x[1]).filter(x => typeof x === 'string')); }
function cutAll(id, then) { // every device calls this when it's time for a new one
  if (!NET.live) { cutscene(id, () => { setMode('play'); then(); }); return; }
  if (CUT.on && CUT.on.at !== undefined && CUT.on.id === id) { CALL.then[id] = { f: then, t: 0 }; return; } CALL.then[id] = { f: then, t: 0 }; cutWarm(id); if (!NET.guest) cutQueue(id);
}
function cutQueue(id) { if (!CALL.q.includes(id)) CALL.q.push(id); if (CALL.q.length === 1) { CALL.t = CALL.ok = 0; CALL.told = ''; } }
function cutDone(id) { const q = CALL.then[id]; delete CALL.then[id]; if (q) q.f(); }
function cutBusy() { // host: why it can't start yet. [reason, who]
  if (CALL.q[0] === 'end') return null; if (live() || inRedJob() && !tale().out) return ['job']; if (RACE.on) return ['race']; const d = ALL.filter(q => q.dead); if (d.length) return ['down', d.map(q => q.pid || 0)]; const h = ALL.filter(q => as(q, hunted)); return h.length ? ['cops', h.map(q => q.pid || 0)] : null;
}
function cutWhy([k, l]) { // the same news in everybody's own words
  if (k === 'job') return 'The cutscene starts when the job’s over.'; if (k === 'race') return 'The cutscene starts after the race.'; const me = l.includes(ME.pid || 0), n = [...(me ? ['you'] : []), ...l.filter(p => p !== (ME.pid || 0)).map(p => (NET.pal(p) || {}).name || 'your friend')], one = n.length === 1 && !me; if (n.length === ALL.length && n.length > 1) return 'The cutscene starts when you’re all ' + (k === 'down' ? 'back up.' : 'away from the cops.');
  return 'The cutscene starts when ' + listOf(n) + (k === 'down' ? (one ? ' is' : ' are') + ' back up.' : (one ? ' loses' : ' lose') + ' the cops.');
}
function cutHold(id, why) { hooks.toast(cutWhy(why)); cutDone(id); } // the rest of the news doesn't wait
function cutShare(dt) { // every frame
  if (titleish() || !NET.live) { if (CALL.q.length || Object.keys(CALL.then).length) { const l = Object.keys(CALL.then); if (!titleish() && !CUT.on && CALL.q.length) { const id = CALL.q[0], q = CALL.then[id]; cutReset(); cutscene(id, () => { setMode('play'); if (q) q.f(); }); } else if (!CUT.on || titleish()) { const f = titleish() ? [] : l.map(k => CALL.then[k]); cutReset(); for (const q of f) q.f(); } } return; } // everybody else left
  for (const id in CALL.then) if (!(CUT.on && String(CUT.on.id) === id) && !CALL.q.some(q => String(q) === id) && (CALL.then[id].t += dt) > 8) cutDone(id); // the host never said anything
  if (NET.guest || TLK.on) return; if (cutSync()) { const l = CUT.on.votes.filter(p => NET.pal(p)); if (l.length >= ALL.length) { NET.all('cu', 'end', CUT.on.id); cutEnd(); } return; }
  if (TLK.q.length) { cardsOpen(...TLK.q.shift()); return; } if (!CALL.q.length) return; const id = CALL.q[0], b = cutBusy(); CALL.t += dt; CALL.ok = b ? 0 : CALL.ok + dt;
  if (b && (CALL.t < 45 || b[0] === 'job' || b[0] === 'race')) { if (CALL.told !== b[0] && CALL.t > .3) { const first = !CALL.told; CALL.told = b[0]; if (first) { TEAM.sync(); NET.all('cu', 'hold', id, b); cutHold(id, b); } } if (b[0] === 'job') CALL.after = 1; return; }
  if (CALL.ok < (CALL.after ? mode === 'payday' ? 99 : 9 : CALL.told ? 1.5 : id === 0 ? 2.5 : .25) && !(b && CALL.t >= 45)) return; CALL.after = 0; CALL.q.shift(); CALL.t = CALL.ok = 0; CALL.told = '';
  const env = cutEnv(id === 'end' ? 99 : +id), at = Math.round(NET.time() + clamp(NET.rtt * 1.3 + 250, 450, 1600)); TEAM.sync(); NET.all('cu', 'go', id, at, env); cutStart(id, at, env);
}
function cutBack() { // what's on the screen now, to come back to
  if (CUT.on) { CUT.on = null; cutQuiet(); mode = 'play'; } const e = [...document.querySelectorAll('.screen')].find(e => !e.hidden); if (mode === 'cards') return seq ? ['cards', 'cards', seq] : ['play', '']; return mode === 'play' || mode === 'cut' || !e ? ['play', ''] : [mode, e.id];
}
function cutFore(b) { setMode(b[0], b[1]); if (b[2]) { seq = b[2]; card(); } FUN.b = ''; ME.safe = Math.max(ME.safe || 0, 2.5); hooks.redraw(); hooks.changed(); }
function cutStart(id, at, env) { // on every device, a moment before it begins
  const back = cutBack(); if (id === 0) delete st.first;
  cutscene(id, () => { $('cutwho').hidden = true; cutFore(back); cutDone(id); }, { at, env });
}
function cutClock(dt) { // keeps this device on the same moment as everybody else's. False when it's over
  const C0 = CUT.on, L = NET.guest && NET.links[0]; if (L && L.off === null) { CUT.t = -.001; return true; } const T0 = (NET.time() - C0.at) / 1000; if (T0 >= C0.len) { cutEnd(); return false; }
  let i = 0; while (i < C0.l.length - 1 && T0 >= C0.st[i + 1]) i++; const t = Math.max(0, T0 - C0.st[i]); if (i !== CUT.i) { cutShot(i); CUT.t = t; } else { const e = t - (CUT.t + dt); CUT.t = Math.abs(e) > .15 ? t : CUT.t + dt + e * .15; if (T0 <= 0) CUT.t = -.001; } if (CALL.nt > 0 && (CALL.nt -= dt) <= 0) cutVotes(C0.votes); return true;
}
function cutSkip() { // together, everybody has to want to
  const C0 = CUT.on; if (!C0) return; if (!cutSync()) { cutEnd(); return; } const me = ME.pid || 0; if (C0.votes.includes(me)) return; snd.play('click'); if (NET.guest) { cutVotes([...C0.votes, me]); NET.tell('cu', 'skip', C0.id); } else cutVote(me);
}
function cutVote(pid) { const C0 = CUT.on; if (!C0 || C0.votes.includes(pid)) return; cutVotes([...C0.votes, pid]); NET.all('cu', 'votes', C0.id, C0.votes); }
function cutNote(s, t = 0) { $('cutwho').textContent = s; $('cutwho').hidden = !s; CALL.nt = t; }
function cutVotes(l) {
  const C0 = CUT.on; if (!C0) return; C0.votes = l; const me = ME.pid || 0, mine = l.includes(me), n = q => q === ME ? 'you' : q.name, yes = ALL.filter(q => q !== ME && l.includes(q.pid || 0)).map(n), no = ALL.filter(q => !l.includes(q.pid || 0)).map(n); $('cutskip').disabled = mine;
  $('cutskip').innerHTML = (TC.on || mine ? '' : '<kbd>Esc</kbd>') + 'Skip' + (l.length ? ` ${ALL.length - no.length}/${ALL.length}` : ''); cutNote(!l.length ? '' : mine ? no.length ? 'Waiting for ' + listOf(no) + '.' : '' : listOf(yes) + (yes.length > 1 ? ' want' : ' wants') + ' to skip this.');
}
function cutJoin(m) { // host: somebody just walked in
  if (TLK.on) NET.to(m, 'cu', 'tk', TLK.on.id, TLK.on.list, TLK.on.at, TLK.on.i);
  const C0 = CUT.on; if (C0 && C0.at !== undefined) { NET.to(m, 'cu', 'go', C0.id, C0.at, C0.env); if (C0.votes.length) NET.to(m, 'cu', 'votes', C0.id, C0.votes); return; }
  if (st.first && !st.hm) { delete st.first; cutQueue(0); } else if (!st.hm && st.played < 240 && !CALL.q.length) NET.to(m, 'tip', 'They’ve already seen the opening. You can watch it any time on the pause screen, under You.');
}
function cutNet(L, a, id, b, c, x) { // what the others say about it
  if (a === 'talk') { if (!NET.guest) cardsOpen(id, b); return; } if (a === 'tv') { if (!NET.guest && TLK.on && TLK.on.id === id && TLK.on.i === c[1]) cardsVote(c[0], L.pid); return; } if (a === 'skip') { if (!NET.guest && CUT.on && CUT.on.id === id) cutVote(L.pid); return; } if (!NET.guest) return;
  if (a === 'tk') { cardsStart(id, b, c, x); return; } if (a[0] === 't') { if (TLK.on && TLK.on.id === id) { if (a === 'tc') { TLK.on.i = b; TLK.on.at = c; cardsNew(); } else if (a === 'tn') cardsShow(b, c); else if (a === 'te') cardsEnd(); } return; }
  if (a === 'go') cutStart(id, b, c); else if (a === 'hold') cutHold(id, b); else if (CUT.on && CUT.on.at !== undefined && CUT.on.id === id) { if (a === 'votes') { const me = ME.pid || 0; cutVotes(CUT.on.votes.includes(me) && !b.includes(me) ? [...b, me] : b); } else if (a === 'end') cutEnd(); }
}
/* ---------- the talks, online: Gerald's jobs and the big moments of the story ---------- */
// Whoever started it asks the host, and the host puts it on everybody's screen. A line stays up as long as it takes to say,
// or until everybody presses Next. What comes after (a menu, a choice) is only for the one who started it.
const TLK = { on: null, q: [], then: null, n: 0 };
function cardsAll(list, then) {
  if (!NET.live) { cards(list, then); return; } const id = (ME.pid || 0) + '-' + ++TLK.n + '-' + (now() | 0); TLK.then = { k: list[0][1], f: then, list, t: 0 }; snd.warm(list.map(c => c[1])); if (NET.guest) NET.tell('cu', 'talk', id, list); else cardsOpen(id, list);
}
function cardsOpen(id, list) { // host
  const k = list[0][1]; if (TLK.on && TLK.on.list[0][1] === k || TLK.q.some(q => q[1][0][1] === k)) return; if (cutSync()) { TLK.q.push([id, list]); return; } // two of you talked to him at once: one talk is enough
  const at = Math.round(NET.time() + clamp(NET.rtt * .7 + 130, 250, 1000)); TEAM.sync(); NET.all('cu', 'tk', id, list, at, 0); cardsStart(id, list, at, 0);
}
function cardsStart(id, list, at, i) { // everybody
  const back = cutBack(); snd.hush(); if (radioOn > 0) radioOff(); TLK.on = { id, list, at, i, back, up: 0, next: [], skip: [] }; snd.warm(list.map(c => c[1])); seq = { list, i, then() { } }; setMode('cards', 'cards'); $('ctitle').textContent = $('ctext').textContent = $('cnum').textContent = ''; $('cface').innerHTML = faceOf(list[i][0]); cardsShow([], []);
}
function cardsNew() { TLK.on.up = 0; TLK.on.next = []; } // the next line is coming
const cardsLong = c => { const v = c[2] ? 0 : snd.dur(c[1]); return (v ? v + 1.1 : 1.8 + c[1].length * .062) * 1000; };
function cardsTick(dt) {
  const w = TLK.then; if (w && NET.live && !(TLK.on && TLK.on.list[0][1] === w.k) && !cutSync() && (w.t += dt) > 5) { TLK.then = null; cards(w.list, w.f); return; } // nothing came back
  const C = TLK.on; if (!C) return; if (!NET.live) { TLK.on = null; cardsShow([], []); if (w) { TLK.then = null; seq.then = w.f; if (!C.up) card(); } else { snd.hush(); seq = null; cutFore(C.back); } return; } // everybody else left
  const L = NET.guest && NET.links[0]; if (L && L.off === null) return; const t = NET.time() - C.at; if (t >= 0 && !C.up) { C.up = 1; seq.i = C.i; card(); cardsShow(C.next, C.skip); $('cnext').focus({ preventScroll: true }); }
  if (NET.guest) return; const all = l => ALL.every(q => l.includes(q.pid || 0)); if (all(C.skip)) { cardsOver(); return; } if (C.up && (t > cardsLong(C.list[C.i]) || all([...C.next, ...C.skip]))) { if (C.i + 1 >= C.list.length) { cardsOver(); return; } C.i++; C.at = Math.round(NET.time() + clamp(NET.rtt * .6 + 40, 60, 700)); cardsNew(); NET.all('cu', 'tc', C.id, C.i, C.at); cardsShow(C.next, C.skip); }
}
function cardsOver() { NET.all('cu', 'te', TLK.on.id); cardsEnd(); }
function cardsEnd() { const C = TLK.on, w = TLK.then; TLK.on = null; snd.hush(); seq = null; cardsShow([], []); if (w && w.k === C.list[0][1]) { TLK.then = null; setMode('play'); ME.safe = Math.max(ME.safe || 0, 2.5); w.f(); } else cutFore(C.back); }
function cardsPress(w) { // Next or Skip, while it's for everybody
  const C = TLK.on; if (!C || !NET.live) return false; if (!C.up || C[w].includes(ME.pid || 0)) return true; snd.play('click'); if (NET.guest) { const l = { next: C.next, skip: C.skip }; l[w] = [...l[w], ME.pid]; cardsShow(l.next, l.skip); NET.tell('cu', 'tv', C.id, 0, [w, C.i]); } else cardsVote(w, ME.pid || 0); return true;
}
function cardsVote(w, pid) { const C = TLK.on; if (C[w].includes(pid)) return; C[w].push(pid); NET.all('cu', 'tn', C.id, C.next, C.skip); cardsShow(C.next, C.skip); }
function cardsShow(next, skip) { // who's ready
  const C = TLK.on, e = $('cready'), me = ME.pid || 0, n = ALL.length; if (!C) { e.hidden = true; $('cnext').disabled = $('cskip').disabled = false; $('cskip').textContent = 'Skip'; return; } C.next = next; C.skip = skip; const rd = ALL.filter(q => next.includes(q.pid || 0) || skip.includes(q.pid || 0)).length, sk = ALL.filter(q => skip.includes(q.pid || 0)).length;
  $('cnext').textContent = (C.i === C.list.length - 1 ? 'Go' : 'Next') + (rd ? ` ${rd}/${n}` : ''); $('cskip').textContent = 'Skip' + (sk ? ` ${sk}/${n}` : ''); $('cnext').disabled = next.includes(me) || skip.includes(me); $('cskip').disabled = skip.includes(me); const l = ALL.filter(q => q !== ME && !next.includes(q.pid || 0) && !skip.includes(q.pid || 0)).map(q => q.name); e.hidden = false; e.textContent = $('cnext').disabled && l.length ? 'Waiting for ' + listOf(l) + '. It goes on by itself, too.' : 'You’re all hearing this.';
}
const cutTop = () => st.hm + (tale().out && st.hm === HOMES.length - 1 ? 1 : 0), cutPicked = () => CUT.pick >= 0 ? Math.min(CUT.pick, cutTop()) : cutTop(); // which one you're about to watch again, on the pause screen
function cutPicker() { const i = cutPicked(), n = cutTop(); return `<div class="cutpick"><button data-cp="-1" aria-label="The one before"${i ? '' : ' disabled'}>&lsaquo;</button><button data-cut="${i}">Watch ${i > 13 ? 'the ending' : 'chapter ' + (i + 1)} again</button><button data-cp="1" aria-label="The next one"${i < n ? '' : ' disabled'}>&rsaquo;</button></div>`; }
function cutKey(e) { if (e.repeat) return; if (e.key === 'Escape') { e.preventDefault(); cutSkip(); } else if ([' ', 'Enter', 'ArrowRight'].includes(e.key) || /^[edf]$/i.test(e.key)) { e.preventDefault(); cutNext(); } }
function cutInit() { if (document.fonts) for (const f of ['600', '700', 'italic 800']) document.fonts.load(f + ' 20px "Saira Condensed"', 'Aa').catch(() => { }); $('cutcv').addEventListener('pointerdown', e => { e.preventDefault(); snd.start(); cutNext(); }); $('cutskip').onclick = e => { e.stopPropagation(); cutSkip(); }; $('p-you').addEventListener('click', e => { const b = e.target.closest('[data-cut],[data-cp]'); if (!b) return; if (b.dataset.cp) { CUT.pick = clamp(cutPicked() + +b.dataset.cp, 0, cutTop()); snd.play('click'); drawPause(); return; } const id = +b.dataset.cut; CUT.pick = id; cutscene(id > 13 ? 'end' : id, () => pause()); }); }
document.readyState === 'loading' ? addEventListener('DOMContentLoaded', cutInit) : cutInit();
