// El segundo rider de la banca, por dentro. Se importa con ?dos: así trae su propia copia del personaje y del descanso (ver doble.mjs)
import { rebuildAvatar } from '../../../comun/avatar/armado.js';
import { botella } from '../../../comun/avatar/objetos.js';
import { pasoRostro } from '../../../comun/avatar/rostro-vivo.js';
import { pintarZapatillas } from '../../../comun/avatar/zapatillas.js';
import { state } from '../../../comun/estado/estado.js';
import { scene as suyo } from '../../../comun/parque/escena.js';
import { coloresDe } from './calzado.js';
import { banca, dibujarDescanso, empezarDescanso, pasoDescanso, rehacer, terminarDescanso } from './descanso.js';

banca.manda = false;
suyo.visible = false;
export { banca, hacer, libre, ponerCalzado, ponerCamino, ponerJuntos, ponerModo, ponerSitio } from './descanso.js';
export function vestir(avatar) {
  state.avatar = { ...avatar };
  rebuildAvatar();
  pintarZapatillas(coloresDe(avatar));
  rehacer();
}
export const empezar = () => { suyo.visible = botella.visible = true; empezarDescanso(); };
export const terminar = () => { terminarDescanso(); suyo.visible = false; };
export const avanzar = dt => { pasoDescanso(dt); pasoRostro(dt); };
export const dibujar = dibujarDescanso;
