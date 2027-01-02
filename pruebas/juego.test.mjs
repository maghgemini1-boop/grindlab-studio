// El juego: cómo se mueve el patinador, cómo se engancha y cuánto vale, sin dibujar nada
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

globalThis.window ??= globalThis;
globalThis.document ??= { documentElement: { cloneNode: () => ({ querySelectorAll: () => [], outerHTML: '' }), dataset: {} } };
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { outputFiles } = await build({
  stdin: { contents: ['fisica', 'terreno', 'trucos', 'puntos', 'niveles'].map(f => `export * from './src/deportes/patin-agresivo/juego/${f}.js';`).join('\n'), resolveDir: new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1') },
  bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'error'
});
const { crearFisica, crearTerreno, crearPuntos, elegirTruco, partirClave, FAMILIAS, NIVELES, GRUPOS, crearNiveles, SOUL, ANDAR, RAPIDO } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`);
const TODOS = Object.values(FAMILIAS).flatMap(f => [f.trucos, f.bs, f.doble].flatMap(g => Object.values(g || {})));
const terreno = crearTerreno(), NADA = { dobla: 0, empuja: false, frena: false };
const nuevo = (donde, azar = () => 0.3) => crearFisica(terreno, donde, azar);
function correr(f, seg, pide = NADA) { const todo = []; for (let t = 0; t < seg; t += 1 / 60) todo.push(...f.avanzar(typeof pide === 'function' ? pide(f.s) : pide, 1 / 60)); return todo; }
// Alguien que equilibra como una persona: empuja al lado contrario del que se va
const equilibra = s => ({ ...NADA, dobla: s.grind ? Math.max(-1, Math.min(1, -s.grind.eq * 3 - s.grind.veq)) : 0 });
const LLANO = { x: -6.4, z: 14, rumbo: Math.PI }, JUNTO_AL_CAJON = { x: -9.0, z: 9, rumbo: Math.PI }, ARRIBA = { x: 12.1, z: -13, rumbo: 0 };
const llegar = (f, z) => { for (let i = 0; i < 900 && Math.sign(f.s.z - z) === Math.sign(f.partida.z - z); i++) f.avanzar(NADA, 1 / 60); };

test('rueda solo, empuja hasta un tope y frena', () => {
  const f = nuevo(LLANO);
  correr(f, 1.6); assert.ok(Math.abs(f.s.v - ANDAR) < 0.05);
  correr(f, 1.5, { ...NADA, empuja: true }); assert.ok(f.s.v > ANDAR + 1 && f.s.v <= RAPIDO);
  correr(f, 1.2, { ...NADA, frena: true }); assert.equal(f.s.v, 0);
});
test('girar media vuelta cuenta 180 y sigue de espaldas; al empujar se da vuelta; a medio camino se cae', () => {
  const girar = (seg, sigue = NADA) => { const f = nuevo(LLANO); correr(f, 1); f.saltar(1); return [f, [...correr(f, seg, { ...NADA, dobla: 1 }), ...correr(f, 1.2, sigue)]]; };
  const [f, a] = girar(Math.PI / 6.6);
  assert.equal(a.find(x => x.que === 'aterriza').giro, 180); assert.ok(Math.cos(f.s.vuelta) < -0.95);
  correr(f, 1, { ...NADA, empuja: true }); assert.ok(Math.cos(f.s.vuelta) > 0.95);
  const g = nuevo(LLANO); correr(g, 1); g.saltar(0); // girando sin parar hasta tocar el piso
  const fin = correr(g, 0.95, s => ({ ...NADA, dobla: s.tiempoAire > 0.54 ? 1 : 0 }));
  assert.equal(fin.find(x => x.que === 'cae').porque, 'torcido');
});
test('saltando al lado de un cajón se engancha, cambia de truco y sale rodando', () => {
  const f = nuevo(JUNTO_AL_CAJON), pasó = [];
  llegar(f, 4.6); f.pedirTruco(SOUL); f.saltar(0.5);
  pasó.push(...correr(f, 0.75, equilibra)); assert.ok(f.s.grind, JSON.stringify(pasó)); assert.equal(f.s.grind.spot.id, 'ledge'); assert.ok(Math.abs(f.s.x + 9.45) < 1e-9, 'por la orilla de su lado');
  f.pedirTruco('makio'); pasó.push(...correr(f, 0.3, equilibra)); f.saltar(0); pasó.push(...correr(f, 1.5, equilibra));
  for (const q of ['engancha', 'cambia', 'suelta', 'aterriza']) assert.equal(pasó.filter(a => a.que === q).length, 1, q);
  assert.ok(!f.s.caido && !f.s.grind);
});
test('en los seis obstáculos, por los dos lados, se engancha y se llega al final', () => {
  for (const spot of terreno.spots) for (const lado of [-1, 1]) for (const dir of spot.baja ? [1] : [1, -1]) {
    const orilla = spot.baranda ? spot.x : spot.x + lado * 0.55, f = nuevo({ x: orilla + lado * 0.42, z: dir > 0 ? spot.z0 - 6 : spot.z1 + 6, rumbo: dir > 0 ? 0 : Math.PI });
    llegar(f, dir > 0 ? spot.z0 - 0.9 : spot.z1 + 0.9); f.saltar(0.5);
    const a = correr(f, 4, equilibra), quien = `${spot.id} lado ${lado} dir ${dir}`;
    assert.ok(a.some(x => x.que === 'engancha' && x.spot === spot.id), `${quien}: no enganchó`);
    assert.ok(a.some(x => x.que === 'suelta' && x.hastaElFinal), `${quien}: no llegó ${JSON.stringify(a)}`);
    assert.ok(a.some(x => x.que === 'aterriza') && !f.s.caido, `${quien}: no cayó bien ${JSON.stringify(a)}`);
  }
});
test('sin equilibrar se cae, pero no antes de un segundo y medio', () => {
  const f = nuevo({ x: 25.9, z: -13, rumbo: 0 });
  llegar(f, -6.6); f.saltar(0.5); correr(f, 0.9);
  assert.ok(f.s.grind); const g = f.s.grind; f.s.v = 1.6;
  let t = g.t; for (; t < 6 && !f.s.caido; t += 1 / 60) { f.s.v = 1.6; f.avanzar(NADA, 1 / 60); }
  assert.ok(f.s.caido && t > 1.5 && t < 4, `${t}`);
});
test('andando al azar por todo el parque nunca se sale, ni atraviesa el piso, ni se queda pegado', () => {
  let semilla = 11; const azar = () => (semilla = semilla * 16807 % 2147483647) / 2147483647;
  let enganches = 0;
  for (let vez = 0; vez < 40; vez++) {
    const f = nuevo(undefined, azar); let pide = NADA, quieto = 0, antes = 0;
    for (let i = 0; i < 60 * 45; i++) {
      if (i % 25 === 0) pide = { dobla: Math.round(azar() * 2 - 1), empuja: azar() < 0.5, frena: false };
      if (azar() < 0.02) f.saltar(azar());
      if (azar() < 0.01) f.pedirTruco(TODOS[Math.floor(azar() * TODOS.length)]);
      enganches += f.avanzar(pide, 1 / 60).filter(a => a.que === 'engancha').length;
      const { s } = f;
      for (const k of ['x', 'y', 'z', 'v', 'rumbo', 'vuelta']) assert.ok(Number.isFinite(s[k]), k);
      assert.ok(s.x >= terreno.limites[0] && s.x <= terreno.limites[1] && s.z >= terreno.limites[2] && s.z <= terreno.limites[3], `afuera: ${s.x}, ${s.z}`);
      assert.ok(s.y > terreno.base(s.x, s.z) - 0.3, `bajo el piso en ${s.x.toFixed(2)}, ${s.z.toFixed(2)}: ${s.y.toFixed(2)}`);
      if (s.caido) f.poner(f.partida);
      quieto = Math.hypot(s.x, s.z) === antes ? quieto + 1 : 0; antes = Math.hypot(s.x, s.z);
      assert.ok(quieto < 120, `pegado en ${s.x.toFixed(2)}, ${s.z.toFixed(2)}`);
    }
  }
  assert.ok(enganches > 20, `${enganches}`);
});
test('los puntos: la línea se multiplica, repetir vale menos, y caerse la pierde', () => {
  const ficha = () => ({ nombre: 'X', nivel: 'basico' }), p = crearPuntos(ficha), cae = { salto: true, giro: 0, desde: 0, hasta: 0 };
  const linea = (...ids) => { p.engancha({ truco: ids[0], giro: 0 }); ids.slice(1).forEach(truco => p.cambia({ truco })); p.suelta({ baja: true, hastaElFinal: true }); return p.aterriza(cae); };
  const una = linea('a', 'b'); assert.equal(una.puntos, 400); assert.deepEqual([una.tramos[0].cambios, una.tramos[0].baja], [1, true]);
  assert.equal(linea('a').puntos, 50); assert.equal(linea('a').puntos, 25);
  p.engancha({ truco: 'c', giro: 0 }); p.cae(); assert.equal(p.aterriza(cae), null);
  assert.equal(p.aterriza({ ...cae, giro: 360 }).puntos, 120);
});
test('las cuatro familias tienen los 39 trucos del visor, una vez cada uno y todos con su pose', () => {
  const { customPoses, hiddenTricks } = JSON.parse(readFileSync(new URL('../src/deportes/patin-agresivo/datos/mis-trucos.json', import.meta.url), 'utf8'));
  const claves = TODOS.map(c => { const { id, variacion } = partirClave(c); return `${id}:${variacion}`; });
  assert.deepEqual([...claves].sort(), Object.keys(customPoses).filter(c => !hiddenTricks.includes(c)).sort());
});
test('la misma dirección es el mismo truco en cada familia; FS y BS; dos toques', () => {
  const sale = (...a) => elegirTruco(...a).clave;
  assert.deepEqual(['soul', 'topside', 'negative'].map(f => sale(f, -1, 0)), ['mizou', 'custom_top_mizou_xahs', 'mizou:negative']);
  assert.equal(sale('soul'), SOUL);
  assert.ok(['custom_top_makio_fish_fishbrain_y0i7', 'custom_top_mizou_xahs'].includes(sale('topside', -1, -1)), 'sin diagonal, cae al lado');
  assert.deepEqual([sale('frame', 0, -1), sale('frame', 0, -1, { bs: true })], ['royale', 'custom_bs_royale_yzms']);
  assert.deepEqual([sale('frame', 0, 0, { doble: true }), sale('frame', 0, -1, { doble: true }), sale('frame', 1, 0, { doble: true }), sale('frame', 0, 0, { doble: true, bs: true })], ['ufo', 'custom_fs_cowboy_120h', 'savannah', 'backside']);
});
test('dos toques en el borde cuentan como un solo truco', () => {
  const p = crearPuntos(() => ({ nombre: 'X', nivel: 'basico' }));
  p.engancha({ truco: 'a', giro: 0 }); p.cambia({ truco: 'b' }); p.cambia({ truco: 'c', corrige: true });
  const l = p.aterriza({ salto: true, giro: 0, desde: 0, hasta: 0 });
  assert.deepEqual([l.trucos.join(), l.puntos, l.tramos[0].cambios], ['a,c', 400, 1]);
});
test('si se salta cuando dice ¡Ahora!, siempre se engancha; y de largo no alcanza', () => {
  for (const id of ['ledge', 'down_ledge']) for (const cuando of [0, 0.25, 0.5, 0.75, 1]) {
    const f = nuevo(); f.ajustes.carril = true;
    const lugar = f.frenteA(id), en = []; f.poner(lugar);
    for (let i = 0; i < 600 && lugar.dir * (f.s.z - lugar.fin) < 0; i++) { if (f.alAlcance()) en.push(f.s.z); f.avanzar(NADA, 1 / 60); }
    assert.ok(en.length > 40, `${id}: ${en.length}`);
    const z = en[Math.round((en.length - 1) * cuando)]; f.poner(lugar);
    while (lugar.dir * (z - f.s.z) > 1e-9) f.avanzar(NADA, 1 / 60);
    f.saltar(0.5); assert.ok(correr(f, 1.2, equilibra).some(a => a.que === 'engancha'), `${id} en ${z}`);
  }
});
test('el nivel de equilibrio: sin hacer nada se cae, corrigiendo llega al final; con 0 no se cae nunca', () => {
  const probar = (equilibrio, parte, manda) => { const f = nuevo(); Object.assign(f.ajustes, { equilibrio, parte, carril: true }); f.poner(f.frenteA('ledge')); while (!f.alAlcance()) f.avanzar(NADA, 1 / 60); f.saltar(0.5); return correr(f, 3.5, manda); };
  const { equilibrio, parte } = NIVELES[3].pasos[0];
  assert.ok(probar(equilibrio, parte, NADA).some(a => a.que === 'cae'));
  assert.ok(probar(equilibrio, parte, equilibra).some(a => a.que === 'suelta' && a.hastaElFinal));
  assert.ok(probar(0, parte, { ...NADA, dobla: 1 }).some(a => a.que === 'suelta' && a.hastaElFinal));
});
test('el tutorial se completa paso a paso, abre de a uno, y después la práctica gana los 39 trucos', () => {
  let n = crearNiveles(); const linea = (trucos, tramo = {}) => ({ que: 'linea', linea: { trucos, tramos: [{ cambios: trucos.length - 1, hastaElFinal: true, ...tramo }] } });
  const cuadro = (pide, v = 4) => ({ que: 'cuadro', s: { v }, pide: { ...NADA, ...pide }, dt: 0.5 }), cae = mas => ({ que: 'aterriza', salto: true, giro: 0, aire: 0.8, ...mas });
  assert.ok(!n.salta() && !n.tieneGrupo('soul'));
  const hacer = { dobla: () => [cuadro({ dobla: 1 }), cuadro({ dobla: -1 })], empuja: () => [cuadro({ empuja: true }, 6)], frena: () => [cuadro({ frena: true }, 0)], salta: () => [cae(), cae()], alto: () => [cae({ aire: 1 })], sal: () => [linea([SOUL], { hastaElFinal: false })],
    final: () => [linea([SOUL]), linea([SOUL])], cambio: () => [linea([SOUL, 'makio'])], combo: () => [linea([SOUL, 'makio', SOUL])], giro: () => [cae({ giro: 180 })], bajada: () => [linea([SOUL], { baja: true })], mezcla: () => [linea(['soul', SOUL])] };
  for (let i = 0; !n.listo(); i++) {
    assert.ok(i < 40, 'no avanza');
    const p = n.actual(), antes = n.nivel() * 10 + n.paso();
    if (p.da) assert.ok(n.tiene(p.da), `${p.id} se pide sin tenerlo`);
    (hacer[p.id] ? hacer[p.id]() : Array.from({ length: p.veces || 1 }, () => linea([p.da]))).forEach(e => n.avisa(e));
    assert.equal(n.nivel() * 10 + n.paso() > antes, true, p.id);
    n = crearNiveles(JSON.parse(JSON.stringify(n.guardar()))); // cerrar y volver a abrir no pierde nada
  }
  assert.ok(n.tieneGrupo('negative') && !n.tiene('ufo'));
  for (let i = 0; i < 80; i++) for (const g in GRUPOS) n.avisa(linea([GRUPOS[g][0]]));
  assert.ok(TODOS.every(n.tiene)); assert.ok(n.coleccion().every(g => g.lleva === g.de && !g.faltan));
});
test('un avance guardado roto no rompe nada; abrir todo no lo cambia', () => {
  for (const malo of [{ nivel: 99 }, { nivel: -1, trucos: 'x' }, { nivel: 3, paso: 7, trucos: ['nada'], practica: null }]) assert.ok(crearNiveles(malo).actual());
  const n = crearNiveles({ nivel: 4 }), antes = JSON.stringify(n.guardar());
  n.abrirTodo(true); assert.ok(TODOS.every(n.tiene) && !n.actual()); n.abrirTodo(false); assert.equal(JSON.stringify(n.guardar()), antes); assert.ok(!n.tiene('ufo'));
});
test('un truco que falta sale como el básico; una familia sin ganar no sale', () => {
  const tiene = c => [SOUL, 'makio', 'frontside'].includes(c);
  assert.equal(elegirTruco('soul', 0, -1, { tiene }).clave, 'makio'); assert.equal(elegirTruco('soul', -1, 0, { tiene }).clave, SOUL);
  assert.equal(elegirTruco('topside', 0, 0, { tiene }), null); assert.equal(elegirTruco('frame', 0, 0, { tiene, bs: true, doble: true }).clave, 'frontside');
});

test('fakie: rodando de espaldas entra, desliza y sale de espaldas', () => {
  const f = nuevo(JUNTO_AL_CAJON);
  llegar(f, 4.6); f.s.vuelta = Math.PI; f.saltar(0.5);
  const a = correr(f, 0.75, equilibra), entra = a.find(x => x.que === 'engancha');
  assert.ok(entra && entra.fakie && entra.atras && entra.giro === 0, JSON.stringify(a));
  f.saltar(0); correr(f, 1.5);
  assert.ok(!f.s.caido && Math.cos(f.s.vuelta) < -0.9);
});
test('entra girando: mantener la dirección sigue girando, y el 180 y el 360 quedan como se cayó', () => {
  for (const [grados, atras] of [[180, true], [360, false]]) {
    const f = nuevo(JUNTO_AL_CAJON), seg = grados * Math.PI / 180 / 6.6;
    llegar(f, 5.6); f.saltar(1);
    const a = correr(f, 1.1, s => (s.grind ? equilibra(s) : { ...NADA, dobla: s.tiempoAire < seg ? 1 : 0 })), entra = a.find(x => x.que === 'engancha');
    assert.ok(entra, `${grados}: ${JSON.stringify(a)}`);
    assert.equal(entra.giro, grados); assert.equal(entra.atras, atras);
  }
});
test('entrar muy cruzado se cae', () => {
  const f = nuevo(JUNTO_AL_CAJON);
  llegar(f, 4.6); f.saltar(0.5);
  const a = correr(f, 1, s => ({ ...NADA, dobla: s.tiempoAire < 0.23 ? 1 : 0 }));
  assert.equal(a.find(x => x.que === 'cae')?.porque, 'torcido', JSON.stringify(a));
});
test('al salir saltando gira solo si se suelta y se vuelve a apretar, y alcanza para un 360', () => {
  const salir = pide => { const f = nuevo(JUNTO_AL_CAJON); llegar(f, 4.6); f.saltar(0.5); correr(f, 0.75, equilibra); f.saltar(0); let t = 0; return [f, correr(f, 1.5, () => pide(t += 1 / 60))]; };
  const [f, a] = salir(() => ({ ...NADA, dobla: 1 }));
  assert.equal(a.find(x => x.que === 'aterriza').giro, 0); assert.ok(!f.s.caido);
  for (const grados of [180, 360]) {
    const [g, b] = salir(t => ({ ...NADA, dobla: t > 0.15 && t < 0.15 + grados * Math.PI / 180 / 6.6 ? 1 : 0 }));
    assert.equal(b.find(x => x.que === 'aterriza')?.giro, grados, JSON.stringify(b)); assert.ok(!g.s.caido);
  }
});
test('los puntos: fakie y giro de entrada van pegados al nombre, también si se corrige el truco', () => {
  const p = crearPuntos(id => ({ nombre: id, nivel: 'basico' }));
  p.engancha({ truco: 'a', giro: 180, fakie: true }); p.cambia({ truco: 'b', corrige: true });
  assert.deepEqual(p.actual().nombres, ['Fakie 180 b']);
});
