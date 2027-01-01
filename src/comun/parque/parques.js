/* Los skateparks y cómo se cambia de uno a otro.
   Los trucos siempre ocurren en las mismas coordenadas (las de medidas.js). Un parque con otra distribución
   dice dónde está cada spot y hacia dónde corre; al elegir uno, se mueve el parque completo hasta que ese
   spot queda bajo el patinador. Así ningún movimiento, choque ni toma tiene que saber en qué parque está. */
import * as THREE from 'three';
import { alBajarCalidad, applyQuality, calidadBaja } from '../base/calidad.js';
import { seguirParque } from '../camara/camara.js';
import { vapor } from '../efectos/clima.js';
import { state } from '../estado/estado.js';
import { armarAzotea } from './azotea/index.js';
import { hayNovedad } from '../base/novedades.js';
import { armarNeonNuevo } from './neon-nuevo/index.js';
import { armarSubterraneo } from './subterraneo/index.js';
import { ambiente, olvidarReflejos, ponerAmbiente } from './ambientes.js';
import { BANCA } from './banca.js';
import { camera, domo, scene } from './escena.js';
import { arrowGroup } from './flechas.js';
import { botella } from '../avatar/objetos.js';
import { DECK_EDGE_X, getFloorY, infoDe, OBSTACLE_META, RAMPAS_META, suelo } from './medidas.js';
import { oasis } from './neon.js';
import { animarDrones } from './drones.js';

export const PARQUES = {
  neon: { nombre: 'Neon Concrete Oasis', lema: 'Escondido en medio de la ciudad. Solo llegan los que saben.' },
  azotea: { nombre: 'Wireless Skyhood', lema: 'Azotea privada, nivel 94. Acceso restringido.', armar: armarAzotea },
  subterraneo: { nombre: 'Underground Wiredville', lema: 'Donde bajan todos los cables de la ciudad. No toques el agua.', armar: armarSubterraneo },
  ...(hayNovedad('neonNuevo') ? { neonNuevo: { nombre: 'Localhost Skatepub', lema: 'Los bohemios lo encontraron, lo limpiaron y subieron el volumen. Déjalo limpio o no vuelves.', armar: armarNeonNuevo } } : {})
};
/* Para las tomas del Free ride: espacio = metros libres al costado antes de toparse con un muro o el vidrio;
   voltear = spots de las orillas donde la toma lejana va por el otro lado. Clave: spot-lado. */
const TOMAS = {
  neon: { espacio: { 'rail-right': DECK_EDGE_X - OBSTACLE_META.rail.centerX - 1.1 }, voltear: ['ledge-left', 'kink_rail-right'] },
  azotea: { espacio: { 'ledge-right': 4.1, 'suelo-left': 3.7, 'suelo-right': 3.7 }, voltear: [] },
  subterraneo: { espacio: { 'ledge-right': 4.2, 'down_ledge-right': 3.3, 'kink_ledge-right': 3.3, 'down_rail-left': 3.9, 'kink_rail-left': 3.9, 'rail-right': 4.4, 'suelo-left': 3.4, 'suelo-right': 3.4 }, voltear: ['down_ledge-right', 'kink_ledge-right'] },
  neonNuevo: { espacio: { 'rail-right': 3, 'down_ledge-left': 3, 'kink_rail-right': 1.4 }, voltear: ['kink_rail-right'] }
};
export const tomasDelParque = () => TOMAS[parque.id];
export const parque = { id: 'neon', lugar: '' };
// Dónde está cada spot en las coordenadas del parque; sin valor = en las de medidas.js
export const lugaresDelParque = () => (actual ? actual.lugares : undefined);
const armados = {}; // cada uno se arma la primera vez que alguien lo visita
let actual = null;  // el que se está viendo; null = el primero, que siempre está listo

// Dónde ocurre cada cosa en las coordenadas de los trucos
const destino = lugar => (lugar === 'descanso' ? { x: BANCA.x, z: BANCA.z, mira: BANCA.mira } : { x: infoDe(lugar).centerX, z: 0, mira: 0 });
const _p = new THREE.Vector3(), _eje = new THREE.Vector3(0, 1, 0), _inversa = new THREE.Matrix4(), _paso = new THREE.Matrix4();

/* Zona de vuelo del dron, en las coordenadas de cada parque: la caja donde no hay postes, muros, árboles ni vitrinas.
   techo = lo más alto que sube; sobre = lo mismo, pero contado desde el piso de ahí (la calle baja por niveles);
   borde = altura de la baranda de vidrio, para pasar por encima al salir a mirar la ciudad;
   angulo = desde dónde mira la vista amplia, cuando de costado no hay lugar. */
const VUELO = {
  neon: { x: [-14.9, 30.3], z: [-21.6, 15.4], techo: 6.1 },
  azotea: { x: [-24.3, 33], z: [-17.6, 25], techo: 7.2, borde: 1.3 },
  subterraneo: { x: [-5.6, 5.6], z: [-52.4, 56.5], sobre: 4.8, angulo: 1.22 },
  neonNuevo: { x: [-26.4, 26.4], z: [-15.5, 18.1], techo: 6.1 }
};
let zona = null, zonaDe = '';
// La misma zona vista desde el spot actual, con el lugar, el giro y el nivel de cada spot del parque
export function zonaDeVuelo() {
  if (actual && !parque.lugar) return null; // el parque todavía no se acomoda
  if (infoDe(state.obstacle).curva) return null; // en la esquina y el bowl el dron todavía no sabe por dónde volar: acompaña de cerca
  const clave = `${parque.id}-${parque.lugar}`;
  if (zona && zonaDe === clave) return zona;
  const v = VUELO[parque.id], m = actual && actual.grupo.matrixWorld, giro = actual ? actual.grupo.rotation.y : 0, base = actual ? actual.grupo.position.y : 0;
  const aqui = (x, z) => { _p.set(x, 0, z); if (m) _p.applyMatrix4(m); return [_p.x, _p.z]; };
  const [a, b] = [aqui(v.x[0], v.z[0]), aqui(v.x[1], v.z[1])], orden = k => [Math.min(a[k], b[k]), Math.max(a[k], b[k])];
  zona = { ...v, x: orden(0), z: orden(1), borde: v.borde === undefined ? 0 : v.borde + base };
  zona.spots = Object.keys(OBSTACLE_META).map(id => {
    const l = actual ? actual.lugares[id] : destino(id), [x, z] = aqui(l.x, l.z), mira = giro + l.mira;
    return { id, x, z, y: base + (l.y || 0), s: Math.sin(mira), c: Math.cos(mira) };
  });
  zonaDe = clave;
  return zona;
}

/* A una rampa se sube por un solo lado: para entrar por la izquierda o por la derecha se corre en un sentido o en el otro. Cada sentido y cada punto del
   borde es un lugar, que se calcula la primera vez */
export function claveDeLugar(spot, lado = state.ledgeSide, sitio = state.sitio) {
  if (!infoDe(spot) || !infoDe(spot).rampa || !actual) return spot;
  const clave = `${spot}|${lado}|${sitio === null ? 'fijo' : sitio.toFixed(3)}`;
  actual.lugares[clave] ||= actual.lugarDeRampa(spot, lado === 'right' ? -1 : 1, sitio === null ? undefined : sitio);
  return clave;
}
export const hayRampas = () => Boolean(actual && actual.lugarDeRampa);
// Donde se puede hacer un truco en este parque: los de siempre y, donde las hay, las rampas
export const spotsDelParque = () => [...Object.keys(OBSTACLE_META), ...(hayNovedad('rampas') && hayRampas() ? Object.keys(RAMPAS_META) : [])];
export const sitioAlAzar = (spot, lado, azar) => (infoDe(spot).rampa ? actual.puntoAlAzar(spot, lado === 'right' ? -1 : 1, azar) : null);
// Cómo está puesto el parque en la escena: de sus coordenadas a las de la escena. null en el primero, que no se mueve
export const marcoDelParque = () => (actual ? actual.grupo.matrixWorld : null);
export const lugarActivo = () => (actual ? actual.lugares[claveDeLugar(state.obstacle)] : null);
// Acomoda el parque para el spot (o la banca) que se va a dibujar
export function ubicarParque(spot) {
  const lugar = claveDeLugar(spot);
  if (!actual || parque.lugar === lugar) return;
  const { grupo, lugares } = actual, desde = lugares[lugar], hasta = destino(spot), giro = hasta.mira - desde.mira;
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

// Lo mismo, y devuelve cuánto giró; en `movimiento` queda cómo se corrió todo
export function mudarParque(lugar, movimiento) {
  if (!actual) { movimiento.identity(); return 0; }
  const { grupo } = actual, antes = grupo.rotation.y;
  movimiento.copy(grupo.matrix).invert();
  ubicarParque(lugar);
  movimiento.premultiply(grupo.matrix);
  return grupo.rotation.y - antes;
}

const pisoPropio = (x, z) => { _p.set(x, 0, z).applyMatrix4(_inversa); return actual.piso(_p.x, _p.z) + actual.grupo.position.y; };

/* En teléfonos no caben tres parques a la vez: en calidad baja solo queda el que se ve. Los que se arman a pedido se desarman
   por completo y se arman de nuevo si alguien vuelve; el primero, que nace con la página, solo se baja de la
   tarjeta gráfica y vuelve a subir solo. */
function texturasDe(raiz, saltar) {
  const vistas = new Set();
  const mirar = o => {
    if (o === saltar) return;
    [].concat(o.material || []).forEach(m => Object.values(m).forEach(v => { if (v && v.isTexture) vistas.add(v); }));
    o.children.forEach(mirar);
  };
  mirar(raiz);
  return vistas;
}
function soltarParque(grupo, id) {
  const ajenas = texturasDe(scene, grupo); // las que también usa otra cosa se quedan
  const propias = [...texturasDe(grupo)].filter(t => !ajenas.has(t) && t !== scene.environment);
  propias.forEach(t => t.dispose());
  grupo.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.isInstancedMesh) o.dispose();
    // Los materiales del primero se conservan: casi no pesan, y prepararlos de nuevo trabaría la vuelta
    if (armados[id]) [].concat(o.material || []).forEach(m => m.dispose());
  });
  if (!armados[id]) return;
  propias.forEach(t => { if (t.image && t.image.getContext) t.image.width = t.image.height = 0; }); // los lienzos también pesan
  scene.remove(grupo);
  delete armados[id];
  olvidarReflejos(id);
}

// Suelta todos menos el que se va a ver, también los que quedaron armados de cuando la calidad era alta
function soltarOcultos(visible = parque.id) {
  Object.keys(armados).forEach(id => { if (id !== visible) soltarParque(armados[id].grupo, id); });
  if (visible !== 'neon') soltarParque(oasis, 'neon');
}
alBajarCalidad(() => soltarOcultos());

export function cambiarParque(id) {
  if (!PARQUES[id] || id === parque.id) return;
  const { armar } = PARQUES[id];
  if (infoDe(state.obstacle).rampa) Object.assign(state, { obstacle: 'ledge', sitio: null }); // las rampas para deslizar son de un solo parque
  if (actual) actual.grupo.visible = false;
  if (calidadBaja()) { // antes de armar el nuevo, para no tener los dos en memoria
    actual = null;
    soltarOcultos(id);
  }
  actual = armar ? (armados[id] ||= armar()) : null;
  if (actual) actual.grupo.visible = true;
  parque.id = id;
  parque.lugar = '';
  oasis.visible = vapor.visible = botella.visible = !actual;
  domo.visible = !actual || Boolean(actual.calle); // los demás traen su propio cielo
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
  if (actual) actual.animar(seg); else animarDrones(seg);
}
