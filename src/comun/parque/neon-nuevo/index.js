/* Neon nuevo (interruptor neonNuevo): el parque rediseñado para los aéreos, con media tubería, bowl y rampa en esquina. Mientras se prueba es un lugar
   aparte, y el Neon de siempre no cambia. Primera etapa: solo las formas. */
import * as THREE from 'three';
import { lugarDeRampa, puntoAlAzar } from './bordes.js';
import { AMBIENTES } from '../ambientes.js';
import { pintarCielo, scene } from '../escena.js';
import { unir } from '../piezas/taller.js';
import { armarFormas } from './formas.js';
import { prepararMateriales } from './materiales.js';
import { LUGARES, piso } from './trazado.js';

export function armarNeonNuevo() {
  prepararMateriales();
  const grupo = new THREE.Group(), formas = new THREE.Group();
  armarFormas(formas);
  unir(formas);
  grupo.add(formas);
  scene.add(grupo);
  return {
    id: 'neonNuevo', grupo, lugares: LUGARES, lugarDeRampa, puntoAlAzar, piso, muros: true, ambientes: AMBIENTES, lejos: 160, flechas: [0xffffff, 1], calle: true, // calle: usa el cielo de Neon
    pintar(a) { pintarCielo(a.cielo); },
    mojar() {}, animar() {}
  };
}
