/* Lo que se lee de cada truco. frase: una línea en la lista. nota: qué es, en dos líneas, para quien no conoce el skate.
   tambien: otras formas de buscarlo, y cómo se escribe de oído.
   Dónde va cada pie no se escribe aquí: sale de datos/puestas.js (ver interfaz/pies-en-palabras.js). */
export const TEXTOS = {
  kickflip: { frase: 'La tabla da una vuelta bajo los pies.', nota: 'Saltas y la tabla da una vuelta completa sobre sí misma, girando hacia tus talones. La atrapas en el aire y caes rodando.', tambien: 'kick flip kf quicflip kikflip' },
  ollie: { frase: 'El salto con la tabla pegada a los pies.', nota: 'El salto base del skate: golpeas la cola contra el piso y el pie de adelante sube raspando hasta nivelar la tabla.', tambien: 'oli olie salto saltar' },
  heelflip: { frase: 'Como el kickflip, pero gira hacia el otro lado.', nota: 'La tabla da una vuelta completa sobre sí misma, girando hacia tus dedos. La patada se da con el talón.', tambien: 'heel flip hilflip jilflip talon' },
  popShoveIt: { frase: 'La tabla gira media vuelta, plana, por detrás de ti.', nota: 'La tabla gira media vuelta como un reloj, sin voltearse, y tú no giras. La cola pasa por tu espalda.', tambien: 'shuvit shovit chovit bs backside popshove' },
  fsShoveIt: { frase: 'La tabla gira media vuelta, plana, por delante de ti.', nota: 'FS es frontside. La tabla gira media vuelta como un reloj, sin voltearse, y tú no giras. La cola pasa por delante de ti.', tambien: 'frontside front shuvit shovit chovit pop' },
  varialKickflip: { frase: 'Un kickflip y un pop shove-it al mismo tiempo.', nota: 'En el mismo salto, la tabla da una vuelta sobre sí misma y además gira media vuelta plana.', tambien: 'varial flip' },
  flip360: { frase: 'Un kickflip mientras la tabla gira una vuelta entera.', nota: 'En el mismo salto, la tabla da una vuelta sobre sí misma y otra completa, plana. El pie de atrás hace casi todo el trabajo.', tambien: 'tre flip trey three sixty 3 flip 360 kickflip' },
  fs180: { frase: 'Tú y la tabla giran media vuelta, de pecho.', nota: 'FS es frontside: un ollie en que giras media vuelta mostrando el pecho hacia adelante. Sales en fakie: rodando hacia atrás.', tambien: 'frontside front one eighty media vuelta ollie' },
  bs180: { frase: 'Tú y la tabla giran media vuelta, de espalda.', nota: 'BS es backside: un ollie en que giras media vuelta mostrando la espalda hacia adelante. Sales en fakie: hacia atrás.', tambien: 'backside back one eighty media vuelta ollie' },
  manual: { frase: 'Rodar solo con las ruedas de atrás.', nota: 'Levantas la nariz y ruedas en equilibrio sobre las ruedas de atrás, sin que la cola toque el piso.', tambien: 'wheelie willy caballito dos ruedas' },
  fiftyFifty: { frase: 'Los dos ejes sobre el borde.', nota: 'El grind más básico: los dos ejes van montados en el borde y la tabla avanza derecha.', tambien: 'fifty fifti cincuenta' },
  boardslide: { frase: 'La tabla cruzada, deslizando por el medio.', nota: 'La tabla queda atravesada y se desliza con la madera del medio, entre los dos ejes. La nariz pasa primero por encima.', tambien: 'board slide bordslide borslide' },
  fiveO: { frase: 'Solo el eje de atrás, con la nariz arriba.', nota: 'Apoyas el eje de atrás y llevas la nariz levantada, como un manual sobre el borde.', tambien: 'five o faivo cinco cero' },
  nosegrind: { frase: 'Solo el eje de adelante, con la cola arriba.', nota: 'Apoyas el eje de adelante y llevas la cola levantada, con el peso cargado adelante.', tambien: 'nose grind nousgrind nariz' },
  noseslide: { frase: 'La nariz sobre el borde y la tabla cruzada.', nota: 'La tabla queda atravesada y se desliza sobre la nariz, con el resto colgando afuera.', tambien: 'nose slide nouslide nariz' },
  tailslide: { frase: 'La cola sobre el borde y la tabla cruzada.', nota: 'La tabla queda atravesada y se desliza sobre la cola, con el resto colgando afuera.', tambien: 'tail slide teilslide cola' },
  lipslide: { frase: 'Como el boardslide, pero la cola pasa primero.', nota: 'La cola cruza por encima del borde y la tabla se desliza atravesada, entre los dos ejes.', tambien: 'lip slide' },
  crooked: { frase: 'El eje de adelante, con la tabla en diagonal.', nota: 'Apoyas el eje de adelante y la nariz contra el borde, con la tabla en diagonal y la cola arriba.', tambien: 'crooks crook krooked k-grind crucked' },
  smith: { frase: 'El eje de atrás, con la nariz colgando.', nota: 'Apoyas el eje de atrás y la nariz cuelga por fuera, más abajo que el borde. La pierna de adelante va más estirada.', tambien: 'smit' },
  feeble: { frase: 'El eje de atrás, con la nariz al otro lado.', nota: 'Apoyas el eje de atrás y la nariz cruza por encima de la baranda hacia el otro lado.', tambien: 'fibel fible' }
};

export const TIPOS = {
  todos: 'Toca uno para verlo.', saltos: 'La tabla sube contigo.', flips: 'La tabla se da vuelta en el aire.',
  equilibrio: 'Rodar en dos ruedas.', grinds: 'Los ejes rozan el borde y sacan chispas.', slides: 'La madera se desliza sobre el borde.'
};
// [nombre, en pocas palabras, qué quiere decir]
export const CARAS = {
  fs: ['Frontside (FS)', 'De pecho', 'Llegas con el pecho hacia el obstáculo.'],
  bs: ['Backside (BS)', 'De espalda', 'Llegas con la espalda hacia el obstáculo.']
};
export const POSTURAS = { 1: ['Regular', 'Pie izquierdo adelante'], '-1': ['Goofy', 'Pie derecho adelante'] };
export const CUAL_ERES = '¿No sabes cuál eres? El pie con que te deslizarías por un piso resbaloso va adelante. El truco es el mismo, en espejo.';
export const GLOSARIO = [
  ['Nariz y cola', 'Las puntas de la tabla: la de adelante y la de atrás.'], ['Lija', 'La cubierta áspera que agarra los pies.'], ['Ejes', 'Los fierros que sostienen las ruedas.'],
  ['Tornillos', 'Sujetan los ejes y se ven desde arriba: sirven de guía para poner los pies.'], ['Pop', 'El golpe de la cola contra el piso que levanta la tabla.'], ['Grind', 'Rozar un borde con los ejes.'],
  ['Slide', 'Deslizarse sobre la madera de la tabla.'], ['Frontside (FS)', 'Con el pecho hacia el obstáculo, o hacia donde giras.'], ['Backside (BS)', 'Con la espalda hacia el obstáculo, o hacia donde giras.'],
  ['Regular y Goofy', 'Con el pie izquierdo o con el derecho adelante.'], ['Fakie', 'Rodar hacia atrás.'], ['Cajón y baranda', 'Un bloque de cemento con canto, y un tubo de fierro.']
];
