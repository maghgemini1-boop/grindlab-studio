// Neon Concrete Oasis, el primer skatepark: junta en un solo grupo todo lo que ya se armó, para poder esconderlo entero.
// Se carga justo después de la ciudad y antes de los efectos y del personaje.
import * as THREE from 'three';
import { domo, scene } from './escena.js';
import { arrowGroup } from './flechas.js';

export const oasis = new THREE.Group();
(function reunir() {
  const luces = scene.children.filter(o => o.isLight), fuera = new Set([domo, arrowGroup, ...luces, ...luces.map(l => l.target)]);
  scene.children.filter(o => !fuera.has(o)).forEach(o => oasis.add(o));
  scene.add(oasis);
})();
