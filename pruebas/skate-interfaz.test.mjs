// Lo que se lee y se elige en el skate: cada truco con su texto, su lugar y su cara; y lo guardado
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { crearNavegador } from './base.mjs';
import { cargar } from './base-skate.mjs';

const MODULOS = ['comun/estado/estado.js', 'comun/parque/medidas.js', 'deportes/skate/datos/trucos.js', 'deportes/skate/datos/textos.js', 'deportes/skate/estado/lista.js', 'deportes/skate/estado/guardado.js', 'deportes/skate/estado/estado-skate.js',
  'deportes/skate/estado/sorteo.js', 'deportes/skate/estado/buscador.js', 'deportes/skate/interfaz/pies-en-palabras.js', 'deportes/skate/interfaz/dibujo-pies.js', 'deportes/skate/datos/puestas.js'];
const abrir = opciones => cargar(MODULOS.map(m => `export * from './src/${m}';`).join('\n'), opciones);

test('los 20 trucos tienen texto, nivel, familia, y abren donde se puede', async () => {
  const { app: { FAMILIAS, infoDe, NIVELES, TEXTOS, tieneCaras, TRUCOS } } = await abrir();
  assert.equal(TRUCOS.length, 20);
  assert.equal(new Set(TRUCOS.map(t => t.id)).size, 20);
  assert.deepEqual(Object.keys(TEXTOS).sort(), TRUCOS.map(t => t.id).sort());
  for (const t of TRUCOS) {
    for (const k of ['frase', 'nota', 'tambien']) assert.ok(TEXTOS[t.id][k], `${t.id}: ${k}`);
    assert.ok(TEXTOS[t.id].nota.length <= 130, `${t.id}: la nota son dos o tres líneas en un teléfono`);
    assert.ok(TEXTOS[t.id].frase.length <= 60, `${t.id}: la frase va en una línea`);
    assert.ok(NIVELES[t.nivel] && FAMILIAS[t.familia], t.id);
    assert.ok(t.spots.includes(t.spot), `${t.id} abre donde se puede`);
    assert.equal(tieneCaras(t), !infoDe(t.spot).libre, `${t.id}: solo los de obstáculo tienen cara`);
    if (t.cara) assert.ok(['fs', 'bs'].includes(t.cara), t.id);
    assert.ok(t.spots.every(s => infoDe(s)), t.id);
  }
  assert.ok(TRUCOS.find(t => t.id === 'feeble').spots.every(s => !s.includes('ledge')), 'el feeble nunca va en un cajón');
});

test('sin borradores se ven solo los listos; con ?borradores=1, todos', async () => {
  const normal = (await abrir()).app, todos = (await abrir({ direccion: '?borradores=1' })).app;
  assert.deepEqual(normal.trucosVisibles().map(t => t.id), normal.TRUCOS.filter(t => t.listo).map(t => t.id));
  for (const id of ['kickflip', 'ollie', 'fiftyFifty', 'boardslide']) assert.ok(normal.trucosVisibles().some(t => t.id === id), id);
  assert.equal(todos.trucosVisibles().length, 20);
  assert.equal(normal.trucoVecino('kickflip', -1), normal.trucosVisibles().at(-1), 'da la vuelta');
});

test('con el skate lanzado, el público no ve los borradores ni con ?borradores=1', async () => {
  const { app } = await abrir({ direccion: '?borradores=1', lanzado: true, define: { __LABORATORIO__: 'false' } });
  assert.deepEqual(app.trucosVisibles().map(t => t.id), app.TRUCOS.filter(t => t.listo).map(t => t.id));
});

test('el nombre lleva la cara solo en los de obstáculo, y en cada lugar hay un truco', async () => {
  const { app: { nivelDe, nombreCompleto, sePuedeEn, trucoPara, trucoPorId, TRUCOS } } = await abrir();
  assert.equal(nombreCompleto(trucoPorId('boardslide'), 'bs'), 'BS Boardslide');
  assert.equal(nombreCompleto(trucoPorId('kickflip'), 'fs'), 'Kickflip');
  assert.equal(nivelDe(trucoPorId('boardslide'), 'fs'), 'intermedio');
  assert.equal(nivelDe(trucoPorId('boardslide'), 'bs'), 'basico');
  for (const spot of new Set(TRUCOS.flatMap(t => t.spots))) assert.ok(sePuedeEn(trucoPara(spot), spot), spot);
});

test('vuelve al último truco, lugar y postura, y descarta lo que no sirve', async () => {
  const navegador = crearNavegador(), { app } = await abrir({ navegador });
  Object.assign(app.state, { activeTrickId: 'boardslide', obstacle: 'kink_rail', pie: -1, cara: 'fs' });
  app.guardarSkate();
  const otra = (await abrir({ navegador })).app;
  otra.recuperarSkate();
  assert.deepEqual([otra.state.activeTrickId, otra.state.obstacle, otra.state.pie, otra.state.cara], ['boardslide', 'kink_rail', -1, 'fs']);
  const malo = (await abrir({ navegador: crearNavegador({ grindlab_skate_v1: { pie: 3, truco: 'boardslide', obstaculo: 'suelo', cara: 'x' } }) })).app;
  malo.recuperarSkate();
  assert.deepEqual([malo.state.activeTrickId, malo.state.obstacle, malo.state.pie], ['boardslide', 'rail', 1]);
  const viejo = (await abrir({ navegador: crearNavegador({ grindlab_skate_v1: { truco: 'constructor' } }) })).app;
  viejo.recuperarSkate();
  assert.equal(viejo.state.activeTrickId, 'kickflip');
});

test('si el navegador no deja guardar, cambiar de truco no avisa en la pantalla; perder tu tabla, sí', async () => {
  const avisos = [], lleno = { localStorage: { getItem: () => null, setItem() { throw new Error('lleno'); }, removeItem() {} } };
  const { app } = await cargar(`export * from './src/comun/estado/almacen.js'; export * from './src/deportes/skate/estado/guardado.js';`, { navegador: lleno, avisos });
  app.guardarSkate();
  assert.deepEqual(avisos, []);
  app.escribir('x', {}, 'tu tabla');
  assert.equal(avisos.length, 1);
});

test('el buscador entiende otros nombres, y Frontside o Backside', async () => {
  const { app: { buscar, TEXTOS, TRUCOS } } = await abrir(), primero = texto => buscar(TRUCOS, texto).trucos[0]?.id;
  const PIDEN = {
    'tre flip': 'flip360', treflip: 'flip360', '360': 'flip360', crooks: 'crooked', 'k-grind': 'crooked', fifty: 'fiftyFifty', '50 50': 'fiftyFifty', 5050: 'fiftyFifty', '5-0': 'fiveO', 'five o': 'fiveO',
    'kick flip': 'kickflip', kikflip: 'kickflip', 'pop shuvit': 'popShoveIt', 'pop shove it': 'popShoveIt', 'frontside shove it': 'fsShoveIt', 'fs 180': 'fs180', 'backside 180': 'bs180', OLIE: 'ollie',
    'smith grind': 'smith', 'tail slide': 'tailslide', 'fs boardslide': 'boardslide', 'Backside tailslide': 'tailslide', 'varial flip': 'varialKickflip', wheelie: 'manual', manual: 'manual', cincuenta: 'fiftyFifty'
  };
  for (const [texto, id] of Object.entries(PIDEN)) assert.equal(primero(texto), id, texto);
  for (const t of TRUCOS) { assert.equal(primero(t.nombre), t.id, t.nombre); assert.ok(TEXTOS[t.id].tambien.split(' ').every(p => buscar(TRUCOS, p).trucos.includes(t)), `${t.id}: cada otro nombre lo encuentra`); }
  assert.equal(buscar(TRUCOS, 'frontside boardslide').cara, 'fs');
  assert.equal(buscar(TRUCOS, 'bs smith').cara, 'bs');
  assert.equal(buscar(TRUCOS, 'smith').cara, undefined);
  assert.equal(buscar(TRUCOS, 'zzz').trucos.length, 0);
});

test('los tipos y los niveles cuentan lo que hay', async () => {
  const { app: { cuantos, deNivel, FAMILIAS, NIVELES, TIPOS, TRUCOS } } = await abrir(), familias = Object.keys(FAMILIAS);
  assert.deepEqual(['todos', ...familias].sort(), Object.keys(TIPOS).sort(), 'cada tipo tiene su frase');
  assert.deepEqual(familias.map(f => cuantos(TRUCOS, f)), [5, 4, 1, 6, 4]);
  for (const n of ['todos', ...Object.keys(NIVELES)]) { const lista = deNivel(TRUCOS, n); assert.equal(familias.reduce((s, f) => s + cuantos(lista, f), 0), cuantos(lista, 'todos'), n); }
});

test('Sorpréndeme: 200 tiradas posibles, sin repetir el tipo, y parte con los que más impresionan', async () => {
  const { app: { crearSorteo, infoDe, tieneCaras, TRUCOS } } = await abrir();
  for (const lista of [TRUCOS, TRUCOS.filter(t => ['kickflip', 'ollie', 'fiftyFifty', 'boardslide'].includes(t.id))]) for (const parte of lista) {
    const sortear = crearSorteo(lista), dados = [];
    let actual = parte;
    for (let i = 0; i < 200; i++) {
      const { truco, cara, spot } = sortear(actual);
      assert.ok(lista.includes(truco) && truco.spots.includes(spot), `${truco.id} en ${spot}`);
      assert.equal(['fs', 'bs'].includes(cara), tieneCaras(truco), truco.id);
      if (truco.id === 'feeble') assert.ok(infoDe(spot).isRail);
      assert.notEqual(truco.familia, actual.familia, `${actual.id} y después ${truco.id}`);
      dados.push(`${cara || ''}${truco.id}`);
      actual = truco;
    }
    if (lista === TRUCOS && parte.id === 'kickflip') assert.deepEqual(dados.slice(0, 3), ['bstailslide', 'flip360', 'fslipslide']);
    if (lista === TRUCOS) for (const d of ['bstailslide', 'flip360', 'fslipslide']) assert.ok(dados.slice(0, 6).includes(d), `${parte.id}: ${d} sale pronto`);
  }
});

test('"Dónde va cada pie" dice lo mismo que los números del motor', async () => {
  const { app: { momentosDePies, PUESTAS, TRUCOS, trucoPorId } } = await abrir();
  for (const t of TRUCOS) for (const spot of t.spots) {
    const momentos = momentosDePies(t, spot);
    assert.equal(momentos.length, t.cara ? 2 : 1, t.id);
    for (const { titulo, puesta, delante, atras, nota } of momentos) {
      const { delante: d, atras: a } = PUESTAS[puesta], donde = `${t.id}, ${titulo}`;
      assert.ok(titulo && nota, donde);
      assert.equal(/Sobre la nariz/.test(delante), d.a > 0.265, donde);
      assert.equal(/Sobre los tornillos/.test(delante), d.a >= 0.16 && d.a <= 0.265, donde);
      assert.equal(/cola/.test(atras), a.a <= -0.30, donde);
      assert.equal(/dedos asomados/.test(delante), d.c >= 0.03, donde);
      assert.equal(/talón asomado/.test(delante), d.c <= -0.03, donde);
      assert.equal(/diagonal/.test(delante), d.gira >= 25, donde);
    }
  }
  const nota = id => momentosDePies(trucoPorId(id), trucoPorId(id).spot).at(-1).nota;
  assert.match(nota('kickflip'), /patea .*los talones/);
  assert.match(nota('heelflip'), /patea .*los dedos/);
  assert.match(nota('popShoveIt'), /hacia los talones/);
  assert.match(nota('fsShoveIt'), /hacia los dedos/);
  for (const t of TRUCOS.filter(x => x.familia !== 'manual' && x.id !== 'manual')) assert.match(momentosDePies(t, t.spot)[0].nota, /golpea la cola|como en el ollie/, `${t.id}: sin el golpe de la cola no hay pop`);
  for (const id of ['fiveO', 'smith', 'feeble', 'tailslide', 'manual']) assert.match(nota(id), /peso va atrás/, id);
  for (const id of ['nosegrind', 'crooked', 'noseslide']) assert.match(nota(id), /peso va adelante/, id);
});

test('el dibujo de los pies en goofy es el espejo del de regular, y el borde pasa por el lado que toca', async () => {
  const { app: { dibujoPies, momentosDePies, trucoPorId, TRUCOS } } = await abrir();
  const sin = (svg, pie) => svg.replace(`scale(1 ${pie})`, '').replace(/<text.*?<\/text>/g, '');
  for (const t of TRUCOS) for (const cara of ['fs', 'bs']) for (const m of momentosDePies(t, t.spot)) {
    const regular = dibujoPies(m, { pie: 1, cara }), goofy = dibujoPies(m, { pie: -1, cara });
    assert.equal(sin(regular, 1), sin(goofy, -1), `${t.id} ${cara}`);
    assert.ok(!/NaN|undefined/.test(regular), t.id);
    assert.ok(regular.indexOf('Izq.') < regular.indexOf('Der.') && goofy.indexOf('Der.') < goofy.indexOf('Izq.'), 'primero el de adelante');
  }
  // Smith en backside: la nariz se aparta del obstáculo, así que el borde queda del lado de los talones (arriba) por delante. En el feeble, al revés
  const alto = id => Number(dibujoPies(momentosDePies(trucoPorId(id), 'rail')[1], { pie: 1, cara: 'bs' }).match(/class="borde" d="M\S+ \S+L\S+ (\S+)"/)[1]);
  assert.ok(alto('smith') < -5 && alto('feeble') > 5);
});

test('la flecha del dibujo va a lo largo del borde, hacia donde se avanza, y cabe en el cuadro', async () => {
  const { app: { dibujoPies, momentosDePies, TRUCOS } } = await abrir();
  for (const t of TRUCOS) for (const pie of [1, -1]) for (const cara of ['fs', 'bs']) for (const m of momentosDePies(t, t.spot)) {
    const svg = dibujoPies(m, { pie, cara }), donde = `${t.id} ${cara} ${pie} ${m.titulo}`, flechas = [...svg.matchAll(/class="avance"[^>]*translate\((\S+) (\S+)\)(?: rotate\((\S+)\))?/g)];
    assert.equal(flechas.length, 1, donde);
    const [x, y, gira] = flechas[0].slice(1).map(n => Number(n || 0));
    assert.ok(Math.abs(x) <= 49 && Math.abs(y) <= 20, `${donde}: ${x} ${y}`);
    if (!m.apoyo || m.apoyo.en === 'ruedasTras') { assert.equal(gira, 0, donde); continue; }
    const [x0, y0, x1, y1] = svg.match(/class="borde" d="M(\S+) (\S+)L(\S+) (\S+)"/).slice(1).map(Number), borde = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI;
    assert.ok(Math.abs(borde - gira) < 0.2, `${donde}: la flecha va a ${gira} y el borde a ${borde}`);
  }
});

test('elegir un truco que se puede aquí no cambia lugar ni cara; si no se puede, va a donde abre', async () => {
  const { app: { estado, preparar, TRUCOS, ui } } = await cargar(`export * as preparar from './src/deportes/skate/preparar.js'; export * as ui from './src/deportes/skate/interfaz/index.js';
    export * as estado from './src/comun/estado/estado.js'; export { TRUCOS } from './src/deportes/skate/datos/trucos.js'; import './src/comun/avatar/armado.js';`, { pagina: true });
  preparar.prepararSkate();
  const { state } = estado;
  state.sheet = 'avatar'; // con el vestidor abierto no se dibuja el truco: aquí basta con el estado
  for (const cara of ['fs', 'bs']) for (const spot of ['suelo', 'ledge', 'rail', 'down_ledge', 'down_rail', 'kink_ledge', 'kink_rail']) for (const t of TRUCOS) {
    Object.assign(state, { obstacle: spot, cara });
    ui.mostrarTruco(t.id);
    const queda = t.spots.includes(spot), donde = `${t.id} desde ${spot} ${cara}`;
    assert.equal(state.obstacle, queda ? spot : t.spot, donde);
    if (t.cara) assert.equal(state.cara, queda ? cara : t.cara, donde);
  }
});

test('ninguna palabra del patín en lo que escribe el skate, y los estilos no tocan al patín', async () => {
  const { app: { CARAS, GLOSARIO, momentosDePies, POSTURAS, TEXTOS, TIPOS, TRUCOS } } = await abrir();
  const MALAS = /pat[ií]n(?!ador|ar)|patines|soul|grove|groove|h-?block|topside|negative|chasis|savannah|royale|agresivo/i;
  const textos = JSON.stringify([TEXTOS, TIPOS, CARAS, POSTURAS, GLOSARIO, TRUCOS.flatMap(t => t.spots.map(s => momentosDePies(t, s)))]);
  assert.ok(!MALAS.test(textos), textos.match(MALAS)?.[0]);
  const carpeta = new URL('../src/deportes/skate/interfaz/', import.meta.url);
  for (const f of await readdir(carpeta)) {
    const codigo = (await readFile(new URL(f, carpeta), 'utf8')).replace(/\/\*[^]*?\*\/|\/\/ .*$/gm, '').replace(/\bpatines: \[/g, ''); // la clave de la pestaña de equipo es común
    assert.ok(!MALAS.test(codigo), `${f}: ${codigo.match(MALAS)?.[0]}`);
  }
  const css = (await readFile(new URL('../src/estilos/skate.css', import.meta.url), 'utf8')).replace(/\/\*[^]*?\*\//g, '');
  for (const linea of css.split('\n').map(l => l.trim()).filter(l => l && !/^[@#}).]/.test(l))) assert.match(linea, /^body\[data-deporte="skate"\]/, linea);
  assert.ok(!/^\s*\./m.test(css), 'ninguna clase suelta');
});
