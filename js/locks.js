// REDLINE - lock picks. The big safe is a little game: lift each pin until its split lines up with the line, then click.
// Locked doors are simpler: hold E and they open without a sound.
'use strict';
const PICKTIME = 1.7; // seconds to pick a door
function altDo(a) { if (a.k === 'door') pickDoor(a.o); else if (useIt('cutter')) { a.b.cq = 1; snd.play('up'); hooks.toast('You can open every case in here without a sound now.'); } }
function pickDoor(d) { if (!useIt('picks')) return; d.lock = 0; d.sm = 0; snd.play('open'); hooks.toast('It’s open'); NET.ev('do', d.id, 0, 0); doorIn(d); }
function pickSafe(o, b) {
  if (o.open) return; if (!live(b)) { hooks.toast(st.hm >= 1 ? 'You need a plan for this one. Talk to Gerald.' : 'Not a chance. Not yet.'); return; } if (!perk('picks')) { hooks.toast('You need lock picks. The black market sells them.'); return; }
  mini = { k: 'pick', o, b, pin: 0, n: 5, y: 0, ty: 0, h: 0, t: 0, f: 0, my: mouse.y, w: st.tools.gloves ? .085 : .06, goal: Array.from({ length: 5 }, () => .32 + R() * .5) }; mouse.hit = mouse.down = false; keys.eUsed = 1; hooks.toast('');
}
function pickTick(dt, m) { // the mouse (or W and S) lifts the pin. Your hand shakes a bit more with every pin
  if (P.dead || hyp(m.o.x - P.x, m.o.y - P.y) > 46 || keys.escape || m.o.open) { mini = null; return; }
  if (Math.abs(mouse.y - m.my) > 1) { m.my = mouse.y; m.ty = (view.h * .64 - mouse.y) / (view.h * .44); } // the pin follows the mouse up the screen
  m.ty = clamp(m.ty + ((keys.w ? 1 : 0) - (keys.s ? 1 : 0)) * dt * .5, 0, 1); m.t += dt; m.f = Math.max(0, m.f - dt * 2.5);
  m.y = lerp(m.y, m.ty, Math.min(1, dt * 14)); m.h = clamp(m.y + (Math.sin(m.t * 6.3) * .6 + Math.sin(m.t * 10.7) * .4) * (.016 + m.pin * .006), 0, 1);
  const hit = Math.abs(m.h - m.goal[m.pin]) < m.w; if (hit && !m.ok) snd.play('click'); m.ok = hit;
  if (!(m.tap || (keys.e && !keys.eUsed))) return; m.tap = 0; mouse.down = false; keys.eUsed = 1; m.f = 1; m.good = hit ? 1 : 0; m.ty = m.y = 0; m.ok = false;
  if (hit) { snd.play('up'); if (++m.pin >= m.n) { mini = null; m.o.open = 1; NET.obj(m.o); setRun({ so: 1 }); snd.play('door', m.o.x, m.o.y); hooks.both('The safe’s open.'); } }
  else { snd.play('thud'); if (m.pin > 0) m.pin--; m.goal[m.pin] = .32 + R() * .5; noise(P.x, P.y, 120); }
}
function drawPick(F) {
  const m = mini, w = 344, h = 246, X = view.w / 2 - w / 2, Y = Math.min(view.h - h - 12, view.h / 2 + 48), yS = Y + 112, x0 = X + 58, gap = 56, lift = 60, rest = 70;
  g.fillStyle = 'rgba(14,13,16,.94)'; g.beginPath(); g.roundRect(X, Y, w, h, 10); g.fill(); g.fillStyle = '#8a6b34'; g.beginPath(); g.roundRect(X + 22, Y + 18, w - 44, 172, 8); g.fill(); g.fillStyle = '#a8844a'; g.fillRect(X + 22, yS, w - 44, 60); g.fillStyle = '#4b3a1d'; g.fillRect(X + 22, yS + 60, w - 44, 26);
  for (let i = 0; i < m.n; i++) {
    const cx = x0 + i * gap, on = i === m.pin, set = i < m.pin, L = rest - m.goal[i] * lift, up = on ? m.h * lift : 0, split = set ? yS : yS + rest - L - up, base = set ? yS + rest : yS + rest - up; // split is where the two halves of the pin meet
    g.fillStyle = '#2b2212'; g.fillRect(cx - 12, Y + 26, 24, yS + rest - Y - 26); g.strokeStyle = '#7d7768'; g.lineWidth = 1.6; g.beginPath(); const t0 = Y + 28, t1 = split - 26; for (let k = 0; k <= 10; k++) g.lineTo(cx + (k % 2 ? 7 : -7), lerp(t0, t1, k / 10)); g.stroke();
    g.fillStyle = set ? '#7fae74' : '#b9c0c4'; g.fillRect(cx - 9, split - 26, 18, 25); g.fillStyle = set ? '#9fe08a' : on && m.ok ? '#dff5c8' : '#f0cf72'; const b0 = set ? yS + rest - L : split; g.fillRect(cx - 9, b0 + 1, 18, L - 7); g.beginPath(); g.moveTo(cx - 9, b0 + L - 6); g.lineTo(cx + 9, b0 + L - 6); g.lineTo(cx, b0 + L + 1); g.fill();
    if (on) { g.strokeStyle = '#dfe3e5'; g.lineWidth = 3.4; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(X - 12, yS + 80); g.lineTo(cx - 16, yS + 78); g.lineTo(cx, base + 4); g.stroke(); }
  }
  g.setLineDash([7, 5]); g.lineWidth = 2; g.strokeStyle = m.f > 0 ? m.good ? '#9fe08a' : '#ff5a44' : m.ok ? '#9fe08a' : '#ff8a78'; g.beginPath(); g.moveTo(X + 22, yS); g.lineTo(X + w - 22, yS); g.stroke(); g.setLineDash([]);
  g.textAlign = 'center'; const slip = m.f > 0 && !m.good; g.font = F(19); g.fillStyle = slip ? '#ff8a78' : '#f3ead4'; g.fillText(slip ? 'It slipped. Quiet.' : 'Line the split up with the line, then click', view.w / 2, Y + 218); g.font = F(15); g.fillStyle = '#b9b09b'; g.fillText('Move the mouse up and down, or use W and S. Esc stops.', view.w / 2, Y + 236);
}
