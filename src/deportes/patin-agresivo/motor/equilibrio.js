/* Equilibrio sobre el spot: el torso se ladea, los hombros giran en contra, las rodillas ceden y los brazos
   compensan, cada uno a su tiempo. Todo vale exactamente 0 en la pose calibrada (0.60) y fuera del grind. */
import * as THREE from 'three';
import { smoothstep } from '../../../comun/util/matematica.js';

const { lerp } = THREE.MathUtils;

// Cada truco tiene su propio modo de equilibrarse: ritmo, fuerza y desfase salen de su nombre
const modos = new Map();
function modoDe(truco) {
  let m = modos.get(truco);
  if (m) return m;
  let n = 2166136261;
  for (const c of truco) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  const dado = i => ((n >>> (i * 8)) & 255) / 255;
  m = {
    ritmo: Math.PI * 2 / lerp(0.135, 0.180, dado(0)),
    fuerza: lerp(0.88, 1.18, dado(1)),
    desfase: lerp(0.7, 1.5, dado(2)),
    lado: dado(3) < 0.5 ? -1 : 1 // hacia dónde se va primero
  };
  modos.set(truco, m);
  return m;
}

const crearMano = () => new THREE.Vector3();
export const quieto = { ladea: 0, inclina: 0, gira: 0, corre: 0, hunde: 0, izq: crearMano(), der: crearMano() };
const _eq = { ladea: 0, inclina: 0, gira: 0, corre: 0, hunde: 0, izq: crearMano(), der: crearMano() };

/* giroCuerpo: hacia dónde apunta el cuerpo respecto del avance. De frente se equilibra de lado a lado;
   atravesado (frontside, backside), hacia adelante y hacia atrás.
   holgura (0 a 1): cuánto pueden doblarse las rodillas. libre (0 a 1): baja a 0 en el aire de un Switch-Up. */
export function equilibrioEnTruco(p, truco, giroCuerpo, holgura, libre) {
  const cuanto = smoothstep(0.462, 0.535, p) * (1 - smoothstep(0.70, 0.785, p)) * libre;
  if (cuanto <= 0) return quieto;
  const { ritmo, fuerza, desfase, lado } = modoDe(truco);
  const x = (p - 0.60) * ritmo, k = cuanto * fuerza * lado;
  const onda = (vez, f) => Math.sin(x * vez + f) - Math.sin(f); // 0 en la pose, con el tiempo corrido en f
  const vaiven = onda(1, 0), hombros = onda(1, -desfase), lento = onda(0.55, 0.3);
  const deLado = Math.cos(giroCuerpo) ** 2, deFrente = 1 - deLado;
  _eq.ladea = k * (vaiven * 0.112 * (0.35 + 0.65 * deLado) + lento * 0.02);
  _eq.inclina = k * (vaiven * 0.085 * deFrente + onda(1, 0.9) * 0.050 * deLado);
  _eq.gira = -k * hombros * 0.115;
  _eq.corre = -k * vaiven * 0.016;
  // Las rodillas ceden cada vez que el cuerpo se va hacia un lado
  const cede = Math.sin(x * 0.62);
  _eq.hunde = cuanto * cede * cede * (0.016 + 0.034 * holgura);
  const izq = onda(1, 0.55), der = onda(1, -desfase * 0.7);
  _eq.izq.set(Math.abs(k) * onda(0.8, 0.9) * 0.022, k * izq * 0.060, k * onda(1, 1.5) * 0.034);
  _eq.der.set(-Math.abs(k) * onda(0.8, -0.6) * 0.022, -k * der * 0.060, -k * onda(1, 0.7) * 0.034);
  return _eq;
}
