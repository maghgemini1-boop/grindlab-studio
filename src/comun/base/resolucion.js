/* Resolución que se acomoda sola al equipo. Mira cuánto tarda cada cuadro mientras se reproduce: si sobra
   tiempo sube la nitidez y si falta la baja. Cada cambio se pone a prueba, y si no sirvió se deshace.
   No conoce la pantalla ni el motor 3D: recibe tiempos y responde con una escala (así se puede probar sola). */
const NIVELES = [1, 1.25, 1.5, 1.75, 2];
const DESCARTE = 15;     // cuadros que se ignoran tras un cambio: el primero siempre sale caro
const VENTANA = 50;      // cuadros por medición
const LENTO = 21;        // ms: menos de unos 48 cuadros por segundo
const MUY_LENTO = 34;
const HOLGADO = 17.8;    // ms: va a 60 o más
const CUADRO = 16.7;     // ms disponibles a 60 por segundo, aunque la pantalla vaya a 90 o 120
const PACIENCIA = 40;    // mediciones antes de volver a probar algo que no resultó (medio minuto o más)

const mediana = lista => lista.slice().sort((a, b) => a - b)[lista.length >> 1];

export function crearMedidor({ inicial = 1.5, maximo = 2 } = {}) {
  let niveles, i, techo, suelo, tiempos = [], codigos = [], ignorar = 0, buenas = 0, prueba = null, espera = 0;

  function reiniciar(nuevoMaximo = maximo) {
    maximo = Math.max(1, nuevoMaximo);
    niveles = [...NIVELES.filter(n => n < maximo - 0.01), maximo];
    i = niveles.reduce((mejor, n, k) => (n <= inicial + 0.01 ? k : mejor), 0);
    techo = niveles.length - 1;
    suelo = 0;
    prueba = null;
    buenas = espera = 0;
    limpiar(DESCARTE * 3); // al partir, los primeros cuadros preparan materiales
  }
  function limpiar(cuantos = DESCARTE) { tiempos = []; codigos = []; ignorar = cuantos; }
  function ir(a, motivo, ms) {
    prueba = motivo ? { motivo, desde: i, ms } : null;
    i = a;
    buenas = 0;
    limpiar();
    return niveles[i];
  }
  // ms = lo que tardó el cuadro; codigo = cuánto trabajó la app antes de dibujar. Devuelve la escala nueva, o null
  function cuadro(ms, codigo = 0) {
    if (niveles.length < 2) return null;
    if (ignorar > 0) { ignorar--; return null; }
    tiempos.push(ms);
    codigos.push(codigo);
    if (tiempos.length < VENTANA) return null;
    const m = mediana(tiempos), c = mediana(codigos);
    tiempos = []; codigos = [];
    if (espera > 0 && --espera === 0) { techo = niveles.length - 1; suelo = 0; }

    if (prueba) {
      const { motivo, desde, ms: antes } = prueba;
      prueba = null;
      if (motivo === 'subir' && (m > LENTO || m > antes * 1.12)) { techo = desde; espera = PACIENCIA; return ir(desde); }
      // Bajar no ayudó: el freno es otro (ahorro de batería, por ejemplo). Se devuelve la nitidez
      if (motivo === 'bajar' && m > antes * 0.93) { suelo = desde; espera = PACIENCIA; return ir(desde); }
    }
    if (m > LENTO) {
      buenas = 0;
      if (i <= suelo || c > m * 0.65) return null; // si lo lento es el código, dibujar menos puntos no sirve
      techo = i - 1; // aquí ya se vio lento: no vuelve a subir por un buen rato
      espera = PACIENCIA;
      return ir(Math.max(suelo, i - (m > MUY_LENTO ? 2 : 1)), 'bajar', m);
    }
    buenas = m <= HOLGADO && c < Math.max(m, CUADRO) * 0.7 ? buenas + 1 : 0;
    if (buenas >= 2 && i < techo) return ir(i + 1, 'subir', m);
    return null;
  }
  reiniciar();
  return { cuadro, reiniciar, soltar: () => limpiar(), get escala() { return niveles[i]; } };
}
