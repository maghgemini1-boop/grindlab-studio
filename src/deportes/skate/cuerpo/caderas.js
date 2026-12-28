/* Dónde va la cadera en cada puesta de apoyo. Los nombres son los de datos/puestas.js.
   alto: desde el centro de la tabla. largo: corrida a lo largo de la tabla, + hacia la nariz. talones: corrida hacia los talones.
   suave: tope con que acercarCadera la baja si la pierna no alcanza (sin él, el de siempre). Lo que miden piernas y canillas está en
   pruebas/skate-cuerpo.test.mjs. En el smith la pierna de adelante casi recta ES la silueta. */
export const CADERAS = {
  centro: { alto: 0.80, largo: 0, talones: 0.24 },
  cincoCero: { alto: 0.74, largo: -0.30, talones: 0.24 },
  manual: { alto: 0.74, largo: -0.28, talones: 0.24 },
  nosegrind: { alto: 0.80, largo: 0.21, talones: 0.21 },
  crooked: { alto: 0.80, largo: 0.16, talones: 0.28 },
  smith: { alto: 0.86, largo: -0.20, talones: 0.24, suave: 0.03 },
  feeble: { alto: 0.74, largo: -0.18, talones: 0.24 },
  boardslideCajon: { alto: 0.74, largo: -0.04, talones: 0.24 },
  lipslideCajon: { alto: 0.78, largo: 0.04, talones: 0.24 },
  noseslide: { alto: 0.86, largo: 0.26, talones: 0.24 },
  tailslide: { alto: 0.84, largo: -0.28, talones: 0.24 }
};

// La de un apoyo. La de un truco hecho en Estudio viene escrita en él
export const caderaDe = apoyo => apoyo.cadera || CADERAS[apoyo.puesta];

/* Alturas de la cadera en lo demás. Sobre el piso: rodando, cargado, al soltarse del piso y al caer. En el aire, desde el centro de la
   tabla en lo más alto: con flip va más arriba, porque los pies le dejan espacio para girar. */
export const ALTO = { rueda: 0.93, carga: 0.655, pop: 0.98, cae: 0.87, aire: 0.63, aireConGiro: 0.72, aireAlSalir: 0.72 };

// Mientras empuja: [parte del impulso, sube o baja, a lo largo, hacia los talones, grados que se abre, cabeceo de la cadera]
export const IMPULSO = [
  [0, 0, -0.02, 0.10, 12, 0.22], [0.28, -0.075, 0.03, -0.05, 60, 0.30], [0.42, -0.070, -0.06, -0.05, 62, 0.28], [0.55, -0.040, 0.04, -0.05, 62, 0.26], [0.74, -0.045, 0.04, -0.02, 46, 0.24], [1, 0, -0.01, 0.10, 16, 0.22]
];
