/* Hacia dónde mira: el spot al llegar, la caída al bajar y el frente al recuperarse. Sobre el spot manda la
   mirada de la pose. De espaldas mira por sobre el hombro: el giro se reparte entre cadera, pecho y cuello. */
import * as THREE from 'three';
import { chestPivot, headPivot, pelvisGroup, waistPivot } from '../../../comun/avatar/esqueleto.js';
import { COPING_X_ABS } from '../../../comun/parque/medidas.js';
import { smoothstep, topeSuave } from '../../../comun/util/matematica.js';
import { _animPelvisPos } from './comunes.js';
import { fr } from './cuadro.js';
import { avancePorParque, rutaDe } from './peso.js';
import { CARRIL_INICIO } from './rodar.js';

const CUELLO = 1.12, CUELLO_ATRAS = 1.42, NUCA = 0.72, MENTON = 1.15; // cuánto alcanza a girar, levantar y bajar la cabeza (radianes)
const CADERA_ATRAS = 0.18, PECHO_ATRAS = 0.80;         // lo que ponen cadera y pecho para mirar atrás

// gira: ángulo que falta para mirar al frente, desde la cadera. baja: hacia el piso. cadera y pecho: su parte.
export const mirada = { peso: 0, gira: 0, baja: 0, atras: 0, cadera: 0, pecho: 0 };

const rumboAlSpot = (haciaX, z) => {
  const falta = 0.2 - 2.15 - z, haciaZ = 0.9 + Math.sqrt(falta * falta + 0.3);
  mirada.baja = Math.atan2(0.95, Math.hypot(haciaX, haciaZ)) * 0.95 + 0.05;
  return Math.atan2(haciaX, haciaZ);
};

export function buscarMirada() {
  mirada.peso = mirada.atras = mirada.cadera = mirada.pecho = 0;
  if (fr.p < 0.44) {
    // Con giro de entrada suelta el spot antes, para que la cabeza lleve la vuelta
    const suelta = smoothstep(0.31, 0.36, fr.p) * THREE.MathUtils.clamp(fr.entrySpinPower * 5, 0, 1);
    mirada.peso = (1 - smoothstep(0.345, 0.44, fr.p)) * (1 - suelta);
    const rumbo = rumboAlSpot(fr.copingX - _animPelvisPos.x, fr.travelZ);
    mirada.gira = rumbo - fr.pelvisYaw + (fr.startFacing === 1 ? 0 : Math.PI * (1 - fr.sideSign));
  } else if (fr.p > 0.80) {
    mirada.peso = smoothstep(0.805, THREE.MathUtils.lerp(0.80, fr.pLand, 0.7), fr.p);
    // Al final busca el próximo spot, tal como parte la vuelta siguiente
    const busca = smoothstep(fr.pLand + 0.02, 1, fr.p);
    const rumbo = rumboAlSpot(fr.sideSign * (COPING_X_ABS + CARRIL_INICIO), avancePorParque(0, rutaDe(fr.obsInfo))) * busca;
    mirada.gira = rumbo + fr.endYaw - fr.pelvisYaw + fr.hombro * Math.PI;
    mirada.baja = THREE.MathUtils.lerp(0.50, mirada.baja, smoothstep(fr.pLand, Math.min(0.998, fr.pLand + 0.075), fr.p));
  } else return;
  repartirMirada(1 - 0.75 * (fr.p > 0.80 ? fr.air : 0));
}
// Lo que falta girar se reparte entre cadera, pecho y cuello
export function repartirMirada(enAire) {
  mirada.atras = smoothstep(1.2, 2.3, Math.abs(mirada.gira));
  const lado = Math.sign(mirada.gira);
  mirada.cadera = lado * CADERA_ATRAS * mirada.atras * mirada.peso * enAire;
  mirada.pecho = THREE.MathUtils.lerp(topeSuave(mirada.gira, CUELLO) * 0.16, lado * PECHO_ATRAS * enAire, mirada.atras) * mirada.peso;
}

const _cuerpo = new THREE.Quaternion(), _meta = new THREE.Quaternion(), _euler = new THREE.Euler(0, 0, 0, 'YXZ');
/* Gira la cabeza hacia la mirada, después de poner cadera y torso. Se calcula en el mundo, con el cuerpo ya
   girado e inclinado: así la cabeza queda derecha y apunta al spot aunque el torso esté torcido. */
export function mirar(giroPecho, inclinacion) {
  if (mirada.peso <= 0) return;
  const cuello = topeSuave(mirada.gira - mirada.cadera - giroPecho, THREE.MathUtils.lerp(CUELLO, CUELLO_ATRAS, mirada.atras));
  const giro = giroPecho + cuello, echada = inclinacion * Math.cos(giro); // lo que el cuerpo ya inclina hacia ese lado
  _euler.set(
    echada + topeSuave(mirada.baja - echada, mirada.baja > echada ? MENTON : NUCA),
    pelvisGroup.rotation.y + giro,
    inclinacion * Math.sin(giro) * 0.35 // el cuello no endereza la cabeza del todo
  );
  _cuerpo.copy(pelvisGroup.quaternion).multiply(waistPivot.quaternion).multiply(chestPivot.quaternion).invert();
  headPivot.quaternion.slerp(_meta.setFromEuler(_euler).premultiply(_cuerpo), mirada.peso);
}
