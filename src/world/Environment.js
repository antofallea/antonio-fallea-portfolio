import * as THREE from 'three';

export class Environment {
  constructor(scene, highQuality = true) {
    this.scene = scene;
    this.highQuality = highQuality;
    this.skyUniforms = null;
    this.lightningLight = null;

    this.setupLighting();
    this.setupSky();
  }

  setupLighting() {
    // Moody overcast stormy-night hemisphere bounce (cold storm-slate zenith, obsidian wet tarmac bounce)
    const hemiLight = new THREE.HemisphereLight('#68889c', '#070b0d', 0.78);
    this.scene.add(hemiLight);

    // Cold moonlight directional key breaking through storm clouds with razor-sharp 2K soft shadows
    const keyLight = new THREE.DirectionalLight('#c4dff0', 1.42);
    keyLight.position.set(36, 56, 24);
    keyLight.castShadow = this.highQuality;
    if (this.highQuality) {
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.near = 6;
      keyLight.shadow.camera.far = 155;
      keyLight.shadow.camera.left = -48;
      keyLight.shadow.camera.right = 48;
      keyLight.shadow.camera.top = 48;
      keyLight.shadow.camera.bottom = -48;
      keyLight.shadow.bias = -0.0003;
      keyLight.shadow.normalBias = 0.022;
    }
    this.scene.add(keyLight);

    // Warm sodium-vapor urban rim bounce from distant avenues (contrasts cool rain shadows)
    const sodiumRim = new THREE.DirectionalLight('#ff9c38', 0.72);
    sodiumRim.position.set(-44, 24, -30);
    this.scene.add(sodiumRim);

    // Subtle phosphor-emerald data-center spill from below horizon
    const phosphorRim = new THREE.DirectionalLight('#00ee66', 0.28);
    phosphorRim.position.set(24, 14, 42);
    this.scene.add(phosphorRim);

    // Subtle distant sheet-lightning accent light (flashes gently every ~14s)
    if (this.highQuality) {
      this.lightningLight = new THREE.DirectionalLight('#b9dcff', 0);
      this.lightningLight.position.set(-55, 65, -45);
      this.scene.add(this.lightningLight);
    }

    // Focused realistic architectural area pools over Central Citadel & the 6 Pinned Flagships
    this.addGlow('#00ff66', 8.0, 34, new THREE.Vector3(0, 11.5, 0));
    this.addGlow('#00ff66', 7.2, 28, new THREE.Vector3(25, 9.2, -26));   // NEXUS AI
    this.addGlow('#10f5a8', 6.8, 26, new THREE.Vector3(35, 9.0, -13));   // ChronoWeave
    this.addGlow('#22d3aa', 6.8, 26, new THREE.Vector3(-26, 9.0, -22));  // RIS Research
    this.addGlow('#38bdf8', 7.2, 28, new THREE.Vector3(28, 9.2, 22));    // VaultCloud
    this.addGlow('#f59e0b', 7.2, 28, new THREE.Vector3(-26, 9.2, 22));   // CyberDeck OS
    this.addGlow('#00e676', 6.4, 22, new THREE.Vector3(14, 8.0, 14));    // ROOT_CITADEL
    this.addGlow('#f59e0b', 5.2, 18, new THREE.Vector3(-13.5, 7.5, -13.5)); // WHOAMI
    // Dim amber-slate glow tucked in the secluded NW Academic Archive Bunker
    this.addGlow('#94a3b8', 3.4, 15, new THREE.Vector3(-36, 4.8, -35));
  }

  addGlow(color, intensity, distance, position) {
    const light = new THREE.PointLight(color, intensity, distance, 1.8);
    light.position.copy(position);
    this.scene.add(light);
  }

  setupSky() {
    // Cinematic stormy-night volumetric cloud deck with sodium/emerald urban light bounce & rare distant lightning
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
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);

        vec3 zenith = vec3(0.010, 0.018, 0.024);
        vec3 mid = vec3(0.028, 0.048, 0.060);
        vec3 horizon = vec3(0.052, 0.072, 0.080);
        vec3 sky = mix(horizon, mid, smoothstep(0.0, 0.28, h));
        sky = mix(sky, zenith, smoothstep(0.22, 0.82, h));

        // Dual-layer churning storm clouds projected onto upper hemisphere
        vec2 uvA = dir.xz / (h + 0.16) * 1.35 + vec2(uTime * 0.016, -uTime * 0.010);
        vec2 uvB = dir.xz / (h + 0.22) * 2.45 + vec2(-uTime * 0.009, uTime * 0.013);
        float cA = fbm(uvA);
        float cB = fbm(uvB);
        float clouds = cA * 0.68 + cB * 0.32;
        float cloudMask = smoothstep(0.015, 0.22, h) * (1.0 - smoothstep(0.78, 1.0, h));

        // Warm sodium-orange urban haze on west + subtle data-center emerald on east
        vec3 cityBounce = mix(vec3(0.18, 0.10, 0.04), vec3(0.02, 0.15, 0.09), 0.5 + 0.5 * dir.x);
        float horizonPollution = exp(-pow(h * 4.8, 2.0));
        sky += cityBounce * (smoothstep(0.32, 0.85, clouds) * 0.38 * cloudMask + horizonPollution * 0.48);

        // Cold moonlight halo breaking through storm cloud rifts
        vec3 moonDir = normalize(vec3(0.50, 0.60, 0.36));
        float moonDot = max(dot(dir, moonDir), 0.0);
        float moonHalo = pow(moonDot, 16.0) * (1.0 - clouds * 0.62);
        float moonCore = pow(moonDot, 220.0) * (1.0 - smoothstep(0.45, 0.72, clouds));
        sky += vec3(0.28, 0.40, 0.50) * moonHalo * 0.65 + vec3(0.75, 0.88, 0.98) * moonCore * 0.85;

        // Subtle distant sheet lightning illuminating NW storm clouds
        vec3 stormDir = normalize(vec3(-0.65, 0.35, -0.55));
        float stormGlow = pow(max(dot(dir, stormDir), 0.0), 4.0) * smoothstep(0.42, 0.82, clouds);
        sky += vec3(0.36, 0.54, 0.72) * stormGlow * uFlash * 0.75;

        gl_FragColor = vec4(sky, 1.0);
      }
    `;

    this.skyUniforms = {
      uTime: { value: 0 },
      uFlash: { value: 0 },
    };

    const skyGeo = new THREE.SphereGeometry(240, 40, 24);
    const skyMat = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
    });
    this.scene.add(new THREE.Mesh(skyGeo, skyMat));
  }

  update(delta, time = 0) {
    if (this.skyUniforms) {
      this.skyUniforms.uTime.value = time;

      // Tasteful rare sheet-lightning double flicker every 15.5 seconds
      const cycle = time % 15.5;
      let flash = 0;
      if (cycle > 13.8 && cycle < 14.35) {
        const local = cycle - 13.8;
        flash =
          Math.exp(-Math.pow((local - 0.08) * 18, 2)) * 0.85 +
          Math.exp(-Math.pow((local - 0.28) * 14, 2)) * 0.55;
      }
      this.skyUniforms.uFlash.value = flash;
      if (this.lightningLight) {
        this.lightningLight.intensity = flash * 0.9;
      }
    }
  }
}
