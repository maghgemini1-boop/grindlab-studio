/* El patín del deporte que está abierto. Cada deporte pone el suyo en su preparar.js; el motor, el cuerpo y las pantallas de esta carpeta
   no saben si son quads o en línea.
   suelo: del tobillo al piso. puntos: por debajo, dónde puede apoyar, medido desde el tobillo: [x, y, z, qué es]; x + es el lado izquierdo de
   la persona. medio: a cuánto del tobillo, hacia la punta, está el centro del patín: es lo que se pone sobre el borde. huellas: [adelante, a un lado] de cada rueda, para las rayas que deja al derrapar.
   poner(lado, tobillo, quat, rodilla, avance): coloca la malla. `chispa`: qué partes sacan chispas. */
export const modelo = { suelo: 0.192, medio: 0.04, puntos: [], huellas: [], chispa: ['eje'], poner() {} };
export const usarModelo = m => Object.assign(modelo, m);
