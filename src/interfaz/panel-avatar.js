// Panel Avatar
import {
  AVATAR_OPTIONS, AVATAR_VALID, DEFAULT_AVATAR, DEFAULT_SKATE_COLORS, normalizeHexColor, SKATE_COLOR_PARTS,
  SKATE_SWATCH_LABELS
} from '../datos/opciones-avatar.js';
import { showToast } from './avisos.js';
import { saveAvatarConfig, state } from '../estado/estado.js';
import { applyAvatarThemeMaterials, rebuildAvatar } from '../avatar/armado.js';
import { updateSceneForProgress } from '../motor/mover.js';
import { applyCameraPreset } from '../camara/camara.js';

// Sincronización y eventos del personalizador de Avatar y Patines
function applySkateColorChange() {
  saveAvatarConfig();
  applyAvatarThemeMaterials();
  syncAvatarUI();
}

export function renderSkateColorControls() {
  const wrap = document.getElementById('skate-color-controls');
  if (!wrap) return;
  wrap.innerHTML = '';
  SKATE_COLOR_PARTS.forEach(part => {
    const row = document.createElement('div');
    row.className = 'flex items-center justify-between gap-2 pt-1.5 first:pt-0 border-t border-white/5 first:border-t-0';

    const meta = document.createElement('div');
    meta.className = 'min-w-0 leading-tight shrink-0';
    const lbl = document.createElement('div');
    lbl.className = 'text-[9.5px] font-bold uppercase tracking-wider text-slate-300';
    lbl.textContent = part.label;
    const hexEl = document.createElement('div');
    hexEl.dataset.skateHex = part.prop;
    hexEl.className = 'text-[8.5px] font-mono-tech text-slate-500 uppercase';
    hexEl.textContent = state.avatar[part.prop] || DEFAULT_SKATE_COLORS[part.prop];
    meta.appendChild(lbl);
    meta.appendChild(hexEl);
    row.appendChild(meta);

    const controls = document.createElement('div');
    controls.className = 'flex items-center gap-1 shrink-0';
    part.presets.forEach(hex => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.skateProp = part.prop;
      btn.dataset.skateVal = hex;
      btn.title = `${part.label}: ${SKATE_SWATCH_LABELS[hex] || hex.toUpperCase()}`;
      btn.style.backgroundColor = hex;
      btn.className = 'skate-swatch-btn w-[19px] h-[19px] rounded-full border-2 border-white/15 transition';
      btn.addEventListener('click', () => {
        state.avatar[part.prop] = hex;
        applySkateColorChange();
      });
      controls.appendChild(btn);
    });

    const picker = document.createElement('input');
    picker.type = 'color';
    picker.dataset.skateInput = part.prop;
    picker.title = `${part.label}: color personalizado`;
    picker.setAttribute('aria-label', `Color personalizado para ${part.label}`);
    picker.value = normalizeHexColor(state.avatar[part.prop], DEFAULT_SKATE_COLORS[part.prop]);
    picker.className = 'skate-color-input w-[19px] h-[19px] shrink-0 transition';
    picker.addEventListener('input', e => {
      state.avatar[part.prop] = normalizeHexColor(e.target.value, DEFAULT_SKATE_COLORS[part.prop]);
      applySkateColorChange();
    });
    picker.addEventListener('change', e => {
      state.avatar[part.prop] = normalizeHexColor(e.target.value, DEFAULT_SKATE_COLORS[part.prop]);
      applySkateColorChange();
    });
    controls.appendChild(picker);

    row.appendChild(controls);
    wrap.appendChild(row);
  });
}

/* Panel Avatar: se arma desde AVATAR_OPTIONS, repartido en pestañas */
let avatarTab = 'cuerpo';
function renderAvatarOptions() {
  AVATAR_OPTIONS.forEach(({ prop, tab, label, options, colors }) => {
    const card = document.createElement('div');
    card.className = 'bg-black/35 border border-white/5 rounded-xl p-2.5 space-y-1.5';
    const head = document.createElement('div');
    head.className = 'flex items-center justify-between gap-2';
    const title = document.createElement('span');
    title.className = 'text-[9.5px] font-bold uppercase tracking-wider text-slate-400';
    title.textContent = label;
    head.appendChild(title);
    if (prop === 'outerTop') head.appendChild(document.getElementById('btn-avatar-hood'));
    card.appendChild(head);
    const grid = document.createElement('div');
    grid.className = colors ? 'flex flex-wrap items-center gap-2' : 'grid grid-cols-3 gap-1';
    Object.entries(options || colors).forEach(([val, info]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.avatarProp = prop;
      btn.dataset.avatarVal = val;
      if (colors) {
        btn.className = 'avatar-swatch-btn w-7 h-7 rounded-full border-2 border-white/15 transition';
        btn.style.background = info[1];
        btn.title = info[0];
        btn.setAttribute('aria-label', `${label}: ${info[0]}`);
      } else {
        btn.className = 'avatar-opt-btn';
        btn.textContent = info;
      }
      grid.appendChild(btn);
    });
    card.appendChild(grid);
    document.getElementById(`avatar-tab-${tab}`).appendChild(card);
  });
}
function setAvatarTab(tab) {
  avatarTab = tab;
  document.querySelectorAll('.avatar-tab-btn').forEach(b => {
    const active = b.dataset.avatarTab === avatarTab;
    b.setAttribute('aria-selected', String(active));
    b.className = 'avatar-tab-btn h-8 rounded-lg text-[11px] font-bold transition ' + (active ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white');
    document.getElementById(`avatar-tab-${b.dataset.avatarTab}`).classList.toggle('hidden', !active);
  });
}

export function syncAvatarUI() {
  const av = state.avatar;
  document.querySelectorAll('.avatar-opt-btn').forEach(btn => {
    const prop = btn.dataset.avatarProp;
    const val = btn.dataset.avatarVal;
    const active = av[prop] === val;
    const isGender = prop === 'gender';
    btn.className = 'avatar-opt-btn ' + (isGender ? 'h-8 rounded-md text-[11px] ' : 'h-7 rounded-lg text-[10px] ') +
      'transition ' + (active ? 'font-bold bg-amber-500 text-slate-950' : (isGender ? 'font-semibold text-slate-400 hover:text-white' : 'font-semibold bg-white/5 text-slate-300 hover:text-white'));
  });
  document.querySelectorAll('.avatar-swatch-btn').forEach(btn => {
    const active = av[btn.dataset.avatarProp] === btn.dataset.avatarVal;
    btn.classList.toggle('border-amber-400', active);
    btn.classList.toggle('scale-110', active);
    btn.classList.toggle('border-white/15', !active);
  });
  SKATE_COLOR_PARTS.forEach(({ prop }) => {
    const cur = normalizeHexColor(av[prop], DEFAULT_SKATE_COLORS[prop]);
    const hexEl = document.querySelector(`[data-skate-hex="${prop}"]`);
    if (hexEl) hexEl.textContent = cur.toUpperCase();
    const inputEl = document.querySelector(`[data-skate-input="${prop}"]`);
    if (inputEl && inputEl.value.toLowerCase() !== cur) inputEl.value = cur;
  });
  document.querySelectorAll('.skate-swatch-btn').forEach(btn => {
    const cur = normalizeHexColor(av[btn.dataset.skateProp], DEFAULT_SKATE_COLORS[btn.dataset.skateProp]);
    const active = cur === (btn.dataset.skateVal || '').toLowerCase();
    btn.classList.toggle('border-amber-400', active);
    btn.classList.toggle('scale-110', active);
    btn.classList.toggle('border-white/15', !active);
  });
  const btnHood = document.getElementById('btn-avatar-hood');
  if (btnHood) {
    const supportsHood = av.outerTop === 'parka' || av.outerTop === 'hoodie';
    btnHood.disabled = !supportsHood;
    btnHood.textContent = !supportsHood ? 'Sin capucha' : (av.hoodUp ? 'Capucha: ON' : 'Capucha: OFF');
    btnHood.className = !supportsHood
      ? 'h-5 px-2 rounded-md bg-white/5 border border-white/10 text-[9px] font-mono-tech text-slate-500 opacity-50 cursor-not-allowed transition'
      : (av.hoodUp
        ? 'h-5 px-2 rounded-md bg-amber-500/20 border border-amber-500/35 text-[9px] font-mono-tech text-amber-300 transition'
        : 'h-5 px-2 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-[9px] font-mono-tech text-slate-300 transition');
  }
}

function applyAvatarChange() {
  saveAvatarConfig();
  rebuildAvatar();
  syncAvatarUI();
  updateSceneForProgress(state.progress);
}

export function conectarPanelAvatar() {
  renderAvatarOptions();
  setAvatarTab(avatarTab);
  document.querySelectorAll('.avatar-tab-btn').forEach(b => b.addEventListener('click', () => setAvatarTab(b.dataset.avatarTab)));
  document.getElementById('btn-avatar-face').addEventListener('click', () => applyCameraPreset('face'));

  document.querySelectorAll('.avatar-opt-btn, .avatar-swatch-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const prop = btn.dataset.avatarProp;
      const val = btn.dataset.avatarVal;
      if (!prop || !val) return;
      state.avatar[prop] = val;
      // Al elegir un peinado con capucha puesta, baja la capucha automáticamente para lucir el peinado
      if ((prop === 'hair' || prop === 'headwear') && state.avatar.hoodUp) {
        state.avatar.hoodUp = false;
      }
      applyAvatarChange();
    });
  });

  document.getElementById('btn-avatar-hood').addEventListener('click', () => {
    if (state.avatar.outerTop !== 'parka' && state.avatar.outerTop !== 'hoodie') return;
    state.avatar.hoodUp = !state.avatar.hoodUp;
    applyAvatarChange();
  });

  document.getElementById('btn-skate-focus').addEventListener('click', e => {
    e.preventDefault(); e.stopPropagation();
    applyCameraPreset('feet');
  });

  document.getElementById('btn-skate-random').addEventListener('click', e => {
    e.preventDefault(); e.stopPropagation();
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    SKATE_COLOR_PARTS.forEach(part => {
      state.avatar[part.prop] = pick(part.presets);
    });
    applySkateColorChange();
    showToast('Colores de patines aleatorios aplicados');
  });

  document.getElementById('btn-skate-reset').addEventListener('click', e => {
    e.preventDefault(); e.stopPropagation();
    Object.assign(state.avatar, DEFAULT_SKATE_COLORS);
    applySkateColorChange();
    showToast('Patines restablecidos a base');
  });

  document.getElementById('btn-avatar-random').addEventListener('click', () => {
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    Object.keys(AVATAR_VALID).forEach(k => {
      if (k === 'gender') return; // Mantiene el género seleccionado
      state.avatar[k] = pick(AVATAR_VALID[k]);
      // Accesorios: que no salgan todos a la vez y se alcance a ver la cara
      if (['mask', 'glasses', 'headwear', 'faceDetail'].includes(k) && Math.random() < 0.55) state.avatar[k] = 'none';
    });
    SKATE_COLOR_PARTS.forEach(part => {
      state.avatar[part.prop] = pick(part.presets);
    });
    if (state.avatar.gender === 'female') state.avatar.facialHair = 'none';
    state.avatar.hoodUp = (state.avatar.outerTop === 'parka' || state.avatar.outerTop === 'hoodie') ? (Math.random() < 0.35) : false;
    applyAvatarChange();
    showToast('Estilo de avatar aleatorio aplicado');
  });

  document.getElementById('btn-avatar-reset').addEventListener('click', () => {
    const curGender = state.avatar.gender;
    state.avatar = { ...DEFAULT_AVATAR, gender: curGender };
    applyAvatarChange();
    showToast('Avatar restablecido a base');
  });
}
