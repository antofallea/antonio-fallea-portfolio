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

      // Subtle optical chromatic aberration toward lens edges
      vec2 caOffset = center * dist * 0.0022;
      float r = texture2D(tDiffuse, vUv + caOffset).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - caOffset).b;
      vec3 col = vec3(r, g, b);

      // Subtle noir tactical color grade (deep slate-emerald shadows, crisp highlights)
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(col, vec3(luma), 0.14);
      col *= vec3(0.95, 1.02, 0.96);

      // Fine 35mm night film grain
      float grain = (hash(vUv * 950.0 + fract(uTime * 1.7)) - 0.5) * 0.026;
      col += grain;

      // Optical lens vignette
      float vig = smoothstep(0.92, 0.28, dist);
      col *= mix(0.68, 1.0, vig);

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
    this.scene.background = new THREE.Color('#040607');
    this.scene.fog = new THREE.FogExp2('#060a0c', 0.0112);

    this.camera = new THREE.PerspectiveCamera(
      48,
      window.innerWidth / window.innerHeight,
      0.15,
      260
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
    const maxDpr = this.highQuality ? 2.0 : 1.2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = this.highQuality;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
  }

  setupEnvironmentMap() {
    // Realistic low-key studio environment map so rain-wet asphalt & carbon steel catch crisp reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = pmrem.fromScene(roomEnv, 0.045);
    this.scene.environment = this.envRT.texture;
    if ('environmentIntensity' in this.scene) {
      this.scene.environmentIntensity = this.highQuality ? 0.56 : 0.42;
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

    // Restrained, realistic specular bloom (crisp glare on lights/wet tarmac, never blurry neon soup)
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.20,
      0.34,
      0.92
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
