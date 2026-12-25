// REDLINE - the car radio. X and Z change the station. Everybody in the same car hears the same song at the same moment.
// To add a song: put the mp3 in music/ and add a line to a station below: ['file.mp3', 'What it's called', how many seconds long].
// The first station is Late Lou. He only talks to you while you're tuned in to him.
'use strict';
const STATIONS = [
  { f: 88.1, n: 'Redeye', w: 'Late Lou, all night', talk: 1 },
  { f: 92.3, n: 'The Block', w: 'Hip hop', songs: [['block-1.mp3', 'Rap Deep Groove', 120.6], ['block-2.mp3', 'Hip Hop Thick Beat', 172.8], ['block-3.mp3', 'Rap Low Down', 195], ['block-4.mp3', 'Urban Soft Groove', 177.7]] },
  { f: 96.9, n: 'Night Drive', w: '80s synth', songs: [['drive-1.mp3', 'Soundtrack From the Starcourt Mall', 195], ['drive-2.mp3', '80s Incarnate', 144.4], ['drive-3.mp3', 'Electro Chill', 195], ['drive-4.mp3', 'Automatic', 155.6]] },
  { f: 101.7, n: 'Smoke', w: 'Late night jazz', songs: [['smoke-1.mp3', 'A Good Bass for Gambling', 155.9], ['smoke-2.mp3', 'Martini Sunset', 173.2], ['smoke-3.mp3', 'Fire Place', 170.3], ['smoke-4.mp3', 'Bass Meant Jazz', 195]] },
  { f: 106.5, n: 'Full Blast', w: 'Loud and fast', songs: [['blast-1.mp3', 'Patron Saint of Heists', 186.9], ['blast-2.mp3', 'Dark Rock', 193.4], ['blast-3.mp3', 'Metaltania', 190.5], ['blast-4.mp3', 'Rebel', 195]] },
  { f: 107.9, n: 'Mixtape', w: 'Add your own songs in Options', own: 1, songs: [] }, // tape.js fills this one with songs from your own computer
];
const TUNER = { i: 0, el: null, src: '', v: 0, show: 0, car: null, chk: 0, tell: 0, tip: 0, song: '' }; try { TUNER.i = clamp(+localStorage.getItem('redline-station') || 0, 0, STATIONS.length - 1); } catch (e) { }
const onTalk = () => !!STATIONS[TUNER.i].talk;
function songNow() { // every station is already playing, whether you're listening or not
  const S = STATIONS[TUNER.i]; if (S.talk || !S.songs.length) return null; const all = S.songs.reduce((n, s) => n + s[2], 0); let at = (Date.now() / 1000 + S.f * 77) % all; for (const s of S.songs) { if (at < s[2]) return { s, at }; at -= s[2]; } return { s: S.songs[0], at: 0 };
}
const tuneBy = d => { let i = TUNER.i; do i = (i + d + STATIONS.length) % STATIONS.length; while (STATIONS[i].own && !STATIONS[i].songs.length); setStation(i); }; // skips your own station until there's something on it
function setStation(i, told) {
  i = (i + STATIONS.length) % STATIONS.length; const was = onTalk(); if (i === TUNER.i && told) return; if (told && STATIONS[i].own && !STATIONS[i].songs.length) { if (TUNER.back === undefined) TUNER.back = TUNER.i; } else TUNER.back = undefined; TUNER.i = i; if (TUNER.back === undefined) try { localStorage.setItem('redline-station', i); } catch (e) { } if (was && !onTalk() && radioOn > 0) { radioOff(); snd.hush(); snd.talk = 0; }
  snd.play('static'); TUNER.show = 3.4; TUNER.v = 0; drawTuner(); if (!told && NET.live && ME.car) NET.all('rs', i, ME.car.nid);
}
function radioTick(dt, on) {
  const c = on ? ME.car : null; if (c !== TUNER.car && TUNER.back !== undefined) { TUNER.i = TUNER.back; TUNER.back = undefined; } /* your friend had their own songs on. Back to what you had */ const S = STATIONS[TUNER.i]; if (c !== TUNER.car) { TUNER.car = c; if (c) TUNER.show = Math.max(TUNER.show, 2.6); drawTuner(); }
  if (c && st.played > 60 && !st.tips.tuner && quietNow() && !live() && !hunted()) { st.tips.tuner = 1; hooks.tip('Your car has a radio. X and Z change the station. Late Lou’s on 88.1.'); }
  if (NET.live && c && !ME.pass && (TUNER.tell -= dt) <= 0) { TUNER.tell = 2; for (const q of MATES) if (q.car === c) NET.to(q, 'rs', TUNER.i, c.nid); } // whoever just got in
  const play = c && !S.talk && S.songs.length > 0 && !TL.hissing && !deepAt(ME) && !snd.scoring && !document.hidden, sq = play ? songNow() : null, want = play ? snd.vol * .62 * (sq.s[3] ? sq.s[3].g : 1) * (snd.talk ? .3 : 1) * (mode === 'play' ? 1 : .35) : 0; TUNER.v += (want - TUNER.v) * Math.min(1, dt * (want < TUNER.v ? 7 : 3)); const el = TUNER.el;
  if (play) {
    const q = sq, from = q.at + (q.s[3] ? q.s[3].a : 0), e = el || (TUNER.el = Object.assign(tcBox(2) || new Audio(), { preload: 'auto' })); if (TUNER.src !== q.s[0]) { TUNER.src = q.s[0]; e.src = songSrc(q.s); e.currentTime = 0; TUNER.chk = 0; if (TUNER.song && TUNER.show <= 0) TUNER.show = 3; TUNER.song = q.s[1]; drawTuner(); } if (e.paused) { const p = e.play(); if (p) p.catch(() => { }); }
    if ((TUNER.chk -= dt) <= 0 && e.readyState > 0) { TUNER.chk = 2.5; if (Math.abs(e.currentTime - from) > 1.1 && q.at < q.s[2] - 1) e.currentTime = from; } e.volume = clamp(TUNER.v, 0, 1);
  } else if (el && !el.paused) { el.volume = clamp(TUNER.v, 0, 1); if (TUNER.v < .012) el.pause(); }
  if (TUNER.show > 0) TUNER.show -= dt; $('tuner').classList.toggle('on', !!c && TUNER.show > 0 && !S.off && mode === 'play');
}
document.addEventListener('visibilitychange', () => { if (document.hidden && TUNER.el) TUNER.el.pause(); });
function drawTuner() { // the dial on the dash
  const S = STATIONS[TUNER.i], X = f => 14 + (f - 87) / 21 * 292, q = songNow(); let h = ''; for (let f = 88; f <= 108; f += 2) h += `<path d="M${X(f).toFixed(1)} 13v${f % 4 ? 6 : 10}"/>`; let n = ''; for (let f = 88; f <= 108; f += 4) n += `<text x="${X(f).toFixed(1)}" y="35">${f}</text>`;
  $('tuner').innerHTML = `<svg viewBox="0 0 320 42" aria-hidden="true"><g stroke="#b9ad92" stroke-width="1.6">${h}</g><g fill="#b9ad92" font-family="Saira Condensed,sans-serif" font-weight="600" font-size="12" text-anchor="middle">${n}</g>${STATIONS.map((s, i) => s.own && !s.songs.length && i !== TUNER.i ? '' : `<circle cx="${X(s.f).toFixed(1)}" cy="8" r="3" fill="${i === TUNER.i ? '#ff5a44' : '#7d745f'}"/>`).join('')}<path d="M${X(S.f).toFixed(1)} 4V40" stroke="#ff3b2a" stroke-width="2.6"/></svg><b>${S.n}<i>${S.f.toFixed(1)}</i></b><span>${q ? esc(q.s[1]) : S.own && ME && ME.pass ? 'Your friend’s own songs' : S.w}</span>`;
}
