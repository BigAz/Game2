// REDLINE - Detective Vance. The other cops forget you. She doesn't. She starts a folder on you after your first big score,
// and everything you do goes in it. She turns up at places you robbed, sits outside your house, and follows you to learn
// your car. At 100% she has enough, and everybody comes. You can lose her, paint the car, pay her, take the folder, make a
// deal with her, or kill her. She never says where Tino is, because she doesn't know either.
// The host runs her. Friends get HUNT.on, a short note about where she is and what she's doing.
'use strict';
const VN = 'Detective Vance';
const VANCE = {
  laundry: 'Good evening. This is Detective Vance. You don’t know me yet. I’m standing in a laundromat with no money in it. I just wanted to say hello.',
  jewel: 'Sterling’s son cried for an hour. I gave him my coffee. I started a folder on you tonight. It’s thin. They all start thin.',
  convoy: 'A garbage truck. I’ve been a detective for twenty-six years, and I laughed out loud. Then I wrote it down.',
  train: 'I walked four miles of track today, looking for your footprints. I found one. You’ve got a small hole in your left shoe.',
  museum: 'I used to take my daughter to see that crown. Now we go and look at an empty glass box. She likes the box, so I’m not angry.',
  printer: 'Somebody paid for lunch with one of your hundreds. It’s very good work. The sandwich was only okay.',
  casino: 'I watched you on forty-one cameras last night. You walk like somebody who grew up around here. So did I.',
  movie: 'I saw the movie. You’re the best actor in it. I’ve watched your scene about sixty times now.',
  yacht: 'I get seasick, so I watched your boat go down from the pier. I brought a chair.',
  evidence: 'You were in my building. You walked right past my desk, and you didn’t take anything off it. I suppose I should say thank you.',
  airport: 'I was at the airport last night. I had a ticket and everything. You were four minutes early. That almost never happens to me.',
  bank: 'So that was the bank. Everybody I work with has gone home. I’m still here. I think you knew I would be.',
  prison: 'There’s a man walking around today who wasn’t on any list I could find. I’m not going to write that one down.',
  hello: ['You walked right up to my window. Most people don’t do that.', 'Hello again. I was going to wave, but you looked busy.', 'You found me. That’s all right. I wasn’t really hiding.'],
  want: ['What do I want? I want to finish one. One whole case, start to end. You’d be surprised how often somebody makes it go away.', 'I don’t hate you. I want you to know that. I just think you should be in a room with a door that locks.', 'People keep disappearing from my files. They’re not dead, and they’re not in any jail I can call. Your friend is one of them. I don’t know where he is, and I don’t like that.', 'You should get some sleep. You look tired. I look tired, too. I think it’s this city.'],
  pay: ['An envelope. Okay. A few pages are going to fall out of your folder tonight. I’m very clumsy.', 'Every time you do this, I sleep a little worse. So it’s going to cost a little more every time.'],
  deal: 'There’s something I want more than you. Shut down one of those gang hideouts, boss and all, and your folder goes in the fire. I don’t say things I don’t mean.',
  done: 'I heard about the hideout. So I had a little fire in my sink tonight. It burned for a long time. You had a thick folder.', done2: 'If my people ever get too close to you, I’ll see what I can do. Once in a while. Don’t get used to it.',
  plate: 'That’s a nice car. I wrote down the plate. Everybody on patrol has it now.', file: 'You took my folder. I’m not mad. I know most of it by heart. But that was the good copy.', caught: 'That’s not yours. Step away from the car, please.',
  war: 'I have enough now. I’m sorry. I really am. Stay where you are. They’re coming to you.', away: 'You got away. All right. I’ll start again. I’m very good at starting again.', jail: 'You’ll be out by the morning. You always are. I just wanted you to know I was there.',
};
const HUNT = {
  on: null, T: null, next: 90, q: [], sc: null, mn: 0, sent: '',
  busy: () => !!HUNT.on, q0: () => st.hunt && !st.hunt.dead && !st.hunt.truce ? st.hunt : null,
  knows(c) { const h = st.hunt; return !!(h && h.car && c && c.mine && h.car.t === c.type && h.car.c === c.col && st.played - h.kt < 900 && !h.truce); }, // she passed your car around
  say(s, wait = 0) { if (!guest()) this.q.push([time + wait, s]); },
  add(n, quiet) { const h = this.q0(); if (!h || guest()) return; const a = Math.round(h.c); h.c = clamp(h.c + n, 0, 100); const b = Math.round(h.c); if (!quiet && b !== a) hooks.both('Vance’s case on you: ' + b + '%.'); gpsT = 0; },
  did(id, loud) { if (guest()) return; if (!st.hunt) { st.hunt = { c: 0, kt: 0, pay: 0, n: 0, w: 0 }; this.next = 240; } const h = this.q0(); if (!h) { if (id === 'prison' && !st.hunt.dead) this.say(VANCE.prison, 40); return; } this.add((loud ? 24 : 17) * (1 - .4 * ALL.filter(q => q.mk).length / ALL.length), 1); if (VANCE[id]) this.say(VANCE[id], 55); if (id === 'prison') h.truce = 1; },
  saw(n, x, y) { if (!(P.mk && R() < .6) && this.q0() && !guest() && n >= 18 && !live() && st.played - (st.hunt.sT || 0) > 280) { this.sc = { x, y, t: time }; if (this.next < 1e8) this.next = Math.min(this.next, 24); } },
  tell(o) { this.on = o ? { ...(this.on || {}), ...o } : null; const j = JSON.stringify(this.on); if (j !== this.sent || this.mn !== MATES.length) { this.sent = j; this.mn = MATES.length; NET.all('hv', this.on); } },
  reset() { this.on = this.T = this.sc = null; this.q = []; this.sent = ''; this.next = Math.max(this.next, 45); },
  car(x, y, a, o) { return mkCar('sedan', x, y, a, { keep: 1, evn: 'hv', ai: 'script', taken: 1, col: '#4b5057', f: 0, ...o }); },
  body(x, y, o) { return mkP('cop', x, y, { ev: 'hunt', vance: 1, shirt: '#75674f', hair: '#b3aca0', skin: '#c99773', gun: 'pistol', hp: 140, sus: 0, ...o }); },
  over(gap) { const T = this.T, c = T && T.c; if (c && !c.boom && cars.includes(c)) { c.evn = ''; c.keep = 0; c.ai = 'traffic'; c.sp = 125; c.panic = 0; if (!takeLane(c)) c.ai = null; } if (T && T.p && !T.p.dead) T.p.gone = 1; this.T = null; this.next = gap || 150 + R() * 140; this.tell(null); },
  tick(dt) {
    if (guest() || titleish()) return; for (const q of ALL) if (q.car && !q.pass && !q.dead) { const l = q.tr0 = q.tr0 || [], e = l[l.length - 1]; if (!e || hyp(e[0] - q.car.x, e[1] - q.car.y) > 10) { if (e && hyp(e[0] - q.car.x, e[1] - q.car.y) > 160) l.length = 0; l.push([q.car.x, q.car.y]); if (l.length > 120) l.shift(); } } // where you've driven
    if (this.q.length && this.q[0][0] < time && quietNow() && !live() && !hunted() && !inRedJob() && !ME.dead) { const s = this.q.shift()[1]; msgs.push([VN, s]); NET.all('ms', VN, s); if (this.q.length) this.q[0][0] = Math.max(this.q[0][0], time + 6); if (!st.tips.vance) { st.tips.vance = 1; hooks.tip(VN + ' has a folder on you, and it gets thicker every job. Lose her, pay her, or deal with her. You can see how much she has when you pause.'); } }
    if (!st.hunt && didOf('laundry').n && !live() && !tale().out) { st.hunt = { c: 20, kt: 0, pay: 0, n: 0, w: 0 }; this.next = 200; this.say(VANCE.laundry, 45); } // a save from before she was around
    const h = st.hunt; if (h && h.truce && st.played - (h.ft || 0) > 720 && !st.favor) { st.favor = 2; h.ft = st.played; } if (h && !h.truce && !h.dead && h.deal !== undefined && this.dens() > h.deal) { h.truce = 1; h.c = 0; h.ft = st.played; this.say(VANCE.done, 14); this.say(VANCE.done2, 22); hooks.both('Vance burned your folder.'); if (this.T && this.T.k !== 'war') this.over(); }
    if (this.T) { this.run(dt, this.T); return; } if (!this.q0()) return; if (!hunted()) h.c = Math.max(0, h.c - dt / 190);
    if ((this.next -= dt) > 0) return; if (live() || inRedJob() || EV.T || RACE.on || TL.ring || TL.call || heat > 0 || ALL.some(q => q.dead || deepAt(q)) || this.q.length) { this.next = 6; return; } if (h.c >= 99.5) { this.warrant(); return; }
    const s = this.sc && time - this.sc.t < 260 ? this.sc : null; this.next = s && this.scene(s) || h.c >= 38 && R() < .55 && this.stake() || h.c >= 8 && this.tail() ? 1e9 : 7;
  },
  dens: () => GANGS.reduce((n, _, g) => n + (denOf(g).n || 0), 0),
  /* ---- three ways she turns up ---- */
  tail() { // she slides in behind you, a good way back
    const l = ALL.filter(q => q.car && !q.pass && (q.tr0 || []).length > 66 && hyp(q.car.vx, q.car.vy) > 60); if (!l.length) return false; const q = pick(l), t = q.tr0; for (let i = t.length - 34; i >= 4; i -= 3) { const [x, y] = t[i]; if (seenBy(x, y, 40) || cars.some(c => hyp(c.x - x, c.y - y) < 60)) continue; const b = t[i + 2], c = this.car(x, y, Math.atan2(b[1] - y, b[0] - x), { f: hyp(q.car.vx, q.car.vy) }); this.T = { k: 'tail', c, q, t: 0, w: 0, far: 0, idle: 0, hp: c.hp }; this.tell({ k: 'tail', nid: c.nid, pid: q.pid || 0, w: 0, s: 0 }); return true; } return false;
  },
  scene(s) { // at the place you just robbed, with a notebook
    this.sc = null; if (nearD(s.x, s.y) > 1500 || R() < .3) return false; const r = onRoad(s.x, s.y, 420); if (!r) return false; const dir = r.tx * 1 + r.ty * .01 >= 0 ? 1 : -1, p = roadP(r.e, dir, clamp(dir > 0 ? r.s : r.e.len - r.s, 60, r.e.len - 60), 37); if (seenBy(p.x, p.y, 40)) { this.sc = s; return false; } const d = hyp(s.x - p.x, s.y - p.y) || 1, k = Math.min(d - 6, 88) / d, x = p.x + (s.x - p.x) * k, y = p.y + (s.y - p.y) * k; if (blocksWalk(tileAt(x, y))) return false; for (const c of cars) if (!c.mine && !ALL.some(q => q.car === c) && hyp(c.x - p.x, c.y - p.y) < 62) c.gone = 1;
    const c = this.car(p.x, p.y, Math.atan2(p.ty, p.tx)), b = this.body(x, y, { a: Math.atan2(s.y - y, s.x - x), hx: x, hy: y }); st.hunt.sT = Math.round(st.played); this.T = { k: 'scene', c, p: b, t: 0, hp: c.hp, a: b.a }; this.tell({ k: 'scene', nid: c.nid, out: 1, pn: b.nid }); return true;
  },
  stake() { // across from your place, engine off
    const h = homeNow().park; if (nearD(h.x, h.y) > 1500) return false; const l = streetsNear(h.x, h.y, 420); for (let k = 0; k < 40 && l.length; k++) { const e = pick(l), dir = R() < .5 ? 1 : -1, s = lerp(armR(e, endOf(e, -dir)) + 40, e.len - armR(e, endOf(e, dir)) - 40, R()), p = roadP(e, dir, s, 37), D = hyp(p.x - h.x, p.y - h.y), w = roadP(e, dir, s, 60); if (!(D > 170 && D < 400) || seenBy(p.x, p.y, 40) || bAt(p.x, p.y) || blocksWalk(tileAt(p.x, p.y)) || blocksWalk(tileAt(w.x, w.y)) || !isOpenAt(p.x, p.y) || hyp(homeNow().spot.x - p.x, homeNow().spot.y - p.y) < 70) continue; for (const c of cars) if (!c.mine && !ALL.some(q => q.car === c) && hyp(c.x - p.x, c.y - p.y) < 62) c.gone = 1;
      const c = this.car(p.x, p.y, Math.atan2(p.ty, p.tx)); this.T = { k: 'stake', c, t: 0, hp: c.hp, w: 0, ph: 9 + R() * 6, e, dir, s }; this.tell({ k: 'stake', nid: c.nid, out: 0 }); return true; } return false;
  },
  warrant() { const h = st.hunt; h.w++; this.T = { k: 'war', t: 0 }; this.tell({ k: 'war' }); msgs.push([VN, VANCE.war]); NET.all('ms', VN, VANCE.war); snd.play('up'); louNews('warrant'); },
  run(dt, T) {
    const h = st.hunt, c = T.c; T.t += dt; if (T.k === 'war') { if (T.t > 7 && !T.go) { const q = ALL.find(q => !q.dead && !deepAt(q)); if (!q || live()) { T.t = 0; return; } T.go = 1; as(q, () => { crime(64); heat = Math.max(heat, 52); see(); }); hooks.both('Every cop in the city is looking for you.'); hooks.changed(); } if (T.go) { if (ALL.some(q => q.dead)) { h.c = 34; this.say(VANCE.jail, 25); this.over(420); } else if (T.t > 12 && !hunted() && heat <= 0) { h.c = 48; this.say(VANCE.away, 12); this.over(420); } } return; }
    if (live() || inRedJob()) { this.over(); return; } if (!c || !cars.includes(c)) { this.over(); return; } if (c.boom) { if (T.p) { this.over(); this.add(6); } else this.killed(); return; } if (ALL.some(q => q.car === c)) { this.steal(ALL.find(q => q.car === c)); return; } if (c.hp < T.hp && c.knock > 0 && !ALL.some(q => q.car && hyp(q.car.x - c.x, q.car.y - c.y) < 95)) T.hp = c.hp; if (c.hp < T.hp - 5) { // traffic bumped her, or was that you?
      this.call(closest(c.x, c.y), 1); return; } if (heat > 0 && T.k !== 'scene') { T.hot = (T.hot || 0) + dt; if (T.hot > 3) { this.over(150); return; } }
    if (T.k === 'tail') { const q = T.q, D = hyp(c.x - q.x, c.y - q.y); if (q.dead || !ALL.includes(q)) { this.over(); return; } if (q.car && D < 470) T.w += dt; if (D > 900) T.far += dt * 2; else if (D > 560) T.far += dt; else T.far = Math.max(0, T.far - dt); T.idle = q.car && hyp(q.car.vx, q.car.vy) > 25 ? 0 : T.idle + dt;
      if (T.far > 5) { const n = T.w > 6; this.over(); if (n) { hooks.both('You lost Detective Vance.'); this.add(-4, 1); snd.play('win'); } return; } if (T.w > 52) { this.plate(q); this.over(); return; } if (T.idle > 45 && D > 100 || T.t > 170) { this.over(); return; } this.tell({ w: Math.round(T.w / 52 * 20) / 20, s: T.t > 3 && D < 520 ? 1 : 0 }); return; }
    if (nearD(c.x, c.y) > 1700 || T.t > (T.k === 'scene' ? 130 : 240) && !(T.p && nearD(T.p.x, T.p.y) < 90)) { this.over(); return; } const p = T.p; if (p && p.dead) { this.over(500); return; }
    if (T.k === 'stake') { // in the car for a while, then out to stretch her legs, then back
      if (!p) { for (const q of ALL) if (q.car && q.car.mine && !q.pass && !this.knows(q.car) && hyp(q.x - c.x, q.y - c.y) < 300 && los(c.x, c.y, q.x, q.y, isOpaque)) { T.w += dt; if (T.w > 5) { T.w = -1e9; this.plate(q); } } if ((T.ph -= dt) < 0 && !ALL.some(q => !q.car && hyp(q.x - c.x, q.y - c.y) < 60)) { const d = roadP(T.e, T.dir, T.s - 4, 58), f = roadP(T.e, T.dir, clamp(T.s + (T.s > T.e.len / 2 ? -1 : 1) * 135, 46, T.e.len - 46), 64); if (blocksWalk(tileAt(d.x, d.y))) { T.ph = 20; return; } T.p = this.body(d.x, d.y, { hx: f.x, hy: f.y, st0: 'go', wt: 0, away: Math.atan2(f.y - d.y, f.x - d.x) }); snd.play('cardoor', c.x, c.y); this.tell({ out: 1, pn: T.p.nid }); } }
      else if (p.st0 === 'in') { p.gone = 1; T.p = null; T.ph = 22 + R() * 12; snd.play('cardoor', c.x, c.y); this.tell({ out: 0, pn: 0 }); } }
    if (T.p && !T.got) { const p = T.p, q = ALL.filter(q => !q.car && !q.dead && hyp(q.x - c.x, q.y - c.y) < 44).sort((a, b) => hyp(a.x - p.x, a.y - p.y) - hyp(b.x - p.x, b.y - p.y))[0], D = q ? hyp(q.x - p.x, q.y - p.y) : 1e9, sees = q && D < 240 && Math.abs(angd(p.a, Math.atan2(q.y - p.y, q.x - p.x))) < .95 && los(p.x, p.y, q.x, q.y); p.sus = clamp((p.sus || 0) + (sees ? dt * (D < 100 ? 1.5 : 1) : -dt * .4), 0, 1); if (p.sus >= 1) { evSay(p, 'Step away from the car, please.', '#cfd9ff'); this.call(q, 0); return; } }
    if (T.got && (T.got -= dt) <= 1) { this.over(); }
  },
  plate(q) { const h = st.hunt, c = q.car; if (!c) return; if (c.mine) { h.car = { t: c.type, c: c.col }; h.kt = st.played; this.say(VANCE.plate, 3); as(q, () => hooks.toast('Vance knows your car. Paint it, or use another one for a while.')); } else { c.hot = time + 200; as(q, () => hooks.toast('Vance ran the plate. She knows this car is stolen.')); } this.add(6, 1); },
  call(q, hit) { // you hit her car, or put your hand in it. She calls it in
    const T = this.T, c = T.c, p = T.p; this.add(8); this.say(hit ? '' : VANCE.caught, 0); this.q = this.q.filter(l => l[1]); if (p) { p.ev = 0; p.car0 = c; p.sus = 0; T.p = null; } this.T = null; c.evn = ''; c.keep = 0; if (p) c.ai = null; else { c.cop = 1; c.crew = 1; c.ai = 'cop'; c.role = 0; } this.next = 260; this.tell(null); as(q, () => { crime(26); see(); });
  },
  steal(q) { const T = this.T, c = T.c, p = T.p; c.evn = ''; c.keep = 0; c.ai = null; T.c = null; if (p) { p.ev = 0; p.car0 = null; T.p = null; } this.T = null; this.next = 260; this.tell(null); this.took(q); as(q, () => { crime(30); see(); }); },
  took(q) { this.add(-40); st.hunt.fn = (st.hunt.fn || 0) + 1; this.say(VANCE.file, 16); louNews('folder'); if (q === ME) this.read(); else NET.to(q, 'hw', 'read'); },
  killed() { const h = st.hunt; if (!h || h.dead) return; h.dead = 1; h.c = 0; h.car = null; const q = P; this.T = null; this.q = []; this.tell(null); as(q, () => { crime(95); heat = Math.max(heat, 78); see(); goDeadly('You killed Detective Vance. Every cop in the city wants you dead.'); }); hooks.both('You killed Detective Vance. Every cop in the city wants you dead.'); louNews('vdead'); hooks.changed(); save(); },
  /* ---- how she moves ---- */
  drive(c, dt) {
    const T = this.T; if (!T || T.c !== c) { c.ai = null; return; } if (T.k !== 'tail') { c.f = c.vx = c.vy = 0; return; } const l = T.q.tr0 || [], q = T.q.car; if (l.length < 2) { c.f = Math.max(0, c.f - 200 * dt); } let b = 0, bd = 1e9; for (let i = l.length - 1; i >= 0; i--) { const d = hyp(l[i][0] - c.x, l[i][1] - c.y); if (d < bd - 2) { bd = d; b = i; } } const left = (l.length - 1 - b) * 10.5, sp = q ? hyp(q.vx, q.vy) : 0, back = 235 + Math.sin(time * .5) * 30, want = clamp((left > back - 40 ? sp : 0) + (left - back) * 1.1, 0, 262), n = l[Math.min(l.length - 1, b + 4)];
    c.f += clamp(want - c.f, -300 * dt, 190 * dt); if (n && c.f > 4) { const da = angd(c.a, Math.atan2(n[1] - c.y, n[0] - c.x)); c.a += clamp(da * 5.5, -3.6, 3.6) * dt * clamp(c.f / 50, 0, 1); c.steer = clamp(da * 1.4, -1, 1); } c.brake = want < c.f - 20 ? 1 : 0; c.vx = Math.cos(c.a) * c.f; c.vy = Math.sin(c.a) * c.f; c.x += c.vx * dt; c.y += c.vy * dt; hitScenery(c);
  },
  ai(p, dt, D) {
    const T = this.T; if (!T || T.p !== p) { p.ev = 0; return false; } if (evHurt(p)) { const q = closest(p.x, p.y); evSay(p, 'Shots fired. It’s the folder one.', '#cfd9ff'); this.call(q, 1); return false; } const turn = a => p.a += clamp(angd(p.a, a), -3 * dt, 3 * dt);
    if (T.k === 'scene') { const k = T.t % 11; turn(k > 7.5 && k < 10 ? T.a + (k < 8.7 ? 1.7 : -1.7) : T.a + Math.sin(time * .8) * .2); return true; } const c = T.c;
    if (p.st0 === 'go') { if (hyp(p.hx - p.x, p.hy - p.y) < 8) { p.st0 = 'look'; p.wt = 13; } else move(p, p.hx, p.hy, 38, dt); } else if (p.st0 === 'look') { turn(p.away + Math.sin(time * .6) * .45); if ((p.wt -= dt) < 0) { p.st0 = 'back'; p.wt = 0; } } else if (p.st0 === 'back') { const x = c.x - Math.sin(c.a) * 21, y = c.y + Math.cos(c.a) * 21; p.wt += dt; if (hyp(x - p.x, y - p.y) < 12 || p.wt > 9) p.st0 = 'in'; else move(p, x, y, 38, dt); } return true;
  },
  /* ---- what you can do ---- */
  act() {
    const E = this.on; if (!E || !E.nid || P !== ME || P.dead || hunted()) return null; const c = cars.find(c => c.nid === E.nid); if (!c || hyp(c.vx, c.vy) > 25) return null; const p = E.out && people.find(p => p.nid === E.pn), A = (w, x, y, label, hold) => ({ k: 'vance', w, x, y, label, hold: hold || 0 });
    if (p && !P.car && hyp(P.x - p.x, P.y - p.y) < 40) return A('talk', p.x, p.y, 'Talk to ' + VN); if (E.out && !E.got && !P.car && hyp(P.x - c.x, P.y - c.y) < 36) return A('file', c.x, c.y, 'Take her case file', 2.3); if (!E.out && hyp(P.x - c.x, P.y - c.y) < (P.car ? 78 : 40) && !(P.car && hyp(P.car.vx, P.car.vy) > 40)) return A('talk', c.x, c.y, 'Talk to ' + VN); return null;
  },
  do(a) { if (a.w === 'file') { if (guest()) NET.tell('hw', 'file'); else this.hear('file'); } else this.talk(); },
  price: () => Math.round(EVPAY() * 1.1 * Math.pow(1.5, Math.min(6, st.hunt.pay || 0)) / 50) * 50,
  talk() {
    const h = st.hunt, v = this.price(), n = h.n || 0; const l = [{ k: 'want', b: 'What do you want from me?', t: 'Just talk. It’s free.' }, { k: 'pay', b: 'Hand her an envelope, ' + usd(v), t: st.cash < v ? 'You don’t have that on you.' : 'A big part of her case goes missing.', off: st.cash < v }]; if (st.hm >= 4) l.push(h.deal === undefined ? { k: 'deal', b: 'Offer her something better', t: 'There has to be somebody she wants more than you.' } : { k: 'deal', b: 'About that deal', t: 'She still wants one of the gang hideouts shut down.' }); l.push({ k: 'no', b: 'Walk away', t: 'She’ll be here if you need her. That’s sort of the problem.' });
    cards([[VN, VANCE.hello[Math.min(2, n)]]], () => ask(VN, VN, l, k => { if (k === 'no') { this.tellHost('bye'); return; } if (k === 'pay') { if (st.cash < v) return; st.cash -= v; snd.play('cash'); hooks.changed(); } const s = k === 'want' ? VANCE.want[n % 4] : k === 'pay' ? VANCE.pay[h.pay ? 1 : 0] : VANCE.deal; this.tellHost(k); cards([[VN, s]], () => setMode('play')); }));
  },
  tellHost(k) { if (guest()) NET.tell('hw', k); else this.hear(k); },
  hear(k) { // host, as whoever did it
    const h = st.hunt, T = this.T; if (!h) return; if (k === 'file') { if (!T || !T.p || T.got) return; T.got = 9; this.tell({ got: 1 }); snd.play('paper', T.c.x, T.c.y); this.took(P); return; } h.n = (h.n || 0) + 1; if (k === 'pay') { h.pay = (h.pay || 0) + 1; this.add(-35); } if (k === 'deal' && h.deal === undefined) { h.deal = this.dens(); hooks.others('made a deal with Detective Vance. Shut down a gang hideout.'); } if (T && T.k !== 'war' && k !== 'want') this.over(330); save();
  },
  read() { // what she wrote about you
    const h = st.hunt, did = Object.keys(JOBS).filter(id => didOf(id).n && id !== 'prison').map(id => JOBS[id].short || JOBS[id].name), nk = nickName(), t = myCar(), w = did.slice(-3);
    cardsAll([['Her folder', (nk ? 'People call them ' + nk + '. ' : 'Nobody knows the name. ') + 'Quiet type. Tips well. Always checks a door twice before going in.', 1], ['Her folder', 'I know it was them at ' + (w.length ? w.length > 1 ? w.slice(0, -1).join(', ') + ' and ' + w[w.length - 1] : w[0] : 'the last three places') + '. I can’t prove ' + (w.length > 1 ? 'any of it' : 'it') + '. Drives a ' + CARS[t.t].name + (h.car ? '. Everybody has the plate' : '. Still need the plate') + '.', 1], ['Her folder', 'Had a friend, Tino. Went to prison, and then the paper just stops. I asked where he is. They told me to stop asking. So I’m still asking.', 1]], () => setMode('play'));
  },
  /* ---- on screen ---- */
  mine() { const E = this.on; return E && E.k === 'tail' && E.s && (E.pid === (ME.pid || 0) || ME.car && MATES.some(q => q.pid === E.pid && q.car === ME.car)); },
  hud(F) {
    const E = this.on; if (!E || E.k === 'war' || hunted()) return false; const c = cars.find(c => c.nid === E.nid); if (!c) return false; const D = hyp(c.x - P.x, c.y - P.y); if (this.mine()) { g.textAlign = 'center'; tx2(VN + ' is behind you', view.w / 2, 92, F(24, 800), '#cfd9ff'); tx2('Lose her before she gets your plate, or stop and talk', view.w / 2, 116, F(18, 600), '#d6ccb8'); const w = 190, x = view.w / 2 - w / 2; g.fillStyle = 'rgba(14,13,16,.8)'; g.fillRect(x - 2, 126, w + 4, 9); g.fillStyle = '#8fb0ff'; g.fillRect(x, 128, w * E.w, 5); return true; }
    if (E.k === 'tail' || D > 330) return false; g.textAlign = 'center'; tx2(VN, view.w / 2, 92, F(24, 800), '#cfd9ff'); tx2(E.got ? 'You’ve got the folder. Go' : E.k === 'stake' ? E.out ? 'She’s out of the car. Her folder isn’t' : 'She’s watching your place' : 'She’s looking around. Her folder’s in the car', view.w / 2, 116, F(18, 600), '#d6ccb8'); return true;
  },
  blip(mx, my, S0, q) { const E = this.on; if (!E || !E.nid || deepAt(P)) return; const c = cars.find(c => c.nid === E.nid); if (!c || E.k === 'tail' && !this.mine()) return; const dx = (c.x - P.x) / T * q, dy = (c.y - P.y) / T * q; if (Math.max(Math.abs(dx), Math.abs(dy)) > S0 / 2 - 9) return; const X = mx + S0 / 2 + dx, Y = my + S0 / 2 + dy; g.fillStyle = '#0d0c0e'; g.beginPath(); g.arc(X, Y, 7.4, 0, TAU); g.fill(); g.fillStyle = '#8fb0ff'; g.beginPath(); g.arc(X, Y, 5.6, 0, TAU); g.fill(); g.fillStyle = '#0d0c0e'; g.beginPath(); g.arc(X, Y, 2.2, 0, TAU); g.fill(); },
  draw(on) { const E = this.on, p = E && E.out && people.find(p => p.nid === E.pn); if (!p || !on(p.x, p.y, 60) || p.vis < .3) return; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.globalAlpha = .13; g.fillStyle = '#cfd9ff'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 120, -.8, .8); g.fill(); g.restore(); if (p.sus > .03) { g.lineWidth = 2.4; g.strokeStyle = '#8fb0ff'; g.beginPath(); g.arc(p.x, p.y, 15, -Math.PI / 2, -Math.PI / 2 + TAU * p.sus); g.stroke(); } },
  lights(lit) { const E = this.on, c = E && E.nid && cars.find(c => c.nid === E.nid); if (c && E.k === 'stake' && !E.out) lit('lamp', c.x + Math.cos(c.a) * 4, c.y + Math.sin(c.a) * 4, 30, .55, .25); },
  pane() { const h = st.hunt; if (!h) return ''; const s = h.dead ? 'Detective Vance is dead. The cops still haven’t forgiven you, and they’re harder to lose.' : h.truce ? 'Detective Vance burned your folder. Once in a while she calls the cops off.' : ''; if (s) return `<div class="vcase"><span>${s}</span></div>`; return `<div class="vcase"><i style="width:${Math.round(h.c)}%"></i><b>Detective Vance’s case on you: ${Math.round(h.c)}%</b><span>${h.car && st.played - h.kt < 900 ? 'She knows your ' + CARS[h.car.t].name + '. Paint it, or use another car.' : h.c > 74 ? 'She almost has enough. Pay her, or get that folder.' : h.deal !== undefined ? 'Shut down a gang hideout and she burns the folder.' : 'It grows with every big job. At 100% they all come for you.'}</span></div>`; },
};
function streetReset(all) { // you died, or a different game got loaded
  if (all) { EV.on = EV.T = null; EV.sent = ''; EV.next = 50; RACE.T = RACE.crowd = null; RACE.near = 0; RACE.ck = 12; raceSet(null); HUNT.reset(); return; } if (guest()) return; if (RACE.on) raceStop(); if (EV.T) evOver(50); if (HUNT.T && HUNT.T.k !== 'war') HUNT.over(120); for (const c of cars) if (c.evn) { c.evn = ''; c.keep = 0; c.glow = null; c.ai = null; c.vx = c.vy = 0; } RACE.crowd = null;
}
Object.assign(RADIO_NEWS, { // what Late Lou says about all this
  race: ['Somebody’s racing cars down by the water again. I’m supposed to tell you that’s bad. It’s bad. Who won?', 'The city wants to remind everybody that the speed limit is thirty. The city has clearly never met Juno.'],
  warrant: ['Every police car in the city just went the same way. If you’re who I think you are, turn left. If you’re not, have a nice night.'],
  folder: ['Somebody took a folder out of a detective’s car tonight. She called me about it. She wasn’t even yelling. That’s so much worse.'],
  vdead: ['They found Detective Vance tonight. I didn’t like her much. She listened to this show, though. Every single night. I’m going to play something slow.'],
});
