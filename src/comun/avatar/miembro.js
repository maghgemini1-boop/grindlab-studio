// Tubo de brazos y piernas: sigue los huesos, dobla en la articulación y nace de la superficie del torso
import * as THREE from 'three';
import { ease } from '../util/matematica.js';

const AROS = 44, LARGO = 1.06; // el tubo sigue un poco más allá del tobillo, para los ruedos largos
const _t1 = new THREE.Vector3(), _t2 = new THREE.Vector3(), _q = new THREE.Vector3(), _n = new THREE.Vector3(), _dir = new THREE.Vector3(), _fuera = new THREE.Vector3();
const _swing = new THREE.Quaternion(), _mundo = new THREE.Quaternion(), _escala = new THREE.Vector3(), _pos = new THREE.Vector3();

export function crearMiembro(redondeo) {
  const aros = Array.from({ length: AROS + 1 }, () => ({ c: new THREE.Vector3(), n: new THREE.Vector3(), b: new THREE.Vector3() }));
  const A = new THREE.Vector3(), J = new THREE.Vector3(), B = new THREE.Vector3(), inA = new THREE.Vector3(), outB = new THREE.Vector3(), out = new THREE.Vector3();
  const medio = redondeo * 0.5;
  // Dos tramos rectos con la articulación redondeada
  function curva(v, o) {
    if (v < 0.5 - medio) return o.copy(A).lerp(inA, v / (0.5 - medio));
    if (v > 0.5 + medio) return o.copy(outB).lerp(B, (v - 0.5 - medio) / (0.5 - medio));
    const t = (v - (0.5 - medio)) / redondeo;
    return o.copy(inA).lerp(J, t).lerp(_q.copy(J).lerp(outB, t), t);
  }
  const tubo = {
    doblez: 0, // cuánto está doblada la articulación (0 a 1)
    haciaFuera: 0, // ángulo del tubo que mira a la punta del codo o a la rótula
    /* padre: el grupo donde nace (pecho o cadera). reposo: dirección del miembro sin girar, y lateral: su ángulo 0.
       El giro sale de ahí, así el tubo no se tuerce aunque el miembro suba. frente = hace que la articulación
       mire a un ángulo fijo, repartiendo la torsión a lo largo del hueso. */
    poner(a, joint, b, padre, reposo, lateral, frente = null) {
      A.copy(a); J.copy(joint); B.copy(b);
      inA.copy(joint).lerp(a, redondeo); outB.copy(joint).lerp(b, redondeo);
      padre.matrixWorld.decompose(_pos, _mundo, _escala);
      _dir.subVectors(J, A).normalize().applyQuaternion(_swing.copy(_mundo).invert());
      _swing.setFromUnitVectors(reposo, _dir);
      _n.copy(lateral).applyQuaternion(_swing).applyQuaternion(_mundo);
      for (let j = 0; j <= AROS; j++) {
        const v = j / AROS * LARGO, k = aros[j];
        curva(v, k.c);
        _t1.subVectors(curva(v + 0.01, _t1), curva(Math.max(0, v - 0.01), _t2)).normalize();
        _n.addScaledVector(_t1, -_n.dot(_t1)).normalize();
        k.n.copy(_n);
        k.b.crossVectors(_t1, _n);
      }
      // Hacia dónde apunta la articulación
      _dir.subVectors(B, A).normalize();
      _fuera.subVectors(J, A); _fuera.addScaledVector(_dir, -_fuera.dot(_dir));
      const largo = J.distanceTo(A), m = _fuera.length() / largo, k = aros[Math.round(AROS * 0.5 / LARGO)];
      tubo.doblez = Math.min(1, m * 1.25);
      tubo.haciaFuera = Math.atan2(_fuera.dot(k.b), _fuera.dot(k.n));
      if (frente === null) return;
      const giro = Math.atan2(Math.sin(tubo.haciaFuera - frente), Math.cos(tubo.haciaFuera - frente));
      const total = THREE.MathUtils.clamp(giro, -1.3, 1.3) * ease(0.04, 0.22, m);
      for (let j = 0; j <= AROS; j++) {
        const { n, b: bb } = aros[j], g = total * ease(0.06, 0.44, j / AROS * LARGO), c = Math.cos(g), s = Math.sin(g);
        _t1.copy(n).multiplyScalar(c).addScaledVector(bb, s);
        bb.multiplyScalar(c).addScaledVector(n, -s);
        n.copy(_t1);
      }
      tubo.haciaFuera -= total;
    },
    punto(u, v, r, alarga = 0) {
      const f = THREE.MathUtils.clamp(v / LARGO, 0, 1) * AROS, i = Math.min(AROS - 1, Math.floor(f + 1e-6)), q = Math.max(0, f - i), p = 1 - q;
      const k = aros[i], n = aros[i + 1], a = u * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r + alarga;
      // Interpola entre aros: así puños y rodilleras quedan justo donde corresponde
      return out.set(
        (k.c.x + k.n.x * x + k.b.x * y) * p + (n.c.x + n.n.x * x + n.b.x * y) * q,
        (k.c.y + k.n.y * x + k.b.y * y) * p + (n.c.y + n.n.y * x + n.b.y * y) * q,
        (k.c.z + k.n.z * x + k.b.z * y) * p + (n.c.z + n.n.z * x + n.b.z * y) * q
      );
    }
  };
  return tubo;
}

/* RAÍZ: los primeros aros del miembro van de la curva del torso (sisa o ingle) al tubo, y parten con la misma
   normal que el torso. Así la tela es continua, sin anillo ni escalón, aunque el miembro suba. */
const _p1 = new THREE.Vector3(), _p2 = new THREE.Vector3(), _d1 = new THREE.Vector3(), _d2 = new THREE.Vector3(), _m3 = new THREE.Matrix3();
export function crearRaiz(nu, hundir = 0.002) {
  const lista = () => Array.from({ length: nu + 1 }, () => new THREE.Vector3());
  const p0 = lista(), n0 = lista(), p = lista(), n = lista();
  let hecha = -1;
  return {
    p, n,
    // borde: { punto, normal } de la prenda. giro lleva el ángulo del tubo a la vuelta de la curva
    preparar(version, borde, lado, giro, alturaPadre) {
      if (hecha === version) return;
      hecha = version;
      for (let i = 0; i <= nu; i++) {
        const a = giro(i / nu * Math.PI * 2);
        borde.punto(lado, a, p0[i]);
        borde.normal(lado, a, n0[i]);
        p0[i].addScaledVector(n0[i], -hundir);
        p0[i].y -= alturaPadre;
      }
    },
    ubicar(matriz) {
      _m3.setFromMatrix4(matriz);
      for (let i = 0; i <= nu; i++) { p[i].copy(p0[i]).applyMatrix4(matriz); n[i].copy(n0[i]).applyMatrix3(_m3).normalize(); }
    },
    // Mezcla el punto del tubo con el de la raíz. w: 0 = torso, 1 = tubo
    unir(i, w, punto, centro, bulto = 0) {
      const lomo = bulto * Math.sin(w * Math.PI);
      _p1.copy(p[i]).lerp(punto, w);
      return punto.copy(_p1).addScaledVector(n[i], lomo * (1 - w) * 1.4).addScaledVector(_p2.subVectors(_p1, centro).normalize(), lomo * w);
    },
    // Normales de los primeros aros: parten iguales a las del torso
    alisar(malla, aros) {
      const attr = malla.geometry.attributes.normal, a = attr.array, cols = nu + 1;
      for (let j = 0; j < aros; j++) for (let i = 0; i < cols; i++) {
        const o = (j * cols + i) * 3, k = ease(0, 1, j / aros);
        _d1.set(a[o], a[o + 1], a[o + 2]); _d2.copy(n[i]).lerp(_d1, k).normalize();
        a[o] = _d2.x; a[o + 1] = _d2.y; a[o + 2] = _d2.z;
      }
      attr.needsUpdate = true;
    }
  };
}
