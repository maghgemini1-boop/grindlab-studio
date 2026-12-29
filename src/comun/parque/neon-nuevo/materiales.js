// Materiales del Neon nuevo. Por ahora lisos, para revisar las formas: los murales, el piso mojado y los letreros vienen después
import * as THREE from 'three';

export const M = {};
function letrero() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 336;
  const x = c.getContext('2d'), t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const pintar = () => {
    x.clearRect(0, 0, 1024, 336);
    x.font = '700 190px "Chakra Petch", "Barlow Condensed", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const ancho = x.measureText('GRINDLAB').width, k = Math.min(1, 940 / ancho);
    x.save(); x.translate(512, 178); x.scale(k, 1);
    for (const [color, dx, ancho2, brillo] of [['#ff2fa8', -7, 10, 46], ['#19e3ff', 7, 10, 46], ['#ffffff', 0, 0, 14]]) {
      x.shadowColor = color; x.shadowBlur = brillo; x.fillStyle = color; x.strokeStyle = color; x.lineWidth = ancho2;
      x.fillText('GRINDLAB', dx, 0);
    }
    x.restore();
    t.needsUpdate = true;
  };
  pintar();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(pintar);
  return t;
}
export function prepararMateriales() {
  if (M.piso) return;
  const mat = (color, roughness, metalness = 0.08, mas = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...mas }), luz = color => new THREE.MeshBasicMaterial({ color });
  Object.assign(M, {
    piso: mat(0x2b3140, 0.55, 0.16), piso2: mat(0x343b4c, 0.62), muro: mat(0x161a26, 0.85), cemento: mat(0x4a5163, 0.8), lamina: mat(0x5b6680, 0.45, 0.22), rampa: mat(0x6b5a86, 0.6),
    escalon: mat(0x3b4254, 0.75), cajon: mat(0x7a8296, 0.7), coping: mat(0xe2e8f0, 0.16, 0.95, { envMapIntensity: 1.6 }), acero: mat(0x2a3140, 0.4, 0.7), negro: mat(0x07080d, 0.4, 0.3),
    magenta: luz(0xff2fa8), cian: luz(0x19e3ff), rojo: luz(0xff2e4c),
    letrero: new THREE.MeshBasicMaterial({ map: letrero(), transparent: true })
  });
}
