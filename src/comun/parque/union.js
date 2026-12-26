// Une lo fijo del parque (corre una vez, al final del armado)
import * as THREE from 'three';
import { scene } from './escena.js';
import { arrowGroup } from './flechas.js';
import { addToBucket, isMergeable, mergeMeshesInto } from '../util/mallas.js';

// Une lo fijo del parque. Se agrupa por obstáculo para que la cámara y las sombras
// sigan pudiendo descartar lo que queda fuera de vista.
(function mergeStaticMeshes() {
  scene.updateMatrixWorld(true);
  const materialIds = new Map();
  // De cada textura basta su uuid: sin esto, toJSON convierte cada dibujo a PNG solo para comparar materiales
  const soloUuid = { textures: new Proxy({}, { get: (_, uuid) => ({ uuid }) }), images: {} };
  const materialKey = m => {
    // Materiales creados por separado pero idénticos cuentan como uno solo.
    if (!materialIds.has(m)) {
      const j = m.toJSON(soloUuid);
      delete j.uuid; delete j.metadata;
      materialIds.set(m, JSON.stringify(j));
    }
    return materialIds.get(m);
  };
  const jobs = scene.children.filter(top => top !== arrowGroup).map(top => {
    const buckets = new Map();
    top.traverse(o => {
      if (isMergeable(o)) addToBucket(buckets, [materialKey(o.material), o.castShadow, o.receiveShadow].join('|'), o);
    });
    return { top, buckets };
  });
  // Las mallas sueltas de la escena se unen entre sí; las de un grupo, dentro de su grupo.
  const loose = new Map();
  const all = [];
  jobs.forEach(({ top, buckets }) => buckets.forEach((meshes, key) => {
    if (top.isGroup) { all.push({ host: top, meshes }); return; }
    if (!loose.has(key)) { loose.set(key, []); all.push({ host: scene, meshes: loose.get(key) }); }
    loose.get(key).push(...meshes);
  }));
  all.forEach(({ host, meshes }) => {
    const toHost = new THREE.Matrix4().copy(host.matrixWorld).invert();
    mergeMeshesInto(host, meshes, mesh => new THREE.Matrix4().multiplyMatrices(toHost, mesh.matrixWorld));
  });
})();
