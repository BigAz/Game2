// REDLINE - menus, messages, input and the main loop.
'use strict';
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const OPT = { vol: .7, voice: true, hi: true }; try { Object.assign(OPT, JSON.parse(localStorage.getItem('redline-opt') || '{}')); } catch (e) { }
const applyOpt = () => { snd.setVol(OPT.vol); snd.voice = OPT.voice; if (quality !== +OPT.hi) { quality = +OPT.hi; resize(); chunks.clear(); } try { localStorage.setItem('redline-opt', JSON.stringify(OPT)); } catch (e) { } };
const SLOTS = 3, readSlot = i => { try { const s = JSON.parse(localStorage.getItem(SLOTKEY(i))); return s && s.v === 1 ? Object.assign(FRESH(), fixSave(s)) : null; } catch (e) { return null; } };
try { const old = localStorage.getItem('redline1'); if (old) { if (!localStorage.getItem(SLOTKEY(0))) localStorage.setItem(SLOTKEY(0), old); localStorage.removeItem('redline1'); } } catch (e) { } // the single save from before becomes file 1
const playedFor = s => { const m = Math.floor(s / 60), h = Math.floor(m / 60); return h ? h + 'h ' + m % 60 + 'm' : m + 'm'; };
const show = id => { for (const e of document.querySelectorAll('.screen')) e.hidden = e.id !== id; document.body.classList.toggle('playing', mode === 'play'); $('hudtext').hidden = mode !== 'play'; };
const setMode = (m, id) => { mode = m; mouse.down = false; for (const k in keys) keys[k] = false; show(id || ''); if (m !== 'play') { const b = id && ($(id).querySelector('button.go:not([hidden])') || $(id).querySelector('button')); if (b) b.focus({ preventScroll: true }); } };

/* ---------- messages ---------- */
let toastT = 0; hooks.toast = s => { const e = $('toast'); if (!s) { toastT = Math.min(toastT, .01); return; } e.textContent = s; e.classList.add('on'); toastT = 3.2; };
const msgs = []; let msgT = 0, radioT = 14, radioI = 0, radioOn = 0;
hooks.tip = s => msgs.push(['Tip', s]);
hooks.radio = s => { if (radioOn > 0) { rq.push(s); return; } $('radio').hidden = false; $('rtext').textContent = s; radioOn = Math.max(snd.dur(s) + 1, 2.5 + s.length * .05); snd.talk = 1; snd.play('static'); snd.say(s); }; const rq = [];
function talkTick(dt) {
  if (st.cash !== shownCash) hooks.changed(); if (bannerT > 0 && (bannerT -= dt) <= 0) $('banner').classList.remove('on'); if (toastT > 0 && (toastT -= dt) <= 0) $('toast').classList.remove('on');
  $('msg').classList.toggle('wait', bannerT > 0); if (bannerT > 0) { /* tips wait for the chapter title to go away */ } else if (msgT > 0) { if ((msgT -= dt) <= 0) $('msg').hidden = true; } else if (msgs.length) { const [w, s] = msgs.shift(); $('mwho').textContent = w; $('mtext').textContent = s; $('msg').hidden = false; msgT = 3 + s.length * .055; snd.play('msg'); }
  if (radioOn > 0) { if ((radioOn -= dt) <= 0) { $('radio').hidden = true; snd.talk = 0; radioT = 16 + R() * 12; if (rq.length) hooks.radio(rq.shift()); } }
  else if (P.car && msgT <= 0 && (radioT -= dt) < 0) { if (st.played < 400 && radioI < RADIO_FIRST.length) hooks.radio(RADIO_FIRST[radioI++]); else if (news) { const l = RADIO_NEWS[news]; news = ''; hooks.radio(nextLine(l)); } else hooks.radio(nextLine([...RADIO, ...(mood.sun > .7 ? RADIO_SUN : mood.sun < .3 ? RADIO_RAIN : [])])); }
}
let news = ''; const heard = new Set(); let lastLine = '';
const nextLine = l => { let q = l.filter(t => !heard.has(t)); if (!q.length) { l.forEach(t => heard.delete(t)); q = l.filter(t => t !== lastLine); } let t = pick(q.length ? q : l); if (/Gary/.test(t)) t = q.find(u => /Gary/.test(u)) || t; heard.add(t); return lastLine = t; }; // goes through all of them before repeating any, and Gary's story stays in order
louNews = k => { if (news !== 'heist') news = k; if (radioOn <= 0) radioT = Math.min(radioT, 5); };
let shownCash = -1; const usd = n => '$' + Math.round(n).toLocaleString('en-US');
const chapN = () => st.hm + 1, chapT = i => CHAPTERS[i].t;
function chapterCard(sub) { // the big title when a chapter starts
  $('bchap').textContent = 'Chapter ' + chapN(); $('bname').textContent = chapT(st.hm); $('bsub').textContent = sub; $('banner').classList.add('on'); bannerT = 5.5; if (VOICE[CHAPTERS[st.hm].say]) snd.say(CHAPTERS[st.hm].say);
}
hooks.changed = () => { // the goal up in the corner is always the next home
  $('ochap').textContent = 'Chapter ' + chapN() + ': ' + chapT(st.hm); setGoal();
};
const setGoal = () => {
  shownCash = st.cash; const h = nextHome(); $('obar').hidden = !h; const jg = heistGoal(); if (jg) { $('obar').hidden = true; $('otitle').textContent = jg[0]; $('otext').textContent = jg[1]; return; }
  if (geraldHere() && !st.met) { $('obar').hidden = true; $('otitle').textContent = 'Meet Gerald'; $('otext').textContent = 'He’s waiting outside your place.'; return; }
  if (!h) { $('otitle').textContent = 'Inner city'; $('otext').textContent = 'The whole city is open. Gerald always has work.'; return; }
  const sf = st.stash.cash, ok = sf >= h.price; $('otitle').textContent = 'Next: ' + h.name; const fresh = st.met && Object.entries(JOBS).find(([id, q]) => q.hm === st.hm && !didOf(id).n); $('otext').textContent = ok ? 'There’s enough in the safe. Go home and buy it.' : riches() >= h.price ? 'You’ve got enough. Put it in the safe at home.' : usd(sf) + ' of ' + usd(h.price) + ' in the safe. Opens ' + h.opens.filter(q => q !== 'The Cut').join(' and ') + '.' + (fresh ? ' Gerald has a job for you.' : ''); $('obar').firstElementChild.style.width = Math.min(100, sf / h.price * 100) + '%';
};
const openText = h => { const l = h.opens.filter(q => q !== 'The Cut'); return h.name + '. ' + l.join(' and ') + (l.length > 1 ? ' are' : ' is') + ' open.'; };
hooks.opened = (h, last) => { setMode('play'); talkReset(); chapterCard(openText(h)); if (st.met) hooks.tip('Follow the GPS to your new place. Your old ones still work too. Gerald’s already there.'); else msgs.push(['Gerald', GERALD_TEXT]); if (last) setTimeout(() => cards(ENDING, () => setMode('play')), 4200); };
let seq = null; // story cards
function cards(list, then) { seq = { list, i: 0, then }; setMode('cards', 'cards'); card(); }
function card() { const c = seq.list[seq.i]; $('ctitle').textContent = c[0]; $('ctext').textContent = c[1]; $('cnum').textContent = (seq.i + 1) + ' of ' + seq.list.length; $('cnext').textContent = seq.i === seq.list.length - 1 ? 'Go' : 'Next'; snd.play('static'); snd.say(c[1]); }
$('cnext').onclick = () => { if (++seq.i >= seq.list.length) { snd.hush(); const f = seq.then; seq = null; f(); } else card(); };
$('cskip').onclick = () => { snd.hush(); const f = seq.then; seq = null; f(); };

/* ---------- starting ---------- */
function begin(s) {
  st = s; people = []; cars = []; bullets = []; parts = []; decals = []; pickups = []; heat = 0; time = 0; tapT = wheelT = H.ban = 0; for (const p of [ME, MATE]) if (p) p.freeT = p.seenT = p.ramT = p.runAt = 0; for (const h of world.hangs) h.live = h.cd = h.toldT = 0; floats.length = 0; heatGoal = respond = onWay = 0; unseen = false; layOut(st.seed, 1); refreshRooms(); solid.set(solid0); for (const l of [trees, lamps, props]) for (const p of l) fixOne(p); gpsPick = 0; gpsT = 0; for (const o of streetAt.values()) resetO(o); applyGates(); parkSpots.forEach(p => p.used = 0); buildings.forEach(b => { if (b) { b.live = false; if (!b.tower) resetB(b); } });
  P.car = null; P.pass = 0; P.dead = P.bust = 0; forget(); zaps.length = 0; tazeT = shoutT = 0; P.hp = MAXHP; P.gun = st.carry[0] && !(handsFull() && isLong(gunOf(st.carry[0]))) ? st.carry[0] : 'fists'; P.a = P.w = 0; const h = homeNow().spot; P.x = h.x; P.y = h.y;
  lk.x = P.x; lk.y = P.y; cam.x = P.x; cam.y = P.y; spawnHomeCar(); H.was = st.job.s || ''; denKnow(); radioT = 1.5; radioI = 0; msgs.length = 0; palKey = ''; if (geraldHere() && !st.met) { msgs.push(['Gerald', GERALD_TEXT]); gpsPick = 2; } hooks.changed();
}
/* ---------- save files ---------- */
$('play').onclick = () => { snd.start(); openFiles(0); };
$('fback').onclick = () => { setMode('title', 'title'); };
const miniTach = v => { const A = q => Math.PI * (.75 + 1.5 * q), p = (q, r) => (50 + Math.cos(A(q)) * r).toFixed(1) + ' ' + (50 + Math.sin(A(q)) * r).toFixed(1); let h = `<path d="M${p(0, 42)}A42 42 0 1 1 ${p(.7, 42)}" fill="none" stroke="#6b655c" stroke-width="5"/><path d="M${p(.7, 42)}A42 42 0 0 1 ${p(1, 42)}" fill="none" stroke="#e0382a" stroke-width="5"/>`; return `<svg viewBox="0 0 100 92" aria-hidden="true">${h}<path d="M50 50L${p(v, 34)}" stroke="#ff5a48" stroke-width="4" stroke-linecap="round"/><circle cx="50" cy="50" r="5.5" fill="#d8cfba"/></svg>`; };
function openFiles(at) {
  $('fpop').hidden = true; $('slots').innerHTML = Array.from({ length: SLOTS }, (_, i) => { const s = readSlot(i); return `<button data-slot="${i}"><b>File ${i + 1}</b>${miniTach(s ? s.hm / (HOMES.length - 1) : 0)}${s ? `<i>Chapter ${s.hm + 1}</i><span>${esc(HOMES[s.hm].name)}</span><span>${usd(s.cash + s.stash.cash)}</span><span>${playedFor(s.played)} played</span>` : '<i>New game</i><span>Empty</span>'}</button>`; }).join('');
  setMode('files', 'files'); $('slots').children[at].focus({ preventScroll: true });
}
$('slots').onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.slot, s = readSlot(i); if (s) filePop(i, s); else newFile(i); };
function newFile(i) { SLOT = i; document.body.classList.remove('killed', 'nabbed'); begin(FRESH()); save(); cards(INTRO, () => { setMode('play'); chapterCard('A crummy garage, a pistol and forty bucks.'); hooks.tip('Your car’s out front. Break into trailers, smash parking meters, rob a register. Then sell it all at the pawn shop.'); hooks.tip('The street’s blocked off past The Flats. A better home opens more of the city.'); }); }
let popI = 0;
function filePop(i, s) { popI = i;
  const ask = (h, a, fa, b, fb) => { $('fph').textContent = h; $('fp1').textContent = a; $('fp1').onclick = fa; $('fp2').textContent = b; $('fp2').onclick = fb; $('fpop').hidden = false; $('fp1').focus(); };
  ask('File ' + (i + 1), 'Continue', () => { SLOT = i; $('fpop').hidden = true; begin(s); setMode('play'); chapterCard(HOMES[st.hm].name); }, 'Delete file', () =>
    ask('Delete file ' + (i + 1) + ' forever?', 'No, keep it', () => openFiles(i), 'Yes, delete it', () => { try { localStorage.removeItem(SLOTKEY(i)); } catch (e) { } snd.play('fail'); openFiles(i); }));
}
$('fp3').onclick = () => openFiles(popI);
let bannerT = 0, endAt = 0;
const talkReset = () => { msgs.length = 0; msgT = 0; $('msg').hidden = true; radioOn = 0; rq.length = 0; $('radio').hidden = true; snd.talk = 0; snd.hush(); toastT = 0; $('toast').classList.remove('on'); };
hooks.dead = lost => {
  const bust = P.bust; document.body.classList.add(bust ? 'nabbed' : 'killed'); $('banner').classList.remove('on'); talkReset(); const why = bust ? 'The police got you.' : P.why || 'You got shot.', n = st.lostBags;
  setTimeout(() => { if (!P.dead || mode !== 'play') return; talkReset(); $('dead').classList.toggle('bust', !!bust); $('dead').querySelector('h2').textContent = bust ? 'BUSTED' : 'KIA'; $('again').textContent = bust ? 'Post bail' : 'Get back up';
    $('dtext').textContent = bust ? why + (n ? ' They took the ' + (n > 1 ? 'bags' : 'bag') + ' you were carrying' + (lost ? ', and bail cost ' + usd(lost) : '') + '.' : lost ? ' Bail cost ' + usd(lost) + '.' : '') : why + ' ' + (n ? 'You dropped the ' + (n > 1 ? 'bags' : 'bag') + ' where you fell' : 'You lost nothing') + (lost ? (n ? ' and' : ' but') + ' paid ' + usd(lost) + ' to the hospital.' : '.') + (n ? ' Go get ' + (n > 1 ? 'them' : 'it') + ' back.' : '');
    $('dtip').textContent = pick(bust ? ['Tap F fast when a cop grabs you. One cop is easy to shake, three aren’t.', 'When a cop raises a taser, back off or get behind a wall.', 'Keep the car moving. They can’t pull you out of a moving car.', 'Break their line of sight and they forget you.', 'Bail only touches the cash you’re carrying. What’s in your safe stays there.'] : ['Cops only shoot if you do, or once your heat hits 4.', 'Get out of sight and they lose you.', 'Heavier guns swing slower. Line up before you step out.', 'Look through a window before you kick a door.', 'A vest from Loud & Clear soaks up over half of each hit.', 'Bags in your trunk are safe, even if you’re not.', 'Going down costs half the cash you’re carrying. The safe at home costs nothing.']); endAt = performance.now(); setMode('dead', 'dead'); }, bust ? 1700 : 2200);
};
$('again').onclick = () => { if (performance.now() - endAt < 700) return; // ignore keys you were still mashing
  document.body.classList.remove('killed', 'nabbed'); respawn(); hooks.changed(); setMode('play'); };

/* ---------- shops ---------- */
hooks.shop = k => { shopK = k; drawShop(); setMode('shop', 'shop'); }; let shopK = '';
let trunkCar = null; hooks.trunk = c => { trunkCar = c; hooks.shop('trunk'); };
const carPics = {}, carPic = (t, c) => carPics[t + c] || (carPics[t + c] = carSprite({ ...CARS[t], type: t, col: c, dent: 0 }).toDataURL());
function drawShop() {
  const rows = [], btn = (id, label, off) => `<button data-buy="${id}" ${off ? 'disabled' : ''}>${label}</button>`, poor = n => st.cash < n;
  const line = (name, text, right, o = {}) => rows.push(`<li${o.dim ? ' class="dim"' : ''}>${o.pic ? `<img src="${o.pic}" alt="">` : ''}<div class="lt"><b>${esc(name)}</b>${text ? `<span>${esc(text)}</span>` : ''}${o.bar === undefined ? '' : `<i class="fill"><i style="width:${Math.round(o.bar * 100)}%"></i></i>`}</div><div class="rb">${right}</div></li>`), done = t => `<em>${esc(t)}</em>`, head = t => rows.push(`<li class="hd">${esc(t)}</li>`);
  const swap = q => st.carry.includes(q.id) ? btn('gs:' + q.id, 'Stow') : btn('gc:' + q.id, 'Carry', !canCarry(q.id)), where = q => st.carry.includes(q.id) ? 'On you.' : canCarry(q.id) ? 'In storage.' : `In storage. You’re already carrying two ${isLong(q) ? 'long guns' : 'handguns'}.`;
  const meleeRows = at => { for (const m of MELEE) if (m.at === at) line(m.name, m.text, st.tools[m.id] ? meleeNow().id === m.id ? done('In hand') : btn('me:' + m.id, 'Use') : btn('mb:' + m.id, usd(m.price), poor(m.price))); };
  const owned = GUNS.filter(q => !q.melee && st.guns[q.id]), specs = k => `Tops out at ${Math.round(topSpeed(k) * .42 / 5) * 5} mph. Trunk holds ${plural(k.trunk, 'bag')}.`; let note = '';
  if (shopK === 'guns') {
    $('stitle').textContent = 'Loud & Clear Guns'; note = 'You carry two handguns and two long guns. The rest wait at home, here, or in your trunk.';
    for (const q of GUNS) if (!q.melee && (!q.prize || st.guns[q.id])) { const feel = q.turn >= 4 ? 'Swings fast.' : q.turn > 3 ? 'Swings at a decent speed.' : q.turn > 2 ? 'Heavy. Slow to swing.' : 'Very heavy. Aim early.'; if (st.guns[q.id]) line(q.name, `${where(q)} ${(st.ammo[q.id] || 0) + (st.mags[q.id] || 0)} rounds.`, btn('md:' + q.id, 'Mods' + (modsOf(q.id).length ? ' ' + modsOf(q.id).length : '')) + swap(q) + btn('a:' + q.id, `+${q.ammo} for ${usd(q.ammoCost)}`, poor(q.ammoCost))); else line(q.name, `${feel} ${isLong(q) ? 'Long gun.' : 'Handgun.'}${q.car ? ' Works from a car.' : ''}${q.far ? ' Reaches a lot further.' : ''}${q.quiet ? ' Silent.' : ''}${q.burst ? ' Three shots a pull.' : ''}${q.blast ? ' Blows things up. Don’t stand close.' : ''}`, btn('g:' + q.id, usd(q.price), poor(q.price))); }
    head('Melee'); meleeRows('guns'); head('Other'); line('Vest', 'Soaks up over half of each hit until it wears out.', st.armor >= 100 ? done('Wearing it') : btn('vest', usd(400), poor(400)));
  } else if (shopK === 'tools') { $('stitle').textContent = 'Hank’s Hardware'; for (const t of TOOLS) line(t.name, t.text, st.tools[t.id] ? done('Got it') : btn('t:' + t.id, usd(t.price), poor(t.price))); head('Things to swing'); meleeRows('tools'); }
  else if (shopK.startsWith('mods:')) { const g = gunOf(shopK.slice(5)); $('stitle').textContent = g.name; note = 'Mods stay on the gun for good.'; for (const m of MODS) if (m.ok(g)) line(m.name, m.text, modsOf(g.id).includes(m.id) ? done('On it') : btn('mo:' + m.id, usd(modCost(g, m)), poor(modCost(g, m)))); line('Back to the guns', '', btn('back', 'Back')); }
  else if (shopK.startsWith('sell:')) { const B = world.buyers.find(b => b.id === shopK.slice(5)); $('stitle').textContent = B.l.replace(/ \(.*/, ''); note = B.text; sellRows(B, line, btn, head); }
  else if (shopK === 'tune') { const q = myCar(); $('stitle').textContent = CARS[q.t].name; note = `Tops out at ${Math.round(topSpeed(tunedStats(q)) * .42 / 5) * 5} mph. Trunk holds ${plural(trunkHas(q), 'bag')}. Upgrades stay with this car.`; tuneRows(line, btn, head, done, carPic(q.t, q.c)); }
  else if (shopK === 'black') { $('stitle').textContent = 'Black market'; note = 'Gear for the bigger jobs. Lock picks are for the laundromat. The rest is for places like the bank.'; for (const t of BLACK) line(t.name, t.text, st.gear[t.id] ? done('Got it') : btn('b:' + t.id, usd(t.price), poor(t.price))); }
  else if (shopK === 'crew') {
    const cut = st.crew.reduce((n, id) => n + crewOf(id).cut, 0); $('stitle').textContent = 'Gerald'; note = `Your crew: ${st.crew.length} of ${CREWMAX}, plus Gerald.` + (cut ? ` They take ${cut}% when they come along.` : ''); jobRows(line, btn, head, done); head('Your people');
    for (const c of CREW) { const on = st.crew.includes(c.id), full = st.crew.length >= CREWMAX, name = c.name + ', ' + c.job.toLowerCase(), info = `${c.text} ${HELP[c.job]} Takes ${c.cut}%.`; if (st.paid[c.id]) line(name, info, on ? done('In') + btn('cd:' + c.id, 'Bench') : btn('cb:' + c.id, 'Bring', full)); else if (c.home && st.hm < c.home) line(name, `Won’t work with you till you live somewhere better. Needs the ${HOMES[c.home].name}.`, done(usd(c.price)), { dim: 1 }); else line(name, info, btn('ch:' + c.id, usd(c.price), poor(c.price))); }
  }
  else if (shopK === 'used' || shopK === 'apex') { $('stitle').textContent = shopK === 'used' ? 'Used cars' : 'Apex Motors'; note = 'A car you own is never reported stolen, and bags in its trunk are safe when you go down.'; for (const t of shopK === 'used' ? USED_LOT : APEX) { const k = CARS[t], n = st.cars.filter(q => q.t === t).length; line(k.name, k.text + ' ' + specs(k), (n ? done('Own ' + n) : '') + btn('c:' + t, usd(k.price), poor(k.price)), { pic: carPic(t, colorFor(t)) }); } }
  else if (shopK === 'safe') { $('stitle').textContent = NET.live ? 'Shared safe' : 'Your safe'; note = (NET.live ? 'You and ' + MATE.name + ' share this safe. ' : '') + 'What’s in here is still yours if you go down or get busted, and it’s what pays for your next home. The safe moves with you.'; safeRows(line, btn, head); }
  else if (shopK === 'trunk') {
    const c = trunkCar, t = trunkOf(c), cap = trunkCap(c); $('stitle').textContent = c.mine ? 'Your trunk' : 'Trunk'; note = `${t.length} of ${cap} bag spaces used. ` + (c.mine ? 'This car is yours, so bags stay in it. If it blows up, they’re gone.' : 'This isn’t your car. If you lose it, you lose the bags.');
    st.bags.forEach((b, i) => line('Bag on you, ' + usd(bagWorth(b)), bagText(b), btn('bs:' + i, 'Stow', t.length >= cap), { bar: bagFill(b) / BAGMAX })); t.forEach((b, i) => line('Bag in trunk, ' + usd(bagWorth(b)), bagText(b), btn('bt:' + i, 'Take', st.bags.length >= BAGS), { bar: bagFill(b) / BAGMAX }));
    if (!st.bags.length && !t.length) line('No bags', 'Rob something and it goes in a bag.', ''); if (c.mine) for (const q of owned) line(q.name, where(q), swap(q));
  } else {
    $('stitle').textContent = HOMES[(inB() && inB().home || st.hm + 1) - 1].name; if (!myCar().w && !cars.some(c => c.mine && !c.boom)) spawnHomeCar();
    note = `${usd(st.stash.cash)} in the safe. That’s what pays for your next home.`;
    const h = nextHome(); if (h) { head('Move up'); line(h.name, `Starts chapter ${chapN() + 1}. ${h.text} Opens ${h.opens.filter(q => q !== 'The Cut').join(' and ')}. What’s there: ${h.hits.toLowerCase()}.` + (st.stash.cash < h.price ? ` Put ${usd(h.price - st.stash.cash)} more in the safe to buy it.` : ''), btn('home', usd(h.price), st.stash.cash < h.price), { bar: Math.min(1, st.stash.cash / h.price) }); for (const q of HOMES.slice(st.hm + 2)) line(q.name, 'Chapter ' + (HOMES.indexOf(q) + 1) + '. Opens ' + q.opens.filter(z => z !== 'The Cut').join(' and ') + '.', done(usd(q.price)), { dim: 1 }); }
    head('This place'); line('Rest and patch up', 'Full health.', P.hp >= MAXHP ? done('Healthy') : btn('heal', 'Rest')); line('Sleep', 'Skip ahead six hours.', btn('sleep', 'Sleep')); const hn = (inB() && inB().home || st.hm + 1) - 1, ln = PLANS[HOMES_PLAN(hn)].length; line('Room layout', `You have layout ${homeLay(hn) + 1} of ${ln}.`, btn('lay:' + hn, 'Change it'));
    head('Your cars'); st.cars.forEach((q, i) => { const k = CARS[q.t]; line(k.name, q.w ? 'Wrecked.' : `Tops out at ${Math.round(topSpeed(tunedStats(q)) * .42 / 5) * 5} mph. Trunk holds ${plural(trunkHas(q), 'bag')}.`, i === st.car && !q.w ? done('Out front') : q.w && fixPrice(q) ? btn('fix:' + i, 'Fix, ' + usd(fixPrice(q)), riches() < fixPrice(q)) : btn('car:' + i, 'Bring out'), { pic: carPic(q.t, q.c) }); });
    head('Your guns'); for (const q of owned) line(q.name, where(q), swap(q)); if (Object.keys(st.gear).length) { head('Heist gear'); for (const t of BLACK) if (st.gear[t.id]) line(t.name, t.text, done('Stored')); }
    head('Gangs'); denRows(line, done); head('Who buys what'); for (const B of world.buyers) line(B.l.replace(/ \(.*/, ''), (B.area <= openTier() ? '' : 'Not open yet. ') + (B.area === 5 ? '' : 'In ') + AREANAME[B.area] + '. ' + kindsBy(B).map(k => KINDS[k].s + ' ' + rate(B, k) + '%').join(', ') + '.', '', B.area <= openTier() ? {} : { dim: 1 });
  }
  $('snote').textContent = note; $('snote').hidden = !note; $('scash').textContent = usd(shopK === 'safe' ? st.stash.cash : st.cash); $('slist').innerHTML = rows.join('');
}
$('slist').onclick = e => { const id = e.target.dataset && e.target.dataset.buy; if (!id) return; const [a, b] = id.split(':'), top = $('slist').scrollTop, pay = n => { if (st.cash < n) return false; st.cash -= n; snd.play('cash'); return true; };
  if (id === 'back') { hooks.shop('guns'); return; } if (a === 'md') { hooks.shop('mods:' + b); return; } if (a === 'jb') { jobClick(b); return; } if (a === 'sl') { sellBags(world.buyers.find(q => q.id === shopK.slice(5)), b === 'all' ? '' : b); drawShop(); $('slist').scrollTop = top; return; }
  if (id === 'home') { buyHome(); return; } if (a === 'ch' || a === 'cb' || a === 'cd') { crewClick(a, b); save(); drawShop(); hooks.changed(); $('slist').scrollTop = top; return; } if (a === 'c') { buyCar(b, shopK === 'used' ? world.usedOut : world.apexOut); setMode('play'); return; }
  if (a === 'lay') { newRooms(+b); return; }
  if (a === 'tu' || a === 'tp') tuneClick(a, b); else if (a === 'me') { st.mel = b; P.gun = 'fists'; snd.play('click'); } else if (a === 'mb') { const m = meleeOf(b); if (pay(m.price)) { st.tools[b] = 1; st.mel = b; } } else if (a === 'mo') { const g = shopK.slice(5), m = MODS.find(q => q.id === b); if (!modsOf(g).includes(b) && pay(modCost(gunOf(g), m))) { st.mods = { ...st.mods, [g]: [...modsOf(g), b] }; snd.play('reload'); } }
  if (a === 'car') useCar(+b); else if (a === 'fix') { const q = st.cars[+b]; if (payHome(fixPrice(q))) { snd.play('cash'); q.w = 0; useCar(+b); } } else if (a === 'b') { if (pay(BLACK.find(t => t.id === b).price)) st.gear[b] = 1; }
  else if (a === 'g') { const q = gunOf(b); if (pay(q.price)) { st.mags[b] = q.mag; st.ammo[b] = (st.ammo[b] || 0) + q.ammo; if (gainGun(b) && !(handsFull() && isLong(q))) P.gun = b; } } else if (a === 'a') { const q = gunOf(b); if (pay(q.ammoCost)) st.ammo[b] = (st.ammo[b] || 0) + q.ammo; }
  else if (a === 'gc') { if (canCarry(b)) st.carry.push(b); snd.play('reload'); } else if (a === 'gs') { stowGun(b); snd.play('click'); }
  else if (a === 'bs') { const t = trunkOf(trunkCar); if (t.length < trunkCap(trunkCar)) t.push(...st.bags.splice(+b, 1)); snd.play('door'); } else if (a === 'bt') { if (st.bags.length < BAGS) { st.bags.push(...trunkOf(trunkCar).splice(+b, 1)); if (handsFull() && isLong(G0())) P.gun = 'fists'; } snd.play('door'); }
  if (shopK === 'safe') safeClick(a, b); else if (a === 'bs' || a === 'bt') NET.trunk(trunkCar);
  else if (a === 't') { if (pay(TOOLS.find(t => t.id === b).price)) st.tools[b] = 1; } else if (id === 'vest') { if (pay(400)) st.armor = 100; } else if (id === 'heal') P.hp = MAXHP; else if (id === 'sleep') { st.clock = (st.clock + 6) % 24; P.hp = MAXHP; if (NET.guest) NET.tell('sl'); else if (MATE) leaveCase(ME); else heat = 0; hooks.toast('Saved.'); }
  save(); drawShop(); hooks.changed(); $('slist').scrollTop = top; const f = $('slist').querySelector('button:not(:disabled)') || $('sclose'); f.focus({ preventScroll: true }); };
$('sclose').onclick = () => setMode('play');

const HOMES_PLAN = n => world.homes[n].b.plan;
function newRooms(n) { st.lay = st.lay.slice(); for (let i = 0; i < HOMES.length; i++) if (st.lay[i] === undefined) st.lay[i] = homeLay(i); st.lay[n] = (homeLay(n) + 1) % PLANS[HOMES_PLAN(n)].length; reroom(n); save(); setMode('play'); hooks.toast('New layout.'); }
function reroom(n) { // swap the rooms and make sure nobody is standing in a wall
  const b = world.homes[n].b; changeHome(); refreshRooms(); if (bAt(ME.x, ME.y) === b.id && !ME.car) { ME.x = b.spot.x; ME.y = b.spot.y + 6; }
}

/* ---------- pause and map ---------- */
function pause() { save(); hooks.net(); $('pfile').textContent = (NET.guest || SLOT === 'online' ? 'Online game, ' : 'File ' + (SLOT + 1) + ', ') + 'chapter ' + chapN() + ', ' + playedFor(st.played) + ' played'; drawBig(); setMode('pause', 'pause'); snd.hush(); }
$('resume').onclick = () => setMode('play'); $('quit').onclick = () => { save(); toTitle(); };
$('vol').value = OPT.vol * 100; $('vol').oninput = e => { OPT.vol = e.target.value / 100; applyOpt(); };
const tog = (id, k) => { const f = () => { $(id).setAttribute('aria-pressed', OPT[k]); $(id).textContent = OPT[k] ? 'On' : 'Off'; }; f(); $(id).onclick = () => { OPT[k] = !OPT[k]; f(); applyOpt(); if (k === 'voice') snd.hush(); }; }; tog('voice', 'voice'); tog('hi', 'hi');
function drawBig() { gpsT = 0; gpsTick(0); const c = $('bigmap'), s = 2, z = 1.42; c.width = MW * s; c.height = MH * s; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(mapC, 0, 0, MW * s, MH * s); x.drawImage(lockC, 0, 0, MW * s, MH * s); if (gps.pts.length) { x.beginPath(); for (const p of gps.pts) x.lineTo(p.x / T * s, p.y / T * s); x.lineJoin = x.lineCap = 'round'; x.strokeStyle = 'rgba(20,10,24,.8)'; x.lineWidth = 15; x.stroke(); x.strokeStyle = GPSC; x.lineWidth = 8; x.stroke(); } x.save(); x.textAlign = 'center'; x.font = '600 36px "Saira Condensed","Arial Narrow",sans-serif'; x.fillStyle = 'rgba(243,234,212,.6)'; for (const [n, i, q] of DISTRICTS) { const X = (MX + i * PITCH + 3) * s, Y = (MX + q * PITCH + 9) * s, k = HOMES.findIndex(h => h.opens.includes(n)), shut = k > openTier(); x.fillStyle = shut ? 'rgba(243,234,212,.42)' : 'rgba(243,234,212,.75)'; x.fillText(n, X, Y); if (shut && n !== 'The Cut') { x.font = '700 29px "Saira Condensed","Arial Narrow",sans-serif'; x.fillStyle = 'rgba(255,122,104,.75)'; x.fillText(HOMES[k].name + ', ' + usd(HOMES[k].price), X, Y + 34); x.font = '600 36px "Saira Condensed","Arial Narrow",sans-serif'; } } x.restore(); x.font = '700 29px "Saira Condensed","Arial Narrow",sans-serif'; x.textAlign = 'center'; const used = marks().map(m => [m.x / T * s - 11, m.y / T * s - 11, 22, 22]), hits = r => used.reduce((n, u) => n + (r[0] < u[0] + u[2] && u[0] < r[0] + r[2] && r[1] < u[1] + u[3] && u[1] < r[1] + r[3]), 0); for (const m of marks()) { const X = m.x / T * s, Y = m.y / T * s; x.fillStyle = '#0d0c0e'; x.beginPath(); x.arc(X, Y, 9 * z, 0, TAU); x.fill(); x.fillStyle = m.c; x.beginPath(); x.arc(X, Y, 6 * z, 0, TAU); x.fill(); x.lineWidth = 6; x.strokeStyle = 'rgba(10,9,12,.9)'; const w = x.measureText(m.l).width, spots = [[X, Y - 22], [X, Y + 42], [X + w / 2 + 20, Y + 10], [X - w / 2 - 20, Y + 10], [X + w / 2 + 12, Y - 18], [X - w / 2 - 12, Y - 18], [X + w / 2 + 12, Y + 36], [X - w / 2 - 12, Y + 36], [X, Y - 54], [X, Y + 74]]; if (m.low) spots.unshift(spots.splice(1, 1)[0]); const box = q => [q[0] - w / 2, q[1] - 26, w, 32], [tx1, ty] = spots.reduce((a, q) => hits(box(q)) < hits(box(a)) ? q : a); used.push(box([tx1, ty])); x.strokeText(m.l, tx1, ty); x.fillStyle = '#f3ead4'; x.fillText(m.l, tx1, ty); } x.save(); x.translate(P.x / T * s, P.y / T * s); x.rotate(P.car ? P.car.a : P.a); x.scale(z, z); x.fillStyle = '#fff'; x.strokeStyle = '#0d0c0e'; x.lineWidth = 2; x.beginPath(); x.moveTo(12, 0); x.lineTo(-8, -7); x.lineTo(-4, 0); x.lineTo(-8, 7); x.closePath(); x.stroke(); x.fill(); x.restore(); }

/* ---------- input ---------- */
const KEY = { arrowup: 'w', arrowdown: 's', arrowleft: 'a', arrowright: 'd' }, keyOf = e => { const n = /^(?:Digit|Numpad)(\d)$/.exec(e.code || ''); if (n) return n[1]; const k = (e.key || '').toLowerCase(); return KEY[k] || k; }; // with Shift down the browser calls 1 "!", so numbers go by the key itself
addEventListener('keydown', e => {
  if (mode === 'online') { if (e.key === 'Escape') $('nback').click(); return; }
  if (mode === 'title' || mode === 'files') { // arrows move, Enter picks, Esc goes back
    const box = mode === 'title' ? $('title') : $('fpop').hidden ? $('files') : $('fpop'), d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (d) { const b = [...box.querySelectorAll('button')].filter(q => q.offsetParent); e.preventDefault(); b[(b.indexOf(document.activeElement) + d + b.length) % b.length].focus(); }
    if (e.key === 'Escape' && mode === 'files') { if ($('fpop').hidden) $('fback').click(); else openFiles(0); } return;
  }
  const k = keyOf(e); if (mode === 'cards' && (k === 'enter' || k === ' ') && !e.repeat) { e.preventDefault(); $('cnext').click(); return; }
  if (mode === 'pause' || mode === 'shop') { if ((k === 'escape' || k === 'm' || k === 'p' || (k === 'e' && mode === 'shop')) && !e.repeat) { e.preventDefault(); setMode('play'); keys.eUsed = 1; } return; } if (mode !== 'play' || e.ctrlKey || e.metaKey || e.altKey) return;
  if (['w', 'a', 's', 'd', ' ', 'tab', '/', "'"].includes(k)) e.preventDefault(); if (k === 'e' && !keys.e) keys.eUsed = 0; keys[k] = true; if (e.shiftKey) keys.shift = true; if (e.repeat || P.dead) return;
  if (k === ' ' && !P.car) { mouse.down = mouse.hit = true; } if (k === 'escape' && mini) { mini = null; keys.escape = false; return; } if (k === 'escape' || k === 'p' || k === 'm') { keys[k] = false; pause(); return; } if (k === 'r') reload(); if (k === 't') { gpsPick = (gpsPick + 1) % GPSTO().length; gpsT = 0; const o = GPSTO()[gpsPick]; hooks.toast(o ? 'GPS: ' + o.l : 'GPS off'); }
  if (k >= '1' && k <= '5') { const q = carried()[k - 1]; if (q && q.melee && P.gun === 'fists') nextMelee(); else if (q) setGun(q.id); } if (k === 'g') { if (!P.car && st.bags.length) chg = 0; else dropBag(); } if (k === 'q') cycle(1);
  if (k === 'f' && (P.cuff > 0 || time < P.freeT)) { struggle(); return; } // ignore the extra taps right after you break free
  if (k === 'f' && mini) { mini.tap = 1; return; }
  if (k === 'f' && !P.car && act && act.mash) { smashTap(); return; }
  if (k === 'f') { if (P.car) exitCar(); else { let b = null, bd = 44; for (const c of cars) { const d = hyp(c.x - P.x, c.y - P.y) - 8; if (!c.boom && d < bd && los(P.x, P.y, c.x, c.y, blocksWalk)) { bd = d; b = c; } } if (b) enterCar(b); else hooks.toast('No car close enough.'); } hooks.changed(); }
});
addEventListener('keyup', e => { const k = keyOf(e); if (k === 'g') letGo(); keys[k] = false; if (k === ' ') mouse.down = false; if (k === 'shift') keys.shift = false; });
addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; }); cv.addEventListener('mousedown', e => { if (mode === 'play' && e.button === 0) { mouse.down = mouse.hit = true; snd.start(); } }); addEventListener('mouseup', () => mouse.down = false);
cv.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.down = false; if (mode === 'play' && !window.RLtest) pause(); });
const cycle = d => { const o = carried().filter(q => (!P.car || q.melee || q.car) && !(handsFull() && isLong(q))), i = o.findIndex(q => q.id === P.gun); setGun(o[(i + d + o.length) % o.length].id); }; let wheelT = 0; addEventListener('wheel', e => { const d = e.deltaY || e.deltaX; if (mode === 'play' && time - wheelT > .12 && Math.abs(d) > 3) { wheelT = time; cycle(d > 0 ? 1 : -1); } }, { passive: true });

/* ---------- loop ---------- */
const BANK = (() => { const j = CITY.findIndex(r => r.includes('B')); return NC(CITY[j].indexOf('B'), j + 1); })(); // the title screen drifts past the bank
function toTitle() { if (NET.live) NET.leave(); else if (NET.role) NET.end(true); talkReset(); document.body.classList.remove('killed', 'nabbed'); P.dead = P.bust = 0; forget(); P.hurt = 0; P.hp = MAXHP; SLOT = -1; st = FRESH(); st.hm = HOMES.length - 1; people = []; cars = []; time = 0; P.car = null; P.pass = 0; P.x = BANK.x + 330; P.y = BANK.y; cam.x = P.x; cam.y = P.y; applyGates(); setMode('title', 'title'); }
let last = 0, slow = 0, acc = 0;
function loop(t) {
  const raw = Math.min(.1, (t - last) / 1000 || .016); last = t; if (!window.RLtest) tick(raw); requestAnimationFrame(loop);
  if (mode === 'play' && quality && !OPT.tuned) { slow = raw > .034 ? slow + raw : Math.max(0, slow - raw * 2); if (slow > 5) { OPT.hi = false; OPT.tuned = 1; $('hi').textContent = 'Off'; applyOpt(); } }
}
function tick(raw) {
  if (P.dead && !NET.live) raw *= .35;
  if (mode === 'play' || (NET.live && !titleish())) { if (mode !== 'play' && !P.dead) P.safe = Math.max(P.safe, .3); // online, the city keeps going while you're in a menu
    for (let r = raw; r > 0; r -= 1 / 60) step(Math.min(r, 1 / 60)); if (mode === 'play') talkTick(raw); if (mode !== 'play' && !NET.live) return; if (heat > 0 !== tick.h) { tick.h = heat > 0; hooks.changed(); } }
  else if (titleish()) { time += raw; blink += 0; cam.x = BANK.x + 330 + Math.sin(time * .05) * 420; cam.y = BANK.y + Math.sin(time * .037) * 60; P.x = cam.x; P.y = cam.y; const v = view.w; for (const c of cars) if (c.ai === 'traffic') trafficAI(c, raw); if (cars.length < 16 && R() < .2) spawnTraffic(); cars = cars.filter(c => hyp(c.x - P.x, c.y - P.y) < 1300); }
  NET.frame(raw); snd.tick(raw, mode === 'play'); if (!document.hidden) frame(raw);
}
applyOpt(); toTitle(); document.fonts && document.fonts.load('800 italic 20px "Saira Condensed"').then(() => buildings.forEach(b => b && (b.rc = null))).catch(() => { });
requestAnimationFrame(loop);

/* ---------- playing online ---------- */
{
  const t = hooks.toast, tip = hooks.tip; hooks.toast = s => P !== ME ? NET.tell('to', s) : t(s); hooks.tip = s => P !== ME ? NET.tell('tip', s) : tip(s); hooks.both = (s, s2) => { if (inOn(ME)) t(s); if (MATE && !NET.guest && inOn(MATE)) NET.tell('to', s2 || s); };
  $('nname').value = NET.name(); $('nname').oninput = () => { try { localStorage.setItem('redline-name', $('nname').value.trim().slice(0, 12)); } catch (e) { } };
}
function openOnline(msg) { onSave(); $('nmenu').hidden = false; $('ncode').hidden = true; $('nmsg').textContent = msg || ''; setMode('online', 'online'); $('nhost').focus({ preventScroll: true }); }
$('online_').onclick = () => { snd.start(); openOnline(); };
$('nhost').onclick = () => { // straight into the one online save
  const old = readSlot('online'); SLOT = 'online'; document.body.classList.remove('killed', 'nabbed'); begin(old || FRESH()); if (!old) hooks.tip('This is your online game. It’s separate from your single player files, and you two share the safe, the home and the car. Pocket cash is your own.'); setMode('play'); chapterCard(HOMES[st.hm].name); movedTip(); save(); NET.host();
};
const onSave = () => { const s = readSlot('online'); $('nsave').hidden = !s; $('ndel').hidden = !s; if (s) $('nsave').textContent = `Your online game: ${HOMES[s.hm].name}, ${usd(s.cash + s.stash.cash)}, ${playedFor(s.played)} played.`; $('ndel').textContent = 'Start over'; $('ndel').dataset.sure = ''; };
$('ndel').onclick = () => { if (!$('ndel').dataset.sure) { $('ndel').dataset.sure = 1; $('ndel').textContent = 'Delete it for good?'; return; } try { localStorage.removeItem(SLOTKEY('online')); } catch (e) { } snd.play('fail'); onSave(); };
$('njoin').onclick = () => { $('nmenu').hidden = $('nsave').hidden = $('ndel').hidden = true; $('ncode').hidden = false; $('nmsg').textContent = ''; $('ncin').value = ''; $('ncin').focus(); };
$('nback').onclick = () => { if (NET.role) NET.end(true); if ($('nmenu').hidden) openOnline(); else setMode('title', 'title'); };
$('ncin').oninput = () => { $('ncin').value = $('ncin').value.toUpperCase().replace(/[^A-Z]/g, ''); };
$('ncode').onsubmit = e => { e.preventDefault(); const c = $('ncin').value; if (c.length < 4) { $('nmsg').textContent = 'The code is 4 letters.'; return; } NET.join(c); };
hooks.join = h => { // no save to pick: you walk into the game you two share
  const own = readSlot('online'), jb = h.sv.job, s = TEAM.flip(Object.assign(FRESH(), fixSave(h.sv)), own && own.tips); if (jb) s.job = jb; SLOT = !own || own.id === s.id || own.played < 180 ? 'online' : -1; // keep a copy here too, so either of you can host next time
  document.body.classList.remove('killed', 'nabbed'); begin(s); setMode('play'); chapterCard(HOMES[st.hm].name); NET.enter(); if (!st.tips.team) { st.tips.team = 1; hooks.tip('You and ' + MATE.name + ' share the safe, the home, the guns and one car. Pocket cash is your own, so put money in the safe to save up for a home together.'); } save();
};
const movedTip = () => { if (st.moved) hooks.tip('Pocket cash is your own now, and the safe is for both of you. The money you had is all in the safe.'); delete st.moved; };
hooks.newer = h => { const s = TEAM.flip(Object.assign(FRESH(), fixSave(h.sv)), st.tips); begin(s); movedTip(); save(); hooks.toast('Picked up where you two left off with ' + (h.name || 'your friend') + ' hosting.'); };
hooks.redraw = () => { if (mode === 'shop') { const t = $('slist').scrollTop; drawShop(); $('slist').scrollTop = t; } };
hooks.left = (msg, code) => { toTitle(); if (!msg) return; openOnline(msg); if (code) { $('nmenu').hidden = $('nsave').hidden = $('ndel').hidden = true; $('ncode').hidden = false; $('ncin').value = code; $('ngo').focus({ preventScroll: true }); } };
hooks.moved = (h, who) => { chapterCard(who + ' bought the ' + h.name + '. You both live there now.'); if (!st.met) msgs.push(['Gerald', GERALD_TEXT]); snd.play('win'); hooks.changed(); };
hooks.net = () => { // keep every bit of online text up to date
  const s = NET.state, h = NET.role === 'host', box = $('net');
  if (mode === 'online') { if (s === 'joining') $('nmsg').textContent = 'Connecting…'; else if (s === 'error') { $('nmsg').textContent = NET.err; $('nmenu').hidden = true; $('ncode').hidden = false; } }
  box.hidden = !s || (s === 'live' && mode !== 'play'); box.classList.toggle('small', s === 'live');
  if (s === 'live') box.textContent = 'Online with ' + MATE.name + ', ' + Math.round(NET.rtt) + ' ms'; else if (s === 'waiting') box.innerHTML = 'Room code <b>' + NET.code + '</b> Waiting for your friend'; else if (s === 'starting') box.textContent = 'Opening a room…'; else if (s === 'error') box.textContent = NET.err;
  $('ptxt').innerHTML = s === 'live' ? 'Online with <b>' + esc(MATE.name) + '</b>. The city keeps going while you’re in here.' : s === 'waiting' ? 'Room code <b>' + NET.code + '</b>. Your friend picks “Play with a friend”, then “Join a game”.' : s === 'starting' ? 'Opening a room…' : s === 'error' ? esc(NET.err) : SLOT === 'online' ? 'Your friend isn’t here. Get a room code to play together.' : 'Online games have their own save, apart from your files.';
  $('pgo').hidden = s !== 'live'; $('pgo').textContent = s === 'live' ? 'Go to ' + MATE.name : ''; $('ponl').textContent = s === 'live' ? 'Leave online game' : s === 'waiting' || s === 'starting' ? 'Close the room' : SLOT === 'online' ? 'Get a room code' : 'Play with a friend';
};
$('pgo').onclick = () => { setMode('play'); NET.goTo(); };
$('ponl').onclick = () => { if (NET.state === 'live') NET.leave(); else if (NET.state === 'waiting' || NET.state === 'starting') NET.end(); else if (SLOT === 'online') NET.host(); else { save(); toTitle(); openOnline(); } hooks.net(); };
setInterval(() => { if (NET.state === 'live') hooks.net(); else if (NET.state === 'error' && mode === 'play' && !NET.errT) { NET.errT = setTimeout(() => { NET.errT = 0; if (NET.state === 'error') { NET.state = ''; hooks.net(); } }, 7000); } }, 1000);
hooks.net();
