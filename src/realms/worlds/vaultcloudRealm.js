import * as THREE from 'three';
import {
  createStudioLighting,
  createStudioFloor,
  makeHdrMaterial,
  makeObsidianMaterial,
  makeGlassMaterial,
  createAmbientDust,
} from '../realmHelpers.js';

/**
 * 05 · VaultCloud — "Il Caveau Criptografico & Rete WireGuard"
 * Self-Hosted Cloud + Live lsblk + WireGuard X25519 QR VPN + 571 req/s · 30.7ms p50 · Flutter/PWA
 */
export function createRealm() {
  const scene = new THREE.Scene();
  createStudioLighting(scene, {
    bgColor: '#030912',
    fogColor: '#030912',
    fogDensity: 0.011,
    keyColor: '#e0f4ff',
    keyIntensity: 1.65,
    rimColor: '#38bdf8',
    rimIntensity: 1.6,
    fillColor: '#00ff66',
    fillIntensity: 0.65,
  });

  const floor = createStudioFloor('#38bdf8', '#00ff66', 44);
  scene.add(floor.mesh);
  scene.add(createAmbientDust(140, 34, '#38bdf8', '#00ff66'));

  const obsidianMat = makeObsidianMaterial('#0a121c', 0.9, 0.22);
  const titaniumMat = makeObsidianMaterial('#1f3040', 0.94, 0.24);
  const vaultGlassMat = makeGlassMaterial('#0a2e4d', '#1d8cf8', 0.72, 0.78);
  const skyHdr = makeHdrMaterial('#38bdf8', 2.4);
  const emeraldHdr = makeHdrMaterial('#00ff66', 2.4);
  const cyanHdr = makeHdrMaterial('#00f5d4', 2.2);

  // Armored Cylindrical Cryptographic Vault Core
  const vaultGroup = new THREE.Group();
  vaultGroup.position.set(0, 0, 0);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.9, 0.5, 16), obsidianMat);
  plinth.position.y = 0.25;
  vaultGroup.add(plinth);

  const coreCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.65, 0), vaultGlassMat);
  coreCrystal.scale.set(0.88, 1.48, 0.88);
  coreCrystal.position.y = 4.4;
  vaultGroup.add(coreCrystal);

  const coreInner = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), skyHdr);
  coreInner.position.y = 4.4;
  vaultGroup.add(coreInner);

  // 3 Counter-Rotating Cryptographic Diaphragm Rings
  const diaphragmA = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.16, 12, 32), titaniumMat);
  diaphragmA.position.y = 4.4;
  diaphragmA.add(new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.04, 8, 32), skyHdr));
  vaultGroup.add(diaphragmA);

  const diaphragmB = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.12, 12, 32), obsidianMat);
  diaphragmB.position.y = 4.4;
  diaphragmB.add(new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.035, 8, 32), emeraldHdr));
  vaultGroup.add(diaphragmB);

  // 4 Armored Vertical Vault Ribs
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.42, 6.2, 0.68), obsidianMat);
    rib.position.set(Math.cos(a) * 3.65, 3.4, Math.sin(a) * 3.65);
    rib.rotation.y = -a;
    vaultGroup.add(rib);

    const led = new THREE.Mesh(new THREE.BoxGeometry(0.08, 4.8, 0.08), i % 2 === 0 ? skyHdr : emeraldHdr);
    led.position.set(Math.cos(a) * 3.32, 3.4, Math.sin(a) * 3.32);
    vaultGroup.add(led);
  }

  // 4 Orbiting lsblk Hot-Swap Disk Platters / GHCR Container Modules
  const platterOrbit = new THREE.Group();
  platterOrbit.position.y = 4.4;
  const platters = [];
  for (let d = 0; d < 4; d++) {
    const a = (d / 4) * Math.PI * 2;
    const p = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.22, 24), titaniumMat);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.04, 8, 24), d % 2 === 0 ? skyHdr : cyanHdr);
    rim.rotation.x = Math.PI / 2;
    p.add(disc, rim);
    p.position.set(Math.cos(a) * 4.9, (d - 1.5) * 0.55, Math.sin(a) * 4.9);
    platterOrbit.add(p);
    platters.push({ group: p, angle: a, baseY: (d - 1.5) * 0.55 });
  }
  vaultGroup.add(platterOrbit);
  scene.add(vaultGroup);

  const coreLight = new THREE.PointLight('#38bdf8', 14, 28, 1.8);
  coreLight.position.set(0, 4.8, 0);
  scene.add(coreLight);

  // 6 Curved Translucent WireGuard X25519 Optical Tunnels -> Satellite Client Nodes (Flutter / PWA / Docker)
  const tunnels = [];
  const packets = [];
  const clientGeo = new THREE.BoxGeometry(1.15, 1.55, 0.55);
  const shieldGeo = new THREE.OctahedronGeometry(0.22, 0);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const endPos = new THREE.Vector3(Math.cos(a) * 11.8, 2.2 + (i % 2) * 1.4, Math.sin(a) * 11.8);
    const midPos = new THREE.Vector3(Math.cos(a) * 7.2, 5.4 + (i % 2) * 0.8, Math.sin(a) * 7.2);
    const startPos = new THREE.Vector3(Math.cos(a) * 3.4, 4.2, Math.sin(a) * 3.4);

    const curve = new THREE.QuadraticBezierCurve3(startPos, midPos, endPos);
    const tubeMat = new THREE.MeshPhysicalMaterial({
      color: '#0e3c58',
      emissive: '#38bdf8',
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.28,
      roughness: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.26, 10, false), tubeMat);
    scene.add(tube);
    tunnels.push({ curve, tubeMat });

    // Satellite client terminal monolith
    const client = new THREE.Mesh(clientGeo, obsidianMat);
    client.position.copy(endPos);
    client.lookAt(0, endPos.y, 0);
    const clientScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.12), i % 2 === 0 ? skyHdr : emeraldHdr);
    clientScreen.position.z = 0.29;
    client.add(clientScreen);
    scene.add(client);

    // 4 encrypted WireGuard packet shields per tunnel (bi-directional)
    for (let p = 0; p < 4; p++) {
      const pkt = new THREE.Mesh(shieldGeo, p % 2 === 0 ? emeraldHdr : cyanHdr);
      scene.add(pkt);
      packets.push({
        mesh: pkt,
        curve,
        phase: (p / 4 + i * 0.17) % 1.0,
        dir: p % 2 === 0 ? 1 : -1,
      });
    }
  }

  // Chapter 2: Radial Holographic Throughput Pulse Rings (571 req/s · 30.7ms p50)
  const benchRings = [];
  for (let r = 0; r < 3; r++) {
    const rMat = new THREE.MeshBasicMaterial({
      color: r % 2 === 0 ? '#38bdf8' : '#00ff66',
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.8, 2.08, 48), rMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.58 + r * 0.04;
    scene.add(ring);
    benchRings.push({ mesh: ring, mat: rMat, offset: r / 3 });
  }

  const keyframes = [
    { pos: new THREE.Vector3(0, 6.4, 14.5), lookAt: new THREE.Vector3(0, 4.2, 0), orbitAmp: 0.26 },
    { pos: new THREE.Vector3(11.5, 6.2, 11.5), lookAt: new THREE.Vector3(2.4, 3.8, 1.5), orbitAmp: 0.26 },
    { pos: new THREE.Vector3(-12.5, 8.8, 13.5), lookAt: new THREE.Vector3(0, 3.6, 0), orbitAmp: 0.28 },
    { pos: new THREE.Vector3(0, 14.5, 19.5), lookAt: new THREE.Vector3(0, 3.8, 0), orbitAmp: 0.30 },
  ];

  function update(delta, { chapterIndex, ambientTime }) {
    floor.uniforms.uTime.value = ambientTime;

    coreCrystal.rotation.y = ambientTime * 0.55;
    coreInner.rotation.y = -ambientTime * 0.9;
    diaphragmA.rotation.set(0.65, ambientTime * 0.45, 0.35);
    diaphragmB.rotation.set(-0.7, -ambientTime * 0.52, -0.4);

    // Ch 0: Emphasize orbiting lsblk storage platters & container locks
    const platterSpeed = chapterIndex === 0 ? 0.58 : 0.28;
    platterOrbit.rotation.y = ambientTime * platterSpeed;
    for (const pl of platters) {
      pl.group.position.y = pl.baseY + Math.sin(ambientTime * 1.8 + pl.angle) * 0.22;
    }

    // Tunnel intensity & packet speed ramp up in Ch 1 (WireGuard) & Ch 2 (571 req/s)
    const pktSpeed = chapterIndex === 2 ? 0.85 : chapterIndex === 1 ? 0.56 : 0.30;
    for (const t of tunnels) {
      t.tubeMat.opacity = chapterIndex === 1 || chapterIndex === 2 ? 0.42 : 0.22;
      t.tubeMat.emissiveIntensity = chapterIndex === 2 ? 0.85 : 0.45;
    }

    for (const pk of packets) {
      let u = (ambientTime * pktSpeed + pk.phase) % 1.0;
      if (pk.dir < 0) u = 1.0 - u;
      pk.curve.getPoint(u, pk.mesh.position);
      pk.mesh.rotation.y = ambientTime * 3.0;
      pk.mesh.scale.setScalar(chapterIndex >= 1 ? 1.15 : 0.72);
    }

    // Ch 2: High-throughput expanding harmonic radar rings
    for (const br of benchRings) {
      if (chapterIndex === 2) {
        const wave = (ambientTime * 0.65 + br.offset) % 1.0;
        br.mesh.scale.setScalar(1.0 + wave * 5.6);
        br.mat.opacity = (1.0 - wave) * 0.75;
      } else {
        br.mat.opacity = THREE.MathUtils.lerp(br.mat.opacity, 0.0, 0.12);
      }
    }
  }

  return { scene, keyframes, update };
}
