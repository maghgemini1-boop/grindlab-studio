/* Dónde se puede parar un rider en el Modo escena, en cada parque. x y z van en las coordenadas del parque (como en mapa.js) y mira es hacia
   dónde queda mirando (0 = +z); la altura del piso se calcula sola. muro: true = se apoya: x y z son un punto del muro y mira sale de él.
   Para agregar uno basta una línea; la prueba de lugares revisa que quepan dos y que no pisen nada. */
import * as THREE from 'three';
import { hayNovedad } from '../../../comun/base/novedades.js';
import { BANCA } from '../../../comun/parque/banca.js';
import { suelo } from '../../../comun/parque/medidas.js';
import { X, Z } from '../../../comun/parque/neon-nuevo/trazado.js';
import { mapaDe } from '../../../comun/parque/mapa.js';
import { lugaresDelParque, marcoDelParque, parque, ubicarParque } from '../../../comun/parque/parques.js';
import { buscarSendero } from '../../../comun/parque/senderos.js';
import { crearCaminata, despejarCamara, ESTILOS } from './caminata.js';

const PI = Math.PI;
export const LUGARES = {
  neon: [
    { id: 'muro', nombre: 'Muro del grafiti', x: BANCA.x + 0.22, z: -4.7, mira: -PI / 2, muro: true },
    { id: 'plaza', nombre: 'Centro de la plaza', x: -4.2, z: -9.5, mira: -PI / 2 },
    { id: 'quarter', nombre: 'Frente al quarter', x: -8, z: -16.8, mira: 0 },
    { id: 'escalera', nombre: 'Al pie de la escalera', x: 5.6, z: 5.4, mira: 0 },
    { id: 'arriba', nombre: 'Arriba, al borde', x: 2.2, z: -11.5, mira: -PI / 2 }
  ],
  azotea: [
    { id: 'muro', nombre: 'Muro de la plataforma', x: 3.6, z: 7.05, mira: 0, muro: true },
    { id: 'mirador', nombre: 'Mirador de la ciudad', x: -8, z: 16.4, mira: PI },
    { id: 'letrero', nombre: 'Muro con el nombre', x: -13.4, z: -17.6, mira: 0 },
    { id: 'arriba', nombre: 'Arriba de la plataforma', x: 0, z: 1, mira: 0 },
    { id: 'quarter', nombre: 'Frente al quarter', x: 20.5, z: -13.5, mira: 0 }
  ],
  subterraneo: [
    { id: 'muro', nombre: 'Muro de las tiendas', x: 7.12, z: 24.6, mira: -PI / 2, muro: true },
    { id: 'canal', nombre: 'Junto al canal', x: -6.3, z: 27.5, mira: PI / 2 },
    { id: 'calle', nombre: 'Al medio de la calle', x: 0.6, z: 30, mira: 0 },
    { id: 'escalera', nombre: 'Al pie de la escalera', x: 0.4, z: 21, mira: 0 },
    { id: 'plaza', nombre: 'Plaza de arriba', x: 5.2, z: -46, mira: -PI / 2 }
  ],
  neonNuevo: [
    { id: 'muro', nombre: 'Muro del grafiti', x: X(0.19), z: Z(25.0), mira: PI / 2, muro: true },
    { id: 'plaza', nombre: 'Centro del parque', x: X(21.6), z: Z(27.6), mira: 0 },
    { id: 'tuberia', nombre: 'En la media tubería', x: X(8.5), z: Z(9.6), mira: 0 },
    { id: 'bowl', nombre: 'Al borde del bowl', x: X(16.2), z: Z(30.5), mira: PI / 2 },
    { id: 'arriba', nombre: 'Arriba, al borde', x: X(46), z: Z(14.8), mira: 0 }
  ]
};
export const lugaresDe = (id = parque.id) => (hayNovedad('escena') ? LUGARES[id] || [] : []);
export const lugarDe = id => lugaresDe().find(l => l.id === id) || null;

const _p = new THREE.Vector3();
/* Del plano del parque a la escena. El parque queda acomodado como para la banca, así no se mueve al ir de un lugar a otro.
   giro: radianes que se suman a hacia dónde mira (apoyado en un muro, no) */
export function sitioEn({ x, z, mira, muro = false }, giro = 0) {
  ubicarParque('descanso');
  const marco = marcoDelParque();
  _p.set(x, 0, z);
  let gira = 0;
  if (marco) { _p.applyMatrix4(marco); gira = new THREE.Vector3(0, 0, 1).transformDirection(marco); gira = Math.atan2(gira.x, gira.z); }
  const hacia = mira + gira + (muro ? 0 : giro);
  // El piso se mide un paso más adelante: el borde del muro cuenta como muro
  const paso = muro ? 0.45 : 0, y = suelo.altura(_p.x + Math.sin(hacia) * paso, _p.z + Math.cos(hacia) * paso);
  return { x: _p.x, y, z: _p.z, mira: hacia, tipo: muro ? 'muro' : 'pie' };
}

// La banca también es un lugar de donde salir o adonde llegar
const puntoDeBanca = () => { const l = lugaresDelParque(); return l ? { ...l.descanso, muro: true } : { x: BANCA.x, z: BANCA.z, mira: BANCA.mira, muro: true }; };
// Dónde parte, ya en la escena
export const sitioDeSalida = l => ({ ...sitioEn(afuera(l || puntoDeBanca())), tipo: 'pie' });
// Junto a un muro o a la banca, camina desde un paso más afuera
const afuera = l => (l.muro ? { x: l.x + Math.sin(l.mira) * 0.9, z: l.z + Math.cos(l.mira) * 0.9, mira: l.mira } : l);
/* De un lugar a otro del parque; sin lugar, es la banca. dos: si van dos juntos. Devuelve la caminata, o null si no hay por dónde.
   Dos: hombro con hombro, así que el sendero busca más espacio, y si no lo hay pasan igual por donde quepa uno */
export function caminoEntre(a, b, { dos = false, escaleras = true, rodando = false, estilo = 'relajado', pierna = 1 } = {}) {
  ubicarParque('descanso');
  const mapa = mapaDe(parque.id, lugaresDelParque()), sale = afuera(a || puntoDeBanca()), llega = afuera(b || puntoDeBanca());
  if (Math.hypot(sale.x - llega.x, sale.z - llega.z) < 1.5) return null;
  const puntos = (dos && buscarSendero(mapa, sale, llega, { ancho: 0.95, escaleras })) || buscarSendero(mapa, sale, llega, { escaleras });
  if (!puntos) return null;
  const m = marcoDelParque(), marco = { x: 0, y: 0, z: 0, giro: 0 };
  if (m) { _p.set(0, 0, 1).transformDirection(m); Object.assign(marco, { giro: Math.atan2(_p.x, _p.z), x: m.elements[12], y: m.elements[13], z: m.elements[14] }); }
  const camino = crearCaminata({ puntos, alFinal: llega.mira, altura: mapa.altura, marco, estilo: ESTILOS[estilo], veloz: rodando ? ESTILOS[estilo].rueda : ESTILOS[estilo].veloz * Math.sqrt(pierna) }); // con piernas más largas, pasos más largos
  camino.luz = llega.mira + marco.giro;
  const [x0, x1, z0, z1] = mapa.vista;
  camino.despejar = toma => despejarCamara(camino, { ...toma, tapa: (x, z, y) => x < x0 || x > x1 || z < z0 || z > z1 || mapa.tope(x, z, 0.15) > y });
  // Dónde poner una cámara quieta que los vea pasar: al costado del tramo que se va a grabar, sin nada entre medio
  camino.miradorPara = segundos => {
    const t = Math.min(camino.llega, segundos) * 0.55, c = camino.cuerpo(t), y = mapa.altura(c.x, c.z);
    for (const d of [5.6, 4.8, 6.4, 4, 3.2]) for (const a of [0.75, -0.75, 1.15, -1.15, 0.4, -0.4, 1.6, -1.6, 2.2, -2.2]) {
      const x = c.x + Math.sin(c.mira + a) * d, z = c.z + Math.cos(c.mira + a) * d;
      if (!mapa.libre(x, z, 0.4) || Math.abs(mapa.altura(x, z) - y) > 0.5) continue;
      if (![0.25, 0.5, 0.75].every(u => mapa.tope(x + (c.x - x) * u, z + (c.z - z) * u) < y + 1)) continue;
      return camino.aEscena({ x, z, y: mapa.altura(x, z) + 1.35, mira: 0 });
    }
    return null;
  };
  return camino;
}
