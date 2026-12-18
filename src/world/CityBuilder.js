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
    // Ground base plane
    const ground = this.createMesh(
      this.assets.getPlaneGeometry(240, 240),
      this.assets.materials.ground
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;

    // Road builder helper
    const addRoad = (w, d, x, z, withDashes = true) => {
      const horiz = w > d;
      const length = Math.max(w, d);
      const roadW = Math.min(w, d);

      // Sidewalk base
      this.box(w + 2.8, 0.08, d + 2.8, x, -0.04, z, this.assets.materials.sidewalk);
      // Asphalt surface
      this.box(w, 0.04, d, x, 0.01, z, this.assets.materials.asphalt);

      // Sleek curb & subtle neon edge strip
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

    // Concrete security bollards & matte steel perimeter around Central Plaza (Watch Dogs / data-center realism)
    const bollardGeo = this.assets.getCylinderGeometry(0.14, 0.16, 0.92, 10);
    for (let i = 0; i < 20; i++) {
      const ang = (i / 20) * Math.PI * 2;
      // Leave clear openings for the 4 cardinal avenues
      if (
        Math.abs(Math.cos(ang)) > 0.94 ||
        Math.abs(Math.sin(ang)) > 0.94
      ) {
        continue;
      }
      const bx = Math.cos(ang) * 11.4;
      const bz = Math.sin(ang) * 11.4;
      const bollard = new THREE.Mesh(bollardGeo, this.assets.materials.darkSteel);
      bollard.position.set(bx, 0.46, bz);
      bollard.castShadow = this.highQuality;
      this.world.add(bollard);

      // Subtle tiny amber top marker LED on bollard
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

    // Restrained inlaid phosphor-green & steel perimeter markings on wet concrete
    const ringOuter = new THREE.Mesh(
      new THREE.RingGeometry(11.18, 11.34, 64),
      new THREE.MeshBasicMaterial({ color: '#00ff66', transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    ringOuter.rotation.x = -Math.PI / 2;
    ringOuter.position.y = 0.12;
    this.world.add(ringOuter);

    const ringInner = new THREE.Mesh(
      new THREE.RingGeometry(6.38, 6.48, 48),
      new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.48, side: THREE.DoubleSide })
    );
    ringInner.rotation.x = -Math.PI / 2;
    ringInner.position.y = 0.125;
    this.world.add(ringInner);

    // 4 Live-Updating Tactical Server Terminal Kiosks mounted facing each cardinal approach
    const kioskSpecs = [
      { x: 0, z: 6.8, rotY: 0, label: 'TTY0 // CITADEL_SYS' },
      { x: 0, z: -6.8, rotY: Math.PI, label: 'TTY1 // KVM_NET' },
      { x: 6.8, z: 0, rotY: Math.PI / 2, label: 'TTY2 // WG0_CLOUD' },
      { x: -6.8, z: 0, rotY: -Math.PI / 2, label: 'TTY3 // KERNEL_LOG' },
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

  createBillboardLabel(title, subtitle, accentHex, indexText = '', yHeight = 8.4) {
    const tex = this.assets.createHoloSignTexture(title, subtitle, accentHex, indexText);
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(6.4, 1.75, 1);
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
      { x: 0, z: -15.5, rotY: 0, title: 'SEC-01 // NORTH', sub: 'AI RETRIEVAL · SILICON & OS', color: '#00ff66' },
      { x: 0, z: 15.5, rotY: Math.PI, title: 'SEC-02 // SOUTH', sub: 'VAULTCLOUD · CYBERDECK · FULL-STACK', color: '#10b981' },
      { x: 15.5, z: 0, rotY: -Math.PI / 2, title: 'SEC-03 // EAST', sub: 'AI LAB · CLOUD · WEB ARCHITECTURE', color: '#22d3aa' },
      { x: -15.5, z: 0, rotY: Math.PI / 2, title: 'SEC-04 // WEST', sub: 'VERILOG · IPC · DATABASES · OPS', color: '#f59e0b' },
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
      color: '#101828',
      roughness: 0.28,
      metalness: 0.82,
    });
    const titaniumMat = new THREE.MeshStandardMaterial({
      color: '#26344a',
      roughness: 0.34,
      metalness: 0.88,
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

    if (kind === 'vaultcloud') {
      // VaultCloud: Hexagonal Obsidian Pedestal + Sapphire Crystal Core + WireGuard Rings + Floating Disk Platters
      const neonBlue = new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#38bdf8',
        emissiveIntensity: 2.8,
        roughness: 0.15,
      });
      const crystalMat = new THREE.MeshStandardMaterial({
        color: '#60a5fa',
        emissive: '#1d4ed8',
        emissiveIntensity: 1.6,
        roughness: 0.08,
        metalness: 0.25,
        transparent: true,
        opacity: 0.88,
      });

      // Stepped hexagonal base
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

      // 4 armored security pylons around pedestal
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

      // Floating glowing sapphire cloud crystal core
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.18, 0), crystalMat);
      crystal.scale.set(0.85, 1.45, 0.85);
      crystal.position.y = 3.85;
      root.add(crystal);
      registerAnim(crystal, 'Anim_Float_Cloud');

      // Dual interlocking WireGuard security rings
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

      // Orbiting multi-disk storage platter stack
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
        emissiveIntensity: 2.9,
        roughness: 0.14,
      });
      const neonTeal = new THREE.MeshStandardMaterial({
        color: '#00f5d4',
        emissive: '#00f5d4',
        emissiveIntensity: 2.4,
        roughness: 0.15,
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

      // 4 angled tactical monolithic spires
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2;
        const spire = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.4, 0.56), obsidianMat);
        spire.position.set(Math.cos(ang) * 2.55, 2.2, Math.sin(ang) * 2.55);
        spire.rotation.y = -ang;
        root.add(spire);

        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.8, 0.08), neonGreen);
        blade.position.set(Math.cos(ang) * 2.3, 2.3, Math.sin(ang) * 2.3);
        root.add(blade);
      }

      // Floating tilted KVM/CyberDeck matrix cube + neon edge cage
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

      // Armored concentric virtualization ring + holographic teal radar ring
      const armorRing = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.14, 12, 36), titaniumMat);
      armorRing.position.y = 3.9;
      armorRing.rotation.set(0.85, 0.25, 0.2);
      const armorGlow = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.045, 8, 36), neonGreen);
      armorRing.add(armorGlow);
      root.add(armorRing);
      registerAnim(armorRing, 'Anim_RingA_KVM');

      const radarRing = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.04, 10, 48), neonTeal);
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

    // Orient pavilion gently toward Central Plaza for natural architectural sightlines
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
    const ringGeo = new THREE.RingGeometry(4.15, 4.45, 48);
    const ringMat = new THREE.MeshBasicMaterial({
      color: project.color,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const groundRing = new THREE.Mesh(ringGeo, ringMat);
    groundRing.rotation.x = -Math.PI / 2;
    groundRing.position.y = 0.05;
    group.add(groundRing);

    // Subtle skyward translucent light spire for long-distance wayfinding
    const beamMat = new THREE.MeshBasicMaterial({
      color: project.color,
      transparent: true,
      opacity: 0.075,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(
      this.assets.getCylinderGeometry(0.18, 1.1, 20, 16, true),
      beamMat
    );
    beam.position.y = 10.2;
    group.add(beam);

    // Floating crisp hologram nameplate
    const label = this.createBillboardLabel(
      project.short,
      project.primaryLang,
      project.colorHex,
      project.index,
      8.5
    );
    group.add(label);

    // Invisible click hitbox volume for effortless raycast picking
    const hitMesh = new THREE.Mesh(
      this.assets.getCylinderGeometry(4.2, 4.2, 8.2, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 4.1;
    hitMesh.userData = { targetPlace: project, hubGroup: group };
    group.add(hitMesh);
    this.clickables.push(hitMesh);

    // Local warm/accent point light on high quality
    if (this.highQuality) {
      const pLight = new THREE.PointLight(project.color, 5.2, 16, 2);
      pLight.position.set(0, 5.2, 0);
      group.add(pLight);
    }

    group.userData = { project, groundRing, beam, label, visited: false };
    this.hubs.push(group);
    this.world.add(group);
    this.addColliderCircle(project.position.x, project.position.z, 3.85);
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
      new THREE.RingGeometry(4.2, 4.5, 48),
      new THREE.MeshBasicMaterial({
        color: infoPlace.color,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    groundRing.rotation.x = -Math.PI / 2;
    groundRing.position.y = 0.05;
    group.add(groundRing);

    const label = this.createBillboardLabel(
      'ABOUT ANTONIO',
      'PROFILE & SKILLS',
      infoPlace.colorHex,
      'HQ',
      7.4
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
    this.addColliderCircle(infoPlace.position.x, infoPlace.position.z, 3.9);
  }

  async buildArchitecturalSkyline() {
    // Interior district towers — clear of all pavilions, roads, and diagonal camera sightlines
    const interiorTowers = [
      { x: 13, z: -35, model: 'city_tower_a.glb', scale: [1.05, 1.12, 1.05], rot: 0, w: 7.0, d: 7.0 },
      { x: 37, z: -35, model: 'city_tower_b.glb', scale: [1.08, 1.18, 1.08], rot: Math.PI / 2, w: 6.8, d: 6.2 },
      { x: -12, z: -36, model: 'city_tower_b.glb', scale: [1.05, 1.15, 1.05], rot: 0, w: 6.6, d: 6.0 },
      { x: -37, z: -34, model: 'city_tower_a.glb', scale: [1.0, 1.05, 1.0], rot: Math.PI, w: 6.8, d: 6.8 },
      { x: 13, z: 36, model: 'city_tower_b.glb', scale: [1.08, 1.15, 1.08], rot: Math.PI, w: 6.8, d: 6.0 },
      { x: 37, z: 36, model: 'city_tower_a.glb', scale: [1.05, 1.18, 1.05], rot: -Math.PI / 2, w: 7.0, d: 7.0 },
      { x: 37, z: 26, model: 'city_tower_b.glb', scale: [0.92, 0.92, 0.92], rot: Math.PI / 2, w: 5.8, d: 5.2 },
      { x: -37, z: 26, model: 'city_tower_b.glb', scale: [0.92, 0.92, 0.92], rot: -Math.PI / 2, w: 5.8, d: 5.2 },
      { x: -13, z: 36, model: 'city_tower_a.glb', scale: [1.04, 1.12, 1.04], rot: 0, w: 7.0, d: 7.0 },
      { x: -37, z: 36, model: 'city_tower_b.glb', scale: [1.06, 1.18, 1.06], rot: Math.PI / 2, w: 6.6, d: 6.0 },
      { x: -37, z: 12, model: 'city_tower_a.glb', scale: [1.0, 1.08, 1.0], rot: Math.PI, w: 6.8, d: 6.8 },
    ];

    for (const t of interiorTowers) {
      const { scene: tower } = await this.assets.instantiateModel(`${BASE}models/${t.model}`);
      tower.position.set(t.x, 0, t.z);
      tower.scale.set(...t.scale);
      tower.rotation.y = t.rot;
      this.world.add(tower);
      this.addColliderBox(t.x, t.z, t.w, t.d);
    }

    // Dramatic 360-degree Outer Metropolis Skyline Ring (pure scenic vista beyond playable boundary)
    const outerModels = ['city_tower_c.glb', 'city_tower_a.glb', 'city_tower_b.glb'];
    const ringPositions = [];
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const dist = 62 + (i % 3) * 7.5;
      ringPositions.push({
        x: Math.cos(ang) * dist,
        z: Math.sin(ang) * dist,
        rot: -ang + Math.PI / 2,
        model: outerModels[i % outerModels.length],
        sy: 1.05 + ((i * 37) % 10) * 0.08,
        sxz: 1.15 + (i % 2) * 0.2,
      });
    }

    for (const p of ringPositions) {
      const { scene: mega } = await this.assets.instantiateModel(`${BASE}models/${p.model}`);
      mega.position.set(p.x, 0, p.z);
      mega.rotation.y = p.rot;
      mega.scale.set(p.sxz, p.sy, p.sxz);
      this.world.add(mega);
    }
  }

  async buildStreetFurniture() {
    // Sculpted Blender Street Lamps along main avenues
    const lampSpots = [];
    [-38, -28, -19, 19, 28, 38].forEach((d) => {
      lampSpots.push({ x: d, z: -5.1, rot: -Math.PI / 2 });
      lampSpots.push({ x: d, z: 5.1, rot: Math.PI / 2 });
      lampSpots.push({ x: -5.1, z: d, rot: 0 });
      lampSpots.push({ x: 5.1, z: d, rot: Math.PI });
    });

    // Warm realistic sodium-vapor light cones beneath streetlamps
    const coneGeo = new THREE.ConeGeometry(2.6, 5.2, 16, 1, true);
    const coneMat = new THREE.MeshBasicMaterial({
      color: '#ff9b3d',
      transparent: true,
      opacity: 0.048,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    for (const l of lampSpots) {
      const { scene: lamp } = await this.assets.instantiateModel(`${BASE}models/street_lamp.glb`);
      lamp.position.set(l.x, 0, l.z);
      lamp.rotation.y = l.rot;
      this.world.add(lamp);

      if (this.highQuality) {
        const cone = new THREE.Mesh(coneGeo, coneMat);
        cone.position.set(l.x, 2.7, l.z);
        this.world.add(cone);
      }
    }

    // Sculpted Blender Cyber-Trees in illuminated planters lining plaza corners & avenues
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
  }

  async buildLivingTraffic() {
    // 6 Sleek Blender Hover-Cars cruising smoothly on Outer Ring Boulevard (never blocking player spawn!)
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

    // High-altitude Flying Sky Traffic soaring between the towers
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

    // 4 Autonomous Patrol Drones orbiting each district
    const droneCenters = [
      { x: 26, z: -20, r: 9.5, y: 7.2, s: 0.42 },
      { x: -27, z: -23, r: 10.5, y: 7.8, s: -0.38 },
      { x: 26, z: 18, r: 9.0, y: 6.9, s: 0.44 },
      { x: -24, z: 22, r: 8.5, y: 7.4, s: -0.40 },
    ];
    for (const dc of droneCenters) {
      const { scene: drone } = await this.assets.instantiateModel(`${BASE}models/drone_courier.glb`);
      drone.scale.setScalar(1.05);
      this.world.add(drone);
      this.drones.push({ mesh: drone, ...dc, angle: Math.random() * Math.PI * 2 });
    }
  }

  buildParticlesAndWaypoint() {
    // Realistic diagonal nocturnal rainfall streaks catching moonlight & sodium streetlights
    const dropCount = this.highQuality ? 2200 : 850;
    const positions = new Float32Array(dropCount * 6);
    const speeds = new Float32Array(dropCount);
    const lengths = new Float32Array(dropCount);

    for (let i = 0; i < dropCount; i++) {
      const x = (Math.random() - 0.5) * 118;
      const y = Math.random() * 34 + 0.5;
      const z = (Math.random() - 0.5) * 118;
      const len = 0.55 + Math.random() * 0.55;
      lengths[i] = len;
      speeds[i] = 24 + Math.random() * 14;

      positions[i * 6] = x;
      positions[i * 6 + 1] = y;
      positions[i * 6 + 2] = z;
      positions[i * 6 + 3] = x + 0.09;
      positions[i * 6 + 4] = y - len;
      positions[i * 6 + 5] = z + 0.06;
    }

    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: '#9db8c6',
      transparent: true,
      opacity: this.highQuality ? 0.24 : 0.18,
      depthWrite: false,
    });
    const rainLines = new THREE.LineSegments(rainGeo, rainMat);
    this.scene.add(rainLines);
    this.particles = { lines: rainLines, speeds, lengths };

    // Crisp tactical phosphor-green destination waypoint bracket
    const wpGroup = new THREE.Group();
    const outer = new THREE.Mesh(
      new THREE.RingGeometry(0.64, 0.78, 4),
      new THREE.MeshBasicMaterial({ color: '#00ff66', side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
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

  async build(projects, infoPlace, onProgress = null) {
    const report = (pct) => {
      if (onProgress) onProgress(pct);
    };

    this.buildGroundAndRoads();
    report(12);

    // Preload all unique Blender GLBs concurrently for maximum startup speed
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
    report(88);

    await this.buildArchitecturalSkyline();
    await this.buildStreetFurniture();
    await this.buildLivingTraffic();
    this.buildParticlesAndWaypoint();
    report(100);
  }

  update(delta, time) {
    // Animate every sculpted Blender Anim_* sub-node smoothly!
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

    // Pulse pavilion interaction rings & wayfinding beacons
    for (let i = 0; i < this.hubs.length; i++) {
      const hub = this.hubs[i];
      const isHi = hub === this.highlightedHub;
      const pulse = 0.5 + 0.5 * Math.sin(time * 2.4 + i);
      if (hub.userData.groundRing) {
        const s = isHi ? 1.09 + pulse * 0.05 : 1.0 + pulse * 0.025;
        hub.userData.groundRing.scale.setScalar(s);
        hub.userData.groundRing.material.opacity = isHi ? 0.98 : 0.55 + pulse * 0.28;
      }
      if (hub.userData.beam) {
        hub.userData.beam.material.opacity = isHi ? 0.16 : 0.055 + pulse * 0.03;
      }
    }

    // Animate road hover-cars smoothly around the 46m Outer Ring Boulevard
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
        // North edge: West -> East
        x = -ringHalf + u * span;
        z = -ringHalf - o;
        yaw = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else if (side === 1) {
        // East edge: North -> South
        x = ringHalf + o;
        z = -ringHalf + u * span;
        yaw = c.dir > 0 ? 0 : Math.PI;
      } else if (side === 2) {
        // South edge: East -> West
        x = ringHalf - u * span;
        z = ringHalf + o;
        yaw = c.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
      } else {
        // West edge: South -> North
        x = -ringHalf - o;
        z = ringHalf - u * span;
        yaw = c.dir > 0 ? Math.PI : 0;
      }
      c.mesh.position.set(x, 0.08 + Math.sin(time * 4.5 + c.t * 6) * 0.05, z);
      c.mesh.rotation.y = yaw;
    }

    // Animate flying sky-traffic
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

    // Animate district patrol drones
    for (const d of this.drones) {
      d.angle += delta * d.s;
      const x = d.x + Math.cos(d.angle) * d.r;
      const z = d.z + Math.sin(d.angle) * d.r;
      const y = d.y + Math.sin(time * 2.5 + d.angle * 2) * 0.45;
      d.mesh.position.set(x, y, z);
      d.mesh.rotation.y = Math.atan2(-Math.sin(d.angle) * Math.sign(d.s), Math.cos(d.angle) * Math.sign(d.s));
    }

    // Animate realistic falling rain streaks
    if (this.particles && this.particles.lines) {
      const arr = this.particles.lines.geometry.attributes.position.array;
      const { speeds, lengths } = this.particles;
      for (let i = 0; i < speeds.length; i++) {
        const drop = speeds[i] * delta;
        let y = arr[i * 6 + 1] - drop;
        let x = arr[i * 6] + drop * 0.06;
        let z = arr[i * 6 + 2] + drop * 0.04;
        if (y < 0.2) {
          y = 30 + Math.random() * 6;
          x = (Math.random() - 0.5) * 118;
          z = (Math.random() - 0.5) * 118;
        }
        arr[i * 6] = x;
        arr[i * 6 + 1] = y;
        arr[i * 6 + 2] = z;
        arr[i * 6 + 3] = x + 0.09;
        arr[i * 6 + 4] = y - lengths[i];
        arr[i * 6 + 5] = z + 0.06;
      }
      this.particles.lines.geometry.attributes.position.needsUpdate = true;
    }

    // Refresh live CRT terminal screens mounted in Central Plaza
    this.assets.updateTerminals(delta);

    // Pulse destination waypoint ring
    if (this.waypointMesh && this.waypointMesh.visible) {
      const s = 0.88 + Math.sin(time * 5.2) * 0.16;
      this.waypointMesh.scale.setScalar(s);
    }
  }
}
