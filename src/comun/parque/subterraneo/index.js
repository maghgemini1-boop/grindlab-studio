// Underground Wiredville: arma la calle subterránea completa la primera vez que se visita
import * as THREE from 'three';
import { hayNovedad } from '../../base/novedades.js';
import { scene } from '../escena.js';
import { azar, entre, sembrar, unir } from '../piezas/taller.js';
import { armarCalle } from './calle.js';
import { brillos } from './hierro.js';
import { apagarHorno, hornear } from './horno.js';
import { LUCES_SUBTERRANEO } from './luces.js';
import { G, M, prepararMateriales } from './materiales.js';
import { armarRatones } from './ratones.js';
import { aguaEn, LUGARES, nivelEn, piso } from './trazado.js';

// Luz base antes de los faroles: sombra cálida abajo, verde cerca del agua y verdosa hacia el techo
function ambienteBase({ x, y, z }, n) {
  const rio = z > 58, dy = Math.max(0, y - (rio ? -3.2 : aguaEn(z))), agua = Math.exp(-dy / 4.2) * Math.exp(-(rio ? Math.max(0, Math.abs(z - 73) - 11) / 9 : Math.abs(x + 10.6) / 7.5)), alto = Math.min(1, Math.max(0, y - nivelEn(z)) / 42), k = 0.85 + 0.25 * n.y;
  return [(0.062 + 0.01 * alto) * k + agua * 0.05, (0.050 + 0.06 * alto) * k + agua * 0.42, (0.047 + 0.035 * alto) * k + agua * 0.07];
}
function puntos(lista, tam, mapa) {
  const g = new THREE.BufferGeometry(), c = new THREE.Color();
  g.setAttribute('position', new THREE.Float32BufferAttribute(lista.flatMap(p => p.slice(0, 3)), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(lista.flatMap(p => c.setHex(p[4]).toArray()), 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ map: mapa, size: tam, vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
}

export function armarSubterraneo() {
  sembrar(31337);
  prepararMateriales();
  M.cascada = M.agua.clone(); M.cascada.map = M.agua.map.clone(); M.cascada.map.needsUpdate = true; M.cascada.userData = { unir: true };
  M.ladrilloDentro = M.ladrillo.clone(); M.ladrilloDentro.side = THREE.DoubleSide; M.ladrilloDentro.userData = { ...M.ladrillo.userData };
  const grupo = new THREE.Group(), calle = new THREE.Group();
  brillos.length = 0;
  armarCalle(calle);
  hornear(calle, ambienteBase);
  apagarHorno();
  unir(calle);
  grupo.add(calle);

  // Destellos de los faroles
  const chicos = brillos.filter(b => b[3] <= 2.2), medios = brillos.filter(b => b[3] > 2.2 && b[3] < 5), grandes = brillos.filter(b => b[3] >= 5), destellos = [[chicos, 1.8], [medios, 3.4], [grandes, 8]].map(([l, t]) => puntos(l, t, M.T.punto));
  destellos.forEach(d => { d.renderOrder = 5; grupo.add(d); });
  // Jirones de bruma sobre el canal, el río y la boca del túnel
  const jiron = (w, h, x, y, z, ry, op = 1) => { const m = G.bruma.clone(); m.map = M.T.bruma.clone(); m.map.repeat.set(w / 16, 1); m.map.needsUpdate = true; m.userData = { op }; const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.y = ry; p.renderOrder = 3; grupo.add(p); return p; };
  const jirones = [jiron(42, 5, -10.2, 3.8, -37, Math.PI / 2, 0.8), jiron(32, 5, -10.6, 2.3, 0, Math.PI / 2, 0.8), jiron(46, 5, -10.2, 0.9, 39, Math.PI / 2, 0.9), jiron(90, 9, 0, 1.0, 66, 0, 1), jiron(90, 13, 0, 3.0, 80, 0, 1.2), jiron(60, 18, -3, 8, 100, 0, 1.3), jiron(16, 9, 0, 6.6, -63, 0, 0.8), jiron(16, 12, 0, 8, -84, 0, 1.2)];
  // Fondo: la niebla encendida
  const boveda = new THREE.Mesh(new THREE.SphereGeometry(230, 20, 48), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  boveda.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(boveda.geometry.attributes.position.count * 3), 3)); boveda.renderOrder = -10;
  grupo.add(boveda);
  // La ciudad que sigue más allá del río, y la turbina que ventila el túnel, a contraluz
  const siluetas = new THREE.Mesh(new THREE.PlaneGeometry(74, 62), new THREE.MeshBasicMaterial({ map: M.T.siluetas, transparent: true, fog: false, depthWrite: false })); siluetas.position.set(-3, 27, 160); siluetas.rotation.y = Math.PI; siluetas.renderOrder = -9;
  const sombra = new THREE.MeshBasicMaterial({ fog: false, side: THREE.DoubleSide }), turbina = new THREE.Group(), aspa = new THREE.Shape();
  aspa.moveTo(0.5, -0.35); aspa.bezierCurveTo(2.2, -1.5, 4.2, -1.3, 5.4, -0.4); aspa.lineTo(5.5, 0.5); aspa.bezierCurveTo(3.8, -0.2, 2.2, 0.0, 0.6, 0.55); aspa.closePath();
  const hoja = new THREE.ShapeGeometry(aspa, 6);
  for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(hoja, sombra); m.rotation.z = k * Math.PI * 2 / 7; turbina.add(m); }
  turbina.add(new THREE.Mesh(new THREE.CircleGeometry(1.0, 20), sombra)); turbina.position.set(0, 7.56, -117.4);
  const aro = new THREE.Mesh(new THREE.RingGeometry(5.6, 6.4, 40), sombra); aro.position.set(0, 7.56, -117.5);
  grupo.add(siluetas, turbina, aro);
  // Esporas que flotan
  const esporas = Array.from({ length: 170 }, () => { const z = entre(-55, 60); return [entre(-14, 8), nivelEn(z) + entre(0.3, 9), z, 0, azar() > 0.35 ? 0x9dff70 : 0xffc06a, azar() * 6.3]; }), polvo = puntos(esporas, 0.10, M.T.punto), pos = polvo.geometry.attributes.position;
  polvo.renderOrder = 5; polvo.frustumCulled = false;
  grupo.add(polvo);
  scene.add(grupo);
  const ratones = hayNovedad('ratones') ? armarRatones(grupo, M.T.punto) : null;

  const base = {}, conLuz = ['vidrios', 'vitrinas', 'letreros', 'globo'], horneados = ['ladrillo', 'ladrilloDentro', 'estuco', 'cobre', 'hierro', 'tubo', 'madera', 'reja', 'goma', 'bronce', 'cable'];
  [...horneados, ...conLuz].forEach(k => { base[k] = M[k].color.clone(); });
  const _a = new THREE.Color(), _b = new THREE.Color();
  return {
    id: 'subterraneo', grupo, lugares: LUGARES, piso, muros: true, ambientes: LUCES_SUBTERRANEO, lejos: 320, flechas: [0xd9b070, 0.5],
    pintar({ ciudad: c }) {
      _a.setHex(c.tinte);
      horneados.forEach(k => M[k].color.copy(base[k]).multiply(_a).multiplyScalar(c.fuerza));
      conLuz.forEach(k => M[k].color.copy(base[k]).multiplyScalar(c.luz * (k === 'vidrios' ? 0.78 : 1)));
      [M.agua, M.cascada].forEach(m => m.color.setHex(c.agua).multiplyScalar(1.25));
      const { position: p, color: q } = boveda.geometry.attributes; _a.setHex(c.fondo); _b.setHex(c.alto);
      const col = new THREE.Color();
      for (let i = 0; i < p.count; i++) { col.lerpColors(_a, _b, Math.min(1, Math.max(0, p.getY(i) / 62))); q.setXYZ(i, col.r, col.g, col.b); }
      q.needsUpdate = true;
      siluetas.material.color.setHex(c.fondo).multiplyScalar(0.95); sombra.color.setHex(c.fondo).multiplyScalar(0.10);
      jirones.forEach(j => { j.material.color.setHex(c.fondo).multiplyScalar(1.25); j.material.opacity = 0.42 * j.material.userData.op; });
      [G.haz, G.hazVerde].forEach(m => { m.opacity = 0.13 * c.haz; });
    },
    mojar(cuanto) { M.calle.roughness = 0.92 - 0.42 * cuanto; M.calle.envMapIntensity = 1.1 + 0.6 * cuanto; },
    animar(t) {
      if (ratones) ratones(t);
      M.agua.map.offset.y = t * 0.10; M.cascada.map.offset.y = t * 0.55;
      turbina.rotation.z = t * 0.35;
      G.pulsoVerde.map.offset.x = -t * 0.32; G.pulsoAmbar.map.offset.x = -t * 0.21;
      jirones.forEach((j, i) => j.material.map.offset.x = t * 0.008 * (i % 2 ? 1 : -1.3) + i * 0.3);
      destellos[1].material.opacity = 0.82 + 0.05 * Math.sin(t * 7.3) * Math.sin(t * 2.1);
      esporas.forEach(([x, y, z, , , f], i) => pos.setXYZ(i, x + Math.sin(t * 0.3 + f) * 0.6, y + Math.sin(t * 0.22 + f * 2) * 0.5, z + Math.cos(t * 0.26 + f) * 0.6));
      pos.needsUpdate = true;
    }
  };
}
