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
import { armarSubterraneo } from './subterraneo/index.js';
import { ambiente, ponerAmbiente } from './ambientes.js';
import { BANCA } from './banca.js';
import { camera, domo } from './escena.js';
import { arrowGroup } from './flechas.js';
import { botella } from '../avatar/objetos.js';
import { DECK_EDGE_X, getFloorY, OBSTACLE_META, suelo } from './medidas.js';
import { oasis } from './neon.js';

export const PARQUES = {
  neon: { nombre: 'Neon Concrete Oasis', lema: 'Escondido en medio de la ciudad. Solo llegan los que saben.' },
  azotea: { nombre: 'Wireless Skyhood', lema: 'Azotea privada, nivel 94. Acceso restringido.', armar: armarAzotea },
  subterraneo: { nombre: 'Underground Wiredville', lema: 'Donde bajan todos los cables de la ciudad. No toques el agua.', armar: armarSubterraneo }
};
/* Para las tomas del Free ride: espacio = metros libres al costado antes de toparse con un muro o el vidrio;
   voltear = spots de las orillas donde la toma lejana va por el otro lado. Clave: spot-lado. */
const TOMAS = {
  neon: { espacio: { 'rail-right': DECK_EDGE_X - OBSTACLE_META.rail.centerX - 1.1 }, voltear: ['ledge-left', 'kink_rail-right'] },
  azotea: { espacio: { 'ledge-right': 4.1 }, voltear: [] },
  subterraneo: { espacio: { 'ledge-right': 4.2, 'down_ledge-right': 3.3, 'kink_ledge-right': 3.3, 'down_rail-left': 3.9, 'kink_rail-left': 3.9, 'rail-right': 4.4 }, voltear: ['down_ledge-right', 'kink_ledge-right'] }
};
export const tomasDelParque = () => TOMAS[parque.id];
export const parque = { id: 'neon', lugar: '' };
const armados = {}; // cada uno se arma la primera vez que alguien lo visita
let actual = null;  // el que se está viendo; null = el primero, que siempre está listo

// Dónde ocurre cada cosa en las coordenadas de los trucos
const destino = lugar => (lugar === 'descanso' ? { x: BANCA.x, z: BANCA.z, mira: BANCA.mira } : { x: OBSTACLE_META[lugar].centerX, z: 0, mira: 0 });
const _p = new THREE.Vector3(), _eje = new THREE.Vector3(0, 1, 0), _inversa = new THREE.Matrix4(), _paso = new THREE.Matrix4();

// Acomoda el parque para el spot (o la banca) que se va a dibujar
export function ubicarParque(lugar) {
  if (!actual || parque.lugar === lugar) return;
  const { grupo, lugares } = actual, desde = lugares[lugar], hasta = destino(lugar), giro = hasta.mira - desde.mira;
  const antes = parque.lugar && state.camFixed ? _paso.copy(grupo.matrix).invert() : null, giroAntes = grupo.rotation.y;
  _p.set(desde.x, 0, desde.z).applyAxisAngle(_eje, giro);
  grupo.rotation.y = giro;
  grupo.position.set(hasta.x - _p.x, -(desde.y || 0), hasta.z - _p.z); // un spot puede estar en otro nivel
  grupo.updateMatrixWorld(true);
  _inversa.copy(grupo.matrixWorld).invert();
  parque.lugar = lugar;
  botella.visible = lugar === 'descanso'; // espera en la banca, que solo está en su lugar al sentarse
  if (antes) seguirParque(antes.premultiply(grupo.matrix), giro - giroAntes); // la cámara fija se queda donde estaba
}

const pisoPropio = (x, z) => { _p.set(x, 0, z).applyMatrix4(_inversa); return actual.piso(_p.x, _p.z) + actual.grupo.position.y; };

export function cambiarParque(id) {
  if (!PARQUES[id] || id === parque.id) return;
  const { armar } = PARQUES[id];
  if (actual) actual.grupo.visible = false;
  actual = armar ? (armados[id] ||= armar()) : null;
  if (actual) actual.grupo.visible = true;
  parque.id = id;
  parque.lugar = '';
  oasis.visible = vapor.visible = botella.visible = domo.visible = !actual; // los demás traen su propio cielo
  suelo.altura = actual ? pisoPropio : getFloorY;
  suelo.muros = Boolean(actual && actual.muros);
  camera.far = actual ? actual.lejos : 160;
  camera.updateProjectionMatrix();
  arrowGroup.children[0].material.color.setHex(actual ? actual.flechas[0] : 0xffffff);
  arrowGroup.children[0].material.opacity = actual ? actual.flechas[1] : 1;
  ponerAmbiente(ambiente.id, actual);
  applyQuality();
}
export function mojarParque(llueve) {
  if (actual) actual.mojar(llueve ? 1 : 0);
}
// Lo que se mueve solo en el parque que se está viendo
export function animarParque(seg) {
  if (actual) actual.animar(seg);
}
