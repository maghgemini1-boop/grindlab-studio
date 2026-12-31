// Crea un elemento con sus propiedades y lo que lleva adentro. En `datos` van los data-*, y en `aria` los aria-*
export function crear(tipo, { datos, aria, ...props } = {}, ...hijos) {
  const e = Object.assign(document.createElement(tipo), props);
  if (datos) Object.assign(e.dataset, datos);
  Object.entries(aria || {}).forEach(([k, v]) => e.setAttribute(k === 'role' ? k : `aria-${k}`, String(v)));
  e.append(...hijos);
  return e;
}
