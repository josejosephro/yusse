// CHISPAZO · pantallas, controles y recorrido completo del modo Solo.
import { ARMAS, TIPOS_ARMA, MEJORAS, MEJORA_MAX, precioMejora, EQUIPO, MOCHILA_MAX, PRECIO_MOCHILA, BLINDAJE_MAX,
  PRECIO_BLINDAJE, ZONAS, MISIONES, OBJETIVOS, ESTRELLAS, DRONES, JEFES, ALIAS_DRONES, primeraAparicion, nivelDesdeXp, xpParaNivel } from './datos.js?v=5';
import { dibujarOvni } from './ovnis.js?v=5';
import { dibujarArmaVista } from './arma3d.js?v=5';
import { iniciar3D, alCargar, iconoEquipo, precargar } from './tres3d.js?v=5';
import * as A from './almacen.js?v=5';
import * as S from './sensores.js?v=5';
import { crearJuego } from './motor.js?v=5';
import { iniciarAudio, setVolumen, sfx } from './audio.js?v=5';
import { encenderCamara, apagarCamara } from './camara.js?v=5';
import * as IA from './ia.js?v=5';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let actual = 'arranque';
let misionSel = null;       // misión elegida
let diariaHoy = null;       // misión del día cargada
let juego = null;
let frases = IA.FRASES;
let sinCamaraPartida = false;

// ---------- navegación ----------
function ir(id) {
  if (id === actual) return;
  $$('.pantalla').forEach((p) => p.classList.toggle('activa', p.id === id));
  actual = id;
  const r = { inicio: pintarInicio, campana: pintarCampana, arsenal: pintarTaller, records: pintarRecords, ajustes: pintarAjustes, archivo: pintarArchivo, permisos: () => misionSel && pintarArmaElegida() }[id];
  if (id !== 'archivo' && id !== 'permisos') pararMiniaturas();
  if (id !== 'arsenal') pararTaller();
  if (id === 'inicio') volverTaller = 'inicio';
  if (r) r();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ir]');
  if (b) { sfx.click(); ir(b.dataset.ir); }
});

function toast(t, ms = 2200) {
  const el = $('#toast'); el.textContent = t; el.classList.add('ver');
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('ver'), ms);
}

// ---------- arranque e inicio ----------
$('#btn-entrar').addEventListener('click', () => { iniciarAudio(); setVolumen(A.ajustes().volumen); sfx.click(); ir('inicio'); });
$('#btn-jugar').addEventListener('click', () => { sfx.click(); ir('modos'); });

function pintarInicio() {
  const p = A.perfil(); const n = A.nivel();
  $('#ini-alias').textContent = p.alias;
  $('#ini-nivel').textContent = `Nivel ${n}`;
  $('#ini-voltios').textContent = p.voltios;
  const base = xpParaNivel(n), sig = xpParaNivel(n + 1);
  $('#ini-xp').style.width = `${Math.min(100, ((p.xp - base) / (sig - base)) * 100)}%`;
  const hechas = Object.keys(p.misiones).length;
  $('#ini-progreso').textContent = hechas ? `Campaña: ${hechas}/${MISIONES.length} misiones · ${A.totalEstrellas()} ⭐` : 'Hay ovnis sobre tu salón. Ve a por ellos.';
}

$('#btn-alias').addEventListener('click', () => { $('#in-alias').value = A.perfil().alias; $('#modal-alias').hidden = false; $('#in-alias').focus(); });
$('#btn-alias-ok').addEventListener('click', () => { A.setAlias($('#in-alias').value); $('#modal-alias').hidden = true; pintarInicio(); });

// ---------- campaña ----------
function estrellasTxt(n) { return '★'.repeat(n) + '☆'.repeat(3 - n); }

function pintarCampana() {
  const p = A.perfil();
  $('#camp-estrellas').textContent = `${A.totalEstrellas()}/${MISIONES.length * 3} ★`;
  $('#zonas').innerHTML = ZONAS.map((z, zi) => {
    const ms = MISIONES.map((m, i) => ({ m, i })).filter((x) => x.m.zona === zi);
    return `<div class="zona"><h3>${esc(z.nombre)}</h3><p>${esc(z.desc)}</p><div class="misiones">${ms.map(({ m, i }) => {
      const est = p.misiones[m.id] || 0; const libre = A.misionDesbloqueada(i);
      return `<button class="mision ${m.objetivo === 'jefe' ? 'jefe' : ''} ${libre ? '' : 'bloq'} ${est ? 'hecha' : ''}" data-mision="${m.id}">
        <span class="num">${m.objetivo === 'jefe' ? '👑' : (i % 6) + 1}</span><span class="tit">${esc(m.titulo)}</span>
        <span class="est">${libre ? estrellasTxt(est) : '🔒'}</span></button>`;
    }).join('')}</div></div>`;
  }).join('');
  pintarDiaria();
}

async function pintarDiaria() {
  const el = $('#diaria');
  const hoy = new Date().toISOString().slice(0, 10);
  if (!diariaHoy || !diariaHoy.id.endsWith(hoy)) {
    el.innerHTML = `<div class="tarjeta-diaria"><span class="etiqueta">Misión del día</span><b class="cargando">Preparando la misión de hoy…</b></div>`;
    diariaHoy = await IA.misionDelDia();
  }
  const p = A.perfil(); const hecha = p.diaria && p.diaria.fecha === hoy && p.diaria.superada;
  el.innerHTML = `<button class="tarjeta-diaria" id="btn-diaria">
    <span class="etiqueta">Misión del día ${diariaHoy.fuente === 'ia' ? '· escrita por IA' : ''}</span>
    <b>${esc(diariaHoy.titulo)}</b>
    <small>${esc(OBJETIVOS[diariaHoy.objetivo])} · ${esc(ZONAS[diariaHoy.zona]?.nombre || '')} · ${hecha ? '✅ Superada hoy' : '+400 ⚡ si la superas'}</small>
  </button>`;
  $('#btn-diaria').addEventListener('click', () => abrirMision(diariaHoy));
}

$('#zonas').addEventListener('click', (e) => {
  const b = e.target.closest('[data-mision]'); if (!b) return;
  sfx.click(); abrirMision(MISIONES.find((m) => m.id === b.dataset.mision));
});

// ---------- archivo de ovnis ----------
let miniRaf = 0;
function pararMiniaturas() { cancelAnimationFrame(miniRaf); miniRaf = 0; }
function animarMiniaturas(lienzos) {
  const t0 = performance.now();
  const paso = (ahora) => {
    const t = (ahora - t0) / 1000;
    for (const c of lienzos) {
      if (!c.isConnected) continue;
      const g = c.getContext('2d'); const info = DRONES[c.dataset.ovni] || JEFES[c.dataset.ovni];
      g.clearRect(0, 0, c.width, c.height);
      if (info) dibujarOvni(g, c.width / 2, c.height / 2 + Math.sin(t * 2) * c.height * 0.02, c.width * (info.jefe ? 0.3 : 0.28), info, { t, k: 0, golpe: 0, escudoFrac: info.escudo ? 1 : 0 });
    }
    miniRaf = requestAnimationFrame(paso);
  };
  miniRaf = requestAnimationFrame(paso);
}
function pintarArchivo() {
  const lista = [...Object.keys(DRONES), ...Object.keys(JEFES)];
  const idx = (id) => MISIONES.findIndex((m) => m.id === id);
  $('#ovnis-lista').innerHTML = lista.map((t) => {
    const info = DRONES[t] || JEFES[t];
    const mid = DRONES[t] ? primeraAparicion(t) : (MISIONES.find((m) => m.jefe === t) || {}).id;
    const visto = mid ? A.misionDesbloqueada(idx(mid)) : true;
    return `<article class="ovni-ficha ${visto ? '' : 'bloqueado'}"><span class="ovni-num">${esc(info.num)}</span>
      <canvas data-ovni="${t}" width="240" height="240"></canvas>
      <div class="clase" style="color:${info.color}">${esc(info.clase)}</div><h3>${visto ? esc(info.nombre) : 'Desconocido'}</h3>
      <p>${visto ? esc(info.desc) : `Aparece en «${esc((MISIONES[idx(mid)] || {}).titulo || '?')}».`}</p></article>`;
  }).join('');
  pararMiniaturas(); animarMiniaturas($$('#ovnis-lista canvas'));
}

// ---------- preparación de la misión ----------
function abrirMision(m) {
  misionSel = m;
  $('#perm-titulo').textContent = m.diaria ? 'Misión del día' : `${ZONAS[m.zona].nombre}`;
  const tipos = new Set(); m.oleadas.flat().forEach((g) => tipos.add(ALIAS_DRONES[g.tipo] || g.tipo));
  if (m.jefe) tipos.add(m.jefe);
  const fichas = [...tipos].filter((t) => DRONES[t] || JEFES[t]).map((t) => {
    const info = DRONES[t] || JEFES[t]; const nuevo = !m.diaria && (JEFES[t] || primeraAparicion(t) === m.id);
    return `<span class="enemigo"><canvas data-ovni="${t}" width="68" height="68"></canvas>${esc(info.nombre)}${nuevo ? ' <b>NUEVO</b>' : ''}</span>`;
  }).join('');
  $('#perm-brief').innerHTML = `<span class="obj">${esc(OBJETIVOS[m.objetivo])}${m.tiempo ? ` · ${m.tiempo} s` : ''}</span>
    <h2>${esc(m.titulo)}</h2><p>${esc(m.brief)}</p>
    <div class="enemigos">${fichas}</div>${m.elite ? '<p><b>Modo élite</b>: ovnis más duros.</p>' : ''}
    <ul>
    ${m.diaria ? '' : ESTRELLAS.map((e, i) => `<li>${'★'.repeat(i + 1)} ${esc(e)}</li>`).join('')}</ul>`;
  pararMiniaturas(); animarMiniaturas($$('#perm-brief canvas[data-ovni]'));
  pintarArmaElegida();
  const aj = A.ajustes();
  $('#btn-listo').textContent = aj.sinCamara ? '¡A jugar!' : 'Activar y calibrar';
  $('#btn-sin-camara').hidden = aj.sinCamara;
  $('#perm-nota').textContent = window.isSecureContext ? '' : 'Ojo: para usar la cámara y los sensores, abre el juego con la dirección https que te da el ordenador.';
  ir('permisos');
}
$('#perm-volver').addEventListener('click', () => ir('campana'));

// Siluetas de las armas (lista del taller y permiso de misión). Se repintan cuando llega su modelo 3D.
function pintarContornos() {
  $$('canvas[data-contorno]').forEach((c) => {
    const g = c.getContext('2d'); const x = ARMAS.find((y) => y.id === c.dataset.contorno); if (!x) return;
    g.clearRect(0, 0, c.width, c.height);
    dibujarArmaVista(g, c.width, c.height, x, { giro: Math.PI / 2, inclina: 0, contorno: true, fondo: '#070D14', grosor: 1.6 });
  });
}
// Iconos 3D del equipo (granada, cohete y cegadora) en el taller y en los botones de la partida
function ponerIconosEquipo() {
  $$('[data-eqico]').forEach((el) => {
    if (el.querySelector('canvas')) return;
    const ic = iconoEquipo(el.dataset.eqico, 96); if (!ic) return;
    const c = document.createElement('canvas'); c.width = c.height = 96; c.getContext('2d').drawImage(ic, 0, 0);
    el.textContent = ''; el.appendChild(c);
  });
}
let repintarPendiente = false;
alCargar(() => {
  if (repintarPendiente) return; repintarPendiente = true;
  requestAnimationFrame(() => { repintarPendiente = false; pintarContornos(); ponerIconosEquipo(); });
});
iniciar3D().then(() => precargar(['granada', 'cohete', 'cegadora']));

function pintarArmaElegida() {
  const p = A.perfil();
  const a = A.armaFinal(p.armaEquipada);
  $('#perm-arma').innerHTML = `<canvas id="perm-arma-dib" width="240" height="120"></canvas>
    <div><small>Arma</small><b>${esc(a.nombre)}</b><small>«${esc(a.alias || '')}» · ${esc(TIPOS_ARMA[a.tipo])}</small></div>
    <button class="arm-btn peq" id="btn-cambiar-arma">Cambiar</button>`;
  $('#perm-arma-dib').dataset.contorno = a.id;
  pintarContornos();
  $('#btn-cambiar-arma').addEventListener('click', () => { sfx.click(); volverTaller = 'permisos'; armaVista = p.armaEquipada; pestana = 'armas'; $$('.pest').forEach((x) => x.classList.toggle('activa', x.dataset.pest === 'armas')); ir('arsenal'); });
}

$('#btn-listo').addEventListener('click', async () => {
  iniciarAudio(); setVolumen(A.ajustes().volumen);
  const sinCam = A.ajustes().sinCamara;
  await empezarPartida(sinCam);
});
$('#btn-sin-camara').addEventListener('click', async () => { iniciarAudio(); await empezarPartida(true); });

async function empezarPartida(sinCam) {
  sinCamaraPartida = sinCam;
  const boton = $('#btn-listo'); boton.disabled = true;
  let sensoresOk = false, camOk = false;
  if (!sinCam) {
    sensoresOk = await S.pedirSensores();
    camOk = await encenderCamara($('#video'));
    if (!camOk) { toast('No he podido usar la cámara. Juegas con fondo virtual.'); sinCamaraPartida = true; }
  } else {
    sensoresOk = await S.pedirSensores();
  }
  if (!sensoresOk) S.forzarTactil();
  boton.disabled = false;
  $('#video').style.display = sinCamaraPartida ? 'none' : 'block';
  ir('partida');
  montarJuego(sensoresOk);
  if (A.ajustes().locutor) IA.frasesLocutor(misionSel).then((f) => { frases = f; }).catch(() => {});
}

// ---------- partida ----------
let hudPrev = {};
function montarJuego(conSensores) {
  if (juego) juego.destruir();
  const aj = A.ajustes();
  S.configurar({ suave: aj.suavizado, sens: aj.sensibilidad });
  const mision = misionSel;
  const arma = A.armaFinal(A.perfil().armaEquipada);
  hudPrev = {};
  $('#hud-abajo').classList.toggle('zurdo', !!aj.zurdo);
  $('#hud-arma-nombre').textContent = arma.nombre;
  $('#hud-jefe').hidden = true;
  $('#btn-zoom').classList.remove('on');
  juego = crearJuego({
    canvas: $('#lienzo'), mision, arma, cargas: A.cargasEquipo(), blindaje: A.perfil().blindaje, ajustes: aj,
    conFondo: sinCamaraPartida, alEvento: evento,
  });
  window.__chispazo.juego = juego;
  // calibrado
  const cal = $('#calibrar');
  cal.classList.add('ver');
  cal.querySelector('p').textContent = conSensores
    ? 'Ponte de pie, sujeta el móvil delante de ti y mira al frente. Para apuntar, gira con el móvil.'
    : 'Sin sensores de movimiento: arrastra el dedo (o el ratón) para girar. En ordenador: flechas, espacio para disparar.';
  S.calibrar();
}

$('#btn-calibrar').addEventListener('click', () => {
  S.calibrar(); $('#calibrar').classList.remove('ver'); sfx.oleada(); juego.iniciar();
});

function evento(tipo, dato) {
  if (tipo === 'hud') return pintarHud(dato);
  if (tipo === 'aviso') return aviso(dato);
  if (tipo === 'jefe') { $('#hud-jefe').hidden = false; $('#hud-jefe-nombre').textContent = dato; return; }
  if (tipo === 'frase') return decir(dato);
  if (tipo === 'fin') return finPartida(dato);
}

function aviso(t) { const el = $('#aviso'); el.textContent = t; el.classList.add('ver'); clearTimeout(aviso.t); aviso.t = setTimeout(() => el.classList.remove('ver'), 1800); }

let ultimaFrase = 0;
function decir(clave) {
  if (!A.ajustes().locutor) return;
  const ahora = performance.now();
  if (clave !== 'victoria' && clave !== 'derrota' && ahora - ultimaFrase < 3500) return;
  ultimaFrase = ahora;
  const lista = frases[clave] || IA.FRASES[clave] || [];
  if (!lista.length) return;
  const t = lista[Math.floor(Math.random() * lista.length)];
  $('#locutor').innerHTML = `<span>${esc(t)}</span>`;
}

function setTxt(id, v) { if (hudPrev[id] !== v) { hudPrev[id] = v; $(id).textContent = v; } }
function setW(id, frac) { const v = Math.round(Math.max(0, Math.min(1, frac)) * 1000) / 10; if (hudPrev[id] !== v) { hudPrev[id] = v; $(id).style.width = v + '%'; } }

function pintarHud(st) {
  setW('#hud-vida', st.vida / st.vidaMax); setW('#hud-escudo', st.escudo / st.escudoMax);
  const baja = st.vida / st.vidaMax < 0.3; if (hudPrev.baja !== baja) { hudPrev.baja = baja; $('.barra-v.vida').classList.toggle('baja', baja); }
  setTxt('#hud-puntos', String(st.puntos));
  let obj = '';
  const m = misionSel;
  if (m.objetivo === 'aguantar') obj = `Aguanta ${Math.max(0, Math.ceil(st.tiempoLimite - st.t))} s`;
  else if (m.objetivo === 'jefe') obj = 'Derriba al jefe';
  else obj = `Oleada ${st.oleada}/${st.oleadas} · ${st.drones.length + st.cola.length} ovnis`;
  if (st.bateria) obj += ` · Batería ${Math.ceil(st.bateria.vida / st.bateria.max * 100)}%`;
  setTxt('#hud-objetivo', obj);
  setTxt('#hud-multi', st.multi > 1 ? `x${st.multi.toFixed(2).replace(/\.?0+$/, '')}` : '');
  const mun = st.recargando > 0 ? 'Recargando pilas…' : `${st.municion} / ${st.cargador}`;
  setTxt('#hud-municion', mun);
  const vacio = st.municion === 0 && st.recargando <= 0; if (hudPrev.vacio !== vacio) { hudPrev.vacio = vacio; $('#hud-municion').classList.toggle('vacio', vacio); }
  for (const k of Object.keys(EQUIPO)) {
    const n = st.cargas[k] || 0;
    if (hudPrev['eq' + k] !== n) { hudPrev['eq' + k] = n; const b = $(`.eq[data-eq="${k}"]`); b.querySelector('i').textContent = n; b.classList.toggle('vacio', n <= 0); }
  }
  if (st.jefe) setW('#hud-jefe-vida', (st.jefe.vida + st.jefe.escudo) / (st.jefe.vidaMax + st.jefe.escudoMax));
  if (juego) juego.radar($('#radar'));
}

// controles táctiles
const fuego = $('#btn-fuego');
fuego.addEventListener('pointerdown', (e) => { e.preventDefault(); fuego.setPointerCapture(e.pointerId); fuego.classList.add('on'); juego && juego.gatillo(true); });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => fuego.addEventListener(ev, () => { fuego.classList.remove('on'); juego && juego.gatillo(false); }));
$('#btn-zoom').addEventListener('click', () => { if (!juego) return; juego.alternarZoom(); $('#btn-zoom').classList.toggle('on', juego.st.zoom); });
$('#btn-recargar').addEventListener('click', () => juego && juego.recargar());
$$('.eq').forEach((b) => b.addEventListener('click', () => { if (juego && !juego.usarEquipo(b.dataset.eq)) toast('No te quedan'); }));

// arrastrar para girar (si no hay sensores) — también toque corto en la pantalla para disparar
const lienzo = $('#lienzo');
let arrastre = null;
lienzo.addEventListener('pointerdown', (e) => { arrastre = { x: e.clientX, y: e.clientY, t: performance.now(), mov: 0 }; lienzo.setPointerCapture(e.pointerId); });
lienzo.addEventListener('pointermove', (e) => {
  if (!arrastre || !juego) return;
  const dx = e.clientX - arrastre.x, dy = e.clientY - arrastre.y;
  arrastre.x = e.clientX; arrastre.y = e.clientY; arrastre.mov += Math.abs(dx) + Math.abs(dy);
  if (!S.usaSensores()) S.arrastrar(dx, dy, juego.pxPorRad());
});
lienzo.addEventListener('pointerup', () => {
  if (arrastre && juego && arrastre.mov < 8 && performance.now() - arrastre.t < 250 && S.usaSensores()) { juego.gatillo(true); setTimeout(() => juego && juego.gatillo(false), 60); }
  arrastre = null;
});

// teclado (ordenador)
window.addEventListener('keydown', (e) => {
  if (actual !== 'partida' || !juego) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'a', 'd', 'w', 's'].includes(k)) { S.tecla(k, true); e.preventDefault(); }
  if (k === ' ') { if (!e.repeat) juego.gatillo(true); e.preventDefault(); }
  if (k === 'r') juego.recargar();
  if (k === 'z' && !e.repeat) { juego.alternarZoom(); $('#btn-zoom').classList.toggle('on', juego.st.zoom); }
  if (k === '1') juego.usarEquipo('granada');
  if (k === '2') juego.usarEquipo('cohete');
  if (k === '3') juego.usarEquipo('cegadora');
  if (k === 'Escape' || k === 'p') pausar();
});
window.addEventListener('keyup', (e) => {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  S.tecla(k, false);
  if (k === ' ' && juego) juego.gatillo(false);
});

// pausa
function pausar() { if (!juego || juego.st.terminado || $('#calibrar').classList.contains('ver')) return; juego.pausar(); $('#pausa').hidden = false; }
$('#btn-pausa').addEventListener('click', pausar);
$('#btn-seguir').addEventListener('click', () => { $('#pausa').hidden = true; juego.reanudar(); });
$('#btn-recalibrar').addEventListener('click', () => { const antes = S.getVista().yaw; S.calibrar(); juego.rotarMundo(-antes); $('#pausa').hidden = true; juego.reanudar(); toast('Mira recentrada'); });
$('#btn-salir').addEventListener('click', () => { $('#pausa').hidden = true; juego.rendirse(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && actual === 'partida') pausar(); });

// ---------- resultado ----------
let ultimoResultado = null;
function finPartida(r) {
  const m = misionSel;
  apagarCamara($('#video'));
  const rec = A.registrarPartida({ ...r, misionId: m.id, titulo: m.titulo, zona: m.zona, diaria: !!m.diaria });
  ultimoResultado = { r, rec };
  if (juego) { juego.destruir(); juego = null; }
  ir('resultado');
  $('#res-titulo').textContent = r.victoria ? '¡ZONA LIMPIA!' : 'TE HAN FRITO';
  $('#res-titulo').className = 'res-titulo ' + (r.victoria ? 'gana' : 'pierde');
  $('#res-estrellas').innerHTML = m.diaria ? '' : [0, 1, 2].map((i) => `<span class="${i < r.estrellas ? '' : 'off'}">⭐</span>`).join('') + `<small>${esc(r.victoria ? ESTRELLAS.filter((_, i) => i < r.estrellas).join(' · ') : 'Sin estrellas esta vez')}</small>`;
  $('#res-datos').innerHTML = [
    ['Puntos', r.puntos], ['Precisión', Math.round(r.precision * 100) + '%'], ['Bajas', r.bajas],
    ['Vida', Math.round(r.vidaPct * 100) + '%'], ['Tiempo', r.tiempo + ' s'], ['Disparos', r.disparos],
  ].map(([k, v]) => `<div><b>${esc(v)}</b><small>${k}</small></div>`).join('');
  $('#res-recompensa').textContent = `+${rec.voltios} ⚡  ·  +${rec.xp} de experiencia${rec.primera ? '  ·  ¡bonus por primera vez!' : ''}${rec.subeNivel ? `  ·  ¡Nivel ${rec.nivel}!` : ''}`;
  const idx = MISIONES.findIndex((x) => x.id === m.id);
  const sig = MISIONES[idx + 1];
  $('#btn-siguiente').hidden = !(r.victoria && sig && !m.diaria);
  $('#ent-texto').textContent = 'Analizando tu partida…'; $('#ent-texto').classList.add('cargando'); $('#ent-fuente').textContent = '';
  const resumen = { ...r, titulo: m.titulo, zona: ZONAS[m.zona]?.nombre, arma: A.arma(r.armaId)?.nombre };
  IA.entrenador(resumen).then((c) => {
    $('#ent-texto').textContent = c.texto; $('#ent-texto').classList.remove('cargando');
    $('#ent-fuente').textContent = c.fuente === 'ia' ? 'con IA' : '';
  });
}
$('#btn-otra').addEventListener('click', () => abrirMision(misionSel));
$('#btn-siguiente').addEventListener('click', () => { const i = MISIONES.findIndex((x) => x.id === misionSel.id); abrirMision(MISIONES[i + 1]); });

// ---------- taller ----------
let pestana = 'armas';
$$('.pest').forEach((b) => b.addEventListener('click', () => { pestana = b.dataset.pest; $$('.pest').forEach((x) => x.classList.toggle('activa', x === b)); pintarTaller(); }));

const MAXS = { dano: 150, cadencia: 20, cargador: 100, recarga: 3.2 };
let armaVista = null;      // arma que se está mirando en el taller
let volverTaller = 'inicio';
let rafTaller = 0;
function pararTaller() { cancelAnimationFrame(rafTaller); rafTaller = 0; }
const ICONOS_MEJORA = { dano: '✹', cargador: '▮▮', recarga: '↻', cadencia: '≫' };

function barrasStats(base, fin) {
  const filas = [
    ['Daño', (base.dano * (base.perdigones || 1)) / MAXS.dano, (fin.dano * (fin.perdigones || 1)) / MAXS.dano],
    ['Cadencia', base.cadencia / MAXS.cadencia, fin.cadencia / MAXS.cadencia],
    ['Precisión', 1 - Math.min(1, base.dispersion / 0.1), 1 - Math.min(1, fin.dispersion / 0.1)],
    ['Cargador', base.cargador / MAXS.cargador, fin.cargador / MAXS.cargador],
    ['Recarga', 1 - base.recarga / MAXS.recarga, 1 - fin.recarga / MAXS.recarga],
  ];
  return filas.map(([k, v0, v1]) => {
    const a = Math.max(0.04, Math.min(1, v0)), b = Math.max(a, Math.min(1, v1));
    const seg = Math.round(a * 10);
    return `<div class="arm-fila"><span>${k}</span><div class="arm-barra">
      <div class="arm-seg">${Array.from({ length: 10 }, (_, i) => `<i class="${i < seg ? 'on' : ''}"></i>`).join('')}</div>
      <div class="arm-linea" style="width:${(b * 100).toFixed(1)}%"></div><b class="arm-marca" style="left:${(b * 100).toFixed(1)}%"></b></div></div>`;
  }).join('');
}

function pintarTaller() {
  const p = A.perfil(); $('#ars-voltios').textContent = p.voltios;
  $('#arsenal .volver').dataset.ir = volverTaller;
  const n = A.nivel();
  pararTaller();
  if (pestana === 'armas') {
    if (!armaVista || !ARMAS.some((x) => x.id === armaVista)) armaVista = p.armaEquipada;
    const base = ARMAS.find((x) => x.id === armaVista);
    const tiene = p.armas.includes(base.id); const fin = tiene ? A.armaFinal(base.id) : base;
    const equipada = p.armaEquipada === base.id;
    const m = p.mejoras[base.id] || {};
    let req;
    if (equipada) req = ['✔', 'Equipada'];
    else if (tiene) req = ['✔', 'En tu arsenal'];
    else if (n < base.nivel) req = ['🔒', `Desbloquea al llegar al nivel ${base.nivel}`];
    else req = ['🔒', `Disponible por ${base.precio} ⚡`];
    let accion;
    if (equipada) accion = volverTaller === 'permisos' ? '<button class="arm-btn" data-listo="1">Usar esta arma ›</button>' : '<span class="arm-btn apagado">Equipada</span>';
    else if (tiene) accion = `<button class="arm-btn" data-equipar="${base.id}">Equipar</button>`;
    else if (n < base.nivel) accion = `<span class="arm-btn apagado">🔒 Nivel ${base.nivel}</span>`;
    else accion = `<button class="arm-btn" data-comprar="${base.id}" ${p.voltios < base.precio ? 'disabled' : ''}>Comprar · ${base.precio} ⚡</button>`;
    $('#ars-lista').innerHTML = `<div class="arm">
      <div class="arm-ruta">Arsenal / <b>${esc(TIPOS_ARMA[base.tipo])}</b></div>
      <div class="arm-escena"><canvas id="arm-render" width="760" height="420"></canvas></div>
      <div class="arm-lista">${ARMAS.map((x) => {
        const t = p.armas.includes(x.id);
        return `<button class="arm-carta ${x.id === base.id ? 'sel' : ''}" data-ver="${x.id}">
          <canvas data-contorno="${x.id}" width="220" height="120"></canvas>
          ${p.armaEquipada === x.id ? '<em class="ok">✔</em>' : (t ? '' : '<em>🔒</em>')}<small>${esc(x.nombre)}</small></button>`;
      }).join('')}</div>
      <h3 class="arm-nombre">${esc(base.nombre)}</h3>
      <div class="arm-alias">«${esc(base.alias || '')}» · ${esc(TIPOS_ARMA[base.tipo])}${base.zoom >= 3 ? ` · mirilla x${base.zoom}` : ''}</div>
      <div class="arm-req"><span>${req[0]}</span><b>${esc(req[1])}</b></div>
      <p class="arm-desc">${esc(base.desc)}</p>
      <div class="arm-stats">${barrasStats(base, fin)}</div>
      <div class="arm-sub">${tiene ? 'Mejoras del taller' : 'Arma no comprada'}</div>
      <div class="arm-slots">${Object.entries(MEJORAS).map(([k, mj]) => {
        const lv = m[k] || 0; const max = lv >= MEJORA_MAX; const precio = precioMejora(base, lv);
        if (!tiene) return `<div class="arm-slot bloq"><i>${ICONOS_MEJORA[k]}</i><small>${mj.nombre}</small><em>🔒</em></div>`;
        return `<button class="arm-slot" data-mejorar="${base.id}" data-clave="${k}" ${max || p.voltios < precio ? 'disabled' : ''}>
          <i>${ICONOS_MEJORA[k]}</i><small>${mj.nombre}</small><span class="puntitos">${'●'.repeat(lv)}${'○'.repeat(MEJORA_MAX - lv)}</span>
          <b>${max ? 'Máx.' : precio + ' ⚡'}</b></button>`;
      }).join('')}</div>
      <div class="arm-accion">${accion}</div>
    </div>`;
    pintarContornos();
    { const l = $('#ars-lista .arm-lista'), c = $('#ars-lista .arm-carta.sel'); if (l && c) l.scrollLeft = c.offsetLeft - l.clientWidth / 2 + c.clientWidth / 2; }
    const lienzo = $('#arm-render'); const g = lienzo.getContext('2d'); const t0 = performance.now();
    const paso = (ahora) => {
      if (!lienzo.isConnected) return;
      g.clearRect(0, 0, lienzo.width, lienzo.height);
      dibujarArmaVista(g, lienzo.width, lienzo.height, base, { t: (ahora - t0) / 1000 });
      rafTaller = requestAnimationFrame(paso);
    };
    rafTaller = requestAnimationFrame(paso);
  } else {
    const c = A.cargasEquipo();
    $('#ars-lista').innerHTML = `
      ${Object.entries(EQUIPO).map(([k, e]) => `<div class="arma-ficha"><header><b><span class="eq-ico" data-eqico="${k}">${e.icono}</span> ${esc(e.nombre)}</b><small>${c[k]} por misión</small></header><p>${esc(e.desc)}</p></div>`).join('')}
      <div class="arma-ficha"><header><b>🎒 Mochila</b><span class="puntitos">${'●'.repeat(p.mochila)}${'○'.repeat(MOCHILA_MAX - p.mochila)}</span></header>
        <p>Una carga más de cada equipo especial por misión.</p>
        <div class="acciones">${p.mochila >= MOCHILA_MAX ? '<span class="btn btn-sec" style="pointer-events:none">Al máximo</span>' : `<button class="btn btn-principal" id="btn-mochila" ${p.voltios < PRECIO_MOCHILA[p.mochila] ? 'disabled' : ''}>Mejorar · ${PRECIO_MOCHILA[p.mochila]} ⚡</button>`}</div></div>
      <div class="arma-ficha"><header><b>🛡️ Blindaje</b><span class="puntitos">${'●'.repeat(p.blindaje)}${'○'.repeat(BLINDAJE_MAX - p.blindaje)}</span></header>
        <p>+20 de vida por nivel.</p>
        <div class="acciones">${p.blindaje >= BLINDAJE_MAX ? '<span class="btn btn-sec" style="pointer-events:none">Al máximo</span>' : `<button class="btn btn-principal" id="btn-blindaje" ${p.voltios < PRECIO_BLINDAJE[p.blindaje] ? 'disabled' : ''}>Mejorar · ${PRECIO_BLINDAJE[p.blindaje]} ⚡</button>`}</div></div>`;
    ponerIconosEquipo();
    $('#btn-mochila')?.addEventListener('click', () => { if (A.comprarMochila() === 'ok') { sfx.recarga(); toast('¡Mochila mejorada!'); } pintarTaller(); });
    $('#btn-blindaje')?.addEventListener('click', () => { if (A.comprarBlindaje() === 'ok') { sfx.recarga(); toast('¡Blindaje mejorado!'); } pintarTaller(); });
  }
}
$('#ars-lista').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.ver) { armaVista = b.dataset.ver; sfx.click(); pintarTaller(); return; }
  if (b.dataset.listo) { sfx.click(); ir('permisos'); return; }
  if (b.dataset.equipar) { A.equipar(b.dataset.equipar); sfx.click(); toast('Equipada'); }
  if (b.dataset.comprar) { const r = A.comprarArma(b.dataset.comprar); if (r === 'ok') { sfx.recarga(); toast('¡Nueva arma! Ya la llevas equipada.'); } else toast(r === 'nivel' ? 'Te falta nivel' : 'Te faltan voltios'); }
  if (b.dataset.mejorar) { const r = A.mejorar(b.dataset.mejorar, b.dataset.clave); if (r === 'ok') { sfx.recarga(); toast('¡Mejorada!'); } }
  if (b.dataset.equipar || b.dataset.comprar || b.dataset.mejorar) pintarTaller();
});

// ---------- récords ----------
function pintarRecords() {
  const ps = A.partidas(); const p = A.perfil();
  const mejor = ps.reduce((m, x) => Math.max(m, x.puntos), 0);
  const disp = ps.reduce((s, x) => s + x.disparos, 0), ac = ps.reduce((s, x) => s + x.aciertos, 0);
  const bajas = ps.reduce((s, x) => s + x.bajas, 0);
  $('#rec-lista').innerHTML = `<div class="rec-resumen">
      <div><b>${mejor}</b><small>Mejor puntuación</small></div>
      <div><b>${A.totalEstrellas()}</b><small>Estrellas de ${MISIONES.length * 3}</small></div>
      <div><b>${bajas}</b><small>Ovnis derribados</small></div>
      <div><b>${disp ? Math.round(ac / disp * 100) : 0}%</b><small>Precisión media</small></div>
      <div><b>${ps.filter((x) => x.victoria).length}/${ps.length}</b><small>Victorias</small></div>
      <div><b>${nivelDesdeXp(p.xp)}</b><small>Nivel</small></div>
    </div>
    <h3 style="color:var(--ambar);margin:6px 0 10px">Últimas partidas</h3>
    ${ps.length ? ps.map((x) => `<div class="fila-partida ${x.victoria ? '' : 'perdida'}"><div><b>${esc(x.titulo)}</b><small>${new Date(x.fecha).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })} · ${esc(A.arma(x.armaId)?.nombre || '')}</small></div>
      <div style="text-align:right"><b>${x.puntos}</b><small>${x.victoria ? '★'.repeat(x.estrellas) || '✔' : '✖'} · ${Math.round(x.precision * 100)}%</small></div></div>`).join('') : '<p class="nota">Aún no has jugado. ¡Al salón!</p>'}`;
}

// ---------- ajustes ----------
function pintarAjustes() {
  const aj = A.ajustes();
  $$('[data-aj]').forEach((el) => { const k = el.dataset.aj; if (el.type === 'checkbox') el.checked = !!aj[k]; else el.value = aj[k]; });
  $('#aj-ia').textContent = 'Comprobando…';
  IA.hayIA().then((ok) => {
    $('#aj-ia').textContent = ok
      ? '✅ Conectada con tu cuenta de Claude: misión del día, entrenador y locutor con IA.'
      : 'Sin IA ahora mismo: el juego usa sus propias misiones y consejos. Para activarla, ejecuta CONECTAR-IA en tu ordenador.';
  });
}
$$('[data-aj]').forEach((el) => el.addEventListener('change', () => {
  const k = el.dataset.aj; const v = el.type === 'checkbox' ? el.checked : parseFloat(el.value);
  A.setAjuste(k, v); if (k === 'volumen') { iniciarAudio(); setVolumen(v); sfx.click(); }
}));
$('#btn-borrar').addEventListener('click', () => { if (confirm('¿Seguro? Se borran armas, voltios y estrellas.')) { A.borrarTodo(); toast('Progreso borrado'); pintarAjustes(); } });

// ---------- instalación ----------
if ('serviceWorker' in navigator && window.isSecureContext && !new URLSearchParams(location.search).has('sinsw')) {
  const habiaControl = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => r.update()).catch(() => {});
  // si llega una versión nueva del juego, recarga una vez (salvo en mitad de una partida)
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!habiaControl || sessionStorage.getItem('chispazo-recargado')) return;
    if (actual === 'partida') return;
    sessionStorage.setItem('chispazo-recargado', '1'); location.reload();
  });
}

// Ganchos para las pruebas automáticas
window.__chispazo = { A, S, ir, abrirMision, empezarPartida, MISIONES, juego: null, get actual() { return actual; } };
