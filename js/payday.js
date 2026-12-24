// REDLINE - getting paid. The front page, the count, what you did right, and the thing you can't buy anywhere.
'use strict';
const PAR = { laundry: 540, jewel: 720, convoy: 720, train: 720, museum: 900, printer: 780, casino: 960, movie: 840, yacht: 780, evidence: 840, airport: 1080, bank: 1200 }; // seconds, for the quick bonus
function bonuses() { // what Gerald throws in on top
  const r = jobRun(), o = [], l = jobNow().setups, p = (st.job && st.job.p) || {}; if (!r.alarm && !!jobNow().place) o.push(['Nobody heard a thing', 10]); if (H.t < PAR[jobId()]) o.push(['In and out fast', 5]); if (l.every(z => p[z.id])) o.push(['Did every setup', 5]); if (H.low >= MAXHP * .66) o.push(['Barely a scratch', 5]); return o;
}
function payDay() {
  const won = live(), ok = i => !!i.h, near0 = mateHot(), take = takeHere() + (won ? near0 : 0); if (!take) return;
  strip(st.bags, ok); for (const c of nearCars()) { strip(trunkOf(c), ok); NET.trunk(c); } if (won) for (const q of nearMates()) NET.to(q, 'su', 'strip'); if (!won) { st.stash.cash += take; snd.play('cash'); hooks.toast(usd(take) + ' more. Gerald put it in your safe.'); save(); hooks.changed(); return; }
  const got = gotList(), all = gotAll(), id = jobId(), J = jobNow(), b = bonuses(), up = b.map(([n, k]) => [n, Math.round(take * k / 100)]), gross = take + up.reduce((n, q) => n + q[1], 0), pct = J.solo ? 0 : st.crew.reduce((n, c) => n + crewOf(c).cut, 0), cut = Math.round(gross * pct / 100), share = take / J.pay, stars = share > .8 && b.length ? 3 : share > .5 ? 2 : 1, first = !didOf(id).p && share > .3;
  const d = { id, take, up, cut, pct, net: gross - cut, stars, first, low: !first && !didOf(id).p, best: didOf(id).s || 0, loud: +!!jobRun().alarm, t: Math.round(H.t), got: got.length > 1 ? got.map(([n, v, c]) => [n, Math.round(v), c]) : null, lost: Math.max(0, Math.round(all - take)) }; st.stash.cash += d.net; if (first) winPrize(id); endJob(1, stars, first); save(); NET.all('su', 'pay', d); payScene(d);
}
function winPrize(id) { // it's in the save, so it shows up wherever it belongs
  if (id === 'laundry') st.cars.push({ t: 'washvan', c: '#dfe7ea' }); else if (id === 'convoy') st.cars.push({ t: 'armor', c: '#6c747a' }); else if (id === 'bank') st.cars.push({ t: 'gold1', c: '#d9a93a' }); else if (id === 'jewel') { const q = gunOf('gold'); st.mags.gold = q.mag; st.ammo.gold = (st.ammo.gold || 0) + q.ammo; gainGun('gold'); } else if (id === 'museum') st.tools.crown = 1; else if (PRIZECAR[id]) st.cars.push({ t: PRIZECAR[id][0], c: PRIZECAR[id][1] }); else st.tools['pz-' + id] = 1;
}
const PRIZECAR = { train: ['iron', '#23272b'], casino: ['limo', '#8a1420'], movie: ['stunt', '#e07a1f'], airport: ['jet', '#dfe5ea'] }, hasPrize = id => !!st.tools['pz-' + id];
function prizeArt(id) {
  if (PRIZECAR[id]) return `<img src="${carPic(PRIZECAR[id][0], PRIZECAR[id][1], 12)}" alt="">`; if (SCOREART[id] && !['laundry', 'jewel', 'convoy', 'museum', 'bank'].includes(id)) return scoreArt(id);
  if (id === 'laundry') return `<img src="${carPic('washvan', '#dfe7ea', 12)}" alt="">`; if (id === 'convoy') return `<img src="${carPic('armor', '#6c747a', 12)}" alt="">`; if (id === 'bank') return `<img src="${carPic('gold1', '#d9a93a', 12)}" alt="">`; if (id === 'jewel') return LOOK.gun('gold', []);
  const c = mk(300, 260), x = c.getContext('2d'); x.translate(150, 140); x.scale(10, 10); crownArt(x); return `<img src="${c.toDataURL()}" alt="">`;
}
let pay = null;
function payScene(d) {
  const J = JOBS[d.id], el = $('payday'); talkReset(); snd.score(0); if (mode === 'shop' || mode === 'pause') setMode('play'); pay = { d, t: 0, i: 0, n: 0 }; const pic = H.pic ? `<img class="shot" style="--l:${(H.lum || 1.3).toFixed(2)}" src="${H.pic.toDataURL('image/jpeg', .85)}" alt="">` : '';
  if (d.first && d.id === 'jewel' && guest()) gainGun('gold');
  const row = (n, v, c = '') => `<li class="${c}"><span>${n}</span><b>${v}</b></li>`;
  el.innerHTML = `<article class="paper"><header><b>The Inner City Post</b><span>Morning edition</span><span>50 cents</span></header><h2>${J.head}</h2><h3>${d.loud ? J.sub : J.sub2 || J.sub}${nickName() ? '. Police are blaming ' + nickName() + '.' : ''}</h3>${pic}<div class="cols"><i></i><i></i><i></i></div></article>
    <section class="count${d.got ? ' team' : ''}"><h2>${esc(J.title)}</h2>${d.got ? `<ul class="who">${d.got.map(([n, v, c]) => `<li><span style="color:${c}">${esc(n)}</span><b>${usd(v)}</b></li>`).join('')}</ul>` : ''}<ul>${d.got ? row('Everyone together', usd(d.take + d.lost)) + (d.lost > 1 ? row('Lost on the way', '−' + usd(d.lost), 'dn') : '') : row('The take', usd(d.take))}${d.up.map(([n, v]) => row(n, '+' + usd(v), 'up')).join('')}${d.cut ? row('Your crew’s ' + d.pct + '%', '−' + usd(d.cut), 'dn') : d.got ? '' : row('Crew', 'Just you')}</ul><p class="net"><span>In your safe</span><b id="paynet">$0</b></p><div class="rank" aria-label="${d.stars} of 3 stars">${[1, 2, 3].map(i => `<svg viewBox="0 0 24 24" class="${i <= d.stars ? 'on' : ''}" style="--d:${.25 * i}s"><path d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.2L12 18l-6.3 3.5L7 14.3 1.8 9.3l7.1-.9z"/></svg>`).join('')}</div>
    ${d.first ? `<div class="prize"><div class="pza">${prizeArt(d.id)}</div><div><h3>${J.prize.name}</h3><p>${J.prize.text}</p><small>${{ laundry: 'It’s in your garage.', convoy: 'It’s in your garage.', bank: 'It’s in your garage.', jewel: 'It’s on your gun rack or in your hand.', museum: 'You’re wearing it. Take it off at home, on the gun rack page.', train: 'It’s in your garage.', casino: 'It’s in your garage.', movie: 'It’s in your garage.', airport: 'It’s in your garage.', printer: 'It’s already running in your basement.', yacht: 'It’s in your wallet. Buyers know it when they see it.', evidence: 'It’s on your belt.' }[d.id]}</small></div></div>` : ''}<blockquote>${LOOK.face('gerald')}<p>${J.done}</p></blockquote>${d.low ? `<p class="nope">That’s not enough for ${esc(J.prize.name.toLowerCase().startsWith('old') ? J.prize.name : J.prize.name.toLowerCase())}. Bring back more next time.</p>` : ''}<button class="go" id="payok">Keep going</button></section>`;
  setMode('payday', 'payday'); snd.play('win'); snd.say && VOICE[J.done] && snd.say(J.done); $('payok').onclick = payOver;
}
function payTick(dt) { // the count rolls up
  if (!pay || mode !== 'payday') return; pay.t += dt; const k = clamp((pay.t - .9) / 1.9, 0, 1), v = pay.d.net * (1 - (1 - k) ** 3); if (Math.round(v) !== pay.n) { pay.n = Math.round(v); $('paynet').textContent = usd(v); if ((pay.i = pay.i + dt) > .07) { pay.i = 0; snd.play('grab'); } } if (k >= 1 && !pay.done) { pay.done = 1; snd.play('cash'); $('payday').classList.add('done'); }
}
function payOver() {
  if (!pay || pay.t < .8) return; const d = pay.d; pay = null; $('payday').classList.remove('done'); snd.hush(); setMode('play'); hooks.changed(); const h = nextHome(); if (h && st.stash.cash >= h.price) hooks.tip('There’s enough in the safe for the ' + h.name + '. Go home and buy it.'); const nx = Object.entries(JOBS).find(([, q]) => q.hm === st.hm + 1); if (d.first && nx) hooks.tip('Gerald’s next one is ' + nx[1].name + '. He’ll talk about it once you’ve moved up.'); gotDigit(d.id);
}
