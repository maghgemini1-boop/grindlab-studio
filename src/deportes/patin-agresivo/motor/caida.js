/* La caída: cada tanto, en un instante cualquiera del grind, el patinador se suelta como muñeco de trapo.
   Parte desde la pose exacta que lleva, con su velocidad, así que sirve para cualquier truco sin tocarlo.
   La vuelta sigue contando igual por debajo: cuando termina, empieza la siguiente como si nada.
   - Al empezar cada vuelta hay un sorteo. No pasa en el primer minuto, ni dos vueltas seguidas, ni ajustando poses.
   - Si alguien mueve la barra, la caída desaparece y el truco sale completo.
   - Con Seguir patinando, después de una caída repite el mismo truco (ver seguir.js). Mientras se graba un video no se cae, salvo que
     la toma lo pida (encuadre.cae). En la página Rodaje solo se cae si se pide.
   Sirve en los seis spots y en todos los parques. En las rampas (interruptor caidaRampas) la física va en las coordenadas del parque, porque ahí el
   truco puede mirar hacia cualquier lado; en los demás, en las del truco. La física está en comun/avatar/muneco.js, y con qué choca, en comun/parque/choques.js. */
import * as THREE from 'three';
import { hayNovedad } from '../../../comun/base/novedades.js';
import { encuadre, sceneFocus } from '../../../comun/camara/camara.js';
import { state } from '../../../comun/estado/estado.js';
import { chestPivot, headPivot, hipAnchorL, hipAnchorR, pelvisGroup, shAnchorL, shAnchorR, talla, waistPivot } from '../../../comun/avatar/esqueleto.js';
import { cuerpoActivo } from '../../../comun/avatar/cuerpos.js';
import { armL, armR, legL, legR, updateArm, updateLeg } from '../../../comun/avatar/extremidades.js';
import { crearMuneco, P } from '../../../comun/avatar/muneco.js';
import { ponerSusto, prepararSusto } from '../../../comun/avatar/susto.js';
import { updateOutfit } from '../../../comun/avatar/torso.js';
import { grindTrailMesh, haloLeft, haloRight } from '../../../comun/efectos/contacto.js';
import { contactLight, fillLight, keyLight, neonMagentaLight } from '../../../comun/parque/escena.js';
import { choquesDe } from '../../../comun/parque/choques.js';
import { getActiveGroundY } from '../../../comun/parque/medidas.js';
import { planoDe } from '../../../comun/parque/mapa.js';
import { lugaresDelParque, marcoDelParque, parque } from '../../../comun/parque/parques.js';
import { EN_RODAJE } from '../../../comun/rodaje/modo.js';
import { smoothstep } from '../../../comun/util/matematica.js';
import { highlightSkateSurface, skateL, skateR, updateSkateCuff } from '../equipo/patines.js';
import { guardado } from '../estado/guardado.js';
import { _animAnkleL, _animAnkleR, _animElbowL, _animElbowR, _animHandPosL, _animHandPosR, _animKneeL, _animKneeR } from './comunes.js';
import { fr } from './cuadro.js';
import { apuntarEnCaida, enRampa, rumboEnRampa } from './por-rampa.js';

const ESPERA = 60000;           // ms desde que se abre la página
const DESDE = 0.446, HASTA = 0.788; // el tramo de grind
const encendida = hayNovedad('caida');

const muneco = crearMuneco(), { pos, vel } = muneco;
const previa = new Float64Array(pos.length);
const ajustando = () => state.sheet === 'estudio' && state.studioTab === 'pose';
let hayPrevia = false, cuando = -1, cayendo = false, pedida = 0, probando = false, recienCayo = false, tocada = false;
let ultimoP = -1, ultimoJugado = -1, clave = '', corrido = 0, rueda = 0;

const v3 = () => new THREE.Vector3(), q4 = () => new THREE.Quaternion();
const _a = v3(), _b = v3(), _x = v3(), _y = v3(), _z = v3(), _m = new THREE.Matrix4(), _q = q4(), _q2 = q4(), _derecha = v3();
// La física va en las coordenadas del parque (marco y su inversa) o, si no hacen falta, en las de la escena (null)
const _marco = new THREE.Matrix4(), _alParque = new THREE.Matrix4(), _w = v3();
let marcoDe = null, rumbo = 0; // rumbo: hacia dónde va el truco, en las coordenadas de la física
const punto = (i, out) => { out.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); return marcoDe ? out.applyMatrix4(_marco) : out; };
const anotar = (i, p) => { const v = marcoDe ? _w.copy(p).applyMatrix4(_alParque) : p; pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z; };
function elegirMarco() {
  marcoDe = hayNovedad('caidaRampas') && planoDe(parque.id).perfil ? marcoDelParque() : null;
  if (!marcoDe) { rumbo = 0; return; }
  _marco.copy(marcoDe); _alParque.copy(marcoDe).invert();
  rumbo = rumboEnRampa() - Math.atan2(_marco.elements[8], _marco.elements[10]);
}
// Codos, manos, rodillas y tobillos se calculan antes de que el cuerpo se incline con la rampa: aquí se llevan con él
const _j = v3(), conElCuerpo = v => _j.copy(v).applyQuaternion(pelvisGroup.parent.quaternion).add(pelvisGroup.parent.position);
const _p1 = v3(), _p2 = v3();
const medio = (a, b) => punto(a, _p1).add(punto(b, _p2)).multiplyScalar(0.5);
const queSeVe = () => `${parque.id}|${state.activeTrickId}|${state.variation}|${state.obstacle}|${state.ledgeSide}|${state.switchUpActive}|${state.switchUpQueue.length}`;

// Dónde queda la orientación de un cuerpo rígido a partir de tres puntos: `lado` va de b hacia a, `arriba` desde el medio hasta c
function marco(a, b, c, out) {
  punto(a, _a); punto(b, _b);
  _x.subVectors(_a, _b).normalize();
  _y.copy(punto(c, _z)).sub(_a.add(_b).multiplyScalar(0.5));
  _z.crossVectors(_x, _y).normalize();
  _y.crossVectors(_z, _x);
  return out.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
}
const marcoPatin = (tobillo, punta, taco, out) => {
  _z.subVectors(punto(punta, _a), punto(taco, _b)).normalize();
  _y.copy(punto(tobillo, _x)).sub(_a.add(_b).multiplyScalar(0.5));
  _x.crossVectors(_y, _z).normalize();
  _y.crossVectors(_z, _x);
  return out.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
};
// Lo que va de esos marcos a cada pieza, tal como estaba al soltarse: por eso no hay ningún salto
const suelto = { cadera: q4(), centro: v3(), cinturaC: q4(), cinturaP: q4(), pecho: q4(), origen: v3(), cabeza: q4(), mira: v3(), patin: [q4(), q4()] };
const PUNTA = [0, -0.19, 0.17], TACO = [0, -0.19, -0.11], CORONILLA = [0, 0.14, 0];
const patines = [[skateL, P.tobilloI, P.puntaI, P.tacoI], [skateR, P.tobilloD, P.puntaD, P.tacoD]];

// Lee la pose que se acaba de dibujar
function leer() {
  elegirMarco();
  anotar(P.caderaI, hipAnchorL.getWorldPosition(_a)); anotar(P.caderaD, hipAnchorR.getWorldPosition(_a));
  anotar(P.cintura, waistPivot.getWorldPosition(_a));
  anotar(P.hombroI, shAnchorL.getWorldPosition(_a)); anotar(P.hombroD, shAnchorR.getWorldPosition(_a));
  anotar(P.cabeza, headPivot.localToWorld(_a.set(...CORONILLA)));
  [[P.codoI, _animElbowL], [P.codoD, _animElbowR], [P.manoI, _animHandPosL], [P.manoD, _animHandPosR], [P.rodillaI, _animKneeL], [P.rodillaD, _animKneeR], [P.tobilloI, _animAnkleL], [P.tobilloD, _animAnkleR]]
    .forEach(([i, v]) => anotar(i, conElCuerpo(v)));
  patines.forEach(([{ root }, , punta, taco]) => {
    anotar(punta, _a.set(...PUNTA).applyQuaternion(root.quaternion).add(root.position));
    anotar(taco, _a.set(...TACO).applyQuaternion(root.quaternion).add(root.position));
  });
}
const azar = (a, b) => a + Math.random() * (b - a);
// x: hacia el costado; z: hacia adelante, por donde va el truco
const empujar = (puntos, x, y, z) => { const s = Math.sin(rumbo), k = Math.cos(rumbo); puntos.forEach(i => { vel[i * 3] += x * k + z * s; vel[i * 3 + 1] += y; vel[i * 3 + 2] += z * k - x * s; }); };
const frenar = (i, queda) => { const s = Math.sin(rumbo), k = Math.cos(rumbo), v = (vel[i * 3] * s + vel[i * 3 + 2] * k) * (1 - queda); vel[i * 3] -= v * s; vel[i * 3 + 2] -= v * k; };
const TRONCO = [P.caderaI, P.caderaD, P.cintura], ARRIBA = [P.hombroI, P.hombroD, P.cabeza];
const PIES = [P.tobilloI, P.tobilloD, P.puntaI, P.puntaD, P.tacoI, P.tacoD], RODILLAS = [P.rodillaI, P.rodillaD], MANOS = [P.manoI, P.manoD, P.codoI, P.codoD];

/* Las maneras de caerse. fuera: hacia dónde queda el piso libre (1 o -1 en x); g: cuánta gracia */
const MANERAS = {
  tropieza(fuera, g) { // los patines se clavan y él sigue de largo
    PIES.forEach(i => frenar(i, 0.12));
    empujar(TRONCO, fuera * 0.5, 1.1 * g, 0.9 * g); empujar(ARRIBA, fuera * 0.6, 1.0 * g, 2.0 * g); empujar(MANOS, fuera * 0.6, 2.2 * g, 1.6 * g);
  },
  resbala(fuera, g) { // los pies se le van para adelante
    empujar(PIES, fuera * 1.0, 2.3 * g, 2.6 * g); empujar(RODILLAS, fuera * 0.8, 1.7 * g, 1.7 * g);
    empujar(TRONCO, fuera * 0.8, 0.6 * g, 0.2); empujar(ARRIBA, fuera * 0.4, 0, -1.1 * g); empujar(MANOS, fuera * 0.4, 1.6 * g, -0.6 * g);
  },
  tambalea(fuera, g) { // se va de lado aleteando
    empujar(PIES, -fuera * 0.5, 0.7 * g, -0.4); empujar(TRONCO, fuera * 0.9, 0.7 * g, 0.2); empujar(ARRIBA, fuera * 2.0 * g, 0.3, 0.3);
    empujar([P.manoI, P.codoI], fuera, 3.2 * g, 1.4); empujar([P.manoD, P.codoD], fuera, 1.2 * g, -1.8 * g);
  },
  trompo(fuera, g) { // sale girando
    const w = azar(4.2, 6.2) * g * (Math.random() < 0.5 ? 1 : -1), cx = (pos[0] + pos[3]) / 2, cz = (pos[2] + pos[5]) / 2;
    for (let i = 0; i < pos.length / 3; i++) { vel[i * 3] += w * (pos[i * 3 + 2] - cz); vel[i * 3 + 1] += 1.5 * g; vel[i * 3 + 2] -= w * (pos[i * 3] - cx); empujar([i], fuera, 0, 0); }
    empujar(PIES, fuera * 0.4, 0.8 * g, 0.4);
  }
};
// Al principio del grind lo más probable es que se trabe; al medio, que resbale; al final, que pierda el equilibrio
const PESOS = [[0, { tropieza: 6, resbala: 2, tambalea: 1, trompo: 1 }], [0.5, { tropieza: 2, resbala: 5, tambalea: 2, trompo: 3 }], [1, { tropieza: 2, resbala: 2, tambalea: 6, trompo: 2 }]];
let anterior = '';
function elegirManera(u) {
  const k = u < 0.5 ? 0 : 1, m = (u - PESOS[k][0]) / 0.5, peso = n => (PESOS[k][1][n] * (1 - m) + PESOS[k + 1][1][n] * m) * (n === anterior ? 0.35 : 1);
  const nombres = Object.keys(MANERAS);
  let n = Math.random() * nombres.reduce((s, x) => s + peso(x), 0);
  return (anterior = nombres.find(x => (n -= peso(x)) < 0) || nombres[0]);
}

function soltar(p, dt) {
  for (let i = 0; i < pos.length; i++) vel[i] = (pos[i] - previa[i]) / dt;
  const cadera = marco(P.caderaI, P.caderaD, P.cintura, q4()).invert(), pecho = marco(P.hombroI, P.hombroD, P.cintura, q4()).invert(); // el pecho queda boca abajo en su marco: da igual, solo se compara consigo mismo
  const qC = pelvisGroup.getWorldQuaternion(q4()), qW = waistPivot.getWorldQuaternion(q4()), qP = chestPivot.getWorldQuaternion(q4()), qH = headPivot.getWorldQuaternion(q4());
  suelto.cadera.copy(cadera).multiply(qC);
  suelto.centro.copy(pelvisGroup.getWorldPosition(_b)).sub(medio(P.caderaI, P.caderaD)).applyQuaternion(cadera);
  suelto.pecho.copy(pecho).multiply(qP);
  suelto.cinturaC.copy(qC).invert().multiply(qW);
  suelto.cinturaP.copy(qP).invert().multiply(qW);
  suelto.cabeza.copy(qP).invert().multiply(qH);
  suelto.origen.copy(chestPivot.getWorldPosition(_b)).sub(medio(P.hombroI, P.hombroD)).applyQuaternion(_q.copy(qP).invert());
  suelto.mira.subVectors(punto(P.cabeza, _a), headPivot.getWorldPosition(_b)).normalize().applyQuaternion(_q.copy(qH).invert());
  patines.forEach(([{ root }, tobillo, punta, taco], i) => suelto.patin[i].copy(marcoPatin(tobillo, punta, taco, _q).invert()).multiply(root.quaternion));

  // Casi siempre cae hacia el lado por donde venía; en el cajón, al otro lado queda el cajón
  const fuera = -fr.sideSign * (Math.random() < (fr.obsInfo.isRail ? 0.6 : 0.78) ? 1 : fr.obsInfo.isRail ? -1 : -0.8), g = azar(0.85, 1.25);
  MANERAS[elegirManera((p - DESDE) / (HASTA - DESDE))](fuera, g);
  for (let i = 0; i < vel.length; i++) vel[i] += azar(-0.25, 0.25); // ninguna sale igual a otra
  muneco.soltar(choquesDe(parque.id, lugaresDelParque(), marcoDe ? null : state.obstacle), cuerpoActivo.spec.talla);
  desdeAqui();
  corrido = fr.travelZ - pelvisGroup.position.z;
  rueda = 26;
  cayendo = true;
  cuando = -1;
  recienCayo = true;
  clave = queSeVe();
  ponerSusto(true);
}
/* En una rampa el suelo no está donde dice el truco: el punto que mira la cámara y las luces siguen al cuerpo desde donde estaban al soltarse */
const luces = [keyLight, neonMagentaLight, fillLight, keyLight.target], desde = { cuerpo: v3(), foco: v3(), luces: luces.map(v3) };
const SUBE_EL_FOCO = 0.35; // ya en el suelo, mira un poco sobre él
function desdeAqui() {
  desde.cuerpo.copy(pelvisGroup.getWorldPosition(_a)); desde.foco.copy(sceneFocus);
  luces.forEach((l, i) => desde.luces[i].copy(l.position));
}
export function seguirAlCaido() {
  _a.copy(pelvisGroup.position).sub(desde.cuerpo);
  luces.forEach((l, i) => l.position.copy(desde.luces[i]).add(_a));
  keyLight.target.updateMatrixWorld();
  sceneFocus.copy(desde.foco).add(_a);
  sceneFocus.y += SUBE_EL_FOCO * smoothstep(0.1, 0.9, muneco.tiempo);
  apuntarEnCaida();
}
export const estaCayendo = () => cayendo;
// Viene llegando de recorrer el parque: el truco que sigue cuenta como una vuelta recién empezada
export function vueltaNueva() {
  levantar();
  tocada = hayPrevia = false;
  ultimoP = ultimoJugado = 1;
}
export function levantar() {
  cuando = -1;
  if (!cayendo) return;
  cayendo = false;
  ponerSusto(false);
}

function sortear() {
  const descansa = recienCayo;
  recienCayo = probando = false;
  cuando = -1;
  if (descansa || state.duelo || EN_RODAJE || ajustando() || !encendida || performance.now() < ESPERA) return;
  if (Math.random() * 100 < guardado.malaSuerte) marcar();
}
function marcar(hasta = HASTA) {
  cuando = azar(DESDE, hasta);
  prepararSusto();
}
// La próxima pasada termina en el suelo, a más tardar en el momento `hasta`. Lo usan el botón de Estudio y el modo SKATE
export function pedirCaida(hasta = HASTA) { pedida = hasta; }
export const noPedirCaida = () => { pedida = 0; levantar(); };
// Segundos desde que se soltó; 0 si no se está cayendo
export const segundosCayendo = () => (cayendo ? muneco.tiempo : 0);

/* Antes de dibujar el momento p. Devuelve true si este cuadro lo dibuja la caída.
   Con dt = 0 se está redibujando: el mismo momento se queda como está; otro momento es la barra, y ahí no hay caída. */
export function caidaSigue(p, dt) {
  if (encuadre.video && !encuadre.cae) { levantar(); return false; }
  const mismo = dt > 0 ? p >= ultimoP && p - ultimoP < 0.06 : p === ultimoP;
  if (cayendo && !(mismo && clave === queSeVe() && !state.studyPose)) levantar();
  if (dt > 0) {
    if (p < ultimoJugado - 0.3) { if (tocada) cuando = -1; else sortear(); tocada = false; }
    if (pedida && p < DESDE - 0.02 && encendida) { marcar(pedida); pedida = 0; probando = true; }
    ultimoJugado = p;
  } else if (!mismo) { cuando = -1; if (!state.freeRide) tocada = true; }
  if (!mismo) hayPrevia = false;
  ultimoP = p;
  return cayendo;
}
// Después de dibujar una pose normal
export function caidaMira(p, dt) {
  if (cuando < 0 || !(dt > 0) || state.studyPose || p < cuando - 0.03) return;
  if (p > 0.80 || (ajustando() && !probando)) { cuando = -1; return; }
  leer();
  if (hayPrevia && p >= cuando) soltar(p, dt);
  previa.set(pos);
  hayPrevia = !cayendo;
}

/* El juego lo suelta cuando se cae de verdad (ver juego/dibujo.js). va: su velocidad, en metros por segundo; sube: cuánto más alto va que en la pose
   que se acaba de dibujar */
export function caerYa(dt, va, sube) {
  prepararSusto();
  [pelvisGroup.position, skateL.root.position, skateR.root.position, _animAnkleL, _animAnkleR, _animElbowL, _animElbowR, _animHandPosL, _animHandPosR, _animKneeL, _animKneeR].forEach(v => { v.y += sube; });
  pelvisGroup.updateMatrixWorld(true);
  leer();
  for (let i = 0; i < pos.length; i += 3) { previa[i] = pos[i]; previa[i + 1] = pos[i + 1] - va.y * dt; previa[i + 2] = pos[i + 2] - va.z * dt; }
  soltar(azar(DESDE, HASTA), dt);
}
const cuerpo = [
  { pierna: legL, brazo: armL, cadera: hipAnchorL, hombro: shAnchorL, rodilla: P.rodillaI, tobillo: P.tobilloI, codo: P.codoI, mano: P.manoI, vRodilla: _animKneeL, vTobillo: _animAnkleL, vCodo: _animElbowL, vMano: _animHandPosL },
  { pierna: legR, brazo: armR, cadera: hipAnchorR, hombro: shAnchorR, rodilla: P.rodillaD, tobillo: P.tobilloD, codo: P.codoD, mano: P.manoD, vRodilla: _animKneeR, vTobillo: _animAnkleR, vCodo: _animElbowR, vMano: _animHandPosR }
];
const _qC = q4(), _qW = q4(), _qP = q4(), _qH = q4(), _raiz = v3();
export function dibujarCaida(dt) {
  if (dt > 0) muneco.avanzar(Math.min(dt, 0.1));
  // Tronco: cadera y pecho salen de sus puntos, y la cintura reparte la diferencia entre los dos
  _qC.copy(marco(P.caderaI, P.caderaD, P.cintura, _q));
  pelvisGroup.position.copy(suelto.centro).applyQuaternion(_qC).add(medio(P.caderaI, P.caderaD));
  _qC.multiply(suelto.cadera);
  _qP.copy(marco(P.hombroI, P.hombroD, P.cintura, _q)).multiply(suelto.pecho);
  _qW.copy(_qC).multiply(suelto.cinturaC).slerp(_q2.copy(_qP).multiply(suelto.cinturaP), 0.5);
  pelvisGroup.quaternion.copy(_qC);
  waistPivot.quaternion.copy(_q.copy(_qC).invert()).multiply(_qW);
  chestPivot.quaternion.copy(_q.copy(_qW).invert()).multiply(_qP);
  // La cintura y el pecho van donde están sus puntos: el torso se estira un poco en vez de separarse de los hombros
  waistPivot.position.copy(punto(P.cintura, _a)).sub(pelvisGroup.position).applyQuaternion(_q.copy(_qC).invert()).divideScalar(talla.tronco);
  chestPivot.position.copy(suelto.origen).applyQuaternion(_qP).add(medio(P.hombroI, P.hombroD)).sub(punto(P.cintura, _a)).applyQuaternion(_q.copy(_qW).invert()).divideScalar(talla.tronco);
  pelvisGroup.updateMatrixWorld(true);
  // Cabeza: cuelga del cuello hacia donde quedó su punto
  _qH.copy(_qP).multiply(suelto.cabeza);
  _a.copy(suelto.mira).applyQuaternion(_qH);
  punto(P.cabeza, _b).sub(headPivot.getWorldPosition(_raiz)).normalize();
  _qH.premultiply(_q.setFromUnitVectors(_a, _b));
  headPivot.quaternion.copy(_q.copy(_qP).invert()).multiply(_qH);
  pelvisGroup.updateMatrixWorld(true);

  updateOutfit();
  _derecha.set(1, 0, 0).transformDirection(chestPivot.matrixWorld);
  rueda *= Math.exp(-dt * 0.9); // las ruedas siguen girando solas
  cuerpo.forEach((l, i) => {
    const [patin, tobillo, punta, taco] = patines[i];
    punto(l.rodilla, l.vRodilla); punto(tobillo, l.vTobillo); punto(l.codo, l.vCodo); punto(l.mano, l.vMano);
    patin.root.position.copy(l.vTobillo);
    patin.root.quaternion.copy(marcoPatin(tobillo, punta, taco, _q)).multiply(suelto.patin[i]);
    patin.wheels.forEach(w => { w.rotation.x += rueda * dt; });
    updateLeg(l.pierna, l.cadera.getWorldPosition(_raiz), l.vRodilla, l.vTobillo, _derecha);
    updateSkateCuff(patin, l.vTobillo, l.vRodilla);
    highlightSkateSurface(patin, 'air', false);
    updateArm(l.brazo, l.hombro.getWorldPosition(_raiz), l.vCodo, l.vMano, _derecha);
  });
  // Nada de chispas ni luces de grindeo; la sombra y las cámaras van con él
  haloLeft.visible = haloRight.visible = grindTrailMesh.visible = false;
  contactLight.intensity = 0;
  fr.isGrinding = false;
  if (enRampa()) return; // ver seguirAlCaido
  fr.travelZ = pelvisGroup.position.z + corrido * (1 - smoothstep(0, 0.8, muneco.tiempo));
  fr.activeGroundY = getActiveGroundY(fr.travelZ); // en las bajadas el piso cambia con lo que avanzó él, no la vuelta
}
