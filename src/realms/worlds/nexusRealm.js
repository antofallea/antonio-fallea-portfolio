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
 * 02 · NEXUS AI — "La Camera di Coalescenza Fotonica"
 * Budget-Aware Inference Gateway: 256 -> 16 GPU Coalescing · -59.8% Tokens · Python + Rust/C++ FFI
 */
export function createRealm() {
  const scene = new THREE.Scene();
  createStudioLighting(scene, {
    bgColor: '#040a13',
    fogColor: '#040a13',
    fogDensity: 0.011,
    keyColor: '#d9f0ff',
    keyIntensity: 1.65,
    rimColor: '#38bdf8',
    rimIntensity: 1.6,
    fillColor: '#22d3aa',
    fillIntensity: 0.72,
  });

  const floor = createStudioFloor('#38bdf8', '#22d3aa', 42);
  scene.add(floor.mesh);
  scene.add(createAmbientDust(140, 34, '#38bdf8', '#22d3aa'));

  const obsidianMat = makeObsidianMaterial('#0b121b', 0.88, 0.22);
  const titaniumMat = makeObsidianMaterial('#1f2f3d', 0.94, 0.24);
  const prismGlassMat = makeGlassMaterial('#082a3b', '#1490c8', 0.72, 0.78);
  const cyanHdr = makeHdrMaterial('#38bdf8', 2.4);
  const tealHdr = makeHdrMaterial('#22d3aa', 2.4);
  const amberHdr = makeHdrMaterial('#f59e0b', 2.2);

  // Left: Wide Intake Aperture Ring (x = -10.5)
  const intakeGroup = new THREE.Group();
  intakeGroup.position.set(-10.5, 4.2, 0);
  const intakeRing = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.14, 14, 48), titaniumMat);
  intakeRing.rotation.y = Math.PI / 2;
  intakeGroup.add(intakeRing);
  const intakeGlow = new THREE.Mesh(new THREE.TorusGeometry(3.55, 0.045, 10, 48), cyanHdr);
  intakeGlow.rotation.y = Math.PI / 2;
  intakeGroup.add(intakeGlow);
  scene.add(intakeGroup);

  // Center: Refractive Hexagonal Budget Router Prism + Explodable Rust/C++17 FFI Layers (x = 0)
  const prismGroup = new THREE.Group();
  prismGroup.position.set(0, 4.2, 0);
  const hexPrism = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 4.2, 6), prismGlassMat);
  hexPrism.rotation.z = Math.PI / 2;
  prismGroup.add(hexPrism);
  const prismWireSrc = new THREE.CylinderGeometry(2.42, 2.42, 4.35, 6);
  const prismWire = new THREE.LineSegments(
    new THREE.EdgesGeometry(prismWireSrc),
    new THREE.LineBasicMaterial({ color: '#38bdf8' })
  );
  prismWireSrc.dispose();
  prismWire.rotation.z = Math.PI / 2;
  prismGroup.add(prismWire);

  // 4 Explodable FFI Micro-Kernel Collar Plates (expand cleanly in Chapter 3!)
  const ffiPlates = [];
  for (let i = 0; i < 4; i++) {
    const plate = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.85 + i * 0.18, 0.09, 10, 6), i % 2 === 0 ? titaniumMat : obsidianMat);
    ring.rotation.y = Math.PI / 2;
    const edge = new THREE.Mesh(new THREE.TorusGeometry(2.85 + i * 0.18, 0.032, 8, 6), i % 2 === 0 ? tealHdr : amberHdr);
    edge.rotation.y = Math.PI / 2;
    plate.add(ring, edge);
    plate.position.x = (i - 1.5) * 0.9;
    prismGroup.add(plate);
    ffiPlates.push({ group: plate, baseX: (i - 1.5) * 0.9, dir: i - 1.5 });
  }
  scene.add(prismGroup);

  const prismLight = new THREE.PointLight('#38bdf8', 13, 24, 1.8);
  prismLight.position.set(0, 4.4, 0);
  scene.add(prismLight);

  // Right: 4x4 Grid of 16 GPU Compute Banks (x = +10.2) + 16 Synchronized Laser Lanes!
  const gpuSlots = [];
  const laserLanes = [];
  const gpuBankGroup = new THREE.Group();
  gpuBankGroup.position.set(10.2, 4.2, 0);

  const bladeGeo = new THREE.BoxGeometry(1.4, 0.56, 0.88);
  const bladeLedGeo = new THREE.BoxGeometry(0.08, 0.42, 0.72);
  const laneGeo = new THREE.CylinderGeometry(0.032, 0.032, 8.2, 8);
  laneGeo.rotateZ(Math.PI / 2);

  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const idx = row * 4 + col;
      const gy = (row - 1.5) * 1.25;
      const gz = (col - 1.5) * 1.45;
      gpuSlots.push(new THREE.Vector3(10.2, 4.2 + gy, gz));

      const blade = new THREE.Mesh(bladeGeo, obsidianMat);
      blade.position.set(0, gy, gz);
      const led = new THREE.Mesh(bladeLedGeo, idx % 2 === 0 ? tealHdr : cyanHdr);
      led.position.set(-0.72, 0, 0);
      blade.add(led);
      gpuBankGroup.add(blade);

      // Coalesced high-density laser beam from prism output -> GPU blade
      const laneMat = new THREE.MeshBasicMaterial({
        color: idx % 2 === 0 ? '#22d3aa' : '#38bdf8',
        transparent: true,
        opacity: 0.15,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      const lane = new THREE.Mesh(laneGeo, laneMat);
      lane.position.set(5.6, 4.2 + gy, gz);
      scene.add(lane);
      laserLanes.push({ mesh: lane, mat: laneMat, gy: 4.2 + gy, gz });
    }
  }
  scene.add(gpuBankGroup);

  // 256 Incoming Request / Token Particles (InstancedMesh)
  const particleCount = 256;
  const pGeo = new THREE.BoxGeometry(0.36, 0.08, 0.08);
  const pMat = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  const particles = new THREE.InstancedMesh(pGeo, pMat, particleCount);

  const pMeta = [];
  for (let i = 0; i < particleCount; i++) {
    const laneIdx = i % 16;
    const isPruned = i % 10 < 6; // 60% (~59.8%) pruned during budget-aware chapter!
    const ang = (i / particleCount) * Math.PI * 14;
    const rad = 1.2 + ((i * 37) % 100) / 100 * 3.8;
    pMeta.push({
      laneIdx,
      isPruned,
      phase: (i * 0.0193) % 1.0,
      speed: 0.38 + (i % 7) * 0.045,
      inY: 4.2 + Math.sin(ang) * rad,
      inZ: Math.cos(ang) * rad,
      deflectSign: i % 2 === 0 ? 1 : -1,
    });
  }
  scene.add(particles);

  const dummy = new THREE.Object3D();
  const cCyan = new THREE.Color('#38bdf8');
  const cTeal = new THREE.Color('#22d3aa');
  const cAmber = new THREE.Color('#f59e0b');
  const cDim = new THREE.Color('#2a1c08');
  const tmpColor = new THREE.Color();

  const keyframes = [
    { pos: new THREE.Vector3(-15.5, 6.8, 13.5), lookAt: new THREE.Vector3(-4.5, 4.2, 0), orbitAmp: 0.22 },
    { pos: new THREE.Vector3(3.5, 6.4, 15.8), lookAt: new THREE.Vector3(3.2, 4.2, 0), orbitAmp: 0.24 },
    { pos: new THREE.Vector3(0.5, 4.6, 17.5), lookAt: new THREE.Vector3(0.5, 4.2, 0), orbitAmp: 0.16 },
    { pos: new THREE.Vector3(-7.2, 7.6, 11.2), lookAt: new THREE.Vector3(0, 4.2, 0), orbitAmp: 0.30 },
  ];

  function update(delta, { chapterIndex, chapterProgress, ambientTime }) {
    floor.uniforms.uTime.value = ambientTime;

    hexPrism.rotation.x = ambientTime * 0.38;
    prismWire.rotation.x = -ambientTime * 0.24;
    intakeGroup.rotation.x = ambientTime * 0.3;

    // Coalescing factor: turbulent in Ch 0 -> laser-tight 16 lanes in Ch 1+
    const coalesce =
      chapterIndex === 0
        ? 0.2
        : chapterIndex === 1
          ? THREE.MathUtils.smoothstep(chapterProgress, 0.05, 0.75)
          : 1.0;

    // Pruning factor: dramatic 59.8% amber deflection in Ch 2
    const pruneMode = chapterIndex === 2 ? THREE.MathUtils.smoothstep(chapterProgress, 0.05, 0.6) : 0.0;

    // Exploded FFI layers in Ch 3
    const explode = chapterIndex === 3 ? THREE.MathUtils.smoothstep(chapterProgress, 0.05, 0.7) : 0.0;
    for (const f of ffiPlates) {
      f.group.position.x = f.baseX + f.dir * explode * 1.45;
      f.group.rotation.x = ambientTime * (0.25 + Math.abs(f.dir) * 0.18);
    }

    // Update 16 coalesced laser beams
    for (let i = 0; i < 16; i++) {
      const pulse = 0.65 + 0.35 * Math.sin(ambientTime * 6.0 + i * 0.7);
      laserLanes[i].mat.opacity = 0.08 + coalesce * (0.48 * pulse);
    }

    // Update 256 flow particles
    for (let i = 0; i < particleCount; i++) {
      const m = pMeta[i];
      const u = (ambientTime * m.speed + m.phase) % 1.0; // 0 = left entry (-14), 0.5 = prism (0), 1.0 = GPU (+10)
      const x = -14.5 + u * 24.5;
      const slot = gpuSlots[m.laneIdx];

      let y = m.inY;
      let z = m.inZ;
      let scaleX = 1.0;
      let scaleYZ = 1.0;

      if (u < 0.5) {
        // Turbulent storm converging into central prism
        const k = THREE.MathUtils.smoothstep(u, 0.0, 0.5);
        const turb = (1 - k) * (1.2 - coalesce * 0.45);
        y = THREE.MathUtils.lerp(m.inY, slot.y, k * 0.85) + Math.sin(ambientTime * 3.5 + i) * turb * 0.5;
        z = THREE.MathUtils.lerp(m.inZ, slot.z, k * 0.85) + Math.cos(ambientTime * 3.1 + i) * turb * 0.5;
        tmpColor.copy(m.isPruned && pruneMode > 0.1 ? cAmber : cCyan);
      } else {
        const afterU = (u - 0.5) * 2.0; // 0..1 after prism
        if (m.isPruned && pruneMode > 0.05) {
          // Pruned redundant tokens deflect sharply outward & dissolve!
          y = slot.y + m.deflectSign * afterU * afterU * 6.5 * pruneMode;
          z = slot.z + Math.sin(i) * afterU * 3.2 * pruneMode;
          const fade = Math.max(0.01, 1.0 - afterU * pruneMode);
          scaleX = fade * 0.9;
          scaleYZ = fade;
          tmpColor.lerpColors(cAmber, cDim, afterU);
        } else {
          // Essential payload snaps cleanly onto 1 of 16 synchronized laser lanes!
          const snap = THREE.MathUtils.lerp(0.18, 1.0, coalesce);
          y = THREE.MathUtils.lerp(m.inY, slot.y, snap);
          z = THREE.MathUtils.lerp(m.inZ, slot.z, snap);
          scaleX = 1.2 + coalesce * 2.4;
          tmpColor.copy(m.laneIdx % 2 === 0 ? cTeal : cCyan);
        }
      }

      dummy.position.set(x, y, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(scaleX, scaleYZ, scaleYZ);
      dummy.updateMatrix();
      particles.setMatrixAt(i, dummy.matrix);
      particles.setColorAt(i, tmpColor);
    }
    particles.instanceMatrix.needsUpdate = true;
    if (particles.instanceColor) particles.instanceColor.needsUpdate = true;
  }

  return { scene, keyframes, update };
}
