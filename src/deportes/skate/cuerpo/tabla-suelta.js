/* La tabla cuando se suelta: un cuerpo rígido hecho de ocho puntos, con la misma física del muñeco (comun/avatar/muneco.js). Derecha rueda; de
   guata o de canto, raspa y se detiene. Los puntos van en las medidas de la tabla (motor/medidas.js). */
import * as THREE from 'three';
import { crearMuneco } from '../../../comun/avatar/muneco.js';
import { ANCHO, EJE_Y, EJE_Z, lijaEn, RUEDA, RUEDA_X, VIENTRE } from '../motor/medidas.js';

const PUNTA = 0.37, MADERA = 0.012, CANTO = ANCHO / 2 - 0.01;
// Ruedas: las dos de adelante y las dos de atrás; después la nariz, la cola y los dos cantos
export const PUNTOS = [
  [RUEDA_X, EJE_Y, EJE_Z], [-RUEDA_X, EJE_Y, EJE_Z], [RUEDA_X, EJE_Y, -EJE_Z], [-RUEDA_X, EJE_Y, -EJE_Z],
  [0, lijaEn(PUNTA) - MADERA / 2, PUNTA], [0, lijaEn(PUNTA) - MADERA / 2, -PUNTA], [CANTO, VIENTRE + MADERA / 2, 0], [-CANTO, VIENTRE + MADERA / 2, 0]
];
const pares = PUNTOS.flatMap((_, a) => PUNTOS.slice(a + 1).map((__, b) => [a, a + 1 + b]));
export const FORMA = {
  radio: PUNTOS.map((_, i) => (i < 4 ? RUEDA : MADERA)), liviano: PUNTOS.map(() => 1), roce: PUNTOS.map((_, i) => (i < 4 ? 0.075 : 0.32)),
  huesos: pares, largos: [[4, 5], [6, 7], [0, 1], [2, 3]] // con qué choca contra una baranda: la madera y los dos ejes. Entre las ruedas de adelante y las de atrás no hay nada
};
export const suelta = crearMuneco(FORMA);

// Las ruedas corren hacia adelante y agarran de lado: si va derecha y apoyada, se frena lo que resbala de costado
const AGARRE = 9, _lado = [0, 0, 0];
export function rodar(dt) {
  suelta.avanzar(dt);
  const { pos, vel, apoyado } = suelta, ruedas = [0, 1, 2, 3].filter(apoyado).length;
  const alto = i => pos[i * 3 + 1];
  if (ruedas < 3 || (alto(6) + alto(7)) / 2 < (alto(0) + alto(1) + alto(2) + alto(3)) / 4) return;
  let l = 0, v = 0;
  for (let e = 0; e < 3; e++) { _lado[e] = pos[e] - pos[3 + e] + pos[6 + e] - pos[9 + e]; l += _lado[e] ** 2; }
  l = Math.sqrt(l);
  for (let e = 0; e < 3; e++) { _lado[e] /= l; for (let i = 0; i < PUNTOS.length; i++) v += vel[i * 3 + e] * _lado[e] / PUNTOS.length; }
  v *= 1 - Math.exp(-AGARRE * dt);
  for (let i = 0; i < PUNTOS.length; i++) for (let e = 0; e < 3; e++) vel[i * 3 + e] -= v * _lado[e];
}

const v = () => new THREE.Vector3(), _de = v(), _di = v(), _td = v(), _ti = v(), _x = v(), _y = v(), _z = v(), _m = new THREE.Matrix4();
// Dónde está la tabla según sus cuatro ruedas. leer(i, out): el punto i, en la escena
export function comoQuedo(leer, pos, quat) {
  leer(0, _de); leer(1, _di); leer(2, _td); leer(3, _ti);
  _x.copy(_de).add(_td).sub(_di).sub(_ti).normalize();
  _z.copy(_de).add(_di).sub(_td).sub(_ti);
  _y.crossVectors(_z, _x).normalize();
  _z.crossVectors(_x, _y);
  quat.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
  pos.copy(_de).add(_di).add(_td).add(_ti).multiplyScalar(0.25).addScaledVector(_y, -EJE_Y);
}
