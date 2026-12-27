/* El vestidor por dentro: con la hoja Patinador abierta, el personaje está de pie y quieto, con un pie sobre la tabla, y la cámara va
   a la parte que se está cambiando. Al elegir el color o el dibujo de la tabla, esta se para de canto y muestra la parte de abajo. Al cerrar vuelven el truco y la cámara de antes.
   Qué se puede cambiar y cómo se ven las fichas está en comun/interfaz/panel-avatar.js. */
import * as THREE from 'three';
import {
  alturaCadera, altoDeTalla, chestPivot, FARM_LEN, headPivot, hipAnchorL, hipAnchorR, pelvisGroup, shAnchorL, shAnchorR, SHIN_LEN, talla, THIGH_LEN,
  UARM_LEN, waistPivot
} from '../../../comun/avatar/esqueleto.js';
import { cuerpoActivo } from '../../../comun/avatar/cuerpos.js';
import { armL, armR, legL, legR, updateArm, updateLeg } from '../../../comun/avatar/extremidades.js';
import { solveTwoBoneIK } from '../../../comun/avatar/rodillas.js';
import { apartarDelTorso, updateOutfit } from '../../../comun/avatar/torso.js';
import { apagarVida } from '../../../comun/avatar/vida.js';
import { deporte } from '../../../comun/base/deporte.js';
import { asentarEncuadre, copiarCamara, encuadrar, encuadre, llevarCamara, sceneFocus, volverCamara } from '../../../comun/camara/camara.js';
import { gesto } from '../../../comun/camara/gestos.js';
import { grindTrailMesh, haloLeft, haloRight } from '../../../comun/efectos/contacto.js';
import { state } from '../../../comun/estado/estado.js';
import { conVistaPrevia, mostrarVestidor, vestidor } from '../../../comun/interfaz/panel-avatar.js';
import { BANCA } from '../../../comun/parque/banca.js';
import { camera, contactLight, fillLight, keyLight, neonMagentaLight, renderer } from '../../../comun/parque/escena.js';
import { ubicarParque } from '../../../comun/parque/parques.js';
import { roce } from '../cuerpo/efectos.js';
import { alumbrarMadera, ponerTabla } from '../equipo/tabla.js';
import { ponerZapato } from '../equipo/zapatillas.js';
import { dibujar as dibujarTruco } from '../motor/dibujar.js';
import { ANCHO, LIJA, SOBRE_PISO, SUELA } from '../motor/medidas.js';
import { elSidePanel } from './paneles.js';
import { pintarReproduccion } from './reproduccion.js';
import { pararSorpresa } from './sorprendeme.js';

const CADERA = 1.075 - 0.22 + SUELA, SOBRE_TABLA = SOBRE_PISO + LIJA; // de pie en el piso; y lo alto de la lija
const LUGAR = { x: BANCA.x + Math.sin(BANCA.mira) * 1.5, z: BANCA.z + Math.cos(BANCA.mira) * 1.5 }; // un paso delante de la banca
/* Encuadres: qué altura del cuerpo va al centro (desde la cabeza o desde el piso), cuántos metros deben caber de alto y de ancho,
   inclinación de la cámara y hacia dónde queda girado el personaje. */
const CABEZA = 'cabeza';
const TOMAS = {
  cara: [CABEZA, 0.09, 0.47, 0.46, 1.53, 0.16], pelo: [CABEZA, 0.10, 0.66, 0.60, 1.50, 0.36], cyber: [CABEZA, 0.06, 0.54, 0.50, 1.53, -0.30],
  ropa: ['piso', 1.02, 1.98, 0.95, 1.50, 0.22], cuerpo: ['piso', 1.02, 2.38, 1.06, 1.52, 0.12], manos: ['piso', 0.95, 0.44, 0.40, 1.50, 1.25], patines: ['piso', 0.16, 0.86, 1.30, 1.16, 0.50],
  deCanto: ['piso', -0.13, 0.98, 1.10, 1.42, 0.12]
};
const QUIETO = window.matchMedia('(prefers-reduced-motion: reduce)');

let antes = null, toma = 'cuerpo', reloj = 0, ultimo = 0, cuadro = 0;
const giro = { valor: 0, meta: 0 }, canto = { valor: 0, meta: 0 }; // canto: 0 = la tabla sobre sus ruedas, 1 = parada de canto
const SE_VE_ABAJO = ['tabla', 'dibujo'], parteElegida = () => document.querySelector('#avatar-partes [aria-pressed="true"]')?.dataset.parte;

const _v = () => new THREE.Vector3(), _arriba = new THREE.Vector3(0, 1, 0), _abajo = new THREE.Vector3(0, -1, 0);
const _qGiro = new THREE.Quaternion(), _q = new THREE.Quaternion(), _polo = _v(), _pecho = _v(), _dir = _v(), _euler = new THREE.Euler(0, 0, 0, 'YXZ');
// La tabla va atravesada delante del pie izquierdo de la persona, que la pisa
const tablaQuieta = { pos: _v(), quat: new THREE.Quaternion(), avance: 0 };
const lados = [
  { lado: 1, letra: 'L', pierna: legL, brazo: armL, anclaCadera: hipAnchorL, anclaHombro: shAnchorL, pie: [0.16, 0.20, 0.24, SOBRE_TABLA] },
  { lado: -1, letra: 'R', pierna: legR, brazo: armR, anclaCadera: hipAnchorR, anclaHombro: shAnchorR, pie: [0.15, -0.10, 0.34, 0] }
].map(l => ({ ...l, cadera: _v(), rodilla: _v(), tobillo: _v(), quat: new THREE.Quaternion(), hombro: _v(), codo: _v(), muneca: _v() }));
// De medidas del personaje (x: su izquierda, z: hacia adelante) a posiciones del parque
const enLugar = v => { v.applyQuaternion(_qGiro); v.x += LUGAR.x; v.z += LUGAR.z; return v; };

function dibujar() {
  ubicarParque('descanso');
  const mira = BANCA.mira + giro.valor, vida = QUIETO.matches ? 0 : 1, aire = Math.sin(reloj * 1.5) * vida, vaiven = Math.sin(reloj * 0.6) * vida;
  _qGiro.setFromAxisAngle(_arriba, mira);
  const c = canto.valor, sube = Math.sin(c * Math.PI) * 0.06;
  enLugar(tablaQuieta.pos.set(0.10 - 0.08 * c, SOBRE_PISO + (ANCHO / 2 - SOBRE_PISO) * c + sube, 0.26 + 0.14 * c));
  tablaQuieta.quat.setFromEuler(_euler.set(0, mira + Math.PI / 2 - 0.16 * (1 - c), -c * Math.PI / 2));
  ponerTabla(tablaQuieta);
  alumbrarMadera(1 + (2 / (keyLight.intensity * renderer.toneMappingExposure) - 1) * c); // de canto recibe toda la luz: así el color se parece al del botón, con cualquier ambiente

  // El peso va sobre la pierna del piso; el pecho compensa y la cabeza queda derecha
  const { pierna, brazo } = talla;
  pelvisGroup.scale.setScalar(talla.tronco);
  enLugar(pelvisGroup.position.set(-0.035 + vaiven * 0.005, alturaCadera(CADERA, SUELA), 0));
  pelvisGroup.rotation.set(0.05, mira, -0.035);
  waistPivot.rotation.set(-0.02, 0, 0.03);
  chestPivot.rotation.set(-0.02 - aire * 0.012, 0, 0.02);
  headPivot.rotation.set(-0.01 + aire * 0.01, 0, -0.012 + vaiven * 0.008);
  pelvisGroup.updateMatrixWorld(true);
  conVistaPrevia(updateOutfit);

  _pecho.set(1, 0, 0).transformDirection(chestPivot.matrixWorld);
  lados.forEach(l => {
    const { lado, pie: [px, pz, abre, alto] } = l, atras = alto ? c : 0; // con la tabla de canto, los dos pies van al piso
    l.anclaCadera.getWorldPosition(l.cadera);
    enLugar(l.tobillo.set(lado * px, SUELA + alto * (1 - atras) + sube * (alto ? 1 : 0), pz - 0.21 * atras));
    _polo.lerpVectors(l.cadera, l.tobillo, 0.5).add(_dir.set(lado * 0.12, 0, 0.6).applyQuaternion(_qGiro));
    solveTwoBoneIK(l.cadera, l.tobillo, _polo, THIGH_LEN * pierna, SHIN_LEN * pierna, l.rodilla);
    l.quat.setFromEuler(_euler.set(0, mira + lado * abre, 0));
    updateLeg(l.pierna, l.cadera, l.rodilla, l.tobillo);
    ponerZapato(l.letra, l.tobillo, l.quat, l.rodilla);

    l.anclaHombro.getWorldPosition(l.hombro);
    _dir.set(lado * 0.135, -0.515 + aire * 0.004, 0.075).multiplyScalar(brazo).applyQuaternion(_qGiro);
    l.muneca.copy(l.hombro).add(_dir);
    apartarDelTorso(l.muneca, cuerpoActivo.spec);
    _polo.copy(l.hombro).add(_dir.set(lado * 0.42, -0.3, -0.5).applyQuaternion(_qGiro));
    solveTwoBoneIK(l.hombro, l.muneca, _polo, UARM_LEN * brazo, FARM_LEN * brazo, l.codo);
    updateArm(l.brazo, l.hombro, l.codo, l.muneca, _pecho);
    // La mano sigue el antebrazo, con el pulgar hacia adelante
    _dir.subVectors(l.muneca, l.codo).applyQuaternion(_q.copy(_qGiro).invert());
    _dir.y -= 0.25;
    l.brazo.hand.quaternion.copy(_qGiro).multiply(_q.setFromUnitVectors(_abajo, _dir.normalize()));
  });

  roce.activo = haloLeft.visible = haloRight.visible = grindTrailMesh.visible = false;
  contactLight.intensity = 0;
  // La luz principal entra de frente y de lado: la cara nunca queda en sombra
  const luz = (l, x, y, z) => enLuz(l.position.set(x, y, z));
  luz(keyLight, 2.6, 5.4, 5.2);
  keyLight.target.position.set(LUGAR.x, 0.9, LUGAR.z);
  keyLight.target.updateMatrixWorld();
  luz(neonMagentaLight, -3.4, 2.6, -1.0);
  luz(fillLight, 3.4, 2.4, 0.4);
  sceneFocus.set(LUGAR.x, 1, LUGAR.z);
}
const _qFrente = new THREE.Quaternion().setFromAxisAngle(_arriba, BANCA.mira);
const enLuz = v => { v.applyQuaternion(_qFrente); v.x += LUGAR.x; v.z += LUGAR.z; };

function paso(ahora) {
  cuadro = requestAnimationFrame(paso);
  if (document.hidden) { ultimo = ahora; return; }
  const dt = Math.min(0.05, (ahora - ultimo) / 1000), gira = Math.abs(giro.meta - giro.valor) > 0.002 || Math.abs(canto.meta - canto.valor) > 0.002;
  if (dt < (gira ? 0.012 : 0.03)) return; // quieto alcanza con 30 cuadros
  ultimo = ahora;
  reloj += dt;
  giro.valor += (giro.meta - giro.valor) * (1 - Math.pow(0.80, dt * 60));
  canto.valor += (canto.meta - canto.valor) * (QUIETO.matches ? 1 : 1 - Math.pow(0.86, dt * 60));
  dibujar();
}

// Lleva la cámara a la parte que se está cambiando, centrada en lo que la hoja deja libre
export function encuadrarVestidor(suave) {
  if (!antes) return;
  const w = window.innerWidth, h = window.innerHeight, caja = elSidePanel.getBoundingClientRect(), abajo = caja.width > w * 0.8;
  const dock = document.getElementById('dock-barra').getBoundingClientRect(), pisa = dock.height ? h - dock.top : 0;
  const altoLibre = Math.max(120, h - (abajo ? elSidePanel.offsetHeight : pisa)), anchoLibre = Math.max(160, abajo ? w : w - elSidePanel.offsetWidth);
  const [desde, y0, alto0, ancho0, phi, gira] = TOMAS[toma], crece = desde === CABEZA ? talla.cabeza : toma === 'ropa' ? altoDeTalla() : 1;
  const cerca = h / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  const radius = Math.max(alto0 * crece / (altoLibre * 0.94), ancho0 * crece / (anchoLibre * 0.94)) * cerca;
  Object.assign(encuadre, { lejos: 1, cabe: 0, escala: 1, sube: Math.round((h - altoLibre) / 2), corre: abajo ? 0 : Math.round((w - anchoLibre) / 2) });
  const meta = { theta: BANCA.mira, phi, radius, yOffset: (desde === CABEZA ? headPivot.getWorldPosition(_dir).y : 0) + y0 * crece - 1 };
  if (suave) { giro.meta = Math.round(giro.meta / (Math.PI * 2)) * Math.PI * 2 + gira; llevarCamara(meta); }
  else { encuadrar(meta); asentarEncuadre(); }
}

export function abrirVestidor() {
  pararSorpresa();
  antes = { camara: copiarCamara(), estado: { progress: state.progress, playing: state.playing } };
  Object.assign(state, { camFixed: false, camPreset: 'vestidor', playing: false });
  apagarVida(); // si no, el bucle seguiría dibujando el truco mientras la calma
  toma = 'cuerpo';
  giro.valor = giro.meta = TOMAS.cuerpo[5];
  canto.valor = canto.meta = 0;
  deporte.dibujar = () => { ultimo = performance.now(); dibujar(); }; // y `paso` no repite ese cuadro
  gesto.girar = dx => { giro.meta += dx * 0.011; };
  document.body.classList.add('vestidor');
  mostrarVestidor(true);
  dibujar();
  ultimo = performance.now();
  cuadro = requestAnimationFrame(paso);
}
export function cerrarVestidor() {
  if (!antes) return;
  cancelAnimationFrame(cuadro);
  gesto.girar = null;
  deporte.dibujar = dibujarTruco;
  document.body.classList.remove('vestidor');
  const { camara, estado } = antes;
  antes = null;
  Object.assign(state, estado);
  alumbrarMadera(1);
  mostrarVestidor(false); // deja puesto el personaje de verdad y dibuja el truco
  dibujarTruco(state.progress);
  volverCamara(camara);
  asentarEncuadre();
  pintarReproduccion();
}
vestidor.enfocar = parte => {
  canto.meta = parte && SE_VE_ABAJO.includes(parteElegida()) ? 1 : 0;
  toma = canto.meta ? 'deCanto' : parte || 'cuerpo';
  encuadrarVestidor(true);
};
