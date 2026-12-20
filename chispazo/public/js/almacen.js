// Perfil, ajustes y récords guardados en el propio móvil.
import { ARMAS, MEJORAS, MEJORA_MAX, precioMejora, EQUIPO, MOCHILA_MAX, PRECIO_MOCHILA,
  BLINDAJE_MAX, PRECIO_BLINDAJE, nivelDesdeXp, MISIONES } from './datos.js?v=3';

const CLAVE = 'chispazo.v1';

const ALIAS = ['Rayo Torero', 'Chispa Loca', 'La Bombilla', 'Voltio Fino', 'Cable Pelado', 'Pila Gorda', 'Enchufe Veloz'];

function nuevo() {
  return {
    perfil: {
      alias: ALIAS[Math.floor(Math.random() * ALIAS.length)],
      xp: 0,
      voltios: 200,
      armaEquipada: 'chispita',
      armas: ['chispita'],
      mejoras: {},           // { armaId: { dano: 0, cargador: 0, recarga: 0, cadencia: 0 } }
      mochila: 0,
      blindaje: 0,
      misiones: {},          // { misionId: estrellas }
      diaria: null,          // { fecha, superada }
    },
    ajustes: { sensibilidad: 1, suavizado: 0.35, zurdo: false, vibracion: true, volumen: 0.7, sinCamara: false, locutor: true },
    partidas: [],            // últimas 50
  };
}

let datos = cargar();

function cargar() {
  try {
    const raw = localStorage.getItem(CLAVE);
    if (!raw) return nuevo();
    const d = JSON.parse(raw);
    const base = nuevo();
    return { perfil: { ...base.perfil, ...d.perfil }, ajustes: { ...base.ajustes, ...d.ajustes }, partidas: d.partidas || [] };
  } catch { return nuevo(); }
}

export function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch { /* sin espacio: seguimos */ }
}

export const perfil = () => datos.perfil;
export const ajustes = () => datos.ajustes;
export const partidas = () => datos.partidas;
export const nivel = () => nivelDesdeXp(datos.perfil.xp);

export function setAjuste(k, v) { datos.ajustes[k] = v; guardar(); }
export function setAlias(a) { datos.perfil.alias = String(a).trim().slice(0, 18) || datos.perfil.alias; guardar(); }

export function arma(id) { return ARMAS.find((a) => a.id === id); }

// Arma con las mejoras aplicadas
export function armaFinal(id) {
  const a = { ...arma(id) };
  const m = datos.perfil.mejoras[id] || {};
  a.dano = a.dano * (1 + MEJORAS.dano.paso * (m.dano || 0));
  a.cargador = Math.round(a.cargador * (1 + MEJORAS.cargador.paso * (m.cargador || 0)));
  a.recarga = a.recarga * (1 + MEJORAS.recarga.paso * (m.recarga || 0));
  a.cadencia = a.cadencia * (1 + MEJORAS.cadencia.paso * (m.cadencia || 0));
  return a;
}

export function comprarArma(id) {
  const a = arma(id); const p = datos.perfil;
  if (!a || p.armas.includes(id)) return 'ya';
  if (nivel() < a.nivel) return 'nivel';
  if (p.voltios < a.precio) return 'voltios';
  p.voltios -= a.precio; p.armas.push(id); p.armaEquipada = id; guardar(); return 'ok';
}

export function equipar(id) { if (datos.perfil.armas.includes(id)) { datos.perfil.armaEquipada = id; guardar(); } }

export function mejorar(id, clave) {
  const p = datos.perfil; const a = arma(id);
  if (!p.armas.includes(id)) return 'no';
  const m = (p.mejoras[id] ||= { dano: 0, cargador: 0, recarga: 0, cadencia: 0 });
  if (m[clave] >= MEJORA_MAX) return 'max';
  const precio = precioMejora(a, m[clave]);
  if (p.voltios < precio) return 'voltios';
  p.voltios -= precio; m[clave]++; guardar(); return 'ok';
}

export function comprarMochila() {
  const p = datos.perfil; if (p.mochila >= MOCHILA_MAX) return 'max';
  const precio = PRECIO_MOCHILA[p.mochila]; if (p.voltios < precio) return 'voltios';
  p.voltios -= precio; p.mochila++; guardar(); return 'ok';
}
export function comprarBlindaje() {
  const p = datos.perfil; if (p.blindaje >= BLINDAJE_MAX) return 'max';
  const precio = PRECIO_BLINDAJE[p.blindaje]; if (p.voltios < precio) return 'voltios';
  p.voltios -= precio; p.blindaje++; guardar(); return 'ok';
}

export function cargasEquipo() {
  const extra = datos.perfil.mochila;
  return Object.fromEntries(Object.entries(EQUIPO).map(([k, e]) => [k, e.cargas + extra]));
}

export function misionDesbloqueada(idx) {
  if (idx === 0) return true;
  return (datos.perfil.misiones[MISIONES[idx - 1].id] || 0) > 0;
}

export function totalEstrellas() { return Object.values(datos.perfil.misiones).reduce((s, n) => s + n, 0); }

// Registra una partida y devuelve las recompensas
export function registrarPartida(r) {
  const p = datos.perfil;
  const nivelAntes = nivel();
  let voltios = 0; let primera = false;
  if (r.victoria) {
    voltios = Math.round(60 + 70 * (r.zona + 1) + r.puntos / 25);
    if (r.misionId && !r.diaria) {
      const antes = p.misiones[r.misionId] || 0;
      if (antes === 0) { primera = true; voltios += 150 * (r.zona + 1); }
      p.misiones[r.misionId] = Math.max(antes, r.estrellas);
    }
    if (r.diaria) {
      const hoy = new Date().toISOString().slice(0, 10);
      if (!(p.diaria && p.diaria.fecha === hoy && p.diaria.superada)) { voltios += 400; primera = true; }
      p.diaria = { fecha: hoy, superada: true };
    }
  } else {
    voltios = Math.round(r.puntos / 60);
  }
  const xp = Math.round(r.puntos / 8 + (r.victoria ? 80 : 20));
  p.voltios += voltios; p.xp += xp;
  datos.partidas.unshift({ ...r, voltios, xp, fecha: new Date().toISOString() });
  datos.partidas = datos.partidas.slice(0, 50);
  guardar();
  return { voltios, xp, primera, subeNivel: nivel() > nivelAntes, nivel: nivel() };
}

export function borrarTodo() { datos = nuevo(); guardar(); }

// Para pruebas automáticas
export function _datos() { return datos; }
