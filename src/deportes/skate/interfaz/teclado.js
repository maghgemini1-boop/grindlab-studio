// Atajos de teclado. Los mismos del patín, menos los de Combos y Descansar
import { hayNovedad } from '../../../comun/base/novedades.js';
import { activeCamKeys, resetCameraPan } from '../../../comun/camara/camara.js';
import { cineSuelto, dejarQuieta } from '../../../comun/camara/cine.js';
import { activePointers, gesto } from '../../../comun/camara/gestos.js';
import { state } from '../../../comun/estado/estado.js';
import { siguienteParque } from '../../../comun/interfaz/selector-parque.js';
import { alternarQuieta, ponerToma } from '../../../comun/interfaz/hoja-camara.js';
import { controlesOcultos, mostrarControles, setSheet } from './paneles.js';
import { pararSorpresa } from './sorprendeme.js';

const TOMAS = { 1: '34', 2: 'feet', 3: 'front', 4: 'top', 5: 'ciudad', 6: 'cine', ...(hayNovedad('dron') ? { 7: 'dron' } : {}) };
const MUEVEN = ['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'pageup', 'pagedown'];
const BOTONES = { ...(hayNovedad('estudios') ? { m: 'btn-sheet-studio' } : {}), v: 'btn-sheet-avatar', f: 'btn-free-ride', g: 'btn-grabar' };
const grabando = () => document.getElementById('grabadora').open; // ese diálogo se ocupa solo

export function conectarTeclado() {
  // Un botón tocado con mouse o dedo suelta el foco: así Espacio y las flechas vuelven a la escena
  document.addEventListener('click', e => { const b = e.detail > 0 && e.target.closest && e.target.closest('button'); if (b) b.blur(); });
  window.addEventListener('keydown', e => {
    if (grabando()) return;
    if (e.key === 'Escape') {
      if (state.sheet) setSheet(state.sheet); else if (controlesOcultos()) mostrarControles(true); else pararSorpresa();
      return;
    }
    const donde = e.target && e.target.closest ? e.target : null;
    if (donde && donde.closest('input, textarea, select, [contenteditable]') || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (state.sheet === 'avatar' && !BOTONES[k] && k !== 'p') return; // en el vestidor la escena está quieta
    if (MUEVEN.includes(k)) {
      if (k.startsWith('arrow') || k.startsWith('page')) e.preventDefault();
      activeCamKeys.add(k);
      cineSuelto();
    } else if (e.code === 'Space') {
      if (donde && donde.closest('button, a, summary, label')) return; // ahí Espacio es para ese botón
      e.preventDefault();
      document.getElementById('btn-play-pause').click();
    } else if (BOTONES[k]) document.getElementById(BOTONES[k]).click();
    else if (k === 'p') siguienteParque();
    else if (k === 'h') mostrarControles(controlesOcultos());
    else if (k === 'r') { if (state.camFixed) dejarQuieta(); else resetCameraPan(); }
    else if (k === 'c') alternarQuieta();
    else if (TOMAS[e.key]) ponerToma(TOMAS[e.key]);
  });
  window.addEventListener('keyup', e => activeCamKeys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => { activeCamKeys.clear(); activePointers.clear(); gesto.pinchDist = 0; });
}
