/* La caída en el skate: el skater se suelta como muñeco de trapo, y la tabla sale por su lado. Los dos parten desde la pose exacta que llevan, con su
   velocidad, así que sirve para cualquier truco sin tocarlo. La vuelta sigue contando por debajo: al terminar, empieza la siguiente.
   - En cajones y barandas se cae mientras desliza; en el piso, en el aire o al caer; en el manual, cuando se le va el equilibrio.
   - Al empezar cada vuelta hay un sorteo. No pasa en el primer minuto, ni dos vueltas seguidas, ni en Estudio, ni al grabar un video.
   - Con dt = 0 no hay caída: sale siempre la pose exacta.
   La física está en comun/avatar/muneco.js; con qué choca, en comun/parque/choques.js. El patín tiene la suya, aparte. */
import * as THREE from 'three';
import { cuerpoActivo } from '../../../comun/avatar/cuerpos.js';
import { chestPivot, headPivot, hipAnchorL, hipAnchorR, pelvisGroup, shAnchorL, shAnchorR, talla, waistPivot } from '../../../comun/avatar/esqueleto.js';
import { armL, armR, legL, legR, updateArm, updateLeg } from '../../../comun/avatar/extremidades.js';
import { crearMuneco, CUERPO, P } from '../../../comun/avatar/muneco.js';
import { ponerSusto, prepararSusto } from '../../../comun/avatar/susto.js';
import { updateOutfit } from '../../../comun/avatar/torso.js';
import { apagarVida } from '../../../comun/avatar/vida.js';
import { hayNovedad } from '../../../comun/base/novedades.js';
import { encuadre, sceneFocus } from '../../../comun/camara/camara.js';
import { grindTrailMesh, haloLeft, haloRight } from '../../../comun/efectos/contacto.js';
import { state } from '../../../comun/estado/estado.js';
import { choquesDe } from '../../../comun/parque/choques.js';
import { camera, contactLight, fillLight, keyLight, neonMagentaLight } from '../../../comun/parque/escena.js';
import { planoDe } from '../../../comun/parque/mapa.js';
import { getActiveGroundY, infoDe } from '../../../comun/parque/medidas.js';
import { lugaresDelParque, marcoDelParque, parque } from '../../../comun/parque/parques.js';
import { smoothstep } from '../../../comun/util/matematica.js';
import { EN_RODAJE } from '../../../comun/rodaje/modo.js';
import { ponerTabla, tabla } from '../equipo/tabla.js';
import { ponerZapato, zapatos } from '../../../comun/avatar/zapatillas.js';
import { VUELTAS_POR_SEGUNDO } from '../motor/fases.js';
import { SUELA } from '../motor/medidas.js';
import { manos } from './brazos.js';
import { roce } from './efectos.js';
import { rodillas } from './piernas.js';
import { comoQuedo, PUNTOS, rodar, suelta } from './tabla-suelta.js';

const ESPERA = 60000, MALA_SUERTE = 4;  // ms desde que se abre la página; de cada 100 vueltas, en cuántas se cae
const DURA = 2.7;                       // segundos en el suelo antes de volver a empezar, a velocidad normal
// En qué parte de la vuelta puede caerse, según la clase de truco (motor/fases.js)
const CUANDO = { obstaculo: [0.455, 0.770], piso: [0.550, 0.632], manual: [0.465, 0.720] };
const AL_FRENTE = 1.35; // en un cajón cae hacia la cámara, con un poco más de fuerza para despegarse del borde de atrás
const encendida = hayNovedad('caidaSkate');

// El mismo muñeco, pero con zapatillas: pesan menos que los patines, y agarran
const PIES = [P.tobilloI, P.tobilloD, P.puntaI, P.puntaD, P.tacoI, P.tacoD], RODILLAS = [P.rodillaI, P.rodillaD], MANOS = [P.manoI, P.manoD, P.codoI, P.codoD];
const TRONCO = [P.caderaI, P.caderaD, P.cintura], ARRIBA = [P.hombroI, P.hombroD, P.cabeza];
const enPies = (lista, valor) => lista.map((v, i) => (i >= P.tobilloI ? valor : v));
// El tobillo tampoco se dobla de más: distancias de la rodilla a la punta y al taco del pie
const TOBILLOS = [[P.rodillaI, P.puntaI, 0.36, 0.57], [P.rodillaD, P.puntaD, 0.36, 0.57], [P.rodillaI, P.tacoI, 0.40, 0.54], [P.rodillaD, P.tacoD, 0.40, 0.54]];
const muneco = crearMuneco({ ...CUERPO, limites: [...CUERPO.limites, ...TOBILLOS], liviano: enPies(CUERPO.liviano, 1.3), roce: enPies(CUERPO.roce, 0.32) }), { pos, vel } = muneco;
const previa = new Float64Array(pos.length), previaTabla = new Float64Array(suelta.pos.length);
let hayPrevia = false, cuando = -1, cayendo = false, pedida = 0, recienCayo = false, tocada = false, calma = 1, rodado = 0, ultimoP = -1, ultimoJugado = -1, clave = '';

const v3 = () => new THREE.Vector3(), q4 = () => new THREE.Quaternion();
const _a = v3(), _b = v3(), _c = v3(), _x = v3(), _y = v3(), _z = v3(), _m = new THREE.Matrix4(), _q = q4(), _q2 = q4(), _derecha = v3(), _p1 = v3(), _p2 = v3();
const queSeVe = () => `${parque.id}|${state.activeTrickId}|${state.cara}|${state.pie}|${state.obstacle}|${state.ledgeSide}`;

/* La física va en las coordenadas del parque donde hay curvas con que chocar, y si no, en las de la escena (marco null) */
const _marco = new THREE.Matrix4(), _alParque = new THREE.Matrix4(), _w = v3();
let marco = null, rumbo = 0; // rumbo: hacia dónde avanza, en las coordenadas de la física
function elegirMarco() {
  marco = planoDe(parque.id).perfil ? marcoDelParque() : null;
  rumbo = 0;
  if (!marco) return;
  _marco.copy(marco); _alParque.copy(marco).invert();
  rumbo = -Math.atan2(_marco.elements[8], _marco.elements[10]);
}
const leerDe = de => (i, out) => { out.set(de[i * 3], de[i * 3 + 1], de[i * 3 + 2]); return marco ? out.applyMatrix4(_marco) : out; };
const punto = leerDe(pos), puntoTabla = leerDe(suelta.pos);
function anotar(en, i, p) { const v = marco ? _w.copy(p).applyMatrix4(_alParque) : p; en[i * 3] = v.x; en[i * 3 + 1] = v.y; en[i * 3 + 2] = v.z; }
const medio = (a, b) => punto(a, _p1).add(punto(b, _p2)).multiplyScalar(0.5);

// Hacia dónde mira un cuerpo rígido a partir de tres puntos: `lado` va de b hacia a, `arriba` desde el medio hasta c
function marcoDe(a, b, c, out) {
  punto(a, _a); punto(b, _b);
  _x.subVectors(_a, _b).normalize();
  _y.copy(punto(c, _z)).sub(_a.add(_b).multiplyScalar(0.5));
  _z.crossVectors(_x, _y).normalize();
  _y.crossVectors(_z, _x);
  return out.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
}
function marcoPie(tobillo, punta, taco, out) {
  _z.subVectors(punto(punta, _a), punto(taco, _b)).normalize();
  _y.copy(punto(tobillo, _x)).sub(_a.add(_b).multiplyScalar(0.5));
  _x.crossVectors(_y, _z).normalize();
  _y.crossVectors(_z, _x);
  return out.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
}
// Lo que va de esos marcos a cada pieza, tal como estaba al soltarse: por eso no hay ningún salto
const como = { cadera: q4(), centro: v3(), cinturaC: q4(), cinturaP: q4(), pecho: q4(), origen: v3(), cabeza: q4(), mira: v3(), pie: [q4(), q4()], waist: v3(), chest: v3() };
const ALTO_PIE = 0.035 - SUELA, PUNTA = [0, ALTO_PIE, 0.145], TACO = [0, ALTO_PIE, -0.070], CORONILLA = [0, 0.14, 0];
const lados = [
  { L: 'L', pierna: legL, brazo: armL, cadera: hipAnchorL, hombro: shAnchorL, rodilla: P.rodillaI, tobillo: P.tobilloI, punta: P.puntaI, taco: P.tacoI, codo: P.codoI, mano: P.manoI, vRodilla: rodillas.rodillaL, vCodo: manos.codoL, vMano: manos.manoL, vTobillo: v3(), quat: q4() },
  { L: 'R', pierna: legR, brazo: armR, cadera: hipAnchorR, hombro: shAnchorR, rodilla: P.rodillaD, tobillo: P.tobilloD, punta: P.puntaD, taco: P.tacoD, codo: P.codoD, mano: P.manoD, vRodilla: rodillas.rodillaR, vCodo: manos.codoR, vMano: manos.manoR, vTobillo: v3(), quat: q4() }
];

// Lee la pose que se acaba de dibujar, y la tabla
function leer() {
  elegirMarco();
  const pone = (i, p) => anotar(pos, i, p);
  pone(P.cintura, waistPivot.getWorldPosition(_a));
  pone(P.cabeza, headPivot.localToWorld(_a.set(...CORONILLA)));
  lados.forEach(l => {
    const { position, quaternion } = zapatos[l.L];
    pone(l.cadera === hipAnchorL ? P.caderaI : P.caderaD, l.cadera.getWorldPosition(_a)); pone(l.hombro === shAnchorL ? P.hombroI : P.hombroD, l.hombro.getWorldPosition(_a));
    pone(l.codo, l.vCodo); pone(l.mano, l.vMano); pone(l.rodilla, l.vRodilla); pone(l.tobillo, position);
    pone(l.punta, _a.set(...PUNTA).applyQuaternion(quaternion).add(position));
    pone(l.taco, _a.set(...TACO).applyQuaternion(quaternion).add(position));
  });
  PUNTOS.forEach((p, i) => anotar(suelta.pos, i, _a.set(...p).applyQuaternion(tabla.root.quaternion).add(tabla.root.position)));
}

const azar = (a, b) => a + Math.random() * (b - a);
// x: hacia el costado; z: hacia adelante, por donde va el truco
const suma = (en, i, x, y, z) => { const s = Math.sin(rumbo), k = Math.cos(rumbo); en[i * 3] += x * k + z * s; en[i * 3 + 1] += y; en[i * 3 + 2] += z * k - x * s; };
const empujar = (puntos, x, y, z) => puntos.forEach(i => suma(vel, i, x, y, z));
const frenar = (en, i, queda) => { const s = Math.sin(rumbo), k = Math.cos(rumbo), v = (en[i * 3] * s + en[i * 3 + 2] * k) * (1 - queda); en[i * 3] -= v * s; en[i * 3 + 2] -= v * k; };
/* Lo que le pasa a la tabla: un empujón, y un giro alrededor de su centro. Radianes por segundo: da vuelta sobre su largo (rueda), de punta a cola
   (cabecea) y en el plano (gira) */
function lanzarTabla(x, y, z, { rueda = 0, cabecea = 0, gira = 0 } = {}) {
  const n = PUNTOS.length, { pos: tp, vel: tv } = suelta, c = [0, 0, 0];
  for (let i = 0; i < n * 3; i++) c[i % 3] += tp[i] / n;
  _x.set(1, 0, 0).applyQuaternion(tabla.root.quaternion); _y.set(0, 1, 0).applyQuaternion(tabla.root.quaternion); _z.set(0, 0, 1).applyQuaternion(tabla.root.quaternion);
  _c.set(0, 0, 0).addScaledVector(_x, cabecea).addScaledVector(_y, gira).addScaledVector(_z, rueda);
  if (marco) _c.transformDirection(_alParque).multiplyScalar(Math.hypot(rueda, cabecea, gira));
  for (let i = 0; i < n; i++) {
    _a.set(tp[i * 3] - c[0], tp[i * 3 + 1] - c[1], tp[i * 3 + 2] - c[2]); _b.crossVectors(_c, _a);
    tv[i * 3] += _b.x; tv[i * 3 + 1] += _b.y; tv[i * 3 + 2] += _b.z;
    suma(tv, i, x, y, z);
  }
}

/* Las maneras de caerse. fuera: hacia dónde cae (1 o -1 en x); g: cuánta gracia */
const MANERAS = {
  trabada(fuera, g) { // la tabla se clava y él sigue de largo
    for (let i = 0; i < PUNTOS.length; i++) frenar(suelta.vel, i, 0.15);
    lanzarTabla(-fuera * azar(0.1, 0.6), azar(0.3, 0.9), -azar(0, 0.7), { cabecea: azar(1, 4), gira: azar(-4, 4), rueda: azar(-5, 5) });
    PIES.forEach(i => frenar(vel, i, 0.35));
    empujar(TRONCO, fuera * 0.5, 1.0 * g, 0.8 * g); empujar(ARRIBA, fuera * 0.6, 0.9 * g, 1.9 * g); empujar(MANOS, fuera * 0.6, 2.0 * g, 1.7 * g);
  },
  resbala(fuera, g) { // la tabla se le va para adelante y él cae sentado
    lanzarTabla(-fuera * azar(-0.2, 0.7), azar(0.3, 0.8), azar(1.3, 2.3) * g, { gira: azar(-3, 3), rueda: azar(-2, 2) });
    empujar(PIES, fuera * 0.7, 2.0 * g, 2.1 * g); empujar(RODILLAS, fuera * 0.6, 1.5 * g, 1.4 * g);
    empujar(TRONCO, fuera * 0.7, 0.5 * g, 0.1); empujar(ARRIBA, fuera * 0.4, 0, -1.2 * g); empujar(MANOS, fuera * 0.4, 1.6 * g, -0.7 * g);
  },
  tambalea(fuera, g) { // él se va de lado aleteando, y la tabla para el otro
    lanzarTabla(-fuera * azar(0.8, 1.8), azar(0.6, 1.3), azar(-0.3, 0.9), { rueda: fuera * azar(6, 14), gira: azar(-3, 3) });
    empujar(PIES, -fuera * 0.4, 0.6 * g, -0.3); empujar(TRONCO, fuera * 0.9, 0.7 * g, 0.2); empujar(ARRIBA, fuera * 1.9 * g, 0.3, 0.3);
    empujar([P.manoI, P.codoI], fuera, 3.0 * g, 1.3); empujar([P.manoD, P.codoD], fuera, 1.2 * g, -1.6 * g);
  },
  sinTabla(fuera, g) { // la patea en el aire y cae sin ella
    const s = Math.random() < 0.5 ? 1 : -1;
    lanzarTabla(s * azar(0.6, 1.6), azar(0.2, 1.0), azar(-1.4, 1.8), { rueda: azar(-12, 12), gira: azar(-7, 7), cabecea: azar(-4, 4) });
    empujar(PIES, fuera * 0.2, 0.2, azar(-0.9, 0.7) * g); empujar(TRONCO, fuera * 0.4, 0.1, 0.2 * g); empujar(ARRIBA, fuera * 0.8 * g, 0.1, azar(-0.6, 1.4) * g); empujar(MANOS, fuera * 0.5, 1.5 * g, 0.8 * g);
  }
};
const PESOS = {
  obstaculo: { trabada: 4, resbala: 4, tambalea: 3, sinTabla: 0 },
  piso: { trabada: 2, resbala: 3, tambalea: 1, sinTabla: 5 },
  manual: { trabada: 2, resbala: 6, tambalea: 2, sinTabla: 0 }
};
let anterior = '';
function elegirManera(clase) {
  const nombres = Object.keys(MANERAS), peso = n => PESOS[clase][n] * (n === anterior ? 0.35 : 1);
  let n = Math.random() * nombres.reduce((s, x) => s + peso(x), 0);
  return (anterior = nombres.find(x => (n -= peso(x)) < 0) || 'resbala');
}

/* La tabla choca con él, pero no lo mueve: tronco, muslos y canillas van como tubos entre los obstáculos de la tabla. [punto, punto, grosor] */
const TUBOS = [[P.caderaI, P.hombroI, 0.10], [P.caderaD, P.hombroD, 0.10], [P.caderaI, P.rodillaI, 0.07], [P.caderaD, P.rodillaD, 0.07], [P.rodillaI, P.tobilloI, 0.055], [P.rodillaD, P.tobilloD, 0.055]];
const tubos = TUBOS.map(([, , r]) => ({ a: [0, 0, 0], b: [0, 0, 0], r }));
const seguirTubos = () => TUBOS.forEach(([a, b], i) => { for (let e = 0; e < 3; e++) { tubos[i].a[e] = pos[a * 3 + e]; tubos[i].b[e] = pos[b * 3 + e]; } });

const luces = [keyLight, neonMagentaLight, fillLight, keyLight.target], desde = { cuerpo: v3(), foco: v3(), luces: luces.map(v3) };
function soltar(c, dt) {
  for (let i = 0; i < pos.length; i++) vel[i] = (pos[i] - previa[i]) / dt;
  for (let i = 0; i < suelta.pos.length; i++) suelta.vel[i] = (suelta.pos[i] - previaTabla[i]) / dt;
  const cadera = marcoDe(P.caderaI, P.caderaD, P.cintura, q4()).invert(), pecho = marcoDe(P.hombroI, P.hombroD, P.cintura, q4()).invert(); // el pecho queda boca abajo en su marco: da igual, solo se compara consigo mismo
  const qC = pelvisGroup.getWorldQuaternion(q4()), qW = waistPivot.getWorldQuaternion(q4()), qP = chestPivot.getWorldQuaternion(q4()), qH = headPivot.getWorldQuaternion(q4());
  como.cadera.copy(cadera).multiply(qC);
  como.centro.copy(pelvisGroup.position).sub(medio(P.caderaI, P.caderaD)).applyQuaternion(cadera);
  como.pecho.copy(pecho).multiply(qP);
  como.cinturaC.copy(qC).invert().multiply(qW);
  como.cinturaP.copy(qP).invert().multiply(qW);
  como.cabeza.copy(qP).invert().multiply(qH);
  como.origen.copy(chestPivot.getWorldPosition(_b)).sub(medio(P.hombroI, P.hombroD)).applyQuaternion(_q.copy(qP).invert());
  como.mira.subVectors(punto(P.cabeza, _a), headPivot.getWorldPosition(_b)).normalize().applyQuaternion(_q.copy(qH).invert());
  como.waist.copy(waistPivot.position); como.chest.copy(chestPivot.position);
  lados.forEach((l, i) => {
    const { position, quaternion } = zapatos[l.L];
    como.pie[i].copy(marcoPie(l.tobillo, l.punta, l.taco, _q).invert()).multiply(quaternion);
    l.doblado = _a.set(0, 1, 0).applyQuaternion(quaternion).angleTo(_b.subVectors(l.vRodilla, position)); // cuánto lo llevaba al soltarse
  });

  // Hacia dónde cae: para cualquier lado, pero en un cajón siempre hacia la cámara, porque del otro lado el cajón lo taparía
  const { clase } = c.tiempos, enCajon = clase === 'obstaculo' && !infoDe(state.obstacle).isRail, mira = camera.position.x - pelvisGroup.position.x;
  const fuera = !enCajon ? (Math.random() < 0.5 ? 1 : -1) : Math.abs(mira) < 0.8 ? -c.lado : mira > 0 ? AL_FRENTE : -AL_FRENTE;
  MANERAS[elegirManera(clase)](fuera, azar(0.85, 1.2));
  if (clase === 'obstaculo' && infoDe(state.obstacle).isRail) lanzarTabla(-Math.sign(fuera) * azar(0.9, 1.5), 0.6, 0); // que no quede enganchada en la baranda
  for (let i = 0; i < vel.length; i++) vel[i] += azar(-0.25, 0.25); // ninguna sale igual a otra
  const donde = choquesDe(parque.id, lugaresDelParque(), marco ? null : state.obstacle);
  seguirTubos();
  muneco.soltar(donde, cuerpoActivo.spec.talla);
  suelta.soltar({ piso: donde.piso, solidos: [...donde.solidos, ...tubos] });
  desde.cuerpo.copy(pelvisGroup.position); desde.foco.copy(sceneFocus);
  luces.forEach((l, i) => desde.luces[i].copy(l.position));
  rodado = c.tabla.avance;
  calma = Math.min(1, (1 - c.p) / (DURA * VUELTAS_POR_SEGUNDO * 1.3));
  cayendo = recienCayo = true;
  cuando = -1;
  clave = queSeVe();
  ponerSusto(true);
}
export const estaCayendo = () => cayendo;
export const segundosCayendo = () => (cayendo ? muneco.tiempo : 0);
// Mientras está en el suelo la vuelta va más lento, para que se alcance a ver (ver base/bucle.js)
export const calmaAlCaer = () => (cayendo ? calma : 1);
function levantar() {
  cuando = -1;
  if (!cayendo) return;
  cayendo = false;
  waistPivot.position.copy(como.waist); chestPivot.position.copy(como.chest);
  ponerSusto(false);
}
function sortear(clase) {
  const descansa = recienCayo;
  recienCayo = false;
  cuando = -1;
  if (descansa || state.duelo || EN_RODAJE || state.sheet === 'estudio' || performance.now() < ESPERA) return;
  if (Math.random() * 100 < MALA_SUERTE) marcar(clase);
}
function marcar(clase, apuro = 1) {
  const [a, b] = CUANDO[clase];
  cuando = azar(a, a + (b - a) * apuro);
  prepararSusto();
}
/* La próxima pasada termina en el suelo. apuro: qué parte del tramo en que se puede caer se usa; menos es más temprano */
export function pedirCaida(apuro = 1) { pedida = apuro; }
export const noPedirCaida = () => { pedida = 0; levantar(); };

/* Antes de dibujar. Devuelve true si este cuadro lo dibuja la caída. Con dt = 0 se está redibujando: el mismo momento se queda como está; otro
   momento es la barra, y ahí no hay caída. */
export function caidaSigue({ p, tiempos: { clase } }, dt) {
  if (!encendida || (encuadre.video && !encuadre.cae) || state.sheet === 'estudio') { levantar(); return false; }
  const mismo = dt > 0 ? p >= ultimoP && p - ultimoP < 0.06 : p === ultimoP;
  if (cayendo && !(mismo && clave === queSeVe())) levantar();
  if (dt > 0) {
    if (p < ultimoJugado - 0.3) { if (tocada) cuando = -1; else sortear(clase); tocada = false; }
    if (pedida && p < CUANDO[clase][0] - 0.02) { marcar(clase, pedida); pedida = 0; }
    ultimoJugado = p;
  } else if (!mismo) { cuando = -1; tocada = true; }
  if (!mismo) hayPrevia = false;
  ultimoP = p;
  return cayendo;
}
// Después de dibujar una pose normal
export function caidaMira(c, dt) {
  const { p } = c;
  if (cuando < 0 || !(dt > 0) || p < cuando - 0.03) return;
  if (p > CUANDO[c.tiempos.clase][1] + 0.04) { cuando = -1; return; }
  leer();
  if (hayPrevia && p >= cuando) soltar(c, dt);
  previa.set(pos); previaTabla.set(suelta.pos);
  hayPrevia = !cayendo;
}

// Y si aun así quedó muy doblado, el pie se dibuja más derecho: la caña de la zapatilla no llega a más
const TOBILLO = 50 * Math.PI / 180;
function enderezar(l) {
  _a.set(0, 1, 0).applyQuaternion(l.quat); _b.subVectors(l.vRodilla, l.vTobillo).normalize();
  const sobra = _a.angleTo(_b) - Math.max(TOBILLO, l.doblado);
  if (sobra > 0) l.quat.premultiply(_q.setFromAxisAngle(_c.crossVectors(_a, _b).normalize(), sobra));
}
const _qC = q4(), _qW = q4(), _qP = q4(), _qH = q4(), _raiz = v3(), puesta = { pos: v3(), quat: q4(), avance: 0 };
export function dibujarCaida(c, dt) {
  if (dt > 0) { muneco.avanzar(Math.min(dt, 0.1)); seguirTubos(); rodar(Math.min(dt, 0.1)); }
  // Tronco: cadera y pecho salen de sus puntos, y la cintura reparte la diferencia entre los dos
  _qC.copy(marcoDe(P.caderaI, P.caderaD, P.cintura, _q));
  pelvisGroup.position.copy(como.centro).applyQuaternion(_qC).add(medio(P.caderaI, P.caderaD));
  _qC.multiply(como.cadera);
  _qP.copy(marcoDe(P.hombroI, P.hombroD, P.cintura, _q)).multiply(como.pecho);
  _qW.copy(_qC).multiply(como.cinturaC).slerp(_q2.copy(_qP).multiply(como.cinturaP), 0.5);
  pelvisGroup.quaternion.copy(_qC);
  waistPivot.quaternion.copy(_q.copy(_qC).invert()).multiply(_qW);
  chestPivot.quaternion.copy(_q.copy(_qW).invert()).multiply(_qP);
  // La cintura y el pecho van donde están sus puntos: el torso se estira un poco en vez de separarse de los hombros
  waistPivot.position.copy(punto(P.cintura, _a)).sub(pelvisGroup.position).applyQuaternion(_q.copy(_qC).invert()).divideScalar(talla.tronco);
  chestPivot.position.copy(como.origen).applyQuaternion(_qP).add(medio(P.hombroI, P.hombroD)).sub(punto(P.cintura, _a)).applyQuaternion(_q.copy(_qW).invert()).divideScalar(talla.tronco);
  pelvisGroup.updateMatrixWorld(true);
  // Cabeza: cuelga del cuello hacia donde quedó su punto
  _qH.copy(_qP).multiply(como.cabeza);
  _a.copy(como.mira).applyQuaternion(_qH);
  punto(P.cabeza, _b).sub(headPivot.getWorldPosition(_raiz)).normalize();
  _qH.premultiply(_q.setFromUnitVectors(_a, _b));
  headPivot.quaternion.copy(_q.copy(_qP).invert()).multiply(_qH);
  pelvisGroup.updateMatrixWorld(true);

  updateOutfit();
  _derecha.set(1, 0, 0).transformDirection(chestPivot.matrixWorld);
  lados.forEach((l, i) => {
    punto(l.rodilla, l.vRodilla); punto(l.tobillo, l.vTobillo); punto(l.codo, l.vCodo); punto(l.mano, l.vMano);
    l.quat.copy(marcoPie(l.tobillo, l.punta, l.taco, _q)).multiply(como.pie[i]);
    enderezar(l);
    ponerZapato(l.L, l.vTobillo, l.quat, l.vRodilla);
    updateLeg(l.pierna, l.cadera.getWorldPosition(_raiz), l.vRodilla, l.vTobillo);
    updateArm(l.brazo, l.hombro.getWorldPosition(_raiz), l.vCodo, l.vMano, _derecha);
    c.pies[(c.pie === 1) === (l.L === 'L') ? 0 : 1].pos.copy(l.vTobillo); // los sigue la toma de los pies
  });
  dibujarTabla(dt);

  // Nada de chispas ni luces de grindeo; la cámara y las luces van con él
  roce.activo = haloLeft.visible = haloRight.visible = grindTrailMesh.visible = false;
  contactLight.intensity = 0;
  apagarVida();
  _a.copy(pelvisGroup.position).sub(desde.cuerpo);
  const { x, y, z } = pelvisGroup.position, piso = marco ? y - 0.2 : getActiveGroundY(z, state.obstacle), alto = piso + THREE.MathUtils.clamp((y - piso) * 0.78, 0.55, 1.55);
  sceneFocus.copy(desde.foco).add(_a);
  sceneFocus.y = THREE.MathUtils.lerp(sceneFocus.y, alto, smoothstep(0, 0.8, muneco.tiempo));
  sceneFocus.x += (x - sceneFocus.x) * smoothstep(0, 0.8, muneco.tiempo);
  luces.forEach((l, i) => l.position.copy(desde.luces[i]).add(_a));
  keyLight.target.updateMatrixWorld();
}
// Las ruedas siguen girando con lo que avanza; en el aire o de guata, se van frenando solas
let gira = 0;
const _iba = v3();
function dibujarTabla(dt) {
  _iba.copy(puesta.pos);
  comoQuedo(puntoTabla, puesta.pos, puesta.quat);
  if (dt > 0) {
    _y.set(0, 1, 0).applyQuaternion(puesta.quat); _z.set(0, 0, 1).applyQuaternion(puesta.quat);
    const avanza = muneco.tiempo > dt * 1.5 ? _iba.subVectors(puesta.pos, _iba).dot(_z) / dt : 6;
    gira = _y.y > 0.8 ? avanza : gira * Math.exp(-dt * 0.8);
    rodado += gira * dt;
  }
  puesta.avance = rodado;
  ponerTabla(puesta);
}
