/* Trucos en el coping de una rampa: los quarters, las esquinas y el bowl. Arriba, el borde es igual al del cajón: ahí el truco ocurre en el mismo lugar y con la misma pose de siempre
   (parques.js deja el coping justo donde va el canto del cajón). Lo que cambia es llegar e irse: en vez de rodar por el piso, sube por la curva, salta
   al coping, desliza y vuelve a bajar.
   Para eso la rodada de siempre se dibuja igual y, al final, el cuerpo entero se lleva a donde dice coping.js. */
import * as THREE from 'three';
import { chestPivot, headPivot, pelvisGroup } from '../../../comun/avatar/esqueleto.js';
import { apunta, sceneFocus, vueltaConLugar } from '../../../comun/camara/camara.js';
import { haloLeft, haloRight } from '../../../comun/efectos/contacto.js';
import { state } from '../../../comun/estado/estado.js';
import { contactLight, fillLight, keyLight, neonMagentaLight } from '../../../comun/parque/escena.js';
import { COPING_X_ABS } from '../../../comun/parque/medidas.js';
import { lugarActivo } from '../../../comun/parque/parques.js';
import { smoothstep } from '../../../comun/util/matematica.js';
import { avanceEnRampa, bordeEn, calmaEn, enLaRampa, giroDelBorde, hablarDe, hayCamino, rumboEn, salidaCon } from './coping.js';
import { fr } from './cuadro.js';
import { tramoLargo } from './deslizamiento.js';
import { llevarCuerpoA, soltarCuerpo } from './recorrido.js';
import { CARRIL_INICIO } from './rodar.js';

const { lerp } = THREE.MathUtils;
export const enRampa = () => Boolean(fr.obsInfo && fr.obsInfo.rampa);
// Las zancadas se guardan para lo plano: subiendo va deslizando
export const zancadaEnRampa = p => (p < 0.5 ? 1 - smoothstep(0.02, 0.11, p) : smoothstep(0.95, 1, p));

const _p = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _x = new THREE.Vector3(), _antes = new THREE.Vector3(), _base = new THREE.Matrix4();
const _gira = new THREE.Quaternion(), _dobla = new THREE.Quaternion(), _nada = new THREE.Quaternion(), _pecho = new THREE.Quaternion(), _menos = new THREE.Quaternion();
const _cuerpo = new THREE.Vector3(), _pose = new THREE.Vector3(), _alla = new THREE.Vector3(), _corre = new THREE.Vector3(), _arriba = new THREE.Vector3(0, 1, 0);
const AL_PIE = -3; // la cámara puede mirar así de abajo: el pie de la rampa queda bajo el piso del cajón
const DERECHO = 0.3, ALZA_AL_REPETIR = 0.48;
let llevado = false;
/* La vuelta termina y empieza rodando hacia lados distintos. Al repetirse, la cámara queda igual respecto de él y vuelve de a poco a su toma: así no
   se ve un corte. */
let deVuelta = 0, antesP = 0, elLugar = null;
const quedaEn = p => 1 - smoothstep(0, 0.34, p); // qué parte falta por deshacer
const corta = a => Math.atan2(Math.sin(a), Math.cos(a));
const hablarDelQueSeVe = () => hablarDe(state.obstacle, fr.sideSign, lugarActivo(), { pLand: fr.pLand, giro: fr.spinPower }, tramoLargo());
// Si hay por dónde llegar y por dónde irse con lo que dice el estado, sin dibujarlo
export function hayCaminoDeRampa() {
  hablarDe(state.obstacle, state.ledgeSide === 'left' ? 1 : -1, lugarActivo(), salidaCon((state.switchUpActive ? state.switchUpExitSpin : state.exitSpin) / 630), tramoLargo());
  return hayCamino();
}
export const calmaEnRampa = p => { if (!enRampa()) return 1; hablarDelQueSeVe(); return calmaEn(p); }; // ver ritmo.js
const lugarEn = (p, out) => { const { x, y, z } = enLaRampa(p); return out.set(x, y, z); };
// Puntos por donde pasa la vuelta, para que la cámara quieta los tenga a todos en cuadro
export function huellaEnRampa() {
  if (!enRampa()) return null;
  hablarDelQueSeVe();
  return [0.22, 0.32, 0.44, 0.53, 0.62, 0.71, 0.80, 0.86, 0.91].map(p => { const b = bordeEn(avanceEnRampa(p)); return p < 0.4 || p > 0.82 ? lugarEn(p, new THREE.Vector3()) : new THREE.Vector3(b.x, 0.5, b.z); });
}
// La estela dobla con el coping
export function estelaEnRampa(z, out) { hablarDelQueSeVe(); const b = bordeEn(z); out[0] = b.x; out[1] = b.z; out[2] = b.nx; out[3] = b.nz; }

// Antes de armar la pose: el cuerpo vuelve a las coordenadas en que se calcula
export function soltarDeRampa() {
  if (!llevado) return;
  llevado = false;
  if (apunta.minimo === AL_PIE) apunta.minimo = 0.32;
  apunta.asoma = 0;
  apunta.gira = apunta.alza = 0;
  soltarCuerpo();
}
const efectos = [haloLeft, haloRight, contactLight], luces = [keyLight, neonMagentaLight, fillLight];
/* Mientras se cae, la cámara queda mirando igual que al soltarse, y puede bajar con él. Al terminar no viene de repetir: no hay nada que disimular */
let gira = 0;
export function apuntarEnCaida() {
  llevado = true;
  Object.assign(apunta, { minimo: AL_PIE, asoma: 0.3, gira: state.camFixed ? 0 : gira, alza: 0 });
  deVuelta = antesP = 0;
}
// Después de armarla. chispas: de dónde saltan
export function llevarARampa(p, chispas) {
  if (!enRampa()) { elLugar = null; return; }
  hablarDelQueSeVe();
  llevado = true;
  apunta.minimo = AL_PIE;
  apunta.asoma = p < 0.30 ? 0.08 : 0.3; // al empezar se ve entero, hasta las ruedas
  const aca = lugarActivo();
  const repite = aca === elLugar && p < antesP - 0.5 && state.camPreset !== 'cine'; // Cine corta a otra toma: no hay nada que disimular
  if (aca !== elLugar) { elLugar = aca; deVuelta = 0; } // otro spot: no viene de repetir
  else if (repite) { // empieza otra vuelta
    const ruta = [0.01, 0.05, 0.09, 0.13, 0.17, 0.21, 0.25].map(q => { const l = enLaRampa(q); return { x: l.x, y: l.y + 0.95, z: l.z, base: giroDelBorde(q), queda: quedaEn(q) }; });
    deVuelta = vueltaConLugar(corta(giroDelBorde(1) - rumboEn(1) + rumboEn(0)), ruta);
  }
  else if (p < 0.5 && Math.abs(p - antesP) > 0.1) deVuelta = 0; // lo movieron con la barra
  antesP = p;
  gira = giroDelBorde(p) + deVuelta * quedaEn(p);
  apunta.gira = state.camFixed ? 0 : gira;
  const s = fr.sideSign, sobre = p >= 0.44 && p <= 0.80, { x: bx, z: bz, dobla } = bordeEn(fr.travelZ);
  if (sobre && Math.abs(dobla) < 1e-6) return; // sobre un coping recto, la pose de siempre
  _dobla.setFromAxisAngle(_arriba, dobla);
  // Dónde queda la pose del truco: igual que en el cajón, girada con el borde
  const llevarPose = v => { v.x -= fr.copingX; v.z -= fr.travelZ; v.applyQuaternion(_dobla); v.x += bx; v.z += bz; };
  _cuerpo.copy(pelvisGroup.position);
  _pose.copy(_cuerpo); llevarPose(_pose);
  efectos.forEach(o => llevarPose(o.position)); llevarPose(chispas);
  if (sobre) { _gira.copy(_dobla); _alla.copy(_pose); } else {
    // En la rampa: arriba es la perpendicular a la curva, y adelante, hacia donde se mueve
    const e = 0.004, antes = lugarEn(Math.max(0, p - e), _antes), despues = lugarEn(Math.min(1, p + e), _z);
    _z.copy(despues).sub(antes);
    const plano = enLaRampa(p);
    _p.set(plano.x, plano.y, plano.z);
    // Cerca del coping no va del todo perpendicular a la curva: se vería echado hacia atrás. Se adelanta al borde, y al caer lo recupera de a poco
    const a = plano.a * (1 - DERECHO * (p < 0.5 ? smoothstep(0.20, 0.32, p) : 1 - smoothstep(fr.pLand, fr.pLand + 0.05, p)));
    _y.set(-plano.nx * Math.sin(a), Math.cos(a), -plano.nz * Math.sin(a));
    _z.addScaledVector(_y, -_z.dot(_y)).normalize();
    _x.crossVectors(_y, _z);
    _gira.setFromRotationMatrix(_base.makeBasis(_x, _y, _z));
    const carril = p < 0.5 ? lerp(CARRIL_INICIO, 0.72, smoothstep(0.08, 0.96, Math.min(1, p / 0.32))) : lerp(0.72, CARRIL_INICIO, smoothstep(0, 1, (p - 0.80) / 0.20));
    _alla.set(fr.copingX - s * (COPING_X_ABS + carril), 0, fr.travelZ).sub(_cuerpo).negate().applyQuaternion(_gira).add(_p);
    // En el salto se endereza y pasa de la curva al coping, o al revés
    const u = p < 0.5 ? (p - 0.32) / 0.12 : (p - 0.80) / (fr.pLand - 0.80), arriba = p < 0.5 ? smoothstep(0.04, 0.88, u) : 1 - smoothstep(0.12, 0.96, u);
    _gira.slerp(_dobla, arriba);
    _alla.lerp(_pose, arriba);
    // La cabeza no se echa tanto como el cuerpo
    chestPivot.getWorldQuaternion(_pecho);
    _x.copy(_arriba).applyQuaternion(_menos.copy(_gira).invert());
    _menos.setFromUnitVectors(_arriba, _x).slerp(_nada, 0.55);
    headPivot.quaternion.premultiply(_pecho).premultiply(_menos).premultiply(_pecho.invert());
  }
  _corre.copy(_alla).sub(_cuerpo);
  // La cámara mira un poco hacia el coping: ese desvío gira con el cuerpo, igual que en el recorrido entre trucos
  _x.set(0, 0, 1).applyQuaternion(_gira);
  sceneFocus.sub(_cuerpo).applyAxisAngle(_arriba, Math.atan2(_x.x, _x.z)).add(_alla);
  // En el bowl, al repetir, la cámara parte por fuera: desde arriba, para que el borde no tape los patines
  apunta.alza = aca.conecta ? ALZA_AL_REPETIR * Math.min(1, Math.abs(deVuelta) / 2) * (1 - smoothstep(0.16, 0.32, p)) : 0;
  luces.forEach(l => l.position.add(_corre));
  keyLight.target.position.add(_corre); keyLight.target.updateMatrixWorld();
  _corre.copy(_cuerpo).applyQuaternion(_gira).negate().add(_alla);
  llevarCuerpoA(_corre, _gira);
}
// Hacia dónde va sobre el borde: para que las chispas salten hacia atrás, y para la caída
export const rumboEnRampa = () => (llevado && enRampa() ? bordeEn(fr.travelZ).dobla : 0);
