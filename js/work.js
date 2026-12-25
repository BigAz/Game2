// REDLINE - work between the big scores. Every buyer has favors to ask once you're past chapter one, and now and
// then some place in town gets a lot more in than usual. None of it is something you have to do.
//   mark   take something out of a certain person's pocket    car    bring back a certain car, in one piece if you can
//   crate  take a crate back from the people sitting on it    place  break into a place and get one certain thing
//   order  sell them a few pieces of one kind
// The job you're on lives in the save as st.work: { on: the job, fav: favors done for each buyer, n: which one they ask next, cool, v }.
'use strict';
const WORK = {
  pawn: [
    { t: 'mark', name: 'The real watch', who: 'The guy with the watch', shirt: '#6a5a2e', say: 'Guy sold me a watch. Fake. The real one’s still in his pocket. Go get it.', done: 'Hear that? That’s what a real one sounds like.' },
    { t: 'order', k: 'tech', n: 5, name: 'Five screens', say: 'Everybody wants electronics this week. Sell me five pieces and there’s extra in it.', done: 'These’ll be gone by lunch.' },
    { t: 'car', car: 'muscle', col: '#35b46a', name: 'The green Brawler', say: 'My cousin lost his Brawler in a card game. Bright green. He wants it back, and he doesn’t want to play again.', done: 'He cried a little. Don’t tell him I told you.' },
    { t: 'place', plans: ['liquor', 'motel', 'house'], o: ['S', 'X'], name: 'The ring', say: 'Somebody robbed me before you could. My wife’s ring is locked up at a place I know. Get it before she asks.', done: 'She never noticed. You were never here.' }],
  moth: [
    { t: 'crate', n: 3, g: 1, name: 'Moth’s crate', say: 'Tidewater took a crate off my truck. It’s sitting out on the street with them standing around it. I’d like it back.', done: 'Still sealed. You’re all right, you know that?' },
    { t: 'order', k: 'hot', n: 4, name: 'Four pieces of contraband', say: 'I’ve got a guy coming in from out of town, and I’m short. Sell me four pieces of contraband.', done: 'He’s going to be a very happy guy.' },
    { t: 'car', car: 'van', col: '#8d5fd0', name: 'The purple van', say: 'My whole week is in the back of a purple van, and somebody else is driving it. Bring it to me.', done: 'It’s all still in there. Even my sandwich.' },
    { t: 'place', plans: ['warehouse', 'motel'], o: ['S', 'X'], name: 'Moth’s papers', say: 'Somebody’s holding papers with my name on them. My real name. They’re in a safe. Don’t read them.', done: 'You read them, didn’t you. Fine. It’s a nice name.' }],
  opal: [
    { t: 'order', k: 'jewel', n: 6, name: 'Something for the window', say: 'My window looks empty. Sell me six pieces of jewelry, darling, and I’ll make it worth it.', done: 'Look at that window now.' },
    { t: 'mark', name: 'The cheap ring', who: 'The man with a ring', shirt: '#3c4f7a', say: 'A man bought a ring from me and paid with a bad check. He’s going to propose. Take it back before he does.', done: 'I just saved her a lot of trouble.' },
    { t: 'car', car: 'coupe', col: '#f07fb0', name: 'The pink Vela', say: 'There’s one pink Vela in this city, and it used to be mine. I want it to be mine again.', done: 'Hello, beautiful. I meant the car.' },
    { t: 'crate', n: 4, g: 2, name: 'Opal’s delivery', say: 'Nine Pins stopped my delivery. They don’t even wear jewelry. Go and get it for me.', done: 'Not a scratch on it. Not many on you either.' }],
  ray: [
    { t: 'place', plans: ['office', 'house', 'store', 'mart'], o: ['l', 'S', 'X'], name: 'A certain laptop', say: 'There’s a computer with a recording of me singing on it. Nobody can ever hear that. Go get it.', done: 'I’m going to run it over. Twice.' },
    { t: 'order', k: 'tech', n: 6, name: 'Spare parts', say: 'I’m building something big, and I need parts. Sell me six electronics.', done: 'Don’t ask what it does. I don’t know yet.' },
    { t: 'crate', n: 4, g: 0, name: 'Ray’s antenna', say: 'Dogtooth took my antenna. They think it’s a weapon. In my hands, maybe. Get it back.', done: 'Oh, I’m going to hear everything now.' },
    { t: 'car', car: 'wagon', col: '#f0a02c', name: 'The orange Estate', say: 'Somebody took my mom’s wagon. Bright orange. It’s got forty radios in it. She’s going to notice.', done: 'All forty. Mom says thanks.' }],
  finch: [
    { t: 'place', plans: ['mansion', 'villa'], o: ['P', 'S'], name: 'The wrong painting', say: 'Someone up here owns a painting I sold them. It’s a fake, and an expert is coming on Monday. Please bring it back.', done: 'Awful, isn’t it? I painted it myself.' },
    { t: 'order', k: 'art', n: 3, name: 'A small collection', say: 'A client wants to look like he has taste. Sell me three pieces of art, quickly.', done: 'He’ll hate them. He’ll pay twice.' },
    { t: 'mark', name: 'The expert’s glasses', who: 'The expert', shirt: '#4d4a44', say: 'An art expert is walking around town. Without his glasses he can’t tell what’s real. You see where I’m going with this.', done: 'He just called my fake a masterpiece.' },
    { t: 'car', car: 'lux', col: '#58d0c8', name: 'The mint Regent', say: 'My Regent was taken from right outside. Mint green, cream seats. Do be gentle with it.', done: 'I’m not going to look at the bumper. Thank you.' }],
  val: [
    { t: 'mark', name: 'The lucky dice', who: 'The man with the dice', shirt: '#8a2f5a', say: 'A man keeps winning at my table. His dice only have sixes on them. Take them out of his pocket.', done: 'Six. Six. Six. Look at that. Six.' },
    { t: 'order', k: 'jewel', n: 6, name: 'Prizes for the wheel', say: 'I need prizes for the big wheel, and glass isn’t fooling anybody. Sell me six pieces of jewelry.', done: 'Nobody’s ever going to win these. But they’re so pretty.' },
    { t: 'car', car: 'muscle', col: '#ff4fa0', name: 'The hot pink Brawler', say: 'I put a hot pink Brawler up as a prize. Somebody drove it right out the front window. Bring it back.', done: 'Hello, sweetheart. Not you. The car.' },
    { t: 'crate', n: 4, g: 2, name: 'A crate of chips', say: 'Nine Pins stole a crate of our chips, and they’re trying to cash them in. Go take it back.', done: 'You didn’t keep any, did you? Good answer.' }],
  purser: [
    { t: 'crate', n: 4, g: 1, name: 'Something off a ship', say: 'A crate fell off a ship. Tidewater picked it up before my guys did. It fell off my ship.', done: 'Don’t ask what’s ticking. It’s a clock. Probably.' },
    { t: 'order', k: 'hot', n: 5, name: 'Room on the boat', say: 'My boat leaves tonight and it’s half empty. Sell me five pieces of contraband.', done: 'Full boat. Good night.' },
    { t: 'mark', name: 'The harbor map', who: 'The harbor inspector', shirt: '#1f4a5a', say: 'The inspector writes down where all my boats go. He keeps it in his back pocket. I’d like it.', done: 'He drew a little boat on it. That’s nice. Shame.' },
    { t: 'place', plans: ['warehouse', 'villa'], o: ['S', 'X'], name: 'A captain’s book', say: 'A captain I know wrote everything down. Everything. It’s in a safe near here, and I sleep badly.', done: 'I’m going to read it once, and then I’m going to eat it.' }],
  broker: [
    { t: 'car', car: 'super', col: '#c6f04a', name: 'The lime Comet', say: 'A client wants a lime Comet GT, and there’s one driving around right now. You know what to do.', done: 'He’ll crash it by Friday. Not our problem.' },
    { t: 'place', plans: ['office', 'store'], o: ['S', 'X', 'l'], name: 'The second set of books', say: 'A company downtown keeps two sets of books. I only need to see one. It’s locked up.', done: 'Well. Somebody’s going to have a very bad week.' },
    { t: 'crate', n: 5, g: 2, name: 'The Broker’s crate', say: 'Five men are guarding a crate that belongs to me. I don’t care about the five men.', done: 'On time, and nobody followed you. Good.' },
    { t: 'mark', name: 'The phone', who: 'The man on the phone', shirt: '#23262d', say: 'There’s a man walking around with a phone he shouldn’t have. I’d like to be the one who has it.', done: 'Forty missed calls. He knows.' }],
};
const WORKPAY = [250, 1000, 2400, 6000, 10500, 18000, 30000, 45000, 65000, 95000, 135000, 190000, 260000, 300000], WORKK = { mark: .9, car: 1.1, crate: 1.25, place: 1, order: .7 }, FAVS = 3, FAVPCT = 5, WORKREST = 150; // what a job pays in each chapter, and how it changes with the kind of job. Every favor up to the third one makes that buyer pay 5% more for good
const KINDAT = { tech: 'Try houses, offices and stores.', jewel: 'Try houses, villas and stores.', hot: 'Try warehouses, motels and gang stashes.', art: 'Try villas and mansions.', cash: '' };

/* ---------- more of you, more to pay for ---------- */
const HANDS = [1, 1.4, 1.8, 2.2], HANDP = [1, 1.25, 1.5, 1.75]; // homes from chapter 3 on, and the big scores, for 1 to 4 players
HOMES.forEach((h, i) => { const p = h.price; if (i > 1) Object.defineProperty(h, 'price', { enumerable: true, get: () => Math.round(p * HANDS[ALL.length - 1] / 1000) * 1000 }); });
for (const J of Object.values(JOBS)) { const p = J.pay; Object.defineProperty(J, 'pay', { enumerable: true, get: () => Math.round(p * HANDP[ALL.length - 1] / 500) * 500 }); }

/* ---------- which job, for whom ---------- */
const NOWORK = () => ({ v: 0, on: null, fav: {}, n: {}, cool: {} }), work = () => st.work && st.work.fav ? st.work : st.work = NOWORK(), workJ = () => { const w = work().on; return w && WORK[w.by] ? WORK[w.by][w.i] : null; };
const favOf = id => work().fav[id] || 0, favUp = id => Math.min(FAVS, favOf(id)) * FAVPCT, buyerOf = id => world.buyers.find(b => b.id === id), buyerNm = B => B.name[0].toUpperCase() + B.name.slice(1);
const setWork = o => { st.work = { ...work(), ...o, v: (work().v || 0) + 1 }; WK.q = null; gpsT = 0; hooks.changed(); };
function mergeWork(a, j) { // online: whatever any of you did counts
  const o = NOWORK(), new0 = (j.v || 0) >= (a.v || 0), x = a.on, y = j.on; o.v = Math.max(a.v || 0, j.v || 0); for (const k of ['fav', 'n', 'cool']) for (const B of BUYERS) { const m = Math.max((a[k] || {})[B.id] || 0, (j[k] || {})[B.id] || 0); if (m) o[k][B.id] = m; }
  o.on = x && y && x.id === y.id ? { ...x, c: Math.max(x.c, y.c), s: Math.max(x.s, y.s) } : new0 ? y : x; return { v: o.v, on: o.on, fav: o.fav, n: o.n, cool: o.cool };
}
const WK = { q: null, at: null, tip: null, next: 70, said: {}, t: 0 };
const heistMark = () => suBase().some(q => q.type === 'mark'); // Gerald's already got you following somebody
function offerI(B) { const l = WORK[B.id], k = work().n[B.id] || 0; for (let i = 0; i < l.length; i++) { const n = (k + i) % l.length; if (!(l[n].t === 'mark' && heistMark())) return n; } return 0; }
const workPay = (B, J) => Math.round(WORKPAY[st.hm] * WORKK[J.t] * (B.area < st.hm - 1 ? .75 : 1) * (favOf(B.id) === FAVS - 1 ? 2 : 1) / 50) * 50; // the third favor pays double
const canAsk = B => st.hm > 0 && B.area <= openTier() && !work().on && (work().cool[B.id] || 0) <= st.played && !!WORK[B.id];
const plName = b => b.name || ({ house: 'a house', villa: 'a villa', mansion: 'a mansion', trailer: 'a trailer' }[b.plan] || 'a place') + ' in ' + districtAt(...cellOf(b.x + b.w / 2, b.y + b.h / 2)), near1 = b => ({ x: (b.x + b.w / 2) * T, y: (b.y + b.h / 2) * T }), frontOf = b => { const d = doors.find(d => d.b === b.id && d.kind !== 'V' && (d.y / T | 0) === b.y + b.h - 1) || doors.find(d => d.b === b.id); return d ? { x: d.x, y: d.y } : near1(b); };
const goodPlace = b => b && !b.tower && !b.street && !b.home && !b.den && !b.mob && !b.deep && !b.shut && !b.boards && !b.hot && !b.hit && !(b.alarm > 0) && !live(b) && !['bank', 'museum', 'jewelry', 'laundry', 'hideout'].includes(b.plan) && b.tier - 1 <= st.hm && isOpenAt(near1(b).x, near1(b).y);
function placeFor(J) { // somewhere in the part of town you just opened, if there is one
  let best = null, bs = 1e9; for (const b of buildings) { if (!goodPlace(b)) continue; const p = near1(b), D = hyp(p.x - P.x, p.y - P.y), o = objects.filter(o => o.b === b.id && !o.got && J.o.includes(o.t)).sort((a, c) => J.o.indexOf(a.t) - J.o.indexOf(c.t))[0]; if (!o) continue; const w = (J.plans.includes(b.plan) ? 0 : 4000) + (b.tier - 1 === st.hm ? 0 : 1500) + Math.abs(D - 1300) + R() * 900; if (w < bs) { bs = w; best = { bid: b.id, oi: objects.indexOf(o) }; } } return best;
}
function takeWork(id) {
  const B = buyerOf(id); if (!B || !canAsk(B)) return; const i = offerI(B), J = WORK[id][i], n = 7 + (R() * 900 | 0), w = { id: 1 + (R() * 1e9 | 0), by: id, i, s: 0, c: 0, pay: workPay(B, J) }, s = { car: LANE, mark: 60, crate: 70 }[J.t];
  if (s) { const q = suSpot(n, s, 600, 2300, B); w.at = { x: Math.round(q.x), y: Math.round(q.y), a: q.a, tx: q.tx, ty: q.ty }; } else if (J.t === 'place') { const q = placeFor(J); if (!q) { hooks.toast('Not right now. Come back in a minute.'); return; } Object.assign(w, q); }
  WK.said = {}; setWork({ on: w }); snd.play('click'); hooks.stage(J.name, 'For ' + B.name, 1); hooks.others('took a job for ' + B.name + ': ' + J.name + '.'); setMode('play'); if (J.t !== 'order') toWork(); save();
}
function dropWork() { const w = work().on; if (!w) return; const B = buyerOf(w.by); setWork({ on: null, n: { ...work().n, [w.by]: w.i + 1 }, cool: { ...work().cool, [w.by]: Math.round(st.played + 45) } }); hooks.others('told ' + B.name + ' to forget about the job.'); snd.play('click'); save(); }
function workGot() { // you've got it. Now bring it over
  const w = work().on, J = workJ(); if (!w || w.s) return; const B = buyerOf(w.by); setWork({ on: { ...w, s: 1 } }); snd.play('win'); hooks.stage(J.name, 'Bring it to ' + B.name + '.', 1); hooks.others('got it: ' + J.name + '. Bring it to ' + B.name + '.'); toWork(); save();
}
function workDone(k = 1) {
  const w = work().on, J = workJ(); if (!w) return; const B = buyerOf(w.by), n = favOf(w.by) + 1, v = Math.round(w.pay * k / 50) * 50; st.cash += v; WK.said = { [w.by]: J.done };
  setWork({ on: null, fav: { ...work().fav, [w.by]: n }, n: { ...work().n, [w.by]: w.i + 1 }, cool: { ...work().cool, [w.by]: Math.round(st.played + WORKREST) } }); snd.play('cash'); snd.play('win');
  hooks.stage(usd(v), n <= FAVS ? buyerNm(B) + ' pays you ' + n * FAVPCT + '% more from now on.' : J.done, 1); hooks.toast(J.done); hooks.others('finished a job for ' + B.name + ' and got ' + usd(v) + (n <= FAVS ? '. ' + buyerNm(B) + ' pays all of you more now.' : '.')); save();
}
const workLoot = o => { const w = work().on; if (w && w.oi !== undefined && !w.s && objects[w.oi] === o) workGot(); }, workSold = (B, k, n) => { const w = work().on, J = workJ(); if (!w || J.t !== 'order' || w.by !== B.id || k && k !== J.k || !n) return; const c = w.c + n; if (c >= J.n) workDone(); else { setWork({ on: { ...w, c } }); hooks.toast(c + ' of ' + J.n + '. ' + buyerNm(B) + ' still needs ' + (J.n - c) + ' more.'); } };

/* ---------- it runs on the same rules as Gerald's setups ---------- */
function workOn() { // see suOn in setups.js
  const w = work().on, J = workJ(); if (!w || w.s || !w.at) return []; if (WK.q && WK.q.wid === w.id) return J.t === 'mark' && heistMark() ? [] : [WK.q]; const col = J.col;
  if (WK.aid !== w.id) { WK.aid = w.id; WK.at = { ...w.at }; } WK.q = { id: 'work', side: 1, wid: w.id, type: { car: 'steal', mark: 'mark', crate: 'fetch' }[J.t], only: 1, car: J.car, col, who: J.who, shirt: J.shirt, n: J.n, g: J.g, name: J.name, label: 'Take the crate' }; return [WK.q];
}
function workAct(B) { // pull up at a buyer in the car they asked for
  const q = workOn()[0]; if (!q || q.type !== 'steal' || work().on.by !== B.id || !P.car || P.pass || P.car.type !== q.car || P.car.col !== q.col) return null; return { k: 'heist', w: 'ride', q, x: P.x, y: P.y, hold: hunted() ? 0 : .7, label: hunted() ? 'Lose the cops first' : 'Give it to ' + B.name };
}
const toWork = () => { const k = GPSTO().findIndex(m => m && m.su === 'work'); if (k >= 0) { gpsHold = null; gpsPick = k; gpsT = 0; } };
function workMarks() {
  const o = [], w = work().on, J = workJ(); if (WK.tip) { const b = buildings[WK.tip.b], f = frontOf(b); o.push({ x: f.x, y: f.y, c: '#ffd24a', l: 'Big delivery', su: 'tip' }); } if (!w) return o; const B = buyerOf(w.by), add = (p, l) => o.push({ x: p.x, y: p.y, c: '#ffd24a', l, su: 'work' });
  if (w.s) add(B, 'Bring it to ' + B.name); else if (J.t === 'order') add(B, 'Sell them to ' + B.name); else if (J.t === 'place') { const b = buildings[w.bid]; if (b) add(bAt(P.x, P.y) === b.id ? objects[w.oi] : frontOf(b), J.name); } return o; // the rest comes from setupMarks
}
function workTick(dt) {
  if (hasPrize('printer') && !NET.guest && !titleish() && (WK.pr = (WK.pr === undefined ? 60 : WK.pr) - dt) <= 0) { WK.pr = 60; const v = Math.round(WORKPAY[st.hm] * .12 / 10) * 10; st.stash.cash += v; hooks.changed(); if (!st.tips.press) { st.tips.press = 1; hooks.tip('Your press just put ' + usd(v) + ' in the safe. It does that every minute you play.'); } }
  const w = work().on, J = workJ(); if (WK.tip && (WK.tip.t -= dt) <= 0) { WK.tip = null; gpsT = 0; hooks.toast('Too late. The big delivery’s gone.'); }
  if ((WK.t -= dt) > 0) return; WK.t = .5; if (st.hm > 0 && !st.tips.work && quietNow() && !live()) { st.tips.work = 1; hooks.tip('The people who buy your stuff have work for you now. Look for the yellow marker over their heads. Do them a few favors and they pay you more for everything.'); } if (w && J && J.t === 'place' && !w.s && !guest()) { const o = objects[w.oi]; if (!o || o.b !== w.bid) setWork({ on: { ...w, ...(placeFor(J) || {}) } }); } // the city changed since you took it
  if (guest() || titleish()) return; if (!workOn().some(q => q.type === 'fetch')) for (const p of people.slice()) if (p.su && p.su.id === 'cwork' && nearD(p.x, p.y) > 900) people.splice(people.indexOf(p), 1);
  if (st.hm < 1 || WK.tip || live() || hunted() || inRedJob() || ME.dead) return; if ((WK.next -= .5) > 0 || !quietNow() || TL.call || TL.ring) return; WK.next = 230 + R() * 150; newTip();
}

/* ---------- somebody just got a lot more in than usual ---------- */
const TIPT = 240, tipMul = b => WK.tip && WK.tip.b === b.id ? 2 : 1;
const TIPS1 = ['Somebody just dropped off a big delivery. It’s on your map, and it won’t sit there long.', 'Word is, there’s a place with way too much in it tonight. I put it on your map. Four minutes.', 'I know a guy who drives a delivery truck. He talks too much. Check your map.'], TIPS2 = ['Somebody around here doesn’t trust banks. Everything they own is in that house. Check your map.', 'They’re moving out in the morning, so it’s all packed up for you. It’s on your map.'];
function newTip() { // host
  const l = buildings.filter(b => goodPlace(b) && !b.shop && (D => D > 450 && D < 3000)(nearD(near1(b).x, near1(b).y)) && objects.some(o => o.b === b.id && !o.got && LOOT[o.t] && !LOOT[o.t].guns)); if (!l.length) return; const now = l.filter(b => b.tier - 1 === st.hm), b = pick(now.length && R() < .8 ? now : l); NET.ev('wt', b.id); gotTip(b.id); hooks.line(st.met ? 'Gerald' : 'Tip', pick(['house', 'villa', 'mansion', 'trailer'].includes(b.plan) ? TIPS2 : TIPS1));
}
function gotTip(id) { const b = buildings[id]; if (!b) return; WK.tip = { b: id, t: TIPT }; gpsT = 0; snd.play('msg'); hooks.toast(plName(b)[0].toUpperCase() + plName(b).slice(1) + ': everything in there is worth double for 4 minutes.'); }

/* ---------- on screen ---------- */
function drawWork(on) {
  if (titleish()) return; const w = work().on, J = workJ(), bob = Math.sin(blink * 4), pin = (x, y, s, c) => { g.save(); g.translate(x, y - 30 + bob * 2); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(2, 32 - bob * 2, 7, 3, 0, 0, TAU); g.fill(); g.fillStyle = c; g.strokeStyle = '#17130a'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, 9, .25 * Math.PI, .75 * Math.PI, true); g.lineTo(0, 15); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#17130a'; g.font = '800 14px "Saira Condensed",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, .5); g.textBaseline = 'alphabetic'; g.restore(); };
  for (const B of world.buyers) if (on(B.x, B.y, 60) && (canAsk(B) || w && w.by === B.id && w.s)) pin(B.x + padShift(B), B.y - 22, w ? '?' : '!', '#ffd24a');
  if (w && !w.s && J.t === 'place') { const o = objects[w.oi]; if (o && !o.got && on(o.x, o.y, 40) && bAt(P.x, P.y) === w.bid) { g.strokeStyle = `rgba(255,210,74,${.55 + bob * .35})`; g.lineWidth = 1.8; g.setLineDash([5, 4]); g.beginPath(); g.arc(o.x, o.y, 15, 0, TAU); g.stroke(); g.setLineDash([]); } }
  if (WK.tip) { const f = frontOf(buildings[WK.tip.b]); if (on(f.x, f.y, 80)) { pin(f.x, f.y + 14, 'x2', '#9fe08a'); } }
}
function workHud(F) { // how long the delivery has left, when you're close
  if (!WK.tip) return; const f = frontOf(buildings[WK.tip.b]); if (hyp(f.x - P.x, f.y - P.y) > 520) return; const s = Math.ceil(WK.tip.t); barHud(F, 96, WK.tip.t / TIPT, s < 40 ? '#ff5a44' : '#9fe08a', 'Worth double, ' + (s / 60 | 0) + ':' + ('' + s % 60).padStart(2, '0'));
}
function workLine() { // under the goal in the corner
  let e = $('owork'); if (!e) { e = document.createElement('span'); e.id = 'owork'; $('obj').append(e); } const w = work().on, J = workJ(), B = w && buyerOf(w.by); e.hidden = !w || live(); if (!w) return;
  const s = w.s ? 'Bring it to ' + B.name + '.' : { order: J.t === 'order' ? w.c + ' of ' + J.n + ' sold. ' + KINDAT[J.k] : '', car: J.t === 'car' ? 'Find it and drive it to ' + B.name + '.' : '', mark: heistMark() ? 'Pick the other guy’s pocket first.' : 'Get right behind him and hold E.', crate: 'Take it from them.', place: w.bid !== undefined && buildings[w.bid] ? 'It’s in ' + plName(buildings[w.bid]) + '.' : '' }[J.t], h = `<b>${esc(J.name)}</b>${esc(s)}`; if (e.h !== h) e.innerHTML = e.h = h;
}
function workHtml(B) { // the note next to a buyer's face
  if (st.hm < 1 || !WORK[B.id]) return ''; const w = work().on, n = favOf(B.id), pips = `<span class="pips" aria-label="${Math.min(n, FAVS)} of ${FAVS} favors">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span><small>${n >= FAVS ? 'Friends now. Always pays you ' + favUp(B.id) + '% more.' : 'Every favor, up to 3, gets you 5% more for everything.' + (n === FAVS - 1 ? ' The next one pays double.' : '')}</small>`, box = s => `<section class="ask">${s}${pips}</section>`;
  if (w && w.by === B.id) { const J = workJ(); return box(`<h3>${esc(J.name)}</h3><p>${w.s ? 'You got it? Let me see.' : esc(J.say)}</p>${w.s ? btn('wk:give', 'Hand it over, ' + usd(w.pay), false, 'go') : J.t === 'order' ? `<p class="n">${w.c} of ${J.n} so far. ${KINDAT[J.k]}</p>` : ''}${w.s ? '' : btn('wk:drop', 'Forget this one')}`); }
  if (w) return box(`<p>You’re busy with something for ${esc(buyerOf(w.by).name)}. Come back after.</p>`); if (!canAsk(B)) return box(`<p>${esc(WK.said[B.id] || 'Nothing right now. Give me a couple of minutes.')}</p>`);
  const J = WORK[B.id][offerI(B)]; return box(`<h3>${esc(J.name)}</h3><p>${esc(J.say)}</p>${btn('wk:take', 'Take the job, ' + usd(workPay(B, J)))}`);
}
const workClick = a => { const B = buyerOf(shopK.slice(5)), w = work().on; if (a === 'take') takeWork(B.id); else if (a === 'drop') { dropWork(); drawShop(); } else if (a === 'give' && w && w.s && w.by === B.id) { workDone(); drawShop(); } };
const moreHands = () => ALL.length > 1 ? ' It costs more because there are ' + ALL.length + ' of you.' : '';
