/* Quién se sienta al lado en la banca. El segundo rider se arma recién cuando alguien lo pide: hasta entonces no cuesta nada. */
import { banca, empezarDescanso, EN_PAREJA, ponerCamino, ponerJuntos, ponerSitio } from './descanso.js';
import { SEPARA } from './descanso-posturas.js';

let dos = null, cargando = null, puesto = '', dondeEsta = null, sentados = false;
// quiere: { calzado, sitio, avatar, modo, juntos, lado }: con quién, qué hace, qué hacen entre los dos (EN_PAREJA, o ''), y a qué lado va el personaje principal (1 = a la izquierda de la banca)
let quiere = { avatar: null, modo: 'auto', juntos: '', lado: -1, calzado: 'patines', sitio: null, camino: null };

function acomodar() {
  const { avatar, modo, lado, calzado, sitio } = quiere, hay = Boolean(dos && avatar);
  Object.assign(banca, { otro: hay ? dos : null, corre: hay ? lado * SEPARA : 0, hacia: hay ? -lado : 0 });
  if (quiere.camino && banca.camino) { const { anda } = banca; ponerCamino(quiere.camino); banca.anda = anda; }
  if (!dos) return;
  if (!hay) { dos.terminar(); return; }
  Object.assign(dos.banca, { corre: -lado * SEPARA, hacia: lado });
  if (dos.banca.calzado !== calzado) dos.ponerCalzado(calzado);
  if (dondeEsta !== sitio) { dondeEsta = sitio; dos.ponerSitio(sitio); }
  dos.ponerCamino(quiere.camino);
  dos.banca.anda = banca.anda;
  if (dos.banca.modo !== modo) dos.ponerModo(modo);
  const clave = JSON.stringify(avatar);
  if (clave !== puesto) { puesto = clave; dos.vestir(avatar); }
}
// Los dos parten en el mismo cuadro; si no, las manos no se encontrarían
function reunir() {
  const [cual, primero] = (dos && quiere.avatar && EN_PAREJA[quiere.juntos]) || ['', 0];
  ponerJuntos(cual, primero);
  if (dos) dos.ponerJuntos(cual, 1 - primero);
}
export const hayCompanero = () => Boolean(quiere.avatar);
// Lleva a los dos a otro lugar (ver lugares.js); null = la banca. Parten de nuevo
export function ponerEnSitio(sitio, camino = null) {
  ponerSitio(sitio);
  quiere = { ...quiere, sitio, camino };
  acomodar();
  ponerCamino(camino); // después de acomodar: depende de a qué lado va
  if (sentados) empezarDescanso();
}
/* Deja puesto lo pedido; promete true si algo cambió en la escena. Si están sentados se ve al tiro: quien llama dibuja */
export async function ponerCompanero(pide) {
  const antes = quiere;
  quiere = { ...quiere, ...pide };
  const otraCosa = antes.juntos !== quiere.juntos || antes.lado !== quiere.lado || !antes.avatar !== !quiere.avatar;
  if (!quiere.avatar) { acomodar(); if (otraCosa) reunir(); return; }
  if (!sentados) return; // se arma al sentarse
  if (!dos) dos = await (cargando ||= import('./descanso-dos.js?dos').catch(error => { cargando = null; throw error; }));
  if (!sentados || !quiere.avatar) return;
  const nuevo = banca.otro !== dos;
  acomodar();
  if (nuevo) dos.empezar();
  if (quiere.juntos ? nuevo || otraCosa : antes.juntos) reunir();
}
// Al sentarse y al pararse. dibujar: se llama si el otro llega un instante después
export function sentarse(dibujar) {
  sentados = true;
  if (dos) { acomodar(); reunir(); } // ya estaba armado: parten juntos
  empezarDescanso();
  if (quiere.avatar && !dos) ponerCompanero({}).then(() => { if (sentados) dibujar(); }).catch(error => console.error('[GrindLab] No se pudo sentar al otro rider:', error));
}
// Lo que hace el otro, a mitad de una toma
export const modoDelOtro = modo => { quiere.modo = modo; if (dos) dos.ponerModo(modo); };
export const pararse = () => { sentados = false; };
