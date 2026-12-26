// Menú de lluvia, luces y vista, junto al botón del ojo. Lo elegido queda guardado en el navegador.
import { applyQuality } from '../base/calidad.js';
import { applyCameraPreset } from '../camara/camara.js';
import { ponerLluvia } from '../efectos/clima.js';
import { state } from '../estado/estado.js';
import { ambiente, AMBIENTES, ponerAmbiente } from '../parque/ambientes.js';
import { mojarParque, parque as donde } from '../parque/parques.js';

const CLAVE = 'grindlab_parque';
const parque = { lluvia: true, lluviaArriba: false, lluviaAbajo: false, luces: 'neon' };
const cual = () => ({ azotea: 'lluviaArriba', subterraneo: 'lluviaAbajo' }[donde.id] || 'lluvia'); // solo el primero parte con lluvia
let aplicar = () => {};
export const aplicarClima = () => aplicar();

function guardar() {
  try { window.localStorage.setItem(CLAVE, JSON.stringify(parque)); } catch (_) {}
}
function leer() {
  try {
    const d = JSON.parse(window.localStorage.getItem(CLAVE) || '{}');
    ['lluvia', 'lluviaArriba', 'lluviaAbajo'].forEach(k => { if (typeof d[k] === 'boolean') parque[k] = d[k]; });
    if (Object.hasOwn(AMBIENTES, d.luces)) parque.luces = d.luces;
  } catch (_) {}
}

export function conectarMenuParque() {
  const menu = document.getElementById('menu-parque'), boton = document.getElementById('btn-parque');
  const lluvia = document.getElementById('btn-lluvia'), opciones = document.getElementById('opciones-luces');
  const vista = document.getElementById('btn-vista-ciudad');

  const mostrar = () => {
    lluvia.setAttribute('aria-checked', String(parque[cual()]));
    vista.setAttribute('aria-checked', String(state.camPreset === 'ciudad'));
    opciones.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.luces === parque.luces)));
  };
  aplicar = () => {
    if (ambiente.id !== parque.luces) { ponerAmbiente(parque.luces); applyQuality(); }
    ponerLluvia(parque[cual()]);
    mojarParque(parque[cual()]);
    mostrar();
  };
  const abrir = si => {
    if (si) { // justo debajo de la ficha
      const ficha = document.querySelector('#trick-info-hud > div').getBoundingClientRect(), b = boton.getBoundingClientRect();
      mostrar();
      menu.classList.remove('hidden');
      const alto = menu.offsetHeight, ancho = menu.offsetWidth;
      const cabe = b.bottom + 8 + alto <= window.innerHeight - 8;
      menu.style.top = `${cabe ? b.bottom + 8 : 8}px`;
      menu.style.left = `${cabe ? Math.max(12, Math.min(b.left - 12, window.innerWidth - ancho - 12)) : Math.min(ficha.right + 8, window.innerWidth - ancho - 8)}px`;
    } else menu.classList.add('hidden');
    boton.setAttribute('aria-expanded', String(si));
  };
  const abierto = () => !menu.classList.contains('hidden');

  Object.entries(AMBIENTES).forEach(([id, a]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'opcion-luz';
    b.dataset.luces = id;
    b.style.background = a.muestra;
    b.textContent = a.nombre;
    b.addEventListener('click', () => { parque.luces = id; aplicar(); guardar(); });
    opciones.appendChild(b);
  });
  lluvia.addEventListener('click', () => { parque[cual()] = !parque[cual()]; aplicar(); guardar(); });
  // La vista no se guarda: la página siempre abre con la cámara normal. Se cierra el menú para poder verla.
  vista.addEventListener('click', () => { applyCameraPreset(state.camPreset === 'ciudad' ? '34' : 'ciudad'); abrir(false); });
  boton.addEventListener('click', () => abrir(!abierto()));
  document.addEventListener('pointerdown', e => { if (abierto() && !menu.contains(e.target) && !boton.contains(e.target)) abrir(false); });
  // Escape cierra primero este menú; cualquier otra tecla sigue su curso
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && abierto()) { abrir(false); boton.focus(); e.stopImmediatePropagation(); } else if (e.key.toLowerCase() === 'h') abrir(false);
  }, true);
  window.addEventListener('resize', () => abrir(false));

  leer();
  aplicar();
}
