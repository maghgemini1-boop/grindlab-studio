/* Caminar de un lugar a otro, en el Modo escena. Aquí solo van las cuentas: por dónde va el cuerpo y dónde queda cada pie en el segundo t.
   Lo dibuja descanso.js, que deja la parte de arriba haciendo lo que se haya elegido. Todo depende solo de t, así una toma se puede repetir.
   Con zapatillas da pasos: cada pie se apoya en un punto fijo del piso y no se mueve de ahí hasta que se levanta. Con patines rueda, y empuja
   con uno y otro pie. */
import { PASO } from '../../../comun/parque/senderos.js';
import { SUELA } from '../../../comun/avatar/zapatillas.js';
import { lerpN, smoothstep } from '../../../comun/util/matematica.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), PI2 = Math.PI * 2, rad = Math.PI / 180;
/* Maneras de caminar. veloz: metros por segundo; rueda: lo mismo en patines; tranco: segundos por paso, para una pierna normal.
   Lo que se mueve la cadera: alto y lado en metros (de arriba a abajo, y hacia el pie que apoya), cae (del lado que va en el aire) y gira en radianes; baja: cuánto más
   abajo va que al estar parado. pecho: cuánto gira al revés que la cadera; hombro: cuánto se ladea; brazo: metros que va cada mano; dobla: cuánto sube
   al ir adelante; echa: grados que se inclina */
export const ESTILOS = {
  relajado: { nombre: 'Relajado', veloz: 1.2, rueda: 1.9, tranco: 0.545, alto: 0.038, baja: -0.024, lado: 0.024, cae: 0.060, gira: 0.13, pecho: 1.7, hombro: 0.030, brazo: 0.17, dobla: 0.06, echa: 1.5 },
  flow: { nombre: 'Con flow', veloz: 1.12, rueda: 1.7, tranco: 0.61, alto: 0.050, baja: -0.017, lado: 0.045, cae: 0.105, gira: 0.20, pecho: 2.0, hombro: 0.085, brazo: 0.21, dobla: 0.05, echa: -2.5 },
  apurado: { nombre: 'Apurado', veloz: 1.65, rueda: 2.6, tranco: 0.43, alto: 0.038, baja: -0.003, lado: 0.015, cae: 0.055, gira: 0.17, pecho: 1.8, hombro: 0.025, brazo: 0.23, dobla: 0.13, echa: 5.5 }
};
const FRENA = 1.2; // segundos que tarda en detenerse
const vuelta = a => a - PI2 * Math.round(a / PI2);

/* puntos: el sendero, en las coordenadas del parque. alFinal: hacia dónde queda mirando. altura(x, z, escalones): el piso.
   marco: cómo está puesto el parque en la escena, { x, y, z, giro }. veloz: metros por segundo */
export function crearCaminata({ puntos, alFinal, altura, marco, estilo = ESTILOS.relajado, veloz = estilo.veloz }) {
  const n = puntos.length - 1, rumbos = [];
  for (let i = 0; i <= n; i++) {
    const a = puntos[Math.max(0, i - 2)], b = puntos[Math.min(n, i + 2)], h = Math.atan2(b.x - a.x, b.z - a.z);
    rumbos.push(i ? rumbos[i - 1] + vuelta(h - rumbos[i - 1]) : h);
  }
  const enS = (v, s) => { const u = clamp(s / PASO, 0, n), i = Math.min(n - 1, Math.floor(u)); return lerpN(v[i], v[i + 1], u - i); };
  const xs = puntos.map(p => p.x), zs = puntos.map(p => p.z), largo = n * PASO;
  // En las curvas afloja el paso
  const cierra = i => Math.abs(rumbos[Math.min(n, i + 4)] - rumbos[Math.max(0, i - 4)]) / (8 * PASO), brusco = rumbos.map((_, i) => veloz * (1 - 0.35 * Math.min(1, cierra(i) / 1.1)));
  const paso = brusco.map((_, i) => { let t = 0; for (let k = -6; k <= 6; k++) t += brusco[clamp(i + k, 0, n)]; return t / 13; });
  let corte = n;
  while (corte > 0 && (n - corte) * PASO < paso[corte] * FRENA / 2) corte--;
  const cuando = [0];
  for (let i = 1; i <= corte; i++) cuando.push(cuando[i - 1] + PASO / ((paso[i] + paso[i - 1]) / 2));
  const crucero = cuando[corte], frena = 2 * (n - corte) * PASO / paso[corte], llega = crucero + frena;
  const avance = t => {
    if (t <= 0) return t * paso[0];
    if (t >= crucero) { const q = Math.min(frena, t - crucero); return corte * PASO + paso[corte] * (q - q * q / (2 * frena)); }
    let a = 0, b = corte;
    while (b - a > 1) { const m = (a + b) >> 1; if (cuando[m] <= t) a = m; else b = m; }
    return (a + (t - cuando[a]) / (cuando[b] - cuando[a])) * PASO;
  };
  /* Al llegar gira en su sitio, paso a paso: mientras más tiene que girar, más se demora. Si son dos y dan la media vuelta, cada uno gira sobre sí
     mismo: el que iba a la derecha queda a la izquierda. costado: hacia dónde está su izquierda, para saber dónde va cada uno; signo: -1
     mientras van cambiados de lado */
  const gira = vuelta(alFinal - rumbos[n]), final = rumbos[n] + gira, voltea = Math.abs(gira) > PI2 / 4 + 0.05, empieza = llega - 0.55, tarda = 0.55 + Math.abs(gira) / 1.6;
  // Antes de t = 0 ya venía caminando derecho
  const cuerpo = t => {
    const s = avance(t), h0 = enS(rumbos, s + 0.1), atras = Math.min(0, s), e = smoothstep(empieza, empieza + tarda, t), lado = h0 + (voltea ? PI2 / 2 : 0);
    return { x: enS(xs, s) + Math.sin(rumbos[0]) * atras, z: enS(zs, s) + Math.cos(rumbos[0]) * atras, mira: h0 + (final - h0) * e, costado: lado + vuelta(final - lado) * e, signo: voltea && e < 0.5 ? -1 : 1 };
  };
  const quieto = empieza + tarda + 0.3; // desde aquí no se mueve más
  // Para la cámara: el mismo rumbo, sin los giros cortos
  const rumboSuave = t => { let s = 0; for (let k = -4; k <= 4; k++) s += cuerpo(t + k * 0.22 + 0.2).mira; return s / 9; };
  const cg = Math.cos(marco.giro), sg = Math.sin(marco.giro), aEscena = p => ({ ...p, x: marco.x + p.x * cg + p.z * sg, z: marco.z - p.x * sg + p.z * cg, y: p.y + marco.y, mira: p.mira + marco.giro });
  const andando = t => 1 - smoothstep(llega - 0.7, llega + 0.3, t);
  return { cuerpo, altura, andando, quieto, llega, aEscena, giro: marco.giro, estilo, rumbo: t => rumboSuave(t) + marco.giro };
}

/* --- Un rider: corre = cuánto va al lado del sendero; parado = dónde quedan sus pies al detenerse, [[al lado, adelante, abre], ...]
   (izquierdo y derecho); desfase: para que dos no marchen iguales */
const AIRE = 0.80, ANCHO = 0.078, MEDIO = 0.35; // qué parte del paso va el otro pie por el aire; cuánto se abre cada pie; en qué parte del paso ese pie va pasando al otro
const TACO = 0.095, PUNTERA = 0.15;
export function crearPaso(camino, { corre = 0, zapatillas = true, parado, desfase = 0, pierna = 1 }) {
  const { cuerpo, altura, andando, quieto, aEscena, estilo } = camino, TRANCO = estilo.tranco * Math.sqrt(pierna); // las piernas largas dan pasos más lentos
  const al = (t, lado, delante) => { const c = cuerpo(t), s = Math.sin(c.mira), k = Math.cos(c.mira); return { x: c.x + corre * Math.cos(c.costado) + lado * k + delante * s, z: c.z - corre * Math.sin(c.costado) - lado * s + delante * k, mira: c.mira }; };
  const ritmoDeGiro = (t, d = 0.15) => (cuerpo(t + d).mira - cuerpo(t - d).mira) / (2 * d); // radianes por segundo
  const pies = zapatillas ? pasos : rodando;

  // Cada apoyo: el pie k (par = izquierdo) llega en su momento y se queda hasta que le toca de nuevo
  const guardados = new Map();
  function apoyo(k) {
    if (guardados.has(k)) return guardados.get(k);
    const i = ((k % 2) + 2) % 2, signo = i ? -1 : 1, sale = (k + desfase) * TRANCO, posa = sale + TRANCO * AIRE, suelta = sale + TRANCO * 2, medio = posa + (suelta - posa) * 0.43, para = smoothstep(quieto - 0.9, quieto - 0.2, medio);
    const [lado, delante, abre] = parado[i], p = al(Math.min(medio, quieto), signo * lerpN(ANCHO + 0.065 * Math.min(1, Math.abs(ritmoDeGiro(medio)) / 1.1), lado, para), delante * para); // girando abre los pies: así no se cruzan
    const giro = p.mira + signo * lerpN(7, abre, para) * rad, s = Math.sin(giro), c = Math.cos(giro);
    // En una escalera el pie entero va en un peldaño: se corre lo justo
    let corrido = 0;
    const entero = d => { const y = altura(p.x + s * d, p.z + c * d, true); return [0.19, -0.12].every(e => Math.abs(altura(p.x + s * (d + e), p.z + c * (d + e), true) - y) < 0.03); };
    for (const d of [0, 0.05, -0.05, 0.1, -0.1, 0.15, -0.15, 0.2, -0.2, 0.25, -0.25, 0.3, -0.3]) if (entero(d)) { corrido = d; break; }
    const a = { x: p.x + s * corrido, z: p.z + c * corrido, giro, sale, posa, suelta };
    a.y = altura(a.x, a.z, true);
    guardados.set(k, a);
    return a;
  }
  // La punta sube al apoyar el taco, y al irse el pie rueda sobre la puntera. Devuelve el tobillo
  function tobillo(a, punta) {
    const r = Math.abs(punta) * rad, s = Math.sin(r), c = Math.cos(r), adelante = punta < 0 ? PUNTERA * (1 - c) + SUELA * s : -TACO * (1 - c) - SUELA * s;
    return { x: a.x + Math.sin(a.giro) * adelante, z: a.z + Math.cos(a.giro) * adelante, y: a.y + SUELA * c + (punta < 0 ? PUNTERA : TACO) * s };
  }
  function pasos(t) {
    const w = andando(t);
    return [0, 1].map(i => {
      let k = Math.floor(t / TRANCO - desfase);
      if ((((k % 2) + 2) % 2) !== i) k--;
      const a = apoyo(k), antes = apoyo(k - 2), largo = Math.hypot(a.x - antes.x, a.z - antes.z), gira = Math.abs(a.giro - antes.giro), mueve = Math.min(1, largo / 0.5 + gira), alza = Math.min(1, largo / 0.2 + gira);
      const alPosar = 20 * mueve, alSoltar = -46 * mueve;
      if (t < a.posa) {
        const u = clamp((t - a.sale) / (a.posa - a.sale), 0, 1), e = u * u * (3 - 2 * u), p0 = tobillo(antes, alSoltar), p1 = tobillo(a, alPosar), sube = a.y - antes.y;
        const punta = u < 0.55 ? lerpN(alSoltar, 6 * mueve, smoothstep(0, 0.55, u)) : lerpN(6 * mueve, alPosar, smoothstep(0.55, 1, u));
        // Subiendo un peldaño se levanta antes; bajando, después
        const ey = sube > 0.02 ? smoothstep(0, 0.55, u) : sube < -0.02 ? smoothstep(0.5, 1, u) : e;
        return { x: lerpN(p0.x, p1.x, e), z: lerpN(p0.z, p1.z, e), y: lerpN(p0.y, p1.y, ey) + Math.sin(Math.PI * u) * (0.035 + Math.abs(sube) * 0.45) * alza, giro: antes.giro + (a.giro - antes.giro) * e, punta, aire: Math.sin(Math.PI * u) * w };
      }
      const siguiente = apoyo(k + 2), va = Math.min(1, Math.hypot(siguiente.x - a.x, siguiente.z - a.z) / 0.5 + Math.abs(siguiente.giro - a.giro)), q = (t - a.posa) / (a.suelta - a.posa);
      const punta = q < 0.18 ? lerpN(alPosar, 0, smoothstep(0, 0.18, q)) : -46 * va * smoothstep(0.55, 1, q);
      return { ...tobillo(a, punta), giro: a.giro, punta, aire: 0 };
    });
  }
  // Rodando: un pie se desliza debajo del cuerpo mientras el otro empuja hacia afuera y atrás, se levanta y vuelve
  const CICLO = 1.9;
  function rodando(t) {
    const w = andando(t);
    return [0, 1].map(i => {
      const signo = i ? -1 : 1, f = ((t / CICLO + desfase * 0.5 + i * 0.5) % 1 + 1) % 1, [lado, delante, abre] = parado[i];
      const empuja = smoothstep(0.50, 0.74, f) * (1 - smoothstep(0.76, 0.97, f)), aire = Math.sin(Math.PI * clamp((f - 0.72) / 0.25, 0, 1)), trae = smoothstep(0.80, 0.98, f) * (1 - smoothstep(0.02, 0.45, f)) + (f < 0.45 ? 1 - smoothstep(0, 0.45, f) : 0);
      const p = al(t, signo * lerpN(lado, 0.075 + 0.20 * empuja, w), lerpN(delante, 0.09 * trae - 0.24 * empuja + 0.02, w)), giro = p.mira + signo * lerpN(abre, 4 + 20 * empuja, w) * rad;
      const y = altura(p.x, p.z), cuesta = Math.atan((altura(p.x + Math.sin(p.mira) * 0.12, p.z + Math.cos(p.mira) * 0.12) - altura(p.x - Math.sin(p.mira) * 0.12, p.z - Math.cos(p.mira) * 0.12)) / 0.24) / rad;
      return { x: p.x, z: p.z, y: y + 0.22 + 0.075 * aire * w, giro, punta: cuesta - 10 * aire * w, aire: aire * w, rueda: (1 - aire * w) };
    });
  }
  /* El vaivén de la cadera, parejo como un péndulo: alto (1 cuando un pie va pasando al otro, -1 con los dos apoyados), lado (1 = hacia su izquierda) y
     gira (1 = la derecha adelante). Al caminar, los brazos van con `gira`, un poco atrasados */
  function onda(t) {
    const u = t / TRANCO - desfase, k = Math.floor(u), p = u - k - MEDIO, signo = ((k % 2) + 2) % 2 ? 1 : -1;
    return { alto: Math.cos(PI2 * p), lado: signo * Math.cos(Math.PI * p), gira: signo * Math.sin(Math.PI * p) };
  }
  /* Todo junto en el segundo t, ya en la escena. separa: cuánto más adelante va el pie derecho, en metros: de ahí salen los brazos y la cadera */
  return function leer(t) {
    const c = cuerpo(t), dos = pies(t), s = Math.sin(c.mira), k = Math.cos(c.mira), w = andando(t), de = p => (p.x - c.x) * s + (p.z - c.z) * k;
    // El piso bajo la cadera: la línea pareja, no los escalones
    const aqui = al(t, 0, 0), y = altura(aqui.x, aqui.z);
    // Al doblar primero mira la cabeza, después sigue el pecho y al final la cadera; y el cuerpo se inclina hacia adentro de la curva
    const antes = al(t - 0.15, 0, 0), luego = al(t + 0.15, 0, 0), va = Math.hypot(luego.x - antes.x, luego.z - antes.z) / 0.3, tope = zapatillas ? 0.12 : 0.26;
    return {
      sitio: aEscena({ x: aqui.x, y, z: aqui.z, mira: c.mira }), centro: aEscena({ x: c.x, y, z: c.z, mira: c.mira }), signo: c.signo,
      pecho: clamp(cuerpo(t + 0.18).mira - c.mira, -0.5, 0.5), cabeza: clamp(cuerpo(t + 0.55).mira - c.mira, -1, 1), inclina: clamp(va * ritmoDeGiro(t, 0.25) / 9.8, -tope, tope),
      onda: zapatillas ? onda(t) : null, brazos: zapatillas ? onda(t - 0.07).gira : 0, estilo,
      andando: w, separa: de(dos[1]) - de(dos[0]), carga: dos[1].aire - dos[0].aire, suelta: smoothstep(quieto, quieto + 0.7, t), rueda: !zapatillas,
      pies: dos.map(p => ({ ...aEscena({ x: p.x, y: p.y, z: p.z, mira: p.giro }), punta: p.punta, rueda: p.rueda || 0 }))
    };
  };
}

/* La cámara que acompaña no atraviesa nada: donde de ese lado hay un muro, se corre alrededor del rider lo justo, y con tiempo.
   tapa(x, z, y): si en ese punto hay algo más alto que y. Devuelve una función: en el segundo t, cuántos radianes se corre */
const CADA = 0.2, ABRE = 0.13, LADOS = 21;
export function despejarCamara(camino, { angulo, radio, phi, alto = 1, tapa, hasta }) {
  const n = Math.ceil(Math.min(hasta, camino.quieto + 1) / CADA) + 1, m = LADOS * 2 + 1, plano = radio * Math.sin(phi), sube = radio * Math.cos(phi), costo = [], viene = [];
  for (let i = 0; i < n; i++) {
    const t = i * CADA, c = camino.cuerpo(t), y = camino.altura(c.x, c.z) + alto, r = camino.rumbo(t) - camino.giro;
    const fila = Array.from({ length: m }, (_, k) => {
      const a = r + angulo + (k - LADOS) * ABRE, dx = Math.sin(a) * plano, dz = Math.cos(a) * plano;
      let choca = 0;
      for (const u of [0.3, 0.45, 0.6, 0.75, 0.9, 1.05]) if (tapa(c.x + dx * u, c.z + dz * u, y + sube * u - 0.12)) { choca = 1.4 - u; break; }
      // A los costados de la mirada tampoco: un muro pegado a la cámara tapa media pantalla
      let roza = 0;
      for (const lado of [-0.24, 0.24]) for (const u of [0.55, 0.75, 0.95]) if (tapa(c.x + (dx + dz * lado) * u, c.z + (dz - dx * lado) * u, y + sube * u - 0.3)) { roza += 1; break; }
      return choca * 60 + roza * 5 + Math.abs(k - LADOS) * 0.05;
    }).map((f, k, v) => f + 0.35 * Math.max(0, (v[k - 1] ?? f) - f, (v[k + 1] ?? f) - f, (v[k + 2] ?? f) * 0.6 - f, (v[k - 2] ?? f) * 0.6 - f)); // y con margen a los lados, para que al suavizar no lo pise
    if (i) {
      const antes = costo[i - 1], de = [];
      costo.push(fila.map((f, k) => { let mejor = Infinity; for (let d = -2; d <= 2; d++) { const v = (antes[k + d] ?? Infinity) + d * d * 0.35; if (v < mejor) { mejor = v; de[k] = k + d; } } return f + mejor; }));
      viene.push(de);
    } else { costo.push(fila); viene.push([]); }
  }
  const corre = new Array(n);
  for (let i = n - 1, k = costo[n - 1].indexOf(Math.min(...costo[n - 1])); i >= 0; k = viene[i][k], i--) corre[i] = (k - LADOS) * ABRE;
  const en = t => { const u = clamp(t / CADA, 0, n - 1), i = Math.min(n - 2, Math.floor(u)); return n < 2 ? corre[0] : lerpN(corre[i], corre[i + 1], u - i); };
  return t => { let s = 0; for (let k = -2; k <= 2; k++) s += en(t + k * 0.18); return s / 5; };
}
