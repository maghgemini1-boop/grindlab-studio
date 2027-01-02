/* Cómo se mueve el patinador en el juego. No dibuja ni sabe de botones: recibe lo que se pide y avisa lo que pasó, así se puede probar sola.
   Metros, segundos y radianes. rumbo: hacia dónde avanza (0 = +Z). vuelta: cuánto está girado el cuerpo respecto de eso (media vuelta = de espaldas). */
export const GRAVEDAD = 9.8;
export const ANDAR = 4.2, RAPIDO = 7.2;            // a cuánto rueda solo, y a cuánto llega si empuja
const DOBLA = 2.3, GIRA = 6.6, ESCALON = 0.24, BORDE = 0.14;
const SALTO = { chico: 3.9, grande: 4.9 };          // de un toque, o cargando con el botón apretado
const TORCIDO = 1.0;                                // más atravesado que esto al caer, se cae
// Al enganchar girando: hasta 45° se acomoda solo. sobre: a qué altura del borde ya no se puede seguir girando
const CRUZADO = Math.PI / 4, ULTIMO = 0.08;
const SALIDA = 4.2;                                 // con cuánto sale saltando del borde: alcanza para un 360
// El enganche: qué tan lejos del borde, a qué altura sobre él, y cuánto espera para volver a agarrar el que acaba de soltar.
// Ese mismo borde solo lo agarra de nuevo si se pide otro truco en el aire: así, saltar sirve para salir
const IMAN = { lado: 0.72, bajo: -0.14, alto: 0.6, subiendo: 2.4, angulo: 0.55, espera: 0.32 };
// El equilibrio: se va solo cada vez más rápido, y el joystick lo trae de vuelta.
// Al cambiar de truco la izquierda también apunta: por un rato (apunta) equilibra menos (blando)
const EQ = { huye: 2.1, peor: 0.3, mando: 5.2, frena: 0.9, parte: 0.09, cambio: 0.3, apunta: 0.35, blando: 0.25 };
const TAU = Math.PI * 2, vuelta = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI, tope = (v, a, b) => Math.min(b, Math.max(a, v));

export function crearFisica(terreno, partida = { x: -6.4, z: 12, rumbo: Math.PI }, azar = Math.random) {
  const s = {
    x: 0, y: 0, z: 0, rumbo: 0, v: 0, vy: 0, vuelta: 0, aire: false, caido: false, rodado: 0, inclina: 0,
    normal: { x: 0, y: 1, z: 0 }, tiempoAire: 0, falta: 0, desdeY: 0, girado: 0, deQuarter: false,
    fakie: false, // si el salto partió rodando de espaldas
    espera: false, // al salir de un borde, la dirección que venía apretada equilibraba: hay que soltarla para girar
    grind: null, truco: 'frontside' // el que toca si se engancha
  };
  const avisos = [], avisar = (que, datos = {}) => avisos.push({ que, ...datos }), n = { x: 0, y: 1, z: 0 };
  // Lo que el tutorial pone más fácil. equilibrio: 0 no se va, 1 normal. parte: qué tan chueco queda al enganchar. carril: va derecho, sin doblar ni frenar. muros: si chocar fuerte bota
  const ajustes = { equilibrio: 1, parte: EQ.parte, carril: false, muros: true }, DERECHO = { dobla: 0, empuja: false, frena: false };
  let salto = false, soltado = null, sinAgarrar = 0, otraVez = false;

  const poner = donde => {
    Object.assign(s, { x: donde.x, z: donde.z, rumbo: donde.rumbo, v: 0, vy: 0, vuelta: 0, aire: false, caido: false, girado: 0, inclina: 0, deQuarter: false, grind: null, fakie: false, espera: false });
    s.y = terreno.altura(s.x, s.z);
    terreno.normal(s.x, s.z, s.normal);
    soltado = null;
  };
  // Segundos que faltan para tocar el piso, siguiendo de largo como va
  function caeEn() {
    let t = 0;
    const vx = Math.sin(s.rumbo) * s.v, vz = Math.cos(s.rumbo) * s.v;
    while (t < 3) {
      t += 0.02;
      const y = s.y + s.vy * t - GRAVEDAD * t * t / 2, x = tope(s.x + vx * t, terreno.limites[0], terreno.limites[1]), z = tope(s.z + vz * t, terreno.limites[2], terreno.limites[3]);
      if (s.vy - GRAVEDAD * t < 0 && y <= terreno.altura(x, z, y)) break;
    }
    return t;
  }
  function despegar(vy) {
    Object.assign(s, { aire: true, vy, tiempoAire: 0, desdeY: s.y, girado: 0, fakie: Math.cos(s.vuelta) < 0, espera: false });
    s.falta = caeEn();
  }
  const darseVuelta = () => { s.rumbo = vuelta(s.rumbo + Math.PI); s.vuelta = vuelta(s.vuelta + Math.PI); };
  function saltar(carga = 0) {
    if (s.aire || s.caido) return false;
    const fuerza = SALTO.chico + (SALTO.grande - SALTO.chico) * tope(carga, 0, 1);
    salto = true;
    if (s.grind) soltar(SALIDA + 0.8 * tope(carga, 0, 1), false);
    else {
      const subiendo = Math.max(0, -(s.normal.x * Math.sin(s.rumbo) + s.normal.z * Math.cos(s.rumbo))) * s.v; // en una rampa, lo que ya sube
      if (terreno.enQuarter(s.x, s.z) && subiendo > 1) { // subiendo una curva: salta derecho hacia arriba y vuelve a caer en ella
        darseVuelta();
        s.v = 0.35; s.deQuarter = true;
        despegar(Math.max(fuerza, subiendo * 0.7 + fuerza * 0.4));
      } else despegar(fuerza + subiendo * 0.6);
    }
    avisar('salta');
    return true;
  }
  // El truco para el próximo borde; si ya va en uno, cambia ahí mismo
  // especial: es el segundo de dos toques seguidos, y reemplaza al que alcanzó a salir con el primero
  function pedirTruco(id, especial = false) {
    const cambia = s.grind && s.truco !== id;
    s.truco = id;
    otraVez = s.aire;
    if (!cambia || s.caido) return;
    const corrige = especial && s.grind.cambios > 0 && s.grind.desde < 0.5;
    s.grind.desde = 0;
    s.grind.cambios++;
    if (corrige) { avisar('cambia', { truco: id, corrige }); return; }
    s.grind.veq += (azar() < 0.5 ? -1 : 1) * EQ.cambio * ajustes.equilibrio;
    avisar('cambia', { truco: id });
  }
  function caerse(porque) {
    if (s.caido) return;
    s.caido = true;
    avisar('cae', { porque, v: s.v, vy: s.aire ? s.vy : 0 });
  }

  /* --- Grindear --- */
  function enganchar(pide) {
    const c = Math.cos(s.rumbo), dir = c > 0 ? 1 : -1;
    if (s.deQuarter || s.v < 1.2 || s.vy > IMAN.subiendo || Math.abs(c) < IMAN.angulo) return false;
    let mejor = null;
    for (const spot of terreno.spots) {
      if ((spot.baja && dir < 0) || (spot === soltado && (sinAgarrar > 0 || !otraVez))) continue;
      if (s.z < spot.z0 - 0.2 || s.z > spot.z1 + 0.2 || (dir > 0 ? spot.z1 - s.z : s.z - spot.z0) < 0.7) continue;
      const sobre = s.y - terreno.canto(spot, s.z);
      if (sobre < IMAN.bajo || sobre > IMAN.alto) continue;
      for (const x of spot.orillas) { const lejos = Math.abs(s.x - x); if (lejos < IMAN.lado && (!mejor || lejos < mejor.lejos)) mejor = { spot, x, lejos }; }
    }
    if (!mejor) return false;
    const { spot, x } = mejor;
    const deEspaldas = Math.cos(s.vuelta) < 0, cruzado = Math.abs(vuelta(s.vuelta - (deEspaldas ? Math.PI : 0)));
    // Mientras mantiene la dirección sigue girando en el aire, y engancha al soltarla o cuando ya llega al borde
    if ((pide.dobla || cruzado > CRUZADO) && (s.vy > 0 || s.y - terreno.canto(spot, s.z) > ULTIMO)) return false;
    if (cruzado > CRUZADO) { caerse('torcido'); return true; }
    // De qué lado queda el cuerpo: en un cajón, afuera; en una baranda, por donde venía
    const afuera = spot.baranda ? Math.sign(s.x - x) || 1 : Math.sign(x - spot.x);
    s.grind = { spot, dir, afuera, atras: deEspaldas, pegado: Boolean(pide.dobla), t: 0, desde: 0, cambios: 0, eq: (azar() < 0.5 ? -1 : 1) * ajustes.parte, veq: 0, entra: s.z };
    const giro = Math.round(Math.abs(s.girado) / Math.PI) * 180, antes = s.rumbo;
    Object.assign(s, { aire: false, x, vuelta: deEspaldas ? Math.PI : 0, rumbo: dir > 0 ? 0 : Math.PI, v: s.v * (0.55 + 0.45 * Math.abs(c)), vy: 0, inclina: 0 });
    s.normal.x = s.normal.z = 0; s.normal.y = 1;
    s.y = terreno.canto(spot, s.z);
    s.giroRumbo = vuelta(antes - s.rumbo); // lo que se enderezó de golpe: quien dibuja lo reparte
    avisar('engancha', { truco: s.truco, giro, fakie: s.fakie, atras: deEspaldas, spot: spot.id });
    return true;
  }
  function soltar(vy, hastaElFinal) {
    const { spot, dir, afuera, atras, t, entra } = s.grind;
    s.grind = null;
    soltado = spot; sinAgarrar = IMAN.espera; otraVez = false;
    s.rumbo = Math.atan2(afuera * 0.17, dir);
    s.vuelta = atras ? Math.PI : 0; // sale como venía: de frente o de fakie
    avisar('suelta', { spot: spot.id, baja: spot.baja, hastaElFinal, dura: t, largo: Math.abs(s.z - entra) });
    despegar(vy);
    s.espera = true;
  }
  function enElBorde(pide, dt) {
    const g = s.grind, { spot, dir } = g, cae = (terreno.canto(spot, s.z + dir * 0.05) - terreno.canto(spot, s.z - dir * 0.05)) / 0.1;
    g.t += dt; g.desde += dt;
    if (!pide.dobla) g.pegado = false; // lo que venía apretado de girar no mueve el equilibrio hasta soltarlo
    s.v = tope(s.v + (-cae * GRAVEDAD * 0.4 - 0.35) * dt, 1.6, 9);
    s.z += dir * s.v / Math.hypot(1, cae) * dt;
    s.y = terreno.canto(spot, s.z);
    s.rodado += s.v * dt;
    g.veq += (g.eq * (EQ.huye + EQ.peor * g.t) * ajustes.equilibrio + (g.pegado ? 0 : pide.dobla) * EQ.mando * (0.5 + 0.5 * ajustes.equilibrio) * (g.cambios && g.desde < EQ.apunta ? EQ.blando : 1)) * dt;
    g.veq *= Math.exp(-dt * EQ.frena);
    g.eq = ajustes.equilibrio ? g.eq + g.veq * dt : 0;
    if (Math.abs(g.eq) >= 1) return caerse('equilibrio');
    if (dir > 0 ? s.z > spot.z1 : s.z < spot.z0) { salto = false; soltar(1.1, true); }
  }

  function aterrizar(piso) {
    const error = vuelta(s.vuelta), deEspaldas = Math.abs(error) > Math.PI / 2, torcido = deEspaldas ? Math.PI - Math.abs(error) : Math.abs(error), bajaba = s.vy;
    s.y = piso;
    terreno.normal(s.x, s.z, n);
    if (torcido > TORCIDO) return caerse('torcido');
    s.aire = false; s.vy = 0; soltado = null;
    const favor = n.x * Math.sin(s.rumbo) + n.z * Math.cos(s.rumbo); // cayendo en una bajada, la caída se vuelve velocidad
    s.v = Math.max(0, s.v * n.y + Math.max(0, -bajaba) * favor);
    avisar('aterriza', { salto, giro: Math.round(Math.abs(s.girado) / Math.PI) * 180, desde: s.desdeY, hasta: piso, aire: s.tiempoAire, quarter: s.deQuarter });
    s.vuelta = error; s.deQuarter = salto = false;
  }
  function chocar(nx, nz) {
    if (terreno.enQuarter(s.x, s.z) && s.v > 0.5) return; // lo resuelve la rampa
    const spot = terreno.spotEn(nx, nz, 0.24);
    if (s.v > 5.6 && !spot && ajustes.muros) return caerse('muro');
    // Resbala a lo largo; si no hay por dónde, se da vuelta
    const pasa = (x, z) => terreno.libre(x, z, s.y) && terreno.altura(x, z, s.y) - s.y < ESCALON;
    if (pasa(s.x, nz) && Math.abs(Math.cos(s.rumbo)) > 0.25) s.rumbo = Math.cos(s.rumbo) > 0 ? 0 : Math.PI;
    else if (pasa(nx, s.z) && Math.abs(Math.sin(s.rumbo)) > 0.25) s.rumbo = Math.sin(s.rumbo) > 0 ? Math.PI / 2 : -Math.PI / 2;
    else darseVuelta();
    s.v *= spot ? 0.8 : 0.55;
    avisar('roza');
  }
  function enElPiso(pide, dt) {
    terreno.normal(s.x, s.z, n);
    const k = 1 - Math.exp(-dt * 22);
    for (const e of ['x', 'y', 'z']) s.normal[e] += (n[e] - s.normal[e]) * k;
    const favor = n.x * Math.sin(s.rumbo) + n.z * Math.cos(s.rumbo), plano = Math.abs(favor) < 0.05; // + = cuesta abajo
    if (pide.frena) s.v = Math.max(0, s.v - 7 * dt);
    else if (plano && s.v < ANDAR) s.v = Math.min(ANDAR, s.v + 3.2 * dt);
    else if (plano && pide.empuja && s.v < RAPIDO) s.v = Math.min(RAPIDO, s.v + 2.4 * dt);
    else if (plano) s.v = Math.max(ANDAR, s.v - 0.35 * dt);
    // Una escalera se sube a pie en la vida real: aquí rueda despacio hasta arriba, para no dejar a nadie abajo
    const enCuesta = terreno.enQuarter(s.x, s.z);
    s.v += GRAVEDAD * favor * (enCuesta || favor > 0 ? 1 : 0.1) * dt;
    if (!enCuesta && favor < -0.05) s.v = Math.max(s.v, 2.4);
    if (enCuesta && s.v <= 0.15 && favor < 0) { s.v = 0.2; darseVuelta(); }
    s.v = tope(s.v, 0, 10);
    s.rumbo = vuelta(s.rumbo - pide.dobla * DOBLA * (s.v > 5 ? 0.82 : 1) * dt);
    s.inclina += (pide.dobla * tope(s.v / 5, 0, 1) * 0.24 - s.inclina) * (1 - Math.exp(-dt * 8));
    // Cae de espaldas y sigue de espaldas, hasta que empuja
    const v = vuelta(s.vuelta), meta = Math.abs(v) > Math.PI / 2 && !(plano && pide.empuja) ? Math.PI * Math.sign(v) : 0;
    s.vuelta = meta + (v - meta) * Math.exp(-dt * (meta ? 9 : 6));

    // Cayó muy pegado a algo: se va corriendo hasta quedar libre
    let apretado = !terreno.libre(s.x, s.z, s.y);
    if (apretado) {
      const spot = terreno.spotEn(s.x, s.z, 0.24), lado = spot ? Math.sign(s.x - spot.x || 1) : 0;
      if (lado) s.x += lado * 1.5 * dt; else apretado = terreno.libre(s.x, s.z, s.y, 0);
    }
    const paso = s.v * n.y * dt, nx = s.x + Math.sin(s.rumbo) * paso, nz = s.z + Math.cos(s.rumbo) * paso, piso = terreno.altura(nx, nz, s.y);
    if (!terreno.libre(nx, nz, s.y, apretado ? 0.02 : 0.22) || piso - s.y > ESCALON) {
      // Arriba de un quarter: sale al aire, da media vuelta y vuelve a caer en la curva
      if (enCuesta && favor < -0.4) {
        const sube = s.v * -favor;
        darseVuelta();
        if (sube < 1.5) { s.v *= 0.8; return; }
        s.v = 0.35;
        s.deQuarter = true;
        despegar(sube);
        return;
      }
      chocar(nx, nz);
      return;
    }
    s.x = nx; s.z = nz; s.rodado += s.v * dt;
    if (s.y - piso > BORDE) { salto = false; despegar(0); return; }
    s.y = piso;
  }
  function enElAire(pide, dt) {
    s.tiempoAire += dt;
    sinAgarrar -= dt;
    if (!pide.dobla) s.espera = false;
    const g = s.espera ? 0 : -pide.dobla * GIRA * dt;
    s.vuelta += g; s.girado += g;
    if (!pide.dobla || s.espera) { // al soltar el joystick termina de cuadrarse solo, si ya va cerca
      const v = vuelta(s.vuelta), meta = Math.abs(v) > Math.PI / 2 ? Math.PI * Math.sign(v) : 0;
      if (Math.abs(v - meta) < (s.deQuarter && !s.girado ? 4 : 0.75)) s.vuelta = meta + (v - meta) * Math.exp(-dt * 6);
    }
    s.inclina *= Math.exp(-dt * 8);
    s.vy -= GRAVEDAD * dt;
    if (enganchar(pide)) return;
    let nx = s.x + Math.sin(s.rumbo) * s.v * dt, nz = s.z + Math.cos(s.rumbo) * s.v * dt;
    const y = s.y + s.vy * dt;
    if (!terreno.libre(nx, nz, y, 0.12) || terreno.altura(nx, nz, y) - y > ESCALON + 0.2) {
      const spot = terreno.spotEn(nx, nz, 0.14);
      if (s.v > 2.5 && !spot && ajustes.muros) return caerse('muro');
      if (spot) s.x += Math.sign(s.x - spot.x || 1) * 0.05; // no alcanzó a subirse: se corre al lado
      s.v *= 0.97; nx = s.x; nz = s.z + (spot && terreno.libre(s.x, nz, y, 0.12) ? nz - s.z : 0);
    }
    terreno.normal(nx, nz, n);
    const k = 1 - Math.exp(-dt * (s.deQuarter ? 9 : 4)), cerca = s.deQuarter || s.falta - s.tiempoAire < 0.25;
    for (const e of ['x', 'y', 'z']) s.normal[e] += ((cerca ? n[e] : e === 'y' ? 1 : 0) - s.normal[e]) * k;
    s.x = nx; s.z = nz; s.y = y;
    const piso = terreno.altura(nx, nz, y + 0.1);
    if (y <= piso && (s.vy < 0 || terreno.enQuarter(nx, nz))) aterrizar(piso); // también si es la curva la que lo alcanza
  }
  // ¿Si saltara ahora, alcanzaría a engancharse?
  function alAlcance() {
    const dir = Math.cos(s.rumbo) > 0 ? 1 : -1;
    return !s.aire && !s.grind && !s.caido && s.v > 2.5 && terreno.spots.some(spot => {
      const falta = dir > 0 ? spot.z0 - s.z : s.z - spot.z1;
      return !(spot.baja && dir < 0) && falta < 1.7 && falta > -3.5 && spot.orillas.some(x => Math.abs(s.x - x) < 0.6);
    });
  }
  // Dónde ponerse para ir derecho a un obstáculo, al lado de su orilla
  function frenteA(id) {
    const spot = terreno.spots.find(o => o.id === id), dir = spot.baja ? 1 : -1;
    return { x: Math.max(...spot.orillas) + 0.45, z: dir > 0 ? spot.z0 - 6 : spot.z1 + 6, rumbo: dir > 0 ? 0 : Math.PI, fin: dir > 0 ? spot.z1 : spot.z0, dir, spot };
  }
  const PASO = 1 / 120;
  let resto = 0;
  // pide: { dobla: -1 a 1 (+ = derecha), empuja, frena }. Devuelve lo que pasó en este rato
  function avanzar(pide, dt) {
    resto = Math.min(resto + dt, 0.1);
    while (resto >= PASO && !s.caido) { (s.grind ? enElBorde : s.aire ? enElAire : enElPiso)(ajustes.carril && !s.grind ? DERECHO : pide, PASO); resto -= PASO; }
    return avisos.splice(0);
  }
  poner(partida);
  return { s, avanzar, saltar, pedirTruco, poner, partida, ajustes, alAlcance, frenteA, parteNormal: EQ.parte };
}
