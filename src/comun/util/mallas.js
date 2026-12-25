// Unir mallas para dibujar menos piezas
import * as THREE from 'three';

/* Unión de mallas: menos piezas sueltas = menos llamadas de dibujo.
   Solo se unen mallas opacas simples que comparten material y que no se mueven entre sí. */
export function isMergeable(o) {
  return o.isMesh && !o.isInstancedMesh && !o.children.length && o.visible
    && !Array.isArray(o.material) && !o.material.transparent && o.renderOrder === 0
    && Object.keys(o.geometry.attributes).sort().join() === 'normal,position,uv';
}
// Reemplaza las mallas por una sola dentro de host. matrixOf da la posición de cada una respecto de host.
export function mergeMeshesInto(host, meshes, matrixOf) {
  if (meshes.length < 2) return;
  const data = { position: [], normal: [], uv: [] };
  meshes.forEach(mesh => {
    const matrix = matrixOf(mesh);
    const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    geo.applyMatrix4(matrix);
    const mirrored = matrix.determinant() < 0;
    const count = geo.attributes.position.count;
    for (let i = 0; i < count; i++) {
      // Una escala espejada invierte las caras: se corrige el orden de los vértices.
      const v = mirrored && i % 3 ? i + (i % 3 === 1 ? 1 : -1) : i;
      for (const name in data) {
        const a = geo.attributes[name];
        for (let c = 0; c < a.itemSize; c++) data[name].push(a.array[v * a.itemSize + c]);
      }
    }
    geo.dispose();
  });
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(data.position, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(data.normal, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(data.uv, 2));
  const result = new THREE.Mesh(merged, meshes[0].material);
  result.castShadow = meshes[0].castShadow;
  result.receiveShadow = meshes[0].receiveShadow;
  meshes.forEach(mesh => { mesh.removeFromParent(); mesh.geometry.dispose(); });
  host.add(result);
}
export function addToBucket(buckets, key, item) {
  if (!buckets.has(key)) buckets.set(key, []);
  buckets.get(key).push(item);
}

// Une los hijos directos de un grupo (mano, bota, cabeza...). keep = piezas que deben quedar sueltas.
export function mergeDirectMeshes(host, keep = []) {
  const buckets = new Map();
  host.children.forEach(o => {
    if (isMergeable(o) && !keep.includes(o)) addToBucket(buckets, [o.material.uuid, o.castShadow, o.receiveShadow].join('|'), o);
  });
  buckets.forEach(meshes => mergeMeshesInto(host, meshes, mesh => { mesh.updateMatrix(); return mesh.matrix; }));
}
