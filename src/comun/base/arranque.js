// Copia limpia del HTML y configuración de "solo lectura"
// Captura del HTML limpio para exportación en modo Solo Lectura
function captureCleanHtmlTemplate() {
  const cloned = document.documentElement.cloneNode(true);
  // Conserva solo los scripts y estilos propios (descarta lo inyectado por el navegador, Tailwind o el visor)
  cloned.querySelectorAll('script:not([data-grindlab]), style:not([data-grindlab])').forEach(el => el.remove());
  return '<!DOCTYPE html>\n' + cloned.outerHTML;
}
export const CLEAN_HTML_TEMPLATE = captureCleanHtmlTemplate();

// Poses, trucos y avatar que construir.mjs o Exportar dejan dentro del HTML; readOnly: true es la versión pública
export const BAKED_CONFIG = window.__GRINDLAB_BAKED__ || null;

export const IS_READ_ONLY = Boolean(BAKED_CONFIG && BAKED_CONFIG.readOnly);
