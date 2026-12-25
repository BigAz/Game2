// REDLINE - smash and grab. Tap F to break it open, then keep tapping F to grab what's inside.
'use strict';
const KICKS = 6, PRY = 2; // taps to get through a locked door, without and with the crowbar
const floats = []; // little price tags that pop up
const floatText = (x, y, s, c) => { floats.push({ x: x + (R() - .5) * 14, y: y - 6, s, c: c || '#dfe6c4', t: 0 }); if (floats.length > 14) floats.shift(); };
const hitsFor = (L, k) => meleeNow().id === 'sledge' ? k === 'door' ? 1 : Math.min(1, L.smash || 0) : k === 'door' ? st.tools.crowbar ? PRY : KICKS : st.tools.crowbar ? Math.ceil((L.smash || 0) / 2) : L.smash || 0;


const lootOf = o => (o.t === 'X' && jobNow().heap || o.t === 'U') && live(buildings[o.b]) ? o.t === 'U' ? FAT : HEAP : LOOT[o.t], FAT = { name: 'safe', pick: 1, grabs: 14, val: 800, w: 4.6, item: 'banded cash' }, HEAP = { name: 'cash pallet', smash: 1, grabs: 26, val: 900, w: 9, item: 'banded cash' }; // the bank's vault has a lot more in it
function smashInfo(a) { // what the next tap does, and how far along you are
  if (a.k === 'cash') return { n: a.n, done: a.done };
  if (a.k === 'door') return { phase: 'smash', n: hitsFor(null, 'door'), done: a.o.sm || 0, label: meleeNow().id === 'sledge' ? 'Knock it down' : st.tools.crowbar ? 'Pry it open' : 'Kick it in' };
  const o = a.o, L = a.L, h = hitsFor(L); if (L.pick && !o.open) return { phase: 'crack', n: 0, done: 0, label: 'Pick the lock' }; if (L.crack && !o.open) return { phase: 'crack', n: 0, done: 0, label: 'Crack the safe' };
  if (!o.cracked && (o.sm || 0) < h) return { phase: 'smash', n: h, done: o.sm || 0, label: 'Smash it open' };
  if (L.pull) return { phase: 'pull', n: L.pull, done: o.gr || 0, label: 'Grab the ' + L.name };
  return { phase: 'grab', n: L.grabs, done: o.gr || 0, label: 'Grab it all' };
}
let tapT = 0;
function smashTap() { const a = act, r = smashOnce(); if (r && a && a.k === 'loot') NET.obj(a.o); return r; }
function smashOnce() { // one press of F
  const a = act; if (!a || !a.mash || time - tapT < .06) return false; if (a.k === 'cash') { tapT = time; return cashTap(); } const i = smashInfo(a), o = a.o; tapT = time;
  if (a.k === 'door') {
    o.sm = i.done + 1; P.swing = 1; cam.shake = Math.max(cam.shake, 3); snd.play('thud'); noise(P.x, P.y, st.tools.crowbar ? 90 : 170); part(o.x, o.y, 4, { v: 60, c: '#8a6a48', r: 1.4, life: .3, k: 1 });
    if (o.sm >= i.n) { o.sm = 0; o.lock = 0; snd.play('smash'); doorIn(o); } NET.ev('do', o.id, o.lock, o.sm);
    return true;
  }
  const b = a.b; if (a.L.pick && !o.open) { pickSafe(o, b); return true; } if (!o.touched) { o.touched = 1; b_seen(b); if (b.street && copEyes()) { if (!topIs('vest') || o.t === 'atm') crime(10); else if (!st.tips.wvest) { st.tips.wvest = 1; hooks.tip('A cop looked right at you and kept going. The vest works.'); } } if (!st.tips.smash) { st.tips.smash = 1; hooks.tip('Smash it with F, then keep tapping F till it’s empty.'); } }
  if (i.phase === 'crack') { b.hot = 1; b.who = P; if (NET.guest) NET.tell('bs', b.id); mini = { o, b, p: 0, d: 1, hits: 0, z: .55 + R() * .3, w: st.tools.gloves ? .16 : .085 }; return true; }
  o.shake = time + .14;
  if (i.phase === 'smash') {
    o.sm = i.done + 1; P.swing = 1; cam.shake = Math.max(cam.shake, 2.5); noise(P.x, P.y, b.cq && o.t === 'C' ? 0 : 130); const glass = o.t === 'C', last = o.sm >= i.n; snd.play(glass && last ? 'glass' : 'thud'); part(o.x, o.y, last ? 10 : 4, { v: 75, c: glass ? '#bfe0e4' : '#b08a5a', r: 1.4, life: .4, k: 1 });
    if (last) { o.cracked = 1; if (o.t === 'R' || o.tile) snd.play('cash'); if (o.t === 'atm') { crime(14); hooks.toast('The ATM called it in.'); } } return true;
  }
  P.swing = .7;
  if (i.phase === 'pull') {
    o.gr = i.done + 1; snd.play('click'); if (o.gr < i.n) return true;
    const v = lootValue(o, b, a.L); if (!addLoot({ n: a.L.item, v, w: a.L.w, h: live(b) ? 1 : undefined })) { o.gr = i.n - 1; return true; } floatText(o.x, o.y, '$' + v); o.got = true; taleLoot(o, b); snd.play('cash'); hooks.changed(); return true;
  }
  if (a.L.guns) { o.gr = i.done + 1; lockerGrab(o.gr >= i.n); if (o.gr >= i.n) { o.got = true; taleLoot(o, b); o.back = time + 240; } hooks.changed(); return true; }
  dyePop(o, b); if (!o.val) o.val = lootValue(o, b, a.L); const v = Math.max(1, Math.round(o.val / i.n * (.7 + R() * .6)));
  if (a.L.pocket && !(live(b) && o.t !== 'Q')) st.cash += v; else if (!addLoot({ n: pieceFor(o, b), v, w: (a.L.w || 2) / i.n, h: live(b) ? 1 : undefined })) return true;
  o.gr = i.done + 1; floatText(o.x, o.y, '$' + v); snd.play('grab'); if (o.gr >= i.n) { o.got = true; taleLoot(o, b); o.back = time + 420; snd.play('cash'); } hooks.changed(); return true;
}
function doorIn(d) { const b = buildings[d.b]; b.trespass = 1; b.who = P; if (NET.guest) { NET.tell('ki', d.id); return; } if (!b.home) for (const p of people) if (p.b === b.id && seen(p)) { if (p.kind === 'guard') p.mad = 1; else scare(p); } }
const PLENTY = { store: .55, villa: .75 }; // big places have a lot more to grab, so each thing is worth a bit less
function lootValue(o, b, L) { if (live(b) && o.t !== 'Q') return jobLoot(o, L); const m = WORTH[(o.tier || b.tier) - 1] * (PLENTY[b.plan] || 1) * tipMul(b) * (o.mx || 1) * (o.dm || 1); return Math.round((L.cash ? L.cash[0] + R() * (L.cash[1] - L.cash[0]) : (L.val || 0) * (.8 + R() * .4)) * m); }
