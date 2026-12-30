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
      vec3 acc = texture2D(tDiffuse, uv).rgb * 0.40;
      vec2 o1 = texel * (2.2 * blurAmt);
      vec2 o2 = texel * (4.4 * blurAmt);
      acc += texture2D(tDiffuse, clamp(uv + vec2(o1.x, 0.0), 0.0, 1.0)).rgb * 0.10;
      acc += texture2D(tDiffuse, clamp(uv - vec2(o1.x, 0.0), 0.0, 1.0)).rgb * 0.10;
      acc += texture2D(tDiffuse, clamp(uv + vec2(0.0, o1.y), 0.0, 1.0)).rgb * 0.10;
      acc += texture2D(tDiffuse, clamp(uv - vec2(0.0, o1.y), 0.0, 1.0)).rgb * 0.10;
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

      // Controlled horizontal slice glitch ONLY on warps/portals/shell events
      if (uGlitch > 0.002) {
        float band = floor(uv.y * 46.0);
        float rnd = hash(vec2(band, floor(uTime * 30.0)));
        if (rnd > 0.68) {
          uv.x += (rnd - 0.84) * 0.042 * uGlitch;
        }
      }

      // Ultra-clear optics: zero CA at rest; dynamic edge CA ONLY during Sprint / Warp / Portal / Glitch
      float edgeMask = smoothstep(0.30, 0.78, dist);
      float caAmt = uCA * edgeMask + uSpeedPulse * 0.0052 * edgeMask + uGlitch * 0.0065;

      vec3 col;
      if (uFocusBlur > 0.01) {
        vec3 blurred = sampleSoftBlur(clamp(uv, 0.0, 1.0), texel, uFocusBlur);
        col = mix(texture2D(tDiffuse, clamp(uv, 0.0, 1.0)).rgb, blurred, clamp(uFocusBlur * 0.72, 0.0, 0.82));
      } else if (caAmt > 0.0001) {
        vec2 caOffset = center * caAmt;
        float r = texture2D(tDiffuse, clamp(uv + caOffset, 0.0, 1.0)).r;
        float g = texture2D(tDiffuse, clamp(uv, 0.0, 1.0)).g;
        float b = texture2D(tDiffuse, clamp(uv - caOffset, 0.0, 1.0)).b;
        col = vec3(r, g, b);
      } else {
        col = texture2D(tDiffuse, clamp(uv, 0.0, 1.0)).rgb;
      }

      // Subtle aerodynamic radial speed streaks during Sprint, Warp or Portal dive
      if (uSpeedPulse > 0.01) {
        vec2 dir = normalize(center + vec2(1e-5));
        vec3 s1 = texture2D(tDiffuse, clamp(uv - dir * 0.010 * uSpeedPulse, 0.0, 1.0)).rgb;
        vec3 s2 = texture2D(tDiffuse, clamp(uv - dir * 0.022 * uSpeedPulse, 0.0, 1.0)).rgb;
        col = mix(col, (col + s1 * 0.65 + s2 * 0.40) / 2.05, edgeMask * uSpeedPulse * 0.58);

        float angle = atan(center.y, center.x);
        float streakNoise = sin(angle * 48.0 + uTime * 22.0) * sin(angle * 23.0 - uTime * 15.0);
        float streakLine = smoothstep(0.75, 0.98, streakNoise) * smoothstep(0.38, 0.78, dist);
        col += vec3(0.30, 0.90, 0.85) * streakLine * uSpeedPulse * 0.12;
      }

      // Subtle clean micro-contrast & optical clarity (no muddy desaturation or green haze!)
      float luma = lumaOf(col);
      vec3 shadowTint = vec3(0.96, 1.00, 1.03);
      vec3 highTint = vec3(1.02, 1.00, 0.98);
      col *= mix(shadowTint, highTint, smoothstep(0.14, 0.76, luma));
      vec3 sCurve = col * col * (3.0 - 2.0 * clamp(col, 0.0, 1.0));
      col = mix(col, max(sCurve, col * 0.94), 0.14);

      // NETRUNNER CYBER-VISION with 3D Spherical Expanding Shockwave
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
        vec2 px = texel * 1.35;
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

        float dataGrid = 0.0;
        if (validWorld) {
          vec3 g = abs(fract(worldPos * 0.35 - 0.5) - 0.5) / 0.045;
          float lineXZ = 1.0 - min(min(g.x, g.z), 1.0);
          float pulseY = exp(-pow(fract(worldPos.y * 0.14 - uTime * 0.35) - 0.5, 2.0) * 60.0);
          dataGrid = lineXZ * 0.28 + pulseY * 0.22;
        }

        float sweepY = fract(uTime * 0.22);
        float sweepBand = exp(-pow((uv.y - sweepY) * 20.0, 2.0));
        vec3 baseCyber = vec3(0.015, 0.095, 0.11) * (0.35 + luma * 1.45) + col * 0.26;
        vec3 edgeColor = mix(vec3(0.0, 0.96, 0.83), vec3(0.0, 1.0, 0.55), sweepBand);
        vec3 visionCol = baseCyber + edgeColor * edge * (1.05 + sweepBand * 0.52);
        visionCol += vec3(0.0, 0.96, 0.83) * (dataGrid * 0.52 + sweepBand * 0.08);
        // Subtle scanlines ONLY inside Netrunner Vision
        float vScan = 0.975 + 0.025 * sin(uv.y * uResolution.y * 1.5);
        visionCol *= vScan;

        col = mix(col, visionCol, visionMask);

        if (waveRing > 0.005) {
          vec3 waveTint = mix(vec3(0.0, 0.96, 0.83), vec3(0.66, 0.33, 0.97), 0.3);
          col += waveTint * waveRing * (1.25 + edge * 1.1);
        }
      }

      // Ultra-clean micro grain (imperceptible unless glitching)
      if (uFilmGrain > 0.0005 || uGlitch > 0.002) {
        float grain = (hash(uv * 1024.0 + fract(uTime * 2.3)) - 0.5) * (uFilmGrain + uGlitch * 0.035);
        col += grain;
      }

      // Soft optical lens vignette (never darkens edges harshly)
      float vig = 1.0 - smoothstep(0.34, 1.02, dist);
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

    this.clock = new THREE.Timer();
    this.netrunnerVision = false;
    this._visionWaveActive = false;
    this.fps = 0;
    this._frameCount = 0;
    this._fpsAccum = 0;
    this._rafId = null;
    this._paused = false;

    // Citadel primary scene & camera
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#04080f');
    this.scene.fog = new THREE.FogExp2(CITADEL_CONFIG.fogColor, CITADEL_CONFIG.fogDensity);

    this.camera = new THREE.PerspectiveCamera(
      CITADEL_CONFIG.baseFov,
      window.innerWidth / window.innerHeight,
      0.18,
      300
    );

    // Active render targets (swapped seamlessly by RealmManager without creating a 2nd WebGLRenderer!)
    this.scene.userData.viewer = this.camera.position;
    this.activeScene = this.scene;
    this.activeCamera = this.camera;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });

    this.composer = null;
    this.renderPass = null;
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

    this._unsubConfig = CITADEL_CONFIG.onChange((key, value) => {
      this.applyConfigValue(key, value);
    });
  }

  // Swap the active rendered scene/camera cleanly (used by RealmManager to run all 7 Realms in ONE WebGL2 context!)
  setActiveScene(scene, camera) {
    this.activeScene = scene || this.scene;
    this.activeCamera = camera || this.camera;
    if (this.filmPass) {
      const fx = this.filmPass.uniforms;
      gsap.killTweensOf(fx.uVision);
      fx.uVision.value = this.activeScene === this.scene && this.netrunnerVision ? 1 : 0;
      fx.uWaveActive.value = 0;
    }

    // Ensure realm scenes also receive our studio PMREM environment map for crisp metallic reflections
    if (this.envRT && !this.activeScene.environment) {
      this.activeScene.environment = this.envRT.texture;
    }
    if ('environmentIntensity' in this.activeScene) {
      this.activeScene.environmentIntensity = this.preset.envIntensity;
    }

    if (this.renderPass) {
      this.renderPass.scene = this.activeScene;
      this.renderPass.camera = this.activeCamera;
    }

    // Keep aspect synced immediately
    if (this.activeCamera.isPerspectiveCamera) {
      this.activeCamera.aspect = window.innerWidth / window.innerHeight;
      this.activeCamera.updateProjectionMatrix();
    }
  }

  applyConfigValue(key, value) {
    if (key === 'toneMappingExposure' || key === 'exposure') {
      this.renderer.toneMappingExposure = value;
    } else if (key === 'envIntensity' && 'environmentIntensity' in this.activeScene) {
      this.scene.environmentIntensity = value;
      this.activeScene.environmentIntensity = value;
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
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    // Accumulate reflection, optional depth pass, scene and compositor in a single frame.
    this.renderer.info.autoReset = false;
    this.renderer.toneMapping =
      typeof THREE.AgXToneMapping !== 'undefined'
        ? THREE.AgXToneMapping
        : THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.preset.exposure;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
  }

  setupEnvironmentMap() {
    // High-contrast studio cyber-noir PMREM IBL: crisp cool/warm specular catchlights, deep transparent obsidian base
    if (this.envRT) {
      this.envRT.dispose();
      this.envRT = null;
    }

    const pmrem = new THREE.PMREMGenerator(this.renderer);


    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#040912');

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
          vec3 ground = vec3(0.010, 0.018, 0.026);
          vec3 horizon = vec3(0.06, 0.11, 0.16);
          vec3 zenith = vec3(0.018, 0.036, 0.068);
          vec3 col = y < 0.0
            ? mix(horizon * 0.48, ground, clamp(-y * 3.0, 0.0, 1.0))
            : mix(horizon, zenith, pow(clamp(y, 0.0, 1.0), 0.62));

          // Crisp architectural studio skybox catchlights (cool key + warm amber rim + cyber accents)
          float keyGlint = pow(max(dot(vDir, normalize(vec3(0.45, 0.72, 0.38))), 0.0), 22.0);
          float rimGlint = pow(max(dot(vDir, normalize(vec3(-0.62, 0.44, -0.58))), 0.0), 14.0);
          float eastGlow = pow(max(dot(vDir, normalize(vec3(0.86, 0.18, -0.32))), 0.0), 8.0);
          float northGlow = pow(max(dot(vDir, normalize(vec3(-0.32, 0.24, -0.90))), 0.0), 8.0);
          float westGlow = pow(max(dot(vDir, normalize(vec3(-0.86, 0.18, 0.35))), 0.0), 8.0);
          float southGlow = pow(max(dot(vDir, normalize(vec3(0.35, 0.20, 0.88))), 0.0), 8.0);

          col += vec3(0.75, 0.88, 1.0) * keyGlint * 1.45;    // Crisp overhead moonlight softbox
          col += vec3(0.38, 0.78, 0.98) * rimGlint * 0.95;   // Cool architectural rim
          col += vec3(0.0, 0.65, 0.38) * eastGlow * 0.65;
          col += vec3(0.16, 0.42, 0.56) * northGlow * 0.52;
          col += vec3(0.95, 0.52, 0.14) * westGlow * 0.62;
          col += vec3(0.14, 0.62, 0.90) * southGlow * 0.58;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    envScene.add(new THREE.Mesh(domeGeo, domeMat));

    // Sharp slim studio reflector cards for razor-clean metallic edge highlights
    const addCard = (color, pos, scale, rotY = 0) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(scale[0], scale[1], scale[2]),
        new THREE.MeshBasicMaterial({ color })
      );
      m.material.color.multiplyScalar(3.2);
      m.position.set(pos[0], pos[1], pos[2]);
      m.rotation.y = rotY;
      envScene.add(m);
    };
    addCard('#e6f4ff', [8, 15, 7], [6.5, 0.4, 6.5], 0.0);
    addCard('#00ff88', [15, 4.0, -8], [0.4, 6.0, 4.5], 0.3);
    addCard('#acebff', [-6, 5.2, -15], [1.4, 8.5, 0.4], 0.0);
    addCard('#ffa040', [-15, 3.2, 6], [0.4, 4.2, 5.4], -0.2);
    addCard('#38bdf8', [11, 3.8, 12], [4.6, 3.8, 0.4], -0.5);

    this.envRT = pmrem.fromScene(envScene, 0.032);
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
    if (this.composer) {
      for (const pass of this.composer.passes) pass.dispose?.();
      this.composer.dispose();
      this.composer = null;
    }
    this.bloomPass = this.renderTarget = null;
    if (this.depthTarget) {
      this.depthTarget.dispose();
      this.depthTarget = null;
    }
    this.renderPass = null;
    this.filmPass = null;
  }

  setupPostProcessing() {
    this.disposePostProcessing();
    if (!this.preset.postProcessing) return;

    const dpr = this.renderer.getPixelRatio();
    const rtWidth = Math.max(1, Math.floor(window.innerWidth * dpr));
    const rtHeight = Math.max(1, Math.floor(window.innerHeight * dpr));

    this.renderTarget = new THREE.WebGLRenderTarget(rtWidth, rtHeight, {
      type: THREE.HalfFloatType,
      samples: this.renderer.capabilities.isWebGL2 ? this.preset.msaaSamples : 0,
    });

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
    // EffectComposer otherwise multiplies the supplied drawing-buffer dimensions by DPR again.
    this.composer.setSize(window.innerWidth, window.innerHeight);
    // Only the geometry pass needs multisampling. The write buffer carries full-screen passes.
    this.composer.writeBuffer.samples = 0;
    this.renderPass = new RenderPass(this.activeScene, this.activeCamera);
    this.composer.addPass(this.renderPass);

    // Surgical HDR Bloom (threshold >= 1.32 -> zero white wash on architectural surfaces)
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
    this.filmPass.uniforms.uVision.value = this.activeScene === this.scene && this.netrunnerVision ? 1.0 : 0.0;
    this.composer.addPass(this.filmPass);

    this.composer.addPass(new OutputPass());
  }

  setQuality(tier) {
    if (!QUALITY_PRESETS[tier] || tier === this.qualityTier) return this.qualityTier;
    this.qualityTier = tier;
    this.preset = QUALITY_PRESETS[tier];
    this.highQuality = tier !== 'eco';

    CITADEL_CONFIG.exposure = this.preset.exposure;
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
    if ('environmentIntensity' in this.activeScene) {
      this.activeScene.environmentIntensity = this.preset.envIntensity;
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

  triggerGlitch(intensity = 0.65, duration = 0.30) {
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
      0.18
    );
  }

  setFocusBlur(amount, duration = 0.42) {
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
    this.triggerGlitch(0.62, 0.28);

    gsap.killTweensOf(u.uWaveRadius);
    gsap.killTweensOf(u.uWaveActive);
    gsap.killTweensOf(u.uVision);

    if (next) {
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
    if (this.activeCamera && this.activeCamera !== this.camera && this.activeCamera.isPerspectiveCamera) {
      this.activeCamera.aspect = w / h;
      this.activeCamera.updateProjectionMatrix();
    }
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
      this.clock.reset();
    }
  }

  addUpdateCallback(callback) {
    this.onUpdate.push(callback);
  }

  getStats() {
    return {
      fps: this.fps,
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      geometries: this.renderer.info.memory.geometries,
      textures: this.renderer.info.memory.textures,
    };
  }

  dispose() {
    if (this._rafId) cancelAnimationFrame(this._rafId);
    window.removeEventListener('resize', this._onResize);
    document.removeEventListener('visibilitychange', this._onVisibility);
    this._unsubConfig?.();
    this.disposePostProcessing();
    this.envRT?.dispose();
    this.depthMaterial?.dispose();
    this.clock.dispose();
    this.renderer.dispose();
  }

  start() {
    const loop = (timestamp) => {
      this._rafId = requestAnimationFrame(loop);
      if (this._paused) return;

      this.clock.update(timestamp);
      const frameTime = this.clock.getDelta();
      const delta = Math.min(frameTime, 0.05);
      const time = this.clock.getElapsed();

      this._frameCount += 1;
      this._fpsAccum += frameTime;
      if (this._fpsAccum >= 0.5) {
        this.fps = Math.round(this._frameCount / this._fpsAccum);
        this._frameCount = 0;
        this._fpsAccum = 0;
      }

      for (const callback of this.onUpdate) {
        callback(delta, time);
      }

      this.renderer.info.reset();
      if (this.composer && this.filmPass) {
        const u = this.filmPass.uniforms;
        u.uTime.value = CITADEL_CONFIG.reducedMotion ? 0 : time;

        const inCity = this.activeScene === this.scene;
        const needsDepth = inCity && (u.uVision.value > 0.002 || u.uWaveActive.value > 0.002 || this._visionWaveActive);
        if (needsDepth && this.depthTarget) {
          this.activeCamera.updateMatrixWorld();
          u.uInvProjection.value.copy(this.activeCamera.projectionMatrixInverse);
          u.uCameraWorld.value.copy(this.activeCamera.matrixWorld);

          const prevOverride = this.activeScene.overrideMaterial;
          const prevTarget = this.renderer.getRenderTarget();
          this.activeScene.overrideMaterial = this.depthMaterial;
          this.renderer.setRenderTarget(this.depthTarget);
          this.renderer.clear(false, true, false);
          this.renderer.render(this.activeScene, this.activeCamera);
          this.activeScene.overrideMaterial = prevOverride;
          this.renderer.setRenderTarget(prevTarget);
        }

        this.composer.render(delta);
      } else {
        this.renderer.render(this.activeScene, this.activeCamera);
      }
    };
    loop();
  }
}
