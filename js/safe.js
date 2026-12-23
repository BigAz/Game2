// REDLINE - the safe at home. What's in it is yours even if you go down or get busted.
// It's one safe: it moves with you, and every home you own opens the same one.
'use strict';
const SAFEBAGS = [4, 6, 8, 12, 16, 24]; // how many bags fit, from the garage to the condo
const riches = () => st.cash + st.stash.cash, safeCap = () => SAFEBAGS[st.hm];
function payHome(n) { // things you pay for at home can use the cash in the safe too
  if (riches() < n) return false; const a = Math.min(st.cash, n); st.cash -= a; st.stash.cash -= n - a; return true;
}
function safeAct() {
  for (const b of near.buildings) if (b.box && b.home - 1 <= st.hm && hyp(P.x - b.box.x, P.y - b.box.y) < 27) return { k: 'shop', b: { shop: 'safe' }, x: b.box.x, y: b.box.y, label: st.bags.length ? 'Open your safe to stow ' + (st.bags.length > 1 ? 'those bags' : 'that bag') : 'Open your safe', hold: 0 };
  return null;
}
function safeRows(line, btn, head) { // the menu
  const s = st.stash, big = Math.max(st.cash, s.cash) >= 20000 ? [1000, 10000] : [100, 1000], cap = safeCap();
  const row = (k, n) => big.map(v => btn(k + ':' + v, usd(v), n < v)).join('') + btn(k + ':all', 'All', n <= 0);
  line('Put cash in', usd(st.cash) + ' on you.', row('vi', st.cash)); line('Take cash out', usd(s.cash) + ' in the safe.', row('vo', s.cash));
  head('Bags, ' + s.bags.length + ' of ' + cap);
  st.bags.forEach((b, i) => line('Bag on you, ' + usd(bagWorth(b)), bagText(b), btn('bi:' + i, 'Put in', s.bags.length >= cap), { bar: bagFill(b) / BAGMAX }));
  s.bags.forEach((b, i) => line('Bag in the safe, ' + usd(bagWorth(b)), bagText(b), btn('bo:' + i, 'Take', st.bags.length >= BAGS), { bar: bagFill(b) / BAGMAX }));
  if (!st.bags.length && !s.bags.length) line('No bags', 'Carry one in here and you can stow it.', '');
}
function safeClick(a, b) {
  const s = st.stash; if (a === 'vi' || a === 'vo') { const have = a === 'vi' ? st.cash : s.cash, n = b === 'all' ? have : Math.min(have, +b); if (!(n > 0)) return; st.cash += a === 'vi' ? -n : n; s.cash += a === 'vi' ? n : -n; snd.play('cash'); }
  else if (a === 'bi') { if (s.bags.length < safeCap()) s.bags.push(...st.bags.splice(+b, 1)); snd.play('thud'); }
  else if (a === 'bo') { if (st.bags.length < BAGS) { st.bags.push(...s.bags.splice(+b, 1)); if (handsFull() && isLong(G0())) P.gun = 'fists'; } snd.play('thud'); }
}
function drawSafe(b, dt) { // heavy steel box, and the door swings open while you're in it
  const q = b.box, mine = b.home - 1 <= st.hm, D = hyp(P.x - q.x, P.y - q.y), open = mode === 'shop' && shopK === 'safe' && D < 40; q.s = lerp(q.s || 0, open ? 1 : 0, 1 - Math.exp(-dt * 9)); const s = q.s;
  g.save(); g.translate(q.x, q.y); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(-7, -5.5, 17, 16); g.fillStyle = '#2f3639'; rr(g, -8.5, -8.5, 17, 17, 1.6); g.fill(); g.fillStyle = '#4c575c'; g.fillRect(-7.4, -7.6, 14.8, 5); g.fillStyle = 'rgba(255,250,235,.28)'; g.fillRect(-7.4, -7.6, 14.8, 1.1);
  g.fillStyle = '#0c0d0e'; g.fillRect(-6.6, -1.8, 13.2, 9); if (s > .05) { const n = Math.min(8, Math.ceil(Math.sqrt(st.stash.cash) / 22)), m = Math.min(3, st.stash.bags.length); for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#7fae74' : '#95c489'; g.fillRect(-6 + (i % 4) * 2, -1 + (i / 4 | 0) * 2.3, 1.8, 1.9); } g.fillStyle = '#6a7058'; for (let i = 0; i < m; i++) { rr(g, 2.4, -1.2 + i * 2.7, 4, 2.3, 1); g.fill(); } }
  g.save(); g.translate(-7, 7.4); g.rotate(s * 1.9); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(.6, -8.2 * (1 - s) - 1.4, 14, 9 * (1 - s) + 3.4); g.fillStyle = '#5b676d'; g.fillRect(0, -9.4 * (1 - s) - 1.2, 14, 9.4 * (1 - s) + 2.4); g.fillStyle = 'rgba(255,250,235,.22)'; g.fillRect(0, -9.4 * (1 - s) - 1.2, 14, .9);
  if (s < .5) { g.globalAlpha = 1 - s * 2; g.strokeStyle = '#d8dde0'; g.lineWidth = 1.1; g.beginPath(); g.arc(5.4, -4.4, 2.7, 0, TAU); g.stroke(); g.fillStyle = '#e0382a'; g.fillRect(5, -6.8, .8, 1.7); g.fillStyle = '#c9a25a'; g.fillRect(10.2, -6.6, 1.5, 4.6); } g.restore(); g.restore();
  if (mine && D < 130) { g.globalAlpha = clamp((130 - D) / 50, 0, 1); g.strokeStyle = `rgba(240,214,160,${.5 + Math.sin(blink * 3) * .2})`; g.lineWidth = 1.2; rr(g, q.x - 11, q.y - 11, 22, 22, 3); g.stroke(); g.globalAlpha *= clamp((D - 28) / 14, 0, 1); g.font = '700 9px "Saira Condensed",sans-serif'; g.textAlign = 'center'; g.lineWidth = 2.4; g.strokeStyle = 'rgba(10,9,12,.85)'; g.strokeText('SAFE', q.x, q.y + 20); g.fillStyle = '#f0d6a0'; g.fillText('SAFE', q.x, q.y + 20); g.globalAlpha = 1; }
}
