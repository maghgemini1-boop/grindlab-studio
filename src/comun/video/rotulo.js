/* Lo que va escrito sobre el video: el nombre del truco como sticker, la cadena si es un combo, y abajo la marca con la
   dirección de la página. Cada letrero se pinta una sola vez en un lienzo aparte y se copia en cada cuadro.
   Todo se mide sobre el lado corto del video, y nada sale de la zona que las redes dejan libre (ver FORMATOS). */

// arriba, abajo y lado: qué parte del video se deja sin nada importante. En vertical ahí van los botones de Reels y TikTok.
// marca: cuánto más arriba quedan los patines para no pasar detrás de la marca, que va abajo a la izquierda
export const FORMATOS = {
  vertical: { nombre: 'Vertical', medida: [1080, 1920], arriba: 0.14, abajo: 0.20, lado: 0.14, marca: 0.055 },
  cuadrado: { nombre: 'Cuadrado', medida: [1080, 1080], arriba: 0.04, abajo: 0.035, lado: 0.05, marca: 0.09 },
  horizontal: { nombre: 'Horizontal', medida: [1920, 1080], arriba: 0.045, abajo: 0.05, lado: 0.035, marca: 0 }
};
const SE_LEE = 14, LINEAS = 4; // cadena de un combo, de pie: letra más chica que se lee bien, y a cuántas líneas puede llegar
const LETRA = `px ${globalThis.document?.documentElement?.dataset?.letras ? '"Saira Condensed", ' : ''}"Barlow Condensed", "Arial Narrow", sans-serif`; // la misma de la app

// Rectángulo con cada esquina distinta, como cortado a mano
function recorte(x, ox, oy, w, h, [a, b, c, d]) {
  x.beginPath();
  x.moveTo(ox + a, oy);
  x.arcTo(ox + w, oy, ox + w, oy + h, b);
  x.arcTo(ox + w, oy + h, ox, oy + h, c);
  x.arcTo(ox, oy + h, ox, oy, d);
  x.arcTo(ox, oy, ox + w, oy, a);
  x.closePath();
}
function sticker(x, ox, oy, w, h, esquinas, borde, fondo, tinta) {
  recorte(x, ox, oy, w, h, esquinas);
  x.fillStyle = tinta;
  x.fill();
  recorte(x, ox + borde, oy + borde, w - borde * 2, h - borde * 2, esquinas.map(r => Math.max(1, r - borde)));
  x.fillStyle = fondo;
  x.fill();
}
function conBorde(x, texto, ox, oy, grosor, color, tinta) {
  x.lineWidth = grosor;
  x.strokeStyle = tinta;
  x.strokeText(texto, ox, oy);
  x.fillStyle = color;
  x.fillText(texto, ox, oy);
}
// Parte un nombre largo en dos líneas parejas, siempre entre palabras
function enDos(x, texto) {
  const palabras = texto.split(' ');
  let mejor = [texto], ancho = Infinity;
  for (let i = 1; i < palabras.length; i++) {
    const lineas = [palabras.slice(0, i).join(' '), palabras.slice(i).join(' ')], w = Math.max(...lineas.map(l => x.measureText(l).width));
    if (w < ancho) { ancho = w; mejor = lineas; }
  }
  return mejor;
}
function lienzoDe(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  return c;
}

/* leer(): { nombre, nivel: { texto, color } | null, cadena: [{ texto, giro, actual }] }. direccion: '' si no está en la web.
   Devuelve { leer(): actualiza el nombre y dice hasta dónde llega hacia abajo (parte del alto), pintar(ctx) }. */
export function crearRotulo({ formato, ancho, alto, leer, direccion }) {
  const { arriba, abajo, lado } = FORMATOS[formato], u = Math.min(ancho, alto) / 390; // 390: el ancho de teléfono para el que se diseñó la app
  const estilo = getComputedStyle(document.documentElement), color = n => estilo.getPropertyValue(`--${n}`).trim();
  const tinta = color('tinta'), papel = color('papel'), spray = color('spray'), sol = color('sol');
  const centrado = alto > ancho, margen = ancho * lado, cabe = ancho - margen * 2;
  const regla = lienzoDe(1, 1).getContext('2d');

  function pintarNombre({ nombre, nivel, cadena }) {
    const texto = nombre.toUpperCase(), borde = 2.5 * u, anillo = 3 * u, orilla = 14 * u, aire = 24 * u;
    let cuerpo = 31 * u, lineas = [texto];
    const mide = () => { regla.font = `800 ${cuerpo}${LETRA}`; return Math.max(...lineas.map(l => regla.measureText(l).width)); };
    const tope = (centrado ? Math.min(cabe, 330 * u) : ancho * 0.4) - (orilla + anillo) * 2; // si va a un lado, no llega a la cabeza
    if (mide() > tope) { cuerpo = 25 * u; mide(); lineas = enDos(regla, texto); }
    while (mide() > tope && cuerpo > 12 * u) cuerpo *= 0.94;
    const w = mide() + orilla * 2, renglon = cuerpo * 1.02, h = renglon * lineas.length + 13 * u;
    /* La cadena del combo. De pie va en una línea, achicada si no cabe; si quedaría muy chica para leerla, baja a las líneas que
       haga falta. En los otros formatos, un truco por línea: a lo largo taparía al patinador */
    const separa = centrado ? '  →  ' : '→ ', pedazos = cadena.map((p, i) => ({ ...p, antes: i ? (p.giro ? `${separa}${p.giro}${centrado ? '  ' : ' '}` : separa) : '' }));
    const cabeCadena = cabe - 8 * u, anchoDe = p => regla.measureText(p.antes + p.texto).width;
    let chico = 18 * u, seSuman = centrado ? Infinity : 0, largo = 0, renglones = []; // seSuman: hasta qué ancho se siguen sumando trucos a una línea
    const armarCadena = () => {
      regla.font = `800 ${chico}${LETRA}`;
      renglones = [];
      let van = 0;
      largo = 0;
      for (const p of pedazos) {
        if (renglones.length && van + anchoDe(p) <= seSuman) { renglones.at(-1).push(p); van += anchoDe(p); }
        else { const q = { ...p, antes: p.antes.trimStart() }; renglones.push([q]); van = anchoDe(q); }
        largo = Math.max(largo, van);
      }
    };
    armarCadena();
    if (centrado && chico * cabeCadena / largo < SE_LEE * u) {
      seSuman = cabeCadena;
      for (chico = 16 * u, armarCadena(); renglones.length > LINEAS && chico > 9 * u; armarCadena()) chico *= 0.94; // un combo larguísimo no puede tapar la escena
    }
    if (largo > cabeCadena) { chico *= cabeCadena / largo; armarCadena(); }
    const altoCadena = 22 * u * renglones.length;

    const total = Math.max(w, largo) + aire * 2, c = lienzoDe(total, h + aire * 2 + (pedazos.length ? 18 * u + altoCadena : 0)), x = c.getContext('2d');
    const cx = centrado ? total / 2 : aire + w / 2, cy = aire + h / 2;
    x.save();
    x.translate(cx, cy);
    x.rotate(-1.1 * Math.PI / 180);
    recorte(x, -w / 2 - anillo, -h / 2 - anillo, w + anillo * 2, h + anillo * 2, [14, 8, 16, 9].map(r => r * u));
    x.fillStyle = papel;
    x.fill();
    sticker(x, -w / 2, -h / 2, w, h, [11, 5, 13, 6].map(r => r * u), borde, papel, tinta);
    x.font = `800 ${cuerpo}${LETRA}`;
    x.fillStyle = tinta;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    lineas.forEach((l, i) => x.fillText(l, 0, (i - (lineas.length - 1) / 2) * renglon + cuerpo * 0.03));
    if (nivel) {
      x.font = `700 ${14.5 * u}${LETRA}`;
      const nw = x.measureText(nivel.texto).width + 16 * u, nh = 22 * u;
      x.translate(w / 2 + 8 * u - nw / 2, h / 2 + 4 * u);
      x.rotate(4.1 * Math.PI / 180);
      sticker(x, -nw / 2, -nh / 2, nw, nh, [6, 3, 7, 3].map(r => r * u), 2 * u, nivel.color, tinta);
      x.fillStyle = tinta;
      x.fillText(nivel.texto, 0, 0);
    }
    x.restore();
    x.font = `800 ${chico}${LETRA}`;
    x.textBaseline = 'middle';
    x.lineJoin = 'round';
    renglones.forEach((linea, i) => {
      const y = aire + h + (32 + 22 * i) * u;
      let en = centrado ? (total - linea.reduce((s, p) => s + x.measureText(p.antes + p.texto).width, 0)) / 2 : aire;
      linea.forEach(p => {
        if (p.antes) { conBorde(x, p.antes, en, y, 4.5 * u, papel, tinta); en += x.measureText(p.antes).width; }
        conBorde(x, p.texto, en, y, 4.5 * u, p.actual ? sol : papel, tinta);
        en += x.measureText(p.texto).width;
      });
    });
    const y0 = Math.round(alto * arriba - aire + anillo + 4 * u);
    return { lienzo: c, x: Math.round(centrado ? (ancho - total) / 2 : margen - aire + anillo), y: y0, hasta: (y0 + aire + h + (pedazos.length ? 42 + (centrado ? 22 * (renglones.length - 1) : 0) : nivel ? 16 : 4) * u) / alto };
  }

  function pintarMarca() {
    // En el cuadrado va todo en una línea: así ocupa poco alto y los patines quedan encima
    const enLinea = ancho === alto, cuerpo = (enLinea ? 22 : 27) * u, chico = 15.5 * u, aire = 10 * u, junto = 12 * u;
    regla.font = `800 ${cuerpo}${LETRA}`;
    const w = regla.measureText('GRINDLAB').width;
    regla.font = `700 ${chico}${LETRA}`;
    const largo = direccion ? regla.measureText(direccion).width : 0, total = (enLinea ? w + junto + largo : Math.max(w, largo)) + aire * 3, alta = cuerpo + 9 * u + (direccion && !enLinea ? chico * 1.35 : 0) + aire * 2;
    const c = lienzoDe(total, alta), x = c.getContext('2d');
    x.translate(aire, aire + 4 * u);
    x.lineJoin = 'round';
    x.textBaseline = 'top';
    x.save();
    x.rotate(-2.4 * Math.PI / 180);
    // La pincelada de abajo, igual a la del saludo
    const by = cuerpo * 0.93, bh = 6 * u;
    x.beginPath();
    [[0, 0.3], [0.4, 0], [1, 0.2], [0.98, 0.8], [0.55, 0.7], [0.02, 1]].forEach(([a, b]) => x.lineTo(a * w, by + b * bh));
    x.closePath();
    x.lineWidth = 5 * u;
    x.strokeStyle = tinta;
    x.stroke();
    x.font = `800 ${cuerpo}${LETRA}`;
    conBorde(x, 'GRINDLAB', 0, 0, 6 * u, papel, tinta);
    x.beginPath();
    [[0, 0.3], [0.4, 0], [1, 0.2], [0.98, 0.8], [0.55, 0.7], [0.02, 1]].forEach(([a, b]) => x.lineTo(a * w, by + b * bh));
    x.fillStyle = spray;
    x.fill();
    x.restore();
    if (direccion) {
      x.font = `700 ${chico}${LETRA}`;
      conBorde(x, direccion, enLinea ? w + junto : u, enLinea ? cuerpo - chico : by + bh + 3 * u, 4 * u, papel, tinta);
    }
    return { lienzo: c, x: Math.round((centrado ? ancho * 0.055 : margen) - aire), y: Math.round(alto * (1 - abajo) - alta + aire - 4 * u) };
  }

  const marca = pintarMarca();
  let titulo = null, clave = '';
  return {
    leer() {
      const datos = leer(), nueva = JSON.stringify(datos);
      if (nueva !== clave) { clave = nueva; titulo = pintarNombre(datos); }
      return titulo.hasta;
    },
    pintar(ctx) { [titulo, marca].forEach(l => ctx.drawImage(l.lienzo, l.x, l.y)); }
  };
}
