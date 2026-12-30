import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import gsap from 'gsap';
import { CITADEL_CONFIG, QUALITY_PRESETS } from '../config/citadelConfig.js';

import soldierAsset from '../assets/soldier.glb?url';
import asphaltColor from '../assets/pbr/asphalt-color.jpg';
import asphaltNormal from '../assets/pbr/asphalt-normal.jpg';

export class AssetManager {
  constructor(renderer, qualityTier = 'ultra') {
    this.renderer = renderer;
    this.qualityTier = typeof qualityTier === 'boolean' ? (qualityTier ? 'ultra' : 'eco') : qualityTier;
    this.preset = QUALITY_PRESETS[this.qualityTier] || QUALITY_PRESETS.ultra;
    this.highQuality = this.qualityTier !== 'eco';

    this.textureLoader = new THREE.TextureLoader();
    this.gltfLoader = new GLTFLoader();
    this._decodersLoaded = false;

    this.geometries = new Map();
    this.modelCache = new Map();
    this.materials = {};
    this.terminalScreens = [];
    this.conduitMaterials = new Map();
    this.holoMaterials = [];
    this.windowShaders = [];
    this.streetView = document.body.dataset.shot === 'b';
    this.treeCanopyMaterials = [];
    this._currentTime = 0;
    this._stepIndex = 0;

    // Shared real-time uniforms for wet asphalt puddles, rain ripples, footstep splashes & 3D sonar
    this.wetUniforms = {
      uTime: { value: 0 },
      uPuddleRefl: { value: CITADEL_CONFIG.puddleReflectivity },
      uRippleStrength: { value: CITADEL_CONFIG.rippleStrength },
      uRainIntensity: { value: CITADEL_CONFIG.rainIntensity },
      uStepRipples: {
        value: [
          new THREE.Vector4(999, 999, -99, 0),
          new THREE.Vector4(999, 999, -99, 0),
          new THREE.Vector4(999, 999, -99, 0),
          new THREE.Vector4(999, 999, -99, 0),
        ],
      },
      uSonarOrigin: { value: new THREE.Vector3(0, 0, 0) },
      uSonarRadius: { value: 0 },
      uSonarStrength: { value: 0 },
    };

    this.initMaterials();
    this.setQuality(this.qualityTier);

    this._unsubConfig = CITADEL_CONFIG.onChange((key, value) => {
      if (key === 'puddleReflectivity' || key === 'puddleIntensity') this.wetUniforms.uPuddleRefl.value = value;
      if (key === 'rippleStrength') this.wetUniforms.uRippleStrength.value = value;
      if (key === 'rainIntensity') this.wetUniforms.uRainIntensity.value = value;
    });
  }

  getBoxGeometry(w, h, d) {
    const key = `box_${w}_${h}_${d}`;
    if (!this.geometries.has(key)) {
      this.geometries.set(key, new THREE.BoxGeometry(w, h, d));
    }
    return this.geometries.get(key);
  }

  getCylinderGeometry(rt, rb, h, rs = 16, openEnded = false) {
    const key = `cyl_${rt}_${rb}_${h}_${rs}_${openEnded}`;
    if (!this.geometries.has(key)) {
      this.geometries.set(key, new THREE.CylinderGeometry(rt, rb, h, rs, 1, openEnded));
    }
    return this.geometries.get(key);
  }

  getPlaneGeometry(w, h) {
    const key = `plane_${w}_${h}`;
    if (!this.geometries.has(key)) {
      this.geometries.set(key, new THREE.PlaneGeometry(w, h));
    }
    return this.geometries.get(key);
  }

  surfaceTexture(asset, repeatX, repeatY = repeatX, isColor = false) {
    const texture = this.textureLoader.load(asset);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
    texture.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    if (isColor) texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  // Emit an interactive footstep ripple on the wet asphalt beneath the operative's boots
  emitFootstepRipple(x, z, strength = 1.0) {
    if (CITADEL_CONFIG.reducedMotion) return;
    const slot = this.wetUniforms.uStepRipples.value[this._stepIndex];
    slot.set(x, z, this._currentTime, strength);
    this._stepIndex = (this._stepIndex + 1) % 4;
  }

  // Launch a true 3D ground sonar wave (triggered by `nmap citadel` in Root Shell)
  triggerSonarWave(origin) {
    const u = this.wetUniforms;
    if (origin) u.uSonarOrigin.value.copy(origin);
    const dur = CITADEL_CONFIG.reducedMotion ? 0.8 : CITADEL_CONFIG.sonarWaveDuration;

    gsap.killTweensOf(u.uSonarRadius);
    gsap.killTweensOf(u.uSonarStrength);
    u.uSonarRadius.value = 0.5;
    u.uSonarStrength.value = 1.0;

    gsap.to(u.uSonarRadius, {
      value: 92,
      duration: dur,
      ease: 'power2.out',
    });
    gsap.to(u.uSonarStrength, {
      value: 0.0,
      duration: dur,
      ease: 'power2.in',
    });
  }

  // Patch a MeshPhysicalMaterial with world-space procedural wet puddles, Schlick Fresnel monument reflections,
  // asynchronous multi-layer rain ripples, interactive boot splashes, and 3D nmap sonar ring.
  attachWetPuddleShader(mat, options = {}) {
    const puddleBias = options.puddleBias ?? 0.0;
    const reflBoost = options.reflBoost ?? 1.0;
    const cacheKey = 'wet_puddle';
    mat.customProgramCacheKey = () => cacheKey;

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWetTime = this.wetUniforms.uTime;
      shader.uniforms.uPuddleRefl = this.wetUniforms.uPuddleRefl;
      shader.uniforms.uRippleStrength = this.wetUniforms.uRippleStrength;
      shader.uniforms.uRainIntensity = this.wetUniforms.uRainIntensity;
      shader.uniforms.uStepRipples = this.wetUniforms.uStepRipples;
      shader.uniforms.uSonarOrigin = this.wetUniforms.uSonarOrigin;
      shader.uniforms.uSonarRadius = this.wetUniforms.uSonarRadius;
      shader.uniforms.uSonarStrength = this.wetUniforms.uSonarStrength;
      shader.uniforms.uPuddleBias = { value: puddleBias };
      shader.uniforms.uReflBoost = { value: reflBoost };

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vWetWorldPos;`
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
          vWetWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vWetWorldPos;
          uniform float uWetTime;
          uniform float uPuddleRefl;
          uniform float uRippleStrength;
          uniform float uRainIntensity;
          uniform vec4 uStepRipples[4];
          uniform vec3 uSonarOrigin;
          uniform float uSonarRadius;
          uniform float uSonarStrength;
          uniform float uPuddleBias;
          uniform float uReflBoost;

          float wetHash21(vec2 p) {
            p = fract(p * vec2(234.34, 435.345));
            p += dot(p, p + 34.23);
            return fract(p.x * p.y);
          }

          float wetNoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(wetHash21(i), wetHash21(i + vec2(1.0, 0.0)), u.x),
              mix(wetHash21(i + vec2(0.0, 1.0)), wetHash21(i + vec2(1.0, 1.0)), u.x),
              u.y
            );
          }

          float wetFbm(vec2 p) {
            float v = 0.0;
            float a = 0.5;
            mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
            for (int i = 0; i < 3; i++) {
              v += a * wetNoise(p);
              p = rot * p * 2.07 + vec2(11.3, 7.1);
              a *= 0.5;
            }
            return v;
          }

          // Multi-layer asynchronous hash-grid dynamic raindrop ripples (zero repeating tile look)
          vec3 sampleRainRipples(vec2 wp, float t) {
            vec2 grad = vec2(0.0);
            float glint = 0.0;
            // Two rotated layers with independent phases
            for (int i = 0; i < 2; i++) {
              float fi = float(i);
              float scale = 0.62 + fi * 0.43;
              float ang = fi * 1.08 + 0.35;
              mat2 r = mat2(cos(ang), -sin(ang), sin(ang), cos(ang));
              vec2 uv = r * wp * scale + vec2(fi * 17.3, -fi * 29.1);
              vec2 id = floor(uv);
              vec2 f = fract(uv) - 0.5;

              float rnd = wetHash21(id + fi * 31.7);
              float rate = 0.95 + rnd * 0.85;
              float life = fract(t * rate + rnd * 6.2831);
              // Per-cycle random cell jitter so drops never strike the same point twice
              float cycle = floor(t * rate + rnd * 6.2831);
              vec2 jitter = (vec2(wetHash21(id + cycle * 3.1), wetHash21(id + cycle * 7.7)) - 0.5) * 0.58;
              vec2 delta = f - jitter;
              float d = length(delta);

              float radius = life * 0.46;
              float env = (1.0 - life) * (1.0 - life) * smoothstep(0.0, 0.08, life);
              float wave = sin((d - radius) * 42.0) * exp(-abs(d - radius) * 18.0) * env;
              float ringPeak = exp(-pow(abs(d - radius) * 30.0, 2.0)) * env;
              vec2 dir = delta / max(d, 0.001);
              grad += dir * wave * 0.22;
              glint += ringPeak;
            }
            return vec3(grad, glint);
          }

          // Interactive player boot footstep ripple waves
          vec3 sampleFootstepRipples(vec2 wp, float t) {
            vec2 grad = vec2(0.0);
            float glint = 0.0;
            for (int i = 0; i < 4; i++) {
              vec4 sr = uStepRipples[i];
              float age = t - sr.z;
              if (age > 0.0 && age < 1.35 && sr.w > 0.01) {
                vec2 delta = wp - sr.xy;
                float d = length(delta);
                float radius = age * 0.82;
                float env = (1.0 - age / 1.35) * sr.w;
                float ring = exp(-pow(abs(d - radius) * 22.0, 2.0)) * env;
                float wave = sin((d - radius) * 16.0) * ring;
                vec2 dir = delta / max(d, 0.001);
                grad += dir * wave * 0.35;
                glint += ring * 0.95;
              }
            }
            return vec3(grad, glint);
          }

          `
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          // World-space multi-octave puddle mask (porous damp asphalt ~0.72 vs mirror-black puddles ~0.04)
          float pNoiseLarge = wetFbm(vWetWorldPos.xz * 0.085 + vec2(3.7, -5.2));
          float pNoiseDetail = wetFbm(vWetWorldPos.xz * vec2(0.65, 1.8) - vec2(1.9, 8.4));
          float speckle = wetNoise(vWetWorldPos.xz * vec2(18., 49.));
          float pField = pNoiseLarge * 0.53 + pNoiseDetail * 0.35 + speckle * 0.12 + uPuddleBias;
          float puddleMask = smoothstep(0.42, 0.56, pField);

          // Darken wet tarmac albedo realistically inside mirror puddles (0.68 damp porous vs 0.03 mirror puddle)
          diffuseColor.rgb *= mix(0.76, 0.22, puddleMask);
          roughnessFactor = mix(0.55 + speckle * 0.3, 0.09, puddleMask);`
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          // Flatten asphalt grain inside puddles and inject animated rain & footstep ripple normals
          vec3 rainRip = sampleRainRipples(vWetWorldPos.xz, uWetTime) * uRippleStrength * clamp(uRainIntensity, 0.0, 1.5);
          vec3 stepRip = sampleFootstepRipples(vWetWorldPos.xz, uWetTime);
          vec2 totalRippleGrad = rainRip.xy * puddleMask + stepRip.xy * (0.45 + 0.55 * puddleMask);
          normal = normalize(mix(normal, nonPerturbedNormal, puddleMask * 0.76));
          normal = normalize(normal + vec3(totalRippleGrad.x * 0.32, totalRippleGrad.y * 0.32, 0.0));`
        )
        .replace(
          '#include <opaque_fragment>',
          `// Schlick-Fresnel wet puddle reflections of real monuments & avenue lamps + 3D nmap sonar
          vec3 worldViewDir = normalize(cameraPosition - vWetWorldPos);
          vec3 worldWetN = normalize(vec3(totalRippleGrad.x * 0.42, 1.0, totalRippleGrad.y * 0.42));
          float wetNdotV = clamp(dot(worldWetN, worldViewDir), 0.0, 1.0);
          float schlickF = 0.04 + 0.96 * pow(1.0 - wetNdotV, 5.0);
          vec3 worldRefl = reflect(-worldViewDir, worldWetN);

          vec3 reflLight = vec3(0.0);
          // Intersect reflected rays with vertical light strips. Surface breakup
          // correlates with the normal and roughness used by the PBR material.
          float scatter = (speckle - 0.5) * 0.12 + (pNoiseDetail - 0.4) * 0.14;
          vec2 axis = normalize(worldRefl.xz + vec2(scatter, 0.0001));
          vec2 side = vec2(-axis.y, axis.x);
          float across = abs(dot(side, vWetWorldPos.xz));
          float tower = exp(-across * 0.73) + 1.5 * exp(-abs(across - 1.55) * 4.);
          float radius = length(vWetWorldPos.xz);
          float inFront = smoothstep(0.0, 4.0, -dot(axis, vWetWorldPos.xz));
          reflLight += vec3(0.09, 0.53, 0.59) * tower * inFront * (1.0 - smoothstep(13., 23., radius));
          // Warm streaks along both sides of the avenue.
          float left = abs(dot(side, vec2(-4.05, 12.8) - vWetWorldPos.xz));
          float right = abs(dot(side, vec2(4.05, 12.8) - vWetWorldPos.xz));
          float sodium = exp(-min(left, right) * 2.6);
          reflLight += vec3(1., 0.39, 0.085) * sodium * smoothstep(9., 13., radius) * (1.0 - smoothstep(18., 25., radius));

          // Sky cold moonlight sheen in puddles
          vec3 skyRefl = mix(vec3(0.02, 0.045, 0.075), vec3(0.08, 0.14, 0.20), clamp(worldRefl.y, 0.0, 1.0));
          float puddleSpec = puddleMask * uPuddleRefl * uReflBoost * (0.28 + schlickF * 1.15);
          outgoingLight += (reflLight * 0.82 + skyRefl * 0.55) * puddleSpec;

          // Crisp raindrop & boot footstep specular shimmer
          float ripGlint = (rainRip.z * puddleMask * 0.11 + stepRip.z * 0.08) * (0.35 + schlickF * 0.9);
          outgoingLight += (vec3(0.45, 0.78, 0.88) + reflLight * 0.65) * ripGlint * uPuddleRefl;

          // Roll off tight specular peaks before they enter the bloom pass.
          float peak = max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b);
          outgoingLight *= 0.81 / (1.0 + peak * 1.65);

          // 3D circular sonar pulse across wet ground when running 'nmap citadel'
          if (uSonarStrength > 0.002) {
            float sDist = distance(vWetWorldPos.xz, uSonarOrigin.xz);
            float sEdge = exp(-pow(abs(sDist - uSonarRadius) * 0.62, 2.0));
            float sTrail = smoothstep(uSonarRadius - 14.0, uSonarRadius, sDist) * (1.0 - smoothstep(uSonarRadius, uSonarRadius + 1.2, sDist));
            vec2 gridCell = abs(fract(vWetWorldPos.xz * 0.5 - 0.5) - 0.5) / 0.04;
            float sGrid = 1.0 - min(min(gridCell.x, gridCell.y), 1.0);
            vec3 sonarCol = mix(vec3(0.0, 0.96, 0.83), vec3(0.0, 1.0, 0.42), sEdge);
            outgoingLight += sonarCol * (sEdge * 2.1 + sTrail * (0.22 + sGrid * 0.45)) * uSonarStrength;
          }

          #include <opaque_fragment>`
        );
    };
  }

  createDataConduitMaterial(projectId, colorHex = '#00ff66', speed = 0.55) {
    // Directional glowing fiber-optic backbone trench from SEC-00 toward each flagship.
    // Boosts luminosity permanently when visited and surges during awakening / lean verify!
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      toneMapped: false,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(colorHex) },
        uSpeed: { value: speed },
        uBoost: { value: 0.0 },
        uVisited: { value: 0.0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        uniform float uSpeed;
        uniform float uBoost;
        uniform float uVisited;
        varying vec2 vUv;

        void main() {
          float edge = 1.0 - abs(vUv.x * 2.0 - 1.0);
          float core = pow(clamp(edge, 0.0, 1.0), 1.9);

          float pulse = exp(-pow(abs(fract(vUv.y - uTime * uSpeed) - 0.5) * 9.0, 2.0)) * uBoost;
          vec3 col = uColor * (0.18 + uVisited * 0.15 + pulse) + vec3(0.6) * pulse;
          float alpha = core * smoothstep(0.0, 0.06, vUv.y) * (1.0 - smoothstep(0.94, 1.0, vUv.y));
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    this.conduitMaterials.set(projectId, mat);
    return mat;
  }

  setConduitVisited(projectId) {
    const mat = this.conduitMaterials.get(projectId);
    if (!mat) return;
    gsap.to(mat.uniforms.uVisited, { value: 1.0, duration: 0.9, ease: 'power2.out' });
  }

  pulseConduit(projectId, peak = 1.6, duration = 1.4, overrideColor = null) {
    const mat = this.conduitMaterials.get(projectId);
    if (!mat) return;
    gsap.killTweensOf(mat.uniforms.uBoost);
    mat.uniforms.uBoost.value = peak;
    gsap.to(mat.uniforms.uBoost, { value: 0.0, duration, ease: 'power2.out' });

    if (overrideColor) {
      const orig = mat.uniforms.uColor.value.clone();
      const target = new THREE.Color(overrideColor);
      mat.uniforms.uColor.value.copy(target);
      gsap.to(mat.uniforms.uColor.value, {
        r: orig.r,
        g: orig.g,
        b: orig.b,
        duration,
        ease: 'power2.inOut',
      });
    }
  }

  createFacade() {
    // World-space bays maintain a consistent scale on the differently scaled GLBs.
    const mat = new THREE.MeshStandardMaterial({ color: '#294458', metalness: 0.52, roughness: 0.32 });
    mat.onBeforeCompile = shader => {
      shader.vertexShader = 'varying vec3 vFacade;\n' + shader.vertexShader.replace(
        '#include <project_vertex>', `#include <project_vertex>
        vFacade = (vec4(mvPosition.xyz, 0.0) * viewMatrix).xyz + cameraPosition;`);
      shader.fragmentShader = 'varying vec3 vFacade;\n' + shader.fragmentShader.replace(
        '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec3 n = inverseTransformDirection(normal, viewMatrix);
        vec2 bay = vec2((vFacade.x + vFacade.z) * 1.24, vFacade.y * 0.91);
        vec2 cell = fract(bay);
        float office = fract(sin(dot(floor(bay), vec2(71.3, 119.5))) * 2134.8);
        float pane = step(0.12, cell.x) * step(cell.x, 0.93) * step(0.28, cell.y) * step(cell.y, 0.91);
        pane *= 1.0 - smoothstep(0.17, 0.41, abs(n.y));
        diffuseColor.rgb *= mix(0.42, 1.25, pane);
        vec3 tint = office > 0.963 ? vec3(1., 0.48, 0.19) : vec3(0.21, 0.52, 0.73);
        float lit = smoothstep(0.78, 0.99, office) * smoothstep(1.8, 4.0, vFacade.y);
        totalEmissiveRadiance += tint * pane * (0.024 + 0.91 * lit) * (0.38 + 0.62 * cell.y);
        `);
    };
    return mat;
  }

  createAnimatedWindowMaterial(seed = 0) {
    // Procedural animated skyscraper window shader (warm offices + cold server rooms + slow occupancy flicker)
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSeed: { value: seed },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        varying vec3 vNormal;
        void main() {
          mat4 world = modelMatrix;
          #ifdef USE_INSTANCING
            world *= instanceMatrix;
          #endif
          vec4 wp = world * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vNormal = normalize(mat3(world) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uSeed;
        varying vec3 vWorldPos;
        varying vec3 vNormal;

        float hash21(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 41.3);
          return fract(p.x * p.y);
        }

        void main() {
          // Project window mullions along facade tangent axis + floor height
          float horiz = abs(vNormal.x) > 0.5 ? vWorldPos.z : vWorldPos.x;
          vec2 cell = vec2(floor(horiz * 1.35), floor(vWorldPos.y * 0.72));
          vec2 f = fract(vec2(horiz * 1.35, vWorldPos.y * 0.72));

          // Crisp architectural mullion bars
          float frame = step(0.10, f.x) * step(f.x, 0.90) * step(0.14, f.y) * step(f.y, 0.86);

          float rnd = hash21(cell + uSeed * 19.3);
          // Slow live occupancy switching
          float shiftTime = floor(uTime * 0.16 + rnd * 14.0);
          float liveToggle = hash21(cell + shiftTime * 3.7);
          float lit = smoothstep(0.46, 0.52, rnd * 0.75 + liveToggle * 0.35);

          // Cyber-noir palette: deep teal glass off, warm amber office or cyan/emerald server rack on
          vec3 offGlass = vec3(0.014, 0.028, 0.042);
          vec3 warmOffice = vec3(1.15, 0.72, 0.30);
          vec3 coolServer = vec3(0.18, 0.92, 0.88);
          vec3 emeraldLab = vec3(0.12, 1.05, 0.52);

          vec3 winCol = rnd > 0.78 ? coolServer : rnd > 0.68 ? emeraldLab : warmOffice;
          float subtlePulse = 0.88 + 0.12 * sin(uTime * 1.8 + rnd * 24.0);
          vec3 col = mix(offGlass, winCol * subtlePulse * (0.7 + rnd * 0.55), lit * frame);
          gl_FragColor = vec4(col * 0.38, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
    this.windowShaders.push(mat);
    return mat;
  }

  // Upgrade cyber_tree.glb into a dark wet metallic bio-structure with fiber-optic lattice canopy
  // (Eliminates the plastic glowing icosphere look!)
  restyleCyberTree(treeScene) {
    const canopyMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color('#00f5a0') },
        uColorB: { value: new THREE.Color('#00d4ff') },
      },
      vertexShader: `
        uniform float uTime;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying vec3 vLocalPos;
        void main() {
          vLocalPos = position;
          vec3 pos = position;
          // Subtle nocturnal wind sway on fiber-optic foliage filaments
          float sway = sin(uTime * 1.45 + pos.y * 2.2 + pos.x * 1.7) * 0.045;
          pos.x += sway;
          pos.z += cos(uTime * 1.15 + pos.z * 2.0) * 0.035;
          vec4 mv = modelViewMatrix * vec4(pos, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying vec3 vLocalPos;

        void main() {
          float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewDir))), 2.2);
          float vein = abs(sin((vLocalPos.x * 12.0 + vLocalPos.y * 16.0) - uTime * 1.6));
          float fiber = smoothstep(0.76, 0.98, vein);
          float scan = 0.65 + 0.35 * sin(vLocalPos.y * 22.0 - uTime * 2.4);
          vec3 col = mix(uColorA, uColorB, fresnel) * (0.45 + fresnel * 1.35 + fiber * 0.85) * scan;
          float alpha = clamp(0.14 + fresnel * 0.56 + fiber * 0.28, 0.0, 0.78);
          gl_FragColor = vec4(col, alpha * 0.18);
        }
      `,
    });
    this.treeCanopyMaterials.push(canopyMat);

    const darkGlassCoreMat = new THREE.MeshPhysicalMaterial({
      color: '#061418',
      roughness: 0.16,
      metalness: 0.45,
      clearcoat: this.preset.clearcoat ? 0.9 : 0.0,
      clearcoatRoughness: 0.12,
      transparent: true,
      opacity: 0.68,
    });

    const wetMetalTrunkMat = new THREE.MeshPhysicalMaterial({
      color: '#0d141a',
      roughness: 0.28,
      metalness: 0.86,
      clearcoat: this.preset.clearcoat ? 0.75 : 0.0,
      clearcoatRoughness: 0.14,
    });

    const wireMat = new THREE.LineBasicMaterial({
      color: '#00f5b8',
      transparent: true,
      opacity: 0.08,
    });

    const canopyNodes = [];
    treeScene.traverse((node) => {
      if (!node.isMesh) return;
      if (node.name && node.name.startsWith('Canopy')) {
        canopyNodes.push(node);
      } else if (node.name && (node.name.includes('Trunk') || node.name.includes('Branch'))) {
        node.material = wetMetalTrunkMat;
      } else if (node.name === 'PlanterBase' || node.name === 'Soil') {
        node.material = this.materials.darkSteel;
      } else if (node.name === 'PlanterRim') {
        // Remove washed-out white-green glow from planter rim; replace with dark brushed titanium
        node.material = this.materials.brushedTitanium;
      }
    });

    // Replace plastic icosphere canopies with dark backlit glass core + fiber-optic lattice shell + wireframe veins
    for (const cNode of canopyNodes) {
      cNode.material = darkGlassCoreMat;
      cNode.castShadow = false;

      const holoShell = new THREE.Mesh(cNode.geometry, canopyMat);
      holoShell.scale.setScalar(1.06);
      cNode.add(holoShell);

      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(cNode.geometry, 12), wireMat);
      edges.scale.setScalar(1.08);
      cNode.add(edges);
    }
  }

  createSkyHoloMaterial(header, bigTitle, lines, accentHex = '#00ff66') {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext('2d');

    ctx.fillStyle = 'rgba(3, 8, 13, 0.76)';
    ctx.fillRect(14, 14, 996, 484);

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, 996, 484);
    ctx.fillStyle = accentHex;
    ctx.fillRect(14, 14, 996, 10);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.fillRect(18, 24, 988, 56);
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillStyle = accentHex;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`// ${header}`, 42, 52);

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(220, 242, 232, 0.78)';
    ctx.fillText('ROOT_CITADEL', 980, 52);

    ctx.textAlign = 'left';
    ctx.font = '700 72px "Space Grotesk", sans-serif';
    ctx.fillStyle = '#f2fbf7';
    ctx.fillText(bigTitle, 42, 152);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(42, 204);
    ctx.lineTo(980, 204);
    ctx.stroke();

    ctx.font = '500 28px "JetBrains Mono", monospace';
    lines.forEach((line, i) => {
      ctx.fillStyle = i % 2 === 0 ? accentHex : '#d4ebe2';
      ctx.fillText(line, 42, 254 + i * 54);
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uMap: { value: tex },
        uTime: { value: 0 },
        uAccent: { value: new THREE.Color(accentHex) },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform float uTime;
        uniform vec3 uAccent;
        varying vec2 vUv;

        void main() {
          vec4 texel = texture2D(uMap, vUv);
          float scan = 0.86 + 0.14 * sin(vUv.y * 220.0 + uTime * 6.0);
          float bar = exp(-pow(fract(vUv.y - uTime * 0.14) - 0.5, 2.0) * 90.0);
          float flicker = 0.94 + 0.06 * sin(uTime * 19.0 + vUv.x * 4.0);
          vec3 col = texel.rgb * scan * flicker + uAccent * bar * 0.24;
          float alpha = texel.a * (0.62 + bar * 0.18);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    this.holoMaterials.push(mat);
    return mat;
  }

  createVerticalDistrictSignMaterial(sectorCode, sectorLabel, accentHex) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 768;
    const ctx = c.getContext('2d');

    ctx.fillStyle = 'rgba(4, 9, 14, 0.72)';
    ctx.fillRect(16, 16, 224, 736);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 4;
    ctx.strokeRect(16, 16, 224, 736);
    ctx.fillStyle = accentHex;
    ctx.fillRect(16, 16, 224, 14);
    ctx.fillRect(16, 738, 224, 14);

    ctx.font = '700 44px "JetBrains Mono", monospace';
    ctx.fillStyle = accentHex;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sectorCode, 128, 86);

    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(36, 134);
    ctx.lineTo(220, 134);
    ctx.stroke();

    ctx.save();
    ctx.translate(128, 442);
    ctx.rotate(-Math.PI / 2);
    ctx.font = '700 48px "Space Grotesk", sans-serif';
    ctx.fillStyle = '#eff8f4';
    ctx.fillText(sectorLabel, 0, 0);
    ctx.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uMap: { value: tex },
        uTime: { value: 0 },
        uAccent: { value: new THREE.Color(accentHex) },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform float uTime;
        uniform vec3 uAccent;
        varying vec2 vUv;
        void main() {
          vec4 texel = texture2D(uMap, vUv);
          float scan = 0.88 + 0.12 * sin(vUv.y * 180.0 + uTime * 5.0);
          float pulse = 0.92 + 0.08 * sin(uTime * 3.1 + vUv.y * 6.0);
          gl_FragColor = vec4(texel.rgb * scan * pulse, texel.a * 0.68);
        }
      `,
    });
    this.holoMaterials.push(mat);
    return mat;
  }

  createMistTexture(lamp = false) {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
    if (lamp) {
      grad.addColorStop(0, 'rgba(255,255,255,0.84)');
      grad.addColorStop(0.18, 'rgba(255,255,255,0.36)');
      grad.addColorStop(0.5, 'rgba(255,255,255,0.08)');
    } else {
      grad.addColorStop(0, 'rgba(95, 145, 160, 0.24)');
      grad.addColorStop(0.45, 'rgba(58, 100, 118, 0.10)');
    }
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  createBrutalistConcreteTexture(baseHex, seamHex, tiles = 6, repeat = 18) {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);

    const step = size / tiles;
    for (let y = 0; y < tiles; y++) {
      for (let x = 0; x < tiles; x++) {
        const shade = ((x * 41 + y * 83) % 9) - 4;
        ctx.fillStyle =
          shade > 0 ? `rgba(255,255,255,${shade * 0.008})` : `rgba(0,0,0,${-shade * 0.018})`;
        ctx.fillRect(x * step, y * step, step, step);
      }
    }

    for (let i = 0; i < 4800; i++) {
      const x = (i * 89) % size;
      const y = (i * 151) % size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.022)' : 'rgba(0,0,0,0.055)';
      ctx.fillRect(x, y, 2, 2);
    }

    ctx.strokeStyle = seamHex;
    ctx.lineWidth = 2;
    for (let i = 0; i <= tiles; i++) {
      const p = i * step;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    return t;
  }

  createHoloSignTexture(title, subtitle, accentHex, indexText = '', signalText = '') {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 300;
    const ctx = c.getContext('2d');

    ctx.clearRect(0, 0, 1024, 300);

    ctx.fillStyle = 'rgba(4, 8, 12, 0.92)';
    ctx.fillRect(20, 20, 984, 260);

    ctx.fillStyle = 'rgba(0, 255, 102, 0.028)';
    for (let y = 24; y < 276; y += 6) {
      ctx.fillRect(20, y, 984, 2);
    }

    ctx.fillStyle = accentHex;
    ctx.fillRect(20, 20, 984, 3);

    ctx.strokeStyle = 'rgba(180, 212, 198, 0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, 984, 260);

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 6;
    const br = 36;
    const drawCorner = (x, y, dx, dy) => {
      ctx.beginPath();
      ctx.moveTo(x + dx * br, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + dy * br);
      ctx.stroke();
    };
    drawCorner(20, 20, 1, 1);
    drawCorner(1004, 20, -1, 1);
    drawCorner(20, 280, 1, -1);
    drawCorner(1004, 280, -1, -1);

    ctx.fillStyle = accentHex;
    ctx.fillRect(46, 48, 12, 12);
    ctx.font = '700 23px "JetBrains Mono", "DM Mono", monospace';
    ctx.fillStyle = accentHex;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const nodeLabel =
      indexText === 'HQ'
        ? 'DOSSIER // WHOAMI'
        : indexText === '99'
          ? 'SEC-99 // RESTRICTED'
          : `FLAGSHIP_${indexText} // ONLINE`;
    ctx.fillText(nodeLabel, 70, 54);

    if (signalText) {
      ctx.font = '700 21px "JetBrains Mono", "DM Mono", monospace';
      const sigUpper = signalText.toUpperCase();
      const tw = ctx.measureText(sigUpper).width;
      const pillW = tw + 28;
      const pillX = 980 - pillW;
      ctx.fillStyle = 'rgba(0, 255, 102, 0.14)';
      ctx.fillRect(pillX, 36, pillW, 36);
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 2;
      ctx.strokeRect(pillX, 36, pillW, 36);
      ctx.fillStyle = '#eef8f2';
      ctx.textAlign = 'center';
      ctx.fillText(sigUpper, pillX + pillW * 0.5, 55);
    } else {
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(180, 205, 195, 0.72)';
      ctx.fillText('[ PRESS E TO INSPECT ]', 980, 54);
    }

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(46, 84);
    ctx.lineTo(980, 84);
    ctx.stroke();

    ctx.font = '700 66px "Space Grotesk", sans-serif';
    ctx.fillStyle = '#f2faf5';
    ctx.textAlign = 'left';
    ctx.fillText(title, 46, 158);

    ctx.font = '500 26px "JetBrains Mono", "DM Mono", monospace';
    ctx.fillStyle = accentHex;
    ctx.fillText(`> ${subtitle.toUpperCase()}`, 46, 232);

    ctx.textAlign = 'right';
    ctx.font = '600 22px "JetBrains Mono", "DM Mono", monospace';
    ctx.fillStyle = 'rgba(210, 228, 220, 0.78)';
    ctx.fillText('[ E · INSPECT ]', 980, 232);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    return t;
  }

  createGateBannerTexture(title, subtitle, accentHex) {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 192;
    const ctx = c.getContext('2d');

    ctx.fillStyle = 'rgba(4, 8, 12, 0.96)';
    ctx.fillRect(8, 8, 1008, 176);

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, 1008, 176);

    ctx.fillStyle = accentHex;
    ctx.fillRect(8, 8, 14, 176);

    ctx.font = '700 52px "JetBrains Mono", "DM Mono", monospace';
    ctx.fillStyle = '#edf5f0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 518, 72);

    ctx.font = '500 24px "JetBrains Mono", "DM Mono", monospace';
    ctx.fillStyle = accentHex;
    ctx.fillText(`// ${subtitle}`, 518, 134);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    return t;
  }

  createLiveTerminalTexture(headerText, accentHex = '#00ff66', customLines = null) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 320;
    const ctx = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;

    const logLines = customLines || [
      'SEC-01    NEXUS AI / CHRONOWEAVE',
      'SEC-02    MERIDIAN / R.I.S.',
      'SEC-03    VAULTCLOUD',
      'SEC-04    CYBERDECK',
      'SEC-05    ROOT_CITADEL',
    ];

    const screen = { canvas: c, ctx, tex, headerText, accentHex, logLines, offset: 0, accum: 0 };
    this.redrawTerminalScreen(screen);
    if (logLines.length > 11) this.terminalScreens.push(screen);
    return tex;
  }

  redrawTerminalScreen(s) {
    const { ctx, canvas, headerText, accentHex, logLines, offset } = s;
    ctx.fillStyle = '#030709';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = 'rgba(0, 255, 102, 0.036)';
    for (let y = 0; y < canvas.height; y += 4) {
      ctx.fillRect(0, y, canvas.width, 1);
    }

    const headerBg =
      accentHex === '#f59e0b'
        ? 'rgba(245, 158, 11, 0.14)'
        : accentHex === '#a855f7'
          ? 'rgba(168, 85, 247, 0.16)'
          : 'rgba(0, 255, 102, 0.14)';
    ctx.fillStyle = headerBg;
    ctx.fillRect(0, 0, canvas.width, 34);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);

    ctx.font = '700 15px "JetBrains Mono", "DM Mono", monospace';
    ctx.fillStyle = accentHex;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`● ${headerText}`, 14, 18);

    ctx.font = '500 18px "JetBrains Mono", "DM Mono", monospace';
    for (let i = 0; i < Math.min(11, logLines.length); i++) {
      const line = logLines[(offset + i) % logLines.length];
      ctx.fillStyle = line.startsWith('root@')
        ? '#e8f7ee'
        : line.includes('[OK]') || line.includes('[CLEAN]') || line.includes('✓')
          ? accentHex
          : line.trim().startsWith('#')
            ? '#f59e0b'
            : '#7fa890';
      ctx.fillText(line, 18, 68 + i * 43);
    }

    s.tex.needsUpdate = true;
  }

  updateTerminals(delta, time = 0) {
    this._currentTime = time;
    this.wetUniforms.uTime.value = time;

    for (const s of this.terminalScreens) {
      s.accum += delta;
      if (s.accum >= 0.9) {
        s.accum = 0;
        s.offset = (s.offset + 1) % s.logLines.length;
        this.redrawTerminalScreen(s);
      }
    }
    for (const cm of this.conduitMaterials.values()) {
      cm.uniforms.uTime.value = time;
    }
    for (const hm of this.holoMaterials) {
      hm.uniforms.uTime.value = time;
    }
    for (const ws of this.windowShaders) {
      ws.uniforms.uTime.value = time;
    }
    for (const tm of this.treeCanopyMaterials) {
      tm.uniforms.uTime.value = time;
    }
  }

  initMaterials() {
    const concreteGround = this.createBrutalistConcreteTexture('#090e13', '#141e26', 6, 28);
    const concretePlaza = this.createBrutalistConcreteTexture('#0d151c', '#1a2834', 6, 8);
    const asphaltColorTex = this.surfaceTexture(asphaltColor, 4, 4, true);
    const asphaltNormalTex = this.surfaceTexture(asphaltNormal, 4, 4);

    const groundMat = new THREE.MeshPhysicalMaterial({
      color: '#25313c',
      map: concreteGround,
      roughness: 0.74,
      metalness: 0.28,
      clearcoat: this.preset.clearcoat ? 0.55 : 0.0,
      clearcoatRoughness: 0.42,
    });
    // The dry perimeter stays a low-cost matte surface beneath the roads.

    const plazaMat = new THREE.MeshPhysicalMaterial({
      color: '#273642',
      map: concretePlaza,
      normalMap: asphaltNormalTex,
      normalScale: new THREE.Vector2(0.78, 0.78),
      roughness: 0.62,
      metalness: 0.36,
      clearcoat: this.preset.clearcoat ? 0.82 : 0.0,
      clearcoatRoughness: 0.1,
    });
    this.attachWetPuddleShader(plazaMat, { puddleBias: 0.06, reflBoost: 1.15 });

    const asphaltMat = new THREE.MeshPhysicalMaterial({
      color: '#687987',
      map: asphaltColorTex,
      normalMap: asphaltNormalTex,
      normalScale: new THREE.Vector2(0.68, 0.68),
      roughness: 0.72,
      metalness: 0.32,
      clearcoat: this.preset.clearcoat ? 0.85 : 0.0,
      clearcoatRoughness: 0.1,
    });
    this.attachWetPuddleShader(asphaltMat, { puddleBias: 0.04, reflBoost: 1.05 });

    this.materials = {
      ground: groundMat,
      plaza: plazaMat,
      asphalt: asphaltMat,
      sidewalk: new THREE.MeshStandardMaterial({
        color: '#10181f',
        roughness: 0.68,
        metalness: 0.24,
      }),
      curb: new THREE.MeshStandardMaterial({
        color: '#222e37',
        roughness: 0.54,
        metalness: 0.36,
      }),
      lanePaint: new THREE.MeshStandardMaterial({
        color: '#c89b3c',
        emissive: '#382506',
        emissiveIntensity: 0.25,
        roughness: 0.48,
      }),
      // True HDR Emissive materials (emissiveIntensity >= 2.0 -> selective bloom past threshold 1.18!)
      neonGreen: new THREE.MeshStandardMaterial({
        color: '#00ff66',
        emissive: '#00ff66',
        emissiveIntensity: 2.6,
        roughness: 0.16,
        toneMapped: false,
      }),
      neonViolet: new THREE.MeshStandardMaterial({
        color: '#a855f7',
        emissive: '#a855f7',
        emissiveIntensity: 2.8,
        roughness: 0.14,
        toneMapped: false,
      }),
      neonAmber: new THREE.MeshStandardMaterial({
        color: '#ff9e2c',
        emissive: '#ff9e2c',
        emissiveIntensity: 2.4,
        roughness: 0.18,
        toneMapped: false,
      }),
      neonCyan: new THREE.MeshStandardMaterial({
        color: '#00f5d4',
        emissive: '#00f5d4',
        emissiveIntensity: 2.5,
        roughness: 0.16,
        toneMapped: false,
      }),
      darkSteel: new THREE.MeshPhysicalMaterial({
        color: '#0d1319',
        roughness: 0.26,
        metalness: 0.88,
        clearcoat: this.preset.clearcoat ? 0.55 : 0.0,
        clearcoatRoughness: 0.16,
      }),
      brushedTitanium: new THREE.MeshPhysicalMaterial({
        color: '#1e2832',
        roughness: 0.24,
        metalness: 0.92,
        clearcoat: this.preset.clearcoat ? 0.62 : 0.0,
        clearcoatRoughness: 0.14,
      }),
    };
  }

  setQuality(tier) {
    this.qualityTier = tier;
    this.preset = QUALITY_PRESETS[tier] || QUALITY_PRESETS.ultra;
    this.highQuality = tier !== 'eco';

    const cc = this.preset.clearcoat;
    if (this.materials.ground) this.materials.ground.clearcoat = cc ? 0.55 : 0.0;
    if (this.materials.plaza) this.materials.plaza.clearcoat = cc ? 0.82 : 0.0;
    if (this.materials.asphalt) this.materials.asphalt.clearcoat = cc ? 0.85 : 0.0;
    if (this.materials.darkSteel) this.materials.darkSteel.clearcoat = cc ? 0.55 : 0.0;
    if (this.materials.brushedTitanium) this.materials.brushedTitanium.clearcoat = cc ? 0.62 : 0.0;

    this.wetUniforms.uPuddleRefl.value =
      CITADEL_CONFIG.puddleReflectivity * (this.streetView ? 0.82 : 1.18);
    this.wetUniforms.uRippleStrength.value =
      tier === 'eco' ? CITADEL_CONFIG.rippleStrength * 0.4 : CITADEL_CONFIG.rippleStrength;
  }

  regradeModelMaterial(mat, meshName = '', url = '') {
    if (!mat) return mat;
    if (url.includes('city_tower') && /^(TowerA_Shaft|TowerB_Core|Mega_|GlassBay|Penthouse)/.test(meshName)) {
      return this.facade ??= this.createFacade();
    }
    if (url.includes('hq_monolith')) {
      if (/^(RibGlow|Core_InnerGlow|HQ_BeaconTip|Gyro_A_Glow)/.test(meshName)) {
        return this.hqLight ??= new THREE.MeshStandardMaterial({
          color: '#94ffe4', emissive: '#30ffd2', emissiveIntensity: 2.6, roughness: 0.18,
        });
      }
      if (meshName.startsWith('Core_Crystal')) {
        return this.hqCrystal ??= new THREE.MeshPhysicalMaterial({
          color: '#0f3141', metalness: 0.88, roughness: 0.14,
          clearcoat: 1.0, clearcoatRoughness: 0.08,
        });
      }
      if (/^(Rib_|HQ_Buttress|Gyro_A_Frame)/.test(meshName)) {
        return this.hqMetal ??= new THREE.MeshPhysicalMaterial({
          color: '#446171', metalness: 0.78, roughness: 0.22, clearcoat: 0.7,
          emissive: '#124c57', emissiveIntensity: 0.27,
        });
      }
    }
    if (url.includes('street_lamp') && meshName === 'LampLED') {
      return this.lampLight ??= new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffbb78').multiplyScalar(5) });
    }

    // 1. Replace skyscraper window bands with live animated procedural window shader!
    if (meshName && meshName.startsWith('WinBand') && url.includes('city_tower')) {
      const seed = (meshName.charCodeAt(meshName.length - 1) || 1) + url.length;
      return this.createAnimatedWindowMaterial(seed);
    }

    // 2. Prevent bright white diffuse architectural surfaces (e.g. info_pavilion pillars & drone hulls)
    //    from blooming or washing out into milky white!
    const matName = mat.name || '';
    if (matName === 'Mat_WhiteArch' || matName === 'Mat_Silver') {
      if (mat.color) mat.color.set('#2c3947');
      mat.metalness = Math.max(mat.metalness ?? 0.3, 0.72);
      mat.roughness = 0.32;
      mat.envMapIntensity = 0.9;
      return mat;
    }

    // 3. Calibrate IBL response so obsidian/titanium surfaces hold deep wet contrast
    mat.envMapIntensity = 0.92;

    // 4. Surgical Selective HDR Emissive Calibration:
    //    Keep AgX toneMapped = true so neon veins stay richly saturated (NEVER flat blinding white blowout!)
    //    and restrain large architectural glow ribs/veins so bloom stays razor-sharp.
    if (mat.emissive && mat.emissive.r + mat.emissive.g + mat.emissive.b > 0.05) {
      const hsl = {};
      mat.emissive.getHSL(hsl);
      const isLargeArchGlow =
        url.includes('arch_gate') ||
        url.includes('hq_monolith') ||
        url.includes('info_pavilion') ||
        /GateVein|GateBeamGlow|RibGlow|HQ_Ring|Plinth_Glow|Roof_/.test(meshName);

      if (hsl.h > 0.78 || hsl.h < 0.04) {
        // Pink/magenta accents -> crisp phosphor emerald
        mat.emissive.set('#00f574');
        if (mat.color) mat.color.set('#00e66c');
        mat.emissiveIntensity = isLargeArchGlow ? 1.35 : 1.72;
      } else if (hsl.h >= 0.48 && hsl.h <= 0.62) {
        // Cyan accents -> jewel-crisp cyan without white core wash
        mat.emissive.set('#00dfcc');
        if (mat.color) mat.color.set('#00d4c4');
        mat.emissiveIntensity = isLargeArchGlow ? 1.32 : 1.68;
      } else if (matName === 'Mat_WhiteLight') {
        // Streetlamp LEDs -> crisp warm sodium-white HDR glow
        mat.emissive.set('#ffcf8a');
        mat.emissiveIntensity = 1.85;
      } else if (matName === 'Mat_Sec_ffb84d' || matName === 'Mat_WarmLight') {
        mat.emissive.set('#f59e0b');
        if (mat.color) mat.color.set('#f59e0b');
        mat.emissiveIntensity = isLargeArchGlow ? 1.36 : 1.65;
      } else {
        mat.emissiveIntensity = isLargeArchGlow ? 1.35 : Math.min(Math.max(mat.emissiveIntensity || 1.4, 1.55), 1.85);
      }
      mat.toneMapped = true;
    }
    return mat;
  }

  async ensureCompressedDecoders() {
    if (this._decodersLoaded) return;
    this._decodersLoaded = true;
    try {
      const [{ DRACOLoader }, { MeshoptDecoder }] = await Promise.all([
        import('three/addons/loaders/DRACOLoader.js'),
        import('three/addons/libs/meshopt_decoder.module.js'),
      ]);
      this.gltfLoader.setMeshoptDecoder(MeshoptDecoder);
      const dracoLoader = new DRACOLoader();
      dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
      this.gltfLoader.setDRACOLoader(dracoLoader);
      this.dracoLoader = dracoLoader;
    } catch {
      // Optional decoders unavailable
    }
  }

  loadModel(url) {
    if (!this.modelCache.has(url)) {
      const loadAttempt = (retried = false) =>
        new Promise((resolve, reject) => {
          this.gltfLoader.load(
            url,
            (gltf) => {
              gltf.scene.traverse((node) => {
                if (node.isMesh) {
                  node.castShadow = true;
                  node.receiveShadow = this.preset.shadows;
                  if (Array.isArray(node.material)) {
                    node.material = node.material.map((m) => this.regradeModelMaterial(m, node.name, url));
                  } else {
                    node.material = this.regradeModelMaterial(node.material, node.name, url);
                  }
                }
              });
              resolve(gltf);
            },
            undefined,
            async (err) => {
              const msg = String(err?.message || err || '');
              if (!retried && (msg.includes('DRACO') || msg.includes('Meshopt'))) {
                await this.ensureCompressedDecoders();
                loadAttempt(true).then(resolve, reject);
                return;
              }
              reject(err);
            }
          );
        });
      this.modelCache.set(url, loadAttempt(false));
    }
    return this.modelCache.get(url);
  }

  async instantiateModel(url) {
    const gltf = await this.loadModel(url);
    const clone = gltf.scene.clone(true);
    const animNodes = [];
    clone.traverse((node) => {
      if (node.isMesh) {
        node.castShadow = true;
        node.receiveShadow = this.preset.shadows;
      }
      if (node.name && node.name.startsWith('Anim_')) {
        animNodes.push({
          node,
          baseY: node.position.y,
          baseRotX: node.rotation.x,
          baseRotY: node.rotation.y,
          baseRotZ: node.rotation.z,
          kind: node.name,
        });
      }
    });
    return { scene: clone, animNodes };
  }

  loadSoldier(callback) {
    this.gltfLoader.load(soldierAsset, callback);
  }

  loadSoldierAsync() {
    return new Promise((resolve, reject) => {
      this.gltfLoader.load(soldierAsset, resolve, undefined, reject);
    });
  }
}
