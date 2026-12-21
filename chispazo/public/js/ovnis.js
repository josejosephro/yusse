// CHISPAZO · dibujo de los ovnis invasores (vectorial, sin imágenes).
// Cada función dibuja centrada en (0,0) con radio r. t = tiempo propio, k = carga del disparo (0..1).

import { spriteOvni, dibujarSpriteOvni } from './tres3d.js?v=5';
const metal = (ctx, r, claro = '#d6dee6', medio = '#6b7a88', oscuro = '#26313b') => {
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.05, 0, 0, r * 1.05);
  g.addColorStop(0, claro); g.addColorStop(0.45, medio); g.addColorStop(1, oscuro);
  return g;
};
function brillo(ctx, x, y, R, color, a = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, R);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha *= a; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha /= a;
}
function propulsor(ctx, x, y, w, l, color, t) {
  const f = 0.75 + 0.25 * Math.sin(t * 40 + x);
  const g = ctx.createLinearGradient(x, y, x, y + l * f);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x + w, y); ctx.lineTo(x, y + l * f); ctx.closePath(); ctx.fill();
}
function ojo(ctx, x, y, R, color, k) {
  ctx.fillStyle = '#16212b'; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8b9aa8'; ctx.lineWidth = Math.max(1, R * 0.14); ctx.stroke();
  const g = ctx.createRadialGradient(x, y, 0, x, y, R * 0.8);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.35 - k * 0.2, k > 0 ? '#ffffff' : color); g.addColorStop(1, 'rgba(0,0,0,0.2)');
  ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = R * (1.5 + k * 3);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R * (0.72 + k * 0.2), 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

// 01 · Sonda: esfera exploradora con antenas y ojo
function sonda(ctx, r, c, t, k) {
  propulsor(ctx, -r * 0.35, r * 0.72, r * 0.14, r * 0.7, c, t);
  propulsor(ctx, r * 0.35, r * 0.72, r * 0.14, r * 0.7, c, t + 1);
  // cono de escaneo
  ctx.save(); const hz = ctx.createRadialGradient(0, r * 0.2, 0, 0, r * 0.2, r * 1.7);
  hz.addColorStop(0, c); hz.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = 0.28; ctx.fillStyle = hz; ctx.beginPath();
  const a = Math.PI / 2 + Math.sin(t * 1.5) * 0.35; ctx.moveTo(0, r * 0.2); ctx.arc(0, r * 0.2, r * 1.7, a - 0.3, a + 0.3); ctx.closePath(); ctx.fill(); ctx.restore();
  // antenas
  ctx.strokeStyle = '#9aa8b5'; ctx.lineWidth = Math.max(1, r * 0.06);
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(s * r * 0.3, -r * 0.7); ctx.lineTo(s * r * 0.55, -r * 1.25); ctx.stroke();
    ctx.save(); ctx.translate(s * r * 0.55, -r * 1.3); ctx.scale(Math.cos(t * 3 + s), 1);
    ctx.strokeStyle = c; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.18, r * 0.07, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  ctx.fillStyle = metal(ctx, r * 0.85); ctx.beginPath(); ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,.6)'; ctx.lineWidth = Math.max(1, r * 0.04);
  ctx.beginPath(); ctx.ellipse(0, 0, r * 0.85, r * 0.25, 0, 0, Math.PI); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, 0, r * 0.35, r * 0.85, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  ojo(ctx, r * 0.18, -r * 0.05, r * 0.34, c, k);
}

// 02 · Platillo: disco de asalto con cúpula y luces
function platillo(ctx, r, c, t, k) {
  brillo(ctx, 0, r * 0.45, r * 1.1, c, 0.35);
  propulsor(ctx, 0, r * 0.32, r * 0.25, r * 0.6, c, t);
  // cúpula
  ctx.fillStyle = metal(ctx, r * 0.5, '#eef3f7', '#8c99a5', '#3b4652');
  ctx.beginPath(); ctx.ellipse(0, -r * 0.18, r * 0.48, r * 0.42, 0, Math.PI, 0); ctx.fill();
  // disco
  const g = ctx.createLinearGradient(0, -r * 0.3, 0, r * 0.35);
  g.addColorStop(0, '#e3e9ee'); g.addColorStop(0.5, '#7d8a96'); g.addColorStop(1, '#2a333c');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.2, r * 0.34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,.55)'; ctx.lineWidth = Math.max(1, r * 0.04);
  ctx.beginPath(); ctx.ellipse(0, -r * 0.04, r * 0.85, r * 0.2, 0, 0, Math.PI * 2); ctx.stroke();
  // franja de luces que giran
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + t * (2 + k * 6);
    if (Math.sin(a) < -0.1) continue;
    const x = Math.cos(a) * r * 1.02, y = Math.sin(a) * r * 0.26 + r * 0.02;
    ctx.save(); ctx.shadowColor = c; ctx.shadowBlur = r * 0.4; ctx.fillStyle = k > 0 && i % 2 ? '#ffffff' : c;
    ctx.beginPath(); ctx.ellipse(x, y, r * 0.09, r * 0.045, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  // cañón
  ctx.fillStyle = '#39434d'; ctx.fillRect(-r * 0.08, r * 0.25, r * 0.16, r * 0.28);
  ctx.save(); ctx.shadowColor = c; ctx.shadowBlur = r * (0.3 + k); ctx.fillStyle = k > 0 ? '#fff' : c;
  ctx.beginPath(); ctx.arc(0, r * 0.55, r * (0.07 + k * 0.08), 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

// 03 · Biomeca: bio-mecánico con aletas y tentáculos
function biomeca(ctx, r, c, t, k) {
  brillo(ctx, 0, 0, r * 1.6, c, 0.3);
  // tentáculos
  ctx.strokeStyle = '#3e4a46'; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const x0 = -r * 0.3 + i * r * 0.15; const ond = Math.sin(t * 6 + i) * r * 0.25;
    ctx.lineWidth = Math.max(1, r * (0.12 - i * 0.012));
    ctx.beginPath(); ctx.moveTo(x0, r * 0.3); ctx.bezierCurveTo(x0 + ond, r * 0.8, x0 - ond, r * 1.1, x0 - r * 0.4 + ond, r * 1.45); ctx.stroke();
  }
  // aletas
  const aleteo = Math.sin(t * 14) * 0.25;
  ctx.fillStyle = c + '99'; ctx.strokeStyle = c;
  for (const s of [-1, 1]) {
    ctx.save(); ctx.rotate(s * (0.5 + aleteo));
    ctx.beginPath(); ctx.moveTo(0, -r * 0.3); ctx.quadraticCurveTo(s * r * 0.6, -r * 1.5, s * r * 1.3, -r * 1.2);
    ctx.quadraticCurveTo(s * r * 0.7, -r * 0.6, 0, -r * 0.3); ctx.fill(); ctx.lineWidth = Math.max(1, r * 0.04); ctx.stroke(); ctx.restore();
  }
  // cabeza alargada con crestas
  ctx.save(); ctx.rotate(-0.25);
  ctx.fillStyle = metal(ctx, r, '#b5c4bd', '#4f5f59', '#1d2623');
  ctx.beginPath(); ctx.ellipse(0, 0, r * 0.95, r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = c + 'aa'; ctx.lineWidth = Math.max(1, r * 0.05);
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * r * 0.22, -r * 0.45); ctx.quadraticCurveTo(i * r * 0.22 + r * 0.1, 0, i * r * 0.2, r * 0.45); ctx.stroke(); }
  // mandíbulas
  ctx.fillStyle = '#2a3431';
  ctx.beginPath(); ctx.moveTo(-r * 0.95, -r * 0.05); ctx.lineTo(-r * 1.35, -r * 0.25); ctx.lineTo(-r * 0.9, r * 0.12); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-r * 0.95, r * 0.08); ctx.lineTo(-r * 1.3, r * 0.3); ctx.lineTo(-r * 0.85, r * 0.25); ctx.fill();
  ojo(ctx, -r * 0.55, 0, r * 0.22, c, k);
  ctx.restore();
}

// 04 · Protector: cristal icosaédrico con escudo de panal
function protector(ctx, r, c, t, k, escudoFrac = 0) {
  brillo(ctx, 0, 0, r * 1.2, c, 0.55 + k * 0.4);
  ctx.save(); ctx.rotate(Math.sin(t * 0.6) * 0.3);
  const R = r * 0.9; const v = [];
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 - Math.PI / 2; v.push([Math.cos(a) * R, Math.sin(a) * R]); }
  const inn = [0, 2, 4].map((i) => [v[i][0] * 0.45, v[i][1] * 0.45]);
  ctx.fillStyle = 'rgba(143,216,240,.30)'; ctx.beginPath(); v.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(220,245,255,.9)'; ctx.lineWidth = Math.max(1, r * 0.045); ctx.stroke();
  ctx.beginPath(); inn.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.stroke();
  for (let i = 0; i < 6; i++) { const p = inn[Math.floor(((i + 1) % 6) / 2) % 3]; ctx.beginPath(); ctx.moveTo(v[i][0], v[i][1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); }
  ctx.restore();
  // núcleo
  ctx.save(); ctx.shadowColor = c; ctx.shadowBlur = r * (0.6 + k * 1.5);
  ctx.fillStyle = k > 0 ? '#ffffff' : '#ffe2a8'; ctx.beginPath(); ctx.arc(0, 0, r * (0.18 + k * 0.1), 0, Math.PI * 2); ctx.fill(); ctx.restore();
  // anillo dorado
  ctx.strokeStyle = c; ctx.lineWidth = Math.max(1, r * 0.05);
  ctx.beginPath(); ctx.ellipse(0, r * 0.1, r * 1.15, r * 0.28, 0, 0, Math.PI * 2); ctx.stroke();
  if (escudoFrac > 0) panal(ctx, r * 1.35, c, t, escudoFrac);
}

function panal(ctx, R, c, t, frac) {
  ctx.save(); ctx.globalAlpha *= 0.35 + 0.55 * frac;
  const h = R * 0.16;
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * 0.62 + i * 0.09 + Math.sin(t * 0.8) * 0.15;
    for (const fila of [0, 1]) {
      const rr = R - fila * h * 1.6; const aa = a + (fila ? 0.045 : 0);
      const x = Math.cos(aa) * rr, y = Math.sin(aa) * rr;
      ctx.beginPath();
      for (let j = 0; j <= 6; j++) { const b = (j / 6) * Math.PI * 2; const px = x + Math.cos(b) * h, py = y + Math.sin(b) * h; j ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.fillStyle = c + '55'; ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 1.2; ctx.stroke();
    }
  }
  ctx.restore();
}

// 05 · Defensor: esfera con anillos-escudo que giran
function defensor(ctx, r, c, t, k) {
  propulsor(ctx, -r * 0.3, r * 0.6, r * 0.12, r * 0.6, '#4FC3F7', t);
  propulsor(ctx, r * 0.3, r * 0.6, r * 0.12, r * 0.6, '#4FC3F7', t + 2);
  const anillo = (a0, delante) => {
    ctx.save(); ctx.lineCap = 'round';
    ctx.strokeStyle = c + (delante ? 'cc' : '55'); ctx.lineWidth = r * 0.22;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.15, r * 0.95, 0, a0, a0 + 1.6); ctx.stroke();
    ctx.strokeStyle = '#e9ddff'; ctx.lineWidth = Math.max(1, r * 0.04);
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.26, r * 1.06, 0, a0, a0 + 1.6); ctx.stroke(); ctx.restore();
  };
  const a1 = t * 2.2, a2 = -t * 1.7 + Math.PI;
  anillo(a1 + Math.PI, false);
  ctx.fillStyle = metal(ctx, r * 0.75); ctx.beginPath(); ctx.arc(0, 0, r * 0.75, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,.6)'; ctx.lineWidth = Math.max(1, r * 0.04);
  ctx.beginPath(); ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2); ctx.stroke();
  for (const s of [-1, 1]) { ctx.fillStyle = '#4FC3F7'; ctx.beginPath(); ctx.arc(s * r * 0.55, r * 0.2, r * 0.07, 0, Math.PI * 2); ctx.fill(); }
  ojo(ctx, 0, 0, r * 0.3, '#4FC3F7', k);
  anillo(a1, true); anillo(a2, true);
}

// Nodriza: nave pesada de mando (jefes)
function nodriza(ctx, r, c, t, k) {
  brillo(ctx, 0, -r * 0.4, r * 1.2, c, 0.45);
  // rayos del núcleo
  ctx.save(); ctx.globalAlpha = 0.35 + 0.2 * Math.sin(t * 3); ctx.fillStyle = c;
  ctx.beginPath(); ctx.moveTo(-r * 0.12, -r * 0.5); ctx.lineTo(r * 0.12, -r * 0.5); ctx.lineTo(r * 0.04, -r * 1.3); ctx.lineTo(-r * 0.04, -r * 1.3); ctx.fill(); ctx.restore();
  // casco inferior
  const casco = [[-1.25, 0.1], [-0.95, -0.32], [-0.35, -0.48], [0.35, -0.48], [0.95, -0.32], [1.25, 0.1], [0.85, 0.42], [-0.85, 0.42]];
  const g = ctx.createLinearGradient(0, -r * 0.5, 0, r * 0.45);
  g.addColorStop(0, '#9aa6b2'); g.addColorStop(0.5, '#4d5864'); g.addColorStop(1, '#1d242b');
  ctx.fillStyle = g; ctx.beginPath(); casco.forEach(([x, y], i) => (i ? ctx.lineTo(x * r, y * r) : ctx.moveTo(x * r, y * r))); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(10,15,20,.7)'; ctx.lineWidth = Math.max(1, r * 0.025); ctx.stroke();
  // cubierta superior
  const cub = [[-0.7, -0.3], [-0.4, -0.62], [0.4, -0.62], [0.7, -0.3], [0.45, -0.1], [-0.45, -0.1]];
  ctx.fillStyle = '#6c7884'; ctx.beginPath(); cub.forEach(([x, y], i) => (i ? ctx.lineTo(x * r, y * r) : ctx.moveTo(x * r, y * r))); ctx.closePath(); ctx.fill(); ctx.stroke();
  // paneles y ventanas
  ctx.fillStyle = c;
  for (let i = -3; i <= 3; i++) { ctx.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(t * 2 + i)); ctx.fillRect(i * r * 0.22 - r * 0.05, r * 0.05, r * 0.1, r * 0.06); }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(10,15,20,.55)';
  for (const x of [-0.6, -0.2, 0.2, 0.6]) { ctx.beginPath(); ctx.moveTo(x * r, -r * 0.3); ctx.lineTo(x * r * 1.1, r * 0.4); ctx.stroke(); }
  // núcleo
  ctx.save(); ctx.shadowColor = c; ctx.shadowBlur = r * (0.5 + k * 1.2);
  ctx.fillStyle = k > 0 ? '#ffffff' : c; ctx.beginPath(); ctx.ellipse(0, -r * 0.5, r * (0.2 + k * 0.08), r * 0.12, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  // cañones
  for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(s * r * 0.62, r * 0.32); ctx.rotate(s * -0.35);
    ctx.fillStyle = '#3a444e'; ctx.fillRect(-r * 0.07, 0, r * 0.14, r * 0.42);
    ctx.shadowColor = c; ctx.shadowBlur = r * (0.3 + k); ctx.fillStyle = k > 0 ? '#fff' : c;
    ctx.beginPath(); ctx.arc(0, r * 0.45, r * (0.07 + k * 0.08), 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  propulsor(ctx, -r * 0.4, r * 0.42, r * 0.1, r * 0.4, c, t);
  propulsor(ctx, r * 0.4, r * 0.42, r * 0.1, r * 0.4, c, t + 1);
}

const FORMAS = { sonda, platillo, biomeca, protector, defensor, nodriza };

// Dibuja un ovni. info: { forma, color }, opciones: { t, k (carga 0..1), golpe, escudoFrac }
export function dibujarOvni(ctx, x, y, r, info, { t = 0, k = 0, golpe = 0, escudoFrac = 0 } = {}) {
  const f = FORMAS[info.forma] || sonda;
  ctx.save(); ctx.translate(x, y);
  if (k > 0) { // aviso de disparo: anillo que se cierra
    ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = 0.25 + 0.6 * k; ctx.lineWidth = Math.max(2, r * 0.06);
    ctx.beginPath(); ctx.arc(0, 0, r * (2 - k), 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
  }
  const s3 = spriteOvni(info.forma, info.color);
  if (s3) {   // modelo 3D: halo de color, la nave girando y el destello del golpe
    brillo(ctx, 0, r * 0.35, r * 1.25, info.color, 0.35 + k * 0.4);
    dibujarSpriteOvni(ctx, s3, 0, 0, r * (info.forma === 'nodriza' ? 1.25 : 1), t, info.forma === 'nodriza' ? 0.12 : 0.35, golpe);
    if (k > 0) brillo(ctx, 0, 0, r * (0.5 + k * 0.6), '#ffffff', k * 0.8);
    if (escudoFrac > 0) panal(ctx, r * 1.4, info.forma === 'protector' ? info.color : '#FFB547', t, escudoFrac);
    ctx.restore(); return;
  }
  f(ctx, r, info.color, t, k, escudoFrac);
  if (info.forma !== 'protector' && escudoFrac > 0) panal(ctx, r * 1.4, '#FFB547', t, escudoFrac);
  if (golpe > 0) { ctx.globalAlpha = Math.min(0.6, golpe * 5); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
