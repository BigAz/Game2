// REDLINE - how famous you are, and what people on the street do about it.
//   0 nobody cares    1 they whisper    2 they take pictures    3 some call the cops for the reward, and some want a picture with you    4 people dress like you
// It comes from big jobs, your home, and how much noise you make. The host runs the people. Friends see and hear the same thing.
'use strict';
const FAMEL = [['Nobody knows you', 'You could stand on a car and yell your own name.', 0], ['People talk', 'A few people think they’ve seen your face.', 18], ['Well known', 'People stop, stare and take pictures.', 50], ['Famous', 'Everybody knows you. Some of them want the reward.', 95], ['A legend', 'People dress like you now.', 150]];
const famePts = () => Object.entries(st.did || {}).reduce((n, [k, d]) => n + (d.n && JOBS[k] ? 8 : 0), 0) + st.hm * 5 + Math.min(45, Object.values(tale().rep).reduce((n, q) => n + q, 0) * .16) + Math.min(10, (raceSt().w || 0)) + (st.tools.belt ? 8 : 0);
const fameLv = () => { const p = famePts(); let l = 0; while (l < 4 && p >= FAMEL[l + 1][2]) l++; return l; };
const FM = { t: 0, rat: 40, lv: 0, fl: [], gap: 0, chk: 0, car: 0 };
const FNAME = () => nickName() || pick(['that robber', 'the one from the news']);
const FSAY = {
  w1: ['Is that… no. Can’t be.', 'I’ve seen that face somewhere.', 'Don’t stare.', 'Looks just like that poster.', 'Do we know that person?'],
  w2: ['That’s {n}. I swear.', 'Look. Don’t look. Look.', 'That’s the one from the news!', 'Act normal. Act normal.', 'I heard they sleep in a safe.'],
  w3: ['It’s really {n}!', 'You look taller on the posters.', 'My mom loves you. Don’t tell the cops.', '{n} just walked past me!', 'I can’t feel my legs.'],
  re: ['No way.', 'Shut up. Where?', 'Don’t point!', 'Should we say hi?', 'Hold my bag.', 'You say that about everybody.', 'With THAT jacket?'],
  ph: ['Got it.', 'This is my new wallpaper.', 'Nobody’s going to believe this.', 'Smile! Or don’t.', 'I blinked. How did I blink?'],
  ask: ['Can I get a picture with you?', 'One picture! Please!', 'Are you {n}? Can we take a picture?', 'Do I look like you? Be honest.'],
  yes: ['This is going on my wall.', 'Best day of my life. Sorry, kids.', 'You’re so nice! You rob people!', 'My boss is going to hate this.'],
  no: ['Okay. Maybe next time.', 'That’s fair. You’re busy.'],
  rat: ['That’s {n}! There’s a reward!', 'Hello, police? I’m looking right at them.', '{r}? For one phone call?', 'Sorry. I’ve got bills.'],
  rat0: ['Hello? They’re gone. Forget it.', 'Where’d they go? Ugh.'], rat1: ['I never saw you.', 'Wrong number, officer. Bye.'], rat2: ['Okay! Okay! I’m hanging up!', 'It was my mom! I was calling my mom!'],
  run: ['Please don’t rob me!', 'Take the bag! There’s a sandwich in it!', 'Nope. Nope. Nope.'],
  car: ['Hey! It’s {n}!', 'I love your work!', '{n}! Honk if you love crime!'],
  clerk: ['Oh no. Not you.', 'Please watch the glass this time.', 'I just mopped. Please.', 'The safe’s empty. I swear.', 'I get paid on Friday. Come back then.'], shop: ['Well, look who it is.', 'Can I say you shop here?', 'I’ve got your poster in the back.', 'Welcome back, {n}.'],
  fan: ['Got the same jacket and everything.', 'I practiced the walk.', 'People keep asking me for my autograph.'],
  job: { laundry: 'Didn’t they rob a laundromat?', jewel: 'That’s who hit the jewelry store.', convoy: 'That’s who took a whole armored truck.', train: 'They robbed a train. A TRAIN.', museum: 'That’s who took the crown.', printer: 'Check your money. That’s who had the printer.', casino: 'The casino still has their picture up.', movie: 'They robbed a movie and nobody yelled cut.', yacht: 'They sank a boat. On purpose?', evidence: 'They robbed the police. The POLICE.', airport: 'That’s why my flight was late.', bank: 'That’s who did the bank.' },
};
const fline = (k, l) => (l || pick(FSAY[k])).replace('{n}', FNAME()).replace('{r}', usd(bounty())), fbig = s => s[0].toUpperCase() + s.slice(1), fsay = (p, k, c, l) => evSay(p, fbig(fline(k, l)), c || '#f3e2b8');
const fmTell = (p, k, d) => { p.fmk = k; p.fmu = time + d; if (k === 'ph' || k === 'rat' || k === 'pose') p.phone = time + d; if (k === 'rat' && !st.tips.fmrat && hyp(p.x - ME.x, p.y - ME.y) < 260) { st.tips.fmrat = 1; hooks.tip('They want the reward. Get out of their sight, pay them, or point a gun at them before they finish the call.'); } if (k === 'fl') { FM.fl.push({ x: p.x + Math.cos(p.a) * 11, y: p.y + Math.sin(p.a) * 11, t: 0 }); } if (!NET.guest) NET.all('fm', p.nid, k, d); };
function fmGot(id, k, d) { const p = NET.who(id); if (p) fmTell(p, k, d); }
const fmEnd = (p, k) => { p.fm = null; p.fmT = time + 50 + R() * 30; if (p.fmk) fmTell(p, '', 0); p.phone = 0; if (k) fsay(p, k, '#c9d2dc'); };
const fmQuiet = () => !titleish() && !live() && !inRedJob() && !heat && !(EV.on && nearD(EV.on.x, EV.on.y) < 420) && !RACE.on;
const fmFace = q => !q.dead && !q.car && !q.mk && !deepAt(q) && !bAt(q.x, q.y); // out on the street, where people can see your face

function fameTick(dt) {
  for (const f of FM.fl) f.t += dt; FM.fl = FM.fl.filter(f => f.t < .5); if (titleish()) return;
  if ((FM.chk -= dt) <= 0) { FM.chk = 2; const l = fameLv(); if (st.fam === undefined) st.fam = 0; if (l > st.fam && quietNow() && !live() && !hunted() && !inRedJob() && !ME.dead) { st.fam = l; hooks.toast(['', 'People are starting to recognize you.', 'You’re well known now. People take pictures.', 'You’re famous. Some people will call the cops for the reward.', 'You’re a legend. People dress like you now.'][l]); if (!guest()) news = 'fame' + l; } FM.lv = l; }
  if (guest()) return; for (const p of people) if (p.fm && (p.dead || p.st !== 'idle')) fmScared(p); if ((FM.t -= dt) > 0) return; FM.t = .35; FM.rat -= .35; FM.gap -= .35; const lv = FM.lv; if (!lv || !fmQuiet()) return;
  const calm0 = (1 - .4 * mood.night) * (1 - .55 * wxA('fog')) * (1 - .3 * wxA('storm'));
  if (lv > 1) for (const q of ALL) if (!q.dead && !q.car && bAt(q.x, q.y)) for (const p of people) if (p.kind === 'clerk' && p.st === 'idle' && !p.dead && p.b === bAt(q.x, q.y) && !(p.hiT > time) && hyp(p.x - q.x, p.y - q.y) < 150 && (MATE ? p.eyes && p.eyes[q.pid || 0] : p.sees)) { p.hiT = time + 200; if (R() < .7) fsay(p, (buildings[p.b] || {}).shop ? 'shop' : 'clerk'); }
  for (const q of ALL) if (fmFace(q)) { let busy = 0; for (const p of people) if (p.fm && p.fm.q === q) busy++;
    for (const p of people) { if (busy > 2 || FM.gap > 0) break; if (p.kind !== 'ped' || p.b || p.fm || p.ev || p.role || p.con || p.dead || p.st !== 'idle' || p.call > 0 || p.mad || p.fmT > time) continue; const D = hyp(p.x - q.x, p.y - q.y); if (D > 165 || D < 26 || !(MATE ? p.eyes && p.eyes[q.pid || 0] : p.sees)) continue; p.fmT = time + 40 + R() * 40; const r = R() / calm0, k = p.fan ? r < .7 ? 'ask' : 'fan' : fmRoll(lv, r); if (!k) continue; if (k === 'rat') { if (FM.rat > 0) continue; FM.rat = 130 + R() * 120; } if (q.gun !== 'fists' && k === 'ask') continue;
      p.fm = { k, q, t: 0, s: 0 }; busy++; FM.gap = 1.4 + R() * 2.4; if (k === 'whisper') { const o = people.find(o => o !== p && o.kind === 'ped' && !o.fm && !o.ev && !o.role && !o.b && !o.dead && o.st === 'idle' && hyp(o.x - p.x, o.y - p.y) < 78); if (o) { o.fm = { k: 'reply', q, o: p, t: 0, s: 0 }; o.fmT = time + 60; } } }
    if (lv > 2 && (FM.car -= .35) < 0) for (const c of cars) if (c.ai === 'traffic' && !c.evn && !c.fmH && hyp(c.x - q.x, c.y - q.y) < 150) { c.fmH = 1; if (R() < (lv > 3 ? .16 : .08)) { FM.car = 14; snd.play('horn', c.x, c.y); const s = fbig(fline('car')); fmHonk(c.x, c.y, s); NET.all('fm', 0, 'car', [Math.round(c.x), Math.round(c.y), s]); break; } }
  }
}
const fmHonk = (x, y, s) => { floatText(x, y - 22, s, '#f3e2b8'); floats[floats.length - 1].slow = 1; };
function fmRoll(lv, r) { // what this one person does when they notice you
  const t = [[], [['whisper', .26]], [['whisper', .32], ['photo', .18], ['ask', .05]], [['whisper', .3], ['photo', .24], ['rat', .08], ['ask', .08], ['run', .03]], [['whisper', .27], ['photo', .3], ['rat', .08], ['ask', .12], ['run', .05]]][lv]; for (const [k, c] of t) if ((r -= c) < 0) return k; return '';
}
function fameAI(p, dt) { // host. Gives back 1 while this person is busy with you
  const f = p.fm, q = f.q, D = hyp(p.x - q.x, p.y - q.y), say = (n, t, k, c, l) => { if (f.s === n && f.t > t) { f.s++; fsay(p, k, c, l); return 1; } }; f.t += dt; if (!ALL.includes(q) || q.dead || D > 420 || heat > 0 && f.k !== 'rat' || live()) { p.call = 0; fmEnd(p); return 0; }
  const see0 = MATE ? !!(p.eyes && p.eyes[q.pid || 0]) : p.sees, tx = f.k === 'reply' && f.t < 1.7 ? f.o : q; p.a += angd(p.a, Math.atan2(tx.y - p.y, tx.x - p.x)) * Math.min(1, dt * 7);
  if (f.k === 'whisper') { const l = FM.lv, j = Object.keys(FSAY.job).filter(k => didOf(k).n); say(0, .35, l > 2 ? 'w3' : l > 1 ? 'w2' : 'w1', 0, l > 1 && j.length && R() < .4 ? FSAY.job[pick(j)] : 0); if (f.t > 2.8) fmEnd(p); }
  else if (f.k === 'reply') { if (f.t > 1.3) say(0, 0, 're'); if (f.t > 3.4) fmEnd(p); }
  else if (f.k === 'fan') { say(0, .4, 'fan'); if (f.t > 2.8) fmEnd(p); }
  else if (f.k === 'photo') { if (!f.up && f.t > .3) { f.up = 1; fmTell(p, 'ph', 3); } if (f.up === 1 && f.t > 1.2) { f.up = 2; fmFlash(p); } if (f.up === 2 && f.two === undefined) f.two = R() < .3 ? 1 : 0; if (f.two && f.t > 1.75) { f.two = 0; fmFlash(p); } if (f.t > 2.1) say(0, 0, 'ph'); if (f.t > 3.4) fmEnd(p); }
  else if (f.k === 'run') { fsay(p, 'run'); p.fm = null; p.st = 'run'; p.t = 4; p.told = 1; return 0; }
  else if (f.k === 'ask') { if (!f.up) { f.up = 1; fmTell(p, 'ask', 14); } if (D > 40 && f.t < 11 && !q.car) move(p, q.x, q.y, D > 90 ? 78 : 50, dt); if (D < 120) say(0, 0, 'ask', '#b9e0ff'); if (f.t > 13 || q.car || q.gun !== 'fists') fmEnd(p, 'no'); }
  else if (f.k === 'pose') { if (D > 24 && !f.up) move(p, q.x, q.y, 60, dt); if (f.t > .8 && !f.up) { f.up = 1; fmFlash(p); snd.play('up', p.x, p.y); } if (f.t > 1.3) say(0, 0, 'yes', '#b9e0ff'); if (f.t > 3) fmEnd(p); }
  else if (f.k === 'rat') { // the reward. Get out of sight, pay them, or scare them
    if (!f.up) { f.up = 1; p.who = q; p.at = { x: q.x, y: q.y }; p.call = 7; fmTell(p, 'rat', 8); snd.play('ring', p.x, p.y); as(q, () => { hooks.toast('Somebody’s calling the cops for the reward.'); }); } say(0, .3, 'rat', '#ffb09a'); f.lost = see0 && !q.car || see0 && D < 200 ? 0 : (f.lost || 0) + dt; p.at.x = q.x; p.at.y = q.y;
    if (f.lost > 1.3) { p.call = 0; p.told = 1; fmEnd(p, 'rat0'); as(q, () => hooks.toast('They lost sight of you. No call.')); } else if (p.call <= 0) { p.fm = null; fmTell(p, '', 0); p.phone = 0; p.told = 1; p.st = 'run'; p.t = 5; } }
  return 1;
}
const fmFlash = p => { fmTell(p, 'fl', 0); p.fmk = p.fm && p.fm.k === 'rat' ? 'rat' : ''; snd.play('dry', p.x, p.y); };
function fmScared(p) { // somebody pointed a gun at them, or hurt them, while they were on the phone
  const f = p.fm; if (!f || p.st === 'idle') return; if (f.k === 'rat' && !p.dead) { p.call = 0; p.told = 2; fsay(p, 'rat2', '#ffb09a'); p.st = 'run'; p.t = 6; } p.fm = null; p.phone = 0; fmTell(p, '', 0);
}
/* ---------- you can answer back ---------- */
const RATPAY = () => 60 + 60 * Math.min(12, st.hm);
function fameAct() {
  if (P !== ME || P.dead || P.car || heat > 0) return null; for (const p of people) { if (p.dead || !(p.fmu > time) || p.fmk !== 'ask' && p.fmk !== 'rat') continue; const D = hyp(p.x - P.x, p.y - P.y), base = { k: 'fame', id: p.nid, x: p.x, y: p.y, hold: 0 }; if (p.fmk === 'ask' && D < 62) return { ...base, w: 'pose', label: 'Take a picture with them' }; if (p.fmk === 'rat' && D < 58) return st.cash < RATPAY() ? { ...base, w: 'no', label: 'Paying them takes ' + usd(RATPAY()) } : { ...base, w: 'pay', label: 'Pay them ' + usd(RATPAY()) + ' to hang up' }; } return null;
}
function fameDo(a) { if (a.w === 'no') { hooks.toast('You don’t have ' + usd(RATPAY()) + ' on you.'); return; } if (a.w === 'pay') { st.cash -= RATPAY(); snd.play('cash'); hooks.changed(); } const p = NET.who(a.id) || people.find(p => p.nid === a.id); if (p) p.fmu = 0; if (guest()) NET.tell('fm', a.w, a.id); else fameAsk(a.w, a.id); }
function fameAsk(w, id) { // host, as whoever asked
  const p = people.find(p => p.nid === id); if (!p || p.dead || !p.fm) return; if (w === 'pay') { p.call = 0; p.told = 1; fmEnd(p, 'rat1'); FM.rat = 200; return; }
  if (w === 'pose' && p.fm.k === 'ask') { p.fm = { k: 'pose', q: P, t: 0, s: 0 }; fmTell(p, 'pose', 3); const r = R(), g = r < .4 ? ['cash', 15 + R() * 20 * (1 + st.hm * .4) | 0] : r < .62 ? ['snack', 0] : ['', 0]; if (P === ME) fameGift(...g); else NET.to(P, 'fr', ...g); }
}
function fameGift(k, n) { st.fans = (st.fans || 0) + 1; if (k === 'cash') { st.cash += n; hooks.toast('They gave you ' + usd(n) + '. “Buy yourself something nice.”'); snd.play('cash'); } else if (k === 'snack') { ME.hp = Math.min(MAXHP, ME.hp + 40); hooks.toast('They gave you half a hot dog. You feel better.'); snd.play('up'); } else hooks.toast(st.fans === 1 ? 'Your first fan.' : st.fans + ' people have a picture with you.'); hooks.changed(); }
/* ---------- drawing ---------- */
const fanLook = () => { const l = FM.lv; if (l < 3 || R() > (l > 3 ? .13 : .05)) return {}; const q = pick(ALL); return { shirt: q.shirt, hair: q.hair, hood: false, umb: false, fan: 1 }; };
const likeYou = p => p.kind === 'ped' && ALL.some(q => q.shirt === p.shirt && q.hair === p.hair);
function fameLights(lit) { for (const f of FM.fl) { const v = Math.exp(-f.t / .09) * (OPT.flash ? 1 : .35); if (v > .03) lit('white', f.x, f.y, 105, .8 * v, .5 * v); } }
function drawFame(on) { // a small bubble over anybody who wants something from you
  for (const p of people) { if (p.dead || !(p.fmu > time) || p.fmk !== 'ask' && p.fmk !== 'rat' || !(p.vis > .3) || !on(p.x, p.y, 30)) continue; const bad = p.fmk === 'rat', y = p.y - 18 + Math.sin(blink * 5) * 1.4; g.save(); g.translate(p.x + 18, y); g.fillStyle = bad ? '#c0352b' : '#f3ead4'; rr(g, -9, -8, 18, 14, 3); g.fill(); g.beginPath(); g.moveTo(-8, 1); g.lineTo(-3, 6); g.lineTo(-10, 9); g.fill(); g.fillStyle = bad ? '#fff3da' : '#1c1b20'; if (bad) { rr(g, -2.6, -6, 5.2, 9.6, 1.2); g.fill(); g.fillStyle = '#c0352b'; g.fillRect(-1.700, -4.700, 3.400, 5.400); } else { rr(g, -6, -4, 12, 7.6, 1.4); g.fill(); g.fillRect(-2.500, -5.600, 5, 2); g.fillStyle = '#f3ead4'; g.beginPath(); g.arc(0, -.1, 2.400, 0, TAU); g.fill(); } g.restore(); }
}
function famePane() { const l = fameLv(), p = famePts(), a = FAMEL[l][2], b = l < 4 ? FAMEL[l + 1][2] : a + 1, f = l < 4 ? clamp((p - a) / (b - a), 0, 1) : 1; return `<div class="fame"><b>${FAMEL[l][0]}</b><div class="fbar">${[0, 1, 2, 3].map(i => `<i style="--f:${i < l ? 1 : i === l ? f.toFixed(2) : 0}"></i>`).join('')}</div><span>${FAMEL[l][1]}${st.fans ? ` ${st.fans} ${st.fans === 1 ? 'person has' : 'people have'} a picture with you.` : ''}</span></div>`; }
Object.assign(RADIO_NEWS, {
  fame1: ['I got a call from a lady who says she stood behind a wanted criminal at the store. She said he had very nice manners. Keep your eyes open, folks.'],
  fame2: ['People are sending me pictures now. Blurry ones, mostly. If you’re going to photograph a criminal, hold the phone still. Come on.'],
  fame3: ['The reward’s gotten big enough that I had to think about it. For about a minute. Then I remembered I don’t leave this chair.'],
  fame4: ['There’s a store downtown selling the jacket now. The same jacket. Grown adults are walking around dressed like a bank robber, and I might get one.'],
});
