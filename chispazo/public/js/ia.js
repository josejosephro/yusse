// Funciones de IA (misión del día, entrenador y locutor).
// Si el servidor tiene Claude conectado, las escribe Claude; si no, el propio juego.
import { ARMAS, DRONES, ZONAS } from './datos.js?v=3';

let estado = null; // { ia: bool }

async function pedir(url, cuerpo, ms = 45000) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(url, cuerpo ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo), signal: c.signal } : { signal: c.signal });
    if (!r.ok) throw new Error(String(r.status));
    return await r.json();
  } finally { clearTimeout(t); }
}

export async function hayIA() {
  if (estado) return estado.ia;
  try { estado = await pedir('api/salud', null, 4000); } catch { estado = { ia: false }; }
  return !!estado.ia;
}

// ---------- misión del día ----------
function semilla(str) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000; }; }

export function misionDelDiaLocal(fecha) {
  const r = semilla('chispazo' + fecha);
  const tipos = Object.keys(DRONES);
  const objetivo = ['eliminar', 'aguantar', 'proteger'][Math.floor(r() * 3)];
  const zona = Math.floor(r() * ZONAS.length);
  const nOleadas = objetivo === 'aguantar' ? 1 : 2 + Math.floor(r() * 2);
  const oleadas = [];
  for (let i = 0; i < nOleadas; i++) {
    const g = [];
    const nGrupos = 1 + Math.floor(r() * 2);
    for (let k = 0; k < nGrupos; k++) g.push({ tipo: tipos[Math.floor(r() * tipos.length)], n: (objetivo === 'aguantar' ? 12 : 3) + Math.floor(r() * 5), cada: +(0.8 + r() * 1.4).toFixed(1) });
    oleadas.push(g);
  }
  const titulos = ['Martes de platillos', 'Luces en la escalera', 'Invasión del mediodía', 'Anillos rebeldes', 'Visita sorpresa', 'Señal desconocida'];
  return {
    id: 'diaria-' + fecha, zona, diaria: true, objetivo, oleadas, tiempo: objetivo === 'aguantar' ? 70 : undefined,
    titulo: titulos[Math.floor(r() * titulos.length)],
    brief: 'Una misión nueva cada día. Supérala para llevarte 400 voltios extra.',
    fuente: 'juego',
  };
}

export async function misionDelDia() {
  const fecha = new Date().toISOString().slice(0, 10);
  if (await hayIA()) {
    try {
      const m = await pedir('api/ia/mision-del-dia', { fecha }, 90000);
      if (m && m.oleadas && m.oleadas.length) return { ...m, id: 'diaria-' + fecha, diaria: true, fuente: 'ia' };
    } catch { /* usamos la del juego */ }
  }
  return misionDelDiaLocal(fecha);
}

// ---------- entrenador ----------
export function entrenadorLocal(r) {
  const consejos = [];
  const f = r.fallos || {}; const totalF = (f.izq || 0) + (f.der || 0) + (f.arriba || 0) + (f.abajo || 0);
  if (r.disparos > 8 && r.precision < 0.3) consejos.push('Disparas mucho y aciertas poco. Prueba a pulsar la mirilla antes de disparar: cierra la dispersión.');
  if (totalF >= 5) {
    const peor = Object.entries(f).sort((a, b) => b[1] - a[1])[0];
    const txt = { izq: 'te quedas corto por la izquierda', der: 'te pasas por la derecha', arriba: 'apuntas demasiado alto', abajo: 'apuntas demasiado bajo' }[peor[0]];
    consejos.push(`Cuando fallas, ${txt}. Corrige un pelín y espera a que el punto se ponga magenta.`);
  }
  if (r.causa === 'biomeca' || r.causa === 'avispa') consejos.push('Te ha pillado el enjambre de biomecas. Van directos a ti: dispárales primero o tira una granada al grupo.');
  if (r.causa === 'disparo') consejos.push('Te han frito a distancia. Cuando un ovni se rodea de un anillo blanco, va a disparar: dispara tú antes o derriba su rayo.');
  if (r.causa === 'bateria') consejos.push('Se te ha caído la batería. Quédate mirando hacia ella y usa la cegadora cuando se te junten.');
  if (r.vidaPct < 0.3 && r.victoria) consejos.push('Has ganado por los pelos. Si dejas de recibir daño 3 segundos, el escudo se recarga solo.');
  const a = ARMAS.find((x) => x.id === r.armaId);
  if (a && a.tipo === 'franco' && r.objetivo === 'aguantar') consejos.push('Para aguantar oleadas, mejor una automática o una escopeta que la francotiradora.');
  if (!consejos.length) consejos.push(r.victoria ? '¡Muy limpio! Para la tercera estrella, apunta a acertar más de la mitad de los disparos.' : 'Gira el cuerpo entero, no solo el móvil, y mira el radar: cada punto de color es un ovni.');
  return { texto: consejos.slice(0, 2).join(' '), fuente: 'juego' };
}

export async function entrenador(resumen) {
  if (await hayIA()) {
    try { const r = await pedir('api/ia/entrenador', resumen, 60000); if (r && r.texto) return { texto: r.texto, fuente: 'ia' }; } catch { /* sin IA */ }
  }
  return entrenadorLocal(resumen);
}

// ---------- locutor ----------
export const FRASES = {
  inicio: ['¡A limpiar el cielo!', 'Enciende el dedo, que empieza la fiesta.', 'Hay luces raras en el cielo. Tú tranquilo.'],
  oleada: ['Ahí viene otra tanda.', 'Más ovnis, más chispas.', '¡Que no pare!'],
  racha: ['¡Chispazo!', '¡Fritos en cadena!', 'Eso ha sido un cortocircuito en toda regla.'],
  vidaBaja: ['Estás en reserva, ojo.', 'Te queda poca pila. Escóndete detrás del escudo.', 'Eso huele a quemado... y eres tú.'],
  jefe: ['Llega la nave nodriza. Respira.', 'Grande, fea y con mala leche.', 'Este no se apaga con un soplido.'],
  mitad: ['Mitad del tiempo. Aguanta.', 'Ya queda menos.', 'La mitad está hecha.'],
  bateriaBaja: ['¡La batería se muere!', 'Protege la pila, que se apaga.', 'Sin batería no hay fiesta.'],
  victoria: ['¡Limpio como una patena!', 'Cielo despejado.', '¡Así se hace!'],
  derrota: ['Te han frito.', 'Fundido a negro.', 'Hoy no era tu día. Mañana sí.'],
};

export async function frasesLocutor(mision) {
  if (await hayIA()) {
    try {
      const r = await pedir('api/ia/locutor', { titulo: mision.titulo, objetivo: mision.objetivo, zona: ZONAS[mision.zona]?.nombre }, 60000);
      if (r && r.frases) {
        const out = {};
        for (const k of Object.keys(FRASES)) out[k] = (Array.isArray(r.frases[k]) && r.frases[k].length) ? r.frases[k] : FRASES[k];
        return out;
      }
    } catch { /* sin IA */ }
  }
  return FRASES;
}
