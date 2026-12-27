// Volumen del cuerpo y mallas del torso que se doblan con la cintura
import * as THREE from 'three';
import { bell, ease, lerpN, smoothAt } from '../util/matematica.js';
import { createSurface, refreshNormals } from '../util/superficies.js';
import { chestPivot, headPivot, pelvisGroup, waistPivot } from './esqueleto.js';

/* CUERPO: cortes horizontales del torso, de la cadera al cuello. Toda prenda se mide desde aquí.
   [altura, medio ancho, frente, espalda]; la altura 0 es la cadera y 0.56, el hombro. */
const CUERPO = {
  male: [[-0.14, 0.157, 0.092, 0.114], [-0.05, 0.162, 0.095, 0.119], [0.05, 0.154, 0.096, 0.104], [0.16, 0.146, 0.096, 0.090], [0.28, 0.160, 0.105, 0.100],
         [0.40, 0.184, 0.117, 0.114], [0.48, 0.192, 0.115, 0.118], [0.545, 0.183, 0.098, 0.109], [0.580, 0.154, 0.081, 0.095]],
  female: [[-0.14, 0.166, 0.090, 0.117], [-0.05, 0.172, 0.092, 0.123], [0.05, 0.158, 0.091, 0.105], [0.18, 0.124, 0.084, 0.079], [0.28, 0.133, 0.090, 0.085],
           [0.40, 0.149, 0.100, 0.096], [0.48, 0.154, 0.096, 0.098], [0.545, 0.149, 0.081, 0.090], [0.580, 0.127, 0.070, 0.081]]
};
const ABAJO = -0.30, ARRIBA = 0.72, CORTES = 136;
const medidas = { de: null, datos: new Float32Array((CORTES + 1) * 3) };
function medir(spec) {
  medidas.de = spec;
  const n = spec.neck, filas = [...CUERPO[spec.isFem ? 'female' : 'male'], [0.612, n * 1.75, n * 1.16, n * 1.36], [0.645, n * 1.12, n * 1.03, n * 1.10], [0.72, n * 1.0, n * 0.95, n * 0.98]];
  const columna = c => filas.map(f => [f[0], f[c]]), cols = [1, 2, 3].map(columna);
  for (let i = 0; i <= CORTES; i++) {
    const h = lerpN(ABAJO, ARRIBA, i / CORTES), alto = 1 - ease(0.57, 0.62, h);
    const ancho = lerpN(1, spec.torsoX, ease(0.22, 0.44, h) * alto) * lerpN(1, spec.waistX, bell(h, 0.16, 0.12)) * lerpN(1, spec.hipXScale, bell(h, -0.04, 0.10));
    const fondo = lerpN(1, spec.torsoZ, alto);
    medidas.datos[i * 3] = smoothAt(cols[0], h) * ancho + spec.trap * bell(h, 0.605, 0.022);
    medidas.datos[i * 3 + 1] = smoothAt(cols[1], h) * fondo;
    medidas.datos[i * 3 + 2] = smoothAt(cols[2], h) * fondo;
  }
}
export const olvidarMedidas = () => { medidas.de = null; }; // si cambió el cuerpo sin cambiar de objeto
// Medio ancho, frente y espalda a una altura
export function cuerpoEn(spec, h, out = [0, 0, 0]) {
  if (medidas.de !== spec) medir(spec);
  const f = THREE.MathUtils.clamp((h - ABAJO) / (ARRIBA - ABAJO), 0, 1) * CORTES, i = Math.min(CORTES - 1, Math.floor(f)), q = f - i, d = medidas.datos;
  for (let c = 0; c < 3; c++) out[c] = d[i * 3 + c] * (1 - q) + d[i * 3 + 3 + c] * q;
  return out;
}
/* Que una mano junto al cuerpo no quede adentro cuando el torso es más ancho que el de siempre: se corre lo mismo que
   engordó el torso a esa altura, menos mientras más lejos está. Recibe y devuelve la muñeca en el mundo. */
const _mano = new THREE.Vector3(), _medio = [0, 0, 0];
export function apartarDelTorso(muneca, spec) {
  const { pecho, cintura, cadera } = spec.talla;
  if (pecho <= 1) return;
  _mano.copy(muneca);
  chestPivot.worldToLocal(_mano);
  const h = _mano.y + 0.31, z = _mano.z - centroZ(h), r = Math.hypot(_mano.x, z);
  if (h > 0.58 || h < -0.25 || r < 0.01) return;
  cuerpoEn(spec, h, _medio);
  const borde = 1 / Math.hypot(_mano.x / r / _medio[0], z / r / _medio[z > 0 ? 1 : 2]);
  const gordo = borde * (1 - 1 / lerpN(lerpN(cadera, cintura, ease(-0.05, 0.10, h)), pecho, ease(0.18, 0.36, h)));
  const k = 1 + gordo * (1 - ease(borde + 0.06, borde + 0.26, r)) * (1 - ease(0.46, 0.58, h)) * ease(-0.25, -0.10, h) / r;
  _mano.x *= k; _mano.z += z * (k - 1);
  muneca.copy(chestPivot.localToWorld(_mano));
}
// El centro del cuello va un poco atrás del centro del pecho
export const centroZ = h => -0.012 * ease(0.52, 0.62, h);
// Punto de un contorno: 0 = frente, ±PI/2 = costados. El pecho es más cuadrado que redondo.
const cuadratura = h => lerpN(0.80, 1, Math.max(ease(0.56, 0.62, h), ease(-0.02, -0.12, h)));
// Ángulo del contorno que queda a una distancia x del centro
export const anguloEn = (h, x, rx) => Math.asin(Math.pow(THREE.MathUtils.clamp(x / rx, 0, 1), 1 / cuadratura(h)));
export function contorno(t, h, rx, frente, espalda, out = new THREE.Vector3()) {
  const s = Math.sin(t), c = Math.cos(t), e = cuadratura(h);
  return out.set(Math.sign(s) * Math.pow(Math.abs(s), e) * rx, h, Math.sign(c) * Math.pow(Math.abs(c), e) * (c > 0 ? frente : espalda) + centroZ(h));
}

// --- MALLAS: siguen a cadera, cintura y pecho con suavidad
const BAJO = 0.13; // de aquí hacia abajo la prenda puede toparse con los muslos
export const torsoParts = [];
/* restFn da el punto en reposo. Si el punto trae cabeza = { x, y, z, w }, se mezcla (w) con ese otro, medido desde
   la cabeza: así el cuello de la capucha se estira en vez de despegarse. */
export function addTorsoMesh(nu, nv, mat, restFn, closeU = false) {
  const m = createSurface(nu, nv, mat, null, closeU);
  const rest = [], bajos = [];
  const cols = nu + 1;
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i < cols; i++) {
      const p = restFn(i / nu, j / nv);
      const wc = ease(0.15, 0.42, p.y);
      if (p.y < BAJO) bajos.push(rest.length);
      rest.push({ x: p.x, y: p.y, z: p.z, wc, ww: ease(0.0, 0.17, p.y) * (1 - wc), cabeza: p.cabeza });
    }
  }
  pelvisGroup.add(m);
  const n = bajos.length ? rest.length * 3 : 0;
  m.userData.parte = { m, rest, fn: restFn, bajos, cols, filas: nv + 1, cierra: closeU, base: n ? new Float32Array(n) : null, mueve: null, guia: null, abierta: false };
  torsoParts.push(m.userData.parte);
  return m;
}

const waistQ = new THREE.Quaternion(), chestQ = new THREE.Quaternion();
const skinOut = new THREE.Vector3(), skinW = new THREE.Vector3(), skinC = new THREE.Vector3(), skinH = new THREE.Vector3();
// sisa y asiento: superficies de donde nacen las mangas y las piernas. version cambia al rearmar la ropa.
// rayas: { ruedo, alto } de la polera rayada, para que las mangas sigan la cuenta del torso.
// interior: el corte de la prenda de adentro, para lo que se apoya en ella (la cadena).
// alMedir: lo que una prenda calcula una vez y hay que repetir si el cuerpo cambia de medidas (ver amoldar.js).
export const torsoActivo = {
  pose: '', version: 0, sisa: null, asiento: null, rayas: null, interior: null, alMedir: []
};
export function updateOutfit() {
  const w = waistPivot.rotation, c = chestPivot.rotation, a = waistPivot.position, b = chestPivot.position, k = headPivot.rotation, l = headPivot.position;
  const pose = `${w.x},${w.y},${w.z},${c.x},${c.y},${c.z},${headPivot.scale.x},${a.x},${a.y},${a.z},${b.x},${b.y},${b.z},${k.x},${k.y},${k.z},${l.y},${l.z}`;
  if (pose === torsoActivo.pose) return;
  torsoActivo.pose = pose;
  waistQ.setFromEuler(w);
  chestQ.setFromEuler(c);
  torsoParts.forEach(({ m, rest, base }) => {
    const attr = m.geometry.attributes.position;
    const pos = base || attr.array;
    for (let i = 0; i < rest.length; i++) {
      const p = rest[i];
      skinW.set(p.x, p.y - 0.09, p.z).applyQuaternion(waistQ).add(a);
      skinC.set(p.x, p.y - 0.31, p.z);
      if (p.cabeza) skinC.lerp(skinH.copy(p.cabeza).multiplyScalar(headPivot.scale.x).applyQuaternion(headPivot.quaternion).add(l), p.cabeza.w);
      skinC.applyQuaternion(chestQ).add(b).applyQuaternion(waistQ).add(a);
      skinOut.set(p.x, p.y, p.z).multiplyScalar(1 - p.wc - p.ww).addScaledVector(skinW, p.ww).addScaledVector(skinC, p.wc);
      pos[i * 3] = skinOut.x; pos[i * 3 + 1] = skinOut.y; pos[i * 3 + 2] = skinOut.z;
    }
    if (base) { attr.array.set(base); return; } // lo que cuelga se termina en ajustarBajos
    attr.needsUpdate = true;
    refreshNormals(m);
  });
}

/* LO QUE CUELGA bajo la cintura se apoya sobre los muslos en vez de atravesarlos. Cada prenda tiene una malla que manda
   (el cuerpo de la prenda): se empuja y se alisa entera, y los parches, tapetas y ruedos la siguen como cosidos a ella. */
const _pp = new THREE.Vector3();
// Punto (o normal) de una malla en sus coordenadas u, v
function leer(datos, parte, u, v, out) {
  const { cols, filas } = parte, x = THREE.MathUtils.clamp(u, 0, 1) * (cols - 1), y = THREE.MathUtils.clamp(v, 0, 1) * (filas - 1);
  const i = Math.min(cols - 2, Math.floor(x)), j = Math.min(filas - 2, Math.floor(y)), p = x - i, q = y - j, o = (j * cols + i) * 3, s = cols * 3;
  const a = (1 - p) * (1 - q), b = p * (1 - q), c = (1 - p) * q, d = p * q;
  return out.set(datos[o] * a + datos[o + 3] * b + datos[o + s] * c + datos[o + s + 3] * d,
    datos[o + 1] * a + datos[o + 4] * b + datos[o + s + 1] * c + datos[o + s + 4] * d, datos[o + 2] * a + datos[o + 5] * b + datos[o + s + 2] * c + datos[o + s + 5] * d);
}
// La malla m manda; abierta = al doblar la cadera, el frente se corre hacia el lado del muslo
export function mandar(m, abierta = false) {
  const parte = m.userData.parte;
  parte.abierta = abierta;
  if (parte.base) parte.mueve = new Float32Array(parte.base.length);
  return parte;
}
// m sigue a la malla que manda; lugar(u, v) da sus coordenadas dentro de ella
export function seguir(m, manda, lugar) {
  const parte = m.userData.parte, { bajos, cols, filas, rest } = parte;
  if (!bajos.length || !manda?.mueve) return;
  const plano = new Float32Array(manda.rest.length * 3), datos = new Float32Array(rest.length * 3);
  manda.rest.forEach((p, i) => plano.set([p.x, p.y, p.z], i * 3));
  for (const i of bajos) {
    const [u, v] = lugar((i % cols) / (cols - 1), Math.floor(i / cols) / (filas - 1)), p = rest[i];
    leer(plano, manda, u, v, _pp);
    const alto = Math.hypot(p.x - _pp.x, p.y - _pp.y, p.z - _pp.z) * Math.sign((p.x - _pp.x) * p.x + (p.z - _pp.z) * p.z);
    datos.set([u, v, alto], i * 3);
  }
  parte.guia = { manda, datos };
}

const _inv = new THREE.Matrix4(), _pa = [new THREE.Vector3(), new THREE.Vector3()], _dir = [new THREE.Vector3(), new THREE.Vector3()], _largo = [0, 0], _radio = [0, 0], _v = new THREE.Vector3(), _eje = new THREE.Vector3(), _sale = new THREE.Vector3();
function empujar(v, p, capa) {
  const cede = 1 - ease(0.03, BAJO, p.y);
  for (let k = 0; k < 2; k++) {
    _eje.subVectors(v, _pa[k]);
    const largo = THREE.MathUtils.clamp(_eje.dot(_dir[k]), 0.02, _largo[k]);
    _eje.addScaledVector(_dir[k], -largo);
    const d = _eje.length(), r = _radio[k] + capa;
    if (d >= r || d < 1e-4) continue;
    // Empuja hacia el lado o hacia arriba, nunca hacia abajo: si no, el ruedo queda con puntas bajo el muslo
    // Mientras más adentro del muslo cae, más manda una sola dirección (afuera y arriba): así la tela no se parte en dos.
    _sale.set(Math.sign(_pa[k].x) * 0.7, 0.6, THREE.MathUtils.clamp(p.z / 0.06, -1, 1)).multiplyScalar(2 * (1 - d / r)).addScaledVector(_eje, 1 / d);
    if (_sale.y < 0) _sale.y *= 0.15;
    _sale.addScaledVector(_dir[k], -_sale.dot(_dir[k])).normalize();
    const e = _eje.dot(_sale);
    v.addScaledVector(_sale, (Math.sqrt(e * e + r * r - d * d) - e) * cede);
  }
  return v;
}
// Falda abierta: gira alrededor de la cadera hacia afuera, más en el borde y abajo, según cuánto sube el muslo de ese lado
const ANCHO_FALDA = 0.20, FONDO_FALDA = 0.14;
function correrFrente(v, p) {
  const lado = p.x < 0 ? 1 : 0, k = _pa[0].x < 0 ? 1 - lado : lado;
  const s = Math.max(0, _dir[k].z - 0.08) * 0.5 * ease(0.10, -0.08, p.y);
  if (s < 1e-3) return;
  const x = Math.abs(v.x) / ANCHO_FALDA, z = v.z / FONDO_FALDA, r = Math.hypot(x, z), a = Math.atan2(x, z), g = a + s * Math.pow(1 - a / Math.PI, 1.3);
  v.x = Math.sign(p.x || 1) * Math.sin(g) * r * ANCHO_FALDA; v.z = Math.cos(g) * r * FONDO_FALDA;
}
// Promedia el movimiento con el de los vecinos, a lo largo y a lo ancho
let _copia = new Float32Array(0);
function alisar({ mueve, bajos, cols, filas, cierra }, veces) {
  if (_copia.length < mueve.length) _copia = new Float32Array(mueve.length);
  for (let n = 0; n < veces; n++) {
    _copia.set(mueve);
    for (const i of bajos) {
      const c = i % cols, f = (i - c) / cols, ult = cols - 1;
      const izq = c ? i - 1 : cierra ? i + ult - 1 : i, der = c < ult ? i + 1 : cierra ? i - ult + 1 : i, aba = f ? i - cols : i, arr = f < filas - 1 ? i + cols : i;
      for (let e = 0; e < 3; e++) mueve[i * 3 + e] = _copia[i * 3 + e] * 0.36 + (_copia[izq * 3 + e] + _copia[der * 3 + e] + _copia[aba * 3 + e] + _copia[arr * 3 + e]) * 0.16;
    }
  }
}
// muslos: [{ a, b, r }], con cadera y rodilla en coordenadas del mundo.
export function ajustarBajos(muslos) {
  if (!torsoParts.some(p => p.base)) return;
  _inv.copy(pelvisGroup.matrixWorld).invert();
  muslos.forEach((l, i) => {
    _pa[i].copy(l.a).applyMatrix4(_inv);
    _dir[i].copy(l.b).applyMatrix4(_inv).sub(_pa[i]);
    _largo[i] = _dir[i].length();
    _dir[i].divideScalar(_largo[i]);
    _radio[i] = l.r / pelvisGroup.scale.x;
  });
  torsoParts.forEach(parte => {
    const { m, rest, bajos, base, mueve, guia } = parte;
    if (!base) return;
    const pos = m.geometry.attributes.position.array, capa = (m.userData.capa || 0) + 0.005;
    if (guia) {
      const { manda, datos } = guia, g = manda.m.geometry.attributes;
      for (const i of bajos) {
        const u = datos[i * 3], v = datos[i * 3 + 1], k = Math.min(1, leer(manda.mueve, manda, u, v, _v).length() * 150);
        leer(g.position.array, manda, u, v, _v).addScaledVector(leer(g.normal.array, manda, u, v, _eje).normalize(), datos[i * 3 + 2]);
        for (let e = 0; e < 3; e++) pos[i * 3 + e] = base[i * 3 + e] * (1 - k) + _v.getComponent(e) * k;
      }
    } else if (mueve) {
      const pasada = (extra, corre) => bajos.forEach(i => {
        const o = i * 3;
        _v.set(base[o] + mueve[o], base[o + 1] + mueve[o + 1], base[o + 2] + mueve[o + 2]);
        if (corre) correrFrente(_v, rest[i]);
        empujar(_v, rest[i], capa + extra);
        mueve[o] = _v.x - base[o]; mueve[o + 1] = _v.y - base[o + 1]; mueve[o + 2] = _v.z - base[o + 2];
      });
      mueve.fill(0);
      pasada(0.008, parte.abierta);
      alisar(parte, 3);
      pasada(0, false);
      alisar(parte, 1);
      for (const i of bajos) for (let e = i * 3; e < i * 3 + 3; e++) pos[e] = base[e] + mueve[e];
    } else {
      for (const i of bajos) empujar(_v.fromArray(base, i * 3), rest[i], capa).toArray(pos, i * 3);
    }
    m.geometry.attributes.position.needsUpdate = true;
    refreshNormals(m);
  });
}
