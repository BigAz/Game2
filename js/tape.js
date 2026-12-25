// REDLINE - your own station, 107.9. You pick songs off your computer or phone (pause, Options) and they play in the car.
// The songs never leave your device. They're kept in this browser, and nobody else gets them.
'use strict';
const TAPE = { S: STATIONS.find(s => s.own), l: [], db: null, busy: 0 }, tapeLen = t => (t / 60 | 0) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const tapeDb = () => TAPE.db || (TAPE.db = new Promise((ok, no) => { const q = indexedDB.open('redline-tape', 1); q.onupgradeneeded = () => q.result.createObjectStore('songs', { keyPath: 'id' }); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }));
const tapeDo = async (how, f) => { const d = await tapeDb(); return new Promise((ok, no) => { const t = d.transaction('songs', how), q = f(t.objectStore('songs')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); };
function tapeSet() { // tell the radio what's on the tape
  TAPE.l.sort((a, b) => a.o - b.o); TAPE.S.songs = TAPE.l.map(r => ['tape:' + r.id, r.n, r.t, r]); drawTuner(); drawTape();
}
const songSrc = s => s[3] ? s[3].u || (s[3].u = URL.createObjectURL(s[3].b)) : 'music/' + s[0];
function tapeName(f, i) { // recordings are often named after the time they were made. That's no name for a song
  const n = f.replace(/\.\w{1,5}$/, '').replace(/_+/g, ' ').replace(/\s+/g, ' ').trim(); return !n || /^[\d\s\-.:()]+$/.test(n) ? 'Song ' + i : n.slice(0, 40);
}
async function tapeLook(f) { // where the song really starts and ends, and how loud it is next to the other stations
  try {
    const C = window.OfflineAudioContext || window.webkitOfflineAudioContext, b = await new C(1, 8000, 8000).decodeAudioData(await f.arrayBuffer()), d = b.getChannelData(0), n = b.sampleRate / 10 | 0, L = [];
    for (let i = 0; i + n <= d.length; i += n) { let s = 0; for (let k = i; k < i + n; k++) s += d[k] * d[k]; L.push(Math.sqrt(s / n)); }
    const top = [...L].sort((x, y) => x - y)[L.length * .95 | 0] || 0; if (!top) return b.duration > 1 ? { t: b.duration, a: 0, g: 1 } : null; const on = L.map((v, i) => v > top * .02 ? i : -1).filter(i => i >= 0), a = Math.max(0, on[0] / 10 - .1), z = Math.min(b.duration, on[on.length - 1] / 10 + .7), loud = L.filter(v => v > top * .1);
    return { t: z - a, a, g: clamp(.135 / Math.sqrt(loud.reduce((q, v) => q + v * v, 0) / loud.length), .5, 1.6) };
  } catch (e) { }
  return new Promise(ok => { const u = URL.createObjectURL(f), e = new Audio(), end = r => { clearTimeout(w); URL.revokeObjectURL(u); ok(r); }, w = setTimeout(() => end(null), 8000); e.preload = 'metadata'; e.onloadedmetadata = () => end(e.duration > 1 && isFinite(e.duration) ? { t: e.duration, a: 0, g: 1 } : null); e.onerror = () => end(null); e.src = u; });
}
const tapeSay = s => { $('tsay').textContent = s; $('tsay').hidden = !s; };
async function tapeAdd(files) {
  if (TAPE.busy || !files.length) return; TAPE.busy = 1; $('tadd').disabled = true; const first = !TAPE.l.length; let n = 0, kept = true; const bad = [];
  for (let i = 0; i < files.length; i++) {
    const f = files[i]; tapeSay('Adding ' + (i + 1) + ' of ' + files.length + '…'); const q = await tapeLook(f); if (!q) { bad.push(f.name); continue; }
    const top = TAPE.l.reduce((m, r) => Math.max(m, r.o), 0), r = { id: Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), n: tapeName(f.name, TAPE.l.length + 1), o: top + 1, b: f, ...q };
    try { r.b = new Blob([await f.arrayBuffer()], { type: f.type || 'audio/mpeg' }); await tapeDo('readwrite', s => s.put(r)); } catch (e) { kept = false; } TAPE.l.push(r); n++; tapeSet();
  }
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { }
  TAPE.busy = 0; $('tadd').disabled = false; const pn = $('p-opt'); pn.scrollTop += ($('tape').getBoundingClientRect().top - pn.getBoundingClientRect().top) / (window.FIT ? FIT.k : 1); if (first && n && !NET.live) setStation(STATIONS.indexOf(TAPE.S));
  tapeSay([n ? (n === 1 ? 'Got it.' : 'Got all ' + n + '.') + ' Get in a car and tune to 107.9.' : '', n && !kept ? 'This browser wouldn’t save them, so they’ll be gone when you close the game.' : '', bad.length ? 'Couldn’t read ' + bad.join(', ') + '.' : ''].filter(Boolean).join(' '));
}
async function tapeCut(id) { const r = TAPE.l.find(q => q.id === id); if (!r) return; TAPE.l = TAPE.l.filter(q => q !== r); tapeSay(''); tapeSet(); try { await tapeDo('readwrite', s => s.delete(id)); } catch (e) { } if (r.u) setTimeout(() => URL.revokeObjectURL(r.u), 4000); }
function drawTape() {
  $('tlist').innerHTML = TAPE.l.map(r => `<li data-id="${r.id}"><input value="${esc(r.n)}" maxlength="40" aria-label="Song name" autocomplete="off" spellcheck="false"><span>${tapeLen(r.t)}</span><button aria-label="Remove ${esc(r.n)}">Remove</button></li>`).join(''); $('tnote').hidden = !TAPE.l.length;
}
$('tadd').onclick = () => $('tfile').click(); $('tfile').onchange = e => { const l = [...e.target.files]; e.target.value = ''; tapeAdd(l); };
$('tlist').onclick = e => { const b = e.target.closest('button'); if (b) { snd.play('click'); tapeCut(b.closest('li').dataset.id); } };
$('tlist').onchange = e => { const r = TAPE.l.find(q => q.id === e.target.closest('li').dataset.id); if (!r) return; r.n = e.target.value.trim() || r.n; const { u, ...k } = r; tapeDo('readwrite', s => s.put(k)).catch(() => { }); tapeSet(); };
for (const k of ['keydown', 'keyup']) $('tlist').addEventListener(k, e => { if (e.target.tagName !== 'INPUT') return; e.stopPropagation(); if (k === 'keydown' && (e.key === 'Enter' || e.key === 'Escape')) { e.preventDefault(); e.target.blur(); } }); // typing a name isn't playing the game
tapeDo('readonly', s => s.getAll()).then(l => { TAPE.l = l.filter(r => r.b && r.t > 1); tapeSet(); }).catch(() => { });
