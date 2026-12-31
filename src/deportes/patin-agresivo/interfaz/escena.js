/* Modo escena, en Estudio > Parque: dónde están los riders, qué hace cada uno, con qué en los pies, desde dónde se los mira y la toma.
   Una escena completa se puede escribir como un guion (un objeto simple): ver METRAJE.md. window.grindlab lo recibe, para que otro
   programa pueda pedir tomas. Nada de esto está en la página pública. */
import * as THREE from 'three';
import { talla } from '../../../comun/avatar/esqueleto.js';
import { rebuildAvatar } from '../../../comun/avatar/armado.js';
import { DEFAULT_AVATAR, normalizeAvatarConfig } from '../../../comun/avatar/opciones.js';
import { pintarZapatillas } from '../../../comun/avatar/zapatillas.js';
import { hayNovedad } from '../../../comun/base/novedades.js';
import { cam, encuadrar, frente, sceneFocus } from '../../../comun/camara/camara.js';
import { isPlainRecord } from '../../../comun/estado/almacen.js';
import { state } from '../../../comun/estado/estado.js';
import { showToast } from '../../../comun/interfaz/avisos.js';
import { elegirParque } from '../../../comun/interfaz/selector-parque.js';
import { camera } from '../../../comun/parque/escena.js';
import { parque, PARQUES } from '../../../comun/parque/parques.js';
import { triggerDownload } from '../../../comun/base/descargar.js';
import { crear } from '../../../comun/util/crear.js';
import { smoothstep } from '../../../comun/util/matematica.js';
import { grabarLienzo } from '../../../comun/video/grabador.js';
import { abrirGrabadora } from '../../../comun/video/grabar.js';
import { FORMATOS } from '../../../comun/video/rotulo.js';
import { tomarBanca } from '../../../comun/video/toma-video.js';
import { coloresDe } from '../motor/calzado.js';
import { hayCompanero, modoDelOtro, ponerEnSitio } from '../motor/companero.js';
import { banca, EN_PAREJA, empezarDescanso, modosDe, ponerCalzado, ponerModo } from '../motor/descanso.js';
import { ESTILOS } from '../motor/caminata.js';
import { caminoEntre, lugarDe, lugaresDe, sitioDeSalida, sitioEn } from '../motor/lugares.js';
import { updateSceneForProgress } from '../motor/mover.js';
import { aplicar, elegibles, elOtro, guardar, pintar } from './banca.js';
import { iniciarDescanso, nombrarLugar, pararDescanso } from './descanso.js';
import { detener } from './grabar.js';

const $ = id => document.getElementById(id), conEscena = hayNovedad('escena');
const SEGUNDOS = [6, 10, 20, 30], FORMAS = Object.entries(FORMATOS).map(([id, f]) => [id, f.nombre]);
const ENTRE_DOS = [['', 'Cada uno lo suyo'], ['charla', 'Conversar por turnos'], ['choque', 'Chocar las manos'], ['punos', 'Chocar los puños'], ['muestra', 'Le muestras el celular'], ['muestran', 'Te muestra el celular'], ['risa', 'Reírse juntos']];
const CALZADO = [['patines', 'Patines'], ['zapatillas', 'Zapatillas']];
// A qué altura del cuerpo apunta, de pie y sentado, cuántos metros caben de alto y cuántos de ancho: uno solo, y los dos
const PLANOS = {
  entero: { nombre: 'Cuerpo entero', pie: 1.12, banca: 0.68, alto: 2.55, bajo: 1.95, uno: 1.15, dos: 2.15 },
  medio: { nombre: 'De la cintura arriba', pie: 1.50, banca: 1.00, alto: 1.35, bajo: 1.15, uno: 0.95, dos: 1.85 },
  cerca: { nombre: 'La cara', pie: 1.78, banca: 1.24, alto: 0.72, bajo: 0.72, uno: 0.55, dos: 0.55 } // va al personaje propio
};
const MOVIMIENTOS = [['fija', 'Quieta'], ['acerca', 'Se acerca'], ['aleja', 'Se aleja'], ['lado', 'Pasa de lado'], ['rodea', 'Rodea'], ['sube', 'Sube']];
// Si va caminando, lo que hace la cámara es otra cosa. El número: desde dónde lo mira, en grados desde su frente
const AL_CAMINAR = [['frente', 'Retrocede frente a él', 14], ['lado', 'Lo acompaña de lado', 72], ['atras', 'Lo sigue de atrás', 160], ['pasar', 'Quieta, lo mira pasar', 40]];
const QUIETO = 'no', ANDARES = Object.entries(ESTILOS).map(([id, e]) => [id, e.nombre]);
const esDe = (lista, v) => lista.some(([id]) => id === v), rad = THREE.MathUtils.degToRad;

// Lo elegido. otro y guion: los pone un guion y no se guardan
export const escena = {
  modos: { yo: 'auto', otro: 'auto' }, calzado: { yo: 'patines', otro: 'patines' }, juntos: '', lado: -1, lugar: '', giro: 0, camina: QUIETO, andar: 'relajado', plano: 'entero', movimiento: 'fija', sigue: 'frente',
  segundos: 10, formato: 'vertical', otro: null, guion: null
};
export function leerEscena(leido) {
  const de = (campo, sirve) => { if (sirve(leido[campo])) escena[campo] = leido[campo]; };
  ['modos', 'calzado'].forEach(k => { if (isPlainRecord(leido[k])) ['yo', 'otro'].forEach(q => { if (typeof leido[k][q] === 'string') escena[k][q] = leido[k][q]; }); });
  de('juntos', v => v === '' || Object.hasOwn(EN_PAREJA, v));
  de('lado', v => v === 1 || v === -1);
  de('segundos', v => SEGUNDOS.includes(v));
  de('formato', v => esDe(FORMAS, v));
  de('movimiento', v => esDe(MOVIMIENTOS, v));
  de('andar', v => Object.hasOwn(ESTILOS, v));
  de('sigue', v => esDe(AL_CAMINAR, v));
}
const tipo = () => { const l = lugarActual(); return camina() ? 'pie' : !l ? 'banca' : l.muro ? 'muro' : 'pie'; };
const camina = () => conEscena && escena.camina !== QUIETO;
const lugarActual = () => (escena.guion && escena.guion.punto) || lugarDe(escena.lugar);
// Con cubrebocas no se puede beber
const puede = (modo, avatar) => modo !== 'agua' || !avatar || avatar.mask === 'none';
const queHace = (modo, avatar) => (!esDe(modosDe(tipo()), modo) ? 'auto' : puede(modo, avatar) ? modo : 'adelante');
export const deEscena = otro => ({ modo: queHace(escena.modos.otro, otro && otro.avatar), calzado: conEscena ? escena.calzado.otro : 'patines', juntos: escena.juntos, lado: escena.lado });

/* --- La cámara. El plano pone la distancia y el alto; desde ahí se mueve con el dedo. Al grabar, además, puede moverse sola */
export function tomaDeEscena() {
  const p = PLANOS[escena.plano], sentados = tipo() === 'banca', cerca = escena.plano === 'cerca', dos = hayCompanero(), tan = Math.tan(rad(camera.fov / 2));
  banca.enfoca = cerca ? 1 : 0;
  frente.abierto = tipo() === 'pie';
  frente.cerca = escena.plano !== 'entero' || Boolean(escena.guion && escena.guion.camara.zoom > 1);
  const camino = camina() && banca.camino, desdeDonde = camino ? AL_CAMINAR.find(([id]) => id === escena.sigue)[2] : dos ? 16 : 24;
  if (camino) { rumbo = camino.rumbo(banca.anda); mirador = escena.sigue === 'pasar' ? camino.miradorPara(escena.segundos) : null; }
  const ancho = Math.max(0.5, window.innerWidth / window.innerHeight), g = (escena.guion && escena.guion.camara) || {};
  const radius = Math.max((sentados ? p.bajo : p.alto) / 2 / tan, (dos ? p.dos : p.uno) / 2 / (tan * ancho)) + 0.15;
  const phi = rad(90 - (g.altura ?? 4)), lejos = radius / (g.zoom || 1);
  if (camino) { corre = despeje(camino, rad(g.angulo ?? desdeDonde), lejos, phi); corrido = corre(banca.anda); }
  return {
    theta: (camino ? rumbo + corrido : banca.sitio.mira) + rad(g.angulo ?? desdeDonde), phi, radius: lejos,
    yOffset: (sentados ? p.banca : p.pie) - (sentados ? 0.80 : 1)
  };
}
// Caminando: la cámara gira con el rumbo, y conserva lo que se haya movido con el dedo. Quieta, solo lo sigue con la mirada
let rumbo = 0, mirador = null, corre = () => 0, corrido = 0;
const despeje = (camino, angulo, radio, phi) => (mirador ? () => 0 : camino.despejar({ angulo, radio, phi, hasta: Math.max(escena.segundos, 30) }));
const _hacia = new THREE.Vector3();
function acompanar() {
  const r = banca.camino.rumbo(banca.anda);
  frente.giro = r;
  if (mirador) {
    _hacia.set(mirador.x - sceneFocus.x, mirador.y - sceneFocus.y - cam.yOffset, mirador.z - sceneFocus.z);
    const lejos = _hacia.length();
    Object.assign(cam, { radius: lejos, phi: Math.acos(_hacia.y / lejos), theta: Math.atan2(_hacia.x, _hacia.z) });
  } else {
    const c = corre(banca.anda);
    cam.theta += r - rumbo + c - corrido;
    corrido = c;
  }
  rumbo = r;
}
const ancho = () => PLANOS[escena.plano][hayCompanero() ? 'dos' : 'uno'];
let desde = null;
// u: de 0 a 1 en la toma. Parte y termina suave
function moverCamara(u, s) {
  if (camina()) { cambiar(s); return; }
  if (!u || !desde) desde = { ...cam };
  const v = smoothstep(0, 1, u) * 0.45 + u * 0.55, va = (a, b) => a + (b - a) * v;
  if (escena.movimiento === 'acerca') cam.radius = desde.radius * va(1.22, 0.90);
  if (escena.movimiento === 'aleja') cam.radius = desde.radius * va(0.90, 1.30);
  if (escena.movimiento === 'lado') cam.theta = desde.theta + va(-0.30, 0.30);
  if (escena.movimiento === 'rodea') cam.theta = desde.theta + va(-0.75, 0.75);
  if (escena.movimiento === 'sube') { cam.phi = va(Math.min(1.60, desde.phi + 0.06), desde.phi - 0.42); cam.radius = desde.radius * va(0.95, 1.15); }
  cambiar(s);
}
// Un guion puede cambiar lo que hacen a mitad de la toma: [{ desde: segundos, hace }]
let cambios = [];
function cambiar(s) {
  while (cambios.length && cambios[0].desde <= s) {
    const { quien, hace } = cambios.shift();
    if (quien) modoDelOtro(hace); else ponerModo(hace);
  }
}
const pasosDe = hace => (Array.isArray(hace) ? hace : [{ desde: 0, hace }]);
function partir() {
  if (escena.guion) {
    const { riders } = escena.guion;
    cambios = riders.flatMap((r, quien) => pasosDe(r.hace).filter(p => p.desde > 0).map(p => ({ desde: p.desde, quien, hace: p.hace }))).sort((a, b) => a.desde - b.desde);
    if (!escena.juntos) riders.forEach((r, quien) => { const h = pasosDe(r.hace)[0].hace; if (quien) modoDelOtro(h); else ponerModo(h); });
  } else cambios = [];
  desde = null;
  // La toma puede mirar de más lejos que la pantalla, o de donde se dejó con el dedo: se busca de nuevo por dónde pasa la cámara
  if (camina() && banca.camino) { const antes = corrido; corre = despeje(banca.camino, cam.theta - rumbo - antes, cam.radius, cam.phi); }
  empezarDescanso();
}
// Lo que necesita el grabador (ver comun/video/toma-video.js)
export const tomasDeEscena = { activa: () => state.descanso, empezar: partir, segundos: () => escena.segundos, ancho, cuadro: moverCamara };

// --- Llevar lo elegido a la escena
let mio = null; // el personaje de Estudio, mientras un guion usa otro
function vestirme(avatar) {
  if (avatar && !mio) mio = state.avatar;
  if (!avatar && !mio) return;
  state.avatar = avatar || mio;
  if (!avatar) mio = null;
  rebuildAvatar();
}
function calzarme() {
  pintarZapatillas(coloresDe(state.avatar));
  ponerCalzado(conEscena ? escena.calzado.yo : 'patines');
}
function ubicar() {
  const l = lugarActual();
  let camino = null;
  if (camina()) {
    const conPatines = escena.calzado.yo === 'patines' || (elOtro() && escena.calzado.otro === 'patines'), hasta = escena.guion && escena.guion.meta || lugarDe(escena.camina);
    camino = caminoEntre(l, hasta, { dos: Boolean(elOtro()), escaleras: !conPatines, estilo: escena.andar, pierna: talla.pierna, rodando: escena.calzado.yo === 'patines' && (!elOtro() || escena.calzado.otro === 'patines') });
    if (!camino) {
      const porQue = conPatines && caminoEntre(l, hasta) ? 'Con patines no se puede usar la escalera: ponle zapatillas, o elige otro lugar' : 'No hay por dónde llegar caminando a ese lugar';
      if (escena.guion) throw new Error(`Guion: ${porQue}`);
      showToast(porQue, true);
      escena.camina = QUIETO;
    }
  }
  banca.alAndar = camino ? acompanar : null;
  ponerEnSitio(camino ? sitioDeSalida(l) : l ? sitioEn(l, rad(escena.giro)) : null, camino);
  frente.giro = state.descanso ? banca.sitio.mira : null;
}
// Al sentarse o pararse en su lugar, y al salir
export function prepararEscena() {
  ubicar();
  calzarme();
  ponerModo(queHace(escena.modos.yo, state.avatar));
  aplicar();
}
export function dejarEscena() {
  if (escena.guion) Object.assign(escena, antesDelGuion, { guion: null, otro: null });
  vestirme(null);
  frente.abierto = frente.cerca = false;
  banca.alAndar = null;
  banca.enfoca = 0;
  ponerEnSitio(null);
  pintar();
}
export const nombreDelLugar = () => { const l = lugarActual(); return l ? l.nombre || 'En el parque' : 'En la banca'; };
const reencuadrarEscena = () => { if (state.descanso) { encuadrar(tomaDeEscena()); updateSceneForProgress(state.progress); } };
const enEscena = () => { if (!state.descanso) iniciarDescanso(); };

// --- Los controles
const opciones = lista => lista.map(([v, n]) => new Option(n, v));
const fila = (texto, id, lista) => crear('label', { className: 'banca-fila' }, typeof texto === 'string' ? crear('span', { textContent: texto }) : texto, crear('select', { id }, ...opciones(lista)));
export function pintarEscena(otro) {
  if (!$('banca-estudio')) return;
  const modos = modosDe(tipo()), dos = Boolean(otro);
  ['banca-modo-otro', 'banca-juntos', 'banca-calzado-otro'].forEach(id => { if ($(id)) $(id).parentElement.hidden = !dos; });
  $('btn-banca-lado').hidden = !dos;
  $('banca-juntos').value = escena.juntos;
  [['yo', state.avatar], ['otro', otro && otro.avatar]].forEach(([quien, avatar]) => {
    const s = $(`banca-modo-${quien}`);
    if (s.dataset.tipo !== tipo()) { s.dataset.tipo = tipo(); s.replaceChildren(...opciones(modos)); }
    [...s.options].forEach(o => { o.disabled = !puede(o.value, avatar); if (o.value === 'agua') o.textContent = o.disabled ? 'Tomar agua (sin cubrebocas)' : 'Tomar agua'; });
    s.value = queHace(escena.modos[quien], avatar);
    s.disabled = Boolean(otro && escena.juntos); // lo de los dos manda
    if (conEscena) $(`banca-calzado-${quien}`).value = escena.calzado[quien];
  });
  ['banca-otro-nombre', 'banca-otro-nombre-2'].forEach((id, i) => { if ($(id)) $(id).textContent = otro ? `${otro.nombre}${i ? ', en los pies' : ''}` : ''; });
  $('banca-segundos').value = escena.segundos;
  $('banca-formato').value = escena.formato;
  if (!conEscena) return;
  const s = $('escena-lugar'), lista = [['', 'En la banca'], ...lugaresDe().map(l => [l.id, l.nombre])];
  if (s.dataset.parque !== parque.id) { s.dataset.parque = parque.id; s.replaceChildren(...opciones(lista)); }
  s.value = escena.lugar;
  $('escena-giro').value = escena.giro;
  $('escena-giro').parentElement.hidden = tipo() !== 'pie' || camina();
  const c = $('escena-camina'), destinos = [[QUIETO, 'No, se queda ahí'], ...lista.map(([id, n]) => [id || 'banca', n]).filter(([id]) => id !== (escena.lugar || 'banca'))], son = destinos.join();
  if (c.dataset.son !== son) { c.dataset.son = son; c.replaceChildren(...opciones(destinos)); }
  c.value = escena.camina;
  $('escena-andar').value = escena.andar;
  $('escena-andar').parentElement.hidden = !camina();
  $('escena-plano').value = escena.plano;
  const m = $('escena-movimiento'), cuales = camina() ? AL_CAMINAR : MOVIMIENTOS;
  if (m.dataset.camina !== String(camina())) { m.dataset.camina = String(camina()); m.replaceChildren(...opciones(cuales)); }
  m.value = camina() ? escena.sigue : escena.movimiento;
}
function crearControles() {
  const boton = (texto, clase, datos = {}) => crear('button', { type: 'button', className: clase, textContent: texto, ...datos });
  const lado = boton('Cambiar de lado', 'boton-papel', { id: 'btn-banca-lado' }), denuevo = boton('Partir de nuevo', 'boton-papel'), toma = boton('Grabar toma', 'boton-spray');
  const si = (...x) => (conEscena ? x : []);
  const caja = crear('div', { id: 'banca-estudio' },
    ...si(fila('Dónde', 'escena-lugar', []), fila('Camina hasta', 'escena-camina', []), fila('Cómo camina', 'escena-andar', ANDARES), crear('label', { className: 'banca-fila' }, crear('span', { textContent: 'Girar' }), crear('input', { type: 'range', id: 'escena-giro', min: -180, max: 180, step: 5 }))),
    fila('Entre los dos', 'banca-juntos', ENTRE_DOS),
    fila('Tu personaje', 'banca-modo-yo', []), ...si(fila('En los pies', 'banca-calzado-yo', CALZADO)),
    fila(crear('span', { id: 'banca-otro-nombre' }), 'banca-modo-otro', []), ...si(fila(crear('span', { id: 'banca-otro-nombre-2' }), 'banca-calzado-otro', CALZADO)),
    crear('div', { className: 'banca-botones' }, lado, denuevo),
    ...si(crear('h3', { textContent: 'La toma' }), fila('Qué se ve', 'escena-plano', Object.entries(PLANOS).map(([id, p]) => [id, p.nombre])), fila('La cámara', 'escena-movimiento', [])),
    fila(conEscena ? 'Duración' : 'Duración de la toma', 'banca-segundos', SEGUNDOS.map(s => [String(s), `${s} segundos`])),
    fila('Formato', 'banca-formato', FORMAS), toma,
    crear('p', { className: 'ayuda', textContent: 'La toma sale sin letras y con el encuadre que ves. Muévelo con el dedo o el mouse antes de grabar.' }));
  const alElegir = {
    'banca-segundos': v => { escena.segundos = Number(v); }, 'banca-formato': v => { escena.formato = v; }, 'escena-movimiento': v => { if (camina()) { escena.sigue = v; enEscena(); reencuadrarEscena(); } else escena.movimiento = v; },
    'escena-plano': v => { escena.plano = v; enEscena(); reencuadrarEscena(); },
    'escena-lugar': v => irA(v), 'escena-andar': v => { escena.andar = v; enEscena(); moverse(); }, 'escena-camina': v => { escena.camina = v; if (state.descanso) moverse(); else iniciarDescanso(); },
    'escena-giro': v => { escena.giro = Number(v); enEscena(); ubicar(); reencuadrarEscena(); },
    'banca-calzado-yo': v => { escena.calzado.yo = v; enEscena(); if (camina()) moverse(); else calzarme(); },
    'banca-calzado-otro': v => { escena.calzado.otro = v; enEscena(); if (camina()) moverse(); else aplicar(); },
    'banca-juntos': v => { escena.juntos = v; aplicar(); enEscena(); },
    'banca-modo-yo': v => { escena.modos.yo = v; ponerModo(v); enEscena(); },
    'banca-modo-otro': v => { escena.modos.otro = v; aplicar(); enEscena(); }
  };
  caja.addEventListener('input', e => { if (e.target.id === 'escena-giro') { alElegir['escena-giro'](e.target.value); guardar(); } });
  caja.addEventListener('change', e => { const f = alElegir[e.target.id]; if (f) { f(e.target.value); guardar(); pintar(); } });
  lado.addEventListener('click', () => { escena.lado = -escena.lado; guardar(); aplicar().then(reencuadrarEscena); enEscena(); });
  denuevo.addEventListener('click', () => { if (state.descanso) partir(); else iniciarDescanso(); });
  toma.addEventListener('click', () => { enEscena(); aplicar().then(() => abrirGrabadora(escena.formato)); });
  return caja;
}
function irA(id) {
  escena.lugar = id;
  escena.giro = 0;
  if (escena.camina === (id || 'banca')) escena.camina = QUIETO;
  if (!state.descanso) { iniciarDescanso(); return; }
  moverse();
}
function moverse() {
  prepararEscena();
  nombrarLugar();
  reencuadrarEscena();
}
export function conectarEscena(caja) {
  caja.append(crearControles());
  // Los lugares son de cada parque: al cambiar, vuelve a la banca
  document.addEventListener('otro-parque', () => {
    if (!lugarDe(escena.lugar)) escena.lugar = '';
    if (escena.camina !== 'banca' && !lugarDe(escena.camina)) escena.camina = QUIETO;
    if (state.descanso) { prepararEscena(); nombrarLugar(); reencuadrarEscena(); }
    pintar();
  });
  if (conEscena) window.grindlab = { lista, poner, grabar, descargar, salir: pararDescanso };
}

/* --- Guiones. Todo lo que no se dice queda como de fábrica; lo que está mal escrito se avisa con lo que sí se puede poner */
let antesDelGuion = null;
const elegir = (que, v, ids, normal) => {
  if (v === undefined || v === null) return normal;
  if (!ids.includes(v)) throw new Error(`Guion: "${v}" no sirve en ${que}. Puede ser: ${ids.join(', ')}`);
  return v;
};
const numero = (que, v, min, max, normal) => {
  if (v === undefined || v === null) return normal;
  if (typeof v !== 'number' || !(v >= min && v <= max)) throw new Error(`Guion: ${que} va de ${min} a ${max}`);
  return v;
};
const LUCES = () => [...document.querySelectorAll('#opciones-luces button')].map(b => b.dataset.luces);
function personaje(p) {
  if (isPlainRecord(p)) return { id: 'guion', nombre: 'Guion', avatar: normalizeAvatarConfig({ ...DEFAULT_AVATAR, ...p }) };
  const hay = elegibles(), a = hay.find(x => x.id === p || x.nombre.toLowerCase() === String(p).toLowerCase());
  if (!a) throw new Error(`Guion: no hay un personaje "${p}". Están: ${hay.map(x => x.nombre).join(', ')}`);
  return a;
}
export function leerGuion(g) {
  if (!isPlainRecord(g)) throw new Error('El guion tiene que ser un objeto');
  const enParque = elegir('parque', g.parque, Object.keys(PARQUES), parque.id), lugares = lugaresDe(enParque);
  const puntoDe = (que, p) => ({ nombre: p.nombre, x: numero(`${que}.x`, p.x, -70, 70, 0), z: numero(`${que}.z`, p.z, -70, 70, 0), mira: rad(numero(`${que}.mira`, p.mira, -360, 360, 0)), muro: p.muro === true });
  const punto = isPlainRecord(g.lugar) ? puntoDe('lugar', g.lugar) : null;
  const lugar = punto ? '' : elegir('lugar', g.lugar, ['banca', ...lugares.map(l => l.id)], 'banca'), donde = punto || lugares.find(l => l.id === lugar);
  const meta = isPlainRecord(g.camina) ? puntoDe('camina', g.camina) : null, va = meta ? 'punto' : elegir('camina', g.camina, ['banca', ...lugares.map(l => l.id)], QUIETO), seMueve = va !== QUIETO;
  if (va === (lugar || 'punto propio')) throw new Error('Guion: "camina" tiene que ser un lugar distinto de "lugar"');
  const modos = modosDe(seMueve ? 'pie' : !donde ? 'banca' : donde.muro ? 'muro' : 'pie').map(([id]) => id), riders = g.riders === undefined ? [{}] : g.riders;
  if (!Array.isArray(riders) || !riders.length || riders.length > 2) throw new Error('Guion: "riders" es una lista con uno o dos');
  const c = isPlainRecord(g.camara) ? g.camara : {};
  return {
    parque: enParque, lugar: lugar === 'banca' ? '' : lugar, punto, camina: va, meta, andar: elegir('andar', g.andar, Object.keys(ESTILOS), 'relajado'), girar: numero('girar', g.girar, -180, 180, 0),
    luces: elegir('luces', g.luces, LUCES(), null), lluvia: typeof g.lluvia === 'boolean' ? g.lluvia : null,
    riders: riders.map((r, i) => ({
      personaje: r.personaje === undefined ? (i ? personaje('Leaks') : null) : personaje(r.personaje), calzado: elegir('calzado', r.calzado, CALZADO.map(([id]) => id), 'patines'),
      hace: Array.isArray(r.hace) ? r.hace.map(p => ({ desde: numero('desde', p.desde, 0, 600, 0), hace: elegir('hace', p.hace, modos, 'auto') })).sort((a, b) => a.desde - b.desde) : elegir('hace', r.hace, modos, 'auto')
    })),
    juntos: riders.length > 1 ? elegir('juntos', g.juntos, ENTRE_DOS.map(([id]) => id), '') : '',
    camara: {
      plano: elegir('camara.plano', c.plano, Object.keys(PLANOS), 'entero'), movimiento: elegir('camara.movimiento', c.movimiento, (seMueve ? AL_CAMINAR : MOVIMIENTOS).map(([id]) => id), seMueve ? 'frente' : 'fija'),
      angulo: numero('camara.angulo', c.angulo, -180, 180, undefined), altura: numero('camara.altura', c.altura, -10, 60, undefined), zoom: numero('camara.zoom', c.zoom, 0.4, 3, undefined)
    },
    segundos: numero('segundos', g.segundos, 1, 120, 8), formato: elegir('formato', g.formato, FORMAS.map(([id]) => id), 'vertical')
  };
}
const espera = ms => new Promise(listo => setTimeout(listo, ms));
async function hasta(sirve, que) {
  for (let i = 0; i < 600; i++) { if (sirve()) return; await espera(100); }
  throw new Error(`Se demoró demasiado: ${que}`);
}
async function poner(guion) {
  const g = leerGuion(guion);
  const telon = () => $('telon').classList.contains('visible');
  await hasta(() => !telon(), 'el parque');
  if (g.parque !== parque.id) { pararDescanso(); elegirParque(g.parque); await hasta(() => parque.id === g.parque && !telon(), 'el parque'); }
  if (g.luces) document.querySelector(`#opciones-luces [data-luces="${g.luces}"]`).click();
  if (g.lluvia !== null && ($('btn-lluvia').getAttribute('aria-checked') === 'true') !== g.lluvia) $('btn-lluvia').click();
  if (!escena.guion) antesDelGuion = JSON.parse(JSON.stringify({ ...escena, otro: null }));
  const [yo, otro] = g.riders, primero = r => pasosDe(r.hace)[0].hace;
  Object.assign(escena, {
    guion: g, otro: otro ? otro.personaje : null, lugar: g.lugar, giro: g.girar, camina: g.camina, andar: g.andar, juntos: g.juntos, lado: -1, plano: g.camara.plano, ...(g.camina === QUIETO ? { movimiento: g.camara.movimiento } : { sigue: g.camara.movimiento }), segundos: g.segundos, formato: g.formato,
    modos: { yo: primero(yo), otro: otro ? primero(otro) : 'auto' }, calzado: { yo: yo.calzado, otro: otro ? otro.calzado : 'patines' }
  });
  vestirme(yo.personaje && yo.personaje.avatar);
  try {
    enEscena();
    prepararEscena();
  } catch (error) { pararDescanso(); throw error; }
  await aplicar();
  await hasta(() => !elOtro() || hayCompanero(), 'el otro rider');
  partir();
  nombrarLugar();
  pintar();
  reencuadrarEscena();
  return g;
}
// Devuelve el video (un Blob mp4). alAvanzar recibe de 0 a 1
async function grabar(guion, { alAvanzar = () => {}, liviano = false } = {}) {
  const g = await poner(guion), { medida } = FORMATOS[g.formato], menor = medida.map(n => Math.round(n * 2 / 3)), lienzo = document.createElement('canvas');
  const soltar = detener();
  try {
    return await grabarLienzo({
      lienzo, senal: new AbortController().signal, tamanos: liviano ? [menor] : [medida, menor],
      preparar: (w, h) => tomarBanca({ lienzo, ancho: w, alto: h, lenta: false, alAvanzar })
    });
  } finally { soltar(); }
}
async function descargar(guion, nombre = 'escena') {
  const video = await grabar(guion), archivo = `${String(nombre).replace(/[^\w-]+/g, '-')}.${video.type.includes('webm') ? 'webm' : 'mp4'}`;
  triggerDownload(archivo, video, video.type);
  return archivo;
}
// Todo lo que se puede poner en un guion, tal como está hoy
function lista() {
  const ids = l => l.map(([id, nombre]) => ({ id, nombre }));
  return {
    parques: Object.entries(PARQUES).map(([id, p]) => ({ id, nombre: p.nombre, lugares: [{ id: 'banca', nombre: 'En la banca', tipo: 'banca' }, ...lugaresDe(id).map(l => ({ id: l.id, nombre: l.nombre, tipo: l.muro ? 'muro' : 'pie' }))] })),
    personajes: elegibles().map(a => a.nombre), calzado: ids(CALZADO), hace: Object.fromEntries(['banca', 'pie', 'muro'].map(t => [t, ids(modosDe(t))])), juntos: ids(ENTRE_DOS),
    luces: LUCES(), planos: ids(Object.entries(PLANOS).map(([id, p]) => [id, p.nombre])), movimientos: ids(MOVIMIENTOS), movimientosAlCaminar: ids(AL_CAMINAR), andares: ids(ANDARES), formatos: ids(FORMAS)
  };
}
