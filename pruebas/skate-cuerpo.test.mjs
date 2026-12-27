// El cuerpo sobre la tabla: piernas que llegan sin estirarse, canillas que no se echan y cuello dentro de sus topes
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { anotar, cargar, lugaresDe, POSTURAS, revisarTope } from './base-skate.mjs';

const { app, THREE } = await cargar(`
  export { TRUCOS } from './src/deportes/skate/datos/trucos.js';
  export { calcularCuadro, crearCuadro } from './src/deportes/skate/motor/cuadro.js';
  export { ritmoEn, tiemposDe, VUELTAS_POR_SEGUNDO } from './src/deportes/skate/motor/fases.js';
  export { ponerCuerpo } from './src/deportes/skate/cuerpo/index.js';
  export { CADERAS } from './src/deportes/skate/cuerpo/caderas.js';
  export { PUESTAS } from './src/deportes/skate/datos/puestas.js';
  export { ponerCadera } from './src/deportes/skate/cuerpo/cadera.js';
  export { doblarPiernas, rodillas } from './src/deportes/skate/cuerpo/piernas.js';
  export { llevarManos } from './src/deportes/skate/cuerpo/brazos.js';
  export { ponerTorso } from './src/deportes/skate/cuerpo/torso.js';
  export { chestPivot, headPivot, hipAnchorL, hipAnchorR, pelvisGroup, ponerTalla, shAnchorL, shAnchorR, talla } from './src/comun/avatar/esqueleto.js';
  export { armL, armR, legL } from './src/comun/avatar/extremidades.js';
  export { rebuildAvatar } from './src/comun/avatar/armado.js';
  export { ELENCO } from './src/comun/avatar/elenco.js';
  export { state } from './src/comun/estado/estado.js';`);
app.rebuildAvatar();
const c = app.crearCuadro(), G = 180 / Math.PI;
const TALLAS = [{ pierna: 1, tronco: 1, brazo: 1, cabeza: 1 }, { pierna: 0.88, tronco: 0.92, brazo: 0.90, cabeza: 1.02 }, { pierna: 1.10, tronco: 1.06, brazo: 1.08, cabeza: 0.98 }];
/* Grados que se echa la canilla en cada fase. El plan pedía 40 siempre. Con los pies en la tabla y el peso encima va cerca de eso: agachado
   hondo, una canilla de verdad llega a unos 45. En el aire no carga nada y la rodilla sube mucho más. Al empujar manda la pierna que
   vuelve por atrás, como al correr: ahí la canilla queda casi acostada. */
const CANILLA = { rodar: 42, agachar: 43, pop: 43, vuelo: 57, apoyo: 43, salir: 47, absorber: 43, empujar: 71 };
const hL = new THREE.Vector3(), hR = new THREE.Vector3();

const medio = () => { app.ponerCadera(c); app.ponerTorso(c); return app.doblarPiernas(c); }; // sin mover las mallas: son miles de cuadros
function piernas(p, t, como) {
  app.calcularCuadro(p, t, como, c);
  const { rodillaL, rodillaR } = medio(), [L, R] = como.pie === 1 ? [c.pies[0], c.pies[1]] : [c.pies[1], c.pies[0]];
  hL.setFromMatrixPosition(app.hipAnchorL.matrixWorld); hR.setFromMatrixPosition(app.hipAnchorR.matrixWorld);
  const mide = (cadera, rodilla, tobillo) => {
    const muslo = cadera.clone().sub(rodilla), canilla = tobillo.clone().sub(rodilla);
    return { largo: cadera.distanceTo(tobillo) / app.talla.pierna, dobla: muslo.angleTo(canilla) * G, canilla: Math.acos(Math.min(1, -canilla.y / canilla.length())) * G };
  };
  const l = mide(hL, rodillaL, L.pos), r = mide(hR, rodillaR, R.pos);
  return como.pie === 1 ? { delante: l, atras: r } : { delante: r, atras: l };
}

test('cada puesta de apoyo tiene su cadera', () => {
  Object.keys(app.CADERAS).forEach(n => assert.ok(app.PUESTAS[n], n));
  app.TRUCOS.filter(t => t.apoyo).forEach(t => [t.apoyo, t.apoyo.cajon, t.apoyo.baranda].filter(a => a && a.puesta).forEach(a => assert.ok(app.CADERAS[a.puesta], `${t.id}: ${a.puesta}`)));
});
test('las piernas llegan sin estirarse ni encogerse de más y el cuello no se pasa, en tres tallas', () => {
  const corta = new Map(), larga = new Map(), canilla = {}, gira = new Map(), tuerce = new Map(), adelante = new THREE.Vector3(), derecha = new THREE.Quaternion();
  TALLAS.forEach((talla, k) => {
    app.ponerTalla(talla);
    app.TRUCOS.forEach(t => lugaresDe(t).forEach(como => {
      for (let i = 0; i <= 100; i++) {
        const m = piernas(i / 100, t, como), n = `${t.id} ${como.spot} pie ${como.pie} lado ${como.lado} p ${i / 100} ${c.fase} talla ${k}`;
        for (const q of ['delante', 'atras']) {
          assert.ok(Number.isFinite(m[q].largo + m[q].canilla), n);
          anotar(corta, t.id, -m[q].largo, `${n} ${q}`);
          anotar(larga, t.id, m[q].largo, `${n} ${q}`);
          anotar(canilla[c.fase] ||= new Map(), t.id, m[q].canilla, `${n} ${q}`);
        }
        // La cabeza respecto del pecho, medida en el esqueleto: cuánto se da vuelta, y cuánto se tuerce en total
        adelante.set(0, 0, 1).applyQuaternion(app.headPivot.quaternion);
        anotar(gira, t.id, Math.abs(Math.atan2(adelante.x, adelante.z)) * G, n);
        anotar(tuerce, t.id, app.headPivot.quaternion.angleTo(derecha) * G, n);
      }
    }));
  });
  app.ponerTalla(TALLAS[0]);
  revisarTope('pierna encogida (en negativo)', corta, -0.40);
  revisarTope('pierna estirada', larga, 0.84);
  Object.entries(canilla).forEach(([fase, medidos]) => revisarTope(`canilla echada al ${fase}`, medidos, CANILLA[fase]));
  revisarTope('cuello: giro sobre el pecho', gira, 75); // una persona llega a unos 80 grados
  revisarTope('cuello: torcido en total', tuerce, 80);
});
/* Tirones: lo que se mueve en un cuadro, a 60 por segundo y al ritmo de verdad. La cabeza y el pecho, en grados y en el mundo; la cadera y
   las manos, en centímetros y sin contar el avance. El BS 180 llegó a girar la cabeza 46 grados en un solo cuadro. */
const POR_CUADRO = { cabeza: 9, pecho: 8, manos: 13, cadera: 6.5 };
test('nada pega un tirón: tope por cuadro de cabeza, pecho, manos y cadera', () => {
  const mide = Object.fromEntries(Object.keys(POR_CUADRO).map(n => [n, new Map()])), giroDe = o => o.getWorldQuaternion(new THREE.Quaternion());
  app.TRUCOS.forEach(t => POSTURAS.forEach(([pie, lado]) => {
    let antes = null;
    for (let p = 0; p < 1.03; p += app.VUELTAS_POR_SEGUNDO * app.ritmoEn(p % 1, t, t.spot) / 60) { // un poco más de una vuelta: también mira el empalme
      app.calcularCuadro(p % 1, t, { pie, lado, spot: t.spot }, c); app.ponerCadera(c); app.ponerTorso(c); app.pelvisGroup.updateMatrixWorld(true);
      const { manoL, manoR } = app.llevarManos(c);
      const sin = v => v.clone().setZ(v.z - c.tabla.avance), n = `${t.id} pie ${pie} lado ${lado} p ${(p % 1).toFixed(3)}`;
      const va = { cabeza: giroDe(app.headPivot), pecho: giroDe(app.chestPivot), manoL: sin(manoL), manoR: sin(manoR), cadera: sin(app.pelvisGroup.position) };
      if (antes) {
        for (const q of ['cabeza', 'pecho']) anotar(mide[q], t.id, va[q].angleTo(antes[q]) * G, n);
        for (const q of ['manoL', 'manoR']) anotar(mide.manos, t.id, va[q].distanceTo(antes[q]) * 100, n);
        anotar(mide.cadera, t.id, va.cadera.distanceTo(antes.cadera) * 100, n);
      }
      antes = va;
    }
  }));
  Object.entries(POR_CUADRO).forEach(([q, tope]) => revisarTope(`${q} por cuadro`, mide[q], tope));
});
test('al empujar, ninguna persona da un hundón, aunque tenga la pierna corta', () => {
  const de = app.state.avatar, t = app.TRUCOS.find(x => x.id === 'kickflip'), medidos = new Map();
  try {
    app.ELENCO.forEach(({ id, avatar }) => {
      app.state.avatar = avatar; app.rebuildAvatar();
      let antes = null;
      for (let p = 0.02; p < 0.23; p += app.VUELTAS_POR_SEGUNDO * app.ritmoEn(p, t, 'suelo') / 60) {
        app.calcularCuadro(p, t, { pie: 1, lado: 1, spot: 'suelo' }, c); app.ponerCadera(c);
        const { y } = app.pelvisGroup.position;
        if (antes !== null) anotar(medidos, id, Math.abs(y - antes) * 1000, `p ${p.toFixed(3)}`);
        antes = y;
      }
    });
  } finally { app.state.avatar = de; app.rebuildAvatar(); }
  revisarTope('milímetros que baja o sube la cadera en un cuadro', medidos, 15); // con el pie en el piso hasta más atrás llegaba a 24
});
/* La cara vista desde las tomas Tres cuartos y Frente, a 4 metros. Un brazo puede cruzarla al pasar, pero no quedarse ahí. */
test('ningún brazo se queda tapando la cara', () => {
  const V = () => new THREE.Vector3(), cara = V(), mira = V(), ojo = V(), rayo = V(), v = V(), hombro = V(), dedos = V(), medidos = new Map();
  const cruza = (a, b, lejos) => { for (let k = 0; k <= 1; k += 0.125) { const cerca = v.copy(a).lerp(b, k).sub(ojo).dot(rayo); if (cerca < lejos - 0.05 && v.addScaledVector(rayo, -cerca).length() * lejos / cerca < 0.085) return true; } return false; };
  app.TRUCOS.filter(t => t.listo).forEach(t => t.spots.filter(s => ['suelo', 'ledge', 'rail'].includes(s)).forEach(spot => (spot === 'suelo' ? [1] : [1, -1]).forEach(lado => {
    const { apoyo } = t, desde = apoyo && (apoyo.miraNariz || apoyo.cuelga && spot === 'ledge') ? lado : 1, alla = apoyo && Math.abs(apoyo.giro) < 60 && apoyo.giro * lado * desde > 0;
    for (const [toma, theta, phi] of [['34', alla ? 0.45 : 0.92, 1.16], ['frente', 0.22, 1.24]]) for (let p = 0.26, seguidos = 0; p < 0.97; p += app.VUELTAS_POR_SEGUNDO * app.ritmoEn(p, t, spot) / 60) {
      app.calcularCuadro(p, t, { pie: 1, lado, spot }, c); app.ponerCadera(c); app.ponerTorso(c); app.pelvisGroup.updateMatrixWorld(true);
      const m = app.llevarManos(c), { x, y } = app.pelvisGroup.position;
      cara.set(0, 0.10, 0.09).applyMatrix4(app.headPivot.matrixWorld);
      ojo.set(-desde * Math.sin(theta) * Math.sin(phi), Math.cos(phi), Math.cos(theta) * Math.sin(phi)).multiplyScalar(4).add(v.set(x * 0.55 + c.tabla.pos.x * 0.45, c.piso + Math.min(1.55, (y - c.piso) * 0.78), c.tabla.avance));
      rayo.subVectors(cara, ojo);
      const lejos = rayo.length();
      rayo.normalize();
      const seVe = mira.set(0, 0, 1).transformDirection(app.headPivot.matrixWorld).dot(rayo) < -0.2;
      const tapa = seVe && [[app.shAnchorL, m.codoL, m.manoL], [app.shAnchorR, m.codoR, m.manoR]].some(([ancla, codo, mano]) => cruza(hombro.setFromMatrixPosition(ancla.matrixWorld), codo, lejos) || cruza(codo, dedos.copy(mano).sub(codo).setLength(mano.distanceTo(codo) + 0.09).add(codo), lejos));
      seguidos = tapa ? seguidos + 1 : 0;
      anotar(medidos, t.id, seguidos, `${spot} lado ${lado} ${toma} p ${p.toFixed(3)}`);
    }
  })));
  revisarTope('cuadros seguidos con la cara tapada', medidos, 8); // 0,13 s. En los slides llegó a 38
});
test('cada persona patina a su manera, y con ninguna se rompen las piernas', () => {
  const de = app.state.avatar, poses = [], kickflip = app.TRUCOS.find(t => t.id === 'kickflip'), como = { pie: 1, lado: 1, spot: 'suelo' };
  try {
    app.ELENCO.forEach(({ id, avatar }) => {
      app.state.avatar = avatar; app.rebuildAvatar();
      for (const t of [kickflip, app.TRUCOS.find(x => x.id === 'smith')]) for (let i = 0; i <= 100; i++) {
        const m = piernas(i / 100, t, { ...como, spot: t.spot });
        for (const q of ['delante', 'atras']) assert.ok(m[q].largo > 0.39 && m[q].largo < 0.85, `${id} ${t.id} p ${i / 100} ${q} ${m[q].largo}`);
      }
      app.calcularCuadro(0.25, kickflip, como, c); app.ponerCuerpo(c, 0);
      poses.push([id, app.chestPivot.getWorldQuaternion(new THREE.Quaternion())]);
    });
  } finally { app.state.avatar = de; app.rebuildAvatar(); }
  const distinta = Math.max(...poses.map(([, a]) => Math.max(...poses.map(([, b]) => a.angleTo(b) * G))));
  if (process.env.MEDIR) console.log('entre el más fiero y el más relajado, grados de pecho:', distinta);
  assert.ok(distinta > 6, distinta);
});
/* El peso va donde apoya. La masa del cuerpo se estima con cadera, pecho, cabeza y rodillas, y se mide a lo largo de la tabla: desde el punto
   que toca (si queda lejos, se caería) y la cadera desde el centro de la tabla (el signo es la silueta: + hacia la nariz). */
const PESO = { fiveO: -1, manual: -1, smith: -1, feeble: -1, tailslide: -1, nosegrind: 1, crooked: 1, noseslide: 1, fiftyFifty: 0, boardslide: 0, lipslide: 0 };
test('el peso va atrás, adelante o al centro, según dónde apoya el truco', () => {
  const en = o => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), eje = new THREE.Vector3();
  app.TRUCOS.filter(t => t.apoyo).forEach(t => lugaresDe(t).forEach(({ spot, pie, lado }) => {
    let masa = 0, corre = 0, n = 0;
    for (let p = 0.48; p <= 0.72; p += 0.01, n++) {
      piernas(p, t, { spot, pie, lado }); app.pelvisGroup.updateMatrixWorld(true);
      const { rodillaL, rodillaR } = app.rodillas, cadera = en(app.pelvisGroup);
      const cuerpo = cadera.clone().multiplyScalar(0.42).addScaledVector(en(app.chestPivot), 0.30).addScaledVector(en(app.headPivot), 0.10).addScaledVector(rodillaL, 0.09).addScaledVector(rodillaR, 0.09);
      eje.set(0, 0, 1).applyQuaternion(c.tabla.quat).setY(0).normalize();
      masa += cuerpo.sub(c.contacto.pos).dot(eje); corre += cadera.sub(c.tabla.pos).dot(eje);
    }
    masa /= n; corre /= n;
    const donde = `${t.id} ${spot} pie ${pie} lado ${lado}: masa ${masa.toFixed(3)}, cadera ${corre.toFixed(3)}`, va = PESO[t.id];
    assert.ok(Math.abs(masa) < 0.10, donde);
    assert.ok(va ? corre * va > 0.12 : Math.abs(corre) < 0.06, donde);
  }));
});
test('antes de un 180 los hombros cargan en contra, y al saltar se adelantan', () => {
  const adelante = o => { const v = new THREE.Vector3(0, 0, 1).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion())); return Math.atan2(v.x, v.z) * G; };
  const pecho = (id, pie, p) => { app.calcularCuadro(p, app.TRUCOS.find(t => t.id === id), { pie, lado: pie, spot: 'suelo' }, c); app.ponerCadera(c); app.ponerTorso(c); app.pelvisGroup.updateMatrixWorld(true); const d = adelante(app.chestPivot) - adelante(app.pelvisGroup); return ((d + 540) % 360) - 180; };
  for (const pie of [1, -1]) for (const [id, va] of [['fs180', 1], ['bs180', -1]]) {
    const sentido = va * pie, contra = (pecho(id, pie, 0.474) - pecho('ollie', pie, 0.474)) * sentido, luego = (pecho(id, pie, 0.545) - pecho('ollie', pie, 0.545)) * sentido;
    if (process.env.MEDIR) console.log(id, pie, 'carga', contra.toFixed(1), 'se adelanta', luego.toFixed(1));
    assert.ok(contra < -15 && luego > 8, `${id} pie ${pie}: carga ${contra}, después ${luego}`);
  }
});
test('en el smith la pierna de adelante va casi recta y la de atrás doblada', () => {
  const m = piernas(0.6, app.TRUCOS.find(t => t.id === 'smith'), { pie: 1, lado: -1, spot: 'rail' });
  if (process.env.MEDIR) console.log(m);
  assert.ok(m.delante.dobla > 125 && m.delante.dobla > m.atras.dobla + 25, JSON.stringify(m));
});
/* Los brazos (cuerpo/estilo.js) y la cadera están escritos en estos momentos de motor/fases.js. Si esto falla es que Tabla movió una fase
   o le cambió el nombre: hay que correr lo mismo las poses del cuerpo, y recién después cambiar los números de aquí. */
test('las fases del motor son las que el cuerpo tiene escritas', () => {
  const de = (id, spot) => { const { clase, salto, cae, sale, baja, acomoda } = app.tiemposDe(app.TRUCOS.find(t => t.id === id), spot); return { clase, salto, cae, sale, baja, acomoda }; };
  assert.deepEqual(de('kickflip', 'suelo'), { clase: 'piso', salto: 0.50, cae: 0.62, sale: undefined, baja: undefined, acomoda: [0.29, 0.40] });
  assert.deepEqual(de('fiftyFifty', 'ledge'), { clase: 'obstaculo', salto: 0.32, cae: 0.44, sale: 0.80, baja: 0.89, acomoda: [0.19, 0.265] });
  assert.deepEqual(de('manual', 'suelo'), { clase: 'manual', salto: 0.38, cae: 0.44, sale: 0.74, baja: 0.80, acomoda: [0.27, 0.36] });
  const fases = (id, spot) => { const t = app.TRUCOS.find(x => x.id === id), van = []; for (let i = 0; i <= 1000; i++) { app.calcularCuadro(i / 1000, t, { pie: 1, lado: 1, spot }, c); if (!van.length || van.at(-1)[0] !== c.fase) van.push([c.fase, i / 1000]); } return van.flat().join(' '); };
  assert.equal(fases('kickflip', 'suelo'), 'rodar 0 empujar 0.03 rodar 0.2 agachar 0.4 pop 0.482 vuelo 0.5 absorber 0.62');
  assert.equal(fases('fiftyFifty', 'ledge'), 'rodar 0 empujar 0.02 rodar 0.17 agachar 0.24 pop 0.302 vuelo 0.32 apoyo 0.44 salir 0.8 absorber 0.89');
  assert.equal(fases('manual', 'suelo'), 'rodar 0 empujar 0.03 rodar 0.2 agachar 0.38 apoyo 0.44 salir 0.74 rodar 0.8');
});
test('con las mallas puestas tampoco hay NaN, y con dt = 0 la pose no cambia', () => ['kickflip', 'fiftyFifty', 'boardslide', 'manual'].forEach(id => {
  const t = app.TRUCOS.find(x => x.id === id), como = { pie: -1, lado: 1, spot: t.spot };
  const pose = p => { app.calcularCuadro(p, t, como, c); app.ponerCuerpo(c, 0); return [...app.pelvisGroup.position.toArray(), ...app.armL.hand.position.toArray(), ...app.armR.hand.position.toArray(), ...app.legL.mesh.geometry.attributes.position.array]; };
  for (const p of [0.1, 0.47, 0.6, 0.9]) {
    const a = pose(p); pose(0.3);
    assert.ok(a.every(Number.isFinite), `${id} ${p}`);
    assert.deepEqual(pose(p), a, `${id} ${p}`);
  }
}));
