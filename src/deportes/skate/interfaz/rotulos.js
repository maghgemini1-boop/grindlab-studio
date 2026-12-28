/* La página es la misma del patín (src/index.html no se toca): aquí se le cambian las palabras que son del patín y se agrega lo del
   skate. Lo que no aplica se esconde en estilos/skate.css. */
const $ = id => document.getElementById(id);
const tituloCon = (dentro, texto) => [...document.querySelectorAll(`${dentro} h3`)].find(h => h.textContent.trim().startsWith(texto));

export function rotular() {
  $('bienvenida').querySelector('span').innerHTML = '<i>Trucos de skate en 3D: </i><em>elige uno o toca Sorpréndeme</em>'; // en un teléfono corto queda solo lo segundo
  $('btn-free-ride').title = 'Trucos al azar por todo el parque (F)';
  const donde = tituloCon('#panel-parque-content', 'Dónde'), palabras = tituloCon('#panel-ajustes-content', 'Palabras');
  if (donde) donde.firstChild.textContent = 'Dónde andar';
  if (palabras) palabras.textContent = 'Palabras del skate';
  // El dibujo de Trucos es un patín: aquí, una tabla
  $('i-trucos').innerHTML = '<path class="relleno" d="M2.5 11.5c1.6 3 3.6 4 6 4h15c2.4 0 4.4-1 6-4v3.5c-1.6 3-3.6 4-6 4h-15c-2.4 0-4.4-1-6-4z" /><circle cx="9.5" cy="23.5" r="2" /><circle cx="22.5" cy="23.5" r="2" />';
  // En un teléfono muy angosto no cabe entero
  const angosto = window.matchMedia('(max-width: 339px)'), pedir = () => { $('buscar-truco').placeholder = angosto.matches ? 'Buscar' : 'Busca un truco'; };
  angosto.addEventListener('change', pedir);
  pedir();
  // El piso va primero: es donde se hacen los flips
  const piso = document.createElement('button');
  piso.type = 'button';
  piso.className = 'mod-btn';
  Object.assign(piso.dataset, { mod: 'obstacle', val: 'suelo' });
  $('spot-opciones').prepend(piso);
}
