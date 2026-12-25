import * as THREE from 'three';
import gsap from 'gsap';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const TacticalCameraShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
    uVision: { value: 0 },
    uGlitch: { value: 0 },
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
    uniform float uTime;
    uniform vec2 uResolution;
    uniform float uVision;
    uniform float uGlitch;
    varying vec2 vUv;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float lumaOf(vec3 c) {
      return dot(c, vec3(0.2126, 0.7152, 0.0722));
    }

    void main() {
      vec2 uv = vUv;
      vec2 center = uv - 0.5;
      float dist = length(center);

      // Dynamic horizontal slice glitch on warps / shell hacks / vision switches
      if (uGlitch > 0.002) {
        float band = floor(uv.y * 42.0);
        float rnd = hash(vec2(band, floor(uTime * 28.0)));
        if (rnd > 0.62) {
          uv.x += (rnd - 0.81) * 0.055 * uGlitch;
        }
      }

      // Optical lens chromatic aberration + extra split during glitch / cyber-vision
      float caAmt = 0.0020 + uGlitch * 0.009 + uVision * 0.0014;
      vec2 caOffset = center * dist * caAmt;
      float r = texture2D(tDiffuse, clamp(uv + caOffset, 0.0, 1.0)).r;
      float g = texture2D(tDiffuse, clamp(uv, 0.0, 1.0)).g;
      float b = texture2D(tDiffuse, clamp(uv - caOffset, 0.0, 1.0)).b;
      vec3 col = vec3(r, g, b);

      // Subtle anamorphic horizontal specular streak on bright neon highlights
      vec2 texel = 1.0 / max(uResolution, vec2(1.0));
      vec3 streakL = texture2D(tDiffuse, clamp(uv - vec2(texel.x * 5.0, 0.0), 0.0, 1.0)).rgb;
      vec3 streakR = texture2D(tDiffuse, clamp(uv + vec2(texel.x * 5.0, 0.0), 0.0, 1.0)).rgb;
      vec3 hiStreak = max(vec3(0.0), (streakL + streakR) * 0.5 - vec3(0.88));
      col += hiStreak * vec3(0.32, 0.65, 0.72) * 0.28;

      // Cinema cyber-noir contrast S-curve & split toning (obsidian wet blacks, emerald/slate shadows, crisp highlights)
      float luma = lumaOf(col);
      col = mix(col, vec3(luma), 0.08);
      vec3 shadowTint = vec3(0.90, 1.03, 1.01);
      vec3 highTint = vec3(1.05, 1.01, 0.96);
      col *= mix(shadowTint, highTint, smoothstep(0.14, 0.74, luma));
      col = max(col - 0.010, 0.0) * 1.07;

      // NETRUNNER CYBER-VISION (Sobel architectural edge-wireframe + phosphor tactical optics)
      if (uVision > 0.002) {
        vec2 px = texel * 1.45;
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
        float edge = clamp(sqrt(gx * gx + gy * gy) * 2.8, 0.0, 1.0);

        float sweepY = fract(uTime * 0.24);
        float sweepBand = exp(-pow((uv.y - sweepY) * 18.0, 2.0));
        vec3 baseCyber = vec3(0.03, 0.14, 0.12) * luma * 1.55 + col * 0.34;
        vec3 edgeColor = mix(vec3(0.0, 1.0, 0.58), vec3(0.66, 0.33, 0.97), sweepBand);
        vec3 visionCol = baseCyber + edgeColor * edge * (0.95 + sweepBand * 0.65);
        visionCol += vec3(0.0, 0.92, 0.68) * sweepBand * 0.12;
        col = mix(col, visionCol, uVision);
      }

      // Fine 35mm nocturnal film grain
      float grain = (hash(uv * 1024.0 + fract(uTime * 1.9)) - 0.5) * (0.019 + uGlitch * 0.045);
      col += grain;

      // Optical lens vignette
      float vig = smoothstep(0.96, 0.28, dist);
      col *= mix(0.62, 1.0, vig);

      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `,
};

export class Engine {
  constructor(canvas, highQuality = true) {
    this.canvas = canvas;
    this.highQuality = highQuality;
    this.clock = new THREE.Clock();
    this.netrunnerVision = false;
    this.fps = 60;
    this._frameCount = 0;
    this._fpsAccum = 0;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#020508');
    this.scene.fog = new THREE.FogExp2('#04090d', 0.0088);

    this.camera = new THREE.PerspectiveCamera(
      46,
      window.innerWidth / window.innerHeight,
      0.15,
      300
    );

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });

    this.setupRenderer();
    this.setupEnvironmentMap();
    this.setupPostProcessing();

    this.onUpdate = [];
    this._onResize = this.onResize.bind(this);
    window.addEventListener('resize', this._onResize);
  }

  setupRenderer() {
    const maxDpr = this.highQuality ? 2.0 : 1.25;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = this.highQuality;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
  }

  setupEnvironmentMap() {
    // Physical studio IBL so rain-slicked clearcoat titanium, smoked glass & wet puddles reflect realistically
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    if ('environmentIntensity' in this.scene) {
      this.scene.environmentIntensity = this.highQuality ? 0.82 : 0.5;
    }
    roomEnv.dispose();
    pmrem.dispose();
  }

  setupPostProcessing() {
    this.composer = null;
    this.filmPass = null;
    if (!this.highQuality) return;

    // WebGL2 4x MSAA HalfFloat render target removes neon wireframe aliasing & preserves HDR specular bloom
    const dpr = this.renderer.getPixelRatio();
    const rtWidth = Math.max(1, Math.floor(window.innerWidth * dpr));
    const rtHeight = Math.max(1, Math.floor(window.innerHeight * dpr));
    const renderTarget = new THREE.WebGLRenderTarget(rtWidth, rtHeight, {
      type: THREE.HalfFloatType,
      samples: this.renderer.capabilities.isWebGL2 ? 4 : 0,
    });

    this.composer = new EffectComposer(this.renderer, renderTarget);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    // Crisp HDR optical bloom for Lean 4 crystal cores, fiber-optic conduits & holo skyscrapers
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.34,
      0.52,
      0.78
    );
    this.composer.addPass(this.bloomPass);

    this.filmPass = new ShaderPass(TacticalCameraShader);
    this.filmPass.uniforms.uResolution.value.set(rtWidth, rtHeight);
    this.composer.addPass(this.filmPass);
    this.composer.addPass(new OutputPass());
  }

  triggerGlitch(intensity = 0.8, duration = 0.36) {
    if (!this.filmPass) return;
    gsap.killTweensOf(this.filmPass.uniforms.uGlitch);
    this.filmPass.uniforms.uGlitch.value = intensity;
    gsap.to(this.filmPass.uniforms.uGlitch, {
      value: 0,
      duration,
      ease: 'power3.out',
    });
  }

  setNetrunnerVision(enabled) {
    this.netrunnerVision = Boolean(enabled);
    if (!this.filmPass) return this.netrunnerVision;
    this.triggerGlitch(0.95, 0.42);
    gsap.killTweensOf(this.filmPass.uniforms.uVision);
    gsap.to(this.filmPass.uniforms.uVision, {
      value: this.netrunnerVision ? 1.0 : 0.0,
      duration: 0.55,
      ease: 'power2.inOut',
    });
    if (this.bloomPass) {
      gsap.to(this.bloomPass, {
        strength: this.netrunnerVision ? 0.52 : 0.34,
        duration: 0.5,
      });
    }
    return this.netrunnerVision;
  }

  toggleNetrunnerVision() {
    return this.setNetrunnerVision(!this.netrunnerVision);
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
    if (this.filmPass) {
      const dpr = this.renderer.getPixelRatio();
      this.filmPass.uniforms.uResolution.value.set(Math.floor(w * dpr), Math.floor(h * dpr));
    }
  }

  addUpdateCallback(callback) {
    this.onUpdate.push(callback);
  }

  start() {
    const loop = () => {
      requestAnimationFrame(loop);
      const delta = Math.min(this.clock.getDelta(), 0.05);
      const time = this.clock.getElapsedTime();

      this._frameCount += 1;
      this._fpsAccum += delta;
      if (this._fpsAccum >= 0.5) {
        this.fps = Math.round(this._frameCount / this._fpsAccum);
        this._frameCount = 0;
        this._fpsAccum = 0;
      }

      if (this.filmPass) {
        this.filmPass.uniforms.uTime.value = time;
      }

      for (const callback of this.onUpdate) {
        callback(delta, time);
      }

      if (this.composer) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }
    };
    loop();
  }
}
