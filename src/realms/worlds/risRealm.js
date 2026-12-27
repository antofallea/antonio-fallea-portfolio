import * as THREE from 'three';
import {
  createStudioLighting,
  createStudioFloor,
  makeHdrMaterial,
  makeObsidianMaterial,
  createAmbientDust,
} from '../realmHelpers.js';

/**
 * 04 · Relational Identity Structure (RIS) — "L'Osservatorio delle Identità"
 * 0.991 F1 on DBLP-ACM · Dual Constellations -> Relational Arcs -> Unified Golden-Emerald Identity Fusion
 */
export function createRealm() {
  const scene = new THREE.Scene();
  createStudioLighting(scene, {
    bgColor: '#040812',
    fogColor: '#040812',
    fogDensity: 0.010,
    keyColor: '#e2f2ff',
    keyIntensity: 1.55,
    rimColor: '#38bdf8',
    rimIntensity: 1.5,
    fillColor: '#f59e0b',
    fillIntensity: 0.78,
  });

  const floor = createStudioFloor('#38bdf8', '#f59e0b', 44);
  scene.add(floor.mesh);
  scene.add(createAmbientDust(140, 36, '#38bdf8', '#f59e0b'));

  const titaniumMat = makeObsidianMaterial('#1c2a38', 0.92, 0.24);
  const blueHdr = makeHdrMaterial('#38bdf8', 2.2);
  const amberHdr = makeHdrMaterial('#f59e0b', 2.2);
  const unifiedHdr = makeHdrMaterial('#00ff88', 2.6);

  // Observatory Armillary Precision Rings
  const armillaryGroup = new THREE.Group();
  armillaryGroup.position.set(0, 5.2, 0);
  const armA = new THREE.Mesh(new THREE.TorusGeometry(9.8, 0.055, 10, 72), titaniumMat);
  armA.rotation.x = Math.PI / 2;
  const armB = new THREE.Mesh(new THREE.TorusGeometry(9.8, 0.032, 8, 72), blueHdr);
  armB.rotation.set(Math.PI / 3, 0.4, 0);
  const armC = new THREE.Mesh(new THREE.TorusGeometry(8.6, 0.028, 8, 72), amberHdr);
  armC.rotation.set(-Math.PI / 3, -0.5, 0.2);
  armillaryGroup.add(armA, armB, armC);
  scene.add(armillaryGroup);

  const centerLight = new THREE.PointLight('#22d3aa', 11, 26, 1.8);
  centerLight.position.set(0, 5.2, 0);
  scene.add(centerLight);

  // 48 Entity Pairs: DBLP (Blue left constellation) <-> ACM (Amber right constellation) -> Unified Identity Center!
  const pairCount = 48;
  const pairs = [];
  for (let i = 0; i < pairCount; i++) {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / pairCount);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const spread = 2.6 + (i % 4) * 0.72;

    const local = new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta) * spread,
      Math.cos(phi) * spread * 0.85,
      Math.sin(phi) * Math.sin(theta) * spread
    );

    const dblpPos = new THREE.Vector3(-6.4 + local.x * 0.85, 5.2 + local.y, local.z);
    const acmPos = new THREE.Vector3(6.4 + local.x * 0.85, 5.2 + local.y * 0.92, -local.z * 0.85);
    const unifiedPos = new THREE.Vector3(local.x * 1.15, 5.2 + local.y * 1.1, local.z * 1.15);

    pairs.push({
      dblpPos,
      acmPos,
      unifiedPos,
      phase: i * 0.42,
      curDblp: dblpPos.clone(),
      curAcm: acmPos.clone(),
    });
  }

  const dblpMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.24, 14, 14), blueHdr, pairCount);
  const acmMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.27, 0), amberHdr, pairCount);
  const unifiedMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.30, 0), unifiedHdr, pairCount);
  const confRingMesh = new THREE.InstancedMesh(
    new THREE.TorusGeometry(0.56, 0.024, 8, 24),
    makeHdrMaterial('#f59e0b', 2.0),
    pairCount
  );
  scene.add(dblpMesh, acmMesh, unifiedMesh, confRingMesh);

  // Dynamic Relational Signature Arcs connecting matching DBLP <-> ACM entities
  const arcPosArray = new Float32Array(pairCount * 6);
  const arcGeo = new THREE.BufferGeometry();
  arcGeo.setAttribute('position', new THREE.BufferAttribute(arcPosArray, 3));
  const arcMat = new THREE.LineBasicMaterial({
    color: '#22d3aa',
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const relationalArcs = new THREE.LineSegments(arcGeo, arcMat);
  scene.add(relationalArcs);

  const dummy = new THREE.Object3D();

  const keyframes = [
    { pos: new THREE.Vector3(0, 6.2, 20.5), lookAt: new THREE.Vector3(0, 5.2, 0), orbitAmp: 0.20 },
    { pos: new THREE.Vector3(0, 8.6, 17.8), lookAt: new THREE.Vector3(0, 5.2, 0), orbitAmp: 0.25 },
    { pos: new THREE.Vector3(9.5, 6.5, 11.5), lookAt: new THREE.Vector3(0, 5.2, 0), orbitAmp: 0.28 },
    { pos: new THREE.Vector3(-11.0, 9.8, 14.5), lookAt: new THREE.Vector3(0, 5.2, 0), orbitAmp: 0.30 },
  ];

  function update(delta, { chapterIndex, chapterProgress, ambientTime }) {
    floor.uniforms.uTime.value = ambientTime;
    armillaryGroup.rotation.y = ambientTime * 0.14;
    armB.rotation.z = ambientTime * 0.22;
    armC.rotation.x = -Math.PI / 3 + Math.sin(ambientTime * 0.3) * 0.18;

    // Fusion progression:
    // Ch 0: separate clouds (0.0)
    // Ch 1: relational arcs illuminate across space (0.12)
    // Ch 2: physical attraction & identity fusion (0.12 -> 1.0)
    // Ch 3: resolved golden-emerald identity galaxy (1.0)
    const fuse =
      chapterIndex === 0
        ? 0.0
        : chapterIndex === 1
          ? 0.08
          : chapterIndex === 2
            ? THREE.MathUtils.smoothstep(chapterProgress, 0.05, 0.85)
            : 1.0;

    arcMat.opacity =
      chapterIndex === 0
        ? 0.06
        : chapterIndex === 1
          ? 0.2 + chapterProgress * 0.65
          : chapterIndex === 2
            ? (1.0 - fuse * 0.75) * 0.78
            : 0.18;

    const rotY = ambientTime * 0.18;
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);

    for (let i = 0; i < pairCount; i++) {
      const p = pairs[i];
      const bob = Math.sin(ambientTime * 1.4 + p.phase) * 0.22;

      p.curDblp.lerpVectors(p.dblpPos, p.unifiedPos, fuse);
      p.curAcm.lerpVectors(p.acmPos, p.unifiedPos, fuse);
      p.curDblp.y += bob;
      p.curAcm.y -= bob * 0.7;

      // Rotate gently around observatory center
      const dx = p.curDblp.x * cosR - p.curDblp.z * sinR;
      const dz = p.curDblp.x * sinR + p.curDblp.z * cosR;
      const ax = p.curAcm.x * cosR - p.curAcm.z * sinR;
      const az = p.curAcm.x * sinR + p.curAcm.z * cosR;
      const ux = p.unifiedPos.x * cosR - p.unifiedPos.z * sinR;
      const uz = p.unifiedPos.x * sinR + p.unifiedPos.z * cosR;

      // Separate DBLP & ACM nodes shrink cleanly as Unified Node blooms into existence
      const preScale = Math.max(0.001, 1.0 - THREE.MathUtils.smoothstep(fuse, 0.65, 1.0));
      dummy.position.set(dx, p.curDblp.y, dz);
      dummy.rotation.set(0, ambientTime, 0);
      dummy.scale.setScalar(preScale);
      dummy.updateMatrix();
      dblpMesh.setMatrixAt(i, dummy.matrix);

      dummy.position.set(ax, p.curAcm.y, az);
      dummy.rotation.set(ambientTime * 0.8, ambientTime, 0);
      dummy.scale.setScalar(preScale);
      dummy.updateMatrix();
      acmMesh.setMatrixAt(i, dummy.matrix);

      // Unified Golden-Emerald Identity Node + Confidence Ring
      const uniScale = THREE.MathUtils.smoothstep(fuse, 0.55, 1.0);
      dummy.position.set(ux, p.unifiedPos.y + bob * 0.4, uz);
      dummy.rotation.set(ambientTime * 0.5, ambientTime * 0.8, 0);
      dummy.scale.setScalar(Math.max(0.001, uniScale * (0.95 + Math.sin(ambientTime * 2.5 + i) * 0.1)));
      dummy.updateMatrix();
      unifiedMesh.setMatrixAt(i, dummy.matrix);

      dummy.rotation.set(Math.PI / 2 + Math.sin(i) * 0.4, ambientTime * 0.7 + i, 0);
      dummy.scale.setScalar(Math.max(0.001, uniScale));
      dummy.updateMatrix();
      confRingMesh.setMatrixAt(i, dummy.matrix);

      // Update relational bridge endpoints
      arcPosArray[i * 6] = dx;
      arcPosArray[i * 6 + 1] = p.curDblp.y;
      arcPosArray[i * 6 + 2] = dz;
      arcPosArray[i * 6 + 3] = ax;
      arcPosArray[i * 6 + 4] = p.curAcm.y;
      arcPosArray[i * 6 + 5] = az;
    }

    dblpMesh.instanceMatrix.needsUpdate = true;
    acmMesh.instanceMatrix.needsUpdate = true;
    unifiedMesh.instanceMatrix.needsUpdate = true;
    confRingMesh.instanceMatrix.needsUpdate = true;
    arcGeo.attributes.position.needsUpdate = true;
  }

  return { scene, keyframes, update };
}
