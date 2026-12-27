/* "Mala suerte", en Estudio > Más: cada cuántas vueltas se cae, y un botón para verlo al tiro.
   Se arma desde aquí y solo en Estudio: la página pública no trae ni el texto en pantalla. */
import { IS_READ_ONLY } from '../../../comun/base/arranque.js';
import { hayNovedad } from '../../../comun/base/novedades.js';
import { state } from '../../../comun/estado/estado.js';
import { showToast } from '../../../comun/interfaz/avisos.js';
import { guardado, guardarSuerte } from '../estado/guardado.js';
import { pedirCaida, seCaeAqui } from '../motor/caida.js';
import { updatePlayUI } from './calibrador.js';

const VUELTA = 5.9; // segundos que dura una vuelta a velocidad normal
let slider = null, valor = null, ayuda = null;

export function syncMalaSuerte() {
  if (!slider) return;
  const v = guardado.malaSuerte, minutos = v ? VUELTA * 100 / v / 60 : 0;
  slider.value = v;
  valor.textContent = `${v}%`;
  slider.setAttribute('aria-valuetext', `${v}%`);
  ayuda.textContent = v ? `Una caída cada ${minutos < 1.5 ? 'minuto y medio' : `${Math.round(minutos)} minutos`}, más o menos. Nunca en el primer minuto.` : 'En 0 no se cae nunca.';
}
export function conectarMalaSuerte() {
  if (IS_READ_ONLY || !hayNovedad('caida')) return;
  const caja = document.createElement('div');
  caja.id = 'studio-mala-suerte';
  caja.className = 'space-y-2 bg-black/30 border border-white/5 rounded-xl px-2.5 py-2';
  caja.innerHTML = `<div class="flex items-center justify-between gap-2">
      <label for="sl-mala-suerte" class="text-[10px] font-bold uppercase tracking-wider text-slate-300">Mala suerte</label>
      <span id="val-mala-suerte" class="text-[11px] text-amber-300 font-mono-tech"></span>
    </div>
    <input id="sl-mala-suerte" type="range" min="0" max="5" step="0.25" class="scrubber w-full" />
    <p id="ayuda-mala-suerte" class="text-[11px] text-slate-400"></p>
    <button type="button" id="btn-probar-caida" class="w-full h-8 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-[11px] font-semibold text-slate-200 transition">Probar caída</button>`;
  document.getElementById('studio-speed-controls').after(caja);
  slider = document.getElementById('sl-mala-suerte'); valor = document.getElementById('val-mala-suerte'); ayuda = document.getElementById('ayuda-mala-suerte');
  slider.addEventListener('input', () => { guardarSuerte(slider.value); syncMalaSuerte(); });
  slider.addEventListener('pointerup', () => slider.blur());
  document.getElementById('btn-probar-caida').addEventListener('click', () => {
    if (!seCaeAqui()) { showToast('Por ahora se cae solo en el cajón. Elígelo en Parque.'); return; }
    pedirCaida();
    Object.assign(state, { studyPose: false, playing: true, progress: 0.30 });
    updatePlayUI();
  });
  syncMalaSuerte();
}
