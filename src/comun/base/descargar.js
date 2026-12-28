// Guarda un archivo en el equipo de la persona
import { showToast } from '../interfaz/avisos.js';

const downloadsReady = (window.claude && window.claude.use) ? window.claude.use('downloads').catch(() => null) : Promise.resolve(null);
export async function triggerDownload(filename, content, mime) {
  try {
    const downloads = await downloadsReady;
    if (downloads) {
      await downloads.save({ filename, data: content });
    } else {
      const url = URL.createObjectURL(new Blob([content], { type: mime }));
      const a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000); // un video grande tarda en copiarse, sobre todo en iPhone
    }
    showToast(`${filename} listo`);
  } catch (_) {
    showToast('No se pudo descargar el archivo', true);
  }
}
