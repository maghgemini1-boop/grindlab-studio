/* Localhost Skatepub (interruptor neonNuevo): la azotea abandonada que encontraron los bohemios, con media tubería, bowl y rampa en esquina. Por dentro
   se sigue llamando neonNuevo, porque partió como un rediseño de Neon; el Neon de siempre no cambia. */
import * as THREE from 'three';
import { lugarDeRampa, puntoAlAzar } from './bordes.js';
import { pintarCielo, scene } from '../escena.js';
import { sembrar, unir } from '../piezas/taller.js';
import { armarFormas } from './formas.js';
import { LUCES_LOCALHOST } from './luces.js';
import { mojarPiso, pintarMateriales, prepararMateriales } from './materiales.js';
import { armarTorres } from './torres.js';
import { LUGARES, piso } from './trazado.js';

export function armarNeonNuevo() {
  sembrar(8080);
  prepararMateriales();
  const grupo = new THREE.Group(), formas = new THREE.Group(), lejos = new THREE.Group();
  armarFormas(formas);
  armarTorres(lejos);
  unir(formas); unir(lejos);
  grupo.add(formas, lejos);
  scene.add(grupo);
  return {
    id: 'neonNuevo', grupo, lugares: LUGARES, lugarDeRampa, puntoAlAzar, piso, muros: true, ambientes: LUCES_LOCALHOST, lejos: 160, flechas: [0xffffff, 1], calle: true, // calle: usa el cielo de Neon
    pintar(a) { pintarCielo(a.cielo); pintarMateriales(a.local); },
    mojar: mojarPiso, animar() {}
  };
}
