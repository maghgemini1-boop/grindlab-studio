/* De dónde se parte en Estudio. No son trucos: son posturas neutras para que nadie empiece con la pantalla vacía. Los trucos los hacen los
   riders. Lo que no se dice va como en comun/patines/estudio/campos.js. */
export const MUESTRAS = [
  { id: 'muestraAtravesado', nombre: 'Los dos patines atravesados', detalle: 'De frente al borde, sobre los tacos', tipo: 'slides', ficha: { giro: 90, iZ: -20, dZ: 20, cadX: -14, torInclina: 24, cadInclina: 28 } },
  { id: 'muestraDerecho', nombre: 'Los dos patines derechos', detalle: 'Uno delante del otro, sobre los ejes', tipo: 'grinds', ficha: { giro: 0, iZ: -19, dZ: 19, cadX: 0, cadAlto: 82, cadZ: -4 } },
  { id: 'muestraUnPie', nombre: 'Un patín apoyado y el otro en el aire', detalle: 'Para partir los de un solo pie', tipo: 'grinds', ficha: { giro: 90, iZ: -2, dZ: 34, dX: -6, dApoya: 'no', dY: 22, dPunta: 8, cadX: -12, cadZ: 0, torInclina: 26, cadInclina: 28 } },
  { id: 'muestraSalto', nombre: 'Un salto', detalle: 'En el piso, sin giro', tipo: 'saltos', ficha: { clase: 'piso' } }
];
