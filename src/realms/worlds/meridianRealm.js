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
 * 01 · MERIDIAN + AXIOM — "La Cattedrale Formale"
 * 12-Engine Symbolic & Lean 4 AI Kernel (92 verified proofs · 0 sorry · 6,009x SAT · 17-tool MCP)
 */
export function createRealm() {
  const scene = new THREE.Scene();
  createStudioLighting(scene, {
    bgColor: '#04090d',
    fogColor: '#04090d',
    fogDensity: 0.011,
    keyColor: '#dff5ff',
    keyIntensity: 1.6,
    rimColor: '#00ff66',
    rimIntensity: 1.55,
    fillColor: '#f59e0b',
    fillIntensity: 0.65,
  });

  const floor = createStudioFloor('#00ff66', '#f59e0b', 42);
  scene.add(floor.mesh);
  scene.add(createAmbientDust(150, 32, '#00ff66', '#f59e0b'));

  // Shared materials
  const obsidianMat = makeObsidianMaterial('#0a1117', 0.88, 0.22);
  const titaniumMat = makeObsidianMaterial('#1f2c36', 0.92, 0.26);
  const glassCoreMat = makeGlassMaterial('#06291c', '#00e670', 0.78, 0.75);
  const emeraldHdr = makeHdrMaterial('#00ff66', 2.4);
  const goldHdr = makeHdrMaterial('#f59e0b', 2.3);
  const violetHdr = makeHdrMaterial('#a855f7', 2.4);
  const cyanHdr = makeHdrMaterial('#00f5d4', 2.2);

  // Sanctuary stepped 12-sided obsidian altar
  const altar1 = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.9, 0.45, 12), obsidianMat);
  altar1.position.y = 0.22;
  scene.add(altar1);

  const altar2 = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.7, 0.45, 12), titaniumMat);
  altar2.position.y = 0.65;
  scene.add(altar2);

  const altarRing = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.055, 12, 64), emeraldHdr);
  altarRing.rotation.x = Math.PI / 2;
  altarRing.position.y = 0.46;
  scene.add(altarRing);

  const altarInnerRing = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.045, 12, 48), goldHdr);
  altarInnerRing.rotation.x = Math.PI / 2;
  altarInnerRing.position.y = 0.89;
  scene.add(altarInnerRing);

  // Central Refractive Lean 4 Kernel Core
  const coreGroup = new THREE.Group();
  coreGroup.position.set(0, 4.4, 0);
  const outerDodec = new THREE.Mesh(new THREE.DodecahedronGeometry(1.75, 0), glassCoreMat);
  const innerOct = new THREE.Mesh(new THREE.OctahedronGeometry(0.76, 0), emeraldHdr);
  const cageSrc = new THREE.DodecahedronGeometry(1.9, 0);
  const coreCage = new THREE.LineSegments(
    new THREE.EdgesGeometry(cageSrc),
    new THREE.LineBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.85 })
  );
  cageSrc.dispose();
  coreGroup.add(outerDodec, innerOct, coreCage);
  scene.add(coreGroup);

  const coreLight = new THREE.PointLight('#00ff66', 14, 24, 1.8);
  coreLight.position.set(0, 4.5, 0);
  scene.add(coreLight);

  // Triple Astrolabe Meridian Rings
  const astrolabeA = new THREE.Mesh(new THREE.TorusGeometry(3.15, 0.075, 14, 64), titaniumMat);
  astrolabeA.position.y = 4.4;
  astrolabeA.add(new THREE.Mesh(new THREE.TorusGeometry(3.15, 0.032, 8, 64), emeraldHdr));
  scene.add(astrolabeA);

  const astrolabeB = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.065, 14, 64), obsidianMat);
  astrolabeB.position.y = 4.4;
  astrolabeB.add(new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.028, 8, 64), goldHdr));
  scene.add(astrolabeB);

  const astrolabeC = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.035, 10, 56), violetHdr);
  astrolabeC.position.y = 4.4;
  scene.add(astrolabeC);

  // 12 Orbital Exact-Engine Pillars + curved geometric light arcs into the kernel
  const pillars = [];
  const arcs = [];
  const pillarGeo = new THREE.BoxGeometry(0.48, 5.2, 0.72);
  const stripGeo = new THREE.BoxGeometry(0.09, 4.3, 0.09);

  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const r = 7.6;
    const px = Math.cos(ang) * r;
    const pz = Math.sin(ang) * r;

    const pGroup = new THREE.Group();
    pGroup.position.set(px, 0, pz);
    pGroup.rotation.y = -ang;

    const body = new THREE.Mesh(pillarGeo, obsidianMat);
    body.position.y = 2.8;
    pGroup.add(body);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.28, 0.82), titaniumMat);
    cap.position.y = 5.55;
    pGroup.add(cap);

    const stripMat = makeHdrMaterial(i % 3 === 0 ? '#00ff66' : i % 3 === 1 ? '#f59e0b' : '#a855f7', 1.4);
    const strip = new THREE.Mesh(stripGeo, stripMat);
    strip.position.set(-0.26, 2.85, 0);
    pGroup.add(strip);

    scene.add(pGroup);
    pillars.push({ group: pGroup, stripMat, angle: ang });

    // Light arc from pillar top -> central Lean 4 Kernel
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(px * 0.94, 5.3, pz * 0.94),
      new THREE.Vector3(px * 0.48, 6.8, pz * 0.48),
      new THREE.Vector3(Math.cos(ang) * 1.9, 4.5, Math.sin(ang) * 1.9)
    );
    const arcGeo = new THREE.TubeGeometry(curve, 20, 0.025, 6, false);
    const arcMat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? '#00ff66' : '#f59e0b',
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const arcMesh = new THREE.Mesh(arcGeo, arcMat);
    scene.add(arcMesh);
    arcs.push({ mesh: arcMesh, mat: arcMat, idx: i });
  }

  // Chapter 2: Live 3D MCTS / Best-First Branching Proof Tree rising above the kernel
  const mctsGroup = new THREE.Group();
  mctsGroup.position.set(0, 6.4, 0);
  const mctsBranches = [];
  const nodeGeo = new THREE.OctahedronGeometry(0.16, 0);

  function addBranch(start, dir, length, depth, isOptimalPath) {
    const end = start.clone().addScaledVector(dir, length);
    const pts = [start, end];
    const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const lineMat = new THREE.LineBasicMaterial({
      color: isOptimalPath ? '#00ff66' : '#f59e0b',
      transparent: true,
      opacity: 0.0,
    });
    const line = new THREE.Line(lineGeo, lineMat);
    mctsGroup.add(line);

    const nodeMat = new THREE.MeshBasicMaterial({
      color: isOptimalPath ? '#00ff66' : '#ef4444',
      transparent: true,
      opacity: 0.0,
      toneMapped: false,
    });
    const node = new THREE.Mesh(nodeGeo, nodeMat);
    node.position.copy(end);
    mctsGroup.add(node);

    mctsBranches.push({ lineMat, node, nodeMat, depth, isOptimalPath });

    if (depth < 3) {
      const spread = 0.52 - depth * 0.08;
      const children = depth === 0 ? 3 : 2;
      for (let c = 0; c < children; c++) {
        const yaw = (c - (children - 1) / 2) * 1.65 + depth * 0.9;
        const childDir = new THREE.Vector3(
          Math.sin(yaw) * spread,
          0.92,
          Math.cos(yaw) * spread
        ).normalize();
        addBranch(end, childDir, length * 0.78, depth + 1, isOptimalPath && c === 0);
      }
    }
  }
  addBranch(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0), 1.45, 0, true);
  scene.add(mctsGroup);

  // Chapter 3: 92 Kernel-Verified Lean 4 Theorem Crystalline Shards (InstancedMesh -> Fibonacci sphere lattice!)
  const proofCount = 92;
  const shardGeo = new THREE.OctahedronGeometry(0.18, 0);
  const shardMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#00ff66',
    emissiveIntensity: 1.8,
    roughness: 0.12,
    metalness: 0.3,
    toneMapped: false,
  });
  const proofShards = new THREE.InstancedMesh(shardGeo, shardMat, proofCount);
  const proofTargets = [];
  const proofScattered = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < proofCount; i++) {
    const y = 1 - (i / (proofCount - 1)) * 2;
    const rad = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    const rSphere = 4.65;
    proofTargets.push(
      new THREE.Vector3(Math.cos(theta) * rad * rSphere, 4.4 + y * rSphere * 0.72, Math.sin(theta) * rad * rSphere)
    );
    const sAng = i * 0.72;
    const sRad = 9.5 + (i % 5) * 1.4;
    proofScattered.push(new THREE.Vector3(Math.cos(sAng) * sRad, 1.4 + (i % 9) * 0.95, Math.sin(sAng) * sRad));
  }
  scene.add(proofShards);

  // Chapter 4: 17 Orbital MCP Transponder Nodes + outbound telemetry packets
  const mcpCount = 17;
  const mcpGroup = new THREE.Group();
  const mcpNodes = [];
  const mcpPackets = [];
  const mcpBoxGeo = new THREE.BoxGeometry(0.42, 0.42, 0.42);
  const packetGeo = new THREE.SphereGeometry(0.12, 8, 8);

  for (let i = 0; i < mcpCount; i++) {
    const ang = (i / mcpCount) * Math.PI * 2;
    const r = 11.4;
    const node = new THREE.Mesh(mcpBoxGeo, i % 2 === 0 ? cyanHdr : violetHdr);
    node.position.set(Math.cos(ang) * r, 3.6 + Math.sin(i * 1.3) * 0.9, Math.sin(ang) * r);
    mcpGroup.add(node);
    mcpNodes.push({ mesh: node, angle: ang, r });

    const pkt = new THREE.Mesh(packetGeo, emeraldHdr);
    mcpGroup.add(pkt);
    mcpPackets.push({ mesh: pkt, angle: ang, phase: i / mcpCount });
  }
  scene.add(mcpGroup);

  const dummy = new THREE.Object3D();
  const cEmerald = new THREE.Color('#00ff66');
  const cGold = new THREE.Color('#f59e0b');
  const cDim = new THREE.Color('#1d3544');
  const tmpColor = new THREE.Color();

  // 4 Cinematic Chapter Camera Keyframes
  const keyframes = [
    { pos: new THREE.Vector3(0, 6.2, 16.5), lookAt: new THREE.Vector3(0, 4.0, 0), orbitAmp: 0.28 },
    { pos: new THREE.Vector3(7.5, 9.2, 10.5), lookAt: new THREE.Vector3(0, 8.2, 0), orbitAmp: 0.24 },
    { pos: new THREE.Vector3(-10.5, 5.6, 10.5), lookAt: new THREE.Vector3(0, 4.4, 0), orbitAmp: 0.30 },
    { pos: new THREE.Vector3(0, 12.2, 20.0), lookAt: new THREE.Vector3(0, 4.0, 0), orbitAmp: 0.28 },
  ];

  function update(delta, { chapterIndex, chapterProgress, ambientTime }) {
    floor.uniforms.uTime.value = ambientTime;

    // Central Lean 4 Kernel breathing & gyroscopic rotation
    coreGroup.position.y = 4.4 + Math.sin(ambientTime * 1.4) * 0.22;
    coreGroup.rotation.y = ambientTime * 0.45;
    outerDodec.rotation.x = ambientTime * 0.22;
    innerOct.rotation.y = -ambientTime * 0.9;

    astrolabeA.rotation.set(Math.PI / 3 + Math.sin(ambientTime * 0.5) * 0.14, ambientTime * 0.42, 0.3);
    astrolabeB.rotation.set(-Math.PI / 3, -ambientTime * 0.36, Math.cos(ambientTime * 0.4) * 0.15);
    astrolabeC.rotation.set(0.35, ambientTime * 0.58, -0.5);

    // Ch 0: Sequential wave ignition of all 12 exact engines
    const activeEngineWave = chapterIndex === 0 ? chapterProgress * 12 : 12;
    for (let i = 0; i < 12; i++) {
      const lit = chapterIndex === 0 ? THREE.MathUtils.clamp(activeEngineWave - i + 0.6, 0, 1) : 1.0;
      const pulse = 0.5 + 0.5 * Math.sin(ambientTime * 2.4 + i * 0.6);
      pillars[i].stripMat.emissiveIntensity = 0.5 + lit * (1.7 + pulse * 0.65);
      arcs[i].mat.opacity = 0.08 + lit * (chapterIndex === 0 ? 0.55 : 0.26);
    }

    // Ch 1: MCTS tree expands, suboptimal branches prune amber/red while optimal proof path blazes emerald
    const mctsActive = chapterIndex === 1 ? 1.0 : chapterIndex > 1 ? 0.28 : 0.0;
    mctsGroup.rotation.y = ambientTime * 0.32;
    for (const b of mctsBranches) {
      const reveal = chapterIndex === 1 ? THREE.MathUtils.clamp(chapterProgress * 4 - b.depth * 0.7, 0, 1) : 1;
      const prune = chapterIndex === 1 && !b.isOptimalPath ? THREE.MathUtils.smoothstep(chapterProgress, 0.45, 0.9) : 0;
      const alpha = mctsActive * reveal * (b.isOptimalPath ? 0.95 : (1 - prune * 0.82) * 0.72);
      b.lineMat.opacity = alpha;
      b.nodeMat.opacity = alpha;
      const sc = b.isOptimalPath ? 1.15 : Math.max(0.25, 1.0 - prune * 0.7);
      b.node.scale.setScalar(sc * Math.max(0.01, reveal));
    }

    // Ch 2: 92 crystalline Lean 4 theorem shards lock progressively into the geodesic proof sphere (0 -> 92)
    const lockCount = chapterIndex === 2 ? chapterProgress * proofCount : chapterIndex > 2 ? proofCount : 0;
    for (let i = 0; i < proofCount; i++) {
      const lockLerp =
        chapterIndex === 2
          ? THREE.MathUtils.clamp((lockCount - i) * 0.35, 0, 1)
          : chapterIndex > 2
            ? 1.0
            : 0.0;
      const eased = lockLerp * lockLerp * (3 - 2 * lockLerp);

      dummy.position.lerpVectors(proofScattered[i], proofTargets[i], eased);
      // Gentle orbital precession
      const rotAng = ambientTime * (chapterIndex === 2 ? 0.25 : 0.14);
      const rx = dummy.position.x * Math.cos(rotAng) - dummy.position.z * Math.sin(rotAng);
      const rz = dummy.position.x * Math.sin(rotAng) + dummy.position.z * Math.cos(rotAng);
      dummy.position.x = rx;
      dummy.position.z = rz;

      const s = chapterIndex < 2 ? 0.42 : 0.6 + eased * 0.72;
      dummy.scale.set(s * 0.7, s * 1.45, s * 0.7);
      dummy.rotation.set(ambientTime + i, ambientTime * 0.7, 0);
      dummy.updateMatrix();
      proofShards.setMatrixAt(i, dummy.matrix);

      tmpColor.copy(eased > 0.75 ? (i % 4 === 0 ? cGold : cEmerald) : cDim);
      proofShards.setColorAt(i, tmpColor);
    }
    proofShards.instanceMatrix.needsUpdate = true;
    if (proofShards.instanceColor) proofShards.instanceColor.needsUpdate = true;

    // Ch 3: 17 MCP orbital transponders fire outbound radial telemetry packets
    const mcpBoost = chapterIndex === 3 ? 1.0 : 0.35;
    mcpGroup.rotation.y = ambientTime * 0.18;
    for (let i = 0; i < mcpCount; i++) {
      const n = mcpNodes[i];
      n.mesh.scale.setScalar(chapterIndex === 3 ? 1.25 : 0.7);
      n.mesh.rotation.y = ambientTime * 1.1 + i;

      const p = mcpPackets[i];
      const travel = (ambientTime * 0.45 + p.phase) % 1.0;
      const pr = 4.2 + travel * 13.5;
      p.mesh.position.set(Math.cos(p.angle) * pr, 4.1 + Math.sin(travel * Math.PI) * 1.1, Math.sin(p.angle) * pr);
      p.mesh.visible = mcpBoost > 0.5;
    }
  }

  return { scene, keyframes, update };
}
