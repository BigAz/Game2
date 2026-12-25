// REDLINE - playing online is one save for everybody in it, apart from the single player files. The safe, homes,
// cars, guns, tools, Gerald and the crew belong to all of you. What you carry on you is your own, pocket cash and gun attachments included.
'use strict';
const SETS = ['guns', 'tools', 'gear', 'paid'], copyOf = o => JSON.parse(JSON.stringify(o)), bagId = b => b.id || (b.id = Math.floor(R() * 2 ** 48).toString(36));
const newFit = () => ({ own: {}, top: 'old', hat: '', mask: '', spare: '', on: 0 }), newKit = () => ({ cash: 40, carry: ['pistol'], ammo: { pistol: 36 }, mags: { pistol: 12 }, bags: [], armor: 0, mel: 'hands', mods: {}, pock: {}, fit: newFit() }), kitOf = s => copyOf({ cash: s.cash, carry: s.carry, ammo: s.ammo, mags: s.mags, bags: s.bags, armor: s.armor, mel: s.mel, mods: s.mods || {}, pock: s.pock || {}, fit: s.fit || newFit() }); // attachments are your own too, even though the guns are shared
function mergeJob(a, j) { // working on the same job: whatever any of you did counts
  if (a.id !== j.id) return j; const pre = q => q.s === 'prep' || q.s === 'ready'; if (pre(a) && pre(j)) { const g0 = a.cg || 0, g1 = j.cg || 0, p = { ...a.p, ...j.p }; return { ...j, p, f: { ...a.f, ...j.f }, cg: Math.max(g0, g1), c: g0 === g1 ? (a.c || 0) | (j.c || 0) : g0 > g1 ? a.c : j.c, s: JOBS[j.id].setups.filter(z => z.must).every(z => p[z.id]) ? 'ready' : 'prep' }; }
  if (j.s === 'live' && (a.s === 'done' || a.over && j.run && a.over === j.run.id)) return a; return a.s === 'live' && j.s === 'live' && (a.run || {}).id === (j.run || {}).id ? { ...j, run: mergeRun(a.run || {}, j.run || {}) } : j;
}
const kitAt = q => q && (st.kits || {})[q.uid], setKit = (u, k) => { if (!u) return; st.kits = st.kits || {}; delete st.kits[u]; st.kits[u] = k; const l = Object.keys(st.kits); if (l.length > 8) delete st.kits[l[0]]; }; // what everybody else is carrying, so it's there when they come back
const listOf = l => l.length < 2 ? l[0] || '' : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];
const mkTeam = L => ({ // one for every connection: what they already know, and what still has to be sent
  base: null, mine: 0, got: 0, beat: 0, who: 0, // mine and got: everything each side did to the safe since you connected
  start() { // from here on, only send what changes
    this.mine = this.got = this.beat = 0; this.base = { safe: st.stash.cash, hm: st.hm, met: st.met, crew: st.crew.join(), cars: JSON.stringify([st.cars, st.car]), lay: JSON.stringify(st.lay), job: JSON.stringify(st.job), did: JSON.stringify(st.did), dens: JSON.stringify(st.dens), work: JSON.stringify(work()), tale: JSON.stringify(tale()), trunk: new Set(st.trunk.map(bagId)), box: new Set(st.stash.bags.map(bagId)) }; for (const k of SETS) this.base[k] = { ...st[k] };
  },
  sync() { // the safe goes as a running total of what you put in and took out, and it's sent again every couple of seconds, so it can't drift apart
    const b = this.base, m = {}; if (!b || !NET.live) return; let any = 0; const put = (k, v) => { m[k] = v; any = 1; };
    const d = st.stash.cash - b.safe; if (st.stash.cash !== b.safe) { this.mine += st.stash.cash - b.safe; b.safe = st.stash.cash; this.beat = 99; } if (++this.beat > 20) { this.beat = 0; put('s', this.mine); } if (st.hm > b.hm) { put('hm', st.hm); b.hm = st.hm; } if (st.met && !b.met) { put('met', 1); b.met = 1; }
    for (const k of SETS) { const l = Object.keys(st[k]).filter(q => st[k][q] && !b[k][q]); if (l.length) { put(k, l); for (const q of l) b[k][q] = 1; } }
    const cw = st.crew.join(), cr = JSON.stringify([st.cars, st.car]), ly = JSON.stringify(st.lay); if (ly !== b.lay) { put('lay', st.lay); b.lay = ly; }
    for (const k of ['job', 'did', 'dens', 'work']) { const j = JSON.stringify(st[k]); if (j !== b[k]) { put(k, st[k]); b[k] = j; } } if (cw !== b.crew) { put('crew', st.crew); b.crew = cw; } if (cr !== b.cars) { put('cars', [st.cars, st.car]); b.cars = cr; }
    for (const [k, l] of TEAM.lists()) { for (let i = l.length - 1; i > 0; i--) if (l.findIndex(q => bagId(q) === bagId(l[i])) < i) l.splice(i, 1); const has = new Set(l.map(bagId)), add = l.filter(q => !b[k].has(q.id)), del = [...b[k]].filter(q => !has.has(q)); if (add.length || del.length) { put(k, [add, del]); b[k] = has; } }
    { const j = JSON.stringify(tale()); if (j !== b.tale) { put('tale', tale()); b.tale = j; } }
    if (!NET.guest) { const x = [raceSt(), st.hunt || null, st.favor || 0], j = JSON.stringify(x); if (j !== b.ext) { put('ext', x); b.ext = j; } } // the host keeps the score of these
    if (any) { if (this.who && (m.hm || d === this.whoN)) m.w = this.who; L.evq.push(['@', 'sh', copyOf(m)]); } this.who = 0;
  },
  apply(m) { // the other one bought, sold, stashed or grabbed something
    const b = this.base; if (!b) return; const by = NET.guest ? m.w || 0 : L.pid;
    let n = 0; if (m.s !== undefined) { n = m.s - this.got; this.got = m.s; st.stash.cash += n; b.safe += n; } if (!NET.guest && (n || m.hm)) for (const K of TEAM.on()) if (K !== L) { K.team.who = by; K.team.whoN = n; } // the host hands it on to the others by itself: their copy is behind now, so their next sync has it
    if (NET.guest) { if (m.hm && m.hm === st.hm) st.stash.cash += HOMES[m.hm].price; if (st.stash.cash < 0) { const k = Math.min(st.cash, -st.stash.cash); st.cash -= k; st.stash.cash += k; } } // you both paid for the same home, or took the same money, in the same split second
    if (m.met) st.met = b.met = 1; if (m.ext && NET.guest) [st.race, st.hunt, st.favor] = m.ext;
    for (const k of SETS) for (const q of m[k] || []) st[k][q] = b[k][q] = 1; if (m.crew) { st.crew = m.crew; b.crew = st.crew.join(); } if (m.cars) { [st.cars, st.car] = m.cars; b.cars = JSON.stringify(m.cars); }
    for (const [k, l] of TEAM.lists()) if (m[k]) { const [add, del] = m[k]; for (const q of del) { const i = l.findIndex(z => z.id === q); if (i >= 0) l.splice(i, 1); b[k].delete(q); } for (const q of add) if (!l.some(z => z.id === q.id)) { l.push(q); b[k].add(q.id); } }
    if (m.lay) { const old = HOMES.map((_, i) => homeLay(i)); st.lay = m.lay; b.lay = JSON.stringify(m.lay); HOMES.forEach((_, i) => { if (homeLay(i) !== old[i]) reroom(i); }); }
    if (m.dens) { const o = { ...st.dens }; for (const [g, d] of Object.entries(m.dens)) { const q = o[g] || {}; o[g] = { f: q.f || d.f, n: Math.max(q.n || 0, d.n || 0), out: Math.max(q.out || 0, d.out || 0) }; } st.dens = o; b.dens = JSON.stringify(m.dens); }
    if (m.did) { const o = { ...st.did }; for (const [k, d] of Object.entries(m.did)) { const q = o[k] || {}; o[k] = { n: Math.max(q.n || 0, d.n || 0), cool: Math.max(q.cool || 0, d.cool || 0), s: Math.max(q.s || 0, d.s || 0), p: q.p || d.p || 0 }; } st.did = o; b.did = JSON.stringify(m.did); }
    if (m.tale) { const o = mergeTale(tale(), m.tale); st.tale = o; b.tale = JSON.stringify(o); }
    if (m.work) { const o = mergeWork(work(), m.work); st.work = o; b.work = JSON.stringify(m.work); WK.q = null; gpsT = 0; }
    if (m.job) { const a = st.job, j = m.job; st.job = mergeJob(a, j); b.job = JSON.stringify(j); }
    if (m.cars) retune(); if (!m.hm && n) hooks.feed(by, (n > 0 ? 'put $' : 'took $') + Math.abs(n).toLocaleString('en-US') + (n > 0 ? ' in the safe.' : ' out of the safe.'));
    if (m.hm > st.hm) { st.hm = b.hm = m.hm; applyGates(); palKey = ''; gpsT = 0; hooks.moved(HOMES[st.hm], by === (ME.pid || 0) ? 'You' : nameOf(NET.pal(by) || MATE || ME), st.hm === HOMES.length - 1); } if (n || Object.keys(m).some(k => k !== 's')) { hooks.changed(); hooks.redraw(); }
  },
});
const TEAM = {
  t: 0, kit: '', kt: 0, two: 0, on: () => NET.links.filter(L => L.live && L.team),
  lists: () => [['trunk', st.trunk], ['box', st.stash.bags]],
  sync() { for (const L of this.on()) L.team.sync(); },
  tick(dt) {
    if (!NET.live || (this.t -= dt) > 0) return; this.t = .1; this.sync(); const k = JSON.stringify(kitOf(st)); if (k !== this.kit || ++this.kt > 25) { this.kit = k; this.kt = 0; for (const L of this.on()) L.evq.push(['@', 'kt', NET.guest ? 'me' : NET.uid, kitOf(st)]); }
    const f = NET.guest && MATES.find(q => q.pid < ME.pid && st.bags.some(b => ((kitAt(q) || {}).bags || []).some(z => z.id === b.id))); this.two = f ? this.two + 1 : 0; if (this.two > 8) { const l = kitAt(f).bags.map(z => z.id); st.bags = st.bags.filter(b => !l.includes(b.id)); hooks.toast(f.name + ' grabbed that bag first.'); hooks.changed(); } }, // two of you took the same one in the same split second
  hosted(L) { // what a friend gets when they walk in
    if (!st.id) st.id = Math.floor(R() * 2 ** 40).toString(36); st.kits = st.kits || {}; if (st.mate) { if (!st.kits[L.uid]) st.kits[L.uid] = st.mate; delete st.mate; } L.team = mkTeam(L); L.team.start(); return copyOf(st); // st.mate is from when online was for two
  },
  flip(s, me, them, tips) { const kits = { ...s.kits }, mine = kits[me] || s.mate || newKit(); if (!mine.mods) mine.mods = copyOf(s.mods || {}); if (!mine.pock) mine.pock = {}; if (!mine.fit) mine.fit = newFit(); // from when attachments were shared: everybody keeps what they had
    kits[them] = kitOf(s); delete kits[me]; delete s.mate; return Object.assign(s, mine, { kits, tips: tips || {} }); }, // the same save, seen from another seat
};
hooks.moved = hooks.redraw = () => { };

/* ---------- the one car you all own ---------- */
const teamCar = () => cars.find(c => c.mine && !c.boom), inUse = c => MATE && duo().some(q => q.car === c);
function unmake(f) { for (const c of cars) if (f(c)) { if (NET.live) { NET.ev('cx', c.nid); NET.dead.add(c.nid); } } cars = cars.filter(c => !f(c)); }
function carHome(force) { // it waits outside your place, with whatever is in its trunk
  if (NET.guest) { TEAM.sync(); NET.tell('tc', force ? 1 : 0); return; } const old = teamCar();
  const l = MATE ? others() : [], o = old && l.find(q => q.car === old); if (o) { if (force) hooks.toast(nameOf(o) + ' is in that car right now.'); return; } if (old && !force && l.some(q => !q.dead && hyp(q.x - old.x, q.y - old.y) < 500)) return; // a friend is standing next to it
  if (myCar().w) { if (CARS[myCar().t].price === 0) myCar().w = 0; else { st.car = 0; st.cars[0].w = 0; } }
  const h = homeNow().park, q = myCar(); unmake(c => c.mine || (hyp(c.x - h.x, c.y - h.y) <= 34 && !inUse(c))); mkCar(q.t, h.x, h.y, h.a, { mine: 1, col: q.c });
}
function carAt(out) { // straight off the lot
  if (NET.guest) { TEAM.sync(); NET.tell('tc', 2 + world.carlots.findIndex(l => l.out === out)); return; } unmake(c => c.mine || (hyp(c.x - out.x, c.y - out.y) <= 50 && !inUse(c))); mkCar(myCar().t, out.x, out.y, out.a, { mine: 1, col: myCar().c });
}

/* ---------- going down, and getting back up ---------- */
const inRedJob = () => !tale().out && (RL.s > 0 || ALL.some(q => !q.dead && inRed(q))), inJob = () => live() || inRedJob(), standing = () => MATES.filter(q => !q.dead);
function outOfIt() { ME.out = NET.live && standing().length && (live() || inRed(ME) || RL.s === 2 && !tale().out) ? 1 : 0; } // nobody comes back into a heist on their own
function gotUp(q) { // a friend got to you in time
  if (!ME.dead || !(ME.down > 0)) return; Object.assign(ME, { dead: 0, down: 0, fall: 0, hurt: 0, stun: 0, cuff: 0, strug: 0, hp: Math.round(MAXHP * .4), safe: 2.5 }); snd.play('up'); hooks.toast((q ? nameOf(q) : 'A friend') + ' got you back up.'); hooks.others('is back up' + (q ? ', thanks to ' + nameOf(q) : '') + '.'); hooks.changed();
}
const nextWatch = d => { const l = standing(); if (l.length) WATCH = l[(l.indexOf(WATCH) + d + l.length) % l.length]; snd.play('click'); hooks.changed(); };
let quitT = 0, wasUp = 0; function downTick(dt) { // once a frame, whatever is on the screen
  if (!ME.dead) { if (WATCH) WATCH = null; ME.down = ME.out = ME.watching = 0; quitT = 0; }
  else if (ME.down > 0) {
    quitT = mode === 'play' && keys.x ? quitT + dt : 0; if (!NET.live || !standing().length || quitT > 1) { quitT = 0; loseIt(); } else if (time - (ME.helpT || -9) > .6 && (ME.down -= dt) <= 0) loseIt(); // the clock stops while somebody's helping you
  } else if (NET.live || ME.out) {
    if (ME.out && !(NET.live && standing().length && inJob())) { ME.out = 0; if (mode === 'dead') deadBtn(); }
    if (mode === 'play' && (ME.watching || time - (ME.diedT || 0) > 4)) { if (ME.out) { ME.watching = 1; if (!WATCH || WATCH.dead || !MATES.includes(WATCH)) WATCH = standing().sort((a, b) => hyp(a.x - ME.x, a.y - ME.y) - hyp(b.x - ME.x, b.y - ME.y))[0]; } else { const w = ME.watching; respawn(); hooks.changed(); if (w) hooks.toast('It’s over. You’re back on your feet.'); } }
  }
  downHud();
}
function downHud() { // the words on the screen while you're down or watching
  const a = $('downed'), up = ME.dead && ME.down > 0, near0 = up && standing().sort((a, b) => hyp(a.x - ME.x, a.y - ME.y) - hyp(b.x - ME.x, b.y - ME.y))[0]; if (up !== wasUp) { wasUp = up; document.body.classList.toggle('downed', !!up); }
  a.hidden = !up; if (up) { const help = time - (ME.helpT || -9) < .6, d = near0 ? Math.round(hyp(near0.x - ME.x, near0.y - ME.y) / 16) * 10 : 0, t = help ? 'Somebody’s got you. Hang on.' : near0 ? near0.name + ' is ' + (d < 40 ? 'right here' : d > 990 ? (d / 1000).toFixed(1) + ' km away' : d + ' m away') + '.' : ''; if ($('dwho').textContent !== t) $('dwho').textContent = t; $('dsec').textContent = Math.ceil(ME.down); $('dbar').style.width = ME.down / DOWNT * 100 + '%'; $('dquit').style.opacity = quitT > 0 ? 1 : .75; $('dquit').textContent = quitT > 0 ? 'Giving up…' : 'Hold X to give up'; }
  const b = $('watching'); b.hidden = !WATCH; if (WATCH) { const t = WATCH.name + '|' + standing().length; if (b.t !== t) { b.t = t; b.innerHTML = `Watching <b style="color:${PCOL[WATCH.pid]}">${esc(WATCH.name)}</b><span>${standing().length > 1 ? 'A and D to switch. ' : ''}You’re back when the heist is over.</span>`; } }
}
