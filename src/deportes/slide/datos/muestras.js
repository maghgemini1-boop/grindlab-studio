/* De dónde se parte en Estudio. No son trucos: son posturas neutras para que nadie empiece con la pantalla vacía. Los trucos los hacen los
   riders. Lo que no se dice va como en comun/patines/estudio/campos.js. */
const FRENA = { clase: 'derrape', giro: 90, cadInclina: 30, torInclina: 26, torLadea: 0, cabBaja: 14 };
export const MUESTRAS = [
  { id: 'muestraParalelo', nombre: 'Los dos patines en paralelo', detalle: 'Atravesados, con el peso atrás', tipo: 'dosPies', ficha: { ...FRENA, iZ: -13, dZ: 17, iLadea: 20, dLadea: -20, cadZ: -24, cadX: -14, cadAlto: 76 } },
  { id: 'muestraUnoAdelante', nombre: 'Un patín adelante y el otro atrás', detalle: 'Agachado sobre el de atrás, frena el de adelante', tipo: 'dosPies', ficha: { ...FRENA, iZ: -20, dZ: 44, iLadea: 14, dLadea: -30, cadZ: -24, cadX: -12, cadAlto: 62, iRod: 6 } },
  { id: 'muestraUnPie', nombre: 'Un patín apoyado y el otro en el aire', detalle: 'Para partir los de un solo pie', tipo: 'unPie', ficha: { ...FRENA, iZ: 0, iLadea: 24, dApoya: 'no', dZ: 40, dY: 20, dPunta: 6, cadZ: -22, cadX: -12, cadAlto: 70 } }
];
