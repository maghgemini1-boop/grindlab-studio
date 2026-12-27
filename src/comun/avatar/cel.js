// Estilo del personaje: sombreado por planos (cel) y contorno de tinta
import * as THREE from 'three';

/* SOMBREADO. Cada luz pinta por escalones en vez de degradar, y su color se modera: el neón de la ciudad
   tiñe los bordes y las sombras, pero la piel y la ropa conservan su color. No usa reflejos del entorno,
   así que cuesta menos que un material físico (importa en teléfonos).
   La luz principal es la única que marca escalón; las de la ciudad rellenan suave si relleno = 1 (si no, cada una deja
   su propio borde y se cruzan como manchas en la ropa clara).
   enfoque = cuánta definición guarda el dibujo de lejos (0 = lo normal).
   tinte = cuánto se deja teñir por las luces (0 a 1); brillo = fuerza del destello; borde = fuerza de la luz de borde y corte = desde qué ángulo aparece (más alto, más angosta);
   piso = luz mínima, para que ninguna sombra llegue a negro. */
const LUZ = /* glsl */`
varying vec3 vViewPosition;
uniform float uTinte, uBrillo, uPulido, uRelleno;
struct ToonMaterial { vec3 diffuseColor; };
vec3 moderar(vec3 c) { float g = dot(c, vec3(0.30, 0.52, 0.18)); return mix(vec3(g), c, uTinte); }
void RE_Direct_Toon(const in IncidentLight luz, const in vec3 gPos, const in vec3 gNormal, const in vec3 gVista, const in vec3 gCapa, const in ToonMaterial material, inout ReflectedLight r) {
  float nl = dot(gNormal, luz.direction);
  float plano = 0.72 * smoothstep(0.02, 0.09, nl) + 0.28 * smoothstep(0.50, 0.58, nl);
  vec3 c = moderar(luz.color);
  r.directDiffuse += plano * c * BRDF_Lambert(material.diffuseColor);
  float nh = max(0.0, dot(gNormal, normalize(luz.direction + gVista)));
  r.directSpecular += smoothstep(0.42, 0.56, pow(nh, uPulido)) * uBrillo * step(0.05, nl) * c * RECIPROCAL_PI;
}
void RE_IndirectDiffuse_Toon(const in vec3 irradiance, const in vec3 gPos, const in vec3 gNormal, const in vec3 gVista, const in vec3 gCapa, const in ToonMaterial material, inout ReflectedLight r) {
  r.indirectDiffuse += moderar(irradiance) * BRDF_Lambert(material.diffuseColor);
}
void RE_Relleno(const in IncidentLight luz, const in vec3 gPos, const in vec3 gNormal, const in vec3 gVista, const in vec3 gCapa, const in ToonMaterial material, inout ReflectedLight r) {
  if (uRelleno < 0.5) { RE_Direct_Toon(luz, gPos, gNormal, gVista, gCapa, material, r); return; }
  float k = 0.5 + 0.5 * dot(gNormal, luz.direction);
  r.directDiffuse += 0.62 * k * k * moderar(luz.color) * BRDF_Lambert(material.diffuseColor);
}
#define RE_Direct RE_Direct_Toon
#define RE_IndirectDiffuse RE_IndirectDiffuse_Toon
`;
// Las luces puntuales y la segunda direccional en adelante son de relleno; la primera direccional es la principal
const luces = THREE.ShaderChunk.lights_fragment_begin.split('RE_Direct( directLight');
const LUCES = luces[0] + 'RE_Relleno( directLight' + luces.slice(1, -1).join('RE_Relleno( directLight') + `if (UNROLLED_LOOP_INDEX > 0) RE_Relleno( directLight${luces.at(-1).split(';')[0]}; else RE_Direct( directLight` + luces.at(-1);
export const filo = { value: new THREE.Color(0x00e5ff) }; // color de la luz de borde: lo pone el ambiente
/* 1 = la luz de borde se pinta solo donde la forma da la vuelta de verdad. Con 0, también en lo que queda casi de canto entero (un
   muslo que apunta a la cámara), y ahí parece una mancha. Lo enciende cada deporte. */
export const angosto = { value: 0 };

export function celMat({ color = 0xffffff, tinte = 0.34, brillo = 0, pulido = 24, borde = 0.55, corte = 0.66, piso = 0, relleno = 0, enfoque = 0, ...extra } = {}) {
  const mat = new THREE.MeshToonMaterial({ color, ...extra });
  mat.userData.cel = { uTinte: { value: tinte }, uBrillo: { value: brillo }, uPulido: { value: pulido }, uBorde: { value: borde }, uCorte: { value: corte }, uPiso: { value: piso }, uRelleno: { value: relleno }, uEnfoque: { value: -enfoque }, uFilo: filo, uAngosto: angosto };
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, mat.userData.cel);
    s.fragmentShader = s.fragmentShader
      .replace('#include <lights_toon_pars_fragment>', LUZ)
      .replace('#include <gradientmap_pars_fragment>', '')
      .replace('#include <lights_fragment_begin>', LUCES)
      .replace('#include <map_fragment>', '#ifdef USE_MAP\ndiffuseColor *= texture2D(map, vMapUv, uEnfoque);\n#endif')
      .replace('#include <emissivemap_fragment>', '#ifdef USE_EMISSIVEMAP\ntotalEmissiveRadiance *= texture2D(emissiveMap, vEmissiveMapUv, uEnfoque).rgb;\n#endif')
      .replace('void main() {', 'uniform float uBorde, uCorte, uPiso, uEnfoque, uAngosto; uniform vec3 uFilo;\nvoid main() {')
      .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;', /* glsl */`
        float canto = 1.0 - max(0.0, dot(normal, normalize(vViewPosition)));
        vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + totalEmissiveRadiance + diffuseColor.rgb * uPiso;
        float cambia = length(vec2(dFdx(canto), dFdy(canto))) / max(length(vec2(length(dFdx(vViewPosition)), length(dFdy(vViewPosition)))) * 0.7071, 1e-6); // cuánto gira la forma por metro
        outgoingLight += smoothstep(uCorte, uCorte + 0.08, canto) * mix(1.0, smoothstep(3.0, 8.0, cambia), uAngosto) * uBorde * uFilo * (0.25 + diffuseColor.rgb);`);
  };
  mat.customProgramCacheKey = () => 'cel';
  return mat;
}

/* CONTORNO: la misma malla, inflada en pantalla y vista por dentro. Comparte la geometría, así que
   sigue sola las poses. El grosor va en píxeles y se afina con la distancia. */
export const grosor = { value: 2.0 };
const pantallaCel = { value: new THREE.Vector2(1, 1) };
const crearTinta = hundida => new THREE.ShaderMaterial({
  uniforms: { uGrosor: grosor, uPantalla: pantallaCel, uTinta: { value: new THREE.Color(0x07060f) }, uHundida: { value: hundida } },
  side: THREE.BackSide,
  vertexShader: /* glsl */`
    attribute float hunde;
    uniform float uGrosor, uHundida; uniform vec2 uPantalla;
    void main() {
      vec4 q = modelViewMatrix * vec4(position, 1.0), p = projectionMatrix * q;
      vec3 nv = normalize(normalMatrix * normal);
      vec2 n = (projectionMatrix * vec4(nv, 0.0)).xy * uPantalla;
      float px = uGrosor * uPantalla.y / 900.0 * clamp(3.2 / p.w, 0.30, 1.6) * smoothstep(0.06, 0.40, length(nv.xy)); // de frente no se mueve: si no, los pliegues se dan vuelta y salen manchas
      p.xy += n / max(length(n), 1e-4) * px * 2.0 / uPantalla * p.w;
      vec4 f = projectionMatrix * vec4(q.xyz * (1.0 + (0.006 + uHundida + hunde) / length(q.xyz)), 1.0); // la tinta va al menos 6 mm detrás: así no asoma entre piezas casi pegadas
      p.z = f.z / f.w * p.w;
      gl_Position = p;
    }`,
  fragmentShader: 'uniform vec3 uTinta; void main() { gl_FragColor = vec4(uTinta, 1.0); }'
});
const tintaMat = crearTinta(0), tintaHundida = crearTinta(0.016);
/* Hunde más la línea donde nace un miembro: así no dibuja un aro sobre el torso, pero el borde contra el fondo sigue.
   hondo = metros en la raíz; hasta = dónde termina, de 0 a 1 a lo largo de la malla. */
export function hundirRaiz(mesh, hondo, hasta) {
  const uv = mesh.geometry.attributes.uv, d = new Float32Array(uv.count);
  for (let i = 0; i < uv.count; i++) d[i] = hondo * Math.pow(Math.max(0, 1 - uv.getY(i) / hasta), 0.7);
  mesh.geometry.setAttribute('hunde', new THREE.BufferAttribute(d, 1));
}
// hundida: la línea queda un poco atrás, y no aparece donde la pieza nace pegada a otra (manga y torso, pierna y cadera)
export function contornear(mesh, hundida = false) {
  if (!mesh || !mesh.isMesh || mesh.userData.tinta || mesh.material.transparent) return;
  const t = new THREE.Mesh(mesh.geometry, hundida ? tintaHundida : tintaMat);
  t.frustumCulled = false;
  t.castShadow = false;
  t.userData.esTinta = true;
  t.onBeforeRender = r => r.getDrawingBufferSize(pantallaCel.value);
  mesh.userData.tinta = t;
  mesh.add(t);
}
// Contornea los hijos directos de un grupo que tengan suficiente forma (los detalles chicos no llevan línea)
export const contornearGrupo = (grupo, minimo = 400) => [...grupo.children].forEach(m => {
  if (m.isMesh && m.geometry.attributes.position.count >= minimo) contornear(m);
});
