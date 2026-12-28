import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ESTE, piso, TIENDAS } from '../src/comun/parque/subterraneo/trazado.js';
import { abrir, crearNavegador } from './base.mjs';

const { armarGuion, buscarRuta, DURA, girosEn, leerRuta, mapaDe, OBSTACLE_META, pieEnEscalera } = await abrir(crearNavegador());

// Por dónde se va y por dónde llega un truco en Neon, donde el parque está en las mismas coordenadas que los trucos
const punta = (id, z) => ({ x: OBSTACLE_META[id].centerX - 2.16, z, h: 0, v: 4.55 });
const buscar = (mapa, de, a) => {
  const pasos = buscarRuta(mapa, punta(de, 7.8), punta(a, -13.2));
  let r;
  do r = pasos.next(); while (!r.done);
  return r.value;
};

test('el recorrido parte y llega donde debe, sin chocar ni salirse', () => {
  const mapa = mapaDe('neon'), out = {};
  for (const [de, a] of [['ledge', 'rail'], ['rail', 'ledge'], ['ledge', 'down_ledge'], ['down_ledge', 'down_rail']]) {
    let ruta = null;
    for (let i = 0; i < 4 && !ruta; i++) ruta = buscar(mapa, de, a);
    assert.ok(ruta, `${de} a ${a}`);
    assert.ok(ruta.dura >= DURA.min && ruta.dura <= Math.max(...DURA.porEscalera), `dura ${ruta.dura}`);
    for (const [t, p] of [[0, punta(de, 7.8)], [ruta.dura, punta(a, -13.2)]]) {
      leerRuta(ruta, t, out);
      assert.ok(Math.hypot(out.x - p.x, out.z - p.z) < 1e-6);
    }
    for (let t = 0; t < ruta.dura; t += 1 / 30) {
      leerRuta(ruta, t, out);
      assert.ok(Object.values(out).every(Number.isFinite));
      if (ruta.aire && t > ruta.aire.entra && t < ruta.aire.sale) continue; // en el quarter pasa por encima de su canto: se revisa más abajo
      assert.ok(mapa.libre(out.x, out.z, 0.35), `${de} a ${a}: choca en ${out.x.toFixed(1)}, ${out.z.toFixed(1)}`);
    }
    // Caiga como caiga y llegue como llegue, alcanza a darse vuelta, y en las puntas va como en el truco
    [1, -1].forEach(parte => [1, -1].forEach(llega => {
      const g = armarGuion(mapa, ruta, parte, llega);
      if (g) [0, ruta.n - 1].forEach(i => assert.deepEqual([g.zancada[i], g.agacha[i], g.brazos[i], g.fase[i]].map(v => Math.round(v * 1000) / 1000 || 0), [1, 0, 0, 0]));
    }));
  }
});
test('en el subterráneo la cámara se detiene antes de las pilastras, y entre ellas llega hasta el muro', () => {
  const muro = z => { let x = 7; while (piso(x, z) < 20) x += 0.01; return x; };
  TIENDAS.slice(1, -1).forEach(z => assert.ok(muro(z) < ESTE - 0.34, `pilastra en ${z}: ${muro(z)}`)); // sale 33 cm
  assert.ok(muro(28.5) > ESTE - 0.16);
});
test('la escalera se sube corriendo de frente: cada pie cae en su peldaño, no resbala y no da saltos', () => {
  const mapa = mapaDe('neon'), out = {}, dir = {};
  for (const [de, a] of [['ledge', 'down_ledge'], ['down_rail', 'kink_rail']]) {
    let ruta = null;
    for (let i = 0; i < 6 && !(ruta && ruta.escala.includes(1)); i++) ruta = buscar(mapa, de, a);
    const desde = ruta.escala.indexOf(1), hasta = ruta.escala.lastIndexOf(1);
    for (const parte of [1, -1]) for (const llega of [1, -1]) {
      const g = armarGuion(mapa, ruta, parte, llega);
      if (!g) continue;
      for (let i = desde; i <= hasta; i++) assert.equal(girosEn(g, ruta.t[i], { sale: 1, llega: 1 }, dir).frente, 1, 'sube de espaldas');
    }
    const g = armarGuion(mapa, ruta, 1, 1), peldanos = g.pasos.filter(p => !p.piso);
    const ritmo = (peldanos.length - 1) / ((peldanos.at(-1).s - peldanos[0].s) / ruta.v[Math.round((desde + hasta) / 2)]);
    assert.ok(ritmo > 2.8 && ritmo < 4.2, `${ritmo} pasos por segundo`);
    g.pasos.forEach((p, i) => i && assert.equal(p.pie, -g.pasos[i - 1].pie));
    for (const p of g.pasos) for (const s of [p.s - 0.2, p.s, p.s + 0.4]) {
      pieEnEscalera(g, p.pie, s, out);
      assert.deepEqual([out.peso, out.x, out.y, out.z, out.alza], [1, p.x, p.y, p.z, 0]);
    }
    for (const pie of [1, -1]) {
      let antes = null;
      for (let s = ruta.s[desde] - 2.5; s < ruta.s[hasta] + 2; s += 0.01) {
        pieEnEscalera(g, pie, s, out);
        const p = out.peso ? [out.x, out.y + out.alza + out.talon, out.z] : null;
        if (p && antes) assert.ok(Math.hypot(...p.map((v, i) => v - antes[i])) < 0.055, `salta en ${s}`);
        antes = p;
      }
    }
  }
});
test('en el quarter sale por el canto, cae en la rampa y sigue: en fakie o con un 180, según el truco que viene', () => {
  const mapa = mapaDe('neon'), R = 2.2, out = {}, dir = {}, rutas = [], caidas = new Set();
  for (let i = 0; i < 40 && rutas.length < 6; i++) for (const [de, a] of [['ledge', 'rail'], ['down_ledge', 'rail'], ['rail', 'down_ledge']]) { const r = buscar(mapa, de, a); if (r && r.aire) rutas.push(r); }
  assert.ok(rutas.length >= 6, 'casi nunca pasa por el quarter');
  for (const r of rutas) {
    const { aire } = r;
    for (let i = 1; i < r.n; i++) assert.ok(r.t[i] > r.t[i - 1] && Number.isFinite(r.ux[i]) && Number.isFinite(r.v[i]));
    leerRuta(r, aire.canto, out);
    const { q } = mapa.quarterEn(out.x, out.z, 0.3), F = R * Math.sin(Math.acos(1 - q.alto / R)), fondo = p => -((p.x - q.x) * Math.sin(q.mira) + (p.z - q.z) * Math.cos(q.mira));
    assert.ok(Math.abs(out.y - q.base - q.alto) < 0.01, 'no llega al canto');
    let alto = 0, antes = null;
    for (let t = aire.entra - 0.5; t < aire.sale + 0.4; t += 1 / 240) {
      leerRuta(r, t, out);
      const y = out.y - q.base, f = fondo(out);
      if (f > 0 && f < F && y < q.alto) assert.ok(R - Math.hypot(f, R - y) > -0.015, `se hunde en la rampa en ${(t - aire.entra).toFixed(2)}`);
      if (f >= F) assert.ok(y > q.alto - 0.01, 'atraviesa la tarima');
      assert.ok(Math.abs((out.x - q.x) * Math.cos(q.mira) - (out.z - q.z) * Math.sin(q.mira)) < q.ancho / 2 - 0.5, 'se sale por el costado');
      if (t > aire.canto && t < aire.cae) alto = Math.max(alto, y - q.alto);
      if (antes) assert.ok(Math.hypot(out.x - antes[0], out.y - antes[1], out.z - antes[2]) * 240 < 8.2, 'da un salto');
      antes = [out.x, out.y, out.z];
    }
    assert.ok(alto > 0.4 && alto < 0.9, `vuela ${alto}`);
    for (const parte of [1, -1]) for (const llega of [1, -1]) for (const azar of [0.1, 0.9]) {
      const g = armarGuion(mapa, r, parte, llega, () => azar), lado = { sale: 1, llega: -1 };
      if (!g) { assert.equal(parte, -1); continue; }
      assert.equal(girosEn(g, aire.entra, lado, dir).frente, 1, 'entra de espaldas');
      caidas.add(girosEn(g, aire.cae + 1e-4, lado, dir).frente);
      assert.equal(girosEn(g, r.dura, lado, dir).frente, llega);
      // El cuerpo no gira de golpe: el rumbo se da vuelta al caer, y lo que lleva girado lo compensa
      let gira = null;
      for (let t = 0.02; t < r.dura; t += 1 / 240) {
        leerRuta(r, t, out);
        const a = out.h + girosEn(g, t, lado, dir).total, d = gira === null ? 0 : Math.abs(Math.atan2(Math.sin(a - gira), Math.cos(a - gira)));
        assert.ok(d < 0.09, `gira ${d.toFixed(2)} de golpe en ${t.toFixed(2)} (cae en ${aire.cae.toFixed(2)})`);
        gira = a;
      }
    }
  }
  assert.deepEqual([...caidas].sort(), [-1, 1]);
});
