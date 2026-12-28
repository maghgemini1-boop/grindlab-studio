/* Enganches del deporte activo. Lo común nunca importa un deporte: usa estas funciones, y el deporte las reemplaza al
   cargar (el patín, en motor/mover.js, interfaz/cine.js e interfaz/dron.js). Lo que trae de fábrica es lo del patín en
   un obstáculo: un deporte cambia solo lo que tenga distinto. */

/* Cuándo pasa cada cosa en la vuelta (p, de 0 a 1). Cine corta de toma en `salto`, y ya no después de `fin`. En un video,
   la cámara lenta va de `lentoDesde` a `lentoHasta`; con la cámara quieta parte antes de `entra` y puede cortar desde `sale`. */
const MOMENTOS = Object.freeze({ salto: 0.29, fin: 0.80, lentoDesde: 0.31, lentoHasta: 0.87, entra: 0.27, sale: 0.86 });

export const deporte = {
  id: 'patin',
  dibujar() {},          // (p, dt): pone todo en el momento p de la vuelta. Sin dt depende solo de p y del estado
  alCambiarTamano() {},  // la pantalla cambió de tamaño
  queSeVe: () => '',     // id del truco, o de la cadena, en pantalla: al cambiar, Cine vuelve a mirar
  momentos: () => MOMENTOS, // se consulta en cada cuadro: devolver siempre el mismo objeto, no uno nuevo
  estaCayendo: () => false, // true mientras el patinador va por el suelo: el dron se queda con él
  ladoCamara: null,      // null: la cámara va por el lado del obstáculo. Si es función, devuelve 1 o -1 (ver camara/lado.js)
  tresCuartos: () => null, // ángulo de la toma Tres cuartos, desde el frente. null: el de siempre
  espacio: null,         // null: los metros libres de parques.js. Si es función, recibe `spot-lado` y los devuelve, o nada (ver camara/tomas.js)
  /* Pestaña de equipo del Patinador. null = "Patines", que se guardan con el personaje. Se lee al conectar el panel:
     { pestana, partes: [[clave, nombre]], opciones(clave): [{ val, nombre, color }], leer(clave), poner(clave, val),
       vista(clave, val | null), azar(), fabrica(), copiar(), volver(copia) }
     vista prueba un color sin guardarlo; copiar y volver son para Deshacer. */
  equipo: null
};
