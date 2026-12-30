import * as THREE from 'three';

// Shared lighting rig for the seven project scenes.
export function createStudioLighting(scene, {
  bgColor = '#04080f',
  fogColor = '#04080f',
  fogDensity = 0.012,
  keyColor = '#e2f0ff',
  keyIntensity = 1.65,
  rimColor = '#00ff66',
  rimIntensity = 1.45,
  fillColor = '#38bdf8',
  fillIntensity = 0.55,
  hemiSky = '#4c7596',
  hemiGround = '#050a10',
  hemiIntensity = 0.42,
} = {}) {
  scene.background = new THREE.Color(bgColor);
  scene.fog = new THREE.FogExp2(fogColor, fogDensity);

  const hemi = new THREE.HemisphereLight(hemiSky, hemiGround, hemiIntensity);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(keyColor, keyIntensity);
  key.position.set(16, 24, 18);
  scene.add(key);

  const rim = new THREE.DirectionalLight(rimColor, rimIntensity);
  rim.position.set(-18, 14, -20);
  scene.add(rim);

  const fill = new THREE.DirectionalLight(fillColor, fillIntensity);
  fill.position.set(14, 8, -16);
  scene.add(fill);

  return { hemi, key, rim, fill };
}

// An unlit reference plane. Suppress distant grid aliasing and retain one scale mark.
export function createStudioFloor(accentHex = '#00ff66', secondaryHex = '#38bdf8', radius = 46) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uAccent: { value: new THREE.Color(accentHex) },
      uSecondary: { value: new THREE.Color(secondaryHex) },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uAccent;
      uniform vec3 uSecondary;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        float dist = length(vWorldPos.xz);
        float radial = 1.0 - smoothstep(4.0, ${radius.toFixed(1)}, dist);
        if (radial < 0.005) discard;

        // Crisp thin architectural grid
        vec2 g1 = abs(fract(vWorldPos.xz * 0.5 - 0.5) - 0.5) / max(fwidth(vWorldPos.xz * 0.5), vec2(0.001));
        float lineFine = 1.0 - min(min(g1.x, g1.y), 1.0);

        vec2 g2 = abs(fract(vWorldPos.xz * 0.125 - 0.5) - 0.5) / max(fwidth(vWorldPos.xz * 0.125), vec2(0.001));
        float lineMajor = 1.0 - min(min(g2.x, g2.y), 1.0);

        float footprint = max(fwidth(vWorldPos.x), fwidth(vWorldPos.z));
        float grid = 1.0 - smoothstep(0.35, 1.2, footprint);
        float mark = exp(-pow(abs(dist - 8.5) * 7.5, 2.0));
        vec3 base = vec3(0.006, 0.012, 0.019) + uAccent * 0.014 * exp(-dist * 0.26);
        vec3 col = base + grid * (uSecondary * lineFine * 0.016 + uAccent * lineMajor * 0.037
          + uAccent * mark * 0.058);
        gl_FragColor = vec4(col, radial * 0.74);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2.1, radius * 2.1), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -0.02;
  return { mesh, uniforms: mat.uniforms };
}

/**
 * Create a clean HDR emissive material calibrated to trigger selective bloom cleanly without white blowout.
 */
export function makeHdrMaterial(colorHex, intensity = 2.2) {
  return new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: intensity,
    roughness: 0.16,
    metalness: 0.2,
    toneMapped: false,
  });
}

/**
 * Create a sleek obsidian/titanium physical material for architectural realm components.
 */
export function makeObsidianMaterial(colorHex = '#0c131c', metalness = 0.86, roughness = 0.24) {
  return new THREE.MeshPhysicalMaterial({
    color: colorHex,
    metalness,
    roughness,
    clearcoat: 0.72,
    clearcoatRoughness: 0.14,
  });
}

/**
 * Create a refractive tinted glass physical material for crystal cores & containment shields.
 */
export function makeGlassMaterial(colorHex, emissiveHex, opacity = 0.72, emissiveIntensity = 0.65) {
  return new THREE.MeshPhysicalMaterial({
    color: colorHex,
    emissive: emissiveHex,
    emissiveIntensity,
    roughness: 0.06,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity,
  });
}

/**
 * Create subtle ambient floating starfield/dust particles that give crisp parallax depth.
 */
export function createAmbientDust(count = 160, spread = 34, colorA = '#00ff66', colorB = '#38bdf8') {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const cA = new THREE.Color(colorA);
  const cB = new THREE.Color(colorB);
  const tmp = new THREE.Color();

  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * spread;
    pos[i * 3 + 1] = Math.random() * (spread * 0.55) + 0.4;
    pos[i * 3 + 2] = (Math.random() - 0.5) * spread;
    tmp.copy(i % 2 === 0 ? cA : cB);
    col[i * 3] = tmp.r;
    col[i * 3 + 1] = tmp.g;
    col[i * 3 + 2] = tmp.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.055,
    vertexColors: true,
    transparent: true,
    opacity: 0.35,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  return new THREE.Points(geo, mat);
}

// Dispose scene-local resources once. PMREM and render-target attachments
// belong to their creators. Sprite geometry is shared by Three across scenes.
export function disposeObject3D(root, protectedTextures = new Set()) {
  if (!root) return;
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();

  root.traverse((obj) => {
    if (obj.isInstancedMesh) obj.dispose();
    if (obj.geometry && !obj.isSprite) geometries.add(obj.geometry);
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        materials.add(m);
        for (const val of Object.values(m)) {
          if (val && val.isTexture && !protectedTextures.has(val)) {
            textures.add(val);
          }
        }
        if (m.uniforms) {
          for (const u of Object.values(m.uniforms)) {
            if (u?.value && u.value.isTexture && !protectedTextures.has(u.value)) {
              textures.add(u.value);
            }
          }
        }
      }
    }
  });

  for (const t of textures) if (!t.isRenderTargetTexture) t.dispose?.();
  for (const m of materials) m.dispose?.();
  for (const g of geometries) g.dispose?.();

  if (root.isScene) {
    root.environment = null;
    root.background = null;
  }
  root.clear?.();
}
