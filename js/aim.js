// REDLINE - aiming. Hold right click, C, or tap the button on a phone. The camera slides out ahead of you, and you lose sight of everything beside you.
'use strict';
const AIM = { k: 0, on: 0, a: 0, c: null, tex: null }; // k: how far into it you are, 0 to 1. a: which way the tunnel points
const HALF = .4; // how wide it is, to each side
const canAim = () => mode === 'play' && !ME.car && !ME.dead && !mini && !WATCH && !(ME.cuff > .06) && !(ME.stun > 0), aimK = () => P === ME ? AIM.k * AIM.k * (3 - 2 * AIM.k) : 0;
function aimHold(dt) {
  const ok = canAim(); if (TC.aim && (ME.car || ME.dead)) TC.aim = 0; const on = ok && !!(mouse.aim || keys.c || TC.on && TC.aim); if (on && !AIM.on && AIM.k < .1) AIM.a = ME.ma || ME.a;
  AIM.on = ME.aim = on ? 1 : 0; AIM.k = ok ? clamp(AIM.k + (on ? dt / .24 : -dt / .18), 0, 1) : Math.max(0, AIM.k - dt / .12); AIM.a += angd(AIM.a, ME.ma || 0) * (1 - Math.exp(-dt * 16)); if (TC.on && TC.el['tb-aim']) TC.el['tb-aim'].classList.toggle('lit', !!AIM.on);
  if (ok && !st.tips.aim && st.played > 90 && ME.gun !== 'fists' && !G0().melee && quietNow() && !hunted()) { st.tips.aim = 1; hooks.tip(TC.on ? 'Tap the crosshair button to aim. You see farther ahead, but nothing to the sides.' : 'Hold right click or C to aim. You see farther ahead, but nothing to the sides.'); }
}
function camLead(z) { // how far the camera sits from you, on foot
  const X = (mouse.x - view.w / 2) / z, Y = (mouse.y - view.h / 2) / z, e = aimK(); if (!e) return [X * .22, Y * .22]; let x, y; const g = G0();
  if (TC.on) { /* less to the left, so your thumb buttons don't cover you */ x = Math.cos(P.ma) * view.w * (Math.cos(P.ma) < 0 ? .15 : .27) / z; y = Math.sin(P.ma) * view.h * .27 / z; } else { const far = g.melee ? .7 : (g.far || 1) > 1.1 ? 1.15 : isLong(g) ? .95 : .82, f = Math.min(1, (view.w / 2 - 70) / z / Math.max(1, Math.abs(X * far)), (view.h / 2 - 70) / z / Math.max(1, Math.abs(Y * far))); x = X * far * f; y = Y * far * f; } // you never leave the screen
  return [lerp(X * .22, x, e), lerp(Y * .22, y, e)];
}
const inTunnel = p => { if (P !== ME || AIM.k < .35 || p.kind === 'pal') return true; const dx = p.x - ME.x, dy = p.y - ME.y; return dx * dx + dy * dy < 3400 || Math.abs(angd(AIM.a, Math.atan2(dy, dx))) < HALF + .05; };
function tunnelTex() { // a cone with soft sides
  const N = 200, c = mk(N, N), x = c.getContext('2d'), d = x.createImageData(N, N), t = Math.tan(HALF); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = (i + .5) / N, v = Math.abs((j + .5) / N - .5), a = clamp((1.16 - v / (u * t + .012)) / .5, 0, 1); d.data[(j * N + i) * 4 + 3] = a * a * (3 - 2 * a) * 255; } x.putImageData(d, 0, 0); return c;
}
function drawTunnel() { // everything outside the cone goes dark
  const e = aimK(); if (e < .01 || P !== ME) return; const w = Math.ceil(view.w / 4), h = Math.ceil(view.h / 4); if (!AIM.c) { AIM.c = mk(w, h); AIM.tex = tunnelTex(); AIM.dot = glow(0, 0, 0, .7); } if (AIM.c.width !== w || AIM.c.height !== h) { AIM.c.width = w; AIM.c.height = h; }
  const x = AIM.c.getContext('2d'), z = cam.z, X = (ME.x - cam.x) * z + view.w / 2, Y = (ME.y - cam.y) * z + view.h / 2, L = (view.w + view.h) * 1.05, W = L * lerp(2.6, 1, e), r = 52 * z;
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'copy'; x.fillStyle = `rgba(4,4,7,${.93 * e})`; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'destination-out'; x.setTransform(.25, 0, 0, .25, X / 4, Y / 4); x.drawImage(AIM.dot, -r, -r, r * 2, r * 2); x.rotate(AIM.a); x.drawImage(AIM.tex, -10 * z, -W / 2, L, W);
  g.globalAlpha = 1; g.imageSmoothingEnabled = true; g.drawImage(AIM.c, 0, 0, view.w, view.h);
}
