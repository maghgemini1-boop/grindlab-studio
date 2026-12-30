// Modo SKATE: las reglas, qué truco sale y lo que se guarda
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decir, marcar, nuevaPartida, quien, saltarTruco } from '../src/comun/duelo/reglas.js';
import { adornos, filtrar, sortear } from '../src/comun/duelo/sorteo.js';
import { crearNavegador } from './base.mjs';
import { cargar } from './base-skate.mjs';

const nueva = (mas = {}) => nuevaPartida({ palabra: 'SKATE', nombres: ['Nico', 'Cata'], ...mas });
// caen: por ronda, si cae cada rider: [Nico, Cata]. Devuelve la partida y cuántos trucos nuevos salieron
function jugar(p, caen) {
  let trucos = 0;
  for (const ronda of caen) for (let i = 0; i < 2 && p.pierde === null; i++) { const [sigue, otro] = marcar(p, ronda[quien(p)]); p = sigue; if (otro) trucos++; }
  return { p, trucos };
}

test('cada uno tiene un intento, y si cae uno solo gana una letra', () => {
  let [p, otro] = marcar(nueva(), false);
  assert.deepEqual([quien(p), otro, p.letras], [1, false, [0, 0]], 'el segundo intenta el mismo truco');
  [p, otro] = marcar(p, true);
  assert.deepEqual([p.letras, otro], [[0, 1], true]);
  assert.match(decir(p)[0], /Letra para Cata: S/);
  assert.equal(quien(p), 1, 'ahora parte el otro');
});
test('si cae el primero, el segundo igual lo intenta', () => {
  assert.deepEqual(jugar(nueva(), [[true, false]]).p.letras, [1, 0]);
});
test('los dos la hacen, o los dos caen: no hay letra y sale otro truco', () => {
  const { p, trucos } = jugar(nueva(), [[false, false], [true, true], [false, false]]);
  assert.deepEqual([p.letras, trucos], [[0, 0], 3]);
});
test('la última letra da otra oportunidad, y si se salva el juego sigue', () => {
  const casi = jugar(nueva(), Array(4).fill([false, true])).p;
  assert.deepEqual(casi.letras, [0, 4]);
  const ultima = jugar(casi, [[false, true]]).p;
  assert.deepEqual([ultima.letras, ultima.salva, quien(ultima), ultima.pierde], [[0, 4], 1, 1, null]);
  assert.match(decir(ultima)[1], /Última oportunidad: Cata/);
  const [salvo, otro] = marcar(ultima, false);
  assert.deepEqual([salvo.letras, salvo.pierde, salvo.salva, otro], [[0, 4], null, null, true]);
  const [fin, mas] = marcar(ultima, true);
  assert.deepEqual([fin.letras, fin.pierde, mas], [[0, 5], 1, false]);
  assert.equal(decir(fin)[1], '¡Ganó Nico!');
  assert.deepEqual(marcar(fin, true), [fin, false], 'terminada, no pasa nada más');
});
test('sin última oportunidad se pierde al tiro, también con BLADE', () => {
  const { p } = jugar(nueva({ palabra: 'BLADE', ultima: false }), Array(5).fill([true, false]));
  assert.deepEqual([p.letras, p.pierde, decir(p)[0]], [[5, 0], 0, 'Nico completó BLADE']);
});
test('Otro truco: nadie gana letra y parte el mismo', () => {
  const p = saltarTruco(marcar(nueva(), true)[0]);
  assert.deepEqual([p.letras, quien(p), p.hizo], [[0, 0], 0, [null, null]]);
});

test('no repite trucos hasta que salieron todos, ni dos veces seguidas', () => {
  const filas = ['a', 'b', 'c', 'd'].map(clave => ({ clave }));
  let vistos = [], salen = [];
  for (let i = 0; i < 40; i++) { const [f, ya] = sortear(filas, vistos); salen.push(f.clave); vistos = ya; }
  assert.equal(new Set(salen.slice(0, 4)).size, 4);
  salen.forEach((s, i) => assert.notEqual(s, salen[i + 1]));
  assert.equal(sortear([{ clave: 'a' }], ['a'])[0].clave, 'a', 'si hay uno solo, ese');
});
test('los filtros y los extras', () => {
  const filas = [{ nivel: 'basico', familia: 'soul' }, { nivel: 'pro', familia: 'soul' }, { nivel: 'basico', familia: 'groove' }];
  assert.equal(filtrar(filas, { niveles: ['basico'], sin: ['groove'] }).length, 1);
  for (let i = 0; i < 200; i++) assert.ok(adornos(['a', 'b', 'c', 'd', 'e']).length <= 2, 'nunca más de dos a la vez');
  assert.deepEqual(adornos([]), []);
});

const GUARDADO = `export * from './src/comun/duelo/guardado.js';`;
const DEPORTE = { id: 'patin', palabras: ['SKATE', 'BLADE'], niveles: [['basico'], ['intermedio'], ['avanzado']], familias: [['soul'], ['groove']], extras: [['fakie']] };
test('recuerda la configuración y la partida, y descarta lo que no sirve', async () => {
  const navegador = crearNavegador(), { app } = await cargar(GUARDADO, { navegador });
  assert.deepEqual(app.leerAjustes(DEPORTE), { palabra: 'SKATE', nombres: ['', ''], avatares: [null, null], niveles: ['basico', 'intermedio'], sin: [], extras: [], ultima: true });
  const ajustes = { palabra: 'BLADE', nombres: ['Nico', 'Cata'], avatares: ['tuyo', 'bolt'], niveles: ['avanzado'], sin: ['soul'], extras: ['fakie'], ultima: false };
  app.guardarAjustes('patin', ajustes);
  assert.deepEqual(app.leerAjustes(DEPORTE), ajustes);
  app.guardarAjustes('patin', { ...ajustes, palabra: 'OTRA', niveles: ['no'], sin: ['no'], extras: 'x', nombres: [1, 'un nombre larguísimo'] });
  const raro = app.leerAjustes(DEPORTE);
  assert.deepEqual([raro.palabra, raro.niveles, raro.sin, raro.extras, raro.nombres], ['SKATE', ['basico', 'intermedio'], [], [], ['', 'un nombre larg']]);

  assert.equal(app.leerJuego('patin'), null);
  const juego = { partida: marcar(nueva(), true)[0], truco: { clave: 'soul' }, vistos: ['soul'], atras: [], parque: 'neon' };
  app.guardarJuego('patin', juego);
  assert.deepEqual(app.leerJuego('patin'), juego);
  assert.equal(app.leerJuego('skate'), null, 'cada deporte tiene la suya');
  app.guardarJuego('patin', { ...juego, partida: { ...juego.partida, letras: [9, 0] } });
  assert.equal(app.leerJuego('patin'), null);
  app.guardarJuego('patin', null);
  assert.equal(app.leerJuego('patin'), null);
  assert.deepEqual([app.nombreLimpio('  Nico   Pro ', 0), app.nombreLimpio('', 1)], ['Nico Pro', 'Rider 2']);
});

test('skate: solo salen los listos que se pueden en ese spot, y los de obstáculo por las dos caras', async () => {
  const { app } = await cargar(`export * from './src/deportes/skate/duelo/trucos.js'; export * from './src/deportes/skate/estado/lista.js';`);
  const piso = app.filasDuelo('suelo'), cajon = app.filasDuelo('ledge');
  assert.ok(piso.length >= 8 && piso.every(f => !f.cara && app.trucosVisibles().includes(app.trucoPorId(f.id))));
  assert.equal(cajon.filter(f => f.cara === 'fs').length, cajon.filter(f => f.cara === 'bs').length);
  assert.ok(cajon.every(f => f.id !== 'feeble'), 'el feeble nunca va en un cajón');
  for (const f of [...piso, ...cajon]) assert.ok(app.sirve(app.armar(f, ['switch'], f.cara ? 'ledge' : 'suelo')), f.clave);
  assert.equal(app.armar(piso.find(f => f.id === 'kickflip'), ['switch'], 'suelo').nombre, 'Switch Kickflip');
  assert.equal(app.sirve({ id: 'kickflip', spot: 'ledge' }), false);
});
test('patín: cada truco de la lista se arma con cualquier extra, sin perder su nombre ni su pose', async () => {
  const { app } = await cargar(`export * from './src/deportes/patin-agresivo/duelo/trucos.js'; export { getValidEntrySpinsForTrick } from './src/deportes/patin-agresivo/estado/giros.js';`, { navegador: crearNavegador() });
  const filas = app.filasDuelo(), extras = app.EXTRAS_DUELO.map(([id]) => id), familias = app.familiasDuelo().map(([id]) => id), niveles = app.NIVELES_DUELO.map(([id]) => id);
  assert.ok(filas.length >= 16);
  assert.equal(new Set(filas.map(f => f.clave)).size, filas.length);
  for (const f of filas) {
    assert.ok(familias.includes(f.familia) && niveles.includes(f.nivel), f.clave);
    for (const llevan of [[], ...extras.map(e => [e]), extras]) {
      const t = app.armarValores(f, llevan, filas, { spot: 'ledge', lado: 'left' }), v = t.valores;
      assert.ok(t.nombre.includes(f.nombre), `${t.nombre}: ${f.nombre}`);
      if (!llevan.length) assert.equal(t.nombre, f.nombre);
      assert.equal(v.ledgeSide, llevan.includes('switch') ? 'right' : 'left');
      assert.equal(v.switchUpActive, llevan.includes('cambio'));
      if (v.entryMode !== 'direct') assert.ok(app.getValidEntrySpinsForTrick(f.t).includes(v.entrySpin), t.nombre);
      assert.ok(app.sirve(JSON.parse(JSON.stringify(t)), ['ledge']), 'sobrevive a guardarse');
      assert.ok(app.conPose(v).activePose.body, t.nombre);
    }
  }
  assert.equal(app.sirve({ valores: { obstacle: 'q_pared' } }, ['ledge']), false);
});
