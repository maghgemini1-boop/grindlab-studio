/* El catálogo. Agregar un truco = agregar una fila: el motor no conoce nombres.
   pies: la puesta antes del pop (datos/puestas.js). flip: vueltas, + kick, - heel. shove y cuerpo: grados, + frontside, - backside.
   libra: a qué distancia del centro de la tabla quedan las suelas mientras gira (si no se dice, 0,165 con flip y 0,150 con shove solo).
   apoyo: qué parte toca (`en`), con qué puesta de pies y cadera, y los ángulos. giro: + nariz hacia el obstáculo. cabeceo: + nariz arriba.
     cajon y baranda corrigen lo general; `y` es la altura del centro de la tabla sobre el canto. cuelga: la tabla cuelga hacia
     quien mira de frente, y en el cajón conviene verla desde el otro lado. miraNariz: la cámara va siempre por donde se llega, que es
     donde cuelga la nariz, aunque se vea la espalda: desde el otro lado un smith parece un feeble.
     ladea: grados que la tabla se echa de lado, + baja el canto por donde se llega.
     pasa: grados que levanta en el aire la punta que cruza el obstáculo, + la nariz, - la cola. mece y vira: cuánto se mueve
     mientras va apoyada, de cabeceo y de giro; solo en los que apoyan en un punto.
   spots: dónde se puede. spot y cara: dónde abre. fs y bs: lo que cambia según la cara, como el nivel.
   estilo: toques del cuerpo, todos opcionales. listo: ya se miró en regular y goofy; los demás solo se ven con ?borradores=1.
   FS o BS no se escribe en el nombre de los de obstáculo: se calcula. Los `id` no cambian nunca: van en enlaces y en lo guardado. */
const PISO = ['suelo'];
const RECTOS = ['ledge', 'rail', 'down_ledge', 'down_rail'], TODOS = [...RECTOS, 'kink_ledge', 'kink_rail'];
const CAJONES = ['ledge', 'down_ledge'], BARANDAS = ['rail', 'down_rail'];

export const TRUCOS = [
  { id: 'kickflip', nombre: 'Kickflip', familia: 'flips', nivel: 'intermedio', pies: 'kick', flip: 1, spots: PISO, spot: 'suelo', listo: true },
  { id: 'ollie', nombre: 'Ollie', familia: 'saltos', nivel: 'basico', pies: 'ollie', spots: PISO, spot: 'suelo', listo: true },
  { id: 'heelflip', nombre: 'Heelflip', familia: 'flips', nivel: 'intermedio', pies: 'heel', flip: -1, spots: PISO, spot: 'suelo', listo: true },
  { id: 'popShoveIt', nombre: 'Pop Shove-it', familia: 'saltos', nivel: 'basico', pies: 'shove', shove: -180, spots: PISO, spot: 'suelo', listo: true },
  { id: 'fsShoveIt', nombre: 'FS Shove-it', familia: 'saltos', nivel: 'basico', pies: 'shoveFs', shove: 180, spots: PISO, spot: 'suelo', listo: true },
  { id: 'varialKickflip', nombre: 'Varial Kickflip', familia: 'flips', nivel: 'intermedio', pies: 'varial', flip: 1, shove: -180, spots: PISO, spot: 'suelo', listo: true },
  { id: 'flip360', nombre: '360 Flip', familia: 'flips', nivel: 'avanzado', pies: 'tre', flip: 1, shove: -360, spots: PISO, spot: 'suelo', listo: true },
  { id: 'fs180', nombre: 'FS 180', familia: 'saltos', nivel: 'basico', pies: 'ollie', cuerpo: 180, spots: PISO, spot: 'suelo', listo: true },
  { id: 'bs180', nombre: 'BS 180', familia: 'saltos', nivel: 'basico', pies: 'ollie', cuerpo: -180, spots: PISO, spot: 'suelo', listo: true },
  {
    id: 'manual', nombre: 'Manual', familia: 'equilibrio', nivel: 'basico', pies: 'manual',
    apoyo: { en: 'ruedasTras', puesta: 'manual', cabeceo: 14 }, spots: PISO, spot: 'suelo', listo: true
  },
  {
    id: 'fiftyFifty', nombre: '50-50', familia: 'grinds', nivel: 'basico', pies: 'ollie',
    apoyo: { en: 'ejes', puesta: 'centro', cajon: { y: 0.069 }, baranda: { y: 0.057 } }, spots: TODOS, spot: 'ledge', cara: 'bs', listo: true
  },
  {
    id: 'boardslide', nombre: 'Boardslide', familia: 'slides', nivel: 'basico', pies: 'ollie',
    apoyo: { en: 'vientre', puesta: 'centro', giro: 90, cuelga: true, vira: 3, cajon: { y: 0.004, cabeceo: 16, puesta: 'boardslideCajon' }, baranda: { y: -0.008, pasa: 14, mece: 2 } },
    spots: TODOS, spot: 'rail', cara: 'bs', fs: { nivel: 'intermedio' }, listo: true
  },
  {
    id: 'fiveO', nombre: '5-0', familia: 'grinds', nivel: 'intermedio', pies: 'ollie',
    apoyo: { en: 'ejeTras', puesta: 'cincoCero', cabeceo: 14, mece: 2.5, cajon: { y: 0.119 }, baranda: { y: 0.106 } }, spots: TODOS, spot: 'rail', cara: 'fs', listo: true
  },
  {
    id: 'nosegrind', nombre: 'Nosegrind', familia: 'grinds', nivel: 'avanzado', pies: 'ollie',
    apoyo: { en: 'ejeDel', puesta: 'nosegrind', cabeceo: -14, mece: 2, cajon: { y: 0.119 }, baranda: { y: 0.106 } }, spots: RECTOS, spot: 'ledge', cara: 'bs', listo: true
  },
  {
    id: 'noseslide', nombre: 'Noseslide', familia: 'slides', nivel: 'basico', pies: 'ollie',
    apoyo: { en: 'nariz', puesta: 'noseslide', giro: 90, cuelga: true, pasa: 10, vira: 3, cajon: { y: 0.002 }, baranda: { y: -0.010 } }, spots: CAJONES, spot: 'ledge', cara: 'bs', fs: { nivel: 'intermedio' }, listo: true
  },
  {
    id: 'tailslide', nombre: 'Tailslide', familia: 'slides', nivel: 'intermedio', pies: 'ollie',
    apoyo: { en: 'cola', puesta: 'tailslide', giro: -90, cuelga: true, pasa: -12, vira: 3, cajon: { y: 0.002 }, baranda: { y: -0.010 } }, spots: CAJONES, spot: 'ledge', cara: 'bs', listo: true
  },
  {
    id: 'lipslide', nombre: 'Lipslide', familia: 'slides', nivel: 'intermedio', pies: 'ollie',
    apoyo: { en: 'vientre', puesta: 'centro', giro: -90, cuelga: true, vira: 3, cajon: { y: 0.005, cabeceo: -19, puesta: 'lipslideCajon' }, baranda: { y: -0.008, pasa: -14, mece: 2 } },
    spots: TODOS, spot: 'rail', cara: 'fs', bs: { nivel: 'avanzado' }, listo: true
  },
  {
    id: 'crooked', nombre: 'Crooked', familia: 'grinds', nivel: 'intermedio', pies: 'ollie',
    apoyo: { en: 'ejeDelNariz', puesta: 'crooked', giro: 35, cabeceo: -28, ladea: 10, cajon: { y: 0.164, pasa: 3 }, baranda: { y: 0.152 } }, spots: RECTOS, spot: 'ledge', cara: 'bs', fs: { nivel: 'avanzado' }, listo: true
  },
  {
    id: 'smith', nombre: 'Smith', familia: 'grinds', nivel: 'avanzado', pies: 'ollie',
    apoyo: { en: 'ejeTras', puesta: 'smith', giro: -35, cabeceo: -22, pasa: 10, cuelga: true, miraNariz: true, cajon: { y: -0.009 }, baranda: { y: -0.021 } }, spots: RECTOS, spot: 'rail', cara: 'bs', listo: true
  },
  {
    id: 'feeble', nombre: 'Feeble', familia: 'grinds', nivel: 'intermedio', pies: 'ollie',
    apoyo: { en: 'ejeTras', puesta: 'feeble', giro: 28, cabeceo: -6, pasa: 12, baranda: { y: 0.034 } }, spots: BARANDAS, spot: 'rail', cara: 'bs', listo: true
  }
];
