// La tabla por dentro: que caiga bien, no salte, no se hunda y apoye donde debe
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { anotar, cargar, lugaresDe, revisarTope } from './base-skate.mjs';

const { app, THREE } = await cargar(`
  export * from './src/deportes/skate/motor/medidas.js';
  export { TRUCOS } from './src/deportes/skate/datos/trucos.js';
  export { calcularCuadro, crearCuadro, momentosDe } from './src/deportes/skate/motor/cuadro.js';
  export { carrilDe, tiemposDe, ritmoEn } from './src/deportes/skate/motor/fases.js';
  export { ATRAPA } from './src/deportes/skate/motor/vuelo.js';
  export { apoyoDe } from './src/deportes/skate/motor/apoyos.js';
  export { getActiveCopingX, getActiveGroundY, getObstacleCopingY, infoDe } from './src/comun/parque/medidas.js';`);
const { TRUCOS, calcularCuadro, EJE_Z, EJE_Y, EJE_MEDIO, TUBO, RUEDA, RUEDA_X, RUEDA_ANCHO, GROSOR, SUELA, PUNTA, TALON } = app;
const c = app.crearCuadro(), otro = app.crearCuadro(), V = (x, y, z) => new THREE.Vector3(x, y, z);
const truco = id => TRUCOS.find(t => t.id === id);
const todos = fn => TRUCOS.forEach(t => lugaresDe(t).forEach(como => fn(t, como, `${t.id} ${como.spot} ${como.pie === 1 ? 'regular' : 'goofy'} lado ${como.lado}`)));

// Puntos de la tabla para medir choques: madera por arriba y por abajo, y ruedas
const MADERA = [], RUEDAS = [];
for (let i = 0; i <= 40; i++) { const a = -0.4 + 0.02 * i, w = app.medioAncho(a); for (let j = -4; j <= 4; j++) MADERA.push(V(w * j / 4, app.lijaEn(a), a), V(w * j / 4, app.lijaEn(a) - GROSOR, a)); }
for (const z of [EJE_Z, -EJE_Z]) for (const x of [-RUEDA_X, RUEDA_X]) for (let k = 0; k < 12; k++) for (const w of [-0.5, 0.5]) RUEDAS.push(V(x + w * RUEDA_ANCHO, EJE_Y + RUEDA * Math.sin(k * Math.PI / 6), z + RUEDA * Math.cos(k * Math.PI / 6)));

test('cae con la lija arriba, nunca hay NaN y el mismo pedido da lo mismo', () => todos((t, como, n) => {
  for (let i = 0; i <= 200; i++) {
    calcularCuadro(i / 200, t, como, c);
    calcularCuadro(((i * 7) % 200) / 200, t, como, otro);
    calcularCuadro(i / 200, t, como, otro);
    const junta = q => [...q.tabla.pos.toArray(), ...q.tabla.quat.toArray(), ...q.pies.flatMap(f => [...f.pos.toArray(), ...f.quat.toArray()]), q.agacha, q.recoge, q.piso, q.giroCuerpo];
    const a = junta(c), b = junta(otro);
    assert.ok(a.every(Number.isFinite), `${n} p ${i / 200}`);
    assert.deepEqual(a, b, `${n} p ${i / 200}`);
  }
  const cae = app.tiemposDe(t, como.spot);
  calcularCuadro((cae.baja || cae.cae) + 0.001, t, como, c);
  const lija = V(0, 1, 0).applyQuaternion(c.tabla.quat);
  assert.ok(lija.y > 0.99, `${n}: cae con la lija a ${lija.y.toFixed(3)}`);
}));

test('no salta entre cuadros y la vuelta empalma', () => {
  const pasos = 344; // 60 por segundo a velocidad normal
  const tabla = new Map(), tobillo = new Map(), empuja = new Map();
  todos((t, como, n) => {
    const antes = V(0, 0, 0), pies = [V(0, 0, 0), V(0, 0, 0)], q = new THREE.Quaternion();
    for (let i = 0; i <= pasos; i++) {
      calcularCuadro(i / pasos, t, como, c);
      const avance = V(c.tabla.pos.x, c.tabla.pos.y, c.tabla.pos.z - c.tabla.avance), rel = c.pies.map(f => f.pos.clone().sub(c.tabla.pos));
      if (i) {
        anotar(tabla, t.id, avance.distanceTo(antes), `${n} p ${(i / pasos).toFixed(3)}`);
        rel.forEach((r, k) => anotar(c.fase === 'empujar' ? empuja : tobillo, t.id, r.distanceTo(pies[k]), `${n} p ${(i / pasos).toFixed(3)} pie ${k}`));
        assert.ok(q.angleTo(c.tabla.quat) < 0.50, `${n} p ${(i / pasos).toFixed(3)}: gira ${q.angleTo(c.tabla.quat).toFixed(2)} de un cuadro a otro`);
      }
      antes.copy(avance); rel.forEach((r, k) => pies[k].copy(r)); q.copy(c.tabla.quat);
    }
    calcularCuadro(0, t, como, c); calcularCuadro(1, t, como, otro);
    assert.ok(Math.abs(c.tabla.pos.y - c.piso - (otro.tabla.pos.y - otro.piso)) < 1e-6 && Math.abs(c.tabla.pos.x - otro.tabla.pos.x) < 1e-6, `${n}: no empalma`);
    c.pies.forEach((f, k) => assert.ok(f.pos.clone().sub(c.tabla.pos).distanceTo(otro.pies[k].pos.clone().sub(otro.tabla.pos)) < 1e-6, `${n}: el pie ${k} no empalma`));
  });
  revisarTope('la tabla salta de un cuadro a otro', tabla, 0.09);
  revisarTope('un tobillo salta respecto de la tabla', tobillo, 0.06);
  revisarTope('al empujar, el pie de atrás salta respecto de la tabla', empuja, 0.06);
});

test('ninguna rueda ni la madera se hunden en el piso', () => {
  let peor = [9];
  todos((t, como, n) => {
    for (let i = 0; i <= 200; i++) {
      calcularCuadro(i / 200, t, como, c);
      if (c.fase === 'apoyo' && c.tiempos.clase === 'obstaculo') continue;
      for (const m of [...RUEDAS, ...MADERA]) {
        const w = m.clone().applyQuaternion(c.tabla.quat).add(c.tabla.pos), d = w.y - app.getActiveGroundY(w.z, como.spot);
        if (d < peor[0]) peor = [d, n, i / 200, c.fase];
      }
    }
  });
  if (process.env.MEDIR) console.log('lo más hundido', peor);
  assert.ok(peor[0] > -0.003, `${peor}`);
});

const PUNTO = { ejes: [EJE_Z, -EJE_Z], ejeTras: [-EJE_Z], ejeDel: [EJE_Z], ejeDelNariz: [EJE_Z], vientre: [0], nariz: [0.29], cola: [-0.29] };
test('el punto de apoyo va sobre el canto', () => todos((t, como, n) => {
  if (como.spot === 'suelo') return;
  const apoyo = app.apoyoDe(t, como.spot), sube = app.infoDe(como.spot).isKink && apoyo.en === 'vientre' ? 0.014 : 0; // en la esquina de un quiebre la madera se apoya en sus orillas
  for (let p = 0.44; p <= 0.7995; p += 0.01) {
    calcularCuadro(p, t, como, c);
    PUNTO[apoyo.en].forEach(a => {
      const w = V(0, 0, a).applyQuaternion(c.tabla.quat).add(c.tabla.pos), canto = app.getObstacleCopingY(como.spot, w.z), alto = apoyo.y + a * Math.sin(apoyo.cabeceo * Math.PI / 180); // `y` es la del centro
      const lejos = w.x - app.getActiveCopingX(como.spot, como.lado), falta = w.y - canto - alto;
      assert.ok(Math.abs(lejos) < 0.003, `${n} p ${p.toFixed(2)}: a ${lejos.toFixed(3)} del canto`);
      assert.ok(falta > -0.003 && falta < 0.003 + sube, `${n} p ${p.toFixed(2)}: a ${(w.y - canto).toFixed(3)} sobre el canto y debía ser ${alto.toFixed(3)}`);
    });
  }
}));

/* Distancia de un punto al obstáculo como está dibujado, con lo que sobresale el fierro. Negativa: está metido */
function alObstaculo(w, spot, lado) {
  const h = z => app.getObstacleCopingY(spot, z), x = (w.x - app.getActiveCopingX(spot, lado)) * lado, y = (w.y - h(w.z)) * Math.cos(Math.atan((h(w.z - 0.02) - h(w.z + 0.02)) / 0.04));
  if (app.infoDe(spot).isRail) return Math.hypot(x, y + 0.022) - 0.030;
  const qx = Math.max(0.018 - x, x - 1.082), qy = y + 0.018; // cajón de 1,10 con los bordes redondeados y el canto en x 0
  return Math.min(Math.hypot(x, y + 0.008) - 0.028, Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - 0.018);
}
const EJES = [];
for (const z of [EJE_Z, -EJE_Z]) for (let i = -4; i <= 4; i++) for (let k = 0; k < 8; k++) EJES.push(V(EJE_MEDIO * i / 4, EJE_Y + TUBO * Math.sin(k * Math.PI / 4), z + TUBO * Math.cos(k * Math.PI / 4)));
test('ni la madera, ni las ruedas ni los ejes se meten en el obstáculo, y siempre algo lo toca', () => {
  let peor = [9];
  const w = V(0, 0, 0);
  todos((t, como, n) => {
    if (como.spot === 'suelo' || como.pie !== 1) return; // la tabla no depende de la postura
    const { isKink, isDown } = app.infoDe(como.spot), desde = isKink ? -5.7 : isDown ? -3.75 : -3.71;
    for (let p = 0.32; p <= 0.89; p += 0.005) {
      calcularCuadro(p, t, como, c);
      let cerca = 9;
      for (const m of [...MADERA, ...RUEDAS, ...EJES]) {
        w.copy(m).applyQuaternion(c.tabla.quat).add(c.tabla.pos);
        if (w.z >= desde && w.z <= 3.71) cerca = Math.min(cerca, alObstaculo(w, como.spot, como.lado));
      }
      if (cerca < peor[0]) peor = [cerca, n, p, c.fase];
      if (c.fase === 'apoyo') assert.ok(cerca < 0.003, `${n} p ${p.toFixed(3)}: flota a ${cerca.toFixed(3)}`);
    }
  });
  if (process.env.MEDIR) console.log('lo más metido en el obstáculo', peor);
  assert.ok(peor[0] > -0.003, `${peor}`);
});

test('ningún pie atraviesa la tabla', () => {
  const inv = new THREE.Quaternion(), w = V(0, 0, 0), medidos = new Map();
  todos((t, como, n) => {
    if (!['suelo', 'ledge', 'rail'].includes(como.spot)) return;
    const pasos = como.spot === 'suelo' ? 800 : 200; // en el piso, más fino: ahí la tabla da vueltas bajo los pies
    let peor = [9];
    for (let i = 0; i <= pasos; i++) {
      calcularCuadro(i / pasos, t, como, c);
      for (const pie of c.pies) {
        inv.copy(pie.quat).invert();
        for (const m of MADERA) {
          w.copy(m).applyQuaternion(c.tabla.quat).add(c.tabla.pos).sub(pie.pos).applyQuaternion(inv);
          const dx = Math.max(0, Math.abs(w.x) - 0.045), dz = Math.max(0, w.z - PUNTA + 0.01, TALON + 0.01 - w.z), dy = -SUELA - w.y;
          if (w.y > 0.02) continue;
          const d = dx || dz ? (dy < 0 ? Math.hypot(dx, dz) : Math.hypot(dx, dy, dz)) : dy;
          if (d < peor[0]) peor = [d, n, i / pasos, c.fase];
        }
      }
    }
    anotar(medidos, t.id, -peor[0], peor.slice(1).join(' '));
  });
  revisarTope('una suela se mete en la tabla', medidos, 0.008);
});

test('nosegrind, crooked y noseslide salen bajando la nariz', () => ['nosegrind', 'crooked', 'noseslide'].forEach(id => {
  const t = TRUCOS.find(x => x.id === id), como = { pie: 1, lado: 1, spot: 'ledge' }, nariz = p => calcularCuadro(p, t, como, c).tabla.cabeceo;
  assert.ok(nariz(0.82) < nariz(0.79) - 0.02, `${id}: ${nariz(0.79)} y ${nariz(0.82)}`);
}));
test('en el crooked la nariz roza el canto', () => ['ledge', 'rail'].forEach(spot => {
  calcularCuadro(0.6, TRUCOS.find(t => t.id === 'crooked'), { pie: 1, lado: 1, spot }, c);
  const nariz = Math.min(...MADERA.filter(m => m.z > EJE_Z + 0.05).map(m => alObstaculo(m.clone().applyQuaternion(c.tabla.quat).add(c.tabla.pos), spot, 1)));
  if (process.env.MEDIR) console.log('nariz del crooked', spot, nariz);
  assert.ok(nariz > -0.001 && nariz < 0.015, `${spot}: a ${nariz.toFixed(3)}`);
}));

/* Que cada uno se reconozca sin leer el nombre. Respecto del canto, en metros: x, + hacia el lado del obstáculo; y, alto. */
const DE_OBSTACULO = TRUCOS.filter(t => t.spot !== 'suelo');
function silueta(p, t, como) {
  calcularCuadro(p, t, como, c);
  const punto = (a, y = EJE_Y) => { const w = V(0, y, a).applyQuaternion(c.tabla.quat).add(c.tabla.pos); return { x: (w.x - app.getActiveCopingX(como.spot, como.lado)) * como.lado, y: w.y - app.getObstacleCopingY(como.spot, w.z) }; };
  return { del: punto(EJE_Z), tras: punto(-EJE_Z), nariz: punto(0.36, 0.016), cola: punto(-0.36, 0.016), centro: punto(0, 0.016) };
}
test('cada grind y cada slide tiene su silueta, en todos sus lugares y por las dos caras', () => {
  const ES = {
    fiftyFifty: s => Math.abs(s.del.x) < 0.01 && Math.abs(s.tras.x) < 0.01 && Math.abs(s.del.y - s.tras.y) < 0.03,
    fiveO: s => s.del.y > s.tras.y + 0.08 && Math.abs(s.del.x) < 0.01,                        // solo el de atrás, nariz arriba, derecho
    nosegrind: s => s.tras.y > s.del.y + 0.08 && Math.abs(s.tras.x) < 0.01,
    crooked: s => s.tras.y > s.del.y + 0.15 && s.tras.x < -0.12 && s.nariz.x > 0.04 && s.nariz.y < 0.09, // cola alta hacia acá, nariz hacia allá y abajo
    smith: s => Math.abs(s.tras.x) < 0.01 && s.del.x < -0.10 && s.del.y < -0.01,              // el de adelante cuelga por el lado de donde se viene
    feeble: s => Math.abs(s.tras.x) < 0.01 && s.del.x > 0.10 && s.del.y < -0.01,              // y aquí, por el otro
    boardslide: s => Math.abs(s.centro.x) < 0.02 && s.nariz.x > 0.25 && s.cola.x < -0.25,
    lipslide: s => Math.abs(s.centro.x) < 0.02 && s.cola.x > 0.25 && s.nariz.x < -0.25,
    noseslide: s => s.nariz.x > 0.03 && s.nariz.x < 0.12 && s.del.x < -0.05 && s.centro.x < -0.25, // solo la punta arriba; el eje, contra la cara de acá
    tailslide: s => s.cola.x > 0.03 && s.cola.x < 0.12 && s.tras.x < -0.05 && s.centro.x < -0.25
  };
  DE_OBSTACULO.forEach(t => lugaresDe(t).forEach(como => { for (const p of [0.46, 0.55, 0.65, 0.78]) { const s = silueta(p, t, como); assert.ok(ES[t.id](s), `${t.id} ${como.spot} lado ${como.lado} p ${p}: ${JSON.stringify(s)}`); } }));
});
test('smith, feeble y crooked no se confunden: nariz muy abajo, nariz pareja al otro lado, y cola arriba en diagonal', () => {
  [1, -1].forEach(lado => {
    const en = id => silueta(0.6, truco(id), { pie: 1, lado, spot: 'rail' }), smith = en('smith'), feeble = en('feeble'), crooked = en('crooked'), nosegrind = en('nosegrind');
    assert.ok(feeble.nariz.y - smith.nariz.y > 0.12, `de costado, narices a ${feeble.nariz.y.toFixed(3)} y ${smith.nariz.y.toFixed(3)}`);
    assert.ok(smith.cola.y - smith.nariz.y > 0.22 && Math.abs(feeble.cola.y - feeble.nariz.y) < 0.10, 'uno va muy inclinado y el otro casi derecho');
    assert.ok(crooked.nariz.x - crooked.cola.x > 0.33 && Math.abs(nosegrind.nariz.x - nosegrind.cola.x) < 0.03, 'el crooked cruza el borde y el nosegrind no');
    calcularCuadro(0.6, truco('crooked'), { pie: 1, lado, spot: 'rail' }, c);
    const canto = V(-lado, 0, 0).applyQuaternion(c.tabla.quat).y, chuecos = c.pies.map(f => Math.abs(V(0, 1, 0).applyQuaternion(f.quat).applyQuaternion(c.tabla.quat.clone().invert()).x));
    assert.ok(canto < -0.10 && canto > -0.25, `el canto por donde se llega baja: ${canto.toFixed(2)}`);
    assert.ok(Math.max(...chuecos) < 0.01, 'los pies se ladean con la tabla');
  });
});
test('al subir, la punta que cruza el obstáculo va por encima, y más alta que la otra', () => [['boardslide', 'nariz', 'cola', 'del'], ['lipslide', 'cola', 'nariz', 'tras'], ['noseslide', 'nariz', 'cola'], ['tailslide', 'cola', 'nariz']].forEach(([id, cruza, otra, eje]) => {
  const t = truco(id);
  lugaresDe(t).forEach(como => {
    let paso = false;
    for (let p = 0.37; p < 0.44; p += 0.001) {
      const s = silueta(p, t, como);
      if (paso || s[cruza].x < 0) continue;
      paso = true;
      const mas = id === 'lipslide' && !app.infoDe(como.spot).isRail ? -0.01 : 0.05; // en el cajón cruza pareja: ahí más cola arriba no le cabe a la pierna de atrás
      assert.ok(s[cruza].y > s[otra].y + mas && s[cruza].y > 0.15, `${id} ${como.spot} p ${p.toFixed(3)}: ${s[cruza].y.toFixed(2)} y ${s[otra].y.toFixed(2)}`);
      if (eje) assert.ok(s[eje].y > 0.12, `${id} ${como.spot}: el eje pasa a ${s[eje].y.toFixed(2)}`);
    }
    assert.ok(paso, `${id} ${como.spot}: nunca cruza`);
  });
}));
test('se despega con el pie que está sobre lo que apoya, y la punta que quedó al otro lado vuelve por arriba', () => DE_OBSTACULO.forEach(t => lugaresDe(t).forEach(como => {
  const { en } = app.apoyoDe(t, como.spot), adelante = ['ejeDel', 'ejeDelNariz', 'nariz'].includes(en), n = `${t.id} ${como.spot} lado ${como.lado}`;
  const talon = (p, k) => { calcularCuadro(p, t, como, c); return -V(0, 0, 1).applyQuaternion(c.pies[k].quat).applyQuaternion(c.tabla.quat.clone().invert()).y; };
  const empuja = adelante ? 0 : 1, sube = k => talon(0.816, k) - talon(0.799, k);
  assert.ok(sube(empuja) > 0.12 && sube(empuja) > sube(1 - empuja) + 0.10, `${n}: ${sube(empuja).toFixed(2)} y ${sube(1 - empuja).toFixed(2)}`);
  const alla = { boardslide: 'nariz', lipslide: 'cola', feeble: 'nariz' }[t.id];
  if (alla) for (let p = 0.80; p < 0.89; p += 0.001) { const s = silueta(p, t, como); if (s[alla].x < 0) { assert.ok(s[alla].y > 0.10, `${n}: vuelve a ${s[alla].y.toFixed(3)}`); break; } }
})));
test('sobre un solo punto la tabla va viva, pero poco', () => ['fiveO', 'nosegrind', 'boardslide', 'lipslide', 'noseslide', 'tailslide'].forEach(id => {
  const t = truco(id), v = [];
  for (let p = 0.46; p < 0.79; p += 0.002) { calcularCuadro(p, t, { pie: 1, lado: 1, spot: t.spot }, c); v.push([c.tabla.cabeceo, c.tabla.giro].map(x => x * 180 / Math.PI)); }
  const cuanto = [0, 1].map(k => Math.max(...v.map(x => x[k])) - Math.min(...v.map(x => x[k])));
  assert.ok(Math.max(...cuanto) > 2 && Math.max(...cuanto) < 8, `${id}: ${cuanto.map(x => x.toFixed(1))}`);
}));

/* Lo que un skater mira en los de piso. El centro de la suela se mide desde el centro de la tabla, sin sus vueltas: a, a lo largo (+ hacia
   donde rueda); s, a lo ancho (+ hacia las puntas); y, alto. */
const DE_PISO = TRUCOS.filter(t => t.spot === 'suelo' && !t.apoyo), GIRAN = DE_PISO.filter(t => t.flip || t.shove), enPiso = pie => ({ pie, lado: pie, spot: 'suelo' });
const SALTO = 0.50, CAE = 0.62, aire = u => SALTO + (CAE - SALTO) * u;
const cada = (lista, fn) => lista.forEach(t => [1, -1].forEach(pie => fn(t, enPiso(pie), `${t.id} ${pie === 1 ? 'regular' : 'goofy'}`)));
const suela = f => V(0, -SUELA, (TALON + PUNTA) / 2).applyQuaternion(f.quat).add(f.pos);
const pisada = (t, como, u, k) => { calcularCuadro(aire(u), t, como, c); const v = suela(c.pies[k]).sub(c.tabla.pos).applyAxisAngle(V(0, 1, 0), -c.giroCuerpo); return { a: v.z, s: -como.pie * v.x, y: v.y, pisa: c.pies[k].pisa }; };
const masBajo = () => Math.min(...MADERA.map(m => m.clone().applyQuaternion(c.tabla.quat).add(c.tabla.pos).y - c.piso));

test('el pop pega: la cola llega al piso justo al despegar, y llega rápido', () => cada(DE_PISO, (t, como, n) => {
  calcularCuadro(SALTO - 1e-6, t, como, c);
  assert.ok(Math.abs(masBajo()) < 0.006, `${n}: la cola queda a ${masBajo().toFixed(3)} del piso`);
  const cabeceo = c.tabla.cabeceo;
  calcularCuadro(SALTO - 0.003, t, como, c);
  assert.ok(cabeceo - c.tabla.cabeceo > 0.12, `${n}: la nariz frena antes de pegar`);
}));
test('en un ollie la nariz sigue subiendo después del pop, y nivela arriba', () => TRUCOS.filter(t => !t.flip && !t.shove && t.id !== 'manual').forEach(t => {
  const { salto, cae } = app.tiemposDe(t, t.spot), nariz = u => calcularCuadro(salto + (cae - salto) * u, t, { pie: 1, lado: 1, spot: t.spot }, c).tabla.cabeceo * 180 / Math.PI, pop = nariz(0);
  let mas = [-9, 0];
  for (let u = 0; u < 0.4; u += 0.01) mas = [Math.max(mas[0], nariz(u)), nariz(u) > mas[0] ? u : mas[1]];
  assert.ok(mas[0] > pop + 8 && mas[0] < 55 && mas[1] >= 0.08 && mas[1] <= 0.15, `${t.id}: ${pop.toFixed(0)} en el pop y ${mas[0].toFixed(0)} en u ${mas[1].toFixed(2)}`);
}));
test('el pie de adelante raspa la lija hacia la nariz, con el canto de afuera abajo', () => cada(DE_PISO, (t, como, n) => {
  const u = t.flip || t.shove ? 0.08 : 0.32, sube = t.flip ? 0.05 : t.shove ? 0.02 : 0.14, a = k => { calcularCuadro(aire(k), t, como, c); return suela(c.pies[0]).sub(c.tabla.pos).applyQuaternion(c.tabla.quat.clone().invert()).z; };
  const antes = a(0), despues = a(u);
  assert.equal(c.pies[0].pisa, 1, `${n}: ya soltó la lija`);
  assert.ok(despues - antes > sube, `${n}: solo sube ${(despues - antes).toFixed(3)}`);
  const afuera = V(como.pie, 0, 0).applyQuaternion(c.pies[0].quat).applyQuaternion(c.tabla.quat.clone().invert()); // el lado del dedo chico
  assert.ok(afuera.z > 0.7 && afuera.y < -0.03, `${n}: el tobillo se echa al revés, ${afuera.y.toFixed(2)}`);
}));
test('patea por el canto que corresponde: kickflip por los talones, heelflip por las puntas', () => cada(DE_PISO.filter(t => t.flip), (t, como, n) => {
  const antes = pisada(t, como, 0, 0), sale = pisada(t, como, 0.25, 0), hacia = -Math.sign(t.flip);
  assert.ok(sale.s * hacia > 0.09 && sale.a > antes.a, `${n}: sale a ${sale.s.toFixed(3)} de ancho y ${sale.a.toFixed(3)} de largo`);
}));
test('en los shove el pie de atrás barre hacia donde se va la cola', () => {
  const barre = {};
  cada(GIRAN.filter(t => t.shove), (t, como, n) => {
    const corre = pisada(t, como, 0.16, 1).s - pisada(t, como, 0, 1).s;
    calcularCuadro(aire(0.22), t, como, c);
    const cola = -como.pie * V(0, 0, -0.35).applyQuaternion(c.tabla.quat).x;
    assert.ok(Math.abs(corre) > 0.05 && corre * cola > 0, `${n}: el pie corre ${corre.toFixed(3)} y la cola ${cola.toFixed(3)}`);
    barre[t.id] = Math.abs(corre);
  });
  assert.ok(barre.flip360 > barre.popShoveIt + 0.02, 'en el 360 flip la cuchareada es más larga');
});
test('se atrapa arriba: los pies sueltos mientras gira, y pisando la tabla derecha en u .82', () => cada(GIRAN, (t, como, n) => {
  [0, 1].forEach(k => assert.equal(pisada(t, como, 0.5, k).pisa, 0, `${n}: el pie ${k} sigue pegado mientras gira`));
  for (const u of [app.ATRAPA, 0.9, 1 - 1e-6]) {
    calcularCuadro(aire(u), t, como, c);
    const lija = V(0, 1, 0).applyQuaternion(c.tabla.quat), nariz = V(0, 0, 1).applyQuaternion(c.tabla.quat);
    assert.ok(c.pies[0].pisa === 1 && c.pies[1].pisa === 1 && lija.y > 0.999 && Math.abs(nariz.z) > 0.999, `${n} u ${u}: no está atrapada`);
  }
  calcularCuadro(aire(app.ATRAPA), t, como, c);
  assert.ok(c.tabla.pos.y - c.piso > 0.35, `${n}: se atrapa a ${(c.tabla.pos.y - c.piso).toFixed(2)} del piso`);
}));
test('la tabla sube y cae en parábola: siempre la misma aceleración', () => cada(DE_PISO, (t, como, n) => {
  const y = u => calcularCuadro(aire(u), t, como, c).tabla.pos.y, d = 0.02;
  for (let u = 0.34; u < 0.97; u += 0.03) assert.ok(Math.abs((y(u + d) - 2 * y(u) + y(u - d)) / (d * d) + 8 * 0.576) < 0.01, `${n} u ${u.toFixed(2)}`);
}));
test('goofy es el espejo exacto de regular', () => TRUCOS.forEach(t => t.spots.slice(0, 2).forEach(spot => {
  for (let i = 0; i <= 100; i++) {
    calcularCuadro(i / 100, t, { pie: 1, lado: 1, spot }, c); calcularCuadro(i / 100, t, { pie: -1, lado: -1, spot }, otro);
    const x = q => q.tabla.pos.x + (spot === 'suelo' ? 6.4 : 0), eje = spot === 'suelo' ? 0 : app.getActiveCopingX(spot, 1) + app.getActiveCopingX(spot, -1);
    const iguales = [[x(c) + x(otro), eje], [c.tabla.pos.y, otro.tabla.pos.y], [c.tabla.pos.z, otro.tabla.pos.z], [c.tabla.giro, -otro.tabla.giro], [c.tabla.flip, -otro.tabla.flip], [c.tabla.cabeceo, otro.tabla.cabeceo]];
    c.pies.forEach((f, k) => { const g = otro.pies[k]; iguales.push([f.pos.x - c.tabla.pos.x, otro.tabla.pos.x - g.pos.x], [f.pos.y, g.pos.y], [f.pos.z, g.pos.z], [f.pisa, g.pisa]); });
    iguales.forEach(([a, b], k) => assert.ok(Math.abs(a - b) < 1e-9, `${t.id} ${spot} p ${i / 100}, dato ${k}: ${a} y ${b}`));
  }
})));
test('los 180 caen en fakie, ruedan así un rato y vuelven por el otro lado', () => cada(DE_PISO.filter(t => t.cuerpo), (t, como, n) => {
  const nariz = p => V(0, 0, 1).applyQuaternion(calcularCuadro(p, t, como, c).tabla.quat);
  for (const p of [0.62, 0.7, 0.79]) assert.ok(nariz(p).z < -0.999, `${n} p ${p}`);
  assert.ok(nariz(aire(0.47)).x * nariz(0.885).x > 0, `${n}: sigue girando para el mismo lado`); // de ida y de vuelta pasa por el mismo costado
  assert.ok(nariz(0.99).z > 0.999, n);
}));
test('en el manual rueda en dos ruedas, viva, sin tocar adelante ni arrastrar la cola', () => cada([truco('manual')], (t, como, n) => {
  let antes = null, baja = false, vaivenes = 0, menos = 9, mas = -9;
  for (let p = 0.44; p <= 0.74; p += 0.0025) {
    calcularCuadro(p, t, como, c);
    const rueda = z => V(0, EJE_Y, z).applyQuaternion(c.tabla.quat).add(c.tabla.pos).y - RUEDA - c.piso, g = c.tabla.cabeceo * 180 / Math.PI;
    assert.ok(Math.abs(rueda(-EJE_Z)) < 0.001, `${n} p ${p.toFixed(3)}: las de atrás a ${rueda(-EJE_Z).toFixed(3)}`);
    assert.ok(rueda(EJE_Z) > 0.06, `${n} p ${p.toFixed(3)}: las de adelante a ${rueda(EJE_Z).toFixed(3)}`);
    assert.ok(masBajo() > 0.02, `${n} p ${p.toFixed(3)}: la cola a ${masBajo().toFixed(3)}`);
    if (antes !== null) { if (g < antes !== baja) vaivenes++; baja = g < antes; }
    antes = g; menos = Math.min(menos, g); mas = Math.max(mas, g);
  }
  assert.ok(vaivenes >= 4 && mas - menos > 3 && menos > 8 && mas < 18, `${n}: ${vaivenes} vaivenes, de ${menos.toFixed(1)} a ${mas.toFixed(1)} grados`);
}));
test('al empujar, el pie que pisa casi no resbala y nunca se hunde en el piso', () => {
  const t = truco('ollie');
  let z = null, resbala = 0, pisado = 0;
  for (let p = 0.03; p <= 0.20; p += 0.0005) {
    calcularCuadro(p, t, enPiso(1), c);
    const f = c.pies[1], alto = Math.min(...[TALON, PUNTA].map(l => V(0, -SUELA, l).applyQuaternion(f.quat).add(f.pos).y)) - c.piso;
    assert.ok(alto > -0.010, `p ${p.toFixed(3)}: ${alto.toFixed(3)}`);
    if (alto < 0.002 && p > 0.074 && p < 0.101) { if (z !== null) { resbala += Math.abs(f.pos.z - z); pisado += 0.0005 * 21; } z = f.pos.z; }
  }
  assert.ok(pisado > 0.4 && resbala < pisado * 0.25, `resbala ${resbala.toFixed(3)} en ${pisado.toFixed(2)} m`);
});
