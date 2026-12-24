// REDLINE - the last job. Four floors under a door nobody talks about: the front desk, the yard, the cells, and the old wing.
// It runs like the other big nights (phases in night.js, the pieces in ops.js), but there's no poster for it and nobody plans it for you.
// You start it by using the card and the code on the door. RL in under.js keeps track of Tino.
'use strict';
Object.defineProperty(JOBS, 'prison', { value: { // hidden, so it never shows up on Gerald's board and it doesn't have a number of its own
  hm: 13, place: '', title: 'Redline', name: 'Redline', short: 'Redline', say: 'The last job. Tino’s in there somewhere.', pay: 600000, cams: 0, solo: 1, tino: 1, setups: [], pitch: [], banter: [], news: 'free', done: '', head: '', sub: '', prize: { name: '', text: '' } } });
world.red.key = 'red'; world.red.soft = 1; world.lv.red = world.red;
const inPrison = () => live() && jobId() === 'prison', prisonCp = () => { const c = st.job && st.job.cp; return c && c.id === 'prison' && st.job.s !== 'done' ? c : null; };

opStart('prison', { here: 1, door: () => site(), exit: () => { const s = suSpot(640, 60, 1200, 3400, site()); return { x: s.x, y: s.y, dx: 0, dy: 1 }; }, noCops: () => !jobRun().air, tick: prisonTick, links: [
  { a: 'door', b: 'pri1:1', label: 'Go in', back: 'Go back outside', hold: .8 },
  { a: 'pri1:2', b: 'pri2:1', label: 'Go out to the yard', back: 'Go back inside', need: () => useN('pcd') >= 3 ? '' : 'It needs three red cards' },
  { a: 'pri2:2', b: 'red:1', one: 1, label: 'Go down to the cells', need: () => useN('pbx') >= 4 ? '' : 'Turn off the alarm boxes first' },
  { a: 'red:1', b: 'pri3:1', one: 1, label: 'Take the elevator to the old wing', need: () => RL.s || jobRun().tino ? '' : 'Not without Tino' },
  { a: 'pri3:2', b: () => opNow().exit(), one: 1, label: 'Drive the bus through the door', words: 'A garage door nobody ever noticed', need: () => (jobRun().p_pbs || 0) >= 100 ? '' : 'The bus has to run first', on: prisonOut }] });

function prisonStart() { // from the door
  const J = st.job || {}, c = prisonCp(); if (['prep', 'ready', 'live'].includes(J.s) && J.id !== 'prison') { hooks.toast('You’ve got another job going. Finish it or call it off first.'); return; }
  tale().door = 1; if (c) { jobClick('night'); return; } underReset(); if (!guest()) resetB(world.red); st.job = { ...J, cp: null }; setJob({ id: 'prison', s: 'ready', f: {}, p: {}, c: 0, cg: 0, way: 'loud', run: null }); H.was = ''; useSite(); jobClick('night'); P.gun = 'fists'; const p = spot1('pri1:1'); warp(p, codeText(), 0); hooks.others('went down into Redline.');
}
function prisonTick(dt) { // host: Tino and the alarm follow along with the night
  const r = jobRun(); if (tale().out || guest()) return; const want = r.air ? 2 : r.tino ? 1 : 0;
  if (RL.s === 1 && !r.tino) setRun({ tino: RL.all ? 2 : 1 }); else if (RL.s < want) { RL.s = want; RL.al = 1; RL.all = r.tino > 1 ? 1 : 0; RL.who = duo().find(q => !q.dead) || ME; if (want === 2) RL.up = 5; tellRL(); }
  if (r.alarm && !RL.al && onLv('red')) wakeRed(); if (RL.al && !r.alarm) setRun({ alarm: 1, lo: 1 });
}
function prisonOut() { setRun({ air: 1 }); RL.who = ME; if (RL.s < 2) { RL.s = 2; RL.up = 5; tellRL(); } msgs.length = 0; msgs.push(['Tino', TINO_OUT.air], ['Tino', TINO_OUT.here]); }

/* ---------- the lights over the yard ---------- */
const yardLights = () => { const b = LV('pri2'), t = H.t; return b && !jobRun().alarm && useN('pbx') < 4 ? [0, 1, 2].map(i => ({ x: (b.x + b.w * (.42 + .38 * Math.sin(t * (.21 + i * .05) + i * 2.1))) * T, y: (b.y + 23 + 8 * Math.sin(t * (.29 - i * .04) + i * 1.7)) * T })) : []; }, inYard = q => { const b = LV('pri2'); return (lvAt(q) || {}).key === 'pri2' && q.y > (b.y + 12.500) * T && !(q.x > (b.x + 58) * T && q.y > (b.y + 28) * T); };
function yardTick(dt) { // walk and they don't care. Run, or carry a gun, and they do
  const lit0 = !P.dead && inYard(P) && yardLights().some(l => hyp(l.x - P.x, l.y - P.y) < 62), k = !lit0 ? -.4 : P.gun !== 'fists' ? 1.600 : P.sprint ? 1 : .16; H.lit = clamp((H.lit || 0) + dt * k, 0, 1); if (H.lit >= 1 && !jobRun().alarm) { H.lit = 0; const b = LV('pri2'); if (guest()) alarm(b, 'The light stopped on you.'); else opAlarm(b, 'The light stopped on you.'); }
}
const BUSAT = (() => { const b = LV('pri3'), s = spotsOf('pri3', 'f')[0]; for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) { const k = idx((s.x / T | 0) - 3 + i, (s.y / T | 0) - 3 + j); solid[k] = solid0[k] = S.PROP; } return { x: ((s.x / T | 0) - .5) * T, y: ((s.y / T | 0) - 2) * T, type: 'bus', col: '#e4e0d4', dent: 0, L: CARS.bus.L, W: CARS.bus.W }; })(); // parked downstairs until it runs
function drawYard() { // under everybody's feet
  if (!inPrison()) return; const key = (lvAt(P) || {}).key; if (key === 'pri3') { const r = jobRun(), z = r.g_pbs && !gHurt(NIGHT.prison[9].guardUp) ? Math.sin(blink * 44) * .6 : 0; g.save(); g.translate(BUSAT.x + z, BUSAT.y); g.fillStyle = 'rgba(0,0,0,.45)'; rr(g, -BUSAT.L / 2 + 3, -BUSAT.W / 2 + 4, BUSAT.L, BUSAT.W, 5); g.fill(); g.drawImage(carSprite(BUSAT), -BUSAT.L / 2 - 4, -BUSAT.W / 2 - 4, BUSAT.L + 8, BUSAT.W + 8); g.restore(); return; }
  if (key !== 'pri2') return; { const b = LV('pri2'), x = (b.x + 27) * T, y = (b.y + 16) * T, w = 13 * T, h = 8 * T; g.strokeStyle = 'rgba(232,226,205,.34)'; g.lineWidth = 2.400; g.strokeRect(x, y, w, h); g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.stroke(); g.beginPath(); g.arc(x + w / 2, y + h / 2, 24, 0, TAU); g.stroke(); for (const s of [0, 1]) { g.beginPath(); g.arc(x + s * w, y + h / 2, 42, s ? Math.PI / 2 : -Math.PI / 2, s ? Math.PI * 1.500 : Math.PI / 2); g.stroke(); bolt(x + s * w - 4, y + h / 2 - 9, 8, 18, '#c9ced1'); } g.strokeStyle = 'rgba(200,40,30,.5)'; g.lineWidth = 5; g.beginPath(); g.moveTo((b.x + 4.500) * T, (b.y + 32) * T); g.lineTo((b.x + 4.500) * T, (b.y + 26.500) * T); g.lineTo((b.x + 63.500) * T, (b.y + 26.500) * T); g.lineTo((b.x + 63.500) * T, (b.y + 28) * T); g.stroke(); }
  g.save(); g.globalCompositeOperation = 'lighter'; for (const l of yardLights()) { const q = g.createRadialGradient(l.x, l.y, 12, l.x, l.y, 66); q.addColorStop(0, 'rgba(255,248,215,.42)'); q.addColorStop(.8, 'rgba(255,248,215,.2)'); q.addColorStop(1, 'rgba(255,248,215,0)'); g.fillStyle = q; g.beginPath(); g.arc(l.x, l.y, 66, 0, TAU); g.fill(); } g.restore(); }

/* ---------- the night itself ---------- */
const PRIW = (n, every, max, o = {}) => ({ kind: 'guard', n, every, max, if: () => !!jobRun().alarm, ...o }), ownHome = () => world.homes.slice(0, st.hm + 1).map(h => h.park).sort((a, b) => hyp(a.x - P.x, a.y - P.y) - hyp(b.x - P.x, b.y - P.y))[0];
NIGHT.prison = [
  goIn('The red door', 'Use the card and the code.', 'pri1'),
  doUse('Walk like you work here', 'The card says you do. Sign in at the desk, and keep your hands empty.', { k: 'psg', lv: 'pri1', c: 'y', game: 4, time: 9, play: 'Write down a name', label: 'Sign in', got: 'He waved you through', did: 'signed in' }, { from: 'pri1:1', waves: PRIW(2, 14, 4), go: bigSay('Gerald', 'So it’s real. Okay. Walk slow. You work there, and you hate it.') }),
  doUse('Three red cards', 'The door to the yard takes three. They leave them in the offices.', { k: 'pcd', lv: 'pri1', c: 'a', hold: 1.300, label: 'Take the red card', got: 'Got a red card', did: 'got a red card' }, { from: 'pri1:1', waves: PRIW(2, 14, 4) }),
  reach('Out to the yard', 'The big door, at the bottom right.', 'pri2:1', { end: () => onLv('pri2'), waves: PRIW(2, 14, 4) }),
  doUse('Four alarm boxes', 'Turn them off, or the whole place wakes up. Don’t run in the light.', { k: 'pbx', lv: 'pri2', c: 'a', hold: 2, label: 'Turn off the alarm box', got: 'That one’s off', did: 'turned off an alarm box', snd: 'zap', on: (i, n) => { if (n >= 4) unlockLv('pri2', 'KL'); } }, { cp: 1, from: 'pri2:1', waves: PRIW(2, 12, 5), tick: yardTick, bar: () => (H.lit || 0) > .03 ? [H.lit, H.lit > .6 ? '#ff5a44' : '#e8c14f', 'The light’s on you'] : null, go: bigSay('Gerald', 'There’s a yard? Under the city? Somebody painted a sky on the ceiling. That’s the saddest thing I’ve ever seen.') }),
  reach('Down to the cells', 'The little building in the corner has stairs.', 'red:1', { end: () => onLv('red'), waves: PRIW(2, 12, 5) }),
  { t: 'Find Tino', cp: 1, from: 'red:1', x: () => RL.key ? 'You have the key. Find Tino’s cell.' : 'The warden has a key on his belt. There’s also a switch that opens every cell, but everybody will hear it.', at: () => ({ x: P.x, y: P.y, l: '' }), go() { if (P.gun !== 'fists' && !jobRun().alarm) hooks.toast('Put the gun away, or they’ll know.'); }, end: () => !!RL.s || !!jobRun().tino },
  { t: 'Get him out of here', x: () => 'They locked the way you came in. Take the elevator down to the old wing.', at: lvPt('red:1', 'The elevator'), waves: { kind: 'guard', n: 2, every: 15, max: 5, first: 9 }, go() { H.wk = 0; }, tick(dt) { if ((H.wk = (H.wk || 0) + dt) > 7 && !RL.al && !guest()) { wakeRed(); hooks.both('Somebody counted, and they’re one short.'); } }, end: () => onLv('pri3') },
  doUse('The old wing', 'Three gates, three wheels. Open all of them.', { k: 'pgt', lv: 'pri3', c: 'r', hold: 2.300, label: 'Turn the wheel', got: 'One gate’s open', did: 'opened a gate', snd: 'clang', on: (i, n) => { if (n >= 3) unlockLv('pri3', 'L'); } }, { cp: 1, from: 'pri3:1', waves: { kind: 'guard', n: 2, every: 13, max: 5, first: 5 }, go: bigSay('Tino', 'They told us this part was closed. Smells like it’s closed.') }),
  { ...hold2('The prison bus', 'It hasn’t moved in years. Keep them off it.', { k: 'pbs', lv: 'pri3', c: 'f', secs: 52, jams: [22, 48, 76], label: 'Start the bus', name: 'Warming up the bus', jam: 'It died! Start it again.', fix: 'Start it again', r: 330 }), cp: 1, from: 'pri3:f', go() { H.gp = 0; H.jam = 0; H.wt = undefined; H.wn = 0; crewSay('Tino', 'A bus! I came here on that bus! I hate that bus! Start the bus!'); }, get waves() { return { kind: 'guard', n: jobRun().tino > 1 ? 2 : 3, every: 11, max: 7, first: 4 }; } },
  outTo('Through the door', 'It’s running. Everybody on the bus!', { go() { rideOutside(() => opNow().exit(), { type: 'bus', car: { col: '#e4e0d4' } }); }, waves: { kind: 'guard', n: 3, every: 9, max: 7, first: 4 } }),
  { ...fHeli({ h: 66, say: 'They’ve got a helicopter! Of course they’ve got a helicopter! Find a roof!' }), cp: 1, from: () => opNow().exit(), car: 'bus' },
  { t: 'Black cars', flee: 1, x: () => goons().length ? 'Those aren’t cops. Those are Redline’s own people. Lose them.' : 'Clear.', at: () => ({ x: P.x, y: P.y, l: '' }), go() { host(() => goonCars(4, 'suv', '#17181b', 2, P, 480)); crewSay('Tino', 'Black cars. No plates. Yeah, those are for me.'); }, tick(dt) { chaseTick(dt); if (H.pt > 24 && !H.g3) { H.g3 = 1; host(() => goonCars(3, 'muscle', '#17181b', 2, P, 520)); hooks.both('More black cars!'); } }, end: () => H.pt > 34 && !goons().length },
  fSwap({ h: 62, w: 6, say: 'We’re in a big white prison bus. Somebody’s going to notice. There’s a clean car across town.' }),
  { t: 'Take Tino home', flee: 1, x: () => hunted() ? 'Lose the cops first.' : 'Any place you own will do.', at: () => ({ ...ownHome(), l: 'Home' }), tick: chaseTick, go: bigSay('Gerald', 'Nobody’s behind you. I checked twice. Take him home.') }];
for (const i of [3, 5]) NIGHT.prison[i].cp = 0;
