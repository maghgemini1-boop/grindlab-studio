// La ciudad que rodea el parque grande: los mismos edificios, locales y letreros del visor, más lejos y en una vuelta más larga
import * as THREE from 'three';
import { acumulador, pinturas } from '../../../comun/parque/ciudad.js';
import { valla, vertical } from '../../../comun/parque/letreros.js';
import { MURO } from './plano.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z), ARRIBA = v3(0, 1, 0), BLANCO = new THREE.Color(0xffffff);
const TONOS = [0x8f9bb8, 0xa38fb5, 0x7fa0ab, 0xb09a90].map(c => new THREE.Color(c));
const IZQ = MURO.x0 - 4, DER = MURO.x1 + 4, FONDO = MURO.z0 - 4, FRENTE = MURO.z1 + 4, PI2 = Math.PI / 2;

export function armarCiudad(grupo, alturaDe) {
  let semilla = 20261;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647, entre = (a, b) => a + (b - a) * azar(), tono = () => TONOS[Math.floor(azar() * TONOS.length)];
  const [fachadas, locales, letreros, fallados, halos, halosFallados, reflejos] = Array.from({ length: 7 }, acumulador);
  function edificio(x, z, w, h, d, color) {
    const abajo = color.clone().multiplyScalar(1.5), alto = color.clone().multiplyScalar(0.62), du = azar(), dv = Math.floor(azar() * 12) / 12;
    [[0, 1, w, d], [0, -1, w, d], [1, 0, d, w], [-1, 0, d, w]].forEach(([nx, nz, ancho, fondo]) => {
      if (nx * x + nz * z > 0) return; // las caras que miran hacia afuera no se ven nunca
      fachadas.cuadro(v3(x + nx * fondo / 2, h / 2, z + nz * fondo / 2), v3(nz, 0, -nx).multiplyScalar(ancho / 2), v3(0, h / 2, 0), [du, dv, du + ancho / 24, dv + h / 36], [abajo, alto]);
    });
  }
  const cuadra = (desde, hasta, poner) => { for (let a = desde; a < hasta;) { const w = entre(7.5, 12.5); poner(a + w / 2, w - 0.35, entre(12, 24)); a += w; } };
  cuadra(FONDO - 6, FRENTE + 6, (z, w, h) => edificio(IZQ - 4.5, z, 9, h, w, tono()));
  cuadra(FONDO - 6, FRENTE + 6, (z, w, h) => edificio(DER + 4.5, z, 9, h, w, tono()));
  cuadra(IZQ, DER, (x, w, h) => edificio(x, FONDO - 4.5, w, h, 9, tono()));
  cuadra(IZQ, DER, (x, w, h) => edificio(x, FRENTE + 4.5, w, h, 9, tono()));
  for (let i = 0; i < 26; i++) { // segunda línea, más alta
    const a = i / 26 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = Math.min((DER + 16) / Math.abs(c || 1e-6), (FRENTE + 16) / Math.abs(s || 1e-6));
    edificio(c * k, s * k, entre(9, 14), entre(28, 44), entre(9, 14), tono().clone().multiplyScalar(0.75));
  }
  const anchoX = DER - IZQ, anchoZ = FRENTE - FONDO;
  [[0, FONDO + 0.06, v3(anchoX / 2, 0, 0), anchoX, 2.6], [0, FRENTE - 0.06, v3(-anchoX / 2, 0, 0), anchoX, 1.6], [IZQ + 0.06, 0, v3(0, 0, -anchoZ / 2), anchoZ, 1.6], [DER - 0.06, 0, v3(0, 0, anchoZ / 2), anchoZ, 1.6]]
    .forEach(([x, z, der, largo, y]) => locales.cuadro(v3(x, y + 1.4, z), der, v3(0, 1.6, 0), [0, 0, largo / 24, 1], BLANCO));

  function letrero(arte, x, y, z, w, h, giro, { fallado = false, reflejo = 0 } = {}) {
    const color = new THREE.Color(arte.color), der = v3(w / 2, 0, 0).applyAxisAngle(ARRIBA, giro), frente = v3(0, 0, 1).applyAxisAngle(ARRIBA, giro), c = v3(x, y, z);
    (fallado ? fallados : letreros).cuadro(c, der, v3(0, h / 2, 0), arte.uv, BLANCO);
    fachadas.cuadro(c.clone().addScaledVector(frente, -0.12), der.clone().multiplyScalar(-1.03), v3(0, h / 2 + 0.06, 0), [0, 0, 0.01, 0.01], new THREE.Color(0x10131c));
    (fallado ? halosFallados : halos).cuadro(c.clone().addScaledVector(frente, 0.06), der.clone().multiplyScalar(w > h ? 1.7 : 2.6), v3(0, h * 0.82, 0), [0, 0, 1, 1], color);
    if (!reflejo) return;
    // El reflejo, acostado en el piso que tenga delante. Si no es parejo, no va
    const largo = 5.5, p = c.clone().addScaledVector(frente, reflejo + largo), piso = k => alturaDe(p.x + frente.x * largo * k, p.z + frente.z * largo * k), nivel = piso(0);
    if (Math.abs(piso(1) - nivel) + Math.abs(piso(-1) - nivel) + Math.abs(piso(0.5) - nivel) + Math.abs(piso(-0.5) - nivel) > 0.02) return;
    p.y = nivel + 0.02;
    reflejos.cuadro(p, der.clone().normalize().multiplyScalar(Math.max(1.6, w * 0.55)), frente.clone().multiplyScalar(-largo), [0, 0, 1, 1], color);
  }
  // Por cada costado: un cartel grande cada tanto y, entre medio, los verticales girados hacia la pista
  const lados = [
    { desde: -38, hasta: 40, en: a => [a, FONDO + 0.35], giro: 0, primero: 1 }, { desde: -36, hasta: 42, en: a => [a, FRENTE - 0.35], giro: Math.PI, primero: 4 },
    { desde: -25, hasta: 30, en: a => [IZQ + 0.35, a], giro: PI2, primero: 0 }, { desde: -27, hasta: 30, en: a => [DER - 0.35, a], giro: -PI2, primero: 2 }
  ];
  lados.forEach(({ desde, hasta, en, giro, primero }, lado) => {
    let n = primero;
    for (let a = desde, i = 0; a <= hasta; a += 9.3, i++) {
      const [x, z] = en(a), alto = lado === 0 && a > 8 ? 9 : 7.4;
      if (i % 2 === 0) letrero(valla(n++ % 8), x, alto + entre(0, 1.2), z, 8.4, 5.25, giro, { reflejo: 9, fallado: n % 7 === 0 });
      else letrero(vertical((n * 5 + i + lado * 3) % 12), x + Math.sin(giro) * 0.6, alto - 0.6 + entre(0, 0.8), z + Math.cos(giro) * 0.6, 1.5, 6, giro + (a > (desde + hasta) / 2 ? -1 : 1) * 0.35, { reflejo: 9, fallado: (i + lado) % 5 === 3 });
    }
  });
  const { fachadaMat, localesMat, letreroMat, falladoMat, haloMat, haloFalladoMat, reflejoMat } = pinturas;
  grupo.add(...[[fachadas, fachadaMat], [locales, localesMat], [letreros, letreroMat], [fallados, falladoMat], [halos, haloMat, 1], [halosFallados, haloFalladoMat, 1], [reflejos, reflejoMat, 1]].map(([a, mat, orden]) => a.malla(mat, orden)));
}
