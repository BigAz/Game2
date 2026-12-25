// REDLINE - menus, messages, input and the main loop.
'use strict';
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const OPT = { vol: .7, voice: true, hi: true, flash: !matchMedia('(prefers-reduced-motion:reduce)').matches }; try { Object.assign(OPT, JSON.parse(localStorage.getItem('redline-opt') || '{}')); } catch (e) { }
const applyOpt = () => { snd.setVol(OPT.vol); snd.voice = OPT.voice; if (quality !== +OPT.hi) { quality = +OPT.hi; resize(); chunks.clear(); } try { localStorage.setItem('redline-opt', JSON.stringify(OPT)); } catch (e) { } };
const SLOTS = 3, readSlot = i => { try { const s = JSON.parse(localStorage.getItem(SLOTKEY(i))); return s && s.v === 1 ? Object.assign(FRESH(), fixSave(s)) : null; } catch (e) { return null; } };
try { const old = localStorage.getItem('redline1'); if (old) { if (!localStorage.getItem(SLOTKEY(0))) localStorage.setItem(SLOTKEY(0), old); localStorage.removeItem('redline1'); } } catch (e) { } // the single save from before becomes file 1
const playedFor = s => { const m = Math.floor(s / 60), h = Math.floor(m / 60); return h ? h + 'h ' + m % 60 + 'm' : m + 'm'; };
const show = id => { for (const e of document.querySelectorAll('.screen')) e.hidden = e.id !== id; document.body.classList.toggle('playing', mode === 'play'); $('hudtext').hidden = mode !== 'play'; };
const setMode = (m, id) => { mode = m; mouse.down = false; for (const k in keys) keys[k] = false; show(id || ''); if (m !== 'play') { const b = id && ($(id).querySelector('button.go:not([hidden])') || $(id).querySelector('button')); if (b) b.focus({ preventScroll: true }); } };

/* ---------- messages ---------- */
let toastT = 0; hooks.toast = s => { const e = $('toast'); if (!s) { toastT = Math.min(toastT, .01); return; } e.textContent = s; e.classList.add('on'); toastT = 3.2; };
const FUNFACE = { Earl: 'earl', Nina: 'nina', 'Slow Hand Sam': 'sam', 'Mama Dukes': 'dukes', 'Soft Pete': 'pete', 'Quick Rita': 'rita', 'The Professor': 'prof', Brick: 'brick', 'Cousin Vic': 'vic', 'Queen Bee': 'queen' };
const TINO = { shirt: '#3f6a4a', hair: '#1d1714', skin: '#c99773' }, faceOf = w => { const c = CREW.find(q => q.name === w); return w === 'Gerald' ? LOOK.face('gerald') : w === 'Tino' ? LOOK.face('tino', TINO) : w === 'Late Lou' ? LOOK.face('lou') : w === 'Kevin' ? LOOK.face('kevin') : FUNFACE[w] ? LOOK.face(FUNFACE[w]) : w === 'Juno' ? LOOK.face('juno') : w === 'Detective Vance' ? LOOK.face('vance') : c ? LOOK.face(c.id, c) : ''; };
const msgs = []; let msgT = 0, radioT = 14, radioI = 0, radioOn = 0;
hooks.tip = s => msgs.push(['Tip', s]);
/* the station: one line at a time, and online it's the same line for everybody. AIR is what's on right now, t is when it started on the host's clock */
let AIR = null; const rq = [], airLeft = () => AIR ? AIR.d - (NET.time() - AIR.t) / 1000 : 0, lineDur = s => Math.max(snd.dur(s) + 1, 2.5 + s.length * .05), canHear = () => !!ME.car && onTalk() && !TL.hissing && !deepAt(ME);
function tuneIn() { // from wherever it's up to
  const at = Math.max(0, (NET.time() - AIR.t) / 1000); AIR.on = 1; $('rname').textContent = kevin() ? 'Kevin, 88.1 Redeye' : 'Late Lou, 88.1 Redeye'; $('radio').hidden = false; $('rtext').textContent = AIR.s; radioOn = AIR.d - at; snd.talk = 1; if (at < .6) snd.play('static'); snd.say(AIR.s, at > .2 ? at : 0);
}
const radioOff = () => { radioOn = 0; $('radio').hidden = true; if (AIR) AIR.on = 0; }; // something else needs your ears. It picks up again after if the line's still going
hooks.radio = s => { s = onAir(s); if (!s) return; if (radioOn > 0 || airLeft() > 0) { rq.push(s); return; } AIR = { s, t: NET.time(), d: lineDur(s) }; NET.all('ra', s, Math.round(AIR.t)); if (!ME.car || onTalk()) if (!NET.live || ME.car || hunted()) tuneIn(); };
function airFrom(s, t) { // somebody else's radio picked the next line
  if (airLeft() > 0 && AIR.t <= t) return; const was = radioOn > 0; AIR = { s, t, d: lineDur(s) }; heard.add(s); lastLine = s; radioT = 16 + R() * 12; const f = RADIO_FIRST.indexOf(s); if (f >= 0) radioI = Math.max(radioI, f + 1); if (news && RADIO_NEWS[news].includes(s)) news = '';
  if (was) radioOn = 0; if (airLeft() > .6 && (was || canHear() && mode === 'play' && msgT <= 0 && !msgs.length)) tuneIn();
}
hooks.onAirNow = q => { if (airLeft() > 2) NET.to(q, 'ra', AIR.s, Math.round(AIR.t)); };

/* what your friends are up to: small lines on the left, in their color */
const FEED = [], said = new Map(); hooks.feed = (q, s) => { const p = NET.pal(q); if (!p || p === ME) return; const e = document.createElement('div'); e.innerHTML = `<b style="color:${PCOL[q]}">${esc(p.name)}</b> ${esc(s)}`; $('feed').append(e); FEED.push({ e, t: 7.5 }); if (FEED.length > 6) FEED.shift().e.remove(); };
hooks.others = (s, cops) => { if (!NET.live) return; const p = P.pid || 0; if (NET.guest) NET.all('fd', p, s, cops || 0); else for (const q of ALL) if (q !== P) { if (q === ME) hooks.heard('fd', p, s, cops); else NET.to(q, 'fd', p, s, cops || 0); } };
const oneLine = (w, s) => { if (time - (said.has(s) ? said.get(s) : -99) < 25) return false; said.set(s, time); msgs.push([w, s]); return true; }; // two of you can set off the same line
hooks.line = (w, s) => { if (oneLine(w, s)) NET.all('ms', w, s); };
hooks.heard = (k, a, b, c) => {
  if (k === 'fd') { if (!c || !hunted() && time - (TL.hotT || -9) > 4) hooks.feed(a, b); } else if (k === 'ms') { if (!TL.call || a !== 'Tino') oneLine(a, b); } else if (k === 'cl') { const q = NET.pal(a); snd.play('paper'); TL.clueT = time + 110; hooks.clue(b, '', q && q !== ME ? q.name : ''); }
  else if (k === 'ca') { TL.ring = null; TL.did = st.played; TL.last = a ? 's' : 'r'; TL.next = Math.max(TL.next || 0, st.played + 230); snd.play('pick'); } else if (k === 'ra') airFrom(a, b); else if (k === 'nw') gotNews(a); else if (k === 'sg') hooks.stage(a, b);
};
function talkTick(dt) {
  taleTick(dt);
  if (st.cash !== shownCash) hooks.changed(); if (bannerT > 0 && (bannerT -= dt) <= 0) $('banner').classList.remove('on'); if (toastT > 0 && (toastT -= dt) <= 0) $('toast').classList.remove('on');
  $('msg').classList.toggle('wait', bannerT > 0); if (bannerT > 0) { /* tips wait for the chapter title to go away */ } else if (msgT > 0) { if ((msgT -= dt) <= 0) { $('msg').hidden = true; if (radioOn <= 0) snd.talk = 0; } } else if (msgs.length) { const [w, s] = msgs.shift(); $('mwho').textContent = w; $('mface').innerHTML = faceOf(w); $('mtext').textContent = tt(s); $('msg').hidden = false; $('msg').style.top = Math.max(122, $('obj').offsetTop + $('obj').offsetHeight + 12) + 'px'; msgT = 3 + s.length * .055; snd.play('msg'); if (VOICE[s] && !seq) { if (radioOn > 0) radioOff(); snd.say(s); snd.talk = 1; msgT = Math.max(msgT, VOICE[s][1] + .9); } }
  while (FEED.length && FEED[0].t < 0) FEED.shift().e.remove(); for (const f of FEED) { f.t -= dt; f.e.classList.toggle('off', f.t < .5); }
  if (radioOn > 0) { radioOn -= dt; if (NET.live && AIR && AIR.on) radioOn = Math.min(radioOn, airLeft()); if (radioOn <= 0) { $('radio').hidden = true; snd.talk = 0; radioT = 16 + R() * 12; } }
  else if (rq.length && airLeft() <= 0) hooks.radio(rq.shift()); else if (AIR && !AIR.on && airLeft() > 1.2 && canHear() && !live() && msgT <= 0 && !msgs.length) tuneIn();
  else if (P.car && onTalk() && !live() && !TL.hissing && airLeft() <= 0 && msgT <= 0 && !msgs.length && (radioT -= dt) < 0) { if (st.played < 400 && radioI < RADIO_FIRST.length) hooks.radio(RADIO_FIRST[radioI++]); else if (news) { const l = RADIO_NEWS[news]; news = ''; hooks.radio(nextLine(l)); } else if (wxLines().length && WX.said !== WX.k) { WX.said = WX.k; hooks.radio(nextLine(wxLines())); } else if (kevin()) hooks.radio(nextLine(KEVIN)); else hooks.radio(nextLine([...RADIO, ...radioMore(), ...(st.hm && scoreNow() && !didOf(scoreNow()).n ? RADIO_TEASE[scoreNow()] : []), ...(mood.sun > .7 ? RADIO_SUN : mood.sun < .3 ? RADIO_RAIN : [])])); }
}
let news = ''; const heard = new Set(); let lastLine = '';
const nextLine = l => { let q = l.filter(t => !heard.has(t)); if (!q.length) { l.forEach(t => heard.delete(t)); q = l.filter(t => t !== lastLine); } let t = pick(q.length ? q : l); if (/Gary/.test(t)) t = q.find(u => /Gary/.test(u)) || t; heard.add(t); return lastLine = t; }; // goes through all of them before repeating any, and Gary's story stays in order
let newsT = 0; const gotNews = k => { if (news !== 'heist') news = k; if (ME.car && !onTalk() && time > newsT) { newsT = time + 90; hooks.toast((kevin() ? 'Kevin' : 'Late Lou') + '’s talking about you on 88.1.'); } if (radioOn <= 0) radioT = Math.min(radioT, 5 + (ME.pid || 0) * .5); }; louNews = k => { gotNews(k); NET.all('nw', k); };
let shownCash = -1; const usd = n => '$' + Math.round(n).toLocaleString('en-US');
const chapN = () => st.hm + 1, chapT = i => CHAPTERS[i].t;
function chapterCard(sub) { // the big title when a chapter starts
  $('bchap').textContent = 'Chapter ' + chapN(); $('bname').textContent = chapT(st.hm); $('bsub').textContent = sub; $('banner').classList.add('on'); bannerT = 5.5; if (VOICE[CHAPTERS[st.hm].say]) snd.say(CHAPTERS[st.hm].say);
}
hooks.changed = () => { // the goal up in the corner is always the next home
  $('ochap').textContent = 'Chapter ' + chapN() + ': ' + chapT(st.hm); setGoal(); workLine();
};
const setGoal = () => {
  shownCash = st.cash; const h = nextHome(); $('obar').hidden = !h; const jg = heistGoal(); if (jg) { $('obar').hidden = true; $('otitle').textContent = jg[0]; const h = jg[2] ? jg[2].map(([s, ok]) => `<span class="tk${ok ? ' ok' : ''}">${esc(s)}</span>`).join('') : esc(tt(jg[1])); if ($('otext').h !== h) $('otext').innerHTML = $('otext').h = h; return; } $('otext').h = '';
  if (geraldHere() && !st.met) { $('obar').hidden = true; $('otitle').textContent = 'Meet Gerald'; $('otext').textContent = 'He’s waiting outside your place.'; return; }
  if (!h) { const t = tale(), n = digitN(); $('otitle').textContent = t.out ? 'Home' : 'Find Tino'; $('otext').textContent = t.out ? 'Tino’s home. The whole city is yours.' : !n ? 'You need twelve numbers to get into Redline. Gerald’s big scores have them.' : n < NUMS.length ? 'You have ' + n + ' of the 12 numbers to get into Redline. The big scores have the rest.' : !hasClue('card') ? 'You have all twelve numbers. Now you need something to open the door with. Keep robbing places.' : !t.door ? !t.calls.where ? 'The last job. Tino’s going to call. Listen for a payphone.' : 'The last job. Look at the wall at home, then find the door.' : 'You know where the door is. Go get him.'; return; }
  const sf = st.stash.cash, ok = sf >= h.price; $('otitle').textContent = 'Next: ' + h.name; const fresh = st.met && Object.entries(JOBS).find(([id, q]) => q.hm === st.hm && !didOf(id).n); $('otext').textContent = ok ? 'There’s enough in the safe. Go home and buy it.' : riches() >= h.price ? 'You’ve got enough. Put it in the safe at home.' : usd(sf) + ' of ' + usd(h.price) + ' in the safe. Opens ' + h.opens.filter(q => q !== 'The Cut').join(' and ') + '.' + (fresh ? ' Gerald has a big one for you.' : ''); $('obar').firstElementChild.style.width = Math.min(100, sf / h.price * 100) + '%';
};
const openText = h => { const l = h.opens.filter(q => q !== 'The Cut'); return h.name + '. ' + l.join(' and ') + (l.length > 1 ? ' are' : ' is') + ' open.' + storesAt(HOMES.indexOf(h)).map(s => ' New ' + (s.k === 'guns' ? 'gun store' : 'car lot') + ': ' + s.name + '.').join(''); };
const newJobs = () => { if (st.met) { const q = scoreNow(); if (q && JOBS[q].hm === st.hm && !didOf(q).n) msgs.push(['Gerald', 'New one’s up on the board. ' + JOBS[q].title + ', about ' + usd(JOBS[q].pay) + '. Come see me.']); } else msgs.push(['Gerald', GERALD_TEXT]); };
hooks.opened = h => { talkReset(); cutscene(st.hm, () => { setMode('play'); chapterCard(openText(h)); if (st.met) hooks.tip('Follow the GPS to your new place. Your old ones still work too. Gerald’s already there.'); newJobs(); hooks.changed(); }); };
let seq = null; // story cards
function cards(list, then) { seq = { list, i: 0, then }; setMode('cards', 'cards'); card(); }
function card() { const c = seq.list[seq.i]; $('ctitle').textContent = c[0]; $('cface').innerHTML = faceOf(c[0]); $('ctext').textContent = c[1]; $('cnum').textContent = (seq.i + 1) + ' of ' + seq.list.length; $('cnext').textContent = seq.i === seq.list.length - 1 ? 'Go' : 'Next'; snd.play(c[2] ? 'paper' : 'static'); if (!c[2]) snd.say(c[1]); }
$('cnext').onclick = () => { if (++seq.i >= seq.list.length) { snd.hush(); const f = seq.then; seq = null; f(); } else card(); };
$('cskip').onclick = () => { snd.hush(); const f = seq.then; seq = null; f(); };

/* ---------- starting ---------- */
function begin(s) {
  nightOver(); suReset(); H.snap = H.stage = null; streetReset(1); st = s; myPin = null; people = []; cars = []; bullets = []; parts = []; decals = []; pickups = []; heat = 0; time = 0; tapT = wheelT = H.ban = 0; for (const p of ALL) p.freeT = p.seenT = p.ramT = p.runAt = 0; for (const h of world.hangs) h.live = h.cd = h.toldT = 0; floats.length = 0; heatGoal = respond = onWay = 0; unseen = false; layOut(st.seed, 1); refreshRooms(); solid.set(solid0); for (const l of [trees, lamps, props]) for (const p of l) fixOne(p); gpsPick = 0; gpsT = 0; for (const o of streetAt.values()) resetO(o); applyGates(); parkSpots.forEach(p => p.used = 0); buildings.forEach(b => { if (b) { b.live = false; if (!b.tower) resetB(b); } });
  P.car = null; P.pass = 0; P.dead = P.bust = P.down = P.out = P.watching = 0; WATCH = null; forget(); zaps.length = 0; tazeT = shoutT = 0; P.hp = MAXHP; P.gun = st.carry[0] && !(handsFull() && isLong(gunOf(st.carry[0]))) ? st.carry[0] : 'fists'; P.a = P.w = 0; const h = homeNow().spot; P.x = h.x; P.y = h.y;
  lk.x = P.x; lk.y = P.y; cam.x = P.x; cam.y = P.y; spawnHomeCar(); H.was = st.job.s || ''; denKnow(); taleReset(); radioT = 1.5; radioI = 0; AIR = null; msgs.length = 0; said.clear(); while (FEED.length) FEED.shift().e.remove(); palKey = ''; if (geraldHere() && !st.met) { msgs.push(['Gerald', GERALD_TEXT]); gpsPick = 2; } hooks.changed();
}
/* ---------- save files ---------- */
$('play').onclick = () => { snd.start(); openFiles(0); };
$('fback').onclick = () => { setMode('title', 'title'); };
function openFiles(at) {
  $('fpop').hidden = true; $('slots').innerHTML = Array.from({ length: SLOTS }, (_, i) => { const s = readSlot(i); return `<button data-slot="${i}"><b>File ${i + 1}</b><span class="pic">${LOOK.home(s ? s.hm : 0, s ? 1 : 0, { dark: !s })}</span>${s ? `<i>Chapter ${s.hm + 1}</i><em>${s.tale && NICKS[s.tale.nick] ? NICKS[s.tale.nick].n : CHAPTERS[s.hm].t}</em><span class="cash">${usd(s.cash + s.stash.cash)}</span><span>${playedFor(s.played)} played</span>` : '<i>New game</i><em>Start in the garage</em>'}</button>`; }).join('');
  setMode('files', 'files'); $('slots').children[at].focus({ preventScroll: true });
}
$('slots').onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.slot, s = readSlot(i); if (s) filePop(i, s); else newFile(i); };
function newFile(i) { SLOT = i; document.body.classList.remove('killed', 'nabbed'); begin(FRESH()); save(); cutscene(0, () => { setMode('play'); chapterCard('A crummy garage, a pistol and forty bucks.'); hooks.tip('Your car’s out front. Break into trailers, smash parking meters, rob a register. Then sell it all at the pawn shop.'); hooks.tip('The street’s blocked off past The Flats. A better home opens more of the city.'); }); }
let popI = 0;
function filePop(i, s) { popI = i;
  const ask = (h, a, fa, b, fb) => { $('fph').textContent = h; $('fp1').textContent = a; $('fp1').onclick = fa; $('fp2').textContent = b; $('fp2').onclick = fb; $('fpop').hidden = false; $('fp1').focus(); };
  ask('File ' + (i + 1), 'Continue', () => { SLOT = i; $('fpop').hidden = true; begin(s); setMode('play'); chapterCard(HOMES[st.hm].name); }, 'Delete file', () =>
    ask('Delete file ' + (i + 1) + ' forever?', 'No, keep it', () => openFiles(i), 'Yes, delete it', () => { try { localStorage.removeItem(SLOTKEY(i)); } catch (e) { } snd.play('fail'); openFiles(i); }));
}
$('fp3').onclick = () => openFiles(popI);
let bannerT = 0, endAt = 0;
const talkReset = () => { msgs.length = 0; msgT = 0; $('msg').hidden = true; radioOn = 0; rq.length = 0; if (!NET.live) AIR = null; $('radio').hidden = true; snd.talk = 0; snd.hush(); toastT = 0; $('toast').classList.remove('on'); };
hooks.dead = lost => {
  const bust = P.bust; document.body.classList.add(bust ? 'nabbed' : 'killed'); $('banner').classList.remove('on'); talkReset(); const why = bust ? 'The police got you.' : P.why || 'You got shot.', n = st.lostBags;
  setTimeout(() => { if (!P.dead || mode !== 'play') return; talkReset(); $('dead').classList.toggle('bust', !!bust); $('dead').querySelector('h2').textContent = bust ? 'BUSTED' : 'KIA'; deadBtn();
    $('dtext').textContent = bust ? why + (n ? ' They took the ' + (n > 1 ? 'bags' : 'bag') + ' you were carrying' + (lost ? ', and bail cost ' + usd(lost) : '') + '.' : lost ? ' Bail cost ' + usd(lost) + '.' : '') : why + ' ' + (n ? 'You dropped the ' + (n > 1 ? 'bags' : 'bag') + ' where you fell' : 'You lost nothing') + (lost ? (n ? ' and' : ' but') + ' paid ' + usd(lost) + ' to the hospital.' : '.') + (n ? ' Go get ' + (n > 1 ? 'them' : 'it') + ' back.' : '');
    $('dtip').textContent = tt(pick(bust ? ['Tap F fast when a cop grabs you. One cop is easy to shake, three aren’t.', 'When a cop raises a taser, back off or get behind a wall.', 'Keep the car moving. They can’t pull you out of a moving car.', 'Break their line of sight and they forget you.', 'Bail only touches the cash you’re carrying. What’s in your safe stays there.'] : ['Cops only shoot if you do, or once your heat hits 4.', 'Get out of sight and they lose you.', 'Heavier guns swing slower. Line up before you step out.', 'Look through a window before you kick a door.', 'A vest from Loud & Clear soaks up over half of each hit.', 'Bags in your trunk are safe, even if you’re not.', 'Going down costs half the cash you’re carrying. The safe at home costs nothing.'])); endAt = performance.now(); setMode('dead', 'dead'); }, bust ? 1700 : 2200);
};
const deadBtn = () => { $('again').textContent = ME.out ? 'Watch your friends' : P.bust ? 'Post bail' : 'Get back up'; };
$('again').onclick = () => { if (performance.now() - endAt < 700) return; // ignore keys you were still mashing
  if (ME.out) { document.body.classList.remove('killed', 'nabbed'); ME.watching = 1; setMode('play'); return; } // not until the heist is over
  document.body.classList.remove('killed', 'nabbed'); respawn(); hooks.changed(); setMode('play'); };

/* ---------- the rooms in your home ---------- (the shops and menus are in menus.js) */
const HOMES_PLAN = n => world.homes[n].b.plan;
function newRooms(n) { st.lay = st.lay.slice(); for (let i = 0; i < HOMES.length; i++) if (st.lay[i] === undefined) st.lay[i] = homeLay(i); st.lay[n] = (homeLay(n) + 1) % PLANS[HOMES_PLAN(n)].length; reroom(n); save(); setMode('play'); hooks.toast('New layout.'); hooks.others('changed the rooms at home.'); }
function reroom(n) { // swap the rooms and make sure nobody is standing in a wall
  const b = world.homes[n].b; changeHome(); refreshRooms(); if (bAt(ME.x, ME.y) === b.id && !ME.car) { ME.x = b.spot.x; ME.y = b.spot.y + 6; }
}

/* ---------- pause and map ---------- */
const mapIcon = m => m.ic ? m.ic : m.job || m.su ? 'star' : m.pin ? 'pin' : m.pal || m.l === 'Gerald' ? 'talk' : m.l === 'Home' ? 'home' : m.l === 'Tools' || m.l === 'Chop shop' ? 'tool' : /hideout/.test(m.l) ? 'skull' : m.l === 'Black market' ? 'eye' : m.l === 'Dropped bag' ? 'bag' : '$';
let pTab = 'go'; const PTABS = { go: ['map', 'Places'], you: ['chart', 'You'], keys: ['keys', 'Keys'], opt: ['gear', 'Options'] };
function pause() { save(); hooks.net(); $('pfile').textContent = (NET.guest || SLOT === 'online' ? 'Online game, ' : 'File ' + (SLOT + 1) + ', ') + 'chapter ' + chapN() + ', ' + (nickName() ? 'known as ' + nickName() + ', ' : '') + playedFor(st.played) + ' played'; drawPause(); setMode('pause', 'pause'); snd.hush(); if (NET.live && radioOn > 0) radioOff(); }
function drawPause() {
  $('ptabs').innerHTML = Object.entries(PTABS).map(([k, [i, l]]) => `<button data-p="${k}" class="${k === pTab ? 'on' : ''}" aria-pressed="${k === pTab}">${k === 'keys' && TC.on ? tcIco('hand') + 'Controls' : LOOK.icon(i) + l}</button>`).join(''); for (const k in PTABS) $('p-' + k).hidden = k !== pTab; $('pnet').hidden = pTab === 'you' || pTab === 'keys'; $('pause').dataset.tab = pTab;
  if (pTab === 'go') { const l = GPSTO(), on = gpsPick % l.length; $('p-go').innerHTML = `<p>${tt(myPin ? 'Your pin is on the map. Click somewhere else to move it.' : 'Click the map to drop a pin, or pick a place.')}</p><div class="places">` + l.map((m, i) => m ? `<button data-go="${i}" class="${i === on ? 'on' : ''}" style="--c:${m.c}"><i>${mapIcon(m) === '$' ? '<b>$</b>' : LOOK.icon(mapIcon(m))}</i><span>${esc(m.l.replace(/ \(.*/, ''))}<small>${far(m)}</small></span></button>` : `<button data-go="${i}" class="${i === on ? 'on' : ''}" style="--c:#8a8578"><i>${LOOK.icon('map')}</i><span>GPS off</span></button>`).join('') + '</div>'; }
  if (pTab === 'you') { const h = nextHome(), jobs = Object.values(st.did || {}).reduce((n, d) => n + (d.n || 0), 0), gangs = GANGS.filter((_, g) => denOf(g).n).length, tile = (n, l) => `<li><b>${n}</b><span>${l}</span></li>`; $('p-you').innerHTML = `<div class="mugshot"><div class="lines"></div>${LOOK.face('you', { shirt: ME.shirt, hair: ME.hair, skin: ME.skin })}<p><b>${esc(NET.name() || 'No name')}</b><span>${SLOT === 'online' || NET.guest ? 'Online' : 'File ' + (SLOT + 1)}, ${playedFor(st.played)} out</span></p></div>${famePane()}${HUNT.pane()}<ul class="tiles">${tile(usd(st.cash), 'on you')}${tile(usd(st.stash.cash), 'in the safe')}${tile(Object.keys(st.guns).length - 1, 'guns')}${tile(st.cars.length, st.cars.length === 1 ? 'car' : 'cars')}${tile(jobs, jobs === 1 ? 'job done' : 'jobs done')}${tile(gangs + ' of 3', 'gangs beaten')}</ul><div class="climb">${HOMES.map((_, i) => `<${i <= st.hm ? `button data-cut="${i}" aria-label="Watch chapter ${i + 1} again"` : 'span'} class="${i <= st.hm ? 'got' : ''}">${LOOK.home(i, i <= st.hm ? 1 : 0, { dark: i > st.hm })}</${i <= st.hm ? 'button' : 'span'}>`).join('')}</div>${cutPicker()}<p>${h ? `Chapter ${chapN()}, ${chapT(st.hm)}. Next is the ${h.name}, ${usd(h.price)}.` : 'You made it to the top.'}</p>`; }
  drawBig();
}
const far = m => { const d = hyp(m.x - P.x, m.y - P.y) / 1600; return d < .1 ? 'Right here' : d.toFixed(1) + ' km'; };
$('ptabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; pTab = b.dataset.p; snd.play('click'); drawPause(); $('ptabs').querySelector('.on').focus({ preventScroll: true }); };
$('p-go').onclick = e => { const b = e.target.closest('[data-go]'); if (!b) return; gpsPick = +b.dataset.go; snd.play('click'); drawPause(); const f = $('p-go').querySelector('.on'); if (f) f.focus({ preventScroll: true }); };
$('bigmap').onclick = e => { // click a place to drive there, or anywhere else to drop a pin
  const r = $('bigmap').getBoundingClientRect(), x = (e.clientX - r.x) / r.width * MW * T, y = (e.clientY - r.y) / r.height * CITYH * T, l = GPSTO(), near0 = 15 / r.width * MW * T; let k = -1, bd = near0; l.forEach((m, i) => { if (m && !m.pin) { const d = hyp(m.x - x, m.y - y); if (d < bd) { bd = d; k = i; } } }); if (k >= 0) { gpsPick = k; snd.play('click'); drawPause(); return; }
  if (!isOpenAt(x, y)) { $('p-go').querySelector('p') && ($('p-go').querySelector('p').textContent = 'That part of town isn’t open yet.'); snd.play('fail'); return; } myPin = { x, y }; gpsPick = GPSTO().findIndex(m => m && m.pin); snd.play('click'); drawPause();
};
$('resume').onclick = () => setMode('play'); $('quit').onclick = () => { save(); toTitle(); };
$('vol').value = OPT.vol * 100; $('vol').oninput = e => { OPT.vol = e.target.value / 100; applyOpt(); };
const tog = (id, k) => { const f = () => { $(id).setAttribute('aria-pressed', OPT[k]); $(id).textContent = OPT[k] ? 'On' : 'Off'; }; f(); $(id).onclick = () => { OPT[k] = !OPT[k]; f(); applyOpt(); if (k === 'voice') snd.hush(); }; }; tog('voice', 'voice'); tog('hi', 'hi'); tog('flash', 'flash');
function drawKeys() { if (TC.on) { const r = (i, b, t) => `<li>${tcIco(i)}<div><b>${b}</b>${t}</div></li>`; $('p-keys').innerHTML = `<h3>Your left thumb</h3><p>Slide it to walk. Push further to run. In a car, point where you want to go and the car turns that way.</p><h3>Your right thumb</h3><p>Slide it to aim, and push all the way out to shoot. A quick tap shoots at whoever’s closest.</p><ul class="tkk">${r('fist', 'Red button', 'Tap to smash, grab or break free')}${r('hand', 'Gray button', 'Use, buy, sell. Hold it if it fills up')}${r('car', 'Car', 'Get in or out')}${r('brake', 'Brake', 'Keep holding to back up')}${r('slide', 'Drift', 'Slide around corners')}${r('bag', 'Bag', 'Tap to drop, hold to throw')}${r('swap', 'Switch', 'Next weapon. Tapping your gun works too')}${r('note', 'Radio', 'Next station')}</ul><p>Tap the small map to pause.</p>`; return; }
  const kc = (...l) => l.map(q => `<kbd>${q}</kbd>`).join(''), row = (k, t) => `<li><span>${k}</span>${t}</li>`, wasd = `<span class="wasd">${kc('W')}<br>${kc('A', 'S', 'D')}</span>`; // the keys, drawn as keys
  $('p-keys').innerHTML = `<h3>On foot</h3><div class="kz">${wasd}<ul>${row(kc('Mouse'), 'Aim, the gun swings after it')}${row(kc('Click'), 'Shoot or hit. Space works too')}${row(kc('Shift'), 'Run')}</ul></div><ul class="two">${row(kc('F'), 'Tap to smash, grab, break free')}${row(kc('E'), 'Use, buy, sell, stow')}${row(kc('G'), 'Drop a bag, hold to throw')}${row(kc('R'), 'Reload')}${row(kc('1', '–', '5'), 'Weapons. 1 again swaps melee')}${row(kc('Q'), 'Next weapon')}</ul><h3>In a car</h3><ul class="two">${row(kc('W', 'A', 'S', 'D'), 'Drive')}${row(kc('Space'), 'Handbrake')}${row(kc('F'), 'Get in or out')}${row(kc('T'), 'Next GPS place')}${row(kc('Z', 'X'), 'Change the radio station')}</ul>`.replaceAll('<kbd>–</kbd>', '–'); } drawKeys();
function drawBig() { gpsT = 0; gpsTick(0); const c = $('bigmap'), s = 1.2, z = 1.42; c.width = MW * s; c.height = CITYH * s; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(mapC, 0, 0, MW * s, MH * s); x.drawImage(lockC, 0, 0, MW * s, MH * s); wxMap(x, (a, b) => [a * s, b * s]); if (gps.pts.length) { x.beginPath(); for (const p of gps.pts) x.lineTo(p.x / T * s, p.y / T * s); x.lineJoin = x.lineCap = 'round'; x.strokeStyle = 'rgba(20,10,24,.8)'; x.lineWidth = 11; x.stroke(); x.strokeStyle = GPSC; x.lineWidth = 6; x.stroke(); } x.save(); x.textAlign = 'center'; x.font = '600 30px "Saira Condensed","Arial Narrow",sans-serif'; x.fillStyle = 'rgba(243,234,212,.6)'; for (const [n, i, q] of DISTRICTS) { const [X, Y] = labAt(i, q, 3, 9).map(n => n * s), k = HOMES.findIndex(h => h.opens.includes(n)), shut = k > openTier(); x.fillStyle = shut ? 'rgba(243,234,212,.42)' : 'rgba(243,234,212,.75)'; x.fillText(n, X, Y); if (shut && n !== 'The Cut') { x.font = '700 29px "Saira Condensed","Arial Narrow",sans-serif'; x.fillStyle = 'rgba(255,122,104,.75)'; x.fillText(HOMES[k].name + ', ' + usd(HOMES[k].price), X, Y + 34); x.font = '600 30px "Saira Condensed","Arial Narrow",sans-serif'; } } x.restore(); x.font = '700 29px "Saira Condensed","Arial Narrow",sans-serif'; x.textAlign = 'center'; const used = marks().map(m => [m.x / T * s - 20, m.y / T * s - 20, 40, 40]), hits = r => used.reduce((n, u) => n + (r[0] < u[0] + u[2] && u[0] < r[0] + r[2] && r[1] < u[1] + u[3] && u[1] < r[1] + r[3]), 0); for (const m of marks()) { const X = m.x / T * s, Y = m.y / T * s; { const on = gps.o && gps.o.l === m.l, q = on ? 23 : 18, ic = mapIcon(m); x.fillStyle = on ? '#fff6e4' : '#0d0c0e'; x.beginPath(); x.arc(X, Y, q + 3, 0, TAU); x.fill(); x.fillStyle = m.c; x.beginPath(); x.arc(X, Y, q, 0, TAU); x.fill(); x.fillStyle = '#17161a'; if (ic === '$') { x.save(); x.font = '800 29px "Saira Condensed",sans-serif'; x.textAlign = 'center'; x.fillText('$', X, Y + 10); x.restore(); } else { x.save(); x.translate(X - q * .66, Y - q * .66); x.scale(q * 1.32 / 24, q * 1.32 / 24); x.fill(iconP(ic), 'evenodd'); x.restore(); } } x.lineWidth = 6; x.strokeStyle = 'rgba(10,9,12,.9)'; const w = x.measureText(m.l).width, spots = [[X, Y - 29], [X, Y + 49], [X + w / 2 + 28, Y + 10], [X - w / 2 - 28, Y + 10], [X + w / 2 + 18, Y - 22], [X - w / 2 - 18, Y - 22], [X + w / 2 + 18, Y + 42], [X - w / 2 - 18, Y + 42], [X, Y - 60], [X, Y + 82]]; if (m.low) spots.unshift(spots.splice(1, 1)[0]); const box = q => [q[0] - w / 2, q[1] - 26, w, 32], [tx1, ty] = spots.reduce((a, q) => hits(box(q)) < hits(box(a)) ? q : a); used.push(box([tx1, ty])); x.strokeText(m.l, tx1, ty); x.fillStyle = '#f3ead4'; x.fillText(m.l, tx1, ty); } x.save(); x.translate(P.x / T * s, P.y / T * s); x.rotate(P.car ? P.car.a : P.a); x.scale(z, z); x.fillStyle = '#fff'; x.strokeStyle = '#0d0c0e'; x.lineWidth = 2; x.beginPath(); x.moveTo(12, 0); x.lineTo(-8, -7); x.lineTo(-4, 0); x.lineTo(-8, 7); x.closePath(); x.stroke(); x.fill(); x.restore(); }

/* ---------- input ---------- */
const KEY = { arrowup: 'w', arrowdown: 's', arrowleft: 'a', arrowright: 'd' }, keyOf = e => { const n = /^(?:Digit|Numpad)(\d)$/.exec(e.code || ''); if (n) return n[1]; const k = (e.key || '').toLowerCase(); return KEY[k] || k; }; // with Shift down the browser calls 1 "!", so numbers go by the key itself
addEventListener('keydown', e => {
  if (mode === 'cut') { cutKey(e); return; } if (mode === 'fun') { funKey(e, true); return; } if (mode === 'online') { if (e.key === 'Escape') $('nback').click(); return; }
  if (mode === 'title' || mode === 'files') { // arrows move, Enter picks, Esc goes back
    const box = mode === 'title' ? $('title') : $('fpop').hidden ? $('files') : $('fpop'), d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (d) { const b = [...box.querySelectorAll('button')].filter(q => q.offsetParent); e.preventDefault(); b[(b.indexOf(document.activeElement) + d + b.length) % b.length].focus(); }
    if (e.key === 'Escape' && mode === 'files') { if ($('fpop').hidden) $('fback').click(); else openFiles(0); } return;
  }
  if (mode === 'payday') { if (['Enter', ' ', 'e', 'Escape'].includes(e.key) && !e.repeat) { e.preventDefault(); if (TL.paper) TL.paper(); else payOver(); } return; } if (mode === 'choice') { if (e.key === 'Escape' && askCb) { e.preventDefault(); asked('no'); return; } const l = [...$('clist').children].filter(q => !q.disabled), i = l.indexOf(document.activeElement), d = { ArrowDown: 1, ArrowUp: -1, s: 1, w: -1 }[e.key]; if (d) { e.preventDefault(); l[(i + d + l.length) % l.length].focus(); } return; } const k = keyOf(e); if (mode === 'cards' && (k === 'enter' || k === ' ') && !e.repeat) { e.preventDefault(); $('cnext').click(); return; }
  if (mode === 'shop' && !(e.repeat && !/^Arrow/.test(e.key)) && shopKeys(e)) return; if (mode === 'pause' || mode === 'shop') { if ((k === 'escape' || k === 'm' || k === 'p' || (k === 'e' && mode === 'shop')) && !e.repeat) { e.preventDefault(); setMode('play'); keys.eUsed = 1; } return; } if (mode !== 'play' || e.ctrlKey || e.metaKey || e.altKey) return;
  if (['w', 'a', 's', 'd', ' ', 'tab', '/', "'"].includes(k)) e.preventDefault(); if (k === 'e' && !keys.e) keys.eUsed = 0; keys[k] = true; if (e.shiftKey) keys.shift = true; if (WATCH && !e.repeat) { if (k === 'a' || k === 'q') nextWatch(-1); if (k === 'd' || k === 'e') nextWatch(1); } if (P.dead && !e.repeat && (k === 'escape' || k === 'p' || k === 'm')) { keys[k] = false; pause(); return; } if (e.repeat || P.dead) return;
  if (k === ' ' && !P.car) { mouse.down = mouse.hit = true; } if (k === 'escape' && mini) { mini = null; keys.escape = false; return; } if (k === 'escape' || k === 'p' || k === 'm') { keys[k] = false; pause(); return; } if (k === 'r') reload(); if ((k === 'x' || k === 'z') && ME.car && !live()) setStation(TUNER.i + (k === 'x' ? 1 : -1)); if (k === 't') { gpsPick = (gpsPick + 1) % GPSTO().length; gpsT = 0; const o = GPSTO()[gpsPick]; hooks.toast(o ? 'GPS: ' + o.l : 'GPS off'); }
  if (k >= '1' && k <= '5') { const q = carried()[k - 1]; if (q && q.melee && P.gun === 'fists') nextMelee(); else if (q) setGun(q.id); } if (k === 'g') { if (!P.car && st.bags.length) chg = 0; else dropBag(); } if (k === 'q') cycle(1);
  if (k === 'f' && (P.cuff > 0 || time < P.freeT)) { struggle(); return; } // ignore the extra taps right after you break free
  if (k === 'f' && mini) { mini.tap = 1; return; }
  if (k === 'f' && !P.car && act && act.mash) { smashTap(); return; }
  if (k === 'f') { if (P.car) exitCar(); else { let b = null, bd = 44; for (const c of cars) { const d = hyp(c.x - P.x, c.y - P.y) - 8; if (!c.boom && d < bd && los(P.x, P.y, c.x, c.y, blocksWalk)) { bd = d; b = c; } } if (b) enterCar(b); else hooks.toast('No car close enough.'); } hooks.changed(); }
});
addEventListener('keyup', e => { if (mode === 'fun') { funKey(e, false); return; } const k = keyOf(e); if (k === 'g') letGo(); keys[k] = false; if (k === ' ') mouse.down = false; if (k === 'shift') keys.shift = false; });
addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; }); cv.addEventListener('mousedown', e => { if (mode === 'play' && e.button === 0) { if (WATCH) { nextWatch(1); return; } mouse.down = mouse.hit = true; snd.start(); } }); addEventListener('mouseup', () => mouse.down = false);
cv.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.down = false; if (mode === 'play' && !window.RLtest) pause(); });
const cycle = d => { const o = carried().filter(q => (!P.car || q.melee || q.car) && !(handsFull() && isLong(q))), i = o.findIndex(q => q.id === P.gun); setGun(o[(i + d + o.length) % o.length].id); }; let wheelT = 0; addEventListener('wheel', e => { const d = e.deltaY || e.deltaX; if (mode === 'play' && time - wheelT > .12 && Math.abs(d) > 3) { wheelT = time; cycle(d > 0 ? 1 : -1); } }, { passive: true });

/* ---------- loop ---------- */
const BANK = (() => { const j = CITY.findIndex(r => r.includes('B')); return NC(CITY[j].indexOf('B'), j + 1); })(); // the title screen drifts past the bank
function toTitle() { CUT.on = null; CUT.pick = -1; CUT.want = -1; cutQuiet(); FUN.on = null; FUN.mine = null; FUN.open = {}; nightOver(); streetReset(1); H.stage = H.snap = null; if (NET.live) NET.leave(); else if (NET.role) NET.end(true); talkReset(); document.body.classList.remove('killed', 'nabbed'); P.dead = P.bust = P.down = P.out = P.watching = 0; WATCH = null; forget(); P.hurt = 0; P.hp = MAXHP; SLOT = -1; st = FRESH(); st.hm = HOMES.length - 1; people = []; cars = []; time = 0; P.car = null; P.pass = 0; P.x = BANK.x + 330; P.y = BANK.y; cam.x = P.x; cam.y = P.y; applyGates(); setMode('title', 'title'); }
let last = 0, slow = 0, acc = 0;
function loop(t) {
  const raw = Math.min(.1, (t - last) / 1000 || .016); last = t; requestAnimationFrame(loop); if (!window.RLtest) tick(raw);
  if (mode === 'play' && quality && !OPT.tuned) { slow = raw > .034 ? slow + raw : Math.max(0, slow - raw * 2); if (slow > 5) { OPT.hi = false; OPT.tuned = 1; $('hi').textContent = 'Off'; applyOpt(); } }
}
function tick(raw) {
  tcTick(raw);
  if (P.dead && !NET.live) raw *= .35; downTick(raw);
  if (mode === 'play' || (NET.live && !titleish())) { if (mode !== 'play' && !P.dead) P.safe = Math.max(P.safe, .3); // online, the city keeps going while you're in a menu
    for (let r = raw; r > 0; r -= 1 / 60) step(Math.min(r, 1 / 60)); if (mode === 'play') talkTick(raw); if (mode !== 'play' && !NET.live) return; if (heat > 0 !== tick.h) { tick.h = heat > 0; hooks.changed(); } }
  else if (titleish()) { time += raw; blink += 0; cam.x = BANK.x + 330 + Math.sin(time * .05) * 420; cam.y = BANK.y + Math.sin(time * .037) * 60; P.x = cam.x; P.y = cam.y; const v = view.w; for (const c of cars) if (c.ai === 'traffic') trafficAI(c, raw); if (cars.length < 16 && R() < .2) spawnTraffic(); cars = cars.filter(c => hyp(c.x - P.x, c.y - P.y) < 1300); }
  radioTick(raw, !titleish() && !ME.dead); if (mode === 'play' || NET.live && !titleish()) { skyTick(raw); wxTick(raw); } else if (titleish()) wxTick(0); payTick(raw); NET.frame(raw); snd.tick(raw, mode === 'play'); cutWait(raw); if (mode === 'cut') cutsTick(raw); else if (mode === 'fun') funTick(raw); else if (!document.hidden) { if (WATCH) { P = WATCH; try { frame(raw); } finally { P = ME; } } else frame(raw); } // you see what they see
}
document.fonts && document.fonts.load('400 40px "Sedgwick Ave Display"').catch(() => { }); applyOpt(); toTitle(); document.fonts && document.fonts.load('800 italic 20px "Saira Condensed"').then(() => buildings.forEach(b => b && (b.rc = null))).catch(() => { });
requestAnimationFrame(loop);

/* ---------- playing online ---------- */
{
  const t = hooks.toast, tip = hooks.tip; hooks.toast = s => P !== ME ? NET.tell('to', s) : t(s); hooks.tip = s => P !== ME ? NET.tell('tip', s) : tip(s); hooks.each = f => { if (inOn(ME)) t(f(ME)); if (!NET.guest) for (const q of MATES) if (inOn(q)) NET.to(q, 'to', f(q)); }; hooks.both = s => hooks.each(() => s);
  $('nname').value = NET.name(); $('nname').oninput = () => { try { localStorage.setItem('redline-name', $('nname').value.trim().slice(0, 12)); } catch (e) { } };
}
function openOnline(msg) { onSave(); $('nmenu').hidden = false; $('ncode').hidden = true; $('nmsg').textContent = msg || ''; setMode('online', 'online'); $('nhost').focus({ preventScroll: true }); }
$('online_').onclick = () => { snd.start(); openOnline(); };
$('nhost').onclick = () => { // straight into the one online save
  const old = readSlot('online'); SLOT = 'online'; document.body.classList.remove('killed', 'nabbed'); begin(old || FRESH()); if (!old) hooks.tip('This is your online game. It’s separate from your single player files, and everybody in it shares the safe, the home and the car. Up to four of you can play. Pocket cash is your own.'); setMode('play'); chapterCard(HOMES[st.hm].name); movedTip(); save(); if (!old) cutLater(0); NET.host();
};
const onSave = () => { const s = readSlot('online'); $('nsave').hidden = !s; $('ndel').hidden = !s; if (s) $('nsave').textContent = `Your online game: ${HOMES[s.hm].name}, ${usd(s.cash + s.stash.cash)}, ${playedFor(s.played)} played.`; $('ndel').textContent = 'Start over'; $('ndel').dataset.sure = ''; };
$('ndel').onclick = () => { if (!$('ndel').dataset.sure) { $('ndel').dataset.sure = 1; $('ndel').textContent = 'Delete it for good?'; return; } try { localStorage.removeItem(SLOTKEY('online')); } catch (e) { } snd.play('fail'); onSave(); };
$('njoin').onclick = () => { $('nmenu').hidden = $('nsave').hidden = $('ndel').hidden = true; $('ncode').hidden = false; $('nmsg').textContent = ''; $('ncin').value = ''; $('ncin').focus(); };
$('nback').onclick = () => { if (NET.role) NET.end(true); if ($('nmenu').hidden) openOnline(); else setMode('title', 'title'); };
$('ncin').oninput = () => { $('ncin').value = $('ncin').value.toUpperCase().replace(/[^A-Z]/g, ''); };
$('ncode').onsubmit = e => { e.preventDefault(); const c = $('ncin').value; if (c.length < 4) { $('nmsg').textContent = 'The code is 4 letters.'; return; } NET.join(c); };
hooks.join = h => { // no save to pick: you walk into the game you all share
  const own = readSlot('online'), jb = h.sv.job, s = TEAM.flip(Object.assign(FRESH(), fixSave(h.sv)), h.you, h.uid, own && own.tips); if (jb) s.job = jb; SLOT = !own || own.id === s.id || own.played < 180 ? 'online' : -1; // keep a copy here too, so any of you can host next time
  document.body.classList.remove('killed', 'nabbed'); begin(s); setMode('play'); chapterCard(HOMES[st.hm].name); if (!st.hm && st.played < 180) cutLater(0); NET.enter(); if (!st.tips.team) { st.tips.team = 1; hooks.tip('You and ' + listOf(MATES.map(q => q.name)) + ' share the safe, the home, the guns and one car. Pocket cash and gun attachments are your own, so put money in the safe to save up for a home together.'); } save();
};
const movedTip = () => { if (st.moved) hooks.tip('Pocket cash is your own now, and the safe is for everybody. The money you had is all in the safe.'); delete st.moved; };
hooks.newer = (h, uid) => { const s = TEAM.flip(Object.assign(FRESH(), fixSave(h.sv)), NET.uid, uid, st.tips); begin(s); movedTip(); save(); hooks.toast('Picked up where you left off with ' + (h.name || 'your friend') + '.'); };
hooks.left = (msg, code) => { toTitle(); if (!msg) return; openOnline(msg); if (code) { $('nmenu').hidden = $('nsave').hidden = $('ndel').hidden = true; $('ncode').hidden = false; $('ncin').value = code; $('ngo').focus({ preventScroll: true }); } };
hooks.moved = (h, who) => { talkReset(); cutLater(st.hm); chapterCard(who + ' bought the ' + h.name + '. You all live there now.'); if (st.met) hooks.tip('Your new place is on the map. Your old ones still work too. Gerald’s already there.'); newJobs(); snd.play('win'); hooks.changed(); };
hooks.net = () => { // keep every bit of online text up to date
  const s = NET.state, h = NET.role === 'host', box = $('net');
  if (mode === 'online') { if (s === 'joining') $('nmsg').textContent = 'Connecting…'; else if (s === 'error') { $('nmsg').textContent = NET.err; $('nmenu').hidden = true; $('ncode').hidden = false; } }
  box.hidden = !s || (s === 'live' && mode !== 'play'); box.classList.toggle('small', s === 'live');
  const all = listOf(MATES.map(q => q.name)), room = h && MATES.length < MAXP - 1 ? NET.code : '', set = (el, v) => { if (el.h0 !== v) el.innerHTML = el.h0 = v; }; // only when it changed, so a click on a button in there can't get lost
  if (s === 'live') set(box, 'Online with ' + esc(all) + ', ' + Math.round(NET.rtt) + ' ms' + (room ? '. Code <b>' + room + '</b>' : '')); else if (s === 'waiting') set(box, 'Room code <b>' + NET.code + '</b> Waiting for friends'); else if (s === 'starting') set(box, 'Opening a room…'); else if (s === 'error') set(box, esc(NET.err));
  set($('ptxt'), s === 'live' ? 'Online with ' + MATES.map(q => `<b style="color:${PCOL[q.pid]}">${esc(q.name)}</b>`).join(', ') + '. ' + (room ? `Room code <b>${room}</b>, ${MAXP - 1 - MATES.length} more can join. ` : '') + 'The city keeps going while you’re in here.' : s === 'waiting' ? 'Room code <b>' + NET.code + '</b>. Up to three friends can join. They pick “Play with friends”, then “Join a game”.' : s === 'starting' ? 'Opening a room…' : s === 'error' ? esc(NET.err) : SLOT === 'online' ? 'Nobody else is here. Get a room code to play together.' : 'Online games have their own save, apart from your files.');
  $('pgo').hidden = s !== 'live'; set($('pgo'), s === 'live' ? MATES.map(q => `<button data-q="${q.pid}">Go to ${esc(q.name)}</button>`).join(' ') : ''); $('ponl').textContent = s === 'live' ? 'Leave online game' : s === 'waiting' || s === 'starting' ? 'Close the room' : SLOT === 'online' ? 'Get a room code' : 'Play with friends';
};
$('pgo').onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; setMode('play'); NET.goTo(NET.pal(+b.dataset.q)); };
$('ponl').onclick = () => { if (NET.state === 'live') NET.leave(); else if (NET.state === 'waiting' || NET.state === 'starting') NET.end(); else if (SLOT === 'online') NET.host(); else { save(); toTitle(); openOnline(); } hooks.net(); };
setInterval(() => { if (NET.state === 'live') hooks.net(); else if (NET.state === 'error' && mode === 'play' && !NET.errT) { NET.errT = setTimeout(() => { NET.errT = 0; if (NET.state === 'error') { NET.state = ''; hooks.net(); } }, 7000); } }, 1000);
hooks.net();
