// REDLINE - what you steal, and who wants it. Every item has a kind, and every buyer pays differently for each.
'use strict';
const KINDOF = {}; for (const [k, l] of Object.entries({
  jewel: ['watch', 'gold ring', 'necklace', 'bracelet', 'gold bar', 'jewelry', 'diamond tray', 'loose diamonds', 'pearls', 'gold chain', 'wallet'], tech: ['laptop', 'TV', 'boxed phone', 'tablet', 'game console', 'camera', 'headphones', 'server drive'],
  art: ['artwork', 'old coin', 'silver clock', 'vase', 'statue', 'crown'], hot: ['sealed package', 'taped-up box', 'smuggled cigars', 'bootleg bottles', 'forged papers', 'sealed box'], cash: ['damp cash', 'banded cash', 'stack of bills', 'bearer bonds', 'safe bundle'] })) for (const n of l) KINDOF[n] = k;
const kindOf = i => i.k || KINDOF[i.n] || 'jewel';
const ANYLOOT = { C: ['watch', 'gold ring', 'necklace', 'bracelet'], R: ['stack of bills'], S: ['stack of bills', 'gold bar', 'watch'], j: ['necklace', 'gold ring', 'watch'], m: ['boxed phone', 'game console', 'taped-up box'], X: ['stack of bills', 'gold bar'], E: ['damp cash'], U: ['banded cash'], atm: ['stack of bills'], stash: ['sealed package', 'taped-up box', 'smuggled cigars', 'forged papers'] };
const PLACELOOT = { // some places have their own taste
  trailer: { j: ['gold chain', 'sealed package', 'watch'] }, house: { S: ['stack of bills', 'gold ring', 'old coin'] }, motel: { j: ['sealed package', 'watch', 'forged papers'], S: ['stack of bills', 'sealed package'] },
  warehouse: { m: ['game console', 'sealed package', 'smuggled cigars', 'tablet'], S: ['stack of bills', 'forged papers'] }, street: { m: ['game console', 'sealed package', 'smuggled cigars'] }, liquor: { m: ['smuggled cigars', 'bootleg bottles'], X: ['sealed package', 'stack of bills'] }, club: { m: ['bootleg bottles', 'sealed package'], S: ['stack of bills', 'sealed package'] },
  mansion: { S: ['gold bar', 'silver clock', 'necklace'], C: ['old coin', 'watch', 'statue'], j: ['pearls', 'bracelet'] }, villa: { S: ['gold bar', 'watch', 'stack of bills'], C: ['old coin', 'vase'], j: ['pearls', 'bracelet', 'watch'] }, office: { S: ['bearer bonds', 'stack of bills'], m: ['server drive', 'tablet'] },
  store: { C: ['watch', 'camera', 'headphones', 'bracelet'], m: ['game console', 'boxed phone', 'tablet'], S: ['stack of bills'] }, shop: { m: ['boxed phone', 'headphones', 'taped-up box'] }, mart: { m: ['boxed phone', 'smuggled cigars'], X: ['stack of bills'] }, hardware: { m: ['camera', 'taped-up box'] },
  hideout: { m: ['sealed package', 'smuggled cigars', 'taped-up box', 'forged papers', 'bootleg bottles'], X: ['stack of bills', 'gold bar'], S: ['stack of bills', 'gold ring', 'watch'] },
  laundry: { E: ['damp cash'], U: ['banded cash'], m: ['sealed package', 'forged papers', 'smuggled cigars'] },
  museum: { X: ['crown', 'statue'] }, bank: { X: ['gold bar'], S: ['stack of bills', 'bearer bonds'] }, jewelry: { C: ['gold ring', 'necklace', 'watch', 'loose diamonds'], X: ['diamond tray'], S: ['loose diamonds', 'gold bar'], m: ['watch', 'bracelet'] },
};
const pieceFor = (o, b) => pick((PLACELOOT[b.plan] || {})[o.t] || ANYLOOT[o.t]);

/* ---------- buyers ---------- */
const buyerAt = () => world.buyers.find(b => hyp(P.x - b.x, P.y - b.y) < 70);
const rate = (B, k) => k === 'cash' ? 100 : B.pays[k] || 50; // percent
const takes = (B, i) => i.h ? 0 : rate(B, kindOf(i)) / 100; // things from Gerald's job only go through Gerald
const offer = (B, b, k) => b.items.reduce((s, i) => s + (!k || kindOf(i) === k ? i.v * takes(B, i) : 0), 0), offers = (B, k) => Math.round(sellable().reduce((s, b) => s + offer(B, b, k), 0)), piecesOf = k => sellable().reduce((n, b) => n + b.items.filter(i => !i.h && (!k || kindOf(i) === k)).length, 0);
function sellAct(B) { // opens a list of what they pay for each type
  const sum = offers(B); if (hunted()) return { k: 'no', x: P.x, y: P.y, label: 'Lose the cops first', hold: 0 };
  return { k: 'shop', b: { shop: 'sell:' + B.id }, x: P.x, y: P.y, label: sum ? 'Sell to ' + B.name + ', $' + sum.toLocaleString('en-US') : 'See what ' + B.name + ' pays', hold: 0 };
}
const strip = (l, ok) => { for (let i = l.length; i--;) { const left = l[i].items.filter(q => !ok(q)); if (left.length === l[i].items.length) continue; if (left.length) l[i] = { items: left, id: Math.floor(R() * 2 ** 48).toString(36) }; else l.splice(i, 1); } }; // take matching things out of the bags, keep the rest
function sellBags(B, k) { // k = just one type, or leave it out to sell everything
  const sum = B ? offers(B, k) : 0; if (!sum) return 0; if (hunted()) { hooks.toast('Lose the cops first'); return 0; } const ok = i => takes(B, i) > 0 && (!k || kindOf(i) === k); strip(st.bags, ok); for (const c of nearCars()) { strip(trunkOf(c), ok); NET.trunk(c); }
  st.cash += sum; if (!st.tips.safe && st.cash >= 250) { st.tips.safe = 1; if (!st.stash.cash) hooks.tip('There’s a safe at your place. Go down and you lose half the cash you’re carrying, but never what’s in the safe. It’s also where the money for your next home has to be.'); }
  snd.play('cash'); hooks.toast('Sold for $' + sum.toLocaleString('en-US')); hooks.changed(); save(); return sum;
}
const padShift = b => { // slide the painted sign sideways if a building is in the way
  if (b.ox === undefined) { let m = 1e9; for (const o of [0, 10, -10, 20, -20, 30, -30, 40, -40]) { let n = 0; for (let y = -22; y <= 38; y += 10) for (let x = -92; x <= 92; x += 8) if (bAt(b.x + o + x, b.y + y)) n++; if (n < m) { m = n; b.ox = o; } } } return b.ox; };
const rateCol = n => n >= 125 ? '#9fe08a' : n >= 100 ? '#e6efc8' : n >= 75 ? '#e8c14f' : '#ff9684', kindsBy = B => Object.keys(B.pays).sort((a, b) => B.pays[b] - B.pays[a]), whereIs = B => (B.area === 5 ? '' : 'in ') + AREANAME[B.area];
function sellRows(B, line, btn, head) { // the list you get when you talk to a buyer
  const chip = k => `<em class="pc" style="color:${rateCol(rate(B, k))}">${rate(B, k)}%</em>`, all = offers(B), n = piecesOf(), row = k => {
    const c = piecesOf(k), best = world.buyers.filter(q => q !== B && q.area <= openTier() && rate(q, k) > rate(B, k)).sort((a, b) => rate(b, k) - rate(a, k))[0];
    line(KINDS[k].name, c ? plural(c, 'piece') + '.' + (best && k !== 'cash' ? ' ' + best.name[0].toUpperCase() + best.name.slice(1) + ' ' + whereIs(best) + ' pays ' + rate(best, k) + '%.' : '') : 'None on you.', chip(k) + btn('sl:' + k, c ? usd(offers(B, k)) : 'Sell', !c)); };
  if (n) line('Sell everything', plural(n, 'piece') + ' from your bags' + (nearCars().length ? ' and the trunk' : '') + '.', btn('sl:all', usd(all)));
  head('What ' + B.name + ' pays'); for (const k of kindsBy(B)) row(k); if (piecesOf('cash')) row('cash');
  if (sellable().some(b => b.items.some(i => i.h))) line('From the jewelry store', 'This is for Gerald. Bring it to him.', '', { dim: 1 });
}
const favorite = k => k === 'cash' ? null : [...BUYERS].sort((a, b) => b.pays[k] - a.pays[k])[0];
function kindTip(i) { // the first time you pick up each kind, hear who wants it
  const k = kindOf(i), B = favorite(k); if (!B || st.tips['k' + k]) return; st.tips['k' + k] = 1; const open = B.area <= openTier(); hooks.tip(KINDS[k].name + '. ' + (B.name[0].toUpperCase() + B.name.slice(1)) + (B.area === 5 ? ' ' : ' in ') + AREANAME[B.area] + ' pays the most for it, ' + rate(B, k) + '%' + (open ? '.' : ', once you can get there.'));
}
const AREANAME = ['The Flats', 'Northside Yards', 'Southgate', 'the Lower East', 'Founders Hill or Eastbank', 'Downtown'];
function buyersTick() { // they stand next to their spot. Every device draws its own
  if (titleish()) return; for (const b of world.buyers) if (b.shirt) { const D = hyp(b.x - P.x, b.y - P.y), p = people.find(q => q.buyer === b.id); if (D < 900 && !p) mkP('pal', b.x, b.y - 13, { buyer: b.id, name: b.name[0].toUpperCase() + b.name.slice(1), hx: b.x, hy: b.y - 13, a: Math.PI / 2, shirt: b.shirt, hair: b.hair || '#1d1714', cap: b.cap, hood: b.hood, skin: b.skin }); else if (D > 1100 && p) people.splice(people.indexOf(p), 1); }
}
