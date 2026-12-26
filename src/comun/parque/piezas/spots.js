/* Los seis spots, las escaleras y los quarters, con las mismas medidas en todos los parques (por eso sirven los mismos trucos).
   Cada parque entrega sus materiales:
   cuerpo, canto, refuerzo (cajones) · barra, pilar, pie (barandas) · escalon, nariz (escaleras) · muro, lamina, baranda (quarters)
   hilo = línea de luz bajo los cantos (opcional) · brillo, brilloBaranda = luz derramada en el piso (opcional)
   adorno = lámina calada al costado de los cajones (opcional) */
import * as THREE from 'three';
import {
  DECK_H, getDownGroundY, getKinkGroundY, KINK_MID_H, KINK_SEGMENTS, KINK_Z0, KINK_Z1, KINK_Z2, KINK_Z3, KINK_Z4,
  LEDGE_LEN, LEDGE_TOP_Y, LEDGE_WIDTH, SLOPE_LEN, SLOPE_Z_END, SLOPE_Z_START
} from '../medidas.js';
import { ponerEn } from './taller.js';

const BISEL = 0.018, BARRA = 0.030, CANTO = LEDGE_TOP_Y - 0.008, EJE = LEDGE_TOP_Y - BARRA + 0.008;
const PLANO = [{ z0: -LEDGE_LEN / 2, z1: LEDGE_LEN / 2, y0: 0, y1: 0 }];
const BAJADA = [{ z0: SLOPE_Z_START, z1: SLOPE_Z_END, y0: DECK_H, y1: 0 }];

export function crearSpots(m) {
  // Bloque a partir de su perfil de lado, con canto de metal a cada costado
  function cajon(g, tramos) {
    const poner = ponerEn(g), s = new THREE.Shape(), ultimo = tramos[tramos.length - 1];
    s.moveTo(tramos[0].z0 + BISEL, 0);
    s.lineTo(ultimo.z1 - BISEL, 0);
    s.lineTo(ultimo.z1 - BISEL, ultimo.y1 + LEDGE_TOP_Y - BISEL);
    for (let i = tramos.length - 1; i > 0; i--) s.lineTo(tramos[i].z0, tramos[i].y0 + LEDGE_TOP_Y - BISEL);
    s.lineTo(tramos[0].z0 + BISEL, tramos[0].y0 + LEDGE_TOP_Y - BISEL);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: LEDGE_WIDTH - BISEL * 2, bevelEnabled: true, bevelThickness: BISEL, bevelSize: BISEL, bevelSegments: 2 });
    geo.translate(0, 0, -(LEDGE_WIDTH - BISEL * 2) / 2);
    geo.rotateY(-Math.PI / 2);
    poner(geo, m.cuerpo, 0, 0, 0, { sombra: true });

    [-1, 1].forEach(l => {
      const x = l * LEDGE_WIDTH / 2;
      tramos.forEach(({ z0, z1, y0, y1 }) => {
        poner.barra([x, y0 + CANTO, z0 - 0.005], [x, y1 + CANTO, z1 + 0.005], 0.028, m.canto, { sombra: true });
        const largo = Math.hypot(z1 - z0, y1 - y0), rx = Math.atan2(y0 - y1, z1 - z0), y = (y0 + y1) / 2, z = (z0 + z1) / 2;
        poner.caja(0.045, 0.034, largo, m.refuerzo, x - l * 0.015, y + CANTO - 0.022, z, { rx });
        if (m.hilo) poner.caja(0.010, 0.010, largo + 0.004, m.hilo, x + l * 0.004, y + CANTO - 0.062, z, { rx, recibe: false });
      });
      tramos.slice(1).forEach(({ z0, y0 }) => poner(new THREE.SphereGeometry(0.0285, 14, 10), m.canto, x, y0 + CANTO, z0));
      if (m.adorno) tramos.forEach(({ z0, z1, y0, y1 }) => poner(new THREE.PlaneGeometry(Math.hypot(z1 - z0, y1 - y0) - 0.04, 0.36), m.adorno, x + l * 0.006, (y0 + y1) / 2 + CANTO - 0.25, (z0 + z1) / 2, { ry: l * Math.PI / 2, rz: l * Math.atan2(y0 - y1, z1 - z0) }));
      if (tramos !== PLANO) return;
      if (m.hilo) poner.caja(0.012, 0.014, LEDGE_LEN, m.hilo, x + l * 0.004, 0.012, 0, { recibe: false });
      if (m.brillo) poner(new THREE.PlaneGeometry(LEDGE_LEN, 1.3), m.brillo, x + l * 0.12, 0.010, 0, { rx: -Math.PI / 2, rz: Math.PI / 2, recibe: false });
    });
  }
  // Baranda de acero sobre pilares finos: [z, altura donde se apoya]
  function baranda(g, tramos, pilares, alturaPiso) {
    const poner = ponerEn(g), ultimo = tramos[tramos.length - 1];
    tramos.forEach(({ z0, z1, y0, y1 }) => poner.barra([0, y0 + EJE, z0 - 0.02], [0, y1 + EJE, z1 + 0.02], BARRA, m.barra, { sombra: true }));
    [[tramos[0].z0 - 0.02, tramos[0].y0], [ultimo.z1 + 0.02, ultimo.y1], ...tramos.slice(1).map(t => [t.z0, t.y0])].forEach(([z, y]) =>
      poner(new THREE.SphereGeometry(BARRA + 0.0008, 14, 10), m.barra, 0, y + EJE, z));
    pilares.forEach(([z, base]) => {
      const alto = alturaPiso(z) + EJE - base;
      poner.caja(0.018, alto, 0.075, m.pilar, 0, base + alto / 2 - 0.01, z, { sombra: true });
      poner(new THREE.CylinderGeometry(0.095, 0.105, 0.016, 28), m.pie, 0, base + 0.008, z, { sombra: true });
      if (m.hilo) poner(new THREE.CylinderGeometry(0.108, 0.108, 0.006, 28), m.hilo, 0, base + 0.003, z, { recibe: false });
    });
    if (tramos === PLANO && m.brilloBaranda) poner(new THREE.PlaneGeometry(1.5, LEDGE_LEN + 1.0), m.brilloBaranda, 0, 0.010, 0, { rx: -Math.PI / 2, recibe: false });
  }

  const ARMAR = {
    ledge: g => cajon(g, PLANO),
    rail: g => baranda(g, PLANO, [-0.42, 0, 0.42].map(f => [LEDGE_LEN * f, 0]), () => 0),
    down_ledge: g => cajon(g, BAJADA),
    down_rail: g => baranda(g, BAJADA, [-0.4375, -0.1875, 0.1875, 0.4375].map(f => [SLOPE_LEN * f, huella(SLOPE_LEN * f)]), getDownGroundY),
    kink_ledge: g => cajon(g, KINK_SEGMENTS),
    kink_rail: g => baranda(g, KINK_SEGMENTS, [[KINK_Z0 + 0.25, DECK_H], [KINK_Z1 - 0.15, DECK_H], [-1.8875, 0.925], [KINK_Z2 + 0.15, KINK_MID_H], [KINK_Z3 - 0.15, KINK_MID_H], [2.6125, 0.185], [KINK_Z4 - 0.18, 0]], getKinkGroundY)
  };
  // Altura del escalón que hay en ese punto de la escalera recta
  const huella = z => DECK_H - Math.floor((z - SLOPE_Z_START) / (SLOPE_LEN / 8)) * (DECK_H / 8);

  /* Escaleras. ancho = de lado a lado; g corre hacia +Z.
     tramos: [z inicial, z final, y inicial, y final, cuántos, si la huella baja antes (doble bajada)] */
  function escalera(g, ancho, doble) {
    const poner = ponerEn(g);
    const escalon = (z0, z1, y) => {
      if (y < 0.03) return;
      poner.caja(ancho, y, z1 - z0 + 0.02, m.escalon, 0, y / 2, (z0 + z1) / 2, { sombra: true });
      poner.caja(ancho, 0.014, 0.030, m.nariz, 0, y - 0.005, z1 - 0.004);
      if (m.hilo) poner.caja(ancho - 0.3, 0.010, 0.010, m.hilo, 0, y - 0.034, z1 + 0.012, { recibe: false });
    };
    if (!doble) {
      const d = SLOPE_LEN / 8;
      for (let i = 0; i < 8; i++) escalon(SLOPE_Z_START + i * d, SLOPE_Z_START + (i + 1) * d, DECK_H * (1 - i / 8));
    } else {
      const d1 = (KINK_Z2 - KINK_Z1) / 4, d2 = (KINK_Z4 - KINK_Z3) / 4, r = KINK_MID_H / 4;
      for (let i = 0; i < 4; i++) escalon(KINK_Z1 + i * d1, KINK_Z1 + (i + 1) * d1, DECK_H - (i + 1) * r);
      escalon(KINK_Z2, KINK_Z3, KINK_MID_H);
      for (let i = 0; i < 3; i++) escalon(KINK_Z3 + i * d2, KINK_Z3 + (i + 1) * d2, KINK_MID_H - (i + 1) * r);
    }
    // Costados cerrados
    const perfil = new THREE.Shape(), puntos = doble ? [[KINK_Z1, DECK_H], [KINK_Z2, KINK_MID_H], [KINK_Z3, KINK_MID_H], [KINK_Z4, 0]] : [[SLOPE_Z_START, DECK_H], [SLOPE_Z_END, 0]];
    perfil.moveTo(puntos[0][0], 0);
    puntos.slice().reverse().forEach(([z, y]) => perfil.lineTo(z, y + (y ? 0.10 : 0.02)));
    perfil.closePath();
    [-1, 1].forEach(l => {
      const geo = new THREE.ExtrudeGeometry(perfil, { depth: 0.20, bevelEnabled: false });
      geo.rotateY(-Math.PI / 2);
      poner(geo, m.escalon, l * ancho / 2 + 0.10, 0, 0, { sombra: true });
    });
  }

  // Quarter: curva continua, con canto de metal y una línea de luz. Mira hacia +Z de su rincón.
  const RADIO = 2.2, TARIMA = 0.75, TRAMOS = 22;
  function quarter(g, ancho, alto) {
    const poner = ponerEn(g), fin = Math.acos(1 - alto / RADIO), largo = RADIO * Math.sin(fin), perfil = new THREE.Shape();
    perfil.moveTo(0, 0);
    for (let i = 1; i <= TRAMOS; i++) { const a = fin * i / TRAMOS; perfil.lineTo(RADIO * Math.sin(a), RADIO * (1 - Math.cos(a)) - 0.012); }
    perfil.lineTo(largo + TARIMA, alto - 0.012); perfil.lineTo(largo + TARIMA, 0);
    const cuerpo = new THREE.ExtrudeGeometry(perfil, { depth: ancho, bevelEnabled: false });
    cuerpo.rotateY(Math.PI / 2);
    poner(cuerpo, m.muro, -ancho / 2, 0, 0);
    // Superficie: una sola lámina oscura y lisa
    const pos = [], nor = [], uv = [], idx = [];
    for (let i = 0; i <= TRAMOS; i++) {
      const a = fin * i / TRAMOS, s = Math.sin(a), c = Math.cos(a);
      [-1, 1].forEach(l => { pos.push(l * (ancho / 2 - 0.12), RADIO - (RADIO - 0.006) * c, -(RADIO - 0.006) * s); nor.push(0, c, s); uv.push((l + 1) / 2, i / TRAMOS); });
      if (i < TRAMOS) { const n = i * 2; idx.push(n, n + 1, n + 3, n, n + 3, n + 2); }
    }
    const lamina = new THREE.BufferGeometry();
    lamina.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    lamina.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    lamina.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    lamina.setIndex(idx);
    poner(lamina, m.lamina, 0, 0, 0);
    poner.barra([-ancho / 2, alto, -largo], [ancho / 2, alto, -largo], 0.034, m.canto);
    if (m.hilo) poner.barra([-ancho / 2 + 0.15, alto - 0.12, -largo + 0.045], [ancho / 2 - 0.15, alto - 0.12, -largo + 0.045], 0.007, m.hilo, { recibe: false });
    // Baranda de la tarima
    const atras = -largo - TARIMA + 0.06;
    poner(new THREE.PlaneGeometry(ancho - 0.2, 0.95), m.baranda, 0, alto + 0.475, atras, { recibe: false }).renderOrder = 2;
    poner.caja(ancho - 0.2, 0.022, 0.040, m.barra, 0, alto + 0.96, atras, { recibe: false });
    return largo + TARIMA;
  }

  return { ARMAR, escalera, quarter };
}
