/* Formas de la mano para la banca y el Modo escena. Por dedo, del índice al meñique, cuántos grados se dobla en total (0 = estirado,
   250 = puño cerrado); después cuánto se separan (0 a 1), y el pulgar: afuera, cruzado sobre el puño, frente al índice, o hacia arriba.
   La primera es la mano de siempre, la de los trucos. Las mueve comun/avatar/dedos.js. */
export const GESTOS = {
  relajada: [51, 69, 85, 99, 0, 0, 0, 0, 0],
  apoyada: [28, 34, 40, 50, 0.25, 0.30, 0, 0, 0],
  suave: [18, 30, 44, 60, 0.35, 0.45, 0, 0, 0],
  ofrece: [8, 13, 22, 34, 0.70, 0.85, 0, 0, 0],
  abierta: [2, 3, 6, 12, 1, 1, 0, 0, 0],
  plana: [0, 0, 2, 5, 0.15, 0.10, 0, 0, 0],
  puno: [238, 246, 250, 250, 0, 0, 1, 0, 0],
  indica: [8, 205, 232, 245, 0, 0, 1, 0, 0],
  paz: [2, 4, 230, 246, 1, 0, 1, 0, 0],
  shaka: [222, 236, 230, 4, 1, 1, 0, 0, 0],
  pulgar: [238, 246, 250, 250, 0, 0, 0, 0, 1],
  pinza: [116, 96, 62, 44, 0.35, 0, 0, 1, 0],
  celular: [22, 24, 28, 40, 0.15, 0, 0, 0.9, 0],
  botella: [128, 136, 142, 146, 0, 0, 0, 0.9, 0],
  agarra: [165, 175, 180, 185, 0, 0, 0, 0.7, 0]
};
// Cuánto se mueven solos los dedos: más mientras habla
export const vida = forma => ({ suave: 9, ofrece: 9, relajada: 5, apoyada: 4, abierta: 5, pinza: 5, celular: 2 }[forma] ?? 0);
