// Grind, slide y manual: qué parte de la tabla toca, dónde y con qué ángulo
import { getActiveCopingX, getObstacleCopingY, infoDe } from '../../../comun/parque/medidas.js';
import { loma, smoothstep as S } from '../../../comun/util/matematica.js';
import { avanceEn } from './fases.js';
import { EJE_Z } from './medidas.js';
import { giroApoyo, ladeoApoyo, RAD } from './signos.js';

// Qué punto de la tabla, a lo largo, va sobre el canto. También lo usa el dibujo de "Dónde va cada pie"
export const PUNTO = { ejes: 0, ejeTras: -EJE_Z, ejeDel: EJE_Z, ejeDelNariz: EJE_Z, vientre: 0, nariz: 0.29, cola: -0.29, ruedasTras: -EJE_Z };
export const rozaFierro = en => en.startsWith('eje'); // los grinds sacan chispas; los slides no

/* La fila `apoyo` del truco, ya corregida por cajón o baranda. Se arma una vez por truco y lugar: en cada cuadro solo se lee */
const listas = new WeakMap();
export function apoyoDe(truco, spot) {
  if (!truco.apoyo) return null;
  let par = listas.get(truco);
  if (!par) {
    const con = k => ({ giro: 0, cabeceo: 0, cuelga: false, y: 0, ladea: 0, pasa: 0, mece: 0, vira: 0, ...truco.apoyo, ...truco.apoyo[k] });
    listas.set(truco, par = { cajon: con('cajon'), baranda: con('baranda') });
  }
  return infoDe(spot).isRail ? par.baranda : par.cajon;
}

const POCO = 0.10; // con la tabla atravesada, la pendiente se mide sobre el ancho de la madera
/* Nadie grindea como estatua: sobre un solo punto, la tabla se mece y vira un poco. Parte y termina quieta, para no saltar al entrar ni
   al salir. Los dos vaivenes no calzan entre sí. */
const vivo = p => S(0.45, 0.52, p) * (1 - S(0.72, 0.79, p)), vaiven = p => 0.65 * Math.sin(p * 62) + 0.35 * Math.sin(p * 107 + 1), viraje = p => 0.7 * Math.sin(p * 43 + 2) + 0.3 * Math.sin(p * 83);
const MADERA = { vientre: true, nariz: true, cola: true };
/* En un quiebre, lo que hay que subir la madera para que el canto no se le meta por el medio */
function saltaQuiebre(spot, z, canto, pend) {
  let falta = 0;
  for (let i = -4; i <= 4; i++) falta = Math.max(falta, getObstacleCopingY(spot, z + POCO * i / 4) - (canto - POCO * i / 4 * Math.tan(pend)));
  return falta;
}
/* La tabla apoyada en el momento p. La altura se mide justo donde toca, y con los dos ejes, bajo cada uno: en los quiebres no
   sirve la pendiente del obstáculo. */
export function poseApoyada(p, apoyo, lado, spot, out) {
  const vive = vivo(p), giro = giroApoyo(apoyo.giro + apoyo.vira * vive * viraje(p), lado) * RAD, cabeceo = (apoyo.cabeceo + apoyo.mece * vive * vaiven(p)) * RAD;
  const a = PUNTO[apoyo.en], plano = a * Math.cos(cabeceo), corre = plano * Math.cos(giro);
  const z = avanceEn(p, spot) + corre, medio = Math.max(EJE_Z * Math.abs(Math.cos(giro)), POCO);
  const antes = getObstacleCopingY(spot, z - medio), despues = getObstacleCopingY(spot, z + medio);
  const pend = Math.atan2(antes - despues, medio * 2), canto = apoyo.en === 'ejes' ? (antes + despues) / 2 : getObstacleCopingY(spot, z);
  const alto = apoyo.y + a * (Math.sin(apoyo.cabeceo * RAD) - Math.sin(cabeceo)); // se mece sobre lo que toca, no sobre el centro
  const sube = MADERA[apoyo.en] && infoDe(spot).isKink ? saltaQuiebre(spot, z, canto, pend) : 0;
  out.giro = out.giroCuerpo = giro;
  out.cabeceo = cabeceo;
  out.flip = 0;
  out.ladeo = ladeoApoyo(apoyo.ladea, lado) * RAD;
  out.pend = pend;
  // Del punto que toca al centro de la tabla, girado con la pendiente
  out.x = getActiveCopingX(spot, lado) - plano * Math.sin(giro);
  out.y = canto + sube + alto * Math.cos(pend) + corre * Math.sin(pend);
  out.z = z + alto * Math.sin(pend) - corre * Math.cos(pend);
  out.toca.set(getActiveCopingX(spot, lado), canto, z);
}

/* Cómo se despega: con qué pie da el golpe depende de dónde apoya. Adelante: baja la nariz y nivela en el aire. Atrás: sube la nariz.
   Con los dos ejes, o el vientre: sale pareja, levantando apenas la nariz, o la cola si es la que tiene que volver por encima. v: 0 a 1 en la salida. */
const EMPUJA = { ejeDel: -14, ejeDelNariz: -8, nariz: -16, ejeTras: 20, cola: 18, ejes: 8, vientre: 8 };
export const empujaAdelante = en => EMPUJA[en] < -5; // con qué pie se despega
export function cabeceoDeSalida(v, apoyo) {
  const colaAlla = apoyo.en === 'vientre' && apoyo.giro < 0, golpe = EMPUJA[apoyo.en] * (colaAlla ? -0.7 : 1);
  const queda = 1 - (colaAlla ? S(0.10, 0.58, v) : golpe < 0 ? S(0.20, 0.70, v) : S(0.05, 0.42, v));
  return (apoyo.cabeceo * queda + golpe * loma(v / 0.72)) * RAD;
}

/* Manual: la nariz sube sin saltar, se pasa un poco, y queda viva: el equilibrio se corrige todo el rato, con
   el pie de atrás. Son dos vaivenes que no calzan entre sí, de 1,7 y 3 por segundo. */
export function cabeceoDeManual(p, apoyo, { salto, cae, sale, baja }) {
  const arriba = S(salto, cae, p) * (1 - S(sale, baja, p));
  return arriba * (apoyo.cabeceo + 2.0 * Math.sin(p * 62) + 1.1 * Math.sin(p * 107 + 1)) * RAD;
}
