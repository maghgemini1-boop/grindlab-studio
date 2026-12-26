// Materiales de Wireless Skyhood: piedra clara, mármol negro, metal champaña, vidrio, agua y madera
import * as THREE from 'three';
import { createGlowTexture } from '../texturas.js';
import { azar, entre } from './taller.js';

function lienzo(w, h, pintar, { color = true, repetir = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  pintar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
// Pinta algo que cruza el borde también del otro lado, para que la textura calce al repetirse
const envolver = (x, w, h, dibujar) => [-1, 0, 1].forEach(a => [-1, 0, 1].forEach(b => { x.save(); x.translate(a * w, b * h); dibujar(); x.restore(); }));
function manchas(x, w, h, cuantas, r0, r1, colores) {
  for (let i = 0; i < cuantas; i++) {
    const a = azar() * w, b = azar() * h, r = entre(r0, r1), color = colores[i % colores.length];
    envolver(x, w, h, () => {
      const g = x.createRadialGradient(a, b, 0, a, b, r);
      g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2);
    });
  }
}
function vetas(x, w, h, cuantas, color, grueso, quiebre) {
  for (let i = 0; i < cuantas; i++) {
    let a = azar() * w, b = azar() * h, dir = entre(0.35, 1.0);
    const pts = [[a, b]];
    for (let k = 0; k < 26; k++) { dir += entre(-quiebre, quiebre); a += Math.cos(dir) * w * 0.045; b += Math.sin(dir) * h * 0.045; pts.push([a, b]); }
    const ancho = entre(0.4, 1) * grueso, alfa = entre(0.25, 1);
    envolver(x, w, h, () => {
      x.strokeStyle = color; x.globalAlpha = alfa; x.lineWidth = ancho; x.lineJoin = 'round';
      x.beginPath(); pts.forEach(([c, d]) => x.lineTo(c, d)); x.stroke(); x.globalAlpha = 1;
    });
  }
}
// Veta de mármol: trazo quebrado que cambia de grosor, se apaga y echa ramas finas
function grieta(x, w, h, cuantas, rgb, alfa, grueso) {
  for (let i = 0; i < cuantas; i++) {
    const rumbo = 0.75 + entre(-0.22, 0.22), trazos = [];
    const caminar = (a, b, dir, pasos, g, fuerza) => {
      for (let k = 0; k < pasos; k++) {
        const d = dir + entre(-0.62, 0.62), l = entre(7, 26), c = a + Math.cos(d) * l, e = b + Math.sin(d) * l, f = Math.sin(Math.PI * (k + 0.5) / pasos);
        trazos.push([a, b, c, e, g * (0.25 + 0.75 * f) * entre(0.6, 1.3), fuerza * f * entre(0.45, 1)]);
        a = c; b = e;
        if (g > 1 && azar() > 0.90) caminar(a, b, dir + entre(-1.1, 1.1), 9, g * 0.45, fuerza * 0.6);
      }
    };
    caminar(azar() * w, azar() * h, rumbo, Math.round(entre(24, 60)), grueso, alfa);
    envolver(x, w, h, () => trazos.forEach(([a, b, c, d, g, f]) => {
      x.strokeStyle = `rgba(${rgb},${f})`; x.lineWidth = g; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke();
      if (g > 1.4) { x.strokeStyle = `rgba(${rgb},${f * 0.16})`; x.lineWidth = g * 6; x.stroke(); }
    }));
  }
}
const grano = (x, w, h, cuantos, claro, oscuro) => {
  for (let i = 0; i < cuantos; i++) { x.fillStyle = i % 2 ? claro : oscuro; x.fillRect(azar() * w, azar() * h, 1 + (i % 5 === 0), 1 + (i % 7 === 0)); }
};

// Se llenan la primera vez que alguien sube: así la página no parte más lenta
export const M = {}, G = {};
export let resplandor = null;
export function prepararMateriales() {
  const T_PISO = lienzo(1024, 1024, (x, w, h) => { // 4 losas grandes, con junta fina
    const tonos = ['#8e959e', '#949aa3', '#898f99', '#91979f'];
    for (let i = 0; i < 4; i++) { x.fillStyle = tonos[i]; x.fillRect((i % 2) * 512, Math.floor(i / 2) * 512, 512, 512); }
    manchas(x, w, h, 40, 60, 190, ['rgba(255,255,255,0.03)', 'rgba(30,36,50,0.04)']);
    grano(x, w, h, 14000, 'rgba(255,255,255,0.09)', 'rgba(20,24,34,0.12)');
    x.fillStyle = 'rgba(24,28,38,0.78)';
    [0, 512].forEach(p => { x.fillRect(p, 0, 4, h); x.fillRect(0, p, w, 4); });
    x.fillStyle = 'rgba(255,255,255,0.14)';
    [4, 516].forEach(p => { x.fillRect(p, 0, 1.5, h); x.fillRect(0, p, w, 1.5); });
  });
  const T_PISO_BRILLO = lienzo(512, 512, (x, w, h) => { // pulido parejo, con zonas un poco más opacas
    x.fillStyle = 'rgb(150,150,150)'; x.fillRect(0, 0, w, h);
    manchas(x, w, h, 26, 40, 130, ['rgba(110,110,110,0.22)', 'rgba(190,190,190,0.18)']);
    x.fillStyle = 'rgb(240,240,240)'; [0, 256].forEach(p => { x.fillRect(p, 0, 3, h); x.fillRect(0, p, w, 3); });
  }, { color: false });
  const T_PIEDRA = lienzo(512, 512, (x, w, h) => {
    x.fillStyle = '#c3c6cb'; x.fillRect(0, 0, w, h);
    manchas(x, w, h, 26, 40, 150, ['rgba(255,255,255,0.05)', 'rgba(90,98,115,0.04)']);
    vetas(x, w, h, 6, 'rgba(120,128,145,0.12)', 1.6, 0.28);
    grano(x, w, h, 6000, 'rgba(255,255,255,0.10)', 'rgba(60,66,80,0.09)');
  });
  const T_MARMOL = lienzo(1024, 1024, (x, w, h) => {
    x.fillStyle = '#11131a'; x.fillRect(0, 0, w, h);
    manchas(x, w, h, 22, 90, 260, ['rgba(70,80,105,0.14)', 'rgba(0,0,0,0.30)']);
    grieta(x, w, h, 5, '225,230,240', 0.50, 2.6);
    grieta(x, w, h, 9, '190,200,218', 0.20, 1.1);
    grieta(x, w, h, 3, '222,184,120', 0.55, 1.5);
  });
  const T_MADERA = lienzo(512, 512, (x, w, h) => {
    for (let i = 0; i < 4; i++) {
      x.fillStyle = ['#8a5f3e', '#7d5436', '#926746', '#835a3a'][i]; x.fillRect(0, i * 128, w, 128);
      for (let k = 0; k < 34; k++) { x.fillStyle = k % 2 ? 'rgba(40,22,12,0.16)' : 'rgba(255,214,170,0.08)'; x.fillRect(0, i * 128 + azar() * 128, w, 1 + azar() * 2); }
      x.fillStyle = 'rgba(18,10,8,0.8)'; x.fillRect(0, i * 128, w, 5);
    }
  });
  const T_HOJAS = lienzo(256, 256, (x, w, h) => { // agujas en ramilletes, con sombra entre medio
    x.fillStyle = '#3a4a3c'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) {
      const a = azar() * w, b = azar() * h, luz = i / 1500, l = entre(5, 12), d = azar() * 6.3;
      x.strokeStyle = `rgba(${Math.round(70 + 150 * luz)},${Math.round(90 + 160 * luz)},${Math.round(75 + 110 * luz)},0.75)`; x.lineWidth = 1.5;
      envolver(x, w, h, () => { for (let k = -1; k <= 1; k++) { x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(d + k * 0.5) * l, b + Math.sin(d + k * 0.5) * l); x.stroke(); } });
    }
  });
  const T_ONDAS = lienzo(256, 256, (x, w, h) => { // relieve del agua
    x.fillStyle = '#808080'; x.fillRect(0, 0, w, h);
    manchas(x, w, h, 90, 10, 34, ['rgba(255,255,255,0.30)', 'rgba(0,0,0,0.30)']);
  }, { color: false });

  const material = (op, metros) => { const m = new THREE.MeshStandardMaterial(op); if (metros) m.userData.metros = metros; return m; };
  const luz = color => new THREE.MeshBasicMaterial({ color });
  Object.assign(M, {
    piso: material({ map: T_PISO, color: 0x3c414d, roughnessMap: T_PISO_BRILLO, roughness: 1.12, metalness: 0.06, envMapIntensity: 1.0 }, 4.8),
    piedra: material({ map: T_PIEDRA, color: 0x70747f, roughness: 0.62, metalness: 0.03, envMapIntensity: 0.9 }, 3.2),
    marmol: material({ map: T_MARMOL, roughness: 0.33, metalness: 0.12, envMapIntensity: 1.25 }, 2.6),
    madera: material({ map: T_MADERA, color: 0xb0a49c, roughness: 0.62, metalness: 0.02 }, 0.64),
    lamina: material({ color: 0x20242e, roughness: 0.36, metalness: 0.30, envMapIntensity: 1.2 }), // superficie de los quarters
    champana: material({ color: 0xe2c08c, metalness: 0.96, roughness: 0.20, envMapIntensity: 1.7 }),
    acero: material({ color: 0xdfe5ee, metalness: 0.96, roughness: 0.14, envMapIntensity: 1.65 }),
    grafito: material({ color: 0x1a1d25, metalness: 0.62, roughness: 0.42 }),
    negro: material({ color: 0x08090d, metalness: 0.35, roughness: 0.10, envMapIntensity: 1.3 }), // vidrio negro
    vidrio: new THREE.MeshStandardMaterial({ color: 0xbfd6ea, metalness: 0.2, roughness: 0.04, transparent: true, opacity: 0.13, envMapIntensity: 1.8, depthWrite: false, side: THREE.DoubleSide }),
    agua: material({ color: 0x072330, roughness: 0.16, metalness: 0.5, envMapIntensity: 2.2, bumpMap: T_ONDAS, bumpScale: 2.2, emissive: 0x0b5563, emissiveIntensity: 0.55 }, 3.4),
    hojas: material({ map: T_HOJAS, color: 0x4f7a55, roughness: 0.95 }, 0.7),
    hojasClaras: material({ map: T_HOJAS, color: 0x7d9c68, roughness: 0.95 }, 0.55),
    tronco: material({ color: 0x3a2c25, roughness: 0.95 }),
    tierra: material({ color: 0x15171a, roughness: 1 }),
    cuero: material({ color: 0x35241c, roughness: 0.82, metalness: 0.0, envMapIntensity: 0.5 }),
    calida: luz(0xffd3a0), fria: luz(0xdcecff), blanca: luz(0xffffff)
  });
  M.vidrio.userData.unir = true;
  M.agua.userData.ondas = T_ONDAS;

  // Luz que se derrama sobre el piso: sin luces de verdad, para que no pese en celular
  const T_DERRAME = createGlowTexture('rgba(255,255,255,0.75)', 'rgba(255,255,255,0.24)');
  const T_FRANJA = lienzo(128, 64, (x, w, h) => { // se apaga hacia los lados y en las puntas; pareja a lo largo
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) {
      const punta = Math.min(1, Math.min(i, w - 1 - i) / 12), lado = 1 - Math.abs(j / (h - 1) - 0.5) * 2;
      x.fillStyle = `rgba(255,255,255,${(0.85 * lado * punta * punta * (3 - 2 * punta)).toFixed(3)})`; x.fillRect(i, j, 1, 1);
    }
  }, { repetir: false });
  resplandor = (color, opacity, franja = false) => {
    const m = new THREE.MeshBasicMaterial({ map: franja ? T_FRANJA : T_DERRAME, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    m.userData.unir = true;
    return m;
  };
  Object.assign(G, { calido: resplandor(0xffa552, 0.42), suave: resplandor(0xffb068, 0.24), frio: resplandor(0xa9d2ff, 0.22), franja: resplandor(0xff9a45, 0.36, true) });
}
