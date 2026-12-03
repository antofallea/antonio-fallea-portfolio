import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import soldierAsset from '../assets/soldier.glb?url';
import asphaltColor from '../assets/pbr/asphalt-color.jpg';
import asphaltNormal from '../assets/pbr/asphalt-normal.jpg';
import asphaltRoughness from '../assets/pbr/asphalt-roughness.jpg';

export class AssetManager {
  constructor(renderer, highQuality = true) {
    this.renderer = renderer;
    this.highQuality = highQuality;
    this.textureLoader = new THREE.TextureLoader();
    this.gltfLoader = new GLTFLoader();

    this.geometries = new Map();
    this.modelCache = new Map();
    this.materials = {};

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

  createArchitecturalTileTexture(baseHex, lineHex, tiles = 8, repeat = 16) {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);

    // Subtle stone grain
    const step = size / tiles;
    for (let y = 0; y < tiles; y++) {
      for (let x = 0; x < tiles; x++) {
        const shade = ((x * 37 + y * 91) % 7) - 3;
        ctx.fillStyle = shade > 0 ? `rgba(255,255,255,${shade * 0.012})` : `rgba(0,0,0,${-shade * 0.018})`;
        ctx.fillRect(x * step, y * step, step, step);
      }
    }

    // Crisp architectural grout lines
    ctx.strokeStyle = lineHex;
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
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 280;
    const ctx = c.getContext('2d');

    ctx.clearRect(0, 0, 1024, 280);

    // Frosted dark cyber-glass panel
    const grad = ctx.createLinearGradient(0, 0, 1024, 280);
    grad.addColorStop(0, 'rgba(6, 15, 30, 0.90)');
    grad.addColorStop(1, 'rgba(11, 24, 46, 0.84)');
    ctx.fillStyle = grad;
    this.roundRect(ctx, 16, 16, 992, 248, 22);
    ctx.fill();

    // Accent glowing border
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 6;
    this.roundRect(ctx, 16, 16, 992, 248, 22);
    ctx.stroke();

    // Top accent energy bar
    ctx.fillStyle = accentHex;
    ctx.fillRect(52, 16, 220, 8);

    // Index badge
    if (indexText) {
      ctx.font = '700 42px "DM Mono", monospace';
      ctx.fillStyle = accentHex;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(indexText, 56, 106);
    }

    // Main title
    ctx.font = '700 66px "Space Grotesk", sans-serif';
    ctx.fillStyle = '#f4faff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 520, 114);

    // Subtitle
    ctx.font = '500 32px "DM Mono", monospace';
    ctx.fillStyle = accentHex;
    ctx.fillText(subtitle.toUpperCase(), 520, 198);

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

    ctx.fillStyle = 'rgba(5, 12, 26, 0.94)';
    this.roundRect(ctx, 8, 8, 1008, 176, 14);
    ctx.fill();

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 6;
    this.roundRect(ctx, 8, 8, 1008, 176, 14);
    ctx.stroke();

    ctx.font = '700 62px "Space Grotesk", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 512, 74);

    ctx.font = '500 28px "DM Mono", monospace';
    ctx.fillStyle = accentHex;
    ctx.fillText(subtitle, 512, 138);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(this.renderer.capabilities.getMaxAnisotropy(), 8);
    return t;
  }

  roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  initMaterials() {
    const tileGround = this.createArchitecturalTileTexture('#0c1729', '#162945', 8, 22);
    const tilePlaza = this.createArchitecturalTileTexture('#122238', '#223e61', 6, 8);

    this.materials = {
      ground: new THREE.MeshStandardMaterial({
        color: '#b8d4ee',
        map: tileGround,
        roughness: 0.72,
        metalness: 0.14,
      }),
      plaza: new THREE.MeshStandardMaterial({
        color: '#c9e0f5',
        map: tilePlaza,
        roughness: 0.45,
        metalness: 0.28,
      }),
      sidewalk: new THREE.MeshStandardMaterial({
        color: '#1b2d45',
        roughness: 0.62,
        metalness: 0.20,
      }),
      curb: new THREE.MeshStandardMaterial({
        color: '#4f647d',
        roughness: 0.48,
        metalness: 0.45,
      }),
      asphalt: new THREE.MeshStandardMaterial({
        color: '#223247',
        roughness: 0.64,
        metalness: 0.15,
        map: this.surfaceTexture(asphaltColor, 14, 14, true),
        normalMap: this.highQuality ? this.surfaceTexture(asphaltNormal, 14, 14) : null,
        roughnessMap: this.highQuality ? this.surfaceTexture(asphaltRoughness, 14, 14) : null,
        normalScale: new THREE.Vector2(0.35, 0.35),
      }),
      lanePaint: new THREE.MeshStandardMaterial({
        color: '#d9f6ff',
        emissive: '#38bdf8',
        emissiveIntensity: 0.45,
        roughness: 0.4,
      }),
      neonCyan: new THREE.MeshStandardMaterial({
        color: '#00f0ff',
        emissive: '#00f0ff',
        emissiveIntensity: 2.2,
        roughness: 0.2,
      }),
      neonPink: new THREE.MeshStandardMaterial({
        color: '#ff2e97',
        emissive: '#ff2e97',
        emissiveIntensity: 2.2,
        roughness: 0.2,
      }),
      neonGold: new THREE.MeshStandardMaterial({
        color: '#ffb84d',
        emissive: '#ffb84d',
        emissiveIntensity: 2.0,
        roughness: 0.2,
      }),
    };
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
                if (node.material) {
                  node.material.envMapIntensity = 1.15;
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
