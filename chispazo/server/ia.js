// IA con la cuenta de Claude del propietario (Claude Code instalado en este ordenador o servidor).
// Si no está disponible o falla, el juego usa sus propias misiones, consejos y frases.
const { spawn, execFile } = require('child_process');
const os = require('os');

const BIN = process.env.CLAUDE_BIN || 'claude';
let disponible = null; let comprobadoEn = 0;

function comprobar() {
  if (process.env.IA === '0') return Promise.resolve(false);
  if (disponible !== null && Date.now() - comprobadoEn < 5 * 60 * 1000) return Promise.resolve(disponible);
  return new Promise((res) => {
    execFile(BIN, ['auth', 'status'], { timeout: 20000, shell: process.platform === 'win32' }, (err, out) => {
      let ok = !err;
      try { const j = JSON.parse(out); if (j && j.loggedIn === false) ok = false; } catch { /* versión sin JSON: vale el código de salida */ }
      disponible = ok; comprobadoEn = Date.now(); res(ok);
    });
  });
}

function preguntar(prompt, ms = 120000) {
  return new Promise((resolve, reject) => {
    const args = ['-p', '--output-format', 'json'];
    if (process.env.CLAUDE_MODELO) args.push('--model', process.env.CLAUDE_MODELO);
    const p = spawn(BIN, args, { cwd: os.tmpdir(), env: process.env, shell: process.platform === 'win32' });
    let out = '', err = '';
    const t = setTimeout(() => { p.kill('SIGKILL'); reject(new Error('IA: tiempo agotado')); }, ms);
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (err += d));
    p.on('error', (e) => { clearTimeout(t); reject(e); });
    p.on('close', () => {
      clearTimeout(t);
      try {
        const j = JSON.parse(out);
        if (j.is_error) return reject(new Error('IA: ' + String(j.result).slice(0, 200)));
        resolve(String(j.result || ''));
      } catch { reject(new Error('IA: respuesta no válida ' + (err || out).slice(0, 200))); }
    });
    p.stdin.end(prompt);
  });
}

function sacarJson(texto) {
  const m = texto.match(/```(?:json)?\s*([\s\S]*?)```/);
  const crudo = m ? m[1] : texto.slice(texto.search(/[[{]/));
  return JSON.parse(crudo.trim());
}

const TONO = `Eres el narrador de CHISPAZO, un juego de láser tag con la cámara del móvil en el que el jugador derriba una invasión de ovnis que aparecen sobre su casa: sondas, platillos, biomecas, protectores con escudo, defensores con anillos y naves nodriza. Tono: callejero, español de España, con humor sano, frases cortas y apto para todas las edades. Nunca menciones otros juegos ni marcas.`;

const TIPOS = ['sonda', 'platillo', 'biomeca', 'protector', 'defensor'];
const ALIAS = { zumbador: 'sonda', tabano: 'platillo', avispa: 'biomeca', escarabajo: 'protector', polilla: 'defensor' };
const OBJETIVOS = ['eliminar', 'aguantar', 'proteger'];
const recorta = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
const entre = (v, a, b, def) => { const n = Number(v); return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : def; };

async function misionDelDia(fecha) {
  const prompt = `${TONO}
Inventa la MISIÓN DEL DÍA para el ${fecha}. Elige:
- "objetivo": uno de ${JSON.stringify(OBJETIVOS)} (eliminar = acabar con todas las oleadas; aguantar = sobrevivir el tiempo; proteger = que no rompan la batería que el jugador tiene delante).
- "zona": número 0 a 3 (0 El Salón, 1 El Garaje, 2 La Azotea, 3 El Descampado).
- "tiempo": segundos (45 a 100), solo si el objetivo es aguantar.
- "oleadas": de 1 a 4 oleadas (si es aguantar, exactamente 1). Cada oleada es una lista de grupos {"tipo","n","cada"}: tipo uno de ${JSON.stringify(TIPOS)} (sonda: básica; platillo: dispara de lejos; biomeca: kamikaze rápido que se camufla; protector: con escudo; defensor: salta de sitio), n de 1 a 12 ovnis, cada = segundos entre apariciones (0.6 a 3). Dificultad media, divertida y variada.
- "titulo": máximo 34 caracteres, con gracia.
- "brief": máximo 200 caracteres, la historia de la misión hablando al jugador de tú.
Responde SOLO con JSON: {"titulo":"","brief":"","objetivo":"","zona":0,"tiempo":0,"oleadas":[[{"tipo":"","n":0,"cada":0}]]}`;
  const j = sacarJson(await preguntar(prompt));
  const objetivo = OBJETIVOS.includes(j.objetivo) ? j.objetivo : 'eliminar';
  let oleadas = (Array.isArray(j.oleadas) ? j.oleadas : []).slice(0, objetivo === 'aguantar' ? 1 : 4).map((ol) =>
    (Array.isArray(ol) ? ol : [ol]).map((g) => g && ({ ...g, tipo: ALIAS[g.tipo] || g.tipo })).filter((g) => g && TIPOS.includes(g.tipo)).slice(0, 4)
      .map((g) => ({ tipo: g.tipo, n: Math.round(entre(g.n, 1, objetivo === 'aguantar' ? 30 : 12, 4)), cada: entre(g.cada, 0.6, 3, 1.5) })))
    .filter((ol) => ol.length);
  if (!oleadas.length) throw new Error('IA: misión sin oleadas');
  if (objetivo === 'aguantar') oleadas = [oleadas[0].map((g) => ({ ...g, n: Math.max(g.n, 10) }))];
  return {
    titulo: recorta(j.titulo, 40) || 'Misión sorpresa',
    brief: recorta(j.brief, 240) || 'Hoy toca limpiar el cielo.',
    objetivo, zona: Math.round(entre(j.zona, 0, 3, 0)),
    tiempo: objetivo === 'aguantar' ? Math.round(entre(j.tiempo, 45, 100, 70)) : undefined,
    oleadas,
  };
}

async function entrenador(r) {
  const datos = {
    mision: recorta(r.titulo, 60), zona: recorta(r.zona, 30), objetivo: recorta(r.objetivo, 20), victoria: !!r.victoria,
    puntos: entre(r.puntos, 0, 1e7, 0), precision_pct: Math.round(entre(r.precision, 0, 1, 0) * 100), disparos: entre(r.disparos, 0, 1e5, 0),
    bajas: entre(r.bajas, 0, 1e4, 0), vida_final_pct: Math.round(entre(r.vidaPct, 0, 1, 0) * 100), segundos: entre(r.tiempo, 0, 1e4, 0),
    arma: recorta(r.arma, 30), causa_derrota: recorta(r.causa, 20), estrellas: entre(r.estrellas, 0, 3, 0),
    fallos: { izquierda: entre(r.fallos?.izq, 0, 1e4, 0), derecha: entre(r.fallos?.der, 0, 1e4, 0), alto: entre(r.fallos?.arriba, 0, 1e4, 0), bajo: entre(r.fallos?.abajo, 0, 1e4, 0) },
    oleada: `${entre(r.oleadaAlcanzada, 0, 99, 0)}/${entre(r.oleadas, 0, 99, 0)}`,
  };
  const prompt = `${TONO}
Eres el ENTRENADOR del jugador. Datos de su última partida (JSON): ${JSON.stringify(datos)}
Notas del juego: «fallos» cuenta hacia qué lado del ovni más cercano iban los disparos fallados. El escudo se recarga si no recibe daño 3 s. Un anillo blanco que se cierra alrededor de un ovni avisa de que va a disparar, y su rayo se puede derribar. Hay mirilla (reduce la dispersión), granada, cohete y cegadora (aturde a los que tienes delante). Estrellas: ganar, acabar con ≥50% de vida y ≥45% de precisión.
Escribe 2 o 3 frases (máximo 260 caracteres en total): primero un comentario con gracia sobre la partida y después UN consejo concreto y accionable basado en los datos. Responde SOLO con JSON: {"texto":""}`;
  const j = sacarJson(await preguntar(prompt));
  const texto = recorta(j.texto, 320);
  if (!texto) throw new Error('IA: sin consejo');
  return { texto };
}

const CLAVES = ['inicio', 'oleada', 'racha', 'vidaBaja', 'jefe', 'mitad', 'bateriaBaja', 'victoria', 'derrota'];
async function locutor({ titulo, objetivo, zona }) {
  const prompt = `${TONO}
Eres el LOCUTOR que grita frases durante la misión «${recorta(titulo, 60)}» (objetivo: ${recorta(objetivo, 20)}, zona: ${recorta(zona, 30)}).
Escribe 3 frases distintas para cada momento: ${CLAVES.join(', ')} (inicio: empieza; oleada: llega otra tanda; racha: varias bajas seguidas; vidaBaja: al jugador le queda poca vida; jefe: aparece el jefe; mitad: mitad del tiempo; bateriaBaja: la batería que protege está a punto de romperse; victoria; derrota).
Cada frase máximo 48 caracteres. Responde SOLO con JSON: {"frases":{"inicio":["","",""], ...}}`;
  const j = sacarJson(await preguntar(prompt));
  const frases = {};
  for (const k of CLAVES) {
    const l = (Array.isArray(j.frases?.[k]) ? j.frases[k] : []).map((f) => recorta(f, 60)).filter(Boolean).slice(0, 4);
    if (l.length) frases[k] = l;
  }
  if (Object.keys(frases).length < 4) throw new Error('IA: pocas frases');
  return { frases };
}

module.exports = { comprobar, misionDelDia, entrenador, locutor };
