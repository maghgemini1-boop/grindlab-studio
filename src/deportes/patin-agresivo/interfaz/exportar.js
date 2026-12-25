// Copiar, descargar y HTML de solo lectura
import { serializeSwitchUpConfig } from '../estado/estado-patin.js';
import { CLEAN_HTML_TEMPLATE } from '../../../comun/base/arranque.js';
import { TRICKS } from '../datos/trucos.js';
import { exportarAvatares } from '../../../comun/avatar/guardados.js';
import { showToast } from '../../../comun/interfaz/avisos.js';
import { getCategoryOrder, guardado } from '../estado/guardado.js';
import { clonePose, ensureFullTrickOrder } from '../estado/lista-trucos.js';
import { state } from '../../../comun/estado/estado.js';
import { getPoseStorageKey } from '../estado/pose-activa.js';

// JSON Export / Import y HTML Solo Lectura
function buildFullExportPayload() {
  return {
    schema: 'grindlab-base-v3', exportedAt: new Date().toISOString(),
    activeTrick: getPoseStorageKey(), activePose: clonePose(state.activePose),
    avatar: { ...state.avatar }, avatares: exportarAvatares(),
    customPoses: guardado.customPoses, customTricks: guardado.customTricks, trickMeta: guardado.trickMeta,
    trickOrder: ensureFullTrickOrder(),
    hiddenTricks: guardado.hiddenTricks.filter(id => Boolean(TRICKS[id])),
    categories: { order: [...getCategoryOrder()], labels: { ...guardado.categoryConfig.labels } },
    switchUp: serializeSwitchUpConfig()
  };
}
async function copyTextSafely(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try { await navigator.clipboard.writeText(text); return true; } catch (_) {}
  }
  const ta = document.createElement('textarea');
  ta.value = text; ta.style.position = 'fixed'; ta.style.left = '-9999px';
  document.body.appendChild(ta); ta.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch (_) {}
  document.body.removeChild(ta);
  return ok;
}
const downloadsReady = (window.claude && window.claude.use) ? window.claude.use('downloads').catch(() => null) : Promise.resolve(null);
async function triggerDownload(filename, content, mime) {
  try {
    const downloads = await downloadsReady;
    if (downloads) {
      await downloads.save({ filename, data: content });
    } else {
      const url = URL.createObjectURL(new Blob([content], { type: mime }));
      const a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    showToast(`${filename} listo`);
  } catch (_) {
    showToast('No se pudo descargar el archivo', true);
  }
}

export function conectarExportar() {
  document.getElementById('btn-copy-json').addEventListener('click', async () => {
    const ok = await copyTextSafely(JSON.stringify(buildFullExportPayload(), null, 2));
    showToast(ok ? 'Base JSON copiada' : 'No se pudo copiar', !ok);
  });
  document.getElementById('btn-export-file').addEventListener('click', () => {
    triggerDownload('grindlab-poses-base.json', JSON.stringify(buildFullExportPayload(), null, 2), 'application/json');
  });
  document.getElementById('btn-export-readonly').addEventListener('click', () => {
    const baked = { readOnly: true, exportedAt: new Date().toISOString(), avatar: { ...state.avatar }, avatares: exportarAvatares(), customPoses: guardado.customPoses, customTricks: guardado.customTricks, trickMeta: guardado.trickMeta, trickOrder: ensureFullTrickOrder(), hiddenTricks: guardado.hiddenTricks.filter(id => Boolean(TRICKS[id])), categories: { order: [...getCategoryOrder()], labels: { ...guardado.categoryConfig.labels } }, switchUp: serializeSwitchUpConfig() };
    const safeJson = JSON.stringify(baked).replace(/<\/script/gi, '<\\/script');
    const markerRe = /\/\*__GRINDLAB_BAKED_CONFIG_START__\*\/[\s\S]*?\/\*__GRINDLAB_BAKED_CONFIG_END__\*\//;
    const replacement = `/*__GRINDLAB_BAKED_CONFIG_START__*/window.__GRINDLAB_BAKED__ = ${safeJson};/*__GRINDLAB_BAKED_CONFIG_END__*/`;
    triggerDownload('grindlab-solo-lectura.html', CLEAN_HTML_TEMPLATE.replace(markerRe, () => replacement), 'text/html;charset=utf-8');
  });
}
