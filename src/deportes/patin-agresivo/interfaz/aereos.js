/* Estudio > Aéreos (interruptor aereos): un quarter para practicar saltos. El patinador toma vuelo, sale por el canto, gira o da un mortal,
   cae en la misma rampa y vuelve a partir. Por ahora lo que se mueve aquí no se guarda ni toca los trucos.
   Usa el recorrido entre trucos (motor/recorrido.js), con una ruta y un guion propios. Se corta solo si se elige otra cosa. */
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { hayNovedad } from '../../../comun/base/novedades.js';
import { copiarCamara, encuadrar, setCameraFixed, volverCamara } from '../../../comun/camara/camara.js';
import { state } from '../../../comun/estado/estado.js';
import { boton, control, crear } from '../../../comun/estudio/controles.js';
import { lugarDePractica, rutaDePractica } from '../../../comun/parque/aire.js';
import { camera } from '../../../comun/parque/escena.js';
import { arrowGroup } from '../../../comun/parque/flechas.js';
import { mapaDe } from '../../../comun/parque/mapa.js';
import { OBSTACLE_META } from '../../../comun/parque/medidas.js';
import { lugaresDelParque, parque } from '../../../comun/parque/parques.js';
import { alturaQuePide, segundosEnElAire } from '../motor/acrobacia.js';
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
const aereo = { altura: 100, giro: 180, mortal: 0, hacia: 'atras', recoge: 6 }; // un salto neutro: los trucos los crea su autor
const CAMPOS = [
  { clave: 'altura', nombre: 'Altura sobre el canto', min: 40, max: 220, paso: 10, unidad: 'cm' },
  { clave: 'giro', nombre: 'Giro', min: -900, max: 900, paso: 180, unidad: '°', puntas: ['a la derecha', 'a la izquierda'], ayuda: 'Con 180, 540 o 900 cae de frente. Con 0, 360 o 720 cae en fakie.' },
  { clave: 'mortal', nombre: 'Mortales', min: 0, max: 3, paso: 1, unidad: '' },
  { tipo: 'opciones', clave: 'hacia', nombre: 'El mortal va hacia', opciones: [['adelante', 'Adelante'], ['atras', 'Atrás'], ['izquierda', 'La izquierda'], ['derecha', 'La derecha'], ['adelanteIzq', 'Adelante, en diagonal a la izquierda'], ['adelanteDer', 'Adelante, en diagonal a la derecha'], ['atrasIzq', 'Atrás, en diagonal a la izquierda'], ['atrasDer', 'Atrás, en diagonal a la derecha']] },
  { clave: 'recoge', nombre: 'Recoge las piernas', min: 0, max: 26, paso: 1, unidad: 'cm' }
];
const OTRO_TRUCO = '#btn-step-prev, #btn-step-next, #lista-trucos button, #combos-listos button, #btn-free-ride, #btn-descanso';
let camaraAntes = null, lugarElegido = null, aviso = null, empezar = null;

function armar(t = 0) {
  const lugares = lugaresDelParque(), spot = state.obstacle, mapa = mapaDe(parque.id, lugares), lugar = lugarElegido ||= lugarDePractica(mapa);
  if (!lugar) return false;
  const { centerX } = OBSTACLE_META[spot], ruta = rutaDePractica(lugar.q, { ...lugar, vuela: aereo.altura / 100 }), punta = { frente: 1, hombro: 0, lado: 0, rumbo: 0, baja: 0.2, centro: 0 };
  const datos = { ruta, guion: guionDePractica(ruta, aereo.giro), mapa, lugar: { y: 0, ...(lugares ? lugares[spot] : { x: centerX, z: 0, mira: 0 }), centro: centerX }, sale: punta, llega: punta, acrobacia: aereo, t: Math.min(t, ruta.dura - 0.01) };
  if (state.recorrido) Object.assign(paseo, datos); else empezarPaseo({ ...datos, gira: 0, flechas: arrowGroup.position.clone(), alCortar: soltar });
  const { style } = document.body, parte = v => `${(v / ruta.dura * 100).toFixed(1)}%`;
  style.setProperty('--sale', parte(ruta.aire.canto));
  style.setProperty('--cae', parte(ruta.aire.cae));
  return true;
}
function dibujar() {
  elScrubber.value = Math.round(paseo.t / paseo.ruta.dura * 1000);
  updateSceneForProgress(state.progress);
}
function mostrar() {
  document.body.classList.toggle('practicando', practica.activa);
  empezar.caja.classList.toggle('hidden', practica.activa);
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
  // De lado y algo atrás: se ven la rampa, la altura y toda la vuelta
  encuadrar({ theta: lugarElegido.q.mira - paseo.lugar.mira + 1.05, phi: 1.34, radius: camera.aspect < 0.9 ? 6.6 : 5.4, yOffset: 0.1 });
  ponerNombre('Salto de práctica');
  elHudDiff.classList.add('hidden');
  elHudSubtitle.classList.add('hidden');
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
export function pasoPractica(dt) {
  if (!state.recorrido) { soltar(); return; }
  paseo.t = (paseo.t + dt * state.speed) % paseo.ruta.dura;
  elScrubber.value = Math.round(paseo.t / paseo.ruta.dura * 1000);
}
function avisar() {
  const pide = alturaQuePide(aereo), falta = pide > aereo.altura, dura = segundosEnElAire(aereo.altura).toFixed(1).replace('.', ',');
  aviso.classList.toggle('falta', falta);
  aviso.textContent = !falta ? `Alcanza: ${dura} segundos en el aire.` : pide > CAMPOS[0].max ? 'Es demasiado para un salto: baja el giro o los mortales.' : `Muy apurado: para que se vea real, sube la altura a ${pide} cm.`;
}
function mover(clave, v) {
  aereo[clave] = v;
  avisar();
  if (!practica.activa) return;
  const parte = paseo.t / paseo.ruta.dura;
  armar();
  paseo.t = parte * paseo.ruta.dura;
  dibujar();
}
export function conectarAereos() {
  if (IS_READ_ONLY || !hayNovedad('aereos')) return;
  const caja = document.getElementById('studio-tab-aereos'), pestana = document.querySelector('[data-studio-tab="aereos"]');
  pestana.classList.remove('hidden');
  aviso = crear('p', 'aviso-altura');
  aviso.setAttribute('role', 'status');
  empezar = { caja: crear('div', 'est-acciones') };
  empezar.caja.append(boton('boton-spray est-ancho', 'Practicar en el quarter', iniciar));
  const controles = CAMPOS.map(c => control(c, () => aereo[c.clave], v => { if (aereo[c.clave] === v) return; mover(c.clave, v); controles.forEach(x => x.poner()); }));
  caja.append(crear('p', 'ayuda', 'Prueba saltos en el quarter. Por ahora no se guardan.'), empezar.caja, ...controles.map(c => c.caja), aviso);
  avisar();
  // Se practica con la pestaña abierta o con la hoja cerrada; cualquier otra hoja de trucos lo termina
  const aqui = () => state.sheet === 'estudio' && state.studioTab === 'aereos';
  let antes = false;
  alCambiarHoja.push(() => {
    const ahora = aqui();
    if (ahora && !antes) iniciar(); else if (!ahora && practica.activa && ![null, 'camara', 'ajustes'].includes(state.sheet)) terminar();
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
