// Mouse y dedos sobre la escena
import * as THREE from 'three';
import { canvas } from '../parque/escena.js';
import { cam, maxPhi, panCameraByScreenDelta } from './camara.js';

// Control unificado de cámara (órbita, pan y pinch-to-zoom) exclusivamente con PointerEvents
export const activePointers = new Map();
export const gesto = {
  pinchDist: 0,
  prevMidX: 0,
  prevMidY: 0
};

function syncPinchSnapshot() {
  if (activePointers.size < 2) {
    gesto.pinchDist = 0;
    return;
  }
  const [p1, p2] = Array.from(activePointers.values());
  gesto.pinchDist = Math.hypot(p1.x - p2.x, p1.y - p2.y);
  gesto.prevMidX = (p1.x + p2.x) * 0.5;
  gesto.prevMidY = (p1.y + p2.y) * 0.5;
}
const endPointer = e => {
  if (!activePointers.has(e.pointerId)) return;
  activePointers.delete(e.pointerId);
  try { if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId); } catch (_) {}
  syncPinchSnapshot();
};

export function conectarGestos() {
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => {
    activePointers.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
      panning: e.button === 2 || e.button === 1 || e.shiftKey
    });
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    if (activePointers.size >= 2) syncPinchSnapshot();
  });
  canvas.addEventListener('pointermove', e => {
    const ptr = activePointers.get(e.pointerId);
    if (!ptr) return;
    const dx = e.clientX - ptr.x;
    const dy = e.clientY - ptr.y;
    ptr.x = e.clientX;
    ptr.y = e.clientY;

    if (activePointers.size === 1) {
      if (ptr.panning || e.shiftKey) panCameraByScreenDelta(dx, dy);
      else {
        cam.theta -= dx * 0.008;
        cam.phi = THREE.MathUtils.clamp(cam.phi - dy * 0.007, 0.14, maxPhi());
      }
    } else if (activePointers.size >= 2) {
      const [p1, p2] = Array.from(activePointers.values());
      const d = Math.hypot(p1.x - p2.x, p1.y - p2.y);
      const midX = (p1.x + p2.x) * 0.5;
      const midY = (p1.y + p2.y) * 0.5;
      if (gesto.pinchDist > 0) {
        cam.radius = THREE.MathUtils.clamp(cam.radius - (d - gesto.pinchDist) * 0.008, 0.85, 9.5);
        panCameraByScreenDelta(midX - gesto.prevMidX, midY - gesto.prevMidY);
      }
      gesto.pinchDist = d;
      gesto.prevMidX = midX;
      gesto.prevMidY = midY;
    }
  });
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('lostpointercapture', endPointer);
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    cam.radius = THREE.MathUtils.clamp(cam.radius + e.deltaY * 0.0022, 0.85, 9.5);
  }, { passive: false });
}
