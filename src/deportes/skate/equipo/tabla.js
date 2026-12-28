/* La tabla: madera curva con cóncavo, canto en capas, lija, dibujo por debajo (dibujos.js), ejes y ruedas que giran. Medidas en
   motor/medidas.js. Es igual por los dos lados: así un shove-it, que la deja al revés, empalma con la vuelta siguiente. */
import * as THREE from 'three';
import { contornear } from '../../../comun/avatar/cel.js';
import { charMat } from '../../../comun/avatar/materiales.js';
import { newCanvas } from '../../../comun/avatar/telas.js';
import { scene } from '../../../comun/parque/escena.js';
import { mergeDirectMeshes } from '../../../comun/util/mallas.js';
import { createSurface } from '../../../comun/util/superficies.js';
import { ANCHO, EJE_MEDIO, EJE_Y, EJE_Z, GROSOR, LARGO, lijaEn, RUEDA, RUEDA_ANCHO, RUEDA_X, TUBO, VIENTRE } from '../motor/medidas.js';
import { coloresDe, pintarDibujo } from './dibujos.js';
import { crearPaleta, mezcla } from '../../../comun/avatar/paleta.js';

const PIEZA = { borde: 0.40, relleno: 1 }, VUELTA = Math.PI * 2;
const lienzo = (w, h) => { const [c, ctx] = newCanvas(w, h), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { ctx, t, w, h }; };

/* MADERA. Una sola textura: a la izquierda el dibujo de abajo, a la derecha las capas del canto */
const DIBUJO = 224, pinta = lienzo(256, 1024), arena = lienzo(128, 512);
// Por debajo casi no llega luz: lleva bastante luz propia, para que el dibujo se lea en el aire
const maderaMat = charMat(0xffffff, 0.45, 0.05, { ...PIEZA, piso: 0.42, borde: 0.22, enfoque: 0.6, map: pinta.t }), lijaMat = charMat(0x20242f, 0.95, 0, { ...PIEZA, piso: 0.16, borde: 0.28, map: arena.t });

const R = ANCHO / 2, CENTRO = LARGO / 2 - R, CONCAVO = 0.0035, BISEL = 0.006;
// Filas, de la cola a la nariz: [largo en la parte recta, ángulo en la punta redonda]
const MEDIA = [[0, 0], [0.14, 0], [0.25, 0], [0.275, 0], ...Array.from({ length: 10 }, (_, i) => [CENTRO, i / 9 * Math.PI / 2])];
const FILAS = [...MEDIA.slice(1).reverse().map(([a, t]) => [a, t, -1]), ...MEDIA.map(([a, t]) => [a, t, 1])];
/* Punto de la madera: d = cuánto se mete desde el borde, x de -1 a 1, alto desde la lija */
const _p = new THREE.Vector3();
function punto([recto, t, lado], x, d, alto) {
  const ancho = (R - d) * Math.cos(t), a = lado * (recto + (R - d) * Math.sin(t)), en = x * ancho;
  return _p.set(en, lijaEn(a) + CONCAVO * Math.pow(en / R, 2) + alto, a);
}
// Columnas del corte: por abajo de lado a lado, y el canto de cada lado. [x, d, alto, capa]: capa de 0 a 1 en el canto, o null si es dibujo
const CANTO = [[BISEL, -GROSOR, 0], [0.0012, -GROSOR + 0.0014, 0.1], [0, -GROSOR + 0.0035, 0.3], [0, -0.0035, 0.7], [0.0012, -0.0014, 0.9], [BISEL, 0, 1]];
const ABAJO = [-1, -0.5, 0, 0.5, 1].map(x => [x, BISEL, -GROSOR, null]);
const deCanto = lado => CANTO.map(([d, alto, capa]) => [lado, d, alto, capa]);
const CORTE = [...deCanto(-1).reverse(), ...ABAJO, ...deCanto(1)];

const cuerpo = createSurface(CORTE.length - 1, FILAS.length - 1, maderaMat, (u, v) => { const [x, d, alto] = CORTE[Math.round(u * (CORTE.length - 1))]; return punto(FILAS[Math.round(v * (FILAS.length - 1))], x, d, alto); });
{
  const { position, uv } = cuerpo.geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    const capa = CORTE[i % CORTE.length][3], v = position.getZ(i) / LARGO + 0.5;
    uv.setXY(i, capa === null ? (position.getX(i) / ANCHO + 0.5) * DIBUJO / pinta.w : (DIBUJO + 6 + capa * 22) / pinta.w, v);
  }
}
soldar(cuerpo.geometry);
// Donde dos columnas caen en el mismo lugar (el dibujo termina y parte el canto), comparten la normal: así no se nota la unión
function soldar(geo) {
  const { position, normal } = geo.attributes, juntos = new Map(), n = new THREE.Vector3(), clave = i => [position.getX(i), position.getY(i), position.getZ(i)].map(x => Math.round(x * 1e5)).join();
  for (let i = 0; i < position.count; i++) { const k = clave(i); if (!juntos.has(k)) juntos.set(k, new THREE.Vector3()); juntos.get(k).add(n.fromBufferAttribute(normal, i)); }
  for (let i = 0; i < position.count; i++) { n.copy(juntos.get(clave(i))).normalize(); normal.setXYZ(i, n.x, n.y, n.z); }
}
const lija = createSurface(6, FILAS.length - 1, lijaMat, (u, v) => punto(FILAS[Math.round(v * (FILAS.length - 1))], 1 - 2 * u, BISEL, 0.0006));
cuerpo.castShadow = cuerpo.receiveShadow = lija.receiveShadow = true;
lija.castShadow = false;
contornear(cuerpo);

// Cuánta luz recibe la madera: 1 es lo normal. De cerca y bien iluminada, menos, o los colores salen lavados
export const alumbrarMadera = k => maderaMat.color.setScalar(k);
function pintarMadera({ tabla, dibujo }) {
  const { ctx, t, w, h } = pinta, { dos } = coloresDe(tabla), arce = '#f2d29c', veta = '#c8935a';
  pintarDibujo(ctx, dibujo, tabla, DIBUJO, h);
  ctx.fillStyle = arce;
  ctx.fillRect(DIBUJO, 0, w - DIBUJO, h);
  [[9, 4, veta], [15, 5, dos], [22, 4, veta]].forEach(([x, ancho, color]) => { ctx.fillStyle = color; ctx.fillRect(DIBUJO + x, 0, ancho, h); });
  t.needsUpdate = true;
}
// Lija: gris con grano, que se tiñe con el color elegido
{
  const { ctx, w, h } = arena;
  ctx.fillStyle = '#d8d8d8';
  ctx.fillRect(0, 0, w, h);
  let azar = 7;
  for (let i = 0; i < 2600; i++) {
    azar = (azar * 16807) % 2147483647;
    ctx.fillStyle = i % 2 ? '#ffffff' : '#a9a9a9';
    const x = azar % w, y = Math.floor(azar / w) % h;
    ctx.fillRect(x, y, 1, 1);
    ctx.fillRect(w - 1 - x, h - 1 - y, 1, 1);
  }
}

/* EJES Y RUEDAS */
const fierros = crearPaleta(['fierro', 'sombra', 'goma'], 0.30, 0.45, { ...PIEZA, piso: 0.20 }), rodado = crearPaleta(['rueda', 'nucleo', 'marca'], 0.35, 0.05, { ...PIEZA, piso: 0.22 });
const PERFIL = [[0.0105, 0.0135], [0.0195, 0.0160], [0.0240, 0.0140], [RUEDA, 0.0095], [RUEDA, -0.0095], [0.0240, -0.0140], [0.0195, -0.0160], [0.0105, -0.0135]].map(([r, y]) => new THREE.Vector2(r, y * RUEDA_ANCHO / 0.032)).reverse();
const acostado = (radio, largo, lados) => new THREE.CylinderGeometry(radio, radio, largo, lados).rotateZ(Math.PI / 2);
function hangar() { // el cuerpo del eje: ancho abajo, angosto donde se une a la base
  const forma = new THREE.Shape([[-0.060, -0.011], [0.060, -0.011], [0.060, 0.010], [0.022, 0.029], [-0.022, 0.029], [-0.060, 0.010]].map(p => new THREE.Vector2(...p)));
  return new THREE.ExtrudeGeometry(forma, { depth: 0.018, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.004, bevelSegments: 1 }).translate(0, 0, -0.009);
}
// lado: 1 = adelante, -1 = atrás. El de atrás es el de adelante dado vuelta
function crearEje(lado) {
  const eje = new THREE.Group(), ruedas = new THREE.Group(), alto = VIENTRE - EJE_Y;
  const pieza = (en, paleta, color, geo) => { const m = new THREE.Mesh(paleta.de(color, geo), paleta.mat); m.castShadow = true; en.add(m); };
  eje.position.set(0, EJE_Y, lado * EJE_Z);
  pieza(eje, fierros, 'fierro', acostado(TUBO, EJE_MEDIO * 2, 10));
  pieza(eje, fierros, 'fierro', hangar());
  pieza(eje, fierros, 'sombra', acostado(0.0045, (RUEDA_X + RUEDA_ANCHO / 2 + 0.005) * 2, 6)); // la punta del perno asoma por la rueda
  pieza(eje, fierros, 'fierro', new THREE.BoxGeometry(0.054, 0.009, 0.082).translate(0, alto - 0.0045, 0));
  pieza(eje, fierros, 'goma', new THREE.CylinderGeometry(0.016, 0.018, 0.018, 10).rotateX(-lado * 0.35).translate(0, 0.034, -lado * 0.012));
  mergeDirectMeshes(eje);
  contornear(eje.children[0]);
  for (const x of [-RUEDA_X, RUEDA_X]) {
    pieza(ruedas, rodado, 'rueda', new THREE.LatheGeometry(PERFIL, 18).rotateZ(Math.PI / 2).translate(x, 0, 0));
    pieza(ruedas, rodado, 'nucleo', acostado(0.0115, RUEDA_ANCHO - 0.001, 10).translate(x, 0, 0));
    // Una marca fuera de centro: es lo que deja ver que la rueda gira
    pieza(ruedas, rodado, 'marca', new THREE.BoxGeometry(RUEDA_ANCHO + 0.0012, 0.0055, 0.011).translate(x, 0.0170, 0));
  }
  mergeDirectMeshes(ruedas);
  contornear(ruedas.children[0]);
  eje.add(ruedas);
  eje.userData.ruedas = ruedas;
  return eje;
}

const root = new THREE.Group();
export const tabla = { root, ejeDel: crearEje(1), ejeTras: crearEje(-1) };
root.add(cuerpo, lija, tabla.ejeDel, tabla.ejeTras);
scene.add(root);

export function ponerTabla({ pos, quat, avance }) {
  root.position.copy(pos);
  root.quaternion.copy(quat);
  tabla.ejeDel.userData.ruedas.rotation.x = tabla.ejeTras.userData.ruedas.rotation.x = (avance / RUEDA) % VUELTA;
}
export function pintarTabla(colores) {
  const { dos } = coloresDe(colores.tabla), rueda = colores.ruedas;
  pintarMadera(colores);
  lijaMat.color.set(colores.lija);
  fierros.pintar({ fierro: colores.ejes, sombra: mezcla(colores.ejes, '#07060f', 0.5), goma: dos });
  rodado.pintar({ rueda, nucleo: mezcla(rueda, '#07060f', 0.72), marca: mezcla(rueda, dos, 0.85) });
}
