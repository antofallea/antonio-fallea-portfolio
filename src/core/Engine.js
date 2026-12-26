import * as THREE from 'three';
import gsap from 'gsap';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CITADEL_CONFIG, QUALITY_PRESETS } from '../config/citadelConfig.js';

const CinematicPostShader = {
  uniforms: {
    tDiffuse: { value: null },
    tDepth: { value: null },
    uHasDepth: { value: 0.0 },
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
    uVision: { value: 0 },
    uWaveOrigin: { value: new THREE.Vector3(0, 1.5, 13.8) },
    uWaveRadius: { value: 0 },
    uWaveActive: { value: 0 },
    uWaveWidth: { value: 4.5 },
    uGlitch: { value: 0 },
    uSpeedPulse: { value: 0 },
    uFocusBlur: { value: 0 },
    uFilmGrain: { value: CITADEL_CONFIG.filmGrain },
    uVignette: { value: CITADEL_CONFIG.vignetteStrength },
    uCA: { value: CITADEL_CONFIG.chromaticAberration },
    uInvProjection: { value: new THREE.Matrix4() },
    uCameraWorld: { value: new THREE.Matrix4() },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform sampler2D tDepth;
    uniform float uHasDepth;
    uniform float uTime;
    uniform vec2 uResolution;
    uniform float uVision;
    uniform vec3 uWaveOrigin;
    uniform float uWaveRadius;
    uniform float uWaveActive;
    uniform float uWaveWidth;
    uniform float uGlitch;
    uniform float uSpeedPulse;
    uniform float uFocusBlur;
    uniform float uFilmGrain;
    uniform float uVignette;
    uniform float uCA;
    uniform mat4 uInvProjection;
    uniform mat4 uCameraWorld;
    varying vec2 vUv;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float lumaOf(vec3 c) {
      return dot(c, vec3(0.2126, 0.7152, 0.0722));
    }

    vec3 reconstructWorldPos(vec2 uv, float depth) {
      vec4 ndc = vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
      vec4 viewPos = uInvProjection * ndc;
      viewPos /= max(viewPos.w, 1e-5);
      return (uCameraWorld * viewPos).xyz;
    }

    vec3 sampleSoftBlur(vec2 uv, vec2 texel, float blurAmt) {
      vec3 acc = texture2D(tDiffuse, uv).rgb * 0.36;
      vec2 o1 = texel * (2.6 * blurAmt);
      vec2 o2 = texel * (5.2 * blurAmt);
      acc += texture2D(tDiffuse, clamp(uv + vec2(o1.x, 0.0), 0.0, 1.0)).rgb * 0.11;
      acc += texture2D(tDiffuse, clamp(uv - vec2(o1.x, 0.0), 0.0, 1.0)).rgb * 0.11;
      acc += texture2D(tDiffuse, clamp(uv + vec2(0.0, o1.y), 0.0, 1.0)).rgb * 0.11;
      acc += texture2D(tDiffuse, clamp(uv - vec2(0.0, o1.y), 0.0, 1.0)).rgb * 0.11;
      acc += texture2D(tDiffuse, clamp(uv + vec2(o2.x, o2.y), 0.0, 1.0)).rgb * 0.05;
      acc += texture2D(tDiffuse, clamp(uv - vec2(o2.x, o2.y), 0.0, 1.0)).rgb * 0.05;
      acc += texture2D(tDiffuse, clamp(uv + vec2(o2.x, -o2.y), 0.0, 1.0)).rgb * 0.05;
      acc += texture2D(tDiffuse, clamp(uv - vec2(o2.x, -o2.y), 0.0, 1.0)).rgb * 0.05;
      return acc;
    }

    void main() {
      vec2 uv = vUv;
      vec2 center = uv - 0.5;
      float dist = length(center);
      vec2 texel = 1.0 / max(uResolution, vec2(1.0));

      // Controlled horizontal slice glitch during transitions / shell commands
      if (uGlitch > 0.002) {
        float band = floor(uv.y * 46.0);
        float rnd = hash(vec2(band, floor(uTime * 30.0)));
        if (rnd > 0.66) {
          uv.x += (rnd - 0.83) * 0.048 * uGlitch;
        }
      }

      // Edge-only subtle optical chromatic aberration (amplified during sprint/warp/glitch)
      float edgeMask = smoothstep(0.28, 0.78, dist);
      float caAmt = uCA * edgeMask + uSpeedPulse * 0.0055 * edgeMask + uGlitch * 0.0075;
      vec2 caOffset = center * caAmt;

      vec3 col;
      if (uFocusBlur > 0.01) {
        vec3 blurred = sampleSoftBlur(clamp(uv, 0.0, 1.0), texel, uFocusBlur);
        float r = texture2D(tDiffuse, clamp(uv + caOffset, 0.0, 1.0)).r;
        float b = texture2D(tDiffuse, clamp(uv - caOffset, 0.0, 1.0)).b;
        col = mix(vec3(r, blurred.g, b), blurred, clamp(uFocusBlur * 0.75, 0.0, 0.85));
      } else {
        float r = texture2D(tDiffuse, clamp(uv + caOffset, 0.0, 1.0)).r;
        float g = texture2D(tDiffuse, clamp(uv, 0.0, 1.0)).g;
        float b = texture2D(tDiffuse, clamp(uv - caOffset, 0.0, 1.0)).b;
        col = vec3(r, g, b);
      }

      // Subtle radial speed-streaks along viewport perimeter during Sprint or Warp flight
      if (uSpeedPulse > 0.01) {
        vec2 dir = normalize(center + vec2(1e-5));
        vec3 s1 = texture2D(tDiffuse, clamp(uv - dir * 0.012 * uSpeedPulse, 0.0, 1.0)).rgb;
        vec3 s2 = texture2D(tDiffuse, clamp(uv - dir * 0.025 * uSpeedPulse, 0.0, 1.0)).rgb;
        col = mix(col, (col + s1 * 0.7 + s2 * 0.45) / 2.15, edgeMask * uSpeedPulse * 0.65);

        // Peripheral aerodynamic speed-lines
        float angle = atan(center.y, center.x);
        float streakNoise = sin(angle * 48.0 + uTime * 22.0) * sin(angle * 23.0 - uTime * 15.0);
        float streakLine = smoothstep(0.72, 0.98, streakNoise) * smoothstep(0.36, 0.76, dist);
        col += vec3(0.35, 0.92, 0.85) * streakLine * uSpeedPulse * 0.14;
      }

      // Subtle horizontal anamorphic glint ONLY on very bright HDR specular peaks
      vec3 streakL = texture2D(tDiffuse, clamp(uv - vec2(texel.x * 6.0, 0.0), 0.0, 1.0)).rgb;
      vec3 streakR = texture2D(tDiffuse, clamp(uv + vec2(texel.x * 6.0, 0.0), 0.0, 1.0)).rgb;
      vec3 hiStreak = max(vec3(0.0), (streakL + streakR) * 0.5 - vec3(1.15));
      col += hiStreak * vec3(0.24, 0.68, 0.78) * 0.22;

      // Photorealistic cyber-noir S-curve color grading (crushes milky blacks, keeps crisp neon highlights)
      float luma = lumaOf(col);
      vec3 shadowTint = vec3(0.92, 1.00, 1.04);
      vec3 highTint = vec3(1.03, 1.00, 0.96);
      col *= mix(shadowTint, highTint, smoothstep(0.12, 0.72, luma));
      // Gentle S-curve contrast without lifting darks
      vec3 sCurve = col * col * (3.0 - 2.0 * clamp(col, 0.0, 1.0));
      col = mix(col, max(sCurve, col * 0.92), 0.22);
      col = max(col - 0.004, 0.0);

      // NETRUNNER CYBER-VISION with 3D Spherical Expanding Shockwave (world-space depth reconstruction)
      float visionMask = uVision;
      float waveRing = 0.0;
      vec3 worldPos = vec3(0.0);
      bool validWorld = false;

      if ((uVision > 0.002 || uWaveActive > 0.002) && uHasDepth > 0.5) {
        float depth = texture2D(tDepth, uv).r;
        if (depth < 0.9994) {
          worldPos = reconstructWorldPos(uv, depth);
          validWorld = true;
          float worldDist = distance(worldPos, uWaveOrigin);
          if (uWaveActive > 0.002) {
            float behind = 1.0 - smoothstep(uWaveRadius - uWaveWidth, uWaveRadius + 0.6, worldDist);
            visionMask = clamp(behind, 0.0, 1.0);
            float shell = exp(-pow((worldDist - uWaveRadius) / max(uWaveWidth * 0.42, 0.6), 2.0));
            waveRing = shell * uWaveActive;
          }
        } else if (uWaveActive > 0.002) {
          visionMask = smoothstep(55.0, 125.0, uWaveRadius);
        }
      }

      if (visionMask > 0.002 || waveRing > 0.005) {
        vec2 px = texel * 1.4;
        float tl = lumaOf(texture2D(tDiffuse, clamp(uv + vec2(-px.x,  px.y), 0.0, 1.0)).rgb);
        float tm = lumaOf(texture2D(tDiffuse, clamp(uv + vec2( 0.0,   px.y), 0.0, 1.0)).rgb);
        float tr = lumaOf(texture2D(tDiffuse, clamp(uv + vec2( px.x,  px.y), 0.0, 1.0)).rgb);
        float ml = lumaOf(texture2D(tDiffuse, clamp(uv + vec2(-px.x,  0.0),  0.0, 1.0)).rgb);
        float mr = lumaOf(texture2D(tDiffuse, clamp(uv + vec2( px.x,  0.0),  0.0, 1.0)).rgb);
        float bl = lumaOf(texture2D(tDiffuse, clamp(uv + vec2(-px.x, -px.y), 0.0, 1.0)).rgb);
        float bm = lumaOf(texture2D(tDiffuse, clamp(uv + vec2( 0.0,  -px.y), 0.0, 1.0)).rgb);
        float br = lumaOf(texture2D(tDiffuse, clamp(uv + vec2( px.x, -px.y), 0.0, 1.0)).rgb);

        float gx = -tl - 2.0 * ml - bl + tr + 2.0 * mr + br;
        float gy = -tl - 2.0 * tm - tr + bl + 2.0 * bm + br;
        float edge = clamp(sqrt(gx * gx + gy * gy) * 3.1, 0.0, 1.0);

        // World-space architectural data-flow grid lines projected onto geometry
        float dataGrid = 0.0;
        if (validWorld) {
          vec3 g = abs(fract(worldPos * 0.35 - 0.5) - 0.5) / 0.045;
          float lineXZ = 1.0 - min(min(g.x, g.z), 1.0);
          float pulseY = exp(-pow(fract(worldPos.y * 0.14 - uTime * 0.35) - 0.5, 2.0) * 60.0);
          dataGrid = lineXZ * 0.28 + pulseY * 0.22;
        }

        float sweepY = fract(uTime * 0.22);
        float sweepBand = exp(-pow((uv.y - sweepY) * 20.0, 2.0));
        vec3 baseCyber = vec3(0.015, 0.095, 0.11) * (0.35 + luma * 1.45) + col * 0.24;
        vec3 edgeColor = mix(vec3(0.0, 0.96, 0.83), vec3(0.0, 1.0, 0.55), sweepBand);
        vec3 visionCol = baseCyber + edgeColor * edge * (1.05 + sweepBand * 0.55);
        visionCol += vec3(0.0, 0.96, 0.83) * (dataGrid * 0.55 + sweepBand * 0.09);

        col = mix(col, visionCol, visionMask);

        // Glowing 3D spherical scan-wave frontier
        if (waveRing > 0.005) {
          vec3 waveTint = mix(vec3(0.0, 0.96, 0.83), vec3(0.66, 0.33, 0.97), 0.3);
          col += waveTint * waveRing * (1.25 + edge * 1.1);
        }
      }

      // Micro animated 35mm nocturnal film grain (~2%)
      float grain = (hash(uv * 1024.0 + fract(uTime * 2.3)) - 0.5) * (uFilmGrain + uGlitch * 0.04);
      col += grain;

      // Optical lens vignette
      float vig = smoothstep(0.95, 0.26, dist);
      col *= mix(1.0 - uVignette, 1.0, vig);

      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `,
};

export class Engine {
  constructor(canvas, qualityTier = 'ultra') {
    this.canvas = canvas;
    this.qualityTier = typeof qualityTier === 'boolean' ? (qualityTier ? 'ultra' : 'eco') : qualityTier;
    this.preset = QUALITY_PRESETS[this.qualityTier] || QUALITY_PRESETS.ultra;
    this.highQuality = this.qualityTier !== 'eco';

    this.clock = new THREE.Clock();
    this.netrunnerVision = false;
    this._visionWaveActive = false;
    this.fps = 60;
    this._frameCount = 0;
    this._fpsAccum = 0;
    this._rafId = null;
    this._paused = false;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#02060b');
    this.scene.fog = new THREE.FogExp2(CITADEL_CONFIG.fogColor, CITADEL_CONFIG.fogDensity);

    this.camera = new THREE.PerspectiveCamera(
      CITADEL_CONFIG.baseFov,
      window.innerWidth / window.innerHeight,
      0.18,
      300
    );

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });

    this.composer = null;
    this.bloomPass = null;
    this.filmPass = null;
    this.renderTarget = null;
    this.depthTarget = null;
    this.depthMaterial = new THREE.MeshBasicMaterial({ colorWrite: false });
    this.envRT = null;

    this.setupRenderer();
    this.setupEnvironmentMap();
    this.setupPostProcessing();

    this.onUpdate = [];
    this.onQualityChange = [];

    this._onResize = this.onResize.bind(this);
    this._onVisibility = this.onVisibilityChange.bind(this);
    window.addEventListener('resize', this._onResize);
    document.addEventListener('visibilitychange', this._onVisibility);

    // Live-tuning config subscription
    this._unsubConfig = CITADEL_CONFIG.onChange((key, value) => {
      this.applyConfigValue(key, value);
    });
  }

  applyConfigValue(key, value) {
    if (key === 'toneMappingExposure') {
      this.renderer.toneMappingExposure = value;
    } else if (key === 'envIntensity' && 'environmentIntensity' in this.scene) {
      this.scene.environmentIntensity = value;
    } else if (key === 'fogDensity' && this.scene.fog) {
      this.scene.fog.density = value;
    } else if (key === 'fogColor' && this.scene.fog) {
      this.scene.fog.color.set(value);
    } else if (key === 'bloomStrength' && this.bloomPass) {
      this.bloomPass.strength = value;
    } else if (key === 'bloomRadius' && this.bloomPass) {
      this.bloomPass.radius = value;
    } else if (key === 'bloomThreshold' && this.bloomPass) {
      this.bloomPass.threshold = value;
    } else if (key === 'filmGrain' && this.filmPass) {
      this.filmPass.uniforms.uFilmGrain.value = value;
    } else if (key === 'vignetteStrength' && this.filmPass) {
      this.filmPass.uniforms.uVignette.value = value;
    } else if (key === 'chromaticAberration' && this.filmPass) {
      this.filmPass.uniforms.uCA.value = value;
    }
  }

  setupRenderer() {
    const maxDpr = this.preset.maxDpr;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = this.preset.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping =
      typeof THREE.AgXToneMapping !== 'undefined'
        ? THREE.AgXToneMapping
        : THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.preset.exposure;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
  }

  setupEnvironmentMap() {
    // Procedural nocturnal cyber-noir PMREM IBL (replaces bright white RoomEnvironment!)
    // Deep storm-indigo sky, emerald/cyan/amber/violet city horizon bounces, obsidian ground.
    if (this.envRT) {
      this.envRT.dispose();
      this.envRT = null;
    }

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#040810');

    // Dome gradient with dark storm zenith and cool slate-teal atmospheric horizon
    const domeGeo = new THREE.SphereGeometry(28, 32, 18);
    const domeMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vDir;
        void main() {
          float y = vDir.y;
          vec3 ground = vec3(0.008, 0.014, 0.020);
          vec3 horizon = vec3(0.05, 0.09, 0.13);
          vec3 zenith = vec3(0.015, 0.030, 0.055);
          vec3 col = y < 0.0
            ? mix(horizon * 0.5, ground, clamp(-y * 3.0, 0.0, 1.0))
            : mix(horizon, zenith, pow(clamp(y, 0.0, 1.0), 0.65));

          // Directional skyline neon reflections baked into IBL for crisp wet speculars
          float eastGlow = pow(max(dot(vDir, normalize(vec3(0.85, 0.15, -0.35))), 0.0), 6.0);
          float northGlow = pow(max(dot(vDir, normalize(vec3(-0.35, 0.22, -0.90))), 0.0), 7.0);
          float westGlow = pow(max(dot(vDir, normalize(vec3(-0.85, 0.16, 0.35))), 0.0), 6.0);
          float southGlow = pow(max(dot(vDir, normalize(vec3(0.35, 0.18, 0.88))), 0.0), 7.0);
          float moonGlint = pow(max(dot(vDir, normalize(vec3(0.45, 0.68, 0.35))), 0.0), 28.0);

          col += vec3(0.0, 0.65, 0.34) * eastGlow * 0.65;    // Emerald NEXUS/ChronoWeave bounce
          col += vec3(0.48, 0.22, 0.85) * northGlow * 0.62;  // Violet MERIDIAN bounce
          col += vec3(0.85, 0.45, 0.10) * westGlow * 0.58;   // Sodium amber avenue bounce
          col += vec3(0.12, 0.56, 0.82) * southGlow * 0.52;  // Sky cyan VaultCloud bounce
          col += vec3(0.55, 0.72, 0.90) * moonGlint * 1.15;  // Moonlight specular glint
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    envScene.add(new THREE.Mesh(domeGeo, domeMat));

    // Crisp slim emissive accent strips to give metallic edges realistic specular catchlights
    const addStrip = (color, pos, scale, rotY = 0) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(scale[0], scale[1], scale[2]),
        new THREE.MeshBasicMaterial({ color })
      );
      m.position.set(pos[0], pos[1], pos[2]);
      m.rotation.y = rotY;
      envScene.add(m);
    };
    addStrip('#00ff88', [14, 3.5, -8], [0.4, 5.5, 4.5], 0.3);
    addStrip('#a855f7', [-6, 5.0, -15], [5.5, 4.2, 0.4], 0.0);
    addStrip('#ff9e38', [-15, 2.8, 6], [0.4, 3.8, 5.2], -0.2);
    addStrip('#38bdf8', [11, 3.2, 12], [4.2, 3.4, 0.4], -0.5);
    addStrip('#8dc4e8', [7, 13, 6], [4.0, 0.5, 4.0], 0.0);

    this.envRT = pmrem.fromScene(envScene, 0.035);
    this.scene.environment = this.envRT.texture;
    if ('environmentIntensity' in this.scene) {
      this.scene.environmentIntensity = this.preset.envIntensity;
    }

    envScene.traverse((obj) => {
      if (obj.isMesh) {
        obj.geometry?.dispose();
        obj.material?.dispose();
      }
    });
    pmrem.dispose();
  }

  disposePostProcessing() {
    if (this.bloomPass) {
      this.bloomPass.dispose?.();
      this.bloomPass = null;
    }
    if (this.composer) {
      this.composer.dispose?.();
      this.composer = null;
    }
    if (this.renderTarget) {
      this.renderTarget.dispose();
      this.renderTarget = null;
    }
    if (this.depthTarget) {
      this.depthTarget.depthTexture?.dispose();
      this.depthTarget.dispose();
      this.depthTarget = null;
    }
    this.filmPass = null;
  }

  setupPostProcessing() {
    this.disposePostProcessing();
    if (!this.preset.postProcessing) return;

    const dpr = this.renderer.getPixelRatio();
    const rtWidth = Math.max(1, Math.floor(window.innerWidth * dpr));
    const rtHeight = Math.max(1, Math.floor(window.innerHeight * dpr));

    // WebGL2 MSAA HalfFloat target preserves true HDR values (> 1.15) for selective bloom
    this.renderTarget = new THREE.WebGLRenderTarget(rtWidth, rtHeight, {
      type: THREE.HalfFloatType,
      samples: this.renderer.capabilities.isWebGL2 ? this.preset.msaaSamples : 0,
    });

    // Lightweight half-res non-MSAA depth target rendered ONLY during Netrunner Vision shockwave
    const dw = Math.max(1, Math.floor(window.innerWidth * 0.5));
    const dh = Math.max(1, Math.floor(window.innerHeight * 0.5));
    const depthTex = new THREE.DepthTexture(dw, dh);
    depthTex.type = THREE.UnsignedIntType;
    this.depthTarget = new THREE.WebGLRenderTarget(dw, dh, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: true,
      stencilBuffer: false,
      samples: 0,
    });
    this.depthTarget.depthTexture = depthTex;

    this.composer = new EffectComposer(this.renderer, this.renderTarget);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    // Selective HDR Bloom: high threshold >= 1.18 ensures only true HDR LEDs/cores/conduits glow
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      this.preset.bloomStrength,
      this.preset.bloomRadius,
      this.preset.bloomThreshold
    );
    this.composer.addPass(this.bloomPass);

    this.filmPass = new ShaderPass(CinematicPostShader);
    this.filmPass.uniforms.uResolution.value.set(rtWidth, rtHeight);
    this.filmPass.uniforms.tDepth.value = depthTex;
    this.filmPass.uniforms.uHasDepth.value = 1.0;
    this.filmPass.uniforms.uFilmGrain.value = CITADEL_CONFIG.filmGrain;
    this.filmPass.uniforms.uVignette.value = CITADEL_CONFIG.vignetteStrength;
    this.filmPass.uniforms.uCA.value = CITADEL_CONFIG.chromaticAberration;
    this.filmPass.uniforms.uVision.value = this.netrunnerVision ? 1.0 : 0.0;
    this.composer.addPass(this.filmPass);

    // OutputPass applies AgX tone mapping + sRGB conversion after bloom & grading
    this.composer.addPass(new OutputPass());
  }

  setQuality(tier) {
    if (!QUALITY_PRESETS[tier] || tier === this.qualityTier) return this.qualityTier;
    this.qualityTier = tier;
    this.preset = QUALITY_PRESETS[tier];
    this.highQuality = tier !== 'eco';

    CITADEL_CONFIG.toneMappingExposure = this.preset.exposure;
    CITADEL_CONFIG.envIntensity = this.preset.envIntensity;
    CITADEL_CONFIG.bloomStrength = this.preset.bloomStrength;
    CITADEL_CONFIG.bloomRadius = this.preset.bloomRadius;
    CITADEL_CONFIG.bloomThreshold = this.preset.bloomThreshold;

    const maxDpr = this.preset.maxDpr;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = this.preset.shadows;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.toneMappingExposure = this.preset.exposure;

    if ('environmentIntensity' in this.scene) {
      this.scene.environmentIntensity = this.preset.envIntensity;
    }

    this.setupPostProcessing();

    for (const cb of this.onQualityChange) {
      cb(tier, this.preset);
    }
    return this.qualityTier;
  }

  cycleQuality() {
    const order = ['ultra', 'high', 'eco'];
    const idx = order.indexOf(this.qualityTier);
    const next = order[(idx + 1) % order.length];
    return this.setQuality(next);
  }

  addQualityListener(cb) {
    this.onQualityChange.push(cb);
  }

  triggerGlitch(intensity = 0.75, duration = 0.34) {
    if (!this.filmPass || CITADEL_CONFIG.reducedMotion) return;
    gsap.killTweensOf(this.filmPass.uniforms.uGlitch);
    this.filmPass.uniforms.uGlitch.value = intensity;
    gsap.to(this.filmPass.uniforms.uGlitch, {
      value: 0,
      duration,
      ease: 'power3.out',
    });
  }

  setSpeedPulse(amount) {
    if (!this.filmPass) return;
    const target = CITADEL_CONFIG.reducedMotion ? 0 : THREE.MathUtils.clamp(amount, 0, 1.35);
    this.filmPass.uniforms.uSpeedPulse.value = THREE.MathUtils.lerp(
      this.filmPass.uniforms.uSpeedPulse.value,
      target,
      0.16
    );
  }

  setFocusBlur(amount, duration = 0.45) {
    if (!this.filmPass) return;
    const clamped = CITADEL_CONFIG.reducedMotion ? 0 : THREE.MathUtils.clamp(amount, 0, 1);
    gsap.killTweensOf(this.filmPass.uniforms.uFocusBlur);
    if (duration <= 0) {
      this.filmPass.uniforms.uFocusBlur.value = clamped;
    } else {
      gsap.to(this.filmPass.uniforms.uFocusBlur, {
        value: clamped,
        duration,
        ease: 'power2.out',
      });
    }
  }

  setNetrunnerVision(enabled, originWorldPos = null) {
    const next = Boolean(enabled);
    this.netrunnerVision = next;

    if (!this.filmPass) {
      return this.netrunnerVision;
    }

    const u = this.filmPass.uniforms;
    if (originWorldPos) {
      u.uWaveOrigin.value.copy(originWorldPos);
    }

    const dur = CITADEL_CONFIG.reducedMotion ? 0.28 : CITADEL_CONFIG.visionWaveDuration;
    this.triggerGlitch(0.68, 0.3);

    gsap.killTweensOf(u.uWaveRadius);
    gsap.killTweensOf(u.uWaveActive);
    gsap.killTweensOf(u.uVision);

    if (next) {
      // Expanding 3D spherical scan shockwave from player position outward across the entire citadel
      this._visionWaveActive = true;
      u.uWaveRadius.value = 0.5;
      u.uWaveActive.value = 1.0;
      u.uVision.value = 0.02;

      gsap.to(u.uWaveRadius, {
        value: 145,
        duration: dur,
        ease: 'power2.out',
        onComplete: () => {
          u.uVision.value = 1.0;
          u.uWaveActive.value = 0.0;
          this._visionWaveActive = false;
        },
      });
      gsap.to(u.uWaveActive, {
        value: 0.22,
        duration: dur,
        ease: 'power2.in',
      });
    } else {
      // Retracting spherical wave dissolving cleanly back into photorealistic AgX Noir
      this._visionWaveActive = true;
      u.uWaveRadius.value = 125;
      u.uWaveActive.value = 0.85;
      u.uVision.value = 1.0;

      gsap.to(u.uWaveRadius, {
        value: 0.0,
        duration: dur * 0.85,
        ease: 'power2.inOut',
        onComplete: () => {
          u.uVision.value = 0.0;
          u.uWaveActive.value = 0.0;
          this._visionWaveActive = false;
        },
      });
      gsap.to(u.uWaveActive, {
        value: 0.0,
        duration: dur * 0.85,
        ease: 'power2.in',
      });
    }

    if (this.bloomPass) {
      gsap.to(this.bloomPass, {
        strength: next ? this.preset.bloomStrength * 1.24 : this.preset.bloomStrength,
        duration: 0.5,
      });
    }

    return this.netrunnerVision;
  }

  toggleNetrunnerVision(originWorldPos = null) {
    return this.setNetrunnerVision(!this.netrunnerVision, originWorldPos);
  }

  onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.depthTarget) {
      const dw = Math.max(1, Math.floor(w * 0.5));
      const dh = Math.max(1, Math.floor(h * 0.5));
      this.depthTarget.setSize(dw, dh);
    }
    if (this.filmPass) {
      const dpr = this.renderer.getPixelRatio();
      this.filmPass.uniforms.uResolution.value.set(Math.floor(w * dpr), Math.floor(h * dpr));
    }
  }

  onVisibilityChange() {
    this._paused = document.hidden;
    if (!this._paused) {
      // Reset clock delta so paused tabs never cause teleportation jumps
      this.clock.getDelta();
    }
  }

  addUpdateCallback(callback) {
    this.onUpdate.push(callback);
  }

  dispose() {
    if (this._rafId) cancelAnimationFrame(this._rafId);
    window.removeEventListener('resize', this._onResize);
    document.removeEventListener('visibilitychange', this._onVisibility);
    this._unsubConfig?.();
    this.disposePostProcessing();
    this.envRT?.dispose();
    this.depthMaterial?.dispose();
    this.renderer.dispose();
  }

  start() {
    const loop = () => {
      this._rafId = requestAnimationFrame(loop);
      if (this._paused) return;

      const delta = Math.min(this.clock.getDelta(), 0.05);
      const time = this.clock.getElapsedTime();

      this._frameCount += 1;
      this._fpsAccum += delta;
      if (this._fpsAccum >= 0.5) {
        this.fps = Math.round(this._frameCount / this._fpsAccum);
        this._frameCount = 0;
        this._fpsAccum = 0;
      }

      for (const callback of this.onUpdate) {
        callback(delta, time);
      }

      if (this.composer && this.filmPass) {
        const u = this.filmPass.uniforms;
        u.uTime.value = time;

        // Render lightweight half-res depth pass ONLY when Netrunner Vision or its 3D wave is active
        const needsDepth = u.uVision.value > 0.002 || u.uWaveActive.value > 0.002 || this._visionWaveActive;
        if (needsDepth && this.depthTarget) {
          this.camera.updateMatrixWorld();
          u.uInvProjection.value.copy(this.camera.projectionMatrixInverse);
          u.uCameraWorld.value.copy(this.camera.matrixWorld);

          const prevOverride = this.scene.overrideMaterial;
          const prevTarget = this.renderer.getRenderTarget();
          this.scene.overrideMaterial = this.depthMaterial;
          this.renderer.setRenderTarget(this.depthTarget);
          this.renderer.clear(false, true, false);
          this.renderer.render(this.scene, this.camera);
          this.scene.overrideMaterial = prevOverride;
          this.renderer.setRenderTarget(prevTarget);
        }

        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }
    };
    loop();
  }
}
