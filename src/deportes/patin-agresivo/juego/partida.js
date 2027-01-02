/* Una partida: dos minutos y medio, y un cuerpo que aguanta hasta cierto punto. Las caídas y los golpes bajan la vida, según qué tan fuerte fueron; una línea limpia
   de tres trucos o más devuelve un poco. Si llega a cero, el patinador se lesiona y la partida termina. No sabe de pantallas: solo cuenta. */
export const DURA = 150, VIDA = 100;
const CAE = { base: 13, v: 2.2, vy: 3, muro: 6, tope: 42 }, GOLPE = { desde: 4.2, fuerza: 2.2, tope: 8, cada: 1.2 }, SANA = 2, ULTIMA = 8; // ULTIMA: segundos de más para terminar lo que ya venía haciendo

export function crearPartida() {
  const p = { tiempo: DURA, vida: VIDA, fin: null, caidas: 0 };
  let extra = 0, aguanta = 0; // aguanta: después de un golpe, un momento sin que cuente otro
  const herir = cuanto => { p.vida = Math.max(0, p.vida - Math.round(cuanto)); return p.vida; };
  return {
    p,
    // ocupado: va en el aire o en un borde. El tiempo se acaba cuando vuelve a rodar. Devuelve true en el momento en que termina
    correr(dt, ocupado) {
      if (p.fin) return false;
      aguanta -= dt;
      p.tiempo = Math.max(0, p.tiempo - dt);
      if (p.tiempo > 0 || (ocupado && (extra += dt) < ULTIMA)) return false;
      p.fin = 'tiempo';
      return true;
    },
    cae({ porque, v, vy }) {
      if (p.fin) return;
      p.caidas++;
      if (!herir(Math.min(CAE.tope, CAE.base + Math.max(0, v - 3) * CAE.v + Math.max(0, -vy - 3) * CAE.vy + (porque === 'muro' ? CAE.muro : 0)))) p.fin = 'lesion';
    },
    // Un choque sin caerse. Devuelve si dolió
    golpe(v) {
      if (p.fin || aguanta > 0 || v < GOLPE.desde) return false;
      aguanta = GOLPE.cada;
      if (!herir(Math.min(GOLPE.tope, (v - 3) * GOLPE.fuerza))) p.fin = 'lesion';
      return true;
    },
    limpia(trucos) { if (!p.fin && trucos >= 3) p.vida = Math.min(VIDA, p.vida + trucos * SANA); },
    terminar(como) { p.fin ??= como; }
  };
}
