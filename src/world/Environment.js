import * as THREE from 'three';

export class Environment {
  constructor(scene, highQuality = true) {
    this.scene = scene;
    this.highQuality = highQuality;
    this.skyUniforms = null;

    this.setupLighting();
    this.setupSky();
  }

  setupLighting() {
    // Moody overcast rainy-night sky ambient bounce (cold slate zenith, wet charcoal tarmac bounce)
    const hemiLight = new THREE.HemisphereLight('#5b7485', '#090d0f', 0.68);
    this.scene.add(hemiLight);

    // Cold moonlight directional key breaking through storm clouds with crisp 2K soft shadows
    const keyLight = new THREE.DirectionalLight('#b4cde0', 1.28);
    keyLight.position.set(38, 58, 26);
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
      keyLight.shadow.normalBias = 0.025;
    }
    this.scene.add(keyLight);

    // Realistic warm tungsten/sodium urban rim bounce from distant city streets
    const sodiumRim = new THREE.DirectionalLight('#ff9b3d', 0.58);
    sodiumRim.position.set(-42, 22, -32);
    this.scene.add(sodiumRim);

    // Subtle cool phosphor-green data-center spill from below horizon
    const phosphorRim = new THREE.DirectionalLight('#00e65b', 0.22);
    phosphorRim.position.set(22, 12, 42);
    this.scene.add(phosphorRim);

    // Restrained realistic district area lights (sodium amber + tactical phosphor green + slate ice)
    this.addGlow('#00ff66', 6.5, 32, new THREE.Vector3(0, 10.5, 0));
    this.addGlow('#22d3aa', 5.8, 28, new THREE.Vector3(28, 9.0, -20));
    this.addGlow('#f59e0b', 6.2, 28, new THREE.Vector3(-28, 9.0, -24));
    this.addGlow('#10b981', 5.6, 28, new THREE.Vector3(28, 9.0, 18));
    this.addGlow('#38bdf8', 5.6, 28, new THREE.Vector3(-24, 9.0, 22));
    this.addGlow('#38bdf8', 6.0, 22, new THREE.Vector3(13, 7.8, 13));
    this.addGlow('#00ff66', 6.4, 22, new THREE.Vector3(-13, 7.8, 13));
  }

  addGlow(color, intensity, distance, position) {
    const light = new THREE.PointLight(color, intensity, distance, 1.85);
    light.position.copy(position);
    this.scene.add(light);
  }

  setupSky() {
    // Realistic overcast storm-cloud night sky with subtle sodium/phosphor urban light pollution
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
        for (int i = 0; i < 4; i++) {
          v += amp * noise(p);
          p *= 2.05;
          amp *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);

        vec3 zenith = vec3(0.015, 0.024, 0.030);
        vec3 mid = vec3(0.035, 0.055, 0.068);
        vec3 horizon = vec3(0.055, 0.075, 0.082);
        vec3 sky = mix(horizon, mid, smoothstep(0.0, 0.30, h));
        sky = mix(sky, zenith, smoothstep(0.25, 0.85, h));

        // Drifting storm cloud deck projected onto upper hemisphere
        vec2 cloudUv = dir.xz / (h + 0.18) * 1.45 + vec2(uTime * 0.014, -uTime * 0.009);
        float clouds = fbm(cloudUv);
        float cloudMask = smoothstep(0.02, 0.25, h) * (1.0 - smoothstep(0.75, 1.0, h));

        // Realistic warm sodium city haze + subtle data-center green underlit clouds
        vec3 cityBounce = mix(vec3(0.14, 0.09, 0.04), vec3(0.02, 0.12, 0.07), 0.5 + 0.5 * dir.x);
        float horizonPollution = exp(-pow(h * 5.2, 2.0));
        sky += cityBounce * (clouds * 0.32 * cloudMask + horizonPollution * 0.42);

        // Faint cold moonlight break behind storm clouds
        vec3 moonDir = normalize(vec3(0.52, 0.62, 0.38));
        float moonHalo = pow(max(dot(dir, moonDir), 0.0), 18.0) * (1.0 - clouds * 0.65);
        sky += vec3(0.24, 0.34, 0.42) * moonHalo * 0.55;

        gl_FragColor = vec4(sky, 1.0);
      }
    `;

    this.skyUniforms = {
      uTime: { value: 0 },
    };

    const skyGeo = new THREE.SphereGeometry(230, 36, 20);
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
    }
  }
}
