// REDLINE - playing online, up to four of you.
// The host's game runs the city: traffic, police, people. Each player's own device runs their own character,
// car, aim and shooting, so nobody waits on the internet to see their own moves. Everybody finds the host
// with a 4-letter room code through the free PeerJS server, then talks to the host directly. The host passes things on between friends.
'use strict';
const BUILD = 76; // everybody needs the same version of the game
const MAXP = 4, PCOL = ['#ff9a3c', '#5cc4ff', '#8fe06a', '#ff8ad0']; // the most players in one game, and everyone's color: the host, then whoever joins first, second and third
const NETHZ = 30, ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ', ROOM = 'redline-inner-city-', SITE = /github\.io$/.test(location.hostname) ? location.host + location.pathname.replace(/\/(index\.html)?$/, '') : 'bigaz.github.io/redline';
const STS = ['idle', 'run', 'run2', 'up', 'dance', 'cower'], LOUD = new Set(['crash', 'smash', 'bump', 'cardoor', 'thud', 'door', 'boom', 'glass', 'cuffs', 'horn']);
const wrapA = a => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; }, q4 = v => Math.round(v * 4), now = () => performance.now();
const mkLink = c => ({ c, fast: null, sure: null, held: [], m: null, info: null, pid: null, uid: '', name: '', live: false, evq: [], fxq: [], known: new Set(), offs: [], off: null, rxT: -1, rxL: 0, rxAt: now(), rtt: 0, gap: 1000 / NETHZ, jit: 60, snapN: 0, team: null }); // one connection. The host has one for every friend, a friend only has the one to the host
const NET = {
  dead: new Set(), defs: new Map(), live: false, guest: false, role: null, as: '', rx: false, noPart: false, state: '', code: '', n: 1, peer: null, links: [], lag: 0, uid: '', from: null,
  get up() { return this.links[0]; }, get rtt() { return Math.max(0, ...this.links.filter(L => L.live).map(L => L.rtt)); },
  id() { return this.n++ + (this.guest ? ME.pid * 1e6 : 0); },
  on() { return this.links.filter(L => L.live); },
  ev(...a) { if (this.live && !this.rx) for (const L of this.links) if (L.live) L.evq.push(a); },       // something in the city changed
  tell(...a) { if (!this.live) return; a.unshift('@'); if (!this.guest && P !== ME && P.L) { P.L.evq.push(a); return; } for (const L of this.links) if (L.live) L.evq.push(a); }, // a friend asks the host to do something. The host tells whoever it's about, or everybody
  all(...a) { if (this.live) for (const L of this.links) if (L.live) L.evq.push(['@', ...a]); }, // everybody, whoever it's about
  hit(c, d) { if (this.guest) this.tell('hc', c.nid, d); else this.to(this.pal(c.own), 'hc', c.nid, d); }, // a car somebody else is in charge of got hurt
  to(q, ...a) { if (!this.live || !q || q === ME) return; if (this.guest && q.pid) this.tell('>', q.pid, ...a); else if (q.L && q.L.live) q.L.evq.push(['@', ...a]); }, // just this one player
  evTo(q, ...a) { if (this.live && q.L && q.L.live) q.L.evq.push(a); },
  fx(x, y, d, ...a) { if (this.live) for (const L of this.links) if (L.live && L.fxq.length < 60 && (this.guest ? MATES : [L.m]).map(q => this.eye(q)).some(q => Math.abs(x - q.x) < d && Math.abs(y - q.y) < d)) L.fxq.push(a); }, // sounds and sparks, fine to lose
  obj(o) { if (this.live && !this.rx) this.ev('ob', objects.indexOf(o), +!!o.got, +!!o.cracked, o.sm || 0, +!!o.open, o.gr || 0, o.val || 0, o.tile && solid[o.tile] !== S.PROP ? 1 : 0); },
  trunk(c) { if (!c.mine) this.ev('ct', c.nid, c.trunk || []); },
  shot(b, o, g) { if (g && g.fx === 'flame' && R() < .7) return; if (this.live && !b.ghost && (b.team === 0 || !this.guest)) this.ev('sh0', Math.round(b.x), Math.round(b.y), +Math.atan2(b.vy, b.vx).toFixed(3), +b.t.toFixed(2), b.dmg, b.team, o.car && b.team === 0 ? o.car.nid : o.nid || 0, b.team === 0 ? gunSound(g) : '', ME.pid || 0, g ? GUNS.findIndex(q => q.id === g.id) : 0); },
  car(id) { return id ? cars.find(c => c.nid === id) : null; }, who(id) { return people.find(p => p.nid === id); }, pal(pid) { return ALL.find(q => (q.pid || 0) === pid); },

  eye(q) { return q.wat && this.pal(q.wat - 1) || q; }, // where they're looking from: themselves, or the friend they're watching

  /* ---------- connecting ---------- */
  lib() { return window.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/peerjs.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); }); },
  opts() { return Object.assign({ debug: 0, config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }], sdpSemantics: 'unified-plan' } }, window.NETCFG || {}); },
  time() { const L = this.guest && this.links[0]; return L && L.off !== null ? now() - L.off + L.rtt / 2 : now(); }, // the host's clock, so the radio plays the same thing everywhere at once
  myName() { return this.as || this.name() || 'Player ' + ((ME.pid || 0) + 1); },
  name() { let n = ''; try { n = localStorage.getItem('redline-name') || ''; } catch (e) { } return n.trim().slice(0, 12); },
  myId() { // the same on this browser every time, so your cash and guns are waiting for you in a friend's game
    let n = ''; try { n = localStorage.getItem('redline-id') || ''; if (!n) localStorage.setItem('redline-id', n = Math.floor(R() * 2 ** 48).toString(36)); } catch (e) { } return n || Math.floor(R() * 2 ** 48).toString(36);
  },
  async host() { // opens a room; you can keep playing while you wait
    this.end(true); this.role = 'host'; this.uid = this.myId(); this.state = 'starting'; this.tries = 0; hooks.net(); try { await this.lib(); } catch (e) { this.fail('This browser couldn’t load the online part. Try Chrome.'); return; } if (this.role === 'host') this.open();
  },
  open() {
    let s = ''; for (let i = 0; i < 4; i++) s += pick(ABC); this.code = s; const peer = this.peer = new Peer(ROOM + s.toLowerCase(), this.opts());
    peer.on('open', () => { if (this.peer === peer && this.state === 'starting') { this.state = 'waiting'; hooks.net(); } });
    peer.on('connection', c => { if (this.peer !== peer) return; if (this.links.length >= MAXP - 1) { c.on('open', () => { c.send({ full: 1 }); setTimeout(() => c.close(), 600); }); return; } const L = this.link(c); setTimeout(() => { if (!L.live) this.drop(L); }, 25000); });
    peer.on('disconnected', () => setTimeout(() => { if (this.peer === peer && !peer.destroyed && peer.disconnected) try { peer.reconnect(); } catch (e) { } }, 3000));
    peer.on('error', e => { if (this.peer !== peer) return; if (e.type === 'unavailable-id' && this.tries++ < 6) { this.peer = null; peer.destroy(); this.open(); return; } if (this.state === 'starting') this.fail(this.why(e)); });
  },
  why(e) { return e && e.type === 'browser-incompatible' ? 'This browser can’t play online. Try Chrome.' : 'Couldn’t reach the online server. It only works at ' + SITE + ', and some networks block it.'; },
  async join(code) {
    this.end(true); this.role = 'guest'; this.uid = this.myId(); this.state = 'joining'; this.code = code; hooks.net(); try { await this.lib(); } catch (e) { this.fail('This browser couldn’t load the online part. Try Chrome.'); return; } if (this.role !== 'guest') return;
    const peer = this.peer = new Peer(this.opts()), cant = 'Couldn’t connect to your friend. A network may be blocking it: try home Wi-Fi or a phone hotspot.';
    peer.on('open', () => { if (this.peer !== peer || this.links.length) return; this.link(peer.connect(ROOM + code.toLowerCase(), { reliable: true, serialization: 'json' })); this.timer = setTimeout(() => { if (this.state === 'joining') this.fail(cant); }, 20000); });
    peer.on('error', e => { if (this.peer !== peer || this.state !== 'joining') return; this.fail(e.type === 'peer-unavailable' ? 'No game found with the code ' + code + '. Check it with your friend.' : this.why(e)); });
  },
  link(c) { // two lines on one connection: a fast one that never waits for lost messages, and a sure one for things that must arrive
    const L = mkLink(c), ok = () => this.links.includes(L); this.links.push(L);
    c.on('open', () => {
      if (!ok()) return; const pc = c.peerConnection, fast = L.fast = pc.createDataChannel('fast', { negotiated: true, id: 201, ordered: false, maxRetransmits: 0 }), sure = L.sure = pc.createDataChannel('sure', { negotiated: true, id: 202 }); sure.addEventListener('open', () => { const l = L.held; L.held = []; for (const m of l) this.put(L, 'sure', m); });
      fast.onmessage = e => this.later(() => { if (ok()) this.onFast(L, JSON.parse(e.data)); }); sure.onmessage = e => this.later(() => { if (ok()) this.onSure(L, JSON.parse(e.data)); });
      const hi = () => { if (!ok() || L.info || L.live) return; this.put(L, 'sure', { hi: { v: BUILD, name: this.name(), uid: this.uid, sv: readSlot('online') } }); setTimeout(hi, 700); }; if (this.role === 'guest') hi(); // the friend says hi first, then the host sends the shared save. A slow host can miss the first one, so it's said again until there's an answer
      L.rxAt = now(); pc.addEventListener('connectionstatechange', () => { if (ok() && pc.connectionState === 'failed') this.gone(L, 'lost'); });
    });
    c.on('data', d => { if (d && d.full) this.fail('That game is full. Four players is the most.'); }); c.on('close', () => { if (ok()) this.gone(L, 'lost'); }); c.on('error', () => { }); return L;
  },
  later(f) { if (this.lag) setTimeout(f, this.lag); else f(); }, // lag is only for testing
  put(L, k, m) { const ch = L[k]; if (k === 'sure' && (!ch || ch.readyState === 'connecting')) { L.held.push(m); return; } try { if (ch && // a message can come in before our own side says it's open, so the answer waits a moment
    ch.readyState === 'open' && !(k === 'fast' && ch.bufferedAmount > 90000)) ch.send(JSON.stringify(m)); } catch (e) { } },
  fail(msg) { this.end(true); this.state = 'error'; this.err = msg; hooks.net(); },
  drop(L) { if (!this.links.includes(L)) return; this.links = this.links.filter(q => q !== L); L.live = false; setTimeout(() => { try { L.c.close(); } catch (e) { } }, 300); },

  /* ---------- starting and stopping ---------- */
  hello(L, h) {
    if (h.v !== BUILD) { if (this.role === 'guest') { this.fail('You have different versions of the game. Everybody needs to refresh the page (Ctrl+Shift+R).'); return; } this.put(L, 'sure', { hi: { v: BUILD, name: '' } }); hooks.toast((h.name || 'Somebody') + ' has a different version of the game. Everybody needs to refresh the page.'); setTimeout(() => this.drop(L), 500); return; }
    if (this.role === 'guest') { clearTimeout(this.timer); L.info = h; hooks.join(h); return; } if (L.info) return; L.info = h;
    L.pid = [1, 2, 3].find(n => !this.links.some(q => q.pid === n)); let u = h.uid || Math.floor(R() * 2 ** 48).toString(36); while (u === this.uid || this.links.some(q => q !== L && q.uid === u)) u += '+'; L.uid = u; { const n = h.name || 'Player ' + (L.pid + 1), used = [this.myName(), ...this.links.filter(q => q !== L).map(q => q.name)]; let k = 1; L.name = n; while (used.includes(L.name)) L.name = n + ' ' + ++k; } // two tabs in one browser still count as two people
    if (!this.live && h.sv && st.id && h.sv.id === st.id && h.sv.played > st.played + 30) hooks.newer(h, u); // you played further on their device, so carry on from there
    const sv = TEAM.hosted(L); this.put(L, 'sure', { hi: { v: BUILD, name: this.myName(), uid: this.uid, pid: L.pid, you: L.uid, nm: L.name, all: this.list(L), sv } }); hooks.toast(L.name + ' is connecting.');
  },
  list(L) { return MATES.filter(q => q.L !== L).map(q => ({ pid: q.pid, uid: q.uid, name: q.name })); }, // who else is playing
  mate(h, L) { return { pid: h.pid, uid: h.uid, L, x: ME.x, y: ME.y, a: 0, vx: 0, vy: 0, w: 0, ad: 90, hp: MAXHP, gun: 'fists', walk: 0, swing: 0, flash: 0, car: null, dead: 0, player: 1, name: h.name || 'Player ' + (h.pid + 1), vr: 700, bagv: [], shirt: '#4d4636', stripe: PCOL[h.pid], hair: ['#1d1714', '#3b2a1c', '#6d5a3a', '#241a14'][h.pid], skin: ['#8d5a3c', '#c99773', '#a87050', '#e0b48f'][h.pid], cuff: 0, stun: 0, safe: 1 }; },
  add(h, L) { const q = this.mate(h, L); MATES = [...MATES.filter(z => z.pid !== h.pid), q].sort((a, b) => a.pid - b.pid); setAll(); return q; },
  enter() { // the friend steps into the host's city, with the character they have there
    const L = this.up, h = L.info; this.guest = true; this.reset(); ME.pid = h.pid; ME.stripe = PCOL[h.pid]; this.uid = h.you; this.as = h.nm; MATES = []; L.m = this.add({ pid: 0, uid: h.uid, name: h.name }, L); for (const q of h.all) this.add(q, L); streetReset(1); people = []; pickups = []; bullets = []; cars = []; L.team = mkTeam(L); L.team.start(); heat = heatGoal = respond = onWay = 0; if (!blocksWalk(tileAt(ME.x + 26 * h.pid, ME.y))) ME.x += 26 * h.pid; L.live = this.live = true; this.state = 'live'; palKey = ''; this.put(L, 'sure', { go: 1 }); this.flush(); gpsHold = null; gpsPick = GPSTO().findIndex(m => m && m.pal); gpsT = 0; hooks.net(); hooks.toast('You’re in ' + MATE.name + '’s city.'); save();
  },
  welcome(L) { // host side of the same moment
    if (L.live || !L.info) return; const one = !this.live; if (one) { this.guest = false; this.reset(); ME.pid = 0; ME.stripe = PCOL[0]; } for (const q of MATES) this.evTo(q, 'pj', { pid: L.pid, uid: L.uid, name: L.name });
    const m = L.m = this.add({ pid: L.pid, uid: L.uid, name: L.name }, L), s = homeNow().spot; m.x = s.x; m.y = s.y; this.live = L.live = true; L.rxAt = now(); this.state = 'live'; if (one) { twoCases(); for (const c of cars) c.own = c.own || 0; } else newCase(m); this.bfs = ''; this.bfT = 0; this.put(L, 'sure', { city: this.city(), all: this.list(L) }); TEAM.kit = ''; for (const q of MATES) if (q !== m && kitAt(q)) this.to(m, 'kt', q.uid, kitAt(q));
    hooks.net(); hooks.toast(m.name + ' joined your city.'); snd.play('win'); hooks.onAirNow(m); cutJoin(m);
  },
  reset() { Object.assign(this, { acc: 0, tick: 0, defs: new Map(), bfs: '', bfT: 0, rx: false, from: null }); this.dead.clear(); mark = ME; },
  city() { // everything that is broken, open or lying around, for someone who just arrived
    const br = [], fe = []; for (let k = 0; k < solid.length; k++) if (solid0[k] !== solid[k]) { if (solid[k] === S.BROKEN) br.push(k); else if (solid0[k] === S.FENCE && solid[k] === 0) fe.push(k); }
    const D = (l, f) => l.map((p, i) => [i, p]).filter(([, p]) => f(p)).map(([i, p]) => [i, +(p.a || 0).toFixed(2), p.down ? 1 : 0, p.out ? 1 : 0]);
    return { br, fe, tr: D(trees, p => p.down), pr: D(props, p => p.down), la: D(lamps, p => p.down || p.out), xt: xtCity(), d: doors.filter(d => d.lock !== (d.xm ? 1 : d.lock0) || d.down).map(d => [d.id, d.lock, d.down ? 1 : 0, +(d.a || 0).toFixed(2), d.bits || 0]), pk: pickups, ob: objects.map((o, i) => o.got || o.cracked || o.sm || o.gr || o.open ? [i, +!!o.got, +!!o.cracked, o.sm || 0, +!!o.open, o.gr || 0, o.val || 0, o.tile && solid[o.tile] !== S.PROP ? 1 : 0] : 0).filter(Boolean), ct: cars.filter(c => c.trunk && c.trunk.length).map(c => [c.nid, c.trunk]) };
  },
  arrive(c) {
    this.rx = true; xtArrive(c.xt); for (const k of c.br) solid[k] = S.BROKEN; for (const k of c.fe) solid[k] = 0; const F = (l, q) => { for (const [i, a, down, out] of q) { const p = l[i]; if (down) { p.down = time || .01; p.a = a; p.fall = 1; if (l === trees && solid[p.i] === S.TREE) solid[p.i] = 0; } if (out) p.out = 1; } }; F(trees, c.tr); F(props, c.pr); F(lamps, c.la);
    for (const [id, lock, down, a, bits] of c.d) { const d = doors[id]; d.lock = lock; if (down) { d.down = 1; d.open = true; d.s = 1; d.a = a; d.bits = bits; for (const k of d.tiles) solid[k] = S.OPEN; } } for (const o of c.ob) this.onEv(['ob', ...o]); pickups.push(...c.pk); this.trunks = new Map(c.ct); chunks.clear(); this.rx = false;
  },
  leave() { // you, on purpose
    const g = this.guest, was = this.live; for (const L of this.on()) this.put(L, 'sure', { bye: 1 }); if (g) { save(); this.end(true); hooks.left('', ''); return; } this.end(true); if (was) { this.alone(); hooks.toast('You left the online game.'); }
  },
  gone(L, why) { // somebody is no longer here
    if (!this.links.includes(L)) return; const was = L.live, n = L.m ? L.m.name : L.name || 'your friend';
    if (this.role === 'guest') { if (!was) { if (this.state === 'joining') this.fail('Lost the connection to your friend.'); return; } const code = this.code; save(); this.end(true); hooks.left(why === 'bye' ? n + ' closed the game. Your stuff there is saved.' : 'Lost the connection to ' + n + '. Your stuff there is saved, so you can join again.', why === 'lost' ? code : ''); return; }
    this.drop(L); if (!was) { hooks.net(); return; } this.lose(L.m); this.ev('pl', L.pid, why); if (!MATES.length) { this.live = false; this.state = 'waiting'; oneCase(); this.alone(); } hooks.net(); hooks.toast(why === 'bye' ? n + ' left the game.' : 'Lost the connection to ' + n + '.'); save();
  },
  lose(m) { // take them out of the city, along with whoever was only after them
    funLost(m);
    if (!m || !MATES.includes(m)) return; if (cur) { leaveCase(m); const k = root(m.cs); cars = cars.filter(c => !(c.cop && !c.patrol && root(c.cs) === k) || ALL.some(q => q.car === c)); people = people.filter(p => !(p.kind === 'cop' && root(p.cs) === k)); }
    MATES = MATES.filter(q => q !== m); setAll(); if (mark === m) mark = ME; for (const c of cars) if (c.own === m.pid && !this.guest) { c.own = 0; c.n = null; c.thr = c.st = 0; } for (const l of [people, buildings]) for (const k of l) if (k) { if (k.tg === m) k.tg = null; if (k.who === m) k.who = ME; } if (RL.who === m) RL.who = MATE || ME;
  },
  alone() { // the host's city goes on without the others
    if (ME.car && !cars.includes(ME.car)) ME.car = null; ME.pass = 0; if (titleish()) { hooks.net(); return; } applyGates(); palKey = ''; gpsHold = null; gpsPick = 0; gpsT = 0; if (!ME.dead && !isOpenAt(ME.x, ME.y)) { ME.car = null; this.home(); } if (!cars.some(c => c.mine) && !ME.dead) spawnHomeCar(); hooks.net(); save();
  },
  end(quiet) { // close everything
    clearTimeout(this.timer); const p = this.peer, l = this.links, was = this.live; if (!this.guest) for (const m of [...MATES]) this.lose(m); oneCase(); MATES = []; setAll(); this.peer = null; this.links = []; this.live = this.guest = false; this.role = null; this.as = ''; this.state = ''; this.code = ''; ME.pid = 0; delete ME.stripe; mark = ME; for (const c of cars) c.own = 0; for (const L of l) L.live = false; setTimeout(() => { for (const L of l) try { L.c.close(); } catch (e) { } try { p && p.destroy(); } catch (e) { } }, was ? 300 : 0); if (!quiet) hooks.net();
  },
  home() { const h = homeNow().spot; ME.x = h.x; ME.y = h.y; cam.x = ME.x; cam.y = ME.y; },
  respawn() { // the city keeps going while you're down, so only you start over
    WATCH = null; document.body.classList.remove('killed', 'nabbed', 'downed'); Object.assign(ME, { dead: 0, down: 0, out: 0, watching: 0, bust: 0, fall: 0, hurt: 0, stun: 0, cuff: 0, strug: 0, broke: 0, held: 0, car: null, pass: 0, safe: 4, hp: MAXHP }); mini = act = null; this.home(); spawnHomeCar(); gpsT = 0; save(); 
  },
  goTo(q) { // jump to a friend
    q = q || MATE; if (!this.live || ME.dead || !q) return; if (hunted()) { hooks.toast('Lose the cops first.'); return; } if (q.dead) { hooks.toast(q.name + ' is down right now.'); return; } if (inRed(q) !== inRed(ME)) { hooks.toast('You can’t get to ' + q.name + ' from here.'); return; } // in or out of Redline, you use the door
    const x0 = q.x / T | 0, y0 = q.y / T | 0; for (let r = 2; r < 14; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const k = idx(x0 + i, y0 + j); if (!inMap(x0 + i, y0 + j) || solid[k] || !allow[k] || !!bmap[k] !== !!bAt(q.x, q.y)) continue; const x = (x0 + i + .5) * T, y = (y0 + j + .5) * T; if (cars.some(c => hyp(c.x - x, c.y - y) < 34)) continue; ME.car = null; ME.pass = 0; ME.x = x; ME.y = y; ME.safe = 2; cam.x = x; cam.y = y; hooks.toast('You’re with ' + q.name + '.'); return; }
  },

  /* ---------- once a frame ---------- */
  frame(dt) {
    if (!this.live) return; for (const L of this.on()) if (now() - L.rxAt > 9000) this.gone(L, 'lost'); if (!this.live) return; TEAM.tick(dt);
    this.flush(); const step = 1 / (MATES.length > 1 && !this.guest ? 20 : NETHZ); if ((this.acc += dt) < step) return; this.acc = Math.min(this.acc - step, step); this.tick++; const u = this.me(), t = Math.round(now() * 10) / 10; if (!this.guest) { for (const c of cars) { const mv = c.ai || ALL.some(q => q.car === c) || c.fire || Math.abs(c.vx) + Math.abs(c.vy) > 2; c.mvs = mv || c.mvd || this.tick % 6 === c.nid % 6; c.mvd = mv; } this.flags(); }
    const rows = this.guest ? null : MATES.map(q => [q.pid, this.row(q)]);
    for (const L of this.on()) { const m = { t, u }; if (L.rxT >= 0) m.e = Math.round((L.rxT + now() - L.rxL) * 10) / 10; if (L.fxq.length) { m.x = L.fxq; L.fxq = []; } if (this.guest) m.c = cars.filter(c => c.own).map(c => [...this.carRow(c), c.type, c.col, c.mine ? 1 : 0]); else { if (rows.length > 1) m.o = rows.filter(r => r[0] !== L.pid); this.snap(L, m); } this.flush(); this.put(L, 'fast', m); }
  },
  flush() { for (const L of this.links) if (L.live && L.evq.length) { const l = L.evq; L.evq = []; this.put(L, 'sure', { l }); } },
  row(p) { const f = (p.dead ? 1 : 0) | (p.bust ? 2 : 0) | (p.pass ? 4 : 0) | (p.safe > 0 ? 8 : 0) | (p.stun > 0 ? 16 : 0) | (p.fly ? 32 : 0) | (p.swing > .6 ? 64 : 0); return [q4(p.x), q4(p.y), Math.round(wrapA(p.a) * 100), Math.round(p.vx || 0), Math.round(p.vy || 0), GUNS.findIndex(g => g.id === p.gun), f, Math.round(p.hp), Math.round((p.cuff || 0) * 100), p.car ? p.car.nid : 0, st.hm, Math.round(p.vr || 700), p.bagv || [], p.mel || 0, Math.ceil(p.down || 0), p === ME ? WATCH ? (WATCH.pid || 0) + 1 : 0 : p.wat || 0]; },
  me() { const r = this.row(ME); r[11] = Math.round(viewR()); r[12] = st.bags.map(b => +bagFill(b).toFixed(1)); r[13] = Math.max(0, MELEE.findIndex(m => m.id === meleeNow().id)); return r; },
  carRow(c) { return [c.nid, q4(c.x), q4(c.y), Math.round(wrapA(c.a) * 200), Math.round(c.vx), Math.round(c.vy), (c.cop ? 1 : 0) | (c.patrol ? 2 : 0) | (c.block ? 4 : 0) | (c.boom ? 8 : 0) | (c.fire ? 16 : 0) | (c.ai ? 32 : 0) | (c.mine ? 64 : 0) | (c.crew ? 128 : 0) | (c.swap ? 256 : 0) | (c.crewvan ? 512 : 0) | (c.evs ? 1024 : 0) | (c.glow ? 2048 : 0) | (c.down ? 4096 : 0) | (c.thr > 0 ? 8192 : 0) | (c.cvoy ? 16384 : 0) | (c.ai === 'goon' ? 32768 : 0), Math.round(c.dent * 100), Math.round((c.steer || 0) * 9)]; },
  snap(L, m) { // the part of the city around this friend
    const C = [], Q = [], M = L.m, V = this.eye(M), X = V.x, Y = V.y, K = L.known, keep = new Set();
    for (const c of cars) { if (c.own === L.pid || !c.mine && !c.keep && !ALL.some(q => q.car === c) && (Math.abs(c.x - X) > 1500 || Math.abs(c.y - Y) > 1300)) continue; keep.add(c.nid); if (!K.has(c.nid)) { K.add(c.nid); L.evq.push(['cd', c.nid, c.type, c.col, c.trunk && c.trunk.length ? c.trunk : 0]); C.push(this.carRow(c)); continue; } if (c.mvs) C.push(this.carRow(c)); }
    for (const p of people) { if (p.kind === 'pal' || p.role !== 'mark' && (Math.abs(p.x - X) > 1000 || Math.abs(p.y - Y) > 800)) continue; keep.add(p.nid); if (!K.has(p.nid)) { K.add(p.nid); L.evq.push(['pd', p.nid, p.kind, p.skin, p.hair, p.shirt, p.cap || 0, p.hood ? 1 : 0, p.umb || 0, p.swat ? 1 : 0, p.gun || 0, p.b || 0, p.role || 0, p.name || 0]); } const r = [p.nid, q4(p.x), q4(p.y), Math.round(wrapA(p.a) * 100), Math.max(0, STS.indexOf(p.st)) | (p.dead ? 8 : 0) | (p.zap > 0 ? 16 : 0) | (p.down > 0 ? 32 : 0) | (p.mad ? 64 : 0) | (p.muz > 0 ? 128 : 0) | (p.aim > 0 ? 256 : 0) | (p.wind > 0 ? 512 : 0), Math.round(p.hp)]; if (p.call > 0 || p.sus > .02) r.push(Math.round((p.call || 0) * 10), Math.round((p.sus || 0) * 50)); Q.push(r); }
    for (const id of K) if (!keep.has(id)) K.delete(id); m.c = C; m.p = Q; as(M, () => m.h = [Math.round(heat * 10) / 10, Math.round(heatGoal), Math.round(respond * 10) / 10, Math.round(onWay * 10) / 10, +unseen, Math.round(lastSeen * 10) / 10, force, Math.round(lost.x), Math.round(lost.y), mark.pid || 0, M.car && M.car.hot > time ? Math.round(M.car.hot - time) : 0, +st.clock.toFixed(3)]); // the friend's own wanted level
  },
  flags() { if (this.tick < this.bfT) return; this.bfT = this.tick + 15; const h = [], a = []; for (const b of buildings) if (b) { if (b.hot) h.push(b.id); if (b.alarm > 0) a.push(b.id); } const s = h + '|' + a; if (s !== this.bfs) { this.bfs = s; this.ev('bf', h, a); } },

  /* ---------- what arrives ---------- */
  onFast(L, m) {
    if (!L.live) return; const t = now(); L.rxAt = t; if (m.t <= L.rxT) return; const gap = t - L.rxL; L.rxT = m.t; L.rxL = t; if (gap < 500) { L.gap = lerp(L.gap, gap, .05); L.jit = lerp(L.jit, L.gap + Math.abs(gap - L.gap) * 2, .05); }
    L.offs.push(t - m.t); if (L.offs.length > 90) L.offs.shift(); L.off = Math.min(...L.offs); if (m.e !== undefined) { const r = t - m.e; if (r >= 0 && r < 5000) L.rtt = L.rtt ? lerp(L.rtt, r, .08) : r; }
    L.snapN++; const l = [[L.m, m.u]]; if (this.guest) for (const [pid, u] of m.o || []) { const q = MATES.find(q => q.pid === pid); if (q) l.push([q, u]); } for (const [q, u] of l) this.setMate(q, u, m.t);
    if (this.guest) this.onSnap(L, m); else this.onGuestCars(L, m.c || []); for (const [q, u] of l) q.car = this.car(u[9]) || null; if (m.x) this.onFx(L, m.x);
  },
  setMate(M, u, t) { // where a friend is and what they're holding
    const f = u[6], d0 = M.dead, w0 = M.down; M.down = u[14] || 0; M.wat = u[15] || 0; M.n = { t, x: u[0] / 4, y: u[1] / 4, vx: u[3], vy: u[4] }; M.na = u[2] / 100; M.vx = u[3]; M.vy = u[4]; M.gun = (GUNS[u[5]] || GUNS[0]).id; M.dead = f & 1; M.bust = f & 2 ? 1 : 0; M.pass = f & 4 ? 1 : 0; M.safe = f & 8 ? 1 : 0; M.stun = f & 16 ? 1 : 0; M.fly = f & 32 ? M.fly || { t: 0, r: M.na } : null; M.mel = u[13] || 0; if (f & 64 && !(M.swing > .3)) M.swing = 1; if (!M.dead) M.fall = 0; if (M.dead && !d0) hooks.feed(M.pid, M.bust ? 'got busted.' : M.down ? 'is down. Hold E next to them to help.' : 'went down.'); if (M.dead && !M.down && (!d0 || w0)) { if (w0) hooks.feed(M.pid, inJob() ? 'is out.' : 'didn’t make it.'); if (!this.guest) leaveCase(M); } M.hp = u[7]; M.cuff = u[8] / 100; M.vr = u[11]; M.bagv = u[12];
  },
  setCar(c, r, t, L) { const w = c.n && t > c.n.t ? clamp(angd(c.n.a, r[3] / 200) / Math.max(.02, (t - c.n.t) / 1000), -4, 4) : 0; c.n = { t, x: r[1] / 4, y: r[2] / 4, a: r[3] / 200, vx: r[4], vy: r[5], w }; const f = r[6]; c.vx = r[4]; c.vy = r[5]; c.cop = f & 1 ? 1 : 0; c.patrol = f & 2 ? 1 : 0; c.block = f & 4 ? 1 : 0; c.fire = f & 16 ? 1 : 0; c.ai = f & 32 ? f & 1 && !(f & 2) ? 'cop' : f & 32768 ? 'goon' : 'traffic' : null; { const was = c.mine; c.mine = f & 64 ? 1 : 0; if (c.mine && !was) tune(c); } c.crew = f & 128 ? 1 : 0; if (c.bike) { c.down = f & 4096 ? 1 : 0; c.thr = f & 8192 ? 1 : 0; } if (this.guest) { c.swap = f & 256 ? 1 : 0; c.crewvan = f & 512 ? 1 : 0; c.evs = f & 1024 ? 1 : 0; c.cvoy = f & 16384 ? 1 : 0; c.glow = f & 2048 ? glowOf(c) : null; c.glw = c.glow ? 1 : 0; } c.dent = r[7] / 100; c.hp = c.max0 * (1 - c.dent); c.steer = r[8] / 9; c.sn = (L || this.up).snapN; if (f & 8 && !c.boom) { c.boom = 1; c.t = 60; if (ME.car === c) { exitCar(true); hurtP(95, 'The car blew up.'); } } },
  newCar(id, type, col, r, o) { const c = mkCar(type, r[1] / 4, r[2] / 4, r[3] / 200, { nid: id, col, ...o }); return c; },
  onSnap(L, m) {
    for (const r of m.c) { let c = this.car(r[0]); if (!c) { const d = this.defs.get(r[0]); if (!d) continue; c = this.newCar(r[0], d[1], d[2], r, { own: 0 }); if (d[3]) c.trunk = d[3]; else if (this.trunks && this.trunks.has(r[0])) c.trunk = this.trunks.get(r[0]); } if (!c.own) this.setCar(c, r, m.t); }
    const seen = L.snapN; for (const r of m.p) {
      let p = this.who(r[0]); if (!p) { const d = this.defs.get(r[0]); if (!d) continue; p = mkP(d[1], r[1] / 4, r[2] / 4, { nid: r[0], net: 1, a: r[3] / 100, skin: d[2], hair: d[3], shirt: d[4], cap: d[5] || undefined, hood: !!d[6], umb: d[7] || false, swat: !!d[8], gun: d[9] || undefined, b: d[10] || undefined, role: d[11] || undefined, name: d[12] || undefined, buf: [], fall: 0 }); }
      const f = r[4]; p.sn = seen; p.buf.push([m.t, r[1] / 4, r[2] / 4, r[3] / 100]); if (p.buf.length > 8) p.buf.shift(); p.st = STS[f & 7]; p.zap = f & 16 ? .3 : 0; p.down = f & 32 ? .3 : 0; p.mad = f & 64 ? 1 : 0; if (f & 128) p.muz = .05; p.aim = f & 256 ? Math.max(.05, (p.aim || 1.15) - .033) : 0; { const w = p.wind > 0; p.wind = f & 512 ? .2 : 0; if (w && !p.wind) p.sw = 1; } p.call = r[6] ? r[6] / 10 : 0; p.sus = r[7] ? r[7] / 50 : 0; const dead = f & 8 ? 1 : 0; if (dead) { if (!p.dead) { p.dead = 1; p.fall = 0; } p.hp = 0; } else if (!p.pred || time - p.pred > .6 + L.rtt / 500) { p.dead = 0; p.pred = 0; if (p.hp > r[5] || time - (p.hitT || 0) > .5) p.hp = r[5]; }
    }
    people = people.filter(p => !p.net || seen - p.sn < 4); cars = cars.filter(c => { if (c.own || seen - (c.sn || 0) < 32) return true; if (ME.car === c) { exitCar(true); ME.car = null; ME.pass = 0; } return false; });
    const h = m.h, h0 = level(); heat = h[0]; heatGoal = h[1]; respond = h[2]; onWay = h[3]; unseen = !!h[4]; lastSeen = h[5]; force = h[6]; lost.x = h[7]; lost.y = h[8]; mark = this.pal(h[9]) || MATE; if (ME.car && ME.car.own) ME.car.hot = h[10] ? time + h[10] : 0; st.clock = h[11]; if (level() !== h0) { if (level() > h0) snd.play('up'); hooks.changed(); }
  },
  onGuestCars(L, l) { // cars this friend is driving, or owns
    for (const r of l) { if (this.dead.has(r[0])) continue; let c = this.car(r[0]); if (!c) { if (r[0] < 1e6) continue; cars = cars.filter(q => q.mine || ALL.some(z => z.car === q) || q.own || q.ai || hyp(q.x - r[1] / 4, q.y - r[2] / 4) > 44); c = this.newCar(r[0], r[9], r[10], r, { own: L.pid, taken: 1 }); } if (c.own !== L.pid) continue; const hot = c.hot; this.setCar(c, r, L.rxT, L); c.hot = hot; c.mine = r[11]; c.cop = c.patrol = c.block = 0; c.ai = null; }
    cars = cars.filter(c => { if (c.own !== L.pid || L.snapN - (c.sn || L.snapN) < 32) return true; if (ME.car === c) { exitCar(true); ME.car = null; ME.pass = 0; } return false; });
  },
  onFx(L, l) { this.rx = true; try { for (const f of l) { if (f[0] === 's') SFX(f[1], f[2], f[3]); else if (f[0] === 'p') PARTS(f[1], f[2], f[3], f[4]); else if (f[0] === 'd') DECAL(f[1]); } } finally { this.rx = false; } if (!this.guest && MATES.length > 1) for (const f of l) { const x = f[0] === 's' ? f[2] : f[0] === 'p' ? f[1] : f[1].x, y = f[0] === 's' ? f[3] : f[0] === 'p' ? f[2] : f[1].y; if (x !== undefined) for (const K of this.on()) if (K !== L && K.fxq.length < 60 && Math.abs(x - this.eye(K.m).x) < 900 && Math.abs(y - this.eye(K.m).y) < 900) K.fxq.push(f); } },
  onSure(L, m) {
    L.rxAt = now(); if (m.hi) this.hello(L, m.hi); else if (m.go) this.welcome(L); else if (m.city) { this.arrive(m.city); for (const q of m.all || []) if (!MATES.some(z => z.pid === q.pid)) this.add(q, L); } else if (m.bye) this.gone(L, 'bye');
    else if (m.l && L.live) for (const e of m.l) if (L.live) { this.from = L.m; try { if (e[0] === '@') this.onAsk(L, e[1], ...e.slice(2)); else { this.rx = true; try { this.onEv(e, L); } finally { this.rx = false; } if (!this.guest) for (const K of this.on()) if (K !== L) K.evq.push(e); } } catch (er) { console.error(er); } finally { this.from = null; } } // one bad message shouldn't take the rest down with it. What one friend changed, the others need to know too
  },
  onEv(e, L) {
    const [k, a, b, c, d, f, g, h, i, j] = e;
    switch (k) {
      case 'cd': case 'pd': this.defs.set(a, e.slice(1)); if (this.defs.size > 4000) this.defs.delete(this.defs.keys().next().value); break;
      case 'tr': breakTree(trees[a], b); break; case 'la': breakProp(lamps[a], b); break; case 'pr': breakProp(props[a], b); break; case 'fx': fixOne([trees, lamps, props][a][b]); break; case 'lo': lamps[a].out = 1; break;
      case 'gl': if (this.guest) breakGlass(a, b); else as(L ? L.m : ME, () => breakGlass(a, b)); break; case 'fe': if (solid[a] === S.FENCE) solid[a] = 0; dirty(a % MW, a / MW | 0); break;
      case 'do': doors[a].lock = b; doors[a].sm = c; break; case 'dd': { const q = doors[a]; Object.assign(q, { down: 1, open: true, lock: 0, sm: 0, s: 1, a: b, bits: c }); for (const t of q.tiles) solid[t] = S.OPEN; buildings[q.b].trespass = 1; break; }
      case 'ob': { const o = objects[a]; o.got = !!b; o.cracked = c; o.sm = d; o.open = f; o.gr = g; o.val = h; if (b) o.back = time + 240; if (o.tile) solid[o.tile] = i ? 0 : S.PROP; o.shake = time + .14; break; }
      case 'wt': gotTip(a); break; case 'mv': xtGot(a, b, c, d); break; case 'md': xtDaily(a, b); break; case 'hl': heliNet(a, b, c, d); break; case 'rb': resetB(buildings[a]); break; case 'bf': { const H = new Set(a), A = new Set(b); for (const q of buildings) if (q) { q.hot = H.has(q.id) ? 1 : 0; q.alarm = A.has(q.id) ? 30 : 0; } break; }
      case 'pk': if (!pickups.some(q => q.id === a.id)) pickups.push(a); break; case 'px': pickups = pickups.filter(q => q.id !== a); break; case 'cx': { const q = this.car(a); if (q) { if (ME.car === q) { exitCar(true); ME.car = null; ME.pass = 0; } cars.splice(cars.indexOf(q), 1); } for (const K of this.links) K.known.delete(a); break; } case 'ct': { const q = this.car(a); if (q) q.trunk = b; break; }
      case 'bu': { const p = this.who(a); if (p) p.burn = b; break; }
      case 'bl': { const Z = c || 1, D = hyp(ME.x - a, ME.y - b); cam.shake = Math.max(cam.shake, 12 * clamp(1 - D / 500, 0, 1)); if (!ME.car && D < 90 * Z) hurtP(110 * Z * (1 - D / (100 * Z)), 'You stood too close to an explosion.'); break; }
      case 'za': { const p = this.who(a); if (p) zaps.push({ p, t: .35, q: this.pal(b) || ME }); break; } case 'sh': { const p = this.who(a); if (p) { floatText(p.x, p.y - 12, c, '#cfe0ff'); floats[floats.length - 1].slow = 1; snd.shout(b, p.x, p.y); } break; }
case 'sh0': { const z = GUNS[e[10]] || {}, v = z.v || (z.blast ? 460 : 860); bullets.push(dress({ x: a, y: b, vx: Math.cos(c) * v, vy: Math.sin(c) * v, t: d, dmg: f, team: g, own: this.car(h) || this.who(h) || {}, ghost: g === 0 }, z)); if (g === 0) { SFX(i, a, b); const q = this.pal(j); if (q && q !== ME) q.flash = .05; } else { const p = this.who(h); if (p) p.muz = .05; } break; }
      case 'bs0': { const p = this.who(a); if (p) { floatText(p.x, p.y - 16, b, '#ffb09a'); floats[floats.length - 1].slow = 1; } break; } case 'ba': balls.push({ x: a, y: b, vx: Math.cos(c) * 240, vy: Math.sin(c) * 240, t: 2.6, n: 0, r: 0 }); break;
      case 'pj': { const q = this.add(a, L); hooks.toast(q.name + ' joined the game.'); hooks.net(); break; } case 'pl': { const q = this.pal(a); if (q && q !== ME) { this.lose(q); hooks.toast(b === 'bye' ? q.name + ' left the game.' : q.name + ' lost connection.'); hooks.net(); } break; }
      case 'fg': this.calm(); break; case 'st0': H.stop = a; break; case 'to': break;
    }
  },
  calm() { calmT = time + 45; ME.broke = 0; for (const c of cars) c.hot = 0; for (const b of buildings) if (b) b.trespass = 0; heat = heatGoal = respond = onWay = 0; force = 0; hooks.changed(); },
  onAsk(L, k, a, b, c, d, x) {
    const h = !this.guest, me = f => as(L.m, f), pass = () => { if (h) for (const K of this.on()) if (K !== L) K.evq.push(['@', k, a, b, c, d, x]); };
    switch (k) {
      case '>': if (h) { const q = this.pal(a); if (q === ME) this.onAsk(L, b, c, d, x); else if (q) this.to(q, b, c, d, x); } break; // from one friend to another
      case 'fd': case 'ms': case 'cl': case 'ca': case 'ra': case 'nw': case 'sg': hooks.heard(k, a, b, c); pass(); break; // things everybody gets to know
      case 'mk': if (h) me(() => xtAsk(a, b)); break; case 'rc': raceSet(a); pass(); break; case 'rg': if (h) { if (a === 'lost') { const q = cars.find(q => q.nid === b); if (q) { q.mine = 0; q.own = 0; q.trunk = []; q.ai = 'traffic'; q.taken = 1; q.sp = 120; if (!takeLane(q)) q.gone = 1; } } else me(() => raceGo(a, b, c)); } break; case 'rw': raceOut(...a); break;
      case 'hv': HUNT.on = a; pass(); break; case 'hw': if (a === 'read') HUNT.read(); else if (h) me(() => HUNT.hear(a)); break;
      case 'se': EV.on = a ? { ...a, said: EV.on && EV.on.id === a.id ? EV.on.said : 0 } : null; pass(); break; case 'sa': if (h) me(() => streetAsk(a)); break; case 'fm': if (h) me(() => fameAsk(a, b)); else if (b === 'car') fmHonk(...c); else fmGot(a, b, c); break; case 'fr': fameGift(a, b); break; case 'fu': funGot(a, b); break; case 'wx': if (!h) wxGot(a); break; case 'sb': evTake(a); break; case 'sc': st.cash += a; hooks.toast('+' + usd(a) + '. ' + (b || '')); snd.play('cash'); break;
      case 'lg': strike(a, b); pass(); break; case 'rs': if (ME.car && ME.car.nid === b) setStation(a, 1); pass(); break;
      case 'rl': takeRL(a); pass(); break; case 'su': suNet(a, b); if (['ok', 'hush', 'fuse', 'pay'].includes(a)) pass(); break; case 'to': hooks.toast(a); pass(); break; case 'tip': hooks.tip(a); break; case 'hc': { const q = this.car(a); if (q && mineCar(q)) hurtCar(q, b); else if (q && h) this.to(this.pal(q.own), 'hc', a, b); break; }
      case 'sh': if (L.team) L.team.apply(a); break; case 'kt': setKit(a === 'me' ? L.uid : a, b); if (h) for (const K of this.on()) if (K !== L) K.evq.push(['@', 'kt', L.uid, b]); break;
      case 'ow': hurtP(a, b); break; case 'cu': cutNet(L, a, b, c, d, x); break; case 'of': if (ME.car) flyOff(a, b, c); break; case 'rh': ME.helpT = time; break; case 'rv': gotUp(this.pal(a)); break;
      // asked by the host
      case 'st': ME.stun = 1.3; ME.hurt = .6; cam.shake = Math.max(cam.shake, 4); break; case 'no': case 'yk': { const q = this.car(a); if (q) { q.own = 0; q.sn = this.up.snapN; if (ME.car === q) ME.pass = 1; } break; }
      // asked by a friend
      case 'cr': if (h) me(() => crime(a, b ? { x: b[0], y: b[1] } : null)); break; case 'no0': break; case 'nz': if (h) me(() => noise(a, b, c)); break; case 'al': if (h) me(() => alarm(buildings[a], b || undefined)); break; case 'gd': if (h) me(() => goDeadly(a)); break; case 'bh': if (h) me(() => b_hot(buildings[a])); break; case 'bs': if (h) me(() => b_seen(buildings[a])); break; case 'ki': if (h) me(() => doorIn(doors[a])); break;
      case 'hu': { const p = this.who(a); if (h && p && !p.dead) { this.noPart = true; try { me(() => hurt(p, b, c, d, x)); } finally { this.noPart = false; } } break; } case 'bk': if (h) me(shoveCops); break; case 'tc': if (h) me(() => { if (a < 2) carHome(a); else if (world.carlots[a - 2]) carAt(world.carlots[a - 2].out); }); break; case 'sl': if (h) leaveCase(L.m); break;
      case 'tk': { const q = this.car(a), m = L.m; if (!h) break; if (!q || q.boom || ALL.some(z => z !== m && z.car === q && !z.pass)) { this.to(m, 'no', a); break; } if (q.own && q.own !== L.pid) this.to(this.pal(q.own), 'yk', a); me(() => stealCar(q)); q.own = L.pid; q.sn = L.snapN; q.n = null; m.car = q; m.pass = 0; break; }
      case 'gv': { const q = this.car(a); if (h && q && q.own === L.pid) { this.setCar(q, b, L.rxT, L); q.own = 0; q.x = q.n.x; q.y = q.n.y; q.a = q.n.a; q.thr = q.st = 0; L.known.delete(a); } break; }
    }
  },

  /* ---------- moving what another device controls ---------- */
  ago(L, t) { return clamp((now() - L.off - t + L.rtt / 2) / 1000, 0, .22); }, // how old this position is, counting the trip here
  glide(c, dt) { // guess where it is right now, and slide there smoothly
    const n = c.n, L = this.guest ? this.up : this.links.find(q => q.pid === c.own); if (!n || !L) return; if (c.boom) { c.t -= dt; if (R() < .15) PARTS(c.x, c.y, 1, { v: 12, c: '#1f1d1c', r: 5, life: 1.4, grow: 9, k: 2 }); } else if (c.fire) PARTS(c.x + Math.cos(c.a) * 14, c.y + Math.sin(c.a) * 14, 1, { v: 24, c: '#ff8b2e', r: 4, life: .4, grow: 4, k: 3 });
    const s = this.ago(L, n.t), x = n.x + n.vx * s, y = n.y + n.vy * s, a = n.a + n.w * s * .7, e = hyp(x - c.x, y - c.y), k = e > 170 ? 1 : 1 - Math.exp(-dt * 13); c.x = lerp(c.x + (e > 170 ? 0 : n.vx * dt), x, k); c.y = lerp(c.y + (e > 170 ? 0 : n.vy * dt), y, k); c.a += angd(c.a, a) * k; c.f = hyp(n.vx, n.vy);
    if (c.f > 60 && !ME.car && !ME.dead && !MATES.some(q => q.car === c)) { const dx = ME.x - c.x, dy = ME.y - c.y, ca = Math.cos(c.a), sa = Math.sin(c.a); if (Math.abs(dx * ca + dy * sa) < c.L / 2 + 5 && Math.abs(-dx * sa + dy * ca) < c.W / 2 + 4 && time > (ME.runAt || 0)) { ME.runAt = time + 1; hurtP(c.f * .275, 'You got run over.'); } }
  },
  mateStep(dt) {
    for (const m of MATES) { const n = m.n; if (!n) continue; m.swing = Math.max(0, m.swing - dt * 4); m.flash -= dt; m.a += angd(m.a, m.na) * (1 - Math.exp(-dt * 18)); if (m.car) { m.x = m.car.x; m.y = m.car.y; } else { const s = Math.min(this.ago(m.L, n.t), .14), x = n.x + n.vx * s, y = n.y + n.vy * s, k = hyp(x - m.x, y - m.y) > 120 ? 1 : 1 - Math.exp(-dt * 15); const ox = m.x, oy = m.y; m.x = lerp(m.x + n.vx * dt * (k < 1), x, k); m.y = lerp(m.y + n.vy * dt * (k < 1), y, k); m.walk += Math.min(6, hyp(m.x - ox, m.y - oy)); } }
    if (ME.pass && ME.car && !MATES.some(m => m.car === ME.car && !m.pass)) { if ((this.noDrv = (this.noDrv || 0) + dt) > .05 + .3 * MATES.filter(m => m.car === ME.car && m.pid < (ME.pid || 0)).length) { const c = ME.car; this.noDrv = 0; ME.pass = 0; if (!mineCar(c)) this.take(c); hooks.toast('You’re driving now.'); } } else this.noDrv = 0; // the driver got out, so whoever is next takes the wheel
  },
  take(c) { if (this.guest) { c.own = 1; c.taken = 1; c.ai = null; c.cop = c.patrol = c.block = 0; c.idle = 0; this.tell('tk', c.nid); } else { const o = this.pal(c.own); c.own = 0; c.taken = 1; if (o && o !== ME) this.to(o, 'yk', c.nid); } },
  crowd(dt) { // people, drawn a blink behind so they move smoothly
    const L = this.up, t = now() - L.off - clamp(L.jit * 1.4, 45, 150); for (const p of people) {
      if (p.kind === 'pal') { personTick(p, dt); continue; } if (!p.net) continue; const b = p.buf; if (!b || !b.length) continue; while (b.length > 2 && b[1][0] <= t) b.shift(); const [A, B] = b; let x = A[1], y = A[2], a = A[3]; if (B) { const k = clamp((t - A[0]) / Math.max(1, B[0] - A[0]), 0, 1.6); x = lerp(A[1], B[1], k); y = lerp(A[2], B[2], k); a = A[3] + angd(A[3], B[3]) * Math.min(1, k); }
      const d = hyp(x - p.x, y - p.y); p.x = x; p.y = y; if (!(p.pred && !B)) p.a = p.dead && p.fall > 0 ? p.a : a; if (d > .05 && d < 40 && !p.dead) { p.walk += d; p.moved = time; } p.flash -= dt; p.muz -= dt; if (p.dead) p.fall = Math.min(1, p.fall + dt * 5); p.lt = (p.lt || R() * .1) - dt; if (p.lt < 0) { p.lt = .12; const E = WATCH || ME; p.sees = hyp(p.x - E.x, p.y - E.y) < 520 && los(p.x, p.y, E.x, E.y); }
    }
  },
  guestStep(dt) { // the friend's turn: their own character for real, the rest of the city from the host
    safe('friends', () => this.mateStep(dt)); if (!P.dead) { safe('you', () => { playerTick(dt); gateTick(dt); }); if (mode === 'play') safe('things to use', () => actTick(dt)); } safe('crew', palsTick); safe('doors', () => doorsTick(dt)); safe('people', () => this.crowd(dt)); if (!P.dead) safe('cuffs', () => cuffTick(dt)); safe('cars', () => carsTick(dt), () => strikeOut(NOWCAR)); if (P.car) { P.x = P.car.x; P.y = P.car.y; }
    for (const c of cars) if (c.own && c !== P.car && !c.boom && !c.fire) { c.idle = (c.idle || 0) + dt; if (hyp(c.vx, c.vy) < 4 || c.idle > 4) { this.tell('gv', c.nid, this.carRow(c)); c.own = 0; c.sn = this.up.snapN; c.n = { t: this.up.rxT, x: c.x, y: c.y, a: c.a, vx: 0, vy: 0, w: 0 }; } }
    safe('bullets', () => bulletsTick(dt), () => bullets.shift()); safe('bags', () => bagsTick(dt)); townTick(dt); safe('store tricks', () => xtTick(dt)); for (const p of people) if (p.sw > 0) p.sw -= dt * 4; safe('sparks', () => fxTick(dt)); safe('scenery', () => sceneryTick(dt)); safe('GPS', () => gpsTick(dt)); checkUp(); if (heat === 0 && (sT += dt) > 12) { sT = 0; save(); }
  },
};
hooks.net = () => { };

/* ---------- the rules, when you're not the host: ask the host instead ---------- */
const PARTS = part, DECAL = decal, SFX = snd.play, $crime = crime, $alarm = alarm, $noise = noise, $scare = scare, $see = see, $guardSee = guardSee, $deadly = goDeadly, $hot = b_hot, $seen = b_seen, $hurt = hurt;
const short = o => { const q = {}; for (const k in o) q[k] = typeof o[k] === 'number' ? Math.round(o[k] * 100) / 100 : o[k]; return q; };
part = function (x, y, n, o) { if (NET.live) { if (NET.rx) return; if (n >= 5 && !NET.noPart) NET.fx(x, y, 900, 'p', Math.round(x), Math.round(y), n, short(o)); } PARTS(x, y, n, o); };
decal = function (d) { if (NET.live) { if (NET.rx) return; if (d.k !== 'skid') NET.fx(d.x, d.y, 1000, 'd', short(d)); } DECAL(d); };
snd.play = (n, x, y) => { if (NET.live) { if (P !== ME && x === undefined) { if (P.L && P.L.live) P.L.fxq.push(['s', n]); return; } if (NET.rx) return; const X = x === undefined ? LOUD.has(n) ? ME.x : undefined : x, Y = x === undefined ? ME.y : y; if (X !== undefined) NET.fx(X, Y, 620, 's', n, Math.round(X), Math.round(Y)); } SFX(n, x, y); };
crime = function (n, at) { if (NET.guest) NET.tell('cr', n, [Math.round((at || ME).x), Math.round((at || ME).y)]); else $crime(n, at); };
alarm = function (b, why) { if (xtJam(b)) return; if (b && b.mob && live(b) && jobRun().cut) return; if (NET.guest) { if (!b || b.alarm > 0) return; b.alarm = 40; NET.tell('al', b.id, why || 0); } else $alarm(b, why); };
noise = function (x, y, r) { if (NET.guest) NET.tell('nz', Math.round(x), Math.round(y), r); else $noise(x, y, r); };
scare = function (p) { if (!NET.guest) $scare(p); }; see = function () { if (!NET.guest) $see(); }; guardSee = function () { if (!NET.guest) $guardSee(); };
goDeadly = function (why) { if (!NET.guest) $deadly(why); else if (!force) { force = 1; NET.tell('gd', why); } };
b_hot = function (b) { if (!NET.guest) $hot(b); else if (b && !NET.rx) NET.tell('bh', b.id); }; b_seen = function (b) { if (!NET.guest) $seen(b); else if (b) NET.tell('bs', b.id); };
hurt = function (p, d, a, mine, x) { // you see your hit land right away, then the host makes it official
  if (!NET.guest || !p.net) { $hurt(p, d, a, mine, x); return; } if (p.kind === 'dog') { NET.tell('hu', p.nid, 1, 0, 1, 0); return; } if (p.dead || p.kind === 'ally') return; const sh = blocked(p, d, a, x); if (sh) SFX('clang', p.x, p.y); p.hp -= sh ? d * .1 : d; p.flash = .12; p.hitT = time; PARTS(p.x, p.y, 5, { v: 60, a, arc: 1.2, c: '#7d1a17', r: 1.6, life: .35 }); NET.tell('hu', p.nid, Math.round(d), +a.toFixed(2), mine ? 1 : 0, x || 0); if (p.hp <= 0) { p.dead = 1; p.pred = time; p.fall = 0; p.a = a; }
};

/* ---------- keep the city going when the window is in the background ---------- */
{ // from the moment there's a room: whoever opened it often switches tabs to send the code, and a friend can walk in while they're gone
  let W = null, t0 = 0; const bg = () => { const t = now(); if (document.hidden && NET.live) tick(Math.min(.1, (t - t0) / 1000)); t0 = t; };
  document.addEventListener('visibilitychange', () => { if (document.hidden && NET.role && !W) try { W = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),30)']))); W.onmessage = bg; t0 = now(); } catch (e) { } else if (!document.hidden && W) { W.terminate(); W = null; } });
}
