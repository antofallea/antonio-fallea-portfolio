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
    // Procedural rain-slicked puddle roughness map: dark low-roughness puddles (0.05) surrounded by damp tarmac (0.68)
    const size = 512;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');

    ctx.fillStyle = 'rgb(168, 168, 168)';
    ctx.fillRect(0, 0, size, size);

    // Damp asphalt grain
    for (let i = 0; i < 6500; i++) {
      const x = (i * 73) % size;
      const y = (i * 197 + Math.floor(i / 7) * 19) % size;
      const v = 128 + ((i * 31) % 68);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }

    // Organic mirror-wet rain puddles (very low roughness = sharp reflections!)
    const puddles = [
      [110, 120, 78, 52],
      [340, 165, 96, 60],
      [210, 355, 110, 68],
      [420, 410, 72, 48],
      [75, 430, 64, 42],
      [295, 65, 58, 36],
    ];
    for (const [px, py, rx, ry] of puddles) {
      const grad = ctx.createRadialGradient(px, py, 6, px, py, Math.max(rx, ry));
      grad.addColorStop(0, 'rgb(12, 12, 12)');
      grad.addColorStop(0.55, 'rgb(28, 28, 28)');
      grad.addColorStop(0.85, 'rgb(115, 115, 115)');
      grad.addColorStop(1, 'rgba(168, 168, 168, 0)');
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
          shade > 0 ? `rgba(255,255,255,${shade * 0.008})` : `rgba(0,0,0,${-shade * 0.016})`;
        ctx.fillRect(x * step, y * step, step, step);
      }
    }

    // Subtle weathered concrete aggregate noise
    for (let i = 0; i < 4200; i++) {
      const x = (i * 89) % size;
      const y = (i * 151) % size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(x, y, 2, 2);
    }

    // Expansion joint seams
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

  createHoloSignTexture(title, subtitle, accentHex, indexText = '') {
    // Authentic Watch Dogs / Tactical OSINT target bracket HUD plaque (sharp, matte carbon, CRT scanlines)
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 256;
    const ctx = c.getContext('2d');

    ctx.clearRect(0, 0, 1024, 256);

    // Matte dark carbon terminal panel
    ctx.fillStyle = 'rgba(6, 10, 12, 0.93)';
    ctx.fillRect(20, 20, 984, 216);

    // Subtle CRT horizontal scanlines
    ctx.fillStyle = 'rgba(0, 255, 102, 0.035)';
    for (let y = 24; y < 232; y += 6) {
      ctx.fillRect(20, y, 984, 2);
    }

    // Hairline technical border
    ctx.strokeStyle = 'rgba(180, 210, 195, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, 984, 216);

    // Crisp tactical L-bracket corners in accent color
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 6;
    const br = 34;
    const drawCorner = (x, y, dx, dy) => {
      ctx.beginPath();
      ctx.moveTo(x + dx * br, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + dy * br);
      ctx.stroke();
    };
    drawCorner(20, 20, 1, 1);
    drawCorner(1004, 20, -1, 1);
    drawCorner(20, 236, 1, -1);
    drawCorner(1004, 236, -1, -1);

    // Top-left status bar
    ctx.fillStyle = accentHex;
    ctx.fillRect(42, 42, 12, 12);
    ctx.font = '600 24px "DM Mono", monospace';
    ctx.fillStyle = accentHex;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`NODE_${indexText || 'HQ'} // ONLINE`, 66, 49);

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(180, 205, 195, 0.72)';
    ctx.fillText('[ PRESS E TO INSPECT ]', 980, 49);

    // Divider line
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(42, 74);
    ctx.lineTo(982, 74);
    ctx.stroke();

    // Main title
    ctx.font = '700 62px "Space Grotesk", sans-serif';
    ctx.fillStyle = '#eef5f1';
    ctx.textAlign = 'left';
    ctx.fillText(title, 44, 140);

    // Technical protocol footer
    ctx.font = '500 28px "DM Mono", monospace';
    ctx.fillStyle = accentHex;
    ctx.fillText(`> STACK: ${subtitle.toUpperCase()}`, 44, 200);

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

    // Left accent stripe
    ctx.fillStyle = accentHex;
    ctx.fillRect(8, 8, 14, 176);

    ctx.font = '700 54px "DM Mono", monospace';
    ctx.fillStyle = '#edf5f0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 518, 72);

    ctx.font = '500 25px "DM Mono", monospace';
    ctx.fillStyle = accentHex;
    ctx.fillText(`// ${subtitle}`, 518, 134);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(this.renderer.capabilities.getMaxAnisotropy(), 8);
    return t;
  }

  createLiveTerminalTexture(headerText, accentHex = '#00ff66') {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 320;
    const ctx = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;

    const logLines = [
      'root@citadel:~# wg show wg0',
      '  interface: wg0 | listening port: 51820',
      '  peer: 10.88.0.2/32  handshake: 4s ago',
      'root@citadel:~# virsh list --all',
      '  1  kali-pentest-lab   running  (10.66.66.10)',
      'root@citadel:~# ./chronoweave --bench wal',
      '  [OK] fsync WAL: 0.42ms | FAISS HNSW: 0.991',
      'root@citadel:~# iverilog ArchElab_RISC-TO.v',
      '  [OK] ALU_4bit + ControlUnit verified',
      'root@citadel:~# ipcs -m -s',
      '  [OK] System V SHM/SEM zero deadlocks',
      'root@citadel:~# lsblk -o NAME,SIZE,MOUNTPOINT',
      '  nvme0n1p3  371.2G  /run/media/XOS [ACTIVE]',
      'root@citadel:~# ss -tulpn | grep 8443',
      '  LISTEN  0.0.0.0:8443  vaultcloud-api',
      'root@citadel:~# git status --short',
      '  [CLEAN] 11 public repos verified @antofallea',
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

    // CRT scanlines
    ctx.fillStyle = 'rgba(0, 255, 102, 0.04)';
    for (let y = 0; y < canvas.height; y += 4) {
      ctx.fillRect(0, y, canvas.width, 1);
    }

    // Header bar
    ctx.fillStyle = 'rgba(0, 255, 102, 0.14)';
    ctx.fillRect(0, 0, canvas.width, 34);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);

    ctx.font = '700 15px "DM Mono", monospace';
    ctx.fillStyle = accentHex;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`● ${headerText}`, 14, 18);

    ctx.font = '500 13.5px "DM Mono", monospace';
    for (let i = 0; i < 11; i++) {
      const line = logLines[(offset + i) % logLines.length];
      ctx.fillStyle = line.startsWith('root@')
        ? '#e2f5e8'
        : line.includes('[OK]') || line.includes('[CLEAN]')
          ? accentHex
          : '#7fa890';
      ctx.fillText(line, 14, 54 + i * 23);
    }

    s.tex.needsUpdate = true;
  }

  updateTerminals(delta) {
    for (const s of this.terminalScreens) {
      s.accum += delta;
      if (s.accum >= 0.85) {
        s.accum = 0;
        s.offset = (s.offset + 1) % s.logLines.length;
        this.redrawTerminalScreen(s);
      }
    }
  }

  initMaterials() {
    const wetRoughness = this.createWetPuddleRoughnessTexture(18);
    const roadWetRoughness = this.createWetPuddleRoughnessTexture(14);
    const concreteGround = this.createBrutalistConcreteTexture('#0f1417', '#1a2228', 6, 24);
    const concretePlaza = this.createBrutalistConcreteTexture('#141b20', '#243038', 6, 8);

    this.materials = {
      ground: new THREE.MeshStandardMaterial({
        color: '#8899a4',
        map: concreteGround,
        roughnessMap: wetRoughness,
        roughness: 0.92,
        metalness: 0.22,
      }),
      plaza: new THREE.MeshStandardMaterial({
        color: '#9db0bc',
        map: concretePlaza,
        roughnessMap: roadWetRoughness,
        roughness: 0.78,
        metalness: 0.34,
      }),
      sidewalk: new THREE.MeshStandardMaterial({
        color: '#192126',
        roughnessMap: wetRoughness,
        roughness: 0.85,
        metalness: 0.18,
      }),
      curb: new THREE.MeshStandardMaterial({
        color: '#343f46',
        roughness: 0.62,
        metalness: 0.35,
      }),
      asphalt: new THREE.MeshStandardMaterial({
        color: '#20262b',
        roughness: 0.88,
        metalness: 0.28,
        map: this.surfaceTexture(asphaltColor, 14, 14, true),
        normalMap: this.highQuality ? this.surfaceTexture(asphaltNormal, 14, 14) : null,
        roughnessMap: roadWetRoughness,
        normalScale: new THREE.Vector2(0.42, 0.42),
      }),
      lanePaint: new THREE.MeshStandardMaterial({
        color: '#c9a24b',
        emissive: '#3d2a08',
        emissiveIntensity: 0.25,
        roughness: 0.55,
      }),
      neonGreen: new THREE.MeshStandardMaterial({
        color: '#00ff66',
        emissive: '#00ff66',
        emissiveIntensity: 1.9,
        roughness: 0.22,
      }),
      neonAmber: new THREE.MeshStandardMaterial({
        color: '#ff9e2c',
        emissive: '#ff9e2c',
        emissiveIntensity: 1.85,
        roughness: 0.25,
      }),
      neonCyan: new THREE.MeshStandardMaterial({
        color: '#22d3aa',
        emissive: '#22d3aa',
        emissiveIntensity: 1.65,
        roughness: 0.22,
      }),
      darkSteel: new THREE.MeshStandardMaterial({
        color: '#13191e',
        roughness: 0.34,
        metalness: 0.85,
      }),
    };
  }

  regradeModelMaterial(mat) {
    // Strip cheesy hot-pink / magenta / neon-purple AI slop from imported GLBs into realistic dark steel + phosphor green/amber
    if (!mat) return;
    mat.envMapIntensity = 1.05;
    if (mat.emissive && (mat.emissive.r + mat.emissive.g + mat.emissive.b) > 0.05) {
      const hsl = {};
      mat.emissive.getHSL(hsl);
      // Convert hot pink / magenta / purple hues (0.72..0.99) into crisp phosphor terminal green or amber
      if (hsl.h > 0.70 || hsl.h < 0.04) {
        mat.emissive.set('#00e65b');
        if (mat.color) mat.color.set('#00e65b');
        mat.emissiveIntensity = Math.min(mat.emissiveIntensity || 1.2, 1.45);
      } else if (hsl.h >= 0.48 && hsl.h <= 0.62) {
        // Tone down garish neon cyan into realistic cool tactical teal
        mat.emissive.set('#18c89e');
        if (mat.color) mat.color.set('#18c89e');
        mat.emissiveIntensity = Math.min(mat.emissiveIntensity || 1.2, 1.35);
      } else {
        mat.emissiveIntensity = Math.min(mat.emissiveIntensity || 1.2, 1.5);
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
