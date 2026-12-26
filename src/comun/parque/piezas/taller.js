// Herramientas para armar un parque: poner piezas, y al final unirlas en pocas mallas
import * as THREE from 'three';
import { addToBucket, isMergeable, mergeMeshesInto } from '../../util/mallas.js';

// Azar propio y fijo: cada parque sale igual en cada visita. Al empezar a armarlo, fija su semilla.
let semilla = 90417;
export const sembrar = n => { semilla = n; };
export const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
export const entre = (a, b) => a + (b - a) * azar();

export function ponerEn(grupo) {
  const poner = (geo, mat, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, sombra = false, recibe = true } = {}) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = sombra;
    m.receiveShadow = recibe;
    grupo.add(m);
    return m;
  };
  poner.caja = (w, h, d, mat, x, y, z, op) => poner(new THREE.BoxGeometry(w, h, d), mat, x, y, z, op);
  // Barra entre dos puntos
  poner.barra = (a, b, r, mat, op, lados = poner.lados || 16) => {
    const de = new THREE.Vector3(...a), hasta = new THREE.Vector3(...b), dir = hasta.clone().sub(de);
    const m = poner(new THREE.CylinderGeometry(r, r, dir.length(), lados, 1, lados < 6), mat, ...de.add(hasta).multiplyScalar(0.5).toArray(), op);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return m;
  };
  return poner;
}
// Un rincón del parque con su propio centro y orientación
export function rincon(padre, x, z, mira = 0, y = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = mira;
  padre.add(g);
  return g;
}

/* Une todo por material. Los materiales con userData.metros reciben la textura a escala real:
   esa cantidad de metros por repetición, siguiendo la cara de cada pieza. */
export function unir(grupo) {
  grupo.updateMatrixWorld(true);
  const montones = new Map(), inversa = new THREE.Matrix4().copy(grupo.matrixWorld).invert();
  grupo.traverse(o => {
    if (!o.isMesh || o.userData.suelta) return;
    if (isMergeable(o) || o.material.userData.unir) addToBucket(montones, [o.material.uuid, o.castShadow, o.receiveShadow, o.renderOrder].join('|'), o);
  });
  montones.forEach(piezas => {
    const { material, renderOrder } = piezas[0];
    mergeMeshesInto(grupo, piezas, m => new THREE.Matrix4().multiplyMatrices(inversa, m.matrixWorld));
    const m = piezas.length > 1 ? grupo.children[grupo.children.length - 1] : piezas[0];
    m.renderOrder = renderOrder;
    if (material.userData.metros && piezas.length > 1) escalaReal(m.geometry, material.userData.metros);
  });
}
function escalaReal(geo, metros) {
  const { position: p, normal: n, uv } = geo.attributes;
  for (let i = 0; i < p.count; i += 3) { // cada triángulo usa el plano al que más mira
    const nx = Math.abs(n.getX(i) + n.getX(i + 1) + n.getX(i + 2)), ny = Math.abs(n.getY(i) + n.getY(i + 1) + n.getY(i + 2)), nz = Math.abs(n.getZ(i) + n.getZ(i + 1) + n.getZ(i + 2));
    for (let k = i; k < i + 3; k++) {
      if (ny >= nx && ny >= nz) uv.setXY(k, p.getX(k) / metros, p.getZ(k) / metros);
      else if (nx > nz) uv.setXY(k, p.getZ(k) / metros, p.getY(k) / metros);
      else uv.setXY(k, p.getX(k) / metros, p.getY(k) / metros);
    }
  }
}
