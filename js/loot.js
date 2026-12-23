// REDLINE - what you steal, and who wants it. Every item has a kind, and every buyer pays differently for each.
'use strict';
const KINDOF = {}; for (const [k, l] of Object.entries({
  jewel: ['watch', 'gold ring', 'necklace', 'bracelet', 'gold bar', 'jewelry', 'diamond tray', 'loose diamonds', 'pearls', 'gold chain', 'wallet'], tech: ['laptop', 'TV', 'boxed phone', 'tablet', 'game console', 'camera', 'headphones', 'server drive'],
  art: ['artwork', 'old coin', 'silver clock', 'vase', 'statue', 'crown'], hot: ['sealed package', 'taped-up box', 'smuggled cigars', 'bootleg bottles', 'forged papers', 'sealed box'], cash: ['stack of bills', 'bearer bonds', 'safe bundle'] })) for (const n of l) KINDOF[n] = k;
const kindOf = i => i.k || KINDOF[i.n] || 'jewel';
const ANYLOOT = { C: ['watch', 'gold ring', 'necklace', 'bracelet'], R: ['stack of bills'], S: ['stack of bills', 'gold bar', 'watch'], j: ['necklace', 'gold ring', 'watch'], m: ['boxed phone', 'game console', 'taped-up box'], X: ['stack of bills', 'gold bar'], atm: ['stack of bills'], stash: ['sealed package', 'taped-up box', 'smuggled cigars', 'forged papers'] };
const PLACELOOT = { // some places have their own taste
  trailer: { j: ['gold chain', 'sealed package', 'watch'] }, house: { S: ['stack of bills', 'gold ring', 'old coin'] }, motel: { j: ['sealed package', 'watch', 'forged papers'], S: ['stack of bills', 'sealed package'] },
  warehouse: { m: ['game console', 'sealed package', 'smuggled cigars', 'tablet'], S: ['stack of bills', 'forged papers'] }, street: { m: ['game console', 'sealed package', 'smuggled cigars'] }, liquor: { m: ['smuggled cigars', 'bootleg bottles'], X: ['sealed package', 'stack of bills'] }, club: { m: ['bootleg bottles', 'sealed package'], S: ['stack of bills', 'sealed package'] },
  mansion: { S: ['gold bar', 'silver clock', 'necklace'], C: ['old coin', 'watch', 'statue'], j: ['pearls', 'bracelet'] }, villa: { S: ['gold bar', 'watch', 'stack of bills'], C: ['old coin', 'vase'], j: ['pearls', 'bracelet', 'watch'] }, office: { S: ['bearer bonds', 'stack of bills'], m: ['server drive', 'tablet'] },
  store: { C: ['watch', 'camera', 'headphones', 'bracelet'], m: ['game console', 'boxed phone', 'tablet'], S: ['stack of bills'] }, shop: { m: ['boxed phone', 'headphones', 'taped-up box'] }, mart: { m: ['boxed phone', 'smuggled cigars'], X: ['stack of bills'] }, hardware: { m: ['camera', 'taped-up box'] },
  hideout: { m: ['sealed package', 'smuggled cigars', 'taped-up box', 'forged papers', 'bootleg bottles'], X: ['stack of bills', 'gold bar'], S: ['stack of bills', 'gold ring', 'watch'] },
  museum: { X: ['crown', 'statue'] }, bank: { X: ['gold bar'], S: ['stack of bills', 'bearer bonds'] }, jewelry: { C: ['gold ring', 'necklace', 'watch', 'loose diamonds'], X: ['diamond tray'], S: ['loose diamonds', 'gold bar'], m: ['watch', 'bracelet'] },
};
const pieceFor = (o, b) => pick((PLACELOOT[b.plan] || {})[o.t] || ANYLOOT[o.t]);

/* ---------- buyers ---------- */
const buyerAt = () => world.buyers.find(b => hyp(P.x - b.x, P.y - b.y) < 70);
const takes = (B, i) => i.h ? 0 : B.pays[kindOf(i)] || 0; // things from Gerald's job only go through Gerald
const offer = (B, b) => b.items.reduce((s, i) => s + i.v * takes(B, i), 0);
function sellAct(B) {
  const l = sellable(), sum = Math.round(l.reduce((s, b) => s + offer(B, b), 0)), job = l.some(b => b.items.some(i => i.h));
  if (!sum) return { k: 'fence', x: P.x, y: P.y, label: job ? 'That’s from the job. Bring it to Gerald' : l.length ? B.no : B.no, hold: 0 };
  return { k: 'fence', B, x: P.x, y: P.y, label: hunted() ? 'Lose the cops first' : 'Sell to ' + B.name + ' for $' + sum.toLocaleString('en-US'), hold: hunted() ? 0 : .8 };
}
const strip = (l, ok) => { for (let i = l.length; i--;) { const left = l[i].items.filter(q => !ok(q)); if (left.length === l[i].items.length) continue; if (left.length) l[i] = { items: left, id: Math.floor(R() * 2 ** 48).toString(36) }; else l.splice(i, 1); } }; // take matching things out of the bags, keep the rest
function sellBags(B) {
  if (!B) return; const l = sellable(), sum = Math.round(l.reduce((s, b) => s + offer(B, b), 0)), had = l.reduce((n, b) => n + b.items.length, 0); if (!sum) return; const ok = i => takes(B, i) > 0; strip(st.bags, ok); for (const c of nearCars()) { strip(trunkOf(c), ok); NET.trunk(c); }
  const kept = sellable().reduce((n, b) => n + b.items.length, 0); st.cash += sum; if (!st.tips.safe && st.cash >= 250) { st.tips.safe = 1; if (!st.stash.cash) hooks.tip('There’s a safe at your place. Go down and you lose half the cash you’re carrying, but never what’s in the safe.'); }
  snd.play('cash'); hooks.toast('Sold for $' + sum.toLocaleString('en-US') + (kept && kept < had ? '. Kept what ' + B.name + ' doesn’t want' : '')); hooks.changed(); save();
}
const favorite = k => BUYERS.filter(b => b.pays[k] > 1.01).sort((a, b) => b.pays[k] - a.pays[k])[0];
function kindTip(i) { // the first time you pick up each kind, hear who wants it
  const k = kindOf(i), B = favorite(k); if (!B || st.tips['k' + k]) return; st.tips['k' + k] = 1; const open = B.area <= openTier(); hooks.tip(KINDS[k].name + '. ' + (B.name[0].toUpperCase() + B.name.slice(1)) + (B.area === 5 ? ' ' : ' in ') + AREANAME[B.area] + ' pays the most for it' + (open ? '.' : ', once you can get there.'));
}
const AREANAME = ['The Flats', 'Northside Yards', 'Southgate', 'the Lower East', 'Founders Hill or Eastbank', 'Downtown'];
function buyersTick() { // they stand next to their spot. Every device draws its own
  if (titleish()) return; for (const b of world.buyers) if (b.shirt) { const D = hyp(b.x - P.x, b.y - P.y), p = people.find(q => q.buyer === b.id); if (D < 900 && !p) mkP('pal', b.x, b.y - 13, { buyer: b.id, name: b.name[0].toUpperCase() + b.name.slice(1), hx: b.x, hy: b.y - 13, a: Math.PI / 2, shirt: b.shirt, hair: b.hair || '#1d1714', cap: b.cap, hood: b.hood, skin: b.skin }); else if (D > 1100 && p) people.splice(people.indexOf(p), 1); }
}
