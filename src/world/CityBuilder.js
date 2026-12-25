import * as THREE from 'three';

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

    // Animated GLSL rain-ripple wet puddles scattered along avenues & plaza approaches
    if (this.highQuality) {
      const puddleSpecs = [
        { x: -1.8, z: 10.5, rx: 3.4, rz: 2.2, rot: 0.2, tint: '#ff9b3d' },
        { x: 2.1, z: -10.8, rx: 3.8, rz: 2.5, rot: -0.4, tint: '#00ff66' },
        { x: 11.2, z: -1.6, rx: 3.2, rz: 2.1, rot: 0.6, tint: '#10f5a8' },
        { x: -11.5, z: 1.8, rx: 3.5, rz: 2.4, rot: -0.3, tint: '#ff9b3d' },
        { x: 1.6, z: 22.0, rx: 4.2, rz: 2.6, rot: 0.15, tint: '#38bdf8' },
        { x: -1.9, z: -22.5, rx: 4.0, rz: 2.5, rot: -0.25, tint: '#22d3aa' },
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
        this.assets.materials.neonAmber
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

    // Restrained inlaid phosphor-green & amber perimeter telemetry rings
    const ringOuter = new THREE.Mesh(
      new THREE.RingGeometry(11.16, 11.34, 64),
      new THREE.MeshBasicMaterial({ color: '#00ff66', transparent: true, opacity: 0.62, side: THREE.DoubleSide })
    );
    ringOuter.rotation.x = -Math.PI / 2;
    ringOuter.position.y = 0.12;
    this.world.add(ringOuter);

    const ringInner = new THREE.Mesh(
      new THREE.RingGeometry(6.38, 6.48, 48),
      new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.54, side: THREE.DoubleSide })
    );
    ringInner.rotation.x = -Math.PI / 2;
    ringInner.position.y = 0.125;
    this.world.add(ringInner);

    // 4 Live-Updating Tactical Server Terminal Kiosks mounted facing each cardinal approach
    const kioskSpecs = [
      { x: 0, z: 6.8, rotY: 0, label: 'TTY0 // NEXUS_ROUTER' },
      { x: 0, z: -6.8, rotY: Math.PI, label: 'TTY1 // CHRONOWEAVE_MCP' },
      { x: 6.8, z: 0, rotY: Math.PI / 2, label: 'TTY2 // VAULTCLOUD_WG0' },
      { x: -6.8, z: 0, rotY: -Math.PI / 2, label: 'TTY3 // CYBERDECK_KVM' },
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

      const screenTex = this.assets.createLiveTerminalTexture(k.label, '#00ff66');
      const screen = new THREE.Mesh(
        this.assets.getPlaneGeometry(2.38, 1.48),
        new THREE.MeshBasicMaterial({ map: screenTex })
      );
      screen.position.set(0, 1.46, 0.13);
      kGroup.add(screen);

      this.world.add(kGroup);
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
      { x: 0, z: -15.5, rotY: 0, title: 'SEC-01 // NORTH', sub: 'NEXUS AI · CHRONOWEAVE · RIS LAB', color: '#00ff66' },
      { x: 0, z: 15.5, rotY: Math.PI, title: 'SEC-02 // SOUTH', sub: 'VAULTCLOUD · CYBERDECK · CITADEL', color: '#38bdf8' },
      { x: 15.5, z: 0, rotY: -Math.PI / 2, title: 'SEC-03 // EAST', sub: 'AI INFERENCE · CLOUD & VPN', color: '#10f5a8' },
      { x: -15.5, z: 0, rotY: Math.PI / 2, title: 'SEC-04 // WEST', sub: 'RESEARCH LAB · OFFSEC KVM', color: '#f59e0b' },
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

    const obsidianMat = new THREE.MeshStandardMaterial({
      color: '#0e141a',
      roughness: 0.24,
      metalness: 0.86,
    });
    const titaniumMat = new THREE.MeshStandardMaterial({
      color: '#24303a',
      roughness: 0.28,
      metalness: 0.92,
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
      // MERIDIAN + AXIOM: 12-Engine Obsidian Pedestal + Levitating Violet/Emerald Lean 4 Kernel + Dual Meridian Rings + Theorem Nodes
      const neonViolet = new THREE.MeshStandardMaterial({
        color: '#a855f7',
        emissive: '#a855f7',
        emissiveIntensity: 2.7,
        roughness: 0.14,
      });
      const neonCyan = new THREE.MeshStandardMaterial({
        color: '#00f5d4',
        emissive: '#00f5d4',
        emissiveIntensity: 2.4,
        roughness: 0.16,
      });
      const crystalViolet = new THREE.MeshStandardMaterial({
        color: '#2e1065',
        emissive: '#7c3aed',
        emissiveIntensity: 1.15,
        roughness: 0.06,
        metalness: 0.35,
        transparent: true,
        opacity: 0.86,
      });

      const base1 = new THREE.Mesh(new THREE.CylinderGeometry(3.55, 3.9, 0.44, 12), obsidianMat);
      base1.position.y = 0.22;
      root.add(base1);
      const base2 = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.95, 0.38, 12), titaniumMat);
      base2.position.y = 0.63;
      root.add(base2);

      const trimV = new THREE.Mesh(new THREE.TorusGeometry(3.12, 0.055, 10, 12), neonViolet);
      trimV.rotation.x = Math.PI / 2;
      trimV.position.y = 0.46;
      root.add(trimV);

      // 6 vertical axiomatic pillars around the 12-engine pedestal
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.4, 0.42), obsidianMat);
        pillar.position.set(Math.cos(ang) * 2.75, 2.0, Math.sin(ang) * 2.75);
        pillar.rotation.y = -ang;
        root.add(pillar);
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 2.6, 0.06),
          i % 2 === 0 ? neonViolet : neonCyan
        );
        strip.position.set(Math.cos(ang) * 2.5, 2.05, Math.sin(ang) * 2.5);
        root.add(strip);
      }

      // Levitating Lean 4 Formal Kernel Core
      const coreGroup = new THREE.Group();
      coreGroup.position.y = 4.15;
      const outerDodec = new THREE.Mesh(new THREE.DodecahedronGeometry(1.18, 0), crystalViolet);
      coreGroup.add(outerDodec);
      const innerOct = new THREE.Mesh(new THREE.OctahedronGeometry(0.54, 0), neonCyan);
      coreGroup.add(innerOct);
      const wireCage = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.DodecahedronGeometry(1.26, 0)),
        new THREE.LineBasicMaterial({ color: '#c084fc' })
      );
      coreGroup.add(wireCage);
      root.add(coreGroup);
      registerAnim(coreGroup, 'Anim_Float_Meridian');

      // Dual orthogonal Meridian rings
      const ringA = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.09, 14, 48), titaniumMat);
      ringA.position.y = 4.15;
      ringA.rotation.set(Math.PI / 3, 0.2, 0.4);
      ringA.add(new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.036, 8, 48), neonViolet));
      root.add(ringA);
      registerAnim(ringA, 'Anim_RingA_Meridian');

      const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.82, 0.08, 14, 48), obsidianMat);
      ringB.position.y = 4.15;
      ringB.rotation.set(-Math.PI / 3, -0.3, 0.3);
      ringB.add(new THREE.Mesh(new THREE.TorusGeometry(1.82, 0.032, 8, 48), neonCyan));
      root.add(ringB);
      registerAnim(ringB, 'Anim_RingB_Meridian');
    } else if (kind === 'nexus') {
      // NEXUS AI: Stepped Hexagonal Obsidian Router Core + Faceted Glass Neural Icosahedron + Dual Gyro Rings + Compute Blades
      const neonEmerald = new THREE.MeshStandardMaterial({
        color: '#00ff66',
        emissive: '#00ff66',
        emissiveIntensity: 2.6,
        roughness: 0.14,
      });
      const neonAmber = new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        emissive: '#f59e0b',
        emissiveIntensity: 2.4,
        roughness: 0.16,
      });
      const smokedGlassMat = new THREE.MeshStandardMaterial({
        color: '#102820',
        emissive: '#00c853',
        emissiveIntensity: 0.95,
        roughness: 0.06,
        metalness: 0.35,
        transparent: true,
        opacity: 0.84,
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

      // 4 armored carbon-steel routing pylons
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

      // Levitating faceted neural routing core (outer smoked glass icosahedron + glowing amber/emerald inner core + edge cage)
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

      // Dual interlocking brushed-titanium gyroscopic calibration rings
      const gyroA = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.11, 14, 48), titaniumMat);
      gyroA.position.y = 4.0;
      gyroA.rotation.set(0.68, 0.25, 0.35);
      const gyroAGlow = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.038, 8, 48), neonEmerald);
      gyroA.add(gyroAGlow);
      root.add(gyroA);
      registerAnim(gyroA, 'Anim_RingA_Nexus');

      const gyroB = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.09, 14, 48), obsidianMat);
      gyroB.position.y = 4.0;
      gyroB.rotation.set(-0.72, 0.35, -0.45);
      const gyroBGlow = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.032, 8, 48), neonAmber);
      gyroB.add(gyroBGlow);
      root.add(gyroB);
      registerAnim(gyroB, 'Anim_RingB_Nexus');

      // 3 orbiting GPU/Rust compute blades above the rings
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
      // VaultCloud: Hexagonal Obsidian Pedestal + Sapphire Crystal Core + WireGuard Rings + Floating Disk Platters
      const neonBlue = new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#38bdf8',
        emissiveIntensity: 2.6,
        roughness: 0.15,
      });
      const crystalMat = new THREE.MeshStandardMaterial({
        color: '#60a5fa',
        emissive: '#1d4ed8',
        emissiveIntensity: 1.5,
        roughness: 0.08,
        metalness: 0.28,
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
      // CyberDeck Pentest OS: Octagonal Tactical Pedestal + Matrix Green Core Cube + Virtualization Rings
      const neonGreen = new THREE.MeshStandardMaterial({
        color: '#00ff41',
        emissive: '#00ff41',
        emissiveIntensity: 2.7,
        roughness: 0.14,
      });
      const neonAmber = new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        emissive: '#f59e0b',
        emissiveIntensity: 2.3,
        roughness: 0.16,
      });
      const coreCubeMat = new THREE.MeshStandardMaterial({
        color: '#071a12',
        emissive: '#00c835',
        emissiveIntensity: 0.75,
        roughness: 0.12,
        metalness: 0.85,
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
      const armorGlow = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.045, 8, 36), neonGreen);
      armorRing.add(armorGlow);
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

    // Illuminated walkable plaza halo ring on the ground
    const groundRing = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 4.5, 48),
      new THREE.MeshBasicMaterial({
        color: project.color,
        transparent: true,
        opacity: 0.76,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    groundRing.rotation.x = -Math.PI / 2;
    groundRing.position.y = 0.05;
    group.add(groundRing);

    // Subtle skyward translucent light spire for long-distance flagship wayfinding
    const beam = new THREE.Mesh(
      this.assets.getCylinderGeometry(0.16, 1.15, 22, 16, true),
      new THREE.MeshBasicMaterial({
        color: project.color,
        transparent: true,
        opacity: 0.078,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beam.position.y = 11.2;
    group.add(beam);

    // Crisp floating tactical nameplate with live signal badge (e.g. "⑂ FORKED · AWESOME-MCP")
    const label = this.createBillboardLabel(
      project.short,
      project.primaryLang,
      project.colorHex,
      project.index,
      project.holoSignal || '',
      8.7
    );
    group.add(label);

    const hitMesh = new THREE.Mesh(
      this.assets.getCylinderGeometry(4.3, 4.3, 8.6, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 4.3;
    hitMesh.userData = { targetPlace: project, hubGroup: group };
    group.add(hitMesh);
    this.clickables.push(hitMesh);

    if (this.highQuality) {
      const pLight = new THREE.PointLight(project.color, 6.2, 18, 2);
      pLight.position.set(0, 5.4, 0);
      group.add(pLight);
    }

    group.userData = { project, groundRing, beam, label, visited: false };
    this.hubs.push(group);
    this.world.add(group);
    this.addColliderCircle(project.position.x, project.position.z, 3.9);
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
      'CS · SYSTEMS & AI',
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
    // Discreet, low-profile brutalist server bunker tucked into the shadowy NW perimeter (-36, -35)
    // Intentionally has NO tall light spire so it stays subtle & hidden until discovered!
    const group = new THREE.Group();
    group.position.copy(vaultPlace.position);

    const angleToCenter = Math.atan2(-vaultPlace.position.x, -vaultPlace.position.z);
    const bunker = new THREE.Group();
    bunker.rotation.y = angleToCenter;
    group.add(bunker);

    // Low concrete pad & dark steel blast walls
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

    // Recessed dim amber CRT archive console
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

    // Subtle low-contrast ground ring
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

    // Low-key floating sign (smaller & lower than flagship monuments)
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
    // Carefully spaced interior brutalist towers — guaranteed >= 14m clear of all 6 flagships & hidden vault
    const interiorTowers = [
      { x: 13, z: -36, model: 'city_tower_a.glb', scale: [1.05, 1.15, 1.05], rot: 0, w: 6.8, d: 6.8 },
      { x: 37, z: -36, model: 'city_tower_b.glb', scale: [1.08, 1.24, 1.08], rot: Math.PI / 2, w: 6.8, d: 6.2 },
      { x: -12, z: -36, model: 'city_tower_b.glb', scale: [1.05, 1.18, 1.05], rot: 0, w: 6.6, d: 6.0 },
      { x: -37, z: -12, model: 'city_tower_a.glb', scale: [1.02, 1.12, 1.02], rot: Math.PI, w: 6.8, d: 6.8 },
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

      // Subtle aviation warning strobe atop towers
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
      const sy = 1.1 + ((i * 37) % 10) * 0.085;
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
      opacity: 0.058,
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
          color: i % 3 === 0 ? '#74a898' : '#8aa2b2',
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

    for (const r of ringRoutes) {
      const { scene: car } = await this.assets.instantiateModel(`${BASE}models/hover_car.glb`);
      car.scale.setScalar(0.88);
      this.world.add(car);
      this.roadCars.push({ mesh: car, ...r, t: r.side + r.progress });
    }

    const skyCount = this.highQuality ? 8 : 4;
    for (let i = 0; i < skyCount; i++) {
      const { scene: flyer } = await this.assets.instantiateModel(`${BASE}models/hover_car.glb`);
      flyer.scale.setScalar(0.95);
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
      { x: 26, z: -20, r: 10.0, y: 7.4, s: 0.42 },
      { x: -26, z: -22, r: 9.8, y: 7.8, s: -0.38 },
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
    const dropCount = this.highQuality ? 2600 : 900;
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
      opacity: this.highQuality ? 0.26 : 0.18,
      depthWrite: false,
    });
    const rainLines = new THREE.LineSegments(rainGeo, rainMat);
    this.scene.add(rainLines);
    this.particles = { lines: rainLines, speeds, lengths };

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
            : 0.56 + pulse * 0.28;
      }
      if (hub.userData.beam) {
        hub.userData.beam.material.opacity = isHi ? 0.18 : 0.058 + pulse * 0.032;
      }
    }

    // Subtle aviation strobes on skyscrapers
    for (const b of this.aviationBeacons) {
      const blink = Math.pow(0.5 + 0.5 * Math.sin(time * 2.2 + b.phase), 6);
      b.mesh.material.opacity = 0.15 + blink * 0.85;
    }

    // Drifting ground steam / urban mist
    for (const m of this.mistSprites) {
      m.sprite.position.x = m.baseX + Math.sin(time * 0.28 + m.phase) * 2.2;
      m.sprite.position.y = m.baseY + Math.sin(time * 0.45 + m.phase) * 0.35;
      m.sprite.material.opacity = 0.11 + 0.06 * Math.sin(time * 0.6 + m.phase);
    }

    // Road hover-cars around Outer Ring Boulevard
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

    // Falling rain streaks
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

    // Refresh live CRT terminals + animated GLSL rain-ripple puddles
    this.assets.updateTerminals(delta, time);

    if (this.waypointMesh && this.waypointMesh.visible) {
      const s = 0.88 + Math.sin(time * 5.2) * 0.16;
      this.waypointMesh.scale.setScalar(s);
    }
  }
}
