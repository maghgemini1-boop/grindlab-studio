/* Los skateparks y cómo se cambia de uno a otro.
   Los trucos siempre ocurren en las mismas coordenadas (las de medidas.js). Un parque con otra distribución
   dice dónde está cada spot y hacia dónde corre; al elegir uno, se mueve el parque completo hasta que ese
   spot queda bajo el patinador. Así ningún movimiento, choque ni toma tiene que saber en qué parque está. */
import * as THREE from 'three';
import { applyQuality } from '../base/calidad.js';
import { seguirParque } from '../camara/camara.js';
import { vapor } from '../efectos/clima.js';
import { state } from '../estado/estado.js';
import { armarAzotea } from './azotea/index.js';
import { ambiente, ponerAmbiente } from './ambientes.js';
import { BANCA } from './banca.js';
import { camera, domo } from './escena.js';
import { arrowGroup } from './flechas.js';
import { botella } from '../avatar/objetos.js';
import { DECK_EDGE_X, getFloorY, OBSTACLE_META, suelo } from './medidas.js';
import { oasis } from './neon.js';

export const PARQUES = {
  neon: { nombre: 'Neon Concrete Oasis', lema: 'Escondido en medio de la ciudad. Solo llegan los que saben.' },
  azotea: { nombre: 'Wireless Skyhood', lema: 'Azotea privada, nivel 94. Acceso restringido.' }
};
/* Para las tomas del Free ride: espacio = metros libres al costado antes de toparse con un muro o el vidrio;
   voltear = spots de las orillas donde la toma lejana va por el otro lado. Clave: spot-lado. */
const TOMAS = {
  neon: { espacio: { 'rail-right': DECK_EDGE_X - OBSTACLE_META.rail.centerX - 1.1 }, voltear: ['ledge-left', 'kink_rail-right'] },
  azotea: { espacio: { 'ledge-right': 4.1 }, voltear: [] }
};
export const tomasDelParque = () => TOMAS[parque.id];
export const parque = { id: 'neon', lugar: '' };
let azotea = null; // se arma la primera vez que alguien sube

// Dónde ocurre cada cosa en las coordenadas de los trucos
const destino = lugar => (lugar === 'descanso' ? { x: BANCA.x, z: BANCA.z, mira: BANCA.mira } : { x: OBSTACLE_META[lugar].centerX, z: 0, mira: 0 });
const _p = new THREE.Vector3(), _eje = new THREE.Vector3(0, 1, 0), _inversa = new THREE.Matrix4(), _paso = new THREE.Matrix4();

// Acomoda el parque para el spot (o la banca) que se va a dibujar
export function ubicarParque(lugar) {
  if (parque.id === 'neon' || parque.lugar === lugar) return;
  const { grupo, lugares } = azotea, desde = lugares[lugar], hasta = destino(lugar), giro = hasta.mira - desde.mira;
  const antes = parque.lugar && state.camFixed ? _paso.copy(grupo.matrix).invert() : null, giroAntes = grupo.rotation.y;
  _p.set(desde.x, 0, desde.z).applyAxisAngle(_eje, giro);
  grupo.rotation.y = giro;
  grupo.position.set(hasta.x - _p.x, 0, hasta.z - _p.z);
  grupo.updateMatrixWorld(true);
  _inversa.copy(grupo.matrixWorld).invert();
  parque.lugar = lugar;
  botella.visible = lugar === 'descanso'; // espera en la banca, que solo está en su lugar al sentarse
  if (antes) seguirParque(antes.premultiply(grupo.matrix), giro - giroAntes); // la cámara fija se queda donde estaba en la azotea
}

const pisoAzotea = (x, z) => { _p.set(x, 0, z).applyMatrix4(_inversa); return azotea.piso(_p.x, _p.z); };

export function cambiarParque(id) {
  if (!PARQUES[id] || id === parque.id) return;
  const arriba = id === 'azotea';
  if (arriba && !azotea) azotea = armarAzotea();
  parque.id = id;
  parque.lugar = '';
  oasis.visible = vapor.visible = botella.visible = !arriba;
  if (azotea) azotea.grupo.visible = arriba;
  suelo.altura = arriba ? pisoAzotea : getFloorY;
  // Desde la azotea se ve lejos
  camera.far = arriba ? 1700 : 160;
  camera.updateProjectionMatrix();
  domo.visible = !arriba; // la azotea trae su propio cielo
  arrowGroup.children[0].material.color.setHex(arriba ? 0xe9dcc4 : 0xffffff);
  arrowGroup.children[0].material.opacity = arriba ? 0.55 : 1;
  ponerAmbiente(ambiente.id, arriba ? azotea : null);
  applyQuality();
}
export function mojarParque(llueve) {
  if (parque.id === 'azotea') azotea.mojar(llueve ? 1 : 0);
}
// Lo que se mueve solo en el parque que se está viendo
export function animarParque(seg) {
  if (parque.id === 'azotea') azotea.animar(seg);
}
