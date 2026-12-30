// Dibuja el momento p: patines, cuerpo, luces y chispas, en orden. Con dt = 0 sale la pose exacta
import * as THREE from 'three';
import { deporte } from '../../base/deporte.js';
import { pies } from '../../camara/camara.js';
import { chispas } from '../../efectos/chispas.js';
import { grindTrailMesh, haloLeft, haloRight, updateGrindTrailRibbon } from '../../efectos/contacto.js';
import { state } from '../../estado/estado.js';
import { carrilDe } from '../../parque/avance.js';
import { contactLight, fillLight, keyLight, neonMagentaLight } from '../../parque/escena.js';
import { arrowGroup } from '../../parque/flechas.js';
import { getActiveGroundY, getSideSign, infoDe } from '../../parque/medidas.js';
import { ubicarParque } from '../../parque/parques.js';
import { calcularCuadro, crearCuadro, cuadro } from '../cuadro.js';
import { ponerCuerpo, rodillas } from '../cuerpo.js';
import { modelo } from '../modelo.js';
import { dejarMarcas, soplar } from '../../efectos/derrape.js';
import { avanceDe, momentosDe } from '../tiempos.js';
import { trucoActivo } from './estado.js';

const FIERRO = 0xffb347, como = { lado: 1, spot: 'rail' };
export const roce = { activo: false, origen: new THREE.Vector3(), color: FIERRO };

export function dibujar(p, dt = 0) {
  como.lado = getSideSign(); como.spot = state.obstacle;
  ubicarParque(state.obstacle);
  calcularCuadro(p, trucoActivo(), como);
  ponerCuerpo(cuadro, dt);
  modelo.poner('L', cuadro.pies[0].pos, cuadro.pies[0].quat, rodillas.L, rodado(cuadro));
  modelo.poner('R', cuadro.pies[1].pos, cuadro.pies[1].quat, rodillas.R, rodado(cuadro));
  alumbrar(cuadro);
  chispear(cuadro);
  if (cuadro.tiempos.clase === 'derrape') derrapar(cuadro);
}
// Cuánto han girado las ruedas: arrastradas de lado no giran
function rodado({ p, truco, spot, avance, tiempos: { clase, cae, sale } }) {
  if (clase !== 'derrape' || p < cae) return avance;
  return avanceDe(cae, truco, spot) + (p < sale ? 0 : avance - avanceDe(sale, truco, spot));
}
function alumbrar({ spot, lado, piso }) {
  const info = infoDe(spot), z = cuadro.avance, x = info.centerX, flechas = info.isKink ? -9.6 : -7.8;
  arrowGroup.position.set(carrilDe(spot, lado) - (info.libre ? 0 : lado * 0.63), getActiveGroundY(flechas, spot), flechas);
  keyLight.position.set(x - 4.6, piso + 9, z + 4.4);
  keyLight.target.position.set(x, piso, z);
  keyLight.target.updateMatrixWorld();
  neonMagentaLight.position.set(x + 4.5, piso + 3.6, z + 2.6);
  fillLight.position.set(x - 4.5, piso + 2.8, z + 3.4);
}
function chispear({ contacto }) {
  roce.activo = contacto.chispas;
  haloLeft.visible = haloRight.visible = false;
  grindTrailMesh.visible = roce.activo && state.speed > 0;
  contactLight.intensity = roce.activo ? 1.4 : 0;
  if (!roce.activo) return;
  const { x, y, z } = contacto.pos;
  roce.origen.set(x, y, z);
  contactLight.position.set(x, y + 0.14, z);
  updateGrindTrailRibbon(x, z + 0.06);
  grindTrailMesh.material.opacity = 0.45;
}
// Las ruedas arrastradas dejan una raya cada una y levantan polvo, más mientras más rápido va
const alSalir = crearCuadro(); // las rayas quedan donde terminó de deslizar, aunque él siga
function derrapar({ p, truco, tiempos: { cae, sale }, pies }) {
  const desde = avanceDe(cae, truco, 'suelo'), hasta = avanceDe(Math.min(p, sale), truco, 'suelo'), v = p > cae - 0.02 && p < sale ? 1 - (p - cae) / (sale - cae) : 0;
  const donde = p < sale ? pies : calcularCuadro(sale - 1e-6, truco, como, alSalir).pies;
  dejarMarcas(p < cae || p > 0.985 ? 0 : 0.55 * (1 - Math.max(0, (p - sale) / (0.985 - sale))), hasta - desde, truco.pies.map((q, i) => (q.apoya ? donde[cuadro.lado === 1 ? i : 1 - i] : null)), modelo.huellas, modelo.suelo);
  soplar(v * Math.min(1, truco.largo / 4), pies.filter((_, i) => truco.pies[cuadro.lado === 1 ? i : 1 - i].apoya));
}
// En un derrape se mira el pecho; con un obstáculo manda el lado en que está
const ladoCamara = () => { const t = trucoActivo(); return t.clase === 'derrape' ? -getSideSign() * (Math.sin(t.giro * Math.PI / 180) < 0 ? -1 : 1) : getSideSign(); };
export function conectarMotor() {
  chispas.color = FIERRO;
  grindTrailMesh.material.color.setHex(FIERRO);
  contactLight.color.setHex(FIERRO);
  Object.assign(deporte, { dibujar, ladoCamara, momentos: () => momentosDe(trucoActivo(), state.obstacle), queSeVe: () => state.activeTrickId });
  pies.leer = () => { pies.a.copy(cuadro.pies[0].pos); pies.b.copy(cuadro.pies[1].pos); };
}
