// Prueba de punta a punta: juega misiones reales con un «bot» que apunta solo.
// Uso: node tests/e2e.js [url] [carpeta-capturas]
const { chromium } = require('playwright');
const URL_ = process.argv[2] || 'http://localhost:4321/?sinsw';
const OUT = process.argv[3] || '.';
const errores = [];

async function bot(page, segundos) {
  // apunta al dron más cercano y dispara; devuelve cuando termina la partida
  return page.evaluate((seg) => new Promise((ok) => {
    const C = window.__chispazo; const t0 = performance.now();
    const paso = () => {
      const j = C.juego;
      if (!j || j.st.terminado || performance.now() - t0 > seg * 1000) { if (j) j.gatillo(false); return ok(j ? j.st.terminado : true); }
      const vivos = j.st.drones.filter((d) => d.vivo && d.nace < 0.3).sort((a, b) => a.dist - b.dist);
      const bala = j.st.balas.sort((a, b) => a.dist - b.dist)[0];
      const obj = bala && bala.dist < 3 ? bala : vivos[0];
      if (obj) { C.S._fijar(obj.yaw, obj.pitch); j.gatillo(true); setTimeout(() => j && j.gatillo(false), 30); }
      setTimeout(paso, 60);
    };
    paso();
  }), segundos);
}

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errores.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errores.push('console: ' + m.text()); });
  await page.goto(URL_);
  await page.screenshot({ path: `${OUT}/01-arranque.png` });
  await page.click('#btn-entrar');
  await page.evaluate(() => window.__chispazo.A.setAjuste('sinCamara', true));
  await page.screenshot({ path: `${OUT}/02-inicio.png` });
  await page.click('#btn-jugar');
  await page.screenshot({ path: `${OUT}/03-modos.png` });
  await page.click('.modo.activo');
  await page.waitForSelector('#btn-diaria', { timeout: 120000 });
  await page.screenshot({ path: `${OUT}/04-campana.png` });
  const diaria = await page.textContent('#btn-diaria');
  console.log('Misión del día:', diaria.replace(/\s+/g, ' ').trim());

  // Misión 1
  await page.click('[data-mision="s1"]');
  await page.screenshot({ path: `${OUT}/05-preparacion.png` });
  await page.click('#btn-listo');
  await page.waitForSelector('#calibrar.ver');
  await page.click('#btn-calibrar');
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `${OUT}/06-partida.png` });
  await page.click('#btn-zoom'); await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/07-mirilla.png` });
  await page.click('#btn-zoom');
  await page.click('.eq[data-eq="granada"]');
  const fin = await bot(page, 150);
  console.log('Misión 1 terminada:', fin);
  await page.waitForSelector('#resultado.activa', { timeout: 10000 });
  await page.waitForFunction(() => !document.querySelector('#ent-texto').classList.contains('cargando'), null, { timeout: 120000 });
  await page.screenshot({ path: `${OUT}/08-resultado.png` });
  console.log('Resultado:', (await page.textContent('#res-titulo')), '|', (await page.textContent('#res-recompensa')));
  console.log('Entrenador', await page.textContent('#ent-fuente'), ':', await page.textContent('#ent-texto'));

  // Misión de proteger (s4) y jefe (s6) con progreso forzado
  await page.evaluate(() => { const p = window.__chispazo.A._datos().perfil; ['s1', 's2', 's3', 's4', 's5'].forEach((id) => { p.misiones[id] = p.misiones[id] || 1; }); p.voltios += 5000; p.xp += 3000; });
  for (const id of ['s4', 's6', 's3']) {
    await page.evaluate((id) => window.__chispazo.abrirMision(window.__chispazo.MISIONES.find((m) => m.id === id)), id);
    await page.click('#btn-listo'); await page.waitForSelector('#calibrar.ver'); await page.click('#btn-calibrar');
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${OUT}/09-partida-${id}.png` });
    const ok = await bot(page, 160);
    await page.waitForSelector('#resultado.activa', { timeout: 15000 });
    console.log(`Misión ${id}:`, ok, await page.textContent('#res-titulo'), await page.textContent('#res-datos b'));
  }
  // Taller
  await page.evaluate(() => window.__chispazo.ir('arsenal'));
  await page.click('[data-ver="zumbido"]');
  await page.screenshot({ path: `${OUT}/10b-taller-zumbido.png` });
  await page.click('[data-comprar="zumbido"]');
  await page.click('[data-mejorar="zumbido"][data-clave="dano"]');
  await page.screenshot({ path: `${OUT}/10-taller.png` });
  await page.click('.pest[data-pest="equipo"]');
  await page.screenshot({ path: `${OUT}/11-equipo.png` });
  console.log('Arma equipada:', await page.evaluate(() => window.__chispazo.A.perfil().armaEquipada));
  // Récords y ajustes
  await page.evaluate(() => window.__chispazo.ir('records'));
  await page.screenshot({ path: `${OUT}/12-records.png` });
  await page.evaluate(() => window.__chispazo.ir('ajustes'));
  await page.waitForFunction(() => !/Comprobando/.test(document.querySelector('#aj-ia').textContent));
  await page.screenshot({ path: `${OUT}/13-ajustes.png` });

  // Sensores: simulamos girar el móvil
  const giro = await page.evaluate(async () => {
    const S = window.__chispazo.S;
    const ok = S.pedirSensores();
    window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 90, gamma: 0 }));
    await ok; S.calibrar();
    window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 330, beta: 100, gamma: 0 }));
    for (let i = 0; i < 60; i++) S.actualizar(1 / 30);
    const v = S.getVista(); return { usa: S.usaSensores(), yawGrados: Math.round(v.yaw * 57.3), pitchGrados: Math.round(v.pitch * 57.3) };
  });
  console.log('Sensores (girar 30° a la derecha y 10° arriba):', JSON.stringify(giro));

  console.log(errores.length ? 'ERRORES:\n' + errores.join('\n') : 'Sin errores en la página');
  await b.close();
  process.exit(errores.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
