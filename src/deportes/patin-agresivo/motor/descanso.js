/* Modo descanso: el personaje sentado en la banca o, en el Modo escena de Estudio, de pie en un lugar del parque. No usa ni toca las poses de los trucos.
   Las posturas y acciones están en descanso-posturas.js. Aquí se pasa de una a otra con suavidad, y encima
   se suman la respiración y las miradas, con tiempos al azar. */
import * as THREE from 'three';
import { sceneFocus } from '../../../comun/camara/camara.js';
import { hayNovedad } from '../../../comun/base/novedades.js';
import { state } from '../../../comun/estado/estado.js';
import { BOTELLA, botella, celular } from '../../../comun/avatar/objetos.js';
import { chispas } from '../../../comun/efectos/chispas.js';
import { grindTrailMesh, haloLeft, haloRight } from '../../../comun/efectos/contacto.js';
import { ubicarParque } from '../../../comun/parque/parques.js';
import { BANCA } from '../../../comun/parque/banca.js';
import { contactLight, fillLight, keyLight, neonMagentaLight } from '../../../comun/parque/escena.js';
import { armL, armR, legL, legR, radioBrazo, radioPierna, updateArm, updateLeg } from '../../../comun/avatar/extremidades.js';
import {
  alturaCadera, chestPivot, FARM_LEN, headPivot, hipAnchorL, hipAnchorR, pelvisGroup, shAnchorL, shAnchorR, SHIN_LEN,
  talla, THIGH_LEN, UARM_LEN, waistPivot
} from '../../../comun/avatar/esqueleto.js';
import { cuerpoActivo } from '../../../comun/avatar/cuerpos.js';
import { apartarDelTorso, updateOutfit } from '../../../comun/avatar/torso.js';
import { highlightSkateSurface, skateL, skateR, updateSkateCuff } from '../equipo/patines.js';
import { ponerZapato, SUELA, zapatos } from '../../../comun/avatar/zapatillas.js';
import { lerpN } from '../../../comun/util/matematica.js';
import { crearPaso } from './caminata.js';
import { moverDedos, soltarDedos } from '../../../comun/avatar/dedos.js';
import { GESTOS, vida } from './descanso-gestos.js';
import { ACCIONES_DEPIE, ACCIONES_MURO, APOYADO, JUNTOS_DEPIE, JUNTOS_MURO, PARADO, QUIETAS_DEPIE, QUIETAS_MURO } from './descanso-depie.js';
import { ACCIONES, ADELANTE, ATRAS, espejo, JUNTOS, LUGAR_BOTELLA, NUDILLOS } from './descanso-posturas.js';
import { solveTwoBoneIK } from './rodillas.js';

/* Dónde y cómo se sienta. corre: metros desde el centro de la banca, hacia su izquierda. hacia: 1 si tiene a alguien a su izquierda, -1 si
   lo tiene a su derecha, 0 si está solo. modo: qué hace (ver MODOS). manda: pone el parque, las luces y la cámara; el segundo rider no
   (es otra copia de este archivo: ver doble.mjs). otro: el segundo rider, si hay (ver companero.js).
   juntos: lo que hacen entre los dos (ver EN_PAREJA); manda sobre modo. rol: 0 quien empieza, 1 el otro. pulso: el reloj de la música, uno para ambos.
   sitio: dónde está y hacia dónde mira, en la escena; su tipo dice qué puede hacer ahí (ver JUEGOS). calzado: patines o zapatillas.
   camino: si va caminando, por dónde (ver caminata.js); anda: hace cuántos segundos partió; alAndar: se llama en cada cuadro del camino.
   enfoca: 0 la cámara mira al medio de los dos; 1, al personaje propio. */
export const banca = { corre: 0, hacia: 0, modo: 'auto', manda: true, otro: null, juntos: '', rol: 0, pulso: 0, calzado: 'patines', sitio: null, enfoca: 0, camino: null, anda: 0, alAndar: null };
const EN_LA_BANCA = { x: BANCA.x, y: 0, z: BANCA.z, mira: BANCA.mira, tipo: 'banca' };
banca.sitio = EN_LA_BANCA;
const SENAS = [['paz', 'Seña de paz'], ['shaka', 'Shaka'], ['pulgar', 'Pulgar arriba']];
export const MODOS = [['auto', 'Automático'], ['adelante', 'Quieto, inclinado'], ['atras', 'Quieto, recostado'], ['conversar', 'Conversar'], ['celular', 'Mirar el celular'], ['agua', 'Tomar agua'], ['patines', 'Ajustarse los patines'],
  ['risa', 'Reírse'], ['saludo', 'Saludar'], ['estirarse', 'Estirarse'], ['ritmo', 'Seguir el ritmo'], ['rodar', 'Rodar los patines'], ['celebrar', 'Celebrar'], ...SENAS];
const DEPIE = [['parado', 'Quieto, brazos sueltos'], ['bolsillos', 'Manos en los bolsillos'], ['brazos', 'Brazos cruzados']];
const CON_MOVIMIENTO = [['celular', 'Mirar el celular'], ['hablar', 'Hablar a la cámara'], ['conversar', 'Conversar'], ['risa', 'Reírse'], ['saludo', 'Saludar'], ...SENAS, ['ritmo', 'Seguir el ritmo']];
// Qué se puede hacer según dónde está: quietas = se queda ahí; acciones = se repiten
const JUEGOS = {
  banca: { base: ADELANTE, quietas: { adelante: ADELANTE, atras: ATRAS }, acciones: ACCIONES, juntos: JUNTOS, modos: MODOS },
  pie: { base: PARADO, quietas: QUIETAS_DEPIE, acciones: ACCIONES_DEPIE, juntos: JUNTOS_DEPIE, modos: [MODOS[0], ...DEPIE, ['cintura', 'Manos en la cintura'], ...CON_MOVIMIENTO, ['estirarse', 'Estirarse'], ['celebrar', 'Celebrar']] },
  muro: { base: APOYADO, quietas: QUIETAS_MURO, acciones: ACCIONES_MURO, juntos: JUNTOS_MURO, modos: [MODOS[0], ['bolsillos', 'Apoyado, manos en los bolsillos'], ['brazos', 'Apoyado, brazos cruzados'], ['parado', 'Apoyado, brazos sueltos'], ...CON_MOVIMIENTO] }
};
const juego = () => JUEGOS[banca.sitio.tipo], sentado = () => banca.sitio.tipo === 'banca', conZapatillas = () => banca.calzado === 'zapatillas';
export const modosDe = tipo => JUEGOS[tipo].modos;
// Al elegir uno de estos parten a la vez. El segundo dato es quién hace el primer papel: 0 el personaje propio, 1 el otro
export const EN_PAREJA = { charla: ['charla', 0], choque: ['choque', 0], punos: ['punos', 0], muestra: ['celular', 0], muestran: ['celular', 1], risa: ['risa', 0] };
const rad = THREE.MathUtils.degToRad;
const entre = (a, b) => a + (b - a) * Math.random();

const TOBILLO = 0.22; // altura del tobillo con las ruedas en el piso
const BOCA_Y = 0.071, BOCA_Z = 0.112; // en medidas de la cabeza
const RUEDA = 0.036, RUEDA_ATRAS = 0.088; // radio, y distancia del tobillo a la rueda de atrás

// --- Miradas: cada cierto rato elige una y el cuello la sigue con suavidad
const MIRADAS = [
  { peso: 4, gira: [-9, 9], sube: [-2, 5], dura: [3.5, 8] },    // al frente
  { peso: 2, gira: [30, 52], sube: [-6, 3], dura: [2, 4.5] },   // hacia un lado
  { peso: 2, gira: [-52, -30], sube: [-6, 3], dura: [2, 4.5] }, // hacia el otro
  { peso: 1, gira: [-8, 8], sube: [12, 20], dura: [2, 4] }      // a los patines
];
function resorte(valor = 0) { return { valor, meta: valor, vel: 0 }; }
function seguir(r, dt, fuerza) {
  r.vel += ((r.meta - r.valor) * fuerza - r.vel * 2 * Math.sqrt(fuerza)) * dt;
  r.valor += r.vel * dt;
}
const gira = resorte(), sube = resorte();
let mirada = MIRADAS[0], falta = 0, reloj = 0, aire = 0, ritmo = 0.23;

function elegirMirada() {
  const otras = MIRADAS.filter(m => m !== mirada);
  let n = Math.random() * otras.reduce((s, m) => s + m.peso, 0);
  mirada = otras.find(m => (n -= m.peso) < 0) || otras[0];
  gira.meta = entre(...mirada.gira);
  sube.meta = entre(...mirada.sube);
  falta = entre(...mirada.dura);
}

// --- Posturas: `ahora` es la que se ve; cada paso la lleva desde donde esté hasta la siguiente
const suave = t => t * t * t * (t * (t * 6 - 15) + 10);
// Cada parte se mueve en su momento: primero los pies, después el tronco y las manos
const TRAMO = { pieI: [0, 0.72], pieD: [0.10, 0.84], tronco: [0.06, 0.94], cabeza: [0, 0.95], manoI: [0.10, 1], manoD: [0.04, 0.96], tira: [0.8, 1], gesto: [0.35, 0.95], dedosI: [0.12, 0.80], dedosD: [0.10, 0.78] };
const PARTES = Object.keys(TRAMO), MANOS = ['manoI', 'manoD'], DEDOS = { dedosI: 'manoI', dedosD: 'manoD' };
const CON_DEDOS = hayNovedad('banca'); // lo público sigue con la mano de siempre hasta lanzarlo

// Orientación de la mano según hacia dónde van los dedos y la palma
const _dedos = new THREE.Vector3(), _palma = new THREE.Vector3(), _ejeX = new THREE.Vector3(), _ejeY = new THREE.Vector3(), _ejeZ = new THREE.Vector3(), _base = new THREE.Matrix4();
function orientar(lado, dedos, palma, out) {
  _dedos.copy(dedos).normalize();
  _palma.copy(palma).addScaledVector(_dedos, -palma.dot(_dedos)).normalize();
  _ejeX.copy(_palma).multiplyScalar(-lado);
  _ejeY.copy(_dedos).negate();
  _ejeZ.crossVectors(_ejeX, _ejeY);
  return out.setFromRotationMatrix(_base.makeBasis(_ejeX, _ejeY, _ejeZ));
}
/* Las posturas están escritas para el cuerpo de siempre. Con otra talla la cadera sigue apoyada en la banca, los pies se
   acercan o se alejan según las piernas, y las manos van con lo que tocan. */
const _t = [0, 0, 0];
function aMiTalla(out, pose) {
  const { pierna, tronco } = talla, [, cy, cz] = pose.tronco;
  const y = pose.depie ? alturaCadera(cy + 0.035, TOBILLO) - (conZapatillas() ? TOBILLO - SUELA : 0) : BANCA.alto + (cy - BANCA.alto) * tronco;
  out.tronco[1] = y;
  const corre = pie => (pie[1] - cz) * (pierna - 1);
  out.pieI[1] += corre(pose.pieI); out.pieD[1] += corre(pose.pieD);
  MANOS.forEach(k => {
    const v = out[k], { sigue } = pose[k];
    if (sigue === 'banca') return;
    for (const o of [1, 4]) { // la muñeca y hacia dónde va el codo
      if (sigue === 'patin') { v[o + 2] += corre(v[1] > 0 ? pose.pieI : pose.pieD); continue; }
      _t[0] = v[o]; _t[1] = v[o + 1] - cy; _t[2] = v[o + 2] - cz;
      const g = v[8] ? pierna : tronco;
      v[o] = _t[0] * (v[8] ? 1 : g); v[o + 1] = y + _t[1] * g; v[o + 2] = cz + _t[2] * g;
    }
  });
}
// De los datos a números sueltos y un cuaternión por mano (en medidas de la banca)
const _d1 = new THREE.Vector3(), _d2 = new THREE.Vector3();
function preparar(pose) {
  const out = {};
  PARTES.forEach(k => { out[k] = DEDOS[k] ? [...GESTOS[pose[DEDOS[k]].forma], vida(pose[DEDOS[k]].forma)] : MANOS.includes(k) ? [...pose[k].v] : [].concat(pose[k]); });
  const llenar = (v, n) => { while (v.length < n) v.push(0); };
  llenar(out.tronco, 8); llenar(out.pieI, 7); llenar(out.pieD, 7); // lo que solo usa quien está de pie
  aMiTalla(out, pose);
  MANOS.forEach(k => { out[`${k}Firme`] = pose[k].sigue === 'cuerpo' ? 0 : 1; });
  out.q = MANOS.map((k, i) => orientar(i ? -1 : 1, _d1.fromArray(pose[k].dedos), _d2.fromArray(pose[k].palma), new THREE.Quaternion()));
  out.depie = Boolean(pose.depie);
  out.pose = pose;
  return out;
}
const ahora = preparar(ADELANTE), desde = preparar(ADELANTE);
let hasta = preparar(ADELANTE);
let paso = null, avance = 1, quieto = 0, cola = [], echado = false, bolsa = [], ultima = '';
let zurda = 0; // en qué mano va el celular: 1 la izquierda
let mBotella = 0, mCelular = 0; // 0 = guardado, 1 = en la mano
const elegido = { v: 0 };
const alza = [0, 0], costado = [0, 0], arco = [0, 0], rodeo = [0, 0]; // para que la mano pase por encima y por fuera de la pierna, no a través

function copiarPose(a, b) {
  PARTES.forEach(k => a[k].forEach((_, i) => { b[k][i] = a[k][i]; }));
  a.q.forEach((q, i) => b.q[i].copy(q));
}
function empezarPaso(p) {
  copiarPose(ahora, desde);
  hasta = preparar(p.pose);
  paso = p;
  if (p.celular) zurda = p.zurda ? 1 : 0;
  avance = 0;
  MANOS.forEach((k, i) => { veniaFirme[i] = firmes[i]; });
  MANOS.forEach((k, i) => { // si cruza de un lado al otro del muslo, sube más. De pie no hay muslo que esquivar: pasa un poco por delante
    if (CON_DEDOS && hasta.depie) {
      costado[i] = alza[i] = 0;
      delantera[i] = Math.min(0.09, Math.hypot(desde[k][1] - hasta[k][1], desde[k][2] - hasta[k][2], desde[k][3] - hasta[k][3]) * 0.18);
      return;
    }
    delantera[i] = 0;
    const lado = i ? -1 : 1, a = desde[k][1] * lado, b = hasta[k][1] * lado, cruza = (a - 0.17) * (b - 0.17) < 0;
    costado[i] = cruza ? 0.16 : 0;
    alza[i] = cruza ? 0.32 : Math.min(0.10, Math.hypot(a - b, desde[k][2] - hasta[k][2], desde[k][3] - hasta[k][3]) * 0.4);
  });
  quieto = entre(...p.espera);
}
// Cuando no queda nada pendiente: cambia de postura o hace algo. No repite hasta haber pasado por todo.
const SIGUE = 600; // segundos: se queda ahí hasta que le pidan otra cosa
// Lo elegido, o lo más parecido si ahí no se puede: tapado no bebe, y de pie no hay botella
function modoQueSirve() {
  const { modo } = banca, { quietas, acciones } = juego();
  if (modo === 'auto' || quietas[modo]) return modo;
  if (!acciones[modo]) return Object.keys(quietas)[0];
  return modo === 'agua' && !acciones.agua.puede(state.avatar) ? 'adelante' : modo;
}
// Donde descansa entre una cosa y otra. De pie va cambiando, y a veces carga el peso en la otra pierna
function reposo() {
  if (sentado()) return echado ? ATRAS : ADELANTE;
  const todas = Object.values(juego().quietas), pose = todas[Math.floor(Math.random() * todas.length)];
  return Math.random() < 0.5 ? espejo(pose) : pose;
}
const enPareja = () => Boolean(banca.juntos && banca.hacia);
/* Si van a dar la media vuelta al llegar, caminan cambiados de lado (ver caminata.js): signo -1. Al darla, lo que estaban haciendo hacia un lado
   parte de nuevo hacia el otro, los dos en el mismo cuadro */
let signo = 1;
const aSuLado = () => banca.hacia * signo;
function cambiarDeLado(nuevo) {
  signo = nuevo;
  if (!banca.hacia) return;
  if (banca.juntos) { ponerJuntos(banca.juntos, banca.rol); return; }
  cola = [];
  elegido.v = 0;
  quieto = Math.min(quieto, 0.2);
}
function planear() {
  const { base, quietas, acciones, juntos } = juego();
  if (enPareja()) { cola.push(...juntos[banca.juntos](aSuLado(), banca.rol)); return; }
  const hacia = aSuLado(), modo = modoQueSirve();
  if (quietas[modo]) { cola.push({ pose: quietas[modo], dura: sentado() ? 2.2 : 1.5, espera: [SIGUE, SIGUE] }); return; }
  if (modo !== 'auto') { // la acción pedida, una y otra vez, con una pausa corta
    if (elegido.v) cola.push({ pose: base, dura: sentado() ? 2.2 : 1.6, espera: [1.2, 2.2] }); else cola.push(...acciones[modo].pasos(hacia || 1, Boolean(banca.camino) && banca.anda < banca.camino.llega));
    elegido.v = elegido.v || acciones[modo].sigue ? 0 : 1;
    return;
  }
  if (elegido.v > 0) { // vuelve de una acción a una de las dos posturas
    elegido.v = 0;
    cola.push({ pose: reposo(), dura: 2.6, espera: [7, 13] });
    return;
  }
  // Cada tanto, algo entre los dos, si el otro no está ocupado. Lo propone uno solo
  if (banca.otro && hacia && banca.otro.libre() && Math.random() < 0.35) {
    const cuales = Object.keys(juntos), cual = cuales[Math.floor(Math.random() * cuales.length)], rol = Math.random() < 0.5 ? 0 : 1;
    elegido.v = 1;
    cola.push(...juntos[cual](hacia, rol));
    banca.otro.hacer(cual, 1 - rol);
    return;
  }
  const sirve = n => {
    if (n === 'postura') return true;
    const { puede, nueva, aPedido } = acciones[n];
    return !aPedido && (!nueva || hayNovedad('banca')) && (!puede || puede(state.avatar, hacia));
  };
  bolsa = bolsa.filter(sirve);
  if (!bolsa.length) {
    bolsa = ['postura', ...Object.keys(acciones)].filter(sirve).sort(() => Math.random() - 0.5);
    if (bolsa[0] === ultima) bolsa.push(bolsa.shift());
  }
  ultima = bolsa.shift();
  if (ultima === 'postura') {
    echado = !echado;
    cola.push({ pose: reposo(), dura: 2.4, espera: [9, 16] });
  } else {
    elegido.v = 1;
    if (Math.random() < 0.5) echado = !echado; // al terminar puede quedar en la otra
    cola.push(...acciones[ultima].pasos(hacia));
  }
}
function avanzarPose(dt) {
  if (avance < 1) avance = Math.min(1, avance + dt / paso.dura);
  else if ((quieto -= dt) <= 0) {
    if (!cola.length) planear();
    empezarPaso(cola.shift());
  }
  PARTES.forEach(k => {
    const [a, b] = TRAMO[k], u = suave(THREE.MathUtils.clamp((avance - a) / (b - a), 0, 1));
    // Los dedos se cierran uno tras otro, partiendo por el meñique
    ahora[k].forEach((_, i) => { ahora[k][i] = desde[k][i] + (hasta[k][i] - desde[k][i]) * (DEDOS[k] && i < 4 ? suave(THREE.MathUtils.clamp((avance - a - (3 - i) * 0.05) / (b - a), 0, 1)) : u); });
    const m = MANOS.indexOf(k);
    if (m < 0) return;
    const medio = Math.sin(Math.PI * u) ** 2;
    arco[m] = alza[m] * medio;
    rodeo[m] = costado[m] * medio;
    adelante[m] = delantera[m] * medio;
    firmes[m] = lerpN(veniaFirme[m], hasta[k + 'Firme'], u);
    ahora.q[m].slerpQuaternions(desde.q[m], hasta.q[m], u);
  });
  const hacia = (v, meta) => THREE.MathUtils.clamp(v + Math.sign(meta - v) * dt / 0.22, Math.min(v, meta), Math.max(v, meta));
  mBotella = hacia(mBotella, (paso && paso.botella) || 0);
  mCelular = hacia(mCelular, (paso && paso.celular) || 0);
}

// Para hacer algo entre los dos sin elegirlo: ¿está quieto, en automático? Y que lo haga, partiendo en este mismo cuadro
export const libre = () => banca.modo === 'auto' && !banca.juntos && !elegido.v && !cola.length && avance >= 1;
export function hacer(cual, rol) {
  cola = [...juego().juntos[cual](aSuLado(), rol)];
  elegido.v = 1;
  quieto = 0;
}
// Lo que hacen entre los dos, o '' para que cada uno siga con lo suyo. Ambos parten desde donde estén, en el mismo cuadro
export function ponerJuntos(cual, rol) {
  Object.assign(banca, { juntos: JUNTOS[cual] ? cual : '', rol });
  cola = [];
  elegido.v = 0;
  avance = 1;
  quieto = 0.2;
}
// Cambia lo que hace, desde donde esté
export function ponerModo(modo) {
  banca.modo = juego().modos.some(([id]) => id === modo) ? modo : 'auto';
  cola = [];
  elegido.v = 0;
  quieto = Math.min(quieto, 0.2);
}
// Dónde se pone. null = en la banca. Quien llama lo hace partir de nuevo con empezarDescanso()
export function ponerSitio(s) {
  banca.sitio = s ? { ...s } : EN_LA_BANCA;
  ponerCamino(null);
  _giroBanca.setFromAxisAngle(_arriba, banca.sitio.mira);
  girar(_derecha.set(1, 0, 0));
  if (!juego().modos.some(([id]) => id === banca.modo)) banca.modo = 'auto';
  botella.visible = sentado(); // de pie no la hay
  dejarBotella();
}
// Por dónde camina (crearCaminata), o null para quedarse en su lugar. De pie parte ya caminando
let leerPaso = null;
export function ponerCamino(camino) {
  banca.camino = camino;
  banca.anda = 0;
  const pies = [PARADO.pieI, PARADO.pieD].map(p => p.slice(0, 3));
  leerPaso = camino && crearPaso(camino, { corre: banca.corre, zapatillas: conZapatillas(), parado: pies, desfase: banca.manda ? 0 : 0.63, pierna: talla.pierna });
  signo = leerPaso ? leerPaso(0).signo : 1;
}
// Cambió la talla o el calzado: la postura se acomoda a lo nuevo, sin esperar al próximo movimiento
export function rehacer() {
  hasta = preparar(hasta.pose);
  if (avance >= 1) copiarPose(hasta, ahora);
  if (banca.camino) { const { anda } = banca; ponerCamino(banca.camino); banca.anda = anda; } // otra pierna, otro paso
}
function calzar(zapatillas) {
  skateL.root.visible = skateR.root.visible = !zapatillas;
  zapatos.L.visible = zapatos.R.visible = zapatillas;
}
calzar(false);
export function ponerCalzado(cual) {
  banca.calzado = cual === 'zapatillas' ? cual : 'patines';
  rehacer();
}
function arrancarEnPaso() {
  const { arranca, pasos } = juego().acciones[modoQueSirve()] || {};
  if (!arranca) return;
  const todos = pasos(aSuLado() || 1);
  paso = todos[arranca];
  hasta = preparar(paso.pose);
  copiarPose(hasta, ahora);
  copiarPose(hasta, desde);
  cola = todos.slice(arranca + 1);
  quieto = entre(...paso.espera);
  elegido.v = 1;
  mCelular = paso.celular || 0;
  zurda = 0;
}
export function empezarDescanso() {
  signo = leerPaso ? leerPaso(0).signo : 1;
  const quieta = juego().quietas[modoQueSirve()], parte = quieta || juego().base;
  mirada = MIRADAS[0];
  [gira, sube].forEach(r => { r.valor = r.meta = r.vel = 0; });
  falta = entre(2.5, 4);
  copiarPose(preparar(parte), ahora);
  copiarPose(ahora, desde);
  hasta = preparar(parte);
  paso = null; avance = 1; quieto = banca.modo === 'auto' ? entre(sentado() ? 7 : 4, sentado() ? 10 : 7) : quieta ? SIGUE : entre(0.3, 0.9); cola = []; bolsa = []; ultima = ''; echado = false;
  elegido.v = mBotella = mCelular = 0;
  arco.fill(0); rodeo.fill(0);
  if (enPareja()) quieto = 0.5;
  else arrancarEnPaso();
  if (banca.manda) banca.pulso = banca.anda = 0;
  if (banca.otro) banca.otro.empezar();
}
// Al salir: la botella vuelve a la banca y el celular al bolsillo
export function terminarDescanso() {
  mBotella = mCelular = 0;
  celular.visible = false;
  calzar(false);
  [armL, armR].forEach(b => { b.hand.visible = true; b.tapa = false; soltarDedos(b.hand); });
  dejarBotella();
  botella.visible = true;
  if (banca.otro) banca.otro.terminar();
}
// Avanza el tiempo; lo llama el bucle en cada cuadro
export function pasoDescanso(dt) {
  reloj += dt;
  delta = dt;
  if (banca.manda) banca.pulso += dt;
  if (banca.manda && banca.camino) banca.anda += dt;
  if (banca.otro) Object.assign(banca.otro.banca, { pulso: banca.pulso, anda: banca.anda });
  const antes = aire;
  aire += dt * Math.PI * 2 * ritmo;
  if (Math.floor(aire / (Math.PI * 2)) !== Math.floor(antes / (Math.PI * 2))) ritmo = entre(0.19, 0.27); // cada respiro dura distinto
  if ((falta -= dt) <= 0) elegirMirada();
  seguir(gira, dt, 4.5);
  seguir(sube, dt, 4.5);
  avanzarPose(dt);
  if (banca.otro) banca.otro.avanzar(dt);
  if (banca.manda) dibujarDescanso();
}

const _v = () => new THREE.Vector3();
// De medidas de la banca (x: a su izquierda, z: hacia adelante) a posiciones del parque
const _arriba = new THREE.Vector3(0, 1, 0);
const girar = v => v.applyAxisAngle(_arriba, banca.sitio.mira);
const enParque = v => { if (!banca.camino) v.x += banca.corre; // caminando, su lugar ya lo trae
  girar(v); v.x += banca.sitio.x; v.y += banca.sitio.y; v.z += banca.sitio.z; return v; };
const cuerpo = [
  { lado: 1, pie: 'pieI', mano: 'manoI', patin: skateL, pierna: legL, brazo: armL, anclaCadera: hipAnchorL, anclaHombro: shAnchorL },
  { lado: -1, pie: 'pieD', mano: 'manoD', patin: skateR, pierna: legR, brazo: armR, anclaCadera: hipAnchorR, anclaHombro: shAnchorR }
].map(l => ({ ...l, cadera: _v(), rodilla: _v(), tobillo: _v(), hombro: _v(), codo: _v(), muneca: _v(), z: null }));
const _polo = _v(), _derecha = girar(new THREE.Vector3(1, 0, 0)), _pecho = _v(), _dir = _v(), _alza = _v(), _a = _v(), _apoyado = _v(), _suelto = _v();
const _q = new THREE.Quaternion(), _giroBanca = new THREE.Quaternion().setFromAxisAngle(_arriba, BANCA.mira);
const _ladeo = new THREE.Quaternion(), _frente = new THREE.Vector3(0, 0, 1);
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');

/* El codo descansa sobre el muslo: es el punto del muslo que queda justo al largo del brazo desde el hombro.
   Así se mantiene apoyado aunque el torso suba y baje al respirar. */
function apoyarCodo(l) {
  _dir.subVectors(l.rodilla, l.cadera).normalize();
  _alza.set(0, 1, 0).addScaledVector(_dir, -_dir.y).normalize()
    .multiplyScalar(radioPierna(0.36) + radioBrazo(0.5) * 0.85);
  _a.copy(l.cadera).add(_alza).sub(l.hombro);
  const b = _a.dot(_dir), brazo = UARM_LEN * talla.brazo, c = _a.lengthSq() - brazo * brazo, disc = b * b - c;
  const t = THREE.MathUtils.clamp(-b + Math.sqrt(Math.max(0, disc)), 0.12, THIGH_LEN * talla.pierna - 0.02);
  l.codo.copy(_a).addScaledVector(_dir, t).setLength(brazo).add(l.hombro);
}

const delantera = [0, 0], adelante = [0, 0];
const firmes = [0, 0], veniaFirme = [0, 0]; // cuánto está tocando o sosteniendo algo cada mano
/* El codo cae por su peso: solo sube si la mano va alta. Se gira alrededor de la línea del hombro a la mano, lo justo para que quede abajo */
const _eje = _v(), _centro = _v(), _baja = _v(), _fuera = _v();
function bajarCodo(l, brazo, cuanto) {
  const largo = UARM_LEN * brazo, alta = (l.muneca.y - l.hombro.y) / largo, cae = largo * lerpN(0.72, -1, THREE.MathUtils.smoothstep(alta, -0.45, 0.55));
  _eje.subVectors(l.muneca, l.hombro).normalize();
  _fuera.subVectors(l.codo, l.hombro);
  _centro.copy(l.hombro).addScaledVector(_eje, _fuera.dot(_eje));
  _va.subVectors(l.codo, _centro); // el codo da vueltas en este círculo
  const radio = _va.length();
  _baja.set(0, -1, 0).addScaledVector(_eje, _eje.y);
  const inclina = _baja.length(); // con el brazo a plomo no hay un «abajo» para el codo
  if (radio < 1e-3 || inclina < 1e-3) return;
  _baja.divideScalar(inclina);
  _fuera.crossVectors(_eje, _baja);
  const lejos = _fuera.dot(girar(_punta.set(l.lado, 0, -0.7)));
  if (lejos < 0) _fuera.negate(); // hacia afuera o hacia atrás, nunca cruzado por delante del pecho
  let gira = Math.atan2(_va.dot(_fuera), _va.dot(_baja)); // 0: abajo del todo; hacia afuera, positivo
  if (gira < -2.1) gira += Math.PI * 2;
  const tope = Math.acos(THREE.MathUtils.clamp((cae - (l.hombro.y - _centro.y)) / (radio * inclina), -1, 1));
  const queda = THREE.MathUtils.clamp(gira, -tope, tope);
  if (queda === gira) return;
  gira = lerpN(gira, queda, cuanto * THREE.MathUtils.smoothstep(inclina, 0.32, 0.75) * THREE.MathUtils.smoothstep(Math.abs(lejos), 0.05, 0.45));
  l.codo.copy(_centro).addScaledVector(_baja, Math.cos(gira) * radio).addScaledVector(_fuera, Math.sin(gira) * radio);
}
// La muñeca se dobla hasta cierto punto; de ahí en adelante la mano sigue al antebrazo
const LIBRE = 0.42, TOPE = 0.80; // radianes: hasta dónde va suelta, y el máximo
function cuidarMuneca(l, h, firme) {
  const tope = lerpN(TOPE, 1.0, firme);
  _punta.set(0, -1, 0).applyQuaternion(h);
  _va.subVectors(l.muneca, l.codo).normalize();
  const a = _va.angleTo(_punta);
  if (a <= LIBRE) return;
  const queda = LIBRE + (tope - LIBRE) * Math.tanh((a - LIBRE) / (tope - LIBRE));
  _dormida.setFromUnitVectors(_punta, _va);
  h.premultiply(_giro0.identity().slerp(_dormida, (a - queda) / a));
}
const _punto = _v(), _giro0 = new THREE.Quaternion(), _qToca = new THREE.Quaternion(), _toque = _v(), _contacto = _v();
// Si la mano toca algo (la boca con la botella, otro puño), al enderezar la muñeca se corre el brazo: el punto que toca no se mueve. punto: en la mano
function sostenerContacto(l, brazo, punto, cuanto) {
  _contacto.copy(punto).applyQuaternion(_q).add(l.muneca);
  for (let k = 0; k < 4; k++) {
    cuidarMuneca(l, _qToca.copy(_q), 1);
    _a.copy(_contacto).sub(_toque.copy(punto).applyQuaternion(_qToca));
    l.muneca.lerp(_a, cuanto);
    _a.subVectors(l.muneca, l.hombro).clampLength(0, (UARM_LEN + FARM_LEN) * brazo * 0.985);
    l.muneca.copy(l.hombro).add(_a);
    solveTwoBoneIK(l.hombro, l.muneca, _polo, UARM_LEN * brazo, FARM_LEN * brazo, l.codo);
    bajarCodo(l, brazo, 1);
  }
}
/* La muñeca no es de palo: al mover el brazo la mano se queda un poco atrás. firme: 1 si está tocando o sosteniendo algo.
   Y los dedos nunca están del todo quietos */
const _va = _v(), _punta = _v(), _dormida = new THREE.Quaternion(), dedos = new Array(9);
let delta = 0; // segundos del último paso
function darVidaALaMano(l, i, firme) {
  _va.subVectors(l.muneca, l.hombro);
  if (!l.antesMano) { l.antesMano = _va.clone(); l.vaMano = new THREE.Vector3(); }
  if (delta > 0) {
    const v = _punta.subVectors(_va, l.antesMano).divideScalar(delta).clampLength(0, 3);
    l.vaMano.lerp(v, 1 - Math.exp(-delta * 13));
  }
  l.antesMano.copy(_va);
  const h = l.brazo.hand.quaternion, sostiene = (mBotella > 0 && i === 0) || (mCelular > 0 && i === (zurda ? 0 : 1)) ? 1 : 0;
  _punta.set(0, -1, 0).applyQuaternion(h);
  _va.copy(_punta).addScaledVector(_apoyado.copy(l.vaMano).multiplyScalar(-0.20 * (1 - Math.max(firme, sostiene))).clampLength(0, 0.42), 1).normalize();
  h.premultiply(_dormida.setFromUnitVectors(_punta, _va));
  cuidarMuneca(l, h, Math.max(firme, sostiene));
  const g = ahora[i ? 'dedosD' : 'dedosI'], t = reloj + i * 1.7;
  for (let k = 0; k < 9; k++) dedos[k] = g[k];
  for (let k = 0; k < 4; k++) dedos[k] += g[9] * (0.6 * Math.sin(t * 1.25 - k * 0.55) + 0.4 * Math.sin(t * 2.3 + k * 0.9));
  if (sostiene && mCelular > 0) dedos[7] -= 0.28 * Math.max(0, Math.sin(t * 2.1)) * Math.max(0, Math.sin(t * 0.7)); // el pulgar pasa la pantalla
  moverDedos(l.brazo.hand, l.lado, dedos);
}
// Mano suelta: cae un poco más que el antebrazo, con la palma hacia adentro y el pulgar arriba
function manoSuelta(l, out) {
  _suelto.subVectors(l.muneca, l.codo).normalize();
  _suelto.y -= 0.55;
  return orientar(l.lado, _suelto.normalize(), girar(_a.set(-l.lado, -0.35, -0.25)), out);
}
// Altura del tobillo para que la rueda que corresponda quede justo en el piso; con zapatillas, el taco o la punta
const TACO = 0.095, PUNTERA = 0.15;
const alturaPie = punta => (conZapatillas() ? SUELA * Math.cos(punta) + (punta > 0 ? TACO : PUNTERA) * Math.abs(Math.sin(punta)) : RUEDA + (TOBILLO - RUEDA) * Math.cos(punta) + RUEDA_ATRAS * Math.abs(Math.sin(punta)));

const COMPAS = 92; // golpes por minuto
const _boca = _v(), _toma = _v(), _qBotella = new THREE.Quaternion(), _parar = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
const _voltear = new THREE.Matrix4(), _qCelular = [1, -1].map(l => new THREE.Quaternion().setFromRotationMatrix(_voltear.makeBasis(new THREE.Vector3(0, 0, -l), new THREE.Vector3(0, -1, 0), new THREE.Vector3(-l, 0, 0))));
// Punto de la mano por donde pasa el eje de la botella; `arriba` lo corre hacia la boca de la botella
const tomaDe = (l, arriba) => _toma.set(-l.lado * 0.036, -0.066, arriba);
const enReposo = v => enParque(v.set(LUGAR_BOTELLA[0], LUGAR_BOTELLA[1] + BOTELLA.base, LUGAR_BOTELLA[2]));
function dejarBotella() {
  enReposo(botella.position);
  botella.quaternion.copy(_giroBanca);
}
dejarBotella();

// Si una pierna no alcanza a su apoyo (al bajar un peldaño), la cadera baja lo que falte
function alcanzarElPiso({ pies, suelta }) {
  if (suelta >= 1) return;
  const largo = (THIGH_LEN + SHIN_LEN) * talla.pierna * 0.9985;
  let falta = 0;
  cuerpo.forEach((l, i) => {
    l.anclaCadera.getWorldPosition(l.cadera);
    const h = Math.hypot(pies[i].x - l.cadera.x, pies[i].z - l.cadera.z), alto = l.cadera.y - pies[i].y, puede = Math.sqrt(Math.max(0, largo * largo - h * h));
    falta = Math.max(falta, alto - puede);
  });
  if (falta <= 0) return;
  pelvisGroup.position.y -= falta;
  pelvisGroup.updateMatrixWorld(true);
}
export function dibujarDescanso() {
  if (banca.manda) ubicarParque('descanso');
  const paso_ = leerPaso && banca.camino ? leerPaso(banca.anda) : null, w = paso_ ? paso_.andando : 0;
  if (paso_) { Object.assign(banca.sitio, paso_.sitio); _giroBanca.setFromAxisAngle(_arriba, banca.sitio.mira); if (paso_.signo !== signo) cambiarDeLado(paso_.signo); }
  const { x, y, z, mira: frente } = banca.sitio, zap = conZapatillas(), depie = !sentado();
  if (zap !== zapatos.L.visible) calzar(zap);
  if (depie) botella.visible = false;
  const aliento = Math.sin(aire) * 0.8 + Math.sin(aire * 2 - 0.6) * 0.12; // sube más lento de lo que baja
  const vaiven = Math.sin(reloj * 0.31) + Math.sin(reloj * 0.47 + 1.3) * 0.6;
  const [cx, cy, cz, inclinaCadera, inclinaTorso, giraTorso, ladeaTorso, ladeaCadera] = ahora.tronco;
  const [cabeza, giraCabeza, mira] = ahora.cabeza;
  const giro = rad(gira.valor) * mira;
  const tirando = ahora.tira[0], tiron = tirando * Math.max(0, Math.sin(reloj * 4.2)) ** 2; // apretar los cordones

  // Los gestos: la risa viene por golpes; el compás baja con cada golpe de la música
  const [rie, sigue, agita] = ahora.gesto, tr = reloj + (banca.manda ? 0 : 0.7);
  const risa = rie * Math.sin(tr * 19) * (0.35 + 0.65 * Math.max(0, Math.sin(tr * 2.6)));
  const golpe = Math.abs(Math.cos(banca.pulso * Math.PI * COMPAS / 60)) ** 3 * sigue, balanceo = Math.sin(banca.pulso * Math.PI * COMPAS / 60) * sigue;
  const { pierna, brazo } = talla;
  /* Caminando: la cadera sube y baja, va hacia el pie que apoya, cae del otro lado y gira con la pierna de adelante; el pecho y los brazos van al
     revés. Cuánto, lo dice el estilo (ver caminata.js). Rodando sale de cómo van los pies */
  const e = paso_ && paso_.onda ? paso_.estilo : null, o = e ? paso_.onda : null, quieta = 1 - w * 0.85;
  const abierto = paso_ && !e ? paso_.separa * w : 0, carga = paso_ && !e ? paso_.carga : 0;
  const dobla = paso_ ? paso_.inclina : 0, pecho = paso_ ? paso_.pecho : 0, busca = paso_ ? paso_.cabeza - pecho : 0;
  const baja = e ? w * (e.baja - o.alto * e.alto / 2) * pierna : paso_ ? w * 0.065 + abierto * abierto * 0.10 : 0;
  const contonea = e ? w * e.gira * o.gira : abierto * 0.25, alLado = e ? w * e.lado * o.lado : carga * 0.055;
  const cae = e ? -w * e.cae * o.lado : -rad(carga * 2.2), hombro = e ? w * e.hombro * o.lado + w * e.cae * o.lado * 1.1 : rad(carga * 1.6), echa = e ? w * e.echa : paso_ ? w * 9 : 0;
  const braceo = e ? w * paso_.brazos * e.brazo : abierto * 0.45, contra = e ? e.pecho : 1.7;
  pelvisGroup.scale.setScalar(talla.tronco);
  enParque(pelvisGroup.position.set(cx * quieta + vaiven * (depie ? 0.007 : 0.003) * quieta + alLado + dobla * 0.55, cy - baja, cz * quieta));
  pelvisGroup.rotation.set(rad(inclinaCadera), frente + contonea, rad(vaiven * 0.35 + ladeaCadera * quieta) + cae - dobla * 0.75);
  const torso = rad(inclinaTorso - aliento * 1.5 + vaiven * 0.4 - tiron * 1.4 + risa * 1.5 + golpe * 2 + echa), gt = rad(giraTorso), lt = rad(ladeaTorso * quieta + balanceo * 2) + hombro - dobla * 0.45;
  waistPivot.position.set(0, 0.09, 0);
  waistPivot.rotation.set(torso * 0.45, giro * 0.05 + gt * 0.4 + pecho * 0.4, lt * 0.45);
  chestPivot.position.set(0, 0.22, 0);
  chestPivot.rotation.set(torso * 0.55, giro * 0.10 + gt * 0.6 - contonea * contra + pecho * 0.6, rad(-vaiven * 0.3) + lt * 0.55);
  headPivot.rotation.set(rad(cabeza + sube.valor * mira + aliento * 0.9 + risa * 1.6 + golpe * 9 - echa * 0.9), giro * 0.85 + rad(giraCabeza) + contonea * (contra - 1) + busca, rad(vaiven * 0.7) - giro * 0.06 - lt * 0.5 + dobla * 0.7);
  pelvisGroup.updateMatrixWorld(true);
  if (paso_) alcanzarElPiso(paso_);
  headPivot.localToWorld(_boca.set(0, BOCA_Y, BOCA_Z));

  updateOutfit();
  _pecho.set(1, 0, 0).transformDirection(chestPivot.matrixWorld);
  cuerpo.forEach((l, i) => {
    const { lado } = l, [px, pz0, abre, puntaPie, rodilla, sube_, enAire] = ahora[l.pie], pz = pz0 + (enAire ? enAire * ((zap ? SUELA : TOBILLO) + 0.012) : 0), punta = puntaPie + (lado < 0 ? (sigue - golpe) * 11 : 0); // el pie derecho lleva el compás
    l.anclaCadera.getWorldPosition(l.cadera);
    enParque(l.tobillo.set(lado * px, THREE.MathUtils.lerp(alturaPie(rad(punta)), sube_, enAire), pz));
    const pisa = paso_ && paso_.pies[i], suelto = paso_ ? 1 - paso_.suelta : 0; // al detenerse, los pies pasan a los de la postura
    if (pisa) l.tobillo.lerp(_a.copy(pisa), suelto);
    _polo.lerpVectors(l.cadera, l.tobillo, 0.5).add(girar(depie ? _a.set(lado * rodilla, 0.05, 0.60) : _a.set(lado * rodilla, 0.45, 0.40)));
    solveTwoBoneIK(l.cadera, l.tobillo, _polo, THIGH_LEN * pierna, SHIN_LEN * pierna, l.rodilla);
    l.patin.root.position.copy(l.tobillo);
    l.patin.root.quaternion.setFromEuler(_euler.set(-rad(punta), frente + lado * rad(abre), 0));
    if (pisa) l.patin.root.quaternion.slerp(_ladeo.setFromEuler(_euler.set(-rad(pisa.punta), pisa.mira, 0)), suelto);
    if (pisa && pisa.rueda && l.antes) l.patin.wheels.forEach(r => { r.rotation.x += Math.min(0.2, l.antes.distanceTo(l.tobillo)) / RUEDA; });
    if (paso_) (l.antes ||= new THREE.Vector3()).copy(l.tobillo);
    if (l.z !== null && l.z !== pz) l.patin.wheels.forEach(w => { w.rotation.x += (pz - l.z) / RUEDA; }); // las ruedas giran al mover el pie
    l.z = pz;
    updateLeg(l.pierna, l.cadera, l.rodilla, l.tobillo, _derecha);
    if (zap) ponerZapato(lado > 0 ? 'L' : 'R', l.tobillo, l.patin.root.quaternion, l.rodilla);
    updateSkateCuff(l.patin, l.tobillo, l.rodilla);
    highlightSkateSurface(l.patin, 'air', false);

    const [apoyo, mx, my, mz, ox, oy, oz, suelta, muslo, boca, afuera, guarda] = ahora[l.mano];
    l.brazo.hand.visible = guarda < 0.9;
    l.brazo.tapa = CON_DEDOS; // que no se vea hueco entre la manga y la mano
    const vaBrazo = guarda > 0.5 ? 0 : lerpN(0.32, 1, suelta); // haciendo un gesto también se nota el paso, pero menos
    l.anclaHombro.getWorldPosition(l.hombro);
    l.hombro.y += aliento * 0.004 + risa * 0.006;
    // Dos maneras de llegar, que se mezclan: codo apoyado en el muslo, o la muñeca a un punto
    apoyarCodo(l);
    const ancho = radioPierna(0.6) - 0.08; // cuánto más grueso que lo normal es el pantalón
    enParque(l.muneca.set(mx + vaiven * 0.004 * apoyo + lado * (afuera * ancho + rodeo[i] - (e ? suelta * w * 0.055 : 0)), my + arco[i] + Math.sin(reloj * 0.6 + i * 2) * 0.006 * apoyo + muslo * ancho + tiron * 0.035 + (sigue - golpe) * 0.022 + vaBrazo * (e ? w * 0.015 + e.dobla * Math.max(0, lado * braceo / e.brazo) : Math.abs(abierto) * 0.10), mz + adelante[i] + vaBrazo * (lado * braceo - (e ? w * 0.025 : 0))));
    const onda = Math.max(0, agita * lado) * Math.sin(reloj * 9.5); // al saludar
    if (onda) l.muneca.add(girar(_a.set(onda * 0.045, 0, 0)));
    _apoyado.copy(l.muneca).sub(l.codo).setLength(FARM_LEN * brazo).add(l.codo);
    _q.copy(_giroBanca);
    if (onda) _q.multiply(_ladeo.setFromAxisAngle(_frente, -onda * 0.38));
    _q.multiply(ahora.q[i]);
    if (boca > 0) l.muneca.lerp(_a.copy(_boca).sub(tomaDe(l, BOTELLA.boca).applyQuaternion(_q)), boca);
    l.muneca.lerp(_apoyado, apoyo);
    if (guarda < 1) { _suelto.copy(l.muneca); apartarDelTorso(l.muneca, cuerpoActivo.spec); l.muneca.lerp(_suelto, guarda); }
    enParque(_polo.set(ox + lado * (afuera * ancho * 2 + rodeo[i]), oy + arco[i], oz)).lerp(l.codo, apoyo);
    _a.subVectors(l.muneca, l.hombro).clampLength(0, (UARM_LEN + FARM_LEN) * brazo * 0.985);
    l.muneca.copy(l.hombro).add(_a);
    solveTwoBoneIK(l.hombro, l.muneca, _polo, UARM_LEN * brazo, FARM_LEN * brazo, l.codo);
    if (CON_DEDOS && apoyo < 1) bajarCodo(l, brazo, 1 - apoyo);
    const toca = CON_DEDOS ? firmes[i] * (1 - suelta) * (1 - apoyo) : 0;
    if (CON_DEDOS && Math.max(boca, toca) > 0) sostenerContacto(l, brazo, _punto.set(0, -NUDILLOS, 0).lerp(tomaDe(l, BOTELLA.boca), boca), Math.max(boca, toca));
    updateArm(l.brazo, l.hombro, l.codo, l.muneca, _pecho);
    l.brazo.hand.quaternion.copy(_q);
    if (suelta > 0) l.brazo.hand.quaternion.slerp(manoSuelta(l, _q), suelta);
    if (CON_DEDOS) darVidaALaMano(l, i, Math.max(apoyo, muslo, boca, guarda, firmes[i]));
  });

  // La botella pasa de la banca a la mano izquierda, y el celular sale del bolsillo en la derecha
  if (mBotella > 0) {
    const l = cuerpo[0], u = suave(mBotella), h = l.brazo.hand.quaternion;
    enReposo(botella.position).lerp(tomaDe(l, 0).applyQuaternion(h).add(l.muneca), u);
    botella.quaternion.copy(_giroBanca).slerp(_qBotella.copy(h).multiply(_parar), u);
  } else dejarBotella();
  celular.visible = mCelular > 0;
  if (celular.visible) {
    const i = zurda ? 0 : 1, l = cuerpo[i], h = l.brazo.hand.quaternion;
    celular.scale.setScalar(Math.max(0.01, suave(mCelular)));
    celular.position.copy(_toma.set(-l.lado * 0.026, -0.088, 0).applyQuaternion(h)).add(l.muneca);
    celular.quaternion.copy(h).multiply(_qCelular[i]);
  }

  if (!banca.manda) return;
  if (banca.otro) banca.otro.dibujar();
  // Nada de efectos de grindeo; las luces y la sombra se van con él
  haloLeft.visible = haloRight.visible = grindTrailMesh.visible = false;
  contactLight.intensity = 0;
  chispas.color = 0xf59e0b;
  // Escritas para la banca, que mira a -x: en otro lugar giran con el rider
  const alumbra = banca.camino ? banca.camino.luz : frente; // caminando, la luz no gira con él
  const luz = (l, a, b, c) => { l.position.copy(_a.set(a, b, c).applyAxisAngle(_arriba, alumbra - BANCA.mira)); l.position.x += x; l.position.y += y; l.position.z += z; };
  luz(keyLight, -4.6, 9.0, 4.4);
  keyLight.target.position.set(x, y, z);
  keyLight.target.updateMatrixWorld();
  luz(neonMagentaLight, 4.5, 3.6, 2.6);
  luz(fillLight, -4.5, 2.8, 3.4);
  // Al centro de la banca, estén uno o dos
  girar(sceneFocus.set(paso_ ? 0 : banca.enfoca * banca.corre, depie ? 1 : 0.80, 0.15));
  const alMedio = paso_ && !banca.enfoca ? paso_.centro : banca.sitio;
  sceneFocus.x += alMedio.x; sceneFocus.y += y; sceneFocus.z += alMedio.z;
  if (paso_ && banca.alAndar) banca.alAndar();
}
export const codoDe = k => cuerpo[k === 'L' ? 0 : 1].codo; // para las pruebas
