// REDLINE - all the sound. The recordings are in sfx.js, and this decides what you hear: how far away it is, what's in the way,
// which room you're in, what the ground is made of and what your engine is doing. Until the recordings are in, simple made-up sounds fill in.
const snd = { ctx: null, vol: .7, voice: true };
const gunSound = g => g.sup ? 'pip' : 'g:' + g.id; // every gun has its own shot, see GUNSND
{
  let A, out, ear, nz, mus, room, rsend;
  const N = (t, f, q, v, d, type = 'lowpass', f2) => { const s = A.createBufferSource(), k = A.createGain(), b = A.createBiquadFilter(); s.buffer = nz; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); b.Q.value = q; k.gain.setValueAtTime(v, t); k.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b).connect(k).connect(snd.bus); s.start(t, Math.random()); s.stop(t + d + .02); };
  const O = (t, f, f2, v, d, type = 'sine') => { const o = A.createOscillator(), k = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); k.gain.setValueAtTime(v, t); k.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(k).connect(snd.bus); o.start(t); o.stop(t + d + .02); };
  const S = {
    pistol: (t, v) => { N(t, 3800, .5, .55 * v, .16, 'lowpass', 400); O(t, 190, 50, .5 * v, .12, 'triangle'); }, smg: (t, v) => { N(t, 4600, .5, .4 * v, .09, 'lowpass', 700); O(t, 230, 70, .3 * v, .07, 'triangle'); },
    revolver: (t, v) => { N(t, 3000, .5, .8 * v, .26, 'lowpass', 260); O(t, 150, 38, .75 * v, .2, 'triangle'); },
    shotgun: (t, v) => { N(t, 2600, .4, .9 * v, .34, 'lowpass', 200); O(t, 120, 34, .8 * v, .22, 'triangle'); }, rifle: (t, v) => { N(t, 5200, .5, .55 * v, .18, 'lowpass', 350); O(t, 160, 44, .5 * v, .13, 'triangle'); },
    whoosh: (t, v) => { N(t, 700, .8, .8 * v, .55, 'bandpass', 2600); O(t, 120, 60, .4 * v, .3, 'triangle'); }, flame: (t, v) => N(t, 620, .7, .26 * v, .13, 'bandpass', 260), boing: (t, v) => { O(t, 300, 720, .3 * v, .1, 'triangle'); N(t, 2600, .8, .3 * v, .07, 'lowpass', 500); }, tick: (t, v) => O(t, 1100, 700, .1 * v, .05, 'triangle'),
    laser: (t, v) => { O(t, 1800, 240, .2 * v, .16, 'sawtooth'); O(t, 2700, 500, .08 * v, .1, 'square'); }, mini: (t, v) => { N(t, 4200, .5, .34 * v, .06, 'lowpass', 800); O(t, 210, 80, .24 * v, .05, 'triangle'); }, spin: (t, v) => O(t, 170, 230, .05 * v, .1, 'sawtooth'), rail: (t, v) => { O(t, 2600, 50, .32 * v, .4, 'sawtooth'); N(t, 5200, .5, .8 * v, .32, 'highpass'); O(t, 74, 28, 1 * v, .5); },
    pip: (t, v) => { N(t, 2300, 1.2, .16 * v, .07, 'bandpass', 900); O(t, 240, 90, .08 * v, .05, 'triangle'); }, twang: (t, v) => { O(t, 210, 120, .3 * v, .16, 'triangle'); N(t, 1800, 2, .14 * v, .08, 'bandpass'); }, thump: (t, v) => { O(t, 130, 48, .6 * v, .2, 'triangle'); N(t, 700, 1, .35 * v, .15); }, clang: (t, v) => { O(t, 1500, 1320, .14 * v, .22, 'triangle'); O(t, 2210, 2100, .08 * v, .16, 'triangle'); },
    drill: (t, v) => { O(t, 150, 176, .1 * v, .56, 'sawtooth'); O(t, 302, 340, .05 * v, .56, 'square'); N(t, 3400, 2, .12 * v, .5, 'bandpass'); }, glass: (t, v) => { N(t, 5200, 3, .4 * v, .25, 'highpass'); for (let i = 0; i < 6; i++) O(t + i * .035 + Math.random() * .03, 2200 + Math.random() * 3400, 1800, .07 * v, .14); }, door: (t, v) => { N(t, 700, 1, .22 * v, .12); O(t, 130, 70, .16 * v, .1); }, click: (t, v) => N(t, 3200, 4, .16 * v, .04, 'bandpass'),
    ring: (t, v) => { for (const d of [0, .42]) for (let i = 0; i < 9; i++) O(t + d + i * .034, i % 2 ? 1320 : 1660, i % 2 ? 1310 : 1650, .13 * v, .05, 'triangle'); }, pick: (t, v) => { N(t, 1800, 4, .3 * v, .05, 'bandpass'); N(t + .12, 900, 3, .25 * v, .07, 'bandpass'); O(t + .3, 440, 440, .05 * v, .4, 'sine'); }, hang: (t, v) => { N(t, 1500, 3, .32 * v, .06, 'bandpass'); O(t + .18, 480, 480, .05 * v, .28, 'sine'); O(t + .56, 480, 480, .05 * v, .28, 'sine'); },
    paper: (t, v) => { for (let i = 0; i < 4; i++) N(t + i * .06, 3600 + i * 700, 1.5, .16 * v, .08, 'bandpass'); O(t + .3, 523, 523, .07 * v, .16, 'triangle'); O(t + .44, 784, 784, .07 * v, .3, 'triangle'); }, lift: (t, v) => { O(t, 62, 88, .34 * v, 1.3, 'sawtooth'); N(t, 300, 1, .2 * v, 1.4, 'lowpass', 160); N(t + 1.35, 900, 2, .4 * v, .12, 'bandpass'); },
    reload: (t, v) => { N(t, 2400, 4, .25 * v, .05, 'bandpass'); N(t + .35, 1700, 4, .3 * v, .07, 'bandpass'); N(t + .8, 2800, 4, .3 * v, .05, 'bandpass'); }, thud: (t, v) => { N(t, 420, 1, .5 * v, .14); O(t, 110, 42, .5 * v, .14); }, swing: (t, v) => N(t, 900, 1, .1 * v, .14, 'bandpass', 2400),
    crash: (t, v) => { N(t, 1500, .7, .6 * v, .3, 'lowpass', 200); O(t, 90, 38, .5 * v, .2, 'square'); N(t + .05, 3600, 3, .16 * v, .3, 'highpass'); }, boom: (t, v) => { N(t, 1200, .3, 1.2 * v, 1.3, 'lowpass', 50); O(t, 80, 22, 1.1 * v, .8); }, hit: (t, v) => { N(t, 600, 1, .4 * v, .1); O(t, 150, 60, .3 * v, .1); },
    skid: (t, v) => { N(t, 1900, 5, .22 * v, .55, 'bandpass', 1100); O(t, 720, 430, .05 * v, .5, 'sawtooth'); },
    zap: (t, v) => { for (let i = 0; i < 9; i++) { N(t + i * .045, 3200, 2, .3 * v, .03, 'bandpass'); O(t + i * .045, 95, 70, .16 * v, .03, 'square'); } }, cuffs: (t, v) => { for (const d of [0, .07, .3, .37]) N(t + d, 4200, 6, .4 * v, .04, 'bandpass'); O(t + .5, 147, 98, .35 * v, 1.2, 'triangle'); },
    grab: (t, v) => { N(t, 2600, 2, .16 * v, .05, 'bandpass'); O(t, 900 + Math.random() * 500, 1500, .07 * v, .07, 'triangle'); },
    cash: (t, v) => { O(t, 1180, 1180, .1 * v, .1, 'triangle'); O(t + .07, 1570, 1570, .1 * v, .2, 'triangle'); }, kia: (t, v) => { O(t, 98, 41, .9 * v, 2.6, 'triangle'); O(t, 147, 61, .35 * v, 2.2, 'sawtooth'); N(t, 500, .5, .7 * v, 2, 'lowpass', 60); }, go: (t, v) => [147, 147, 220].forEach((f, i) => O(t + i * .14, f, f, .2 * v, i === 2 ? .7 : .12, 'sawtooth')), fail: (t, v) => [196, 185, 147].forEach((f, i) => O(t + i * .22, f, f * .97, .2 * v, .5, 'triangle')), up: (t, v) => { O(t, 150, 150, .16 * v, .14, 'sawtooth'); O(t + .12, 224, 224, .14 * v, .22, 'sawtooth'); }, win: (t, v) => [220, 277, 330, 440].forEach((f, i) => O(t + i * .13, f, f, .16 * v, .5, 'triangle')), gasp: (t, v) => N(t, 1600, 5, .24 * v, .2, 'bandpass', 2600),
    horn: (t, v) => { O(t, 370, 368, .09 * v, .35, 'square'); O(t, 440, 438, .09 * v, .35, 'square'); }, msg: (t, v) => { O(t, 660, 660, .07 * v, .09, 'square'); O(t + .13, 660, 660, .07 * v, .09, 'square'); }, alarm: (t, v) => O(t, 1040, 780, .1 * v, .3, 'square'), static: (t, v) => N(t, 2600, .8, .12 * v, .28, 'bandpass'),
  };
  /* ---------- the recordings ---------- */
  let BUF = null, MAP = null, busy = 0; const last = {}, when = {};
  const bankIn = () => { // unpack them once, after the first click
    if (busy || !A || !window.SOUNDS) return; busy = 1; const raw = atob(SOUNDS.d), u = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) u[i] = raw.charCodeAt(i); SOUNDS.d = '';
    A.decodeAudioData(u.buffer, b => { BUF = b; MAP = SOUNDS.m; snd.ready = 1; }, () => { });
  };
  // [which recording, how fast, how loud]
  const GUNSND = {
    pistol: ['pistol'], pocket: ['small', 1.04], revolver: ['revolver', 1.06], sawed: ['shotgun', 1.14, .95], burst: ['pistol', 1.12, .9], machine: ['smg', 1.12, .9], cannon: ['revolver', .82, 1.12], double: ['shotgun', .93, 1.05], smg: ['smg'], shotgun: ['shotgun'], crossbow: ['twang'], pdw: ['smg', 1.24, .85], carbine: ['rifle', 1.12, .95], rifle: ['rifle'],
    autoshot: ['shotgun', 1.1, .85], marksman: ['sniper', 1.06, .92], lmg: ['lmg'], launcher: ['thump'], fang: ['revolver', .97], harpoon: ['twang', .7, 1.25], gold: ['revolver', 1.17], plink: ['small', .86, .95], nail: ['nail'], flare: ['whoosh', 1.4, .7], duals: ['pistol', 1.05], lever: ['rifle', .9, 1.05], tommy: ['lmg', 1.22, .9], bull: ['rifle', 1.06], slug: ['shotgun', .84, 1.1], bouncer: ['boing'],
    dragon: ['flame'], cowboy: ['revolver', 1.02], raygun: ['laser'], mini: ['mini'], riot: ['thump', 1.16, .9], battle: ['rifle', .84, 1.12], smart: ['pistol', 1.24, .85], whisper: ['pip', .8, 1.4], rocket: ['whoosh', .86, 1.15], storm: ['shotgun', 1.03, .9], rail: ['rail'],
  };
  const FAR = { boom: 1900, rail: 1500, sniper: 1500, revolver: 1200, shotgun: 1200, rifle: 1200, lmg: 1150, pistol: 1100, small: 950, smg: 1050, mini: 1000, laser: 700, whoosh: 900, thump: 700, crash: 950, smash: 700, bump: 560, glass: 700, clang: 640, alarm: 1100, horn: 900, scream: 760, pip: 260, nail: 240, twang: 260, ring: 700, whiz: 200, thunder: 9e9 }; // how far you can hear it. Everything else carries 620
  const SAME = new Set(['click', 'win', 'up', 'fail', 'go', 'kia', 'msg', 'cash', 'ring', 'alarm', 'pick', 'hang', 'heart', 'dry', 'thunder', 'coin']), ALIAS = { reload: 'magout', hitp: 'hit' };
  let live0 = 0; const you = () => WATCH || P;
  function hear(n, o = {}) { // play one recording. x, y = where it is, v = volume, r = speed, at = seconds from now
    const l = MAP && MAP[n]; if (!l || !BUF || A.state !== 'running') return false; const now = A.currentTime; if (!o.at && now - (when[n] || -9) < .018 || live0 > 40) return true; if (!o.at) when[n] = now;
    const i = l.length > 1 ? ((last[n] || 0) + 1 + (Math.random() * (l.length - 1) | 0)) % l.length : 0; last[n] = i; const [off, dur, g] = l[i]; let v = g * (o.v === undefined ? 1 : o.v), cut = o.cut || 0, pan = o.pan || 0, near = 1;
    if (o.x !== undefined) {
      const u = you(), dx = o.x - u.x, dy = o.y - u.y, d = Math.hypot(dx, dy), R0 = o.far || FAR[n] || 620, k = 1 - d / R0; if (k <= .02) return true; v *= k * k; pan = d < 24 ? 0 : clamp(dx / 460, -.8, .8); near = k; const c = 800 + 17000 * Math.pow(k, 2.2); if (c < 13000) cut = c;
      if (d > 46 && d < 1400 && !los(u.x, u.y, o.x, o.y, isOpaque)) { v *= .6; cut = Math.min(cut || 9e9, 950); }
    }
    if (v < .004) return true; const s = A.createBufferSource(), k = A.createGain(); let e = s; s.buffer = BUF; const rate = (o.r || 1) * (SAME.has(n) ? 1 : .955 + Math.random() * .09); s.playbackRate.value = rate; k.gain.value = v;
    if (cut) { const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = .4; e.connect(f); e = f; } e.connect(k); e = k; if (pan && A.createStereoPanner) { const p = A.createStereoPanner(); p.pan.value = pan; e.connect(p); e = p; } e.connect(out); if (indoor > .4 && !SAME.has(n)) e.connect(rsend);
    live0++; s.onended = () => { live0--; }; s.start(now + (o.at || 0), off, dur); return true;
  }
  snd.near = (n, x, y, v, r, at) => { if (A) hear(n, { x, y, v, r, at }); }; // only on this device. snd.play is the one your friends hear too
  const flame = { t: 0, x: 0, y: 0 }, caseT = { t: 0 };
  function gunShot(id, x, y) {
    const q = GUNSND[id] || ['pistol'], g = gunOf(id); if (id === 'dragon') { flame.t = A.currentTime + .14; const u = you(); flame.x = x === undefined ? u.x : x; flame.y = y === undefined ? u.y : y; return true; }
    const ok = hear(q[0], { x, y, r: q[1], v: q[2] }); if (ok && x === undefined && g && !g.bow && !g.odd && !g.pellets && !/revolver|sniper/.test(q[0]) && A.currentTime - caseT.t > .1) { caseT.t = A.currentTime; hear('casing', { at: .3 + Math.random() * .12, v: indoor > .5 ? 1 : .7 }); } if (ok && x === undefined && (id === 'shotgun' || id === 'slug' || id === 'lever' || id === 'marksman' || id === 'whisper')) hear('rack', { at: .36, v: .7 }); return ok;
  }
  snd.play = (n, x, y) => {
    if (!A || A.state !== 'running') return; if (n[1] === ':') { const id = n.slice(2); if (MAP) { gunShot(id, x, y); return; } const g = gunOf(id); n = g && g.snd || id; if (!S[n]) n = 'pistol'; } else if (MAP && hear(ALIAS[n] || n, { x, y })) { if (n === 'boom') { const u = you(), d = x === undefined ? 0 : Math.hypot(x - u.x, y - u.y); if (d < 190) { ear.frequency.cancelScheduledValues(A.currentTime); ear.frequency.setValueAtTime(520 + d * 6, A.currentTime); ear.frequency.exponentialRampToValueAtTime(20000, A.currentTime + 2.2); } } return; } // a blast close by leaves your ears ringing for a bit
    if (!S[n]) return; let v = 1; if (x !== undefined) { v = 1 - Math.hypot(x - you().x, y - you().y) / 620; if (v <= .02) return; v *= v; } S[n](A.currentTime, v);
  };

  /* ---------- things that keep going: weather, engines, sirens ---------- */
  const LOOPS = {};
  function keep(k, n, v, r = 1, cut = 18000, pan = 0) { // k = a name for this one, so two sirens can run at once. Starts when you can hear it and stops when you can't
    let q = LOOPS[k]; const t = A.currentTime; if (q && q.n !== n) { drop(k); q = null; } if (v < .0015) { if (q) { q.g.gain.setTargetAtTime(0, t, .1); if ((q.idle = q.idle || t) < t - 2.5) drop(k); } return; }
    if (!q) { const l = MAP[n][0], s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(), p = A.createStereoPanner ? A.createStereoPanner() : null; s.buffer = BUF; s.loop = true; s.loopStart = l[0]; s.loopEnd = l[0] + l[1]; f.type = 'lowpass'; f.Q.value = .3; f.frequency.value = cut; g.gain.value = 0; s.connect(f).connect(g); if (p) { g.connect(p); p.connect(out); } else g.connect(out); s.playbackRate.value = r; s.start(t, l[0] + Math.random() * l[1] * .9); q = LOOPS[k] = { n, s, f, g, p, w: l[2] }; }
    q.idle = 0; q.g.gain.setTargetAtTime(v * q.w, t, .07); q.s.playbackRate.setTargetAtTime(r, t, .04); q.f.frequency.setTargetAtTime(cut, t, .08); if (q.p) q.p.pan.setTargetAtTime(pan, t, .06);
  }
  function drop(k) { const q = LOOPS[k]; if (!q) return; const t = A.currentTime; q.g.gain.cancelScheduledValues(t); q.g.gain.setTargetAtTime(0, t, .03); try { q.s.stop(t + .2); } catch (e) { } delete LOOPS[k]; }
  const at3 = (x, y, R0) => { const u = you(), dx = x - u.x, d = Math.hypot(dx, y - u.y), k = Math.max(0, 1 - d / R0); return { d, k: k * k, pan: d < 24 ? 0 : clamp(dx / 460, -.8, .8), cut: 900 + 16000 * Math.pow(k, 1.8) }; };

  // what's under the hood. [idle, redline, gears, how loud]
  const MOTOR = { i4: [820, 6300, 5, .9], i6: [820, 6900, 6, 1], v8: [700, 5900, 5, 1.1], v12: [1050, 8600, 7, 1.05], dsl: [640, 2900, 6, 1.1], ev: [0, 1, 1, .7] }, RPMS = { i4: [1500, 4600], i6: [1500, 5200], v8: [1200, 4200], v12: [1900, 6800], dsl: [900, 2300] };
  const HOOD = {}; for (const [k, l] of Object.entries({ i4: 'junker pip hatch sedan wagon taxi buggy', i6: 'coupe sport rs drift rally conv roadster gt', v8: 'muscle low monster suv lux king stunt limo police pursuit jeep iron pickup crew', v12: 'super hyper viper lm eclipse zero gold1 jet', dsl: 'van camper mover washvan tow garbage armor swat bus apc nomad', ev: 'hush' })) for (const t of l.split(' ')) HOOD[t] = k;
  const EN = new WeakMap();
  function motor(c, dt) { // revs, from how fast you're going and which gear that would be
    let e = EN.get(c); if (!e) EN.set(c, e = { g: 0, r: .1, up: 0 }); const m = MOTOR[HOOD[c.type] || 'i4'], v = Math.abs(c.f === undefined ? Math.hypot(c.vx, c.vy) : c.f), top = 1 / (1 / c.max + .15 / c.acc), n = m[2], hi = i => top * Math.pow((i + 1) / n, .82) * 1.03; e.up -= dt;
    if (e.g < n - 1 && v > hi(e.g) * .96) { e.g++; e.up = .16; } else if (e.g > 0 && v < hi(e.g - 1) * .72) e.g--; const thr = Math.max(0, Math.abs(c.thr || 0)); let r = clamp(v / hi(e.g), 0, 1.04); if (thr && e.g === 0) r = Math.max(r, .34 * thr); if (e.up > 0) r *= .82; e.r += (r - e.r) * (1 - Math.exp(-dt * (r > e.r ? 9 : 6))); e.thr = (e.thr || 0) + (thr * (e.up > 0 ? .2 : 1) - (e.thr || 0)) * (1 - Math.exp(-dt * 12)); return e;
  }
  function engine(k, c, dt, v0, dop, cut0, pan) { // two recordings, low and high revs, blended
    const h = HOOD[c.type] || 'i4', m = MOTOR[h], e = motor(c, dt), load = e.thr, bad = c.dent > .6 && Math.random() < .12 ? .35 : 1;
    if (h === 'ev') { keep(k + 'a', 'e_ev_lo', v0 * (.12 + e.r * .5 + load * .3) * m[3], (.35 + e.r * 1.7) * dop, Math.min(cut0, 6000), pan); keep(k + 'b', 'e_ev_lo', 0); return; }
    const rpm = m[0] + e.r * (m[1] - m[0]), [a, b] = RPMS[h], w = clamp((rpm - a * 1.3) / (b * .8 - a * 1.3), 0, 1), vol = v0 * m[3] * bad * (.34 + load * .5 + e.r * .3), cut = Math.min(cut0, 700 + load * 5200 + e.r * 3400);
    keep(k + 'a', 'e_' + h + '_lo', vol * Math.cos(w * Math.PI / 2), rpm / a * dop, cut, pan); keep(k + 'b', 'e_' + h + '_hi', vol * Math.sin(w * Math.PI / 2) * .85, rpm / b * dop, cut, pan);
  }

  const FLOOR = {}; for (const [k, l] of Object.entries({ grass: 'GRASS', sand: 'SAND', wood: 'WOOD OAK', carpet: 'RED BLUE', tile: 'TILE WHITE MARBLE', metal: 'STEEL' })) for (const g of l.split(' ')) FLOOR[G[g]] = k; // the rest is concrete
  const step = (p, v) => { const k = FLOOR[ground[idx(p.x / T | 0, p.y / T | 0)]] || 'concrete', me = p === you(); hear('st_' + k, me ? { v } : { x: p.x, y: p.y, v, far: 260 }); if (indoor < .5 && mood.wet > .35 && !bAt(p.x, p.y)) hear('st_wet', me ? { v: v * mood.wet } : { x: p.x, y: p.y, v: v * .6, far: 200 }); };
  const wn = { t: 0, sea: 0, green: 0, crowd: 0, fire: null, pan: 0 }; let vox = [], T0 = { birds: 3, dog: 9, thunder: 20, heart: 0, alarm: 0, shell: 0 }, rl = 0, walk0 = 0;
  function around(u) { // twice a second: is there water, grass, a crowd or a fire near you?
    let sea = 0, pan = 0, gr = 0; const tx = u.x / T | 0, ty = u.y / T | 0; for (let a = 0; a < 12; a++) { const c = Math.cos(a / 12 * TAU), s = Math.sin(a / 12 * TAU); for (const r of [3, 8, 14, 22, 32]) { const x = tx + c * r | 0, y = ty + s * r | 0; if (!inMap(x, y)) continue; const q = ground[idx(x, y)]; if (q === G.WATER) { const n = (r < 9 ? .5 : 1) * (1 - r / 40); if (r > 7) sea += n; pan += c * n; } if (q === G.GRASS) gr++; } }
    wn.sea = clamp(sea / 7, 0, 1); wn.pan = clamp(pan / 5, -.6, .6); wn.green = clamp(gr / 26, 0, 1); const b = inB(); wn.crowd = 0; if (b) for (const p of people) if (!p.dead && p.kind !== 'cop' && Math.hypot(p.x - u.x, p.y - u.y) < 330 && (p.b === b.id || b.deep)) wn.crowd++;
    wn.fire = null; let bd = 260; for (const c of cars) if (c.fire || c.boom && c.t > 25) { const d = Math.hypot(c.x - u.x, c.y - u.y); if (d < bd) { bd = d; wn.fire = { x: c.x, y: c.y, v: 1 }; } } for (const p of near.props || []) if (p.k === 'barrel' && !p.down) { const d = Math.hypot(p.x - u.x, p.y - u.y); if (d < bd * .7) { bd = d; wn.fire = { x: p.x, y: p.y, v: .4 }; } }
  }
  function world_(dt, on) { // everything you hear without anybody pressing a button
    const u = you(), c = on ? u.car : null, inn = indoor, deep = on && deepAt(u), outd = (1 - inn * .86) * (deep ? 0 : 1), hush = snd.talk ? .6 : 1, quiet = on ? 1 : .5; if ((wn.t -= dt) < 0) { wn.t = .5; around(u); }
    const wall = inn > .5 ? 620 : 18000, wet = on ? mood.wet : .7, nite = on ? mood.night : 1;
    keep('rain', 'rain', wet * .24 * (1 - inn * .55) * (deep ? 0 : 1) * hush * quiet * (c ? .7 : 1), 1, inn > .5 ? 780 : c ? 5200 : 15000); keep('city', 'city', (deep ? .1 : .15) * (1 - inn * .45) * hush * quiet, deep ? .7 : 1, inn > .5 ? 300 : 1600); keep('wind', 'wind', outd * (.03 + wn.sea * .1 + wet * .05) * hush, 1, wall);
    keep('sea', 'waves', outd * wn.sea * .5 * hush, 1, wall, wn.pan); keep('night', 'night', outd * nite * (1 - wet * .85) * (.05 + wn.green * .32) * hush, 1, wall); keep('crowd', 'crowd', on && inn > .5 && wn.crowd > 3 ? clamp(wn.crowd / 16, 0, 1) * .4 * hush : 0);
    if (wn.fire && on) { const q = at3(wn.fire.x, wn.fire.y, 300); keep('fire', 'fire', q.k * wn.fire.v * outd, 1, q.cut, q.pan); } else keep('fire', 'fire', 0);
    { const f = flame.t > A.currentTime, q = f ? at3(flame.x, flame.y, 700) : 0; keep('flame', 'flame', f ? q.k * 1.1 : 0, 1, f ? q.cut : 9000, f ? q.pan : 0); } keep('spin', 'spin', on && P.spun > .02 && P.gun === 'mini' ? .5 + P.spun * .4 : 0, .5 + (P.spun || 0) * .8);
    // your car, then the three nearest others
    if (c && !c.boom) { const v = Math.hypot(c.vx, c.vy), sl = Math.max(0, (c.slip || 0) - 42) / 170; engine('me', c, dt, .44 * hush, 1, 18000, 0); keep('roll', 'roll', Math.pow(clamp(v / 460, 0, 1.2), 1.3) * .5, .75 + v / 620); keep('spray', 'spray', wet * clamp(v / 380, 0, 1) * .4, .9 + v / 900); keep('skid', 'skid', v > 40 ? clamp(sl + (c.brake && v > 90 ? .25 : 0), 0, 1) * .62 * (1 - wet * .45) : 0, .82 + clamp(v / 700, 0, .5)); }
    else { for (const k of ['mea', 'meb', 'roll', 'spray', 'skid']) if (LOOPS[k]) keep(k, LOOPS[k].n, 0); }
    const l = on && !deep ? cars.filter(q => q !== c && !q.boom && (Math.hypot(q.vx, q.vy) > 6 || q.ai && !q.parked)).map(q => [Math.hypot(q.x - u.x, q.y - u.y), q]).filter(q => q[0] < 430).sort((a, b) => a[0] - b[0]).slice(0, 3).map(q => q[1]) : [];
    for (let i = 0; i < 3; i++) if (vox[i] && !l.includes(vox[i])) { vox[i] = null; for (const s of 'ab') drop('v' + i + s); } for (const q of l) if (!vox.includes(q)) { const i = [0, 1, 2].find(i => !vox[i]); if (i !== undefined) vox[i] = q; }
    for (let i = 0; i < 3; i++) { const q = vox[i]; if (!q) continue; const w = at3(q.x, q.y, 430), dx = (q.x - u.x) / (w.d || 1), dy = (q.y - u.y) / (w.d || 1), rel = (q.vx - (c ? c.vx : 0)) * dx + (q.vy - (c ? c.vy : 0)) * dy; engine('v' + i, q, dt, w.k * .34 * (1 - inn * .75) * hush, clamp(1 - rel / 1500, .8, 1.25), Math.min(w.cut, inn > .5 ? 500 : 5200), w.pan); }
    // sirens: the closest one yelps at you, the next one wails behind it
    const sq = on && heat > 0 ? cars.filter(q => q.cop && !q.boom && !(q.patrol && unseen)).map(q => [Math.hypot(q.x - u.x, q.y - u.y), q]).filter(q => q[0] < 1500).sort((a, b) => a[0] - b[0]).slice(0, 2) : [];
    for (let i = 0; i < 2; i++) { const q = sq[i]; if (!q) { if (LOOPS['s' + i]) keep('s' + i, LOOPS['s' + i].n, 0); continue; } const w = at3(q[1].x, q[1].y, 1500), nm = i === 0 && (LOOPS.s0 && LOOPS.s0.n === 'yelp' ? w.d < 420 : w.d < 300) ? 'yelp' : 'siren', dx = (q[1].x - u.x) / (w.d || 1), dy = (q[1].y - u.y) / (w.d || 1), rel = (q[1].vx - (c ? c.vx : 0)) * dx + (q[1].vy - (c ? c.vy : 0)) * dy; keep('s' + i, nm, (w.k * .5 + .02) * (i ? .6 : 1) * (1 - inn * .55) * hush, clamp(1 - rel / 1700, .85, 1.18) * (i ? .94 : 1), Math.min(w.cut, inn > .5 ? 900 : 9000), w.pan); }
    { const h = on && live() && H.heli, w = h ? at3(h.x, h.y, 1100) : 0; keep('heli', 'heli', h ? w.k * .9 * (1 - inn * .5) : 0, 1.05, h ? Math.max(500, w.cut * (inn > .5 ? .1 : .6)) : 4000, h ? w.pan : 0); }
    moving(on, u, inn);
    if (!on) return;
    // feet
    if (!c && !u.dead) { const s = u.sprint ? 34 : 26; if (Math.abs(u.walk - walk0) > s) { walk0 = u.walk; step(u, u.sprint ? 1.35 : .85); } } let n = 0; for (const p of people) { if (n > 4) break; if (p.dead || p.car || Math.abs(p.x - u.x) > 240 || Math.abs(p.y - u.y) > 240) continue; if (p.sf === undefined) p.sf = p.walk; if (p.walk - p.sf > 27) { p.sf = p.walk; n++; step(p, .8); } } for (const q of ALL) if (q !== u && !q.car && !q.dead) { if (q.sf === undefined || q.walk < q.sf) q.sf = q.walk; if (q.walk - q.sf > 28) { q.sf = q.walk; step(q, 1); } }
    // reloading: shells one at a time, or a fresh magazine right before you're done
    if (u === ME && ME.reload > 0) { const g = G0(), sh = g.pellets && !/dragon|storm|autoshot/.test(g.id) || /revolver|fang|cowboy|lever|cannon/.test(g.id) && g.id !== 'cannon'; if (!rl) { rl = 1; T0.shell = .3; } if (sh) { if ((T0.shell -= dt) < 0 && ME.reload > .3) { T0.shell = .3; hear('shell'); } if (rl === 1 && ME.reload < .16) { rl = 2; hear('rack'); } } else if (rl === 1 && ME.reload < .42) { rl = 2; hear('magin'); } } else rl = 0;
    if (!ME.dead && ME.hp < 34 && u === ME && (T0.heart -= dt) < 0) { T0.heart = .75 + ME.hp / 90; hear('heart', { v: 1 - ME.hp / 60 }); }
    if ((T0.alarm -= dt) < 0) { T0.alarm = .5; for (const b of buildings) if (b && b.alarm > 0) hear('alarm', { x: (b.x + b.w / 2) * T, y: (b.y + b.h / 2) * T, v: .8 }); }
    // the city, going on without you
    if ((T0.birds -= dt) < 0) { T0.birds = 3 + Math.random() * 8; if (outd > .5 && heat <= 0) { if (wn.sea > .25 && nite < .6 && Math.random() < .6) hear('gulls', { pan: Math.random() * 1.4 - .7, v: .5 + wn.sea * .5, cut: 6000 }); else if (mood.sun > .35 && nite < .4) hear('birds', { pan: Math.random() * 1.4 - .7, v: .35 + wn.green * .6 }); } }
    if ((T0.dog -= dt) < 0) { T0.dog = 14 + Math.random() * 26; if (outd > .5 && mood.sun < .5) { const pan = Math.random() * 1.4 - .7; if (Math.random() < .7) for (let i = 0; i < 2 + Math.random() * 3; i++) hear('dogs', { pan, v: .34, cut: 1300, at: i * (.36 + Math.random() * .16) }); else hear('horn', { pan, v: .16, cut: 1000 }); } }
    if ((T0.thunder -= dt) < 0) { T0.thunder = 28 + Math.random() * 50; if (wet > .55 && !deep) hear('thunder', { v: .3 + Math.random() * .5, cut: inn > .5 ? 300 : 900 + Math.random() * 1600, r: .8 + Math.random() * .3 }); }
  }
  function moving(on, u, inn) { // the train, the plane and the yacht, from outside and from on board
    const q = on && live() && moverAt(), lk = on && deepAt(u) ? (lvAt(u) || {}).key || '' : '', aboard = lk === 'trn' ? 'train' : lk === 'air3' ? 'plane' : '';
    for (const k of ['train', 'plane']) { let v = 0, w = { cut: 3000, pan: 0 }; if (aboard === k) { v = .3; w.cut = 620; } else if (q && q.k === k && q.x !== undefined) { const y = k === 'train' ? clamp(u.y, q.y - q.m.L, q.y) : q.y; w = at3(k === 'train' ? railX(y) : q.x, y, k === 'train' ? 1000 : 1600); v = w.k * .9; } keep(k, k, v, 1, Math.min(w.cut, 7000), w.pan); }
    keep('boat', 'e_dsl_lo', lk.startsWith('yac') ? .1 : 0, .7, 260);
  }
  snd.setVol = v => { snd.vol = v; if (clip) clip.volume = Math.min(1, v * 1.25); if (out) out.gain.value = v; };

  /* ---------- turning it on, and the music ---------- */
  snd.start = () => {
    if (A) { A.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; A = snd.ctx = new C(); out = snd.bus = A.createGain(); out.gain.value = snd.vol; const cp = A.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 5; cp.attack.value = .004; cp.release.value = .16; ear = A.createBiquadFilter(); ear.type = 'lowpass'; ear.Q.value = .2; ear.frequency.value = 20000; out.connect(ear).connect(cp).connect(A.destination);
    { const n = A.sampleRate * .7 | 0, b = A.createBuffer(2, n, A.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const t = i / A.sampleRate; y += ((Math.random() * 2 - 1) - y) * .42; d[i] = y * Math.exp(-t / .13) * (t < .006 ? 0 : 1); } for (const q of [.011, .019, .027, .041]) d[(q + c * .003) * A.sampleRate | 0] += .6; } room = A.createConvolver(); room.buffer = b; rsend = A.createGain(); rsend.gain.value = .3; rsend.connect(room).connect(out); } // how a room sounds
    bankIn();
    nz = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    mus = A.createGain(); mus.gain.value = 0; const mf = A.createBiquadFilter(); mf.type = 'bandpass'; mf.frequency.value = 900; mf.Q.value = .4; mus.connect(mf).connect(out); let st0 = 0, T0; // a slow, dusty beat for the car radio. It runs on the host's clock, so online you all hear the same beat
    const bass = [55, 0, 0, 55, 0, 65.4, 0, 0, 49, 0, 0, 49, 0, 0, 58.3, 0], ch = [[220, 261.6, 329.6], [196, 233.1, 293.7]]; const nt = (f, t, d2, v, ty) => { const o = A.createOscillator(), k = A.createGain(); o.type = ty; o.frequency.value = f; k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(v, t + .02); k.gain.exponentialRampToValueAtTime(.001, t + d2); o.connect(k).connect(mus); o.start(t); o.stop(t + d2 + .05); }, hat = (t, f, v, d2) => { const s = A.createBufferSource(), b = A.createBiquadFilter(), k = A.createGain(); s.buffer = nz; b.type = 'bandpass'; b.frequency.value = f; k.gain.setValueAtTime(v, t); k.gain.exponentialRampToValueAtTime(.001, t + d2); s.connect(b).connect(k).connect(mus); s.start(t, Math.random()); s.stop(t + d2 + .02); };
    setInterval(() => { if (A.state !== 'running') return; const z = A.currentTime - NET.time() / 1000; T0 = T0 === undefined || Math.abs(z - T0) > .2 ? z : T0 + (z - T0) * .02; const n0 = Math.ceil((A.currentTime - T0) / .17); if (st0 < n0 || st0 > n0 + 9) st0 = n0; while (T0 + st0 * .17 < A.currentTime + .25) { const next = T0 + st0 * .17, i = st0 % 16, bar = (st0 / 16 | 0) % 4; if (mus.gain.value > .01) { if (bass[i]) nt(bass[i] * (bar === 3 ? .89 : 1) * 2, next, .4, .5, 'triangle'); if (i === 0 || i === 7) nt(62, next, .2, .9, 'sine'); if (i === 4 || i === 12) hat(next, 1500, .5, .16); if (i % 2 === 0) hat(next, 7000, .12, .04); if (i === 2 || i === 10) for (const f of ch[bar % 2]) nt(f, next, .7, .09, 'triangle'); } st0++; } }, 80);
  };
  /* the music on a big night: 1 is quiet and creeping, 2 is moving, 3 is running for it */
  let lvl = 0, sg0 = null, sn = 0, si = 0; snd.score = n => { if (lvl === n) return; if (!lvl && n) { sn = 0; si = 0; } lvl = n; snd.scoring = n > 0; };
  setInterval(() => {
    if (!A || A.state !== 'running') return; if (!sg0) { sg0 = A.createGain(); sg0.gain.value = 0; sg0.connect(out); } sg0.gain.value += ((lvl ? [0, .3, .36, .42][lvl] : 0) * (snd.talk || document.hidden || mode !== 'play' ? .5 : 1) - sg0.gain.value) * .12; if (!lvl && sg0.gain.value < .004) return;
    const L = Math.max(1, lvl), step = [0, .172, .142, .115][L], nt = (f, t, d, v, ty, cut) => { const o = A.createOscillator(), k = A.createGain(), b = A.createBiquadFilter(); o.type = ty; o.frequency.value = f; b.type = 'lowpass'; b.frequency.setValueAtTime(cut, t); b.frequency.exponentialRampToValueAtTime(Math.max(90, cut * .3), t + d); k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(v, t + .008); k.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(b).connect(k).connect(sg0); o.start(t); o.stop(t + d + .03); }, hit = (t, f, v, d, ty = 'highpass') => { const q = A.createBufferSource(), b = A.createBiquadFilter(), k = A.createGain(); q.buffer = nz; b.type = ty; b.frequency.value = f; k.gain.setValueAtTime(v, t); k.gain.exponentialRampToValueAtTime(.0008, t + d); q.connect(b).connect(k).connect(sg0); q.start(t, Math.random()); q.stop(t + d + .02); }, kick = (t, v) => { const o = A.createOscillator(), k = A.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + .11); k.gain.setValueAtTime(v, t); k.gain.exponentialRampToValueAtTime(.0008, t + .2); o.connect(k).connect(sg0); o.start(t); o.stop(t + .24); };
    if (sn < A.currentTime) sn = A.currentTime + .02;
    while (sn < A.currentTime + .28) {
      const i = si % 16, bar = (si / 16 | 0) % 8, rt = [55, 55, 55, 55, 65.4, 65.4, 49, 51.9][bar], line = [0, null, 0, 0, null, 3, 0, null, 0, null, 7, 0, null, 6, 3, null][i];
      if (L === 1) { if (i === 0 || i === 10 || i === 6 && bar % 2) nt(rt, sn, .5, .8, 'triangle', 700); if (i % 4 === 2) hit(sn, 8000, .12, .04); if (i === 0 && bar % 2 === 0) nt(rt * 4 * 1.189, sn, 1.7, .14, 'sine', 2000); if (i === 8 && bar % 2) nt(rt * 4 * 1.414, sn, 1.4, .12, 'sine', 2000); }
      else { if (line !== null) nt(rt * 2 ** (line / 12) * (L === 3 && i % 4 === 3 ? 2 : 1), sn, step * 1.5, L === 3 ? .5 : .42, 'sawtooth', L === 3 ? 900 + i * 40 : 620); if (L === 3 ? i % 4 === 0 : i === 0 || i === 8 || i === 11) kick(sn, .95); if (i === 4 || i === 12) { hit(sn, 1700, .4, .14, 'bandpass'); hit(sn, 5200, .16, .1); } if (L === 3 || i % 2 === 0) hit(sn, 8200, i % 4 === 2 ? .2 : .1, .035); if (i === 0 && bar % 2 === 0) for (const q of [1, 1.189, 1.498]) nt(rt * 4 * q, sn, step * 14, .07, 'sawtooth', L === 3 ? 1500 : 900); if (L === 3 && bar % 4 === 3 && i > 11) hit(sn, 2200, .3, .08, 'bandpass'); }
      si++; sn += step;
    }
  }, 90);
  snd.tick = (dt, on) => {
    if (!A) return; if (!BUF) bankIn(); const t = A.currentTime, c = on && you().car; mus.gain.setTargetAtTime(snd.scoring ? 0 : c && !snd.talk ? .3 : c ? .08 : 0, t, .09); if (BUF && A.state === 'running') { rsend.gain.setTargetAtTime(deepAt(you()) ? .5 : .3, t, .2); world_(Math.min(dt, .1), on); }
  };
  let clip = null; const calls = {};
  snd.shout = (k, x, y) => { if (!A || !snd.voice) return; const v = clamp(1.1 - Math.hypot(x - (WATCH || P).x, y - (WATCH || P).y) / 420, 0, 1); if (v < .05) return; const c = calls[k] || (calls[k] = new Audio('voice/cop-' + k + '.mp3')); c.volume = Math.min(1, snd.vol * v); c.currentTime = 0; const q = c.play(); if (q) q.catch(() => { }); }; // police yelling at you
  snd.hissAt = k => { if (MAP && hear('static', { v: k * .9 })) return; if (A && A.state === 'running') N(A.currentTime, 2600, .5, .13 * k, .24, 'bandpass'); };
  snd.dur = s => VOICE[s] ? VOICE[s][1] : 0;
  snd.say = (s, at) => { // at = how many seconds in to start
    snd.hush(); if (!snd.voice) return false;
    if (VOICE[s]) { clip = new Audio('voice/' + VOICE[s][0]); clip.volume = Math.min(1, snd.vol * 1.25); if (at) clip.currentTime = at; const q = clip.play(); if (q) q.catch(() => { }); return true; }
    return at ? false : snd.robot(s);
  };
  snd.robot = s => { try { if (!snd.voice || !window.speechSynthesis) return false; const u = new SpeechSynthesisUtterance(s), vs = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)); u.voice = vs.find(v => /natural|google us/i.test(v.name)) || vs.find(v => /male|david|guy|daniel|fred|george|james/i.test(v.name) && !/female/i.test(v.name)) || vs[0] || null; u.pitch = .85; u.rate = .96; u.volume = Math.min(1, snd.vol * 1.2); speechSynthesis.cancel(); speechSynthesis.speak(u); return true; } catch (e) { return false; } };
  snd.hush = () => { if (clip) { clip.pause(); clip = null; } try { speechSynthesis.cancel(); } catch (e) { } };
}
