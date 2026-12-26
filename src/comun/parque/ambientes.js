// Ambientes de luz del parque: cada uno define cielo, bruma, luces y reflejos
import { ciudad } from './ciudad.js';
import { filo } from '../avatar/cel.js';
import {
  crearReflejos, fillLight, hemiLight, keyLight, neonMagentaLight, pintarCielo, renderer, rimLight, scene
} from './escena.js';

// Focos que se ven reflejados: [x, y, radio, color al centro, color al medio]
const foco = (x, y, r, rgb, a, b) => [x, y, r, `rgba(${rgb},${a})`, `rgba(${rgb},${b})`];

export const AMBIENTES = {
  neon: {
    nombre: 'Neón', muestra: 'linear-gradient(160deg, #081022, #0b5f74 55%, #a3258f)',
    exposicion: 1.22, bruma: [0x060811, 0.0175], hemi: [0x7aa2d8, 0x160f24, 1.95], principal: [0xdbeafe, 4.34], contraluz: [0x00e5ff, 3.30],
    lateral: [0xe838ff, 28], relleno: [0x00e5ff, 22], ciudad: { tinte: 0xffffff, brillo: 1 },
    cielo: { cielo: [[0, '#02040a'], [0.36, '#081022'], [0.49, '#161b30'], [0.53, '#1e152c'], [0.60, '#070910'], [1, '#04050a']], colorNubes: ['rgba(0,229,255,0.06)', 'rgba(217,70,239,0.06)', 'rgba(148,163,184,0.05)'] },
    reflejos: {
      cielo: [[0, '#03050c'], [0.34, '#091124'], [0.47, '#161b33'], [0.52, '#1a1226'], [0.58, '#0b0e18'], [1, '#04060a']],
      focos: [
        [240, 130, 115, 'rgba(224,242,254,0.95)', 'rgba(56,189,248,0.45)'], [760, 140, 110, 'rgba(241,245,249,0.90)', 'rgba(129,140,248,0.40)'],
        [140, 235, 130, 'rgba(0,229,255,0.95)', 'rgba(0,229,255,0.32)'], [460, 225, 135, 'rgba(255,46,147,0.92)', 'rgba(217,70,239,0.34)'],
        [680, 230, 125, 'rgba(168,85,247,0.85)', 'rgba(99,102,241,0.30)'], [900, 240, 115, 'rgba(255,82,82,0.80)', 'rgba(245,158,11,0.28)']
      ]
    }
  },
  noir: { // casi sin color: luz blanca dura, sombras profundas y un solo acento rojo
    nombre: 'Noir', muestra: 'linear-gradient(160deg, #050506, #6f7680 60%, #a3142a)',
    exposicion: 1.12, bruma: [0x0b0c0f, 0.0210], hemi: [0xa9b2c0, 0x0c0c10, 1.05], principal: [0xfff6e6, 6.4], contraluz: [0xdfe8f5, 3.6],
    lateral: [0xff2438, 20], relleno: [0xc3cedb, 9], ciudad: { tinte: 0xb4b8c0, brillo: 0.9, neon: 0xffb0a6 },
    cielo: { cielo: [[0, '#040405'], [0.36, '#0d0e11'], [0.49, '#26282d'], [0.53, '#2b2427'], [0.60, '#0a0a0c'], [1, '#050506']], colorNubes: ['rgba(200,205,215,0.07)', 'rgba(255,60,70,0.05)', 'rgba(160,165,175,0.07)'] },
    reflejos: {
      cielo: [[0, '#050506'], [0.34, '#121317'], [0.47, '#24262b'], [0.52, '#221a1d'], [0.58, '#0d0d10'], [1, '#050506']],
      focos: [foco(240, 130, 115, '255,250,240', 1, 0.42), foco(760, 140, 110, '235,240,248', 0.85, 0.34), foco(460, 228, 120, '255,36,56', 0.9, 0.28), foco(900, 236, 110, '230,235,245', 0.7, 0.22)]
    }
  },
  ocaso: { // último sol entre los edificios
    nombre: 'Ocaso', muestra: 'linear-gradient(170deg, #2a1846, #c2416a 55%, #ff9d4d)',
    exposicion: 1.22, bruma: [0x4a2338, 0.0125], hemi: [0xffc4a8, 0x4a2a55, 3.0], principal: [0xffc48f, 6.6], contraluz: [0xff7f86, 3.8],
    lateral: [0xff4d9a, 20], relleno: [0xff9a4a, 16], ciudad: { tinte: 0xff9d86, brillo: 0.86, fachada: 5 },
    cielo: { cielo: [[0, '#1a1236'], [0.26, '#3b1f52'], [0.40, '#8f3560'], [0.485, '#f0744f'], [0.52, '#ffb060'], [0.56, '#5b2a40'], [1, '#1a0f1c']], colorNubes: ['rgba(255,140,90,0.22)', 'rgba(120,50,110,0.24)', 'rgba(255,190,130,0.16)'] },
    reflejos: {
      cielo: [[0, '#22163f'], [0.30, '#5a2a5e'], [0.46, '#d8654f'], [0.52, '#ffab5e'], [0.58, '#3f2036'], [1, '#160d18']],
      focos: [foco(300, 232, 190, '255,180,90', 1, 0.5), foco(240, 130, 110, '255,210,170', 0.7, 0.3), foco(700, 230, 130, '255,80,140', 0.8, 0.3)]
    }
  },
  luna: { // la más clara: ideal para estudiar los pies
    nombre: 'Luna clara', muestra: 'linear-gradient(160deg, #122448, #6f93c9 60%, #e6efff)',
    exposicion: 1.34, bruma: [0x1a2742, 0.0105], hemi: [0xb6cef5, 0x28314a, 2.9], principal: [0xf1f6ff, 5.6], contraluz: [0xa8ccff, 2.8],
    lateral: [0xa99bff, 12], relleno: [0xa5d3ff, 15], ciudad: { tinte: 0xb4ccff, brillo: 0.92, fachada: 3.6 },
    cielo: { estrellas: 260, cielo: [[0, '#0a1530'], [0.36, '#16294f'], [0.49, '#2f4a78'], [0.53, '#34456b'], [0.60, '#121a2c'], [1, '#0a0f1b']], colorNubes: ['rgba(170,200,255,0.08)', 'rgba(140,150,220,0.07)', 'rgba(210,225,255,0.06)'] },
    reflejos: {
      cielo: [[0, '#101d3d'], [0.34, '#22386a'], [0.47, '#3c5a8c'], [0.52, '#33456a'], [0.58, '#141d30'], [1, '#0a101d']],
      focos: [foco(240, 110, 130, '245,250,255', 1, 0.5), foco(760, 140, 110, '200,220,255', 0.8, 0.36), foco(460, 228, 120, '170,150,255', 0.7, 0.26), foco(140, 235, 120, '120,210,255', 0.8, 0.28)]
    }
  }
};

export const ambiente = { id: 'neon', hemi: AMBIENTES.neon.hemi[2] };
const reflejosListos = {}; // se calculan la primera vez que se elige cada ambiente
/* Olvida reflejos ya calculados: los de un parque que se suelta, o todos si la gráfica se perdió
   (en ese caso su contenido ya no existe y no hay nada que liberar) */
export function olvidarReflejos(parqueId) {
  Object.keys(reflejosListos).forEach(clave => {
    if (parqueId && !clave.startsWith(parqueId + '-')) return;
    if (parqueId) reflejosListos[clave].userData.liberar();
    delete reflejosListos[clave];
  });
}
/* Al abrir se elige ambiente varias veces (el de siempre, el del parque, el que guardaste): los reflejos, que son lo
   más caro, se calculan una sola vez, cuando ya se sabe cuál es */
let conReflejos = false, reflejosDe = null;
function reflejar() {
  const { clave, datos } = reflejosDe;
  scene.environment = reflejosListos[clave] ||= crearReflejos(datos);
}
export function encenderReflejos() {
  conReflejos = true;
  reflejar();
}
let otroParque = null;     // un parque puede traer su propia versión de cada ambiente

export function ponerAmbiente(id, parque = otroParque) {
  otroParque = parque;
  ambiente.id = AMBIENTES[id] ? id : 'neon';
  const a = parque ? parque.ambientes[ambiente.id] : AMBIENTES[ambiente.id];
  ambiente.hemi = a.hemi[2]; // la intensidad final la pone applyQuality, según la calidad
  renderer.toneMappingExposure = a.exposicion;
  scene.background.setHex(a.bruma[0]);
  scene.fog.color.setHex(a.bruma[0]);
  scene.fog.density = a.bruma[1];
  hemiLight.color.setHex(a.hemi[0]);
  hemiLight.groundColor.setHex(a.hemi[1]);
  [[keyLight, a.principal], [rimLight, a.contraluz], [neonMagentaLight, a.lateral], [fillLight, a.relleno]].forEach(([luz, [color, fuerza]]) => {
    luz.color.setHex(color);
    luz.intensity = fuerza;
  });
  filo.value.setHex(a.contraluz[0]); // el canto iluminado del patinador sale del mismo color que el contraluz
  if (!parque) pintarCielo(a.cielo);
  reflejosDe = { clave: (parque ? parque.id + '-' : '') + ambiente.id, datos: a.reflejos };
  if (conReflejos) reflejar();
  if (parque) parque.pintar(a);
  else ciudad.pintar(a.ciudad);
}
ponerAmbiente('neon');
