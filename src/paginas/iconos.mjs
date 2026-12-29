// El dibujo de cada deporte, los mismos trazos que usan el visor (patín y skate) y la página de inicio (el resto)
const DIBUJOS = {
  patin: ['0 0 32 32', '<path d="M3 25.5h26"/><path d="M6 25.5v3M26 25.5v3"/><path class="relleno" d="M8 5.5h7.5v7.2l8.6 2.6c1.5.5 2.4 1.8 2.4 3.4H8z"/><path d="M15.5 9H12"/><circle cx="11" cy="21.6" r="1.7"/><circle cx="16.8" cy="21.6" r="1.7"/><circle cx="22.6" cy="21.6" r="1.7"/>'],
  skate: ['0 0 32 32', '<path class="relleno" d="M2.5 11.5c1.6 3 3.6 4 6 4h15c2.4 0 4.4-1 6-4v3.5c-1.6 3-3.6 4-6 4h-15c-2.4 0-4.4-1-6-4z"/><circle cx="9.5" cy="23.5" r="2"/><circle cx="22.5" cy="23.5" r="2"/>'],
  slide: ['0 0 40 32', '<path d="M15 5v14h10.5c3 0 5.5 1.5 5.5 4H11V5zM2 27h5M1 21h5"/><circle cx="14" cy="27.5" r="2"/><circle cx="21" cy="27.5" r="2"/><circle cx="28" cy="27.5" r="2"/>'],
  quads: ['0 0 40 32', '<path d="M13 3v14h10.5c4 0 6.5 1.5 6.5 5H9V3z"/><circle cx="13" cy="27" r="3.4"/><circle cx="26" cy="27" r="3.4"/>'],
  slack: ['0 0 40 32', '<path d="M4 30V17M36 30V17M4 19q16 7 32 0M20 22l-3-6 3-6 4 6-3 6M10 8l10 3 10-3"/><circle cx="20" cy="4.5" r="2.5"/>'],
  bmx: ['0 0 40 32', '<circle cx="9" cy="22" r="6.5"/><circle cx="31" cy="22" r="6.5"/><path d="M9 22 14 12h12L18.5 22zM18.5 22 13 9.5M10.5 9.5h5M31 22 25.5 7M22 6.5l7-1"/>'],
  parkour: ['0 0 40 32', '<circle cx="26" cy="5" r="2.7"/><path d="M23 10 16 18l8 3-2 7M16 18l-9 3M23 10l7 4 4-4M22 10l-8-1-4 4M2 30h9M28 30h10"/>']
};
export const icono = (nombre, clase = '') => `<svg class="ico ${clase}" viewBox="${DIBUJOS[nombre][0]}" aria-hidden="true" focusable="false">${DIBUJOS[nombre][1]}</svg>`;
export const PRONTO = [['slide', 'Slide'], ['quads', 'Quad'], ['slack', 'Slack'], ['bmx', 'BMX'], ['parkour', 'Parkour']];
