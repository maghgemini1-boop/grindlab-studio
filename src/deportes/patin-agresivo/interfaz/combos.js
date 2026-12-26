// Combos listos: varios trucos en una sola grindeada, para verlos de un toque o partir de ahí
import { state } from '../../../comun/estado/estado.js';
import { crearBoton } from '../../../comun/interfaz/iconos.js';
import { comboDeAntes, comboPropio, mirarCombo, saveSwitchUpConfig } from '../estado/estado-patin.js';
import { normalizeSwitchUpConfig } from '../estado/guardado.js';
import { getAllTricksList, getTrickById } from '../estado/lista-trucos.js';
import { normalizeSwitchUpSpins } from '../motor/switchup-giros.js';
import { getDefaultSwitchUpCuts } from '../motor/switchup.js';
import { updateSceneForProgress } from '../motor/mover.js';
import { updatePlayUI } from './calibrador.js';
import { setSheet } from './paneles.js';
import { createBackup } from './respaldos.js';
import { syncUI } from './sincronizar.js';
import { fichaSU } from './switchup-ficha.js';

/* Trucos por nombre: si en Estudio renombran o borran uno, su combo no se ofrece.
   giros: grados entre un truco y el que sigue; sale: giro al bajarse. */
export const COMBOS = [
  { nombre: 'El primero', trucos: ['Makio', 'Mizou'] },
  { nombre: 'Va y viene', trucos: ['Soul', 'Mizou', 'Makio'] },
  { nombre: 'Media vuelta', trucos: ['Soul', 'Backside'], giros: [180], sale: 180 },
  { nombre: 'De lado a lado', trucos: ['Frontside', 'FS Royale', 'FS Farv'] },
  { nombre: 'Piernas cruzadas', trucos: ['Acid', 'FS Unity', 'FS Savannah'], sale: 270 }
];
const porNombre = () => new Map(getAllTricksList().map(t => [t.name.trim().toLowerCase(), t]));

// Lo que hay que poner en el estado para ver el combo; null si falta un truco
export function estadoDelCombo(combo) {
  const mapa = porNombre(), trucos = combo.trucos.map(n => mapa.get(n.toLowerCase()));
  if (trucos.some(t => !t)) return null;
  return {
    switchUpQueue: trucos.map((t, i) => ({ trickId: t.id, variation: 'normal', spinOut: (combo.giros || [])[i] || 0, dirOut: 1 })),
    switchUpCuts: getDefaultSwitchUpCuts(trucos.length), switchUpStyle: 'pop', switchUpStartMode: 'regular', switchUpEntryMode: 'direct',
    switchUpExitSpin: combo.sale || 0, switchUpExitSpinDir: 1, switchUpActive: true
  };
}
function poner(estado) {
  Object.assign(state, estado, { switchUpActive: true, studyPose: false, playing: true, progress: 0.2 });
  normalizeSwitchUpSpins();
  fichaSU.clave = '';
  fichaSU.filaActiva = -1;
  if (state.sheet) setSheet(state.sheet);
  updatePlayUI();
  syncUI();
  updateSceneForProgress(state.progress);
}
function ver(combo) {
  const estado = estadoDelCombo(combo);
  if (!estado) { pintarCombos(); return; }
  if (comboPropio().queue.length) createBackup('Antes de ver un combo listo');
  mirarCombo(() => poner(estado));
}
// Vuelve al que tenía la persona antes de mirar los listos
function volver() {
  const su = normalizeSwitchUpConfig(comboDeAntes.config);
  poner({
    switchUpStyle: su.style, switchUpStartMode: su.startMode, switchUpEntryMode: su.entryMode, switchUpEntrySpin: su.entrySpin,
    switchUpExitSpin: su.exitSpin, switchUpExitSpinDir: su.exitSpinDir, switchUpQueue: su.queue, switchUpCuts: Array.isArray(su.cuts) ? su.cuts.slice() : []
  });
  saveSwitchUpConfig();
  comboDeAntes.config = null;
}
// Se pinta cada vez que se abre la hoja: en Estudio los trucos pueden cambiar de nombre
export function pintarCombos() {
  const fila = (nombre, trucos, alTocar) => {
    const b = crearBoton('combo'), titulo = document.createElement('b'), linea = document.createElement('small');
    titulo.textContent = nombre;
    linea.textContent = trucos.join(' → ');
    b.append(titulo, linea);
    b.addEventListener('click', alTocar);
    return b;
  };
  const antes = comboDeAntes.config ? comboDeAntes.config.queue.map(it => getTrickById(it.trickId)).filter(Boolean) : [];
  document.getElementById('combos-listos').replaceChildren(
    ...(antes.length ? [fila('Volver a tu combo', antes.map(t => t.name), volver)] : []),
    ...COMBOS.filter(estadoDelCombo).map(c => fila(c.nombre, c.trucos, () => ver(c)))
  );
}
