import * as THREE from 'three';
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
    varying vec2 vUv;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    void main() {
      vec2 center = vUv - 0.5;
      float dist = length(center);

      // Subtle optical lens chromatic aberration toward screen edges
      vec2 caOffset = center * dist * 0.0024;
      float r = texture2D(tDiffuse, vUv + caOffset).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - caOffset).b;
      vec3 col = vec3(r, g, b);

      // Cinema cyber-noir contrast S-curve & split toning (deep slate-emerald shadows, crisp warm-neutral highlights)
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(col, vec3(luma), 0.11);
      vec3 shadowTint = vec3(0.91, 1.03, 0.99);
      vec3 highTint = vec3(1.04, 1.01, 0.96);
      col *= mix(shadowTint, highTint, smoothstep(0.12, 0.72, luma));

      // Gentle contrast punch so wet tarmac blacks stay deep obsidian
      col = max(col - 0.012, 0.0) * 1.06;

      // Subtle fine 35mm nocturnal film grain
      float grain = (hash(vUv * 1024.0 + fract(uTime * 1.9)) - 0.5) * 0.022;
      col += grain;

      // Cinematic optical lens vignette
      float vig = smoothstep(0.95, 0.30, dist);
      col *= mix(0.66, 1.0, vig);

      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `,
};

export class Engine {
  constructor(canvas, highQuality = true) {
    this.canvas = canvas;
    this.highQuality = highQuality;
    this.clock = new THREE.Clock();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#030608');
    this.scene.fog = new THREE.FogExp2('#050a0d', 0.0096);

    this.camera = new THREE.PerspectiveCamera(
      46,
      window.innerWidth / window.innerHeight,
      0.15,
      280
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
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
  }

  setupEnvironmentMap() {
    // Low-key studio IBL so brushed titanium & mirror-wet rain puddles catch sharp reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    if ('environmentIntensity' in this.scene) {
      this.scene.environmentIntensity = this.highQuality ? 0.72 : 0.46;
    }
    roomEnv.dispose();
    pmrem.dispose();
  }

  setupPostProcessing() {
    this.composer = null;
    this.filmPass = null;
    if (!this.highQuality) return;

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    // Crisp specular bloom for phosphor-emerald conduits, sodium lamps & glass cores
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.28,
      0.44,
      0.84
    );
    this.composer.addPass(this.bloomPass);

    this.filmPass = new ShaderPass(TacticalCameraShader);
    this.composer.addPass(this.filmPass);
    this.composer.addPass(new OutputPass());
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
  }

  addUpdateCallback(callback) {
    this.onUpdate.push(callback);
  }

  start() {
    const loop = () => {
      requestAnimationFrame(loop);
      const delta = Math.min(this.clock.getDelta(), 0.05);
      const time = this.clock.getElapsedTime();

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
