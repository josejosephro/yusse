// Sonidos generados en el propio navegador (sin archivos de terceros).
// Los disparos se construyen por capas, como un disparo de verdad:
// chasquido (onda de choque) + cuerpo + golpe grave + mecánica del arma + eco de la sala.
let ctx = null; let master = null; let comp = null; let eco = null; let volumen = 0.7;
let ruidoBlanco = null;

export function iniciarAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.knee.value = 8; comp.ratio.value = 6; comp.attack.value = 0.002; comp.release.value = 0.18;
  master = ctx.createGain(); master.gain.value = volumen;
  comp.connect(master).connect(ctx.destination);
  // eco de habitación con una respuesta de impulso generada
  try {
    const dur = 1.4, n = Math.floor(ctx.sampleRate * dur);
    const ir = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
    const conv = ctx.createConvolver(); conv.buffer = ir;
    eco = ctx.createGain(); eco.gain.value = 0.22;
    eco.connect(conv).connect(comp);
  } catch { eco = null; }
  // un segundo de ruido que se reutiliza (más rápido que crearlo en cada disparo)
  const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = nb.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  ruidoBlanco = nb;
}
export function setVolumen(v) { volumen = v; if (master) master.gain.value = v; }

const listo = () => ctx && volumen > 0;
const azar = (a, b) => a + Math.random() * (b - a);
function salida(g, conEco = 0) { g.connect(comp); if (eco && conEco > 0) { const e = ctx.createGain(); e.gain.value = conEco; g.connect(e).connect(eco); } }

function ruido(dur) {
  const s = ctx.createBufferSource(); s.buffer = ruidoBlanco; s.loop = true;
  s.playbackRate.value = azar(0.9, 1.1); return s;
}
// Ataque instantáneo y caída exponencial (curva típica de un disparo)
function caida(g, t, pico, dur, ataque = 0.001) {
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pico, t + ataque);
  g.gain.setTargetAtTime(0.0001, t + ataque, dur / 4); 
}
// capa de ruido filtrado
function capaRuido(t, { tipo = 'bandpass', f0 = 3000, f1 = f0, q = 0.7, vol = 0.5, dur = 0.1, eco: e = 0 }) {
  const s = ruido(dur); const f = ctx.createBiquadFilter(); const g = ctx.createGain();
  f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
  caida(g, t, vol, dur); s.connect(f).connect(g); salida(g, e);
  s.start(t, Math.random() * 0.5); s.stop(t + dur * 1.6 + 0.05);
}
// capa tonal (golpe grave, zumbidos)
function capaTono(t, { onda = 'sine', f0 = 150, f1 = 45, vol = 0.5, dur = 0.12, eco: e = 0 }) {
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = onda; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  caida(g, t, vol, dur); o.connect(g); salida(g, e); o.start(t); o.stop(t + dur * 1.6 + 0.05);
}
// chasquido metálico corto (piezas del arma)
function clic(t, f = 3200, vol = 0.18, dur = 0.018) { capaRuido(t, { tipo: 'bandpass', f0: f, q: 6, vol, dur }); capaTono(t, { onda: 'square', f0: f * 0.6, f1: f * 0.5, vol: vol * 0.25, dur: dur * 0.8 }); }

// Disparo con capas parametrizadas
function tiro(p) {
  if (!listo()) return;
  const t = ctx.currentTime + 0.001; const v = azar(0.88, 1.08); const tono = azar(0.94, 1.06);
  capaRuido(t, { tipo: 'highpass', f0: 2600 * tono, f1: 1800, q: 0.5, vol: p.chasquido * v, dur: p.durChasquido, eco: p.eco });
  capaRuido(t, { tipo: 'lowpass', f0: p.cuerpo * tono, f1: 160, q: 0.8, vol: p.volCuerpo * v, dur: p.durCuerpo, eco: p.eco });
  capaTono(t, { f0: p.grave * tono, f1: 38, vol: p.volGrave * v, dur: p.durGrave, eco: p.eco * 0.5 });
  if (p.mecanica) clic(t + p.mecanica, azar(2600, 3600), 0.14);
  if (p.extra) p.extra(t);
}

const PRESETS = {
  semi:     { chasquido: 0.9, durChasquido: 0.045, cuerpo: 2200, volCuerpo: 0.75, durCuerpo: 0.16, grave: 150, volGrave: 0.8, durGrave: 0.14, eco: 0.9, mecanica: 0.055 },
  rafaga:   { chasquido: 0.8, durChasquido: 0.04, cuerpo: 2400, volCuerpo: 0.65, durCuerpo: 0.12, grave: 160, volGrave: 0.7, durGrave: 0.1, eco: 0.7, mecanica: 0.045 },
  auto:     { chasquido: 0.75, durChasquido: 0.035, cuerpo: 2600, volCuerpo: 0.6, durCuerpo: 0.1, grave: 170, volGrave: 0.6, durGrave: 0.09, eco: 0.55, mecanica: 0.04 },
  escopeta: { chasquido: 1, durChasquido: 0.07, cuerpo: 1300, volCuerpo: 1, durCuerpo: 0.34, grave: 110, volGrave: 1, durGrave: 0.26, eco: 1.2,
    extra: (t) => { clic(t + 0.32, 1800, 0.22, 0.03); clic(t + 0.42, 1400, 0.24, 0.035); } },   // corredera atrás y adelante
  franco:   { chasquido: 1.2, durChasquido: 0.06, cuerpo: 3200, volCuerpo: 0.85, durCuerpo: 0.28, grave: 120, volGrave: 0.9, durGrave: 0.3, eco: 1.8,
    extra: (t) => { clic(t + 0.5, 2200, 0.16, 0.025); clic(t + 0.62, 2600, 0.16, 0.025); } },   // cerrojo
  explosiva:{ chasquido: 0.35, durChasquido: 0.03, cuerpo: 700, volCuerpo: 0.8, durCuerpo: 0.22, grave: 90, volGrave: 1, durGrave: 0.25, eco: 0.8,
    extra: (t) => capaTono(t, { onda: 'triangle', f0: 260, f1: 120, vol: 0.25, dur: 0.18 }) },  // "thump" del lanzagranadas
  cadena:   { chasquido: 0.6, durChasquido: 0.04, cuerpo: 3800, volCuerpo: 0.45, durCuerpo: 0.12, grave: 180, volGrave: 0.5, durGrave: 0.1, eco: 0.6,
    extra: (t) => capaTono(t, { onda: 'sawtooth', f0: 1800, f1: 260, vol: 0.12, dur: 0.16 }) },
  pulso:    { chasquido: 0.5, durChasquido: 0.04, cuerpo: 1800, volCuerpo: 0.5, durCuerpo: 0.14, grave: 140, volGrave: 0.6, durGrave: 0.12, eco: 0.7,
    extra: (t) => capaTono(t, { onda: 'sine', f0: 900, f1: 120, vol: 0.18, dur: 0.2 }) },
};

export const sfx = {
  disparo(tipo) {
    if (!listo()) return;
    if (tipo === 'rayo') {   // el rayo sigue siendo un arma de energía
      const t = ctx.currentTime; capaTono(t, { onda: 'sawtooth', f0: azar(1300, 1450), f1: 1200, vol: 0.05, dur: 0.07 });
      capaRuido(t, { tipo: 'bandpass', f0: 5000, q: 2, vol: 0.06, dur: 0.06 }); return;
    }
    tiro(PRESETS[tipo] || PRESETS.semi);
  },
  // disparo de un ovni: láser lejano
  enemigo() { if (!listo()) return; const t = ctx.currentTime; capaTono(t, { onda: 'sawtooth', f0: azar(900, 1100), f1: 220, vol: 0.07, dur: 0.18, eco: 0.6 }); },
  impacto() { if (!listo()) return; const t = ctx.currentTime; capaRuido(t, { tipo: 'bandpass', f0: azar(3000, 4200), q: 8, vol: 0.18, dur: 0.06 }); capaTono(t, { onda: 'triangle', f0: azar(1700, 2100), f1: 1500, vol: 0.08, dur: 0.12 }); },
  escudo() { if (!listo()) return; const t = ctx.currentTime; capaTono(t, { onda: 'sine', f0: 2100, f1: 2500, vol: 0.12, dur: 0.12 }); capaTono(t, { onda: 'sine', f0: 3150, f1: 3600, vol: 0.06, dur: 0.18 }); },
  baja() { if (!listo()) return; const t = ctx.currentTime; capaRuido(t, { tipo: 'lowpass', f0: 2400, f1: 120, vol: 0.55, dur: 0.4, eco: 0.8 }); capaTono(t, { onda: 'sine', f0: 110, f1: 35, vol: 0.5, dur: 0.35 }); capaTono(t, { onda: 'sawtooth', f0: 700, f1: 80, vol: 0.08, dur: 0.3 }); },
  explosion() { if (!listo()) return; const t = ctx.currentTime; capaRuido(t, { tipo: 'lowpass', f0: 1800, f1: 60, vol: 1, dur: 0.9, eco: 1.4 }); capaTono(t, { onda: 'sine', f0: 90, f1: 28, vol: 0.9, dur: 0.7 }); capaRuido(t + 0.05, { tipo: 'highpass', f0: 3000, vol: 0.3, dur: 0.3 }); },
  recarga() {   // sacar el cargador, meterlo y montar
    if (!listo()) return; const t = ctx.currentTime;
    clic(t, 1800, 0.16, 0.03); clic(t + 0.22, 1500, 0.22, 0.04); capaRuido(t + 0.24, { tipo: 'lowpass', f0: 800, vol: 0.12, dur: 0.05 });
    clic(t + 0.42, 2800, 0.2, 0.025); clic(t + 0.5, 2300, 0.22, 0.03);
  },
  vacio() { if (!listo()) return; clic(ctx.currentTime, 2400, 0.2, 0.02); },
  carga() { if (!listo()) return; const t = ctx.currentTime; clic(t, 2600, 0.15, 0.02); capaTono(t + 0.05, { onda: 'sine', f0: 300, f1: 900, vol: 0.05, dur: 0.5 }); },
  dano() { if (!listo()) return; const t = ctx.currentTime; capaTono(t, { onda: 'sawtooth', f0: 160, f1: 70, vol: 0.22, dur: 0.25 }); capaRuido(t, { tipo: 'lowpass', f0: 900, vol: 0.3, dur: 0.15 }); },
  cegadora() { if (!listo()) return; const t = ctx.currentTime; capaRuido(t, { tipo: 'lowpass', f0: 3000, f1: 100, vol: 0.9, dur: 0.5, eco: 1.2 }); capaTono(t, { onda: 'sine', f0: 6000, f1: 5800, vol: 0.06, dur: 1.2 }); },
  oleada() { if (!listo()) return; const t = ctx.currentTime; capaTono(t, { onda: 'triangle', f0: 440, f1: 440, vol: 0.15, dur: 0.12 }); capaTono(t + 0.14, { onda: 'triangle', f0: 660, f1: 660, vol: 0.15, dur: 0.18 }); },
  victoria() { if (!listo()) return; const t = ctx.currentTime; [523, 659, 784, 1046].forEach((f, i) => capaTono(t + i * 0.12, { onda: 'square', f0: f, f1: f, vol: 0.1, dur: 0.18 })); },
  derrota() { if (!listo()) return; const t = ctx.currentTime; [392, 330, 262, 196].forEach((f, i) => capaTono(t + i * 0.18, { onda: 'sawtooth', f0: f, f1: f * 0.98, vol: 0.1, dur: 0.25 })); },
  click() { if (!listo()) return; capaTono(ctx.currentTime, { onda: 'sine', f0: 900, f1: 1200, vol: 0.08, dur: 0.04 }); },
};

export function vibrar(patron) {
  try { if (navigator.vibrate) navigator.vibrate(patron); } catch { /* no disponible */ }
}
