// REDLINE - stash bags, car trunks and how many guns you can carry.
// Loot goes in a bag, not your pocket. A bag is worth nothing until the pawn shop buys it.
'use strict';
const BAGMAX = 6;   // how much fits in one bag
const BAGS = 2;     // how many bags you can carry; the second one takes a hand
const HANDGUNS = 2, LONGGUNS = 2; // what you can carry on you; the rest stays in your trunk or a locker

const bagFill = b => b.items.reduce((s, i) => s + i.w, 0), bagWorth = b => b.items.reduce((s, i) => s + i.v, 0), worth = l => l.reduce((s, b) => s + bagWorth(b), 0);
const bagText = b => { const n = {}; for (const i of b.items) n[i.n] = (n[i.n] || 0) + 1; const l = Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, v]) => v > 1 ? v + ' × ' + k : k); return l.slice(0, 4).join(', ') + (l.length > 4 ? ' and more' : ''); };
const trunkOf = c => c.mine ? st.trunk : (c.trunk = c.trunk || []), trunkCap = c => CARS[c.type].trunk;
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

/* ---------- guns on you ---------- */
const isLong = g => !g.melee && !g.hand;
const carried = () => GUNS.filter(g => g.melee || st.carry.includes(g.id));
const canCarry = id => { const l = isLong(gunOf(id)); return st.carry.filter(q => isLong(gunOf(q)) === l).length < (l ? LONGGUNS : HANDGUNS); };
function gainGun(id) { st.guns[id] = 1; if (st.carry.includes(id)) return true; if (!canCarry(id)) return false; st.carry.push(id); return true; }
function stowGun(id) { st.carry = st.carry.filter(q => q !== id); if (P.gun === id) { P.gun = 'fists'; P.reload = 0; } }
const handsFull = () => st.bags.length > 1;

/* ---------- filling, dropping, stowing ---------- */
function addLoot(it) {
  let b = st.bags.find(q => bagFill(q) + it.w <= BAGMAX + .01);
  if (!b) {
    if (st.bags.length >= BAGS) { hooks.toast('Both bags are full. Put them in a trunk.'); return false; }
    b = { items: [] }; st.bags.push(b);
    if (handsFull()) { hooks.toast('Second bag takes a hand. Pistols only until you stow it.'); if (isLong(G0())) { P.gun = carried().find(g => g.hand)?.id || 'fists'; P.reload = 0; } }
    if (!st.tips.bag) { st.tips.bag = 1; hooks.tip('Loot goes in a bag. Put bags in a trunk, then sell them at the pawn shop. Die holding one and it’s gone.'); }
  }
  b.items.push(it); return true;
}
function dropBag() { if (P.car || P.dead) return; const b = st.bags.pop(); if (!b) { hooks.toast('You’re not carrying a bag.'); return; } dropPick({ k: 'bag', bag: b, x: Math.round(P.x + Math.cos(P.a) * 16), y: Math.round(P.y + Math.sin(P.a) * 16), t: 900 }); snd.play('thud'); hooks.toast('Dropped a bag.'); hooks.changed(); }
function nearTrunk() { // you have to stand behind the car
  if (P.car) return null; for (const c of cars) { if (c.boom || c.fire || c.ai || c.mates || hyp(c.vx, c.vy) > 25) continue; const r = c.L / 2 + 7; if (hyp(c.x - Math.cos(c.a) * r - P.x, c.y - Math.sin(c.a) * r - P.y) < 17) return c; } return null;
}
function trunkAct() {
  for (const k of pickups) if (k.k === 'bag' && hyp(k.x - P.x, k.y - P.y) < 24) return { k: 'bag', o: k, x: k.x, y: k.y, label: st.bags.length >= BAGS ? 'Your hands are full' : 'Pick up bag, $' + bagWorth(k.bag), hold: st.bags.length >= BAGS ? 0 : .3 };
  const c = nearTrunk(); if (!c) return null; const t = trunkOf(c), room = trunkCap(c) - t.length;
  if (st.bags.length && room > 0) return { k: 'stow', c, x: c.x, y: c.y, label: 'Put ' + (st.bags.length > 1 ? 'bags' : 'bag') + ' in trunk, ' + t.length + ' of ' + trunkCap(c) + ' full', hold: .5 };
  if (st.bags.length || t.length || c.mine) return { k: 'trunk', c, x: c.x, y: c.y, label: st.bags.length ? 'Trunk is full. Open it' : 'Open trunk', hold: 0 };
  return null;
}
function stowBags(c) { const t = trunkOf(c); let n = 0; while (st.bags.length && t.length < trunkCap(c)) { t.push(st.bags.shift()); n++; } NET.trunk(c); snd.play('door'); hooks.toast(plural(n, 'bag') + ' in the trunk.' + (c.mine ? '' : ' Don’t lose this car.')); hooks.changed(); }

/* ---------- selling ---------- */
const nearCars = () => cars.filter(c => !c.boom && !c.mates && (c === P.car || hyp(c.x - P.x, c.y - P.y) < 150) && trunkOf(c).length);
const hunted = () => heat > 0 && (!MATE || mark === ME || hyp(ME.x - mark.x, ME.y - mark.y) < 1400); // online, cops across town after your friend don't count
const sellable = () => [...st.bags, ...nearCars().flatMap(trunkOf)];
const sellAct = () => { const l = sellable(); return { k: 'fence', x: P.x, y: P.y, label: !l.length ? 'Pawn shop. Bring bags here to sell' : hunted() ? 'Lose the cops first' : 'Sell ' + plural(l.length, 'bag') + ' for $' + worth(l).toLocaleString('en-US'), hold: hunted() || !l.length ? 0 : .8 }; };
function sellBags() { const l = sellable(), sum = worth(l); if (!l.length) return; st.bags = []; for (const c of nearCars()) { trunkOf(c).length = 0; NET.trunk(c); } st.cash += sum; snd.play('cash'); hooks.toast('Sold for $' + sum.toLocaleString('en-US')); hooks.changed(); save(); }

/* ---------- older saves ---------- */
function fixSave(s) {
  if (!s.carry) { s.carry = []; for (const g of GUNS) if (!g.melee && s.guns && s.guns[g.id]) { const l = isLong(g); if (s.carry.filter(q => isLong(gunOf(q)) === l).length < 2) s.carry.push(g.id); } }
  if (s.bag && s.bag.length) { s.bags = [{ items: s.bag.slice(0, BAGMAX) }]; } delete s.bag; s.bags = s.bags || []; s.trunk = s.trunk || []; s.tips = s.tips || {};
  if (s.tools) for (const [k, v] of [['bag2', 500], ['bag3', 2200]]) if (s.tools[k]) { s.cash += v; delete s.tools[k]; } // bag upgrades are gone, so you get the money back
  if (s.map !== 3) { delete s.job; delete s.home; delete s.key; s.hm = 0; s.guns = { fists: 1, pistol: 1, ...s.guns }; if (!s.carry.length) s.carry = ['pistol']; s.ammo = { pistol: 36, ...s.ammo }; s.trunk = s.trunk.slice(0, 3); s.map = 3; } s.crew = s.crew || []; s.paid = s.paid || {}; s.gear = s.gear || {}; delete s.x; delete s.y; return s; // from the old story version: keep your money, guns and bags, start at the garage
}
