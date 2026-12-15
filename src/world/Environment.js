import * as THREE from 'three';

export class Environment {
  constructor(scene, highQuality = true) {
    this.scene = scene;
    this.highQuality = highQuality;
    this.stars = null;
    this.skyUniforms = null;

    this.setupLighting();
    this.setupSky();
    this.setupStars();
  }

  createGlowDotTexture() {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.28, 'rgba(215, 245, 255, 0.85)');
    grad.addColorStop(0.65, 'rgba(120, 210, 255, 0.22)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  setupLighting() {
    // Rich architectural midnight ambient hemisphere
    const hemiLight = new THREE.HemisphereLight('#78c0ff', '#071022', 0.86);
    this.scene.add(hemiLight);

    // Primary crisp moonlight / studio architectural key directional light
    const keyLight = new THREE.DirectionalLight('#cbe6ff', 1.42);
    keyLight.position.set(36, 56, 28);
    keyLight.castShadow = this.highQuality;
    if (this.highQuality) {
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.near = 5;
      keyLight.shadow.camera.far = 165;
      keyLight.shadow.camera.left = -60;
      keyLight.shadow.camera.right = 60;
      keyLight.shadow.camera.top = 60;
      keyLight.shadow.camera.bottom = -60;
      keyLight.shadow.bias = -0.00035;
      keyLight.shadow.normalBias = 0.022;
    }
    this.scene.add(keyLight);

    // Warm golden rim fill light for dramatic contrast on titanium bevels
    const warmRim = new THREE.DirectionalLight('#ffc278', 0.62);
    warmRim.position.set(-40, 24, -34);
    this.scene.add(warmRim);

    // Electric magenta & Matrix emerald horizon bounce fills
    const magentaRim = new THREE.DirectionalLight('#ff4cb4', 0.34);
    magentaRim.position.set(24, 16, -46);
    this.scene.add(magentaRim);

    const emeraldRim = new THREE.DirectionalLight('#00ff88', 0.24);
    emeraldRim.position.set(-24, 14, 42);
    this.scene.add(emeraldRim);

    // Strategic District Hero Lights
    this.addGlow('#00f0ff', 8.5, 36, new THREE.Vector3(0, 11.5, 0));
    this.addGlow('#ff2e97', 7.2, 32, new THREE.Vector3(28, 9.5, -20));
    this.addGlow('#ffb84d', 7.2, 32, new THREE.Vector3(-28, 9.5, -24));
    this.addGlow('#10f5a8', 6.8, 32, new THREE.Vector3(28, 9.5, 18));
    this.addGlow('#6366f1', 7.0, 32, new THREE.Vector3(-24, 9.5, 22));
    // Inner Promenade Hero Lights for VaultCloud & CyberDeck
    this.addGlow('#38bdf8', 7.2, 24, new THREE.Vector3(13, 8.2, 13));
    this.addGlow('#00ff41', 7.2, 24, new THREE.Vector3(-13, 8.2, 13));
  }

  addGlow(color, intensity, distance, position) {
    const light = new THREE.PointLight(color, intensity, distance, 1.75);
    light.position.copy(position);
    this.scene.add(light);
  }

  setupSky() {
    const vertexShader = `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `;
    const fragmentShader = `
      uniform vec3 zenithColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 auroraCyan;
      uniform vec3 auroraPink;
      uniform vec3 auroraGreen;
      uniform float uTime;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 sky = mix(horizonColor, midColor, smoothstep(0.0, 0.28, h));
        sky = mix(sky, zenithColor, smoothstep(0.22, 0.86, h));

        // Animated flowing dual-ribbon cyber-aurora across the zenith horizon
        float waveA = sin(dir.x * 3.8 + uTime * 0.18 + cos(dir.z * 2.4 - uTime * 0.11));
        float waveB = cos(dir.z * 4.2 - uTime * 0.15 + sin(dir.x * 2.9 + uTime * 0.09));
        float bandA = exp(-pow((h - 0.15 - waveA * 0.035) * 8.2, 2.0));
        float bandB = exp(-pow((h - 0.24 - waveB * 0.04) * 9.5, 2.0));
        float horizonGlow = exp(-pow(h * 6.5, 2.0));

        sky += auroraCyan * max(bandA * (0.55 + 0.45 * waveA), 0.0) * 0.28;
        sky += auroraPink * max(bandB * (0.5 + 0.5 * waveB), 0.0) * 0.20;
        sky += auroraGreen * max(bandA * bandB * 1.4, 0.0) * 0.18;
        sky += vec3(0.07, 0.22, 0.42) * horizonGlow * 0.35;

        gl_FragColor = vec4(sky, 1.0);
      }
    `;

    this.skyUniforms = {
      zenithColor: { value: new THREE.Color('#020614') },
      midColor: { value: new THREE.Color('#091b38') },
      horizonColor: { value: new THREE.Color('#163663') },
      auroraCyan: { value: new THREE.Color('#19e3ff') },
      auroraPink: { value: new THREE.Color('#ff3ca6') },
      auroraGreen: { value: new THREE.Color('#00ff88') },
      uTime: { value: 0 },
    };

    const skyGeo = new THREE.SphereGeometry(230, 40, 24);
    const skyMat = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
    });
    this.scene.add(new THREE.Mesh(skyGeo, skyMat));
  }

  setupStars() {
    const count = this.highQuality ? 1600 : 600;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#e0f7ff'),
      new THREE.Color('#80e5ff'),
      new THREE.Color('#ffdca8'),
      new THREE.Color('#ff9ce6'),
      new THREE.Color('#8affc1'),
    ];

    for (let i = 0; i < count; i++) {
      const r = 175 + Math.random() * 32;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.11 + Math.random() * 0.89);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const col = palette[i % palette.length];
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.PointsMaterial({
      size: 1.45,
      map: this.createGlowDotTexture(),
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    this.stars = new THREE.Points(geo, mat);
    this.scene.add(this.stars);
  }

  update(delta, time = 0) {
    if (this.stars) {
      this.stars.rotation.y += delta * 0.0045;
    }
    if (this.skyUniforms) {
      this.skyUniforms.uTime.value = time;
    }
  }
}
