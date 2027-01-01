/* Muñeco de trapo: el cuerpo como un puñado de puntos unidos por huesos, que caen, chocan y resbalan.
   Aquí solo está la física, sin dibujo ni pantalla; quién lo suelta y cómo se dibuja lo decide el deporte.
   Todo va en metros y segundos. En cada paso los puntos avanzan solos y después se corrigen: primero los huesos
   (largo exacto), luego los límites (que no se doble de más) y al final los choques con el piso, las cajas, las rampas y las barras (ver parque/choques.js). */
export const P = {
  caderaI: 0, caderaD: 1, cintura: 2, hombroI: 3, hombroD: 4, cabeza: 5, codoI: 6, codoD: 7, manoI: 8, manoD: 9,
  rodillaI: 10, rodillaD: 11, tobilloI: 12, tobilloD: 13, puntaI: 14, puntaD: 15, tacoI: 16, tacoD: 17
};
const GRAVEDAD = 9.8, PASO = 1 / 240, VUELTAS = 6, TOPE = 9, TIRON = 70; // velocidad y tirón máximos de un punto
const RADIO = [0.120, 0.120, 0.150, 0.095, 0.095, 0.172, 0.065, 0.065, 0.055, 0.055, 0.080, 0.080, 0.085, 0.085, 0.035, 0.035, 0.035, 0.035];
const LIVIANO = [0.8, 0.8, 0.8, 0.9, 0.9, 1, 1.7, 1.7, 1.9, 1.9, 1.3, 1.3, 0.9, 0.9, 1.3, 1.3, 1.3, 1.3]; // inverso del peso
const ROCE = [0.34, 0.34, 0.34, 0.34, 0.34, 0.34, 0.30, 0.30, 0.30, 0.30, 0.34, 0.34, 0.10, 0.10, 0.07, 0.07, 0.07, 0.07]; // las ruedas resbalan
const REBOTE = 0.34;
const CURVA = 2.2, COPING = 0.038; // radio de las rampas, y del tubo de su borde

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
// Contra una barra, que es delgada, choca el hueso completo y no solo sus puntos
const LARGOS = [...HUESOS.filter(([a, b]) => !(a >= P.tobilloI && b >= P.puntaI && a <= P.tobilloD)), [P.cintura, P.cabeza]];
const CERCA = 9, SOBRA = 0.3; // metros: lo que está más lejos al soltarlo no cuenta; y holgura al elegir con qué puede chocar en cada paso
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

/* De qué está hecho. El cuerpo es lo normal; con otra lista de puntos y huesos sirve para otra cosa suelta, como la tabla de skate.
   articulado: tiene rodillas, que doblan hacia un solo lado */
export const CUERPO = { radio: RADIO, liviano: LIVIANO, roce: ROCE, huesos: HUESOS, limites: LIMITES, largos: LARGOS, medios: MEDIOS, tono: TONO, roces: ROCES, articulado: true };
const SIN = { limites: [], medios: [], tono: [], roces: [], articulado: false };

export function crearMuneco(forma = CUERPO) {
  const { radio: RADIO, liviano: LIVIANO, roce: ROCE, huesos: HUESOS, limites: LIMITES, largos: LARGOS, medios: MEDIOS, tono: TONO, roces: ROCES, articulado } = { ...SIN, ...forma }, N = RADIO.length;
  const pos = new Float64Array(N * 3), vel = new Float64Array(N * 3), antes = new Float64Array(N * 3), rapidez = new Float64Array(N);
  const largos = new Float64Array(HUESOS.length), tonos = new Float64Array(TONO.length), permiso = new Map();
  const toca = Array.from({ length: N }, () => ({ si: false, x: 0, y: 0, z: 0 }));
  const c = { hay: false, hondo: 0, x: 0, y: 0, z: 0 };
  const limites = LIMITES.map(l => [...l]), radios = [...RADIO], medios = MEDIOS.map(m => [...m]);
  let piso = 0, solidos = [], cerca = [], t = 0;

  const dist = (a, b) => Math.hypot(pos[a * 3] - pos[b * 3], pos[a * 3 + 1] - pos[b * 3 + 1], pos[a * 3 + 2] - pos[b * 3 + 2]);
  function juntar(a, b, meta, fuerza) {
    const i = a * 3, j = b * 3, dx = pos[j] - pos[i], dy = pos[j + 1] - pos[i + 1], dz = pos[j + 2] - pos[i + 2], d = Math.hypot(dx, dy, dz) || 1e-6;
    const wa = LIVIANO[a], wb = LIVIANO[b], k = (d - meta) / d / (wa + wb) * fuerza;
    pos[i] += dx * k * wa; pos[i + 1] += dy * k * wa; pos[i + 2] += dz * k * wa;
    pos[j] -= dx * k * wb; pos[j + 1] -= dy * k * wb; pos[j + 2] -= dz * k * wb;
  }
  /* Una bola contra la pared curva que le toca: el piso, la curva por dentro, la tarima y el tubo del coping. Se mira de perfil: `f` metros hacia
     la pared, y la altura contada desde su piso */
  const q = { fondo: 0, nx: 1, nz: 0, base: 0, alto: 0, sx: 0, sz: 0 };
  function pared(x, y, z, r, perfil) {
    if (!perfil(x, z, q)) return;
    const f = q.fondo, h = y - q.base, sale = (hondo, a, b) => { if (hondo > 0 && hondo > (c.hay ? c.hondo : 0)) { c.hay = true; c.hondo = hondo; c.x = a * q.nx; c.y = b; c.z = a * q.nz; } };
    if (f <= 0) {
      const l = Math.hypot(q.sx, 1, q.sz), hondo = r - h / l;
      if (hondo > 0) { c.hay = true; c.hondo = hondo; c.x = -q.sx / l; c.y = 1 / l; c.z = -q.sz / l; }
      return;
    }
    const cos = 1 - q.alto / CURVA, borde = CURVA * Math.sqrt(1 - cos * cos), hastaElCentro = Math.hypot(f, CURVA - h) || 1e-6;
    const dentro = hastaElCentro + r - CURVA, encima = q.alto + r - h;
    if (f >= borde) { if (h < q.alto && dentro < encima) sale(dentro, -f / hastaElCentro, (CURVA - h) / hastaElCentro); else sale(encima, 0, 1); }
    else if (h < q.alto) sale(dentro, -f / hastaElCentro, (CURVA - h) / hastaElCentro);
    const df = f - borde, dh = h - q.alto, d = Math.hypot(df, dh) || 1e-6;
    if (d > COPING) sale(r + COPING - d, df / d, dh / d);
  }
  /* Cuánto se mete una bola en el sólido `k` (null = el piso), y hacia dónde sale */
  function choque(x, y, z, r, k) {
    c.hay = false;
    if (!k) { c.hondo = piso + r - y; c.x = 0; c.y = 1; c.z = 0; c.hay = c.hondo > 0; return; }
    if (k.a) { tubo(x, y, z, x, y, z, r, r, k); return; }
    if (k.perfil) { pared(x, y, z, r, k.perfil); return; }
    // Cuánto sobresale de cada cara: el lado, la de arriba (con su inclinación) y las puntas
    let arriba, ny = 1, nz = 0;
    if (k.rampa) {
      if ((z < k.z0 && !k.tapa0) || (z > k.z1 && !k.tapa1)) return; // ahí sigue el tramo de al lado
      const dz = k.z1 - k.z0, dy = k.y1 - k.y0, l = Math.hypot(dz, dy);
      ny = dz / l; nz = -dy / l;
      arriba = (y - k.y0) * ny + (z - k.z0) * nz;
    } else arriba = y - k.y1;
    const lado = Math.max(k.x0 - x, x - k.x1), sx = x - k.x0 < k.x1 - x ? -1 : 1;
    const atras = k.rampa && !k.tapa0 ? -9 : k.z0 - z, frente = k.rampa && !k.tapa1 ? -9 : z - k.z1, punta = Math.max(atras, frente), sz = atras > frente ? -1 : 1;
    if (arriba >= r || lado >= r || punta >= r) return;
    const qx = Math.max(0, lado), qy = Math.max(0, arriba), qz = Math.max(0, punta), d = Math.hypot(qx, qy, qz);
    if (d > 1e-7) {
      if (d >= r) return;
      const vx = qx * sx, vy = qy * ny, vz = qy * nz + qz * sz, l = Math.hypot(vx, vy, vz) || 1;
      c.x = vx / l; c.y = vy / l; c.z = vz / l; c.hondo = r - d; c.hay = true;
      return;
    }
    // El centro quedó adentro: sale por la cara más cercana
    if (arriba >= lado && arriba >= punta) { c.x = 0; c.y = ny; c.z = nz; c.hondo = r - arriba; }
    else if (lado >= punta) { c.x = sx; c.y = 0; c.z = 0; c.hondo = r - lado; }
    else { c.x = 0; c.y = 0; c.z = sz; c.hondo = r - punta; }
    c.hay = true;
  }
  /* Lo mismo para un hueso (de p a q, con su grosor en cada punta) contra una barra. En c.u queda en qué parte del hueso toca. */
  function tubo(px, py, pz, qx, qy, qz, rp, rq, { a, b, r }) {
    c.hay = false;
    const dx = qx - px, dy = qy - py, dz = qz - pz, ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], wx = px - a[0], wy = py - a[1], wz = pz - a[2];
    const dd = dx * dx + dy * dy + dz * dz, ee = ex * ex + ey * ey + ez * ez, de = dx * ex + dy * ey + dz * ez, dw = dx * wx + dy * wy + dz * wz, ew = ex * wx + ey * wy + ez * wz;
    const uno = v => (v < 0 ? 0 : v > 1 ? 1 : v), det = dd * ee - de * de;
    let u = dd > 1e-9 && det > 1e-9 ? uno((de * ew - ee * dw) / det) : 0;
    const v = uno((ew + u * de) / ee);
    if (dd > 1e-9) u = uno((v * de - dw) / dd);
    const nx = wx + dx * u - ex * v, ny = wy + dy * u - ey * v, nz = wz + dz * u - ez * v, d = Math.hypot(nx, ny, nz), total = rp + (rq - rp) * u + r;
    if (d >= total) return;
    if (d > 1e-7) { c.x = nx / d; c.y = ny / d; c.z = nz / d; } else { c.x = 0; c.y = 1; c.z = 0; }
    c.hondo = total - d; c.u = u; c.hay = true;
  }
  const medio = ([a, b, u, r], k) => { const i = a * 3, j = b * 3, v = 1 - u; choque(pos[i] * v + pos[j] * u, pos[i + 1] * v + pos[j + 1] * u, pos[i + 2] * v + pos[j + 2] * u, r, k); };
  const hueso = ([a, b], k) => { const i = a * 3, j = b * 3; tubo(pos[i], pos[i + 1], pos[i + 2], pos[j], pos[j + 1], pos[j + 2], radios[a], radios[b], k); };
  const anotar = i => { const k = toca[i]; k.si = true; k.x = c.x; k.y = c.y; k.z = c.z; };
  function apartar(a, b, u, sale) { // reparte lo que hay que mover entre los dos puntos del hueso
    const i = a * 3, j = b * 3, v = 1 - u, k = sale / (v * v + u * u);
    pos[i] += c.x * k * v; pos[i + 1] += c.y * k * v; pos[i + 2] += c.z * k * v;
    pos[j] += c.x * k * u; pos[j + 1] += c.y * k * u; pos[j + 2] += c.z * k * u;
    if (u < 0.85) anotar(a);
    if (u > 0.15) anotar(b);
  }
  function chocar(tolera) {
    for (const k of cerca) {
      const deja = tolera > 0 ? permiso.get(k) : null, barra = k && k.a;
      if (barra) {
        for (let h = 0; h < LARGOS.length; h++) {
          hueso(LARGOS[h], k);
          const sale = c.hay ? c.hondo - (deja ? deja[h] * tolera : 0) : 0;
          if (sale > 0) apartar(LARGOS[h][0], LARGOS[h][1], c.u, sale);
        }
        continue;
      }
      for (let i = 0; i < N; i++) {
        choque(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], radios[i], k);
        const sale = c.hay ? c.hondo - (deja ? deja[i] * tolera : 0) : 0;
        if (sale <= 0) continue;
        pos[i * 3] += c.x * sale; pos[i * 3 + 1] += c.y * sale; pos[i * 3 + 2] += c.z * sale;
        anotar(i);
      }
      for (let m = 0; m < medios.length; m++) {
        medio(medios[m], k);
        const sale = c.hay ? c.hondo - (deja ? deja[N + m] * tolera : 0) : 0;
        if (sale > 0) apartar(medios[m][0], medios[m][1], medios[m][2], sale);
      }
    }
  }
  // Con qué podría chocar en este paso: lo que toca la caja que encierra al cuerpo
  const _de = [0, 0, 0], _a = [0, 0, 0];
  function elegirCerca() {
    for (let e = 0; e < 3; e++) { _de[e] = Infinity; _a[e] = -Infinity; }
    for (let i = 0; i < pos.length; i++) { const e = i % 3; if (pos[i] < _de[e]) _de[e] = pos[i]; if (pos[i] > _a[e]) _a[e] = pos[i]; }
    const pasa = (x0, x1, z0, z1, y1) => x1 > _de[0] - SOBRA && x0 < _a[0] + SOBRA && z1 > _de[2] - SOBRA && z0 < _a[2] + SOBRA && y1 > _de[1] - SOBRA;
    cerca = [null];
    for (const k of solidos) {
      if (k.perfil) cerca.push(k);
      else if (k.a ? pasa(Math.min(k.a[0], k.b[0]), Math.max(k.a[0], k.b[0]), Math.min(k.a[2], k.b[2]), Math.max(k.a[2], k.b[2]), Math.max(k.a[1], k.b[1]))
        : pasa(k.x0, k.x1, k.z0, k.z1, k.rampa ? Math.max(k.y0, k.y1) : k.y1)) cerca.push(k);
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
    elegirCerca();
    for (let q = 0; q < VUELTAS; q++) {
      if (tono > 0) TONO.forEach(([a, b], i) => juntar(a, b, tonos[i], 0.22 * tono));
      limites.forEach(([a, b, min, max]) => {
        const d = dist(a, b), f = (b === P.cabeza ? 0.9 : 0.6) * (1 - tono * 0.9);
        if (min && d < min) juntar(a, b, min, f); else if (max && d > max) juntar(a, b, max, f);
      });
      if (articulado) rodillas(1 - tono);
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
    apoyado: i => toca[i].si, // si el punto i está tocando algo
    /* Lo suelta: `pos` y `vel` ya vienen con la pose y la velocidad que llevaba. `donde` = { piso, solidos }, ver parque/choques.js.
       cuerpo = cuánto cambia cada parte contra el cuerpo de siempre (lo que entrega proporciones()) */
    soltar(donde, cuerpo = DE_SIEMPRE) {
      piso = donde.piso;
      const [x, , z] = pos;
      solidos = donde.solidos.filter(k => k.perfil || (k.a ? Math.min(Math.hypot(k.a[0] - x, k.a[2] - z), Math.hypot(k.b[0] - x, k.b[2] - z)) : Math.hypot(Math.max(k.x0 - x, 0, x - k.x1), Math.max(k.z0 - z, 0, z - k.z1))) < CERCA);
      LIMITES.forEach(([a, b, min, max], i) => { const e = escalaLimite(a, b, cuerpo); limites[i][2] = min * e; limites[i][3] = max * e; });
      RADIO.forEach((r, i) => { radios[i] = r * grosor(i, cuerpo); });
      MEDIOS.forEach(([a, b, , r], i) => { medios[i][3] = r * (a >= P.puntaI ? 1 : esPierna(b) || esBrazo(b) ? cuerpo.extremidad : (grosor(a, cuerpo) + grosor(b, cuerpo)) / 2); });
      t = 0;
      HUESOS.forEach(([a, b], i) => { largos[i] = dist(a, b); });
      TONO.forEach(([a, b], i) => { tonos[i] = dist(a, b); });
      // Lo que ya estuviera tocando (los patines sobre el spot) sale de a poco, sin un golpe
      permiso.clear();
      const hondo = () => (c.hay ? c.hondo : 0);
      for (const k of [null, ...solidos]) {
        permiso.set(k, k && k.a ? LARGOS.map(h => { hueso(h, k); return hondo(); })
          : [...radios.map((r, i) => { choque(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], r, k); return hondo(); }), ...medios.map(m => { medio(m, k); return hondo(); })]);
      }
    },
    avanzar(dt) {
      const n = Math.max(1, Math.ceil(dt / PASO - 1e-6));
      for (let i = 0; i < n; i++) paso(dt / n);
    },
    get tiempo() { return t; }
  };
}
