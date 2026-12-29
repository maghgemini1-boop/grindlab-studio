// Se movió a comun: lo usan todos los deportes. Aquí va lo propio del patín: el grupo Rampas (interruptor rampas)
import { hayNovedad } from '../../../comun/base/novedades.js';
import { dibujarSpot } from '../../../comun/interfaz/obstaculos.js';
import { RAMPAS_META } from '../../../comun/parque/medidas.js';
import { syncUI } from './sincronizar.js';

export * from '../../../comun/interfaz/obstaculos.js';
/* Los botones de las rampas, en Parque y en Estudio (o Variar). Se agregan antes de conectar los demás botones. Se ven solo en el parque que las tiene:
   lo decide estilos/hoja.css con la clase de-rampas */
export function agregarRampas() {
  if (!hayNovedad('rampas')) return;
  const crear = (tipo, props) => Object.assign(document.createElement(tipo), props);
  const botones = conNombre => Object.entries(RAMPAS_META).map(([id, { label }]) => { const b = crear('button', { type: 'button', className: 'mod-btn', textContent: conNombre ? label : '' }); b.dataset.mod = 'obstacle'; b.dataset.val = id; return b; });
  const parque = crear('div', { id: 'rampa-opciones', className: 'de-rampas' });
  parque.setAttribute('role', 'group'); parque.setAttribute('aria-label', 'Rampas');
  parque.append(...botones(false));
  [...parque.children].forEach(dibujarSpot);
  document.getElementById('spot-opciones').after(crear('h3', { className: 'de-rampas', textContent: 'Rampas' }), parque);
  const estudio = crear('div', { className: 'segmentos de-dos de-rampas' });
  estudio.setAttribute('role', 'group'); estudio.setAttribute('aria-label', 'Rampas');
  estudio.append(...botones(true));
  document.getElementById('studio-obstacle').append(crear('h3', { className: 'de-rampas', textContent: 'Rampas' }), estudio);
  document.addEventListener('otro-parque', () => syncUI()); // si estaba en una rampa, en otro parque sigue en el cajón
}
