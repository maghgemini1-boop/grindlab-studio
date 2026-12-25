// Materiales de ropa, piel y patines; paletas de ropa
import * as THREE from 'three';

// FrontSide por defecto para mallas cerradas; DoubleSide solo en telas/superficies abiertas
export const charMat = (color, roughness = 0.7, metalness = 0.08, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: 1.0, side: THREE.FrontSide, ...extra });

export const parkaMat = charMat(0x171a23, 0.62, 0.10, { side: THREE.DoubleSide });
export const parkaPlainMat = charMat(0x171a23, 0.62, 0.10, { side: THREE.DoubleSide }); // bolsillos, cuellos y capucha
export const parkaSleeveMat = charMat(0x171a23, 0.62, 0.10);
export const parkaTrimMat = charMat(0x222734, 0.52, 0.20, { side: THREE.DoubleSide });
export const parkaCuffMat = charMat(0x222734, 0.60, 0.12);
export const teeMat = charMat(0x0b0c10, 0.90, 0.0);
export const teeStrapMat = charMat(0x0b0c10, 0.90, 0.0, { side: THREE.DoubleSide });
export const innerAccentMat = charMat(0x161a24, 0.78, 0.06);
export const pantsMat = charMat(0x12141b, 0.82, 0.04);
export const seatMat = charMat(0x12141b, 0.82, 0.04, { side: THREE.DoubleSide });
export const sockMat = charMat(0xd6dae2, 0.90, 0.0);
export const maskMat = charMat(0x15171f, 0.88, 0.02, { side: THREE.DoubleSide });
export const hairMat = charMat(0x15161f, 0.52, 0.04, { side: THREE.DoubleSide });
export const hatMat = charMat(0x222734, 0.84, 0.04, { side: THREE.DoubleSide });
export const helmetMat = charMat(0x222734, 0.24, 0.25, { side: THREE.DoubleSide });
export const paleSkinMat = charMat(0xd6b9af, 0.66, 0.0);
export const palmMat = charMat(0xd6b9af, 0.70, 0.0);
export const fingerMat = charMat(0xd6b9af, 0.70, 0.0);
export const blackNailMat = charMat(0x050608, 0.20, 0.45);
export const darkAccentMat = charMat(0x1a1f2b, 0.50, 0.26);
export const hardwareMetalMat = charMat(0x94a3b8, 0.24, 0.90, { side: THREE.DoubleSide });
export const neonAccentMat = charMat(0x00e5ff, 0.24, 0.30, { emissive: 0x00e5ff, emissiveIntensity: 1.25, side: THREE.DoubleSide });
export const clearLensMat = new THREE.MeshStandardMaterial({ color: 0xbfd4e8, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.20, side: THREE.DoubleSide });
export const darkLensMat = charMat(0x0a0c14, 0.08, 0.65, { side: THREE.DoubleSide });
export const visorGlassMat = new THREE.MeshStandardMaterial({
  color: 0x082032, emissive: 0x00e5ff, emissiveIntensity: 0.40,
  roughness: 0.12, metalness: 0.85, transparent: true, opacity: 0.42, side: THREE.DoubleSide
});
// Materiales compartidos personalizables para ambos patines (bota, cuff, broche, cordones, frame, ruedas)
export const skateBootMat   = new THREE.MeshStandardMaterial({ color: 0x0e1118, roughness: 0.36, metalness: 0.28, envMapIntensity: 1.25 });
export const skateCuffMat   = new THREE.MeshStandardMaterial({ color: 0x181e2c, roughness: 0.34, metalness: 0.36, envMapIntensity: 1.35 });
export const skateBuckleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.26, metalness: 0.56, envMapIntensity: 1.40 });
export const skateLacesMat  = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.72, metalness: 0.06, envMapIntensity: 0.90 });
export const skateFrameMat  = new THREE.MeshStandardMaterial({ color: 0x1c2331, roughness: 0.32, metalness: 0.48, envMapIntensity: 1.35 });
export const skateWheelMat  = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.08, envMapIntensity: 1.05 });

// Texturas procedurales en Canvas para prendas gráficas y cubrebocas (cero assets externos)
function createBandanaTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f121a';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(226,232,240,0.75)';
  ctx.lineWidth = 3;
  // Patrón street paisley / geométrico simétrico en el frente de la bandana
  ctx.beginPath();
  ctx.moveTo(20, 40); ctx.lineTo(128, 128); ctx.lineTo(236, 40);
  ctx.moveTo(45, 70); ctx.lineTo(128, 152); ctx.lineTo(211, 70);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0,229,255,0.68)';
  ctx.lineWidth = 2.5;
  for (let r = 14; r <= 34; r += 10) {
    ctx.beginPath(); ctx.arc(128, 118, r, 0, Math.PI * 2); ctx.stroke();
  }
  for (let i = -3; i <= 3; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#e2e8f0' : '#00e5ff';
    ctx.beginPath(); ctx.arc(128 + i * 26, 56 + Math.abs(i) * 8, 3.2, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNeonMaskTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#090b12';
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

const bandanaTex = createBandanaTexture();
export const bandanaMat = charMat(0xffffff, 0.84, 0.04, { map: bandanaTex, side: THREE.DoubleSide });
const neonMaskTex = createNeonMaskTexture();
export const neonMaskMat = charMat(0xffffff, 0.55, 0.14, {
  map: neonMaskTex, emissive: 0xffffff, emissiveMap: neonMaskTex, emissiveIntensity: 0.95, side: THREE.DoubleSide
});

export const OUTFIT_THEMES = {
  noir:     { outer: 0x1f2433, trim: 0x3a4359, inner: 0x2a2e3a, pants: 0x1b1f2a, accent: 0x00e5ff },
  graphite: { outer: 0x3a4558, trim: 0x59677f, inner: 0x20252f, pants: 0x272e3b, accent: 0xf59e0b },
  cyan:     { outer: 0x11485c, trim: 0x1f7390, inner: 0x18242e, pants: 0x1a2432, accent: 0x00e5ff },
  crimson:  { outer: 0x611a2b, trim: 0x8c2d44, inner: 0x241a20, pants: 0x211d25, accent: 0xff2e4c },
  ice:      { outer: 0xbac3d1, trim: 0x8b98ad, inner: 0x2b3240, pants: 0x384152, accent: 0x38bdf8 },
  olive:    { outer: 0x4a5434, trim: 0x6d7850, inner: 0xcfc7b0, pants: 0x34382a, accent: 0xf5b20b },
  sand:     { outer: 0xb89a70, trim: 0x8a6f4c, inner: 0xeae2d2, pants: 0x5a4a38, accent: 0xff7a2f },
  violet:   { outer: 0x43307a, trim: 0x6d52b4, inner: 0x1d1830, pants: 0x241e38, accent: 0xe838ff },
  sunset:   { outer: 0xb24a22, trim: 0x33405e, inner: 0xeee6d8, pants: 0x26304a, accent: 0xffc22e }
};
