import * as THREE from 'three';
import { CITADEL_CONFIG, QUALITY_PRESETS } from '../config/citadelConfig.js';

export class Environment {
  constructor(scene, qualityTier = 'ultra') {
    this.scene = scene;
    this.qualityTier = typeof qualityTier === 'boolean' ? (qualityTier ? 'ultra' : 'eco') : qualityTier;
    this.preset = QUALITY_PRESETS[this.qualityTier] || QUALITY_PRESETS.ultra;
    this.highQuality = this.qualityTier !== 'eco';

    this.skyUniforms = null;
    this.heightFogUniforms = null;
    this.heightFogGroup = new THREE.Group();
    this.searchlightGroup = new THREE.Group();
    this.searchlights = [];
    this.keyLight = null;
    this.hemiLight = null;
    this.lightningLight = null;
    this.nodeLights = new Map();

    this.streetView = document.body.dataset.shot === 'b';
    this.setupLighting();
    this.setupSky();
    this.setupVolumetricHeightFog();
    this.setupAtmosphericSearchlights();

    this._unsubConfig = CITADEL_CONFIG.onChange((key, value) => {
      if (key === 'heightFogOpacity' && this.heightFogUniforms) {
        this.heightFogUniforms.uOpacity.value = value;
      }
      if (key === 'rimLightIntensity' && this.rimLight) {
        this.rimLight.intensity = value;
      }
    });
  }

  setupLighting() {
    // Low transparent storm-night hemisphere bounce — keeps obsidian blacks deep while separating form
    this.hemiLight = new THREE.HemisphereLight('#9ccce2', '#1d3039', 0.48);
    this.scene.add(this.hemiLight);

    // Three-Point Studio Key Light: crisp cold moonlight with 2K PCFSoftShadowMap
    this.keyLight = new THREE.DirectionalLight('#b4def5', 1.8);
    this.keyLight.position.set(52, 48, 16);
    this.keyLight.castShadow = this.preset.shadows;
    this.keyLight.shadow.mapSize.set(this.preset.shadowMapSize, this.preset.shadowMapSize);
    this.keyLight.shadow.camera.near = 8;
    this.keyLight.shadow.camera.far = 165;
    this.keyLight.shadow.camera.left = -54;
    this.keyLight.shadow.camera.right = 54;
    this.keyLight.shadow.camera.top = 54;
    this.keyLight.shadow.camera.bottom = -54;
    this.keyLight.shadow.bias = -0.00035;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);

    // Studio Silhouette Rim Light: crisp cool-cyan backlight behind monuments & operative so edges pop cleanly
    this.rimLight = new THREE.DirectionalLight('#60c8f8', CITADEL_CONFIG.rimLightIntensity);
    this.rimLight.position.set(-21, 33, -48);
    this.scene.add(this.rimLight);

    // Restrained warm sodium avenue cross-rim for warm/cool sculptural contrast
    const sodiumRim = new THREE.DirectionalLight('#ffae60', this.streetView ? 1.4 : 0.84);
    sodiumRim.position.set(-48, 22, 18);
    this.scene.add(sodiumRim);

    // A cold pool above the sculpture and one movable light for the selected project.
    // Avoid compiling a new PBR program each time a distant pavilion streams in.
    this.selectionLight = new THREE.PointLight('#87ecff', 0, 20, 1.85);
    this.scene.add(this.selectionLight);
    // Focused architectural spotlight pools on Central Citadel & all 7 Flagships
    this.addGlow('hq', '#7bffe1', this.streetView ? 42 : 53, 30, new THREE.Vector3(0, 7.0, 3.8));
    this.addGlow('meridian', '#a855f7', 10.5, 29, new THREE.Vector3(-14, 9.6, -26));
    this.addGlow('nexus', '#00ff66', 9.2, 27, new THREE.Vector3(25, 9.2, -26));
    this.addGlow('chronoweave', '#10f5a8', 8.6, 25, new THREE.Vector3(35, 9.0, -13));
    this.addGlow('ris', '#22d3aa', 8.6, 25, new THREE.Vector3(-28, 9.0, -21));
    this.addGlow('vaultcloud', '#38bdf8', 9.2, 27, new THREE.Vector3(28, 9.2, 22));
    this.addGlow('cyberdeck', '#f59e0b', 9.2, 27, new THREE.Vector3(-26, 9.2, 22));
    this.addGlow('portfolio3d', '#00e676', 7.8, 22, new THREE.Vector3(14, 8.2, 14));
    this.addGlow('info', '#f59e0b', 5.4, 18, new THREE.Vector3(-13.5, 7.6, -13.5));
    this.addGlow('archive_vault', '#7c90a8', 3.4, 15, new THREE.Vector3(-36, 4.8, -35));
  }

  addGlow(id, color, intensity, distance, position) {
    if (id === 'hq') {
      const light = new THREE.PointLight(color, intensity, distance, 1.85);
      light.position.copy(position);
      this.scene.add(light);
    }
    this.nodeLights.set(id, { color, intensity, distance, position });
  }

  pulseNodeLight(id, multiplier = 2.4, duration = 1.4) {
    const entry = this.nodeLights.get(id);
    if (!entry || CITADEL_CONFIG.reducedMotion) return;
    this.selectionLight.color.set(entry.color);
    this.selectionLight.position.copy(entry.position);
    this.selectionLight.distance = entry.distance;
    this.pulse = { start: performance.now(), duration: duration * 1000, intensity: entry.intensity * multiplier * 2 };
  }

  setupVolumetricHeightFog() {
    // Low-lying volumetric ground height-fog planes drifting around the central plaza & monuments
    this.heightFogUniforms = {
      uTime: { value: 0 },
      uOpacity: { value: CITADEL_CONFIG.heightFogOpacity },
      uColorA: { value: new THREE.Color('#163444') },
      uColorB: { value: new THREE.Color('#438697') },
      uAccent: { value: new THREE.Color('#74def5') },
    };

    const fogMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: this.heightFogUniforms,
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
        uniform float uOpacity;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform vec3 uAccent;
        varying vec2 vUv;
        varying vec3 vWorldPos;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }
        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          mat2 m = mat2(0.8, -0.6, 0.6, 0.8);
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p = m * p * 2.02;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec2 centered = vUv * 2.0 - 1.0;
          float r = length(centered);
          float radial = 1.0 - smoothstep(0.28, 1.0, r);
          if (radial < 0.01) discard;

          vec2 p = vWorldPos.xz * 0.042;
          float w1 = fbm(p + vec2(uTime * 0.025, -uTime * 0.016));
          float w2 = fbm(p * 1.85 + vec2(-uTime * 0.018, uTime * 0.021));
          float density = smoothstep(0.28, 0.85, w1 * 0.65 + w2 * 0.35);

          // Colored city glow caught inside the low ground mist near monument clusters
          float meridianGlow = exp(-distance(vWorldPos.xz, vec2(-14.0, -26.0)) * 0.09);
          float hqGlow = exp(-length(vWorldPos.xz) * 0.075);
          float nexusGlow = exp(-distance(vWorldPos.xz, vec2(25.0, -26.0)) * 0.09);
          float vaultGlow = exp(-distance(vWorldPos.xz, vec2(28.0, 22.0)) * 0.09);
          float cyberGlow = exp(-distance(vWorldPos.xz, vec2(-26.0, 22.0)) * 0.09);

          vec3 col = mix(uColorA, uColorB, w2);
          col += uAccent * hqGlow * 0.14;
          col += vec3(0.45, 0.18, 0.72) * meridianGlow * 0.22;
          col += vec3(0.0, 0.68, 0.32) * nexusGlow * 0.18;
          col += vec3(0.14, 0.52, 0.78) * vaultGlow * 0.18;
          col += vec3(0.75, 0.42, 0.06) * cyberGlow * 0.18;

          float alpha = radial * density * uOpacity * (0.48 - vWorldPos.y * 0.11);
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.36));
        }
      `,
    });

    const planeGeo = new THREE.PlaneGeometry(132, 132);
    const heights = [0.34];
    heights.forEach((h, idx) => {
      const layer = new THREE.Mesh(planeGeo, fogMat);
      layer.rotation.x = -Math.PI / 2;
      layer.rotation.z = idx * 1.1;
      layer.position.y = h;
      this.heightFogGroup.add(layer);
    });

    this.heightFogGroup.visible = this.highQuality;
    this.scene.add(this.heightFogGroup);
  }

  setupAtmosphericSearchlights() {
    // Blade Runner 2049 volumetric sweeping searchlights + Central Monolith god-ray column
    const beamMatFactory = (colorHex, strength = 0.078) =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColor: { value: new THREE.Color(colorHex) },
          uStrength: { value: strength },
        },
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            vUv = uv;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vNormal = normalize(normalMatrix * normal);
            vViewDir = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uStrength;
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            float fresnel = pow(abs(dot(vNormal, vViewDir)), 1.75);
            float verticalFade = smoothstep(0.0, 0.14, vUv.y) * pow(1.0 - vUv.y, 1.65);
            float alpha = fresnel * verticalFade * uStrength;
            gl_FragColor = vec4(uColor, alpha);
          }
        `,
      });

    const beamGeo = new THREE.CylinderGeometry(6.2, 0.42, 76, 24, 1, true);
    beamGeo.translate(0, 38, 0);

    const specs = [
      { x: -58, z: -58, color: '#69ceff', baseRotX: 0.24, baseRotZ: -0.22, speed: 0.21, phase: 0.0 },
      { x: 58, z: -58, color: '#87e7ff', baseRotX: 0.22, baseRotZ: 0.24, speed: 0.18, phase: 1.9 },
      { x: 58, z: 58, color: '#38bdf8', baseRotX: -0.24, baseRotZ: 0.20, speed: 0.23, phase: 3.4 },
      { x: -58, z: 58, color: '#f59e0b', baseRotX: -0.22, baseRotZ: -0.24, speed: 0.19, phase: 5.1 },
    ];

    for (const s of specs) {
      const pivot = new THREE.Group();
      pivot.position.set(s.x, 8, s.z);
      const beam = new THREE.Mesh(beamGeo, beamMatFactory(s.color, 0.18));
      pivot.add(beam);
      this.searchlightGroup.add(pivot);
      this.searchlights.push({ pivot, ...s });
    }

    // Subtle volumetric god-ray shroud around Central Citadel Monolith (hq_monolith.glb)
    const hqShaftGeo = new THREE.CylinderGeometry(8.5, 4.2, 26, 28, 1, true);
    hqShaftGeo.translate(0, 13, 0);
    const hqShaft = new THREE.Mesh(hqShaftGeo, beamMatFactory('#58cfef', this.streetView ? 0.021 : 0.028));
    hqShaft.position.set(0, 0.2, 0);
    this.searchlightGroup.add(hqShaft);

    this.searchlightGroup.visible = this.preset.volumetricCones;
    this.scene.add(this.searchlightGroup);
  }

  setupSky() {
    // Deep nocturnal storm sky dome with rich dark navy zenith and restrained cyber horizon spill
    const vertexShader = `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `;
    const fragmentShader = `
      uniform float uTime;
      uniform float uFlash;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float amp = 0.5;
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 5; i++) {
          v += amp * noise(p);
          p = rot * p * 2.04;
          amp *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldPos - cameraPosition);
        float h = clamp(dir.y, 0.0, 1.0);

        vec3 zenith = vec3(0.0010, 0.0024, 0.0060);
        vec3 mid = vec3(0.007, 0.030, 0.053);
        vec3 horizon = vec3(0.028, 0.089, 0.126);
        vec3 sky = mix(horizon, mid, smoothstep(0.0, 0.28, h));
        sky = mix(sky, zenith, smoothstep(0.20, 0.82, h));

        vec2 uvA = dir.xz / (h + 0.16) * 1.38 + vec2(uTime * 0.014, -uTime * 0.009);
        vec2 uvB = dir.xz / (h + 0.22) * 2.50 + vec2(-uTime * 0.008, uTime * 0.012);
        float cA = fbm(uvA);
        float cB = fbm(uvB);
        float clouds = cA * 0.68 + cB * 0.32;
        float cloudMask = smoothstep(0.015, 0.22, h) * (1.0 - smoothstep(0.76, 1.0, h));

        // Restrained Blade Runner midnight horizon city bounce: deep sodium west, subtle emerald east, violet north
        vec3 cityBounce = mix(vec3(0.11, 0.048, 0.018), vec3(0.006, 0.085, 0.062), 0.5 + 0.5 * dir.x);
        cityBounce += vec3(0.012, 0.034, 0.065) * max(0.0, -dir.z) * 0.55;
        float horizonPollution = exp(-pow(h * 5.8, 2.0));
        sky += cityBounce * (smoothstep(0.36, 0.86, clouds) * 0.20 * cloudMask + horizonPollution * 0.22);

        // Cold moonlight piercing storm cloud breaks
        vec3 moonDir = normalize(vec3(-0.19, 0.51, -0.94));
        float moonDot = max(dot(dir, moonDir), 0.0);
        float moonHalo = pow(moonDot, 18.0) * (1.0 - clouds * 0.65);
        float moonCore = pow(moonDot, 240.0) * (1.0 - smoothstep(0.45, 0.72, clouds));
        sky += vec3(0.22, 0.36, 0.48) * moonHalo * 0.56 + vec3(0.76, 0.90, 1.0) * moonCore * 0.82;

        // Subtle distant sheet lightning
        vec3 stormDir = normalize(vec3(-0.65, 0.35, -0.55));
        float stormGlow = pow(max(dot(dir, stormDir), 0.0), 4.0) * smoothstep(0.42, 0.82, clouds);
        sky += vec3(0.40, 0.58, 0.84) * stormGlow * uFlash * 0.82;

        gl_FragColor = vec4(sky, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `;

    this.skyUniforms = {
      uTime: { value: 0 },
      uFlash: { value: 0 },
    };

    const skyGeo = new THREE.SphereGeometry(250, 40, 24);
    const skyMat = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
    });
    this.scene.add(new THREE.Mesh(skyGeo, skyMat));
  }

  setQuality(tier) {
    this.qualityTier = tier;
    this.preset = QUALITY_PRESETS[tier] || QUALITY_PRESETS.ultra;
    this.highQuality = tier !== 'eco';

    if (this.keyLight) {
      this.keyLight.castShadow = this.preset.shadows;
      const shadow = this.keyLight.shadow;
      if (shadow.map && (!this.preset.shadows || shadow.mapSize.width !== this.preset.shadowMapSize)) {
        shadow.map.dispose();
        shadow.map = null;
      }
      shadow.mapSize.set(this.preset.shadowMapSize, this.preset.shadowMapSize);
    }
    if (this.hemiLight) {
      this.hemiLight.intensity = 0.48;
    }
    this.heightFogGroup.visible = this.highQuality;
    this.searchlightGroup.visible = this.preset.volumetricCones;
  }

  update(delta, time = 0) {
    if (CITADEL_CONFIG.reducedMotion) time = 0;
    if (this.skyUniforms) {
      this.skyUniforms.uTime.value = time;

      this.skyUniforms.uFlash.value = 0;
    }

    if (this.heightFogUniforms && this.heightFogGroup.visible) {
      this.heightFogUniforms.uTime.value = time;
    }

    if (this.searchlightGroup.visible && !CITADEL_CONFIG.reducedMotion) {
      for (const s of this.searchlights) {
        s.pivot.rotation.x = s.baseRotX + Math.sin(time * s.speed + s.phase) * 0.18;
        s.pivot.rotation.z = s.baseRotZ + Math.cos(time * s.speed * 0.85 + s.phase) * 0.18;
      }
    }

    if (this.pulse) {
      const p = (performance.now() - this.pulse.start) / this.pulse.duration;
      this.selectionLight.intensity = p >= 1 ? 0 : this.pulse.intensity * Math.sin(p * Math.PI);
      if (p >= 1) this.pulse = null;
    }
  }
}
