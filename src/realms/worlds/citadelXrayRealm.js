import * as THREE from 'three';
import { createStudioLighting, createStudioFloor } from '../realmHelpers.js';

const v = (x, y, z) => new THREE.Vector3(x, y, z);

// Four views of a single scale model. Neither its geometry nor its lens moves.
export function createRealm({ engine, qualityTier = 'high' } = {}) {
  const scene = new THREE.Scene();
  createStudioLighting(scene, {
    bgColor: '#041014', fogColor: '#07181e', fogDensity: 0.012, keyIntensity: 2,
    rimColor: '#44c8b7', rimIntensity: 3.8, fillColor: '#78bcff', fillIntensity: 0.9,
  });
  const floor = createStudioFloor('#3db596', '#1d544d', 40);
  scene.add(floor.mesh);
  const layer = { value: 0 };
  const buildings = new THREE.ShaderMaterial({
    uniforms: { uLayer: layer },
    vertexShader: `
      varying vec3 vPoint, vFace, vEye;
      varying vec3 vLocal;
      void main() {
        vec4 p = modelMatrix * instanceMatrix * vec4(position, 1.);
        vPoint = p.xyz;
        vLocal = position;
        vFace = normal;
        vEye = cameraPosition - p.xyz;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: `
      varying vec3 vPoint, vFace, vEye, vLocal;
      uniform float uLayer;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(41.73, 52.13))) * 1084.67);
      }
      void main() {
        vec3 N = normalize(vFace);
        vec3 V = normalize(vEye);
        vec3 L = normalize(vec3(0.55, 0.84, 0.19));
        float nDotL = max(0., dot(N, L));
        bool roof = abs(N.y) > 0.5;
        vec2 uv = roof ? vPoint.xz : (abs(N.x) > 0.5 ? vPoint.zy : vPoint.xy);
        vec2 local = roof ? vLocal.xz : (abs(N.x) > 0.5 ? vLocal.zy : vLocal.xy);
        // A single outline at the edge of each face, measured in screen pixels.
        vec2 inset = (0.5 - abs(local)) / max(fwidth(local), vec2(0.0001));
        float edge = 1.0 - smoothstep(0.0, 1.1, min(inset.x, inset.y));
        vec3 color = vec3(0.28, 0.39, 0.44) * (0.32 + nDotL * 0.76);
        color += vec3(0.25, 0.61, 0.52) * edge * 0.36;
        vec2 grid = uv * vec2(5.2, 4.6);
        vec2 aa = max(fwidth(grid), vec2(0.001));
        vec2 pane = 1.0 - smoothstep(vec2(0.22, 0.13) - aa * 0.5,
                                    vec2(0.22, 0.13) + aa * 0.5, abs(fract(grid) - 0.5));
        float windowMask = roof ? 0. : pane.x * pane.y * (1. - smoothstep(0.4, 1.2, max(aa.x, aa.y)));
        float pick = hash(floor(grid) + floor(vPoint.zx));
        if (uLayer > 0.5) {
          float sheen = pow(1.0 - clamp(abs(dot(N, V)), 0., 1.), 3.0);
          float seam = roof ? 0. : 1.0 - smoothstep(0.03, 0.035 + aa.y, abs(fract(grid.y) - 0.5));
          color = vec3(0.045, 0.084, 0.105) * (0.43 + nDotL * 1.05);
          color += vec3(0.22, 0.35, 0.41) * (edge * 0.45 + sheen + seam * 0.14);
          color *= 1. - 0.66 * windowMask;
          if (uLayer > 1.5) {
            float center = 1. - smoothstep(0.4, 2.45, length(vPoint.xz));
            float glow = center * smoothstep(3., 7., vPoint.y);
            color += vec3(0.08, 1.1, 0.68) * (edge * 0.24 + glow * 0.19 + glow * edge * 1.85);
            color += mix(vec3(0.33, 1.55, 1.05), vec3(1.7, 0.85, 0.39), step(0.97, pick))
              * smoothstep(0.83, 0.9, pick) * windowMask * 1.8;
          }
        }
        // Ground contact darkens the lower floors, especially at the tower bases.
        color *= 0.52 + 0.48 * smoothstep(1., 3.5, vPoint.y);
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });

  const base = new THREE.MeshStandardMaterial({ color: '#304554', roughness: 0.28, metalness: 0.66 });
  const road = new THREE.MeshStandardMaterial({ color: '#59666d', roughness: 0.22, metalness: 0.72 });
  const accent = new THREE.MeshStandardMaterial({ color: '#469582', emissive: '#32ebaa', emissiveIntensity: 0 });
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 96);
  function disc(material, y, r, h) {
    const mesh = new THREE.Mesh(cylinder, material);
    mesh.position.y = y;
    mesh.scale.set(r, h, r);
    scene.add(mesh);
  }
  disc(base, 0.46, 7.24, 0.86);
  disc(accent, 0.89, 7.25, 0.045);
  disc(road, 1.02, 7.08, 0.22);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const stamp = new THREE.Object3D();
  function batch(material, pieces) {
    const mesh = new THREE.InstancedMesh(box, material, pieces.length);
    pieces.forEach(([x, y, z, w, h, d], i) => {
      stamp.position.set(x, y, z);
      stamp.scale.set(w, h, d);
      stamp.updateMatrix();
      mesh.setMatrixAt(i, stamp.matrix);
    });
    scene.add(mesh);
    return mesh;
  }
  const towers = [], rooftop = [], avenues = [];
  for (let x = -4; x <= 4; x++) {
    for (let z = -4; z <= 4; z++) {
      if (!x || !z || x * x + z * z > 18) continue;
      const seed = ((x + 5) * 131 + (z + 6) * 13) % 17;
      const h = 0.47 + (seed / 17) * (z > 0 ? 1.42 : 3.6);
      const w = 0.63 + (seed % 3) * 0.17;
      towers.push([x * 1.44, 1.13 + h * 0.5, z * 1.44, w, h, 0.97]);
      rooftop.push([x * 1.44, 1.22 + h, z * 1.44, w * 0.69, 0.18, 0.67]);
      if (seed % 3 === 0) rooftop.push([x * 1.44, 1.54 + h, z * 1.44, 0.043, 0.49, 0.043]);
    }
  }
  // Faceted central monolith with narrow light wells between its four fins.
  for (const sign of [-1, 1]) {
    avenues.push([sign * 0.51, 1.15, 0, 0.064, 0.035, 13.7], [0, 1.15, sign * 0.51, 13.7, 0.035, 0.064]);
    for (const side of [-1, 1]) {
      const h = 5.3 - side * 0.44 - sign * 0.39;
      towers.push([sign * 0.42, 1.13 + h / 2, side * 0.42, 0.74, h, 0.74]);
    }
  }
  avenues.push([0, 4.14, 0, 0.084, 6, 1.53], [0, 4.14, 0, 1.53, 6, 0.084], [0, 7.26, 0, 0.06, 1.07, 0.06]);
  batch(buildings, towers);
  const details = batch(buildings, rooftop);
  batch(accent, avenues);

  const portalAnchor = v(0, 3.08, 0);
  const keyframes = Array.from({ length: 4 }, () => ({
    pos: v(7.7, 12.8, 15.9), lookAt: portalAnchor.clone(), fitWidth: 16.9, fitHeight: 13.1, orbitAmp: 0,
  }));
  const names = {
    it: ['Geometria', 'Materiali', 'Luci', 'Postproduzione'],
    en: ['Geometry', 'Materials', 'Lighting', 'Post-processing'],
  };
  let override = null;
  let tier;
  const selected = chapter => override?.chapter === chapter ? override.index : chapter;
  function act(id, chapter) {
    if (id === 'layer' || id === 'previous') {
      override = { chapter, index: (selected(chapter) + (id === 'layer' ? 1 : 3)) % 4 };
    }
    if (id === 'replay') override = null;
  }
  function getDemo(chapter, lang) {
    const i = selected(chapter);
    const title = names[lang] || names.en;
    const t = (it, en) => lang === 'it' ? it : en;
    const status = tier === 'eco' ? t('ECO senza effetti finali', 'ECO skips final effects') :
      i === 3 ? t('Bloom e correzione colore attivi', 'Bloom and grading enabled') :
      t('Effetti finali esclusi', 'Final effects off');
    return {
      note: `${i + 1}/4 · ${title[i]} · ${status}`,
      actions: [
        { id: 'layer', label: title[(i + 1) % 4] + ' →' },
        { id: 'previous', label: '← ' + title[(i + 3) % 4] },
      ],
    };
  }
  function setQuality(next) {
    tier = next;
    details.visible = next !== 'eco';
  }
  setQuality(qualityTier);

  // The host owns the compositor. Remember its pass state for the lifetime of
  // this scene only, including after a quality change replaces the compositor.
  let passes;
  function effects(enabled) {
    if (engine?.activeScene !== scene) return;
    if (passes?.composer !== engine.composer) {
      passes = {
        composer: engine.composer,
        bloom: engine.bloomPass?.enabled,
        film: engine.filmPass?.enabled,
      };
    }
    if (engine.bloomPass) engine.bloomPass.enabled = enabled && passes.bloom;
    if (engine.filmPass) engine.filmPass.enabled = enabled && passes.film;
  }
  function dispose() {
    if (passes && passes.composer === engine.composer) effects(true);
  }
  function update(_delta, { chapterIndex, simTime }) {
    const index = selected(chapterIndex);
    layer.value = index;
    floor.uniforms.uTime.value = simTime;
    accent.emissiveIntensity = index < 2 ? 0 : 3.1;
    effects(index === 3);
  }
  return { scene, portalAnchor, keyframes, update, getDemo, act, setQuality, dispose };
}
