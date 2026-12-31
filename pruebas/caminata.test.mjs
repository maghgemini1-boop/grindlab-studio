// Caminar de un lugar a otro: por dónde, y que los pies no resbalen
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { segundoRider } from '../doble.mjs';
import { abrir as abrirBase, crearNavegador } from './base.mjs';
import { cargar } from './base-skate.mjs';

const abrir = () => cargar(`export * as uno from './src/deportes/patin-agresivo/motor/descanso.js';
  export * as companero from './src/deportes/patin-agresivo/motor/companero.js';
  export * from './src/deportes/patin-agresivo/motor/caminata.js';
  export * from './src/deportes/patin-agresivo/motor/lugares.js';
  export * from './src/comun/parque/senderos.js';
  export * as patines from './src/deportes/patin-agresivo/equipo/patines.js';
  export { armL, legL, legR } from './src/comun/avatar/extremidades.js';
  export { rebuildAvatar } from './src/comun/avatar/armado.js';
  export { hipAnchorL, hipAnchorR, talla } from './src/comun/avatar/esqueleto.js';
  export { ELENCO } from './src/comun/avatar/elenco.js';
  export { state } from './src/comun/estado/estado.js';
  export { LUGARES as SPOTS_AZOTEA } from './src/comun/parque/azotea/estructura.js';
  export { LUGARES as SPOTS_ABAJO } from './src/comun/parque/subterraneo/trazado.js';
  export { LUGARES as SPOTS_NUEVO } from './src/comun/parque/neon-nuevo/trazado.js';`, { plugins: [segundoRider] });
const MARCO = { x: 0, y: 0, z: 0, giro: 0 }, PARADO = [[0.15, 0.05, 12], [0.165, -0.06, 20]];
const afuera = l => (l.muro ? { x: l.x + Math.sin(l.mira) * 0.9, z: l.z + Math.cos(l.mira) * 0.9, mira: l.mira } : l);

test('entre todos los lugares de un parque hay por dónde ir, sin pisar nada, y los pies no resbalan', async () => {
  const { app } = await abrir(), base = await abrirBase(crearNavegador());
  const spots = { neon: base.spotsDelNeon(), azotea: app.SPOTS_AZOTEA, subterraneo: app.SPOTS_ABAJO, neonNuevo: app.SPOTS_NUEVO };
  const peor = { gira: 0, abre: 1, en: '' };
  for (const [parque, lugares] of Object.entries(app.LUGARES)) {
    const mapa = base.mapaDe(parque, spots[parque]);
    for (const a of lugares) for (const b of lugares) {
      if (a.id >= b.id) continue;
      const donde = `${parque}: de ${a.id} a ${b.id}`, sale = afuera(a), llega = afuera(b), puntos = app.buscarSendero(mapa, sale, llega);
      assert.ok(puntos, `${donde}: no hay camino`);
      puntos.forEach(p => assert.ok(mapa.libre(p.x, p.z, 0.15) && !mapa.quarterEn(p.x, p.z, 0.05), `${donde}: pasa por encima de algo en ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`));
      for (let i = 1; i < puntos.length; i++) assert.ok(Math.abs(mapa.altura(puntos[i].x, puntos[i].z) - mapa.altura(puntos[i - 1].x, puntos[i - 1].z)) < 0.12, `${donde}: da un salto`);
      const camino = app.crearCaminata({ puntos, alFinal: llega.mira, altura: mapa.altura, marco: MARCO }), leer = app.crearPaso(camino, { zapatillas: true, parado: PARADO });
      const fin = camino.cuerpo(camino.quieto + 1);
      assert.ok(Math.hypot(fin.x - llega.x, fin.z - llega.z) < 0.12, `${donde}: no llega`);
      assert.ok(Math.abs(Math.sin((fin.mira - llega.mira) / 2)) < 0.01, `${donde}: no queda mirando para donde corresponde`);
      let antes = null;
      for (let t = 0; t < Math.min(camino.quieto + 1, 24); t += 1 / 60) {
        const gira = Math.abs(camino.cuerpo(t + 0.05).mira - camino.cuerpo(t - 0.05).mira) / 0.1;
        peor.gira = Math.max(peor.gira, gira);
        const ahora = leer(t), cuerpo = camino.cuerpo(t), alLado = p => (p.x - cuerpo.x) * Math.cos(cuerpo.mira) - (p.z - cuerpo.z) * Math.sin(cuerpo.mira), abre = alLado(ahora.pies[0]) - alLado(ahora.pies[1]);
        if (abre < peor.abre) Object.assign(peor, { abre, en: `${donde}, ${t.toFixed(2)}` });
        const planos = ahora.pies.map(p => Math.abs(p.punta) < 0.01 && p.y - mapa.altura(p.x, p.z, true) < 0.12);
        assert.ok(Math.min(...ahora.pies.map(p => p.y - mapa.altura(p.x, p.z, true))) < 0.2, `${donde}: los dos pies en el aire en ${t.toFixed(2)}`);
        ahora.pies.forEach((p, i) => {
          assert.ok(p.y - mapa.altura(p.x, p.z, true) > 0.06, `${donde}: un pie se entierra en ${t.toFixed(2)}`);
          if (antes && planos[i] && antes.planos[i]) assert.ok(Math.hypot(p.x - antes.pies[i].x, p.z - antes.pies[i].z) < 0.004, `${donde}: un pie resbala en ${t.toFixed(2)}`);
          if (antes) assert.ok(Math.hypot(p.x - antes.pies[i].x, p.y - antes.pies[i].y, p.z - antes.pies[i].z) < 0.12, `${donde}: un pie salta en ${t.toFixed(2)}`);
        });
        antes = { pies: ahora.pies, planos };
      }
    }
  }
  if (process.env.MEDIR) console.log(peor);
  assert.ok(peor.gira < 2.4, `gira de golpe: ${peor.gira.toFixed(2)} radianes por segundo`);
  assert.ok(peor.abre > 0.04, `los pies se cruzan (${peor.abre.toFixed(3)} m) ${peor.en}`);
});
test('las piernas alcanzan con cualquier talla, caminando y rodando, y al llegar sigue con lo suyo', async () => {
  const { app } = await abrir(), base = await abrirBase(crearNavegador()), { uno, companero } = app, mapa = base.mapaDe('neon', base.spotsDelNeon());
  const de = id => app.LUGARES.neon.find(l => l.id === id);
  for (const [i, { avatar, nombre }] of app.ELENCO.entries()) for (const calzado of ['zapatillas', 'patines']) {
    Object.assign(app.state.avatar, avatar);
    app.rebuildAvatar();
    uno.ponerCalzado(calzado);
    companero.ponerCompanero({ avatar: i % 3 ? null : app.ELENCO[(i + 1) % app.ELENCO.length].avatar, calzado, modo: 'bolsillos', juntos: '' });
    const [a, b] = calzado === 'patines' ? [de('quarter'), de('plaza')] : [de('escalera'), de('arriba')], camino = app.crearCaminata({ puntos: app.buscarSendero(mapa, a, b), alFinal: b.mira, altura: mapa.altura, marco: MARCO });
    camino.luz = 0;
    companero.ponerEnSitio({ x: a.x, y: 0, z: a.z, mira: 0, tipo: 'pie' }, camino);
    uno.ponerModo('estirarse');
    companero.sentarse(() => {});
    await new Promise(listo => setTimeout(listo, 20));
    const largo = 0.88 * app.talla.pierna;
    for (let t = 0; t < camino.quieto + 1; t += 1 / 30) {
      uno.pasoDescanso(1 / 30);
      [[app.hipAnchorL, app.patines.skateL], [app.hipAnchorR, app.patines.skateR]].forEach(([cadera, pie]) => {
        const c = cadera.getWorldPosition(cadera.position.clone()), d = c.distanceTo(pie.root.position);
        assert.ok(d < largo * 1.002, `${nombre}, ${calzado}: la pierna no alcanza en ${t.toFixed(2)} (${(d - largo).toFixed(3)} m)`);
      });
    }
    const manos = new Set();
    for (let k = 0; k < 240; k++) { uno.pasoDescanso(1 / 30); manos.add(app.armL.hand.position.y.toFixed(1)); }
    assert.ok(manos.size > 3, `${nombre}: al llegar se quedó pegado`);
    companero.pararse();
    uno.terminarDescanso();
    companero.ponerEnSitio(null);
  }
});
test('camina como persona: rodillas casi estiradas al apoyar, la cadera sube y baja parejo, y los brazos van con la pierna contraria', async () => {
  const { app } = await abrir(), { uno } = app;
  for (const id of Object.keys(app.ESTILOS)) for (const { avatar, nombre } of app.ELENCO) {
    Object.assign(app.state.avatar, avatar);
    app.rebuildAvatar();
    uno.ponerCalzado('zapatillas');
    const estilo = app.ESTILOS[id], camino = app.crearCaminata({ puntos: Array.from({ length: 150 }, (_, i) => ({ x: 0, z: i / 10 })), alFinal: 0, altura: () => 0, marco: MARCO, estilo, veloz: estilo.veloz * Math.sqrt(app.talla.pierna) });
    camino.luz = 0;
    uno.ponerSitio({ x: 0, y: 0, z: 0, mira: 0, tipo: 'pie' });
    uno.ponerCamino(camino);
    uno.ponerModo('parado');
    uno.empezarDescanso();
    for (let i = 0; i < 120; i++) uno.pasoDescanso(1 / 60);
    let apoyada = 0, antes = null, tiron = 0, junto = 0;
    const alto = [];
    for (let i = 0; i < 150; i++) {
      uno.pasoDescanso(1 / 60);
      const cadera = app.hipAnchorL.getWorldPosition(app.hipAnchorL.position.clone()), pie = app.patines.skateL.root.position, z = pie.z - cadera.z;
      const flexion = 180 - 2 * Math.asin(Math.min(1, cadera.distanceTo(pie) / (0.88 * app.talla.pierna))) * 180 / Math.PI;
      if (pie.y < 0.106 && Math.abs(z) < 0.12) apoyada = Math.max(apoyada, flexion);
      junto += z * (app.armL.hand.position.z - cadera.z - 0.05);
      alto.push(cadera.y);
      const sube = antes === null ? 0 : cadera.y - antes;
      if (alto.length > 2) tiron = Math.max(tiron, Math.abs(sube - (alto.at(-2) - alto.at(-3))));
      antes = cadera.y;
    }
    assert.ok(apoyada < 30, `${nombre}, ${id}: rodilla doblada ${apoyada.toFixed(0)} grados con el peso encima`);
    assert.ok(tiron < 0.0035, `${nombre}, ${id}: la cadera da un tirón de ${(tiron * 1000).toFixed(1)} mm`);
    assert.ok(junto < 0, `${nombre}, ${id}: el brazo va con la pierna de su lado`);
    uno.ponerCamino(null);
  }
});
test('la cámara que acompaña no se mete en los muros', async () => {
  const { app } = await abrir(), base = await abrirBase(crearNavegador()), mapa = base.mapaDe('azotea', app.SPOTS_AZOTEA), de = id => app.LUGARES.azotea.find(l => l.id === id);
  const llega = afuera(de('muro')), camino = app.crearCaminata({ puntos: app.buscarSendero(mapa, de('mirador'), llega), alFinal: llega.mira, altura: mapa.altura, marco: MARCO });
  const radio = 5, phi = 1.5, tapa = (x, z, y) => mapa.tope(x, z, 0.15) > y, corre = app.despejarCamara(camino, { angulo: 0.25, radio, phi, tapa, hasta: 30 });
  let sinCorrer = 0, antes = null;
  for (let t = 0; t < camino.quieto; t += 0.1) {
    const c = camino.cuerpo(t), donde = d => { const a = camino.rumbo(t) + 0.25 + d; return tapa(c.x + Math.sin(a) * radio, c.z + Math.cos(a) * radio, 1.2); }, d = corre(t);
    if (donde(0)) sinCorrer++;
    assert.ok(!donde(d), `adentro del muro en ${t.toFixed(1)}`);
    if (antes !== null) assert.ok(Math.abs(d - antes) < 0.12, `gira de golpe en ${t.toFixed(1)}`);
    antes = d;
  }
  assert.ok(sinCorrer > 5, 'la prueba necesita un camino donde el muro estorbe');
});
