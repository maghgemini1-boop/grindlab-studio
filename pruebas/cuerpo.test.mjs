import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { ELENCO, personajeAlAzar } from '../src/comun/avatar/elenco.js';
import { COLORES_SUELTOS, AVATAR_VALID, cambiosDeGenero, DEFAULT_AVATAR, normalizeAvatarConfig } from '../src/comun/avatar/opciones.js';
import { MEDIDAS, proporciones } from '../src/comun/avatar/proporciones.js';
import { normalizarPaquete } from '../src/deportes/patin-agresivo/estado/paquete.js';
import { abrir, crearNavegador } from './base.mjs';

const publicados = JSON.parse(await readFile(new URL('../src/deportes/patin-agresivo/datos/mis-trucos.json', import.meta.url), 'utf8'));
const medio = { gender: 'male', build: 'medium', estatura: 0, contextura: 0, cabeza: 0 };
const cerca = (a, b, nota) => assert.ok(Math.abs(a - b) < 0.0015, `${nota}: ${a} y ${b}`);

test('un avatar de antes abre con su contextura, y con estatura y cabeza normales', () => {
  [['slim', -0.6], ['medium', 0], ['strong', 0.6]].forEach(([build, contextura]) => {
    const a = normalizeAvatarConfig({ gender: 'female', build, hair: 'afro' });
    assert.deepEqual([a.estatura, a.contextura, a.cabeza, a.build, a.hair], [0, contextura, 0, build, 'afro']);
  });
});
test('quien vuelve con un personaje guardado por la versión anterior conserva su contextura', async () => {
  for (const [clave, publica] of [['grindlab_avatar_publico_v1', true], ['grindlab_avatar_v1', false]]) {
    for (const [build, contextura] of [['slim', -0.6], ['medium', 0], ['strong', 0.6]]) {
      const nav = crearNavegador({ [clave]: { gender: 'female', build, hair: 'afro', skateBoot: '#d4a259' } }), pagina = { ...publicados, readOnly: publica };
      const app = await abrir(nav, pagina), { avatar } = app.state;
      assert.deepEqual([avatar.estatura, avatar.contextura, avatar.cabeza, avatar.build, avatar.hair, avatar.skateBoot], [0, contextura, 0, build, 'afro', '#d4a259'], `${clave} ${build}`);
      app.saveAvatarConfig(); // al guardarlo con el formato nuevo tampoco cambia
      assert.equal((await abrir(nav, pagina)).state.avatar.contextura, contextura);
    }
  }
});
test('la barba vuelve al pasar a Hombre, pero solo a quien la tenía', () => {
  const de = id => ELENCO.find(e => e.id === id).avatar, pasar = (a, g) => normalizeAvatarConfig({ ...a, ...cambiosDeGenero(a, g) });
  const mujer = pasar(de('bearing'), 'female');
  assert.deepEqual([mujer.gender, mujer.facialHair], ['female', 'none']);
  assert.deepEqual(pasar(mujer, 'male'), de('bearing'), 'ida y vuelta queda igual');
  assert.deepEqual(pasar(JSON.parse(JSON.stringify(mujer)), 'male'), de('bearing'), 'también después de guardar y recargar');
  assert.equal(pasar(de('candlewax'), 'male').facialHair, 'none');
  // Si en Cara le pone otra, o se la quita, manda eso
  const bigote = normalizeAvatarConfig({ ...mujer, facialHair: 'moustache' });
  assert.equal(pasar(bigote, 'male').facialHair, 'moustache');
  assert.equal(pasar(normalizeAvatarConfig({ ...bigote, facialHair: 'none' }), 'male').facialHair, 'none');
  for (let i = 0; i < 200; i++) { const a = personajeAlAzar(); if (a.gender === 'female') assert.equal(pasar(a, 'male').facialHair, 'none'); }
});
test('los tres cuerpos de antes conservan sus anchos', () => {
  const ANTES = { slim: [0.91, 0.90, 0.95, 0.87], medium: [1, 1, 1, 1], strong: [1.10, 1.14, 1.05, 1.14] };
  Object.entries(ANTES).forEach(([build, anchos]) => {
    const { pecho, cintura, cadera, extremidad, pierna, tronco, brazo } = proporciones({ gender: 'male', build });
    [pecho, cintura, cadera, extremidad].forEach((v, i) => cerca(v, anchos[i], `${build} ${i}`));
    assert.deepEqual([pierna, tronco, brazo], [1, 1, 1]);
  });
});
test('las medidas se limpian: números en rango y en pasos parejos', () => {
  MEDIDAS.forEach(m => {
    [[9, 1], [-9, -1], [0.33, 0.35], [NaN, 0], [Infinity, 0], ['0.5', 0], [null, 0], [{}, 0]].forEach(([v, sano]) => assert.equal(normalizeAvatarConfig({ [m]: v })[m], sano, `${m}: ${v}`));
    for (let v = -100; v <= 100; v += 5) { // cada paso del control se guarda sin cambiar
      const a = normalizeAvatarConfig({ [m]: v / 100 });
      assert.equal(Math.round(a[m] * 100), v);
      assert.deepEqual(normalizeAvatarConfig(JSON.parse(JSON.stringify(a))), a);
    }
  });
});
test('la versión anterior abre lo exportado ahora: solo hay campos de más y `build` dice la contextura más parecida', () => {
  [[-1, 'slim'], [-0.3, 'slim'], [-0.25, 'medium'], [0, 'medium'], [0.25, 'medium'], [0.3, 'strong'], [1, 'strong']].forEach(([contextura, build]) => assert.equal(normalizeAvatarConfig({ contextura }).build, build));
  ELENCO.forEach(({ avatar, id }) => Object.entries(AVATAR_VALID).forEach(([k, v]) => assert.ok(v.includes(avatar[k]), `${id}: ${k}`)));
  assert.deepEqual(Object.keys(DEFAULT_AVATAR).filter(k => !(k in AVATAR_VALID) && !k.startsWith('skate') && k !== 'hoodUp').sort(), [...MEDIDAS, ...COLORES_SUELTOS, 'barbaGuardada'].sort());
});
test('las medidas sobreviven a exportar, importar y volver a entrar', async () => {
  const avatar = normalizeAvatarConfig({ gender: 'female', estatura: -0.45, contextura: 0.8, cabeza: 0.15 });
  const paquete = normalizarPaquete(JSON.parse(JSON.stringify({ ...publicados, avatar })));
  assert.deepEqual(normalizeAvatarConfig(paquete.avatar), avatar);
  const nav = crearNavegador(), app = await abrir(nav, { ...publicados, readOnly: true });
  app.state.avatar = avatar;
  app.saveAvatarConfig();
  assert.deepEqual(JSON.parse(JSON.stringify((await abrir(nav, { ...publicados, readOnly: true })).state.avatar)), avatar);
});
test('la cabeza acompaña al cuerpo y su control se suma', () => {
  ['male', 'female'].forEach(gender => {
    const p = cambios => proporciones({ ...medio, gender, ...cambios });
    assert.ok(p({ contextura: 1 }).cabeza > p({}).cabeza * 1.1, 'robusta con cabeza más grande');
    [-1, 0, 1].forEach(contextura => assert.ok(p({ contextura, cabeza: -1 }).cabeza < p({ contextura }).cabeza && p({ contextura }).cabeza < p({ contextura, cabeza: 1 }).cabeza));
    // Ni gigante ni diminuta en ninguna combinación de punta
    for (const estatura of [-1, 1]) for (const contextura of [-1, 1]) for (const cabeza of [-1, 1]) {
      const r = p({ estatura, contextura, cabeza }).cabeza;
      assert.ok(r > 0.8 && r < 1.75, `${estatura} ${contextura} ${cabeza}: ${r}`);
    }
  });
});
test('cada control crece parejo de una punta a la otra', () => {
  const crecen = { estatura: ['pierna', 'tronco', 'brazo', 'cabeza', 'mano'], contextura: ['pecho', 'cintura', 'cadera', 'extremidad', 'cabeza', 'mano'], cabeza: ['cabeza'] };
  Object.entries(crecen).forEach(([m, partes]) => {
    for (let v = -100; v < 100; v += 5) {
      const a = proporciones({ ...medio, [m]: v / 100 }), b = proporciones({ ...medio, [m]: (v + 5) / 100 });
      partes.forEach(k => assert.ok(b[k] > a[k], `${m} ${v} ${k}`));
    }
  });
});
test('los diez del elenco tienen siluetas distintas', () => {
  ELENCO.forEach((a, i) => ELENCO.slice(i + 1).forEach(b => {
    const d = Math.hypot(a.avatar.estatura - b.avatar.estatura, a.avatar.contextura - b.avatar.contextura);
    assert.ok(d > 0.25, `${a.nombre} y ${b.nombre} se parecen (${d.toFixed(2)})`);
  }));
});
test('Al azar usa las medidas con mesura', () => {
  const l = Array.from({ length: 400 }, personajeAlAzar);
  MEDIDAS.forEach(m => {
    assert.ok(l.some(a => a[m] < -0.1) && l.some(a => a[m] > 0.1), m);
    assert.ok(l.filter(a => Math.abs(a[m]) > 0.8).length < 60, `${m}: demasiados en la punta`);
  });
  assert.ok(l.every(a => Math.abs(a.cabeza) <= 0.4));
});
