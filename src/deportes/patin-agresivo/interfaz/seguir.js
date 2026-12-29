/* "Al terminar": repetir el truco, o seguir patinando. Con lo segundo, al salir del truco el patinador recorre el parque
   hasta otro spot, hace un truco al azar (de los que deja ver el filtro de la lista), y así sigue. El truco, su revisión y la ruta se calculan por partes mientras se
   ve el anterior; si el equipo no alcanza, el truco se repite una vez más.
   Cómo se elige el truco: motor/free-ride.js. Cómo se dibuja: motor/recorrido.js. */
import * as THREE from 'three';
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { deporte } from '../../../comun/base/deporte.js';
import { hayNovedad } from '../../../comun/base/novedades.js';
import { applyCameraPreset, asentarGiro, trasladarCamara } from '../../../comun/camara/camara.js';
import { state } from '../../../comun/estado/estado.js';
import { showToast } from '../../../comun/interfaz/avisos.js';
import { arrowGroup } from '../../../comun/parque/flechas.js';
import { mapaDe } from '../../../comun/parque/mapa.js';
import { COPING_X_ABS, getActiveCopingX, infoDe, OBSTACLE_META, RAMPAS_META } from '../../../comun/parque/medidas.js';
import { agregarPuntas } from '../../../comun/parque/aire.js';
import { claveDeLugar, hayRampas, lugaresDelParque, mudarParque, parque, sitioAlAzar } from '../../../comun/parque/parques.js';
import { buscarRuta, DURA } from '../../../comun/parque/rutas.js';
import { guardado } from '../estado/guardado.js';
import { mirarCombo } from '../estado/estado-patin.js';
import { extractPoseFromEntry } from '../estado/lista-trucos.js';
import { composeTrickName } from '../estado/nombres.js';
import { buildDefaultPoseFor } from '../estado/pose-activa.js';
import { filtro, hayFiltro, trucosDe } from '../estado/tipos.js';
import { estaCayendo } from '../motor/caida.js';
import { empalme, fr } from '../motor/cuadro.js';
import { prepareDodges } from '../motor/esquive.js';
import { armarLinea, revisarLinea } from '../motor/free-ride.js';
import { avancePorParque } from '../motor/peso.js';
import { puntaDeRampa } from '../motor/coping.js';
import { tramoLargo } from '../motor/deslizamiento.js';
import { avanzarPaseo, empezarPaseo, leerPunta, medirLlegada, partePaseo, paseo, puntaDeLlegada, soltarCuerpo, terminarPaseo } from '../motor/recorrido.js';
import { acompanar, esperarSalto, llegarCamara, moverCamara, pararse, planearCamara, seguirPlaneando, soltarCamara, tapaAlLlegar, tripode } from '../motor/recorrido-camara.js';
import { armarGuion } from '../motor/recorrido-guion.js';
import { CARRIL_INICIO } from '../motor/rodar.js';
import { llegarAlSpot, modoDeRecorrido, tomaDeLlegada } from './cine.js';
import { elHudSubtitle, elScrubber } from './elementos.js';
import { withTemporaryState } from './revision.js';
import { syncUI } from './sincronizar.js';
import { fichaSU } from './switchup-ficha.js';

const VUELTA = 0.175;                       // vueltas por segundo a ritmo normal
const DECIDE = 0.80, DECIDE_IGUAL = 0.985;  // hasta dónde se puede decidir que sale a recorrer sin que se note
const MS_POR_CUADRO = 3, YA_CAYO = 0.86;

export const seguir = { activo: false };    // lo mira el bucle: apagado, no hay nada que hacer
let proximo = null;                         // { desde, pasos, valores, listo }
let mio = null;                             // cómo entraba y salía la persona, para devolvérselo cuando elija otro truco
let antes = 0, ritmo = 1, falta = 0;        // momento anterior de la vuelta, ritmo del truco y cuadros para poner la ficha al día
let pendiente = null;                       // cómo llega o de qué lado, elegido en pleno camino: se pone a la vuelta siguiente
const recientes = [];
const sinCamino = new Set();                // pares de spots que quedan muy lejos: no se vuelven a buscar

const SIN_LARGO = { largo: 0 };
const giroAlSalir = () => (state.switchUpActive ? state.switchUpExitSpin : state.exitSpin) / 630; // igual que spinPower en cuadro.js
const desdeDonde = () => `${infoDe(state.obstacle).rampa ? `${giroAlSalir()} ${(tramoLargo() || SIN_LARGO).largo}` : ''}|${parque.id}|${state.obstacle}|${state.sitio}|${state.ledgeSide}`;
const paraQue = () => `${desdeDonde()}|${filtro.tipo}|${filtro.nivel}`; // con otro filtro, el que ya estaba listo no sirve
const lugarDe = (lugares, id, lado, sitio) => ({ y: 0, ...(lugares ? lugares[claveDeLugar(id, lado, sitio)] : { x: infoDe(id).centerX, z: 0, mira: 0 }), centro: infoDe(id).centerX });
// Los de siempre y, donde las hay, las rampas
const spotsDe = () => [...Object.keys(OBSTACLE_META), ...(hayNovedad('rampas') && hayRampas() ? Object.keys(RAMPAS_META) : [])];
const COMBO = 0.38, DE_TRES = 0.35; // cuántas veces hace un combo, y cuántas de esas es de tres trucos
const ajustes = () => ({ startMode: state.startMode, entryMode: state.entryMode, entrySpin: state.entrySpin, exitSpin: state.exitSpin, exitSpinDir: state.exitSpinDir });
// En Estudio, en Combos o en Variar se está trabajando en un truco: ese se repite hasta cerrar la hoja
const hojaVariar = document.getElementById('trucos-este');
const variando = () => state.sheet === 'trucos' && !hojaVariar.classList.contains('hidden');
// Si se cayó, no hay cómo salir rodando: lo intenta de nuevo
const puede = () => state.seguir && !estaCayendo() && !state.freeRide && !state.poseDirty && !pendiente && state.sheet !== 'estudio' && state.sheet !== 'switchup' && !variando();

// La punta de un truco en las coordenadas del parque: por dónde llega rodando (llega) o por dónde se va
function puntaEnParque(lugar, id, lado, llega) {
  if (infoDe(id).rampa) { const r = puntaDeRampa(id, lado === 'left' ? 1 : -1, lugar, llega, llega ? 0 : giroAlSalir(), llega ? null : tramoLargo()); return r && { ...r, v: r.v * VUELTA }; }
  const signo = lado === 'left' ? 1 : -1, { isKink } = OBSTACLE_META[id], p = llega ? 0 : 1;
  const x = getActiveCopingX(id, signo) - signo * (COPING_X_ABS + CARRIL_INICIO) - lugar.centro, z = avancePorParque(p, isKink);
  const c = Math.cos(lugar.mira), s = Math.sin(lugar.mira);
  return { x: x * c + z * s + lugar.x, z: -x * s + z * c + lugar.z, h: lugar.mira, v: Math.abs(avancePorParque(Math.abs(p - 1e-3), isKink) - z) / 1e-3 * VUELTA };
}
/* Los otros spots, en orden al azar: primero los que no se han visto; volver al mismo o subir la escalera, menos, y subir
   dos niveles, casi nunca. Se recorren dos veces: primero buscando viajes cortos (salvo alguno que se permite largo) y,
   si no hay ninguno, lo que se pueda. */
const LARGO_A_VECES = 0.15;
function ordenarSpots(mapa, lugares) {
  const nivel = (id, llega) => { const lugar = lugarDe(lugares, id, state.ledgeSide, null); if (infoDe(id).rampa) return lugar.nivel; const p = puntaEnParque(lugar, id, state.ledgeSide, llega); return mapa.altura(p.x, p.z); };
  const aqui = nivel(state.obstacle, false);
  return spotsDe().map(id => {
    const sube = Math.round((nivel(id, true) - aqui) / 1.48);
    const peso = (recientes.includes(id) ? 0.35 : 1) * (id === state.obstacle ? 0.25 : 1) * [1, 0.45, 0.02][Math.max(0, sube)];
    return [Math.pow(Math.random(), 1 / peso), id];
  }).sort((a, b) => b[0] - a[0]).map(([, id]) => id);
}

// Todo lo que hace falta para el próximo truco. Cede el paso seguido; `valores` son los que deben estar puestos al seguir.
const azar = (a, b) => a + (b - a) * Math.random();
function* armarProximo(este) {
  const filas = hayFiltro() ? trucosDe() : [], aqui = desdeDonde(), lugares = lugaresDelParque(), mapa = mapaDe(parque.id, lugares), aca = lugarDe(lugares, state.obstacle, state.ledgeSide, state.sitio), sale = puntaEnParque(aca, state.obstacle, state.ledgeSide, false);
  const orden = ordenarSpots(mapa, lugares), vueltas = [...orden.map(id => [id, Math.random() < LARGO_A_VECES ? Infinity : DURA.max]), ...orden.map(id => [id, Infinity])];
  for (const [id, tope] of vueltas) {
    if (aca.conecta && id.startsWith('bowl')) continue; // salir del bowl para volver a entrar, no
    const primero = Math.random() < 0.5 ? 'left' : 'right';
    for (const ledgeSide of [primero, primero === 'left' ? 'right' : 'left']) {
      const sitio = sitioAlAzar(id, ledgeSide, azar), lugar = lugarDe(lugares, id, ledgeSide, sitio), tramo = `${aqui}>${id}|${ledgeSide}|${tope}`;
      if (sinCamino.has(tramo)) continue;
      const llega = puntaEnParque(lugar, id, ledgeSide, true), deAdentro = aca.conecta && aca.conecta(sale, false, azar), haciaAdentro = llega && lugar.conecta && lugar.conecta(llega, true, azar);
      if (!llega || aca.conecta && !deAdentro || lugar.conecta && !haciaAdentro) continue;
      const suelto = deAdentro || haciaAdentro, directa = yield* buscarRuta(mapa, deAdentro ? deAdentro.sale : sale, haciaAdentro ? haciaAdentro.entra : llega, { tope, soloPiso: Boolean(suelto) });
      if (!directa) { if (sitio === null) sinCamino.add(tramo); continue; } // en una rampa, otro punto puede servir
      const ruta = suelto ? agregarPuntas(deAdentro, directa, haciaAdentro) : directa;
      for (let i = 0; i < 8; i++) {
        const combo = hayNovedad('combosAlSeguir') && Math.random() < COMBO, linea = armarLinea({ solo: !combo, cuantos: Math.random() < DE_TRES ? 3 : 2, spot: id, filas }), enCombo = linea.switchUpQueue.length > 1, { trickId, variation } = linea.switchUpQueue[0];
        const startMode = linea.switchUpStartMode;
        // Que alcance a darse vuelta en el camino, caiga como caiga
        if ([1, -1].some(f => !armarGuion(mapa, ruta, f, startMode === 'fakie' ? -1 : 1))) continue;
        este.valores = {
          ...linea, ledgeSide, sitio, switchUpActive: enCombo, activeTrickId: trickId, variation, startMode,
          activePose: extractPoseFromEntry(guardado.customPoses[`${trickId}:${variation}`]) || buildDefaultPoseFor(trickId, variation),
          entryMode: linea.switchUpEntryMode, entrySpin: linea.switchUpEntrySpin, exitSpin: linea.switchUpExitSpin, exitSpinDir: linea.switchUpExitSpinDir
        };
        yield;
        const limpio = yield* revisarLinea();
        const { obstacle, activeTrickId, activePose, entryMode, entrySpin, exitSpin, exitSpinDir } = este.valores;
        este.valores = null;
        yield;
        if (limpio) return { ruta, mapa, lugar, truco: { obstacle, ledgeSide, activeTrickId, variation, activePose, startMode, entryMode, entrySpin, exitSpin, exitSpinDir, sitio, switchUpActive: enCombo }, combo: enCombo ? Object.fromEntries(Object.entries(linea).filter(([k]) => k.startsWith('switchUp'))) : null };
      }
    }
  }
  sinCamino.clear(); // no quedó ninguno: mejor volver a probar
  return null;
}
function preparar(ms) {
  const hasta = performance.now() + ms, desde = paraQue();
  if (!proximo || proximo.desde !== desde) {
    proximo = { desde, valores: null, listo: null };
    proximo.pasos = armarProximo(proximo);
  }
  while (!proximo.listo && performance.now() < hasta) {
    const r = proximo.valores ? withTemporaryState(proximo.valores, () => proximo.pasos.next()) : proximo.pasos.next();
    if (!r.done) continue;
    if (r.value) proximo.listo = r.value; else { proximo = null; return; } // no hubo cómo: se intenta de nuevo
  }
}

// --- Entre el truco y el recorrido
const _movido = new THREE.Matrix4();
function salir() {
  const { ruta, mapa, lugar, truco, combo } = proximo.listo, sobra = state.progress - 1, modo = modoDeRecorrido();
  const sale = leerPunta(), guion = armarGuion(mapa, ruta, sale.frente, truco.startMode === 'fakie' ? -1 : 1), flechas = arrowGroup.position.clone();
  if (!mio) mio = ajustes();
  recientes.unshift(state.obstacle);
  recientes.length = Math.min(recientes.length, 4);
  proximo = null;
  // Desde aquí el truco activo es el que viene, y el parque está puesto para él
  Object.assign(state, truco, { poseDirty: false, progress: 0 });
  if (combo) { mirarCombo(() => Object.assign(state, combo)); fichaSU.clave = ''; fichaSU.filaActiva = -1; } // el que armó la persona queda guardado: Combos ofrece volver a él
  empalme.sale = false;
  empalme.llega = true;
  const giro = mudarParque(state.obstacle, _movido), gira = Math.atan2(Math.sin(giro), Math.cos(giro));
  const giroToma = asentarGiro();
  trasladarCamara(_movido, giro);
  tripode.iba.applyMatrix4(_movido);
  empezarPaseo({ ruta, guion, mapa, lugar, sale, llega: puntaDeLlegada(), gira, giroToma, flechas: flechas.applyMatrix4(_movido), t: sobra / VUELTA, ritmoSale: ritmo, alCortar: cortado });
  planearCamara(modo, modo === 'cine' ? tomaDeLlegada(tapaAlLlegar) : null);
  document.body.classList.add('paseando');
  elScrubber.disabled = true; // la barra cuenta cuánto falta: no hay truco que recorrer con el dedo hasta que llegue
  falta = 4; // lo demás se hace en los cuadros que siguen, para no juntar todo el trabajo en uno
}
function llegar(sobra, avance) {
  moverCamara(paseo.ruta.dura, avance);
  terminarPaseo();
  llegarCamara();
  if (state.camFixed && !tripode.toma) tripode.toma = tomaDeLlegada(); // se dejó quieta en pleno camino
  llegarAlSpot();
  state.progress = antes = sobra;
  quitarAviso();
  if (pendiente) marcarPendiente();
}
// Alguien eligió otra cosa a mitad de camino
function cortado() {
  pendiente = null;
  soltarCamara();
  llegarCamara();
  tripode.toma = null;
  empalme.llega = false;
  llegarAlSpot(true);
  quitarAviso();
}
/* cumple: se corta para grabar o para otra hoja, no porque se haya elegido otra cosa. Lo que se pidió en Variar para la vuelta
   siguiente se pone ahora: ya no hay camino que respetar, y el truco parte desde el principio. */
export function cortarRecorrido(cumple = false) {
  empalme.sale = false;
  if (cumple && !state.recorrido) return;
  const pedido = cumple && pendiente;
  pendiente = null;
  if (pedido) Object.assign(state, pedido, pedido.ledgeSide && { sitio: null });
  if (state.recorrido) terminarPaseo(true);
  if (!pedido) return;
  if (pedido.ledgeSide && !state.camFixed) applyCameraPreset(state.camPreset);
  syncUI();
}
/* Antes de grabar un video: en el camino no hay truco que mostrar, así que se graba el que viene, el mismo que ya dice la
   ficha. Al cerrar la grabadora hace ese truco y desde ahí sigue patinando. */
export function llegarParaGrabar() {
  if (!state.recorrido) return;
  cortarRecorrido(true);
  falta = 0;
  syncUI();
  deporte.dibujar(state.progress);
}

/* Lo llama el bucle en cada cuadro que avanza, mientras la opción esté puesta (y hasta terminar, si se apaga a medio
   camino). Devuelve true si el cuadro es del recorrido. */
export function pasoSeguir(dt) {
  if (state.recorrido) {
    const avance = dt * state.speed;
    soltarCuerpo(); // los cálculos de abajo miden el cuerpo en su lugar de siempre
    if (falta) {
      falta--;
      if (falta === 2) medirLlegada();
      if (falta === 1 && state.camFixed) tripode.toma = tomaDeLlegada();
      if (!falta) syncUI();
    } else if (!seguirPlaneando(MS_POR_CUADRO)) {
      if (paseo.t < 1.5 || !puede()) prepareDodges(MS_POR_CUADRO); else preparar(MS_POR_CUADRO);
    }
    const sobra = avanzarPaseo(avance);
    if (sobra >= 0) { llegar(sobra, avance); return true; }
    moverCamara(paseo.t, avance);
    avisar();
    return true;
  }
  const p = state.progress;
  if (falta) { falta = 0; syncUI(); } // recién se puso lo que estaba pendiente
  if (p >= 1 && pendiente) {
    Object.assign(state, pendiente, pendiente.ledgeSide && { sitio: null });
    if (pendiente.ledgeSide && !state.camFixed) applyCameraPreset(state.camPreset); // la toma, vista desde el otro lado
    pendiente = null;
    falta = 1;
  }
  if (dt > 0 && p > antes) ritmo = THREE.MathUtils.clamp((p - antes) / (dt * state.speed * VUELTA), 0.2, 2.5);
  antes = p;
  if (p < 0.5) empalme.sale = false; else if (p < 1) empalme.llega = false;
  if (!puede()) {
    if (p < 0.9 || state.freeRide) empalme.sale = false;
    if (state.sheet === 'estudio') proximo = null; // ahí se quitan y se cambian trucos: el que ya estaba listo puede no servir
    if (!state.seguir && !empalme.sale && !empalme.llega && !pendiente) { seguir.activo = false; proximo = null; }
    if (!empalme.sale) return false;
  } else if (!empalme.sale) preparar(MS_POR_CUADRO * Math.max(1, state.speed));
  const listo = proximo && proximo.listo && proximo.desde === paraQue();
  if (!empalme.sale && listo && p > 0.6 && p < (fr.landFacing === fr.startFacing ? DECIDE_IGUAL : DECIDE)) empalme.sale = true;
  if (empalme.sale && !listo) empalme.sale = false;
  if (tripode.toma) pararse(dt * state.speed);
  else if (state.camFixed && empalme.sale && p > YA_CAYO) acompanar(dt * state.speed);
  else if (state.camFixed) esperarSalto(dt * state.speed, empalme.sale);
  if (p < 1 || !empalme.sale) return false;
  salir();
  return true;
}

// --- Lo que se ve: el nombre ya es el del truco que viene, y la barra muestra cuánto falta para llegar
const NOMBRES = { ledge: 'al cajón', rail: 'a la baranda', down_ledge: 'al cajón en bajada', down_rail: 'a la baranda en bajada', kink_ledge: 'al cajón con quiebre', kink_rail: 'a la baranda con quiebre' };
const linea = document.getElementById('linea-tiempo');
function avisar() {
  linea.style.setProperty('--camino', `${(partePaseo() * 100).toFixed(1)}%`);
  const texto = `Va ${NOMBRES[state.obstacle] || infoDe(state.obstacle).a}`;
  if (falta || elHudSubtitle.textContent === texto) return;
  elHudSubtitle.textContent = texto;
  elHudSubtitle.classList.remove('hidden');
}
function quitarAviso() {
  document.body.classList.remove('paseando');
  elScrubber.disabled = false;
  const { subtitle } = composeTrickName();
  elHudSubtitle.textContent = subtitle;
  elHudSubtitle.classList.toggle('hidden', !subtitle);
}

export function ponerSeguir(si, avisarlo = true) {
  state.seguir = si;
  if (si) seguir.activo = true;
  document.querySelectorAll('[data-al-terminar]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.alTerminar === 'seguir') === si)));
  const boton = document.getElementById('btn-al-terminar');
  boton.setAttribute('aria-pressed', String(si));
  if (avisarlo) showToast(si ? 'Al terminar, sigue a otro truco' : state.recorrido ? 'Hace el truco que viene y lo repite' : 'Al terminar repite el truco');
}

/* Cambios hechos en Variar con él en camino. Lo que no cambia por dónde llega rodando (postura, giros) vale desde ya; de
   frente o en fakie, y el lado, no se pueden cambiar sin sacarlo del camino: quedan para la vuelta siguiente. */
const QUE = { start: 'startMode', ledge: 'ledgeSide' };
function marcarPendiente() {
  hojaVariar.querySelectorAll('[data-mod="start"], [data-mod="ledge"]').forEach(b => {
    const que = QUE[b.dataset.mod];
    b.setAttribute('aria-pressed', String((pendiente && pendiente[que] || state[que]) === b.dataset.val));
  });
}
// Deja actuar al botón, y que el recorrido siga donde iba
function sinCortar(alFinal) {
  const { startMode } = state;
  paseo.pasando = true;
  setTimeout(() => {
    paseo.pasando = false;
    if (!state.recorrido) return;
    state.progress = 0;
    if (state.startMode !== startMode) { state.startMode = startMode; syncUI(); }
    if (alFinal) alFinal();
  }, 0);
}
function variarEnCamino(e) {
  const boton = e.target.closest('button'), que = boton && QUE[boton.dataset.mod], { val } = boton ? boton.dataset : {};
  if (!boton || boton.dataset.mod === 'obstacle') return;
  if (!que) { sinCortar(marcarPendiente); return; }
  e.stopPropagation();
  const { [que]: _, ...resto } = pendiente || {};
  pendiente = val === state[que] ? resto : { ...resto, [que]: val };
  if (!Object.keys(pendiente).length) pendiente = null; else showToast('Ya va en camino: lo hace así a la vuelta siguiente');
  marcarPendiente();
}

// En la página pública la hoja de Estudio es Variar, y esa se puede usar en camino
const CORTAN = `[data-sheet="avatar"], [data-sheet="switchup"]${IS_READ_ONLY ? '' : ', [data-sheet="estudio"]'}`;
export function conectarSeguir() {
  document.getElementById('btn-al-terminar').addEventListener('click', () => ponerSeguir(!state.seguir));
  document.querySelectorAll('[data-al-terminar]').forEach(b => b.addEventListener('click', () => ponerSeguir(b.dataset.alTerminar === 'seguir')));
  let avisado = false;
  document.querySelector('[data-vista="este"]').addEventListener('click', () => {
    if (!state.seguir || avisado) return;
    avisado = true;
    showToast('Mientras lo ajustas, este truco se repite');
  });
  // Lo que tiene su propio lugar o su propia cámara corta el recorrido antes de empezar
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    if (pendiente) setTimeout(marcarPendiente, 0); // lo que se toque puede volver a pintar los botones
    if (e.target.closest('#btn-free-ride, #btn-descanso')) cortarRecorrido();
    // Con Estudio abierto <body> también lleva data-sheet: en un aéreo, tocar algo de su pestaña no lo corta
    const corta = e.target.closest(CORTAN);
    if (corta && !(paseo.acrobacia && corta === document.body)) cortarRecorrido(true);
    // En Estudio el truco va siempre en el mismo punto de la rampa, para comparar poses
    if (state.sitio !== null && e.target.closest('button[data-sheet="estudio"]') && !IS_READ_ONLY) state.sitio = null;
    if (e.target.closest('#trucos-este')) {
      mio = null; // lo está ajustando a su gusto
      if (state.recorrido) { variarEnCamino(e); return; }
      const mod = e.target.closest('[data-mod="start"], [data-mod="ledge"]');
      if (pendiente && mod) { delete pendiente[QUE[mod.dataset.mod]]; if (!Object.keys(pendiente).length) pendiente = null; }
    }
    const elige = e.target.closest('#lista-trucos button'), pasa = e.target.closest('#btn-step-prev, #btn-step-next');
    if (!mio || !(elige || pasa)) return;
    // Al elegir un truco, entra y sale como lo tenía la persona, no con lo que tocó al azar
    if (!(pasa && state.recorrido)) { Object.assign(state, mio); mio = null; return; }
    /* Anterior y siguiente, en pleno camino: cambia el truco que hará al llegar. Sigue llegando de frente o en fakie,
       como ya venía preparándose. */
    const { startMode } = state;
    Object.assign(state, mio, { startMode });
    sinCortar();
  }, true);
}
