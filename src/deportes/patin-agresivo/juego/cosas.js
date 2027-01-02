// Lo que se busca en las misiones, dibujado: pedazos de plano, el disco, las barandas marcadas y el punto de entrega. Flotan y giran, con un haz que se ve de lejos
import * as THREE from 'three';
import { scene } from '../../../comun/parque/escena.js';

const AMARILLO = 0xffe14a, CIAN = 0x00e5ff, LIMA = 0x7dffb0;
let hazMat = null, grupo = null, puestas = [];
function textura(pintar) { const c = document.createElement('canvas'); c.width = c.height = 128; pintar(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
// Un pedazo del plano: papel amarillento, la mandíbula dibujada a mano y el brillo del plástico
const papel = () => textura(x => {
  x.fillStyle = '#f3e6b8'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#27406e'; x.lineWidth = 4;
  x.beginPath(); x.arc(64, 62, 34, 0.5, 5.2); x.stroke(); x.lineWidth = 3;
  for (let i = 0; i < 6; i++) { const a = 0.7 + i * 0.75; x.beginPath(); x.moveTo(64 + Math.cos(a) * 34, 62 + Math.sin(a) * 34); x.lineTo(64 + Math.cos(a + 0.18) * 20, 62 + Math.sin(a + 0.18) * 20); x.stroke(); }
  x.beginPath(); x.moveTo(12, 112); x.lineTo(70, 112); x.moveTo(12, 14); x.lineTo(44, 14); x.stroke(); x.strokeStyle = '#d33a5a'; x.beginPath(); x.moveTo(90, 18); x.lineTo(112, 40); x.stroke();
  x.fillStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.moveTo(0, 80); x.lineTo(90, 0); x.lineTo(112, 0); x.lineTo(0, 104); x.fill();
});
function haz(color, alto = 9) {
  hazMat ??= textura(x => { const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0.75)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, alto, 14, 1, true), new THREE.MeshBasicMaterial({ map: hazMat, color, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.position.y = alto / 2;
  return m;
}
const HACER = {
  plano() { const g = new THREE.Group(), hoja = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshBasicMaterial({ map: papel(), side: THREE.DoubleSide, fog: false })); g.add(hoja); return [g, AMARILLO]; },
  disco() { const g = new THREE.Group(), d = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, 0.1), new THREE.MeshBasicMaterial({ color: 0x14202e, fog: false })), borde = new THREE.LineSegments(new THREE.EdgesGeometry(d.geometry), new THREE.LineBasicMaterial({ color: CIAN, fog: false })), luz = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.12), new THREE.MeshBasicMaterial({ color: LIMA, fog: false })); luz.position.set(0.12, -0.1, 0); g.add(d, borde, luz); return [g, CIAN]; },
  cable() { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 8, 28), new THREE.MeshBasicMaterial({ color: CIAN, fog: false }))); return [g, CIAN]; },
  entrega() { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.36), new THREE.MeshBasicMaterial({ color: LIMA, wireframe: true, fog: false }))); return [g, LIMA]; }
};
// cosas: las de la misión, o [] para quitarlas
export function ponerCosas(cosas, base) {
  if (grupo) { scene.remove(grupo); grupo.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); }
  puestas = []; grupo = null;
  if (!cosas.length) return;
  grupo = new THREE.Group(); scene.add(grupo);
  for (const c of cosas) {
    const [pieza, color] = HACER[c.tipo](), todo = new THREE.Group(), piso = base(c.x, c.z), luz = haz(color);
    pieza.position.y = c.y - piso; todo.add(pieza, luz); todo.position.set(c.x, piso, c.z);
    grupo.add(todo); puestas.push({ c, todo, pieza, alto: c.y - piso });
  }
}
// buscadas: las que tocan ahora; las otras se esconden
export function moverCosas(seg, buscadas) {
  puestas.forEach(({ c, todo, pieza, alto }, i) => { todo.visible = buscadas.includes(c); pieza.rotation.y = seg * 1.6 + i; pieza.position.y = alto + Math.sin(seg * 2.2 + i) * 0.08; });
}
