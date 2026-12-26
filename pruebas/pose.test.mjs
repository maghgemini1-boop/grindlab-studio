import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { TRICKS } from '../src/deportes/patin-agresivo/datos/trucos.js';
import { normalizarPose, normalizarPoses, normalizarTrucos } from '../src/deportes/patin-agresivo/estado/pose.js';

const publicados = JSON.parse(await readFile(new URL('../src/deportes/patin-agresivo/datos/mis-trucos.json', import.meta.url), 'utf8'));
const PIE = ['x', 'y', 'z', 'yaw', 'pitch', 'roll'], CUERPO = ['pelvisY', 'pelvisX', 'pelvisZ', 'torsoYaw', 'torsoLean', 'kneeSpread', 'outerKneeY', 'legSpread'];
function completa(p) {
  for (const pie of [p.ledgeFoot, p.outerFoot]) {
    assert.equal(typeof pie.surface, 'string');
    PIE.forEach(k => assert.ok(Number.isFinite(pie[k]), `pie.${k} = ${pie[k]}`));
  }
  CUERPO.forEach(k => assert.ok(Number.isFinite(p.body[k]), `body.${k} = ${p.body[k]}`));
  Object.entries(p.body).forEach(([k, v]) => assert.ok(k === 'armStyle' ? typeof v === 'string' : Number.isFinite(v), `${k} = ${v}`));
}

test('una pose publicada queda idéntica', () => {
  Object.entries(publicados.customPoses).forEach(([clave, ficha]) => assert.deepEqual(normalizarPose(ficha.pose), ficha.pose, clave));
  assert.deepEqual(normalizarPoses(publicados.customPoses), publicados.customPoses);
});
test('las poses de fábrica solo se completan, no cambian', () => {
  Object.values(TRICKS).forEach(t => {
    const p = normalizarPose(t.pose, t.pose);
    completa(p);
    ['ledgeFoot', 'outerFoot', 'body'].forEach(k => Object.entries(t.pose[k]).forEach(([c, v]) => assert.equal(p[k][c], v, `${t.id} ${k}.${c}`)));
  });
});
test('una pose vacía, rota o incompleta sale entera', () => {
  [undefined, null, 5, 'hola', [], {}, { ledgeFoot: {}, outerFoot: {}, body: {} }, { ledgeFoot: null, body: [] },
    { ledgeFoot: { surface: 'lava', x: 'a', y: null }, outerFoot: { z: Infinity, roll: NaN }, body: { pelvisY: '1', armStyle: 9, extra: {} } }
  ].forEach(p => completa(normalizarPose(p)));
});
test('lo que falta se toma de la pose de fábrica de ese truco', () => {
  const p = normalizarPose({ body: { torsoLean: 40 } }, TRICKS.mizou.pose);
  assert.equal(p.body.torsoLean, 40);
  assert.equal(p.body.pelvisY, TRICKS.mizou.pose.body.pelvisY);
  assert.equal(p.outerFoot.yaw, TRICKS.mizou.pose.outerFoot.yaw);
});
test('los valores absurdos se frenan', () => {
  const p = normalizarPose({ ledgeFoot: { x: 1e9, yaw: -1e9 }, body: { pelvisY: -50 } });
  assert.deepEqual([p.ledgeFoot.x, p.ledgeFoot.yaw, p.body.pelvisY], [3, -360, 0.3]);
});
test('no cambia el original ni comparte partes con él', () => {
  const p = normalizarPose(TRICKS.soul.pose);
  p.body.pelvisY = 9; p.ledgeFoot.x = 9;
  assert.notEqual(TRICKS.soul.pose.body.pelvisY, 9);
  assert.notEqual(TRICKS.soul.pose.ledgeFoot.x, 9);
});
test('las fichas sin pose se descartan y los trucos propios siempre tienen nombre y pose', () => {
  assert.deepEqual(Object.keys(normalizarPoses({ 'soul:normal': { pose: {} }, 'acid:normal': 7, 'mizou:normal': { pose: { ledgeFoot: {}, outerFoot: {}, body: {} } } })), ['mizou:normal']);
  const t = normalizarTrucos({ custom_a: { name: 4 }, custom_b: { name: ' Mío ', note: {} }, soul: { name: 'pisa' }, custom_c: null });
  assert.deepEqual(Object.keys(t), ['custom_a', 'custom_b']);
  assert.equal(t.custom_a.name, 'Sin nombre');
  assert.equal(t.custom_b.name, 'Mío');
  assert.equal(t.custom_b.note, undefined);
  completa(t.custom_a.pose);
});
