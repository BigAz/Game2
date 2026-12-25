// REDLINE - the story as it happens around you: ringing payphones, clues in the loot, the name people give you,
// stores that close, somebody in the passenger seat, and what comes out of the radio. The words are in story.js.
'use strict';
const tale = () => st.tale && st.tale.rep ? st.tale : (st.tale = { ...NEWTALE(), ...st.tale });
const TL = { ring: null, call: null, next: 100, last: '', clueT: 0, miss: 0, v: 0, crashT: 0, max: 0, was: 0, dead: 0, nickC: 2, shutC: 1, lie: 20, hiss: 0, hissing: 0, n: 0 };
const RIDE = { n: '', t: 12, away: 0, crashT: 0, cops: 0 };
function taleReset() { const n = Object.values(tale().calls).length; Object.assign(TL, { ring: null, call: null, next: st.played + (n ? 45 : Math.max(5, 100 - st.played)), last: '', clueT: 0, miss: 0, v: 0, max: 0, was: 0, dead: 0, lie: 20, hissing: 0, said: 0 }); Object.assign(RIDE, { n: '', t: 12, away: 0, cops: 0 }); underReset(); if (digitN() && !tale().clues.code) tale().clues.code = 'From the big scores'; TL.open = redOpen(); for (const b of buildings) if (b) b.boards = 0; deco.k = ''; MURALS.k = ''; }
const quietNow = () => msgT <= 0 && !msgs.length && radioOn <= 0 && bannerT <= 0, rep = (k, n) => { const r = tale().rep; r[k] = Math.round((r[k] + n) * 10) / 10; };

/* ---------- payphones ---------- */
const PHONES = [], POSTERS = []; { // one every few streets, and one near each home. The posters go up between them
  const cells = new Map(), ck = (x, y) => Math.floor(x / 32) * 8192 + Math.floor(y / 32), drop = p => { const k = ck(p.x, p.y), l = cells.get(k); if (l) l.push(p); else cells.set(k, [p]); }, busy = (x, y, r) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const l = cells.get(ck(x + i * 32, y + j * 32)); if (l && l.some(p => Math.abs(p.x - x) < r && Math.abs(p.y - y) < r)) return true; } return false; }; lamps.forEach(drop); props.forEach(drop); // sorted into squares, so looking for a free spot is quick
  const clear = (x, y, r) => { const k = idx(x / T | 0, y / T | 0); return ground[k] !== G.ROAD && !solid0[k] && !bmap[k] && !busy(x, y, r) && !world.homes.some(h => Math.abs(h.park.x - x) < 70 && Math.abs(h.park.y - y) < 50); };
  const good = edges.filter(e => !e.gone && !e.cut && e.blocks.length && !(e.d === 0 && e.i === 6)), put = (e, s, u) => { const q = kerbSpot(e, s, u, KERB + 11); if (!clear(q.x, q.y, 24)) return 0; const p = { k: 'phone', x: q.x, y: q.y, r: 0, rot: q.a + (s > 0 ? 0 : 0), down: 0, a: 0 }; props.push(p); drop(p); PHONES.push(p); return 1; };
  for (const h of world.homes) { const l = []; for (const e of good) for (const s of [1, -1]) for (let u = e.ra + 20; u < e.len - e.rb - 20; u += 30) { const q = kerbSpot(e, s, u, KERB + 11), d = hyp(q.x - h.park.x, q.y - h.park.y); if (d > 150 && d < 700) l.push([d, e, s, u]); } l.sort((a, b) => a[0] - b[0]); for (const [, e, s, u] of l) if (put(e, s, u)) break; }
  good.forEach((e, i) => { if (mixN(i, 31) % 5 < 1) for (let n = 0; n < 6; n++) if (put(e, mixN(i, 32 + n) % 2 ? 1 : -1, e.ra + 30 + mixN(i, 40 + n) % Math.max(1, e.len - e.ra - e.rb - 60 | 0))) break; });
  good.forEach((e, i) => { for (let n = 0; n < 2; n++) { const s = mixN(i, 60 + n) % 2 ? 1 : -1, q = kerbSpot(e, s, e.ra + 30 + mixN(i, 70 + n) % Math.max(1, e.len - e.ra - e.rb - 60 | 0), KERB + 15); if (clear(q.x, q.y, 20) && !POSTERS.some(p => hyp(p.x - q.x, p.y - q.y) < 90)) POSTERS.push({ x: q.x, y: q.y, n: mixN(i, 80 + n) % 100, a: ((mixN(i, 90 + n) % 100) / 100 - .5) * .3 }); } });
}
const siteDist = () => site().d, linesOf = c => typeof c.l === 'function' ? c.l(siteDist()) : c.l;
function nextCall() {
  const t = tale(), big = CALLS.find(c => c.id === 'where'); if (redOpen() && !t.calls.where) return big; const s = CALLS.find(c => st.hm >= c.hm && !t.calls[c.id] && (!c.go || redOpen()) && (!c.need || t.calls[c.need])), r = t.calls.first && REACT.find(c => !t.calls[c.id] && c.if()); if (TL.last === 's' && r) return r; if (s) return s; if (r) return r;
  return st.played - (TL.did || 0) > 420 ? { id: '', l: [IDLE[TL.n++ % IDLE.length]] } : null;
}
function ringTick(dt) {
  const t = tale(), r = TL.ring; if (r) { // it rings for a while. Pick up, or don't
    const D = hyp(r.p.x - ME.x, r.p.y - ME.y); r.t -= dt; if ((r.s -= dt) <= 0) { r.s = 3.1; snd.play('ring', r.p.x, r.p.y); }
    if (r.p.down || hunted() || live() || ME.dead || r.t <= 0 || D > 620) { if (r.t <= 0) t.missed++; TL.ring = null; TL.next = st.played + (r.t <= 0 ? 130 : 50); } return;
  }
  if (TL.call || t.out || st.played < TL.next || (TL.look = (TL.look || 0) - dt) > 0) return; TL.look = .5; if (hunted() || live() || ME.dead || deepAt(ME) || !quietNow() || ME.car && hyp(ME.car.vx, ME.car.vy) > 190) return;
  const p = PHONES.filter(p => { const d = hyp(p.x - ME.x, p.y - ME.y); return !p.down && d > 40 && d < 290 && isOpenAt(p.x, p.y); }).sort((a, b) => hyp(a.x - ME.x, a.y - ME.y) - hyp(b.x - ME.x, b.y - ME.y))[0]; if (!p) return; const c = nextCall(); if (!c) { TL.next = st.played + 60; return; }
  TL.ring = { p, c, t: 19, s: 0 }; if (!st.tips.ring) { st.tips.ring = 1; hooks.tip('A payphone is ringing. You can go pick it up, or leave it.'); }
}
function hangUp(why) { const c = TL.call; if (!c) return; TL.call = null; TL.next = st.played + 90; msgs.length = 0; msgT = Math.min(msgT, .01); snd.hush(); hooks.toast(why); hooks.others('hung up.'); }
function callTick() {
  const c = TL.call; if (!c) return; if (hyp(c.p.x - ME.x, c.p.y - ME.y) > 80 || ME.car) { hangUp('You hung up.'); return; } if (c.p.down) { hangUp('The line’s dead.'); return; } if (hunted() || ME.dead) { hangUp('You had to hang up.'); return; }
  if (msgT > 0 || msgs.some(m => m[0] === 'Tino')) return; if (c.i < c.l.length) { hooks.line('Tino', c.l[c.i++]); const k = msgs.findIndex(m => m[0] === 'Tino'); if (k > 0) msgs.unshift(...msgs.splice(k, 1)); return; } /* tips and everybody else wait until he's off the phone */
  const t = tale(), q = c.c; TL.call = null; TL.did = st.played; TL.last = q.hm === undefined ? 'r' : 's'; TL.next = st.played + (q.hm === undefined ? 200 : 230); if (q.id) t.calls[q.id] = 1; snd.play('hang'); for (const id of [].concat(q.clue || [])) addClue(id, 'Tino, on the phone'); hooks.changed(); save();
}

/* ---------- clues ---------- */
const clueText = id => { const c = CLUES[id]; return typeof c.t === 'function' ? c.t(siteDist()) : c.t; }, hasClue = id => !!tale().clues[id] && (!LATER.includes(id) || redOpen()), nOf = l => l.filter(hasClue).length;
function addClue(id, from) { const t = tale(); if (t.clues[id]) return; t.clues[id] = from || 'Found'; snd.play('paper'); hooks.clue(id); NET.all('cl', ME.pid || 0, id); hooks.changed(); save(); }
function nextClue() { // whichever side of the wall is emptier
  const t = tale(); if (!t.clues.card && !t.out && st.hm >= CLUES.card.hm && digitN() >= NUMS.length) return 'card'; // all that's missing
  const l = FOUND.map(q => q.find(id => !t.clues[id])).map((id, i) => id && CLUES[id].hm <= st.hm && (!LATER.includes(id) || redOpen()) ? [id, FOUND[i].filter(q => t.clues[q]).length / FOUND[i].length] : null).filter(Boolean).sort((a, b) => a[1] - b[1]); if (l.length) return l[0][0];
  return !t.clues.card && !t.out && st.hm >= CLUES.card.hm ? 'card' : null; // never had it out with him? The card turns up on its own
}
const NUMS = Object.keys(JOBS), codeNum = i => mixN(st.seed || 1, 600 + i) % 10, digitN = () => NUMS.filter(k => didOf(k).n).length, redOpen = () => !!tale().out || st.hm >= 13 && digitN() >= NUMS.length && !!tale().clues.card, codeText = () => NUMS.map((k, i) => didOf(k).n ? codeNum(i) : '_').join(' ');
function gotDigit(id) { // after a big score, the first time
  if (tale().out || !NUMS.includes(id) || didOf(id).n !== 1) return; const t = tale(); t.clues.code = 'From the big scores'; snd.play('paper'); hooks.clue('code', DIGIT_AT[id] + ': the number ' + codeNum(NUMS.indexOf(id)) + ', with a red line under it. ' + (digitN() < NUMS.length ? 'That’s ' + digitN() + ' of ' + NUMS.length + '.' : 'That’s all of them.')); hooks.changed(); save();
}
const FOUNDIN = { house: 'a house', villa: 'a nice house', trailer: 'a trailer', shop: 'a shop', store: 'a store', mart: 'Zippy Mart', office: 'an office', warehouse: 'a warehouse', motel: 'the motel', club: 'the nightclub', liquor: 'a liquor store', mansion: 'the manor', hideout: 'a gang’s hideout', bank: 'the bank', museum: 'the museum', jewelry: 'the jewelry store', laundry: 'the laundromat', street: 'a gang’s stash' };
function taleLoot(o, b) { // you just emptied something
  if (P === ME) workLoot(o);
  const t = tale(); if (P !== ME) return; const k = { T: 'tv', l: 'laptop', P: 'art', j: 'gem', C: 'gem' }[o.t]; if (k) t.had[k] = (t.had[k] || 0) + 1; if (!b.street && !hunted() && !(b.alarm > 0) && !people.some(p => p.b === b.id && !p.dead && (p.mad || p.st === 'run' || p.st === 'up'))) rep('quiet', o.t === 'S' ? 1.6 : .8); if (o.t === 'R') robbed(b); if (live() || time < TL.clueT || !HIDES[o.t]) return;
  const c = nextClue(); if (!c) return; if (R() < HIDES[o.t] + TL.miss * .07) { TL.miss = 0; TL.clueT = time + 110; addClue(c, 'Found in ' + (FOUNDIN[b.plan] || 'an old safe')); } else TL.miss++;
}
const cleared = () => { // the parts of town he can't be in, from what's on the wall. Until the last mission there's nowhere to look yet
  if (!redOpen()) return [];
  const d = siteDist(), S = SEASIDE.includes(d), W = WESTSIDE.includes(d), one = hasClue('bill'); return DIST.filter(q => hasClue('boats') && SEASIDE.includes(q) !== S || hasClue('slip') && WESTSIDE.includes(q) !== W || one && q !== d);
};

/* ---------- what they call you ---------- */
function repTick(dt) {
  const t = tale(), h = hunted(), c = ME.car, v = c && !ME.pass ? hyp(c.vx, c.vy) : 0; TL.crashT -= dt; if (TL.v - v > 85 && TL.crashT < 0 && c) { TL.crashT = .8; rep('crash', .9); riderCrash(); } TL.v = v;
  if (h) TL.max = Math.max(TL.max, level()); if (h) TL.hotT = time; if (h && !TL.was) hooks.others('is wanted.', 1); if (!h && TL.was && !ME.dead) hooks.others('lost the cops.', 1); if (!h && TL.was && !ME.dead && TL.max >= 2) rep('slip', TL.max * 2 - 1); if (h && !TL.was) { TL.max = level(); riderCops(); } if (h && TL.max >= 3 && !TL.big) { TL.big = 1; rep('loud', 4); } if (!h) TL.big = TL.max = 0; TL.was = h ? 1 : 0;
  if (ME.dead && !TL.dead) rep('lives', 4); TL.dead = ME.dead ? 1 : 0; if ((TL.nickC -= dt) > 0) return; TL.nickC = 3; if (st.played < 420 || h || live()) return;
  const [k, n] = Object.entries(t.rep).sort((a, b) => b[1] - a[1])[0]; if (n < 16 || k === t.nick || t.nick && (n < t.rep[t.nick] * 1.35 + 4 || st.played - t.nickT < 600)) return;
  t.nick = k; t.nickT = st.played; louNews('nick_' + k); hooks.line('Tip', 'People have a name for ' + (MATE ? 'all of you' : 'you') + ' now: ' + NICKS[k].n + '.'); save(); hooks.changed();
}
function taleKill(p) { if (p.vance) { HUNT.killed(); return; } if (P !== ME || p.kind === 'ped') return; if (P.gun === 'fists' && !P.car) rep('fists', 2); else if (!P.car) rep('loud', 1); }
const nickName = () => tale().nick ? NICKS[tale().nick].n : '';
for (const [k, q] of Object.entries(NICKS)) RADIO_NEWS['nick_' + k] = [q.l[0]]; Object.assign(RADIO_NEWS, TOWN_NEWS);
const bounty = () => 500 + 250 * Math.round(Object.values(tale().rep).reduce((n, q) => n + q, 0) / 12) + st.hm * 1500 + Object.entries(st.did || {}).reduce((n, [k, d]) => n + (d.n && JOBS[k] ? Math.round(JOBS[k].pay / 5000) * 1000 : 0), 0);

/* ---------- stores you keep robbing ---------- */
const LITTLE = b => b && !b.shop && !b.home && !b.job && !b.den && !b.mob && ['shop', 'store', 'mart', 'liquor'].includes(b.plan), SHUTFOR = 720;
function robbed(b) { if (!LITTLE(b)) return; const t = tale(); t.rob[b.id] = (t.rob[b.id] || 0) + 1; }
const shutNow = b => { const s = b && tale().shut[b.id]; return s > 0 && st.played - s < SHUTFOR; }, newOwner = b => { const s = b && tale().shut[b.id]; return !!s && !shutNow(b); };
function shutTick(dt) { // it only happens while you're somewhere else
  if ((TL.shutC -= dt) > 0) return; TL.shutC = 1.5; const t = tale();
  for (const id in t.rob) { const b = buildings[id]; if (t.rob[id] < 4 || !LITTLE(b) || nearD((b.x + b.w / 2) * T, (b.y + b.h / 2) * T) < 760 || t.shut[id]) continue; t.shut[id] = Math.max(1, Math.round(st.played)); louNews('shut'); }
  for (const id in t.shut) { const b = buildings[id]; if (!b) continue; const s = shutNow(b) ? 1 : 2; if (b.boards !== s) { const first = !b.boards; b.boards = s; b.closed = s === 1 ? 1 : 0; b.rc = null; for (const d of doors) if (d.b === b.id && d.kind === 'D' && (d.y / T | 0) === (b.flip ? b.y : b.y + b.h - 1)) d.lock = d.lock0 = s === 1 ? 1 : 0; b.live = false; if (!NET.guest) people = people.filter(p => p.b !== b.id); if (s === 2) { for (const o of objects) if (o.b === b.id) resetO(o); if (!first) louNews('reopen'); newGuard(b); } } if (s === 1) for (const o of objects) if (o.b === b.id) o.got = true; }
}
function newGuard(b) { if (b.spawns.some(s => s.nw)) return; const c = b.spawns.find(s => s.k === 'N'); if (!c) return; for (let r = 2; r < 7; r++) for (const [a, d] of [[0, r], [r, 0], [-r, 0], [0, -r], [r, r], [-r, r]]) { const x = c.x + a * T, y = c.y + d * T; if (bAt(x, y) === b.id && !solid[idx(x / T | 0, y / T | 0)]) { b.spawns.push({ k: 'G', x, y, dead: false, nw: 1 }); return; } } }

/* ---------- somebody in the passenger seat ---------- */
function riderAct() { if (live() || RIDE.n || NET.live && MATE && inUse(teamCar()) && !ME.car) return null; const p = people.find(p => p.kind === 'pal' && !p.boss && !p.buyer && CARTALK[p.name] && hyp(p.x - P.x, p.y - P.y) < 30); return p && P === ME ? { k: 'tale', w: 'ride', x: p.x, y: p.y, n: p.name, hold: 0, label: 'Ask ' + p.name + ' to ride along' } : null; }
const riding = p => p.kind === 'pal' && !p.buyer && p.name === RIDE.n;
function riderTick(dt) {
  if (!RIDE.n) { if (!$('rider').hidden) $('rider').hidden = true; return; } if (ME.dead || live()) { RIDE.n = ''; return; } const c = ME.car; if ($('rider').hidden !== !c) $('rider').hidden = !c; if (!c) { const h = homeNow().spot; if (hyp(h.x - ME.x, h.y - ME.y) > 600 && (RIDE.away += dt) > 100) { hooks.toast(RIDE.n + ' got bored and went home.'); RIDE.n = ''; } return; } RIDE.away = 0; RIDE.crashT -= dt;
  if (hunted() || !quietNow() || TL.hissing || (RIDE.t -= dt) > 0) return; const q = CARTALK[RIDE.n], t = tale(), i = t.talk[RIDE.n] || 0; if (i >= q.l.length) return; for (const s of q.l[i]) { msgs.push([RIDE.n, s]); carTalk(RIDE.n, s); } t.talk[RIDE.n] = i + 1; RIDE.t = 50 + R() * 25; radioT = Math.max(radioT, 6 + q.l[i].length * 5);
}
const carTalk = (w, s) => { for (const q of MATES) if (ME.car && q.car === ME.car) NET.to(q, 'ms', w, s); }; // whoever's in the car hears it
const riderSay = s => { if (quietNow()) { msgs.push([RIDE.n, s]); carTalk(RIDE.n, s); radioT = Math.max(radioT, 6); } };
function riderCrash() { if (RIDE.n && RIDE.crashT <= 0 && TL.v > 150) { RIDE.crashT = 70; riderSay(CARTALK[RIDE.n].crash); } }
function riderCops() { if (RIDE.n && ME.car && time > RIDE.cops) { RIDE.cops = time + 90; riderSay(CARTALK[RIDE.n].cops); } }

/* ---------- the radio ---------- */
const kevin = () => ['scare', 'kill'].includes(tale().end), deadAir = () => tale().end === 'kill' && st.played - tale().endT < 200, isKev = s => KEVIN.includes(s) || KEVIN_NEWS.includes(s) || s === KEVIN_FREE;
function onAir(s) { // who's in the chair decides what you hear
  if (TL.hissing || deepAt(ME)) return ''; if (!kevin()) return s; if (deadAir()) return ''; if (TOWN_NEWS.free.includes(s)) return KEVIN_FREE; return isKev(s) ? s : R() < .5 ? KEVIN_NEWS[R() * 3 | 0] : '';
}
const radioMore = () => { const t = tale(), k = t.nick; return [...(st.hm > 0 ? LOU_SLIPS.slice(0, 2 + st.hm) : LOU_SLIPS.slice(0, 1)), ...(k ? [NICKS[k].l[1]] : []), ...(t.end === 'go' ? LOU_GO : [])]; };
function louLies(dt) { if (tale().end !== 'work' || !hunted() || ME.dead || live()) { TL.lie = 14; return; } if ((TL.lie -= dt) > 0 || radioOn > 0 || !ME.car) return; TL.lie = 45 + R() * 20; hooks.radio(nextLine(LOU_WORK)); }
const lieK = () => (tale().end === 'work' ? 1.7 : 1) * (hasPrize('evidence') ? 1.4 : 1) * (st.hunt && st.hunt.dead ? .72 : 1) * (1 + .6 * wxA('fog')) * wearK(mark); // the cops give up faster when Lou keeps sending them the wrong way
function hissTick(dt) { // something under one building in this city blocks every radio near it
  const s = site(), D = hyp(s.x - ME.x, s.y - ME.y), k = tale().out || !redOpen() || !ME.car || live() ? 0 : clamp(1 - (D - 190) / 420, 0, 1); if (k > .05 && (TL.hiss -= dt) <= 0) { TL.hiss = .16; snd.hissAt(k); }
  if (k > .3 && !TL.hissing) { TL.hissing = 1; snd.hush(); rq.length = 0; radioOn = 0; $('radio').hidden = false; $('radio').classList.add('hiss'); $('rtext').textContent = 'kssssshhhh'; if (!st.tips.hiss) { st.tips.hiss = 1; hooks.toast('Your radio just went to static.'); } } else if (k < .2 && TL.hissing) { TL.hissing = 0; $('radio').classList.remove('hiss'); $('radio').hidden = true; radioT = 3; }
}

/* ---------- every moment ---------- */
function taleTick(dt) { if (titleish() || mode !== 'play') return; wallTick(dt); if (H.stage && !live() && (H.stage.k += dt) > 6.5) H.stage = null; ringTick(dt); callTick(); riderTick(dt); repTick(dt); shutTick(dt); muralTick(); louLies(dt); hissTick(dt); underTick(dt); }
function taleAct() {
  if (P !== ME) return null; const r = TL.ring; if (r && !P.car && hyp(r.p.x - P.x, r.p.y - P.y) < 30) return { k: 'tale', w: 'phone', x: r.p.x, y: r.p.y, hold: 0, label: 'Pick up the phone' }; return underAct();
}
function taleDo(a) {
  if (a.w === 'phone') { const r = TL.ring; if (!r) return; TL.ring = null; TL.call = { p: r.p, c: r.c, l: linesOf(r.c), i: 0 }; snd.warm(TL.call.l); snd.play('pick'); hooks.others('picked up a payphone. It’s Tino.'); NET.all('ca', r.c.hm === undefined ? 0 : 1); return; }
  if (a.w === 'ride') { RIDE.n = a.n; RIDE.t = 9; RIDE.away = 0; $('rider').innerHTML = faceOf(a.n) + '<b>' + a.n + '</b>'; hooks.toast(a.n + ' gets in when you do.'); snd.play('door'); return; }
  underDo(a);
}
/* online: everybody adds to the same wall */
function mergeTale(a, b) {
  const o = { ...NEWTALE(), ...a }; for (const k of ['calls', 'clues']) o[k] = { ...b[k], ...a[k] }; for (const k of ['rep', 'had', 'rob', 'shut', 'talk']) { o[k] = { ...a[k] }; for (const q in b[k] || {}) o[k][q] = Math.max(o[k][q] || 0, b[k][q]); } for (const k of ['nickT', 'missed', 'solved', 'endT', 'door', 'out']) o[k] = Math.max(a[k] || 0, b[k] || 0);
  o.nick = (b.nickT || 0) > (a.nickT || 0) ? b.nick : a.nick || b.nick || ''; o.end = a.end || b.end || ''; return o;
}
