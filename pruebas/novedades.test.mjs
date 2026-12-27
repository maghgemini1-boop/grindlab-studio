// Interruptores: lo nuevo se ve en el laboratorio y no le llega al público hasta lanzarlo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { NOVEDADES, hayNovedad } from '../src/comun/base/novedades.js';

test('en el laboratorio todo lo nuevo está encendido', () => {
  for (const n of Object.keys(NOVEDADES)) assert.equal(hayNovedad(n, true), true, n);
});
test('en la página pública solo está encendido lo lanzado', () => {
  for (const [n, lanzada] of Object.entries(NOVEDADES)) assert.equal(hayNovedad(n, false), lanzada, n);
});
test('un nombre mal escrito avisa en vez de esconder la función', () => {
  assert.throws(() => hayNovedad('no-existe', true), /interruptor/);
});
