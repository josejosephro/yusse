import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as espera } from 'node:timers/promises';

const PUERTO = 4999;
test('el servidor sirve el juego y protege sus carpetas', async () => {
  const p = spawn(process.execPath, ['server/server.js'], { env: { ...process.env, PORT: PUERTO, SIN_HTTPS: '1', IA: '0' } });
  try {
    await espera(800);
    const r = await fetch(`http://localhost:${PUERTO}/`);
    assert.equal(r.status, 200);
    assert.match(await r.text(), /CHISPAZO/);
    const s = await (await fetch(`http://localhost:${PUERTO}/api/salud`)).json();
    assert.equal(s.ok, true); assert.equal(s.ia, false);
    assert.equal((await fetch(`http://localhost:${PUERTO}/..%2f..%2fserver%2fserver.js`)).status !== 200, true);
    assert.equal((await fetch(`http://localhost:${PUERTO}/api/ia/entrenador`, { method: 'POST', body: '{}' })).status, 503);
  } finally { p.kill(); }
});
