/* El vestidor de un deporte de patines: el personaje de pie y quieto sobre sus patines, y la cámara va a la parte que se está cambiando.
   Al cerrar vuelven el truco y la cámara de antes. Qué se puede cambiar está en comun/interfaz/panel-avatar.js. */
import * as THREE from 'three';
import { cuerpoActivo } from '../../avatar/cuerpos.js';
import { alturaCadera, altoDeTalla, chestPivot, FARM_LEN, headPivot, hipAnchorL, hipAnchorR, pelvisGroup, shAnchorL, shAnchorR, SHIN_LEN, talla, THIGH_LEN, UARM_LEN, waistPivot } from '../../avatar/esqueleto.js';
import { armL, armR, legL, legR, updateArm, updateLeg } from '../../avatar/extremidades.js';
import { solveTwoBoneIK } from '../../avatar/rodillas.js';
import { apartarDelTorso, updateOutfit } from '../../avatar/torso.js';
import { apagarVida } from '../../avatar/vida.js';
import { deporte } from '../../base/deporte.js';
import { asentarEncuadre, copiarCamara, encuadrar, encuadre, llevarCamara, sceneFocus, volverCamara } from '../../camara/camara.js';
import { gesto } from '../../camara/gestos.js';
import { grindTrailMesh, haloLeft, haloRight } from '../../efectos/contacto.js';
import { state } from '../../estado/estado.js';
import { conVistaPrevia, mostrarVestidor, vestidor } from '../../interfaz/panel-avatar.js';
import { BANCA } from '../../parque/banca.js';
import { camera, contactLight, fillLight, keyLight, neonMagentaLight } from '../../parque/escena.js';
import { ubicarParque } from '../../parque/parques.js';
import { modelo } from '../modelo.js';
import { dibujar as dibujarTruco, roce } from './dibujar.js';
import { pintarReproduccion } from './paneles.js';

const LUGAR = { x: BANCA.x + Math.sin(BANCA.mira) * 1.5, z: BANCA.z + Math.cos(BANCA.mira) * 1.5 }, CABEZA = 'cabeza';
// [desde dónde se mide la altura, altura, metros que caben de alto y de ancho, inclinación de la cámara, giro del personaje]
const TOMAS = {
  cara: [CABEZA, 0.09, 0.47, 0.46, 1.53, 0.16], pelo: [CABEZA, 0.10, 0.66, 0.60, 1.50, 0.36], cyber: [CABEZA, 0.06, 0.54, 0.50, 1.53, -0.30],
  ropa: ['piso', 1.10, 1.98, 0.95, 1.50, 0.22], cuerpo: ['piso', 1.08, 2.46, 1.06, 1.52, 0.12], patines: ['piso', 0.20, 0.66, 0.80, 1.22, 0.62]
};
const QUIETO = window.matchMedia('(prefers-reduced-motion: reduce)'), _v = () => new THREE.Vector3(), _arriba = new THREE.Vector3(0, 1, 0), _abajo = new THREE.Vector3(0, -1, 0);
let antes = null, toma = 'cuerpo', reloj = 0, ultimo = 0, cuadro = 0;
const giro = { valor: 0, meta: 0 }, _qGiro = new THREE.Quaternion(), _q = new THREE.Quaternion(), _polo = _v(), _pecho = _v(), _dir = _v(), _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const lados = [
  { lado: 1, letra: 'L', pierna: legL, brazo: armL, anclaCadera: hipAnchorL, anclaHombro: shAnchorL, pie: [0.125, 0.07, 0.16] },
  { lado: -1, letra: 'R', pierna: legR, brazo: armR, anclaCadera: hipAnchorR, anclaHombro: shAnchorR, pie: [0.125, -0.06, 0.30] }
].map(l => ({ ...l, cadera: _v(), rodilla: _v(), tobillo: _v(), quat: new THREE.Quaternion(), hombro: _v(), codo: _v(), muneca: _v() }));
const enLugar = v => { v.applyQuaternion(_qGiro); v.x += LUGAR.x; v.z += LUGAR.z; return v; };
const _qFrente = new THREE.Quaternion().setFromAxisAngle(_arriba, BANCA.mira), luz = (l, x, y, z) => { l.position.set(x, y, z).applyQuaternion(_qFrente); l.position.x += LUGAR.x; l.position.z += LUGAR.z; };

function dibujar() {
  ubicarParque('descanso');
  const mira = BANCA.mira + giro.valor, vida = QUIETO.matches ? 0 : 1, aire = Math.sin(reloj * 1.5) * vida, vaiven = Math.sin(reloj * 0.6) * vida, { pierna, brazo } = talla;
  _qGiro.setFromAxisAngle(_arriba, mira);
  pelvisGroup.scale.setScalar(talla.tronco);
  enLugar(pelvisGroup.position.set(-0.02 + vaiven * 0.005, alturaCadera(modelo.suelo + 0.850, modelo.suelo), 0));
  pelvisGroup.rotation.set(0.05, mira, -0.02);
  waistPivot.rotation.set(-0.02, 0, 0.02);
  chestPivot.rotation.set(-0.02 - aire * 0.012, 0, 0.01);
  headPivot.rotation.set(-0.01 + aire * 0.01, 0, -0.012 + vaiven * 0.008);
  pelvisGroup.updateMatrixWorld(true);
  conVistaPrevia(updateOutfit);
  _pecho.set(1, 0, 0).transformDirection(chestPivot.matrixWorld);
  lados.forEach(l => {
    const { lado, pie: [px, pz, abre] } = l;
    l.anclaCadera.getWorldPosition(l.cadera);
    enLugar(l.tobillo.set(lado * px, modelo.suelo, pz));
    _polo.lerpVectors(l.cadera, l.tobillo, 0.5).add(_dir.set(lado * 0.12, 0, 0.6).applyQuaternion(_qGiro));
    solveTwoBoneIK(l.cadera, l.tobillo, _polo, THIGH_LEN * pierna, SHIN_LEN * pierna, l.rodilla);
    l.quat.setFromEuler(_euler.set(0, mira + lado * abre, 0));
    updateLeg(l.pierna, l.cadera, l.rodilla, l.tobillo);
    modelo.poner(l.letra, l.tobillo, l.quat, l.rodilla, 0);
    l.anclaHombro.getWorldPosition(l.hombro);
    l.muneca.copy(l.hombro).add(_dir.set(lado * 0.135, -0.515 + aire * 0.004, 0.075).multiplyScalar(brazo).applyQuaternion(_qGiro));
    apartarDelTorso(l.muneca, cuerpoActivo.spec);
    _polo.copy(l.hombro).add(_dir.set(lado * 0.42, -0.3, -0.5).applyQuaternion(_qGiro));
    solveTwoBoneIK(l.hombro, l.muneca, _polo, UARM_LEN * brazo, FARM_LEN * brazo, l.codo);
    updateArm(l.brazo, l.hombro, l.codo, l.muneca, _pecho);
    _dir.subVectors(l.muneca, l.codo).applyQuaternion(_q.copy(_qGiro).invert());
    _dir.y -= 0.25;
    l.brazo.hand.quaternion.copy(_qGiro).multiply(_q.setFromUnitVectors(_abajo, _dir.normalize()));
  });
  roce.activo = haloLeft.visible = haloRight.visible = grindTrailMesh.visible = false;
  contactLight.intensity = 0;
  luz(keyLight, 2.6, 5.4, 5.2); // de frente y de lado: la cara nunca queda en sombra
  keyLight.target.position.set(LUGAR.x, 0.9, LUGAR.z);
  keyLight.target.updateMatrixWorld();
  luz(neonMagentaLight, -3.4, 2.6, -1.0);
  luz(fillLight, 3.4, 2.4, 0.4);
  sceneFocus.set(LUGAR.x, 1, LUGAR.z);
}
function paso(ahora) {
  cuadro = requestAnimationFrame(paso);
  if (document.hidden) { ultimo = ahora; return; }
  const dt = Math.min(0.05, (ahora - ultimo) / 1000);
  if (dt < (Math.abs(giro.meta - giro.valor) > 0.002 ? 0.012 : 0.03)) return; // quieto alcanza con 30 cuadros
  ultimo = ahora;
  reloj += dt;
  giro.valor += (giro.meta - giro.valor) * (1 - Math.pow(0.80, dt * 60));
  dibujar();
}
export function encuadrarVestidor(suave) {
  if (!antes) return;
  const hoja = document.getElementById('side-panel'), w = window.innerWidth, h = window.innerHeight, abajo = hoja.getBoundingClientRect().width > w * 0.8;
  const dock = document.getElementById('dock-barra').getBoundingClientRect(), pisa = dock.height ? h - dock.top : 0;
  const altoLibre = Math.max(120, h - (abajo ? hoja.offsetHeight : pisa)), anchoLibre = Math.max(160, abajo ? w : w - hoja.offsetWidth);
  const [desde, y0, alto0, ancho0, phi, gira] = TOMAS[toma], crece = desde === CABEZA ? talla.cabeza : toma === 'ropa' ? altoDeTalla() : 1;
  const radius = Math.max(alto0 * crece / (altoLibre * 0.94), ancho0 * crece / (anchoLibre * 0.94)) * h / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  Object.assign(encuadre, { lejos: 1, cabe: 0, escala: 1, sube: Math.round((h - altoLibre) / 2), corre: abajo ? 0 : Math.round((w - anchoLibre) / 2) });
  const meta = { theta: BANCA.mira, phi, radius, yOffset: (desde === CABEZA ? headPivot.getWorldPosition(_dir).y : 0) + y0 * crece - 1 };
  if (suave) { giro.meta = Math.round(giro.meta / (Math.PI * 2)) * Math.PI * 2 + gira; llevarCamara(meta); } else { encuadrar(meta); asentarEncuadre(); }
}
export function abrirVestidor() {
  antes = { camara: copiarCamara(), estado: { progress: state.progress, playing: state.playing } };
  Object.assign(state, { camFixed: false, camPreset: 'vestidor', playing: false });
  apagarVida();
  toma = 'cuerpo';
  giro.valor = giro.meta = TOMAS.cuerpo[5];
  deporte.dibujar = () => { ultimo = performance.now(); dibujar(); };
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
  mostrarVestidor(false);
  dibujarTruco(state.progress);
  volverCamara(camara);
  asentarEncuadre();
  pintarReproduccion();
}
vestidor.enfocar = parte => { toma = parte || 'cuerpo'; encuadrarVestidor(true); };
