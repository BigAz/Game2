// REDLINE - playing online with a friend.
// The host's game runs the city: traffic, police, people. Each player's own device runs their own character,
// car, aim and shooting, so nobody waits on the internet to see their own moves. The two games find each other
// with a 4-letter room code through the free PeerJS server, then talk directly.
'use strict';
const BUILD = 32; // both players need the same version of the game
const NETHZ = 30, ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ', ROOM = 'redline-inner-city-', SITE = 'bigaz.github.io/Game2';
const STS = ['idle', 'run', 'run2', 'up', 'dance', 'cower'], LOUD = new Set(['crash', 'thud', 'door', 'boom', 'glass', 'cuffs', 'horn']);
const wrapA = a => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; }, q4 = v => Math.round(v * 4), now = () => performance.now();
const NET = {
  dead: new Set(), live: false, guest: false, role: null, rx: false, noPart: false, state: '', code: '', n: 1, evq: [], fxq: [], peer: null, conn: null, fast: null, sure: null, rtt: 0, lag: 0,
  id() { return this.n++ + (this.guest ? 1e6 : 0); },
  ev(...a) { if (this.live && !this.rx) this.evq.push(a); },       // something in the city changed
  tell(...a) { if (this.live) this.evq.push(['@', ...a]); },       // ask the other device to do something
  fx(...a) { if (this.live && this.fxq.length < 60) this.fxq.push(a); }, // sounds and sparks, fine to lose
  obj(o) { if (this.live && !this.rx) this.ev('ob', objects.indexOf(o), +!!o.got, +!!o.cracked, o.sm || 0, +!!o.open, o.gr || 0, o.val || 0, o.tile && solid[o.tile] !== S.PROP ? 1 : 0); },
  trunk(c) { if (!c.mine) this.ev('ct', c.nid, c.trunk || []); },
  shot(b, o, g) { if (this.live && !b.ghost && (b.team === 0 || !this.guest)) this.ev('sh0', Math.round(b.x), Math.round(b.y), +Math.atan2(b.vy, b.vx).toFixed(3), +b.t.toFixed(2), b.dmg, b.team, o.car && b.team === 0 ? o.car.nid : o.nid || 0, b.team === 0 ? g.snd || g.id : ''); },
  car(id) { return id ? cars.find(c => c.nid === id) : null; }, who(id) { return people.find(p => p.nid === id); },

  /* ---------- connecting ---------- */
  lib() { return window.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/peerjs.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); }); },
  opts() { return Object.assign({ debug: 0, config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }], sdpSemantics: 'unified-plan' } }, window.NETCFG || {}); },
  myName() { return this.name() || (this.guest ? 'Player 2' : 'Player 1'); },
  name() { let n = ''; try { n = localStorage.getItem('redline-name') || ''; } catch (e) { } return n.trim().slice(0, 12); },
  async host() { // opens a room; you can keep playing while you wait
    this.end(true); this.role = 'host'; this.state = 'starting'; this.tries = 0; hooks.net(); try { await this.lib(); } catch (e) { this.fail('This browser couldn’t load the online part. Try Chrome.'); return; } if (this.role === 'host') this.open();
  },
  open() {
    let s = ''; for (let i = 0; i < 4; i++) s += pick(ABC); this.code = s; const peer = this.peer = new Peer(ROOM + s.toLowerCase(), this.opts());
    peer.on('open', () => { if (this.peer === peer && this.state === 'starting') { this.state = 'waiting'; hooks.net(); } });
    peer.on('connection', c => { if (this.peer !== peer) return; if (this.conn && this.conn.open) { c.on('open', () => { c.send({ full: 1 }); setTimeout(() => c.close(), 600); }); return; } this.link(c); });
    peer.on('disconnected', () => setTimeout(() => { if (this.peer === peer && !peer.destroyed && peer.disconnected) try { peer.reconnect(); } catch (e) { } }, 3000));
    peer.on('error', e => { if (this.peer !== peer) return; if (e.type === 'unavailable-id' && this.tries++ < 6) { this.peer = null; peer.destroy(); this.open(); return; } if (this.state === 'starting') this.fail(this.why(e)); });
  },
  why(e) { return e && e.type === 'browser-incompatible' ? 'This browser can’t play online. Try Chrome.' : 'Couldn’t reach the online server. It only works at ' + SITE + ', and some networks block it.'; },
  async join(code) {
    this.end(true); this.role = 'guest'; this.state = 'joining'; this.code = code; hooks.net(); try { await this.lib(); } catch (e) { this.fail('This browser couldn’t load the online part. Try Chrome.'); return; } if (this.role !== 'guest') return;
    const peer = this.peer = new Peer(this.opts()), cant = 'Couldn’t connect to your friend. A network may be blocking it: try home Wi-Fi or a phone hotspot.';
    peer.on('open', () => { if (this.peer !== peer || this.conn) return; this.link(peer.connect(ROOM + code.toLowerCase(), { reliable: true, serialization: 'json' })); this.timer = setTimeout(() => { if (this.state === 'joining') this.fail(cant); }, 20000); });
    peer.on('error', e => { if (this.peer !== peer || this.state !== 'joining') return; this.fail(e.type === 'peer-unavailable' ? 'No game found with the code ' + code + '. Check it with your friend.' : this.why(e)); });
  },
  link(c) { // two lines on one connection: a fast one that never waits for lost messages, and a sure one for things that must arrive
    this.conn = c; this.mateInfo = null; c.on('open', () => {
      if (this.conn !== c) return; const pc = c.peerConnection; this.fast = pc.createDataChannel('fast', { negotiated: true, id: 201, ordered: false, maxRetransmits: 0 }); const sure = this.sure = pc.createDataChannel('sure', { negotiated: true, id: 202 }); this.held = []; sure.addEventListener('open', () => { if (this.sure !== sure) return; const l = this.held; this.held = []; for (const m of l) this.put(sure, m); });
      this.fast.onmessage = e => this.later(() => { if (this.conn === c) this.onFast(JSON.parse(e.data)); }); this.sure.onmessage = e => this.later(() => { if (this.conn === c) this.onSure(JSON.parse(e.data)); });
      if (this.role === 'guest') { const hi = () => { if (this.conn !== c || this.mateInfo) return; this.sayHi(readSlot('online')); setTimeout(hi, 700); }; if (this.sure.readyState === 'open') hi(); else this.sure.onopen = hi; } // the friend says hi first, then the host sends the shared save. A slow host can miss the first one, so it's said again until there's an answer
      this.rxAt = now();
      pc.addEventListener('connectionstatechange', () => { if (this.conn === c && pc.connectionState === 'failed') this.gone('lost'); });
    });
    c.on('data', d => { if (d && d.full) this.fail('That game already has two players.'); }); c.on('close', () => { if (this.conn === c) this.gone('lost'); }); c.on('error', () => { });
  },
  sayHi(sv) { this.put(this.sure, { hi: { v: BUILD, name: this.name() || (this.role === 'host' ? 'Player 1' : 'Player 2'), sv } }); },
  later(f) { if (this.lag) setTimeout(f, this.lag); else f(); }, // lag is only for testing
  put(ch, m) { if (ch && ch === this.sure && ch.readyState === 'connecting') { this.held.push(m); return; } try { if (ch && // a message can come in before our own side says it's open, so the answer waits a moment
    ch.readyState === 'open' && !(ch === this.fast && ch.bufferedAmount > 90000)) ch.send(JSON.stringify(m)); } catch (e) { } },
  fail(msg) { this.end(true); this.state = 'error'; this.err = msg; hooks.net(); },

  /* ---------- starting and stopping ---------- */
  hello(h) {
    if (h.v !== BUILD) { this.put(this.sure, { hi: { v: BUILD, name: '' } }); setTimeout(() => this.fail('You two have different versions of the game. Refresh the page on both devices (Ctrl+Shift+R).'), 300); return; }
    if (this.mateInfo) return; this.mateInfo = h; clearTimeout(this.timer); if (this.role === 'guest') { hooks.join(h); return; }
    if (h.sv && st.id && h.sv.id === st.id && h.sv.played > st.played + 30) hooks.newer(h); // you two played further on their device, so carry on from there
    this.sayHi(TEAM.hosted()); hooks.toast((h.name || 'Your friend') + ' is connecting.');
  },
  mate(h) { return { x: ME.x, y: ME.y, a: 0, vx: 0, vy: 0, w: 0, ad: 90, hp: MAXHP, gun: 'fists', walk: 0, swing: 0, flash: 0, car: null, dead: 0, player: 1, name: h.name || 'Friend', vr: 700, bagv: [], shirt: '#4d4636', stripe: '#3f86b5', hair: '#3b2a1c', skin: '#c99773', cuff: 0, stun: 0, safe: 1 }; },
  enter() { // the friend steps into the host's city, with the character they have there
    this.guest = true; this.reset(); MATE = this.mate(this.mateInfo); people = []; pickups = []; bullets = []; cars = []; TEAM.start(); heat = heatGoal = respond = onWay = 0; if (!blocksWalk(tileAt(ME.x + 26, ME.y))) ME.x += 26; this.live = true; this.state = 'live'; palKey = ''; this.put(this.sure, { go: 1 }); this.flush(); gpsPick = GPSTO().findIndex(m => m && m.pal); gpsT = 0; hooks.net(); hooks.toast('You’re in ' + MATE.name + '’s city.'); save();
  },
  welcome(h) { // host side of the same moment
    this.guest = false; this.reset(); MATE = this.mate(this.mateInfo); const s = homeNow().spot; MATE.x = s.x; MATE.y = s.y; this.live = true; this.state = 'live'; twoCases(); this.put(this.sure, { city: this.city() }); for (const c of cars) c.own = c.own || 0; hooks.net(); hooks.toast(MATE.name + ' joined your city.'); snd.play('win');
  },
  reset() { Object.assign(this, { evq: [], fxq: [], acc: 0, tick: 0, tx: 0, rxT: -1, off: null, offs: [], rtt: 0, defs: new Map(), known: new Set(), snapN: 0, bfs: '', bfT: 0, rx: false, rxAt: now(), jit: 60 }); this.dead.clear(); mark = ME; },
  city() { // everything that is broken, open or lying around, for someone who just arrived
    const br = [], fe = []; for (let k = 0; k < solid.length; k++) if (solid0[k] !== solid[k]) { if (solid[k] === S.BROKEN) br.push(k); else if (solid0[k] === S.FENCE && solid[k] === 0) fe.push(k); }
    const D = (l, f) => l.map((p, i) => [i, p]).filter(([, p]) => f(p)).map(([i, p]) => [i, +(p.a || 0).toFixed(2), p.down ? 1 : 0, p.out ? 1 : 0]);
    return { br, fe, tr: D(trees, p => p.down), pr: D(props, p => p.down), la: D(lamps, p => p.down || p.out), d: doors.filter(d => d.lock !== d.lock0 || d.down).map(d => [d.id, d.lock, d.down ? 1 : 0, +(d.a || 0).toFixed(2), d.bits || 0]), pk: pickups, ob: objects.map((o, i) => o.got || o.cracked || o.sm || o.gr || o.open ? [i, +!!o.got, +!!o.cracked, o.sm || 0, +!!o.open, o.gr || 0, o.val || 0, o.tile && solid[o.tile] !== S.PROP ? 1 : 0] : 0).filter(Boolean), ct: cars.filter(c => c.trunk && c.trunk.length).map(c => [c.nid, c.trunk]) };
  },
  arrive(c) {
    this.rx = true; for (const k of c.br) solid[k] = S.BROKEN; for (const k of c.fe) solid[k] = 0; const F = (l, q) => { for (const [i, a, down, out] of q) { const p = l[i]; if (down) { p.down = time || .01; p.a = a; p.fall = 1; if (l === trees && solid[p.i] === S.TREE) solid[p.i] = 0; } if (out) p.out = 1; } }; F(trees, c.tr); F(props, c.pr); F(lamps, c.la);
    for (const [id, lock, down, a, bits] of c.d) { const d = doors[id]; d.lock = lock; if (down) { d.down = 1; d.open = true; d.s = 1; d.a = a; d.bits = bits; for (const k of d.tiles) solid[k] = S.OPEN; } } for (const o of c.ob) this.onEv(['ob', ...o]); pickups.push(...c.pk); this.trunks = new Map(c.ct); chunks.clear(); this.rx = false;
  },
  leave() { if (this.live) this.put(this.sure, { bye: 1 }); this.gone('left'); },
  gone(why) { // the other player is no longer here
    const was = this.live, g = this.guest, role = this.role, n = MATE ? MATE.name : ''; if (!was && role === 'guest') { if (this.state === 'joining') this.fail(why === 'left' ? '' : 'Lost the connection to your friend.'); return; }
    if (g) { const code = this.code; save(); this.end(true); hooks.left(why === 'left' ? '' : why === 'bye' ? n + ' closed the game. Your stuff there is saved.' : 'Lost the connection to ' + n + '. Your stuff there is saved, so you can join again.', why === 'lost' ? code : ''); return; }
    oneCase(); this.live = this.guest = false; MATE = null; mark = ME; const c = this.conn; this.conn = this.fast = this.sure = null; setTimeout(() => { try { c && c.close(); } catch (e) { } }, 300); if (!was) { if (role === 'host') { this.state = 'waiting'; hooks.net(); } return; }
    if (why === 'left') this.end(true); else this.state = 'waiting';
    for (const c of cars) c.own = 0; if (ME.car && !cars.includes(ME.car)) ME.car = null; ME.pass = 0; for (const p of people) p.tg = null;
    if (titleish()) { hooks.net(); return; } applyGates(); palKey = ''; gpsPick = 0; gpsT = 0; if (!ME.dead && !isOpenAt(ME.x, ME.y)) { ME.car = null; this.home(); } if (!cars.some(c => c.mine) && !ME.dead) spawnHomeCar();
    hooks.net(); hooks.toast(why === 'left' ? 'You left the online game.' : why === 'bye' ? n + ' left the game.' : 'Lost the connection to ' + n + '.'); save();
  },
  end(quiet) { // close everything
    oneCase(); clearTimeout(this.timer); const p = this.peer, c = this.conn, was = this.live; this.peer = this.conn = this.fast = this.sure = null; this.live = this.guest = false; this.role = null; this.state = ''; this.code = ''; MATE = null; mark = ME; setTimeout(() => { try { c && c.close(); } catch (e) { } try { p && p.destroy(); } catch (e) { } }, was ? 300 : 0); if (!quiet) hooks.net();
  },
  home() { const h = homeNow().spot; ME.x = h.x; ME.y = h.y; cam.x = ME.x; cam.y = ME.y; },
  respawn() { // the city keeps going while you're down, so only you start over
    Object.assign(ME, { dead: 0, bust: 0, fall: 0, hurt: 0, stun: 0, cuff: 0, strug: 0, broke: 0, held: 0, car: null, pass: 0, safe: 4, hp: MAXHP }); mini = act = null; this.home(); spawnHomeCar(); gpsT = 0; save(); 
  },
  goTo() { // jump to your friend
    if (!this.live || ME.dead) return; if (hunted()) { hooks.toast('Lose the cops first.'); return; } if (MATE.dead) { hooks.toast(MATE.name + ' is down right now.'); return; }
    const x0 = MATE.x / T | 0, y0 = MATE.y / T | 0; for (let r = 2; r < 14; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const k = idx(x0 + i, y0 + j); if (!inMap(x0 + i, y0 + j) || solid[k] || !allow[k] || !!bmap[k] !== !!bAt(MATE.x, MATE.y)) continue; const x = (x0 + i + .5) * T, y = (y0 + j + .5) * T; if (cars.some(c => hyp(c.x - x, c.y - y) < 34)) continue; ME.car = null; ME.pass = 0; ME.x = x; ME.y = y; ME.safe = 2; cam.x = x; cam.y = y; hooks.toast('You’re with ' + MATE.name + '.'); return; }
  },

  /* ---------- once a frame ---------- */
  frame(dt) {
    if (!this.live) return; if (now() - this.rxAt > 9000) { this.gone('lost'); return; } TEAM.tick(dt);
    this.flush(); if ((this.acc += dt) < 1 / NETHZ) return; this.acc = Math.min(this.acc - 1 / NETHZ, 1 / NETHZ); this.tick++; const m = { t: Math.round(now() * 10) / 10, u: this.me() }; if (this.rxT >= 0) m.e = Math.round((this.rxT + now() - this.rxL) * 10) / 10; if (this.fxq.length) { m.x = this.fxq; this.fxq = []; }
    if (this.guest) m.c = cars.filter(c => c.own).map(c => [...this.carRow(c), c.type, c.col, c.mine ? 1 : 0]); else { this.snap(m); this.flags(); } this.flush(); this.put(this.fast, m);
  },
  flush() { if (this.evq.length) { const l = this.evq; this.evq = []; this.put(this.sure, { l }); } },
  me() { const p = ME, f = (p.dead ? 1 : 0) | (p.bust ? 2 : 0) | (p.pass ? 4 : 0) | (p.safe > 0 ? 8 : 0) | (p.stun > 0 ? 16 : 0) | (p.swing > .6 ? 64 : 0); return [q4(p.x), q4(p.y), Math.round(wrapA(p.a) * 100), Math.round(p.vx || 0), Math.round(p.vy || 0), GUNS.findIndex(g => g.id === p.gun), f, Math.round(p.hp), Math.round((p.cuff || 0) * 100), p.car ? p.car.nid : 0, st.hm, Math.round(viewR()), st.bags.map(b => +bagFill(b).toFixed(1)), Math.max(0, MELEE.findIndex(m => m.id === meleeNow().id))]; },
  carRow(c) { return [c.nid, q4(c.x), q4(c.y), Math.round(wrapA(c.a) * 200), Math.round(c.vx), Math.round(c.vy), (c.cop ? 1 : 0) | (c.patrol ? 2 : 0) | (c.block ? 4 : 0) | (c.boom ? 8 : 0) | (c.fire ? 16 : 0) | (c.ai ? 32 : 0) | (c.mine ? 64 : 0) | (c.crew ? 128 : 0), Math.round(c.dent * 100), Math.round((c.steer || 0) * 9)]; },
  snap(m) { // the part of the city around the friend
    const C = [], Q = [], X = MATE.x, Y = MATE.y, K = this.known, keep = new Set();
    for (const c of cars) { if (c.own || !c.mine && c !== MATE.car && (Math.abs(c.x - X) > 1500 || Math.abs(c.y - Y) > 1300)) continue; keep.add(c.nid); if (!K.has(c.nid)) { K.add(c.nid); this.ev('cd', c.nid, c.type, c.col, c.trunk && c.trunk.length ? c.trunk : 0); } const mv = c.ai || c === ME.car || c.fire || Math.abs(c.vx) + Math.abs(c.vy) > 2; if (mv || c.mvd || this.tick % 6 === c.nid % 6) C.push(this.carRow(c)); c.mvd = mv; }
    for (const p of people) { if (p.kind === 'pal' || Math.abs(p.x - X) > 1000 || Math.abs(p.y - Y) > 800) continue; keep.add(p.nid); if (!K.has(p.nid)) { K.add(p.nid); this.ev('pd', p.nid, p.kind, p.skin, p.hair, p.shirt, p.cap || 0, p.hood ? 1 : 0, p.umb || 0, p.swat ? 1 : 0, p.gun || 0, p.b || 0, p.role || 0, p.name || 0); } const r = [p.nid, q4(p.x), q4(p.y), Math.round(wrapA(p.a) * 100), Math.max(0, STS.indexOf(p.st)) | (p.dead ? 8 : 0) | (p.zap > 0 ? 16 : 0) | (p.down > 0 ? 32 : 0) | (p.mad ? 64 : 0) | (p.muz > 0 ? 128 : 0) | (p.aim > 0 ? 256 : 0) | (p.wind > 0 ? 512 : 0), Math.round(p.hp)]; if (p.call > 0 || p.sus > .02) r.push(Math.round((p.call || 0) * 10), Math.round((p.sus || 0) * 50)); Q.push(r); }
    for (const id of K) if (!keep.has(id)) K.delete(id); m.c = C; m.p = Q; as(MATE, () => m.h = [Math.round(heat * 10) / 10, Math.round(heatGoal), Math.round(respond * 10) / 10, Math.round(onWay * 10) / 10, +unseen, Math.round(lastSeen * 10) / 10, force, Math.round(lost.x), Math.round(lost.y), mark === MATE ? 1 : 0, MATE.car && MATE.car.hot > time ? Math.round(MATE.car.hot - time) : 0, +st.clock.toFixed(3)]); // the friend's own wanted level
  },
  flags() { if (this.tick < this.bfT) return; this.bfT = this.tick + 15; const h = [], a = []; for (const b of buildings) if (b) { if (b.hot) h.push(b.id); if (b.alarm > 0) a.push(b.id); } const s = h + '|' + a; if (s !== this.bfs) { this.bfs = s; this.ev('bf', h, a); } },

  /* ---------- what arrives ---------- */
  onFast(m) {
    if (!this.live) return; const t = now(); this.rxAt = t; if (m.t <= this.rxT) return; const gap = t - this.rxL; this.rxT = m.t; this.rxL = t; if (gap < 500) this.jit = lerp(this.jit, 1000 / NETHZ + Math.abs(gap - 1000 / NETHZ) * 2, .05);
    this.offs.push(t - m.t); if (this.offs.length > 90) this.offs.shift(); this.off = Math.min(...this.offs); if (m.e !== undefined) { const r = t - m.e; if (r >= 0 && r < 5000) this.rtt = this.rtt ? lerp(this.rtt, r, .08) : r; }
    this.snapN++; const u = m.u, M = MATE, f = u[6]; M.n = { t: m.t, x: u[0] / 4, y: u[1] / 4, vx: u[3], vy: u[4] }; M.na = u[2] / 100; M.vx = u[3]; M.vy = u[4]; M.gun = (GUNS[u[5]] || GUNS[0]).id; const d0 = M.dead; M.dead = f & 1; M.bust = f & 2 ? 1 : 0; M.pass = f & 4 ? 1 : 0; M.safe = f & 8 ? 1 : 0; M.stun = f & 16 ? 1 : 0; M.mel = u[13] || 0; if (f & 64 && !(M.swing > .3)) M.swing = 1; if (!M.dead) M.fall = 0; if (M.dead && !d0) { hooks.toast(M.name + (M.bust ? ' got busted.' : ' went down.')); if (!this.guest) leaveCase(M); } M.hp = u[7]; M.cuff = u[8] / 100; M.vr = u[11]; M.bagv = u[12];
    if (this.guest) this.onSnap(m); else this.onGuestCars(m.c || []); M.car = this.car(u[9]) || null; if (m.x) this.onFx(m.x);
  },
  setCar(c, r, t) { const w = c.n && t > c.n.t ? clamp(angd(c.n.a, r[3] / 200) / Math.max(.02, (t - c.n.t) / 1000), -4, 4) : 0; c.n = { t, x: r[1] / 4, y: r[2] / 4, a: r[3] / 200, vx: r[4], vy: r[5], w }; const f = r[6]; c.vx = r[4]; c.vy = r[5]; c.cop = f & 1 ? 1 : 0; c.patrol = f & 2 ? 1 : 0; c.block = f & 4 ? 1 : 0; c.fire = f & 16 ? 1 : 0; c.ai = f & 32 ? f & 1 && !(f & 2) ? 'cop' : 'traffic' : null; { const was = c.mine; c.mine = f & 64 ? 1 : 0; if (c.mine && !was) tune(c); } c.crew = f & 128 ? 1 : 0; c.dent = r[7] / 100; c.hp = c.max0 * (1 - c.dent); c.steer = r[8] / 9; c.sn = this.snapN; if (f & 8 && !c.boom) { c.boom = 1; c.t = 60; if (ME.car === c) { exitCar(true); hurtP(95, 'The car blew up.'); } } },
  newCar(id, type, col, r, o) { const c = mkCar(type, r[1] / 4, r[2] / 4, r[3] / 200, { nid: id, col, ...o }); return c; },
  onSnap(m) {
    for (const r of m.c) { let c = this.car(r[0]); if (!c) { const d = this.defs.get(r[0]); if (!d) continue; c = this.newCar(r[0], d[1], d[2], r, { own: 0 }); if (d[3]) c.trunk = d[3]; else if (this.trunks && this.trunks.has(r[0])) c.trunk = this.trunks.get(r[0]); } if (!c.own) this.setCar(c, r, m.t); }
    const seen = this.snapN; for (const r of m.p) {
      let p = this.who(r[0]); if (!p) { const d = this.defs.get(r[0]); if (!d) continue; p = mkP(d[1], r[1] / 4, r[2] / 4, { nid: r[0], net: 1, a: r[3] / 100, skin: d[2], hair: d[3], shirt: d[4], cap: d[5] || undefined, hood: !!d[6], umb: d[7] || false, swat: !!d[8], gun: d[9] || undefined, b: d[10] || undefined, role: d[11] || undefined, name: d[12] || undefined, buf: [], fall: 0 }); }
      const f = r[4]; p.sn = seen; p.buf.push([m.t, r[1] / 4, r[2] / 4, r[3] / 100]); if (p.buf.length > 8) p.buf.shift(); p.st = STS[f & 7]; p.zap = f & 16 ? .3 : 0; p.down = f & 32 ? .3 : 0; p.mad = f & 64 ? 1 : 0; if (f & 128) p.muz = .05; p.aim = f & 256 ? Math.max(.05, (p.aim || 1.15) - .033) : 0; { const w = p.wind > 0; p.wind = f & 512 ? .2 : 0; if (w && !p.wind) p.sw = 1; } p.call = r[6] ? r[6] / 10 : 0; p.sus = r[7] ? r[7] / 50 : 0; const dead = f & 8 ? 1 : 0; if (dead) { if (!p.dead) { p.dead = 1; p.fall = 0; } p.hp = 0; } else if (!p.pred || time - p.pred > .6 + this.rtt / 500) { p.dead = 0; p.pred = 0; if (p.hp > r[5] || time - (p.hitT || 0) > .5) p.hp = r[5]; }
    }
    people = people.filter(p => !p.net || seen - p.sn < 4); cars = cars.filter(c => { if (c.own || seen - (c.sn || 0) < 32) return true; if (ME.car === c) { exitCar(true); ME.car = null; ME.pass = 0; } return false; });
    const h = m.h, h0 = level(); heat = h[0]; heatGoal = h[1]; respond = h[2]; onWay = h[3]; unseen = !!h[4]; lastSeen = h[5]; force = h[6]; lost.x = h[7]; lost.y = h[8]; mark = h[9] ? ME : MATE; if (ME.car && ME.car.own) ME.car.hot = h[10] ? time + h[10] : 0; st.clock = h[11]; if (level() !== h0) { if (level() > h0) snd.play('up'); hooks.changed(); }
  },
  onGuestCars(l) { // cars the friend is driving, or owns
    for (const r of l) { if (this.dead.has(r[0])) continue; let c = this.car(r[0]); if (!c) { if (r[0] < 1e6) continue; cars = cars.filter(q => q.mine || q === ME.car || q.ai || hyp(q.x - r[1] / 4, q.y - r[2] / 4) > 44); c = this.newCar(r[0], r[9], r[10], r, { own: 1, taken: 1 }); } if (!c.own) continue; const hot = c.hot; this.setCar(c, r, this.rxT); c.hot = hot; c.mine = r[11]; c.cop = c.patrol = c.block = 0; c.ai = null; }
    cars = cars.filter(c => { if (!c.own || this.snapN - (c.sn || this.snapN) < 32) return true; if (ME.car === c) { exitCar(true); ME.car = null; ME.pass = 0; } return false; });
  },
  onFx(l) { this.rx = true; try { for (const f of l) { if (f[0] === 's') SFX(f[1], f[2], f[3]); else if (f[0] === 'p') PARTS(f[1], f[2], f[3], f[4]); else if (f[0] === 'd') DECAL(f[1]); } } finally { this.rx = false; } },
  onSure(m) { this.rxAt = now(); if (m.hi) this.hello(m.hi); else if (m.go) this.welcome(m.go); else if (m.city) this.arrive(m.city); else if (m.bye) this.gone('bye'); else if (m.l && this.live) for (const e of m.l) if (this.live) try { if (e[0] === '@') this.onAsk(e[1], ...e.slice(2)); else { this.rx = true; try { this.onEv(e); } finally { this.rx = false; } } } catch (er) { console.error(er); } }, // one bad message shouldn't take the rest down with it
  onEv(e) {
    const [k, a, b, c, d, f, g, h, i] = e;
    switch (k) {
      case 'cd': case 'pd': this.defs.set(a, e.slice(1)); if (this.defs.size > 4000) this.defs.delete(this.defs.keys().next().value); break;
      case 'tr': breakTree(trees[a], b); break; case 'la': breakProp(lamps[a], b); break; case 'pr': breakProp(props[a], b); break; case 'fx': fixOne([trees, lamps, props][a][b]); break; case 'lo': lamps[a].out = 1; break;
      case 'gl': if (this.guest) breakGlass(a, b); else as(MATE, () => breakGlass(a, b)); break; case 'fe': if (solid[a] === S.FENCE) solid[a] = 0; dirty(a % MW, a / MW | 0); break;
      case 'do': doors[a].lock = b; doors[a].sm = c; break; case 'dd': { const q = doors[a]; Object.assign(q, { down: 1, open: true, lock: 0, sm: 0, s: 1, a: b, bits: c }); for (const t of q.tiles) solid[t] = S.OPEN; buildings[q.b].trespass = 1; break; }
      case 'ob': { const o = objects[a]; o.got = !!b; o.cracked = c; o.sm = d; o.open = f; o.gr = g; o.val = h; if (b) o.back = time + 240; if (o.tile) solid[o.tile] = i ? 0 : S.PROP; o.shake = time + .14; break; }
      case 'rb': resetB(buildings[a]); break; case 'bf': { const H = new Set(a), A = new Set(b); for (const q of buildings) if (q) { q.hot = H.has(q.id) ? 1 : 0; q.alarm = A.has(q.id) ? 30 : 0; } break; }
      case 'pk': if (!pickups.some(q => q.id === a.id)) pickups.push(a); break; case 'px': pickups = pickups.filter(q => q.id !== a); break; case 'cx': { const q = this.car(a); if (q) { if (ME.car === q) { exitCar(true); ME.car = null; ME.pass = 0; } cars.splice(cars.indexOf(q), 1); } this.known.delete(a); break; } case 'ct': { const q = this.car(a); if (q) q.trunk = b; break; }
      case 'bl': { const D = hyp(ME.x - a, ME.y - b); cam.shake = Math.max(cam.shake, 12 * clamp(1 - D / 500, 0, 1)); if (!ME.car && D < 90) hurtP(110 * (1 - D / 100), 'You stood too close to an explosion.'); break; }
      case 'za': { const p = this.who(a); if (p) zaps.push({ p, t: .35, q: b ? MATE : ME }); break; } case 'sh': { const p = this.who(a); if (p) { floatText(p.x, p.y - 12, c, '#cfe0ff'); floats[floats.length - 1].slow = 1; snd.shout(b, p.x, p.y); } break; }
case 'sh0': { bullets.push({ x: a, y: b, vx: Math.cos(c) * 860, vy: Math.sin(c) * 860, t: d, dmg: f, team: g, own: this.car(h) || this.who(h) || {}, ghost: g === 0 }); if (g === 0) { SFX(i, a, b); MATE.flash = .05; } else { const p = this.who(h); if (p) p.muz = .05; } break; }
      case 'bs0': { const p = this.who(a); if (p) { floatText(p.x, p.y - 16, b, '#ffb09a'); floats[floats.length - 1].slow = 1; } break; } case 'ba': balls.push({ x: a, y: b, vx: Math.cos(c) * 240, vy: Math.sin(c) * 240, t: 2.6, n: 0, r: 0 }); break;
      case 'fg': this.calm(); break; case 'st0': H.stop = a; break; case 'to': break;
    }
  },
  calm() { calmT = time + 45; ME.broke = 0; for (const c of cars) c.hot = 0; for (const b of buildings) if (b) b.trespass = 0; heat = heatGoal = respond = onWay = 0; force = 0; hooks.changed(); },
  onAsk(k, a, b, c, d, x) {
    const h = !this.guest, me = f => as(MATE, f);
    switch (k) {
      case 'rl': takeRL(a); break; case 'su': suNet(a, b); break; case 'to': hooks.toast(a); break; case 'tip': hooks.tip(a); break; case 'hc': { const q = this.car(a); if (q && mineCar(q)) hurtCar(q, b); break; }
      case 'sh': TEAM.apply(a); break; case 'kit': st.mate = a; break;
      case 'ow': hurtP(a, b); break;
      // asked by the host
      case 'st': ME.stun = 1.3; ME.hurt = .6; cam.shake = Math.max(cam.shake, 4); break; case 'no': { const q = this.car(a); if (q) { q.own = 0; if (ME.car === q) { ME.pass = 1; } } break; } case 'yk': { const q = this.car(a); if (q) { q.own = 0; if (ME.car === q) ME.pass = 1; } break; }
      // asked by the friend
      case 'cr': if (h) me(() => crime(a, b ? { x: b[0], y: b[1] } : null)); break; case 'no0': break; case 'nz': if (h) me(() => noise(a, b, c)); break; case 'al': if (h) me(() => alarm(buildings[a], b || undefined)); break; case 'gd': if (h) me(() => goDeadly(a)); break; case 'bh': if (h) me(() => b_hot(buildings[a])); break; case 'bs': if (h) me(() => b_seen(buildings[a])); break; case 'ki': if (h) me(() => doorIn(doors[a])); break;
      case 'hu': { const p = this.who(a); if (h && p && !p.dead) { this.noPart = true; try { me(() => hurt(p, b, c, d, x)); } finally { this.noPart = false; } } break; } case 'bk': if (h) me(shoveCops); break; case 'tc': if (h) me(() => { if (a < 2) carHome(a); else carAt(a === 2 ? world.usedOut : world.apexOut); }); break; case 'sl': if (h) leaveCase(MATE); break;
      case 'tk': { const q = this.car(a); if (!h) break; if (!q || q.boom || (ME.car === q && !ME.pass)) { this.tell('no', a); break; } me(() => stealCar(q)); q.own = 1; q.sn = this.snapN; MATE.car = q; break; }
      case 'gv': { const q = this.car(a); if (h && q && q.own) { this.setCar(q, b, this.rxT); q.own = 0; q.x = q.n.x; q.y = q.n.y; q.a = q.n.a; q.thr = q.st = 0; this.known.delete(a); } break; }
    }
  },

  /* ---------- moving what the other device controls ---------- */
  ago(t) { return clamp((now() - this.off - t + this.rtt / 2) / 1000, 0, .22); }, // how old this position is, counting the trip here
  glide(c, dt) { // guess where it is right now, and slide there smoothly
    const n = c.n; if (!n) return; if (c.boom) { c.t -= dt; if (R() < .15) PARTS(c.x, c.y, 1, { v: 12, c: '#1f1d1c', r: 5, life: 1.4, grow: 9, k: 2 }); } else if (c.fire) PARTS(c.x + Math.cos(c.a) * 14, c.y + Math.sin(c.a) * 14, 1, { v: 24, c: '#ff8b2e', r: 4, life: .4, grow: 4, k: 3 });
    const s = this.ago(n.t), x = n.x + n.vx * s, y = n.y + n.vy * s, a = n.a + n.w * s * .7, e = hyp(x - c.x, y - c.y), k = e > 170 ? 1 : 1 - Math.exp(-dt * 13); c.x = lerp(c.x + (e > 170 ? 0 : n.vx * dt), x, k); c.y = lerp(c.y + (e > 170 ? 0 : n.vy * dt), y, k); c.a += angd(c.a, a) * k; c.f = hyp(n.vx, n.vy);
    if (c.f > 60 && !ME.car && !ME.dead && MATE.car !== c) { const dx = ME.x - c.x, dy = ME.y - c.y, ca = Math.cos(c.a), sa = Math.sin(c.a); if (Math.abs(dx * ca + dy * sa) < c.L / 2 + 5 && Math.abs(-dx * sa + dy * ca) < c.W / 2 + 4 && time > (ME.runAt || 0)) { ME.runAt = time + 1; hurtP(c.f * .275, 'You got run over.'); } }
  },
  mateStep(dt) {
    const m = MATE, n = m.n; if (!n) return; m.swing = Math.max(0, m.swing - dt * 4); m.flash -= dt; m.a += angd(m.a, m.na) * (1 - Math.exp(-dt * 18)); if (m.car) { m.x = m.car.x; m.y = m.car.y; } else { const s = Math.min(this.ago(n.t), .14), x = n.x + n.vx * s, y = n.y + n.vy * s, k = hyp(x - m.x, y - m.y) > 120 ? 1 : 1 - Math.exp(-dt * 15); const ox = m.x, oy = m.y; m.x = lerp(m.x + n.vx * dt * (k < 1), x, k); m.y = lerp(m.y + n.vy * dt * (k < 1), y, k); m.walk += Math.min(6, hyp(m.x - ox, m.y - oy)); }
    if (ME.pass && ME.car && m.car !== ME.car) { const c = ME.car; ME.pass = 0; if (!mineCar(c)) this.take(c); hooks.toast('You’re driving now.'); } // the driver got out
  },
  take(c) { if (this.guest) { c.own = 1; c.taken = 1; c.ai = null; c.cop = c.patrol = c.block = 0; c.idle = 0; this.tell('tk', c.nid); } else { c.own = 0; c.taken = 1; this.tell('yk', c.nid); } },
  crowd(dt) { // people, drawn a blink behind so they move smoothly
    const t = now() - this.off - clamp(this.jit * 1.4, 45, 140); for (const p of people) {
      if (p.kind === 'pal') { personTick(p, dt); continue; } if (!p.net) continue; const b = p.buf; while (b.length > 2 && b[1][0] <= t) b.shift(); const [A, B] = b; let x = A[1], y = A[2], a = A[3]; if (B) { const k = clamp((t - A[0]) / Math.max(1, B[0] - A[0]), 0, 1.6); x = lerp(A[1], B[1], k); y = lerp(A[2], B[2], k); a = A[3] + angd(A[3], B[3]) * Math.min(1, k); }
      const d = hyp(x - p.x, y - p.y); p.x = x; p.y = y; if (!(p.pred && !B)) p.a = p.dead && p.fall > 0 ? p.a : a; if (d > .05 && d < 40 && !p.dead) { p.walk += d; p.moved = time; } p.flash -= dt; p.muz -= dt; if (p.dead) p.fall = Math.min(1, p.fall + dt * 5); p.lt = (p.lt || R() * .1) - dt; if (p.lt < 0) { p.lt = .12; p.sees = hyp(p.x - ME.x, p.y - ME.y) < 520 && los(p.x, p.y, ME.x, ME.y); }
    }
  },
  guestStep(dt) { // the friend's turn: their own character for real, the rest of the city from the host
    this.mateStep(dt); if (!P.dead) { playerTick(dt); gateTick(dt); if (mode === 'play') actTick(dt); } palsTick(); doorsTick(dt); this.crowd(dt); if (!P.dead) cuffTick(dt); carsTick(dt); if (P.car) { P.x = P.car.x; P.y = P.car.y; }
    for (const c of cars) if (c.own && c !== P.car && !c.boom && !c.fire) { c.idle = (c.idle || 0) + dt; if (hyp(c.vx, c.vy) < 4 || c.idle > 4) { this.tell('gv', c.nid, this.carRow(c)); c.own = 0; c.sn = this.snapN; c.n = { t: this.rxT, x: c.x, y: c.y, a: c.a, vx: 0, vy: 0, w: 0 }; } }
    bulletsTick(dt); bagsTick(dt); townTick(dt); for (const p of people) if (p.sw > 0) p.sw -= dt * 4; fxTick(dt); sceneryTick(dt); gpsTick(dt); if (heat === 0 && (sT += dt) > 12) { sT = 0; save(); }
  },
};
hooks.net = () => { };

/* ---------- the rules, when you're the friend: ask the host instead ---------- */
const PARTS = part, DECAL = decal, SFX = snd.play, $crime = crime, $alarm = alarm, $noise = noise, $scare = scare, $see = see, $guardSee = guardSee, $deadly = goDeadly, $hot = b_hot, $seen = b_seen, $hurt = hurt;
const nearMate = (x, y, d) => Math.abs(x - MATE.x) < d && Math.abs(y - MATE.y) < d, short = o => { const q = {}; for (const k in o) q[k] = typeof o[k] === 'number' ? Math.round(o[k] * 100) / 100 : o[k]; return q; };
part = function (x, y, n, o) { if (NET.live) { if (NET.rx) return; if (n >= 5 && !NET.noPart && nearMate(x, y, 900)) NET.fx('p', Math.round(x), Math.round(y), n, short(o)); } PARTS(x, y, n, o); };
decal = function (d) { if (NET.live) { if (NET.rx) return; if (d.k !== 'skid' && nearMate(d.x, d.y, 1000)) NET.fx('d', short(d)); } DECAL(d); };
snd.play = (n, x, y) => { if (NET.live) { if (P !== ME && x === undefined) { NET.fx('s', n); return; } if (NET.rx) return; const X = x === undefined ? LOUD.has(n) ? ME.x : undefined : x, Y = x === undefined ? ME.y : y; if (X !== undefined && nearMate(X, Y, 620)) NET.fx('s', n, Math.round(X), Math.round(Y)); } SFX(n, x, y); };
crime = function (n, at) { if (NET.guest) NET.tell('cr', n, [Math.round((at || ME).x), Math.round((at || ME).y)]); else $crime(n, at); };
alarm = function (b, why) { if (b && b.mob && live(b) && jobRun().cut) return; if (NET.guest) { if (!b || b.alarm > 0) return; b.alarm = 40; NET.tell('al', b.id, why || 0); } else $alarm(b, why); };
noise = function (x, y, r) { if (NET.guest) NET.tell('nz', Math.round(x), Math.round(y), r); else $noise(x, y, r); };
scare = function (p) { if (!NET.guest) $scare(p); }; see = function () { if (!NET.guest) $see(); }; guardSee = function () { if (!NET.guest) $guardSee(); };
goDeadly = function (why) { if (!NET.guest) $deadly(why); else if (!force) { force = 1; NET.tell('gd', why); } };
b_hot = function (b) { if (!NET.guest) $hot(b); else if (b && !NET.rx) NET.tell('bh', b.id); }; b_seen = function (b) { if (!NET.guest) $seen(b); else if (b) NET.tell('bs', b.id); };
hurt = function (p, d, a, mine, x) { // you see your hit land right away, then the host makes it official
  if (!NET.guest || !p.net) { $hurt(p, d, a, mine, x); return; } if (p.dead || p.kind === 'ally') return; const sh = blocked(p, d, a, x); if (sh) SFX('clang', p.x, p.y); p.hp -= sh ? d * .1 : d; p.flash = .12; p.hitT = time; PARTS(p.x, p.y, 5, { v: 60, a, arc: 1.2, c: '#7d1a17', r: 1.6, life: .35 }); NET.tell('hu', p.nid, Math.round(d), +a.toFixed(2), mine ? 1 : 0, x || 0); if (p.hp <= 0) { p.dead = 1; p.pred = time; p.fall = 0; p.a = a; }
};

/* ---------- keep the city going when the window is in the background ---------- */
{ // from the moment there's a room: whoever opened it often switches tabs to send the code, and a friend can walk in while they're gone
  let W = null, t0 = 0; const bg = () => { const t = now(); if (document.hidden && NET.live) tick(Math.min(.1, (t - t0) / 1000)); t0 = t; };
  document.addEventListener('visibilitychange', () => { if (document.hidden && NET.role && !W) try { W = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),30)']))); W.onmessage = bg; t0 = now(); } catch (e) { } else if (!document.hidden && W) { W.terminate(); W = null; } });
}
