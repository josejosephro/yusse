// Apuntar moviendo el móvil (sensores de orientación), con alternativa táctil/ratón/teclado.
// Mundo: X este, Y norte, Z arriba. Mira = dirección de la cámara trasera.

const vista = { yaw: 0, pitch: 0 };     // lo que usa el juego
let crudo = null;                         // última lectura de sensores
let desfase = 0;                          // calibración (yaw)
let suavizado = 0.35;
let sensibilidad = 1;
let modo = 'tactil';                      // 'sensores' | 'tactil'
let manual = { yaw: 0, pitch: 0 };        // giro por arrastre/teclado
const teclas = new Set();
let escuchando = false;

const deg = Math.PI / 180;
const envolver = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

// Matriz de rotación del estándar de orientación (alpha Z, beta X', gamma Y'')
function direccion(alpha, beta, gamma) {
  const a = (alpha || 0) * deg, b = (beta || 0) * deg, g = (gamma || 0) * deg;
  const cX = Math.cos(b), cY = Math.cos(g), cZ = Math.cos(a);
  const sX = Math.sin(b), sY = Math.sin(g), sZ = Math.sin(a);
  const m13 = cY * sZ * sX + cZ * sY;
  const m23 = sZ * sY - cZ * cY * sX;
  const m33 = cX * cY;
  // la cámara trasera mira hacia -Z del aparato
  const fx = -m13, fy = -m23, fz = -m33;
  return { yaw: Math.atan2(fx, fy), pitch: Math.asin(Math.max(-1, Math.min(1, fz))) };
}

function alOrientar(e) {
  if (e.alpha == null && e.beta == null) return;
  const d = direccion(e.alpha, e.beta, e.gamma);
  crudo = d;
  if (modo !== 'sensores') modo = 'sensores';
}

export function hayPermisoPendiente() {
  return typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function';
}

// Debe llamarse desde un toque del usuario (iPhone pide permiso)
export async function pedirSensores() {
  if (!escuchando) {
    window.addEventListener('deviceorientation', alOrientar, true);
    escuchando = true;
  }
  // iPhone (y algunos navegadores) piden permiso; si lo niegan, solo valen las lecturas que lleguen igualmente
  if (hayPermisoPendiente()) {
    try { await DeviceOrientationEvent.requestPermission(); } catch { /* seguimos esperando lecturas */ }
  }
  // esperamos una lectura real
  return new Promise((res) => {
    let n = 0; const t = setInterval(() => { n++; if (crudo) { clearInterval(t); res(true); } else if (n > 15) { clearInterval(t); res(false); } }, 80);
  });
}

export function usaSensores() { return modo === 'sensores' && !!crudo; }
export function forzarTactil() { modo = 'tactil'; }

export function calibrar() {
  if (crudo) desfase = crudo.yaw;
  manual = { yaw: 0, pitch: 0 };
  vista.yaw = 0; vista.pitch = usaSensores() ? crudo.pitch : 0;
}

export function configurar({ suave, sens }) { if (suave != null) suavizado = suave; if (sens != null) sensibilidad = sens; }

// Arrastre (pantalla táctil sin sensores, o ratón)
export function arrastrar(dx, dy, pxPorRad) {
  manual.yaw += (dx / pxPorRad) * sensibilidad;
  manual.pitch = Math.max(-1.2, Math.min(1.3, manual.pitch - (dy / pxPorRad) * sensibilidad));
}
export function tecla(k, abajo) { if (abajo) teclas.add(k); else teclas.delete(k); }

export function actualizar(dt) {
  const v = 1.8 * sensibilidad * dt;
  if (teclas.has('ArrowLeft') || teclas.has('a')) manual.yaw -= v;
  if (teclas.has('ArrowRight') || teclas.has('d')) manual.yaw += v;
  if (teclas.has('ArrowUp') || teclas.has('w')) manual.pitch = Math.min(1.3, manual.pitch + v);
  if (teclas.has('ArrowDown') || teclas.has('s')) manual.pitch = Math.max(-1.2, manual.pitch - v);

  let objYaw, objPitch;
  if (usaSensores()) { objYaw = envolver(crudo.yaw - desfase + manual.yaw); objPitch = crudo.pitch; }
  else { objYaw = envolver(manual.yaw); objPitch = manual.pitch; }
  // suavizado (filtro paso bajo respetando el giro completo)
  const k = usaSensores() ? Math.min(1, (1 - suavizado) * dt * 30) : 1;
  vista.yaw = envolver(vista.yaw + envolver(objYaw - vista.yaw) * k);
  vista.pitch += (objPitch - vista.pitch) * k;
  return vista;
}

export function getVista() { return vista; }
// Pruebas automáticas: fijar la vista
export function _fijar(yaw, pitch) { manual = { yaw, pitch }; vista.yaw = yaw; vista.pitch = pitch; }
export { envolver };
