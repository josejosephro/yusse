// CHISPAZO · servidor local. Sin dependencias: solo Node.
// - Sirve el juego en http://localhost:4321 (en el propio ordenador la cámara funciona).
// - Y en https://<tu-ip>:4443 para abrirlo desde el móvil en la misma wifi (el móvil exige candado para la cámara).
// - Las funciones de IA usan Claude Code con tu cuenta, si está instalado y con sesión iniciada.
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');
const ia = require('./ia');

const RAIZ = path.join(__dirname, '..');
const PUBLICO = path.join(RAIZ, 'public');
const DATOS = path.join(RAIZ, 'data');
const PUERTO = Number(process.env.PORT || 4321);
const PUERTO_SEG = Number(process.env.PORT_HTTPS || 4443);
const LIMITE_DIA = Number(process.env.IA_LIMITE_DIA || 150);   // tope diario de peticiones a la IA
const HOST = process.env.HOST || '0.0.0.0';

fs.mkdirSync(DATOS, { recursive: true });

const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8',
};

// ---------- memoria de la IA (no repetir trabajo) ----------
const CACHE = path.join(DATOS, 'ia-cache.json');
let cache = { misiones: {}, locutor: {}, uso: {} };
try { cache = { ...cache, ...JSON.parse(fs.readFileSync(CACHE, 'utf8')) }; } catch { /* primera vez */ }
const guardarCache = () => fs.writeFile(CACHE, JSON.stringify(cache), () => {});
function gastar() {
  const hoy = new Date().toISOString().slice(0, 10);
  cache.uso = { [hoy]: (cache.uso[hoy] || 0) + 1 };
  return cache.uso[hoy] <= LIMITE_DIA;
}
const enCurso = new Map(); // evita pedir lo mismo dos veces a la vez
function unaVez(clave, fn) { if (!enCurso.has(clave)) enCurso.set(clave, fn().finally(() => enCurso.delete(clave))); return enCurso.get(clave); }

// ---------- respuestas ----------
function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}
function leerCuerpo(req) {
  return new Promise((ok, mal) => {
    let s = ''; req.on('data', (d) => { s += d; if (s.length > 20000) { mal(new Error('grande')); req.destroy(); } });
    req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch { mal(new Error('json')); } });
  });
}

async function api(req, res, ruta) {
  if (ruta === '/api/salud') return json(res, 200, { ok: true, juego: 'CHISPAZO', ia: await ia.comprobar() });
  if (req.method !== 'POST') return json(res, 405, { error: 'Método no permitido' });
  let cuerpo; try { cuerpo = await leerCuerpo(req); } catch { return json(res, 400, { error: 'Petición no válida' }); }
  if (!(await ia.comprobar())) return json(res, 503, { error: 'IA no disponible' });
  try {
    if (ruta === '/api/ia/mision-del-dia') {
      const fecha = /^\d{4}-\d{2}-\d{2}$/.test(cuerpo.fecha) ? cuerpo.fecha : new Date().toISOString().slice(0, 10);
      if (cache.misiones[fecha]) return json(res, 200, cache.misiones[fecha]);
      if (!gastar()) return json(res, 429, { error: 'Tope diario de IA alcanzado' });
      const m = await unaVez('m' + fecha, () => ia.misionDelDia(fecha));
      cache.misiones = { [fecha]: m }; guardarCache();
      return json(res, 200, m);
    }
    if (ruta === '/api/ia/entrenador') {
      if (!gastar()) return json(res, 429, { error: 'Tope diario de IA alcanzado' });
      return json(res, 200, await ia.entrenador(cuerpo));
    }
    if (ruta === '/api/ia/locutor') {
      const clave = `${String(cuerpo.titulo).slice(0, 60)}|${cuerpo.objetivo}`;
      if (cache.locutor[clave]) return json(res, 200, cache.locutor[clave]);
      if (!gastar()) return json(res, 429, { error: 'Tope diario de IA alcanzado' });
      const f = await unaVez('l' + clave, () => ia.locutor(cuerpo));
      cache.locutor[clave] = f;
      const claves = Object.keys(cache.locutor); if (claves.length > 60) delete cache.locutor[claves[0]];
      guardarCache();
      return json(res, 200, f);
    }
    return json(res, 404, { error: 'No existe' });
  } catch (e) {
    console.error('[IA]', e.message);
    return json(res, 502, { error: 'La IA no ha respondido bien' });
  }
}

function estatico(req, res, ruta) {
  if (ruta === '/') ruta = '/index.html';
  const archivo = path.normalize(path.join(PUBLICO, decodeURIComponent(ruta)));
  if (!archivo.startsWith(PUBLICO)) { res.writeHead(403); return res.end(); }
  fs.stat(archivo, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('No encontrado'); }
    res.writeHead(200, {
      'Content-Type': TIPOS[path.extname(archivo)] || 'application/octet-stream',
      'Cache-Control': ruta.endsWith('sw.js') ? 'no-cache' : 'public, max-age=300',
      'Permissions-Policy': 'camera=(self), accelerometer=(self), gyroscope=(self), magnetometer=(self)',
      'X-Content-Type-Options': 'nosniff',
    });
    fs.createReadStream(archivo).pipe(res);
  });
}

function manejar(req, res) {
  const ruta = new URL(req.url, 'http://x').pathname;
  if (ruta.startsWith('/api/')) return api(req, res, ruta).catch(() => json(res, 500, { error: 'Error' }));
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
  return estatico(req, res, ruta);
}

// ---------- candado (certificado propio para la wifi de casa) ----------
function ipsLocales() {
  return Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address);
}
function certificado() {
  const key = path.join(DATOS, 'clave.pem'), cert = path.join(DATOS, 'cert.pem');
  if (!fs.existsSync(key) || !fs.existsSync(cert)) {
    const san = ['DNS:localhost', 'IP:127.0.0.1', ...ipsLocales().map((ip) => 'IP:' + ip)].join(',');
    try {
      execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '825', '-keyout', key, '-out', cert,
        '-subj', '/CN=CHISPAZO local', '-addext', `subjectAltName=${san}`], { stdio: 'ignore' });
    } catch { return null; }
  }
  try { return { key: fs.readFileSync(key), cert: fs.readFileSync(cert) }; } catch { return null; }
}

http.createServer(manejar).listen(PUERTO, HOST, () => {
  console.log('\n  ⚡ CHISPAZO está encendido\n');
  console.log(`  En este ordenador:  http://localhost:${PUERTO}`);
});
const cred = process.env.SIN_HTTPS ? null : certificado();
if (cred) {
  https.createServer(cred, manejar).listen(PUERTO_SEG, HOST, () => {
    const ips = ipsLocales();
    if (ips.length) {
      console.log('  Desde tu móvil (misma wifi):');
      for (const ip of ips) console.log(`      https://${ip}:${PUERTO_SEG}`);
      console.log('  (El móvil avisará de que el certificado es tuyo: pulsa «Avanzado» y «Continuar».)');
    }
    ia.comprobar().then((ok) => console.log(ok ? '\n  🤖 IA conectada con tu cuenta de Claude.\n' : '\n  IA sin conectar: el juego funciona igual. Para activarla, abre CONECTAR-IA.\n'));
  });
} else {
  console.log('  (Sin candado para el móvil: falta «openssl». En el ordenador funciona igual.)');
}
