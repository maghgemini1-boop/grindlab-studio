/* Todo lo que se puede ajustar de un truco de skate. El panel (comun/estudio/panel.js) dibuja un control por cada campo.
   Un campo: { clave, nombre, base, min, max, paso, unidad, puntas: [qué es menos, qué es más], ayuda, si(ficha): cuándo se muestra }.
   Largos en centímetros y ángulos en grados; ficha.js los pasa al motor. Una clave no cambia nunca: está en los archivos ya enviados. */
export const CLASES = [['piso', 'En el piso'], ['obstaculo', 'En un obstáculo'], ['manual', 'En equilibrio']];
const enPiso = f => f.clase === 'piso', arriba = f => f.clase === 'obstaculo', conApoyo = f => f.clase !== 'piso', salta = f => f.clase !== 'manual', gira = f => salta(f) && Boolean(f.flip || f.shove);
const num = (clave, nombre, base, min, max, paso, unidad, mas = {}) => ({ clave, nombre, base, min, max, paso, unidad, ...mas });
const op = (clave, nombre, base, opciones, mas = {}) => ({ tipo: 'opciones', clave, nombre, base, opciones, ...mas });

export const LUGARES = [['ledge', 'Cajón'], ['rail', 'Baranda'], ['down_ledge', 'Cajón en bajada'], ['down_rail', 'Baranda en bajada'], ['kink_ledge', 'Cajón con quiebre'], ['kink_rail', 'Baranda con quiebre']];
// Los gestos parten como una puesta de datos/puestas.js: al elegir uno, los pies se ponen ahí y después se corrigen
export const GESTOS = [['ollie', 'Raspar (ollie)'], ['kick', 'Patear por los talones (kick)'], ['heel', 'Patear por los dedos (heel)'], ['shove', 'Barrer la cola atrás (shove)'], ['shoveFs', 'Empujar la cola adelante (FS shove)'], ['varial', 'Barrer y patear (varial)'], ['tre', 'Cucharear y patear (360 flip)']];
export const PARTES = [['ejes', 'Los dos ejes'], ['ejeTras', 'Eje de atrás'], ['ejeDel', 'Eje de adelante'], ['ejeDelNariz', 'Eje de adelante y nariz'], ['vientre', 'El medio de la tabla'], ['nariz', 'La nariz'], ['cola', 'La cola']];
export const POSTURAS_ARRIBA = [['centro', 'Al centro'], ['cincoCero', 'Atrás (5-0)'], ['nosegrind', 'Adelante (nosegrind)'], ['crooked', 'Crooked'], ['smith', 'Smith'], ['feeble', 'Feeble'], ['boardslideCajon', 'Boardslide'], ['lipslideCajon', 'Lipslide'], ['noseslide', 'Noseslide'], ['tailslide', 'Tailslide'], ['manual', 'Manual']];

const pie = (letra, base) => [
  num(`${letra}A`, 'A lo largo', base[0], -42, 42, 0.5, 'cm', { puntas: ['cola', 'nariz'] }), num(`${letra}C`, 'A lo ancho', base[1], -10, 10, 0.5, 'cm', { puntas: ['talones', 'dedos'] }),
  num(`${letra}G`, 'Giro del pie', base[2], -60, 80, 1, '°', { puntas: ['a la cola', 'a la nariz'] })
];
const mano = (letra, quien) => [num(`${letra}X`, `${quien}: hacia afuera`, 0, -30, 30, 1, 'cm'), num(`${letra}Y`, `${quien}: hacia arriba`, 0, -40, 40, 1, 'cm'), num(`${letra}Z`, `${quien}: hacia adelante`, 0, -30, 30, 1, 'cm')];

export const GRUPOS = [
  { id: 'que', titulo: 'Qué hace la tabla', campos: [
    op('clase', 'Dónde pasa', 'piso', CLASES),
    num('flip', 'Flip', 0, -3, 3, 1, ' vueltas', { si: salta, puntas: ['heel', 'kick'] }),
    num('shove', 'Giro de la tabla (shove)', 0, -720, 720, 180, '°', { si: salta, puntas: ['backside', 'frontside'] }),
    num('cuerpo', 'Giro del cuerpo', 0, -360, 360, 180, '°', { si: enPiso, puntas: ['backside', 'frontside'] }),
    num('sube', 'Altura del salto', 100, 60, 170, 5, '%', { si: salta }),
    num('atrapa', 'Cuándo la atrapa', 82, 66, 88, 1, '%', { si: gira, puntas: ['antes', 'después'] }),
    num('libra', 'Aire entre pies y tabla', 16.5, 12, 26, 0.5, 'cm', { si: gira })
  ] },
  { id: 'apoyo', titulo: 'Cómo se apoya', si: arriba, campos: [
    op('en', 'Qué parte toca', 'ejes', PARTES),
    num('giro', 'Ángulo sobre el borde', 0, -180, 180, 1, '°', { puntas: ['cola al borde', 'nariz al borde'] }),
    num('cabeceo', 'Inclinación', 0, -40, 40, 1, '°', { puntas: ['baja la nariz', 'sube la nariz'] }),
    num('ladea', 'De lado', 0, -30, 30, 1, '°', { puntas: ['sube el lado de acá', 'baja el lado de acá'] }),
    num('altura', 'Altura sobre el borde', 0, -6, 10, 0.1, 'cm', { ayuda: 'En 0 la tabla se apoya sola.' }),
    num('pasa', 'Al subir, levanta', 0, -30, 30, 1, '°', { puntas: ['la cola', 'la nariz'] }),
    num('mece', 'Cuánto se mece', 0, 0, 6, 0.5, '°'), num('vira', 'Cuánto se tuerce', 0, 0, 8, 0.5, '°'),
    { tipo: 'varias', clave: 'spots', nombre: 'Dónde se puede', base: ['ledge', 'rail'], opciones: LUGARES }
  ] },
  { id: 'equilibrio', titulo: 'El equilibrio', si: f => f.clase === 'manual', campos: [num('manual', 'Cuánto sube la nariz', 14, 4, 26, 1, '°')] },
  { id: 'adelante', titulo: 'Pie de adelante, antes de saltar', si: salta, campos: [
    op('gesto', 'Qué hacen los pies', 'ollie', GESTOS, { ayuda: 'Al elegir, los dos pies se ponen como en ese truco.' }), ...pie('d', [8, 0, 15]),
    num('raspa', 'Raspa hacia la nariz', 17, 0, 26, 0.5, 'cm'), num('patea', 'Patada', 0, -20, 20, 0.5, 'cm', { si: gira, puntas: ['talones', 'dedos'] })
  ] },
  { id: 'atras', titulo: 'Pie de atrás, antes de saltar', si: salta, campos: [...pie('a', [-34.5, 0, 0]), num('barre', 'Barre la cola', 0, -18, 18, 0.5, 'cm', { puntas: ['talones', 'dedos'] })] },
  { id: 'arriba', titulo: 'Los pies arriba', si: conApoyo, campos: [
    op('puesta', 'Postura', 'centro', POSTURAS_ARRIBA, { ayuda: 'Al elegir, pies y cadera se ponen como en ese truco.' }),
    ...pie('D', [20, 0, 22]).map(c => ({ ...c, nombre: `Adelante: ${c.nombre.toLowerCase()}` })), ...pie('T', [-25, 0, 5]).map(c => ({ ...c, nombre: `Atrás: ${c.nombre.toLowerCase()}` }))
  ] },
  { id: 'peso', titulo: 'El peso arriba', si: conApoyo, campos: [
    num('cadAlto', 'Altura de la cadera', 80, 50, 98, 1, 'cm', { puntas: ['agachado', 'de pie'] }), num('cadLargo', 'Hacia dónde carga', 0, -40, 40, 1, 'cm', { puntas: ['cola', 'nariz'] }), num('cadTalones', 'Hacia los talones', 24, 0, 40, 1, 'cm')
  ] },
  { id: 'estilo', titulo: 'Estilo', campos: [
    num('agacha', 'Cuánto se agacha', 100, 60, 150, 1, '%'), num('abre', 'Pecho hacia el avance', 0, -40, 40, 1, '°'),
    num('inclina', 'Se echa hacia los dedos', 0, -30, 30, 1, '°', { si: conApoyo }), num('lado', 'Se ladea', 0, -30, 30, 1, '°', { si: conApoyo, puntas: ['cola', 'nariz'] }),
    num('cierra', 'Rodilla de adelante', 0, -30, 30, 1, '°', { puntas: ['cierra', 'abre'] }), num('brazos', 'Brazos abiertos', 100, 60, 140, 1, '%'), ...mano('n', 'Mano de adelante'), ...mano('c', 'Mano de atrás')
  ] }
];

/* Lo que se corrige a mano en un solo momento. Todos parten en 0: es lo que se suma a lo que el truco hace solo. Las claves son las que
   lee motor/toques.js. `por` pasa de lo que se ve a lo que usa el motor. */
const CM = 0.01;
const t = (clave, nombre, tope, paso, unidad, puntas, por = unidad === 'cm' ? CM : 1) => ({ clave, nombre, base: 0, min: -tope, max: tope, paso, unidad, puntas, por });
const piePor = l => [t(`${l}A`, 'A lo largo', 25, 0.5, 'cm', ['cola', 'nariz']), t(`${l}C`, 'A lo ancho', 25, 0.5, 'cm', ['talones', 'dedos']), t(`${l}Alto`, 'Altura', 30, 0.5, 'cm', ['', 'levanta']),
  t(`${l}Gira`, 'Giro', 90, 1, '°', ['a la cola', 'a la nariz']), t(`${l}Punta`, 'Punta', 50, 1, '°', ['baja', 'sube']), t(`${l}Ladea`, 'Tobillo', 40, 1, '°', ['adentro', 'afuera'])];
const manoPor = l => [t(`${l}Fuera`, 'Hacia afuera', 45, 1, 'cm', ['adentro', 'afuera']), t(`${l}Alto`, 'Altura', 60, 1, 'cm', ['baja', 'sube']), t(`${l}Frente`, 'Hacia el frente', 45, 1, 'cm', ['atrás', 'adelante'])];
export const ZONAS = [
  { id: 'tabla', titulo: 'Tabla', campos: [t('bAlto', 'Altura', 40, 0.5, 'cm', ['baja', 'sube']), t('bCabeceo', 'Inclinación', 60, 1, '°', ['baja la nariz', 'sube la nariz']), t('bLadea', 'De lado', 60, 1, '°', ['sube los dedos', 'baja los dedos']), t('bGira', 'Giro', 90, 1, '°', ['backside', 'frontside'])] },
  { id: 'adelante', titulo: 'Pie de adelante', campos: piePor('d') },
  { id: 'atras', titulo: 'Pie de atrás', campos: piePor('a') },
  { id: 'cuerpo', titulo: 'Cuerpo', campos: [t('cAlto', 'Altura de la cadera', 35, 0.5, 'cm', ['agacha', 'sube']), t('cLargo', 'Peso', 35, 0.5, 'cm', ['cola', 'nariz']), t('cTalones', 'Hacia los lados', 30, 0.5, 'cm', ['dedos', 'talones']),
    t('tInclina', 'Pecho: se echa', 50, 1, '°', ['talones', 'dedos']), t('tAbre', 'Pecho: gira', 60, 1, '°', ['a la cola', 'a la nariz']), t('tLadea', 'Pecho: se ladea', 40, 1, '°', ['cola', 'nariz'])] },
  { id: 'cabeza', titulo: 'Cabeza', campos: [t('kGira', 'Mira', 90, 1, '°', ['a la cola', 'a la nariz']), t('kBaja', 'Mirada', 45, 1, '°', ['sube', 'baja'])] },
  { id: 'nariz', titulo: 'Mano de adelante', campos: manoPor('mn') },
  { id: 'cola', titulo: 'Mano de atrás', campos: manoPor('mc') }
];

export const CAMPOS = GRUPOS.flatMap(g => g.campos), CONTROLES = ZONAS.flatMap(z => z.campos);
