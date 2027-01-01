import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { comoQuedo, PUNTOS, rodar, suelta } from '../src/deportes/skate/cuerpo/tabla-suelta.js';

const CAJON = { x0: -1.9, x1: -0.6, y1: 0.45, z0: -3.7, z1: 3.7 }, PIERNA = { a: [0.1, 0.06, 0.9], b: [0.6, 0.06, 1.3], r: 0.06 };
const pos = new THREE.Vector3(), quat = new THREE.Quaternion(), leer = (i, out) => out.fromArray(suelta.pos, i * 3);
function lanzar({ alto = 0.063, giro = [0, 0, 0], v = [0, 0, 0], azar = () => 0, solidos = [] }) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...giro));
  PUNTOS.forEach((p, i) => new THREE.Vector3(...p).applyQuaternion(q).add(new THREE.Vector3(0, alto, 0)).toArray(suelta.pos, i * 3));
  for (let i = 0; i < suelta.vel.length; i++) suelta.vel[i] = v[i % 3] + azar();
  suelta.soltar({ piso: 0, solidos });
}
const correr = (segundos, dt = 1 / 60) => { for (let t = 0; t < segundos; t += dt) rodar(dt); comoQuedo(leer, pos, quat); };

test('la tabla se lee tal como se soltó', () => {
  lanzar({ alto: 0.7, giro: [0.4, 1.1, -0.8] });
  comoQuedo(leer, pos, quat);
  assert.ok(pos.distanceTo(new THREE.Vector3(0, 0.7, 0)) < 1e-6);
  assert.ok(quat.angleTo(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.4, 1.1, -0.8))) < 1e-5);
});
test('derecha rueda hacia adelante, y de lado agarra', () => {
  lanzar({ v: [0, 0, 2] }); correr(0.6);
  assert.ok(pos.z > 0.7, `rodó ${pos.z}`);
  lanzar({ v: [2, 0, 0] }); correr(0.6);
  assert.ok(Math.abs(pos.x) < 0.45, `resbaló ${pos.x}`);
});
test('lanzada de cualquier forma, termina quieta, entera y sin atravesar el piso, el cajón ni una pierna', () => {
  let r = 7;
  const azar = () => (((r = (r * 16807) % 2147483647) / 2147483647) - 0.5) * 2;
  for (let s = 0; s < 60; s++) {
    lanzar({ alto: 0.75, giro: [azar() * 3, azar() * 3, azar() * 3], v: [azar() * 2, azar(), azar() * 3], azar: () => azar() * 1.5, solidos: [CAJON, PIERNA] });
    correr(3.5);
    assert.ok(suelta.pos.every(Number.isFinite));
    for (let i = 0; i < PUNTOS.length; i++) {
      const [x, y, z] = leer(i, new THREE.Vector3()).toArray();
      assert.ok(y > 0, `bajo el piso: ${y}`);
      assert.ok(Math.min(x - CAJON.x0, CAJON.x1 - x, CAJON.y1 - y, z - CAJON.z0, CAJON.z1 - z) < 0.01, 'dentro del cajón');
      assert.ok(leer(i, new THREE.Vector3()).distanceTo(new THREE.Vector3(...PUNTOS[i]).applyQuaternion(quat).add(pos)) < 0.02, 'se deformó');
      assert.ok(Math.hypot(...suelta.vel.slice(i * 3, i * 3 + 3)) < 0.8, `sigue moviéndose, tiro ${s}`);
    }
  }
});
