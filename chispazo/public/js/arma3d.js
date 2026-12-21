// CHISPAZO · armas en 3D sencillo (cajas y cilindros) dibujadas en Canvas 2D.
// El mismo modelo sirve para la vista en primera persona (con manos) y para el taller.
import { dibujarArmaFP3D, dibujarArmaVista3D } from './tres3d.js?v=5';

const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mezcla = (a, b, k) => a + (b - a) * k;
const suave = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- piezas ----------
const caja = (c, s, col, o = {}) => ({ f: 'caja', c, s, col, ...o });
const cil = (c, r, l, col, o = {}) => ({ f: 'cil', c, r, l, col, ...o });

function rotar([x, y, z], rx = 0, ry = 0, rz = 0) {
  if (rz) { const c = Math.cos(rz), s = Math.sin(rz); [x, y] = [x * c - y * s, x * s + y * c]; }
  if (rx) { const c = Math.cos(rx), s = Math.sin(rx); [y, z] = [y * c - z * s, y * s + z * c]; }
  if (ry) { const c = Math.cos(ry), s = Math.sin(ry); [x, z] = [x * c + z * s, -x * s + z * c]; }
  return [x, y, z];
}

// caras en coordenadas locales (centradas en 0)
function carasLocales(p) {
  if (p.f === 'caja') {
    const [w, h, d] = p.s.map((v) => v / 2);
    const v = [[-w, -h, -d], [w, -h, -d], [w, h, -d], [-w, h, -d], [-w, -h, d], [w, -h, d], [w, h, d], [-w, h, d]];
    return [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [3, 2, 6, 7], [0, 3, 7, 4], [1, 2, 6, 5]].map((q) => q.map((i) => v[i]));
  }
  const n = p.n || 10, l = p.l / 2, r = p.r, r2 = p.r2 ?? p.r;
  const a = [], b = [];
  for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2 + Math.PI / n; a.push([Math.cos(t) * r, Math.sin(t) * r, -l]); b.push([Math.cos(t) * r2, Math.sin(t) * r2, l]); }
  let caras = [a.slice().reverse(), b];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; caras.push([a[i], a[j], b[j], b[i]]); }
  if (p.eje === 'y') caras = caras.map((q) => q.map((v) => rotar(v, -Math.PI / 2)));
  if (p.eje === 'x') caras = caras.map((q) => q.map((v) => rotar(v, 0, Math.PI / 2)));
  return caras;
}

// ---------- colores ----------
const MET = '#3A4049', MET2 = '#4F5761', POLI = '#22262C', NEG = '#15181C', GUANTE = '#3B3631', GUANTE2 = '#2C2825', MANGA = '#152230';
const ACENTOS = { azul: '#3E86C9', ambar: '#E0A044', cian: '#4FC9E8', lima: '#A6E83A', magenta: '#F0368E', rojo: '#E2483F', oro: '#D8B25A' };

// ---------- modelos ----------
function pistola(ac, larga = 0) {
  const L = 19 + larga;
  return {
    piezas: [
      caja([0, 2.9, 5.5 + larga / 2], [2.9, 2.8, L], MET, { tag: 'corredera' }),
      caja([0, 2.9, -2.7], [3.05, 2.95, 1.4], ac, { tag: 'corredera' }),
      caja([0, 4.5, -3.2], [2.4, 0.7, 0.8], NEG, { tag: 'corredera' }),
      caja([0, 4.45, 14 + larga], [0.5, 0.7, 0.8], ac, { tag: 'corredera' }),
      cil([0, 2.9, 15.1 + larga], 0.75, 0.4, NEG, { n: 8, tag: 'corredera' }),
      caja([0, 0.9, 6.5], [2.7, 1.6, 15], POLI),
      caja([0, -0.9, 3.6], [1.2, 0.6, 4], POLI),
      caja([0, -0.4, 2.2], [0.5, 1.5, 0.5], NEG),
      caja([0, -4.2, -1.8], [2.8, 9.4, 3.9], POLI, { rx: 0.28 }),
      caja([0, -8.9, -3.2], [3.0, 0.9, 4.2], ac, { rx: 0.28, tag: 'cargador' }),
      caja([0, -6.5, -2.5], [2.3, 4.5, 3.2], NEG, { rx: 0.28, tag: 'cargador' }),
    ],
    boca: [0, 2.9, 15.6 + larga], agarre: [0, -4.2, -1.8], apoyo: null, cargador: [0, -8.9, -3.2], corredera: [0, 3, -2.5], largo: L,
  };
}

function revolver(ac) {
  return {
    piezas: [
      cil([0, 2.7, 9], 0.95, 12, MET2, { n: 8 }),
      caja([0, 3.7, 9], [0.8, 0.8, 12], MET2),
      caja([0, 4.3, 14.6], [0.4, 0.8, 0.6], ac),
      caja([0, 1.8, 0.6], [2.6, 3.6, 7], MET),
      cil([0, 2.1, 1.4], 2.1, 4.2, ac, { n: 8, tag: 'cargador' }),
      caja([0, 4.1, -2.6], [0.9, 1.4, 1.6], NEG, { rx: -0.4, tag: 'corredera' }),
      caja([0, -0.6, 2.6], [1.1, 0.6, 3.6], MET),
      caja([0, -3.8, -2.4], [2.9, 8.2, 3.8], '#5A3B26', { rx: 0.42 }),
    ],
    boca: [0, 2.7, 15.1], agarre: [0, -3.8, -2.4], apoyo: null, cargador: [0, 2.1, 1.4], corredera: [0, 4.1, -2.6], largo: 18,
  };
}

function fusil(ac, o = {}) {
  const largo = o.largo || 0, mira = o.mira, cargadorAlto = o.cargadorAlto || 9, caja2 = o.cajaCargador;
  const p = [
    caja([0, 1.8, 4], [3.2, 4.4, 18], MET),
    caja([0, 1.6, 19.5], [3.6, 3.8, 13], ac),
    caja([0, 4.25, 8], [2, 0.8, 22], NEG),
    cil([0, 1.9, 28 + largo / 2], 0.7, 8 + largo, NEG, { n: 8 }),
    cil([0, 1.9, 32.6 + largo], 1.05, 2.6, MET2, { n: 8 }),
    caja([0, 0.6, -10.5], [3, 5.6, 10], POLI, { culata: 1 }),
    caja([0, -0.4, -16], [3.2, 7.5, 1.6], NEG, { culata: 1 }),
    caja([0, -3.4, -1.5], [2.8, 7, 3.6], POLI, { rx: 0.3 }),
    caja([0, -0.7, 2.6], [1.2, 0.6, 3.6], POLI),
    caja([1.9, 2.6, -1], [1.0, 0.8, 2.2], ac, { tag: 'corredera' }),
  ];
  if (caja2) p.push(caja([0, -3.4, 6.5], [5.2, 6.5, 6], NEG, { tag: 'cargador' }), caja([0, -6.8, 6.5], [5.4, 0.6, 6.2], ac, { tag: 'cargador' }));
  else p.push(caja([0, -cargadorAlto / 2, 6.2], [2.5, cargadorAlto, 4], NEG, { rx: -0.22, tag: 'cargador' }));
  if (mira === 'holo') p.push(caja([0, 5.6, 2], [2.4, 2, 3.4], NEG), caja([0, 6.1, 3.1], [1.6, 1.0, 0.2], '#7FE3FF', { emis: true }));
  if (mira === 'tubo') p.push(cil([0, 6.2, 5], 1.4, 13, NEG, { n: 10 }), cil([0, 6.2, 11.8], 1.9, 2.4, MET), cil([0, 6.2, -1.6], 1.7, 2, MET), caja([0, 5, 2], [1, 1.6, 1], MET), caja([0, 5, 8], [1, 1.6, 1], MET));
  return { piezas: p, boca: [0, 1.9, 34 + largo], agarre: [0, -3.4, -1.5], apoyo: [0, -0.9, 20], cargador: [0, -cargadorAlto, 6.2], corredera: [1.9, 2.6, -1], largo: 50 + largo };
}

function escopeta(ac, doble = false) {
  const p = [
    caja([0, 1.6, 2], [3.2, 4, 12], MET),
    caja([0, 0.6, -10], [3, 5.4, 10], '#5A3B26', { culata: 1 }),
    caja([0, -0.4, -15.4], [3.2, 7, 1.4], NEG, { culata: 1 }),
    caja([0, -3.2, -2], [2.8, 6.4, 3.6], '#5A3B26', { rx: 0.35 }),
    caja([0, -0.6, 2], [1.2, 0.6, 3.6], MET),
    cil([0, -1.4, 3.4], 0.75, 3.2, '#C23B2F', { n: 8, tag: 'cargador' }),
  ];
  if (doble) {
    p.push(cil([-1, 2.4, 20], 1.0, 26, MET2, { n: 8 }), cil([1, 2.4, 20], 1.0, 26, MET2, { n: 8 }), caja([0, 0.5, 14], [3.4, 2.4, 10], '#5A3B26', { tag: 'corredera' }));
  } else {
    p.push(cil([0, 2.6, 20], 1.0, 26, MET2, { n: 8 }), cil([0, 0.4, 17], 0.85, 20, NEG, { n: 8 }), cil([0, 0.4, 13], 1.5, 8, ac, { n: 8, tag: 'corredera' }), caja([0, 3.8, 31], [0.5, 0.7, 0.6], ac));
  }
  return { piezas: p, boca: [0, 2.5, 33.2], agarre: [0, -3.2, -2], apoyo: [0, -0.2, 13], cargador: [0, -1.4, 3.4], corredera: [0, 0.4, 13], largo: 50 };
}

function franco(ac, largo = 6) {
  const m = fusil(ac, { largo, mira: 'tubo', cargadorAlto: 5 });
  m.piezas = m.piezas.filter((q) => q.tag !== 'corredera');
  m.piezas.push(caja([2.1, 2.8, -1], [2.6, 0.8, 0.8], ac, { tag: 'corredera' }), cil([3.4, 2.8, -1], 0.6, 0.6, NEG, { eje: 'x', n: 8, tag: 'corredera' }));
  return m;
}

function lanzador(ac, drum = true) {
  const p = [
    cil([0, 2.6, 8], 3.1, 26, ac, { n: 12 }),
    cil([0, 2.6, 21.5], 3.6, 1.6, MET2, { n: 12 }),
    cil([0, 2.6, -5.3], 3.4, 1.4, NEG, { n: 12 }),
    caja([0, 6.3, 4], [1.2, 1.8, 1.4], NEG),
    caja([0, 6.3, 17], [0.6, 1.4, 0.6], NEG),
    caja([0, -3.4, -1.5], [2.8, 7, 3.6], POLI, { rx: 0.3 }),
    caja([0, -2.4, 13], [2.6, 5, 3.2], POLI, { rx: -0.2 }),
    caja([0, -1.6, -9], [3, 4.4, 8], POLI, { culata: 1 }),
  ];
  if (drum) p.push(cil([0, -1.6, 5], 2.4, 5, MET, { n: 8, tag: 'cargador' }));
  else p.push(caja([0, -1.9, 5.2], [2.6, 3, 4.4], NEG, { tag: 'cargador' }));
  p.push(caja([2.6, 3.4, 0], [1, 0.9, 2.4], MET, { tag: 'corredera' }));
  return { piezas: p, boca: [0, 2.6, 22.4], agarre: [0, -3.4, -1.5], apoyo: [0, -2.4, 13], cargador: [0, -1.6, 5], corredera: [2.6, 3.4, 0], largo: 34 };
}

function energia(brillo, ac) {
  const p = [
    caja([0, 1.8, 4], [3.6, 4.6, 16], MET),
    caja([0, 4.6, 3], [1.2, 1.4, 10], ac),
    cil([0, 1.8, 15], 1.6, 6, MET2, { n: 10 }),
    cil([0, 1.8, 13.4], 2.1, 0.7, brillo, { n: 10, emis: true }),
    cil([0, 1.8, 15.4], 2.1, 0.7, brillo, { n: 10, emis: true }),
    cil([0, 1.8, 17.4], 2.1, 0.7, brillo, { n: 10, emis: true }),
    cil([0, 1.8, 19.2], 0.9, 2.2, brillo, { n: 8, emis: true }),
    caja([1.85, 1.8, 4], [0.2, 0.7, 12], brillo, { emis: true }),
    caja([0, 0.4, -8], [3, 4.6, 9], POLI, { culata: 1 }),
    caja([0, -3.4, -1.5], [2.8, 7, 3.6], POLI, { rx: 0.3 }),
    caja([0, -3.6, 6.4], [2.5, 6, 3.6], NEG, { tag: 'cargador' }),
    caja([0, -3.6, 8.25], [1.6, 4.5, 0.2], brillo, { emis: true, tag: 'cargador' }),
    caja([-1.9, 2.8, -0.5], [0.9, 1, 2], ac, { tag: 'corredera' }),
  ];
  return { piezas: p, boca: [0, 1.8, 20.4], agarre: [0, -3.4, -1.5], apoyo: [0, -0.8, 14], cargador: [0, -6.6, 6.4], corredera: [-1.9, 2.8, -0.5], largo: 30 };
}

const MODELOS = {
  chispita: () => pistola(ACENTOS.ambar),
  mechero: () => pistola(ACENTOS.azul, -3),
  grapadora: () => { const m = pistola(ACENTOS.cian, 4); m.piezas.push(caja([0, -10.5, -3.6], [2.3, 5, 3.2], NEG, { rx: 0.28, tag: 'cargador' })); m.cargador = [0, -11.5, -3.8]; return m; },
  trueno: () => revolver(ACENTOS.oro),
  zumbido: () => fusil(ACENTOS.azul, { mira: 'holo' }),
  escupefuegos: () => escopeta(ACENTOS.rojo),
  culebrilla: () => fusil(ACENTOS.lima, { largo: -4, mira: 'holo' }),
  aguja: () => franco(ACENTOS.azul, 6),
  tormenta: () => fusil(ACENTOS.cian, { mira: 'tubo' }),
  portazo: () => escopeta(ACENTOS.oro, true),
  bengalazo: () => lanzador(ACENTOS.ambar, false),
  cortocircuito: () => fusil(ACENTOS.magenta, { largo: 2, mira: 'holo', cargadorAlto: 11 }),
  petardo: () => lanzador(ACENTOS.rojo, true),
  farola: () => franco(ACENTOS.oro, 12),
  rayo: () => energia('#B6FF3B', ACENTOS.lima),
  avispero: () => fusil(ACENTOS.ambar, { largo: 6, cajaCargador: true, mira: 'holo' }),
  chatarrero: () => energia('#5CD6F0', ACENTOS.cian),
  ventilador: () => escopeta(ACENTOS.azul),
  apagon: () => energia('#FF2E88', ACENTOS.magenta),
  relampago: () => franco(ACENTOS.cian, 2),
  dinamo: () => fusil(ACENTOS.cian, { largo: 4, mira: 'tubo', cargadorAlto: 10 }),
};
const POR_TIPO = { semi: MODELOS.chispita, rafaga: MODELOS.grapadora, auto: MODELOS.zumbido, escopeta: MODELOS.escupefuegos, franco: MODELOS.aguja, explosiva: MODELOS.petardo, rayo: MODELOS.rayo, cadena: MODELOS.chatarrero, pulso: MODELOS.apagon };

const cache = new Map();
export function modeloArma(arma) {
  const k = arma.id || arma.tipo;
  if (!cache.has(k)) {
    const m = (MODELOS[arma.id] || POR_TIPO[arma.tipo] || MODELOS.chispita)();
    for (const p of m.piezas) { p.caras = carasLocales(p); p.rgb = hex(p.col); }
    cache.set(k, m);
  }
  return cache.get(k);
}

// manos en primera persona: guante en la empuñadura y otra mano que apoya o recarga
function manos(m) {
  const [gx, gy, gz] = m.agarre;
  const d = [
    caja([gx + 0.2, gy + 0.6, gz - 2.6], [4.4, 6.6, 2.6], GUANTE, { rx: 0.3, tag: 'manoD' }),
    caja([gx, gy - 0.2, gz + 2.1], [4.6, 6.2, 2.0], GUANTE2, { rx: 0.3, tag: 'manoD' }),
    caja([gx - 2.1, gy + 3.6, gz - 0.6], [1.4, 1.5, 4.6], GUANTE, { tag: 'manoD' }),
    caja([gx + 2.2, gy + 0.6, gz - 1.5], [0.4, 3.2, 2.2], '#55504A', { rx: 0.3, tag: 'manoD' }),
    caja([gx + 0.8, gy - 7.5, gz - 4.5], [5.4, 5.8, 9], MANGA, { rx: -1.05, tag: 'manoD' }),
    caja([gx + 0.4, gy - 2.6, gz - 3.4], [5, 2.4, 4.4], '#2A3D4C', { rx: 0.3, tag: 'manoD' }),
  ];
  const i = [
    caja([0, -1.6, 0], [4.8, 3.2, 6.2], GUANTE, { tag: 'manoI' }),
    caja([-2.6, -0.2, 0.4], [1.3, 2.8, 4.6], GUANTE2, { tag: 'manoI' }),
    caja([-1.4, -6.8, -2.6], [5, 5.4, 9], MANGA, { rx: -1.05, tag: 'manoI' }),
  ];
  for (const p of [...d, ...i]) { p.caras = carasLocales(p); p.rgb = hex(p.col); }
  return { d, i };
}
const cacheManos = new Map();

// ---------- render ----------
const LUZ = (() => { const v = [-0.35, 0.8, -0.5]; const n = Math.hypot(...v); return v.map((x) => x / n); })();

function pintar(ctx, piezas, cam, anim) {
  const caras = [];
  for (const p of piezas) {
    const a = anim(p) || {};
    if (a.oculta) continue;
    const ox = a.dx || 0, oy = a.dy || 0, oz = a.dz || 0;
    const tr = (v) => {
      let w = rotar(v, (p.rx || 0) + (a.rx || 0), p.ry || 0, (p.rz || 0) + (a.rz || 0));
      w = [w[0] + p.c[0] + ox, w[1] + p.c[1] + oy, w[2] + p.c[2] + oz];
      if (a.mundo) w = a.mundo(w);
      w = rotar(w, cam.rx, cam.ry, cam.rz);
      return [w[0] + cam.tx, w[1] + cam.ty, w[2] + cam.tz];
    };
    const cen = tr([0, 0, 0]);
    for (const q of p.caras) {
      const vs = q.map(tr);
      if (cam.persp && vs.some((v) => v[2] < 2)) continue;
      const fc = [0, 1, 2].map((k) => vs.reduce((s, v) => s + v[k], 0) / vs.length);
      const e1 = vs[1].map((x, k) => x - vs[0][k]), e2 = vs[2].map((x, k) => x - vs[0][k]);
      let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      const ln = Math.hypot(...n) || 1; n = n.map((x) => x / ln);
      if ((fc[0] - cen[0]) * n[0] + (fc[1] - cen[1]) * n[1] + (fc[2] - cen[2]) * n[2] < 0) n = n.map((x) => -x);
      const vis = cam.persp ? n[0] * fc[0] + n[1] * fc[1] + n[2] * fc[2] < 0 : n[2] < 0;
      if (!vis) continue;
      const pts = vs.map((v) => cam.persp ? [cam.cx + cam.f * v[0] / v[2], cam.cy - cam.f * v[1] / v[2]] : [cam.cx + cam.f * v[0], cam.cy - cam.f * v[1]]);
      const luz = Math.max(0, n[0] * LUZ[0] + n[1] * LUZ[1] + n[2] * LUZ[2]);
      caras.push({ pts, z: fc[2], p, luz, alfa: a.alfa ?? 1 });
    }
  }
  caras.sort((a, b) => b.z - a.z);
  ctx.lineJoin = 'round';
  for (const c of caras) {
    ctx.beginPath(); ctx.moveTo(c.pts[0][0], c.pts[0][1]);
    for (let i = 1; i < c.pts.length; i++) ctx.lineTo(c.pts[i][0], c.pts[i][1]);
    ctx.closePath();
    ctx.globalAlpha = c.alfa;
    if (cam.contorno) {
      ctx.fillStyle = cam.fondo; ctx.fill();
      ctx.strokeStyle = cam.linea; ctx.lineWidth = cam.grosor || 1.2; ctx.stroke();
      continue;
    }
    const [r, g, b] = c.p.rgb;
    let col;
    if (c.p.emis) col = `rgb(${r},${g},${b})`;
    else {
      const k = (cam.amb ?? 0.3) + 0.85 * c.luz, brillo = Math.pow(c.luz, 6) * 70;
      col = `rgb(${Math.min(255, r * k + brillo) | 0},${Math.min(255, g * k + brillo) | 0},${Math.min(255, b * k + brillo) | 0})`;
    }
    ctx.fillStyle = col; ctx.fill();
    ctx.strokeStyle = c.p.emis ? col : `rgba(0,0,0,.35)`; ctx.lineWidth = 0.7; ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function proyectarPunto(v, cam, extra = (w) => w) {
  let w = extra(v); w = rotar(w, cam.rx, cam.ry, cam.rz); w = [w[0] + cam.tx, w[1] + cam.ty, w[2] + cam.tz];
  return cam.persp ? { x: cam.cx + cam.f * w[0] / w[2], y: cam.cy - cam.f * w[1] / w[2] } : { x: cam.cx + cam.f * w[0], y: cam.cy - cam.f * w[1] };
}

// Vista en primera persona. estado: { t, retroceso 0..1, recarga 0..1 (o -1), fogonazo 0..1, balanceo {x,y} }
export function dibujarArmaFP(ctx, W, H, arma, estado) {
  const en3D = dibujarArmaFP3D(ctx, W, H, arma, estado); if (en3D) return en3D;
  const m = modeloArma(arma);
  if (!cacheManos.has(m)) cacheManos.set(m, manos(m));
  const mn = cacheManos.get(m);
  const t = estado.t || 0, r = estado.retroceso || 0, k = estado.recarga ?? -1;
  const recargando = k >= 0;
  // inclinación durante la recarga
  const inc = recargando ? suave(0, 0.15, k) * (1 - suave(0.85, 1, k)) : 0;
  const respirar = Math.sin(t * 1.6) * 0.25;
  const bx = (estado.balanceo?.x || 0), by = (estado.balanceo?.y || 0);
  const largo = m.largo > 30;
  const cam = {
    persp: true, f: H * 1.0, cx: W / 2, cy: H / 2,
    rx: -0.08 + 0.16 * r, ry: -0.2, rz: inc * 0.25,
    tx: (largo ? 5.4 : 4.6) + bx, ty: (largo ? -9.6 : -8.8) + respirar * 0.3 + by, tz: (largo ? 46 : 44) - 2.2 * r,
  };
  // animaciones por pieza
  const cg = m.cargador;
  const fase = (a, b) => suave(a, b, k);
  const baja = recargando ? fase(0.12, 0.32) : 0;              // el cargador viejo cae
  const sube = recargando ? fase(0.42, 0.68) : 1;              // el nuevo entra
  const nuevo = recargando && k >= 0.36;
  const montar = recargando ? fase(0.72, 0.8) * (1 - fase(0.82, 0.92)) : 0;
  const posI = (() => {
    // posición de la mano izquierda (en coordenadas del arma)
    const reposo = m.apoyo ? [m.apoyo[0], m.apoyo[1] - 0.6, m.apoyo[2]] : [-3, -22, -2];
    if (!recargando) return reposo;
    const enCargador = [cg[0] - 0.4, cg[1] - 2.6 - (1 - sube) * 14, cg[2]];
    const enCorredera = [m.corredera[0] - 1.5, m.corredera[1] - 1.5, m.corredera[2] - montar * 3];
    if (k < 0.3) return reposo.map((v, i) => mezcla(v, enCargador[i], fase(0.05, 0.3)));
    if (k < 0.7) return enCargador;
    if (k < 0.92) return enCargador.map((v, i) => mezcla(v, enCorredera[i], fase(0.68, 0.76)));
    return enCorredera.map((v, i) => mezcla(v, reposo[i], fase(0.92, 1)));
  })();
  const anim = (p) => {
    if (p.tag === 'cargador') {
      if (!recargando) return null;
      if (!nuevo) return { dy: -baja * 16, dx: baja * 2, alfa: 1 - baja * 0.6, oculta: baja >= 0.99 };
      return { dy: -(1 - sube) * 14, dx: -(1 - sube) * 1.5 };
    }
    if (p.tag === 'corredera') return { dz: -2.6 * r - montar * 3 };
    if (p.tag === 'manoI') {
      const [ix, iy, iz] = posI;
      return { dx: ix, dy: iy, dz: iz };
    }
    return null;
  };
  ctx.save();
  if (estado.zurdo) { ctx.translate(W, 0); ctx.scale(-1, 1); }
  // durante la recarga el arma se inclina y sube un poco para que se vea el cargador y la mano
  const giroPant = -0.28 * inc, subePant = -H * 0.1 * inc, izqPant = -W * 0.16 * inc;
  let piv = null;
  if (inc > 0) { piv = proyectarPunto(m.agarre, cam); ctx.translate(piv.x + izqPant, piv.y + subePant); ctx.rotate(giroPant); ctx.translate(-piv.x, -piv.y); }
  const piezas = [...m.piezas.filter((q) => !q.culata), ...mn.d, ...((m.apoyo || recargando) ? mn.i : [])];
  pintar(ctx, piezas, cam, anim);
  const boca = proyectarPunto(m.boca, cam);
  // fogonazo
  const fz = estado.fogonazo || 0;
  if (fz > 0 && arma.tipo !== 'rayo') {
    const R = (arma.tipo === 'escopeta' || arma.tipo === 'explosiva' ? 70 : 46) * fz * (H / 844);
    const g = ctx.createRadialGradient(boca.x, boca.y, 0, boca.x, boca.y, R);
    g.addColorStop(0, `rgba(255,255,235,${fz})`); g.addColorStop(0.3, `rgba(255,200,90,${0.9 * fz})`); g.addColorStop(1, 'rgba(255,120,20,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(boca.x, boca.y, R, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(255,236,170,${fz})`; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + t * 13, rr = i % 2 ? R * 0.35 : R * 0.95; ctx.lineTo(boca.x + Math.cos(a) * rr, boca.y + Math.sin(a) * rr * 0.75); }
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  let bx2 = boca.x, by2 = boca.y;
  if (piv) { const dx = boca.x - piv.x, dy = boca.y - piv.y, c = Math.cos(giroPant), sn = Math.sin(giroPant); bx2 = piv.x + izqPant + dx * c - dy * sn; by2 = piv.y + subePant + dx * sn + dy * c; }
  return estado.zurdo ? { x: W - bx2, y: by2 } : { x: bx2, y: by2 };
}

// Vista del taller: girando despacio, o de perfil en modo contorno.
export function dibujarArmaVista(ctx, w, h, arma, o = {}) {
  if (dibujarArmaVista3D(ctx, w, h, arma, o)) return;
  const m = modeloArma(arma);
  const giro = o.giro ?? (Math.PI / 2 - 0.55 + Math.sin((o.t || 0) * 0.6) * 0.35);
  const inclina = o.inclina ?? -0.2;
  // encuadre: medir el modelo con la orientación elegida
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const p of m.piezas) for (const q of p.caras) for (const v of q) {
    let u = rotar(v, p.rx || 0, p.ry || 0, p.rz || 0); u = [u[0] + p.c[0], u[1] + p.c[1], u[2] + p.c[2]];
    u = rotar(u, inclina, giro, 0);
    x0 = Math.min(x0, u[0]); x1 = Math.max(x1, u[0]); y0 = Math.min(y0, u[1]); y1 = Math.max(y1, u[1]);
  }
  const f = Math.min(w * 0.86 / (x1 - x0), h * 0.8 / (y1 - y0));
  const cam = { persp: false, f, cx: w / 2 - f * (x0 + x1) / 2, cy: h / 2 + f * (y0 + y1) / 2, rx: inclina, ry: giro, rz: 0, tx: 0, ty: 0, tz: 0,
    amb: 0.55, contorno: !!o.contorno, fondo: o.fondo || '#0B141D', linea: o.linea || 'rgba(235,242,248,.9)', grosor: o.grosor };
  pintar(ctx, m.piezas, cam, () => null);
}
