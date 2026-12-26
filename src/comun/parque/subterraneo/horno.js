// "Hornea" la luz de los faroles, las vitrinas y el agua en los vértices de la ciudad, y une todo por material
import * as THREE from 'three';

const faroles = [];
export const alumbrar = (x, y, z, color, fuerza = 1, radio = 9) => faroles.push([x, y, z, ...color, fuerza, radio]);
export const LUZ = { ambar: [1.0, 0.36, 0.085], dorada: [1.0, 0.50, 0.17], verde: [0.16, 1.0, 0.20] };
export const apagarHorno = () => { faroles.length = 0; };

const _p = new THREE.Vector3(), _n = new THREE.Vector3(), _mn = new THREE.Matrix3(), _m = new THREE.Matrix4(), _e = new THREE.Sphere();
export function hornear(grupo, ambiente) {
  grupo.updateMatrixWorld(true);
  const inversa = new THREE.Matrix4().copy(grupo.matrixWorld).invert(), montones = new Map(), quitar = [];

  grupo.traverse(o => {
    if (!o.isMesh || !o.material.userData.horno) return;
    const mat = o.material, metros = mat.userData.metros;
    _p.setFromMatrixPosition(_m.multiplyMatrices(inversa, o.matrixWorld));
    const clave = `${mat.uuid}|${Math.floor((_p.z + 60) / 41)}`; // por tramos de calle, para no dibujar lo que queda a la espalda
    if (!montones.has(clave)) montones.set(clave, { mat, pos: [], uv: [], col: [], idx: [] });
    const { pos, uv, col, idx } = montones.get(clave), base = pos.length / 3, { position: P, normal: N, uv: U } = o.geometry.attributes, tinte = o.userData.tinte || 1;
    _mn.getNormalMatrix(_m);
    // Solo cuentan los faroles que alcanzan a esta pieza
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    _e.copy(o.geometry.boundingSphere).applyMatrix4(_m);
    const cerca = faroles.filter(f => Math.hypot(f[0] - _e.center.x, f[1] - _e.center.y, f[2] - _e.center.z) < f[7] + _e.radius);
    for (let i = 0; i < P.count; i++) {
      _p.fromBufferAttribute(P, i).applyMatrix4(_m); _n.fromBufferAttribute(N, i).applyMatrix3(_mn).normalize();
      pos.push(_p.x, _p.y, _p.z);
      if (metros) { const ax = Math.abs(_n.x), ay = Math.abs(_n.y), az = Math.abs(_n.z); if (ay > ax && ay > az) uv.push(_p.x / metros, _p.z / metros); else if (ax > az) uv.push(_p.z / metros, _p.y / metros); else uv.push(_p.x / metros, _p.y / metros); } else uv.push(U.getX(i), U.getY(i));
      let [r, g, b] = ambiente(_p, _n);
      for (let j = 0; j < cerca.length; j++) {
        const f = cerca[j], cr = f[3], cg = f[4], cb = f[5], fuerza = f[6], radio = f[7], dx = f[0] - _p.x, dy = f[1] - _p.y, dz = f[2] - _p.z, d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > radio * radio) continue;
        const d = Math.sqrt(d2) + 1e-4, cae = 1 - d / radio, de = 0.30 + 0.70 * Math.max(0, (dx * _n.x + dy * _n.y + dz * _n.z) / d), k = fuerza * cae * cae * de * (1 + 1.4 / (0.5 + d2));
        r += cr * k; g += cg * k; b += cb * k;
      }
      col.push(r * tinte, g * tinte, b * tinte);
    }
    if (o.geometry.index) { const I = o.geometry.index.array; for (let i = 0; i < I.length; i++) idx.push(base + I[i]); } else for (let i = 0; i < P.count; i++) idx.push(base + i);
    quitar.push(o);
  });
  quitar.forEach(o => { o.removeFromParent(); o.geometry.dispose(); });
  montones.forEach(({ mat, pos, uv, col, idx }) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    grupo.add(new THREE.Mesh(g, mat));
  });
}
