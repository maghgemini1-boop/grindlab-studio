/* Una paleta: varias piezas de distinto color con un solo material, así se unen en una malla y cuestan una llamada de dibujo.
   Cada pieza mira siempre el mismo punto de una textura de un píxel por color; pintar es cambiar esos píxeles. */
import * as THREE from 'three';
import { charMat, legible } from '../../../comun/avatar/materiales.js';

const _color = new THREE.Color();
export function crearPaleta(nombres, aspereza, metal, extra) {
  const datos = new Uint8Array(nombres.length * 4).fill(255), textura = new THREE.DataTexture(datos, nombres.length, 1);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.needsUpdate = true;
  return {
    mat: charMat(0xffffff, aspereza, metal, { map: textura, ...extra }),
    // Deja una geometría entera de ese color
    de(nombre, geo) {
      const uv = geo.attributes.uv, u = (nombres.indexOf(nombre) + 0.5) / nombres.length;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, u, 0.5);
      return geo;
    },
    // colores: { nombre: '#rrggbb' }. sube: cuánto se aclaran los muy oscuros, para que no se pierdan en la noche
    pintar(colores, sube = 0.12) {
      for (const [nombre, color] of Object.entries(colores)) {
        const hex = legible(_color.set(color), sube).getHex(THREE.SRGBColorSpace);
        datos.set([hex >> 16, (hex >> 8) & 255, hex & 255], nombres.indexOf(nombre) * 4);
      }
      textura.needsUpdate = true;
    }
  };
}
// Mezcla dos colores: k = 0 deja el primero
export const mezcla = (a, b, k) => `#${new THREE.Color(a).convertLinearToSRGB().lerp(new THREE.Color(b).convertLinearToSRGB(), k).convertSRGBToLinear().getHexString()}`;
