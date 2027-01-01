// Cambiar de skatepark desde la hoja Parque, con un fundido y el nombre del lugar al llegar
import { deporte } from '../base/deporte.js';
import { applyCameraPreset } from '../camara/camara.js';
import { state } from '../estado/estado.js';
import { prepararEscena } from '../parque/escena.js';
import { cambiarParque, parque, PARQUES } from '../parque/parques.js';
import { aplicarClima } from './menu-parque.js';

// Dibujo de cada lugar para su tarjeta (cielo, ciudad y piso, en plano)
export const DIBUJO_DEL_PARQUE = {
  neon: '<path fill="#1b1140" d="M0 0h120v70H0z"/><path fill="#3a1f78" d="M0 34h14V14h16v20h8V22h14v12h10V8h18v26h8V18h14v16h18v36H0z"/><path fill="#00e5ff" d="M20 20h3v3h-3zM68 14h3v3h-3zM75 22h3v3h-3zM94 24h3v3h-3zM43 28h3v3h-3z"/><path fill="#ff4fb0" d="M26 26h3v3h-3zM68 24h3v3h-3zM100 30h3v3h-3z"/><path fill="#0b0813" d="M0 52h120v18H0z"/><path fill="none" stroke="#ff4fb0" stroke-width="2.5" d="M0 60h44"/><path fill="none" stroke="#00e5ff" stroke-width="2.5" d="M70 62h50"/><path fill="#8d86a3" stroke="#0b0813" stroke-width="2.5" d="M34 44h52v12H34z"/><path stroke="#f4f0e4" stroke-width="2.5" d="M34 45h52"/>',
  azotea: '<path fill="#ff9d4d" d="M0 0h120v70H0z"/><circle cx="84" cy="30" r="14" fill="#fff0c9"/><path fill="#f7c9a0" d="M0 26c12-8 24-2 28 4 10-4 18 2 20 6H0zM72 44c8-7 20-4 24 0 10-3 18 0 24 4v8H72z"/><path fill="#c2416a" d="M0 44h10V34h12v10h10v-6h8v32H0zM96 48h8V38h16v32H96z"/><path fill="#fff8ec" stroke="#0b0813" stroke-width="2.5" d="M-3 54h126v20H-3z"/><path fill="none" stroke="#0b0813" stroke-width="3.5" d="M30 40h54M38 40v14M76 40v14"/><path stroke="#0b0813" stroke-width="2" d="M102 36V12M96 18h12M98 24h8"/>',
  subterraneo: '<path fill="#101a14" d="M0 0h120v70H0z"/><path fill="#1f3a28" d="M0 0h120v12C92 16 88 34 88 52H32C32 34 28 16 0 12z"/><path fill="#2f5a3c" d="M42 52c0-20 8-28 18-28s18 8 18 28z"/><path fill="#7dff5e" d="M46 12h28v5H46zM12 26h4v14h-4zM104 26h4v14h-4z"/><path fill="none" stroke="#ff9a3c" stroke-width="2.5" d="M0 20c20 2 26 12 26 32M120 20c-20 2-26 12-26 32"/><path fill="#0b0813" d="M0 52h120v18H0z"/><path fill="none" stroke="#7dff5e" stroke-width="2" d="M60 52 34 70M60 52l26 18"/><path fill="#8d86a3" stroke="#0b0813" stroke-width="2.5" d="M44 46h32v10H44z"/>',
  neonNuevo: '<path fill="#0f0a22" d="M0 0h120v70H0z"/><path fill="#2a1b57" d="M16 0h18v44H16zM50 0h16v44H50zM84 0h18v44H84z"/><path fill="#ffb347" d="M21 21h4v4h-4zM27 28h4v4h-4zM55 24h4v4h-4zM89 26h4v4h-4zM95 18h4v4h-4z"/><path fill="#0f0a22" stroke="#8a4dff" stroke-width="2" d="M-3 17l126-5v5L-3 22z"/><path fill="#7a6bc0" stroke="#0b0813" stroke-width="2.5" d="M-3 28h16c1 13 8 19 20 19h54c12 0 19-6 20-19h16v45H-3z"/><path stroke="#ff2fa8" stroke-width="3.5" d="M0 28h14M106 28h14"/><ellipse cx="60" cy="53" rx="25" ry="4.5" fill="#0b4a66" stroke="#19e3ff" stroke-width="2.5"/>'
};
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
  document.dispatchEvent(new CustomEvent('otro-parque'));
}
// Al llegar a otro parque con la cámara de siempre, se abre la vista para que se vea el lugar; al volver al primero, vuelve la normal.
// Si elegiste otra cámara, o estás en un modo con la suya, se respeta.
let abierta = false;
function mirarLejos() {
  if (state.camFixed || state.freeRide || state.descanso) return;
  if (parque.id !== 'neon' && state.camPreset === '34') { applyCameraPreset('ciudad'); abierta = true; }
  else if (parque.id === 'neon' && abierta && state.camPreset === 'ciudad') { applyCameraPreset('34'); abierta = false; }
}
// Devuelve true si va para allá; false si ya está ahí, o si se estaba cambiando a otro
export function elegirParque(id) {
  if (ocupado || id === parque.id || !PARQUES[id]) return false;
  const telon = document.getElementById('telon'), cartel = document.getElementById('cartel-parque');
  ocupado = true;
  clearTimeout(reloj);
  const nombrar = p => {
    document.getElementById('cartel-nombre').textContent = PARQUES[p].nombre;
    document.getElementById('cartel-lema').textContent = PARQUES[p].lema;
  };
  nombrar(id); // el nombre acompaña la espera
  telon.classList.add('visible');
  cartel.classList.add('visible');
  setTimeout(() => {
    try {
      poner(id);
      deporte.dibujar(state.progress);
      mirarLejos();
      try { window.localStorage.setItem(CLAVE, id); } catch (_) {}
    } finally {
      nombrar(parque.id); // si algo falló, el del parque donde sigues
      // Dos cuadros de margen: el primero prepara el parque nuevo en la tarjeta gráfica
      prepararEscena().then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
        ocupado = false;
        telon.classList.remove('visible');
        reloj = setTimeout(() => cartel.classList.remove('visible'), CARTEL);
      })));
    }
  }, FUNDIDO);
  return true;
}

export function siguienteParque() {
  const ids = Object.keys(PARQUES);
  elegirParque(ids[(ids.indexOf(parque.id) + 1) % ids.length]);
}
export function conectarSelectorParque() {
  // Un lugar en prueba no está en index.html: su botón se agrega aquí
  const opciones = document.getElementById('parque-opciones');
  Object.keys(PARQUES).filter(id => !opciones.querySelector(`[data-parque="${id}"]`)).forEach(id => { const b = document.createElement('button'); Object.assign(b, { type: 'button', className: 'parque-btn' }); b.dataset.parque = id; opciones.append(b); });
  document.querySelectorAll('.parque-btn').forEach(b => {
    const nombre = document.createElement('span');
    nombre.textContent = PARQUES[b.dataset.parque].nombre;
    b.innerHTML = `<svg viewBox="0 0 120 70" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${DIBUJO_DEL_PARQUE[b.dataset.parque] || DIBUJO_DEL_PARQUE.neon}</svg>`;
    b.append(nombre);
    b.addEventListener('click', () => elegirParque(b.dataset.parque));
  });
  let guardado = '';
  try { guardado = window.localStorage.getItem(CLAVE) || ''; } catch (_) {}
  if (PARQUES[guardado]) poner(guardado); // vuelve al último que visitaste
  marcar();
}
