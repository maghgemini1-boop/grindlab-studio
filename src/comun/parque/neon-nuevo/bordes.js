/* Los bordes (copings) de Neon nuevo donde se desliza, cada uno como una línea continua vista desde arriba. Un truco puede ir en cualquier punto de su
   línea, en un sentido o en el otro. Aquí se dice por dónde pasa cada línea y qué parte le toca a cada botón del grupo Quarters y del grupo Bowl.
   No dibuja ni sabe de poses: cómo se sube y se baja está en patin-agresivo/motor/coping.js. */
import { DECK_H, LEDGE_WIDTH } from '../medidas.js';
import { ABAJO, ANCHO, ARRIBA, bowlEn, BOWL, FONDO, largoDe, PIE, puntaDelBowl, RAMPA, tuboEn, TUBO, X, Z } from './trazado.js';

const PI = Math.PI, H = PI / 2;
/* tramos: [metros, radio]; radio 0 = recto. Todas doblan hacia el mismo lado, porque el patinador va siempre por dentro. La línea corre de modo que la
   tarima queda en (cos h, -sin h). Más allá de las puntas sigue derecho; si es cerrada, da la vuelta. */
function linea(x, z, h, tramos, datos) {
  const largo = tramos.reduce((s, [m]) => s + m, 0), partes = [];
  let s = 0;
  for (const [m, r] of tramos) {
    partes.push({ s, m, r, x, z, h });
    if (r) { const g = -m / r, cuerda = 2 * r * Math.sin(m / r / 2); x += Math.sin(h + g / 2) * cuerda; z += Math.cos(h + g / 2) * cuerda; h += g; } else { x += Math.sin(h) * m; z += Math.cos(h) * m; }
    s += m;
  }
  const en = (donde, out = {}) => {
    const v = datos.cerrada ? Math.floor(donde / largo) : 0, d = donde - v * largo;
    let p = partes[0];
    for (const q of partes) if (d >= q.s) p = q;
    const u = d - p.s, recto = !p.r || u < 0, m = recto ? u : Math.min(u, p.m), sobra = recto ? 0 : u - m, g = recto ? 0 : -m / p.r, cuerda = recto ? m : 2 * p.r * Math.sin(m / p.r / 2);
    out.h = p.h + g - v * PI * 2;
    out.x = p.x + Math.sin(p.h + g / 2) * cuerda + Math.sin(p.h + g) * sobra; out.z = p.z + Math.cos(p.h + g / 2) * cuerda + Math.cos(p.h + g) * sobra;
    return out;
  };
  return { ...datos, largo, en };
}
const canto = alto => PIE - largoDe(alto); // canto: del muro al coping
const { esquina: e, abajo, termina, terminaAbajo } = TUBO, rt = e + largoDe(TUBO.alto), arcoT = rt * H, pared = abajo - PIE - 2 * e, ct = PIE + e;
const { x: bx, z: bz, ancho: ba, largo: bl, esquina: br } = BOWL, arcoB = br * H, corto = ba - 2 * br, recto = bl - 2 * br;
const dentroDe = (x, z, x0, x1, z0, z1) => x > X(x0) && x < X(x1) && z > Z(z0) && z < Z(z1);
/* superficie(x, z): cuánto se ha metido en la curva y hacia dónde sube. cabe(x, z): si ahí, en lo plano, se puede andar */
const plana = (z0, s) => (x, z) => ({ fondo: s * (z - Z(z0)), nx: 0, nz: s });
export const LINEAS = {
  tubo: linea(X(terminaAbajo), Z(abajo + largoDe(TUBO.alto)), -H, [[terminaAbajo - ct, 0], [arcoT, rt], [pared, 0], [arcoT, rt], [termina - ct, 0]],
    { alto: TUBO.alto, base: 0, superficie: tuboEn, cabe: (x, z) => dentroDe(x, z, 3.3, 28.2, 2.5, 17) && !dentroDe(x, z, 0, ct + 0.55, 0, ct + 0.55) && !dentroDe(x, z, 0, ct + 0.55, abajo - e - 0.55, 30) }),
  adelante: linea(X(ANCHO), Z(FONDO - canto(ABAJO.alto)), -H, [[ABAJO.x1 - ABAJO.x0, 0]],
    { alto: ABAJO.alto, base: 0, superficie: plana(FONDO - PIE, 1), cabe: (x, z) => dentroDe(x, z, 15, 55.2, 26.9, 38) }),
  arriba: linea(X(ARRIBA.x0), Z(canto(1.5)), H, [[ANCHO - ARRIBA.x0, 0]],
    { alto: 1.5, base: DECK_H, superficie: plana(PIE, -1), cabe: (x, z) => dentroDe(x, z, ARRIBA.x0 + 0.6, 55.2, 2, RAMPA.z1 - 0.9) }),
  bowl: linea(X(bx), Z(bz - bl / 2), H, [[corto / 2, 0], [arcoB, br], [recto, 0], [arcoB, br], [corto, 0], [arcoB, br], [recto, 0], [arcoB, br], [corto / 2, 0]],
    { alto: BOWL.hondo, base: -BOWL.hondo, cerrada: true, superficie: bowlEn, cabe: () => true, conecta: puntaDelBowl })
};
/* Qué parte de la línea le toca a cada botón: donde queda el medio del truco, en metros. fijo: el punto de Estudio, siempre el mismo.
   En la media tubería el pie de las esquinas es muy cerrado, y si despega ahí sube echado hacia atrás: por eso van es para un sentido y vuelta para el
   otro (si no está, da lo mismo). Una punta abierta necesita MARGEN metros de borde a cada lado para subir y para bajar. */
const MARGEN = 8.2, a1 = terminaAbajo - ct, p0 = a1 + arcoT, p1 = p0 + pared, b0 = p1 + arcoT, L = LINEAS, lado = corto / 2 + arcoB, media = L.bowl.largo / 2;
const SUBE = 5.95; // del medio del truco a donde despega
export const PARTES = {
  q_adelante: { linea: 'adelante', fijo: L.adelante.largo / 2 - 1.5, van: [[MARGEN, L.adelante.largo - MARGEN]] },
  q_atras: { linea: 'tubo', fijo: b0 + 10.2, van: [[b0 + 7.6, L.tubo.largo - MARGEN]] },
  q_arriba: { linea: 'arriba', fijo: L.arriba.largo / 2, van: [[MARGEN, L.arriba.largo - MARGEN]] },
  q_pared: { linea: 'tubo', fijo: p0 + SUBE, van: [[p0 + SUBE, p1 - 3.95]], vuelta: [[p0 + 3.95, p1 - SUBE]] },
  q_esquina: { linea: 'tubo', fijo: p1 + arcoT / 2, van: [[p1 - 1.5, p1 + SUBE], [MARGEN, a1 + SUBE]], vuelta: [[b0 - SUBE, b0 + 1.5], [MARGEN, p0 + 1.5]] },
  bowl_curva: { linea: 'bowl', fijo: lado - arcoB / 2, van: [[-lado + 0.4, lado - 0.4], [media - lado + 0.4, media + lado - 0.4]] },
  bowl_recto: { linea: 'bowl', fijo: lado + recto / 2, van: [[lado, lado + recto], [media + lado, media + lado + recto]] }
};
const ALTO_DE_TRUCO = 0.532; // altura de la tarima en las coordenadas del truco: el coping queda donde va el canto del cajón
// El punto fijo para el otro sentido: el mismo, contado desde la otra punta de lo que le toca
const espejo = id => { const { fijo, van: [[a]], vuelta: [[, b]] } = PARTES[id]; return b - (fijo - a); };
/* El lugar de un truco: s es el punto de la línea y sentido, 1 si la recorre hacia adelante (se entra por la izquierda) o -1. Lo usa parques.js para
   acomodar el parque, igual que con los demás spots */
export function lugarDeRampa(id, sentido, s = sentido < 0 && PARTES[id].vuelta ? espejo(id) : PARTES[id].fijo) {
  const l = LINEAS[PARTES[id].linea], { x, z, h } = l.en(s), adentro = LEDGE_WIDTH / 2, tope = l.base + l.alto;
  return { x: x + Math.cos(h) * adentro, z: z - Math.sin(h) * adentro, mira: h + (sentido < 0 ? PI : 0), y: tope - ALTO_DE_TRUCO, baja: l.alto - ALTO_DE_TRUCO, alto: l.alto, nivel: Math.max(0, l.base), linea: l, s, sentido, conecta: l.conecta };
}
export const puntosDe = (id, sentido) => (sentido < 0 && PARTES[id].vuelta) || PARTES[id].van;
// Un punto cualquiera de lo que le toca. azar(a, b)
export function puntoAlAzar(id, sentido, azar) {
  const van = puntosDe(id, sentido), total = van.reduce((v, [a, b]) => v + b - a, 0);
  let d = azar(0, total);
  for (const [a, b] of van) { if (d <= b - a) return a + d; d -= b - a; }
  return van[0][0];
}
