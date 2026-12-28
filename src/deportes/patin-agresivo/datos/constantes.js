// Claves de guardado, categorías y valores válidos
export const STORAGE_KEY = 'grindlab_custom_poses_v1';
export const CUSTOM_TRICKS_KEY = 'grindlab_custom_tricks_v1';
export const TRICK_META_KEY = 'grindlab_trick_meta_v1';
export const TRICK_ORDER_KEY = 'grindlab_trick_order_v1';
export const HIDDEN_TRICKS_KEY = 'grindlab_hidden_tricks_v1';
export const CATEGORY_CONFIG_KEY = 'grindlab_categories_v1';
export const SUERTE_KEY = 'grindlab_mala_suerte_v1';
export const SUERTE_DE_SIEMPRE = 4; // caídas por cada 100 vueltas, mientras no se elija otra cosa en Estudio
export const SWITCHUP_STORAGE_KEY = 'grindlab_switchup_v1';
export const SWITCHUP_PUBLICO_KEY = 'grindlab_switchup_publico_v1'; // la secuencia de la página pública va aparte de la de Estudio
export const SWITCHUP_MAX_ITEMS = 20;
export const VALID_VARIATIONS_SET = new Set(['normal', 'topside', 'negative']);
export const VALID_SU_START_SET = new Set(['regular', 'fakie']);
export const VALID_SU_ENTRY_SET = new Set(['direct', 'alleyoop', 'truespin']);
export const VALID_SU_ENTRY_SPINS = new Set([180, 270, 360, 450, 540, 630, 720]);
export const VALID_SU_TRANS_SPINS = new Set([0, 90, 180, 270, 360, 450, 540, 630]);
export const VALID_SU_EXIT_SPINS = new Set([0, 180, 270, 360, 450, 540, 630]);
export const TRANS_SPINS_SAME = [0, 180, 360, 540];
export const TRANS_SPINS_CROSS = [0, 270, 450, 630];
export const TRANS_SPINS_CROSS_90 = [0, 90, 270, 450, 630]; // con el interruptor giro90

export const DEFAULT_CATEGORY_ORDER = ['all', 'soul', 'groove', 'topside', 'negative', 'custom'];
export const VALID_CATEGORY_SET = new Set(DEFAULT_CATEGORY_ORDER);
export const DEFAULT_CATEGORY_LABELS = {
  all:      'Todos',
  soul:     'Soul',
  groove:   'Groove',
  topside:  'Topside',
  negative: 'Negative',
  custom:   'Custom'
};
export const DEFAULT_HUD_FAMILY_LABELS = {
  soul:     'Familia Soul',
  groove:   'H-Block / Groove',
  topside:  'Topside',
  negative: 'Negative',
  custom:   'Custom'
};
export const DEFAULT_MODAL_FAMILY_LABELS = {
  soul:     'Familia Soul (admite Topside / Negative)',
  groove:   'Familia H-Block / Groove',
  topside:  'Topside',
  negative: 'Negative',
  custom:   'Personalizado / Especial'
};

export function cloneDefaultCategoryConfig() {
  return {
    order: [...DEFAULT_CATEGORY_ORDER],
    labels: { ...DEFAULT_CATEGORY_LABELS }
  };
}
export function normalizeCategoryConfig(raw) {
  const out = cloneDefaultCategoryConfig();
  if (!raw || typeof raw !== 'object') return out;
  if (Array.isArray(raw.order)) {
    const ordered = [];
    const seen = new Set();
    for (const item of raw.order) {
      if (typeof item !== 'string') continue;
      const id = item.trim();
      if (!VALID_CATEGORY_SET.has(id) || seen.has(id)) continue;
      seen.add(id);
      ordered.push(id);
    }
    for (const defId of DEFAULT_CATEGORY_ORDER) {
      if (!seen.has(defId)) ordered.push(defId);
    }
    out.order = ordered;
  }
  if (raw.labels && typeof raw.labels === 'object' && !Array.isArray(raw.labels)) {
    for (const id of DEFAULT_CATEGORY_ORDER) {
      const val = raw.labels[id];
      if (typeof val === 'string') {
        const trimmed = val.trim().slice(0, 24);
        if (trimmed) out.labels[id] = trimmed;
      }
    }
  }
  return out;
}
