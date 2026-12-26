import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crearMedidor } from '../src/comun/base/resolucion.js';

// Un equipo de mentira: tiempo(escala) = lo que tarda un cuadro a esa resolución
function correr(tiempo, { cuadros = 3000, codigo = 5, ...op } = {}) {
  const m = crearMedidor({ inicial: 1.5, maximo: 2, ...op }), visto = [m.escala];
  for (let i = 0; i < cuadros; i++) { const e = m.cuadro(tiempo(m.escala, i), typeof codigo === 'function' ? codigo(i) : codigo); if (e) visto.push(e); }
  return { final: m.escala, visto };
}
test('si sobra tiempo sube hasta 2', () => assert.deepEqual(correr(() => 16.7).visto, [1.5, 1.75, 2]));
test('en pantallas de 90 y 120 también sube, aunque el código ocupe casi todo el cuadro corto', () => {
  assert.equal(correr(() => 11.1, { codigo: 8 }).final, 2);
  assert.equal(correr(() => 8.3, { codigo: 6.2 }).final, 2);
});
test('en una de 120, si más nitidez cuesta fluidez, la devuelve', () => assert.deepEqual(correr(e => (e > 1.6 ? 12.5 : 8.3), { codigo: 4, cuadros: 1500 }).visto, [1.5, 1.75, 1.5]));
test('si el código ya llena el tiempo de 60 por segundo, no sube', () => assert.deepEqual(correr(() => 16.7, { codigo: 13 }).visto, [1.5]));
test('si la gráfica no alcanza, baja hasta donde va fluido', () => {
  const r = correr(e => (e > 1.3 ? 26 : 16.7));
  assert.equal(r.final, 1.25);
});
test('si al subir se pone lento, vuelve y no insiste enseguida', () => {
  const r = correr(e => (e > 1.6 ? 25 : 16.7), { cuadros: 1500 });
  assert.deepEqual(r.visto, [1.5, 1.75, 1.5]);
});
test('si lo lento es el código, no toca la resolución', () => assert.deepEqual(correr(() => 30, { codigo: 26 }).visto, [1.5]));
test('en ahorro de batería (30 fijos) prueba una vez y devuelve la nitidez', () => {
  const r = correr(() => 33.3, { cuadros: 1500 });
  assert.equal(r.final, 1.5);
  assert.equal(r.visto.length, 3);
});
test('no pasa del máximo de la pantalla', () => {
  assert.deepEqual(correr(() => 16.7, { maximo: 1 }).visto, [1]);
  assert.equal(correr(() => 16.7, { maximo: 1.6 }).final, 1.6);
});
