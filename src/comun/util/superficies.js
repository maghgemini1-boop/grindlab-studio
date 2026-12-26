// Mallas a medida: superficies, tubos y elipsoides
import * as THREE from 'three';

// En la unión de una superficie cerrada, las dos columnas deben tener la misma normal
export function closeSeam(geo, cols, nv) {
  const n = geo.attributes.normal, a = n.array;
  for (let j = 0; j <= nv; j++) {
    const p = j * cols * 3, q = p + (cols - 1) * 3;
    const x = a[p] + a[q], y = a[p + 1] + a[q + 1], z = a[p + 2] + a[q + 2], l = Math.hypot(x, y, z) || 1;
    a[p] = a[q] = x / l; a[p + 1] = a[q + 1] = y / l; a[p + 2] = a[q + 2] = z / l;
  }
  n.needsUpdate = true;
}
/* Normales por vértice: el mismo cálculo de computeVertexNormals de Three.js, pero directo sobre los arreglos.
   Corre en cada cuadro para brazos, piernas y ropa, y así cuesta varias veces menos. */
function normalesDirectas(geo) {
  const pos = geo.attributes.position.array, idx = geo.index.array;
  if (!geo.attributes.normal) geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(pos.length), 3));
  const n = geo.attributes.normal.array;
  n.fill(0);
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
    const bx = pos[b], by = pos[b + 1], bz = pos[b + 2];
    const ux = pos[c] - bx, uy = pos[c + 1] - by, uz = pos[c + 2] - bz;
    const vx = pos[a] - bx, vy = pos[a + 1] - by, vz = pos[a + 2] - bz;
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    n[a] += x; n[a + 1] += y; n[a + 2] += z;
    n[b] += x; n[b + 1] += y; n[b + 2] += z;
    n[c] += x; n[c + 1] += y; n[c + 2] += z;
  }
  for (let i = 0; i < n.length; i += 3) {
    const x = n[i], y = n[i + 1], z = n[i + 2], k = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    n[i] = x * k; n[i + 1] = y * k; n[i + 2] = z * k;
  }
  geo.attributes.normal.needsUpdate = true;
}
export function refreshNormals(mesh) {
  if (mesh.geometry.index) normalesDirectas(mesh.geometry);
  else mesh.geometry.computeVertexNormals();
  if (mesh.userData.seam) closeSeam(mesh.geometry, ...mesh.userData.seam);
}

// Malla paramétrica con UVs integrados: fn(u, v) -> Vector3. Si closeU es true, la vuelta no deja costura.
export function createSurface(nu, nv, mat, fn, closeU = false) {
  const cols = nu + 1; // si cierra, la última columna repite la primera con u = 1
  const vertCount = cols * (nv + 1);
  const pos = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const idx = [];
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i < cols; i++) {
      const o = (j * cols + i) * 2;
      uvs[o] = i / nu;
      uvs[o + 1] = j / nv;
    }
  }
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const a = j * cols + i, b = a + 1;
      idx.push(a, b, a + cols, b, b + cols, a + cols);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  mesh.userData.index = idx;
  mesh.userData.seam = closeU ? [cols, nv] : null;
  mesh.userData.update = (f) => {
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i < cols; i++) {
        const p = f(i / nu, j / nv);
        const o = (j * cols + i) * 3;
        pos[o] = p.x; pos[o + 1] = p.y; pos[o + 2] = p.z;
      }
    }
    geo.attributes.position.needsUpdate = true;
    refreshNormals(mesh);
  };
  if (fn) mesh.userData.update(fn);
  return mesh;
}

export function mergeSurfaces(meshes, mat) {
  const pos = [], uvs = [], nor = [], idx = [];
  meshes.forEach(m => {
    const base = pos.length / 3;
    m.userData.index.forEach(i => idx.push(base + i));
    pos.push(...m.geometry.attributes.position.array);
    nor.push(...m.geometry.attributes.normal.array);
    if (m.geometry.attributes.uv) uvs.push(...m.geometry.attributes.uv.array);
    m.geometry.dispose();
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  if (uvs.length > 0) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
  geo.setIndex(idx);
  const merged = new THREE.Mesh(geo, mat);
  merged.castShadow = true;
  merged.frustumCulled = false;
  return merged;
}

export function ellipsoid(mat, rx, ry, rz, x, y, z, seg = 12) {
  const m = createSurface(seg, seg, mat, (u, v) => {
    const t = u * Math.PI * 2, f = (1 - v) * Math.PI;
    return new THREE.Vector3(rx * Math.sin(f) * Math.sin(t), ry * Math.cos(f), rz * Math.sin(f) * Math.cos(t));
  }, true);
  m.position.set(x, y, z);
  return m;
}

export function clearDynamicGroup(group) {
  while (group.children.length > 0) {
    const child = group.children[group.children.length - 1];
    group.remove(child);
    child.traverse(o => {
      if (o.isMesh && o.geometry) o.geometry.dispose();
    });
  }
}

// Tubo con radio variable a lo largo de una curva. Reutiliza sus vectores en cada cuadro.
const RINGS = 40;
export function makeTube() {
  const cache = Array.from({ length: RINGS + 1 }, () => ({ c: new THREE.Vector3(), n: new THREE.Vector3(), b: new THREE.Vector3() }));
  const normal = new THREE.Vector3(), tan = new THREE.Vector3(), ta = new THREE.Vector3(), tb = new THREE.Vector3(), out = new THREE.Vector3();
  return {
    set(curve, refDir) {
      normal.copy(refDir);
      for (let j = 0; j <= RINGS; j++) {
        const v = j / RINGS, k = cache[j];
        k.c.copy(curve(v, k.c));
        tan.subVectors(curve(Math.min(1, v + 0.01), ta), curve(Math.max(0, v - 0.01), tb)).normalize();
        normal.addScaledVector(tan, -normal.dot(tan));
        if (normal.lengthSq() < 1e-5) {
          if (Math.abs(tan.z) < 0.85) normal.set(0, 0, 1);
          else normal.set(1, 0, 0);
          normal.addScaledVector(tan, -normal.dot(tan));
        }
        normal.normalize();
        k.n.copy(normal);
        k.b.crossVectors(tan, normal).normalize();
      }
    },
    point(u, v, r) {
      const f = THREE.MathUtils.clamp(v, 0, 1) * RINGS, i = Math.min(RINGS - 1, Math.floor(f + 1e-6)), q = Math.max(0, f - i);
      const k = cache[i], n = cache[i + 1];
      const a = u * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r;
      // Interpola entre anillos: así puños y rodilleras quedan justo donde corresponde
      if (q > 1e-4) return out.copy(k.c).lerp(n.c, q).addScaledVector(k.n, x * (1 - q)).addScaledVector(n.n, x * q).addScaledVector(k.b, y * (1 - q)).addScaledVector(n.b, y * q);
      return out.copy(k.c).addScaledVector(k.n, Math.cos(a) * r).addScaledVector(k.b, Math.sin(a) * r);
    }
  };
}
export function tubeFn(curve, radiusAt, refDir) {
  const tube = makeTube();
  tube.set(curve, refDir);
  return (u, v) => tube.point(u, v, radiusAt(v, u * Math.PI * 2));
}
export function bezier(points) {
  const pts = points.map(() => new THREE.Vector3()); // se reutilizan: al rearmar el personaje se llama miles de veces
  return (t, out = new THREE.Vector3()) => {
    points.forEach((p, i) => pts[i].copy(p));
    for (let n = points.length - 1; n > 0; n--) for (let i = 0; i < n; i++) pts[i].lerp(pts[i + 1], t);
    return out.copy(pts[0]);
  };
}
