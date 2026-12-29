/* Los grafitis de Localhost Skatepub, en inglés y con la misma mano de los de Neon (ver parque/grafitis.js). Uno por pared, con su proporción.
   Detrás de la Esquina la pared va limpia: ahí el patinador queda pegado al muro y un dibujo lo taparía. */
import * as THREE from 'three';
import { calidadBaja } from '../../base/calidad.js';
import { matDeSpray, pintarConSpray, SPRAY } from '../grafitis.js';
import { DECK_H } from '../medidas.js';
import { ponerEn } from '../piezas/taller.js';
import { M } from './materiales.js';
import { FONDO, LETRERO, PIE, RADIO, X, Z } from './trazado.js';

const { con, nube, basura, pieza, firma, calavera, boca, ojo, patin, perro, rayo, corona, equis, flecha } = SPRAY;
const C = '#19e3ff', Q = '#ff2ea6', G = '#7dff2e', J = '#ff2440', Y = '#ffe600', U = '#9b4dff', N = '#ff7a1a', B = '#f4f1ff';
const MARCAS = ['KRO', '2077', 'NULL', 'POISON', 'mute', 'RAT', '0x1F', 'x_x', 'ping', 'noise', 'hey!', '13', 'SKR', 'TOXIC', 'ha ha', 'sudo', 'BUG', '8080'];
const fondo = (w, h, n, tam, nubes, r = 330, fuerza = 0.36) => { basura(w, h, n, tam, MARCAS); nubes.forEach(([a, c]) => nube(a, h * 0.5, r, c, fuerza)); };

/* [ancho y alto en metros, píxeles de ancho, brillo, cómo se pinta]. Los que quedan detrás del patinador brillan menos */
const MURALES = {
  atras: [23.4, 2, 2560, 0.42, (w, h) => {
    fondo(w, h, 50, 70, [[300, U], [1000, Q], [1650, C], [2300, J]]);
    con(120, h * 0.56, -0.05, () => calavera({ color: C, ojos: J, luz: Y }), 76);
    pieza('PLAY IT LOUD', 640, h * 0.52, 780, h * 0.68, { colores: [B, Q, U], neon: C, volumen: '#04122e' });
    con(1130, h * 0.48, 0, () => boca({ color: G }), 100, 66);
    pieza('NO SLEEP', 1500, h * 0.53, 520, h * 0.7, { colores: [C, '#1746ff', U], neon: Q });
    con(1850, h * 0.48, 0.08, () => patin({ color: Y, rueda: C }), 68);
    pieza('RAIL RATS', 2240, h * 0.52, 540, h * 0.68, { colores: [Y, N, J], neon: U, volumen: '#210414' });
  }],
  arriba: [19, 1.35, 2048, 0.42, (w, h) => {
    fondo(w, h, 36, 56, [[300, N], [1000, U], [1700, C]], 260);
    pieza('HOME SWEET 127.0.0.1', 760, h * 0.52, 1240, h * 0.66, { colores: [B, Y, N], neon: Q, volumen: '#2a0410', baile: 0.07 });
    con(1500, h * 0.52, 0, () => corona(Y), 46); firma('no ads', 1770, h * 0.48, 76, C);
  }],
  izquierda: [13.4, 1.15, 1536, 0.42, (w, h) => {
    fondo(w, h, 30, 52, [[300, G], [800, C], [1300, Q]], 240);
    pieza('STAY ROOTED', 400, h * 0.52, 620, h * 0.66, { colores: [G, '#0f8f4a'], neon: Y, volumen: '#0b1d05' });
    con(800, h * 0.5, 0, () => ojo({ color: Q, iris: C }), 58, 48);
    pieza('BAD PACKETS', 1190, h * 0.52, 600, h * 0.64, { colores: [Q, U], neon: C, volumen: '#04122e' });
  }],
  regla: [19.4, 3.05, 2048, 0.55, (w, h) => { // la regla va encima, en neón
    fondo(w, h, 60, 60, [[160, U], [560, C], [1040, Q], [1520, U], [1920, J]], 270, 0.3);
    con(136, h * 0.48, -0.06, () => calavera({ color: Q, ojos: G, luz: C }), 90); firma('rm -rf /mess', 610, h * 0.83, 58, C, { giro: -0.02 }); firma('we mean it', 1200, h * 0.84, 58, Y, { giro: 0.02 });
    firma('sudo sweep', 900, h * 0.13, 46, G, { giro: 0, raya: false }); con(1920, h * 0.5, 0, () => perro({ color: C, ojos: Q }), 94); con(1592, h * 0.84, 0, () => equis(J), 24);
  }],
  tubo: [12.6, 1.85, 1536, 0.62, (w, h) => {
    fondo(w, h, 34, 52, [[230, J], [760, N], [1280, U]], 250, 0.42);
    con(142, h * 0.46, 0, () => perro({ color: J, ojos: Y }), 84);
    pieza('LOST SIGNAL', 720, h * 0.52, 830, h * 0.66, { colores: [C, '#2b5bff', U], neon: G, volumen: '#04142a', baile: 0.13 });
    con(1330, h * 0.55, 0.06, () => calavera({ color: G, ojos: Q, luz: C }), 78);
  }],
  dj: [7.2, 2.95, 768, 0.6, (w, h) => { fondo(w, h, 16, 46, [[230, Q], [580, C]], 230, 0.42); pieza('LOUD IS LAW', w * 0.5, h * 0.30, 680, h * 0.36, { colores: [B, C, '#1f4bff'], neon: Q, volumen: '#22042e', baile: 0.12 }); }],
  expulsados: [17, 2.95, 1792, 0.5, (w, h) => {
    fondo(w, h, 46, 46, [[220, J], [780, U], [1340, Q], [1680, C]], 240, 0.3);
    pieza('BANNED', 300, h * 0.36, 480, h * 0.44, { colores: [Y, N, J], neon: Q, volumen: '#2a0410' }); firma('left a mess', 300, h * 0.80, 60, B, { giro: -0.03 }); con(1680, h * 0.5, 0.05, () => boca({ color: J, lengua: Q }), 92, 68);
  }],
  curvaAtras: [21, 2.75, 2560, 0.5, (w, h) => {
    fondo(w, h, 50, 72, [[260, J], [920, U], [1580, C], [2260, Q]], 340);
    pieza('GRIND THE EDGE', 820, h * 0.55, 1250, h * 0.56, { colores: [Y, N, J], neon: Q, volumen: '#2a0410', baile: 0.09 });
    con(1640, h * 0.55, 0.05, () => calavera({ color: C, ojos: Y, luz: Q }), 100);
    pieza('NO REBOOT', 2080, h * 0.55, 640, h * 0.56, { colores: [C, '#2b5bff', U], neon: G, volumen: '#04142a', baile: 0.14 }); con(2460, h * 0.5, 0.12, () => rayo(Y), 76);
  }],
  curvaArriba: [17, 2.1, 1792, 0.5, (w, h) => {
    fondo(w, h, 36, 52, [[210, N], [840, Q], [1540, U]], 240);
    pieza('NO GHOSTS HERE', 740, h * 0.55, 1060, h * 0.58, { colores: [B, G, '#0c9a55'], neon: U, volumen: '#160330' }); con(1500, h * 0.55, 0, () => ojo({ color: J, iris: Y }), 78, 64);
  }],
  curvaAdelante: [30, 2.75, 2560, 0.5, (w, h) => {
    fondo(w, h, 50, 60, [[250, C], [920, G], [1600, U], [2250, J]], 300, 0.34);
    pieza('SKATE LOUD', 640, h * 0.55, 920, h * 0.6, { colores: [C, '#1746ff', U], neon: Q }); con(1270, h * 0.5, 0, () => perro({ color: N, ojos: G }), 84);
    pieza('LEAVE CLEAN', 1900, h * 0.55, 960, h * 0.6, { colores: [B, Q, U], neon: C, volumen: '#04122e' });
  }],
  fondoBowl: [5, 5, 768, 0.5, (w, h) => { nube(w / 2, h / 2, 345, U, 0.4); con(w / 2, h * 0.5, -0.1, () => calavera({ color: C, ojos: J, luz: Q }), 216); }],
  piso: [4.4, 2.2, 512, 0.5, (w, h) => { nube(w / 2, h / 2, 176, J, 0.35); firma('no wifi', w / 2, h * 0.46, 148, Y, { ancho: 466 }); }],
  flecha: [4.6, 2.3, 512, 0.5, (w, h) => { nube(w / 2, h / 2, 176, C, 0.35); con(w / 2, h * 0.36, 0, () => flecha(G), 126, 74); firma('drop in', w / 2, h * 0.8, 74, Q, { raya: false }); }],
  edificioA: [7, 9, 640, 0.6, (w, h) => { nube(w / 2, h * 0.4, 325, Q, 0.4); nube(w / 2, h * 0.8, 260, C, 0.3); con(w / 2, h * 0.4, -0.05, () => calavera({ color: C, ojos: Q, luz: Y }), 218); pieza('PING', w / 2, h * 0.85, 540, h * 0.2, { colores: [B, Q], neon: C }); }],
  edificioB: [8, 8, 640, 0.6, (w, h) => { nube(w / 2, h * 0.4, 325, U, 0.4); con(w / 2, h * 0.4, 0, () => ojo({ color: G, iris: Q }), 230, 200); pieza('NULL', w / 2, h * 0.84, 512, h * 0.22, { colores: [G, C], neon: U }); }],
  edificioC: [8, 8, 640, 0.6, (w, h) => { nube(w / 2, h * 0.4, 325, J, 0.4); con(w / 2, h * 0.42, 0, () => perro({ color: N, ojos: G }), 230); pieza('ROOT', w / 2, h * 0.86, 500, h * 0.2, { colores: [Y, J], neon: Q }); }]
};
function material(id, i) {
  const [ancho, alto, w, brillo, pintar] = MURALES[id], m = matDeSpray(pintarConSpray(w, Math.round(w * alto / ancho), pintar, 7919 + i * 977, calidadBaja() ? 0.5 : 1), brillo);
  m.userData.brillo = brillo;
  M.murales.push(m);
  return m;
}
// Un mural que sigue la curva de un quarter, del pie casi hasta el hilo de neón. dir: hacia dónde sube (-1 al fondo, 1 adelante)
function enCurva(xa, xb, pie, dir, base, alto) {
  const n = 14, desde = 0.12, fin = Math.acos(1 - alto / RADIO) * 0.90, pos = [], uv = [], nor = [], caras = [], R = RADIO - 0.012;
  for (let i = 0; i <= n; i++) {
    const a = desde + (fin - desde) * i / n;
    for (const [x, u] of [[xa, 0], [xb, 1]]) { pos.push(X(x), base + RADIO - R * Math.cos(a), Z(pie + dir * R * Math.sin(a))); uv.push(u, i / n); nor.push(0, Math.cos(a), -dir * Math.sin(a)); }
  }
  for (let i = 0; i < n; i++) { const k = i * 2; caras.push(k, k + 1, k + 3, k, k + 3, k + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(caras);
  return g;
}
export function armarMurales(g) {
  const poner = ponerEn(g), H = Math.PI / 2, orden = Object.keys(MURALES), mat = id => material(id, orden.indexOf(id));
  const pega = (id, x, y, z, op = {}) => { const [w, h] = MURALES[id]; poner(new THREE.PlaneGeometry(w, h), mat(id), X(x), y, Z(z), op).renderOrder = 1; };
  pega('atras', 16.6, 3.14, 0.03); pega('arriba', 46.4, 3.5, 0.03); pega('izquierda', 0.03, 2.6, 12.6, { ry: H });
  pega('regla', 0.05, 1.57, 29.65, { ry: H }); pega('tubo', 6.5, 0.98, 19.64); pega('dj', (LETRERO.x0 + LETRERO.x1) / 2, 1.55, PIE + 0.02); pega('expulsados', 55.96, 1.55, 26.75, { ry: -H });
  poner(enCurva(6.4, 27.4, PIE, -1, 0, 2), mat('curvaAtras')).renderOrder = 1; poner(enCurva(38, 55, PIE, -1, DECK_H, 1.5), mat('curvaArriba')).renderOrder = 1;
  poner(enCurva(51, 21, FONDO - PIE, 1, 0, 2), mat('curvaAdelante')).renderOrder = 1;
  pega('fondoBowl', 8.9, -1.49, 30.6, { rx: -H }); pega('piso', 31.2, 0.01, 31.5, { rx: -H }); pega('flecha', 20.6, 0.01, 32.6, { rx: -H });
  pega('edificioA', 12.6, 9.6, -2.05); pega('edificioB', -8.7, 11.8, 14, { ry: H }); pega('edificioC', 63.6, 12.4, 24, { ry: -H });
}
