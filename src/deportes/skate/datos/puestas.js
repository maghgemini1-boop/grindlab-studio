/* Dónde va cada pie sobre la tabla en cada puesta. El motor las mezcla y la ficha las cuenta con palabras.
   a: a lo largo, + hacia la nariz. c: a lo ancho, + hacia las puntas. Es donde cae el CENTRO del pie, en metros.
   gira: grados, + abre la punta hacia la nariz. punta: + la levanta. ladea: + carga el canto de afuera, el del dedo chico.
   raspa: lo que el pie de adelante sube por la lija después del pop, todavía tocándola, sumado a su puesta.
   patea: lo que se aleja al soltarse, sumado a lo anterior. En el kick sale por el canto de los talones, y en el heel por el de las puntas.
   barre: cuánto corre el pie de atrás al hacer el pop, hacia las puntas (+) o los talones (-).
   Las de apoyo tienen el mismo nombre en cuerpo/caderas.js. */
const pie = (a, c, gira, punta = 0, ladea = 0) => ({ a, c, gira, punta, ladea });

export const PUESTAS = {
  // Rodando, y como se cae
  rueda: { delante: pie(0.20, 0, 22), atras: pie(-0.25, 0, 5) },
  // Antes del pop
  ollie: { delante: pie(0.08, 0, 15), atras: pie(-0.345, 0, 0), raspa: pie(0.17, 0, 8, 0, 20) },
  kick: { delante: pie(0.06, -0.03, 35), atras: pie(-0.345, 0, 0), raspa: pie(0.14, -0.04, 6, 0, 16), patea: pie(0.06, -0.11, 10, -6, 6) },
  heel: { delante: pie(0.08, 0.04, 5), atras: pie(-0.345, 0, 0), raspa: pie(0.13, 0.03, 4, 0, 8), patea: pie(0.06, 0.15, 6, 16, 0) },
  shove: { delante: pie(0.10, 0, 10), atras: pie(-0.34, 0.02, 0), raspa: pie(0.05, 0, 4, 0, 8), barre: -0.08 },
  shoveFs: { delante: pie(0.10, 0, 10), atras: pie(-0.345, -0.03, 0), raspa: pie(0.05, 0, 4, 0, 8), barre: 0.08 },
  varial: { delante: pie(0.05, -0.03, 30), atras: pie(-0.34, 0.03, 0), raspa: pie(0.13, -0.03, 6, 0, 16), patea: pie(0.04, -0.12, 10, -6, 6), barre: -0.08 },
  tre: { delante: pie(0.03, -0.03, 35), atras: pie(-0.36, 0.05, -10), raspa: pie(0.12, -0.03, 6, 0, 14), patea: pie(0.02, -0.11, 10, -6, 4), barre: -0.12 }, // la esquina de la cola: es la cuchareada
  manual: { delante: pie(0.20, 0, 22), atras: pie(-0.31, 0, 0) },
  // Sobre el obstáculo
  centro: { delante: pie(0.20, 0, 22), atras: pie(-0.25, 0, 5) },
  cincoCero: { delante: pie(0.20, 0, 22), atras: pie(-0.31, 0, 0) },
  nosegrind: { delante: pie(0.29, 0, 15), atras: pie(-0.22, 0, 5) },
  crooked: { delante: pie(0.29, 0, 15), atras: pie(-0.20, 0, 5) },
  smith: { delante: pie(0.26, 0, 28), atras: pie(-0.27, 0, 5) },
  feeble: { delante: pie(0.20, 0, 22), atras: pie(-0.27, 0, 5) },
  boardslideCajon: { delante: pie(0.20, 0, 22), atras: pie(-0.25, 0, 5) },
  lipslideCajon: { delante: pie(0.20, 0, 22), atras: pie(-0.25, 0, 5) },
  noseslide: { delante: pie(0.30, 0, 12), atras: pie(-0.17, 0, 5) },
  tailslide: { delante: pie(0.17, 0, 20), atras: pie(-0.31, 0, 0) }
};

/* Un truco del catálogo nombra su puesta; uno hecho en Estudio trae la suya escrita: { nombre: a cuál se parece, delante, atras, ... } */
export const puestaDe = p => (typeof p === 'string' ? PUESTAS[p] : p);

/* El impulso del pie de atrás, entre p .03 y .20. [parte del impulso, a, c, gira, punta, alto del centro de la suela desde el PISO].
   Entre .25 y .38 pisa: retrocede respecto de la tabla casi lo mismo que ella avanza, así que en el piso apenas resbala. Llega ya
   retrocediendo, y se despega con el talón arriba, empujando con la punta. Si pisa hasta más atrás, a una pierna corta no le alcanza y
   tira de la cadera para abajo: se ve un hundón en cada vuelta. */
export const IMPULSO = [
  [0, -0.25, 0, 5, 0, 0.090], [0.06, -0.235, 0.06, 24, 0, 0.125], [0.135, -0.10, 0.18, 60, 4, 0.110], [0.20, 0.035, 0.205, 85, 5, 0.030], [0.23, 0.040, 0.205, 85, 2, 0.006],
  [0.25, 0.005, 0.205, 85, 0, 0], [0.28, -0.075, 0.205, 85, 0, 0], [0.35, -0.275, 0.205, 85, 0, 0], [0.378, -0.351, 0.204, 85, 0, 0.002],
  [0.43, -0.45, 0.20, 85, -22, 0.064], [0.49, -0.51, 0.19, 80, -30, 0.100], [0.62, -0.49, 0.18, 70, -28, 0.17], [0.78, -0.32, 0.16, 45, -6, 0.20], [0.90, -0.25, 0.06, 20, 0, 0.150], [1, -0.25, 0, 5, 0, 0.090]
];
// Mientras tanto el de adelante apunta al avance, sobre los tornillos: más adelante la punta chocaría con la curva de la nariz
export const APOYO_IMPULSO = { a: 0.13, gira: 65 };
