/* Dónde va cada pie: pegado a la lija, suelto mientras la tabla gira, o empujando en el piso. Escribe `cuadro.pies`: la posición del
   tobillo, su orientación, y cuánto pisa. No se crea nada por cuadro. */
import * as THREE from 'three';
import { columnaEn, loma, smoothstep as S } from '../../../comun/util/matematica.js';
import { APOYO_IMPULSO, IMPULSO, PUESTAS, puestaDe } from '../datos/puestas.js';
import { empujaAdelante } from './apoyos.js';
import { LARGO, LIJA, lijaEn, MEDIO_PIE, medioAncho, PUNTA, SOBRE_PISO, SUELA } from './medidas.js';
import { giroDelPie, haciaPuntas, ladeoANariz, RAD } from './signos.js';
import { toque } from '../../../comun/estudio/toques.js';
import { ATRAPA, GIRA_DESDE, relojDelGiro } from './vuelo.js';

const PUNTAS = LARGO / 2, LIBRA = 0.165, LIBRA_SHOVE = 0.150; // de la suela al centro de la tabla mientras gira
const GOLPE = 16;                                // grados que el talón de atrás se levanta al golpear la cola: se empuja con la punta
const GOLPE_AL_SALIR = 12;                       // lo mismo al despegarse del obstáculo, con el pie que está sobre lo que apoya
const MEDIA_SUELA = 0.045, MEDIO_LARGO = PUNTA - MEDIO_PIE;
const PASOS = ['a', 'c', 'gira', 'punta', 'ladea'];
const _donde = { a: 0, c: 0, gira: 0, punta: 0, ladea: 0, alto: 0, fuera: 0 };
const _euler = new THREE.Euler(0, 0, 0, 'YXZ'), _local = new THREE.Quaternion(), _incl = new THREE.Quaternion(), _x = new THREE.Vector3(1, 0, 0);
const _v = new THREE.Vector3(), _pos = new THREE.Vector3(), _quat = new THREE.Quaternion();

/* Tobillo de un pie sobre la tabla. donde: { a, c, gira, punta, ladea } como en puestas.js, más `alto` sobre la lija y `fuera`
   (1 = no está sobre la madera, así que no copia su curva). */
export function tobilloEn(tablaPos, tablaQuat, pie, donde, pos, quat) {
  const { a, alto, fuera } = donde, copia = 1 - fuera;
  _local.setFromEuler(_euler.set(-donde.punta * RAD, giroDelPie(donde.gira, pie) * RAD, ladeoANariz(donde.ladea, pie) * RAD, 'YXZ'));
  // La suela no se dobla: sobre la curva de la nariz o la cola se apoya en sus dos orillas, tanto más separadas cuanto más gira el pie
  const enMadera = Math.min(PUNTAS - 0.01, Math.max(0.01 - PUNTAS, a)); // más allá de la punta no hay curva que copiar
  const media = 0.035 + 0.09 * Math.abs(Math.sin(donde.gira * RAD)), a0 = Math.max(-PUNTAS, enMadera - media), a1 = Math.min(PUNTAS, enMadera + media);
  const y0 = lijaEn(a0) - LIJA, y1 = lijaEn(a1) - LIJA, sube = Math.atan2(y1 - y0, a1 - a0) * copia;
  const apoya = (y0 + (y1 - y0) * (enMadera - a0) / (a1 - a0)) * copia;
  // Echado de lado, o en punta, pisa con un canto: el centro de la suela sube lo justo para que ese canto no se meta en la madera
  const orilla = Math.min(MEDIO_LARGO, medioAncho(a) + Math.sign(donde.punta) * donde.c);
  const canto = (MEDIA_SUELA * Math.sin(Math.abs(donde.ladea) * RAD) + orilla * Math.sin(Math.abs(donde.punta) * RAD)) * copia;
  quat.copy(tablaQuat).multiply(_incl.setFromAxisAngle(_x, -sube)).multiply(_local);
  pos.set(haciaPuntas(donde.c, pie), LIJA + apoya + canto + alto, a).applyQuaternion(tablaQuat).add(tablaPos);
  return pos.sub(_v.set(0, -SUELA, MEDIO_PIE).applyQuaternion(quat));
}
function mezclar(A, B, k) {
  for (const n of PASOS) _donde[n] = A[n] + (B[n] - A[n]) * k;
  _donde.alto = _donde.fuera = 0;
  return _donde;
}
function sumar(algo, k) { if (algo) for (const n of PASOS) _donde[n] += algo[n] * k; }

const LADOS = ['delante', 'atras'];
// Lo que se ajustó a mano en Estudio, sumado a lo que hace solo
const A_MANO = [['dA', 'dC', 'dGira', 'dPunta', 'dLadea', 'dAlto'], ['aA', 'aC', 'aGira', 'aPunta', 'aLadea', 'aAlto']], DESTINO = [...PASOS, 'alto'];
function corregir(truco, i, p) { if (truco.toques) A_MANO[i].forEach((clave, j) => { _donde[DESTINO[j]] += toque(truco, clave, p); }); }
// marco: la orientación de la tabla sin flip ni shove. suelta: la misma, a medio nivelar, para los pies en el aire
export function ponerPies(c, tiempos, marco, suelta) {
  const { p, truco, pie, fase, u } = c, pos = c.tabla.pos;
  const salto = puestaDe(truco.pies), apoyo = c.apoyo ? puestaDe(c.apoyo.puesta) : PUESTAS.rueda, rueda = PUESTAS.rueda;
  for (let i = 0; i < 2; i++) {
    const n = LADOS[i], sale = c.pies[i];
    sale.pisa = 1;
    if (fase === 'vuelo') { volar(c, i, salto, apoyo, marco, suelta); continue; }
    if (fase === 'apoyo') mezclar(apoyo[n], apoyo[n], 0);
    else if (fase === 'salir') {
      mezclar(apoyo[n], rueda[n], S(0.30, 0.90, u));
      if (empujaAdelante(c.apoyo.en) === (i === 0) && c.tiempos.clase === 'obstaculo') _donde.punta -= GOLPE_AL_SALIR * loma(u / 0.40);
    }
    else if (p >= tiempos.salto && fase !== 'pop' && fase !== 'agachar') mezclar(rueda[n], rueda[n], 0);
    else {
      const [desde, hasta] = tiempos.acomoda, k = S(desde, hasta, p);
      mezclar(rueda[n], salto[n], k);
      _donde.alto = 0.018 * loma(k);
      if (fase === 'empujar') empujar(i, u, sale);
      else if (fase === 'pop' && i === 1) _donde.punta -= GOLPE * S(0, 1, u);
    }
    corregir(truco, i, p);
    tobilloEn(pos, marco, pie, _donde, sale.pos, sale.quat);
  }
}
// El pie de atrás baja al piso, empuja y vuelve; el de adelante se abre hacia el avance
function empujar(i, u, sale) {
  if (i === 0) {
    const k = S(0, 0.14, u) * (1 - S(0.84, 1, u));
    _donde.a += (APOYO_IMPULSO.a - _donde.a) * k;
    _donde.gira += (APOYO_IMPULSO.gira - _donde.gira) * k;
    return;
  }
  _donde.a = columnaEn(IMPULSO, 1, u);
  _donde.c = columnaEn(IMPULSO, 2, u);
  _donde.gira = columnaEn(IMPULSO, 3, u);
  _donde.punta = columnaEn(IMPULSO, 4, u);
  _donde.fuera = S(0, 0.10, u) * (1 - S(0.90, 1, u));
  _donde.alto = columnaEn(IMPULSO, 5, u) - SOBRE_PISO - LIJA;
  sale.pisa = 1 - _donde.fuera;
}
/* En el aire. Sin flip ni shove los pies no se sueltan: el de adelante raspa la lija hasta la nariz, con el tobillo echado, y ahí nivela.
   Si la tabla gira: el de adelante raspa, patea y sale por el canto; el de atrás suelta la cola; los dos viajan con la tabla sin girar
   con ella, y la atrapan arriba, el de atrás un pelo antes. */
// hasta: cuándo termina de raspar. llega: cuándo pasa a la puesta de caída o de apoyo, el de adelante y el de atrás
const RASPA = { hasta: 0.34, llega: [[0.42, 0.80], [0.15, 0.62]] }, RASPA_Y_PATEA = { hasta: 0.17, llega: [[0.30, 0.66], [0.30, 0.66]] };
const RASPA_AL_SUBIR = 0.45;                                 // hacia un obstáculo raspa menos: la rodilla ya va arriba, y más no cabe
const PATEA = [0.08, 0.23, 0.29, 0.60];                      // parte, llega más lejos, se devuelve y ya está sobre la tabla
const SUELTA = [[0.09, 0.23, 0.68, ATRAPA], [0.02, 0.19, 0.64, 0.79]]; // el de adelante y el de atrás: dejan la lija, ya van libres, bajan, pisan
function volar(c, i, salto, llega, marco, suelta) {
  const { truco, pie, p } = c, u = relojDelGiro(c.u, truco), n = LADOS[i], sale = c.pies[i], gira = truco.flip || truco.shove, { hasta, llega: cuando } = gira ? RASPA_Y_PATEA : RASPA, [desde, fin] = cuando[i];
  mezclar(salto[n], llega[n], S(desde, fin, u));
  if (i === 0) sumar(salto.raspa, (c.tiempos.clase === 'obstaculo' ? RASPA_AL_SUBIR : 1) * S(0, hasta, u) * (1 - S(desde, fin, u)));
  else {
    _donde.punta -= GOLPE * (1 - S(0, 0.22, u));
    if (salto.barre) _donde.c += salto.barre * S(0, GIRA_DESDE + 0.06, u) * (1 - S(0.30, 0.62, u));
  }
  corregir(truco, i, p);
  const mas = _donde.alto; // lo que se levantó a mano
  tobilloEn(c.tabla.pos, marco, pie, _donde, sale.pos, sale.quat);
  if (!gira) return;
  const [deja, va, baja, pisa] = SUELTA[i], libre = S(deja, va, u) * (1 - S(baja, pisa, u));
  if (!libre) return;
  if (i === 0) sumar(salto.patea, S(PATEA[0], PATEA[1], u) * (1 - S(PATEA[2], PATEA[3], u)));
  _donde.alto = (truco.libra || (truco.flip ? LIBRA : LIBRA_SHOVE)) - LIJA + mas;
  _donde.fuera = 1;
  tobilloEn(c.tabla.pos, suelta, pie, _donde, _pos, _quat);
  sale.pos.lerp(_pos, libre);
  sale.quat.slerp(_quat, libre);
  sale.pisa = 1 - libre;
}
