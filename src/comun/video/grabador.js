/* Graba en video lo que se va pintando en un lienzo. Hay dos caminos:
   - Cuadro por cuadro (VideoEncoder): cada cuadro toma el tiempo que necesite y el video sale parejo hasta en un equipo lento.
   - En vivo (MediaRecorder), si el navegador no tiene el otro: se graba a la velocidad en que se ve.
   Aquí no se sabe qué se graba: quien llama entrega cómo avanzar y pintar la escena. */
import { armarMp4 } from './mp4.js';

export const FPS = 30;
const PERFILES = ['avc1.640028', 'avc1.4d0028', 'avc1.42e028']; // H.264: high, main y baseline, hasta 1080p a 30
const EN_VIVO = ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
const PUNTOS_POR_BIT = 6.2; // calidad: 10 megabits por segundo en 1080 x 1920
const CLAVE_CADA = 60, COLA = 3, SIN_RESPUESTA = 12000;

const porCuadros = () => Boolean(window.isSecureContext && window.VideoEncoder && window.VideoFrame);
// El mejor mp4 y el mejor webm que acepte, en ese orden
const tiposEnVivo = () => {
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return [];
  return ['mp4', 'webm'].map(clase => EN_VIVO.find(t => t.includes(clase) && MediaRecorder.isTypeSupported(t))).filter(Boolean);
};
export const puedeGrabar = () => porCuadros() || tiposEnVivo().length > 0;

// Espera una promesa, pero suelta apenas se cancele
function oCancelar(promesa, senal) {
  if (senal.aborted) return Promise.reject(senal.reason);
  let soltar;
  const cancelado = new Promise((_, falla) => { soltar = () => falla(senal.reason); senal.addEventListener('abort', soltar); });
  return Promise.race([promesa, cancelado]).finally(() => senal.removeEventListener('abort', soltar));
}
const respiro = () => new Promise(listo => setTimeout(listo));
const pestanaVisible = senal => oCancelar(new Promise(listo => {
  const ver = () => { if (document.hidden) return; document.removeEventListener('visibilitychange', ver); listo(); };
  document.addEventListener('visibilitychange', ver);
  ver();
}), senal);

const bits = (ancho, alto) => Math.round(ancho * alto * FPS / PUNTOS_POR_BIT);
function cuadroPorCuadro(lienzo, config, senal) {
  const cuadros = [];
  let n = 0, falla = null, descripcion = null, color = null, seFue = false, desde = 0;
  const codificador = new VideoEncoder({
    output(trozo, meta) {
      const datos = new Uint8Array(trozo.byteLength), d = meta && meta.decoderConfig;
      trozo.copyTo(datos);
      desde = performance.now();
      cuadros.push({ datos, clave: trozo.type === 'key', us: trozo.timestamp });
      if (!d || !d.description || descripcion) return;
      descripcion = new Uint8Array(ArrayBuffer.isView(d.description) ? d.description.buffer.slice(d.description.byteOffset, d.description.byteOffset + d.description.byteLength) : d.description.slice(0));
      if (d.colorSpace) color = { primaries: d.colorSpace.primaries, matrix: d.colorSpace.matrix, fullRange: d.colorSpace.fullRange };
    },
    error(e) { falla = e; }
  });
  codificador.configure(config);
  // Cede el turno mientras `falta`. Si el codificador deja de entregar, no se espera para siempre
  async function esperar(falta) {
    desde = performance.now();
    do {
      await respiro(); // aquí el navegador pinta el avance y atiende los toques
      if (document.hidden) { seFue = true; await pestanaVisible(senal); desde = performance.now(); }
      if (falla) throw falla;
      if (performance.now() - desde > SIN_RESPUESTA) throw new Error('El codificador dejó de responder');
    } while (falta() && !senal.aborted);
  }
  return {
    tiempo: () => 1 / FPS,
    get seFue() { return seFue; },
    async agregar() {
      const cuadro = new VideoFrame(lienzo, { timestamp: Math.round(n * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
      try { codificador.encode(cuadro, { keyFrame: n % CLAVE_CADA === 0 }); } finally { cuadro.close(); }
      n++;
      await esperar(() => codificador.encodeQueueSize > COLA);
    },
    async terminar() {
      let cerrado = false;
      codificador.flush().then(() => { cerrado = true; }, error => { falla = falla || error; });
      await esperar(() => !cerrado);
      if (senal.aborted) throw senal.reason;
      return new Blob(armarMp4({ ancho: config.width, alto: config.height, fps: FPS, avcC: descripcion, cuadros, color }), { type: 'video/mp4' });
    },
    soltar() { if (codificador.state !== 'closed') codificador.close(); cuadros.length = 0; }
  };
}
const CALENTAR = 7000, PRIMER_DATO = 3000, SILENCIO = 700;
function enVivo(lienzo, tipo, senal) {
  const cinta = lienzo.captureStream(FPS), partes = [], ajustes = { mimeType: tipo, videoBitsPerSecond: bits(lienzo.width, lienzo.height) };
  const maquina = new MediaRecorder(cinta, ajustes);
  /* La primera vez, el codificador puede tardar segundos en partir, y lo que pase mientras tanto se pierde. Se graba antes
     un ensayo del primer cuadro, que se bota apenas suelta algo; después la cinta de verdad espera en pausa a que salga su
     primer cuadro. Al final pasa lo mismo: en pausa, entrega lo que le quedaba en la cola. */
  let ultimoDato = 0;
  const cuadro = () => oCancelar(new Promise(sigue => requestAnimationFrame(sigue)), senal);
  async function partir() {
    const ensayo = new MediaRecorder(cinta, ajustes), ctx = lienzo.getContext('2d'), desde = performance.now();
    let listo = false;
    ensayo.ondataavailable = e => { listo = listo || e.data.size > 0; };
    ensayo.onerror = () => { listo = true; };
    ensayo.start(200);
    try {
      while (!listo && performance.now() - desde < CALENTAR) {
        await cuadro();
        ctx.drawImage(lienzo, 0, 0); // solo se graba lo que cambia
      }
    } finally { if (ensayo.state !== 'inactive') ensayo.stop(); }
    maquina.start(200);
    ctx.drawImage(lienzo, 0, 0);
    for (let i = 0; i < 4; i++) await cuadro();
    maquina.pause();
    const pausa = performance.now();
    while (!ultimoDato && performance.now() - pausa < PRIMER_DATO) await cuadro(); // con la pestaña tapada, esto espera a que vuelva
    if (maquina.state === 'paused') maquina.resume();
  }
  let antes = 0, falla = null;
  maquina.ondataavailable = e => { if (e.data && e.data.size) { partes.push(e.data); ultimoDato = performance.now(); } };
  maquina.onerror = e => { falla = e.error || new Error('Se cortó la grabación'); };
  // Con la pestaña tapada no se dibuja: la cinta también espera
  const alTapar = () => {
    if (document.hidden && maquina.state === 'recording') maquina.pause();
    else if (!document.hidden && maquina.state === 'paused') { antes = 0; maquina.resume(); }
  };
  document.addEventListener('visibilitychange', alTapar);
  let ahora = 0;
  return {
    seFue: false,
    tiempo() { const dt = antes ? (ahora - antes) / 1000 : 1 / FPS; antes = ahora; return Math.min(0.1, dt); },
    async agregar() {
      if (maquina.state === 'inactive') await partir();
      const desde = ahora;
      do {
        ahora = await cuadro();
        if (falla) throw falla;
      } while (ahora - desde < 1000 / FPS - 4);
      if (!antes) antes = ahora - 1000 / FPS;
    },
    async terminar() {
      document.removeEventListener('visibilitychange', alTapar);
      if (maquina.state === 'recording') maquina.pause();
      const pausa = ultimoDato = performance.now();
      while (performance.now() - ultimoDato < SILENCIO && performance.now() - pausa < PRIMER_DATO) await cuadro();
      await oCancelar(new Promise(listo => { maquina.onstop = listo; maquina.stop(); }), senal);
      if (falla) throw falla;
      if (!partes.length) throw new Error('El video quedó sin datos');
      return new Blob(partes, { type: tipo.split(';')[0] });
    },
    soltar() {
      document.removeEventListener('visibilitychange', alTapar);
      maquina.onstop = null;
      if (maquina.state !== 'inactive') maquina.stop();
      cinta.getTracks().forEach(t => t.stop());
    }
  };
}

/* Pregunta si el equipo acepta esa forma de codificar. La primera vez, algunos se demoran varios segundos en revisar su
   gráfica: si no contesta luego se usa el codificador del propio navegador, y la próxima vez la respuesta ya está. */
const PACIENCIA = 500;
async function comoCodificar(config) {
  const responde = c => VideoEncoder.isConfigSupported(c).then(r => (r.supported ? c : null), () => null);
  const normal = responde(config), tarda = new Promise(listo => setTimeout(listo, PACIENCIA, 'tarda'));
  const pronto = await Promise.race([normal, tarda]);
  return pronto !== 'tarda' ? pronto : (await responde({ ...config, hardwareAcceleration: 'prefer-software' })) || normal;
}

/* Las maneras de grabar que tiene este equipo, de la mejor a la más segura. tamanos: [[ancho, alto], ...], del que se
   prefiere al más liviano. Que el navegador diga que puede no siempre es cierto, por eso se entrega la lista entera. */
async function maneras(tamanos) {
  const lista = [];
  if (porCuadros()) {
    for (const [width, height] of tamanos) {
      for (const codec of PERFILES) {
        const config = await comoCodificar({ codec, width, height, bitrate: bits(width, height), framerate: FPS, latencyMode: 'quality', avc: { format: 'avc' } });
        if (!config) continue;
        lista.push({ ancho: width, alto: height, crear: (lienzo, senal) => cuadroPorCuadro(lienzo, config, senal) });
        break;
      }
    }
  }
  const [ancho, alto] = tamanos[tamanos.length - 1]; // en vivo hay que alcanzar a dibujar: siempre el liviano
  tiposEnVivo().forEach(tipo => lista.push({ ancho, alto, crear: (lienzo, senal) => enVivo(lienzo, tipo, senal) }));
  return lista;
}

/* preparar(ancho, alto) entrega la escena: { avanzar(segundos), pintar(), soltar() }; avanzar responde false al terminar.
   senal: AbortSignal para cancelar. Devuelve el Blob, o falla con el motivo. Si una manera falla se prueba la siguiente. */
export async function grabarLienzo({ lienzo, tamanos, preparar, senal }) {
  const lista = await oCancelar(maneras(tamanos), senal);
  let motivo = new Error('Este navegador no puede grabar video'), repetida = false;
  for (let i = 0; i < lista.length; i++) {
    const { ancho, alto, crear } = lista[i];
    let escena = null, maquina = null;
    try {
      lienzo.width = ancho;
      lienzo.height = alto;
      escena = preparar(ancho, alto);
      maquina = crear(lienzo, senal);
      while (escena.avanzar(maquina.tiempo())) {
        escena.pintar();
        await maquina.agregar();
        if (senal.aborted) throw senal.reason;
      }
      return await maquina.terminar();
    } catch (error) {
      if (senal.aborted) throw senal.reason;
      console.warn('[GrindLab] No resultó grabar así:', ancho, alto, error);
      motivo = error;
      // Con la página tapada, el teléfono puede quitar el codificador: no es que no sirva, se parte de nuevo
      if (maquina && maquina.seFue && !repetida) { repetida = true; i--; }
    } finally {
      if (maquina) maquina.soltar();
      if (escena) escena.soltar();
    }
  }
  throw motivo;
}
