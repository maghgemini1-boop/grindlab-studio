// Elementos de la ficha y etiquetas
export const elScrubber = document.getElementById('time-scrubber');
export const elHudTitle = document.getElementById('hud-trick-title');
export const elHudSubtitle = document.getElementById('hud-trick-subtitle');
export const elHudFamily = document.getElementById('hud-family-badge');
export const elHudDiff = document.getElementById('hud-diff-badge');
export const elHudCalib = document.getElementById('hud-calib-badge');
export const elHudMod = document.getElementById('hud-mod-badge');
export const elHudSide = document.getElementById('hud-side-badge');
export const elTrickNote = document.getElementById('trick-note');
export const elTrickDesc = document.getElementById('trick-description');
export const elCopySelect = document.getElementById('copy-pose-select');

// El nombre en el cartel. Uno largo va en letra más chica y en dos líneas, para que se lea entero
export function ponerNombre(texto) {
  elHudTitle.textContent = texto;
  ajustarNombre();
}
// Se mide de nuevo cuando cambia el ancho del cartel: al girar el teléfono, o al abrir y cerrar la hoja
export function ajustarNombre() {
  const cartel = elHudTitle, sobra = () => cartel.scrollWidth / cartel.clientWidth;
  cartel.style.removeProperty('--achica');
  cartel.classList.toggle('largo', cartel.textContent.length > 16);
  if (sobra() > 1) cartel.classList.add('largo'); // "Neg Top Pornstar" en un teléfono
  const queda = sobra(); // una palabra muy larga no se puede partir: se achica un poco más
  if (queda > 1) cartel.style.setProperty('--achica', (0.75 / queda).toFixed(2));
}

// Cómo se dice en la ficha qué toca cada patín
export const TEXTO_SURF = { soul: 'Soul', negative: 'Negative', hblock: 'H-Block', grove_ext: 'Borde de afuera', grove_int: 'Borde de adentro', air: 'En el aire' };
export const TEXTO_POS = { front: 'adelante', back: 'atrás', crossed: 'cruzado', air: '' };
export const TEXTO_ANGULO = { plano: 'Plano', toeup: 'Punta arriba', toedown: 'Punta abajo', backlean: 'Inclinado hacia atrás', fwdlean: 'Inclinado hacia adelante' };
export function pintarApoyo(lado, pie) {
  document.getElementById(`hud-dot-${lado}`).className = `apoya-${pie.surface}`;
  document.getElementById(`hud-support-${lado}`).textContent = [TEXTO_SURF[pie.surface], TEXTO_POS[pie.pos]].filter(Boolean).join(', ');
  document.getElementById(`hud-angle-${lado}`).textContent = pie.surface === 'air' ? 'Suelto' : (TEXTO_ANGULO[pie.angle] || 'Plano');
}
export const textoLado = (obstaculo, lado) => `${obstaculo}, lado ${lado === 'left' ? 'izquierdo' : 'derecho'}`;
export const textoEntrada = (llega, entra, grados) => `${llega === 'fakie' ? 'Llega en fakie' : 'Llega de frente'}${entra === 'direct' ? '' : `, ${entra === 'alleyoop' ? 'Alley-Oop' : 'Truespin'} ${grados}°`}`;
export function pintarNivel(trick, meta) {
  elHudDiff.textContent = meta.label;
  elHudDiff.dataset.nivel = DIFF_ORDER.includes(trick.difficulty) ? trick.difficulty : 'intermedio';
  elHudDiff.classList.remove('hidden');
}

export const DIFF_ORDER = ['basico', 'intermedio', 'avanzado', 'pro'];
export const DIFF_SHORT_LABELS = {
  basico: 'Básico',
  intermedio: 'Interm.',
  avanzado: 'Avanz.',
  pro: 'Pro'
};
