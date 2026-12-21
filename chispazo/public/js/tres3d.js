// CHISPAZO · gráficos 3D con modelos gratuitos (ver CREDITOS.txt) y three.js (licencia MIT).
// Se carga en segundo plano: mientras no está listo, el juego usa el dibujo propio de arma3d.js y ovnis.js.
const V = '?v=5';
let T = null, rend = null, lienzo = null, cargador = null, entorno = null;
let estado = 'nada', promesa = null;
const modelos = new Map();        // id -> { raiz, caja, tam } | Promise
const avisos = new Set();         // funciones a las que avisar cuando llega un modelo
const sprites = new Map();        // forma|color -> { lienzo, n, tam }
const iconos = new Map();

export const listo = () => estado === 'listo';
export function alCargar(fn) { avisos.add(fn); }
const avisar = () => { for (const f of avisos) { try { f(); } catch { /* sigue */ } } };

// Cómo se coge cada arma (fracciones de la caja del modelo: x de culata a boca, y de abajo arriba)
const PISTOLA = { agarre: [0.2, 0.22], cargador: [0.2, 0.05], boca: [1, 0.82], corta: true, largo: 0.25, recambio: 'cargador' };
const SUBFUSIL = { agarre: [0.33, 0.28], cargador: [0.43, 0.2], apoyo: [0.66, 0.62], boca: [1, 0.72], largo: 0.55, recambio: 'cargador' };
const FUSIL = { agarre: [0.3, 0.3], cargador: [0.45, 0.25], apoyo: [0.66, 0.6], boca: [1, 0.72], largo: 0.8, recambio: 'cargador' };
const ESCOPETA = { agarre: [0.24, 0.42], cargador: [0.46, 0.45], apoyo: [0.64, 0.45], boca: [1, 0.72], largo: 0.85, recambio: 'cartucho' };
const FRANCO = { agarre: [0.25, 0.45], cargador: [0.36, 0.4], apoyo: [0.55, 0.55], boca: [1, 0.66], largo: 1.05, recambio: 'cargador' };
const BLASTER = { agarre: [0.3, 0.22], cargador: [0.3, 0.06], apoyo: [0.62, 0.55], boca: [1, 0.7], largo: 0.4, recambio: 'pila' };
const ARMAS = {
  chispita: { ...PISTOLA }, mechero: { ...PISTOLA }, trueno: { ...PISTOLA, agarre: [0.12, 0.2], cargador: [0.42, 0.62], recambio: 'tambor' },
  grapadora: { ...SUBFUSIL, agarre: [0.4, 0.3], cargador: [0.52, 0.2] }, zumbido: { ...SUBFUSIL, apoyo: null }, culebrilla: { ...SUBFUSIL, agarre: [0.3, 0.3], cargador: [0.48, 0.2], apoyo: null },
  tormenta: { ...FUSIL, agarre: [0.22, 0.3], cargador: [0.42, 0.28] }, cortocircuito: { ...FUSIL }, avispero: { ...FUSIL, agarre: [0.33, 0.3], cargador: [0.48, 0.27] },
  dinamo: { ...FUSIL, agarre: [0.48, 0.3], cargador: [0.3, 0.3], apoyo: [0.75, 0.55] },
  escupefuegos: { ...ESCOPETA }, ventilador: { ...ESCOPETA }, portazo: { ...ESCOPETA, agarre: [0.18, 0.4], apoyo: [0.55, 0.45], largo: 0.6 }, bengalazo: { ...ESCOPETA, largo: 0.7 },
  aguja: { ...FRANCO }, farola: { ...FRANCO }, relampago: { ...FRANCO },
  petardo: { agarre: [0.52, 0.12], apoyo: [0.43, 0.12], cargador: [0.1, 0.6], boca: [1, 0.75], largo: 1.0, recambio: 'cohete', hombro: true },
  rayo: { ...BLASTER, largo: 0.6, apoyo: [0.66, 0.6] }, chatarrero: { ...BLASTER }, apagon: { ...BLASTER },
};
const ESCALA_CUATERNIUS = 0.14;

// ------------------------------------------------------------ arranque
export function iniciar3D() {
  if (promesa) return promesa;
  estado = 'cargando';
  promesa = (async () => {
    try {
      T = await import('./vendor/tres.min.js' + V);
      lienzo = document.createElement('canvas'); lienzo.width = 4; lienzo.height = 4;
      rend = new T.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: 'high-performance' });
      rend.setPixelRatio(1); rend.setClearColor(0x000000, 0);
      rend.outputColorSpace = T.SRGBColorSpace; rend.toneMapping = T.ACESFilmicToneMapping; rend.toneMappingExposure = 1.05;
      const pm = new T.PMREMGenerator(rend); entorno = pm.fromScene(new T.RoomEnvironment(), 0.04).texture; pm.dispose();
      cargador = new T.GLTFLoader();
      lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); estado = 'error'; });
      estado = 'listo';
      avisar();
    } catch (e) { console.warn('3D no disponible', e); estado = 'error'; }
  })();
  return promesa;
}

function tamano(w, h) {
  w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
  if (lienzo.width !== w || lienzo.height !== h) rend.setSize(w, h, false);
}

// ------------------------------------------------------------ materiales
const color = (hex) => new T.Color(hex);
function ajustarArma(raiz, id) {
  raiz.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const nuevos = mats.map((m) => {
      if (m.map) {   // armas de energía (paleta propia): brillan donde el color es cian
        const n = m.clone(); n.emissiveMap = m.map; n.emissive = color(0x9fdcf0); n.emissiveIntensity = 0.22; n.metalness = 0.6; n.roughness = 0.38; n.envMapIntensity = 0.9; return n;
      }
      if (id === 'petardo') return new T.MeshStandardMaterial({ color: m.name === 'Material' ? 0x6b2a22 : 0x3c4a34, metalness: 0.35, roughness: 0.6 });
      const c = m.color ? m.color.clone() : color(0x222222);
      const madera = c.r > c.b * 1.45 && c.r > 0.03;
      const n = new T.MeshStandardMaterial({ name: m.name });
      if (madera) { n.color.setRGB(c.r * 2.6 + 0.02, c.g * 2.4 + 0.012, c.b * 2.2 + 0.008); n.metalness = 0; n.roughness = 0.62; }
      else {
        const l = (c.r + c.g + c.b) / 3; const sube = 0.035 + l * 1.6;
        n.color.setRGB(Math.min(1, c.r / Math.max(l, 0.001) * sube), Math.min(1, c.g / Math.max(l, 0.001) * sube), Math.min(1, c.b / Math.max(l, 0.001) * sube));
        n.metalness = 0.82; n.roughness = l < 0.02 ? 0.42 : 0.3;
      }
      n.envMapIntensity = 1.1;
      return n;
    });
    o.material = Array.isArray(o.material) ? nuevos : nuevos[0];
  });
}

function matsOvni(c) {
  const cc = color(c);
  return {
    casco: new T.MeshStandardMaterial({ color: color(0x8d99a6).lerp(cc, 0.32), metalness: 0.85, roughness: 0.32, envMapIntensity: 1.0 }),
    oscuro: new T.MeshStandardMaterial({ color: 0x2a333d, metalness: 0.7, roughness: 0.45 }),
    luz: new T.MeshStandardMaterial({ color: cc, emissive: cc, emissiveIntensity: 2.2, roughness: 0.3 }),
    cupula: new T.MeshStandardMaterial({ color: cc.clone().lerp(color(0xffffff), 0.35), emissive: cc, emissiveIntensity: 0.55, metalness: 0.1, roughness: 0.08, transparent: true, opacity: 0.88 }),
  };
}
// Qué pieza de cada modelo es casco, luz o cúpula
function papelOvni(forma, nombreMalla, nombreMat) {
  const n = (nombreMat || nombreMalla || '').toLowerCase(), m = (nombreMalla || '').toLowerCase();
  if (forma === 'platillo') return n.includes('top') ? 'cupula' : n.includes('bottom') ? 'luz' : 'casco';
  if (forma === 'biomeca') return n.includes('green') ? 'cupula' : n.includes('red') ? 'luz' : n.includes('black') ? 'oscuro' : 'casco';
  if (forma === 'defensor') return n.includes('light') ? 'luz' : 'casco';
  if (forma === 'protector' || forma === 'nodriza') return m.includes('sphere') ? 'cupula' : 'casco';
  return 'casco';
}
const ARCHIVO_OVNI = { sonda: 'ovni_sonda', platillo: 'ovni_platillo', biomeca: 'ovni_biomeca', protector: 'ovni_protector', defensor: 'ovni_defensor', nodriza: 'ovni_protector' };

// ------------------------------------------------------------ carga de modelos
function cargarArchivo(nombre) {
  if (modelos.has(nombre)) return modelos.get(nombre);
  const p = (async () => {
    await iniciar3D(); if (estado !== 'listo') throw new Error('sin 3D');
    const g = await cargador.loadAsync('modelos/' + nombre + '.glb' + V);
    let raiz = g.scene;
    let caja = new T.Box3().setFromObject(raiz);
    const sz = caja.getSize(new T.Vector3());
    if (sz.z > sz.x * 1.5) {   // modelos que vienen a lo largo de Z: los ponemos a lo largo de X como el resto
      const envol = new T.Group(); envol.add(raiz); raiz.rotation.y = -Math.PI / 2; raiz = envol; raiz.updateMatrixWorld(true);
      caja = new T.Box3().setFromObject(raiz);
    }
    const info = { raiz, caja, tam: caja.getSize(new T.Vector3()) };
    modelos.set(nombre, info); avisar();
    return info;
  })();
  p.catch(() => {});
  modelos.set(nombre, p);
  return p;
}
const yaCargado = (n) => { const m = modelos.get(n); return m && !(m instanceof Promise) ? m : null; };
export function precargar(ids) { if (estado === 'error') return; for (const id of ids) cargarArchivo(id); }

// ------------------------------------------------------------ arma preparada (modelo + manos)
const armasListas = new Map();
function armaPreparada(id) {
  if (armasListas.has(id)) return armasListas.get(id);
  const info = yaCargado(id); if (!info) { cargarArchivo(id); return null; }
  const cfg = ARMAS[id] || PISTOLA;
  const modelo = info.raiz.clone(true); ajustarArma(modelo, id);
  // escala: los de Quaternius comparten escala (así conservan sus tamaños reales); el resto se ajusta al largo
  const esc = (info.tam.x > 1.6) ? ESCALA_CUATERNIUS : cfg.largo / info.tam.x;
  const c = info.caja;
  const fx = (f) => c.min.x + (c.max.x - c.min.x) * f, fy = (f) => c.min.y + (c.max.y - c.min.y) * f, cz = (c.min.z + c.max.z) / 2;
  const agarre = new T.Vector3(fx(cfg.agarre[0]), fy(cfg.agarre[1]), cz);
  // el modelo apunta a +X; lo giramos para que apunte hacia delante (-Z) con la empuñadura en el origen
  const base = new T.Group(); base.scale.setScalar(esc); base.rotation.y = Math.PI / 2;
  modelo.position.copy(agarre).multiplyScalar(-1); base.add(modelo);
  const enArma = (f) => new T.Vector3(fx(f[0]), fy(f[1]), cz).sub(agarre).applyAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 2).multiplyScalar(esc);
  const p = {
    id, cfg, base, esc,
    boca: enArma(cfg.boca), cargador: enArma(cfg.cargador), apoyo: cfg.apoyo ? enArma(cfg.apoyo) : null,
    alto: (c.max.y - c.min.y) * esc, largoReal: (c.max.x - c.min.x) * esc,
  };
  armasListas.set(id, p);
  return p;
}

// ------------------------------------------------------------ manos con guante y manga
function crearMano(derecha) {
  const guante = new T.MeshStandardMaterial({ color: 0x1b2128, roughness: 0.85, metalness: 0.05 });
  const refuerzo = new T.MeshStandardMaterial({ color: 0x313b46, roughness: 0.6, metalness: 0.3 });
  const manga = new T.MeshStandardMaterial({ color: 0x10212e, roughness: 0.9 });
  const franja = new T.MeshStandardMaterial({ color: 0x5cd6f0, emissive: 0x5cd6f0, emissiveIntensity: 0.9 });
  const g = new T.Group(); const s = derecha ? 1 : -1;
  // palma (vertical, junto al costado de la empuñadura)
  const palma = new T.Mesh(new T.BoxGeometry(0.03, 0.085, 0.075), guante); palma.position.set(0.028 * s, -0.01, 0.012); g.add(palma);
  const dorso = new T.Mesh(new T.BoxGeometry(0.008, 0.06, 0.05), refuerzo); dorso.position.set(0.045 * s, 0.0, 0.012); g.add(dorso);
  // dedos que rodean la empuñadura por delante
  for (let i = 0; i < 4; i++) {
    const d = new T.Mesh(new T.CapsuleGeometry(0.0105, 0.04, 3, 8), guante);
    d.rotation.z = Math.PI / 2; d.position.set(0.004 * s, 0.022 - i * 0.021, -0.028); g.add(d);
    const p = new T.Mesh(new T.CapsuleGeometry(0.0095, 0.012, 3, 6), guante);
    p.position.set(-0.022 * s, 0.022 - i * 0.021, -0.016); p.rotation.x = Math.PI / 2; g.add(p);
  }
  // pulgar por el lateral, hacia delante
  const pul = new T.Mesh(new T.CapsuleGeometry(0.011, 0.045, 3, 8), guante);
  pul.rotation.x = Math.PI / 2; pul.rotation.y = 0.25 * s; pul.position.set(0.03 * s, 0.035, -0.02); g.add(pul);
  // muñeca y manga hacia la cámara
  const mun = new T.Mesh(new T.CylinderGeometry(0.03, 0.032, 0.05, 12), guante); mun.rotation.x = Math.PI / 2 + 0.6; mun.position.set(0.03 * s, -0.035, 0.06); g.add(mun);
  const brazo = new T.Group(); brazo.position.set(0.035 * s, -0.06, 0.07); brazo.rotation.order = 'YXZ'; brazo.rotation.x = 0.75; brazo.rotation.y = 0.45 * s;
  const tubo = new T.Mesh(new T.CylinderGeometry(0.042, 0.052, 0.3, 14), manga); tubo.rotation.x = Math.PI / 2; tubo.position.z = 0.15; brazo.add(tubo);
  const puno = new T.Mesh(new T.TorusGeometry(0.043, 0.006, 6, 18), franja); puno.position.z = 0.02; brazo.add(puno);
  g.add(brazo);
  return g;
}
function crearRecambio(tipo) {
  const met = new T.MeshStandardMaterial({ color: 0x2b3138, metalness: 0.8, roughness: 0.35 });
  const g = new T.Group();
  if (tipo === 'cartucho') {
    const roja = new T.MeshStandardMaterial({ color: 0xc8303a, roughness: 0.5 }), laton = new T.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.9, roughness: 0.3 });
    const c = new T.Mesh(new T.CylinderGeometry(0.0095, 0.0095, 0.05, 10), roja); c.rotation.x = Math.PI / 2; g.add(c);
    const b = new T.Mesh(new T.CylinderGeometry(0.0102, 0.0102, 0.012, 10), laton); b.rotation.x = Math.PI / 2; b.position.z = 0.03; g.add(b);
  } else if (tipo === 'tambor') {
    const laton = new T.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.9, roughness: 0.3 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const b = new T.Mesh(new T.CylinderGeometry(0.0055, 0.0055, 0.03, 8), laton); b.rotation.x = Math.PI / 2; b.position.set(Math.cos(a) * 0.012, Math.sin(a) * 0.012, 0); g.add(b); }
  } else if (tipo === 'pila') {
    const cian = new T.MeshStandardMaterial({ color: 0x5cd6f0, emissive: 0x5cd6f0, emissiveIntensity: 1.6 });
    const c = new T.Mesh(new T.BoxGeometry(0.024, 0.07, 0.03), met); g.add(c);
    const l = new T.Mesh(new T.BoxGeometry(0.026, 0.012, 0.032), cian); l.position.y = 0.012; g.add(l);
  } else if (tipo === 'cohete') {
    const cuerpo = new T.MeshStandardMaterial({ color: 0x5c6670, metalness: 0.6, roughness: 0.4 }), punta = new T.MeshStandardMaterial({ color: 0xff5a3a, roughness: 0.5 });
    const c = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.22, 12), cuerpo); c.rotation.x = Math.PI / 2; g.add(c);
    const p = new T.Mesh(new T.ConeGeometry(0.03, 0.07, 12), punta); p.rotation.x = -Math.PI / 2; p.position.z = -0.145; g.add(p);
  } else {
    const c = new T.Mesh(new T.BoxGeometry(0.022, 0.085, 0.034), met); c.position.y = -0.03; c.rotation.x = 0.12; g.add(c);
    const lab = new T.Mesh(new T.BoxGeometry(0.024, 0.008, 0.036), new T.MeshStandardMaterial({ color: 0x5cd6f0, emissive: 0x5cd6f0, emissiveIntensity: 0.6 })); lab.position.y = -0.075; g.add(lab);
  }
  return g;
}

// ------------------------------------------------------------ escena de primera persona
let fp = null;
function escenaFP() {
  if (fp) return fp;
  const escena = new T.Scene(); escena.environment = entorno; escena.environmentIntensity = 0.75;
  escena.add(new T.HemisphereLight(0xbfeaff, 0x0a1620, 1.1));
  const sol = new T.DirectionalLight(0xffffff, 2.2); sol.position.set(-0.6, 1.2, 0.6); escena.add(sol);
  const relleno = new T.DirectionalLight(0x5cd6f0, 0.8); relleno.position.set(1, -0.2, -0.5); escena.add(relleno);
  const destello = new T.PointLight(0xffb64a, 0, 1.2, 2); escena.add(destello);
  const cam = new T.PerspectiveCamera(58, 1, 0.01, 10);
  const soporte = new T.Group(); escena.add(soporte);
  const manoD = crearMano(true), manoI = crearMano(false);
  fp = { escena, cam, soporte, destello, manoD, manoI, actual: null, recambios: {} };
  return fp;
}
const suave = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const mezcla = (a, b, k) => a + (b - a) * k;

// Dibuja el arma en primera persona. Devuelve el punto de la boca en pantalla, o null si aún no hay 3D.
export function dibujarArmaFP3D(ctx, W, H, arma, e) {
  if (estado !== 'listo') { if (estado === 'nada') iniciar3D(); return null; }
  const a = armaPreparada(arma.id); if (!a) return null;
  const f = escenaFP();
  if (f.actual !== a) {
    f.soporte.clear(); f.soporte.add(a.base); f.soporte.add(f.manoD); f.soporte.add(f.manoI);
    for (const r of Object.values(f.recambios)) r.removeFromParent();
    if (!f.recambios[a.cfg.recambio]) f.recambios[a.cfg.recambio] = crearRecambio(a.cfg.recambio);
    f.soporte.add(f.recambios[a.cfg.recambio]);
    f.actual = a;
  }
  const rec = f.recambios[a.cfg.recambio];
  const t = e.t || 0, r = e.retroceso || 0, k = e.recarga ?? -1, recargando = k >= 0;
  const bx = e.balanceo?.x || 0, by = e.balanceo?.y || 0;
  const inc = recargando ? suave(0, 0.15, k) * (1 - suave(0.85, 1, k)) : 0;
  const corta = !!a.cfg.corta;
  // posición base: abajo a la derecha, calculada con la proporción de la pantalla (vale para móvil en vertical y apaisado)
  const [sx, sy, d] = corta ? [0.52, -0.52, 0.6] : a.cfg.hombro ? [0.55, -0.4, 0.6] : [0.46, -0.58, 0.5];
  const hh = d * Math.tan(f.cam.fov * Math.PI / 360), hw = hh * Math.min(1.4, W / H);
  const px = (sx - inc * 0.35) * hw, py = (sy + inc * 0.22) * hh;
  const s = f.soporte;
  s.position.set(px + bx * 0.006, py + Math.sin(t * 1.6) * 0.003 + by * 0.005, -d + r * 0.04);
  const apunta = Math.atan2(px, d + a.largoReal * 0.6) * 0.9 + 0.32 * (1 - inc);   // la boca mira hacia el punto de mira
  s.rotation.order = 'YXZ'; s.rotation.set(0.02 + r * 0.16 + inc * 0.12 + by * 0.01, apunta - bx * 0.012 + inc * 0.25, -0.12 + inc * 0.55);
  // mano derecha en la empuñadura
  f.manoD.position.set(0, 0, 0); f.manoD.rotation.set(0, 0, 0);
  // mano izquierda: apoyo, o sujetando la derecha si es corta; durante la recarga va al cargador
  const reposoI = a.apoyo ? a.apoyo.clone().add(new T.Vector3(0, -0.018, 0)) : new T.Vector3(-0.035, -0.02, -0.01);
  const cg = a.cargador.clone();
  const abajo = cg.clone().add(new T.Vector3(-0.04, -0.28, 0.08));
  let pi = reposoI.clone(); let verRec = false; let pr = cg.clone();
  if (recargando) {
    const tipo = a.cfg.recambio;
    if (tipo === 'cartucho') {   // escopetas: mete cartuchos uno a uno y bombea
      const n = 3, fase = Math.min(0.999, Math.max(0, (k - 0.12) / 0.6)) * n, i = Math.floor(fase), u = fase - i;
      const carga = cg.clone().add(new T.Vector3(0, -0.03, 0.01));
      if (k < 0.12) pi.lerpVectors(reposoI, abajo, suave(0, 0.12, k));
      else if (k < 0.72) { const ida = u < 0.5 ? suave(0, 0.5, u) : 1 - suave(0.5, 1, u); pi.lerpVectors(abajo, carga, ida); verRec = true; pr.copy(pi).add(new T.Vector3(0, 0.02, -0.01)); }
      else { pi.lerpVectors(abajo, reposoI, suave(0.72, 0.82, k)); if (k > 0.84) pi.z += Math.sin(suave(0.84, 0.98, k) * Math.PI) * 0.06; }
    } else {
      if (k < 0.3) pi.lerpVectors(reposoI, cg, suave(0.05, 0.25, k));
      else if (k < 0.42) pi.lerpVectors(cg, abajo, suave(0.3, 0.42, k));
      else if (k < 0.7) { pi.lerpVectors(abajo, cg, suave(0.45, 0.68, k)); verRec = true; pr.copy(pi); }
      else pi.lerpVectors(cg, reposoI, suave(0.75, 0.95, k));
      if (k >= 0.68 && k < 0.75) { verRec = true; pr.copy(cg); }
    }
  }
  f.manoI.visible = !!a.apoyo || recargando || corta;
  f.manoI.position.copy(pi);
  f.manoI.rotation.set(0, a.apoyo && !recargando ? -0.5 : 0, 0);
  rec.visible = verRec; rec.position.copy(pr); rec.rotation.set(0, 0, 0);
  // fogonazo: luz cálida en la boca
  const fz = e.fogonazo || 0;
  f.destello.position.copy(a.boca).applyMatrix4(s.matrixWorld);
  f.destello.intensity = arma.tipo === 'rayo' ? 0 : fz * 3;
  // render
  const q = Math.min(2, window.devicePixelRatio || 1) * 0.85;
  tamano(W * q, H * q);
  f.cam.aspect = W / H; f.cam.updateProjectionMatrix();
  s.updateMatrixWorld(true);
  rend.render(f.escena, f.cam);
  ctx.save();
  if (e.zurdo) { ctx.translate(W, 0); ctx.scale(-1, 1); }
  ctx.drawImage(lienzo, 0, 0, W, H);
  // punto de la boca en pantalla
  const b = a.boca.clone().applyMatrix4(s.matrixWorld).project(f.cam);
  const boca = { x: (b.x + 1) / 2 * W, y: (1 - b.y) / 2 * H };
  if (fz > 0 && arma.tipo !== 'rayo') {
    const R = (arma.tipo === 'escopeta' || arma.tipo === 'explosiva' ? 70 : 46) * fz * (H / 844);
    const g = ctx.createRadialGradient(boca.x, boca.y, 0, boca.x, boca.y, R);
    g.addColorStop(0, `rgba(255,255,235,${fz})`); g.addColorStop(0.3, `rgba(255,200,90,${0.9 * fz})`); g.addColorStop(1, 'rgba(255,120,20,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(boca.x, boca.y, R, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(255,236,170,${fz})`; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const an = (i / 10) * Math.PI * 2 + t * 13, rr = i % 2 ? R * 0.35 : R * 0.95; ctx.lineTo(boca.x + Math.cos(an) * rr, boca.y + Math.sin(an) * rr * 0.75); }
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  return e.zurdo ? { x: W - boca.x, y: boca.y } : boca;
}

// ------------------------------------------------------------ vista del taller (girando) y contornos
let vista = null;
function escenaVista() {
  if (vista) return vista;
  const escena = new T.Scene(); escena.environment = entorno; escena.environmentIntensity = 0.9;
  escena.add(new T.HemisphereLight(0xdff6ff, 0x0a1620, 0.9));
  const sol = new T.DirectionalLight(0xffffff, 2.4); sol.position.set(-1, 2, 2); escena.add(sol);
  const contra = new T.DirectionalLight(0x5cd6f0, 1.6); contra.position.set(2, 0.5, -2); escena.add(contra);
  const cam = new T.PerspectiveCamera(24, 1, 0.05, 50);
  const giro = new T.Group(); escena.add(giro);
  vista = { escena, cam, giro, actual: null };
  return vista;
}
function encuadrar(cam, obj, w, h, margen = 0.86) {
  const caja = new T.Box3().setFromObject(obj); const c = caja.getCenter(new T.Vector3()); const sz = caja.getSize(new T.Vector3());
  cam.aspect = w / h;
  const dist = Math.max(sz.x / cam.aspect, sz.y) / margen / (2 * Math.tan(cam.fov * Math.PI / 360)) + sz.z;
  cam.position.set(c.x, c.y, c.z + dist); cam.lookAt(c); cam.near = dist / 20; cam.far = dist * 4; cam.updateProjectionMatrix();
}
// Dibuja el arma del taller. o: { t, giro, inclina, contorno, fondo, linea, grosor }. Devuelve false si aún no hay 3D.
export function dibujarArmaVista3D(ctx, w, h, arma, o = {}) {
  if (estado !== 'listo') { if (estado === 'nada') iniciar3D(); return false; }
  const info = yaCargado(arma.id); if (!info) { cargarArchivo(arma.id); return false; }
  const v = escenaVista();
  if (v.actual !== arma.id) {
    v.giro.clear(); const m = info.raiz.clone(true); ajustarArma(m, arma.id);
    const c = info.caja.getCenter(new T.Vector3()); m.position.copy(c).multiplyScalar(-1); v.giro.add(m); v.actual = arma.id;
  }
  const perfil = o.giro === Math.PI / 2;
  v.giro.rotation.set(perfil ? 0 : 0.18 + (o.inclina ?? -0.2) * -0.5, perfil ? 0 : -0.55 + Math.sin((o.t || 0) * 0.6) * 0.45, 0);
  v.giro.updateMatrixWorld(true);
  const W = Math.round(w), H = Math.round(h);
  tamano(W, H); encuadrar(v.cam, v.giro, W, H, o.contorno ? 0.8 : 0.9);
  rend.render(v.escena, v.cam);
  if (!o.contorno) { ctx.drawImage(lienzo, 0, 0, w, h); return true; }
  // contorno: silueta clara con el interior oscuro (como un plano técnico)
  const sil = siluetaDe(lienzo, W, H, o.linea || 'rgba(235,242,248,.9)');
  const g = Math.max(1, o.grosor || 1.4);
  for (const [dx, dy] of [[-g, 0], [g, 0], [0, -g], [0, g], [-g, -g], [g, g], [-g, g], [g, -g]]) ctx.drawImage(sil, dx, dy, w, h);
  ctx.drawImage(siluetaDe(lienzo, W, H, o.fondo || '#0B141D'), 0, 0, w, h);
  ctx.save(); ctx.globalAlpha = 0.28; ctx.drawImage(lienzo, 0, 0, w, h); ctx.restore();
  return true;
}
let lSil = null;
function siluetaDe(img, w, h, col) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.drawImage(img, 0, 0, w, h); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, w, h);
  return c;
}

// ------------------------------------------------------------ ovnis: hojas de fotogramas girando
const FOTOS = 24, LADO = 160;
function prepararOvni(forma, col, info) {
  const raiz = info.raiz.clone(true); const m = matsOvni(col);
  raiz.traverse((o) => { if (o.isMesh) { const p = papelOvni(forma, o.name, o.material && o.material.name); o.material = m[p]; } });
  const g = new T.Group(); const c = info.caja.getCenter(new T.Vector3()); raiz.position.copy(c).multiplyScalar(-1);
  const esc = 2 / Math.max(info.tam.x, info.tam.z); const n = new T.Group(); n.scale.setScalar(esc); n.add(raiz); g.add(n);
  // detalles propios por clase
  if (forma === 'defensor') {   // anillos-escudo
    for (const [rx, rz] of [[1.2, 0.3], [0.3, 1.1]]) { const a = new T.Mesh(new T.TorusGeometry(1.15, 0.045, 8, 48), m.luz); a.rotation.set(rx, 0, rz); a.userData.gira = true; g.add(a); }
  }
  if (forma === 'nodriza') {   // corona de luces
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const l = new T.Mesh(new T.SphereGeometry(0.06, 8, 6), m.luz); l.position.set(Math.cos(a) * 0.98, -0.12, Math.sin(a) * 0.98); g.add(l); }
  }
  if (forma === 'sonda' || forma === 'platillo' || forma === 'biomeca') {   // luz de propulsión inferior
    const l = new T.Mesh(new T.SphereGeometry(0.16, 12, 8), m.luz); l.scale.set(1, 0.35, 1); l.position.y = -info.tam.y * esc * 0.5; g.add(l);
  }
  return g;
}
export function spriteOvni(forma, col) {
  if (estado === 'error') return null;
  if (estado !== 'listo') { if (estado === 'nada') iniciar3D(); return null; }
  const clave = forma + col; if (sprites.has(clave)) return sprites.get(clave);
  const info = yaCargado(ARCHIVO_OVNI[forma] || 'ovni_sonda'); if (!info) { cargarArchivo(ARCHIVO_OVNI[forma] || 'ovni_sonda'); return null; }
  const escena = new T.Scene(); escena.environment = entorno; escena.environmentIntensity = 0.9;
  escena.add(new T.HemisphereLight(0xdff6ff, 0x0a1620, 0.8));
  const sol = new T.DirectionalLight(0xffffff, 2.6); sol.position.set(-1, 2, 1.5); escena.add(sol);
  const contra = new T.DirectionalLight(col, 1.4); contra.position.set(1, -1, -1); escena.add(contra);
  const ovni = prepararOvni(forma, col, info); escena.add(ovni);
  const cam = new T.PerspectiveCamera(30, 1, 0.1, 50); cam.position.set(0, 1.25, 4.6); cam.lookAt(0, 0, 0);
  const hoja = document.createElement('canvas'); hoja.width = LADO * FOTOS; hoja.height = LADO; const g = hoja.getContext('2d');
  tamano(LADO, LADO);
  for (let i = 0; i < FOTOS; i++) {
    ovni.rotation.y = i / FOTOS * Math.PI * 2;
    ovni.children.forEach((ch) => { if (ch.userData.gira) ch.rotation.y = i / FOTOS * Math.PI * 4; });
    rend.render(escena, cam); g.drawImage(lienzo, i * LADO, 0);
  }
  const s = { lienzo: hoja, n: FOTOS, lado: LADO };
  sprites.set(clave, s);
  return s;
}
// Dibuja un fotograma del ovni centrado en (x, y) con radio r
export function dibujarSpriteOvni(ctx, s, x, y, r, t, vel = 0.9, golpe = 0) {
  const i = Math.floor(((t * vel) % 1 + 1) % 1 * s.n) % s.n;
  const L = r * 2.7;
  ctx.drawImage(s.lienzo, i * s.lado, 0, s.lado, s.lado, x - L / 2, y - L / 2, L, L);
  if (golpe > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(0.8, golpe * 6); ctx.drawImage(s.lienzo, i * s.lado, 0, s.lado, s.lado, x - L / 2, y - L / 2, L, L); ctx.restore(); }
}

// ------------------------------------------------------------ equipo: granada, cohete y cegadora
const ARCHIVO_EQUIPO = { granada: 'granada', cohete: 'cohete', cegadora: 'cegadora' };
function hojaEquipo(k) {
  const clave = 'eq-' + k; if (sprites.has(clave)) return sprites.get(clave);
  const info = yaCargado(ARCHIVO_EQUIPO[k]); if (!info) { cargarArchivo(ARCHIVO_EQUIPO[k]); return null; }
  const escena = new T.Scene(); escena.environment = entorno;
  escena.add(new T.HemisphereLight(0xdff6ff, 0x0a1620, 1));
  const sol = new T.DirectionalLight(0xffffff, 2.4); sol.position.set(-1, 2, 2); escena.add(sol);
  const raiz = info.raiz.clone(true);
  if (k === 'cegadora') {   // bote cegador con colores propios
    const cuerpo = new T.MeshStandardMaterial({ color: 0x3a4550, metalness: 0.75, roughness: 0.35 });
    const banda = new T.MeshStandardMaterial({ color: 0x5cd6f0, emissive: 0x5cd6f0, emissiveIntensity: 0.7, roughness: 0.4 });
    raiz.traverse((o) => { if (o.isMesh) { o.material = o.material.map ? cuerpo : banda; } });
  }
  const c = info.caja.getCenter(new T.Vector3()); raiz.position.copy(c).multiplyScalar(-1);
  const g = new T.Group(); const n = new T.Group(); n.scale.setScalar(2 / Math.max(info.tam.x, info.tam.y, info.tam.z)); n.add(raiz); g.add(n); escena.add(g);
  const cam = new T.PerspectiveCamera(30, 1, 0.1, 50); cam.position.set(0, 0.6, 4.4); cam.lookAt(0, 0, 0);
  const N = 16, L = 128; const hoja = document.createElement('canvas'); hoja.width = L * N; hoja.height = L; const x = hoja.getContext('2d');
  tamano(L, L);
  for (let i = 0; i < N; i++) {
    if (k === 'cohete') { g.rotation.set(-0.35, Math.PI + 0.5, i / N * Math.PI * 2); } else { g.rotation.set(i / N * Math.PI * 2, 0.6, 0.3); }
    rend.render(escena, cam); x.drawImage(lienzo, i * L, 0);
  }
  const s = { lienzo: hoja, n: N, lado: L }; sprites.set(clave, s); return s;
}
export function dibujarEquipo3D(ctx, k, x, y, tam, t) {
  if (estado !== 'listo') { if (estado === 'nada') iniciar3D(); return false; }
  const s = hojaEquipo(k); if (!s) return false;
  const i = Math.floor(((t % 1) + 1) % 1 * s.n) % s.n;
  ctx.drawImage(s.lienzo, i * s.lado, 0, s.lado, s.lado, x - tam / 2, y - tam / 2, tam, tam);
  return true;
}
// Icono del equipo (para botones y taller): un lienzo con el modelo de 3/4
export function iconoEquipo(k, tam = 96) {
  if (estado !== 'listo') return null;
  const s = hojaEquipo(k); if (!s) return null;
  const clave = k + tam; if (iconos.has(clave)) return iconos.get(clave);
  const c = document.createElement('canvas'); c.width = c.height = tam;
  c.getContext('2d').drawImage(s.lienzo, (k === 'cohete' ? 2 : 3) * s.lado, 0, s.lado, s.lado, 0, 0, tam, tam);
  iconos.set(clave, c); return c;
}
