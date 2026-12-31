// Pestaña "Tabla" del Patinador (ver `equipo` en comun/base/deporte.js). Los colores van en su propia clave: nunca dentro del personaje
import { deporte } from '../../../comun/base/deporte.js';
import { guardarColores, leerColores } from '../estado/guardado.js';
import { alAzar, completar, DE_FABRICA, opciones, PARTES } from './colores.js';
import { pintarTabla } from './tabla.js';
import { pintarZapatillas } from '../../../comun/avatar/zapatillas.js';

let colores = { ...DE_FABRICA };
function pintar(c) { pintarTabla(c); pintarZapatillas(c); }
function usar(nuevos) { colores = completar(nuevos); pintar(colores); guardarColores(colores); }

export const equipo = {
  pestana: 'Tabla', partes: PARTES,
  opciones: parte => opciones(parte, colores.tabla), // los dibujos se muestran sobre el color puesto
  leer: parte => colores[parte],
  poner: (parte, val) => usar({ ...colores, [parte]: val }),
  vista: (parte, val) => pintar(val ? { ...colores, [parte]: val } : colores), // prueba un color sin guardarlo
  azar: () => usar(alAzar()),
  fabrica: () => usar(DE_FABRICA),
  copiar: () => ({ ...colores }),
  volver: usar
};
export function prepararEquipo() {
  colores = completar(leerColores());
  pintar(colores);
  deporte.equipo = equipo;
}
