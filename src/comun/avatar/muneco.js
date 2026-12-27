/* Muñeco de trapo: el cuerpo como un puñado de puntos unidos por huesos, que caen, chocan y resbalan.
   Aquí solo está la física, sin dibujo ni pantalla; quién lo suelta y cómo se dibuja lo decide el deporte.
   Todo va en metros y segundos. En cada paso los puntos avanzan solos y después se corrigen: primero los huesos
   (largo exacto), luego los límites (que no se doble de más) y al final los choques con el piso y las cajas. */
export const P = {
  caderaI: 0, caderaD: 1, cintura: 2, hombroI: 3, hombroD: 4, cabeza: 5, codoI: 6, codoD: 7, manoI: 8, manoD: 9,
  rodillaI: 10, rodillaD: 11, tobilloI: 12, tobilloD: 13, puntaI: 14, puntaD: 15, tacoI: 16, tacoD: 17
};
const N = 18, GRAVEDAD = 9.8, PASO = 1 / 240, VUELTAS = 6, TOPE = 9, TIRON = 70; // velocidad y tirón máximos de un punto
const RADIO = [0.120, 0.120, 0.150, 0.095, 0.095, 0.172, 0.065, 0.065, 0.055, 0.055, 0.080, 0.080, 0.085, 0.085, 0.035, 0.035, 0.035, 0.035];
const LIVIANO = [0.8, 0.8, 0.8, 0.9, 0.9, 1, 1.7, 1.7, 1.9, 1.9, 1.3, 1.3, 0.9, 0.9, 1.3, 1.3, 1.3, 1.3]; // inverso del peso
const ROCE = [0.34, 0.34, 0.34, 0.34, 0.34, 0.34, 0.30, 0.30, 0.30, 0.30, 0.34, 0.34, 0.10, 0.10, 0.07, 0.07, 0.07, 0.07]; // las ruedas resbalan
const REBOTE = 0.34;

const HUESOS = [
  [0, 1], [0, 2], [1, 2], [3, 4], [3, 2], [4, 2],                       // cadera y pecho: dos triángulos que comparten la cintura
  [3, 6], [6, 8], [4, 7], [7, 9], [0, 10], [10, 12], [1, 11], [11, 13],  // brazos y piernas
  [12, 14], [12, 16], [14, 16], [13, 15], [13, 17], [15, 17]             // patines
];
// [punto, punto, mínimo, máximo]: hasta dónde se dobla. 0 = sin ese límite
const LIMITES = [
  [3, 5, 0.275, 0.36], [4, 5, 0.275, 0.36], [2, 5, 0.60, 0.72],           // cuello
  [3, 0, 0.33, 0.64], [4, 1, 0.33, 0.64], [3, 1, 0.42, 0.74], [4, 0, 0.42, 0.74], // el tronco se dobla y gira, sin pasarse
  [0, 12, 0.30, 0], [1, 13, 0.30, 0], [3, 8, 0.17, 0], [4, 9, 0.17, 0],  // rodillas y codos
  [10, 11, 0.15, 0.80], [12, 13, 0.21, 1.42], [10, 13, 0.16, 0], [11, 12, 0.16, 0], // piernas entre sí
  [2, 10, 0.27, 0], [2, 11, 0.27, 0], [3, 10, 0.21, 0], [4, 11, 0.21, 0], [5, 10, 0.24, 0], [5, 11, 0.24, 0], [5, 12, 0.32, 0], [5, 13, 0.32, 0],
  [2, 8, 0.17, 0], [2, 9, 0.17, 0], [5, 8, 0.17, 0], [5, 9, 0.17, 0], [2, 6, 0.19, 0], [2, 7, 0.19, 0], [8, 9, 0.11, 0], [8, 10, 0.12, 0], [9, 11, 0.12, 0]
];
/* Todo lo de arriba es para el cuerpo de siempre. Con otra talla (ver proporciones.js), cada límite y cada grosor cambia
   con su parte del cuerpo; los patines no cambian. */
const DE_SIEMPRE = { pierna: 1, tronco: 1, brazo: 1, cabeza: 1, pecho: 1, cintura: 1, cadera: 1, extremidad: 1 };
const esPierna = i => i >= P.rodillaI, esBrazo = i => i >= P.codoI && i <= P.manoD;
const escalaLimite = (a, b, k) => (esPierna(a) || esPierna(b) ? k.pierna : esBrazo(a) || esBrazo(b) ? k.brazo : b === P.cabeza ? (k.tronco * 2 + k.cabeza) / 3 : k.tronco);
const grosor = (i, k) => (i >= P.tobilloI ? 1 : i > P.cabeza ? k.extremidad : i === P.cabeza ? k.cabeza : k.tronco * (i <= P.caderaD ? k.cadera : i === P.cintura ? k.cintura : k.pecho));
// Puntos a medio camino de un hueso, para que tampoco se entierre el medio: [punto, punto, dónde, radio]
const MEDIOS = [
  [0, 10, 0.5, 0.095], [1, 11, 0.5, 0.095], [10, 12, 0.5, 0.085], [11, 13, 0.5, 0.085], [3, 6, 0.5, 0.07], [4, 7, 0.5, 0.07], [6, 8, 0.5, 0.06], [7, 9, 0.5, 0.06],
  [3, 2, 0.5, 0.15], [4, 2, 0.5, 0.15], [3, 4, 0.5, 0.14], [0, 1, 0.5, 0.15], [14, 16, 0.5, 0.03], [15, 17, 0.5, 0.03]
];
/* El primer instante el cuerpo todavía se sostiene: estas distancias se conservan y se van soltando. */
const TONO = [[0, 12], [1, 13], [2, 10], [2, 11], [3, 8], [4, 9], [3, 0], [4, 1], [3, 1], [4, 0], [2, 5], [3, 5], [4, 5], [12, 13], [2, 12], [2, 13]];
// Las articulaciones tienen algo de roce: sin él los brazos y la cabeza girarían como látigos. [punto, punto, por segundo]
const ROCES = [...HUESOS.slice(6, 14).map(([a, b]) => [a, b, 2.2]), [P.hombroI, P.cabeza, 9], [P.hombroD, P.cabeza, 9], [P.cintura, P.cabeza, 5]];
const SE_SUELTA = 0.24, SE_ACOMODA = 0.35; // segundos en soltarse, y en salir de lo que estuviera tocando al partir

const suave = u => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };

export function crearMuneco() {
  const pos = new Float64Array(N * 3), vel = new Float64Array(N * 3), antes = new Float64Array(N * 3), rapidez = new Float64Array(N);
  const largos = new Float64Array(HUESOS.length), tonos = new Float64Array(TONO.length), permiso = new Float64Array((N + MEDIOS.length) * 8);
  const toca = Array.from({ length: N }, () => ({ si: false, x: 0, y: 0, z: 0 }));
  const c = { hay: false, hondo: 0, x: 0, y: 0, z: 0 };
  const limites = LIMITES.map(l => [...l]), radios = [...RADIO], medios = MEDIOS.map(m => [...m]);
  let mundo = { piso: 0, cajas: [] }, t = 0;

  const dist = (a, b) => Math.hypot(pos[a * 3] - pos[b * 3], pos[a * 3 + 1] - pos[b * 3 + 1], pos[a * 3 + 2] - pos[b * 3 + 2]);
  function juntar(a, b, meta, fuerza) {
    const i = a * 3, j = b * 3, dx = pos[j] - pos[i], dy = pos[j + 1] - pos[i + 1], dz = pos[j + 2] - pos[i + 2], d = Math.hypot(dx, dy, dz) || 1e-6;
    const wa = LIVIANO[a], wb = LIVIANO[b], k = (d - meta) / d / (wa + wb) * fuerza;
    pos[i] += dx * k * wa; pos[i + 1] += dy * k * wa; pos[i + 2] += dz * k * wa;
    pos[j] -= dx * k * wb; pos[j + 1] -= dy * k * wb; pos[j + 2] -= dz * k * wb;
  }
  // Cuánto se mete una bola en la caja `n` (0 = el piso), y hacia dónde sale
  function choque(x, y, z, r, n) {
    c.hay = false;
    if (n === 0) { c.hondo = mundo.piso + r - y; c.x = 0; c.y = 1; c.z = 0; c.hay = c.hondo > 0; return; }
    const k = mundo.cajas[n - 1], qx = Math.min(k.x1, Math.max(k.x0, x)), qy = Math.min(k.y1, y), qz = Math.min(k.z1, Math.max(k.z0, z));
    const dx = x - qx, dy = y - qy, dz = z - qz, d = Math.hypot(dx, dy, dz);
    if (d > 1e-7) { c.hondo = r - d; if (c.hondo > 0) { c.x = dx / d; c.y = dy / d; c.z = dz / d; c.hay = true; } return; }
    // El centro quedó adentro: sale por la cara más cercana
    const caras = [[k.y1 - y, 0, 1, 0], [x - k.x0, -1, 0, 0], [k.x1 - x, 1, 0, 0], [z - k.z0, 0, 0, -1], [k.z1 - z, 0, 0, 1]];
    let m = caras[0]; for (const f of caras) if (f[0] < m[0]) m = f;
    c.hondo = m[0] + r; [, c.x, c.y, c.z] = m; c.hay = true;
  }
  const anotar = i => { const k = toca[i]; k.si = true; k.x = c.x; k.y = c.y; k.z = c.z; };
  function chocar(tolera) {
    for (let n = 0; n <= mundo.cajas.length; n++) {
      for (let i = 0; i < N; i++) {
        choque(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], radios[i], n);
        const sale = c.hondo - permiso[i * 8 + n] * tolera;
        if (!c.hay || sale <= 0) continue;
        pos[i * 3] += c.x * sale; pos[i * 3 + 1] += c.y * sale; pos[i * 3 + 2] += c.z * sale;
        anotar(i);
      }
      for (let m = 0; m < medios.length; m++) {
        const [a, b, u, r] = medios[m], i = a * 3, j = b * 3, v = 1 - u;
        choque(pos[i] * v + pos[j] * u, pos[i + 1] * v + pos[j + 1] * u, pos[i + 2] * v + pos[j + 2] * u, r, n);
        const sale = c.hondo - permiso[(N + m) * 8 + n] * tolera;
        if (!c.hay || sale <= 0) continue;
        const k = sale / (v * v + u * u);
        pos[i] += c.x * k * v; pos[i + 1] += c.y * k * v; pos[i + 2] += c.z * k * v;
        pos[j] += c.x * k * u; pos[j + 1] += c.y * k * u; pos[j + 2] += c.z * k * u;
        anotar(a); anotar(b);
      }
    }
  }
  // Las rodillas solo doblan hacia adelante de la cadera
  function rodillas(fuerza) {
    const ex = pos[0] - pos[3], ey = pos[1] - pos[4], ez = pos[2] - pos[5], el = Math.hypot(ex, ey, ez) || 1;
    for (let l = 0; l < 2; l++) {
      const h = l * 3, k = (P.rodillaI + l) * 3, a = (P.tobilloI + l) * 3;
      const lx = pos[a] - pos[h], ly = pos[a + 1] - pos[h + 1], lz = pos[a + 2] - pos[h + 2], ll = Math.hypot(lx, ly, lz) || 1;
      const fx = (ly * ez - lz * ey) / ll / el, fy = (lz * ex - lx * ez) / ll / el, fz = (lx * ey - ly * ex) / ll / el, f = Math.hypot(fx, fy, fz);
      if (f < 0.2) continue; // pierna abierta de lado: ahí no hay adelante ni atrás
      const d = ((pos[k] - (pos[h] + pos[a]) / 2) * fx + (pos[k + 1] - (pos[h + 1] + pos[a + 1]) / 2) * fy + (pos[k + 2] - (pos[h + 2] + pos[a + 2]) / 2) * fz) / f;
      if (d >= 0.02) continue;
      const m = (0.02 - d) / f * Math.min(1, f * 1.4) * fuerza * 0.5;
      pos[k] += fx * m; pos[k + 1] += fy * m; pos[k + 2] += fz * m;
      pos[h] -= fx * m * 0.4; pos[h + 1] -= fy * m * 0.4; pos[h + 2] -= fz * m * 0.4;
      pos[a] -= fx * m * 0.6; pos[a + 1] -= fy * m * 0.6; pos[a + 2] -= fz * m * 0.6;
    }
  }
  // Energía del conjunto: movimiento más altura. Nada debería ganarla solo
  function energia() {
    let mueve = 0, alto = 0;
    for (let i = 0; i < N; i++) { const j = i * 3, m = 1 / LIVIANO[i]; mueve += m * (vel[j] ** 2 + vel[j + 1] ** 2 + vel[j + 2] ** 2) / 2; alto += m * GRAVEDAD * pos[j + 1]; }
    return [mueve, alto];
  }
  function paso(h) {
    t += h;
    const [mueve0, alto0] = energia();
    const tono = 1 - suave(t / SE_SUELTA), tolera = 1 - suave(t / SE_ACOMODA), freno = Math.exp(-0.35 * h);
    ROCES.forEach(([a, b, k]) => {
      const wa = LIVIANO[a], wb = LIVIANO[b], u = (1 - Math.exp(-k * h)) / (wa + wb);
      for (let e = 0; e < 3; e++) { const d = (vel[b * 3 + e] - vel[a * 3 + e]) * u; vel[a * 3 + e] += d * wa; vel[b * 3 + e] -= d * wb; }
    });
    for (let i = 0; i < N; i++) rapidez[i] = Math.hypot(vel[i * 3], vel[i * 3 + 1], vel[i * 3 + 2]);
    antes.set(pos);
    for (let i = 0; i < N; i++) {
      const j = i * 3;
      vel[j] *= freno; vel[j + 1] = vel[j + 1] * freno - GRAVEDAD * h; vel[j + 2] *= freno;
      pos[j] += vel[j] * h; pos[j + 1] += vel[j + 1] * h; pos[j + 2] += vel[j + 2] * h;
      toca[i].si = false;
    }
    for (let q = 0; q < VUELTAS; q++) {
      if (tono > 0) TONO.forEach(([a, b], i) => juntar(a, b, tonos[i], 0.22 * tono));
      limites.forEach(([a, b, min, max]) => {
        const d = dist(a, b), f = (b === P.cabeza ? 0.9 : 0.6) * (1 - tono * 0.9);
        if (min && d < min) juntar(a, b, min, f); else if (max && d > max) juntar(a, b, max, f);
      });
      rodillas(1 - tono);
      HUESOS.forEach(([a, b], i) => juntar(a, b, largos[i], 1));
      chocar(tolera);
    }
    // Ninguna corrección mueve un punto más de lo que alcanzaría a la velocidad máxima: así nada salta de golpe
    for (let i = 0; i < N; i++) {
      const j = i * 3, dx = pos[j] - antes[j], dy = pos[j + 1] - antes[j + 1], dz = pos[j + 2] - antes[j + 2], d = Math.hypot(dx, dy, dz), max = TOPE * h;
      if (d > max) { pos[j] = antes[j] + dx * max / d; pos[j + 1] = antes[j + 1] + dy * max / d; pos[j + 2] = antes[j + 2] + dz * max / d; }
    }
    for (let i = 0; i < N; i++) {
      const j = i * 3, k = toca[i], caia = vel[j] * k.x + vel[j + 1] * k.y + vel[j + 2] * k.z; // velocidad contra lo que tocó
      for (let e = 0; e < 3; e++) vel[j + e] = (pos[j + e] - antes[j + e]) / h;
      if (k.si) {
        const n = vel[j] * k.x + vel[j + 1] * k.y + vel[j + 2] * k.z;
        let tx = vel[j] - k.x * n, ty = vel[j + 1] - k.y * n, tz = vel[j + 2] - k.z * n;
        const v = Math.hypot(tx, ty, tz), golpe = Math.max(0, -caia), roza = v > 1e-6 ? Math.max(0, 1 - ROCE[i] * (GRAVEDAD * h * 1.6 + golpe * 0.5) / v) : 0;
        const sube = golpe > 0.9 ? Math.max(n, golpe * REBOTE) : Math.min(n, 0.25); // un golpe rebota; apoyado, no
        tx *= roza; ty *= roza; tz *= roza;
        vel[j] = tx + k.x * sube; vel[j + 1] = ty + k.y * sube; vel[j + 2] = tz + k.z * sube;
      }
      const v = Math.hypot(vel[j], vel[j + 1], vel[j + 2]), max = Math.min(TOPE, rapidez[i] + TIRON * h);
      if (v > max) for (let e = 0; e < 3; e++) vel[j + e] *= max / v;
    }
    // Al enredarse, las correcciones pueden inventar energía: se la quita, para que no salga disparado
    const [mueve, alto] = energia(), puede = Math.max(0, mueve0 + alto0 - alto);
    if (mueve > puede) { const k = Math.sqrt(puede / mueve); for (let i = 0; i < vel.length; i++) vel[i] *= k; }
  }
  return {
    pos, vel,
    /* Lo suelta: `pos` y `vel` ya vienen con la pose y la velocidad que llevaba. `donde` = { piso, cajas: [{ x0, x1, y1, z0, z1 }] }.
       cuerpo = cuánto cambia cada parte contra el cuerpo de siempre (lo que entrega proporciones()) */
    soltar(donde, cuerpo = DE_SIEMPRE) {
      mundo = donde;
      LIMITES.forEach(([a, b, min, max], i) => { const e = escalaLimite(a, b, cuerpo); limites[i][2] = min * e; limites[i][3] = max * e; });
      RADIO.forEach((r, i) => { radios[i] = r * grosor(i, cuerpo); });
      MEDIOS.forEach(([a, b, , r], i) => { medios[i][3] = r * (a >= P.puntaI ? 1 : esPierna(b) || esBrazo(b) ? cuerpo.extremidad : (grosor(a, cuerpo) + grosor(b, cuerpo)) / 2); });
      t = 0;
      HUESOS.forEach(([a, b], i) => { largos[i] = dist(a, b); });
      TONO.forEach(([a, b], i) => { tonos[i] = dist(a, b); });
      permiso.fill(0);
      for (let n = 0; n <= mundo.cajas.length; n++) {
        for (let i = 0; i < N; i++) { choque(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], radios[i], n); permiso[i * 8 + n] = c.hay ? c.hondo : 0; }
        medios.forEach(([a, b, u, r], m) => { const q = e => pos[a * 3 + e] * (1 - u) + pos[b * 3 + e] * u; choque(q(0), q(1), q(2), r, n); permiso[(N + m) * 8 + n] = c.hay ? c.hondo : 0; });
      }
    },
    avanzar(dt) {
      const n = Math.max(1, Math.ceil(dt / PASO - 1e-6));
      for (let i = 0; i < n; i++) paso(dt / n);
    },
    get tiempo() { return t; }
  };
}
