// Sonidos generados en el propio navegador (sin archivos de terceros).
let ctx = null; let master = null; let volumen = 0.7;

export function iniciarAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC(); master = ctx.createGain(); master.gain.value = volumen; master.connect(ctx.destination);
}
export function setVolumen(v) { volumen = v; if (master) master.gain.value = v; }

function ruido(dur) {
  const b = ctx.createBuffer(1, Math.max(1, ctx.sampleRate * dur), ctx.sampleRate);
  const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(); s.buffer = b; return s;
}
function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }

function tono(tipo, f0, f1, dur, vol = 0.3) {
  if (!ctx || volumen <= 0) return;
  const t = ctx.currentTime; const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  env(g, t, 0.005, vol, dur); o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function golpe(dur, filtro, vol = 0.4) {
  if (!ctx || volumen <= 0) return;
  const t = ctx.currentTime; const s = ruido(dur); const f = ctx.createBiquadFilter(); const g = ctx.createGain();
  f.type = 'lowpass'; f.frequency.setValueAtTime(filtro, t); f.frequency.exponentialRampToValueAtTime(80, t + dur);
  env(g, t, 0.003, vol, dur); s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + dur + 0.05);
}

export const sfx = {
  disparo(tipo) {
    if (tipo === 'escopeta') { golpe(0.25, 2500, 0.5); tono('square', 220, 60, 0.12, 0.15); }
    else if (tipo === 'franco') { golpe(0.35, 4000, 0.45); tono('sawtooth', 900, 80, 0.3, 0.2); }
    else if (tipo === 'explosiva') { tono('triangle', 300, 900, 0.18, 0.25); }
    else if (tipo === 'rayo') { tono('sine', 1400, 1300, 0.06, 0.05); }
    else if (tipo === 'cadena' || tipo === 'pulso') { tono('sawtooth', 1800, 300, 0.15, 0.18); golpe(0.08, 6000, 0.2); }
    else { tono('square', 1200, 180, 0.09, 0.18); golpe(0.06, 5000, 0.2); }
  },
  impacto() { tono('triangle', 700, 1400, 0.05, 0.12); },
  escudo() { tono('sine', 2000, 2600, 0.07, 0.1); },
  baja() { tono('sawtooth', 600, 60, 0.35, 0.25); golpe(0.3, 1800, 0.35); },
  explosion() { golpe(0.7, 1200, 0.7); tono('sine', 120, 35, 0.6, 0.4); },
  recarga() { tono('square', 300, 500, 0.05, 0.1); setTimeout(() => tono('square', 500, 800, 0.05, 0.1), 140); },
  vacio() { tono('square', 120, 100, 0.05, 0.1); },
  carga() { tono('sine', 300, 900, 0.5, 0.06); },
  dano() { tono('sawtooth', 160, 70, 0.25, 0.3); golpe(0.15, 900, 0.3); },
  cegadora() { tono('sine', 3000, 6000, 0.4, 0.15); golpe(0.5, 8000, 0.3); },
  oleada() { tono('triangle', 440, 440, 0.12, 0.15); setTimeout(() => tono('triangle', 660, 660, 0.18, 0.15), 140); },
  victoria() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tono('square', f, f, 0.18, 0.13), i * 120)); },
  derrota() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tono('sawtooth', f, f * 0.98, 0.25, 0.12), i * 180)); },
  click() { tono('sine', 900, 1200, 0.04, 0.08); },
};

export function vibrar(patron) {
  try { if (navigator.vibrate) navigator.vibrate(patron); } catch { /* no disponible */ }
}
