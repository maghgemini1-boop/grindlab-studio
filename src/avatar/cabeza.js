// Cabeza: cuello, orejas, joyas y barba
import * as THREE from 'three';
import { state } from '../estado/estado.js';
import { hairMat, hardwareMetalMat, paleSkinMat, teeMat } from './materiales.js';
import { ease, lerpN } from '../util/matematica.js';
import { clearDynamicGroup, createSurface, ellipsoid, tubeFn } from '../util/superficies.js';
import { headBaseGroup } from './esqueleto.js';
import { evalHeadPoint } from './cuerpos.js';
import { NOSE_Y, paintFace } from './rostro-pintura.js';
import { buildFaceMesh } from './rostro-forma.js';
import { buildImplants } from './implantes.js';

export function rebuildHeadBase(spec) {
  clearDynamicGroup(headBaseGroup);
  const av = state.avatar;
  // Cuello: se ensancha hacia los hombros
  headBaseGroup.add(createSurface(20, 8, paleSkinMat, (u, v) => {
    const t = u * Math.PI * 2, r = spec.neck * lerpN(1.10, 0.90, ease(0, 0.6, v));
    return new THREE.Vector3(Math.sin(t) * r * 1.04, -0.045 + v * 0.150, Math.cos(t) * r - 0.012 + v * 0.004);
  }, true));
  if (av.innerTop === 'turtleneck') {
    headBaseGroup.add(createSurface(26, 14, teeMat, (u, v) => {
      const t = u * Math.PI * 2, r = spec.neck * 1.10 + 0.008 + Math.sin(v * Math.PI * 2.4) * 0.0035 - v * 0.004;
      return new THREE.Vector3(Math.sin(t) * r * 1.04, -0.045 + v * 0.105, Math.cos(t) * r - 0.012);
    }, true));
  }
  paintFace(spec);
  // Con cubrebocas se alisan labios y mentón para que no asomen por la tela
  buildFaceMesh(av.mask === 'none' ? spec : { ...spec, lipH: 0, chin: 0 });
  buildImplants(spec, m => headBaseGroup.add(m));
  // Orejas
  [-1, 1].forEach(s => {
    const k = spec.isFem ? 0.86 : 1, x = s * (spec.headRx + 0.0015), ear = new THREE.Vector3(x, 0.127, -0.010);
    const lobe = ellipsoid(paleSkinMat, 0.0058 * k, 0.0235 * k, 0.0140 * k, ear.x, ear.y, ear.z, 12);
    lobe.rotation.set(-0.16, s * 0.38, s * -0.10); headBaseGroup.add(lobe);
    const rim = v => { const a = lerpN(-1.0, 4.0, v); return new THREE.Vector3(ear.x + s * (0.0045 - Math.cos(a) * 0.0030), ear.y + Math.sin(a) * 0.0225 * k, ear.z - Math.cos(a - 0.5) * 0.0130 * k); };
    headBaseGroup.add(createSurface(7, 26, paleSkinMat, tubeFn(rim, v => 0.0030 * (0.5 + 0.5 * Math.sin(v * Math.PI)), new THREE.Vector3(1, 0, 0)), true));
    const jw = av.jewelry;
    if (jw === 'studs' || jw === 'full') headBaseGroup.add(ellipsoid(hardwareMetalMat, 0.0032, 0.0032, 0.0032, x + s * 0.0052, 0.1065, -0.006, 8));
    if (jw === 'hoops' || jw === 'full') { const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.0125, 0.0014, 8, 22), hardwareMetalMat); hoop.position.set(x + s * 0.004, 0.0955, -0.007); hoop.rotation.y = Math.PI / 2 - s * 0.3; headBaseGroup.add(hoop); }
  });
  if (['septum', 'full'].includes(av.jewelry) && av.mask === 'none') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0050, 0.0009, 7, 18), hardwareMetalMat);
    ring.position.set(0, NOSE_Y - 0.0085, evalHeadPoint(0, (NOSE_Y - 0.14) / spec.headRy, 1, spec).z + spec.noseH * 0.62); headBaseGroup.add(ring);
  }
  if (av.jewelry === 'chain' || av.jewelry === 'full') {
    for (let i = 0; i < 34; i++) { const t = i / 34 * Math.PI * 2, f = Math.max(0, Math.cos(t)), link = new THREE.Mesh(new THREE.TorusGeometry(0.0052, 0.0016, 5, 9), hardwareMetalMat); link.position.set(Math.sin(t) * (spec.neck + 0.026), -0.016 - f * 0.040, Math.cos(t) * (spec.neck + 0.018) + f * 0.030 - 0.010); link.rotation.set(i % 2 ? 1.1 : 0.2, t, 0); headBaseGroup.add(link); }
  }
  if (av.facialHair === 'beard' && av.mask === 'none') {
    headBaseGroup.add(createSurface(40, 14, hairMat, (u, v) => {
      const t = lerpN(-1.62, 1.62, u), a = Math.abs(t);
      const top = lerpN(-0.66, -0.06, ease(0.32, 1.35, a));
      const ny = lerpN(-1, top, v), edge = Math.min(1, (1 - v) * 4);
      const p = evalHeadPoint(t, ny, 1.004 + 0.075 * Math.sqrt(edge) * (0.55 + 0.45 * Math.cos(t)), spec);
      p.y -= 0.008 * edge * Math.max(0, Math.cos(t)); p.z += (spec.chin + 0.002) * edge * Math.max(0, Math.cos(t * 1.4));
      return p;
    }));
  }
}
