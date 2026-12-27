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
 * 06 · CyberDeck Pentest OS — "La Camera di Contenimento KVM"
 * Isolated 10.66.66.0/24 Kali KVM/QEMU Lab · Contained OffSec Probes · Visual Time-Rewind Clean Rollback
 */
export function createRealm() {
  const scene = new THREE.Scene();
  createStudioLighting(scene, {
    bgColor: '#06050e',
    fogColor: '#06050e',
    fogDensity: 0.011,
    keyColor: '#f2e8ff',
    keyIntensity: 1.55,
    rimColor: '#a855f7',
    rimIntensity: 1.65,
    fillColor: '#f59e0b',
    fillIntensity: 0.72,
  });

  const floor = createStudioFloor('#a855f7', '#f59e0b', 42);
  scene.add(floor.mesh);
  scene.add(createAmbientDust(140, 32, '#a855f7', '#f59e0b'));

  const obsidianMat = makeObsidianMaterial('#0c0e17', 0.9, 0.22);
  const titaniumMat = makeObsidianMaterial('#222838', 0.94, 0.26);
  const shieldGlassMat = makeGlassMaterial('#1f0a3c', '#7c3aed', 0.18, 0.55);
  const violetHdr = makeHdrMaterial('#a855f7', 2.4);
  const amberHdr = makeHdrMaterial('#f59e0b', 2.4);
  const emeraldHdr = makeHdrMaterial('#00ff66', 2.4);
  const cyanHdr = makeHdrMaterial('#00f5d4', 2.4);

  // Bare-Metal Ubuntu Host Base Platform (physically separated below the suspended KVM cage)
  const hostBase = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.65, 11.4), obsidianMat);
  hostBase.position.y = 0.32;
  scene.add(hostBase);

  const hostRim = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.12, 11.6), titaniumMat);
  hostRim.position.y = 0.68;
  scene.add(hostRim);

  // 4 Host Anchor Pylons emitting upward magnetic levitation beams supporting the KVM containment cube
  for (const sx of [-4.8, 4.8]) {
    for (const sz of [-4.8, 4.8]) {
      const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 1.35, 8), titaniumMat);
      pylon.position.set(sx, 1.32, sz);
      scene.add(pylon);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 8), violetHdr);
      pad.position.set(sx, 2.02, sz);
      scene.add(pad);
    }
  }

  // Suspended Isolated Holographic Containment Cube (10.66.66.0/24) centered at y = 5.4
  const cageCenterY = 5.4;
  const cageSize = 6.4;
  const cageGroup = new THREE.Group();
  cageGroup.position.set(0, cageCenterY, 0);

  const shieldCube = new THREE.Mesh(new THREE.BoxGeometry(cageSize, cageSize, cageSize), shieldGlassMat);
  cageGroup.add(shieldCube);

  const shieldWireSrc = new THREE.BoxGeometry(cageSize + 0.05, cageSize + 0.05, cageSize + 0.05);
  const shieldWire = new THREE.LineSegments(
    new THREE.EdgesGeometry(shieldWireSrc),
    new THREE.LineBasicMaterial({ color: '#c084fc', transparent: true, opacity: 0.92 })
  );
  shieldWireSrc.dispose();
  cageGroup.add(shieldWire);

  // Inner Kali Linux VM Core Node (center of containment cube)
  const kaliCore = new THREE.Group();
  const kaliCube = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.35, 1.35), obsidianMat);
  const kaliWireSrc = new THREE.BoxGeometry(1.48, 1.48, 1.48);
  const kaliWire = new THREE.LineSegments(
    new THREE.EdgesGeometry(kaliWireSrc),
    new THREE.LineBasicMaterial({ color: '#00ff66' })
  );
  kaliWireSrc.dispose();
  const kaliInner = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), emeraldHdr);
  kaliCore.add(kaliCube, kaliWire, kaliInner);
  cageGroup.add(kaliCore);

  // 6 Isolated Lab Target Nodes orbiting inside the 10.66.66.0/24 containment cube
  const targets = [];
  const targetDirs = [
    new THREE.Vector3(2.1, 1.1, 1.2),
    new THREE.Vector3(-2.1, 1.2, 1.1),
    new THREE.Vector3(1.8, -1.2, -1.5),
    new THREE.Vector3(-1.9, -1.1, -1.6),
    new THREE.Vector3(0.2, 1.8, -2.0),
    new THREE.Vector3(-0.3, -1.7, 1.9),
  ];

  const tBoxGeo = new THREE.BoxGeometry(0.68, 0.68, 0.68);
  const tWireSrc = new THREE.BoxGeometry(0.76, 0.76, 0.76);
  const tWireGeo = new THREE.EdgesGeometry(tWireSrc);
  tWireSrc.dispose();

  for (let i = 0; i < targetDirs.length; i++) {
    const basePos = targetDirs[i];
    const tGroup = new THREE.Group();
    tGroup.position.copy(basePos);

    const solidMat = makeObsidianMaterial('#11261e', 0.7, 0.3);
    solidMat.emissive = new THREE.Color('#00ff66');
    solidMat.emissiveIntensity = 0.65;
    const solid = new THREE.Mesh(tBoxGeo, solidMat);

    const wireMat = new THREE.LineBasicMaterial({ color: '#00ff66', transparent: true, opacity: 0.9 });
    const wire = new THREE.LineSegments(tWireGeo, wireMat);

    tGroup.add(solid, wire);
    cageGroup.add(tGroup);
    targets.push({ group: tGroup, solid, solidMat, wire, wireMat, basePos: basePos.clone(), idx: i });
  }

  // Tactical Recon Probe Beams + Traveling Packets (bouncing safely inside the KVM cage!)
  const probeArcs = [];
  const probePktGeo = new THREE.SphereGeometry(0.11, 8, 8);
  for (let i = 0; i < targets.length; i++) {
    const pts = [new THREE.Vector3(0, 0, 0), targets[i].basePos.clone()];
    const lGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const lMat = new THREE.LineBasicMaterial({
      color: '#f59e0b',
      transparent: true,
      opacity: 0.0,
    });
    const line = new THREE.Line(lGeo, lMat);
    cageGroup.add(line);

    const pkt = new THREE.Mesh(probePktGeo, amberHdr);
    pkt.visible = false;
    cageGroup.add(pkt);
    probeArcs.push({ line, lMat, pkt, target: targets[i].basePos, phase: i / targets.length });
  }

  // Chapter 2: Cyan Time-Rewind Clean Rollback Sweeper Ring
  const rewindRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.25, 0.075, 10, 48),
    cyanHdr
  );
  rewindRing.rotation.x = Math.PI / 2;
  rewindRing.visible = false;
  cageGroup.add(rewindRing);

  // Chapter 3: Stacked Provisioning & GNOME 50 / cyberdeck-ctl Automation Rings around outer perimeter
  const autoGroup = new THREE.Group();
  autoGroup.position.set(0, cageCenterY, 0);
  const autoRings = [];
  for (let r = 0; r < 3; r++) {
    const rm = new THREE.Mesh(
      new THREE.TorusGeometry(5.6 + r * 0.75, 0.05, 10, 64),
      r === 0 ? emeraldHdr : r === 1 ? violetHdr : amberHdr
    );
    rm.rotation.x = Math.PI / 2;
    rm.position.y = (r - 1) * 1.4;
    autoGroup.add(rm);
    autoRings.push(rm);
  }
  scene.add(autoGroup);
  scene.add(cageGroup);

  const cageLight = new THREE.PointLight('#a855f7', 13, 24, 1.8);
  cageLight.position.set(0, cageCenterY, 0);
  scene.add(cageLight);

  const cEmerald = new THREE.Color('#00ff66');
  const cDirty = new THREE.Color('#f59e0b');
  const cAlert = new THREE.Color('#ef4444');
  const cCyan = new THREE.Color('#00f5d4');
  const originVec = new THREE.Vector3(0, 0, 0);

  const keyframes = [
    { pos: new THREE.Vector3(0, 6.8, 16.5), lookAt: new THREE.Vector3(0, 5.0, 0), orbitAmp: 0.26 },
    { pos: new THREE.Vector3(9.8, 6.4, 9.8), lookAt: new THREE.Vector3(0, 5.4, 0), orbitAmp: 0.25 },
    { pos: new THREE.Vector3(-9.5, 7.0, 10.2), lookAt: new THREE.Vector3(0, 5.4, 0), orbitAmp: 0.24 },
    { pos: new THREE.Vector3(0, 11.8, 18.0), lookAt: new THREE.Vector3(0, 5.2, 0), orbitAmp: 0.30 },
  ];

  function update(delta, { chapterIndex, chapterProgress, ambientTime }) {
    floor.uniforms.uTime.value = ambientTime;

    cageGroup.position.y = cageCenterY + Math.sin(ambientTime * 1.3) * 0.18;
    cageGroup.rotation.y = ambientTime * 0.22;
    kaliCore.rotation.set(ambientTime * 0.45, ambientTime * 0.65, 0.25);

    // Shield pulses prominently during Ch 0 (Isolation) & Ch 1 (Containment)
    shieldGlassMat.opacity = chapterIndex === 0 ? 0.26 + Math.sin(ambientTime * 3.0) * 0.06 : 0.16;

    // Ch 1: Tactical OffSec sandbox probes firing inside containment shield
    const showProbes = chapterIndex === 1;
    for (const pr of probeArcs) {
      pr.lMat.opacity = showProbes ? 0.65 : 0.0;
      pr.pkt.visible = showProbes;
      if (showProbes) {
        const u = (ambientTime * 1.25 + pr.phase) % 1.0;
        // Outbound probe hits target, rebounds inward safely
        const tVal = u < 0.5 ? u * 2.0 : (1.0 - u) * 2.0;
        pr.pkt.position.lerpVectors(originVec, pr.target, tVal);
      }
    }

    // Ch 2: Dramatic Visual Time-Rewind Clean Rollback!
    // 0.0..0.44: nodes fracture/drift amber-red (compromised sandbox)
    // 0.44..0.80: cyan rewind scanner sweeps downward pulling nodes back to exact pristine baseline
    // 0.80..1.00: emerald certified clean state!
    rewindRing.visible = chapterIndex === 2 && chapterProgress > 0.38 && chapterProgress < 0.85;
    if (rewindRing.visible) {
      const rw = (chapterProgress - 0.38) / 0.47;
      rewindRing.position.y = 3.2 - rw * 6.4;
    }

    for (const tg of targets) {
      tg.group.rotation.set(ambientTime * 0.6 + tg.idx, ambientTime * 0.8, 0);
      if (chapterIndex === 2) {
        let dirtyAmt = 0;
        let rewinding = false;
        if (chapterProgress < 0.44) {
          dirtyAmt = THREE.MathUtils.smoothstep(chapterProgress, 0.04, 0.40);
        } else if (chapterProgress < 0.80) {
          dirtyAmt = 1.0 - THREE.MathUtils.smoothstep(chapterProgress, 0.44, 0.78);
          rewinding = true;
        } else {
          dirtyAmt = 0.0;
        }

        const drift = dirtyAmt * 0.72;
        tg.group.position.set(
          tg.basePos.x + Math.sin(tg.idx * 2.7 + ambientTime * 4) * drift,
          tg.basePos.y + Math.cos(tg.idx * 1.9 + ambientTime * 3) * drift,
          tg.basePos.z + Math.sin(tg.idx * 3.1) * drift
        );
        // Solid core dissolves into wireframe as compromised, then snaps solid during rewind!
        tg.solid.scale.setScalar(Math.max(0.15, 1.0 - dirtyAmt * 0.75));
        tg.wire.scale.setScalar(1.0 + dirtyAmt * 0.45);
        if (rewinding) {
          tg.solidMat.emissive.copy(cCyan);
          tg.wireMat.color.copy(cCyan);
        } else if (dirtyAmt > 0.15) {
          tg.solidMat.emissive.lerpColors(cDirty, cAlert, dirtyAmt);
          tg.wireMat.color.lerpColors(cDirty, cAlert, dirtyAmt);
        } else {
          tg.solidMat.emissive.copy(cEmerald);
          tg.wireMat.color.copy(cEmerald);
        }
      } else {
        tg.group.position.copy(tg.basePos);
        tg.solid.scale.setScalar(1.0);
        tg.wire.scale.setScalar(1.0);
        tg.solidMat.emissive.copy(chapterIndex === 1 ? cDirty : cEmerald);
        tg.wireMat.color.copy(chapterIndex === 1 ? cDirty : cEmerald);
      }
    }

    // Ch 3: Automation & GNOME 50 telemetry orbital rings expand smoothly
    autoGroup.visible = true;
    const autoScale = chapterIndex === 3 ? 1.0 : 0.75;
    for (let i = 0; i < autoRings.length; i++) {
      autoRings[i].rotation.z = ambientTime * (0.28 + i * 0.12) * (i % 2 === 0 ? 1 : -1);
      autoRings[i].scale.setScalar(THREE.MathUtils.lerp(autoRings[i].scale.x, autoScale, 0.08));
    }
  }

  return { scene, keyframes, update };
}
