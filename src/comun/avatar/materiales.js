// Materiales de ropa, piel y patines; paletas de ropa
import * as THREE from 'three';
import { celMat } from './cel.js';

// FrontSide por defecto para mallas cerradas; DoubleSide solo en telas/superficies abiertas
// Mientras más lisa (roughness baja) o metálica, más marcado y más chico el destello
export const charMat = (color, roughness = 0.7, metalness = 0.08, extra = {}) =>
  celMat({ color, brillo: Math.max(0, 0.5 - roughness) * 1.2 + (metalness > 0.2 ? metalness * 0.45 : 0), pulido: 10 + (1 - roughness) * 60, side: THREE.FrontSide, ...extra });
export const TELA = { piso: 0.11, borde: 0.42, relleno: 1, tinte: 0.26 };
// Sube la luz de los colores muy oscuros (los demás quedan igual): así la bota negra no se confunde con la tinta ni con la noche
const _hsl = {};
export const legible = (color, sube) => {
  const { h, s, l } = color.getHSL(_hsl, THREE.SRGBColorSpace), k = Math.pow(1 - l, 4) * sube;
  return color.setHSL(h, s * (1 - k), l + k, THREE.SRGBColorSpace);
};

export const parkaMat = charMat(0x171a23, 0.62, 0.10, { ...TELA, side: THREE.DoubleSide });
export const parkaPlainMat = charMat(0x171a23, 0.62, 0.10, { ...TELA, side: THREE.DoubleSide }); // bolsillos, cuellos y capucha
export const parkaSleeveMat = charMat(0x171a23, 0.62, 0.10, TELA);
export const parkaTrimMat = charMat(0x222734, 0.52, 0.20, { ...TELA, side: THREE.DoubleSide });
export const parkaCuffMat = charMat(0x222734, 0.60, 0.12, TELA);
export const teeMat = charMat(0x0b0c10, 0.90, 0.0, TELA);
export const teeStrapMat = charMat(0x0b0c10, 0.90, 0.0, { ...TELA, side: THREE.DoubleSide });
export const innerAccentMat = charMat(0x161a24, 0.78, 0.06, TELA);
export const pantsMat = charMat(0x12141b, 0.82, 0.04, TELA);
export const seatMat = charMat(0x12141b, 0.82, 0.04, { ...TELA, side: THREE.DoubleSide });
export const unasMat = charMat(0x101014, 0.18, 0.10);
export const sockMat = charMat(0xd6dae2, 0.90, 0.0, TELA);
export const hairMat = charMat(0x15161f, 0.52, 0.04, { side: THREE.DoubleSide });
export const hatMat = charMat(0x222734, 0.84, 0.04, { side: THREE.DoubleSide });
export const helmetMat = charMat(0x222734, 0.24, 0.25, { side: THREE.DoubleSide });
const PIEL = { tinte: 0.16, relleno: 1, brillo: 0, borde: 0.12 }; // la piel casi no se tiñe con el neón
export const trazoMat = charMat(0x0b0a14, 0.9, 0, { borde: 0, side: THREE.DoubleSide }); // trazos de tinta sobre la ropa
export const paleSkinMat = charMat(0xd6b9af, 0.66, 0.0, PIEL);
export const palmMat = charMat(0xd6b9af, 0.70, 0.0, PIEL);
export const fingerMat = charMat(0xd6b9af, 0.70, 0.0, PIEL);
export const darkAccentMat = charMat(0x2a3143, 0.50, 0.10, { piso: 0.10, relleno: 1 });
export const hardwareMetalMat = charMat(0x94a3b8, 0.24, 0.90, { side: THREE.DoubleSide });
export const neonAccentMat = charMat(0x00e5ff, 0.24, 0.30, { emissive: 0x00e5ff, emissiveIntensity: 1.25, side: THREE.DoubleSide });
export const clearLensMat = new THREE.MeshStandardMaterial({ color: 0xbfd4e8, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.20, side: THREE.DoubleSide });
export const darkLensMat = charMat(0x0a0c14, 0.08, 0.65, { side: THREE.DoubleSide });
export const visorGlassMat = new THREE.MeshStandardMaterial({
  color: 0x082032, emissive: 0x00e5ff, emissiveIntensity: 0.40,
  roughness: 0.12, metalness: 0.85, transparent: true, opacity: 0.42, side: THREE.DoubleSide
});
// Materiales compartidos personalizables para ambos patines (bota, cuff, broche, cordones, frame, ruedas)
const PATIN = { piso: 0.12, borde: 0.40, relleno: 1 };
export const skateBootMat   = charMat(0x0e1118, 0.36, 0.28, PATIN);
export const skateCuffMat   = charMat(0x181e2c, 0.34, 0.36, PATIN);
export const skateBuckleMat = charMat(0x94a3b8, 0.26, 0.56);
export const skateLacesMat  = charMat(0x94a3b8, 0.72, 0.06);
export const skateFrameMat  = charMat(0x1c2331, 0.32, 0.48);
export const skateWheelMat  = charMat(0xe2e8f0, 0.28, 0.08);

// Texturas procedurales en Canvas para prendas gráficas y cubrebocas (cero assets externos)
// `color` es el de la tela; el dibujo va en claro, o en oscuro si la tela es clara. Sin color, la de siempre
function dibujarBandana(ctx, color) {
  const clara = color && new THREE.Color(color).getHSL({}, THREE.SRGBColorSpace).l > 0.6, linea = clara ? '16,18,26' : '226,232,240', detalle = color ? linea : '0,229,255';
  ctx.fillStyle = color || '#424c6c';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = `rgba(${linea},0.75)`;
  ctx.lineWidth = 3;
  // Patrón street paisley / geométrico simétrico en el frente de la bandana
  ctx.beginPath();
  ctx.moveTo(20, 40); ctx.lineTo(128, 128); ctx.lineTo(236, 40);
  ctx.moveTo(45, 70); ctx.lineTo(128, 152); ctx.lineTo(211, 70);
  ctx.stroke();
  ctx.strokeStyle = `rgba(${detalle},0.68)`;
  ctx.lineWidth = 2.5;
  for (let r = 14; r <= 34; r += 10) {
    ctx.beginPath(); ctx.arc(128, 118, r, 0, Math.PI * 2); ctx.stroke();
  }
  for (let i = -3; i <= 3; i++) {
    ctx.fillStyle = `rgb(${i % 2 === 0 ? linea : detalle})`;
    ctx.beginPath(); ctx.arc(128 + i * 26, 56 + Math.abs(i) * 8, 3.2, 0, Math.PI * 2); ctx.fill();
  }
}

function createNeonMaskTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2b3350';
  ctx.fillRect(0, 0, 256, 256);
  // Gráfico luminoso tipo cyber-jaw / ecualizador neón
  ctx.strokeStyle = '#00e5ff';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(56, 124); ctx.lineTo(82, 100); ctx.lineTo(106, 134);
  ctx.lineTo(128, 102); ctx.lineTo(150, 134); ctx.lineTo(174, 100); ctx.lineTo(200, 124);
  ctx.stroke();
  ctx.strokeStyle = '#e838ff';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(72, 160); ctx.lineTo(128, 176); ctx.lineTo(184, 160);
  ctx.stroke();
  // Barras laterales tech
  ctx.fillStyle = '#00e5ff';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(34, 92 + i * 16, 14, 6);
    ctx.fillRect(208, 92 + i * 16, 14, 6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const lienzoBandana = document.createElement('canvas'); lienzoBandana.width = lienzoBandana.height = 256;
const ctxBandana = lienzoBandana.getContext('2d'), bandanaTex = new THREE.CanvasTexture(lienzoBandana);
bandanaTex.colorSpace = THREE.SRGBColorSpace;
let bandanaDe = null;
export function pintarBandana(hex) {
  const color = hex === undefined ? '' : `#${hex.toString(16).padStart(6, '0')}`;
  if (color === bandanaDe) return;
  dibujarBandana(ctxBandana, bandanaDe = color);
  bandanaTex.needsUpdate = true;
}
pintarBandana();
export const bandanaMat = charMat(0xffffff, 0.84, 0.04, { map: bandanaTex, side: THREE.DoubleSide });
const neonMaskTex = createNeonMaskTexture();
export const neonMaskMat = charMat(0xffffff, 0.55, 0.14, {
  map: neonMaskTex, emissive: 0xffffff, emissiveMap: neonMaskTex, emissiveIntensity: 0.95, side: THREE.DoubleSide
});

// mask, maskTrim y dark (cubrebocas, su ribete y el cinturón) solo los trae la que los cambia
export const OUTFIT_THEMES = {
  noir:     { outer: 0x283049, trim: 0x6273a0, inner: 0xb4bfd2, pants: 0x4b546c, accent: 0x00e5ff },
  graphite: { outer: 0x3f4b61, trim: 0x64748f, inner: 0x2a303d, pants: 0x2f3747, accent: 0xf59e0b },
  cyan:     { outer: 0x11485c, trim: 0x1f7390, inner: 0x1f2f3c, pants: 0x25344a, accent: 0x00e5ff },
  crimson:  { outer: 0x611a2b, trim: 0x8c2d44, inner: 0x32222b, pants: 0x342d3b, accent: 0xff2e4c },
  ice:      { outer: 0xbac3d1, trim: 0x8b98ad, inner: 0x2b3240, pants: 0x384152, accent: 0x38bdf8 },
  olive:    { outer: 0x4a5434, trim: 0x6d7850, inner: 0xcfc7b0, pants: 0x34382a, accent: 0xf5b20b },
  sand:     { outer: 0xb89a70, trim: 0x8a6f4c, inner: 0xeae2d2, pants: 0x5a4a38, accent: 0xff7a2f },
  violet:   { outer: 0x43307a, trim: 0x6d52b4, inner: 0x2a2347, pants: 0x30284b, accent: 0xe838ff },
  sunset:   { outer: 0xb24a22, trim: 0x33405e, inner: 0xeee6d8, pants: 0x26304a, accent: 0xffc22e },
  black:    { outer: 0x1d1e23, trim: 0x34363e, inner: 0x202127, pants: 0x25262c, accent: 0xffae1f, mask: 0x17181d, maskTrim: 0x33353d, dark: 0x121317 }
};
/* La paleta del avatar, con los colores que eligió prenda por prenda encima. El ribete sale del mismo color: más claro si
   la prenda es oscura y más oscuro si es clara. Gorro y casco traen su par aparte (hat, helmet). */
const _tono = new THREE.Color(), _hacia = new THREE.Color();
const mover = (hex, k) => { _tono.setHex(hex); const { l } = _tono.getHSL(_hsl, THREE.SRGBColorSpace); return _tono.lerp(_hacia.set(l < 0.28 ? 0xffffff : 0x10121a), l < 0.28 ? k * 0.12 : k * 1.5).getHex(); };
export function paletaDe(av) {
  const base = OUTFIT_THEMES[av.outfitTheme] || OUTFIT_THEMES.noir, th = { ...base, hat: base.trim, helmet: base.outer };
  const propio = prop => (av[prop] && av[prop] !== 'auto' ? _tono.set(av[prop]).getHex() : null);
  const outer = propio('colorOuter'), inner = propio('colorInner'), pants = propio('colorPants'), mask = propio('colorMask'), head = propio('colorHead');
  if (outer !== null) Object.assign(th, { outer, trim: mover(outer, 0.26), plaid: outer, outerPropio: true });
  if (inner !== null) Object.assign(th, { inner, innerTrim: mover(inner, 0.26) }); else th.innerTrim = base.trim;
  if (pants !== null) Object.assign(th, { pants, pantsPropio: true });
  if (mask !== null) Object.assign(th, { mask, maskTrim: mover(mask, 0.30) });
  if (head !== null) th.hat = th.helmet = head;
  return th;
}
