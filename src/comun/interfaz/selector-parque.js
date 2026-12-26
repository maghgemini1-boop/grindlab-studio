// Cambiar de skatepark: botones junto a los spots, con un fundido y el nombre del lugar al llegar
import { deporte } from '../base/deporte.js';
import { applyCameraPreset } from '../camara/camara.js';
import { state } from '../estado/estado.js';
import { cambiarParque, parque, PARQUES } from '../parque/parques.js';
import { aplicarClima } from './menu-parque.js';

const CLAVE = 'grindlab_skatepark', FUNDIDO = 260, CARTEL = 2600;
let reloj = null, ocupado = false;

function marcar() {
  document.querySelectorAll('.parque-btn').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.parque === parque.id)));
  document.body.dataset.parque = parque.id;
}
function poner(id) {
  cambiarParque(id);
  aplicarClima(); // cada parque recuerda si llueve
  marcar();
}
// Al llegar a otro parque con la cámara de siempre, se abre la vista para que se vea el lugar; al volver al primero, vuelve la normal.
// Si elegiste otra cámara, o estás en un modo con la suya, se respeta.
let abierta = false;
function mirarLejos() {
  if (state.camFixed || state.freeRide || state.descanso) return;
  if (parque.id !== 'neon' && state.camPreset === '34') { applyCameraPreset('ciudad'); abierta = true; }
  else if (parque.id === 'neon' && abierta && state.camPreset === 'ciudad') { applyCameraPreset('34'); abierta = false; }
}
export function elegirParque(id) {
  if (ocupado || id === parque.id || !PARQUES[id]) return;
  const telon = document.getElementById('telon'), cartel = document.getElementById('cartel-parque');
  ocupado = true;
  clearTimeout(reloj);
  cartel.classList.remove('visible');
  telon.classList.add('visible');
  setTimeout(() => {
    try {
      poner(id);
      deporte.dibujar(state.progress);
      mirarLejos();
      try { window.localStorage.setItem(CLAVE, id); } catch (_) {}
    } finally {
      ocupado = false;
      document.getElementById('cartel-nombre').textContent = PARQUES[parque.id].nombre;
      document.getElementById('cartel-lema').textContent = PARQUES[parque.id].lema;
      // Dos cuadros de margen: el primero prepara el parque nuevo en la tarjeta gráfica
      requestAnimationFrame(() => requestAnimationFrame(() => {
        telon.classList.remove('visible');
        cartel.classList.add('visible');
        reloj = setTimeout(() => cartel.classList.remove('visible'), CARTEL);
      }));
    }
  }, FUNDIDO);
}

export function siguienteParque() {
  const ids = Object.keys(PARQUES);
  elegirParque(ids[(ids.indexOf(parque.id) + 1) % ids.length]);
}
export function conectarSelectorParque() {
  document.querySelectorAll('.parque-btn').forEach(b => b.addEventListener('click', () => { elegirParque(b.dataset.parque); b.blur(); }));
  let guardado = '';
  try { guardado = window.localStorage.getItem(CLAVE) || ''; } catch (_) {}
  if (PARQUES[guardado]) poner(guardado); // vuelve al último que visitaste
  marcar();
}
