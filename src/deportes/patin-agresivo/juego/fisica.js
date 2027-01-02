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
/* La stamina, de 0 a 1. Se gasta con el esfuerzo seguido (empujar, saltar, grindear) y vuelve rodando tranquilo. Con menos de `floja` va perdiendo fuerza:
   empuja menos, salta más bajo y equilibra peor. Nunca deja de poder jugar. */
const CANSA = { empujar: 0.06, salto: 0.045, alto: 0.035, grind: 0.04, cambio: 0.025, rodar: 0.1, quieto: 0.24, limpio: 0.05, floja: 0.3 };
const COPING = { v: 3.6, lado: 0.75, bajo: -0.3, alto: 0.75, sale: 2.3 }; // para engancharse al coping viniendo de la curva, y con cuánto salta de vuelta a ella
const TAU = Math.PI * 2, vuelta = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI, tope = (v, a, b) => Math.min(b, Math.max(a, v));

export function crearFisica(terreno, partida = terreno.partida, azar = Math.random) {
  const s = {
    x: 0, y: 0, z: 0, rumbo: 0, v: 0, vy: 0, vuelta: 0, aire: false, caido: false, rodado: 0, inclina: 0,
    normal: { x: 0, y: 1, z: 0 }, tiempoAire: 0, falta: 0, desdeY: 0, girado: 0, deQuarter: false,
    fakie: false, // si el salto partió rodando de espaldas
    espera: false, // al salir de un borde, la dirección que venía apretada equilibraba: hay que soltarla para girar
    energia: 1, cansado: false,
    quiere: false, hacia: 1, // si pidió un truco para el coping, y hacia qué lado de él iba
    grind: null, truco: 'frontside' // el que toca si se engancha
  };
  const avisos = [], avisar = (que, datos = {}) => avisos.push({ que, ...datos }), n = { x: 0, y: 1, z: 0 }, l = { u: 0, w: 0 };
  // Lo que el tutorial pone más fácil. equilibrio: 0 no se va, 1 normal. parte: qué tan chueco queda al enganchar. carril: va derecho, sin doblar ni frenar. muros: si chocar fuerte bota. cansa: si se gasta la stamina
  const ajustes = { equilibrio: 1, parte: EQ.parte, carril: false, muros: true, cansa: false }, DERECHO = { dobla: 0, empuja: false, frena: false };
  let salto = false, soltado = null, sinAgarrar = 0, otraVez = false, guia = null, alCoping = 0;

  // Cuánta fuerza le queda: 1 entero, 0 sin aire
  const fuerza = () => (ajustes.cansa ? Math.min(1, s.energia / CANSA.floja) : 1);
  function gastar(cuanto) { // negativo: descansa
    if (!ajustes.cansa) { s.energia = 1; s.cansado = false; return; }
    s.energia = tope(s.energia - cuanto, 0, 1);
    if (!s.cansado && s.energia < 0.12) { s.cansado = true; avisar('cansado'); } else if (s.cansado && s.energia > 0.45) { s.cansado = false; avisar('repuesto'); }
  }
  const poner = donde => {
    alCoping = 0;
    Object.assign(s, { x: donde.x, z: donde.z, rumbo: donde.rumbo, v: 0, vy: 0, vuelta: 0, aire: false, caido: false, girado: 0, inclina: 0, deQuarter: false, grind: null, fakie: false, espera: false, quiere: false });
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
    Object.assign(s, { aire: true, vy, tiempoAire: 0, desdeY: s.y, girado: 0, fakie: Math.cos(s.vuelta) < 0 !== s.deQuarter, espera: false }); // en un quarter ya se dio vuelta: cuenta cómo subió
    s.falta = caeEn();
  }
  // Al salir disparado de una curva: por dónde iba respecto del coping. Derecho hacia arriba, lo dice la dirección apretada
  const haciaDonde = (q, dobla = 0) => { const lado = Math.sin(s.rumbo - q.mira); s.hacia = Math.abs(lado) > 0.1 ? Math.sign(lado) : Math.sign(dobla) || 1; };
  const darseVuelta = () => { s.rumbo = vuelta(s.rumbo + Math.PI); s.vuelta = vuelta(s.vuelta + Math.PI); };
  const deFrente = q => Math.cos(s.rumbo - q.mira) < -0.5, subiendoA = () => Math.max(0, -(s.normal.x * Math.sin(s.rumbo) + s.normal.z * Math.cos(s.rumbo))) * s.v;
  // Va derecho a un quarter pero todavía está al pie: el truco queda guardado (alCoping) y sale cuando ya va subiendo
  function subePronto() {
    const aca = terreno.enQuarter(s.x, s.z), q = aca || terreno.enQuarter(s.x + Math.sin(s.rumbo) * s.v * 0.3, s.z + Math.cos(s.rumbo) * s.v * 0.3);
    if (!q || !deFrente(q) || s.v < 3) return false;
    return !aca || subiendoA() <= 1.2 || q.base + q.alto - s.y >= 1.4;
  }
  // conTruco: se saltó con el botón de un truco, así que también vale engancharse al coping
  function saltar(carga = 0, conTruco = false) {
    if (s.aire || s.caido) return false;
    if (conTruco && !s.grind && subePronto()) { alCoping = 1.3; return true; }
    alCoping = 0;
    const fuerte = (SALTO.chico + (SALTO.grande - SALTO.chico) * tope(carga, 0, 1)) * (0.86 + 0.14 * fuerza());
    gastar(CANSA.salto + CANSA.alto * tope(carga, 0, 1));
    salto = true; s.quiere = conTruco; guia = null;
    if (s.grind) soltar(SALIDA + 0.8 * tope(carga, 0, 1), false);
    else {
      const subiendo = Math.max(0, -(s.normal.x * Math.sin(s.rumbo) + s.normal.z * Math.cos(s.rumbo))) * s.v; // en una rampa, lo que ya sube
      const q = terreno.enQuarter(s.x, s.z);
      if (q && subiendo > 1) { // subiendo una curva: salta derecho hacia arriba y vuelve a caer en ella
        haciaDonde(q); darseVuelta();
        s.v = 0.35; s.deQuarter = true;
        let vy = Math.max(fuerte, subiendo * 0.7 + fuerte * 0.4);
        // Con un truco pedido va a buscar el coping: le da la altura que falta, y lo acerca mientras sube
        const falta = q.base + q.alto - s.y, lejos = q.largo + ((s.x - q.x) * q.s + (s.z - q.z) * q.c);
        if (conTruco && falta < 1.5) { vy = Math.max(vy, Math.sqrt(2 * GRAVEDAD * (falta + 0.3))); const t = vy / GRAVEDAD * 0.85; guia = { x: -q.s * (lejos - 0.1) / t, z: -q.c * (lejos - 0.1) / t, hasta: t }; }
        despegar(vy);
      } else despegar(fuerte + subiendo * 0.6);
    }
    avisar('salta');
    return true;
  }
  // El truco para el próximo borde; si ya va en uno, cambia ahí mismo
  // especial: es el segundo de dos toques seguidos, y reemplaza al que alcanzó a salir con el primero
  function pedirTruco(id, especial = false) {
    const cambia = s.grind && s.truco !== id;
    s.truco = id;
    otraVez = s.aire; if (s.aire) s.quiere = true;
    if (!cambia || s.caido) return;
    const corrige = especial && s.grind.cambios > 0 && s.grind.desde < 0.5;
    s.grind.desde = 0;
    s.grind.cambios++;
    if (corrige) { avisar('cambia', { truco: id, corrige }); return; }
    gastar(CANSA.cambio);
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
    if (s.vy > IMAN.subiendo || (s.deQuarter ? !s.quiere : s.v < 1.2)) return false;
    let mejor = null;
    for (const spot of terreno.spots) {
      if (Boolean(spot.coping) !== s.deQuarter || (spot === soltado && (sinAgarrar > 0 || !otraVez))) continue;
      const c = Math.cos(s.rumbo - spot.mira), dir = spot.coping ? s.hacia : c > 0 ? 1 : -1;
      if ((!spot.coping && Math.abs(c) < IMAN.angulo) || (spot.baja && dir < 0)) continue;
      const { u, w } = terreno.local(spot, s.x, s.z, l), medida = spot.coping ? COPING : IMAN;
      if (u < spot.u0 - 0.2 || u > spot.u1 + 0.2 || (dir > 0 ? spot.u1 - u : u - spot.u0) < 0.7) continue;
      const sobre = s.y - terreno.canto(spot, u);
      if (sobre < medida.bajo || sobre > medida.alto) continue;
      for (const o of spot.orillas) { const lejos = Math.abs(w - o); if (lejos < medida.lado && (!mejor || lejos < mejor.lejos)) mejor = { spot, o, w, u, dir, c, lejos }; }
    }
    if (!mejor) return false;
    const { spot, o, w, dir, c } = mejor, u = tope(mejor.u, spot.u0, spot.u1), antes = s.rumbo, rumbo = vuelta(spot.mira + (dir > 0 ? 0 : Math.PI));
    const deEspaldas = Math.cos(s.vuelta) < 0, cruzado = Math.abs(vuelta(s.vuelta - (deEspaldas ? Math.PI : 0)));
    // Mientras mantiene la dirección sigue girando en el aire, y engancha al soltarla o cuando ya llega al borde
    if ((pide.dobla || cruzado > CRUZADO) && (s.vy > 0 || s.y - terreno.canto(spot, u) > ULTIMO)) return false;
    if (cruzado > CRUZADO) { caerse('torcido'); return true; }
    // De qué lado queda el cuerpo: en un cajón, afuera; en una baranda, por donde venía; en el coping, del lado de la curva
    const afuera = spot.coping ? -1 : spot.baranda ? Math.sign(w) || 1 : Math.sign(o);
    s.grind = { spot, dir, afuera, u, atras: deEspaldas, pegado: Boolean(pide.dobla), t: 0, desde: 0, cambios: 0, eq: (azar() < 0.5 ? -1 : 1) * ajustes.parte, veq: 0, entra: u };
    const giro = Math.round(Math.abs(s.girado) / Math.PI) * 180;
    Object.assign(s, { aire: false, deQuarter: false, quiere: false, vuelta: deEspaldas ? Math.PI : 0, rumbo, v: spot.coping ? COPING.v : s.v * (0.55 + 0.45 * Math.abs(c)), vy: 0, inclina: 0 });
    alBorde(o);
    s.normal.x = s.normal.z = 0; s.normal.y = 1;
    s.giroRumbo = vuelta(antes - s.rumbo); // lo que se enderezó de golpe: quien dibuja lo reparte
    avisar('engancha', { truco: s.truco, giro, fakie: s.fakie, atras: deEspaldas, spot: spot.id });
    return true;
  }
  // Lo deja justo en el borde, a los metros en que va
  function alBorde(o = s.grind.orilla) {
    const g = s.grind, p = terreno.punto(g.spot, g.u, o);
    g.orilla = o; s.x = p.x; s.z = p.z; s.y = terreno.canto(g.spot, g.u);
  }
  function soltar(vy, hastaElFinal) {
    const { spot, dir, afuera, atras, t, u, entra } = s.grind, v = atras ? Math.PI : 0;
    s.grind = null;
    soltado = spot; sinAgarrar = IMAN.espera; otraVez = false;
    avisar('suelta', { spot: spot.id, baja: spot.baja, coping: Boolean(spot.coping), hastaElFinal, dura: t, largo: Math.abs(u - entra) });
    if (spot.coping) { // vuelve a la curva: cae hacia ella, y el cuerpo se da vuelta en el aire
      const antes = s.rumbo;
      Object.assign(s, { rumbo: spot.coping.mira, v: 0.9, deQuarter: true, quiere: false });
      s.vuelta = vuelta(antes + v - s.rumbo);
      despegar(Math.max(vy, COPING.sale));
    } else {
      s.rumbo = vuelta(spot.mira + Math.atan2(afuera * 0.17, dir));
      s.vuelta = v; // sale como venía: de frente o de fakie
      despegar(vy);
    }
    s.espera = true;
  }
  function enElBorde(pide, dt) {
    const g = s.grind, { spot, dir } = g, cae = (terreno.canto(spot, g.u + dir * 0.05) - terreno.canto(spot, g.u - dir * 0.05)) / 0.1;
    g.t += dt; g.desde += dt;
    if (!pide.dobla) g.pegado = false; // lo que venía apretado de girar no mueve el equilibrio hasta soltarlo
    s.v = tope(s.v + (-cae * GRAVEDAD * 0.4 - 0.14) * dt, 2.2, 9); // frena poco: en un borde largo hay que alcanzar a llegar
    g.u += dir * s.v / Math.hypot(1, cae) * dt;
    alBorde();
    gastar(CANSA.grind * dt);
    s.rodado += s.v * dt;
    g.veq += (g.eq * (EQ.huye + EQ.peor * Math.min(g.t, 5)) * (1.5 - 0.5 * fuerza()) * ajustes.equilibrio + (g.pegado ? 0 : pide.dobla) * EQ.mando * (0.5 + 0.5 * ajustes.equilibrio) * (g.cambios && g.desde < EQ.apunta ? EQ.blando : 1)) * dt;
    g.veq *= Math.exp(-dt * EQ.frena);
    g.eq = ajustes.equilibrio ? g.eq + g.veq * dt : 0;
    if (Math.abs(g.eq) >= 1) return caerse('equilibrio');
    if (dir > 0 ? g.u > spot.u1 : g.u < spot.u0) { salto = false; soltar(1.1, true); }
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
    s.vuelta = error; s.deQuarter = s.quiere = salto = false;
  }
  function chocar(nx, nz) {
    if (terreno.enQuarter(s.x, s.z) && s.v > 0.5) return; // lo resuelve la rampa
    const spot = terreno.spotEn(nx, nz, 0.24);
    if (s.v > 5.6 && !spot && ajustes.muros) return caerse('muro');
    const venia = s.v;
    // Resbala a lo largo; si no hay por dónde, se da vuelta
    if (spot && Math.abs(Math.cos(s.rumbo - spot.mira)) > 0.25) {
      const r = vuelta(spot.mira + (Math.cos(s.rumbo - spot.mira) > 0 ? 0 : Math.PI)), d = 0.05;
      if (terreno.libre(s.x + Math.sin(r) * d, s.z + Math.cos(r) * d, s.y)) { s.rumbo = r; s.v *= 0.8; avisar('roza', { v: venia }); return; }
    }
    const pasa = (x, z) => terreno.libre(x, z, s.y) && terreno.altura(x, z, s.y) - s.y < ESCALON;
    if (pasa(s.x, nz) && Math.abs(Math.cos(s.rumbo)) > 0.25) s.rumbo = Math.cos(s.rumbo) > 0 ? 0 : Math.PI;
    else if (pasa(nx, s.z) && Math.abs(Math.sin(s.rumbo)) > 0.25) s.rumbo = Math.sin(s.rumbo) > 0 ? Math.PI / 2 : -Math.PI / 2;
    else darseVuelta();
    s.v *= spot ? 0.8 : 0.55;
    avisar('roza', { v: venia });
  }
  function enElPiso(pide, dt) {
    if (alCoping > 0) { alCoping -= dt; if (!subePronto() && terreno.enQuarter(s.x, s.z)) { const va = subiendoA() > 1; alCoping = 0; if (va) { saltar(0.5, true); return; } } }
    terreno.normal(s.x, s.z, n);
    const k = 1 - Math.exp(-dt * 22);
    for (const e of ['x', 'y', 'z']) s.normal[e] += (n[e] - s.normal[e]) * k;
    const favor = n.x * Math.sin(s.rumbo) + n.z * Math.cos(s.rumbo), plano = Math.abs(favor) < 0.05; // + = cuesta abajo
    const rapido = ANDAR + (RAPIDO - ANDAR) * (0.3 + 0.7 * fuerza());
    gastar((pide.empuja && !pide.frena && plano ? CANSA.empujar : s.v < 1 ? -CANSA.quieto : -CANSA.rodar) * dt);
    if (pide.frena) s.v = Math.max(0, s.v - 7 * dt);
    else if (plano && s.v < ANDAR) s.v = Math.min(ANDAR, s.v + 3.2 * dt);
    else if (plano && pide.empuja && s.v < rapido) s.v = Math.min(rapido, s.v + 2.4 * dt);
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
      const spot = terreno.spotEn(s.x, s.z, 0.24);
      if (spot) { const q = terreno.punto(spot, 0, Math.sign(terreno.local(spot, s.x, s.z, l).w) || 1), cx = spot.x, cz = spot.z; s.x += (q.x - cx) * 1.5 * dt; s.z += (q.z - cz) * 1.5 * dt; } else {
        const alto = (x, z) => tope(terreno.base(x, z) - s.y, 0, 1) + (terreno.libre(x, z, s.y, 0) ? 0 : 1), dx = alto(s.x + 0.25, s.z) - alto(s.x - 0.25, s.z), dz = alto(s.x, s.z + 0.25) - alto(s.x, s.z - 0.25);
        s.x -= Math.sign(Math.abs(dx) > 0.2 ? dx : 0) * 1.5 * dt; s.z -= Math.sign(Math.abs(dz) > 0.2 ? dz : 0) * 1.5 * dt;
        apretado = terreno.libre(s.x, s.z, s.y, 0);
      }
    }
    const paso = s.v * n.y * dt, nx = s.x + Math.sin(s.rumbo) * paso, nz = s.z + Math.cos(s.rumbo) * paso, piso = terreno.altura(nx, nz, s.y);
    if (!terreno.libre(nx, nz, s.y, apretado ? 0.02 : 0.22) || piso - s.y > ESCALON) {
      // Arriba de un quarter: sale al aire, da media vuelta y vuelve a caer en la curva
      if (enCuesta && favor < -0.4) {
        const sube = s.v * -favor;
        haciaDonde(enCuesta, pide.dobla); darseVuelta();
        if (sube < 1.5) { s.v *= 0.8; return; }
        s.v = 0.35;
        s.deQuarter = true; if (alCoping > 0) { s.quiere = true; alCoping = 0; }
        despegar(sube);
        return;
      }
      chocar(nx, nz);
      return;
    }
    s.x = nx; s.z = nz; s.rodado += s.v * dt;
    if (s.y - piso > BORDE) { salto = false; despegar(Math.max(0, -favor * s.v)); return; } // desde una rampa de salto, sale con lo que subía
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
    if (guia && s.deQuarter && s.tiempoAire < guia.hasta) { nx += (guia.x - Math.sin(s.rumbo) * s.v) * dt; nz += (guia.z - Math.cos(s.rumbo) * s.v) * dt; }
    if (!terreno.libre(nx, nz, y, 0.12) || terreno.altura(nx, nz, y) - y > ESCALON + 0.2) {
      const spot = terreno.spotEn(nx, nz, 0.14);
      if (s.v > 2.5 && !spot && ajustes.muros && !s.deQuarter) return caerse('muro');
      if (spot) { // no alcanzó a subirse: se corre al lado, y sigue a lo largo si cabe
        const { u, w } = terreno.local(spot, s.x, s.z, l), a = terreno.punto(spot, u, w + (Math.sign(w) || 1) * 0.05), va = Math.cos(s.rumbo - spot.mira) * s.v * dt, b = terreno.punto(spot, u + va, terreno.local(spot, a.x, a.z, l).w);
        [nx, nz] = terreno.libre(b.x, b.z, y, 0.12) && terreno.base(b.x, b.z) <= y + 0.1 ? [b.x, b.z] : terreno.base(a.x, a.z) <= y + 0.1 ? [a.x, a.z] : [s.x, s.z];
      } else { nx = s.x; nz = s.z; }
      s.v *= 0.97;
    }
    terreno.normal(nx, nz, n);
    const k = 1 - Math.exp(-dt * (s.deQuarter ? 9 : 4)), cerca = s.deQuarter || s.falta - s.tiempoAire < 0.25;
    for (const e of ['x', 'y', 'z']) s.normal[e] += ((cerca ? n[e] : e === 'y' ? 1 : 0) - s.normal[e]) * k;
    s.x = nx; s.z = nz; s.y = y;
    const piso = terreno.altura(nx, nz, y + 0.1);
    if (y <= piso && (s.vy < 0 || terreno.enQuarter(nx, nz))) aterrizar(piso); // también si es la curva la que lo alcanza
    else if (y < piso) s.y = piso; // subiendo junto a una plataforma: nunca por dentro de ella
  }
  // ¿Si saltara ahora, alcanzaría a engancharse?
  function alAlcance() {
    return !s.aire && !s.grind && !s.caido && s.v > 2.5 && terreno.spots.some(spot => {
      if (spot.coping) return false;
      const c = Math.cos(s.rumbo - spot.mira), dir = c > 0 ? 1 : -1, { u, w } = terreno.local(spot, s.x, s.z, l), falta = dir > 0 ? spot.u0 - u : u - spot.u1;
      return Math.abs(c) > IMAN.angulo && !(spot.baja && dir < 0) && falta < 1.7 && falta > -3.5 && Math.abs(terreno.base(s.x, s.z) + spot.alto - terreno.canto(spot, u)) < 0.2 && spot.orillas.some(o => Math.abs(w - o) < 0.6);
    });
  }
  // Dónde ponerse para ir derecho a un obstáculo, al lado de su orilla. falta(): metros para llegar a su comienzo. pasado(): cuánto se alejó de su final
  function frenteA(id) {
    const spot = terreno.spots.find(o => o.id === id), dir = spot.baja ? 1 : -1, u = dir > 0 ? spot.u0 - 4.5 : spot.u1 + 6, punta = dir > 0 ? spot.u0 + 0.6 : spot.u1 - 0.6;
    return {
      ...terreno.punto(spot, u, Math.max(...spot.orillas) + 0.45), rumbo: vuelta(spot.mira + (dir > 0 ? 0 : Math.PI)), dir, spot,
      punta: { ...terreno.punto(spot, punta), y: terreno.canto(spot, punta) },
      pasado: () => dir * (terreno.local(spot, s.x, s.z, l).u - (dir > 0 ? spot.u1 : spot.u0))
    };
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
  return { s, fuerza, caerse, descansar: cuanto => gastar(-cuanto), avanzar, saltar, pedirTruco, poner, partida, ajustes, alAlcance, frenteA, parteNormal: EQ.parte };
}
