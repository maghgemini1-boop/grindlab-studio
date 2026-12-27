// Cabeza: cuello, orejas, joyas y barba
import * as THREE from 'three';
import { state } from '../estado/estado.js';
import { hairMat, hardwareMetalMat, paleSkinMat, teeMat } from './materiales.js';
import { bell, ease, lerpN } from '../util/matematica.js';
import { clearDynamicGroup, createSurface, ellipsoid } from '../util/superficies.js';
import { anguloEn, torsoActivo } from './torso.js';
import { telaPunto } from './corte.js';
import { headBaseGroup, talla } from './esqueleto.js';
import { evalHeadPoint } from './cuerpos.js';
import { paintFace } from './rostro-pintura.js';
import { CUELLO, faceMat, HUECO, NOSE_Y, uvRostro } from './rostro-lienzo.js';
import { buildFaceMesh, faceSurface } from './rostro-forma.js';
import { buildEyelids } from './rostro-vivo.js';
import { buildImplants } from './implantes.js';
import { isHoodOn, tapaOrejas } from './pelo.js';

// Cambia las coordenadas de textura de una malla: fn(u, v) -> [x, y] en el lienzo del rostro
function enLienzo(m, fn) {
  const uv = m.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ...uvRostro(...fn(uv.getX(i), uv.getY(i))));
  return m;
}
function buildNeck(spec) {
  // Arranca ancho a los costados, como trapecio, para llenar el escote, y se angosta antes de la mandíbula. Bajo un cuello alto o una braga no hace falta
  const libre = state.avatar.innerTop !== 'turtleneck' && state.avatar.mask !== 'gaiter' ? 1 : 0, y0 = -0.045, alto = 0.150, neck = createSurface(32, 14, faceMat, (u, v) => {
    const t = u * Math.PI * 2, r = spec.cuello * lerpN(1.10, 0.94, ease(0, 0.55, v)), base = libre * 0.028 * Math.pow(1 - ease(0, 0.42, v), 1.6);
    return new THREE.Vector3(Math.sin(t) * (r * 1.04 + base), y0 + v * alto, Math.cos(t) * r - 0.014 + v * 0.006);
  }, true);
  headBaseGroup.add(enLienzo(neck, (u, v) => {
    // Altura donde empieza la sombra: baja bajo el mentón, sube hacia las orejas y en la nuca no hay
    const borde = lerpN(0.120, 0.002, ease(-0.30, 0.95, Math.cos(u * Math.PI * 2)));
    return [CUELLO.x, lerpN(CUELLO.y0, CUELLO.y1, THREE.MathUtils.clamp(0.52 + (y0 + v * alto - borde) * 5, 0.02, 0.98))];
  }));
}
// Oreja: un pabellón curvo con el hueco en sombra, y el lóbulo abajo
function buildEar(s, spec, visible) {
  const k = spec.isFem ? 0.88 : 1, C = faceSurface(s * 1.66, (0.122 - 0.14) / spec.headRy, spec).add(new THREE.Vector3(s * 0.0010, 0, -0.002));
  if (!visible) return C;
  const forma = (u, r) => { // contorno: ancho arriba y angosto en el lóbulo
    const a = u * Math.PI * 2, y = Math.cos(a), z = Math.sin(a);
    return [z * (0.0165 + 0.0035 * y) * k * r, (y * 0.0265 + 0.001) * k * r];
  };
  const gorro = ['beanie', 'helmet'].includes(state.avatar.headwear); // la aprietan por arriba
  const punto = (z, y0, fuera0) => { const y = gorro && y0 > 0 ? y0 * 0.45 : y0, fuera = gorro ? fuera0 - 0.0030 * ease(-0.004, 0.012, y0) : fuera0; return new THREE.Vector3(C.x + s * (fuera + Math.max(0, -z) * 0.62), C.y + y, C.z + z - y * 0.16); };
  const pabellon = createSurface(22, 8, paleSkinMat, (u, v) => {
    const r = v < 0.5 ? lerpN(0.55, 1, v * 2) : lerpN(1, 0, (v - 0.5) * 2), [z, y] = forma(s > 0 ? u : -u, r);
    return punto(z, y, v < 0.5 ? lerpN(-0.004, 0.0040, v * 2) : lerpN(0.0040, 0.0030, ease(0, 0.4, (v - 0.5) * 2)) + 0.0016 * bell(v, 0.62, 0.1));
  }, true);
  headBaseGroup.add(pabellon);
  const hueco = createSurface(16, 2, faceMat, (u, v) => { const [z, y] = forma(s > 0 ? u : -u, lerpN(0.62, 0.03, v)); return punto(z * 0.92 + 0.0010, y * 0.94 + 0.0030, 0.0058); }, true);
  headBaseGroup.add(enLienzo(hueco, () => [HUECO.x, HUECO.y]));
  return C;
}
/* Cadena: cuelga de la cabeza, y por delante se apoya en la polera. El torso y la cabeza crecen distinto,
   así que lo que sobresale la tela se mide cada vez; k lleva de una escala a la otra. */
function buildChain(spec, add) {
  const k = talla.cabeza / talla.tronco, tela = { ...torsoActivo.interior, pliegues: 0 };
  for (let i = 0; i < 34; i++) {
    const t = i / 34 * Math.PI * 2, f = Math.max(0, Math.cos(t)), link = new THREE.Mesh(new THREE.TorusGeometry(0.0052, 0.0016, 5, 9), hardwareMetalMat);
    const x = Math.sin(t) * (spec.cuello + 0.026), y = -0.016 - f * 0.040, h = 0.65 + y * k; // en reposo la cabeza está 0.65 sobre la cadera
    const sale = telaPunto(spec, anguloEn(h, Math.abs(x) * k, telaPunto(spec, Math.PI / 2, h, tela).x), h, tela).z + 0.010;
    const z = Math.cos(t) * (spec.cuello + 0.018) + f * 0.030 - 0.010;
    link.position.set(x, y, lerpN(z, Math.max(z, sale / k), ease(0, 0.35, f)));
    link.rotation.set(i % 2 ? 1.1 : 0.2, t, 0);
    add(link);
  }
}
export function rebuildHeadBase(spec) {
  clearDynamicGroup(headBaseGroup);
  const av = state.avatar, jw = av.jewelry, add = m => headBaseGroup.add(m);
  paintFace(spec);
  // Con cubrebocas se alisan labios y mentón para que no asomen por la tela
  buildFaceMesh(av.mask === 'none' ? spec : { ...spec, lipH: 0, chin: 0 });
  buildEyelids(spec);
  buildNeck(spec);
  if (av.innerTop === 'turtleneck') {
    add(createSurface(26, 14, teeMat, (u, v) => {
      const t = u * Math.PI * 2, r = spec.cuello * 1.14 + 0.008 + Math.sin(v * Math.PI * 2.4) * 0.0035 - v * 0.004;
      return new THREE.Vector3(Math.sin(t) * r * 1.04, -0.045 + v * 0.090, Math.cos(t) * r - 0.012);
    }, true));
  }
  buildImplants(spec, add);
  [-1, 1].forEach(s => {
    const C = buildEar(s, spec, !tapaOrejas()), x = C.x + s * 0.0060, y = C.y - (spec.isFem ? 0.0205 : 0.0225), z = C.z + 0.0030;
    if (isHoodOn()) return;
    if (jw === 'studs' || jw === 'full') add(ellipsoid(hardwareMetalMat, 0.0036, 0.0036, 0.0036, x, y, z, 8));
    if (jw === 'hoops' || jw === 'full') { const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.0135, 0.0018, 8, 22), hardwareMetalMat); hoop.position.set(x, y - 0.0120, z - 0.001); hoop.rotation.y = Math.PI / 2 - s * 0.3; add(hoop); }
  });
  if (['septum', 'full'].includes(jw) && av.mask === 'none') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0052, 0.0011, 7, 18), hardwareMetalMat);
    ring.position.set(0, NOSE_Y - 0.0092, faceSurface(0, (NOSE_Y - 0.004 - 0.14) / spec.headRy, spec).z - 0.0010); add(ring);
  }
  if (jw === 'chain' || jw === 'full') buildChain(spec, add);
  if (av.facialHair === 'beard' && av.mask === 'none') {
    // Barba completa: una masa con el borde de abajo en picos anchos
    const barba = createSurface(44, 12, hairMat, (u, v) => {
      const t = lerpN(-1.60, 1.60, u), a = Math.abs(t), centro = Math.max(0, Math.cos(t * 1.3));
      const top = lerpN(-0.735, -0.10, ease(0.34, 1.35, a)), borde = Math.min(1, (1 - v) * 3.2);
      const pico = Math.pow(Math.abs(Math.sin(t * 5.5)), 0.7), abajo = 1 - ease(0, 0.45, v);
      const p = evalHeadPoint(t, lerpN(-0.985, top, v), 1.002 + 0.050 * Math.sqrt(borde) * (0.55 + 0.45 * Math.cos(t)), spec);
      p.y -= (0.003 + 0.007 * pico) * abajo * centro; p.z += (spec.chin + 0.004) * borde * centro;
      return p;
    });
    const uv = barba.geometry.attributes.uv; // sin brillo: usa la parte pareja de la textura del pelo
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.12, 0.16);
    add(barba);
  }
}
