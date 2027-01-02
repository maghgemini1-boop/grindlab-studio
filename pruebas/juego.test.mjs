// El juego: cómo se mueve el patinador, cómo se engancha y cuánto vale, sin dibujar nada
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

globalThis.window ??= globalThis;
globalThis.document ??= { documentElement: { cloneNode: () => ({ querySelectorAll: () => [], outerHTML: '' }), dataset: {} } };
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { outputFiles } = await build({
  stdin: { contents: ['fisica', 'terreno', 'trucos', 'puntos', 'niveles', 'plano', 'partida', 'misiones'].map(f => `export * from './src/deportes/patin-agresivo/juego/${f}.js';`).join('\n'), resolveDir: new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1') },
  bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'error'
});
const { crearFisica, crearTerreno, crearPuntos, elegirTruco, partirClave, FAMILIAS, NIVELES, GRUPOS, crearNiveles, SOUL, ANDAR, RAPIDO, PISOS, MURO, crearPartida, DURA, VIDA, MISIONES, crearMision, crearCarrera } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`);
const TODOS = Object.values(FAMILIAS).flatMap(f => [f.trucos, f.bs, f.doble].flatMap(g => Object.values(g || {})));
const terreno = crearTerreno(), NADA = { dobla: 0, empuja: false, frena: false };
const nuevo = (donde, azar = () => 0.3) => crearFisica(terreno, donde, azar);
function correr(f, seg, pide = NADA) { const todo = []; for (let t = 0; t < seg; t += 1 / 60) todo.push(...f.avanzar(typeof pide === 'function' ? pide(f.s) : pide, 1 / 60)); return todo; }
// Alguien que equilibra como una persona: empuja al lado contrario del que se va
const equilibra = s => ({ ...NADA, dobla: s.grind ? Math.max(-1, Math.min(1, -s.grind.eq * 3 - s.grind.veq)) : 0 });
const LLANO = { x: -18, z: 12.5, rumbo: Math.PI };
// Al lado de un obstáculo, a tantos metros de donde empieza, mirando a lo largo. lado: 1 o -1; dir: 1 de u0 a u1
const spot = id => terreno.spots.find(o => o.id === id);
const junto = (id, { lado = 1, dir = 1, antes = 4, aparte = 0.42 } = {}) => { const o = spot(id), orilla = o.baranda ? 0 : lado * o.ancho / 2; return { ...terreno.punto(o, dir > 0 ? o.u0 - antes : o.u1 + antes, orilla + lado * aparte), rumbo: o.mira + (dir > 0 ? 0 : Math.PI) }; };
const falta = (f, id, dir = 1) => { const o = spot(id), { u } = terreno.local(o, f.s.x, f.s.z, {}); return dir > 0 ? o.u0 - u : u - o.u1; };
const llegar = (f, id, queden, dir = 1) => { for (let i = 0; i < 900 && falta(f, id, dir) > queden; i++) f.avanzar(NADA, 1 / 60); };
const cajon = () => nuevo(junto('ledge'));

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
  const f = cajon(), pasó = [];
  llegar(f, 'ledge', 0.6); f.pedirTruco(SOUL); f.saltar(0.5);
  pasó.push(...correr(f, 0.75, equilibra)); assert.ok(f.s.grind, JSON.stringify(pasó)); assert.equal(f.s.grind.spot.id, 'ledge'); assert.ok(Math.abs(terreno.local(spot('ledge'), f.s.x, f.s.z, {}).w - spot('ledge').ancho / 2) < 1e-9, 'por la orilla de su lado');
  f.pedirTruco('makio'); pasó.push(...correr(f, 0.3, equilibra)); f.saltar(0); pasó.push(...correr(f, 1.5, equilibra));
  for (const q of ['engancha', 'cambia', 'suelta', 'aterriza']) assert.equal(pasó.filter(a => a.que === q).length, 1, q);
  assert.ok(!f.s.caido && !f.s.grind);
});
test('en todos los obstáculos, por los dos lados y hacia los dos lados, se engancha y se llega al final', () => {
  for (const o of terreno.spots.filter(x => !x.coping)) for (const lado of [-1, 1]) for (const dir of o.baja ? [1] : [1, -1]) {
    const f = nuevo(junto(o.id, { lado, dir, antes: 3.2 })), quien = `${o.id} lado ${lado} dir ${dir}`;
    llegar(f, o.id, 0.9, dir); f.pedirTruco(SOUL); f.saltar(0.5, true);
    const a = []; for (let i = 0; i < 60 * 12 && !f.s.caido && !a.some(x => x.que === 'aterriza'); i++) a.push(...f.avanzar(equilibra(f.s), 1 / 60));
    assert.ok(a.some(x => x.que === 'engancha' && x.spot === o.id), `${quien}: no enganchó`);
    assert.ok(a.some(x => x.que === 'suelta' && x.hastaElFinal), `${quien}: no llegó ${JSON.stringify(a)}`);
    assert.ok(a.some(x => x.que === 'aterriza') && !f.s.caido, `${quien}: no cayó bien ${JSON.stringify(a)}`);
  }
});
test('en el borde de cada quarter se engancha con un botón de truco, y se vuelve a rodar', () => {
  for (const { id, coping: q } of terreno.spots.filter(x => x.coping)) {
    const f = nuevo({ x: q.x + q.s * 5 - q.c * 2, z: q.z + q.c * 5 + q.s * 2, rumbo: q.mira + Math.PI + 0.15 }), a = []; let saltó = false;
    for (let i = 0; i < 60 * 15 && !f.s.caido && !a.some(x => x.que === 'aterriza'); i++) {
      if (!saltó && terreno.enQuarter(f.s.x, f.s.z)) { saltó = true; f.pedirTruco(SOUL); f.saltar(0.5, true); }
      a.push(...f.avanzar(equilibra(f.s), 1 / 60));
    }
    assert.ok(a.some(x => x.que === 'engancha' && x.spot === id && !x.fakie) && a.some(x => x.que === 'aterriza') && !f.s.caido, `${id}: ${JSON.stringify(a)}`);
  }
});
test('sin equilibrar se cae, pero no antes de un segundo y medio', () => {
  const f = nuevo(junto('infinito'));
  llegar(f, 'infinito', 0.7); f.saltar(0.5); correr(f, 0.9);
  assert.ok(f.s.grind); let t = f.s.grind.t; for (; t < 8 && !f.s.caido && f.s.grind; t += 1 / 60) f.avanzar(NADA, 1 / 60);
  assert.ok(f.s.caido && t > 1.5 && t < 6, `${t}`);
});
test('andando al azar por todo el parque nunca se sale, ni atraviesa el piso, ni se queda pegado', () => {
  let semilla = 11; const azar = () => (semilla = semilla * 16807 % 2147483647) / 2147483647, suelto = () => ({ x: -44 + azar() * 88, z: -31 + azar() * 62, rumbo: azar() * 6.3 });
  const tocados = new Set();
  for (let vez = 0; vez < 40; vez++) {
    const f = nuevo(undefined, azar); f.ajustes.cansa = vez % 2 === 0; f.poner(suelto()); let pide = NADA, quieto = 0, ax = 0, az = 0;
    for (let i = 0; i < 60 * 45; i++) {
      if (i % 25 === 0) pide = { dobla: Math.round(azar() * 2 - 1), empuja: azar() < 0.5, frena: false };
      if (azar() < 0.02) f.saltar(azar(), azar() < 0.5);
      if (azar() < 0.01) f.pedirTruco(TODOS[Math.floor(azar() * TODOS.length)]);
      f.avanzar(pide, 1 / 60).forEach(a => a.que === 'engancha' && tocados.add(a.spot));
      const { s } = f;
      for (const k of ['x', 'y', 'z', 'v', 'rumbo', 'vuelta', 'energia']) assert.ok(Number.isFinite(s[k]), k);
      assert.ok(s.x >= terreno.limites[0] && s.x <= terreno.limites[1] && s.z >= terreno.limites[2] && s.z <= terreno.limites[3], `afuera: ${s.x}, ${s.z}`);
      if (s.caido) { f.poner(suelto()); continue; }
      assert.ok(s.y > terreno.base(s.x, s.z) - 0.05, `bajo el piso en ${s.x.toFixed(2)}, ${s.z.toFixed(2)}: ${s.y.toFixed(2)}`);
      quieto = Math.hypot(s.x - ax, s.z - az) < 1e-4 ? quieto + 1 : 0; ax = s.x; az = s.z;
      assert.ok(quieto < 120, `pegado en ${s.x.toFixed(2)}, ${s.z.toFixed(2)}`);
    }
  }
  assert.ok(tocados.size > 15, `${tocados.size}`);
});
test('el parque: nada se encima, todo queda adentro y hay aire para entrar a cada obstáculo', () => {
  const sueltos = terreno.spots.filter(o => !o.coping);
  for (const o of sueltos) for (let u = o.u0; u <= o.u1; u += 0.5) for (const w of [-o.ancho / 2, o.ancho / 2]) {
    const p = terreno.punto(o, u, w); assert.ok(p.x > MURO.x0 + 1 && p.x < MURO.x1 - 1 && p.z > MURO.z0 + 1 && p.z < MURO.z1 - 1, `${o.id} se sale`);
    for (const otro of sueltos) if (otro !== o) { const l = terreno.local(otro, p.x, p.z, {}); assert.ok(!(l.u > otro.u0 - 0.6 && l.u < otro.u1 + 0.6 && Math.abs(l.w) < otro.ancho / 2 + 0.6), `${o.id} choca con ${otro.id}`); }
    assert.ok(!terreno.enQuarter(p.x, p.z), `${o.id} metido en un quarter`);
  }
  assert.ok(sueltos.length >= 18 && PISOS.length > 6 && sueltos.filter(o => o.largo >= 16).length >= 5, 'un parque grande, con bordes largos');
});
test('la stamina: empujar sin parar cansa, cansado rinde menos, y rodando tranquilo se recupera', () => {
  // Dando vueltas en el plano, para no topar con nada
  const f = nuevo(LLANO), vueltas = { ...NADA, empuja: true, dobla: 1 }; f.ajustes.cansa = true;
  const a = []; let t = 0;
  for (; t < 60 && !f.s.cansado; t += 1 / 60) a.push(...f.avanzar(vueltas, 1 / 60));
  assert.ok(f.s.cansado && t > 5 && t < 45 && a.some(x => x.que === 'cansado'), `${t}`); assert.ok(f.fuerza() < 0.9, `${f.fuerza()}`);
  f.saltar(1); const cansado = Math.max(...Array.from({ length: 40 }, () => { f.avanzar(NADA, 1 / 60); return f.s.y; }));
  const g = nuevo(LLANO); g.saltar(1); const fresco = Math.max(...Array.from({ length: 40 }, () => { g.avanzar(NADA, 1 / 60); return g.s.y; }));
  assert.ok(cansado < fresco && cansado > fresco * 0.4, `${cansado} ${fresco}`);
  correr(f, 1.5); const b = correr(f, 15, { ...NADA, dobla: 1 }); assert.ok(!f.s.cansado && b.some(x => x.que === 'repuesto'));
  const sin = nuevo(LLANO); correr(sin, 30, vueltas); assert.equal(sin.s.energia, 1, 'en el tutorial no cansa');
});
test('la partida: dura 2:30, las caídas bajan la vida, en cero se lesiona, y una línea limpia devuelve un poco', () => {
  assert.equal(DURA, 150);
  const p = crearPartida(); for (let t = 0; t < 149; t++) assert.ok(!p.correr(1, false));
  assert.ok(!p.correr(2, true), 'deja terminar lo que venía haciendo'); assert.ok(p.correr(0.1, false)); assert.equal(p.p.fin, 'tiempo'); assert.ok(!p.correr(1, false));
  const q = crearPartida(), cae = { porque: 'equilibrio', v: 4, vy: -2 };
  q.cae(cae); const una = q.p.vida; assert.ok(una < VIDA && una > 70);
  q.limpia(2); assert.equal(q.p.vida, una); q.limpia(3); assert.ok(q.p.vida > una); q.limpia(99); assert.equal(q.p.vida, VIDA);
  assert.ok(!q.golpe(2) && q.p.vida === VIDA); assert.ok(q.golpe(6) && q.p.vida < VIDA);
  let veces = 0; for (; !q.p.fin; veces++) q.cae(cae); assert.ok(veces >= 4 && veces <= 7, `${veces}`); assert.deepEqual([q.p.fin, q.p.vida], ['lesion', 0]);
  const suave = crearPartida(), fuerte = crearPartida(); suave.cae(cae); fuerte.cae({ porque: 'muro', v: 8, vy: -7 }); assert.ok(fuerte.p.vida < suave.p.vida);
});
test('las tres misiones se cumplen, y lo que hay que juntar está en lugares a los que se llega', () => {
  const linea = (trucos, ...tramos) => ({ que: 'linea', linea: { trucos, tramos } }), en = c => ({ que: 'cuadro', s: { x: c.x, y: c.y - 0.9, z: c.z } });
  const seco = crearMision(0, terreno);
  for (const o of ['ledge', 'ledge', 'rail', 'alto']) seco.avisa(linea(['a'], { spot: o })); assert.equal(seco.metas()[0].lleva, 3);
  seco.avisa(linea(['a', 'b', 'c'], { spot: 'infinito' })); assert.ok(!seco.lista());
  assert.equal(seco.avisa(linea(['a'], { spot: 'down_rail', baja: true, hastaElFinal: true })).at(-1).que, 'mision');
  const plano = crearMision(1, terreno); assert.equal(plano.cosas.length, 5);
  plano.cosas.forEach((c, i) => { const r = plano.avisa(en(c)); assert.equal(r[0].que, i === 4 ? 'mision' : 'avanza'); assert.equal(plano.avisa(en(c)).length, 0); });
  const disco = crearMision(2, terreno), cable = id => linea(['a'], { spot: id }), { cables } = MISIONES[2], taller = () => disco.cosas.find(c => c.tipo === 'disco'), entrega = disco.cosas.find(c => c.tipo === 'entrega');
  disco.avisa(cable(cables[0])); assert.equal(disco.metas()[1].lleva, 0, 'sin el disco no cuenta');
  disco.avisa(en(taller())); disco.avisa(cable(cables[0])); disco.avisa(cable(cables[0])); assert.equal(disco.metas()[1].lleva, 1);
  assert.equal(disco.avisa({ que: 'cae' })[0].que, 'pierde'); assert.deepEqual(disco.busca().map(c => c.tipo), ['disco']);
  disco.avisa(en(taller())); cables.slice(1).forEach(id => disco.avisa(cable(id))); assert.deepEqual(disco.busca(), [entrega]); assert.equal(disco.avisa(en(entrega))[0].que, 'mision');
  for (const m of MISIONES) { assert.ok((m.cables || []).every(spot)); const sueltas = crearMision(MISIONES.indexOf(m), terreno).cosas.filter(c => !c.en); sueltas.forEach(c => assert.ok(terreno.libre(c.x, c.z, terreno.base(c.x, c.z), 0.5), `${m.id} ${c.x},${c.z} tapado`)); }
  assert.ok(terreno.libre(MISIONES[2].parte.x, MISIONES[2].parte.z, 0, 0.6));
});
test('grindeando se alcanzan los pedazos que flotan sobre un borde, y desde el piso no', () => {
  for (const c of crearMision(1, terreno).cosas.filter(x => x.en)) {
    const o = spot(c.en), { w } = terreno.local(o, c.x, c.z, {}), lado = w < 0 ? -1 : 1;
    const pasar = salta => { const m = crearMision(1, terreno), f = nuevo(junto(c.en, { lado, antes: 3.2 })); let si = false; llegar(f, c.en, 0.9); if (salta) { f.pedirTruco(SOUL); f.saltar(0.5, true); } for (let i = 0; i < 300 && !f.s.caido; i++) { f.avanzar(equilibra(f.s), 1 / 60); si ||= m.avisa({ que: 'cuadro', s: f.s }).length > 0; } return si; };
    assert.ok(pasar(true), `${c.en} grindeando`); assert.ok(!pasar(false), `${c.en} desde el piso`);
  }
});
test('la carrera: las misiones se abren en orden, se guarda el récord y los spots; algo roto no rompe nada', () => {
  const ids = terreno.spots.map(o => o.id); let c = crearCarrera(null, ids);
  assert.ok(c.abierta(0) && !c.abierta(1) && !c.cumplir(1)); assert.ok(c.cumplir(0) && !c.cumplir(0) && c.abierta(1) && !c.abierta(2));
  assert.ok(c.marcar(500) && !c.marcar(400)); assert.ok(c.conquistar('ledge') && !c.conquistar('ledge') && !c.conquistar('nada'));
  c = crearCarrera(JSON.parse(JSON.stringify(c.guardar())), ids); assert.deepEqual([c.c.hechas, c.c.record, c.spots.size], [1, 500, 1]);
  for (const malo of [{ hechas: 99, record: 'x', spots: 'ledge' }, { hechas: -3, spots: [1, 'nada'] }, [], 7]) { const r = crearCarrera(malo, ids); assert.ok(r.c.hechas >= 0 && r.c.hechas <= MISIONES.length && r.spots.size === 0 && r.c.record === 0); }
  const n = crearNiveles({ nivel: 10 }), antes = TODOS.filter(n.tiene).length, nuevos = n.regalar(3); assert.equal(nuevos.length, 3); assert.equal(TODOS.filter(n.tiene).length, antes + 3);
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
    for (let i = 0; i < 900 && lugar.pasado() < 0; i++) { if (f.alAlcance()) en.push(i); f.avanzar(NADA, 1 / 60); }
    assert.ok(en.length > 40, `${id}: ${en.length}`);
    const cuadro = en[Math.round((en.length - 1) * cuando)]; f.poner(lugar);
    for (let i = 0; i < cuadro; i++) f.avanzar(NADA, 1 / 60);
    f.saltar(0.5); assert.ok(correr(f, 1.2, equilibra).some(a => a.que === 'engancha'), `${id} en ${cuadro}`);
  }
});
test('el nivel de equilibrio: sin hacer nada se cae, corrigiendo llega al final; con 0 no se cae nunca', () => {
  const probar = (equilibrio, parte, manda) => { const f = nuevo(); Object.assign(f.ajustes, { equilibrio, parte, carril: true }); f.poner(f.frenteA('ledge')); while (!f.alAlcance()) f.avanzar(NADA, 1 / 60); f.saltar(0.5); return correr(f, 8, manda); };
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
  const f = cajon();
  llegar(f, 'ledge', 0.6); f.s.vuelta = Math.PI; f.saltar(0.5);
  const a = correr(f, 0.75, equilibra), entra = a.find(x => x.que === 'engancha');
  assert.ok(entra && entra.fakie && entra.atras && entra.giro === 0, JSON.stringify(a));
  f.saltar(0); correr(f, 1.5);
  assert.ok(!f.s.caido && Math.cos(f.s.vuelta) < -0.9);
});
test('entra girando: mantener la dirección sigue girando, y el 180 y el 360 quedan como se cayó', () => {
  for (const [grados, atras] of [[180, true], [360, false]]) {
    const f = cajon(), seg = grados * Math.PI / 180 / 6.6;
    llegar(f, 'ledge', 1.6); f.saltar(1);
    const a = correr(f, 1.1, s => (s.grind ? equilibra(s) : { ...NADA, dobla: s.tiempoAire < seg ? 1 : 0 })), entra = a.find(x => x.que === 'engancha');
    assert.ok(entra, `${grados}: ${JSON.stringify(a)}`);
    assert.equal(entra.giro, grados); assert.equal(entra.atras, atras);
  }
});
test('entrar muy cruzado se cae', () => {
  const f = cajon();
  llegar(f, 'ledge', 0.6); f.saltar(0.5);
  const a = correr(f, 1, s => ({ ...NADA, dobla: s.tiempoAire < 0.23 ? 1 : 0 }));
  assert.equal(a.find(x => x.que === 'cae')?.porque, 'torcido', JSON.stringify(a));
});
test('al salir saltando gira solo si se suelta y se vuelve a apretar, y alcanza para un 360', () => {
  const salir = pide => { const f = cajon(); llegar(f, 'ledge', 0.6); f.saltar(0.5); correr(f, 0.75, equilibra); f.saltar(0); let t = 0; return [f, correr(f, 1.5, () => pide(t += 1 / 60))]; };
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
