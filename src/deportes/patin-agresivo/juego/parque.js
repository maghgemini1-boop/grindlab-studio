/* Dibuja el parque del juego a partir de plano.js y terreno.js, con los materiales, rayados y focos de Neon Concrete Oasis. Esconde el parque del visor, que es más chico.
   Todo lo quieto queda unido en pocas mallas, para que no pese en el teléfono. */
import * as THREE from 'three';
import { rainLines, vapor } from '../../../comun/efectos/clima.js';
import { angleTrimMat, copingMat, ledgeBodyMat } from '../../../comun/parque/cajon-y-baranda.js';
import { addFloodlightPole, darkSteelMat, groundPoolCyan, groundPoolPink, parkConcreteMat, parkSteelMat } from '../../../comun/parque/entorno.js';
import { scene } from '../../../comun/parque/escena.js';
import { matGrafiti } from '../../../comun/parque/grafitis.js';
import { oasis } from '../../../comun/parque/neon.js';
import { ponerEn, unir } from '../../../comun/parque/piezas/taller.js';
import { quarter } from '../../../comun/parque/quarters.js';
import { floorMat } from '../../../comun/parque/suelo.js';
import { armarCiudad } from './ciudad.js';
import { FOCOS, MURO, PENDIENTE, PISOS, QUARTERS } from './plano.js';
import { palmeraEn } from './terreno.js';

const CIAN = 0x00e5ff, ROSA = 0xe838ff, LIMA = 0x7dffb0, AMARILLO = 0xffe14a, PI = Math.PI;
const PISO_U = 54, PISO_V = 60; // metros por vuelta de la textura del piso, como en el visor
const luces = {}, luz = color => (luces[color] ??= new THREE.MeshBasicMaterial({ color }));
const resplandores = {}, resplandor = color => (resplandores[color] ??= new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false }));
const zocaloMat = new THREE.MeshStandardMaterial({ color: 0x0a0d14, roughness: 0.92, metalness: 0.1 }), tierraMat = new THREE.MeshStandardMaterial({ color: 0x101a17, roughness: 1 });

// Caras sueltas de cuatro puntas, en el orden en que se ven de frente. uv: una por punta, o 'piso' para que la textura del suelo siga de largo
function caras(lista) {
  const pos = [], uv = [];
  for (const { p, uv: zona } of lista) for (const i of [0, 1, 2, 0, 2, 3]) {
    pos.push(...p[i]);
    uv.push(...(zona === 'piso' ? [p[i][0] / PISO_U, -p[i][2] / PISO_V] : zona ? zona[i] : [0, 0]));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

export function armarParque(terreno) {
  oasis.visible = false;
  const grupo = new THREE.Group(), poner = ponerEn(grupo);
  poner.lados = 10;
  scene.add(grupo);
  const { base } = terreno, ancho = MURO.x1 - MURO.x0, fondo = MURO.z1 - MURO.z0;

  /* --- El suelo y lo que sube --- */
  poner(caras([{ p: [[MURO.x0, 0, MURO.z1], [MURO.x1, 0, MURO.z1], [MURO.x1, 0, MURO.z0], [MURO.x0, 0, MURO.z0]], uv: 'piso' }]), floorMat);
  poner(new THREE.PlaneGeometry(260, 240), new THREE.MeshBasicMaterial({ color: 0x05070d }), 0, -0.03, 0, { rx: -PI / 2 });
  const arriba = (x0, x1, z0, z1, y) => ({ p: [[x0, y(x0, z1), z1], [x1, y(x1, z1), z1], [x1, y(x1, z0), z0], [x0, y(x0, z0), z0]], uv: 'piso' });
  // Los costados de un bloque, del suelo hasta donde llegue cada esquina
  const costados = ({ x0, x1, z0, z1 }, y) => [[x0, z1, x1, z1], [x1, z1, x1, z0], [x1, z0, x0, z0], [x0, z0, x0, z1]].filter(([a, b, c, d]) => y(a, b) + y(c, d) > 0.02)
    .map(([a, b, c, d]) => ({ p: [[a, 0, b], [c, 0, d], [c, y(c, d), d], [a, y(a, b), b]] }));
  for (const p of PISOS) {
    const { x0, x1, z0, z1 } = p;
    if (p.tipo === 'mesa') {
      poner(caras([arriba(x0, x1, z0, z1, () => p.alto)]), floorMat);
      poner(caras(costados(p, () => p.alto - 0.01)), parkConcreteMat);
    } else if (p.tipo === 'isla') {
      const m = p.alto / PENDIENTE, [a, b, c, d] = [x0 + m, x1 - m, z0 + m, z1 - m], h = p.alto;
      poner(caras([arriba(a, b, c, d, () => h), { p: [[x0, 0, z1], [x1, 0, z1], [b, h, d], [a, h, d]], uv: 'piso' }, { p: [[x1, 0, z1], [x1, 0, z0], [b, h, c], [b, h, d]], uv: 'piso' },
        { p: [[x1, 0, z0], [x0, 0, z0], [a, h, c], [b, h, c]], uv: 'piso' }, { p: [[x0, 0, z0], [x0, 0, z1], [a, h, d], [a, h, c]], uv: 'piso' }]), floorMat);
      [[a, c, b, c, CIAN], [b, c, b, d, ROSA], [b, d, a, d, CIAN], [a, d, a, c, ROSA]].forEach(([ax, az, bx, bz, color]) => poner.barra([ax, h + 0.004, az], [bx, h + 0.004, bz], 0.014, luz(color)));
      [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]].forEach(([ax, az, bx, bz]) => poner.barra([ax, 0, az], [bx, 0, bz], 0.02, parkSteelMat));
    } else {
      const porX = p.sube[0] === 'x', sentido = p.sube[1] === '+' ? 1 : -1, en = porX ? x => x : (x, z) => z, [k0, k1] = porX ? [x0, x1] : [z0, z1];
      const y = (x, z) => { const t = (en(x, z) - k0) / (k1 - k0); return p.de + (p.a - p.de) * (sentido > 0 ? t : 1 - t); };
      if (p.escalera) {
        const n = p.escalera, hondo = (k1 - k0) / n, sube = (p.a - p.de) / n; // el filo de cada peldaño toca la línea por donde se rueda
        for (let i = 0; i < n; i++) {
          const alto = p.de + sube * i + sube * 0.5, a = sentido > 0 ? k0 + hondo * i : k1 - hondo * (i + 1), filo = sentido > 0 ? a : a + hondo;
          poner(caras([arriba(x0, x1, a, a + hondo, () => alto)]), floorMat);
          poner(caras(costados({ x0, x1, z0: a, z1: a + hondo }, () => alto - 0.002)), parkConcreteMat);
          poner.caja(x1 - x0 - 0.1, 0.022, 0.014, luz(i % 2 ? 0x0a7f94 : CIAN), (x0 + x1) / 2, alto - 0.03, filo - sentido * 0.004, { recibe: false });
        }
      } else {
        poner(caras([arriba(x0, x1, z0, z1, y)]), p.salto ? ledgeBodyMat : floorMat);
        poner(caras(costados(p, (x, z) => y(x, z) - 0.004)), parkConcreteMat);
        const filo = sentido > 0 ? k1 : k0, pie = sentido > 0 ? k0 : k1, punta = (k, i) => (porX ? [k, 0, i ? z1 : z0] : [i ? x1 : x0, 0, k]);
        if (p.salto) { const [a, b] = [punta(filo, 0), punta(filo, 1)]; a[1] = b[1] = p.a; poner.barra(a, b, 0.022, parkSteelMat); a[1] = b[1] = p.a - 0.07; poner.barra(a, b, 0.016, luz(AMARILLO)); }
        for (const i of [0, 1]) { const a = punta(pie, i), b = punta(filo, i); a[1] = p.de + 0.006; b[1] = p.a + 0.006; poner.barra(a, b, p.salto ? 0.012 : 0.018, luz(p.salto ? AMARILLO : ROSA)); }
      }
    }
  }
  // Las orillas de la terraza: canto de metal, una línea de luz y un rayado en la pared
  const [mesa] = PISOS;
  poner.caja(0.06, 0.05, 6, parkSteelMat, mesa.x0 + 0.02, mesa.alto - 0.02, -30); poner.caja(0.06, 0.05, 5, parkSteelMat, mesa.x0 + 0.02, mesa.alto - 0.02, -14.5);
  poner(new THREE.PlaneGeometry(4.6, 0.9), matGrafiti('fondoA'), mesa.x0 - 0.01, 1.5, -14.5, { ry: -PI / 2 }); poner(new THREE.PlaneGeometry(5.4, 1.06), matGrafiti('fondoB'), mesa.x0 - 0.01, 1.5, -30, { ry: -PI / 2 });
  poner.caja(0.02, 0.022, 5, luz(CIAN), mesa.x0 - 0.01, 0.04, -14.5);

  /* --- Los quarters --- */
  for (const q of QUARTERS) {
    const veces = Math.max(1, Math.round(q.ancho / 15)), cada = q.ancho / veces, largos = [14.4, 11, 13];
    const g = quarter({ ...q, x: 0, murales: q.mural === undefined ? [] : Array.from({ length: veces }, (_, i) => { const cual = (q.mural + i) % 3; return [(i - (veces - 1) / 2) * cada, Math.min(largos[cual], cada - 0.6), cual]; }) });
    g.position.set(q.x, q.base, q.z); g.rotation.y = q.mira;
    if (q.suelto) { // los del medio no llevan baranda arriba: se pasa de uno a otro
      g.children.filter(m => m.position.y > q.alto + 0.2).forEach(m => m.removeFromParent());
    }
    grupo.add(g);
  }

  /* --- Cajones y barandas: siguen el piso que tengan debajo --- */
  const COLORES = [CIAN, ROSA, LIMA, AMARILLO];
  terreno.spots.filter(o => !o.coping).forEach((o, n) => {
    const color = COLORES[n % 4], otro = COLORES[(n + 1) % 4], quiebres = (o.quiebres || []).map(k => k[0]), tramos = [o.u0, ...quiebres, o.u1], w = o.ancho / 2;
    const en = (u, lado, y) => { const p = terreno.punto(o, u, lado); return [p.x, y, p.z]; }, canto = u => terreno.canto(o, u), suelo = u => canto(u) - o.alto;
    const plano = quiebres.length === 0 && suelo(o.u0 + 0.1) === suelo(o.u1 - 0.1);
    const partir = largo => tramos.flatMap((a, i) => { if (!i) return []; const de = tramos[i - 1], veces = Math.max(1, Math.round((a - de) / largo)); return Array.from({ length: veces }, (_, k) => [de + (a - de) * k / veces, de + (a - de) * (k + 1) / veces]); });
    if (o.baranda) {
      tramos.slice(1).forEach((u, i) => poner.barra(en(tramos[i], 0, canto(tramos[i]) - 0.022), en(u, 0, canto(u) - 0.022), 0.03, copingMat, { sombra: true }, 12));
      [o.u0, ...quiebres, o.u1].forEach(u => poner(new THREE.SphereGeometry(0.031, 10, 8), darkSteelMat, ...en(u, 0, canto(u) - 0.022)));
      const patas = Math.max(2, Math.round(o.largo / 2.6));
      for (let i = 0; i < patas; i++) {
        const u = o.u0 + 0.5 + (o.largo - 1) * i / (patas - 1), y = terreno.base(...[0, 2].map(k => en(u, 0, 0)[k])), alto = canto(u) - 0.03 - y;
        poner.caja(0.052, alto, 0.052, darkSteelMat, ...en(u, 0, y + alto / 2), { ry: o.mira, sombra: true });
        poner.caja(0.36, 0.024, 0.18, darkSteelMat, ...en(u, 0, y + 0.012), { ry: o.mira });
        poner.caja(0.34, 0.012, 0.016, luz(i % 2 ? otro : color), ...en(u + 0.092, 0, y + 0.018), { ry: o.mira });
      }
    } else {
      const cuerpo = [], metro = (u, y) => [u / 2, y / 2];
      for (const [a, b] of partir(99)) {
        const [ya, yb, sa, sb] = [canto(a) - 0.008, canto(b) - 0.008, suelo(a) - 0.3, suelo(b) - 0.3];
        cuerpo.push({ p: [en(a, -w, ya), en(b, -w, yb), en(b, w, yb), en(a, w, ya)], uv: [metro(a, 0), metro(b, 0), metro(b, o.ancho), metro(a, o.ancho)] });
        for (const l of [1, -1]) { const p = [en(a, w * l, sa), en(b, w * l, sb), en(b, w * l, yb), en(a, w * l, ya)], uv = [metro(a, sa), metro(b, sb), metro(b, yb), metro(a, ya)]; cuerpo.push(l > 0 ? { p, uv } : { p: p.reverse(), uv: uv.reverse() }); }
      }
      for (const [u, l] of [[o.u0, 1], [o.u1, -1]]) { const p = [en(u, -w, suelo(u) - 0.3), en(u, w, suelo(u) - 0.3), en(u, w, canto(u) - 0.008), en(u, -w, canto(u) - 0.008)]; cuerpo.push({ p: l > 0 ? p : p.reverse(), uv: [[0, 0], [0.5, 0], [0.5, 0.3], [0, 0.3]] }); }
      poner(caras(cuerpo), ledgeBodyMat, 0, 0, 0, { sombra: true });
      // El rayado entra una vez cada siete metros, a los dos lados
      const alto = o.alto - 0.1, rayados = [];
      for (const [a, b] of partir(alto * 14.6)) for (const l of [1, -1]) {
        const de = a + 0.06, hasta = b - 0.06, lado = (w + 0.006) * l, parte = Math.min(1, (hasta - de) / (alto * 14.6)), p = [en(de, lado, suelo(de) + 0.05), en(hasta, lado, suelo(hasta) + 0.05), en(hasta, lado, suelo(hasta) + 0.05 + alto), en(de, lado, suelo(de) + 0.05 + alto)];
        rayados.push(l > 0 ? { p, uv: [[0, 0], [parte, 0], [parte, 1], [0, 1]] } : { p: [p[1], p[0], p[3], p[2]], uv: [[0, 0], [parte, 0], [parte, 1], [0, 1]] });
      }
      poner(caras(rayados), matGrafiti('cajon'));
      for (const l of [1, -1]) tramos.slice(1).forEach((u, i) => {
        const a = tramos[i];
        poner.barra(en(a, w * l, canto(a) - 0.008), en(u, w * l, canto(u) - 0.008), 0.028, copingMat, { sombra: true }, 12);
        poner.barra(en(a, (w - 0.012) * l, canto(a) - 0.045), en(u, (w - 0.012) * l, canto(u) - 0.045), 0.026, angleTrimMat, {}, 6);
        poner.barra(en(a, (w + 0.014) * l, suelo(a) + 0.03), en(u, (w + 0.014) * l, suelo(u) + 0.03), 0.011, luz(l > 0 ? color : otro), {}, 6);
      });
      if (plano) {
        poner.caja(o.ancho + 0.03, 0.045, o.largo + 0.03, zocaloMat, ...en(0, 0, suelo(0) + 0.022), { ry: o.mira });
        for (const l of [1, -1]) poner(new THREE.PlaneGeometry(0.5, o.largo), resplandor(l > 0 ? color : otro), ...en(0, (w + 0.26) * l, suelo(0) + 0.008), { rx: -PI / 2, recibe: false }).rotation.set(-PI / 2, 0, o.mira);
      }
      if (o.palmeras) {
        const y = canto(0);
        poner.caja(o.ancho - 0.9, 0.05, o.largo - 0.9, tierraMat, ...en(0, 0, y), { ry: o.mira });
        for (let i = 0; i < o.palmeras; i++) palmera(poner, en(palmeraEn(o, i), 0, y), 3.6 + (i % 2) * 0.9, i);
      }
    }
  });

  /* --- Muros, pilares y focos --- */
  const muro = (x, z, largo, alto, porX) => poner.caja(porX ? largo : 0.5, alto, porX ? 0.5 : largo, parkConcreteMat, x, alto / 2, z);
  muro(0, MURO.z0 - 0.25, ancho + 1, 3.4, true); muro((mesa.x0 + MURO.x1) / 2, MURO.z0 - 0.26, MURO.x1 - mesa.x0 + 1, 5.6, true); muro(0, MURO.z1 + 0.25, ancho + 1, 4.9, true);
  muro(MURO.x0 - 0.25, 0, fondo, 3.4); muro(MURO.x1 + 0.25, 0, fondo, 3.4); muro(MURO.x1 + 0.26, (MURO.z0 + mesa.z1) / 2, mesa.z1 - MURO.z0, 5.4);
  const murales = ['fondoC', 'fondoA', 'fondoB'];
  for (let i = 0; i < 6; i++) poner(new THREE.PlaneGeometry(13.4, 2.62), matGrafiti(murales[i % 3]), MURO.x0 + 8 + i * 15.1, 3.35, MURO.z1 - 0.02, { ry: PI });
  poner(new THREE.PlaneGeometry(5.6, 1.1), matGrafiti('fondoB'), -5, 2.2, MURO.z0 + 0.02);
  for (let i = 0, z = -28; z <= 30; z += 8.2, i++) for (const l of [-1, 1]) {
    const x = l < 0 ? MURO.x0 : MURO.x1, y = base(x - l * 0.3, z);
    poner.caja(1.6, 10.5 + (i % 2) * 1.6, 2.1, zocaloMat, x + l * 1.1, 5.25 + (i % 2) * 0.8, z);
    poner(new THREE.PlaneGeometry(1.7, 3.2), matGrafiti(`pilar${'ABCD'[(i + (l > 0 ? 2 : 0)) % 4]}`), x - l * 0.02, Math.max(y, 1.9) + 1.7, z, { ry: -l * PI / 2 });
  }
  [[0, MURO.z1 - 0.02, ancho, true, 4.86, CIAN], [0, MURO.z0 + 0.02, ancho, true, 3.3, ROSA], [MURO.x0 + 0.02, 0, fondo, false, 3.36, CIAN], [MURO.x1 - 0.02, 0, fondo, false, 3.36, ROSA]]
    .forEach(([x, z, largo, porX, y, color]) => poner.caja(porX ? largo : 0.03, 0.03, porX ? 0.03 : largo, luz(color), x, y, z));
  FOCOS.forEach(([x, z, mira], i) => grupo.add(addFloodlightPole(x, base(x, z), z, mira, i % 2 ? groundPoolPink : groundPoolCyan)));

  /* --- Pintura en el piso --- */
  [['pisoGrande', -18, 9, 3.6, 0.2], ['pisoFirma', -27, 9.5, 3.2, -0.2], ['pisoGrande', -31, -11, 3.4, -0.3], ['pisoFlecha', -9, -14, 3.2, 0.1], ['pisoFirma', -22, -14, 3, 0.15], ['pisoGrande', 15, 8, 3.2, 0.1], ['pisoFlecha', 31, 15.2, 3, 1.57],
    ['pisoFirma', 41, 8.5, 2.8, 0], ['pisoGrande', 17, -18.5, 3.4, 0.1], ['pisoGrande', 40, -18, 3.4, -0.2], ['pisoFirma', 29, -17, 3, 0], ['pisoFlecha', 37, 0.4 - 4.9, 2.6, 0], ['pisoGrande', -2, -12, 3.2, 0.3], ['pisoFirma', 2, 25, 3.2, PI], ['pisoGrande', -12, 26, 3.4, PI]
  ].forEach(([cual, x, z, lado, giro]) => {
    const y = base(x, z), alto = cual === 'pisoGrande' ? lado : lado / 2;
    poner(new THREE.PlaneGeometry(lado, alto), matGrafiti(cual, { opacity: 0.9, brillo: 0.62 }), x, y + 0.009, z).rotation.set(-PI / 2, 0, giro);
  });

  armarCiudad(grupo, base);
  // Lluvia y vapor: los del visor, repartidos en el parque grande
  for (const [x, z] of [[-24, -20], [24, -20], [-24, 22]]) { const l = rainLines.clone(); l.position.set(x - 7.75, 0, z + 1); grupo.add(l); }
  rainLines.position.set(24 - 7.75, 0, 23); rainLines.frustumCulled = false;
  vapor.children.forEach((p, i, todos) => { const a = i / todos.length * PI * 2, x = Math.cos(a) * (MURO.x1 - 3), z = Math.sin(a) * (MURO.z1 - 3); Object.assign(p.userData, { baseX: x, baseY: base(x, z) + 1.1 }); p.position.set(x, p.userData.baseY, z); });
  materialesIguales(grupo);
  unir(grupo);
  grupo.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false; });
  return grupo;
}

// Una palmera de neón: tronco oscuro y hojas de luz que caen
function palmera(poner, [x, y, z], alto, n) {
  const color = n % 2 ? ROSA : LIMA, dobla = 0.35 * (n % 2 ? 1 : -1), punta = [x + dobla, y + alto, z];
  poner.barra([x, y, z], [x + dobla * 0.35, y + alto * 0.55, z], 0.11, darkSteelMat, { sombra: true }, 8); poner.barra([x + dobla * 0.35, y + alto * 0.55, z], punta, 0.08, darkSteelMat, { sombra: true }, 8);
  for (let i = 1; i < 6; i++) { const t = i / 6, k = t < 0.55 ? 0.35 * t / 0.55 : 0.35 + 0.65 * (t - 0.55) / 0.45; poner(new THREE.TorusGeometry(0.115 - t * 0.025, 0.012, 6, 14), luz(color), x + dobla * k, y + alto * t, z, { rx: PI / 2 }); }
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * PI * 2 + n, c = Math.cos(a), s = Math.sin(a), hoja = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...punta), new THREE.Vector3(punta[0] + c * 0.9, punta[1] + 0.65, punta[2] + s * 0.9), new THREE.Vector3(punta[0] + c * 1.7, punta[1] - 0.35, punta[2] + s * 1.7));
    poner(new THREE.TubeGeometry(hoja, 7, 0.028, 5), luz(color));
  }
}
// Las piezas del visor traen un material nuevo cada vez: los de un solo color se comparten, para que se unan
function materialesIguales(grupo) {
  const vistos = new Map();
  grupo.traverse(o => {
    const m = o.material;
    if (!o.isMesh || !m.isMeshBasicMaterial || m.map || m.transparent || m.vertexColors) return;
    const clave = `${m.color.getHex()}|${m.fog}`;
    if (vistos.has(clave)) o.material = vistos.get(clave); else vistos.set(clave, m);
  });
}
