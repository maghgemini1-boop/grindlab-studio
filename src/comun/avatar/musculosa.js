// Musculosa: frente y espalda de una pieza, con tirantes que nacen del mismo cuerpo de la prenda
import { parkaTrimMat, teeStrapMat } from './materiales.js';
import { ease, lerpN } from '../util/matematica.js';
import { tubeFn } from '../util/superficies.js';
import * as THREE from 'three';
import { ponerSisa, queMande, telaPunto } from './corte.js';
import { addTorsoMesh, anguloEn, cuerpoEn, torsoActivo } from './torso.js';

const PIEL = { aire: 0, caida: 0, pliegues: 0 };
const AXILA = 0.415, CORTE = 0.60; // altura de la sisa; hasta qué columna llega el escote (el resto es tirante)
const MEDIA = Math.PI / 2;

export function armarMusculosa(spec, o) {
  ponerSisa(spec, PIEL, 0.584, 0.452);
  const ancho = h => telaPunto(spec, MEDIA, h, o).x;
  let X0, X1, cima; // el tirante, del cuello al hombro
  const sube = x => { let a = 0.52, b = 0.66; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (ancho(m) > x) a = m; else b = m; } return (a + b) / 2; };
  const medir = () => {
    const [hombro] = cuerpoEn(spec, 0.580);
    X0 = hombro * 0.52; X1 = hombro * 0.90;
    cima = Array.from({ length: 21 }, (_, i) => sube(lerpN(X0, X1, i / 20)));
  };
  medir();
  torsoActivo.alMedir.push(medir);
  const topeTirante = k => { const f = k * 20, i = Math.min(19, Math.floor(f)); return lerpN(cima[i], cima[i + 1], f - i); };
  // Borde de arriba en cada columna: el escote en U y después el tirante. [distancia al centro, altura]
  const borde = (c, fondo) => {
    if (c >= CORTE) { const k = (c - CORTE) / (1 - CORTE); return [lerpN(X0, X1, k), topeTirante(k)]; }
    const a = c / CORTE * MEDIA;
    return [X0 * Math.sin(a), lerpN(fondo, cima[0], 1 - Math.pow(Math.cos(a), 0.9))];
  };
  /* Columna c (0 = centro, 1 = costado) a una altura h. Bajo la sisa se reparte pareja en la vuelta; hacia arriba se
     cierra hasta quedar a una distancia fija del centro, y así el tirante pasa derecho sobre el hombro. */
  const angulo = (c, h, x, rx) => {
    const k = Math.min(1, Math.max(0, (h - AXILA) / 0.115)); // el fondo de la sisa es redondo: junto a ella el cambio parte de golpe
    return lerpN(c * MEDIA, anguloEn(h, x, rx), Math.pow(Math.sin(k * MEDIA), lerpN(1.7, 0.55, Math.pow(c, 5))));
  };
  // Sobre el hombro la tela se separa un poco más, para que la piel no la cruce
  const punto = (c, h, x, cara, crece = 0) => { const t = angulo(Math.abs(c), h, x, ancho(h)); return telaPunto(spec, (c < 0 ? -1 : 1) * (cara > 0 ? t : Math.PI - t), h, o, crece + (o.dentro ? 0.001 : 0.0065) * ease(0.50, 0.58, h)); };
  // Los aros se juntan en la sisa y sobre el hombro, que es donde la forma cambia rápido
  const altura = (v, tope) => (v < 0.5 ? lerpN(o.ruedo, AXILA, v * 2) : lerpN(AXILA, tope, ease(0, 1, v * 2 - 1)));


  const NU = 26, NV = 28;
  const espalda = 0.594, frente = 0.532;
  [[1, frente], [-1, espalda]].forEach(([cara, fondo]) => {
    const m = addTorsoMesh(NU, NV, teeStrapMat, (u, v) => {
      const c = (u * 2 - 1) * cara, [x, tope] = borde(Math.abs(c), fondo), h = altura(v, tope);
      return punto(c, h, x, cara);
    });
    // La tela se dibuja como en una prenda entera: el frente es la mitad central y la espalda, el resto
    const uv = m.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, (cara > 0 ? 0.25 : 0.75) + uv.getX(i) * 0.5);
    m.userData.capa = 0.004;
    queMande(m);
  });

  // Vivo de color: sigue el borde entero del cuello y de cada sisa
  const vivo = (curva, n) => {
    let tubo;
    const trazar = () => { tubo = tubeFn(curva, () => 0.0042, new THREE.Vector3(0, 0, 1)); };
    trazar();
    torsoActivo.alMedir.push(trazar);
    addTorsoMesh(6, n, parkaTrimMat, (u, v) => tubo(u, v), true);
  };
  vivo(v => {
    const a = v * Math.PI * 2 - Math.PI, atras = Math.abs(a) > MEDIA; // empieza y termina en la nuca
    const c = CORTE * (atras ? Math.PI - Math.abs(a) : Math.abs(a)) / MEDIA * 0.9999, [x, h] = borde(c, atras ? espalda : frente);
    return punto(a < 0 ? -c : c, h, x, atras ? -1 : 1, 0.0006);
  }, 40);
  if (!o.dentro) [-1, 1].forEach(lado => vivo(v => {
    const h = lerpN(AXILA + 0.004, cima[20], 0.5 - 0.5 * Math.cos(v * Math.PI * 2));
    return punto(lado, h, X1, v < 0.5 ? 1 : -1, 0.0006);
  }, 40));
}
