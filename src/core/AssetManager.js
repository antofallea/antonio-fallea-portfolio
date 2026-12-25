import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import soldierAsset from '../assets/soldier.glb?url';
import asphaltColor from '../assets/pbr/asphalt-color.jpg';
import asphaltNormal from '../assets/pbr/asphalt-normal.jpg';

export class AssetManager {
  constructor(renderer, highQuality = true) {
    this.renderer = renderer;
    this.highQuality = highQuality;
    this.textureLoader = new THREE.TextureLoader();
    this.gltfLoader = new GLTFLoader();

    this.geometries = new Map();
    this.modelCache = new Map();
    this.materials = {};
    this.terminalScreens = [];
    this.puddleMaterials = [];
    this.conduitMaterials = [];
    this.holoMaterials = [];

    this.initMaterials();
  }

  getBoxGeometry(w, h, d) {
    const key = `box_${w}_${h}_${d}`;
    if (!this.geometries.has(key)) {
      this.geometries.set(key, new THREE.BoxGeometry(w, h, d));
    }
    return this.geometries.get(key);
  }

  getCylinderGeometry(rt, rb, h, rs = 16, openEnded = false) {
    const key = `cyl_${rt}_${rb}_${h}_${rs}_${openEnded}`;
    if (!this.geometries.has(key)) {
      this.geometries.set(key, new THREE.CylinderGeometry(rt, rb, h, rs, 1, openEnded));
    }
    return this.geometries.get(key);
  }

  getPlaneGeometry(w, h) {
    const key = `plane_${w}_${h}`;
    if (!this.geometries.has(key)) {
      this.geometries.set(key, new THREE.PlaneGeometry(w, h));
    }
    return this.geometries.get(key);
  }

  surfaceTexture(asset, repeatX, repeatY = repeatX, isColor = false) {
    const texture = this.textureLoader.load(asset);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
    texture.anisotropy = Math.min(this.renderer.capabilities.getMaxAnisotropy(), 8);
    if (isColor) texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  createWetPuddleRoughnessTexture(repeat = 14) {
    // Procedural rain-slicked puddle roughness map: mirror-wet dark puddles (0.04) surrounded by damp tarmac (0.62)
    const size = 512;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');

    ctx.fillStyle = 'rgb(156, 156, 156)';
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 7200; i++) {
      const x = (i * 73) % size;
      const y = (i * 197 + Math.floor(i / 7) * 19) % size;
      const v = 118 + ((i * 31) % 68);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }

    const puddles = [
      [110, 120, 86, 56],
      [340, 165, 104, 66],
      [210, 355, 118, 72],
      [420, 410, 80, 52],
      [75, 430, 72, 46],
      [295, 65, 68, 42],
    ];
    for (const [px, py, rx, ry] of puddles) {
      const grad = ctx.createRadialGradient(px, py, 6, px, py, Math.max(rx, ry));
      grad.addColorStop(0, 'rgb(6, 6, 6)');
      grad.addColorStop(0.55, 'rgb(18, 18, 18)');
      grad.addColorStop(0.84, 'rgb(104, 104, 104)');
      grad.addColorStop(1, 'rgba(156, 156, 156, 0)');
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(1, ry / rx);
      ctx.translate(-px, -py);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.anisotropy = Math.min(this.renderer.capabilities.getMaxAnisotropy(), 8);
    return t;
  }

  createRainPuddleMaterial(tintHex = '#10b981') {
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uTint: { value: new THREE.Color(tintHex) },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uTint;
        varying vec2 vUv;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float rainRipples(vec2 uv, float t) {
          float acc = 0.0;
          for (int i = 0; i < 3; i++) {
            float fi = float(i);
            vec2 gUv = uv * (4.5 + fi * 2.2) + vec2(fi * 1.7, -fi * 2.3);
            vec2 id = floor(gUv);
            vec2 f = fract(gUv) - 0.5;
            float n = hash21(id + fi * 13.0);
            float phase = fract(t * (0.55 + n * 0.45) + n);
            vec2 offset = (vec2(hash21(id + 3.1), hash21(id + 7.7)) - 0.5) * 0.48;
            float d = length(f - offset);
            float ring = smoothstep(0.032, 0.0, abs(d - phase * 0.44)) * (1.0 - phase) * (1.0 - phase);
            acc += ring;
          }
          return acc;
        }

        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float angle = atan(p.y, p.x);
          float wobble = 0.82 + 0.12 * sin(angle * 3.0 + 0.8) + 0.06 * cos(angle * 5.0 - 1.2);
          float r = length(p) / wobble;
          float mask = smoothstep(1.0, 0.52, r);
          if (mask < 0.01) discard;

          float rip = rainRipples(vUv, uTime);
          vec3 baseMirror = mix(vec3(0.03, 0.06, 0.09), uTint * 0.52, 0.36 + 0.28 * sin(vUv.x * 6.0 + uTime * 0.4));
          vec3 col = baseMirror + mix(vec3(0.70, 0.88, 0.96), uTint, 0.45) * rip * 0.82;
          float alpha = mask * (0.30 + rip * 0.42);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    this.puddleMaterials.push(mat);
    return mat;
  }

  createDataConduitMaterial(colorHex = '#00ff66', speed = 0.55) {
    // Glowing fiber-optic backbone trench with bi-directional animated telemetry packets
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(colorHex) },
        uSpeed: { value: speed },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        uniform float uSpeed;
        varying vec2 vUv;

        void main() {
          // Cross-section core glow (bright centerline, soft edge falloff)
          float edge = 1.0 - abs(vUv.x * 2.0 - 1.0);
          float core = pow(clamp(edge, 0.0, 1.0), 1.8);

          // Traveling data packets in both directions along conduit length
          float p1 = fract(vUv.y * 2.5 - uTime * uSpeed);
          float pulse1 = exp(-pow((p1 - 0.5) * 14.0, 2.0));

          float p2 = fract(vUv.y * 1.5 + uTime * uSpeed * 0.72 + 0.35);
          float pulse2 = exp(-pow((p2 - 0.5) * 16.0, 2.0)) * 0.65;

          float baseLine = 0.22;
          float energy = baseLine + (pulse1 + pulse2) * 1.45;
          vec3 col = uColor * energy + vec3(0.85, 1.0, 0.95) * (pulse1 * 0.55);
          float endFade = smoothstep(0.0, 0.06, vUv.y) * smoothstep(1.0, 0.94, vUv.y);
          gl_FragColor = vec4(col, core * endFade * (0.42 + (pulse1 + pulse2) * 0.52));
        }
      `,
    });
    this.conduitMaterials.push(mat);
    return mat;
  }

  createSkyHoloMaterial(header, bigTitle, lines, accentHex = '#00ff66') {
    // Giant translucent futuristic holographic billboard with GLSL scanlines & subtle cyber flicker
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext('2d');

    ctx.fillStyle = 'rgba(4, 10, 14, 0.72)';
    ctx.fillRect(14, 14, 996, 484);

    // Outer frame & tactical corner brackets
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, 996, 484);
    ctx.fillStyle = accentHex;
    ctx.fillRect(14, 14, 996, 10);

    // Header bar
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fillRect(18, 24, 988, 56);
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillStyle = accentHex;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`// ${header}`, 42, 52);

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(220, 242, 232, 0.75)';
    ctx.fillText('LIVE_TELEMETRY :: VERIFIED', 980, 52);

    // Big title
    ctx.textAlign = 'left';
    ctx.font = '700 72px "Space Grotesk", sans-serif';
    ctx.fillStyle = '#f2fbf7';
    ctx.fillText(bigTitle, 42, 152);

    // Divider
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(42, 204);
    ctx.lineTo(980, 204);
    ctx.stroke();

    // Telemetry lines
    ctx.font = '500 28px "JetBrains Mono", monospace';
    lines.forEach((line, i) => {
      ctx.fillStyle = i % 2 === 0 ? accentHex : '#d4ebe2';
      ctx.fillText(line, 42, 254 + i * 54);
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(this.renderer.capabilities.getMaxAnisotropy(), 8);

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uMap: { value: tex },
        uTime: { value: 0 },
        uAccent: { value: new THREE.Color(accentHex) },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform float uTime;
        uniform vec3 uAccent;
        varying vec2 vUv;

        void main() {
          vec4 texel = texture2D(uMap, vUv);
          float scan = 0.86 + 0.14 * sin(vUv.y * 220.0 + uTime * 6.0);
          float bar = exp(-pow(fract(vUv.y - uTime * 0.14) - 0.5, 2.0) * 90.0);
          float flicker = 0.94 + 0.06 * sin(uTime * 19.0 + vUv.x * 4.0);
          vec3 col = texel.rgb * scan * flicker + uAccent * bar * 0.24;
          float alpha = texel.a * (0.62 + bar * 0.18);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    this.holoMaterials.push(mat);
    return mat;
  }

  createMistTexture() {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(145, 185, 195, 0.28)');
    grad.addColorStop(0.45, 'rgba(110, 155, 165, 0.12)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  createBrutalistConcreteTexture(baseHex, seamHex, tiles = 6, repeat = 18) {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);

    const step = size / tiles;
    for (let y = 0; y < tiles; y++) {
      for (let x = 0; x < tiles; x++) {
        const shade = ((x * 41 + y * 83) % 9) - 4;
        ctx.fillStyle =
          shade > 0 ? `rgba(255,255,255,${shade * 0.009})` : `rgba(0,0,0,${-shade * 0.018})`;
        ctx.fillRect(x * step, y * step, step, step);
      }
    }

    for (let i = 0; i < 4800; i++) {
      const x = (i * 89) % size;
      const y = (i * 151) % size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.028)' : 'rgba(0,0,0,0.055)';
      ctx.fillRect(x, y, 2, 2);
    }

    ctx.strokeStyle = seamHex;
    ctx.lineWidth = 2;
    for (let i = 0; i <= tiles; i++) {
      const p = i * step;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.anisotropy = Math.min(this.renderer.capabilities.getMaxAnisotropy(), 8);
    return t;
  }

  createHoloSignTexture(title, subtitle, accentHex, indexText = '', signalText = '') {
    // High-DPI tactical OSINT target bracket plaque with signal traction badge
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 300;
    const ctx = c.getContext('2d');

    ctx.clearRect(0, 0, 1024, 300);

    ctx.fillStyle = 'rgba(5, 9, 12, 0.94)';
    ctx.fillRect(20, 20, 984, 260);

    ctx.fillStyle = 'rgba(0, 255, 102, 0.032)';
    for (let y = 24; y < 276; y += 6) {
      ctx.fillRect(20, y, 984, 2);
    }

    ctx.fillStyle = accentHex;
    ctx.fillRect(20, 20, 984, 3);

    ctx.strokeStyle = 'rgba(180, 212, 198, 0.24)';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, 984, 260);

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 6;
    const br = 36;
    const drawCorner = (x, y, dx, dy) => {
      ctx.beginPath();
      ctx.moveTo(x + dx * br, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + dy * br);
      ctx.stroke();
    };
    drawCorner(20, 20, 1, 1);
    drawCorner(1004, 20, -1, 1);
    drawCorner(20, 280, 1, -1);
    drawCorner(1004, 280, -1, -1);

    ctx.fillStyle = accentHex;
    ctx.fillRect(46, 48, 12, 12);
    ctx.font = '700 23px "JetBrains Mono", "DM Mono", monospace';
    ctx.fillStyle = accentHex;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const nodeLabel =
      indexText === 'HQ'
        ? 'DOSSIER // WHOAMI'
        : indexText === '99'
          ? 'SEC-99 // RESTRICTED'
          : `FLAGSHIP_${indexText} // ONLINE`;
    ctx.fillText(nodeLabel, 70, 54);

    if (signalText) {
      ctx.font = '700 21px "JetBrains Mono", "DM Mono", monospace';
      const sigUpper = signalText.toUpperCase();
      const tw = ctx.measureText(sigUpper).width;
      const pillW = tw + 28;
      const pillX = 980 - pillW;
      ctx.fillStyle = 'rgba(0, 255, 102, 0.14)';
      ctx.fillRect(pillX, 36, pillW, 36);
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 2;
      ctx.strokeRect(pillX, 36, pillW, 36);
      ctx.fillStyle = '#eef8f2';
      ctx.textAlign = 'center';
      ctx.fillText(sigUpper, pillX + pillW * 0.5, 55);
    } else {
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(180, 205, 195, 0.72)';
      ctx.fillText('[ PRESS E TO INSPECT ]', 980, 54);
    }

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(46, 84);
    ctx.lineTo(980, 84);
    ctx.stroke();

    ctx.font = '700 66px "Space Grotesk", sans-serif';
    ctx.fillStyle = '#f2faf5';
    ctx.textAlign = 'left';
    ctx.fillText(title, 46, 158);

    ctx.font = '500 26px "JetBrains Mono", "DM Mono", monospace';
    ctx.fillStyle = accentHex;
    ctx.fillText(`> ${subtitle.toUpperCase()}`, 46, 232);

    ctx.textAlign = 'right';
    ctx.font = '600 22px "JetBrains Mono", "DM Mono", monospace';
    ctx.fillStyle = 'rgba(210, 228, 220, 0.78)';
    ctx.fillText('[ E · INSPECT ]', 980, 232);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(this.renderer.capabilities.getMaxAnisotropy(), 8);
    return t;
  }

  createGateBannerTexture(title, subtitle, accentHex) {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 192;
    const ctx = c.getContext('2d');

    ctx.fillStyle = 'rgba(5, 8, 10, 0.96)';
    ctx.fillRect(8, 8, 1008, 176);

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, 1008, 176);

    ctx.fillStyle = accentHex;
    ctx.fillRect(8, 8, 14, 176);

    ctx.font = '700 52px "JetBrains Mono", "DM Mono", monospace';
    ctx.fillStyle = '#edf5f0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 518, 72);

    ctx.font = '500 24px "JetBrains Mono", "DM Mono", monospace';
    ctx.fillStyle = accentHex;
    ctx.fillText(`// ${subtitle}`, 518, 134);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(this.renderer.capabilities.getMaxAnisotropy(), 8);
    return t;
  }

  createLiveTerminalTexture(headerText, accentHex = '#00ff66', customLines = null) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 320;
    const ctx = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;

    const logLines = customLines || [
      'root@citadel:~# meridian lean-audit lean/PvsNP',
      '  [OK] 92/92 Lean 4 proofs | 0 sorry | 0 custom axioms',
      '  [OK] MCTS PUCT prover | 17-tool stdio MCP indexed',
      'root@citadel:~# nexus plan --budget strict',
      '  [OK] router=rust | -59.8% tokens | 256->16 GPU',
      'root@citadel:~# chronoweave-mcp --status',
      '  [OK] 0.979 trusted@1 | 0.057ms p50 | 4x MCP INDEX',
      'root@citadel:~# ris-bench --dataset dblp-acm',
      '  [OK] F1=0.991 | paper & raw artifacts audited',
      'root@citadel:~# wg show wg0 && curl :8443/metrics',
      '  [OK] vaultcloud: 571 req/s | 30.7ms p50',
      'root@citadel:~# virsh list --all',
      '  1  kali-pentest-lab  running  (10.66.66.10)',
      '  # Press [T] for live root shell · [V] Netrunner Vision',
    ];

    const screen = { canvas: c, ctx, tex, headerText, accentHex, logLines, offset: 0, accum: 0 };
    this.redrawTerminalScreen(screen);
    this.terminalScreens.push(screen);
    return tex;
  }

  redrawTerminalScreen(s) {
    const { ctx, canvas, headerText, accentHex, logLines, offset } = s;
    ctx.fillStyle = '#040806';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = 'rgba(0, 255, 102, 0.04)';
    for (let y = 0; y < canvas.height; y += 4) {
      ctx.fillRect(0, y, canvas.width, 1);
    }

    const headerBg =
      accentHex === '#f59e0b'
        ? 'rgba(245, 158, 11, 0.14)'
        : accentHex === '#a855f7'
          ? 'rgba(168, 85, 247, 0.16)'
          : 'rgba(0, 255, 102, 0.14)';
    ctx.fillStyle = headerBg;
    ctx.fillRect(0, 0, canvas.width, 34);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);

    ctx.font = '700 15px "JetBrains Mono", "DM Mono", monospace';
    ctx.fillStyle = accentHex;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`● ${headerText}`, 14, 18);

    ctx.font = '500 13.5px "JetBrains Mono", "DM Mono", monospace';
    for (let i = 0; i < 11; i++) {
      const line = logLines[(offset + i) % logLines.length];
      ctx.fillStyle = line.startsWith('root@')
        ? '#e8f7ee'
        : line.includes('[OK]') || line.includes('[CLEAN]') || line.includes('✓')
          ? accentHex
          : line.trim().startsWith('#')
            ? '#f59e0b'
            : '#7fa890';
      ctx.fillText(line, 14, 54 + i * 23);
    }

    s.tex.needsUpdate = true;
  }

  updateTerminals(delta, time = 0) {
    for (const s of this.terminalScreens) {
      s.accum += delta;
      if (s.accum >= 0.9) {
        s.accum = 0;
        s.offset = (s.offset + 1) % s.logLines.length;
        this.redrawTerminalScreen(s);
      }
    }
    for (const pm of this.puddleMaterials) {
      pm.uniforms.uTime.value = time;
    }
    for (const cm of this.conduitMaterials) {
      cm.uniforms.uTime.value = time;
    }
    for (const hm of this.holoMaterials) {
      hm.uniforms.uTime.value = time;
    }
  }

  initMaterials() {
    const wetRoughness = this.createWetPuddleRoughnessTexture(18);
    const roadWetRoughness = this.createWetPuddleRoughnessTexture(14);
    const concreteGround = this.createBrutalistConcreteTexture('#0b1014', '#182128', 6, 24);
    const concretePlaza = this.createBrutalistConcreteTexture('#10171d', '#22303a', 6, 8);

    this.materials = {
      ground: new THREE.MeshStandardMaterial({
        color: '#8295a2',
        map: concreteGround,
        roughnessMap: wetRoughness,
        roughness: 0.84,
        metalness: 0.3,
      }),
      plaza: new THREE.MeshPhysicalMaterial({
        color: '#93a8b8',
        map: concretePlaza,
        roughnessMap: roadWetRoughness,
        roughness: 0.62,
        metalness: 0.42,
        clearcoat: this.highQuality ? 0.68 : 0.0,
        clearcoatRoughness: 0.14,
      }),
      sidewalk: new THREE.MeshStandardMaterial({
        color: '#151d23',
        roughnessMap: wetRoughness,
        roughness: 0.78,
        metalness: 0.25,
      }),
      curb: new THREE.MeshStandardMaterial({
        color: '#344048',
        roughness: 0.56,
        metalness: 0.4,
      }),
      asphalt: new THREE.MeshPhysicalMaterial({
        color: '#1b2228',
        roughness: 0.76,
        metalness: 0.36,
        clearcoat: this.highQuality ? 0.78 : 0.0,
        clearcoatRoughness: 0.12,
        map: this.surfaceTexture(asphaltColor, 14, 14, true),
        normalMap: this.highQuality ? this.surfaceTexture(asphaltNormal, 14, 14) : null,
        roughnessMap: roadWetRoughness,
        normalScale: new THREE.Vector2(0.58, 0.58),
      }),
      lanePaint: new THREE.MeshStandardMaterial({
        color: '#d4ab4e',
        emissive: '#453008',
        emissiveIntensity: 0.35,
        roughness: 0.48,
      }),
      neonGreen: new THREE.MeshStandardMaterial({
        color: '#00ff66',
        emissive: '#00ff66',
        emissiveIntensity: 2.3,
        roughness: 0.18,
      }),
      neonViolet: new THREE.MeshStandardMaterial({
        color: '#a855f7',
        emissive: '#a855f7',
        emissiveIntensity: 2.5,
        roughness: 0.16,
      }),
      neonAmber: new THREE.MeshStandardMaterial({
        color: '#ff9e2c',
        emissive: '#ff9e2c',
        emissiveIntensity: 2.1,
        roughness: 0.2,
      }),
      neonCyan: new THREE.MeshStandardMaterial({
        color: '#00f5d4',
        emissive: '#00f5d4',
        emissiveIntensity: 2.1,
        roughness: 0.18,
      }),
      darkSteel: new THREE.MeshPhysicalMaterial({
        color: '#10161c',
        roughness: 0.28,
        metalness: 0.88,
        clearcoat: this.highQuality ? 0.45 : 0.0,
        clearcoatRoughness: 0.2,
      }),
      brushedTitanium: new THREE.MeshPhysicalMaterial({
        color: '#222d36',
        roughness: 0.25,
        metalness: 0.92,
        clearcoat: this.highQuality ? 0.55 : 0.0,
        clearcoatRoughness: 0.16,
      }),
    };
  }

  regradeModelMaterial(mat) {
    // Strip pink/magenta/purple AI slop from imported GLBs into cohesive dark steel + phosphor green/teal/amber
    if (!mat) return;
    mat.envMapIntensity = 1.28;
    if (mat.emissive && mat.emissive.r + mat.emissive.g + mat.emissive.b > 0.05) {
      const hsl = {};
      mat.emissive.getHSL(hsl);
      if (hsl.h > 0.68 || hsl.h < 0.04) {
        mat.emissive.set('#00e65b');
        if (mat.color) mat.color.set('#00e65b');
        mat.emissiveIntensity = Math.min(mat.emissiveIntensity || 1.3, 1.7);
      } else if (hsl.h >= 0.48 && hsl.h <= 0.62) {
        mat.emissive.set('#18d4a8');
        if (mat.color) mat.color.set('#18d4a8');
        mat.emissiveIntensity = Math.min(mat.emissiveIntensity || 1.3, 1.6);
      } else {
        mat.emissiveIntensity = Math.min(mat.emissiveIntensity || 1.3, 1.7);
      }
    }
  }

  loadModel(url) {
    if (!this.modelCache.has(url)) {
      const promise = new Promise((resolve, reject) => {
        this.gltfLoader.load(
          url,
          (gltf) => {
            gltf.scene.traverse((node) => {
              if (node.isMesh) {
                node.castShadow = this.highQuality;
                node.receiveShadow = this.highQuality;
                if (Array.isArray(node.material)) {
                  node.material.forEach((m) => this.regradeModelMaterial(m));
                } else {
                  this.regradeModelMaterial(node.material);
                }
              }
            });
            resolve(gltf);
          },
          undefined,
          (err) => reject(err)
        );
      });
      this.modelCache.set(url, promise);
    }
    return this.modelCache.get(url);
  }

  async instantiateModel(url) {
    const gltf = await this.loadModel(url);
    const clone = gltf.scene.clone(true);
    const animNodes = [];
    clone.traverse((node) => {
      if (node.isMesh) {
        node.castShadow = this.highQuality;
        node.receiveShadow = this.highQuality;
      }
      if (node.name && node.name.startsWith('Anim_')) {
        animNodes.push({
          node,
          baseY: node.position.y,
          baseRotX: node.rotation.x,
          baseRotY: node.rotation.y,
          baseRotZ: node.rotation.z,
          kind: node.name,
        });
      }
    });
    return { scene: clone, animNodes };
  }

  loadSoldier(callback) {
    this.gltfLoader.load(soldierAsset, callback);
  }
}
