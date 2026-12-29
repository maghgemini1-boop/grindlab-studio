// Revisión de animaciones
import * as THREE from 'three';
import { getCategoryLabel } from '../estado/guardado.js';
import { getAllTricksList } from '../estado/lista-trucos.js';
import { state } from '../../../comun/estado/estado.js';
import { getValidEntrySpinsForTrick, getValidExitSpinsForTrick } from '../estado/giros.js';
import { loadPoseForCurrentTrick, trickSupportsVariation } from '../estado/pose-activa.js';
import { getValidTransitionSpins, resolveSwitchUpItem } from '../motor/switchup-giros.js';
import { findDodge, getDodgeSegment, MOTION_LIMITS, NO_DODGE, probeLegGap } from '../motor/esquive.js';
import { updateSceneForProgress } from '../motor/mover.js';
import { elScrubber } from './elementos.js';
import { updatePlayUI } from './calibrador.js';
import { syncUI } from './sincronizar.js';

export const MOTION_KEYS = ['obstacle', 'sitio', 'ledgeSide', 'activeTrickId', 'variation', 'activePose', 'startMode', 'entryMode', 'entrySpin', 'exitSpin', 'exitSpinDir',
  'legCollision', 'studyPose', 'switchUpActive', 'switchUpQueue', 'switchUpCuts', 'switchUpStyle', 'switchUpStartMode', 'switchUpEntryMode', 'switchUpEntrySpin', 'switchUpExitSpin', 'switchUpExitSpinDir'];
let motionCheckRun = 0;

// Aplica valores temporales al estado, ejecuta fn y deja todo como estaba.
export function withTemporaryState(values, fn) {
  const saved = {};
  MOTION_KEYS.forEach(k => { saved[k] = state[k]; });
  try { Object.assign(state, values); return fn(); } finally { Object.assign(state, saved); }
}

function measureMotion(pStart, pEnd, segP) {
  const seg = segP === null ? null : getDodgeSegment(segP);
  const dodge = seg ? findDodge(seg[0], seg[1], seg[2]) : NO_DODGE;
  const from = seg ? seg[1] : pStart, to = seg ? seg[2] : pEnd;
  const r = { skates: 9, legs: 9, knee: 0, at: from };
  const prev = [new THREE.Vector3(), new THREE.Vector3()], vel = [new THREE.Vector3(), new THREE.Vector3()], cur = new THREE.Vector3();
  let n = 0;
  for (let p = from + 1e-4; p < to; p += 0.004, n++) {
    const g = probeLegGap(p, dodge);
    if (g.skates < r.skates || g.legs < r.legs) r.at = p;
    r.skates = Math.min(r.skates, g.skates);
    r.legs = Math.min(r.legs, g.legs);
    [g.kneeL, g.kneeR].forEach((k, i) => {
      cur.subVectors(k, prev[i]);
      if (n > 1) r.knee = Math.max(r.knee, cur.distanceTo(vel[i]));
      vel[i].copy(cur);
      prev[i].copy(k);
    });
  }
  return r;
}

function buildMotionCases(full = true) {
  const cases = [];
  const tricks = getAllTricksList();
  const base = { studyPose: false, legCollision: true, switchUpActive: false, startMode: 'regular', entryMode: 'direct', exitSpin: 0 };
  const suBase = { studyPose: false, legCollision: true, switchUpActive: true, switchUpCuts: [], switchUpStartMode: 'regular', switchUpEntryMode: 'direct', switchUpExitSpin: 0 };
  ['left', 'right'].forEach(side => {
    const sideLabel = side === 'left' ? 'Izq' : 'Der';
    tricks.forEach(t => {
      (trickSupportsVariation(t) ? ['normal', 'topside', 'negative'] : ['normal']).forEach(variation => {
        const item = resolveSwitchUpItem({ trickId: t.id, variation });
        if (!item) return;
        const name = `${t.name}${variation === 'normal' ? '' : ' ' + getCategoryLabel(variation)}`;
        const own = { ...base, ledgeSide: side, activeTrickId: t.id, variation, activePose: item.pose };
        const add = (what, extra, segP, range) => cases.push({ label: `${name} · ${what} · ${sideLabel}`, values: { ...own, ...extra }, segP, range, view: true });
        add('pose', {}, null, [0.60, 0.602]);
        add('entrada', {}, 0.38);
        add('entrada fakie', { startMode: 'fakie' }, 0.38);
        ['alleyoop', 'truespin'].forEach(entryMode => getValidEntrySpinsForTrick(t).forEach(entrySpin =>
          ['regular', 'fakie'].forEach(startMode =>
            add(`entrada ${entryMode === 'alleyoop' ? 'AO' : 'Truespin'} ${entrySpin}°${startMode === 'fakie' ? ' fakie' : ''}`, { entryMode, entrySpin, startMode }, 0.38))));
        getValidExitSpinsForTrick(t).forEach(exitSpin => {
          (exitSpin ? [1, -1] : [1]).forEach(exitSpinDir =>
            add(exitSpin ? `salida ${exitSpin}° ${exitSpinDir === 1 ? '↻' : '↺'}` : 'salida', { exitSpin, exitSpinDir }, 0.85));
        });
      });
    });
    tricks.forEach(a => tricks.forEach(b => {
      if (a === b) return;
      ['pop', 'direct'].forEach(switchUpStyle => cases.push({
        label: `${a.name} → ${b.name} · ${switchUpStyle === 'pop' ? 'Salto' : 'Directo'} · ${sideLabel}`,
        values: { ...suBase, ledgeSide: side, switchUpStyle, switchUpQueue: [a, b].map(t => ({ trickId: t.id, variation: 'normal', spinOut: 0, dirOut: 1 })) },
        segP: 0.62
      }));
      if (!full) return;
      const link = (t, spinOut = 0, dirOut = 1) => ({ trickId: t.id, variation: 'normal', spinOut, dirOut });
      // Con giro entre trucos, en ambos sentidos
      getValidTransitionSpins(a, b).forEach(spin => {
        if (!spin) return;
        [1, -1].forEach(dir => cases.push({
          label: `${a.name} → ${b.name} · ${spin}° ${dir === 1 ? '↻' : '↺'} · ${sideLabel}`,
          values: { ...suBase, ledgeSide: side, switchUpStyle: 'pop', switchUpQueue: [link(a, spin, dir), link(b)] },
          segP: 0.62
        }));
      });
      // Secuencia de tres: mismo cambio en menos tiempo, de ida y vuelta
      [0.56, 0.68].forEach((segP, k) => cases.push({
        label: `${a.name} → ${b.name} → ${a.name} · cambio ${k + 1} · ${sideLabel}`,
        values: { ...suBase, ledgeSide: side, switchUpStyle: 'pop', switchUpQueue: [link(a), link(b), link(a)] },
        segP
      }));
    }));
  });
  return cases;
}

function checkMotionCase(c) {
  return withTemporaryState(c.values, () => {
    const r = measureMotion(c.range ? c.range[0] : 0, c.range ? c.range[1] : 1, c.segP);
    const problems = [];
    if (r.skates < MOTION_LIMITS.skates) problems.push(`patines a ${Math.round(r.skates * 100)} cm`);
    if (r.legs < MOTION_LIMITS.legs) problems.push(`piernas a ${Math.round(r.legs * 100)} cm`);
    if (r.knee > MOTION_LIMITS.knee) problems.push('rodilla con tirón');
    return { ...c, ...r, problems, crash: r.skates < MOTION_LIMITS.skates || r.legs < MOTION_LIMITS.legs };
  });
}

function renderMotionResults(found) {
  const list = document.getElementById('motion-check-list');
  list.textContent = '';
  found.sort((a, b) => (b.crash - a.crash) || (Math.min(a.skates, a.legs) - Math.min(b.skates, b.legs))).slice(0, 60).forEach(r => {
    const row = document.createElement(r.view ? 'button' : 'div');
    row.className = 'w-full text-left px-2 py-1.5 rounded-lg bg-white/5 text-[11px] text-slate-200' + (r.view ? ' hover:bg-white/15 transition' : '');
    const title = document.createElement('div');
    title.textContent = r.label;
    const detail = document.createElement('div');
    detail.className = r.crash ? 'text-rose-300' : 'text-amber-300';
    detail.textContent = r.problems.join(' · ');
    row.append(title, detail);
    if (r.view) {
      row.type = 'button';
      row.title = 'Ver este momento';
      row.addEventListener('click', () => {
        const { activePose, legCollision, studyPose, ...values } = r.values;
        Object.assign(state, values, { playing: false, studyPose: false, progress: r.at });
        loadPoseForCurrentTrick();
        Object.assign(state, { startMode: values.startMode, entryMode: values.entryMode });
        if (values.entrySpin) state.entrySpin = values.entrySpin;
        elScrubber.value = Math.round(state.progress * 1000);
        updatePlayUI();
        syncUI();
        updateSceneForProgress(state.progress);
      });
    }
    list.appendChild(row);
  });
}

function runMotionCheck(full) {
  const btns = [document.getElementById('btn-motion-check'), document.getElementById('btn-motion-check-full')];
  const status = document.getElementById('motion-check-status');
  const run = ++motionCheckRun;
  const cases = buildMotionCases(full);
  const found = [];
  let i = 0;
  btns.forEach(b => { b.disabled = true; });
  status.classList.remove('hidden');
  document.getElementById('motion-check-list').textContent = '';
  const step = () => {
    if (run !== motionCheckRun) return;
    const until = performance.now() + 24;
    try {
      while (i < cases.length && performance.now() < until) {
        const r = checkMotionCase(cases[i++]);
        if (r.problems.length) found.push(r);
      }
    } catch (error) {
      console.error('[GrindLab] Falló el control de animaciones:', error);
      status.textContent = 'La revisión se detuvo por un error.';
      btns.forEach(b => { b.disabled = false; });
      return;
    } finally {
      updateSceneForProgress(state.progress);
    }
    if (i < cases.length) {
      status.textContent = `Revisando ${Math.round(i / cases.length * 100)}%`;
      setTimeout(step, 0);
      return;
    }
    const crashes = found.filter(r => r.crash).length;
    status.textContent = found.length
      ? `${cases.length} movimientos: ${crashes} con choque y ${found.length - crashes} con tirón de rodilla.${found.length > 60 ? ' Se muestran los 60 peores.' : ''}`
      : `${cases.length} movimientos revisados, sin choques ni tirones.`;
    renderMotionResults(found);
    btns.forEach(b => { b.disabled = false; });
  };
  step();
}

export function conectarRevision() {
  document.getElementById('btn-motion-check').addEventListener('click', () => runMotionCheck(false));
  document.getElementById('btn-motion-check-full').addEventListener('click', () => runMotionCheck(true));
}
