import assert from 'node:assert/strict';
import { test } from 'node:test';
import { abrir, crearNavegador } from './base.mjs';

const { CAE, CAMPOS_PUBLICOS, ESQUEMA_AEREOS, FABRICA, leerPaquete, MOMENTOS, normalizarAereos, normalizarPaquete, paraElMotor, SALE, alturaQuePide, avanceAcrobacia, girosEn, guionDePractica, HACIA, leerRuta, lugarDePractica, mapaDe, NOVEDADES, rutaDePractica, segundosEnElAire, vueltaEn } = await abrir(crearNavegador());
const PARQUES = ['neon', 'azotea', 'subterraneo', 'neonNuevo'], R = 2.2;

test('en los tres parques hay dónde practicar, y a cualquier altura sale por el canto, no atraviesa nada y vuelve donde partió', () => {
  for (const parque of PARQUES) {
    const lugar = lugarDePractica(mapaDe(parque)), { q } = lugar;
    assert.ok(lugar, parque);
    for (let vuela = 0.4; vuela < 2.25; vuela += 0.1) {
      const r = rutaDePractica(q, { ...lugar, vuela }), { aire } = r, a = {}, b = {}, F = R * Math.sin(Math.acos(1 - q.alto / R));
      for (let i = 1; i < r.n; i++) assert.ok(r.t[i] > r.t[i - 1]);
      leerRuta(r, 0, a); leerRuta(r, r.dura, b);
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 1e-6, 'no vuelve al mismo punto');
      let alto = 0, antes = null, echado = null;
      for (let t = 0; t < r.dura; t += 1 / 240) {
        leerRuta(r, t, a);
        const y = a.y - q.base, f = -((a.x - q.x) * Math.sin(q.mira) + (a.z - q.z) * Math.cos(q.mira));
        if (f > 0 && f < F && y < q.alto) assert.ok(R - Math.hypot(f, R - y) > -0.015, `se hunde en la rampa (${parque}, ${vuela.toFixed(1)})`);
        if (f >= F) assert.ok(y > q.alto - 0.01, 'atraviesa la tarima');
        const inclina = Math.atan(Math.hypot(a.ux, a.uz));
        assert.ok(inclina < 1.54, `queda cabeza abajo: ${inclina}`);
        if (antes) {
          assert.ok(Math.hypot(a.x - antes[0], a.y - antes[1], a.z - antes[2]) * 240 < 10, 'da un salto');
          assert.ok(Math.abs(inclina - echado) < 0.05, `se echa de golpe en ${t.toFixed(2)}`);
        }
        antes = [a.x, a.y, a.z]; echado = inclina;
        if (t > aire.canto && t < aire.cae) alto = Math.max(alto, y - q.alto);
      }
      assert.ok(Math.abs(alto - vuela) < 0.03, `pedí ${vuela} y voló ${alto}`);
      assert.ok(aire.cae - aire.canto >= segundosEnElAire(vuela * 100) - 1e-6);
    }
  }
});
test('todo giro cae derecho y sin saltos: de frente con 180, 540 y 900, y en fakie con vueltas enteras', () => {
  const lugar = lugarDePractica(mapaDe('neon')), r = rutaDePractica(lugar.q, { ...lugar, vuela: 1.5 }), out = {}, dir = {}, lado = { sale: 0, llega: 0 };
  for (let grados = -900; grados <= 900; grados += 180) {
    const g = guionDePractica(r, grados);
    let gira = null, suma = 0;
    for (let t = 0.01; t < r.dura; t += 1 / 480) {
      leerRuta(r, t, out);
      const a = out.h + girosEn(g, t, lado, dir).total, d = gira === null ? 0 : Math.atan2(Math.sin(a - gira), Math.cos(a - gira));
      assert.ok(Math.abs(d) < 0.09, `gira ${d.toFixed(2)} de golpe con ${grados} en ${t.toFixed(2)}`);
      suma += d; gira = a;
    }
    assert.ok(Math.abs(suma * 180 / Math.PI - grados) < 1, `pedí ${grados} y giró ${suma * 180 / Math.PI}`);
    assert.equal(dir.frente, Math.abs(grados) % 360 === 180 ? 1 : -1);
  }
});
test('el mortal parte y termina derecho, y avisa si le falta altura', () => {
  for (let mortal = 0; mortal <= 3; mortal++) { assert.equal(vueltaEn(0, { mortal }), 0); assert.ok(Math.abs(vueltaEn(1, { mortal }) - mortal * Math.PI * 2) < 1e-9); }
  for (let u = 0.01; u <= 1; u += 0.01) assert.ok(avanceAcrobacia(u) >= avanceAcrobacia(u - 0.01) && avanceAcrobacia(u) - avanceAcrobacia(u - 0.01) < 0.016);
  assert.equal(Object.keys(HACIA).length, 8);
  const pide = (giro, mortal) => alturaQuePide({ giro, mortal });
  assert.ok(pide(180, 0) <= 40 && pide(0, 1) <= 120 && pide(0, 1) > 60 && pide(0, 3) > 220 && pide(-540, 0) === pide(540, 0));
});
const uno = (cambios = {}) => ({ id: 'rprueba0001', deporte: 'patin-aereo', nombre: 'De prueba', autor: 'Ana', nivel: 'pro', tipo: 'mezclas', nota: '', creado: 5, cambiado: 9, ficha: { ...FABRICA, altura: 150, manoD: 'd' }, toques: { arriba: { iX: 12, mdY: -20 } }, ...cambios });
test('un aéreo va y vuelve en el archivo de Exportar sin perder nada, y un archivo sin aéreos no trae el campo', () => {
  const texto = JSON.stringify({ schema: 'grindlab-base-v3', trickOrder: ['soul'], aereos: [uno()] });
  assert.deepEqual(leerPaquete(texto).aereos, [uno()]);
  assert.ok(CAMPOS_PUBLICOS.includes('aereos'));
  assert.equal('aereos' in normalizarPaquete({ trickOrder: [] }), false);
});
test('lo que llega de afuera se limpia: valores fuera de rango, claves raras y trucos de otro deporte', () => {
  const [a] = normalizarAereos([uno({ nombre: '<b>x</b>', ficha: { altura: 9999, giro: 200, mortal: -4, hacia: 'nada', manoI: 7 }, toques: { arriba: { iX: 900, nada: 3 }, otro: { iX: 1 } } })]);
  assert.deepEqual([a.ficha.altura, a.ficha.giro, a.ficha.mortal, a.ficha.hacia, a.ficha.manoI], [220, 180, 0, 'atras', 'no']);
  assert.deepEqual(a.toques, { arriba: { iX: 45 } });
  assert.ok(!/[<>]/.test(a.nombre));
  assert.deepEqual(normalizarAereos([uno({ deporte: 'skate' }), null, 3]), []);
  assert.deepEqual(normalizarAereos('nada'), []);
});
test('lo corregido a mano solo vale en el aire, y su momento cae dentro del vuelo', () => {
  assert.ok(MOMENTOS.every(m => m.p > SALE && m.p < CAE));
  for (const [clave, filas] of Object.entries(paraElMotor(uno()).curvas)) {
    assert.ok(ESQUEMA_AEREOS.controles.some(c => c.clave === clave));
    for (const [p, v] of filas) if (p <= SALE || p >= CAE) assert.equal(v, 0);
  }
  assert.equal(paraElMotor({ ficha: FABRICA, toques: {} }).curvas, null);
  const claves = [...ESQUEMA_AEREOS.campos, ...ESQUEMA_AEREOS.controles].map(c => c.clave);
  assert.equal(new Set(claves).size, claves.length, 'hay dos campos con la misma clave');
});
test('para el público sigue apagado', () => assert.equal(NOVEDADES.aereos, false));
