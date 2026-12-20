import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARMAS, DRONES, JEFES, MISIONES, ZONAS, EQUIPO, TIPOS_ARMA, OBJETIVOS } from '../public/js/datos.js';

test('hay ~20 armas, con ids únicos y valores válidos', () => {
  assert.ok(ARMAS.length >= 20);
  assert.equal(new Set(ARMAS.map((a) => a.id)).size, ARMAS.length);
  for (const a of ARMAS) {
    assert.ok(TIPOS_ARMA[a.tipo], a.id);
    for (const k of ['dano', 'cadencia', 'cargador', 'recarga', 'zoom']) assert.ok(a[k] > 0, `${a.id}.${k}`);
    if (a.tipo === 'escopeta') assert.ok(a.perdigones > 1);
  }
  assert.equal(ARMAS.filter((a) => a.precio === 0).length, 1, 'una sola arma de regalo');
  assert.ok(ARMAS.some((a) => a.tipo === 'auto'), 'hay automáticas');
});

test('24 misiones en 4 zonas, con jefe al final de cada zona', () => {
  assert.equal(MISIONES.length, 24);
  assert.equal(new Set(MISIONES.map((m) => m.id)).size, 24);
  ZONAS.forEach((z, i) => {
    const ms = MISIONES.filter((m) => m.zona === i);
    assert.equal(ms.length, 6);
    assert.equal(ms[5].objetivo, 'jefe');
    assert.equal(ms[5].jefe, z.jefe);
  });
  for (const m of MISIONES) {
    assert.ok(OBJETIVOS[m.objetivo], m.id);
    if (m.objetivo === 'aguantar') assert.ok(m.tiempo > 0, m.id);
    if (m.objetivo === 'jefe') assert.ok(JEFES[m.jefe], m.id);
    for (const ol of m.oleadas) for (const g of ol) { assert.ok(DRONES[g.tipo], `${m.id}:${g.tipo}`); assert.ok(g.n > 0 && g.cada > 0); }
  }
});

test('equipo especial completo', () => { assert.deepEqual(Object.keys(EQUIPO).sort(), ['cegadora', 'cohete', 'granada']); });
