/* Trucos en el coping de un quarter. Arriba, el borde es igual al del cajón: ahí el truco ocurre en el mismo lugar y con la misma pose de siempre
   (parques.js deja el coping justo donde va el canto del cajón). Lo que cambia es llegar e irse: en vez de rodar por el piso, sube por la curva, salta
   al coping, desliza y vuelve a bajar.
   Para eso la rodada de siempre se dibuja igual y, al final, el cuerpo entero se lleva a la rampa: cada distancia al borde se mide sobre la curva. */
import * as THREE from 'three';
import { chestPivot, headPivot, pelvisGroup } from '../../../comun/avatar/esqueleto.js';
import { apunta, sceneFocus } from '../../../comun/camara/camara.js';
import { COPING_X_ABS } from '../../../comun/parque/medidas.js';
import { RADIO_QUARTER as R } from '../../../comun/parque/mapa.js';
import { lugarActivo } from '../../../comun/parque/parques.js';
import { porPendientes, smoothstep } from '../../../comun/util/matematica.js';
import { fr } from './cuadro.js';
import { llevarCuerpoA, soltarCuerpo } from './recorrido.js';
import { CARRIL_INICIO } from './rodar.js';

const { lerp } = THREE.MathUtils;
const PISO = 1;                  // metros de piso, antes de la curva, por donde empieza y termina la vuelta
const SALTA = 0.80, ENGANCHA = 0.25, CAE = 1.0, CAE_GIRANDO = 0.8; // metros de curva, bajo el coping, donde despega y donde cae
export const enRampa = () => Boolean(fr.obsInfo && fr.obsInfo.rampa);
// Las zancadas se guardan para lo plano: subiendo va deslizando
export const zancadaEnRampa = p => (p < 0.5 ? 1 - smoothstep(0.02, 0.11, p) : smoothstep(0.95, 1, p));

let largo = 3.26, fin = 1.48;
// Metros de curva entre el patinador y el coping en cada momento
function distancia(p) {
  const D = largo + PISO;
  if (p < 0.5) return porPendientes([[0, D, 0], [0.32, SALTA, -9], [0.44, ENGANCHA, 0]], p);
  return porPendientes([[0.80, ENGANCHA, 0], [fr.pLand, CAE + fr.spinPower * CAE_GIRANDO, 17], [1, D, 0]], p);
}
const _y = new THREE.Vector3(), _z = new THREE.Vector3(), _x = new THREE.Vector3(), _t = new THREE.Vector3(), _base = new THREE.Matrix4();
const _gira = new THREE.Quaternion(), _nada = new THREE.Quaternion(), _pecho = new THREE.Quaternion(), _menos = new THREE.Quaternion();
const _cuerpo = new THREE.Vector3(), _alla = new THREE.Vector3(), _corre = new THREE.Vector3();
const AL_PIE = -3; // la cámara puede mirar así de abajo: el pie de la rampa queda bajo el piso del cajón
let llevado = false;

// Antes de armar la pose: el cuerpo vuelve a las coordenadas en que se calcula
export function soltarDeRampa() {
  if (!llevado) return;
  llevado = false;
  if (apunta.minimo === AL_PIE) apunta.minimo = 0.32;
  soltarCuerpo();
}
// Después de armarla. avance(p): por dónde va a lo largo del borde
export function llevarARampa(p, avance) {
  if (!enRampa()) return;
  llevado = true;
  apunta.minimo = AL_PIE;
  if (p >= 0.44 && p <= 0.80) return; // sobre el coping, la pose de siempre
  const { alto, y: baja } = lugarActivo(); // baja: cuánto más abajo que la tarima del cajón queda el pie de la rampa
  fin = Math.acos(1 - alto / R); largo = R * fin;
  const s = fr.sideSign, D = distancia(p), e = 0.004, a = Math.max(0, fin - D / R);
  const lejos = R * (Math.sin(fin) - Math.sin(a)) + Math.max(0, D - largo), h = R * (1 - Math.cos(a));
  const rumbo = Math.atan2(distancia(Math.max(0, p - e)) - distancia(Math.min(1, p + e)), avance(Math.min(1, p + e)) - avance(Math.max(0, p - e)));
  // La base del cuerpo en la curva: arriba es la perpendicular a la rampa, y adelante va en diagonal hacia el borde
  _y.set(-s * Math.sin(a), Math.cos(a), 0);
  _t.set(s * Math.cos(a), Math.sin(a), 0);
  _z.set(0, 0, Math.cos(rumbo)).addScaledVector(_t, Math.sin(rumbo));
  _x.crossVectors(_y, _z);
  _gira.setFromRotationMatrix(_base.makeBasis(_x, _y, _z));
  const carril = p < 0.5 ? lerp(CARRIL_INICIO, 0.72, smoothstep(0.08, 0.96, Math.min(1, p / 0.32))) : lerp(0.72, CARRIL_INICIO, smoothstep(0, 1, (p - 0.80) / 0.20));
  _cuerpo.copy(pelvisGroup.position);
  _alla.set(fr.copingX - s * (COPING_X_ABS + carril), 0, fr.travelZ).sub(_cuerpo).negate().applyQuaternion(_gira);
  _alla.add(_t.set(fr.copingX - s * lejos, h - baja, fr.travelZ));
  // En el salto se endereza y pasa de la curva al coping, o al revés
  const u = p < 0.5 ? (p - 0.32) / 0.12 : (p - 0.80) / (fr.pLand - 0.80), arriba = p < 0.5 ? smoothstep(0.04, 0.88, u) : 1 - smoothstep(0.12, 0.96, u);
  _gira.slerp(_nada, arriba);
  _alla.lerp(_cuerpo, arriba);
  // La cabeza no se echa tanto como el cuerpo
  chestPivot.getWorldQuaternion(_pecho);
  _menos.copy(_gira).invert().slerp(_nada, 0.55);
  headPivot.quaternion.premultiply(_pecho).premultiply(_menos).premultiply(_pecho.invert());
  sceneFocus.add(_alla).sub(_cuerpo);
  _corre.copy(_cuerpo).applyQuaternion(_gira).negate().add(_alla);
  llevarCuerpoA(_corre, _gira);
}
