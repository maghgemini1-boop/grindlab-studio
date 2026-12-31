/* Estudio > Aéreos (interruptor aereos): crear saltos en el quarter. El editor es el que comparten los demás deportes (comun/estudio/panel.js);
   aquí va cómo se muestran: el patinador toma vuelo, sale por el canto, hace el aéreo, cae en la misma rampa y vuelve a partir.
   Usa el recorrido entre trucos (motor/recorrido.js), con una ruta y un guion propios. Se corta solo si se elige otra cosa. */
import { BAKED_CONFIG, IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { hayNovedad } from '../../../comun/base/novedades.js';
import { copiarCamara, encuadrar, setCameraFixed, volverCamara } from '../../../comun/camara/camara.js';
import { state } from '../../../comun/estado/estado.js';
import { boton, crear } from '../../../comun/estudio/controles.js';
import { empaquetar } from '../../../comun/estudio/formato.js';
import { crearEstudio } from '../../../comun/estudio/panel.js';
import { lugarDePractica, rutaDePractica } from '../../../comun/parque/aire.js';
import { camera } from '../../../comun/parque/escena.js';
import { arrowGroup } from '../../../comun/parque/flechas.js';
import { mapaDe } from '../../../comun/parque/mapa.js';
import { infoDe } from '../../../comun/parque/medidas.js';
import { claveDeLugar, lugaresDelParque, parque } from '../../../comun/parque/parques.js';
import { CAE, CAMPO_ALTURA, ESQUEMA_AEREOS, FABRICA, GRUPOS, normalizarAereos, paraElMotor, SALE, ZONAS } from '../aereos/campos.js';
import { aereos } from '../aereos/coleccion.js';
import { alturaQuePide } from '../motor/acrobacia.js';
import { updateSceneForProgress } from '../motor/mover.js';
import { empezarPaseo, paseo, terminarPaseo } from '../motor/recorrido.js';
import { guionDePractica } from '../motor/recorrido-guion.js';
import { updatePlayUI } from './calibrador.js';
import { elHudDiff, elHudSubtitle, elScrubber, ponerNombre } from './elementos.js';
import { pararFreeRide } from './free-ride.js';
import { alCambiarHoja } from './paneles.js';
import { cortarRecorrido } from './seguir.js';
import { syncUI } from './sincronizar.js';

export const practica = { activa: false }; // lo mira el bucle
const NEUTRO = { id: null, nombre: 'Salto de práctica', ficha: FABRICA, toques: {} }; // lo que se ve mientras no hay uno abierto
const OTRO_TRUCO = '#btn-step-prev, #btn-step-next, #lista-trucos button, #combos-listos button, #btn-free-ride, #btn-descanso';
// Desde dónde se mira: ángulo desde el frente de la rampa y distancia
const VISTAS = { lado: [1.05, 5.4], piso: [0.12, 6], otro: [-1.05, 5.4], cerca: [0.85, 3.6] };
let truco = NEUTRO, aereo = paraElMotor(NEUTRO), vista = 'lado', camaraAntes = null, lugarElegido = null, aviso = null, empezar = null, estudio = null;

/* --- El salto en pantalla --- */
function armar(t = 0) {
  const lugares = lugaresDelParque(), spot = state.obstacle, mapa = mapaDe(parque.id, lugares), lugar = lugarElegido ||= lugarDePractica(mapa);
  if (!lugar) return false;
  const { centerX } = infoDe(spot), ruta = rutaDePractica(lugar.q, { ...lugar, vuela: aereo.altura / 100 }), punta = { frente: 1, hombro: 0, lado: 0, rumbo: 0, baja: 0.2, centro: 0 };
  const datos = { ruta, guion: guionDePractica(ruta, aereo.giro), mapa, lugar: { y: 0, ...(lugares ? lugares[claveDeLugar(spot)] : { x: centerX, z: 0, mira: 0 }), centro: centerX }, sale: punta, llega: punta, acrobacia: aereo, t: Math.min(t, ruta.dura - 0.01) };
  if (state.recorrido) Object.assign(paseo, datos); else empezarPaseo({ ...datos, gira: 0, flechas: arrowGroup.position.clone(), alCortar: soltar });
  const { style } = document.body, parte = v => `${(v / ruta.dura * 100).toFixed(1)}%`;
  style.setProperty('--sale', parte(ruta.aire.canto));
  style.setProperty('--cae', parte(ruta.aire.cae));
  return true;
}
/* El Estudio cuenta el tiempo de 0 a 1 con el vuelo siempre en la misma parte (SALE y CAE); la ruta, en segundos */
const claves = () => { const { aire, dura } = paseo.ruta; return [[0, 0], [SALE, aire.canto], [CAE, aire.cae], [1, dura]]; };
function pasar(v, de, a) {
  const c = claves(), i = Math.max(1, c.findIndex(f => v <= f[de])), x = c[i - 1], y = c[i];
  return x[a] + (y[a] - x[a]) * (v - x[de]) / (y[de] - x[de]);
}
const leer = () => (practica.activa ? pasar(paseo.t, 1, 0) : 0);
function ir(p) { if (practica.activa) { paseo.t = Math.min(pasar(p, 0, 1), paseo.ruta.dura - 0.001); dibujar(); } }
function marcar() { elScrubber.value = Math.round(paseo.t / paseo.ruta.dura * 1000); }
function dibujar() { marcar(); updateSceneForProgress(state.progress); }
function mostrar() {
  document.body.classList.toggle('practicando', practica.activa);
  empezar.classList.toggle('hidden', practica.activa);
}
function nombrar() {
  ponerNombre(truco.nombre);
  elHudDiff.classList.add('hidden');
  elHudSubtitle.classList.add('hidden');
}
function mirarDesde(cual) {
  vista = cual;
  const [lado, lejos] = VISTAS[cual];
  encuadrar({ theta: lugarElegido.q.mira - paseo.lugar.mira + lado, phi: 1.34, radius: lejos * (camera.aspect < 0.9 ? 1.22 : 1), yOffset: 0.1 });
}
function iniciar() {
  if (practica.activa) return;
  pararFreeRide();
  cortarRecorrido();
  lugarElegido = null;
  camaraAntes = copiarCamara();
  state.studyPose = false;
  if (!armar()) { camaraAntes = null; return; }
  practica.activa = true;
  state.playing = true;
  if (state.camFixed) setCameraFixed(false);
  state.camPreset = 'libre';
  updatePlayUI();
  dibujar();
  mirarDesde(vista);
  nombrar();
  mostrar();
}
// Se terminó, o se eligió otra cosa: todo vuelve a como estaba
function soltar() {
  if (!practica.activa) return;
  practica.activa = false;
  volverCamara(camaraAntes);
  camaraAntes = null;
  mostrar();
  setTimeout(() => { if (!practica.activa && !state.descanso) syncUI(); }, 0); // la ficha vuelve a decir el truco
}
const terminar = () => { if (practica.activa) terminarPaseo(true); };
/* Para Rodaje y los guiones (ver ../rodaje.js): muestra uno de los creados, sin abrir Estudio */
export const aereosCreados = () => aereos.todos();
export const verAereo = {
  alPasar: null, vistas: [['lado', 'De lado'], ['otro', 'Del otro lado'], ['piso', 'De atrás'], ['cerca', 'De cerca']],
  poner(cual, desde) {
    truco = cual;
    aereo = paraElMotor(cual);
    if (!practica.activa) iniciar(); else { armar(); nombrar(); dibujar(); }
    if (!practica.activa) throw new Error('En este parque no hay dónde hacer aéreos');
    mirarDesde(desde);
    this.desdeElComienzo();
  },
  desdeElComienzo() { paseo.t = 0; dibujar(); },
  segundos: () => (practica.activa ? Math.round(paseo.ruta.dura * 10) / 10 : 0),
  dejar() { this.alPasar = null; if (practica.activa) { terminar(); soltar(); } }
};
export function pasoPractica(dt) {
  if (!state.recorrido) { soltar(); return; }
  paseo.t = (paseo.t + dt * state.speed) % paseo.ruta.dura;
  if (verAereo.alPasar) verAereo.alPasar(paseo.t / paseo.ruta.dura);
  marcar();
}
function avisar() {
  const pide = alturaQuePide(aereo), falta = pide > aereo.altura;
  aviso.classList.toggle('hidden', !falta);
  if (falta) aviso.textContent = pide > CAMPO_ALTURA.max ? 'Es demasiado para un salto: baja el giro o los mortales.' : `Muy apurado: para que se vea real, sube la altura a ${pide} cm.`;
}
function poner(cual, desdeElComienzo) {
  truco = cual;
  aereo = paraElMotor(cual);
  avisar();
  if (!practica.activa) { if (aqui()) iniciar(); return; }
  const p = leer();
  armar();
  paseo.t = desdeElComienzo ? 0 : pasar(p, 0, 1);
  nombrar();
  dibujar();
}

/* --- El editor --- */
const taller = {
  nombre: 'aéreo', nombres: { patin: 'patín', skate: 'skate', quads: 'quads', slide: 'slide' }, esquema: ESQUEMA_AEREOS, grupos: GRUPOS, zonas: ZONAS, clases: [['quarter', 'En el quarter']],
  bases: () => [{ nombre: 'Desde cero', detalle: 'Un salto simple con un 180. Lo demás lo pones tú', llamado: 'Mi aéreo', crear: () => ({ ficha: { ...FABRICA }, toques: {}, tipo: 'giros', nivel: 'intermedio' }) }],
  alElegir: () => null,
  mostrar: poner,
  refrescar: cual => poner(cual, false),
  soltar: () => poner(NEUTRO, true),
  vistas: () => [{ nombre: 'Cámara', opciones: [['lado', 'De lado'], ['otro', 'Del otro'], ['piso', 'De atrás'], ['cerca', 'De cerca']], valor: vista, poner: cual => { if (practica.activa) mirarDesde(cual); } }],
  reloj: {
    leer, ir, enMarcha: () => state.playing,
    marcha(si) { if (!practica.activa) return; state.playing = si; updatePlayUI(); },
    velocidad(v) { const barra = document.getElementById('sl-velocidad'); if (Number(barra.value) !== v) { barra.value = v; barra.dispatchEvent(new Event('input', { bubbles: true })); } },
    alternar: () => document.getElementById('btn-play-pause').click()
  }
};
const aqui = () => state.sheet === 'estudio' && state.studioTab === 'aereos';
const sumar = lista => { if (lista.length) estudio.sumar(empaquetar(ESQUEMA_AEREOS.deporte, lista)); };
export function conectarAereos() {
  if (IS_READ_ONLY || !hayNovedad('aereos')) return;
  const hoja = document.getElementById('studio-tab-aereos'), caja = crear('div');
  document.querySelector('[data-studio-tab="aereos"]').classList.remove('hidden');
  aviso = crear('p', 'aviso-altura hidden');
  aviso.setAttribute('role', 'status');
  empezar = boton('boton-spray est-ancho', 'Ver el salto en el quarter', iniciar);
  hoja.append(empezar, aviso, caja);
  // Un navegador que todavía no tiene aéreos parte con los publicados, igual que con los trucos
  const nuevo = estudioVacio();
  estudio = crearEstudio(taller, caja);
  if (nuevo && BAKED_CONFIG) sumar(normalizarAereos(BAKED_CONFIG.aereos));
  aereos.todos = estudio.trucos;
  aereos.sumar = lista => sumar(normalizarAereos(lista));
  avisar();
  // Se ve con la pestaña abierta o con la hoja cerrada; cualquier otra hoja de trucos lo termina
  let antes = false;
  alCambiarHoja.push(() => {
    const ahora = aqui();
    if (ahora && !antes) { iniciar(); estudio.abrir(); }
    if (!ahora && antes) estudio.cerrar();
    if (!ahora && practica.activa && ![null, 'camara', 'ajustes'].includes(state.sheet)) terminar();
    antes = ahora;
  });
  document.addEventListener('click', e => { if (practica.activa && e.target.closest && e.target.closest(OTRO_TRUCO)) terminar(); }, true);
  // La línea de tiempo recorre el salto, no el truco
  document.addEventListener('input', e => {
    if (!practica.activa || e.target !== elScrubber) return;
    e.stopPropagation();
    state.playing = false;
    paseo.t = Number(elScrubber.value) / 1000 * (paseo.ruta.dura - 0.001);
    updatePlayUI();
    dibujar();
  }, true);
}
function estudioVacio() {
  try { return window.localStorage.getItem(`grindlab_estudio_${ESQUEMA_AEREOS.deporte}_v1`) === null; } catch (_) { return false; }
}
