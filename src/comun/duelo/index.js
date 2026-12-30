/* Modo SKATE (o BLADE): dos riders se desafían patinando de verdad. La app elige el truco, el patinador lo muestra, y ellos marcan quién cayó.
   Las reglas están en reglas.js y qué truco sale, en sorteo.js. Lo propio de cada deporte llega en `deporte`:
     { id, palabras: ['SKATE', …], niveles, familias, extras: [[id, nombre]],
       spots(): [[id, nombre]], ponerSpot(id), filas(spot): [{ clave, nombre, nivel, familia }],
       armar(fila, extras, filas): un truco listo para mostrar, que se pueda guardar: { clave, nombre, nivel, spot, … },
       probar(fila, extras, filas): opcional, lo mismo pero revisando que con esos extras salga bien. Es un generador que cede el paso,
         porque puede demorar; devuelve el truco,
       caer(alTerminar): opcional. El que está en pantalla intenta el truco y se cae; después avisa. false si en ese spot no se puede.
       noCaer(): corta la caída,
       hoja(abrir): abre o cierra la hoja 'duelo', entrar(), mostrar(truco): false si ya no se puede, salir(), alTamano() } */
import { applyCameraPreset, cam } from '../camara/camara.js';
import { state } from '../estado/estado.js';
import { showToast } from '../interfaz/avisos.js';
import { elegirParque } from '../interfaz/selector-parque.js';
import { parque } from '../parque/parques.js';
import { avatarDe, devolver, elegibles, prestar } from './avatares.js';
import { guardarAjustes, guardarJuego, leerAjustes, leerJuego, nombreLimpio } from './guardado.js';
import { crearPantalla, marcarEnPantalla, parques, pintarAvatares, pintarBoton, pintarFichas, pintarJuego } from './pantalla.js';
import { decir, marcar, nuevaPartida, quien, saltarTruco } from './reglas.js';
import { adornos, filtrar, sortear } from './sorteo.js';

const $ = id => document.getElementById(id), ATRAS = 20, POCOS = 5; // cuántos pasos se pueden deshacer; con menos trucos que eso se avisa
let deporte = null, ajustes = null, juego = null; // juego: { partida, truco, vistos, atras: [{ partida, truco, vistos }], parque }

/* Cuántos píxeles tapan los botones de abajo mientras se juega (0 si no se está jugando), y hasta dónde llega el nombre del truco.
   Los usa el encuadre de cada deporte: el patinador va al medio, sin que le tapen la cabeza ni los pies. De lado no hay nada arriba de él */
export const tapaDuelo = () => (state.duelo && !DE_LADO.matches ? $('duelo-abajo').offsetHeight + 12 : 0);
export const techoDuelo = () => (state.duelo && !DE_LADO.matches ? $('duelo-truco').getBoundingClientRect().bottom : 0);
const DE_LADO = window.matchMedia('(max-height: 500px) and (min-width: 560px)');
/* De tres cuartos y algo baja: se ven los pies, y el parque detrás */
const ALTURA = 1.36;
export function tomaDelDuelo() { applyCameraPreset('34'); cam.phi = ALTURA; }

/* Quién muestra el truco: parte el rider al que le toca, y en cada vuelta cambia. Al final queda el que ganó */
let muestra = 0;
const suyos = () => [0, 1].map(i => avatarDe(ajustes.avatares, i));
function poneEnPantalla(i) {
  muestra = i;
  prestar(suyos()[i].avatar);
  marcarEnPantalla(i);
}
// Lo llama el bucle de cada deporte cuando el truco termina y vuelve a empezar
export function vueltaDelDuelo() {
  if (!state.duelo) return;
  if (cae !== null) terminarCaida(); else if (juego.partida.pierde === null) poneEnPantalla(1 - muestra);
}

// --- La hoja: preparar la partida
let eligiendo = 0; // de cuál rider es el avatar que se elige
const comoSeLlaman = () => [0, 1].map(i => nombreLimpio($(`duelo-nombre-${i}`).value, i));
const pintarRiders = () => pintarAvatares(elegibles(), suyos(), eligiendo, comoSeLlaman());
const filasDe = () => filtrar(deporte.filas(state.obstacle), ajustes);
function pintarHoja() {
  const { palabras, niveles, familias, extras } = deporte, aqui = deporte.filas(state.obstacle), hay = familias.filter(([id]) => aqui.some(f => f.familia === id)), cuantos = filasDe().length;
  if (palabras.length > 1) pintarFichas('duelo-palabra', palabras.map(p => [p, p]), [ajustes.palabra]);
  pintarRiders();
  pintarFichas('duelo-parque', parques(), [parque.id]);
  pintarFichas('duelo-spot', deporte.spots(), [state.obstacle]);
  pintarFichas('duelo-niveles', niveles, ajustes.niveles);
  pintarFichas('duelo-familias', hay, hay.map(([id]) => id).filter(id => !ajustes.sin.includes(id)));
  pintarFichas('duelo-extras', extras, ajustes.extras);
  $('duelo-ultima').setAttribute('aria-checked', String(ajustes.ultima));
  $('duelo-cuantos').textContent = !cuantos ? 'Así no queda ningún truco: enciende otra dificultad o familia.' : `${cuantos === 1 ? 'Puede salir 1 truco' : `Pueden salir ${cuantos} trucos`}${cuantos < POCOS ? ': se van a repetir' : ''}.`;
  $('duelo-cuantos').classList.toggle('falta', !cuantos);
  const seguir = juego && juego.partida.pierde === null;
  $('duelo-seguir').hidden = !seguir;
  if (!seguir) return;
  const { nombres, letras, palabra } = juego.partida;
  $('duelo-seguir').firstChild.textContent = `Quedó una a medias: ${nombres.map((n, i) => `${n} ${letras[i] ? palabra.slice(0, letras[i]) : 'sin letras'}`).join(', ')}.`;
}
const cambiar = (lista, val) => (lista.includes(val) ? lista.filter(v => v !== val) : [...lista, val]);
function alTocar(id, hacer) {
  $(id)?.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    hacer(b.dataset.val);
    guardarAjustes(deporte.id, ajustes);
    pintarHoja();
  });
}

// --- La partida
const foto = () => ({ partida: juego.partida, truco: juego.truco, vistos: juego.vistos });
/* El truco que viene se elige y se revisa de a poco mientras se ve el de ahora: así, al tocar un botón, ya está listo. Si alguien toca
   antes de que termine, ese sale sin extras, que no hay nada que revisar */
const MS_POR_VEZ = 5, CADA = 16, AL_PARTIR = 60;
let proximo = null, turnoDeCalcular = null; // proximo: { fila, vistos, filas, pasos, truco }
function elegirProximo() {
  const filas = filasDe(), hay = filas.length ? filas : deporte.filas(state.obstacle), [fila, vistos] = sortear(hay, juego.vistos), extras = adornos(ajustes.extras);
  const pasos = deporte.probar && extras.length ? deporte.probar(fila, extras, hay) : null;
  proximo = { fila, vistos, filas: hay, pasos, truco: pasos ? null : deporte.armar(fila, extras, hay) };
}
function avanzarProximo(ms) {
  const hasta = performance.now() + ms;
  while (!proximo.truco && performance.now() < hasta) { const r = proximo.pasos.next(); if (r.done) proximo.truco = r.value; }
}
function calcular() {
  clearTimeout(turnoDeCalcular);
  if (!state.duelo || juego.partida.pierde !== null) return;
  if (!proximo) elegirProximo();
  avanzarProximo(MS_POR_VEZ);
  if (!proximo.truco) turnoDeCalcular = setTimeout(calcular, CADA);
}
function ponerTruco() {
  if (!proximo || (juego.truco && proximo.fila.clave === juego.truco.clave)) { elegirProximo(); avanzarProximo(AL_PARTIR); }
  Object.assign(juego, { truco: proximo.truco || deporte.armar(proximo.fila, [], proximo.filas), vistos: proximo.vistos });
  proximo = null;
}
function pintar(truco = juego.truco) {
  const { partida } = juego, dice = decir(partida);
  pintarJuego({
    partida, avatares: suyos(), truco, cae, toca: partida.pierde === null && cae === null ? quien(partida) : null, puedeDeshacer: juego.atras.length > 0,
    dice: cae === null ? dice : [dice[0], `¡Cayó ${partida.nombres[cae]}!`],
    lugar: deporte.spots().find(([id]) => id === state.obstacle)?.[1]
  });
  juego.parque = parque.id;
  guardarJuego(deporte.id, partida.pierde === null ? juego : null);
  deporte.alTamano(); // el aviso puede ocupar otra línea
  calcular();
}
/* El que gana una letra se cae: su avatar intenta el mismo truco y termina en el suelo. Mientras tanto los botones esperan, y después sale
   el truco que sigue. Donde no hay caídas (el skate, y las rampas del patín) pasa directo */
let cae = null; // quién se está cayendo: 0, 1 o null
function empezarCaida(truco) {
  const { aviso } = juego.partida;
  if (!deporte.caer || !['letra', 'final'].includes(aviso.que)) return false;
  poneEnPantalla(aviso.a);
  if (!deporte.caer(terminarCaida)) return false;
  cae = aviso.a;
  pintar(truco);
  return true;
}
function cortarCaida() {
  if (cae === null) return false;
  cae = null;
  deporte.noCaer();
  return true;
}
function terminarCaida() { if (cortarCaida()) mostrar(true); }
function mostrar(nuevo) {
  const { partida, truco } = juego;
  if (partida.pierde !== null) poneEnPantalla(1 - partida.pierde); else if (nuevo) poneEnPantalla(quien(partida));
  if (nuevo && !deporte.mostrar(truco)) { ponerTruco(); deporte.mostrar(juego.truco); } // lo guardado ya no existe
  pintar();
}
function paso(hacer) {
  if (cae !== null) return; // ya viene el otro truco
  const { truco } = juego;
  juego.atras = [...juego.atras, foto()].slice(-ATRAS);
  const [partida, otro] = hacer(juego.partida);
  juego.partida = partida;
  if (otro) ponerTruco();
  if (!empezarCaida(truco)) mostrar(otro);
}

// Que la pantalla no se apague entre un intento y otro
let despierta = null;
async function sinDormir(si) {
  try {
    if (despierta) { despierta.release(); despierta = null; }
    if (si && navigator.wakeLock) { const d = await navigator.wakeLock.request('screen'); if (state.duelo) despierta = d; else d.release(); }
  } catch (_) {} // sin batería o sin permiso: se apaga como siempre
}
function jugar() {
  deporte.hoja(false);
  deporte.entrar();
  state.duelo = true;
  document.body.classList.add('en-duelo');
  $('duelo').hidden = false;
  $('playback-dock').inert = true;
  sinDormir(true);
}
function empezar(parte = 0) {
  ajustes.nombres = [0, 1].map(i => $(`duelo-nombre-${i}`).value.trim());
  guardarAjustes(deporte.id, ajustes);
  if (!filasDe().length) { showToast('Enciende otra dificultad o familia', true); return; }
  juego = { partida: nuevaPartida({ palabra: ajustes.palabra, nombres: ajustes.nombres.map(nombreLimpio), ultima: ajustes.ultima, parte }), truco: null, vistos: [], atras: [] };
  proximo = null; // pueden haber cambiado los filtros
  if (!state.duelo) jugar();
  ponerTruco();
  mostrar(true);
}
// Vuelve al parque y al spot donde quedó. Cambiar de parque toma un momento, con su fundido
function continuar() {
  const seguir = () => {
    if (deporte.spots().some(([id]) => id === juego.truco.spot)) deporte.ponerSpot(juego.truco.spot);
    jugar();
    mostrar(true);
  };
  if (!juego.parque || juego.parque === parque.id || !parques().some(([id]) => id === juego.parque)) { seguir(); return; }
  const alLlegar = () => setTimeout(seguir, 0);
  document.addEventListener('otro-parque', alLlegar, { once: true });
  if (elegirParque(juego.parque)) return;
  document.removeEventListener('otro-parque', alLlegar); // justo se estaba cambiando a otro: se juega en ese
  seguir();
}
export function salirDelDuelo(aLaHoja = false) {
  if (!state.duelo) return;
  cortarCaida();
  state.duelo = false;
  document.body.classList.remove('en-duelo');
  $('duelo').hidden = true;
  proximo = null;
  $('playback-dock').inert = false;
  if (juego.partida.pierde !== null) juego = null; else if (!aLaHoja) showToast(`La partida queda guardada en ${juego.partida.palabra}`);
  sinDormir(false);
  devolver();
  deporte.salir();
  if (aLaHoja) { pintarHoja(); deporte.hoja(true); }
}

/* Mientras se juega, los atajos de siempre no van: apretarían botones que no se ven. Quedan mover la cámara, pausar y Escape */
const LIBRES = ['w', 'a', 's', 'd', 'q', 'e', 'r', ' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'pageup', 'pagedown', 'tab', 'enter'];
function teclas(e) {
  if (!state.duelo || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape') { e.stopImmediatePropagation(); salirDelDuelo(); } else if (!LIBRES.includes(e.key.toLowerCase())) e.stopImmediatePropagation();
}

// Se llama antes que nada de la interfaz del deporte: crea la hoja que los paneles van a abrir
export function conectarDuelo(suyo) {
  deporte = suyo;
  ajustes = leerAjustes(deporte);
  juego = leerJuego(deporte.id);
  crearPantalla(deporte.palabras);
  pintarBoton(ajustes.palabra);
  ajustes.nombres.forEach((n, i) => { $(`duelo-nombre-${i}`).value = n; });
  $('btn-duelo').addEventListener('click', () => { pintarHoja(); deporte.hoja(true); });
  document.addEventListener('otro-parque', () => { if (state.sheet === 'duelo') pintarHoja(); });

  alTocar('duelo-palabra', val => { ajustes.palabra = val; pintarBoton(val); });
  $('duelo-nombres').addEventListener('click', e => { const b = e.target.closest('.duelo-cara'); if (b) { eligiendo = Number(b.dataset.rider); pintarRiders(); } }); // Safari no le da el foco a un botón al tocarlo
  alTocar('duelo-avatares', val => { ajustes.avatares[eligiendo] = val; });
  alTocar('duelo-parque', elegirParque);
  alTocar('duelo-spot', val => deporte.ponerSpot(val));
  alTocar('duelo-niveles', val => { ajustes.niveles = cambiar(ajustes.niveles, val); });
  alTocar('duelo-familias', val => { ajustes.sin = cambiar(ajustes.sin, val); });
  alTocar('duelo-extras', val => { ajustes.extras = cambiar(ajustes.extras, val); });
  $('duelo-ultima').addEventListener('click', () => { ajustes.ultima = !ajustes.ultima; guardarAjustes(deporte.id, ajustes); pintarHoja(); });
  [0, 1].forEach(i => $(`duelo-nombre-${i}`).addEventListener('change', e => { ajustes.nombres[i] = e.target.value.trim(); guardarAjustes(deporte.id, ajustes); }));
  // Tocar la cara o el nombre de un rider muestra sus avatares
  $('duelo-nombres').addEventListener('focusin', e => { const i = [...$('duelo-nombres').children].findIndex(q => q.contains(e.target)); if (i >= 0) { eligiendo = i; pintarRiders(); } });
  $('duelo-nombres').addEventListener('input', pintarRiders);
  $('duelo-empezar').addEventListener('click', () => empezar());
  $('duelo-continuar').addEventListener('click', continuar);

  $('duelo-hizo').addEventListener('click', () => paso(p => marcar(p, false)));
  $('duelo-cayo').addEventListener('click', () => paso(p => marcar(p, true)));
  $('duelo-otro').addEventListener('click', () => paso(p => [saltarTruco(p), true]));
  $('duelo-deshacer').addEventListener('click', () => {
    const antes = juego.atras.at(-1);
    if (!antes) return;
    const cambia = cortarCaida() || antes.truco !== juego.truco;
    Object.assign(juego, antes, { atras: juego.atras.slice(0, -1) });
    mostrar(cambia);
  });
  $('duelo-revancha').addEventListener('click', () => empezar(juego.partida.pierde)); // parte el que perdió
  $('duelo-cambiar').addEventListener('click', () => salirDelDuelo(true));
  $('duelo-salir').addEventListener('click', () => salirDelDuelo());
  window.addEventListener('keydown', teclas, true);
  document.addEventListener('visibilitychange', () => { if (state.duelo && !document.hidden) sinDormir(true); });
}
