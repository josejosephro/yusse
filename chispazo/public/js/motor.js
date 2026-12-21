// CHISPAZO · motor de la partida en solitario.
// Los drones viven en coordenadas angulares alrededor del jugador (giro, altura, distancia)
// y se dibujan encima de la imagen de la cámara según hacia dónde apunte el móvil.
import { DRONES, JEFES, EQUIPO, JUGADOR, ALIAS_DRONES } from './datos.js?v=5';
import { dibujarOvni } from './ovnis.js?v=5';
import { dibujarArmaFP } from './arma3d.js?v=5';
import { dibujarEquipo3D, precargar } from './tres3d.js?v=5';
import * as S from './sensores.js?v=5';
import { sfx, vibrar } from './audio.js?v=5';

const { envolver } = S;
const rnd = (a, b) => a + Math.random() * (b - a);
const C = { carbon: '#0A1620', ambar: '#FFB020', magenta: '#FF2E88', lima: '#B6FF3B', hueso: '#F4EFE6' };

export function crearJuego({ canvas, mision, arma, cargas, blindaje = 0, ajustes = {}, alEvento = () => {}, conFondo = false }) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, ppr = 600;
  const vidaMax = JUGADOR.vida + blindaje * 20;

  const st = {
    t: 0, corriendo: false, terminado: false,
    vida: vidaMax, vidaMax, escudo: JUGADOR.escudo, escudoMax: JUGADOR.escudo, sinDano: 99,
    puntos: 0, disparos: 0, aciertos: 0, bajas: 0, racha: 0, ultimaBaja: -9, multi: 1, danoRecibido: 0,
    fallos: { izq: 0, der: 0, arriba: 0, abajo: 0 }, causa: '',
    municion: arma.cargador, cargador: arma.cargador, recargando: 0, cd: 0, quiere: 0, rafaga: 0, gatillo: false, zoom: false, zoomF: 1,
    cargas: { ...cargas },
    oleada: 0, oleadas: mision.oleadas.length, cola: [], pausaOleada: 0,
    drones: [], balas: [], efectos: [], textos: [], trazos: [], granadas: [], cohetes: [], cegadoras: [],
    bateria: mision.objetivo === 'proteger' ? { yaw: 0, pitch: -0.2, dist: 3.2, vida: 300, max: 300 } : null,
    jefe: null, flash: 0, danoFx: 0, avisoVidaBaja: false, avisoMitad: false, avisoBateria: false,
    tiempoLimite: mision.tiempo || 0,
    retroceso: 0, fogonazo: 0, boca: null, balanceo: { x: 0, y: 0 }, vistaPrev: null,
  };

  // modelos 3D que va a necesitar la partida (se cargan en segundo plano)
  { const formas = new Set(); for (const ol of mision.oleadas) for (const g of ol) formas.add((DRONES[ALIAS_DRONES[g.tipo] || g.tipo] || {}).forma);
    const arch = { sonda: 'ovni_sonda', platillo: 'ovni_platillo', biomeca: 'ovni_biomeca', protector: 'ovni_protector', defensor: 'ovni_defensor' };
    precargar([arma.id, 'granada', 'cohete', 'cegadora', 'ovni_protector', ...[...formas].map((f) => arch[f]).filter(Boolean)]); }

  // ---------- tamaño ----------
  function ajustar() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ppr = H / 1.13;
  }
  ajustar();
  window.addEventListener('resize', ajustar);

  // ---------- oleadas ----------
  function prepararOleada(i) {
    st.cola = [];
    const grupos = mision.oleadas[i] || [];
    grupos.forEach((g, gi) => { for (let k = 0; k < g.n; k++) st.cola.push({ tipo: g.tipo, en: st.t + 0.6 + gi * 0.8 + k * g.cada }); });
    st.cola.sort((a, b) => a.en - b.en);
    st.oleada = i + 1;
    if (i > 0) { sfx.oleada(); alEvento('frase', 'oleada'); }
    alEvento('aviso', mision.objetivo === 'aguantar' ? '¡Que vienen!' : `Oleada ${st.oleada} de ${st.oleadas}`);
  }

  function crearDron(tipo, opciones = {}) {
    tipo = ALIAS_DRONES[tipo] || tipo;
    const base = JEFES[tipo] || DRONES[tipo] || DRONES.sonda;
    const elite = mision.elite ? 1 : 0;
    const vida = base.vida * (elite ? 1.6 : 1);
    const delante = Math.random() < 0.6;
    const v = S.getVista();
    const d = {
      tipo, base, jefe: !!base.jefe, vida, vidaMax: vida,
      escudo: (base.escudo || 0) * (elite ? 1.5 : 1), escudoMax: (base.escudo || 0) * (elite ? 1.5 : 1),
      yaw: opciones.yaw ?? envolver(v.yaw + (delante ? rnd(-1.1, 1.1) : rnd(-Math.PI, Math.PI))),
      pitch: opciones.pitch ?? rnd(0.0, 0.45), dist: opciones.dist ?? rnd(13, 17),
      vel: base.vel * (elite ? 1.15 : 1), dano: base.dano * (elite ? 1.3 : 1),
      fase: rnd(0, 7), fuego: rnd(0.5, base.ritmo || 2), cargando: 0, golpe: 0, aturdido: 0,
      saltoEn: rnd(2.5, 4), invocaEn: base.cadaInvoca || 0, rafagaPend: 0, rafagaT: 0,
      vaABateria: !!st.bateria && (base.kamikaze || Math.random() < 0.55) && !base.jefe,
      vivo: true, nace: 0.6,
    };
    st.drones.push(d);
    return d;
  }

  function iniciar() {
    st.corriendo = true; st.t = 0;
    prepararOleada(0);
    if (mision.objetivo === 'jefe') {
      const v = S.getVista();
      st.jefe = crearDron(mision.jefe, { yaw: envolver(v.yaw + rnd(-0.4, 0.4)), pitch: 0.3, dist: 16 });
      alEvento('jefe', st.jefe.base.nombre);
      alEvento('frase', 'jefe');
    }
    alEvento('frase', 'inicio');
    ultimo = performance.now();
    raf = requestAnimationFrame(bucle);
  }

  // ---------- proyección ----------
  function proyectar(yaw, pitch, cam, zoom) {
    const dy = envolver(yaw - cam.yaw), dp = pitch - cam.pitch;
    const p = ppr * zoom;
    return { x: W / 2 + dy * p, y: H / 2 - dp * p, dy, dp, p };
  }
  const radioAng = (d) => (d.base.radio || 0.4) / Math.max(0.5, d.dist);

  // distancia angular entre dos direcciones
  function sep(y1, p1, y2, p2) { return Math.hypot(envolver(y1 - y2) * Math.cos((p1 + p2) / 2), p1 - p2); }

  // ---------- disparo ----------
  function buscarBlanco(yaw, pitch, extra = 0.012) {
    let mejor = null, mejorDist = 1e9, tipoB = null;
    for (const d of st.drones) {
      if (!d.vivo || d.nace > 0.3) continue;
      if (sep(d.yaw, d.pitch, yaw, pitch) < radioAng(d) + extra && d.dist < mejorDist) { mejor = d; mejorDist = d.dist; tipoB = 'dron'; }
    }
    for (const b of st.balas) {
      if (sep(b.yaw, b.pitch, yaw, pitch) < 0.3 / Math.max(0.6, b.dist) + extra && b.dist < mejorDist) { mejor = b; mejorDist = b.dist; tipoB = 'bala'; }
    }
    return mejor ? { obj: mejor, tipo: tipoB } : null;
  }

  function danar(d, cant, opciones = {}) {
    if (!d.vivo) return;
    d.golpe = 0.12;
    if (d.escudo > 0) {
      const abs = Math.min(d.escudo, cant); d.escudo -= abs; cant -= abs;
      sfx.escudo();
    }
    if (opciones.aturdir) d.aturdido = Math.max(d.aturdido, opciones.aturdir);
    if (cant <= 0) return;
    d.vida -= cant;
    chispas(d.yaw, d.pitch, d.dist, 5, d.base.color);
    if (d.vida <= 0) matar(d);
  }

  function matar(d, sinPuntos = false) {
    d.vivo = false;
    estallar(d);
    sfx.baja();
    if (sinPuntos) return;
    st.bajas++;
    st.racha = st.t - st.ultimaBaja < 2.5 ? st.racha + 1 : 1;
    st.ultimaBaja = st.t;
    st.multi = Math.min(3, 1 + (st.racha - 1) * 0.25);
    const pts = Math.round(d.base.puntos * st.multi * (mision.elite ? 1.5 : 1));
    st.puntos += pts;
    texto(d.yaw, d.pitch, d.dist, `+${pts}`, C.ambar);
    if (st.racha >= 3 && st.racha % 3 === 0) { texto(d.yaw, d.pitch + 0.08, d.dist, '¡CHISPAZO!', C.magenta, 1.6); alEvento('frase', 'racha'); }
    vibrar(25);
    if (d.jefe) { st.flash = 0.6; sfx.explosion(); }
  }

  function disparar() {
    const v = S.getVista();
    if (st.recargando > 0) return;
    if (st.municion <= 0) { sfx.vacio(); recargar(); return; }
    st.municion--;
    st.cd = 1 / arma.cadencia;
    st.retroceso = arma.tipo === 'rayo' ? 0.15 : 1; st.fogonazo = 1;
    st.disparos++;
    const disp = arma.dispersion * (st.zoom ? 0.35 : 1);
    const balas = arma.tipo === 'escopeta' ? arma.perdigones : 1;
    let acerto = false;
    if (arma.tipo !== 'rayo' || st.disparos % 3 === 0) sfx.disparo(arma.tipo, arma.id);
    for (let i = 0; i < balas; i++) {
      const ang = rnd(0, Math.PI * 2), r = Math.sqrt(Math.random()) * disp;
      const yaw = v.yaw + Math.cos(ang) * r, pitch = v.pitch + Math.sin(ang) * r;
      const b = buscarBlanco(yaw, pitch);
      trazo(yaw, pitch, b ? b.obj.dist : 30);
      if (!b) continue;
      acerto = true;
      if (b.tipo === 'bala') { b.obj.muerta = true; chispas(b.obj.yaw, b.obj.pitch, b.obj.dist, 8, C.magenta); st.puntos += 10; continue; }
      const d = b.obj;
      if (arma.tipo === 'explosiva') explotar(d.yaw, d.pitch, d.dist, arma.dano, arma.area, false);
      else if (arma.tipo === 'cadena') {
        danar(d, arma.dano);
        let prev = d; const tocados = new Set([d]);
        for (let s = 0; s < (arma.saltos || 2); s++) {
          let sig = null, mejor = 0.7;
          for (const o of st.drones) { if (!o.vivo || tocados.has(o)) continue; const s2 = sep(o.yaw, o.pitch, prev.yaw, prev.pitch); if (s2 < mejor) { mejor = s2; sig = o; } }
          if (!sig) break;
          st.efectos.push({ tipo: 'arco', a: { yaw: prev.yaw, pitch: prev.pitch }, b: { yaw: sig.yaw, pitch: sig.pitch }, vida: 0.18 });
          danar(sig, arma.dano * 0.6); tocados.add(sig); prev = sig;
        }
      } else if (arma.tipo === 'pulso') danar(d, arma.dano, { aturdir: 1.5 });
      else danar(d, arma.dano);
      if (arma.tipo !== 'rayo') sfx.impacto();
    }
    if (acerto) st.aciertos++;
    else registrarFallo(v);
    if (st.municion <= 0) setTimeout(() => { if (st.municion <= 0 && st.recargando <= 0) recargar(); }, 150);
  }

  function registrarFallo(v) {
    let mejor = null, ms = 0.5;
    for (const d of st.drones) { if (!d.vivo) continue; const s = sep(d.yaw, d.pitch, v.yaw, v.pitch); if (s < ms) { ms = s; mejor = d; } }
    if (!mejor) return;
    const dy = envolver(mejor.yaw - v.yaw), dp = mejor.pitch - v.pitch;
    if (Math.abs(dy) >= Math.abs(dp)) { if (dy > 0) st.fallos.izq++; else st.fallos.der++; }
    else { if (dp > 0) st.fallos.abajo++; else st.fallos.arriba++; }
  }

  function recargar() {
    if (st.recargando > 0 || st.municion >= arma.cargador) return;
    st.recargando = arma.recarga; st.rafaga = 0; sfx.recarga(arma.tipo);
  }

  function explotar(yaw, pitch, dist, dano, area, grande = true) {
    for (const d of st.drones) {
      if (!d.vivo) continue;
      const s = sep(d.yaw, d.pitch, yaw, pitch);
      if (s < area + radioAng(d)) danar(d, dano * (s < radioAng(d) + 0.02 ? 1 : 0.6));
    }
    for (const b of st.balas) if (sep(b.yaw, b.pitch, yaw, pitch) < area) b.muerta = true;
    st.efectos.push({ tipo: 'boom', yaw, pitch, dist, vida: grande ? 0.6 : 0.35, max: grande ? 0.6 : 0.35, area });
    chispas(yaw, pitch, dist, grande ? 30 : 14, C.ambar);
    if (grande) { sfx.explosion(); vibrar(60); } else sfx.impacto();
  }

  function usarEquipo(k) {
    if (!st.corriendo || (st.cargas[k] || 0) <= 0) return false;
    const v = S.getVista(); const e = EQUIPO[k];
    st.cargas[k]--;
    if (k === 'granada') { st.granadas.push({ yaw: v.yaw, pitch: v.pitch, t: e.retardo, max: e.retardo }); sfx.carga(); }
    if (k === 'cohete') {
      const b = buscarBlanco(v.yaw, v.pitch, 0.07);
      const dist = b && b.tipo === 'dron' ? b.obj.dist : 15;
      st.cohetes.push({ yaw: v.yaw, pitch: v.pitch, objetivo: b && b.tipo === 'dron' ? b.obj : null, dist: 0.5, hasta: dist });
      sfx.cohete();
    }
    if (k === 'cegadora') { st.cegadoras.push({ yaw: v.yaw, pitch: v.pitch, t: 0.45, max: 0.45 }); sfx.carga(); }
    return true;
  }
  // la cegadora estalla al llegar: deja fritos a los ovnis que tienes delante
  function cegar(e) {
    const v = S.getVista();
    {
      st.flash = 1; sfx.cegadora(); vibrar([30, 40, 30]);
      for (const d of st.drones) {
        const p = proyectar(d.yaw, d.pitch, v, st.zoomF);
        if (p.x > -80 && p.x < W + 80 && p.y > -80 && p.y < H + 80) { d.aturdido = e.aturdir; d.cargando = 0; }
      }
      for (const b of st.balas) { const p = proyectar(b.yaw, b.pitch, v, st.zoomF); if (p.x > -50 && p.x < W + 50 && p.y > -50 && p.y < H + 50) b.muerta = true; }
    }
  }

  // ---------- daño al jugador ----------
  function golpearJugador(cant, causa) {
    if (st.terminado) return;
    st.sinDano = 0; st.danoRecibido += cant; st.danoFx = Math.min(1, st.danoFx + 0.5 + cant / 40);
    const abs = Math.min(st.escudo, cant); st.escudo -= abs; cant -= abs;
    st.vida = Math.max(0, st.vida - cant);
    sfx.dano(); vibrar(abs > 0 && cant === 0 ? 30 : [60, 30, 60]);
    if (st.vida <= 0) { st.causa = causa; terminar(false); }
    else if (!st.avisoVidaBaja && st.vida / st.vidaMax < 0.3) { st.avisoVidaBaja = true; alEvento('frase', 'vidaBaja'); }
  }
  function golpearBateria(cant) {
    const b = st.bateria; if (!b || st.terminado) return;
    b.vida = Math.max(0, b.vida - cant); b.golpe = 0.15;
    chispas(b.yaw, b.pitch, b.dist, 8, C.lima);
    if (!st.avisoBateria && b.vida / b.max < 0.35) { st.avisoBateria = true; alEvento('frase', 'bateriaBaja'); }
    if (b.vida <= 0) { st.causa = 'bateria'; terminar(false); }
  }

  // ---------- efectos ----------
  // explosión de un ovni: bola de fuego, onda, trozos de chapa y humo
  function estallar(d) {
    const R = radioAng(d);
    const bolas = d.jefe ? 7 : 1;
    for (let i = 0; i < bolas; i++) {
      const off = i === 0 ? [0, 0] : [rnd(-R, R) * 0.9, rnd(-R, R) * 0.6];
      st.efectos.push({ tipo: 'estallido', yaw: d.yaw + off[0], pitch: d.pitch + off[1], dist: d.dist, R: R * (i === 0 ? 1.1 : rnd(0.5, 0.8)), color: d.base.color, retardo: i * 0.16, vida: 0.6, max: 0.6 });
    }
    const trozos = d.jefe ? 40 : 14;
    for (let i = 0; i < trozos; i++) {
      const a = rnd(0, Math.PI * 2), v = rnd(0.4, 1.4) * R * 2.2;
      st.efectos.push({ tipo: 'trozo', yaw: d.yaw, pitch: d.pitch, dist: d.dist, vy: Math.cos(a) * v, vp: Math.sin(a) * v + R * 0.6, g: R * 2.4,
        rot: rnd(0, 6), vr: rnd(-12, 12), tam: rnd(0.015, 0.045) * (d.base.radio || 0.5), color: Math.random() < 0.45 ? d.base.color : (Math.random() < 0.5 ? '#9AA4B0' : '#5B6470'), vida: rnd(0.7, 1.2), max: 1.2 });
    }
    for (let i = 0; i < (d.jefe ? 8 : 3); i++) st.efectos.push({ tipo: 'humo', yaw: d.yaw + rnd(-R, R) * 0.5, pitch: d.pitch + rnd(-R, R) * 0.4, dist: d.dist, R: R * rnd(0.5, 0.9), retardo: 0.1 + i * 0.05, vida: 1.4, max: 1.4 });
    chispas(d.yaw, d.pitch, d.dist, d.jefe ? 50 : 16, '#FFD27A');
    st.temblor = Math.max(st.temblor || 0, d.jefe ? 1 : 0.25);
  }
  function chispas(yaw, pitch, dist, n, color) {
    for (let i = 0; i < n; i++) st.efectos.push({ tipo: 'chispa', yaw, pitch, dist, vy: rnd(-1, 1) * 0.6 / dist, vp: rnd(-0.6, 1) * 0.6 / dist, vida: rnd(0.3, 0.7), max: 0.7, color });
  }
  function texto(yaw, pitch, dist, txt, color, escala = 1) { st.textos.push({ yaw, pitch: pitch + 0.06, dist, txt, color, vida: 1, escala }); }
  function trazo(yaw, pitch, dist) { st.trazos.push({ yaw, pitch, dist, vida: arma.tipo === 'rayo' ? 0.05 : 0.07 }); }

  // ---------- actualización ----------
  function actualizar(dt) {
    st.t += dt;
    const v = S.actualizar(dt);

    // zoom
    const objZoom = st.zoom ? arma.zoom : 1;
    st.zoomF += (objZoom - st.zoomF) * Math.min(1, dt * 12);

    // arma
    if (st.recargando > 0) { st.recargando -= dt; if (st.recargando <= 0) { st.recargando = 0; st.municion = arma.cargador; } }
    st.cd -= dt; st.quiere -= dt;
    const auto = arma.tipo === 'auto' || arma.tipo === 'rayo';
    if (st.cd <= 0 && st.recargando <= 0) {
      if (st.rafaga > 0) { disparar(); st.rafaga--; if (st.rafaga === 0) st.cd = 0.3; }
      else if (auto && st.gatillo) disparar();
      else if (!auto && st.quiere > 0) { st.quiere = 0; if (arma.tipo === 'rafaga') { st.rafaga = 3; } else disparar(); }
    }

    // escudo
    st.sinDano += dt;
    if (st.sinDano > JUGADOR.esperaRegen) st.escudo = Math.min(st.escudoMax, st.escudo + JUGADOR.regenEscudo * dt);

    // aparición
    while (st.cola.length && st.cola[0].en <= st.t) crearDron(st.cola.shift().tipo);

    // drones
    for (const d of st.drones) {
      if (!d.vivo) continue;
      d.nace = Math.max(0, d.nace - dt); d.golpe = Math.max(0, d.golpe - dt); d.fase += dt;
      if (d.aturdido > 0) { d.aturdido -= dt; continue; }
      const b = d.base;
      // objetivo y movimiento
      const objYaw = d.vaABateria ? st.bateria.yaw : null;
      const ideal = d.vaABateria ? (b.kamikaze ? st.bateria.dist : Math.max(st.bateria.dist + 2, b.distIdeal)) : b.distIdeal;
      if (d.dist > ideal) d.dist = Math.max(ideal, d.dist - d.vel * dt);
      const zig = b.kamikaze ? 1.4 : 0.35;
      d.yaw = envolver(d.yaw + Math.sin(d.fase * (b.kamikaze ? 3 : 0.8)) * zig * dt * (3 / Math.max(2, d.dist)));
      if (objYaw != null) d.yaw = envolver(d.yaw + envolver(objYaw - d.yaw) * Math.min(1, dt * 0.6));
      const objPitch = d.vaABateria ? st.bateria.pitch + 0.15 : 0.12 + Math.sin(d.fase * 0.5) * 0.15;
      d.pitch += (objPitch - d.pitch) * Math.min(1, dt * 0.5);
      // salto del defensor
      if (b.salta) { d.saltoEn -= dt; if (d.saltoEn <= 0) { d.saltoEn = rnd(2.5, 4); chispas(d.yaw, d.pitch, d.dist, 6, b.color); d.yaw = envolver(d.yaw + rnd(-0.7, 0.7)); d.pitch = rnd(0, 0.45); } }
      // kamikaze
      if (b.kamikaze) {
        if (d.dist <= (d.vaABateria ? st.bateria.dist + 0.3 : 0.9)) {
          matar(d, true);
          explotarSobre(d);
        }
        continue;
      }
      // invocar
      if (b.invoca) { d.invocaEn -= dt; if (d.invocaEn <= 0) { d.invocaEn = b.cadaInvoca; for (let i = 0; i < 2; i++) crearDron(b.invoca, { yaw: envolver(d.yaw + rnd(-0.3, 0.3)), pitch: d.pitch, dist: d.dist + 1 }); } }
      // disparar
      if (d.dist <= ideal + 1.5) {
        d.fuego -= dt;
        if (d.fuego < 0.8 && !d.cargando) d.cargando = 0.8;
        if (d.cargando) d.cargando = Math.max(0.001, d.cargando - dt);
        if (d.fuego <= 0) { d.fuego = b.ritmo * rnd(0.85, 1.2); d.cargando = 0; d.rafagaPend = b.rafaga || 1; d.rafagaT = 0; }
      }
      if (d.rafagaPend > 0) {
        d.rafagaT -= dt;
        if (d.rafagaT <= 0) { d.rafagaPend--; d.rafagaT = 0.16; st.balas.push({ yaw: d.yaw, pitch: d.pitch, dist: d.dist, dano: d.dano, aBateria: d.vaABateria, vel: 7, color: d.base.color }); sfx.enemigo(); }
      }
    }

    function explotarSobre(d) {
      st.efectos.push({ tipo: 'boom', yaw: d.yaw, pitch: d.pitch, dist: Math.max(1, d.dist), vida: 0.5, max: 0.5, area: 0.25 });
      sfx.explosion();
      if (d.vaABateria) golpearBateria(d.dano * 2); else golpearJugador(d.dano, d.tipo);
    }

    // balas enemigas
    for (const bl of st.balas) {
      if (bl.muerta) continue;
      if (bl.aBateria) {
        bl.dist -= bl.vel * dt;
        bl.yaw = envolver(bl.yaw + envolver(st.bateria.yaw - bl.yaw) * Math.min(1, dt * 3));
        bl.pitch += (st.bateria.pitch - bl.pitch) * Math.min(1, dt * 3);
        if (bl.dist <= st.bateria.dist) { bl.muerta = true; golpearBateria(bl.dano); }
      } else {
        bl.dist -= bl.vel * dt;
        if (bl.dist <= 0.5) { bl.muerta = true; golpearJugador(bl.dano, 'disparo'); }
      }
    }
    st.balas = st.balas.filter((b) => !b.muerta);

    // granadas y cohetes
    for (const g of st.granadas) { g.t -= dt; if (g.t <= 0) { g.fin = true; explotar(g.yaw, g.pitch, 6, EQUIPO.granada.dano, EQUIPO.granada.area); } }
    st.granadas = st.granadas.filter((g) => !g.fin);
    for (const c of st.cegadoras) { c.t -= dt; if (c.t <= 0) { c.fin = true; cegar(EQUIPO.cegadora); } }
    st.cegadoras = st.cegadoras.filter((c) => !c.fin);
    for (const c of st.cohetes) {
      c.dist += 32 * dt;
      if (c.objetivo && c.objetivo.vivo) { c.yaw = c.objetivo.yaw; c.pitch = c.objetivo.pitch; c.hasta = c.objetivo.dist; }
      if (c.dist >= c.hasta) {
        c.fin = true;
        if (c.objetivo && c.objetivo.vivo) danar(c.objetivo, EQUIPO.cohete.dano);
        explotar(c.yaw, c.pitch, c.hasta, EQUIPO.cohete.dano * 0.4, EQUIPO.cohete.area);
      }
    }
    st.cohetes = st.cohetes.filter((c) => !c.fin);

    // efectos
    for (const e of st.efectos) {
      if (e.retardo > 0) { e.retardo -= dt; continue; }
      e.vida -= dt;
      if (e.tipo === 'chispa') { e.yaw += e.vy * dt; e.pitch += e.vp * dt; e.vp -= 0.25 / e.dist * dt; }
      else if (e.tipo === 'trozo') { e.yaw += e.vy * dt; e.pitch += e.vp * dt; e.vp -= e.g * dt; e.rot += e.vr * dt; }
      else if (e.tipo === 'humo') e.pitch += 0.02 * dt;
    }
    st.retroceso = Math.max(0, st.retroceso - dt * 7); st.fogonazo = Math.max(0, st.fogonazo - dt * 16);
    st.temblor = Math.max(0, (st.temblor || 0) - dt * 2.5);
    st.efectos = st.efectos.filter((e) => e.vida > 0);
    for (const tx of st.textos) { tx.vida -= dt * 0.9; tx.pitch += 0.05 * dt; }
    st.textos = st.textos.filter((t) => t.vida > 0);
    for (const tr of st.trazos) tr.vida -= dt;
    st.trazos = st.trazos.filter((t) => t.vida > 0);
    if (st.bateria && st.bateria.golpe) st.bateria.golpe = Math.max(0, st.bateria.golpe - dt);
    st.flash = Math.max(0, st.flash - dt * 1.6);
    st.danoFx = Math.max(0, st.danoFx - dt * 1.5);
    if (st.t - st.ultimaBaja > 2.5) { st.racha = 0; st.multi = 1; }

    st.drones = st.drones.filter((d) => d.vivo);

    // objetivo
    if (st.terminado) return;
    if (mision.objetivo === 'aguantar') {
      if (!st.avisoMitad && st.t >= st.tiempoLimite / 2) { st.avisoMitad = true; alEvento('frase', 'mitad'); }
      if (!st.cola.length) prepararRepeticion();
      if (st.t >= st.tiempoLimite) { for (const d of st.drones) matar(d, true); terminar(true); }
    } else if (mision.objetivo === 'jefe') {
      if (st.jefe && !st.jefe.vivo) { for (const d of st.drones) matar(d, true); terminar(true); }
      else if (!st.cola.length && st.drones.length <= 1) { st.pausaOleada += dt; if (st.pausaOleada > 4) { st.pausaOleada = 0; prepararOleada(0); } }
    } else {
      if (!st.cola.length && !st.drones.length) {
        st.pausaOleada += dt;
        if (st.oleada >= st.oleadas) terminar(true);
        else if (st.pausaOleada > 2.2) { st.pausaOleada = 0; prepararOleada(st.oleada); }
      }
    }
  }

  function prepararRepeticion() {
    // en «aguantar» la oleada se repite hasta que acaba el tiempo
    const grupos = mision.oleadas[0];
    grupos.forEach((g, gi) => { for (let k = 0; k < g.n; k++) st.cola.push({ tipo: g.tipo, en: st.t + 1 + gi * 0.5 + k * g.cada }); });
    st.cola.sort((a, b) => a.en - b.en);
  }

  // ---------- dibujo ----------
  function dibujarFondo(v, z) {
    const horizonte = H / 2 + v.pitch * ppr * z;
    // cielo azul marino de sala de control
    const cielo = ctx.createLinearGradient(0, horizonte - H, 0, horizonte);
    cielo.addColorStop(0, '#07121B'); cielo.addColorStop(1, '#123247');
    ctx.fillStyle = cielo; ctx.fillRect(0, 0, W, Math.max(0, horizonte));
    const suelo = ctx.createLinearGradient(0, horizonte, 0, horizonte + H);
    suelo.addColorStop(0, '#0F2636'); suelo.addColorStop(1, '#060E15');
    ctx.fillStyle = suelo; ctx.fillRect(0, Math.max(0, horizonte), W, H);
    // rejilla del cielo (fija en el mundo)
    ctx.strokeStyle = 'rgba(92,214,240,.07)'; ctx.lineWidth = 1;
    for (let i = 0; i < 48; i++) {
      const p = proyectar((i / 48) * Math.PI * 2, 0, v, z);
      if (Math.abs(p.dy) > 1.7) continue;
      ctx.beginPath(); ctx.moveTo(p.x, 0); ctx.lineTo(p.x, Math.max(0, horizonte)); ctx.stroke();
    }
    for (let k = 1; k < 10; k++) { const y = horizonte - k * 0.13 * ppr * z; if (y < 0) break; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    // siluetas del barrio
    for (let i = 0; i < 36; i++) {
      const yaw = (i / 36) * Math.PI * 2;
      const p = proyectar(yaw, 0, v, z);
      if (p.x < -200 || p.x > W + 200) continue;
      const alto = (0.08 + ((i * 7919) % 13) / 60) * ppr * z, ancho = (0.12 + ((i * 31) % 5) / 40) * ppr * z;
      ctx.fillStyle = '#0B1C28'; ctx.fillRect(p.x - ancho / 2, horizonte - alto, ancho, alto);
      ctx.strokeStyle = 'rgba(92,214,240,.25)'; ctx.strokeRect(p.x - ancho / 2, horizonte - alto, ancho, alto);
      if (i % 3 === 0) { ctx.fillStyle = 'rgba(92,214,240,.5)'; ctx.fillRect(p.x - 4, horizonte - alto * 0.7, 6, 6); }
    }
    // línea de horizonte y rejilla del suelo
    ctx.strokeStyle = 'rgba(92,214,240,.55)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, horizonte); ctx.lineTo(W, horizonte); ctx.stroke();
    ctx.strokeStyle = 'rgba(92,214,240,.16)'; ctx.lineWidth = 1;
    for (let i = 0; i < 24; i++) {
      const yaw = (i / 24) * Math.PI * 2; const p = proyectar(yaw, 0, v, z);
      if (Math.abs(p.dy) > 1.6) continue;
      ctx.beginPath(); ctx.moveTo(p.x, horizonte); ctx.lineTo(W / 2 + p.dy * ppr * z * 4, horizonte + H); ctx.stroke();
    }
    for (let k = 1; k < 8; k++) { const y = horizonte + (H * 0.9) * (1 - 1 / (1 + k * 0.5)); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.font = '700 13px system-ui'; ctx.fillStyle = 'rgba(143,216,240,.6)'; ctx.textAlign = 'center';
    ['FRENTE', 'DERECHA', 'ESPALDA', 'IZQUIERDA'].forEach((n, i) => { const p = proyectar(i * Math.PI / 2, 0, v, z); if (p.x > -50 && p.x < W + 50) ctx.fillText(n, p.x, horizonte + 22); });
  }

  // objeto lanzado: sale de abajo, hace un arco y cae donde apuntabas (k: 0..1 del vuelo)
  function lanzado(k3, p, k, tamFinal) {
    const x0 = W * 0.62, y0 = H + 30; const kk = Math.min(1, k);
    const x = x0 + (p.x - x0) * kk, y = y0 + (p.y - y0) * kk - Math.sin(kk * Math.PI) * H * 0.18;
    const tam = 90 + (tamFinal - 90) * kk;
    return dibujarEquipo3D(ctx, k3, x, y, tam, st.t * (kk < 1 ? 2.2 : 0.4));
  }

  function dibujarDron(d, v, z) {
    const p = proyectar(d.yaw, d.pitch, v, z);
    const r = radioAng(d) * p.p;
    if (p.x < -r * 2 || p.x > W + r * 2 || p.y < -r * 2 || p.y > H + r * 2) return false;
    const b = d.base; const t = d.fase;
    ctx.save();
    let alfa = Math.max(0.1, 1 - d.nace / 0.6);
    if (b.salta && d.saltoEn < 0.5) alfa *= 0.4 + 0.6 * Math.abs(Math.sin(t * 30));
    if (b.sigilo && d.dist > 7) alfa *= 0.35 + 0.25 * Math.abs(Math.sin(t * 2));   // camuflaje de lejos
    ctx.globalAlpha = alfa;
    const carga = d.cargando ? 1 - d.cargando / 0.8 : 0;
    if (d.aturdido > 0) { ctx.translate(p.x, p.y); ctx.rotate(Math.sin(t * 20) * 0.2); ctx.translate(-p.x, -p.y); }
    dibujarOvni(ctx, p.x, p.y, r, b, { t, k: carga, golpe: d.golpe, escudoFrac: d.escudoMax ? d.escudo / d.escudoMax : 0 });
    ctx.globalAlpha = 1;
    // aturdido
    if (d.aturdido > 0) { ctx.fillStyle = C.ambar; for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * r * 0.7, p.y - r * 1.15 + Math.sin(a) * r * 0.15, Math.max(2, r * 0.08), 0, Math.PI * 2); ctx.fill(); } }
    // barra de vida
    if (!d.jefe && (d.vida < d.vidaMax)) {
      const w = Math.max(28, r * 1.6); ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(p.x - w / 2, p.y - r * 1.45, w, 5);
      ctx.fillStyle = b.color; ctx.fillRect(p.x - w / 2, p.y - r * 1.45, w * Math.max(0, d.vida / d.vidaMax), 5);
    }
    ctx.restore();
    return true;
  }

  function dibujarBateria(v, z) {
    const b = st.bateria; const p = proyectar(b.yaw, b.pitch, v, z);
    const w = 0.28 / b.dist * p.p, h = 0.42 / b.dist * p.p;
    if (p.x < -w || p.x > W + w) return false;
    ctx.save(); ctx.translate(p.x + (b.golpe ? rnd(-3, 3) : 0), p.y);
    ctx.fillStyle = '#2b2632'; ctx.strokeStyle = C.lima; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.lima; ctx.fillRect(-w * 0.15, -h / 2 - h * 0.08, w * 0.3, h * 0.08);
    const frac = b.vida / b.max;
    ctx.fillStyle = frac > 0.35 ? C.lima : C.magenta;
    ctx.fillRect(-w / 2 + 6, h / 2 - 6 - (h - 12) * frac, w - 12, (h - 12) * frac);
    ctx.fillStyle = C.carbon; ctx.font = `900 ${Math.max(12, w * 0.35)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('⚡', 0, 0);
    ctx.restore();
    return true;
  }

  function flechaFuera(yaw, pitch, v, z, color) {
    const p = proyectar(yaw, pitch, v, z);
    if (p.x > 0 && p.x < W && p.y > 0 && p.y < H) return;
    const ang = Math.atan2(-(p.dp), p.dy);
    const m = 34; const cx = W / 2, cy = H / 2;
    const k = Math.min((W / 2 - m) / Math.abs(Math.cos(ang) || 1e-6), (H / 2 - m) / Math.abs(Math.sin(ang) || 1e-6));
    const x = cx + Math.cos(ang) * k, y = cy + Math.sin(ang) * k;
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -10); ctx.lineTo(-3, 0); ctx.lineTo(-8, 10); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function dibujar() {
    const v = S.getVista(); const z = st.zoomF;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (st.temblor > 0) { const a = st.temblor * 7; ctx.translate(rnd(-a, a), rnd(-a, a)); }
    if (conFondo) dibujarFondo(v, z);

    if (st.bateria) { if (!dibujarBateria(v, z)) flechaFuera(st.bateria.yaw, st.bateria.pitch, v, z, C.lima); }

    // drones (los lejanos primero)
    const orden = [...st.drones].sort((a, b) => b.dist - a.dist);
    let apuntando = false;
    for (const d of orden) {
      const vis = dibujarDron(d, v, z);
      if (!vis) flechaFuera(d.yaw, d.pitch, v, z, d.cargando ? '#fff' : d.base.color);
      if (sep(d.yaw, d.pitch, v.yaw, v.pitch) < radioAng(d) + 0.012) apuntando = true;
    }

    // balas enemigas: chispas que se acercan
    for (const b of st.balas) {
      const p = proyectar(b.yaw, b.pitch, v, z); const r = Math.min(70, 0.22 / Math.max(0.4, b.dist) * p.p + 3);
      if (p.x < -r || p.x > W + r || p.y < -r || p.y > H + r) { if (!b.aBateria) flechaFuera(b.yaw, b.pitch, v, z, b.color || C.magenta); continue; }
      ctx.save(); ctx.shadowColor = b.color || C.magenta; ctx.shadowBlur = 20; ctx.fillStyle = b.color || C.magenta;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.45, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }

    // granadas
    for (const g of st.granadas) {
      const p = proyectar(g.yaw, g.pitch, v, z); const k = 1 - g.t / g.max;
      ctx.strokeStyle = C.ambar; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.arc(p.x, p.y, EQUIPO.granada.area * p.p * (0.4 + 0.6 * k), 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      const vuelo = Math.min(1, (g.max - g.t) / 0.4);
      if (!lanzado('granada', p, vuelo, 24)) { ctx.fillStyle = Math.sin(st.t * 30) > 0 ? C.magenta : C.ambar; ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, Math.PI * 2); ctx.fill(); }
      else if (vuelo >= 1 && Math.sin(st.t * 30) > 0) { ctx.fillStyle = C.magenta; ctx.beginPath(); ctx.arc(p.x, p.y - 12, 3, 0, Math.PI * 2); ctx.fill(); }
    }
    for (const c of st.cegadoras) { const p = proyectar(c.yaw, c.pitch, v, z); lanzado('cegadora', p, 1 - c.t / c.max, 22); }
    // cohetes
    for (const c of st.cohetes) {
      const p = proyectar(c.yaw, c.pitch, v, z); const k = c.dist / Math.max(1, c.hasta);
      const x = W / 2 + (p.x - W / 2) * k, y = H - (H - p.y) * k;
      const tam = 70 * (1 - k) + 12;
      const g = ctx.createRadialGradient(x, y + tam * 0.25, 0, x, y + tam * 0.25, tam * 0.7);
      g.addColorStop(0, 'rgba(255,250,220,.95)'); g.addColorStop(0.35, 'rgba(255,176,32,.7)'); g.addColorStop(1, 'rgba(255,90,20,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y + tam * 0.25, tam * 0.7, 0, Math.PI * 2); ctx.fill();
      if (!dibujarEquipo3D(ctx, 'cohete', x, y, tam, st.t * 3)) { ctx.fillStyle = C.ambar; ctx.beginPath(); ctx.arc(x, y, 10 * (1 - k) + 4, 0, Math.PI * 2); ctx.fill(); }
    }

    // efectos
    for (const e of st.efectos) {
      if (e.tipo === 'chispa') {
        const p = proyectar(e.yaw, e.pitch, v, z); ctx.globalAlpha = Math.max(0, e.vida / e.max); ctx.fillStyle = e.color;
        ctx.fillRect(p.x - 2, p.y - 2, 4, 4); ctx.globalAlpha = 1;
      } else if (e.tipo === 'boom') {
        const p = proyectar(e.yaw, e.pitch, v, z); const k = 1 - e.vida / e.max;
        const R = e.area * p.p * (0.3 + k);
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, R);
        g.addColorStop(0, `rgba(255,255,255,${1 - k})`); g.addColorStop(0.4, `rgba(255,176,32,${0.9 * (1 - k)})`); g.addColorStop(1, 'rgba(255,46,136,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, Math.PI * 2); ctx.fill();
      } else if (e.tipo === 'estallido') {
        if (e.retardo > 0) continue;
        const p = proyectar(e.yaw, e.pitch, v, z); const k = 1 - e.vida / e.max; const R = e.R * p.p;
        if (k < 0.12) { ctx.fillStyle = `rgba(255,255,255,${1 - k / 0.12})`; ctx.beginPath(); ctx.arc(p.x, p.y, R * 1.8, 0, Math.PI * 2); ctx.fill(); }
        const rb = R * (0.7 + 1.5 * Math.sqrt(k));
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rb);
        g.addColorStop(0, `rgba(255,255,230,${1 - k})`); g.addColorStop(0.25, `rgba(255,214,110,${0.95 * (1 - k)})`);
        g.addColorStop(0.55, `rgba(255,120,40,${0.8 * (1 - k)})`); g.addColorStop(0.8, e.color + Math.round(160 * (1 - k)).toString(16).padStart(2, '0')); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, rb, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = `rgba(255,236,190,${0.8 * (1 - k)})`; ctx.lineWidth = Math.max(1, 6 * (1 - k));
        ctx.beginPath(); ctx.arc(p.x, p.y, R * (0.6 + 3.2 * k), 0, Math.PI * 2); ctx.stroke();
      } else if (e.tipo === 'trozo') {
        const p = proyectar(e.yaw, e.pitch, v, z); const t = Math.max(2, e.tam * p.p);
        ctx.save(); ctx.globalAlpha = Math.min(1, e.vida / 0.3); ctx.translate(p.x, p.y); ctx.rotate(e.rot); ctx.fillStyle = e.color;
        ctx.beginPath(); ctx.moveTo(-t, -t * 0.6); ctx.lineTo(t, -t * 0.2); ctx.lineTo(t * 0.3, t * 0.7); ctx.lineTo(-t * 0.8, t * 0.4); ctx.closePath(); ctx.fill();
        ctx.restore();
      } else if (e.tipo === 'humo') {
        if (e.retardo > 0) continue;
        const p = proyectar(e.yaw, e.pitch, v, z); const k = 1 - e.vida / e.max; const R = e.R * p.p * (0.6 + 1.4 * k);
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, R);
        g.addColorStop(0, `rgba(60,66,74,${0.45 * (1 - k)})`); g.addColorStop(1, 'rgba(60,66,74,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, Math.PI * 2); ctx.fill();
      } else if (e.tipo === 'arco') {
        const a = proyectar(e.a.yaw, e.a.pitch, v, z), b = proyectar(e.b.yaw, e.b.pitch, v, z);
        ctx.strokeStyle = C.lima; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a.x, a.y);
        for (let i = 1; i < 6; i++) ctx.lineTo(a.x + (b.x - a.x) * i / 6 + rnd(-10, 10), a.y + (b.y - a.y) * i / 6 + rnd(-10, 10));
        ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }
    // trazos de disparo
    const boca = st.zoomF > 1.05 || !st.boca ? { x: W * 0.62, y: H + 10 } : st.boca;
    for (const tr of st.trazos) {
      const p = proyectar(tr.yaw, tr.pitch, v, z);
      ctx.strokeStyle = arma.tipo === 'rayo' ? C.lima : C.ambar; ctx.lineWidth = arma.tipo === 'rayo' ? 4 : 2.5;
      ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.moveTo(boca.x, boca.y); ctx.lineTo(p.x, p.y); ctx.stroke(); ctx.shadowBlur = 0;
    }
    // textos
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const tx of st.textos) {
      const p = proyectar(tx.yaw, tx.pitch, v, z); ctx.globalAlpha = Math.min(1, tx.vida * 2);
      ctx.font = `900 ${Math.round(18 * tx.escala)}px system-ui`; ctx.lineWidth = 4; ctx.strokeStyle = C.carbon; ctx.strokeText(tx.txt, p.x, p.y);
      ctx.fillStyle = tx.color; ctx.fillText(tx.txt, p.x, p.y); ctx.globalAlpha = 1;
    }

    // arma en primera persona
    if (st.zoomF < 1.05) {
      const pv = st.vistaPrev || v;
      const dyaw = envolver(v.yaw - pv.yaw), dp = v.pitch - pv.pitch; st.vistaPrev = { yaw: v.yaw, pitch: v.pitch };
      st.balanceo.x += (Math.max(-2.5, Math.min(2.5, dyaw * 60)) - st.balanceo.x) * 0.15;
      st.balanceo.y += (Math.max(-2, Math.min(2, -dp * 50)) - st.balanceo.y) * 0.15;
      st.boca = dibujarArmaFP(ctx, W, H, arma, {
        t: st.t, retroceso: st.retroceso, fogonazo: st.fogonazo, balanceo: st.balanceo, zurdo: !!ajustes.zurdo,
        recarga: st.recargando > 0 ? 1 - st.recargando / arma.recarga : -1,
      });
    }
    // mirilla
    if (st.zoomF > 1.05) {
      const k = Math.min(1, (st.zoomF - 1) / Math.max(0.1, arma.zoom - 1));
      const R = Math.min(W, H) * 0.42;
      ctx.save(); ctx.globalAlpha = 0.85 * k; ctx.fillStyle = C.carbon;
      ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(W / 2, H / 2, R, 0, Math.PI * 2, true); ctx.fill('evenodd');
      ctx.strokeStyle = C.ambar; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(W / 2, H / 2, R, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(W / 2 - R, H / 2); ctx.lineTo(W / 2 + R, H / 2); ctx.moveTo(W / 2, H / 2 - R); ctx.lineTo(W / 2, H / 2 + R); ctx.stroke();
      ctx.restore();
    }
    // punto de mira
    const col = apuntando ? C.magenta : C.ambar;
    const abre = 8 + arma.dispersion * ppr * z * (st.zoom ? 0.35 : 1) + (st.cd > 0 ? 3 : 0);
    ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.shadowColor = col; ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.moveTo(W / 2 - abre - 10, H / 2); ctx.lineTo(W / 2 - abre, H / 2);
    ctx.moveTo(W / 2 + abre, H / 2); ctx.lineTo(W / 2 + abre + 10, H / 2);
    ctx.moveTo(W / 2, H / 2 - abre - 10); ctx.lineTo(W / 2, H / 2 - abre);
    ctx.moveTo(W / 2, H / 2 + abre); ctx.lineTo(W / 2, H / 2 + abre + 10);
    ctx.stroke(); ctx.shadowBlur = 0;
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(W / 2, H / 2, 2.5, 0, Math.PI * 2); ctx.fill();
    // zigzag de rayo junto a la mira (marca)
    if (st.recargando > 0) {
      const k = 1 - st.recargando / arma.recarga;
      ctx.strokeStyle = C.lima; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(W / 2, H / 2, 26, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); ctx.stroke();
    }

    // daño recibido
    if (st.danoFx > 0) {
      const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.7);
      g.addColorStop(0, 'rgba(255,46,136,0)'); g.addColorStop(1, `rgba(255,46,136,${0.55 * st.danoFx})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    if (st.vida / st.vidaMax < 0.3 && !st.terminado) {
      ctx.fillStyle = `rgba(255,46,136,${0.12 + 0.08 * Math.sin(st.t * 6)})`; ctx.fillRect(0, 0, W, H);
    }
    if (st.flash > 0) { ctx.fillStyle = `rgba(255,255,240,${Math.min(0.9, st.flash)})`; ctx.fillRect(0, 0, W, H); }
  }

  // ---------- radar ----------
  function radar(rc) {
    if (!rc) return;
    const c = rc.getContext('2d'); const s = rc.width; const m = s / 2; const v = S.getVista();
    c.clearRect(0, 0, s, s);
    c.fillStyle = 'rgba(21,18,28,.7)'; c.beginPath(); c.arc(m, m, m - 1, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(255,176,32,.5)'; c.lineWidth = 2; c.stroke();
    // cono de visión
    const fov = (W / (ppr * st.zoomF)) / 2;
    c.fillStyle = 'rgba(255,176,32,.15)'; c.beginPath(); c.moveTo(m, m); c.arc(m, m, m - 2, -Math.PI / 2 - fov, -Math.PI / 2 + fov); c.closePath(); c.fill();
    const punto = (yaw, dist, color, r) => {
      const a = envolver(yaw - v.yaw) - Math.PI / 2; const k = Math.min(1, dist / 18) * (m - 6);
      c.fillStyle = color; c.beginPath(); c.arc(m + Math.cos(a) * k, m + Math.sin(a) * k, r, 0, Math.PI * 2); c.fill();
    };
    if (st.bateria) punto(st.bateria.yaw, st.bateria.dist, C.lima, 5);
    for (const d of st.drones) punto(d.yaw, d.dist, d.cargando ? '#fff' : d.base.color, d.jefe ? 6 : 3.5);
    for (const b of st.balas) punto(b.yaw, b.dist, '#fff', 2);
    c.fillStyle = C.hueso; c.beginPath(); c.arc(m, m, 3, 0, Math.PI * 2); c.fill();
  }

  // ---------- bucle ----------
  let raf = 0, ultimo = 0;
  function bucle(ahora) {
    const dt = Math.min(0.05, (ahora - ultimo) / 1000); ultimo = ahora;
    if (st.corriendo) actualizar(dt);
    else S.actualizar(dt);
    dibujar();
    alEvento('hud', st);
    if (!destruido) raf = requestAnimationFrame(bucle);
  }

  function terminar(victoria) {
    if (st.terminado) return;
    st.terminado = true; st.corriendo = false;
    const precision = st.disparos ? st.aciertos / st.disparos : 0;
    const vidaPct = st.vida / st.vidaMax;
    let estrellas = 0;
    if (victoria) { estrellas = 1; if (vidaPct >= 0.5) estrellas++; if (precision >= 0.45) estrellas++; }
    if (victoria) { sfx.victoria(); alEvento('frase', 'victoria'); } else { sfx.derrota(); alEvento('frase', 'derrota'); }
    setTimeout(() => alEvento('fin', {
      victoria, puntos: st.puntos, disparos: st.disparos, aciertos: st.aciertos, precision,
      bajas: st.bajas, vidaPct, tiempo: Math.round(st.t), estrellas, causa: st.causa, danoRecibido: Math.round(st.danoRecibido),
      fallos: st.fallos, armaId: arma.id, objetivo: mision.objetivo, oleadaAlcanzada: st.oleada, oleadas: st.oleadas,
    }), 1100);
  }

  let destruido = false;
  return {
    st,
    iniciar,
    pausar() { st.corriendo = false; st.gatillo = false; },
    reanudar() { if (!st.terminado) { st.corriendo = true; ultimo = performance.now(); } },
    destruir() { destruido = true; cancelAnimationFrame(raf); window.removeEventListener('resize', ajustar); },
    gatillo(on) { if (!st.corriendo) return; if (on) st.quiere = 0.2; st.gatillo = on; },
    recargar,
    alternarZoom(v) { st.zoom = v == null ? !st.zoom : v; },
    usarEquipo,
    radar,
    pxPorRad: () => ppr * st.zoomF,
    rendirse() { st.causa = 'abandono'; terminar(false); },
    rotarMundo(delta) {
      for (const d of st.drones) d.yaw = envolver(d.yaw + delta);
      for (const b of st.balas) b.yaw = envolver(b.yaw + delta);
      for (const g of st.granadas) g.yaw = envolver(g.yaw + delta);
      for (const g of st.cegadoras) g.yaw = envolver(g.yaw + delta);
      if (st.bateria) st.bateria.yaw = envolver(st.bateria.yaw + delta);
    },
  };
}
