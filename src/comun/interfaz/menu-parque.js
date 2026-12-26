// Lluvia y luces, en la hoja Parque. Lo elegido queda guardado en el navegador.
import { applyQuality } from '../base/calidad.js';
import { ponerLluvia } from '../efectos/clima.js';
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
  const lluvia = document.getElementById('btn-lluvia'), opciones = document.getElementById('opciones-luces');
  aplicar = () => {
    if (ambiente.id !== parque.luces) { ponerAmbiente(parque.luces); applyQuality(); }
    ponerLluvia(parque[cual()]);
    mojarParque(parque[cual()]);
    lluvia.setAttribute('aria-checked', String(parque[cual()]));
    opciones.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.luces === parque.luces)));
  };
  Object.entries(AMBIENTES).forEach(([id, a]) => {
    const b = document.createElement('button'), muestra = document.createElement('i'), nombre = document.createElement('span');
    b.type = 'button';
    b.className = 'opcion-luz';
    b.dataset.luces = id;
    muestra.style.background = a.muestra;
    nombre.textContent = a.nombre;
    b.append(muestra, nombre);
    b.addEventListener('click', () => { parque.luces = id; aplicar(); guardar(); });
    opciones.appendChild(b);
  });
  lluvia.addEventListener('click', () => { parque[cual()] = !parque[cual()]; aplicar(); guardar(); });
  leer();
  aplicar();
}
