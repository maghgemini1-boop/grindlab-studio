/* Enlace "Switch", junto al ojo y al engranaje: vuelve a la página de inicio para elegir otro. Solo aparece si se entró por
   ahí o por la dirección de un deporte: en Estudio y en el archivo suelto no hay a dónde volver.
   El toque lo atiende el guion de publico/plantillas/inicio.html, que busca los enlaces con data-ir-inicio. */
export function conectarBotonDeporte() {
  const { deporte, inicio = '/' } = document.documentElement.dataset, { protocol, pathname, hash, href } = window.location;
  if (!deporte) return;
  const enlace = document.createElement('a');
  enlace.id = 'btn-deporte';
  enlace.dataset.irInicio = '';
  // La misma regla de inicio.html, para quien lo abra en otra pestaña: con doble clic en el archivo, el deporte va después del #
  const conRuta = pathname.replace(/\/(index\.html)?$/, '').split('/').pop() === deporte;
  enlace.href = !/^https?:$/.test(protocol) || (hash.slice(1) === deporte && !conRuta) ? href.split('#')[0] : inicio;
  enlace.title = 'Cambiar de deporte';
  enlace.setAttribute('aria-label', 'Switch: cambiar de deporte');
  enlace.innerHTML = '<svg class="icono" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M6 12h19M20 6.5 25.5 12 20 17.5M26 21.5H7M12 16 6.5 21.5 12 27" /></svg><span>Switch</span>';
  document.getElementById('hud-botones').append(enlace);
}
