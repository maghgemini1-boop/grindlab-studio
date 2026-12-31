/* Quién se sienta al lado en la banca. El segundo rider se arma recién cuando alguien lo pide: hasta entonces no cuesta nada. */
import { state } from '../../../comun/estado/estado.js';
import { banca, empezarDescanso, ponerModo } from './descanso.js';

const SEPARA = 0.52; // metros del centro de la banca a cada uno
let dos = null, cargando = null, puesto = '', sentados = false;
// quiere: { avatar, modo, lado }: con quién, qué hace, y a qué lado va el personaje principal (1 = a la izquierda de la banca)
let quiere = { avatar: null, modo: 'auto', lado: -1 };

function acomodar() {
  const { avatar, modo, lado } = quiere, hay = Boolean(dos && avatar);
  Object.assign(banca, { otro: hay ? dos : null, corre: hay ? lado * SEPARA : 0, hacia: hay ? -lado : 0 });
  if (!dos) return;
  if (!hay) { dos.terminar(); return; }
  Object.assign(dos.banca, { corre: -lado * SEPARA, hacia: lado });
  if (dos.banca.modo !== modo) dos.ponerModo(modo);
  const clave = JSON.stringify(avatar);
  if (clave !== puesto) { puesto = clave; dos.vestir(avatar); }
}
export const hayCompanero = () => Boolean(quiere.avatar);
/* Deja puesto lo pedido; promete true si algo cambió en la escena. Si están sentados se ve al tiro: quien llama dibuja */
export async function ponerCompanero(pide) {
  quiere = { ...quiere, ...pide };
  if (!quiere.avatar) { acomodar(); return; }
  if (!sentados) return; // se arma al sentarse
  if (!dos) dos = await (cargando ||= import('./descanso-dos.js?dos').catch(error => { cargando = null; throw error; }));
  if (!sentados || !quiere.avatar) return;
  const nuevo = banca.otro !== dos;
  acomodar();
  if (nuevo) dos.empezar();
}
// Al sentarse y al pararse. dibujar: se llama si el otro llega un instante después
export function sentarse(dibujar) {
  sentados = true;
  if (dos) acomodar(); // ya estaba armado: parten juntos
  empezarDescanso();
  if (quiere.avatar && !dos) ponerCompanero({}).then(() => { if (sentados) dibujar(); }).catch(error => console.error('[GrindLab] No se pudo sentar al otro rider:', error));
}
export const pararse = () => { sentados = false; };
export const modoPropio = modo => ponerModo(modo);
export const avatarPropio = () => state.avatar;
