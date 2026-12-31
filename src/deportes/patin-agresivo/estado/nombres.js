// Nombres de los trucos según familia y variación
import { TRICKS } from '../datos/trucos.js';
import { getCategoryLabel, guardado } from './guardado.js';
import { getTrickById, getTrickVersion } from './lista-trucos.js';
import { state } from '../../../comun/estado/estado.js';
import { getEntrySpinContext } from './giros.js';
import { getObstacleInfo } from '../../../comun/parque/medidas.js';

const TOPSIDE_PROPER_NAMES = {
  makio: 'Fishbrain',
  mizou: 'Sweatstance',
  pornstar: 'Kindgrind',
  acid: 'Top Acid',
  soul: 'Topsoul',
  mistrial: 'Top Mistrial'
};
const TOPSIDE_ALIAS_TO_BASE_ID = {};
Object.entries(TOPSIDE_PROPER_NAMES).forEach(([baseId, alias]) => {
  TOPSIDE_ALIAS_TO_BASE_ID[alias.toLowerCase().trim()] = baseId;
});

export function isGrooveFamily(t) {
  return Boolean(t && t.family === 'groove');
}
export function isSoulGroupFamily(t) {
  return Boolean(t && (t.family === 'soul' || t.family === 'topside' || t.family === 'negative'));
}
export function getActiveSoulPosture(t) {
  if (t && t.family === 'topside') return 'topside';
  if (t && t.family === 'negative') return 'negative';
  return state.variation;
}
export function getGrooveStance(t) {
  if (!t || t.family !== 'groove') return null;
  const raw = (t.name || '').trim();
  if (/^(?:bs|backside)(?:\s|[-_:]|$)/i.test(raw) || /^BS(?=[A-Z0-9])/.test(raw)) return 'bs';
  if (/^(?:fs|frontside)(?:\s|[-_:]|$)/i.test(raw) || /^FS(?=[A-Z0-9])/.test(raw)) return 'fs';
  return 'other';
}
export function normalizeGrooveBaseName(name) {
  const cleaned = String(name || '').trim().replace(/\s+/g, ' ');
  const lower = cleaned.toLowerCase();
  if (lower === 'frontside' || lower === 'backside') return 'side';
  if (/^(?:FS|BS)(?=[A-Z0-9])/.test(cleaned)) {
    return cleaned.slice(2).trim().toLowerCase();
  }
  return lower
    .replace(/^(?:fs|bs|frontside|backside)(?:\s+|[-_:]+)/i, '')
    .trim();
}
function normalizeSoulBaseName(name) {
  let s = String(name || '').replace(/\s*\([^)]*\)/g, ' ').trim().toLowerCase().replace(/\s+/g, ' '); // "Top Mizou (SweatStance)" es el Topside de Mizou
  let prev = '';
  while (s !== prev) {
    prev = s;
    s = s
      .replace(/^(?:fakie|alley[-\s]?oop|ao|truespin)\s+/i, '')
      .replace(/^(?:topside|top|negative|neg\.?)(?:\s+|[-_:]+)/i, '')
      .trim();
  }
  // Revisar nombres propios de Topside (con o sin prefijos removidos)
  const rawLower = String(name || '').trim().toLowerCase().replace(/\s+/g, ' ')
    .replace(/^(?:fakie|alley[-\s]?oop|ao|truespin)\s+/i, '').trim();
  const aliasBaseId = TOPSIDE_ALIAS_TO_BASE_ID[rawLower] || TOPSIDE_ALIAS_TO_BASE_ID[s];
  if (aliasBaseId && TRICKS[aliasBaseId]) {
    return String(TRICKS[aliasBaseId].name || aliasBaseId).trim().toLowerCase();
  }
  return s;
}
export function getSoulBaseKey(t) {
  if (!t) return '';
  const meta = guardado.trickMeta[t.id];
  if (meta && meta.name) {
    return normalizeSoulBaseName(meta.name);
  }
  if (TRICKS[t.id] && TRICKS[t.id].family === 'soul') {
    return String(TRICKS[t.id].name || t.id).trim().toLowerCase();
  }
  return normalizeSoulBaseName(t.name);
}

// El truco con su postura: "Negative Mizou". Si esa versión tiene nombre propio, va tal cual
export function nombreConPostura(t, postura = state.variation) {
  if (t.family !== 'soul' || postura === 'normal') return t.name;
  const version = getTrickVersion(t.id, postura) || t;
  return version.nombrePropio ? version.name : `${getCategoryLabel(postura)} ${t.name}`;
}
export function composeTrickName() {
  const t = getTrickById(state.activeTrickId);
  if (!t) return { title: 'Postura Manual', subtitle: 'Combinación personalizada de pies' };

  const baseName = nombreConPostura(t);

  const entryCtx = getEntrySpinContext(t);
  let prefixEntry = '';
  if (state.entryMode === 'alleyoop') prefixEntry = `Alley-Oop ${entryCtx.spinDeg}° `;
  else if (state.entryMode === 'truespin') prefixEntry = `Truespin ${entryCtx.spinDeg}° `;

  const prefixStart = state.startMode === 'fakie' ? 'Fakie ' : '';
  const suffixOut = state.exitSpin > 0 ? ` · ${state.exitSpin}° Out` : '';
  const title = `${prefixStart}${prefixEntry}${baseName}${suffixOut}`.trim();

  const parts = [];
  if (state.entryMode === 'alleyoop') parts.push(`Entrada ${entryCtx.spinDeg}° hacia ${getObstacleInfo().rampa ? 'el coping' : getObstacleInfo().isRail ? 'la baranda' : 'el cajón'}`);
  if (state.entryMode === 'truespin') parts.push(`Entrada ${entryCtx.spinDeg}° ciega`);
  if (state.startMode === 'fakie') parts.push(parts.length ? 'De espaldas' : 'Aproximación de espaldas'); // corto, para que quepa en un teléfono

  return { title, subtitle: parts.join(' · ') };
}
