/* Las páginas de contenido (portada, Historia, La Mordida, La ciudad, Grinds y Guía): HTML sin código, para que se lean rápido y los buscadores las entiendan.
   Las palabras salen de textos/; aquí solo va el orden. construir.mjs las arma con el interruptor "paginas".
   enLaWeb: las direcciones de grindlab.tech. Si no, van relativas a dist/, para revisarlas en el computador. */
import { createHash } from 'node:crypto';
import { leerTextos } from './textos.mjs';
import { icono, PRONTO } from './iconos.mjs';

const FOTOS = ['soul', 'skyhood', 'oasis', 'wiredville', 'leaks'];
const DIBUJOS = ['comodidad', 'pausa', 'cable', 'mordida', 'lluvia', 'empalmador', 'sorda', 'taller', 'rutas'];

// Un dibujo por truco, sacado de los manuales de nomenclatura
const GRINDS = ['anatomia-costado', 'anatomia-abajo', 'makio', 'soul', 'acid', 'soyale', 'mizou', 'pornstar', 'mistrial', 'alley-oop', 'truespin', 'zerospin',
  'frontside', 'backside', 'neutro', 'royale', 'farv', 'unity', 'savannah', 'backslide', 'torque', 'fastslide', 'pudslide', 'de-frente', 'frame-zerospin', 'inspin', 'outspin'];

/* Qué abre el ▶ de cada dibujo: el nombre del truco en el visor, y cómo se entra (ver estado/pedido.js del patín). Sin fila no hay ▶:
   el Zerospin de Soul no la tiene, porque el visor, desde fakie, da media vuelta antes de caer. */
const EN_VISOR = {
  makio: 'makio', soul: 'soul', acid: 'acid', soyale: 'soyal', mizou: 'mizou', pornstar: 'pornstar', mistrial: 'mistrial',
  'alley-oop': 'soul&entrada=alley-oop&giro=180', truespin: 'soul&entrada=truespin&giro=180',
  frontside: 'fs-grind', backside: 'bs-grind', neutro: 'fs-grind', royale: 'fs-royale', farv: 'fs-farv', unity: 'fs-unity', savannah: 'fs-savannah',
  backslide: 'fs-backslide', torque: 'fs-torque', fastslide: 'fs-fastslide', pudslide: 'fs-pudslide',
  'de-frente': 'fs-grind&entrada=de-frente', 'frame-zerospin': 'fs-grind&entrada=fakie', inspin: 'bs-grind&entrada=alley-oop&giro=270', outspin: 'fs-grind&entrada=truespin&giro=270'
};

// Prueba ante Google Search Console de que la página es nuestra. No es una clave, pero si se borra, Google deja de reconocerla
const GOOGLE = '<meta name="google-site-verification" content="EkGbzMa6XxZ0j0pvyjR05EkBXA9lhXz-lDpMG0dJON8" />';

const CABLES = `<svg class="cables" viewBox="0 0 1200 80" preserveAspectRatio="none" aria-hidden="true">
<path d="M0 8C260 86 520 70 700 24S1040 74 1200 16" stroke="#c8763a" stroke-width="4"/>
<path d="M0 30C240 84 690 86 900 40S1120 26 1200 50" stroke="#2c2154" stroke-width="9"/>
<path d="M0 30C240 84 690 86 900 40S1120 26 1200 50" stroke="#00e5ff" stroke-width="1.5"/>
<path d="M0 4C420 62 800 68 1200 6" stroke="#ff1fa8" stroke-width="2"/>
<path d="M330 56V80" stroke="#c8763a" stroke-width="2"/><path d="M905 40V72" stroke="#2c2154" stroke-width="3"/>
<path class="pulso" d="M0 8C260 86 520 70 700 24S1040 74 1200 16" stroke="#ffd9b0" stroke-width="4"/>
<path class="pulso dos" d="M0 30C240 84 690 86 900 40S1120 26 1200 50" stroke="#aef4ff" stroke-width="3"/>
<path class="pulso tres" d="M0 4C420 62 800 68 1200 6" stroke="#ffc2e6" stroke-width="3"/></svg>`;
const TIRA = '<div class="tira" aria-hidden="true"></div>';

export async function armarPaginas({ leer, leerBinario, estilos, logo, cabeza, poner, enLaWeb, abiertos }) {
  const general = leerTextos(await leer('textos/general.txt'), 'general.txt');
  const [portada, historia, mordida, ciudad, guia, grinds, soul, frame, privacidad, nosotros] = await Promise.all(['portada', 'historia', 'la-mordida', 'ciudad', 'guia', 'grinds', 'grinds-soul', 'grinds-frame', 'privacidad', 'quienes-somos']
    .map(async n => leerTextos(await leer(`textos/${n}.txt`), `${n}.txt`)));

  const archivos = {};
  const imagenes = [...FOTOS.map(n => `${n}.jpg`), ...GRINDS.map(n => `grinds/${n}.webp`)];
  const datos = await Promise.all(imagenes.map(n => leerBinario(`src/publico/paginas/${n}`)));
  const huella = createHash('sha256'); datos.forEach(f => huella.update(f));
  const v = huella.digest('hex').slice(0, 10);
  imagenes.forEach((n, i) => { archivos[`dist/paginas/${n}`] = datos[i]; });

  // Desde una página guardada en una carpeta (dist/historia/index.html), dist/ queda un nivel más arriba
  const raiz = enLaWeb ? '/' : '../';
  const foto = n => `${raiz}paginas/${n}.jpg?v=${v}`;
  const ir = {
    portada: enLaWeb ? '/' : '../portada/index.html',
    historia: enLaWeb ? '/historia' : '../historia/index.html',
    mordida: enLaWeb ? '/la-mordida' : '../la-mordida/index.html',
    ciudad: enLaWeb ? '/ciudad' : '../ciudad/index.html',
    guia: enLaWeb ? '/guia' : '../guia/index.html',
    grinds: enLaWeb ? '/grinds' : '../grinds/index.html',
    soul: enLaWeb ? '/grinds-soul' : '../grinds-soul/index.html',
    frame: enLaWeb ? '/grinds-frame' : '../grinds-frame/index.html',
    privacidad: enLaWeb ? '/privacidad' : '../privacidad/index.html',
    nosotros: enLaWeb ? '/quienes-somos' : '../quienes-somos/index.html',
    visor: enLaWeb ? '/visor' : '../index.html',
    truco: que => (enLaWeb ? `/patin#ver=${que}` : `../patin/index.html?ver=${que}#patin`).replaceAll('&', '&amp;'),
    deporte: d => (enLaWeb ? `/${d}` : `../${d}/index.html#${d}`)
  };
  const dibujos = Object.fromEntries(await Promise.all(DIBUJOS.map(async n => [n, (await leer(`src/paginas/dibujos/${n}.svg`)).trim()])));
  // Al dibujo se le ponen su descripción y, si las tiene, sus palabras escritas, todo desde textos/
  const dibujo = (n, t, clave) => {
    let svg = dibujos[n].replace(/aria-label="[^"]*"/, () => `aria-label="${t.plano(clave)}"`);
    if (n === 'mordida') {
      const palabras = ['talon', 'muerde', 'matas', 'reves'].map(k => t.t(`dibujo.${k}`));
      let i = 0;
      svg = svg.replace(/(<text[^>]*>)[^<]*(<\/text>)/g, (_, a, b) => `${a}${palabras[i++]}${b}`);
    }
    return `<div class="dibujo">${svg}</div>`;
  };

  const marca = await logo('logo', 'role="img" aria-label="GrindLab"');
  const marcaPie = await logo('logo-pie', 'aria-hidden="true"');
  const menu = `<header class="barra"><a href="${ir.portada}" class="marca">${marca}</a>
<nav aria-label="Secciones"><a href="${ir.portada}#deportes">${general.t('menu.deportes')}</a><a href="${ir.historia}">${general.t('menu.historia')}</a><a href="${ir.mordida}">${general.t('menu.mordida')}</a><a href="${ir.ciudad}">${general.t('menu.ciudad')}</a><a href="${ir.grinds}">${general.t('menu.grinds')}</a><a href="${ir.guia}">${general.t('menu.guia')}</a></nav></header>`;
  const pie = `<footer class="pie"><div class="caja"><div class="firma"><img src="${raiz}iconos/icono-192.png" alt="" width="52" height="52">${marcaPie}</div><p>${general.t('pie.aviso')}</p><nav class="legal" aria-label="Sobre GrindLab"><a href="${ir.nosotros}">${general.t('pie.nosotros')}</a><a href="${ir.privacidad}">${general.t('pie.privacidad')}</a></nav></div></footer>`;

  const pagina = (ruta, t, cuerpo, extra = '') => {
    const ficha = { titulo: t.plano('buscador.titulo'), descripcion: t.plano('buscador.descripcion'), resumen: t.plano('buscador.descripcion'), ruta: ruta.replace(/([^/])$/, '$1/'), imagen: 'inicio/compartir-skate.png', muestra: t.plano('buscador.titulo') };
    const suCabeza = poner(Object.entries(ficha).reduce((c, [k, texto]) => c.replaceAll(`{{${k}}}`, () => texto), cabeza));
    return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
  ${suCabeza}${extra}
<style>${estilos}</style>
</head>
<body>
${menu}
<main>
${cuerpo}
</main>
${pie}
</body>
</html>
`;
  };

  const titulo = (t, k, clase = '') => `<h2 class="gl ${clase}">${t.t(k)}</h2>`;
  const lema = (t, k, clase = '') => `<p class="lema ${clase}">${t.t(k)}</p>`;
  const seccion = (dentro, id = '') => `<section class="franja"${id ? ` id="${id}"` : ''}><div class="caja">${dentro}</div></section>`;
  const nota = (t, titular, texto) => `<aside class="nota"><p><strong>${t.t(titular)}</strong>${t.t(texto)}</p></aside>`;

  // --- Portada
  const deporte = (d, color) => `<a class="deporte ${color}" href="${ir.deporte(d)}"><img src="${raiz}inicio/${d}.webp" alt="" loading="lazy">
<span class="nombre">${icono(d)}<span>${portada.t(`deportes.${d}`)}</span></span><span class="ir">${portada.t('deportes.abrir')}</span></a>`;
  // Los que ya abrieron (en el laboratorio) llevan a su Estudio; el resto, solo su nombre
  const chips = PRONTO.map(([id, nombre]) => (abiertos.includes(id)
    ? `<li><a href="${ir.deporte(id)}">${icono(id)}${nombre}</a></li>` : `<li><span>${icono(id)}${nombre}</span></li>`)).join('');
  const parque = k => `<figure class="ficha"><img src="${foto(k)}" alt="${portada.plano(`parques.${k}`)}" loading="lazy"><figcaption><strong>${portada.t(`parques.${k}`)}</strong><span>${portada.t(`parques.${k}.texto`)}</span></figcaption></figure>`;
  const inicio = `<section class="heroe"><img class="foto" src="${foto('soul')}" alt="${portada.plano('inicio.foto')}">
<div class="velo">${lema(portada, 'inicio.lema', 'celeste')}<h1 class="gl">${portada.t('inicio.titulo')}</h1><p class="bajada">${portada.t('inicio.texto')}</p>
<p class="acciones"><img src="${raiz}iconos/icono-192.png" alt="" width="64" height="64"><a class="boton" href="${ir.visor}">${portada.t('inicio.boton')}</a></p></div></section>
${seccion(`${lema(portada, 'cuento.lema')}${titulo(portada, 'cuento.titulo')}<p class="destacado">${portada.t('cuento.destacado')}</p><p class="angosto">${portada.t('cuento.texto')}</p><p><a class="enlace" href="${ir.historia}">${portada.t('cuento.enlace')}</a></p>`)}
${CABLES}
${seccion(`${titulo(portada, 'deportes.titulo')}<div class="rejilla">${deporte('patin', 'magenta')}${deporte('skate', 'celeste')}</div>
<h3 class="pronto">${portada.t('deportes.pronto')}</h3><ul class="chips">${chips}</ul>${nota(portada, 'nota.titulo', 'nota.texto')}<p><a class="enlace" href="${ir.grinds}">${portada.t('deportes.grinds')}</a></p>`, 'deportes')}
${seccion(`${lema(portada, 'visor.lema', 'celeste')}${titulo(portada, 'visor.titulo')}<div class="rejilla cuatro">${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `<div class="recuadro ${['celeste', 'magenta', 'cobre', 'lila'][(n - 1) % 4]}"><strong>${portada.t(`visor.${n}`)}</strong>${portada.t(`visor.${n}.texto`)}</div>`).join('')}</div><p><a class="enlace" href="${ir.guia}">${portada.t('visor.enlace')}</a></p>`)}
${TIRA}
${seccion(`${lema(portada, 'parques.lema')}${titulo(portada, 'parques.titulo')}<div class="rejilla">${['skyhood', 'oasis', 'wiredville'].map(parque).join('')}</div>`)}`;
  // Los enlaces de antes a un deporte (grindlab.tech/#skate) siguen llegando a él
  // Y quien ya usaba la app tiene guardado un sw.js de cuando todas las direcciones eran la misma página: le entrega esta portada también en
  // /patin. Con /index.html al final no se mete, y abre el visor
  const antiguos = enLaWeb ? `\n  ${GOOGLE}\n  <script>if (/^\\/(patin|skate)\\/?$/.test(location.pathname)) location.replace(location.pathname.replace(/\\/$/, '') + '/index.html' + location.hash); else if (/^#(patin|skate|quads|slide)$/.test(location.hash)) location.replace('/' + location.hash.slice(1));</script>` : '';
  archivos[enLaWeb ? 'dist/index.html' : 'dist/portada/index.html'] = pagina('/', portada, inicio, antiguos);

  // --- Historia
  const capitulo = (k, lado, { color = '', alReves = false, extra = '' } = {}) => seccion(`<div class="capitulo${alReves ? ' al-reves' : ''}"><div>${titulo(historia, `${k}.titulo`, color)}${historia.parrafos(`${k}.texto`)}${extra}</div>${lado}</div>`);
  const tarjeta = (k, color) => `<div class="recuadro ${color}"><strong>${historia.t(k)}</strong>${historia.t(`${k}.texto`)}</div>`;
  const nivel = (k, img, parqueNombre) => `<figure class="ficha"><img src="${foto(img)}" alt="${portada.plano(`parques.${parqueNombre}`)}" loading="lazy"><figcaption><strong>${historia.t(`ciudad.${k}`)}</strong><em>${portada.t(`parques.${parqueNombre}`)}</em><span>${historia.t(`ciudad.${k}.texto`)}</span></figcaption></figure>`;
  const cuento = `<section class="portadilla"><div class="caja">${lema(historia, 'inicio.lema', 'celeste')}<h1 class="gl">${historia.t('inicio.titulo')}</h1><p class="destacado">${historia.t('inicio.texto')}</p></div></section>
${CABLES}
${seccion(`${titulo(historia, 'cronologia.titulo')}<ol class="cronologia">${historia.lista('cronologia').map(([a, b]) => `<li><strong>${a}</strong>${b}</li>`).join('')}</ol>`)}
${capitulo('comodidad', dibujo('comodidad', historia, 'comodidad.dibujo'))}
${capitulo('pausa', dibujo('pausa', historia, 'pausa.dibujo'), { color: 'magenta', alReves: true })}
${capitulo('cable', dibujo('cable', historia, 'cable.dibujo'), { color: 'celeste', extra: tarjeta('cable.eter', 'celeste') + tarjeta('cable.red', 'cobre') })}
${CABLES}
${seccion(`${titulo(historia, 'ciudad.titulo')}<div class="rejilla">${nivel('copas', 'skyhood', 'skyhood')}${nivel('marana', 'oasis', 'oasis')}${nivel('subsuelo', 'wiredville', 'wiredville')}</div>`)}
${capitulo('leaks', `<div class="dibujo"><img class="foto" src="${foto('leaks')}" alt="${historia.plano('leaks.foto')}" loading="lazy"></div>`, { color: 'celeste', alReves: true })}
${capitulo('mordida', dibujo('mordida', historia, 'mordida.dibujo'), { color: 'magenta', extra: `<p><a class="enlace" href="${ir.mordida}">${historia.t('mordida.enlace')}</a></p>` })}
${CABLES}
${seccion(`${titulo(historia, 'jerga.titulo', 'celeste')}<dl class="rejilla jerga">${historia.lista('jerga').map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`)}
${TIRA}
${seccion(`${titulo(historia, 'final.titulo')}<p>${historia.t('final.texto')}</p><div class="ancho">${dibujo('lluvia', historia, 'final.dibujo')}</div>
<p class="acciones"><a class="boton" href="${ir.portada}#deportes">${historia.t('final.boton')}</a><a class="enlace" href="${ir.ciudad}">${historia.t('final.ciudad')}</a></p><p class="apagados">${icono('slide')}${icono('quads')}${icono('bmx')}<span>${historia.t('final.pronto')}</span></p>`)}`;
  archivos['dist/historia/index.html'] = pagina('/historia', historia, cuento);

  // --- La Mordida
  const paso = (n, extra = '') => `<li><span class="numero">${n}</span><strong>${mordida.t(`pasos.${n}`)}</strong><p>${mordida.t(`pasos.${n}.texto`)}</p>${extra}</li>`;
  const equipo = (k, color, iconos, destino) => `<article class="equipo ${color}"><div class="iconos">${iconos.map(i => icono(i)).join('')}</div><h3>${mordida.t(`${k}.nombre`)}</h3>
<h4>${mordida.t('equipo.donde')}</h4><p>${mordida.t(`${k}.donde`)}</p><h4>${mordida.t('equipo.como')}</h4><p>${mordida.t(`${k}.como`)}</p>
${destino ? `<a class="enlace" href="${destino}">${mordida.t(`${k}.enlace`)}</a>` : `<span class="apagado">${mordida.t('equipo.pronto')}</span>`}</article>`;
  const ruta = (k, color) => `<div class="recuadro ${color}"><strong>${mordida.t(`rutas.${k}`)}</strong>${mordida.t(`rutas.${k}.texto`)}</div>`;
  const pieza = `<section class="portadilla"><div class="caja capitulo"><div>${lema(mordida, 'inicio.lema', 'celeste')}<h1 class="gl">${mordida.t('inicio.titulo')}</h1><p class="destacado">${mordida.t('inicio.destacado')}</p><p>${mordida.t('inicio.texto')}</p></div>${dibujo('mordida', historia, 'mordida.dibujo')}</div></section>
${CABLES}
${seccion(`${titulo(mordida, 'pasos.titulo')}<ol class="rejilla pasos">${paso(1, `<a class="enlace" href="${ir.deporte('patin')}">${mordida.t('pasos.1.enlace')}</a>`)}${paso(2)}${paso(3)}</ol>`)}
${seccion(`${titulo(mordida, 'equipo.titulo', 'celeste')}<div class="rejilla cuatro">${equipo('patin', 'magenta', ['patin'], ir.deporte('patin'))}${equipo('skate', 'celeste', ['skate'], ir.deporte('skate'))}${equipo('bmx', 'cobre', ['bmx'])}${equipo('slack', 'lila', ['slack', 'parkour'])}</div>`)}
${TIRA}
${seccion(`${lema(mordida, 'regla.lema')}${titulo(mordida, 'regla.titulo', 'grande')}<p class="angosto">${mordida.t('regla.texto')}</p>${nota(mordida, 'regla.nota', 'regla.nota.texto')}`)}
${CABLES}
${seccion(`${titulo(mordida, 'rutas.titulo')}<div class="rejilla">${ruta('bajas', 'celeste')}${ruta('mega', 'magenta')}</div><div class="ancho alto">${dibujo('rutas', mordida, 'rutas.dibujo')}</div>`)}
${seccion(`<div class="capitulo al-reves"><div>${titulo(mordida, 'crews.titulo', 'magenta')}${mordida.parrafos('crews.texto')}</div>${dibujo('taller', mordida, 'talleres.dibujo')}</div>`)}
${seccion(`${titulo(mordida, 'talleres.titulo', 'celeste')}${mordida.parrafos('talleres.texto')}<p class="acciones"><a class="boton" href="${ir.portada}#deportes">${mordida.t('talleres.boton')}</a><a class="enlace" href="${ir.historia}">${mordida.t('talleres.enlace')}</a></p>`)}`;
  archivos['dist/la-mordida/index.html'] = pagina('/la-mordida', mordida, pieza);

  // --- La ciudad
  const portadilla = (t, destacado) => `<section class="portadilla"><div class="caja">${lema(t, 'inicio.lema', 'celeste')}<h1 class="gl">${t.t('inicio.titulo')}</h1>${destacado ? `<p class="destacado">${t.t('inicio.destacado')}</p>` : ''}<p class="angosto">${t.t('inicio.texto')}</p></div></section>`;
  const cuadro = (t, k, color) => `<div class="recuadro ${color}"><strong>${t.t(k)}</strong>${t.t(`${k}.texto`)}</div>`;
  const fichas = (t, k, clase = '') => `<dl class="rejilla jerga ${clase}">${t.lista(k).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
  const urbe = `${portadilla(ciudad, true)}
${CABLES}
${seccion(`${titulo(ciudad, 'vida.titulo')}<div class="rejilla">${cuadro(ciudad, 'vida.marana', 'magenta')}${cuadro(ciudad, 'vida.barrio', 'cobre')}${cuadro(ciudad, 'vida.copas', 'celeste')}</div>`)}
${seccion(`<div class="capitulo"><div>${titulo(ciudad, 'oficios.titulo')}${ciudad.parrafos('oficios.texto')}</div>${dibujo('empalmador', ciudad, 'oficios.dibujo')}</div>${fichas(ciudad, 'oficios', 'separada')}`)}
${TIRA}
${seccion(`${titulo(ciudad, 'cuerpo.titulo')}<p class="angosto">${ciudad.t('cuerpo.texto')}</p><div class="rejilla">${cuadro(ciudad, 'cuerpo.tienda', 'celeste')}${cuadro(ciudad, 'cuerpo.legal', 'lila')}${cuadro(ciudad, 'cuerpo.bajo', 'magenta')}</div>`)}
${CABLES}
${seccion(`<div class="capitulo al-reves"><div>${titulo(ciudad, 'senales.titulo')}${ciudad.parrafos('senales.texto')}<p><a class="enlace" href="${ir.mordida}">${ciudad.t('senales.boton')}</a></p></div>${dibujo('sorda', ciudad, 'senales.dibujo')}</div>`)}`;
  archivos['dist/ciudad/index.html'] = pagina('/ciudad', ciudad, urbe);

  // --- Guía
  const ayuda = `${portadilla(guia)}
${CABLES}
${seccion(`${titulo(guia, 'preguntas.titulo')}<div class="preguntas">${guia.lista('preguntas').map(([a, b]) => `<details><summary>${a}</summary><p>${b}</p></details>`).join('')}</div>`)}
${seccion(`${titulo(guia, 'patin.titulo')}${fichas(guia, 'patin')}`)}
${TIRA}
${seccion(`${titulo(guia, 'skate.titulo')}${fichas(guia, 'skate')}<p class="acciones"><a class="boton" href="${ir.visor}">${guia.t('final.boton')}</a></p>`)}`;
  archivos['dist/guia/index.html'] = pagina('/guia', guia, ayuda);

  // --- Grinds: cómo se nombran, y los trucos de cada familia con su dibujo
  const lamina = (n, alt) => `<img src="${raiz}paginas/grinds/${n}.webp?v=${v}" alt="${alt}" loading="lazy">`;
  const play = (t, k) => (EN_VISOR[k] ? `<a class="play" href="${ir.truco(EN_VISOR[k])}" aria-label="${general.plano('truco.ver')}: ${t.plano(k)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>${general.t('truco.ver')}</a>` : '');
  const truco = (t, k) => `<article class="truco" id="${k.replace('frame-', '')}">${lamina(k, t.plano(k))}<div><h3>${t.t(k)}</h3>${t.parrafos(`${k}.texto`)}${play(t, k)}</div></article>`;
  const trucos = (t, lista, clase = '') => `<div class="trucos ${clase}">${lista.map(k => truco(t, k)).join('')}</div>`;
  const grupo = (t, k, lista, color = '', clase = '') => seccion(`${titulo(t, `${k}.titulo`, color)}<p class="angosto">${t.t(`${k}.texto`)}</p>${trucos(t, lista, clase)}`);
  const ver3d = t => `<a class="boton" href="${ir.deporte('patin')}">${t.t('ver.boton')}</a>`;
  const familia = (k, color) => `<div class="recuadro ${color}"><strong>${grinds.t(`familias.${k}`)}</strong>${grinds.t(`familias.${k}.texto`)}<br><a class="enlace" href="${ir[k]}">${grinds.t(`familias.${k}.enlace`)}</a></div>`;

  const nombres = `${portadilla(grinds)}
${CABLES}
${seccion(`${titulo(grinds, 'anatomia.titulo')}<div class="rejilla laminas">${['costado', 'abajo'].map(k => lamina(`anatomia-${k}`, grinds.plano(`anatomia.${k}`))).join('')}</div>${fichas(grinds, 'anatomia.partes', 'separada')}`)}
${TIRA}
${seccion(`${titulo(grinds, 'nombre.titulo', 'celeste')}<p class="angosto">${grinds.t('nombre.texto')}</p>${fichas(grinds, 'nombre.ejemplos')}`)}
${CABLES}
${seccion(`${titulo(grinds, 'familias.titulo')}<div class="rejilla">${familia('soul', 'magenta')}${familia('frame', 'celeste')}</div><p class="acciones">${ver3d(grinds)}</p>`)}`;
  archivos['dist/grinds/index.html'] = pagina('/grinds', grinds, nombres);

  const deSoul = `${portadilla(soul)}
${CABLES}
${seccion(`${titulo(soul, 'base.titulo')}${trucos(soul, ['makio'])}`)}
${grupo(soul, 'atras', ['soul', 'acid', 'soyale'], 'magenta')}
${TIRA}
${grupo(soul, 'adelante', ['mizou', 'pornstar', 'mistrial'], 'celeste')}
${CABLES}
${seccion(`${titulo(soul, 'entradas.titulo')}<p class="angosto">${soul.t('entradas.texto')}</p>${trucos(soul, ['alley-oop', 'truespin', 'zerospin'])}<p class="acciones">${ver3d(soul)}<a class="enlace" href="${ir.frame}">${soul.t('otra.enlace')}</a></p>`)}`;
  archivos['dist/grinds-soul/index.html'] = pagina('/grinds-soul', soul, deSoul);

  const deFrame = `${portadilla(frame)}
${CABLES}
${grupo(frame, 'orientacion', ['frontside', 'backside'])}
${seccion(`${titulo(frame, 'dos.titulo', 'magenta')}${trucos(frame, ['neutro', 'royale', 'farv'])}`)}
${TIRA}
${seccion(`${titulo(frame, 'cruzados.titulo', 'cobre')}<p class="angosto">${frame.t('cruzados.texto')}</p>${trucos(frame, ['unity', 'savannah'], 'anchos')}
<div class="rejilla"><div class="recuadro magenta"><strong>${frame.t('confusion.titulo')}</strong>${frame.parrafos('confusion.texto')}</div><div class="recuadro celeste"><strong>${frame.t('regla.titulo')}</strong>${frame.parrafos('regla.texto')}</div></div>
<h3 class="subtitulo">${frame.t('nombres.titulo')}</h3>${fichas(frame, 'nombres.lista')}
<p class="fuente">${frame.t('fuente.texto')} <a class="enlace" href="https://www.youtube.com/watch?v=UosCCqHaYp8" target="_blank" rel="noopener">${frame.t('fuente.enlace')}</a></p>`)}
${CABLES}
${grupo(frame, 'uno', ['backslide', 'torque', 'fastslide', 'pudslide'], 'celeste', 'anchos')}
${CABLES}
${seccion(`${titulo(frame, 'entradas.titulo')}<p class="angosto">${frame.t('entradas.texto')}</p>${trucos(frame, ['de-frente', 'frame-zerospin', 'inspin', 'outspin'])}<p class="acciones">${ver3d(frame)}<a class="enlace" href="${ir.soul}">${frame.t('otra.enlace')}</a></p>`)}`;
  archivos['dist/grinds-frame/index.html'] = pagina('/grinds-frame', frame, deFrame);

  // --- Privacidad y quiénes somos
  const afuera = (href, texto) => `<a class="enlace" href="${href}" target="_blank" rel="noopener">${texto}</a>`;
  const apartado = (t, k, extra = '', id = '') => seccion(`${titulo(t, `${k}.titulo`)}<div class="angosto">${t.parrafos(`${k}.texto`)}${extra}</div>`, id);
  const reglas = `${portadilla(privacidad)}
${CABLES}
${apartado(privacidad, 'guarda', `<p class="fuente">${privacidad.t('fecha')}</p>`)}
${apartado(privacidad, 'videos')}
${apartado(privacidad, 'visita', afuera('https://vercel.com/legal/privacy-policy', privacidad.t('visita.enlace')))}
${TIRA}
${apartado(privacidad, 'anuncios', `<p class="acciones">${afuera('https://adssettings.google.com', privacidad.t('anuncios.enlace'))}${afuera('https://www.google.com/policies/privacy/partners/', privacidad.t('anuncios.google'))}</p>`)}
${apartado(privacidad, 'enlaces')}
${apartado(privacidad, 'derechos', `<a class="enlace" href="${ir.nosotros}#contacto">${privacidad.t('derechos.enlace')}</a>`)}`;
  archivos['dist/privacidad/index.html'] = pagina('/privacidad', privacidad, reglas);

  const correo = nosotros.plano('contacto.correo');
  const somos = `${portadilla(nosotros)}
${CABLES}
${apartado(nosotros, 'porque')}
${seccion(`${titulo(nosotros, 'como.titulo', 'celeste')}${fichas(nosotros, 'como.lista')}`)}
${TIRA}
${apartado(nosotros, 'mundo', `<a class="enlace" href="${ir.historia}">${nosotros.t('mundo.enlace')}</a>`)}
${apartado(nosotros, 'contacto', `<p>${correo.includes('@') ? `<a class="boton" href="mailto:${correo}">${correo}</a>` : `<strong>${correo}</strong>`}</p><a class="enlace" href="${ir.privacidad}">${nosotros.t('contacto.privacidad')}</a>`, 'contacto')}`;
  archivos['dist/quienes-somos/index.html'] = pagina('/quienes-somos', nosotros, somos);

  // Un texto que ya no se usa casi siempre es un nombre mal escrito: se avisa
  [[general, 'general'], [portada, 'portada'], [historia, 'historia'], [mordida, 'la-mordida'], [ciudad, 'ciudad'], [guia, 'guia'], [grinds, 'grinds'], [soul, 'grinds-soul'], [frame, 'grinds-frame'], [privacidad, 'privacidad'], [nosotros, 'quienes-somos']]
    .forEach(([t, n]) => t.sobran().forEach(k => console.warn(`AVISO: textos/${n}.txt trae [${k}], que ninguna página usa`)));

  return { archivos, fotos: imagenes.map(n => `/paginas/${n}?v=${v}`) };
}
