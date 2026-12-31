// Se movió a comun: lo usan todos los deportes. Aquí va lo propio del patín: los grupos Quarters y Bowl (interruptor rampas)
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
  const boton = (id, textContent) => { const b = crear('button', { type: 'button', className: 'mod-btn', textContent }); b.dataset.mod = 'obstacle'; b.dataset.val = id; return b; };
  const grupo = (nombre, className, botones) => { const g = crear('div', { className }); g.setAttribute('role', 'group'); g.setAttribute('aria-label', nombre); g.append(...botones); return [crear('h3', { className: 'de-rampas', textContent: nombre }), g]; };
  const enParque = [], enEstudio = [];
  for (const nombre of new Set(Object.values(RAMPAS_META).map(r => r.grupo))) {
    const suyas = Object.entries(RAMPAS_META).filter(([, r]) => r.grupo === nombre);
    enParque.push(...grupo(nombre, 'rampa-opciones de-rampas', suyas.map(([id]) => boton(id, ''))));
    enEstudio.push(...grupo(nombre, 'segmentos de-dos de-rampas', suyas.map(([id, r]) => boton(id, r.boton))));
  }
  document.getElementById('spot-opciones').after(...enParque);
  document.querySelectorAll('.rampa-opciones button').forEach(dibujarSpot);
  document.getElementById('studio-obstacle').append(...enEstudio);
  document.addEventListener('otro-parque', () => syncUI()); // si estaba en una rampa, en otro parque sigue en el cajón
}
