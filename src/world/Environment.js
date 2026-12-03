import * as THREE from 'three';

export class Environment {
  constructor(scene, highQuality = true) {
    this.scene = scene;
    this.highQuality = highQuality;
    this.stars = null;

    this.setupLighting();
    this.setupSky();
    this.setupStars();
  }

  setupLighting() {
    // Rich architectural midnight ambient hemisphere
    const hemiLight = new THREE.HemisphereLight('#5ea8e8', '#060c1a', 0.72);
    this.scene.add(hemiLight);

    // Primary crisp moonlight / studio architectural key directional light
    const keyLight = new THREE.DirectionalLight('#bfdfff', 1.25);
    keyLight.position.set(34, 52, 26);
    keyLight.castShadow = this.highQuality;
    if (this.highQuality) {
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.near = 5;
      keyLight.shadow.camera.far = 160;
      keyLight.shadow.camera.left = -58;
      keyLight.shadow.camera.right = 58;
      keyLight.shadow.camera.top = 58;
      keyLight.shadow.camera.bottom = -58;
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.normalBias = 0.025;
    }
    this.scene.add(keyLight);

    // Warm golden rim fill light for cinematic contrast on titanium bevels
    const warmRim = new THREE.DirectionalLight('#ffba73', 0.52);
    warmRim.position.set(-38, 22, -32);
    this.scene.add(warmRim);

    // Subtle magenta horizon bounce fill
    const magentaRim = new THREE.DirectionalLight('#ff4cb4', 0.24);
    magentaRim.position.set(22, 14, -44);
    this.scene.add(magentaRim);

    // Strategic District Hero Lights (balanced so obsidian architecture keeps deep contrast)
    this.addGlow('#00f0ff', 7.5, 34, new THREE.Vector3(0, 11, 0));
    this.addGlow('#ff2e97', 6.5, 30, new THREE.Vector3(28, 9, -20));
    this.addGlow('#ffb84d', 6.5, 30, new THREE.Vector3(-28, 9, -24));
    this.addGlow('#10f5a8', 6.0, 30, new THREE.Vector3(28, 9, 18));
    this.addGlow('#6366f1', 6.5, 30, new THREE.Vector3(-24, 9, 22));
  }

  addGlow(color, intensity, distance, position) {
    const light = new THREE.PointLight(color, intensity, distance, 1.8);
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
      uniform vec3 glowColor;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 sky = mix(horizonColor, midColor, smoothstep(0.0, 0.28, h));
        sky = mix(sky, zenithColor, smoothstep(0.22, 0.85, h));
        // Subtle cyber-aurora horizon band
        float aurora = exp(-pow((h - 0.12) * 8.5, 2.0)) * (0.45 + 0.55 * sin(dir.x * 3.2 + dir.z * 2.1));
        sky += glowColor * max(aurora, 0.0) * 0.22;
        gl_FragColor = vec4(sky, 1.0);
      }
    `;

    const skyGeo = new THREE.SphereGeometry(210, 32, 20);
    const skyMat = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        zenithColor: { value: new THREE.Color('#020612') },
        midColor: { value: new THREE.Color('#08172e') },
        horizonColor: { value: new THREE.Color('#132d52') },
        glowColor: { value: new THREE.Color('#19d4ff') },
      },
      side: THREE.BackSide,
      depthWrite: false,
    });
    this.scene.add(new THREE.Mesh(skyGeo, skyMat));
  }

  setupStars() {
    const count = this.highQuality ? 1100 : 450;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#d8f3ff'),
      new THREE.Color('#9ce5ff'),
      new THREE.Color('#ffdca8'),
      new THREE.Color('#f7b5ff'),
    ];

    for (let i = 0; i < count; i++) {
      const r = 165 + Math.random() * 25;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.14 + Math.random() * 0.86);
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
      size: 0.72,
      vertexColors: true,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      fog: false,
    });
    this.stars = new THREE.Points(geo, mat);
    this.scene.add(this.stars);
  }

  update(delta) {
    if (this.stars) {
      this.stars.rotation.y += delta * 0.004;
    }
  }
}
