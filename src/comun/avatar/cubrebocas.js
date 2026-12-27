// Cubrebocas
import * as THREE from 'three';
import { state } from '../estado/estado.js';
import { bandanaMat, charMat, darkAccentMat, hardwareMetalMat, neonAccentMat, neonMaskMat, pintarBandana } from './materiales.js';
import { bell, ease, lerpN } from '../util/matematica.js';
import { bezier, clearDynamicGroup, createSurface, ellipsoid, tubeFn } from '../util/superficies.js';
import { maskGroup } from './esqueleto.js';
import { evalHeadPoint } from './cuerpos.js';

// Tela oscura, pero no negra: así se leen los planos de sombra; el ribete va un tono más claro
const telaMat = charMat(0x474e68, 0.88, 0.02, { side: THREE.DoubleSide, emissive: 0x474e68, emissiveIntensity: 0.40 }), ribeteMat = charMat(0x6a7390, 0.80, 0.02);
// La bandana lleva la misma luz propia que la tela: sin ella el frente queda como un hueco negro
Object.assign(bandanaMat, { emissive: new THREE.Color(0xffffff), emissiveMap: bandanaMat.map, emissiveIntensity: 0.40 });
// El color sale de la paleta o del que se eligió para el cubrebocas (ver paletaDe, en materiales.js)
export function pintarCubrebocas(th) {
  telaMat.color.setHex(th.mask ?? 0x474e68); telaMat.emissive.copy(telaMat.color); ribeteMat.color.setHex(th.maskTrim ?? 0x6a7390);
  pintarBandana(th.mask);
}
export function rebuildMask(spec) {
  clearDynamicGroup(maskGroup);
  const mStyle = state.avatar.mask;
  if (mStyle === 'none') return;

  const add = m => maskGroup.add(m), cinta = (fn, r, mat = ribeteMat, n = 32) => add(createSurface(6, n, mat, tubeFn(fn, () => r, new THREE.Vector3(0, 0, 1)), true));
  if (mStyle === 'cloth' || mStyle === 'neon') {
    const mat = mStyle === 'neon' ? neonMaskMat : telaMat, ancho = 1.50;
    const tela = (t, v, lift = 0) => {
      const center = Math.exp(-Math.pow(t / 0.30, 2)), a = Math.abs(t) / ancho;
      const ny = lerpN(lerpN(-0.985, -0.62, Math.pow(a, 3)), -0.200 + 0.075 * center - 0.05 * a * a, v), p = evalHeadPoint(t, ny, 1.055 + lift, spec);
      p.z += center * (0.004 + spec.noseH * 0.92) * ease(-0.95, -0.36, ny);
      return p;
    };
    add(createSurface(32, 14, mat, (u, v) => tela(lerpN(-ancho, ancho, u), v)));
    [0, 1].forEach(v => cinta(q => tela(lerpN(-ancho, ancho, q), v, 0.006), 0.0018));
    if (mStyle === 'cloth') cinta(q => tela(0, lerpN(0.02, 0.98, q), 0.004), 0.0011, ribeteMat, 16);
    // Elásticos: rodean la oreja por arriba y por abajo
    [-1, 1].forEach(s => [[0.98, 0.30], [0.04, -0.52]].forEach(([v, ny]) => {
      const strap = bezier([tela(s * ancho, v), evalHeadPoint(s * 1.68, ny, 1.10, spec), evalHeadPoint(s * 2.02, lerpN(ny, -0.1, 0.5), 1.05, spec)]);
      add(createSurface(5, 14, ribeteMat, tubeFn(strap, () => 0.0017, new THREE.Vector3(0, 1, 0)), true));
    }));
  } else if (mStyle === 'bandana') {
    // Pañuelo doblado en triángulo: tapa la nariz y la punta cae suelta bajo el mentón
    const ancho = 1.72, corte = 0.140 - 0.66 * spec.headRy;
    const tela = (t, v, lift = 0) => {
      const center = Math.exp(-Math.pow(t / 0.40, 2)), a = Math.abs(t) / ancho, yTop = 0.140 + (-0.190 + 0.080 * center - 0.06 * a * a) * spec.headRy, yBot = lerpN(0.050, -0.040, Math.pow(Math.max(0, 1 - a * 1.5), 1.15));
      const y = lerpN(yBot, yTop, v), p = evalHeadPoint(t, (Math.max(y, corte) - 0.14) / spec.headRy, 1.075 + lift, spec), cae = Math.max(0, corte - y);
      p.y = y; p.x *= 1 - cae * 1.6; p.z += center * (0.004 + spec.noseH * 0.9) * ease(0.030, 0.095, y) - cae * 0.10;
      p.z += Math.sin(t * 9 + y * 60) * 0.0016 * ease(0.10, 0.03, y);
      return p;
    };
    add(createSurface(40, 18, bandanaMat, (u, v) => tela(lerpN(-ancho, ancho, u), v)));
    [0, 1].forEach(v => cinta(q => tela(lerpN(-ancho, ancho, q), v, 0.004), 0.0015, ribeteMat, 40));
    // Vuelta y nudo atrás
    [-1, 1].forEach(s => add(createSurface(6, 18, telaMat, tubeFn(v => evalHeadPoint(s * lerpN(1.66, Math.PI, v), lerpN(-0.42, -0.30, v), 1.07, spec), () => 0.0095, new THREE.Vector3(0, 1, 0)), true)));
    add(ellipsoid(telaMat, 0.017, 0.013, 0.013, 0, 0.105, -spec.headRz * 1.04, 10));
  } else if (mStyle === 'respirator') {
    // Media máscara rígida, válvula al frente y un filtro a cada lado
    const ancho = 1.18, casco = (t, v, lift = 0) => {
      const center = Math.exp(-Math.pow(t / 0.40, 2)), a = Math.abs(t) / ancho, ny = lerpN(lerpN(-0.94, -0.66, Math.pow(a, 2.5)), -0.200 + 0.080 * center - 0.10 * a * a, v), p = evalHeadPoint(t, ny, 1.075 + lift, spec);
      p.z += center * (0.006 + spec.noseH * 0.85) * Math.sin(Math.min(1, v * 1.15 + 0.12) * Math.PI * 0.62);
      return p;
    };
    add(createSurface(30, 14, telaMat, (u, v) => casco(lerpN(-ancho, ancho, u), v)));
    [0, 1].forEach(v => cinta(q => casco(lerpN(-ancho, ancho, q), v, 0.004), 0.0026, darkAccentMat));
    const disco = (p, n, r, alto, mat, off, lados = 20) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r, alto, lados), mat); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); m.position.copy(p).addScaledVector(n, off); add(m); };
    const frente = casco(0, 0.42), nf = new THREE.Vector3(0, -0.14, 1).normalize();
    disco(frente, nf, 0.0150, 0.008, darkAccentMat, 0.003); disco(frente, nf, 0.0105, 0.004, hardwareMetalMat, 0.0075);
    [-1, 1].forEach(s => {
      const p = casco(s * 0.74, 0.46), n = new THREE.Vector3(s * 0.74, -0.16, 0.64).normalize();
      disco(p, n, 0.0205, 0.014, darkAccentMat, 0.005); disco(p, n, 0.0178, 0.004, neonAccentMat, 0.0125); disco(p, n, 0.0150, 0.006, hardwareMetalMat, 0.0130);
      [[0.94, 0.30], [0.10, -0.50]].forEach(([v, ny]) => {
        const strap = new THREE.CatmullRomCurve3([casco(s * ancho * 0.98, v), evalHeadPoint(s * 1.66, ny, 1.09, spec), evalHeadPoint(s * 2.4, ny * 0.8, 1.07, spec), evalHeadPoint(s * Math.PI, ny * 0.8, 1.07, spec)]);
        add(createSurface(5, 20, ribeteMat, tubeFn((q, o) => strap.getPoint(q, o || new THREE.Vector3()), () => 0.0030, new THREE.Vector3(0, 1, 0)), true));
      });
    });
  } else if (mStyle === 'gaiter') {
    // Braga táctica tubular 360° desde base del cuello hasta puente nasal
    maskGroup.add(createSurface(30, 16, telaMat, (u, v) => {
      const t = u * Math.PI * 2;
      const front = Math.max(0, Math.cos(t));
      const hTop = 0.075 + front * 0.050;
      const h = lerpN(-0.025, hTop, v);
      const head = evalHeadPoint(t, THREE.MathUtils.clamp((h - 0.140) / spec.headRy, -0.93, 0.2), 1.07, spec);
      const blend = ease(-0.005, 0.040, h), rNeck = spec.cuello * 1.15 + 0.006;
      const nose = bell(t > Math.PI ? t - Math.PI * 2 : t, 0, 0.26) * (spec.noseH + 0.003) * ease(0.070, 0.098, h);
      const fold = 1 + Math.sin(v * 26) * 0.022;
      // Nunca más angosta que el cuello
      if (Math.abs(head.x) < Math.abs(Math.sin(t) * rNeck)) head.x = Math.sin(t) * rNeck;
      if (Math.cos(t) < 0) head.z = Math.min(head.z, Math.cos(t) * rNeck - 0.010);
      return new THREE.Vector3(lerpN(Math.sin(t) * rNeck, head.x, blend) * fold, h, lerpN(Math.cos(t) * rNeck - 0.010, head.z, blend) * fold + nose);
    }, true));
  }
}
