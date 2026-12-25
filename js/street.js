// REDLINE - things that happen in the street without you. Every minute or two something goes on near you. Jump in, or drive past.
//   deal    two gangs shoot it out over a bag        chase   the cops are after somebody else for once
//   flat    a money truck with a flat tire           seller  somebody selling a car that isn't his
//   ride    a robber who needs a driver, right now   spill   cash all over the road
// The host runs it. Friends get EV.on, a short note about what's going on, and ask the host when they want to do something.
'use strict';
const EV = { on: null, next: 45, last: [], T: null, id: 0, sent: '', t: 0 }; // on = what everybody can see. T = the host's own notes about it
const EVPAY = () => WORKPAY[Math.min(st.hm, WORKPAY.length - 1)], cleanBag = (v, n = 4) => ({ items: Array.from({ length: n }, () => ({ n: 'banded cash', v: Math.round(v / n * (.85 + R() * .3)), w: 1.4 })), id: Math.floor(R() * 2 ** 48).toString(36) });
const EVOWN = c => c.evn && !/^(rk|hv)/.test(c.evn), evFolk = () => people.filter(p => EVK[p.ev] && !p.dead), evCar = n => cars.find(c => c.evn === n && !c.boom), evFar = () => EV.on ? nearD(EV.on.x, EV.on.y) : 1e9;
const evNews = { deal: 'Gunshots, a few streets over.', chase: 'Sirens. For once they’re not for you.', flat: 'A money truck’s stuck on the side of the road.', seller: 'Somebody’s flashing his headlights at you.', ride: 'Somebody just ran out of that store with a bag.', spill: 'There’s cash all over the street near here.' };
const evName = { deal: 'Shootout', chase: 'Police chase', flat: 'Money truck, flat tire', seller: 'Cheap car', ride: 'Needs a driver', spill: 'Cash in the street' };

/* ---------- where, and when ---------- */
function evSpot(off, min, max, len = 260) { // on a street near one of you, out of sight, and not in front of anybody's home
  const q = pick(ALL.filter(q => !q.dead && !deepAt(q))) || ME, l = streetsNear(q.x, q.y, max).filter(e => e.len > len); for (let k = 0; k < 40 && l.length; k++) {
    const e = pick(l), dir = R() < .5 ? 1 : -1, lo = armR(e, endOf(e, -dir)) + 50, hi = e.len - armR(e, endOf(e, dir)) - 50; if (hi < lo) continue; const s = lerp(lo, hi, R()), p = roadP(e, dir, s, off), D = hyp(p.x - q.x, p.y - q.y); if (D < min || D > max || seenBy(p.x, p.y, 120) || !isOpenAt(p.x, p.y) || blocksWalk(tileAt(p.x, p.y)) || bAt(p.x, p.y)) continue;
    if (world.homes.some((h, i) => i <= st.hm && hyp(h.park.x - p.x, h.park.y - p.y) < 380) || world.hangs.some(h => hyp(h.x - p.x, h.y - p.y) < 300) || PHONES.some(f => hyp(f.x - p.x, f.y - p.y) < 34)) continue; return { x: p.x, y: p.y, tx: p.tx, ty: p.ty, a: Math.atan2(p.ty, p.tx), e, dir, s };
  } return null;
}
const evQuiet = () => !live() && !inRedJob() && !titleish() && st.played > 240 && !ALL.some(q => q.dead) && !heat && !TL.ring && !TL.call && !RACE.on && !HUNT.busy() && !WK.tip;
const evSay = (p, s, c) => { floatText(p.x, p.y - 13, s, c || '#ffb09a'); floats[floats.length - 1].slow = 1; if (p.nid) NET.ev('bs0', p.nid, s); };
function evTell(o) { EV.on = o ? { ...(EV.on || {}), ...o } : null; const j = JSON.stringify(EV.on); if (j !== EV.sent || EV.mn !== MATES.length) { EV.sent = j; EV.mn = MATES.length; NET.all('se', EV.on); } }
function evStart(k) { // host
  const T = EV.T = { k, t: 0, s: 0 }; const ok = EVK[k].go(T); if (!ok) { EV.T = null; EV.next = 6; return false; } EV.last = [k, ...EV.last].slice(0, 3); evTell({ k, id: ++EV.id, x: Math.round(T.x), y: Math.round(T.y), s: 0, near: 0, ...(T.pub || {}) }); return true;
}
function evOver(gap) { // the people walk off, and the cars drive away
  for (const p of people) if (EVK[p.ev]) { p.ev = 0; if (!p.dead && !p.mad) { p.kind = 'ped'; p.st = 'idle'; p.gun = undefined; p.role = undefined; p.a = R() * TAU; } else if (p.kind === 'guard') { p.kind = 'gang'; p.mob = 1; } } for (const c of cars) if (EVOWN(c)) { c.evn = ''; c.keep = 0; c.evs = 0; if (c.ai === 'script') { c.ai = 'traffic'; c.panic = 0; c.sp = 130; if (!takeLane(c)) c.ai = null; } }
  EV.T = null; EV.next = gap || 95 + R() * 85; evTell(null);
}
function streetTick(dt) {
  if (EV.on && !EV.on.said) { const D = hyp(EV.on.x - ME.x, EV.on.y - ME.y); if (D < 980 && quietNow() && !hunted()) { EV.on.said = 1; hooks.toast(evNews[EV.on.k]); if (!st.tips.street) { st.tips.street = 1; hooks.tip('Things happen in the street without you. The white ! on your map is one of them. Jump in, or keep driving.'); } } }
  if (guest() || titleish()) return; const T = EV.T;
  if (!T) { if ((EV.next -= dt) > 0) return; if (!evQuiet()) { EV.next = 8; return; } const l = Object.keys(EVK).filter(k => !EV.last.includes(k) && (!EVK[k].if || EVK[k].if())); evStart(pick(l)); return; }
  if ((EV.tt = (EV.tt || 0) - dt) < 0) { EV.tt = .4; if (T.k === 'deal' || T.k === 'spill') for (const c of cars) if (c.ai === 'traffic' && !c.evn && !c.tn && c.e !== undefined && !(c.uT > time)) { const dx = T.x - c.x, dy = T.y - c.y, d = hyp(dx, dy); if (d < 330 && dx * Math.cos(c.a) + dy * Math.sin(c.a) > d * .5) { c.uT = time + 6; c.dir = -c.dir; c.s = edges[c.e].len - c.s; c.nx = c.nt = null; c.f = Math.min(c.f || 0, 60); } } } // nobody drives into that: they turn around
  T.t += dt; if (live() || inRedJob()) { evOver(60); return; } EVK[T.k].tick(T, dt); if (EV.T !== T) return; if ((EV.t -= dt) <= 0) { EV.t = .5; if (evFar() > (T.k === 'chase' ? 1900 : 1500) && T.t > 12 && !T.held) { evOver(); return; } evTell({ x: Math.round(T.x), y: Math.round(T.y), s: T.s, ...(T.pub || {}) }); }
}
function evHurt(p) { if (!p.hp0) p.hp0 = p.hp; const h = p.hp < p.hp0 - .1 && p.byYou; p.hp0 = p.hp; return h; }

/* ---------- people who are shooting at each other ---------- */
function evFight(p, l, dt, acc) { // pick somebody on the other side, and shoot at them without ever standing still
  const t = p.foe && !p.foe.dead && l.includes(p.foe) ? p.foe : p.foe = l.filter(q => hyp(q.x - p.x, q.y - p.y) < 460).sort((a, b) => hyp(a.x - p.x, a.y - p.y) - hyp(b.x - p.x, b.y - p.y))[R() < .7 ? 0 : 1] || l[0]; if (!t) return false; const a = Math.atan2(t.y - p.y, t.x - p.x), D = hyp(t.x - p.x, t.y - p.y);
  p.a += clamp(angd(p.a, a), -5 * dt, 5 * dt); p.muz -= dt; if ((p.flip = (p.flip || R()) - dt) < 0) { p.flip = .7 + R() * 1.6; p.side = R() < .5 ? -1 : R() < .3 ? 0 : 1; } if (p.side) { const s = a + p.side * (D > 200 ? .9 : 1.7), x = p.x + Math.cos(s) * 12, y = p.y + Math.sin(s) * 12; if (!blocksWalk(tileAt(x, y)) && hyp(x - p.hx, y - p.hy) < 120) { p.x += Math.cos(s) * 44 * dt; p.y += Math.sin(s) * 44 * dt; p.walk += 44 * dt; } else p.side = -p.side; }
  if ((p.cool -= dt) < 0 && Math.abs(angd(p.a, a)) < .25) { p.cool = p.gun === 'smg' ? .11 + (R() < .2 ? .9 : 0) : .4 + R() * .6; shoot(p, p.a + (R() - .5) * .16, 0, 5, 1); p.muz = .05; snd.play(p.gun === 'smg' ? 'smg' : 'pistol', p.x, p.y); if (R() < acc && los(p.x, p.y, t.x, t.y)) hurt(t, p.gun === 'smg' ? 7 : 13, a, 0); } return true;
}
const evGang = (T, x, y, o) => { if (blocksWalk(tileAt(x, y))) return null; return mkP('gang', x, y, { mob: 1, hx: x, hy: y, gun: 'pistol', role: 'std', hp: 70, muz: 0, cool: R() * .8, ...o }); };
const evBag = (x, y, v) => dropPick({ k: 'bag', bag: cleanBag(v), x: Math.round(x), y: Math.round(y), t: 600 });
const angry = p => { p.kind = 'gang'; p.mob = 1; p.mad = 1; p.madT = time + 16; p.cool = .3 + R() * .5; };

const EVK = {
  deal: { // two cars nose to nose, six people, one bag in the middle
    if: () => st.hm > 0 || st.played > 500,
    go(T) {
      const s = evSpot(0, 520, 1150); if (!s) return false; Object.assign(T, { x: s.x, y: s.y, a: s.a }); const g0 = R() * 3 | 0, g1 = (g0 + 1 + (R() * 2 | 0)) % 3; T.g = [g0, g1]; for (const c of cars) if (!c.mine && !ALL.some(q => q.car === c) && hyp(c.x - s.x, c.y - s.y) < 130) c.gone = 1;
      [-1, 1].forEach((k, i) => { const cx = s.x + s.tx * k * 86, cy = s.y + s.ty * k * 86; mkCar(i ? 'suv' : 'muscle', cx, cy, s.a + (k > 0 ? Math.PI : 0) + .5 * k, { keep: 1, evn: 'deal' + i, col: ['#3a1714', '#123338', '#2c1c3c'][T.g[i]], taken: 1 }); for (let n = 0; n < 3; n++) evGang(T, cx - s.tx * k * 34 - s.ty * (n - 1) * 27, cy - s.ty * k * 34 + s.tx * (n - 1) * 27, { ev: 'deal', sd: i, cap: GANGS[T.g[i]].c, shirt: ['#33302e', '#3a3a40', '#4a4138'][n], gun: n === 1 && st.hm > 2 ? 'smg' : 'pistol', a: s.a + (k > 0 ? Math.PI : 0) }); }); T.bag = evBag(s.x, s.y, EVPAY() * 1.1).id; return true;
    },
    tick(T, dt) {
      const l = evFolk(), got = !pickups.some(k => k.id === T.bag); T.fight = T.fight || nearD(T.x, T.y) < 520 || T.t > 60; if (got && !T.got) { T.got = 1; const who = closest(T.x, T.y); for (const p of l) { angry(p); p.tg = who; } if (l.length) { evSay(l[0], 'Hey! He’s got the bag!'); as(who, () => hooks.toast('They saw you take it.')); } T.s = 2; }
      const sides = [0, 1].map(i => l.filter(p => p.sd === i)); if (!T.got && (!sides[0].length || !sides[1].length)) { const w = l[0]; if (!w) { T.s = 1; if (T.t > 200) evOver(); return; } T.s = 1; T.win = (T.win || 0) + dt; for (const p of l) { p.foe = null; if (T.win > 4) move(p, T.x, T.y, 52, dt); } if (T.win > 4 && l.some(p => hyp(p.x - T.x, p.y - T.y) < 16)) { const k = pickups.find(k => k.id === T.bag); if (k) { k.t = -1; NET.ev('px', k.id); } const c = evCar('deal' + w.sd); if (nearD(T.x, T.y) < 700) hooks.each(() => 'They took the bag and left.'); for (const p of l) p.gone = 1; if (c) { c.ai = 'traffic'; c.sp = 170; if (!takeLane(c)) c.ai = null; } evOver(); } return; }
      if (T.got && (!l.length || !l.some(p => p.mad && p.madT > time))) { evOver(); return; } if (T.t > 260) evOver();
    },
    ai(p, dt, D) { const T = EV.T; if (evHurt(p)) { angry(p); return false; } if (p.mad) return false; const l = evFolk().filter(q => q.ev === 'deal' && q.sd !== p.sd && !q.mad); if (T && T.fight && l.length) evFight(p, l, dt, .1); else if (!T || !T.win) p.a += clamp(angd(p.a, Math.atan2(EV.on.y - p.y, EV.on.x - p.x)), -3 * dt, 3 * dt); return true; },
  },
  chase: { // one driver running, two police cars right behind him
    go(T) {
      const s = evSpot(LANE, 600, 1100); if (!s) return false; const c = mkCar(st.hm > 3 ? pick(['sport', 'coupe', 'drift']) : pick(['muscle', 'sedan', 'hatch']), s.x, s.y, s.a, { keep: 1, evn: 'run', ai: 'traffic', panic: 999, pv: clamp((closest(s.x, s.y).car || CARS[myCar().t]).max * .8, 138, 235), sp: 200, e: s.e.id, dir: s.dir, s: s.s, f: 150, taken: 1, col: pick(['#c22a20', '#d9a520', '#e8e4da', '#1f5f7a']) }); c.trunk = [cleanBag(EVPAY() * .9)]; Object.assign(T, { x: s.x, y: s.y, tr: [], len: 0, pub: { nid: c.nid } });
      for (let i = 0; i < 40; i++) T.tr.push([s.x - s.tx * (400 - i * 10), s.y - s.ty * (400 - i * 10)]); for (let i = 0; i < 2; i++) mkCar('police', s.x - s.tx * (110 + i * 80), s.y - s.ty * (110 + i * 80), s.a, { cop: 1, patrol: 1, evs: 1, keep: 1, ai: 'script', evn: 'law' + i, col: '#22262b', back: 105 + i * 74, taken: 1 }); return true;
    },
    tick(T, dt) {
      const c = evCar('run'), law = [0, 1].map(i => evCar('law' + i)).filter(q => q && q.ai === 'script' && !ALL.some(p => p.car === q)); if (T.s === 0) {
        if (!c || ALL.some(q => q.car === c)) { evOver(); return; } T.x = c.x; T.y = c.y; const e = T.tr[T.tr.length - 1]; if (hyp(c.x - e[0], c.y - e[1]) > 9) { T.tr.push([c.x, c.y]); if (T.tr.length > 90) T.tr.shift(); } c.panic = 99; if (c.max0 && c.hp < c.max0 * .5 || c.knock > 0 && hyp(c.vx, c.vy) < 60 || T.t > 95) {
          const near1 = nearD(c.x, c.y) < 760; T.s = 1; T.t1 = T.t; c.ai = null; c.panic = 0; c.brake = 1; c.thr = 0; snd.play('crash', c.x, c.y); part(c.x + Math.cos(c.a) * 20, c.y + Math.sin(c.a) * 20, 14, { v: 60, c: '#77797a', r: 5, life: 1.4, grow: 12, k: 2 });
          const p = evGang(T, c.x - Math.sin(c.a) * 24, c.y + Math.cos(c.a) * 24, { ev: 'chase', cap: '#23262a', shirt: '#7a3a2a', hp: 60 }); if (p) { p.st = 'up'; T.man = p; } if (near1) { st.favor = 1; hooks.each(() => 'You stopped him. The cops owe you one.'); } return;
        }
        if (!law.length) { T.s = 3; T.t1 = T.t; c.panic = 0; c.sp = 110; const v = Math.round(EVPAY() * .5 / 10) * 10, q = closest(c.x, c.y); if (q === ME) { st.cash += v; hooks.toast('+' + usd(v) + '. “I owe you one!”'); snd.play('cash'); } else NET.to(q, 'sc', v, '“I owe you one!”'); evOver(); return; }
      } else if (T.s === 1) { const p = T.man; if (p && !p.dead) { p.st = 'up'; p.a += dt * .3; } for (const q of law) if (q && hyp(q.vx, q.vy) < 20 && !q.out1) { q.out1 = 1; const k = mkP('cop', q.x + Math.sin(q.a) * 22, q.y - Math.cos(q.a) * 22, { ev: 'chase', shirt: '#26364c', cap: '#161c26', gun: 'pistol', hp: 60 }); k.car0 = q; } if (T.t - T.t1 > 13) { for (const q of people) if (q.ev === 'chase') q.gone = 1; const k = c && c.trunk; if (c && !ALL.some(q => q.car === c)) { c.gone = nearD(c.x, c.y) > viewR() ? 1 : 0; } evOver(); } }
    },
    ai(p, dt, D) { const T = EV.T; if (!T) return true; if (p.kind === 'cop') { if (heat > 0 || evHurt(p)) { p.ev = 0; if (!heat) crime(20, p); return false; } const m = T.man; if (m && !m.dead) { if (hyp(m.x - p.x, m.y - p.y) > 20) move(p, m.x, m.y, 74, dt); else if (!m.bust) { m.bust = 1; snd.play('cuffs', m.x, m.y); snd.shout('cuffs', m.x, m.y); } } return true; } if (evHurt(p)) { angry(p); return false; } return true; },
  },
  flat: { // two guards, a jack, and the back doors
    if: () => st.hm > 0,
    go(T) {
      const s = evSpot(35, 560, 1200, 330); if (!s) return false; for (const c of cars) if (!c.mine && !ALL.some(q => q.car === c) && hyp(c.x - s.x, c.y - s.y) < 90) c.gone = 1; const c = mkCar('armor', s.x, s.y, s.a, { keep: 1, evn: 'flat', taken: 1, col: '#5d6b62' }); c.hp = c.max0; Object.assign(T, { x: s.x, y: s.y, a: s.a, n: 3, pub: { nid: c.nid, n: 3, a: +s.a.toFixed(3) } });
      const at = (f, r) => [s.x + s.tx * f - s.ty * r, s.y + s.ty * f + s.tx * r], g = (f, r, o) => { const [x, y] = at(f, r); mkP('guard', x, y, { ev: 'flat', hx: x, hy: y, role: 'std', gun: 'pistol', hp: 85, shirt: '#3c4a44', cap: '#1f2a26', sus: 0, a: s.a, ...o }); }; g(-14, 19, { job: 'wheel' }); g(44, 0, { job: 'walk', wp: [at(46, 0), at(46, 27), at(-4, 31), at(-52, 26), at(-4, 31), at(46, 27)], wi: 0 }); if (st.hm > 4) g(12, 30, { job: 'walk', role: 'rush', gun: 'smg', wp: [at(20, 31), at(-20, 31)], wi: 0 }); return true;
    },
    tick(T, dt) {
      const c = evCar('flat'), l = evFolk(); T.held = T.n < 3; if (!c) { evOver(); return; } if (ALL.some(q => q.car === c)) { c.trunk = Array.from({ length: T.n }, () => cleanBag(EVPAY() * .4)); NET.trunk(c); for (const p of l) angry(p); hooks.each(() => 'You’re driving the money truck. It’s all in the back.'); T.n = 0; evOver(); return; }
      if (T.n <= 0) { T.gone = (T.gone || 0) + dt; if (!l.length) { evOver(); return; } if (T.gone > 9 && !T.found) { T.found = 1; if (!l.some(p => p.mad)) { evSay(l[0], 'Wait. Where’s the money?'); as(closest(c.x, c.y), () => crime(14, { x: c.x, y: c.y })); } } if (T.gone > 14 && !l.some(p => p.mad)) { evOver(); return; } } if (T.t > 170 && !l.some(p => p.mad) && !duo().some(q => hyp(q.x - c.x, q.y - c.y) < 120)) { for (const p of l) p.gone = 1; c.ai = 'traffic'; c.sp = 110; if (!takeLane(c)) c.ai = null; if (nearD(c.x, c.y) < 600) hooks.each(() => 'They fixed the tire.'); evOver(); return; } T.pub.n = T.n; T.pub.nid = c.nid;
    },
    ai(p, dt, D) { // they look at whoever gets close. Come from behind them and they don't
      p.muz -= dt; if (evHurt(p)) p.mad = 1; const c = evCar('flat'); if (p.mad) { if (!p.told) { p.told = 1; for (const q of evFolk()) if (q.ev === 'flat') { q.mad = 1; q.cool = .3 + R() * .6; } as(P, () => crime(24, p)); snd.play('up'); } if (p.sees && D < 380 && !P.dead) { p.madT = time + 9; foeFight(p, D, dt); } else if (c) { if (hyp(c.x - p.x, c.y - p.y) > 46) move(p, c.x, c.y, 70, dt); if (time > (p.madT || time + 1)) p.mad = p.told = 0; } return true; }
      if (p.job === 'wheel') { p.a += clamp(angd(p.a, Math.atan2(c ? c.y - p.y : 1, c ? c.x - p.x : 0)), -3 * dt, 3 * dt); if (R() < dt * 1.2) { snd.play('click', p.x, p.y); p.sw = 1; } } else { p.wait = (p.wait || 0) - dt; const w = p.wp[p.wi]; if (hyp(w[0] - p.x, w[1] - p.y) < 6) { if (p.wait < -1) p.wait = 1.4 + R() * 2.4; else if (p.wait <= 0) { p.wi = (p.wi + 1) % p.wp.length; p.wait = -.5; } else p.a += Math.sin(time * 1.3 + p.nid) * dt; } else { p.wait = -2; move(p, w[0], w[1], 34, dt); } }
      const see0 = p.sees && !P.dead && D < 165 && Math.abs(angd(p.a, Math.atan2(P.y - p.y, P.x - p.x))) < 1, busy = c && hyp(P.x - c.x, P.y - c.y) < 62 && !P.car, armed = P.gun !== 'fists' && !P.car; p.sus = clamp((p.sus || 0) + (see0 && (busy || armed) ? dt * (busy ? 1.5 : .8) * (D < 80 ? 1.5 : 1) : -dt * .35), 0, 1); if (p.sus >= 1) { p.mad = 1; evSay(p, 'Get away from there!', '#ffb09a'); } return true;
    },
  },
  seller: { // it's hot, it's cheap, and he'd like to leave
    if: () => st.hm > 0 && !!evSale(),
    go(T) {
      const s = evSpot(36, 480, 1000, 300); if (!s) return false; const t = evSale(); for (const c of cars) if (!c.mine && !ALL.some(q => q.car === c) && hyp(c.x - s.x, c.y - s.y) < 80) c.gone = 1; const col = pick(NICE[t] || PAINT), c = mkCar(t, s.x, s.y, s.a, { keep: 1, evn: 'sale', col }), v = Math.round(CARS[t].price * (.34 + R() * .12) / 50) * 50; const x = s.x - s.ty * 24, y = s.y + s.tx * 24; if (blocksWalk(tileAt(x, y))) { c.gone = 1; return false; } mkP('gang', x, y, { ev: 'seller', mob: 1, role: 'std', gun: 'pistol', hp: 70, hx: x, hy: y, shirt: '#6a3f5a', cap: '#2a2430', a: s.a - Math.PI / 2 }); Object.assign(T, { x: s.x, y: s.y, a: s.a, t0: t, v, col, pub: { nid: c.nid, t: t, v } }); return true;
    },
    tick(T, dt) { const c = evCar('sale'), p = evFolk()[0]; if (!c || !p) { evOver(); return; } if (ALL.some(q => q.car === c)) { angry(p); evSay(p, 'Hey! I stole that first!', '#ffb09a'); evOver(); return; } if (T.t > 150 && !duo().some(q => hyp(q.x - c.x, q.y - c.y) < 160)) { p.gone = 1; c.ai = 'traffic'; if (!takeLane(c)) c.ai = null; evOver(); } },
    ai(p, dt, D) { if (evHurt(p) || threat(p)) { angry(p); return false; } p.a += clamp(angd(p.a, D < 260 ? Math.atan2(P.y - p.y, P.x - p.x) : p.a + Math.sin(time + p.nid)), -3 * dt, 3 * dt); if (D < 150 && !p.hey) { p.hey = 1; evSay(p, 'Psst. Want a car?', '#e8dfc9'); } return true; },
  },
  ride: { // he robbed the store, his driver left without him, and there you are
    if: () => ALL.some(q => q.car && !q.pass),
    go(T) {
      const q = pick(ALL.filter(q => q.car && !q.pass)); if (!q) return false; const l = buildings.filter(b => LITTLE(b) && !b.boards && !b.hot && isOpenAt(near1(b).x, near1(b).y) && (D => D > 380 && D < 1000)(hyp(near1(b).x - q.x, near1(b).y - q.y))); if (!l.length) return false; const b = pick(l), f = frontOf(b), r = onRoad(f.x, f.y, 260); if (!r) return false; const d = hyp(f.x - r.x, f.y - r.y) || 1, x = r.x + (f.x - r.x) / d * 58, y = r.y + (f.y - r.y) / d * 58; if (blocksWalk(tileAt(x, y)) || seenBy(x, y, 60)) return false;
      T.man = mkP('ped', x, y, { ev: 'ride', shirt: '#2a2d33', hood: true, hp: 60, hx: x, hy: y }); Object.assign(T, { x, y, pay: Math.round(EVPAY() * .75 / 10) * 10, pub: {} }); return true;
    },
    tick(T, dt) {
      if (T.s === 0) { const p = T.man; if (!p || p.dead || p.gone) { evOver(); return; } if (T.t > 48) { p.st = 'run'; p.t = 9; p.ev = 0; evOver(); } return; }
      const q = T.who; T.x = q.x; T.y = q.y; T.held = 1; if (q.dead || !ALL.includes(q)) { NET.to(q, 'to', 'He got away while they were busy with you.'); if (q === ME) hooks.toast('He got away while they were busy with you.'); T.held = 0; evOver(); return; } if (!q.car) { if ((T.out = (T.out || 0) + dt) > 25) { NET.to(q, 'to', 'He got tired of waiting and ran.'); if (q === ME) hooks.toast('He got tired of waiting and ran.'); evOver(); return; } } else T.out = 0; const h = as(q, () => heat);
      if (T.t - T.t1 > 14 && h <= 0 && (T.cool = (T.cool || 0) + dt) > 1.5) { if (q === ME) { st.cash += T.pay; hooks.toast('+' + usd(T.pay) + '. He gave you half, like he said.'); snd.play('cash'); snd.play('win'); } else NET.to(q, 'sc', T.pay, 'He gave you half, like he said.'); evOver(); } else if (h > 0) T.cool = 0;
      const L = ['Drive! Drive, drive, drive!', 'My driver left. My own brother. Can you believe that?', 'You’re good at this. You’ve done this before.', 'I said it was a toy gun. He didn’t think it was funny.'], i = (T.t - T.t1) / 13 | 0; if (i < L.length && i !== T.li) { T.li = i; if (q === ME) msgs.push(['Your passenger', L[i]]); else NET.to(q, 'ms', 'Your passenger', L[i]); }
    },
    ai(p, dt, D) { p.st = 'idle'; p.a += clamp(angd(p.a, Math.atan2(P.y - p.y, P.x - p.x)), -5 * dt, 5 * dt); p.walk += Math.abs(Math.sin(time * 7)) * 60 * dt; p.moved = time; if (evHurt(p)) { p.ev = 0; p.st = 'run'; p.t = 9; return false; } if (D < 330 && time > (p.hey || 0)) { p.hey = time + 4.5; evSay(p, pick(['Hey! You with the car!', 'Drive me! I’ll split it with you!', 'Come on, come on!']), '#ffe2a0'); } return true; },
  },
  spill: { // somebody pulled an ATM out of a wall and dropped it
    go(T) {
      const s = evSpot(0, 420, 900); if (!s) return false; Object.assign(T, { x: s.x, y: s.y, pub: { a: +(s.a + .5).toFixed(2) } }); T.ids = []; for (let i = 0; i < 16; i++) { const a = R() * TAU, r = 18 + R() * 88, x = s.x + s.tx * Math.cos(a) * r * 1.7 - s.ty * Math.sin(a) * r * .5, y = s.y + s.ty * Math.cos(a) * r * 1.7 + s.tx * Math.sin(a) * r * .5; if (blocksWalk(tileAt(x, y))) continue; T.ids.push(dropPick({ k: 'cash', x: Math.round(x), y: Math.round(y), v: Math.max(5, Math.round(EVPAY() * (.03 + R() * .04))), t: 110 }).id); }
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, p = mkPed(s.x + Math.cos(a) * 95, s.y + Math.sin(a) * 60); p.ev = 'spill'; p.umb = false; p.wt = 2 + R() * 6; if (blocksWalk(tileAt(p.x, p.y))) p.gone = 1; } return true;
    },
    tick(T, dt) { const n = pickups.filter(k => T.ids.includes(k.id)).length; if (!n || T.t > 100) { evOver(); return; } if (R() < dt * 5 && nearD(T.x, T.y) < 500) part(T.x + (R() - .5) * 150, T.y + (R() - .5) * 90, 1, { v: 34, c: '#8fbf84', r: 2.2, life: 1.8, k: 1 }); },
    ai(p, dt, D) { if (p.st !== 'idle' || threat(p) || evHurt(p)) return false; const T = EV.T; if (!T || nearD(T.x, T.y) > 720) return true; if ((p.wt -= dt) > 0) { p.a += Math.sin(time * 2 + p.nid) * dt * 2; return true; } const l = pickups.filter(k => T.ids.includes(k.id)); let b = null, bd = 1e9; for (const k of l) { const d = hyp(k.x - p.x, k.y - p.y); if (d < bd) { bd = d; b = k; } } if (!b) return false; if (bd < 9) { b.t = -1; NET.ev('px', b.id); p.wt = 1.2 + R() * 1.6; snd.near('grab', p.x, p.y, .5); } else move(p, b.x, b.y, 66, dt); return true; },
  },
};
function evSale() { const top = Math.max(...STORES.filter(s => s.k === 'cars' && s.hm <= st.hm + 2).map(s => s.hm)), have = new Set(st.cars.map(c => c.t)), l = STORES.filter(s => s.k === 'cars' && s.hm <= top && s.hm >= top - 4).flatMap(s => s.stock).filter(t => !have.has(t) && CARS[t].price > CARS[myCar().t].price * .6); return l.length ? l[(EV.id * 7 + (st.played / 60 | 0)) % l.length] : null; }
const evPull = c => EV.T && (EV.T.k === 'flat' || EV.T.k === 'seller') && !c.evn && hyp(EV.T.x - c.x, EV.T.y - c.y) < 150 ? -17 : 0; // room to get past
const evAI = (p, dt, D) => p.ev === 'fight' ? ringFolk(p, dt, D) : p.ev === 'race' ? raceFolk(p, dt, D) : p.ev === 'hunt' ? HUNT.ai(p, dt, D) : EV.on && EVK[p.ev] ? EVK[p.ev].ai(p, dt, D) : false;
function evScript(c, dt) { // the police cars behind the one that's running: they drive exactly where he drove
  if (c.evn.startsWith('rk')) { raceCar(c, dt); return; } if (c.evn.startsWith('hv')) { HUNT.drive(c, dt); return; }
  const T = EV.T; if (!T || !T.tr) { c.ai = null; return; } if (c.hp < c.max0 * .45) { c.ai = null; c.evs = 0; c.brake = 1; return; } const l = T.tr, run = evCar('run'); let b = 0, bd = 1e9; for (let i = 0; i < l.length; i++) { const d = (l[i][0] - c.x) ** 2 + (l[i][1] - c.y) ** 2; if (d < bd) { bd = d; b = i; } } const left = (l.length - 1 - b) * 9.6 + (run ? hyp(run.x - l[l.length - 1][0], run.y - l[l.length - 1][1]) : 0), q = l[Math.min(l.length - 1, b + 4)], sp = run ? hyp(run.vx, run.vy) : 0, want = T.s ? Math.max(0, (left - c.back * .7) * 1.6) : clamp(sp + (left - c.back) * 1.5, 0, 330); c.f = (c.f || 0) + clamp(want - (c.f || 0), -420 * dt, 260 * dt);
  const a = Math.atan2(q[1] - c.y, q[0] - c.x), da = angd(c.a, a); if (c.f > 6) c.a += clamp(da * 6, -4, 4) * dt * clamp(c.f / 50, 0, 1); c.steer = clamp(da * 1.4, -1, 1); c.vx = Math.cos(c.a) * c.f; c.vy = Math.sin(c.a) * c.f; c.x += c.vx * dt; c.y += c.vy * dt; hitScenery(c);
}

/* ---------- what you can do about it ---------- */
function streetAct() {
  const E = EV.on; if (!E || P !== ME || P.dead) return null; const at = (x, y, r) => hyp(P.x - x, P.y - y) < r, act0 = (w, x, y, label, hold) => ({ k: 'street', w, x, y, label, hold: hold || 0 });
  if (E.k === 'flat' && !P.car && E.n > 0) { const x = E.x - Math.cos(E.a) * 38, y = E.y - Math.sin(E.a) * 38; if (at(x, y, 27)) return st.bags.length >= BAGS ? act0('no', x, y, 'Your hands are full') : act0('bag', x, y, 'Take a bag of money, ' + E.n + ' left', 1.9); }
  if (E.k === 'seller' && !P.car) { const c = cars.find(c => c.nid === E.nid); if (c && at(c.x, c.y, 58)) return hunted() ? act0('no', c.x, c.y, 'Not with cops around') : act0('buy', c.x, c.y, st.cash < E.v ? CARS[E.t].name + ', ' + usd(E.v) + '. You don’t have that on you' : 'Buy the ' + CARS[E.t].name + ' for ' + usd(E.v), st.cash < E.v ? 0 : .8); }
  if (E.k === 'ride' && E.s === 0 && P.car && !P.pass && at(E.x, E.y, 92)) return hyp(P.car.vx, P.car.vy) > 60 ? act0('no', E.x, E.y, 'Stop to let him in') : act0('in', E.x, E.y, 'Let him in'); return null;
}
function streetDo(a) {
  const E = EV.on; if (!E) return; if (a.w === 'no') { hooks.toast(a.label); return; }
  if (a.w === 'buy') { if (st.cash < E.v) { hooks.toast('You don’t have enough on you.'); return; } if (friendHasCar()) { hooks.toast(friendHasCar().name + ' has your other car out. You can only have one.'); return; } const c = cars.find(c => c.nid === E.nid); if (!c) return; if (st.trunk.length > CARS[E.t].trunk) { hooks.toast('Too many bags for that trunk. Sell some first.'); return; } st.cash -= E.v; st.cars.push({ t: E.t, c: c.col }); st.car = st.cars.length - 1; snd.play('cash'); snd.play('win'); hooks.toast('The ' + CARS[E.t].name + ' is yours. The cops are still looking for it, so lie low for a bit.'); hooks.others('bought a ' + CARS[E.t].name + ' off some guy on the street.'); save(); }
  if (guest()) { TEAM.sync(); NET.tell('sa', a.w); } else streetAsk(a.w);
}
function streetAsk(w) { // host, as whoever asked
  const T = EV.T, E = EV.on; if (!T) return;
  if (w === 'bag' && T.k === 'flat' && T.n > 0) { T.n--; T.pub.n = T.n; const b = cleanBag(EVPAY() * .4); snd.play('grab', P.x, P.y); if (P === ME) evTake(b); else NET.to(P, 'sb', b); noise(P.x, P.y, 60); evTell({ n: T.n }); }
  else if (w === 'buy' && T.k === 'seller') { const c = evCar('sale'), p = evFolk()[0]; if (!c) return; const o = { x: c.x, y: c.y, a: c.a }; unmake(q => q === c || q.mine); const m = mkCar(T.t0, o.x, o.y, o.a, { mine: 1, col: T.col }); m.hot = time + 150; m.taken = 1; if (p) { p.kind = 'ped'; p.ev = 0; p.gun = undefined; p.st = 'run'; p.t = 12; p.told = 1; } evOver(); }
  else if (w === 'in' && T.k === 'ride' && T.s === 0) { T.s = 1; T.t1 = T.t; T.who = P; if (T.man) T.man.gone = 1; snd.play('cardoor', P.x, P.y); crime(36, { x: T.x, y: T.y }); evTell({ s: 1, who: P.pid || 0 }); }
}
function evTake(b) { if (st.bags.length < BAGS) { st.bags.push(b); if (handsFull() && isLong(G0())) ME.gun = 'fists'; hooks.toast('A bag of money, ' + usd(bagWorth(b)) + '.'); } else dropPick({ k: 'bag', bag: b, x: Math.round(ME.x), y: Math.round(ME.y), t: 600 }); hooks.changed(); }
function favorTick(dt) { // you helped the cops once, so once they look the other way
  if (!st.favor || guest() || holding() || !hunted() || level() > 2 || ME.dead) { EV.fav = 0; return; } if ((EV.fav = (EV.fav || 0) + dt) < 5 || lastSeen > 3 || unseen) return; const v = st.favor === 2; st.favor = 0; heat = 0; forget(); hooks.both(v ? 'Detective Vance called them off.' : '“It’s the one who helped us. Let him go.”'); snd.play('win'); hooks.changed();
}

/* ---------- on screen ---------- */
function drawStreet(on) { // under the cars
  const E = EV.on; if (!E || !on(E.x, E.y, 200)) return; const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  if (E.k === 'flat') { g.save(); g.translate(E.x, E.y); g.rotate(E.a); for (const [x, y] of [[-62, 8], [-74, 15], [-84, 22]]) { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x + 1.5, y + 2, 4.6, 0, TAU); g.fill(); g.fillStyle = '#e0682a'; g.beginPath(); g.arc(x, y, 4.4, 0, TAU); g.fill(); g.fillStyle = '#f6efe0'; g.beginPath(); g.arc(x, y, 2.6, 0, TAU); g.fill(); g.fillStyle = '#e0682a'; g.beginPath(); g.arc(x, y, 1.3, 0, TAU); g.fill(); } g.fillStyle = '#17171a'; g.beginPath(); g.arc(-20, 30, 7, 0, TAU); g.fill(); g.fillStyle = '#6a6f74'; g.beginPath(); g.arc(-20, 30, 3.2, 0, TAU); g.fill(); g.strokeStyle = '#b9482a'; g.lineWidth = 2; g.beginPath(); g.moveTo(-9, 14); g.lineTo(-3, 26); g.stroke(); box(-46, 24, 9, 6, '#8a2f26'); if (E.n > 0) { g.fillStyle = '#17171a'; g.fillRect(-31, -10, 5, 20); g.fillStyle = '#7fae74'; for (let i = 0; i < E.n; i++) g.fillRect(-30, -8 + i * 6, 3, 4.4); } g.restore(); }
  if (E.k === 'spill') { g.save(); g.translate(E.x, E.y); g.rotate(E.a); g.fillStyle = 'rgba(0,0,0,.4)'; rr(g, -13, -9, 32, 23, 3); g.fill(); g.fillStyle = '#3f6f92'; rr(g, -15, -12, 32, 23, 3); g.fill(); g.fillStyle = '#25465e'; g.fillRect(-15, 3, 32, 8); g.fillStyle = '#9fd0e6'; g.fillRect(-9, -8, 12, 8); g.fillStyle = '#17171a'; g.fillRect(6, -8, 8, 2); g.fillRect(6, -4, 8, 6); g.strokeStyle = '#5b5f63'; g.lineWidth = 2.4; g.setLineDash([4, 2.4]); g.beginPath(); g.moveTo(17, 0); g.quadraticCurveTo(48, 12, 74, -8); g.stroke(); g.setLineDash([]); for (let i = 0; i < 9; i++) { g.save(); g.translate(h2(i, 5) * 60 - 30, h2(i, 6) * 46 - 22); g.rotate(h2(i, 7) * 6); g.fillStyle = 'rgba(127,174,116,.8)'; g.fillRect(-3, -1.6, 6, 3.2); g.restore(); } g.restore(); }
}
function streetLights(lit) { // hazards and headlights
  const E = EV.on; if (!E) return; const c = E.nid && cars.find(c => c.nid === E.nid); if (E.k === 'flat' && c && blink % 1 < .5) { const u = Math.cos(c.a), v = Math.sin(c.a); for (const f of [-1, 1]) for (const r of [-1, 1]) lit('lamp', c.x + u * f * 26 - v * r * 10, c.y + v * f * 26 + u * r * 10, 46, .8, .6); } if (E.k === 'seller' && c && blink % 2.4 < 1.3 && blink % .5 < .28) { const u = Math.cos(c.a), v = Math.sin(c.a); lit('white', c.x + u * 40, c.y + v * 40, 90, .9, .5); }
  if (E.k === 'deal') for (const q of cars) if (EVOWN(q) && on2(q)) lit('lamp', q.x + Math.cos(q.a) * 40, q.y + Math.sin(q.a) * 40, 80, .8, .2);
}
const on2 = q => hyp(q.x - cam.x, q.y - cam.y) < 900;
function evBlip(mx, my, S0, q) { // a white ! on the small map
  const E = EV.on; if (!E || deepAt(P) || E.k === 'ride' && E.s) return; let dx = (E.x - P.x) / T * q, dy = (E.y - P.y) / T * q; const o = Math.max(Math.abs(dx), Math.abs(dy)), lim = S0 / 2 - 11; if (hyp(E.x - P.x, E.y - P.y) > 1500) return; if (o > lim) { dx *= lim / o; dy *= lim / o; } const X = mx + S0 / 2 + dx, Y = my + S0 / 2 + dy, k = 1 + Math.sin(blink * 5) * .12; g.fillStyle = '#0d0c0e'; g.beginPath(); g.arc(X, Y, 9 * k, 0, TAU); g.fill(); g.fillStyle = '#f3ead4'; g.beginPath(); g.arc(X, Y, 7.4 * k, 0, TAU); g.fill(); g.fillStyle = '#17161a'; g.textAlign = 'center'; g.font = '800 13px "Saira Condensed",sans-serif'; g.fillText('!', X, Y + 4.6);
}
function streetHud(F) { // what it is, once you're close
  const E = EV.on; if (!E) return; if (E.k === 'ride' && E.s && E.who === (ME.pid || 0)) { tx2(hunted() ? 'Lose the cops and he pays you' : 'Almost there. Keep driving', view.w / 2, 92, F(23), '#ffd98a'); return; } const D = hyp(E.x - P.x, E.y - P.y); if (D > 430 || E.k === 'ride' && E.s) return; g.textAlign = 'center'; tx2(evName[E.k], view.w / 2, 92, F(24, 800), '#f3ead4'); const s = { deal: E.s ? E.s === 2 ? 'Get out of there' : 'The bag’s still on the ground' : 'Take the bag, or let them finish', chase: E.s ? 'His trunk’s right there. So are two cops' : 'Ram him, or ram the cops', flat: 'Don’t let them see you at the back doors', seller: 'Cheap, because it’s stolen', ride: 'Lose the cops and he splits it with you', spill: 'Grab it before they do' }[E.k]; tx2(s, view.w / 2, 116, F(18, 600), '#d6ccb8');
}
