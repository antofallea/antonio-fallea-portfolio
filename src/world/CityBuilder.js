import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

const BASE = import.meta.env.BASE_URL || '/';

export class CityBuilder {
  constructor(scene, assetManager, highQuality = true) {
    this.scene = scene;
    this.assets = assetManager;
    this.highQuality = highQuality;

    this.world = new THREE.Group();
    this.scene.add(this.world);

    this.colliders = [];
    this.clickables = [];
    this.hubs = [];
    this.animatedObjects = [];
    this.roadCars = [];
    this.skyTraffic = [];
    this.drones = [];
    this.mistSprites = [];
    this.aviationBeacons = [];
    this.reflectorUniforms = null;
    this.dataMotes = null;
    this.particles = null;
    this.waypointMesh = null;
    this.highlightedHub = null;
  }

  addColliderCircle(x, z, radius) {
    this.colliders.push({ type: 'circle', x, z, r: radius });
  }

  addColliderBox(x, z, w, d) {
    this.colliders.push({ type: 'box', x, z, hw: w * 0.5 + 0.65, hd: d * 0.5 + 0.65 });
  }

  createMesh(geometry, mat, x = 0, y = 0, z = 0, parent = this.world) {
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = false;
    mesh.receiveShadow = this.highQuality;
    parent.add(mesh);
    return mesh;
  }

  box(w, h, d, x, y, z, mat, parent = this.world) {
    return this.createMesh(this.assets.getBoxGeometry(w, h, d), mat, x, y + h * 0.5, z, parent);
  }

  buildGroundAndRoads() {
    const ground = this.createMesh(
      this.assets.getPlaneGeometry(250, 250),
      this.assets.materials.ground
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;

    const addRoad = (w, d, x, z, withDashes = true) => {
      const horiz = w > d;
      const length = Math.max(w, d);
      const roadW = Math.min(w, d);

      this.box(w + 2.8, 0.08, d + 2.8, x, -0.04, z, this.assets.materials.sidewalk);
      this.box(w, 0.04, d, x, 0.01, z, this.assets.materials.asphalt);

      const inset = roadW * 0.5 + 0.22;
      if (horiz) {
        this.box(w, 0.14, 0.26, x, 0.0, z + inset, this.assets.materials.curb);
        this.box(w, 0.14, 0.26, x, 0.0, z - inset, this.assets.materials.curb);
      } else {
        this.box(0.26, 0.14, d, x + inset, 0.0, z, this.assets.materials.curb);
        this.box(0.26, 0.14, d, x - inset, 0.0, z, this.assets.materials.curb);
      }

      if (withDashes) {
        for (let p = -length * 0.5 + 2.6; p < length * 0.5 - 1.5; p += 5.2) {
          const dashX = horiz ? x + p : x;
          const dashZ = horiz ? z : z + p;
          if (Math.hypot(dashX, dashZ) < 12.2) continue;
          this.box(
            horiz ? 2.1 : 0.16,
            0.02,
            horiz ? 0.16 : 2.1,
            dashX,
            0.045,
            dashZ,
            this.assets.materials.lanePaint
          );
        }
      }
    };

    // Cardinal Grand Avenues
    addRoad(98, 7.6, 0, 0, true);
    addRoad(7.6, 98, 0, 0, true);

    // Outer Ring Boulevard (x = ±46, z = ±46)
    addRoad(98, 6.2, 0, -46, true);
    addRoad(98, 6.2, 0, 46, true);
    addRoad(6.2, 98, -46, 0, true);
    addRoad(6.2, 98, 46, 0, true);

    // Animated GLSL rain-ripple wet puddles scattered along avenues & monument approaches
    if (this.highQuality) {
      const puddleSpecs = [
        { x: -1.8, z: 10.5, rx: 3.4, rz: 2.2, rot: 0.2, tint: '#ff9b3d' },
        { x: 2.1, z: -10.8, rx: 3.8, rz: 2.5, rot: -0.4, tint: '#00ff66' },
        { x: -10.2, z: -20.5, rx: 4.0, rz: 2.6, rot: 0.35, tint: '#a855f7' },
        { x: 11.2, z: -1.6, rx: 3.2, rz: 2.1, rot: 0.6, tint: '#10f5a8' },
        { x: -11.5, z: 1.8, rx: 3.5, rz: 2.4, rot: -0.3, tint: '#ff9b3d' },
        { x: 1.6, z: 22.0, rx: 4.2, rz: 2.6, rot: 0.15, tint: '#38bdf8' },
        { x: -1.9, z: -22.5, rx: 4.0, rz: 2.5, rot: -0.25, tint: '#a855f7' },
        { x: 22.0, z: 1.4, rx: 3.8, rz: 2.3, rot: 0.5, tint: '#38bdf8' },
        { x: -22.0, z: -1.5, rx: 3.8, rz: 2.3, rot: -0.5, tint: '#f59e0b' },
        { x: 18.0, z: -18.5, rx: 3.6, rz: 2.6, rot: 0.9, tint: '#00ff66' },
        { x: -18.5, z: 17.5, rx: 3.6, rz: 2.4, rot: -0.8, tint: '#f59e0b' },
      ];
      for (const p of puddleSpecs) {
        const pMat = this.assets.createRainPuddleMaterial(p.tint);
        const puddle = new THREE.Mesh(new THREE.PlaneGeometry(p.rx * 2, p.rz * 2), pMat);
        puddle.rotation.x = -Math.PI / 2;
        puddle.rotation.z = p.rot;
        puddle.position.set(p.x, 0.068, p.z);
        this.world.add(puddle);
      }
    }

    // Concrete security bollards & amber markers around Central Plaza
    const bollardGeo = this.assets.getCylinderGeometry(0.14, 0.16, 0.92, 10);
    for (let i = 0; i < 20; i++) {
      const ang = (i / 20) * Math.PI * 2;
      if (Math.abs(Math.cos(ang)) > 0.94 || Math.abs(Math.sin(ang)) > 0.94) continue;
      const bx = Math.cos(ang) * 11.4;
      const bz = Math.sin(ang) * 11.4;
      const bollard = new THREE.Mesh(bollardGeo, this.assets.materials.darkSteel);
      bollard.position.set(bx, 0.46, bz);
      bollard.castShadow = this.highQuality;
      this.world.add(bollard);

      const cap = new THREE.Mesh(
        this.assets.getCylinderGeometry(0.11, 0.11, 0.05, 8),
        i % 3 === 0 ? this.assets.materials.neonViolet : this.assets.materials.neonAmber
      );
      cap.position.set(bx, 0.94, bz);
      this.world.add(cap);
    }

    // Central Roundabout Concrete Plaza
    const plazaDisc = this.createMesh(
      this.assets.getCylinderGeometry(11.6, 11.9, 0.14, 48),
      this.assets.materials.plaza,
      0,
      0.04,
      0
    );
    plazaDisc.receiveShadow = this.highQuality;

    // Real-time planar mirror wet-reflection glaze with live rain-ripple distortion over the Central Plaza
    if (this.highQuality) {
      const mirrorGeo = new THREE.CircleGeometry(11.12, 48);
      const wetReflectorShader = {
        name: 'WetPlazaReflectorShader',
        uniforms: {
          color: { value: null },
          tDiffuse: { value: null },
          textureMatrix: { value: null },
          uTime: { value: 0 },
        },
        vertexShader: `
          uniform mat4 textureMatrix;
          varying vec4 vProjUv;
          varying vec2 vLocalUv;
          void main() {
            vProjUv = textureMatrix * vec4(position, 1.0);
            vLocalUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 color;
          uniform sampler2D tDiffuse;
          uniform float uTime;
          varying vec4 vProjUv;
          varying vec2 vLocalUv;

          void main() {
            vec2 centered = vLocalUv * 2.0 - 1.0;
            float r = length(centered);
            float radialFade = smoothstep(1.0, 0.72, r);
            // Subtle raindrop shimmer perturbing the planar reflection UVs
            float waveA = sin(vLocalUv.x * 48.0 + uTime * 2.6) * cos(vLocalUv.y * 48.0 - uTime * 2.1);
            float waveB = sin((vLocalUv.x - vLocalUv.y) * 34.0 + uTime * 3.1);
            vec4 proj = vProjUv;
            proj.x += (waveA * 0.045 + waveB * 0.03) * proj.w * 0.14;
            proj.y += (waveB * 0.045 - waveA * 0.03) * proj.w * 0.14;

            vec4 refl = texture2DProj(tDiffuse, proj);
            vec3 wetTint = refl.rgb * color * 1.15;
            // Subtle rain sheen stronger in damp puddle patches
            float puddlePatch = 0.65 + 0.35 * sin(vLocalUv.x * 12.0 + 1.2) * cos(vLocalUv.y * 11.0 - 0.6);
            float alpha = radialFade * puddlePatch * 0.28;
            gl_FragColor = vec4(wetTint, alpha);
          }
        `,
      };

      const reflector = new Reflector(mirrorGeo, {
        clipBias: 0.004,
        textureWidth: 512,
        textureHeight: 512,
        color: 0x627c86,
        shader: wetReflectorShader,
      });
      reflector.rotation.x = -Math.PI / 2;
      reflector.position.y = 0.116;
      reflector.material.transparent = true;
      reflector.material.depthWrite = false;
      this.reflectorUniforms = reflector.material.uniforms;
      this.world.add(reflector);
    }

    // Restrained inlaid phosphor-green, violet & amber perimeter telemetry rings
    const ringOuter = new THREE.Mesh(
      new THREE.RingGeometry(11.16, 11.34, 64),
      new THREE.MeshBasicMaterial({ color: '#00ff66', transparent: true, opacity: 0.68, side: THREE.DoubleSide })
    );
    ringOuter.rotation.x = -Math.PI / 2;
    ringOuter.position.y = 0.125;
    this.world.add(ringOuter);

    const ringMid = new THREE.Mesh(
      new THREE.RingGeometry(8.92, 8.98, 64),
      new THREE.MeshBasicMaterial({ color: '#a855f7', transparent: true, opacity: 0.42, side: THREE.DoubleSide })
    );
    ringMid.rotation.x = -Math.PI / 2;
    ringMid.position.y = 0.125;
    this.world.add(ringMid);

    const ringInner = new THREE.Mesh(
      new THREE.RingGeometry(6.38, 6.48, 48),
      new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.56, side: THREE.DoubleSide })
    );
    ringInner.rotation.x = -Math.PI / 2;
    ringInner.position.y = 0.128;
    this.world.add(ringInner);

    // 4 Live-Updating Tactical Server Terminal Kiosks mounted facing each cardinal approach
    const meridianKioskLines = [
      'root@axiom:~# meridian lean-audit lean/PvsNP',
      '  [OK] 11 modules · 92/92 theorems verified',
      '  [OK] 0 sorry · 0 custom axioms (#print axioms)',
      '  ✓ BSWTradeoff.thm33 · CookLevin.3SAT',
      '  ✓ CircuitLowerBounds.PARITY (2^(n-1))',
      'root@axiom:~# meridian williams-bench -n 18',
      '  [OK] 6,009x speedup vs 2^18 · 0 mismatches',
      'root@axiom:~# meridian mcp --tools',
      '  [OK] 17 stdio tools · TensorBlock MCP INDEX',
      '  # Press [T] shell · [V] Netrunner Vision',
    ];
    const kioskSpecs = [
      { x: 0, z: 6.8, rotY: 0, label: 'TTY0 // MERIDIAN_LEAN4', color: '#a855f7', lines: meridianKioskLines },
      { x: 0, z: -6.8, rotY: Math.PI, label: 'TTY1 // NEXUS_ROUTER', color: '#00ff66', lines: null },
      { x: 6.8, z: 0, rotY: Math.PI / 2, label: 'TTY2 // VAULTCLOUD_WG0', color: '#38bdf8', lines: null },
      { x: -6.8, z: 0, rotY: -Math.PI / 2, label: 'TTY3 // CYBERDECK_KVM', color: '#f59e0b', lines: null },
    ];
    for (const k of kioskSpecs) {
      const kGroup = new THREE.Group();
      kGroup.position.set(k.x, 0.12, k.z);
      kGroup.rotation.y = k.rotY;

      const frame = new THREE.Mesh(this.assets.getBoxGeometry(2.6, 1.75, 0.24), this.assets.materials.darkSteel);
      frame.position.y = 1.45;
      frame.castShadow = this.highQuality;
      kGroup.add(frame);

      const post = new THREE.Mesh(this.assets.getBoxGeometry(0.32, 0.72, 0.22), this.assets.materials.darkSteel);
      post.position.y = 0.36;
      kGroup.add(post);

      const screenTex = this.assets.createLiveTerminalTexture(k.label, k.color, k.lines);
      const screen = new THREE.Mesh(
        this.assets.getPlaneGeometry(2.38, 1.48),
        new THREE.MeshBasicMaterial({ map: screenTex })
      );
      screen.position.set(0, 1.46, 0.13);
      kGroup.add(screen);

      this.world.add(kGroup);
    }
  }

  buildDataConduits(projects) {
    // Live GLSL fiber-optic network conduits inlaid from Central Citadel to every Flagship monument
    for (let i = 0; i < projects.length; i++) {
      const p = projects[i];
      const start = new THREE.Vector3(0, 0, 0);
      const end = new THREE.Vector3(p.position.x, 0, p.position.z);
      const dir = end.clone().sub(start);
      const totalLen = dir.length();
      if (totalLen < 12) continue;

      dir.normalize();
      const segStart = start.clone().addScaledVector(dir, 11.4);
      const segEnd = end.clone().addScaledVector(dir, -4.5);
      const segLen = segStart.distanceTo(segEnd);
      if (segLen < 2.0) continue;

      const mid = segStart.clone().add(segEnd).multiplyScalar(0.5);
      const yaw = Math.atan2(dir.x, dir.z);

      const mat = this.assets.createDataConduitMaterial(p.colorHex, 0.42 + (i % 3) * 0.14);
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.42, segLen), mat);
      strip.rotation.x = -Math.PI / 2;
      strip.rotation.z = -yaw;
      strip.position.set(mid.x, 0.085, mid.z);
      this.world.add(strip);
    }
  }

  buildSkyHolograms() {
    if (!this.highQuality) return;
    // Giant translucent cyber-noir holographic telemetry boards mounted high across the skyline
    const boards = [
      {
        x: -22,
        y: 23,
        z: -48,
        rotY: 0.22,
        w: 16,
        h: 8,
        header: 'SEC-02 // FORMAL KERNEL',
        title: 'MERIDIAN + AXIOM',
        lines: [
          '> LEAN 4.16.0 : 92/92 VERIFIED PROOFS (0 SORRY)',
          '> ENGINES     : 12 EXACT SYMBOLIC + MCTS PUCT',
          '> WILLIAMS    : 6,009x 3-SAT SPEEDUP (n=18)',
          '> MCP SERVER  : 17 STDIO TOOLS // INDEXED 4x',
        ],
        color: '#a855f7',
      },
      {
        x: 34,
        y: 24,
        z: -44,
        rotY: -0.42,
        w: 15,
        h: 7.5,
        header: 'SEC-01 // AI INFERENCE',
        title: 'NEXUS AI + CHRONOWEAVE',
        lines: [
          '> BUDGET ROUTER : -59.8% TOKENS · RUST/C++ FFI',
          '> RTX 4050 GPU  : 256 -> 16 BURST COALESCING',
          '> CHRONOWEAVE   : 0.979 TRUSTED@1 · 0.057ms',
          '> AWESOME-MCP   : MERGED (TENSORBLOCK/ABORDAGE)',
        ],
        color: '#00ff66',
      },
      {
        x: 46,
        y: 22,
        z: 24,
        rotY: -1.18,
        w: 14,
        h: 7,
        header: 'SEC-03 // CLOUD & VPN',
        title: 'VAULTCLOUD WG0',
        lines: [
          '> THROUGHPUT : 571 REQ/S · 30.7ms p50 LATENCY',
          '> WIREGUARD  : X25519 QR PEER PROVISIONING',
          '> STORAGE    : LIVE LSBLK HOT-MIGRATION',
          '> CLIENTS    : GHCR DOCKER · PWA · FLUTTER',
        ],
        color: '#38bdf8',
      },
      {
        x: -46,
        y: 22,
        z: 24,
        rotY: 1.18,
        w: 14,
        h: 7,
        header: 'SEC-04 // OFFSEC LAB',
        title: 'CYBERDECK KVM',
        lines: [
          '> HYPERVISOR : KALI KVM/QEMU · 10.66.66.0/24',
          '> DISPLAY    : 3D MATRIX ENGINE v3 (GTK4)',
          '> TELEMETRY  : GNOME SHELL 50 ESM LIVE HUD',
          '> ROLLBACK   : MAKE INSTALL / CLEAN UNINSTALL',
        ],
        color: '#f59e0b',
      },
    ];

    for (const b of boards) {
      const mat = this.assets.createSkyHoloMaterial(b.header, b.title, b.lines, b.color);
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(b.w, b.h), mat);
      mesh.position.set(b.x, b.y, b.z);
      mesh.rotation.y = b.rotY;
      this.world.add(mesh);
    }
  }

  registerAnimNodes(animNodes, phaseOffset = 0) {
    animNodes.forEach((entry, idx) => {
      this.animatedObjects.push({ ...entry, phase: phaseOffset + idx * 0.85 });
    });
  }

  createBillboardLabel(title, subtitle, accentHex, indexText = '', signalText = '', yHeight = 8.4) {
    const tex = this.assets.createHoloSignTexture(title, subtitle, accentHex, indexText, signalText);
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(6.7, 1.96, 1);
    sprite.position.set(0, yHeight, 0);
    return sprite;
  }

  async buildCentralMonolith() {
    const { scene: monolith, animNodes } = await this.assets.instantiateModel(
      `${BASE}models/hq_monolith.glb`
    );
    monolith.position.set(0, 0.1, 0);
    this.world.add(monolith);
    this.registerAnimNodes(animNodes, 0.0);
    this.addColliderCircle(0, 0, 5.4);
  }

  async buildDistrictGates() {
    const gateSpecs = [
      { x: 0, z: -15.5, rotY: 0, title: 'SEC-01 // NORTH', sub: 'MERIDIAN LEAN 4 · NEXUS AI · CHRONOWEAVE', color: '#a855f7' },
      { x: 0, z: 15.5, rotY: Math.PI, title: 'SEC-02 // SOUTH', sub: 'VAULTCLOUD · CYBERDECK · CITADEL', color: '#38bdf8' },
      { x: 15.5, z: 0, rotY: -Math.PI / 2, title: 'SEC-03 // EAST', sub: 'AI INFERENCE · CLOUD & VPN', color: '#10f5a8' },
      { x: -15.5, z: 0, rotY: Math.PI / 2, title: 'SEC-04 // WEST', sub: 'FORMAL VERIFICATION · OFFSEC KVM', color: '#f59e0b' },
    ];

    for (const g of gateSpecs) {
      const { scene: arch } = await this.assets.instantiateModel(`${BASE}models/arch_gate.glb`);
      const group = new THREE.Group();
      group.position.set(g.x, 0, g.z);
      group.rotation.y = g.rotY;
      group.add(arch);

      const bannerTex = this.assets.createGateBannerTexture(g.title, g.sub, g.color);
      const bannerMat = new THREE.MeshBasicMaterial({ map: bannerTex, transparent: true });
      const frontBanner = new THREE.Mesh(this.assets.getPlaneGeometry(6.8, 1.28), bannerMat);
      frontBanner.position.set(0, 6.55, 0.65);
      group.add(frontBanner);

      const backBanner = new THREE.Mesh(this.assets.getPlaneGeometry(6.8, 1.28), bannerMat);
      backBanner.position.set(0, 6.55, -0.65);
      backBanner.rotation.y = Math.PI;
      group.add(backBanner);

      this.world.add(group);
    }
  }

  buildProceduralMonument(kind) {
    const root = new THREE.Group();
    const animNodes = [];

    const obsidianMat = new THREE.MeshPhysicalMaterial({
      color: '#0c1218',
      roughness: 0.22,
      metalness: 0.88,
      clearcoat: this.highQuality ? 0.65 : 0.0,
      clearcoatRoughness: 0.14,
    });
    const titaniumMat = new THREE.MeshPhysicalMaterial({
      color: '#24303c',
      roughness: 0.24,
      metalness: 0.94,
      clearcoat: this.highQuality ? 0.72 : 0.0,
      clearcoatRoughness: 0.12,
    });

    const registerAnim = (node, name) => {
      node.name = name;
      animNodes.push({
        node,
        baseY: node.position.y,
        baseRotX: node.rotation.x,
        baseRotY: node.rotation.y,
        baseRotZ: node.rotation.z,
        kind: name,
      });
    };

    if (kind === 'meridian') {
      // CROWN JEWEL: MERIDIAN + AXIOM — 12-Engine Altar + Iridescent Lean 4 Kernel + Triple Meridian Astrolabe + 12 Theorem Shards
      const neonViolet = new THREE.MeshStandardMaterial({
        color: '#a855f7',
        emissive: '#a855f7',
        emissiveIntensity: 3.0,
        roughness: 0.12,
      });
      const neonCyan = new THREE.MeshStandardMaterial({
        color: '#00f5d4',
        emissive: '#00f5d4',
        emissiveIntensity: 2.7,
        roughness: 0.14,
      });
      const neonEmerald = new THREE.MeshStandardMaterial({
        color: '#00ff66',
        emissive: '#00ff66',
        emissiveIntensity: 2.4,
        roughness: 0.16,
      });
      const crystalViolet = new THREE.MeshPhysicalMaterial({
        color: '#2e1065',
        emissive: '#7c3aed',
        emissiveIntensity: 1.35,
        roughness: 0.05,
        metalness: 0.25,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        iridescence: this.highQuality ? 0.85 : 0.0,
        transparent: true,
        opacity: 0.88,
      });

      // Stepped 12-sided altar (12 exact engines)
      const base1 = new THREE.Mesh(new THREE.CylinderGeometry(3.65, 4.05, 0.44, 12), obsidianMat);
      base1.position.y = 0.22;
      root.add(base1);
      const base2 = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 3.1, 0.4, 12), titaniumMat);
      base2.position.y = 0.64;
      root.add(base2);

      const trimV = new THREE.Mesh(new THREE.TorusGeometry(3.22, 0.06, 10, 12), neonViolet);
      trimV.rotation.x = Math.PI / 2;
      trimV.position.y = 0.47;
      root.add(trimV);

      const trimC = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.042, 10, 12), neonCyan);
      trimC.rotation.x = Math.PI / 2;
      trimC.position.y = 0.86;
      root.add(trimC);

      // 12 illuminated exact-engine indicator nodes around the stepped altar
      for (let e = 0; e < 12; e++) {
        const ang = (e / 12) * Math.PI * 2;
        const nodeMat = e % 3 === 0 ? neonViolet : e % 3 === 1 ? neonCyan : neonEmerald;
        const node = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.14), nodeMat);
        node.position.set(Math.cos(ang) * 3.45, 0.56, Math.sin(ang) * 3.45);
        node.rotation.y = -ang;
        root.add(node);
      }

      // 6 angular armored axiomatic pylons with vertical energy conduits
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.8, 0.48), obsidianMat);
        pillar.position.set(Math.cos(ang) * 2.85, 2.2, Math.sin(ang) * 2.85);
        pillar.rotation.y = -ang;
        root.add(pillar);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.52, 0.42), titaniumMat);
        cap.position.set(Math.cos(ang) * 2.66, 4.25, Math.sin(ang) * 2.66);
        cap.rotation.y = -ang;
        root.add(cap);

        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(0.065, 2.9, 0.065),
          i % 2 === 0 ? neonViolet : neonCyan
        );
        strip.position.set(Math.cos(ang) * 2.55, 2.25, Math.sin(ang) * 2.55);
        root.add(strip);
      }

      // Central levitating refractive Lean 4 Formal Kernel Core
      const coreGroup = new THREE.Group();
      coreGroup.position.y = 4.35;
      const outerDodec = new THREE.Mesh(new THREE.DodecahedronGeometry(1.26, 0), crystalViolet);
      coreGroup.add(outerDodec);
      const innerOct = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), neonCyan);
      coreGroup.add(innerOct);
      const wireCage = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.DodecahedronGeometry(1.36, 0)),
        new THREE.LineBasicMaterial({ color: '#d8b4fe' })
      );
      coreGroup.add(wireCage);
      root.add(coreGroup);
      registerAnim(coreGroup, 'Anim_Float_Meridian');

      // Triple orthogonal Astrolabe / Meridian gyroscopic rings
      const ringA = new THREE.Mesh(new THREE.TorusGeometry(2.26, 0.095, 14, 56), titaniumMat);
      ringA.position.y = 4.35;
      ringA.rotation.set(Math.PI / 3, 0.2, 0.4);
      ringA.add(new THREE.Mesh(new THREE.TorusGeometry(2.26, 0.038, 8, 56), neonViolet));
      root.add(ringA);
      registerAnim(ringA, 'Anim_RingA_Meridian');

      const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.92, 0.085, 14, 56), obsidianMat);
      ringB.position.y = 4.35;
      ringB.rotation.set(-Math.PI / 3, -0.3, 0.3);
      ringB.add(new THREE.Mesh(new THREE.TorusGeometry(1.92, 0.034, 8, 56), neonCyan));
      root.add(ringB);
      registerAnim(ringB, 'Anim_RingB_Meridian');

      const ringC = new THREE.Mesh(new THREE.TorusGeometry(1.58, 0.04, 10, 48), neonEmerald);
      ringC.position.y = 4.35;
      ringC.rotation.set(0.25, 0.8, -0.65);
      root.add(ringC);
      registerAnim(ringC, 'Anim_Spin_MeridianRingC');

      // Orbiting constellation of 12 translucent Theorem Shards (representing the 92 verified theorems)
      const shardOrbit = new THREE.Group();
      shardOrbit.position.y = 5.9;
      for (let s = 0; s < 12; s++) {
        const ang = (s / 12) * Math.PI * 2;
        const r = 1.65 + (s % 2) * 0.42;
        const shard = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.16, 0),
          s % 2 === 0 ? neonCyan : neonViolet
        );
        shard.scale.set(0.65, 1.55, 0.65);
        shard.position.set(Math.cos(ang) * r, Math.sin(s * 1.4) * 0.38, Math.sin(ang) * r);
        shardOrbit.add(shard);
      }
      root.add(shardOrbit);
      registerAnim(shardOrbit, 'Anim_Spin_Theorems');

      // Subtle holographic upward proof-tree projection cone
      const proofCone = new THREE.Mesh(
        new THREE.ConeGeometry(1.75, 2.5, 6, 1, true),
        new THREE.MeshBasicMaterial({
          color: '#a855f7',
          wireframe: true,
          transparent: true,
          opacity: 0.28,
        })
      );
      proofCone.position.y = 6.2;
      proofCone.rotation.x = Math.PI;
      root.add(proofCone);
      registerAnim(proofCone, 'Anim_Spin_ProofTree');

      // Dedicated front-mounted Lean 4 live kernel readout console
      const leanLines = [
        'root@meridian:~# axiom verify lean/PvsNP',
        '  ✓ Foundations.lean        (20 theorems)',
        '  ✓ CircuitLowerBounds.lean (9 · PARITY 2^n)',
        '  ✓ CookLevin.lean          (3 · 3-SAT)',
        '  ✓ BSWTradeoff.lean        (9 · Thm 3.3)',
        '  ✓ WilliamsMethod.lean     (7 · branchSAT)',
        '  ✓ Barriers.lean           (7 · BGS/RR/AW)',
        '  [OK] 92/92 VERIFIED · 0 sorry · 0 axioms',
        '  [OK] 17 MCP TOOLS · TENSORBLOCK INDEXED',
      ];
      const consoleTex = this.assets.createLiveTerminalTexture('AXIOM // LEAN 4.16.0', '#a855f7', leanLines);
      const consoleStand = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.15, 0.16), obsidianMat);
      consoleStand.position.set(0, 1.15, 3.72);
      consoleStand.rotation.x = -0.22;
      root.add(consoleStand);
      const consoleScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(1.56, 0.98),
        new THREE.MeshBasicMaterial({ map: consoleTex })
      );
      consoleScreen.position.set(0, 1.16, 3.81);
      consoleScreen.rotation.x = -0.22;
      root.add(consoleScreen);
    } else if (kind === 'nexus') {
      // NEXUS AI: Stepped Hexagonal Obsidian Router Core + Faceted Glass Neural Icosahedron + Dual Gyro Rings + Compute Blades
      const neonEmerald = new THREE.MeshStandardMaterial({
        color: '#00ff66',
        emissive: '#00ff66',
        emissiveIntensity: 2.7,
        roughness: 0.14,
      });
      const neonAmber = new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        emissive: '#f59e0b',
        emissiveIntensity: 2.4,
        roughness: 0.16,
      });
      const smokedGlassMat = new THREE.MeshPhysicalMaterial({
        color: '#102820',
        emissive: '#00c853',
        emissiveIntensity: 1.0,
        roughness: 0.05,
        metalness: 0.32,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.86,
      });

      const base1 = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.85, 0.44, 6), obsidianMat);
      base1.position.y = 0.22;
      root.add(base1);
      const base2 = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.95, 0.38, 6), titaniumMat);
      base2.position.y = 0.63;
      root.add(base2);

      const trimEmerald = new THREE.Mesh(new THREE.TorusGeometry(3.08, 0.055, 10, 6), neonEmerald);
      trimEmerald.rotation.x = Math.PI / 2;
      trimEmerald.position.y = 0.46;
      root.add(trimEmerald);

      const trimAmber = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.04, 10, 6), neonAmber);
      trimAmber.rotation.x = Math.PI / 2;
      trimAmber.position.y = 0.84;
      root.add(trimAmber);

      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.6, 0.62), obsidianMat);
        pylon.position.set(Math.cos(ang) * 2.7, 2.1, Math.sin(ang) * 2.7);
        pylon.rotation.y = -ang;
        root.add(pylon);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.55, 0.48), titaniumMat);
        cap.position.set(Math.cos(ang) * 2.52, 4.05, Math.sin(ang) * 2.52);
        cap.rotation.y = -ang;
        root.add(cap);

        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(0.07, 2.6, 0.07),
          i % 2 === 0 ? neonEmerald : neonAmber
        );
        blade.position.set(Math.cos(ang) * 2.38, 2.15, Math.sin(ang) * 2.38);
        root.add(blade);
      }

      const coreGroup = new THREE.Group();
      coreGroup.position.y = 4.0;
      const outerIco = new THREE.Mesh(new THREE.IcosahedronGeometry(1.22, 0), smokedGlassMat);
      coreGroup.add(outerIco);
      const innerCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), neonAmber);
      coreGroup.add(innerCore);
      const wireCage = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.28, 0)),
        new THREE.LineBasicMaterial({ color: '#00ff66' })
      );
      coreGroup.add(wireCage);
      root.add(coreGroup);
      registerAnim(coreGroup, 'Anim_Float_Nexus');

      const gyroA = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.11, 14, 48), titaniumMat);
      gyroA.position.y = 4.0;
      gyroA.rotation.set(0.68, 0.25, 0.35);
      gyroA.add(new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.038, 8, 48), neonEmerald));
      root.add(gyroA);
      registerAnim(gyroA, 'Anim_RingA_Nexus');

      const gyroB = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.09, 14, 48), obsidianMat);
      gyroB.position.y = 4.0;
      gyroB.rotation.set(-0.72, 0.35, -0.45);
      gyroB.add(new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.032, 8, 48), neonAmber));
      root.add(gyroB);
      registerAnim(gyroB, 'Anim_RingB_Nexus');

      const bladeOrbit = new THREE.Group();
      bladeOrbit.position.y = 5.65;
      for (let b = 0; b < 3; b++) {
        const ang = (b / 3) * Math.PI * 2;
        const bladeCard = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 0.42), titaniumMat);
        bladeCard.position.set(Math.cos(ang) * 1.45, 0, Math.sin(ang) * 1.45);
        bladeCard.rotation.y = -ang;
        bladeCard.rotation.z = 0.35;
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.04, 0.05), neonEmerald);
        strip.position.set(0, 0.07, 0.18);
        bladeCard.add(strip);
        bladeOrbit.add(bladeCard);
      }
      root.add(bladeOrbit);
      registerAnim(bladeOrbit, 'Anim_Spin_Blades');
    } else if (kind === 'vaultcloud') {
      const neonBlue = new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#38bdf8',
        emissiveIntensity: 2.7,
        roughness: 0.15,
      });
      const crystalMat = new THREE.MeshPhysicalMaterial({
        color: '#60a5fa',
        emissive: '#1d4ed8',
        emissiveIntensity: 1.55,
        roughness: 0.06,
        metalness: 0.25,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.88,
      });

      const base1 = new THREE.Mesh(new THREE.CylinderGeometry(3.35, 3.7, 0.42, 6), obsidianMat);
      base1.position.y = 0.21;
      root.add(base1);
      const base2 = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.85, 0.38, 6), titaniumMat);
      base2.position.y = 0.6;
      root.add(base2);
      const neonBaseRing = new THREE.Mesh(new THREE.TorusGeometry(2.95, 0.06, 10, 6), neonBlue);
      neonBaseRing.rotation.x = Math.PI / 2;
      neonBaseRing.position.y = 0.44;
      root.add(neonBaseRing);

      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.36, 2.7, 0.52), obsidianMat);
        pylon.position.set(Math.cos(ang) * 2.35, 1.85, Math.sin(ang) * 2.35);
        pylon.rotation.y = -ang;
        root.add(pylon);

        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.1, 0.08), neonBlue);
        strip.position.set(Math.cos(ang) * 2.14, 1.9, Math.sin(ang) * 2.14);
        root.add(strip);
      }

      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.18, 0), crystalMat);
      crystal.scale.set(0.85, 1.45, 0.85);
      crystal.position.y = 3.85;
      root.add(crystal);
      registerAnim(crystal, 'Anim_Float_Cloud');

      const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.085, 14, 48), neonBlue);
      ringA.position.y = 3.85;
      ringA.rotation.set(0.65, 0.2, 0.45);
      root.add(ringA);
      registerAnim(ringA, 'Anim_RingA_WG');

      const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.065, 14, 48), titaniumMat);
      ringB.position.y = 3.85;
      ringB.rotation.set(-0.7, 0.4, -0.5);
      root.add(ringB);
      registerAnim(ringB, 'Anim_RingB_WG');

      const diskOrbit = new THREE.Group();
      diskOrbit.position.y = 4.65;
      for (let d = 0; d < 3; d++) {
        const angle = (d / 3) * Math.PI * 2;
        const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.14, 24), titaniumMat);
        platter.position.set(Math.cos(angle) * 2.15, (d - 1) * 0.45, Math.sin(angle) * 2.15);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.03, 8, 24), neonBlue);
        rim.rotation.x = Math.PI / 2;
        platter.add(rim);
        diskOrbit.add(platter);
      }
      root.add(diskOrbit);
      registerAnim(diskOrbit, 'Anim_Spin_Disks');
    } else {
      const neonGreen = new THREE.MeshStandardMaterial({
        color: '#00ff41',
        emissive: '#00ff41',
        emissiveIntensity: 2.8,
        roughness: 0.14,
      });
      const neonAmber = new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        emissive: '#f59e0b',
        emissiveIntensity: 2.4,
        roughness: 0.16,
      });
      const coreCubeMat = new THREE.MeshPhysicalMaterial({
        color: '#071a12',
        emissive: '#00c835',
        emissiveIntensity: 0.85,
        roughness: 0.1,
        metalness: 0.85,
        clearcoat: 1.0,
      });

      const base1 = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.75, 0.42, 8), obsidianMat);
      base1.position.y = 0.21;
      root.add(base1);
      const base2 = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.85, 0.36, 8), titaniumMat);
      base2.position.y = 0.58;
      root.add(base2);
      const baseRing = new THREE.Mesh(new THREE.TorusGeometry(2.95, 0.06, 10, 8), neonGreen);
      baseRing.rotation.x = Math.PI / 2;
      baseRing.position.y = 0.45;
      root.add(baseRing);

      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2;
        const spire = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.4, 0.56), obsidianMat);
        spire.position.set(Math.cos(ang) * 2.55, 2.2, Math.sin(ang) * 2.55);
        spire.rotation.y = -ang;
        root.add(spire);

        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 2.8, 0.08),
          i % 2 === 0 ? neonGreen : neonAmber
        );
        blade.position.set(Math.cos(ang) * 2.3, 2.3, Math.sin(ang) * 2.3);
        root.add(blade);
      }

      const coreGroup = new THREE.Group();
      coreGroup.position.y = 3.9;
      coreGroup.rotation.set(0.55, 0.45, 0.35);
      const cube = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.45, 1.45), coreCubeMat);
      coreGroup.add(cube);
      const wire = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(1.56, 1.56, 1.56)),
        new THREE.LineBasicMaterial({ color: '#00ff41' })
      );
      coreGroup.add(wire);
      root.add(coreGroup);
      registerAnim(coreGroup, 'Anim_Float_Deck');

      const armorRing = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.14, 12, 36), titaniumMat);
      armorRing.position.y = 3.9;
      armorRing.rotation.set(0.85, 0.25, 0.2);
      armorRing.add(new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.045, 8, 36), neonGreen));
      root.add(armorRing);
      registerAnim(armorRing, 'Anim_RingA_KVM');

      const radarRing = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.04, 10, 48), neonAmber);
      radarRing.position.y = 3.9;
      radarRing.rotation.set(-0.6, 0.3, -0.4);
      root.add(radarRing);
      registerAnim(radarRing, 'Anim_RingB_Radar');
    }

    root.traverse((node) => {
      if (node.isMesh) {
        node.castShadow = this.highQuality;
        node.receiveShadow = this.highQuality;
      }
    });
    return { scene: root, animNodes };
  }

  async buildProjectPavilion(project, idx) {
    const group = new THREE.Group();
    group.position.copy(project.position);

    const angleToCenter = Math.atan2(-project.position.x, -project.position.z);
    const modelWrap = new THREE.Group();
    modelWrap.rotation.y = angleToCenter;
    group.add(modelWrap);

    const { scene: model, animNodes } = project.procedural
      ? this.buildProceduralMonument(project.procedural)
      : await this.assets.instantiateModel(project.model);
    modelWrap.add(model);
    this.registerAnimNodes(animNodes, idx * 1.15);

    const groundRing = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 4.5, 48),
      new THREE.MeshBasicMaterial({
        color: project.color,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    groundRing.rotation.x = -Math.PI / 2;
    groundRing.position.y = 0.05;
    group.add(groundRing);

    const beam = new THREE.Mesh(
      this.assets.getCylinderGeometry(0.16, 1.15, 24, 16, true),
      new THREE.MeshBasicMaterial({
        color: project.color,
        transparent: true,
        opacity: 0.085,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beam.position.y = 12.0;
    group.add(beam);

    const label = this.createBillboardLabel(
      project.short,
      project.primaryLang,
      project.colorHex,
      project.index,
      project.holoSignal || '',
      project.procedural === 'meridian' ? 9.3 : 8.7
    );
    group.add(label);

    const hitMesh = new THREE.Mesh(
      this.assets.getCylinderGeometry(4.4, 4.4, 9.0, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 4.5;
    hitMesh.userData = { targetPlace: project, hubGroup: group };
    group.add(hitMesh);
    this.clickables.push(hitMesh);

    if (this.highQuality) {
      const pLight = new THREE.PointLight(project.color, 6.8, 20, 2);
      pLight.position.set(0, 5.6, 0);
      group.add(pLight);
    }

    group.userData = { project, groundRing, beam, label, visited: false };
    this.hubs.push(group);
    this.world.add(group);
    this.addColliderCircle(project.position.x, project.position.z, 4.1);
  }

  async buildInfoPavilion(infoPlace) {
    const group = new THREE.Group();
    group.position.copy(infoPlace.position);

    const modelWrap = new THREE.Group();
    modelWrap.rotation.y = Math.atan2(-infoPlace.position.x, -infoPlace.position.z);
    group.add(modelWrap);

    const { scene: model, animNodes } = await this.assets.instantiateModel(infoPlace.model);
    modelWrap.add(model);
    this.registerAnimNodes(animNodes, 4.2);

    const groundRing = new THREE.Mesh(
      new THREE.RingGeometry(4.1, 4.38, 48),
      new THREE.MeshBasicMaterial({
        color: infoPlace.color,
        transparent: true,
        opacity: 0.74,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    groundRing.rotation.x = -Math.PI / 2;
    groundRing.position.y = 0.05;
    group.add(groundRing);

    const label = this.createBillboardLabel(
      'WHOAMI // ANTONIO',
      'CS · OS TA · AI',
      infoPlace.colorHex,
      'HQ',
      'CV + LINKS',
      7.6
    );
    group.add(label);

    const hitMesh = new THREE.Mesh(
      this.assets.getCylinderGeometry(4.2, 4.2, 7.2, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 3.6;
    hitMesh.userData = { targetPlace: infoPlace, hubGroup: group };
    group.add(hitMesh);
    this.clickables.push(hitMesh);

    if (this.highQuality) {
      const light = new THREE.PointLight('#f59e0b', 5.2, 16, 2);
      light.position.set(0, 4.8, 0);
      group.add(light);
    }

    group.userData = { project: infoPlace, groundRing, beam: null, label };
    this.hubs.push(group);
    this.world.add(group);
    this.addColliderCircle(infoPlace.position.x, infoPlace.position.z, 3.85);
  }

  buildArchiveVault(vaultPlace) {
    const group = new THREE.Group();
    group.position.copy(vaultPlace.position);

    const angleToCenter = Math.atan2(-vaultPlace.position.x, -vaultPlace.position.z);
    const bunker = new THREE.Group();
    bunker.rotation.y = angleToCenter;
    group.add(bunker);

    const pad = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.24, 4.6), this.assets.materials.darkSteel);
    pad.position.y = 0.12;
    pad.receiveShadow = this.highQuality;
    bunker.add(pad);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.1, 0.45), this.assets.materials.darkSteel);
    backWall.position.set(0, 1.65, -1.75);
    backWall.castShadow = this.highQuality;
    bunker.add(backWall);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.28, 3.6), this.assets.materials.brushedTitanium);
    roof.position.set(0, 3.25, -0.35);
    roof.castShadow = this.highQuality;
    bunker.add(roof);

    for (const sx of [-2.45, 2.45]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.1, 3.4), this.assets.materials.darkSteel);
      wing.position.set(sx, 1.65, -0.35);
      wing.castShadow = this.highQuality;
      bunker.add(wing);
    }

    const archiveLines = [
      'root@sec99:~# mount /var/archive/unito',
      '  [OK] archive vault mounted (read-only)',
      '  A1  RISC-TO-Architecture-Processor (Verilog)',
      '  A2  Cafeteria-System-V-IPC (C / Linux)',
      '  A3  DB-Linking-Park-Project (PostgreSQL)',
      '  A4  TWEB-project / OraPerOra (React + Java)',
      '  A5  VueWebSite-With-Vuex (Vue 3 / Vuex 4)',
      '  A6  ELO-Clan-War-Discord-BOT (Node.js)',
      '  # Press [E] to open restricted archive',
    ];
    const screenTex = this.assets.createLiveTerminalTexture('SEC-99 // /VAR/ARCHIVE', '#f59e0b', archiveLines);
    const screen = new THREE.Mesh(
      this.assets.getPlaneGeometry(3.2, 1.95),
      new THREE.MeshBasicMaterial({ map: screenTex })
    );
    screen.position.set(0, 1.75, -1.48);
    bunker.add(screen);

    const groundRing = new THREE.Mesh(
      new THREE.RingGeometry(3.45, 3.65, 32),
      new THREE.MeshBasicMaterial({
        color: '#f59e0b',
        transparent: true,
        opacity: 0.36,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    groundRing.rotation.x = -Math.PI / 2;
    groundRing.position.y = 0.05;
    group.add(groundRing);

    const label = this.createBillboardLabel(
      '/VAR/ARCHIVE',
      'UNITO & LEGACY VAULT',
      '#f59e0b',
      '99',
      '6 ARCHIVED',
      5.1
    );
    label.scale.set(4.8, 1.4, 1);
    group.add(label);

    const hitMesh = new THREE.Mesh(
      this.assets.getCylinderGeometry(3.6, 3.6, 4.6, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 2.3;
    hitMesh.userData = { targetPlace: vaultPlace, hubGroup: group };
    group.add(hitMesh);
    this.clickables.push(hitMesh);

    group.userData = { project: vaultPlace, groundRing, beam: null, label };
    this.hubs.push(group);
    this.world.add(group);
    this.addColliderCircle(vaultPlace.position.x, vaultPlace.position.z, 3.2);
  }

  async buildArchitecturalSkyline() {
    // Carefully spaced interior brutalist towers — guaranteed clear sightlines for all 7 flagships (incl. MERIDIAN at -14,-26)
    const interiorTowers = [
      { x: 13, z: -38, model: 'city_tower_a.glb', scale: [1.05, 1.15, 1.05], rot: 0, w: 6.8, d: 6.8 },
      { x: 37, z: -36, model: 'city_tower_b.glb', scale: [1.08, 1.24, 1.08], rot: Math.PI / 2, w: 6.8, d: 6.2 },
      { x: -1, z: -40, model: 'city_tower_b.glb', scale: [1.02, 1.22, 1.02], rot: 0, w: 6.4, d: 5.8 },
      { x: -38, z: -10, model: 'city_tower_a.glb', scale: [1.02, 1.12, 1.02], rot: Math.PI, w: 6.8, d: 6.8 },
      { x: 13, z: 36, model: 'city_tower_b.glb', scale: [1.08, 1.20, 1.08], rot: Math.PI, w: 6.8, d: 6.0 },
      { x: 37, z: 36, model: 'city_tower_a.glb', scale: [1.06, 1.22, 1.06], rot: -Math.PI / 2, w: 7.0, d: 7.0 },
      { x: 37, z: 11, model: 'city_tower_b.glb', scale: [0.94, 0.98, 0.94], rot: Math.PI / 2, w: 5.8, d: 5.2 },
      { x: -13, z: 36, model: 'city_tower_a.glb', scale: [1.04, 1.16, 1.04], rot: 0, w: 7.0, d: 7.0 },
      { x: -37, z: 36, model: 'city_tower_b.glb', scale: [1.06, 1.22, 1.06], rot: Math.PI / 2, w: 6.6, d: 6.0 },
      { x: -37, z: 11, model: 'city_tower_a.glb', scale: [0.96, 1.06, 0.96], rot: Math.PI, w: 6.4, d: 6.4 },
    ];

    const beaconGeo = new THREE.SphereGeometry(0.24, 8, 8);
    for (let idx = 0; idx < interiorTowers.length; idx++) {
      const t = interiorTowers[idx];
      const { scene: tower } = await this.assets.instantiateModel(`${BASE}models/${t.model}`);
      tower.position.set(t.x, 0, t.z);
      tower.scale.set(...t.scale);
      tower.rotation.y = t.rot;
      this.world.add(tower);
      this.addColliderBox(t.x, t.z, t.w, t.d);

      if (this.highQuality && idx % 2 === 0) {
        const box = new THREE.Box3().setFromObject(tower);
        const beaconMat = new THREE.MeshBasicMaterial({ color: '#ff5232', transparent: true, opacity: 0.9 });
        const beacon = new THREE.Mesh(beaconGeo, beaconMat);
        beacon.position.set(t.x, box.max.y + 0.35, t.z);
        this.world.add(beacon);
        this.aviationBeacons.push({ mesh: beacon, phase: idx * 1.3 });
      }
    }

    // 360-degree Outer Metropolis Megastructure Skyline Ring
    const outerModels = ['city_tower_c.glb', 'city_tower_a.glb', 'city_tower_b.glb'];
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const dist = 62 + (i % 3) * 7.5;
      const sy = 1.15 + ((i * 37) % 10) * 0.09;
      const sxz = 1.15 + (i % 2) * 0.22;
      const { scene: mega } = await this.assets.instantiateModel(`${BASE}models/${outerModels[i % outerModels.length]}`);
      mega.position.set(Math.cos(ang) * dist, 0, Math.sin(ang) * dist);
      mega.rotation.y = -ang + Math.PI / 2;
      mega.scale.set(sxz, sy, sxz);
      this.world.add(mega);
    }
  }

  async buildStreetFurniture() {
    const lampSpots = [];
    [-38, -28, -19, 19, 28, 38].forEach((d) => {
      lampSpots.push({ x: d, z: -5.1, rot: -Math.PI / 2 });
      lampSpots.push({ x: d, z: 5.1, rot: Math.PI / 2 });
      lampSpots.push({ x: -5.1, z: d, rot: 0 });
      lampSpots.push({ x: 5.1, z: d, rot: Math.PI });
    });

    const coneGeo = new THREE.ConeGeometry(2.8, 5.4, 16, 1, true);
    const coneMat = new THREE.MeshBasicMaterial({
      color: '#ff9b3d',
      transparent: true,
      opacity: 0.062,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const bulbGeo = new THREE.SphereGeometry(0.18, 8, 8);
    const bulbMat = new THREE.MeshBasicMaterial({ color: '#ffbe6b' });

    for (const l of lampSpots) {
      const { scene: lamp } = await this.assets.instantiateModel(`${BASE}models/street_lamp.glb`);
      lamp.position.set(l.x, 0, l.z);
      lamp.rotation.y = l.rot;
      this.world.add(lamp);

      if (this.highQuality) {
        const cone = new THREE.Mesh(coneGeo, coneMat);
        cone.position.set(l.x, 2.75, l.z);
        this.world.add(cone);

        const bulb = new THREE.Mesh(bulbGeo, bulbMat);
        bulb.position.set(l.x, 5.38, l.z);
        this.world.add(bulb);
      }
    }

    const treeSpots = [
      { x: -8.8, z: -8.8, s: 1.12 },
      { x: 8.8, z: -8.8, s: 1.12 },
      { x: -8.8, z: 8.8, s: 1.12 },
      { x: 8.8, z: 8.8, s: 1.12 },
      { x: -23, z: -5.8, s: 0.95 },
      { x: 23, z: -5.8, s: 0.95 },
      { x: -23, z: 5.8, s: 0.95 },
      { x: 23, z: 5.8, s: 0.95 },
      { x: -5.8, z: -23, s: 0.95 },
      { x: 5.8, z: -23, s: 0.95 },
      { x: -5.8, z: 23, s: 0.95 },
      { x: 5.8, z: 23, s: 0.95 },
      { x: -41, z: -41, s: 1.18 },
      { x: 41, z: -41, s: 1.18 },
      { x: -41, z: 41, s: 1.18 },
      { x: 41, z: 41, s: 1.18 },
    ];

    for (const tr of treeSpots) {
      const { scene: tree } = await this.assets.instantiateModel(`${BASE}models/cyber_tree.glb`);
      tree.position.set(tr.x, 0, tr.z);
      tree.scale.setScalar(tr.s);
      tree.rotation.y = (tr.x + tr.z) * 0.35;
      this.world.add(tree);
      this.addColliderCircle(tr.x, tr.z, 0.95);
    }

    // Drifting volumetric urban steam / mist wisps rising near vents & plaza
    if (this.highQuality) {
      const mistTex = this.assets.createMistTexture();
      const mistCoords = [
        [7.5, 2.2, 8.2],
        [-8.0, 2.1, 7.6],
        [-13.5, 2.5, -24.0],
        [15.0, 2.5, -14.5],
        [-16.0, 2.4, -17.0],
        [18.5, 2.3, 16.0],
        [-18.0, 2.4, 16.5],
        [-31.0, 2.2, -31.0],
        [0.0, 2.8, -11.0],
      ];
      for (let i = 0; i < mistCoords.length; i++) {
        const [mx, my, mz] = mistCoords[i];
        const mat = new THREE.SpriteMaterial({
          map: mistTex,
          color: i === 2 ? '#9d74c8' : i % 3 === 0 ? '#74a898' : '#8aa2b2',
          transparent: true,
          opacity: 0.16,
          depthWrite: false,
        });
        const sp = new THREE.Sprite(mat);
        sp.position.set(mx, my, mz);
        const baseScale = 8.5 + (i % 3) * 2.4;
        sp.scale.set(baseScale, baseScale * 0.65, 1);
        this.world.add(sp);
        this.mistSprites.push({ sprite: sp, baseX: mx, baseY: my, baseZ: mz, phase: i * 1.7, baseScale });
      }
    }
  }

  async buildLivingTraffic() {
    const ringRoutes = [
      { side: 0, progress: 0.1, dir: 1, laneOffset: 1.45, speed: 0.036 },
      { side: 1, progress: 0.45, dir: 1, laneOffset: 1.45, speed: 0.032 },
      { side: 2, progress: 0.72, dir: 1, laneOffset: 1.45, speed: 0.038 },
      { side: 3, progress: 0.25, dir: 1, laneOffset: 1.45, speed: 0.034 },
      { side: 0, progress: 0.65, dir: -1, laneOffset: -1.45, speed: 0.035 },
      { side: 2, progress: 0.2, dir: -1, laneOffset: -1.45, speed: 0.031 },
    ];

    const trailGeo = new THREE.PlaneGeometry(0.18, 4.4);
    const trailAmber = new THREE.MeshBasicMaterial({
      color: '#ff5e2b',
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const trailCyan = new THREE.MeshBasicMaterial({
      color: '#00f5d4',
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    for (const r of ringRoutes) {
      const { scene: car } = await this.assets.instantiateModel(`${BASE}models/hover_car.glb`);
      car.scale.setScalar(0.88);
      if (this.highQuality) {
        for (const sx of [-0.45, 0.45]) {
          const streak = new THREE.Mesh(trailGeo, trailAmber);
          streak.rotation.x = -Math.PI / 2;
          streak.position.set(sx, 0.52, -3.2);
          car.add(streak);
        }
      }
      this.world.add(car);
      this.roadCars.push({ mesh: car, ...r, t: r.side + r.progress });
    }

    const skyCount = this.highQuality ? 10 : 4;
    for (let i = 0; i < skyCount; i++) {
      const { scene: flyer } = await this.assets.instantiateModel(`${BASE}models/hover_car.glb`);
      flyer.scale.setScalar(0.95);
      if (this.highQuality) {
        const streak = new THREE.Mesh(trailGeo, i % 2 === 0 ? trailCyan : trailAmber);
        streak.rotation.x = -Math.PI / 2;
        streak.position.set(0, 0.4, -3.6);
        streak.scale.set(1.6, 1.8, 1);
        flyer.add(streak);
      }
      this.world.add(flyer);
      this.skyTraffic.push({
        mesh: flyer,
        radius: 26 + (i % 4) * 9.5,
        altitude: 19 + (i % 3) * 5.2,
        speed: (0.14 + (i % 3) * 0.045) * (i % 2 === 0 ? 1 : -1),
        angle: (i / skyCount) * Math.PI * 2,
      });
    }

    const droneCenters = [
      { x: -14, z: -26, r: 7.4, y: 8.6, s: 0.46 },  // MERIDIAN patrol drone
      { x: 26, z: -20, r: 10.0, y: 7.4, s: 0.42 },
      { x: -28, z: -21, r: 9.8, y: 7.8, s: -0.38 },
      { x: 26, z: 20, r: 9.5, y: 7.1, s: 0.44 },
      { x: -25, z: 22, r: 9.2, y: 7.4, s: -0.40 },
    ];
    for (const dc of droneCenters) {
      const { scene: drone } = await this.assets.instantiateModel(`${BASE}models/drone_courier.glb`);
      drone.scale.setScalar(1.05);
      this.world.add(drone);
      this.drones.push({ mesh: drone, ...dc, angle: Math.random() * Math.PI * 2 });
    }
  }

  buildParticlesAndWaypoint() {
    // Diagonal nocturnal rainfall streaks catching moonlight & sodium lamps
    const dropCount = this.highQuality ? 2800 : 900;
    const positions = new Float32Array(dropCount * 6);
    const speeds = new Float32Array(dropCount);
    const lengths = new Float32Array(dropCount);

    for (let i = 0; i < dropCount; i++) {
      const x = (Math.random() - 0.5) * 118;
      const y = Math.random() * 34 + 0.5;
      const z = (Math.random() - 0.5) * 118;
      const len = 0.58 + Math.random() * 0.62;
      lengths[i] = len;
      speeds[i] = 25 + Math.random() * 15;

      positions[i * 6] = x;
      positions[i * 6 + 1] = y;
      positions[i * 6 + 2] = z;
      positions[i * 6 + 3] = x + 0.1;
      positions[i * 6 + 4] = y - len;
      positions[i * 6 + 5] = z + 0.06;
    }

    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: '#a8c6d4',
      transparent: true,
      opacity: this.highQuality ? 0.28 : 0.18,
      depthWrite: false,
    });
    const rainLines = new THREE.LineSegments(rainGeo, rainMat);
    this.scene.add(rainLines);
    this.particles = { lines: rainLines, speeds, lengths };

    // Floating holographic data-packet motes rising gently through the cyber-noir rain
    if (this.highQuality) {
      const moteCount = 240;
      const motePos = new Float32Array(moteCount * 3);
      const moteCol = new Float32Array(moteCount * 3);
      const palette = [
        new THREE.Color('#00ff66'),
        new THREE.Color('#a855f7'),
        new THREE.Color('#00f5d4'),
        new THREE.Color('#38bdf8'),
      ];
      for (let i = 0; i < moteCount; i++) {
        motePos[i * 3] = (Math.random() - 0.5) * 86;
        motePos[i * 3 + 1] = Math.random() * 18 + 0.6;
        motePos[i * 3 + 2] = (Math.random() - 0.5) * 86;
        const c = palette[i % palette.length];
        moteCol[i * 3] = c.r;
        moteCol[i * 3 + 1] = c.g;
        moteCol[i * 3 + 2] = c.b;
      }
      const moteGeo = new THREE.BufferGeometry();
      moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
      moteGeo.setAttribute('color', new THREE.BufferAttribute(moteCol, 3));
      const moteMat = new THREE.PointsMaterial({
        size: 0.24,
        vertexColors: true,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.dataMotes = new THREE.Points(moteGeo, moteMat);
      this.scene.add(this.dataMotes);
    }

    const wpGroup = new THREE.Group();
    const outer = new THREE.Mesh(
      new THREE.RingGeometry(0.64, 0.78, 4),
      new THREE.MeshBasicMaterial({ color: '#00ff66', side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
    );
    outer.rotation.x = -Math.PI / 2;
    outer.rotation.z = Math.PI / 4;
    wpGroup.add(outer);
    wpGroup.position.y = 0.1;
    wpGroup.visible = false;
    this.world.add(wpGroup);
    this.waypointMesh = wpGroup;
  }

  setWaypoint(pos) {
    if (!this.waypointMesh) return;
    if (!pos) {
      this.waypointMesh.visible = false;
      return;
    }
    this.waypointMesh.position.set(pos.x, 0.12, pos.z);
    this.waypointMesh.visible = true;
  }

  markHubVisited(projectId) {
    const hub = this.hubs.find((h) => h.userData.project?.id === projectId);
    if (hub) {
      hub.userData.visited = true;
    }
  }

  setHighlightedHub(hubGroup) {
    this.highlightedHub = hubGroup;
  }

  async build(projects, infoPlace, archiveVaultPlace = null, onProgress = null) {
    const report = (pct) => {
      if (onProgress) onProgress(pct);
    };

    this.buildGroundAndRoads();
    this.buildDataConduits(projects);
    report(12);

    const sharedUrls = [
      'hq_monolith.glb',
      'info_pavilion.glb',
      'city_tower_a.glb',
      'city_tower_b.glb',
      'city_tower_c.glb',
      'arch_gate.glb',
      'street_lamp.glb',
      'cyber_tree.glb',
      'hover_car.glb',
      'drone_courier.glb',
    ].map((f) => `${BASE}models/${f}`);

    const modelUrls = projects.filter((p) => !p.procedural && p.model).map((p) => p.model);
    const allUrls = [...sharedUrls, ...modelUrls];
    let loaded = 0;
    await Promise.all(
      allUrls.map((url) =>
        this.assets.loadModel(url).then(() => {
          loaded += 1;
          report(12 + Math.round((loaded / allUrls.length) * 68));
        })
      )
    );

    await this.buildCentralMonolith();
    await this.buildDistrictGates();
    await Promise.all(projects.map((p, idx) => this.buildProjectPavilion(p, idx)));
    await this.buildInfoPavilion(infoPlace);
    if (archiveVaultPlace) {
      this.buildArchiveVault(archiveVaultPlace);
    }
    report(88);

    await this.buildArchitecturalSkyline();
    this.buildSkyHolograms();
    await this.buildStreetFurniture();
    await this.buildLivingTraffic();
    this.buildParticlesAndWaypoint();
    report(100);
  }

  update(delta, time) {
    for (const item of this.animatedObjects) {
      const k = item.kind;
      if (k.startsWith('Anim_Float')) {
        item.node.position.y = item.baseY + Math.sin(time * 1.9 + item.phase) * 0.24;
        item.node.rotation.y += delta * 0.65;
      } else if (k.startsWith('Anim_Spin')) {
        item.node.rotation.y += delta * 0.58;
      } else if (k.startsWith('Anim_RingA')) {
        item.node.rotation.y += delta * 0.72;
        item.node.rotation.z = item.baseRotZ + Math.sin(time * 0.9 + item.phase) * 0.14;
      } else if (k.startsWith('Anim_RingB')) {
        item.node.rotation.y -= delta * 0.55;
        item.node.rotation.x = item.baseRotX + Math.cos(time * 0.8 + item.phase) * 0.14;
      }
    }

    for (let i = 0; i < this.hubs.length; i++) {
      const hub = this.hubs[i];
      const isHi = hub === this.highlightedHub;
      const isHiddenVault = Boolean(hub.userData.project?.hidden);
      const pulse = 0.5 + 0.5 * Math.sin(time * 2.4 + i);
      if (hub.userData.groundRing) {
        const s = isHi ? 1.09 + pulse * 0.05 : 1.0 + pulse * 0.025;
        hub.userData.groundRing.scale.setScalar(s);
        hub.userData.groundRing.material.opacity = isHi
          ? 0.98
          : isHiddenVault
            ? 0.26 + pulse * 0.16
            : 0.58 + pulse * 0.28;
      }
      if (hub.userData.beam) {
        hub.userData.beam.material.opacity = isHi ? 0.20 : 0.064 + pulse * 0.036;
      }
    }

    for (const b of this.aviationBeacons) {
      const blink = Math.pow(0.5 + 0.5 * Math.sin(time * 2.2 + b.phase), 6);
      b.mesh.material.opacity = 0.15 + blink * 0.85;
    }

    for (const m of this.mistSprites) {
      m.sprite.position.x = m.baseX + Math.sin(time * 0.28 + m.phase) * 2.2;
      m.sprite.position.y = m.baseY + Math.sin(time * 0.45 + m.phase) * 0.35;
      m.sprite.material.opacity = 0.11 + 0.06 * Math.sin(time * 0.6 + m.phase);
    }

    const ringHalf = 46;
    for (const c of this.roadCars) {
      c.t = (c.t + delta * c.speed * c.dir + 4) % 4;
      const side = Math.floor(c.t);
      const u = c.t - side;
      const span = ringHalf * 2;
      const o = c.laneOffset;
      let x = 0;
      let z = 0;
      let yaw = 0;

      if (side === 0) {
        x = -ringHalf + u * span;
        z = -ringHalf - o;
        yaw = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else if (side === 1) {
        x = ringHalf + o;
        z = -ringHalf + u * span;
        yaw = c.dir > 0 ? 0 : Math.PI;
      } else if (side === 2) {
        x = ringHalf - u * span;
        z = ringHalf + o;
        yaw = c.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
      } else {
        x = -ringHalf - o;
        z = ringHalf - u * span;
        yaw = c.dir > 0 ? Math.PI : 0;
      }
      c.mesh.position.set(x, 0.08 + Math.sin(time * 4.5 + c.t * 6) * 0.05, z);
      c.mesh.rotation.y = yaw;
    }

    for (const f of this.skyTraffic) {
      f.angle += delta * f.speed;
      const x = Math.cos(f.angle) * f.radius;
      const z = Math.sin(f.angle) * f.radius;
      const y = f.altitude + Math.sin(time * 1.4 + f.angle) * 0.7;
      f.mesh.position.set(x, y, z);
      const dx = -Math.sin(f.angle) * Math.sign(f.speed);
      const dz = Math.cos(f.angle) * Math.sign(f.speed);
      f.mesh.rotation.y = Math.atan2(dx, dz);
    }

    for (const d of this.drones) {
      d.angle += delta * d.s;
      const x = d.x + Math.cos(d.angle) * d.r;
      const z = d.z + Math.sin(d.angle) * d.r;
      const y = d.y + Math.sin(time * 2.5 + d.angle * 2) * 0.45;
      d.mesh.position.set(x, y, z);
      d.mesh.rotation.y = Math.atan2(
        -Math.sin(d.angle) * Math.sign(d.s),
        Math.cos(d.angle) * Math.sign(d.s)
      );
    }

    if (this.particles && this.particles.lines) {
      const arr = this.particles.lines.geometry.attributes.position.array;
      const { speeds, lengths } = this.particles;
      for (let i = 0; i < speeds.length; i++) {
        const drop = speeds[i] * delta;
        let y = arr[i * 6 + 1] - drop;
        let x = arr[i * 6] + drop * 0.065;
        let z = arr[i * 6 + 2] + drop * 0.04;
        if (y < 0.2) {
          y = 30 + Math.random() * 6;
          x = (Math.random() - 0.5) * 118;
          z = (Math.random() - 0.5) * 118;
        }
        arr[i * 6] = x;
        arr[i * 6 + 1] = y;
        arr[i * 6 + 2] = z;
        arr[i * 6 + 3] = x + 0.1;
        arr[i * 6 + 4] = y - lengths[i];
        arr[i * 6 + 5] = z + 0.06;
      }
      this.particles.lines.geometry.attributes.position.needsUpdate = true;
    }

    if (this.dataMotes) {
      const pos = this.dataMotes.geometry.attributes.position.array;
      for (let i = 0; i < pos.length; i += 3) {
        pos[i + 1] += delta * (0.45 + (i % 5) * 0.12);
        if (pos[i + 1] > 19.5) pos[i + 1] = 0.5;
      }
      this.dataMotes.geometry.attributes.position.needsUpdate = true;
    }

    this.assets.updateTerminals(delta, time);
    if (this.reflectorUniforms) {
      this.reflectorUniforms.uTime.value = time;
    }

    if (this.waypointMesh && this.waypointMesh.visible) {
      const s = 0.88 + Math.sin(time * 5.2) * 0.16;
      this.waypointMesh.scale.setScalar(s);
    }
  }
}
