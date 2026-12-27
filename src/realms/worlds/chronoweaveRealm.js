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
 * 03 · ChronoWeave — "L'Elica Temporale"
 * Temporal & Evidence Vector Index: 0.979 Trusted@1 · 0.057ms p50 · 31.6x · Awesome-MCP #10868
 */
export function createRealm() {
  const scene = new THREE.Scene();
  createStudioLighting(scene, {
    bgColor: '#030a0d',
    fogColor: '#030a0d',
    fogDensity: 0.011,
    keyColor: '#d9fff6',
    keyIntensity: 1.55,
    rimColor: '#22d3aa',
    rimIntensity: 1.55,
    fillColor: '#f59e0b',
    fillIntensity: 0.65,
  });

  const floor = createStudioFloor('#22d3aa', '#f59e0b', 40);
  scene.add(floor.mesh);
  scene.add(createAmbientDust(150, 32, '#22d3aa', '#f59e0b'));

  const obsidianMat = makeObsidianMaterial('#091317', 0.85, 0.24);
  const glassShardMat = makeGlassMaterial('#0a3832', '#10b981', 0.72, 0.65);
  const tealHdr = makeHdrMaterial('#22d3aa', 2.4);
  const amberHdr = makeHdrMaterial('#f59e0b', 2.3);
  const brightHdr = makeHdrMaterial('#b8fff0', 2.6);

  const helixGroup = new THREE.Group();
  scene.add(helixGroup);

  // Double Temporal Helix Spine Curves (y = 0.6 .. 13.6)
  const height = 13.0;
  const turns = 2.6;
  const radius = 3.2;

  const ptsA = [];
  const ptsB = [];
  for (let i = 0; i <= 72; i++) {
    const t = i / 72;
    const ang = t * Math.PI * 2 * turns;
    const y = 0.8 + t * height;
    ptsA.push(new THREE.Vector3(Math.cos(ang) * radius, y, Math.sin(ang) * radius));
    ptsB.push(new THREE.Vector3(Math.cos(ang + Math.PI) * radius, y, Math.sin(ang + Math.PI) * radius));
  }

  const strandA = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsA), 90, 0.075, 8, false),
    tealHdr
  );
  const strandB = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsB), 90, 0.065, 8, false),
    amberHdr
  );
  helixGroup.add(strandA, strandB);

  // 28 Translucent Glass Temporal-Bin Shards & Vector Constellations along chronological strata
  const shards = [];
  const rungPositions = [];
  const shardGeo = new THREE.OctahedronGeometry(0.42, 0);
  const vecNodeGeo = new THREE.SphereGeometry(0.14, 10, 10);

  for (let i = 0; i < 28; i++) {
    const t = i / 27;
    const ang = t * Math.PI * 2 * turns;
    const y = 0.9 + t * (height - 0.2);
    const pA = new THREE.Vector3(Math.cos(ang) * radius, y, Math.sin(ang) * radius);
    const pB = new THREE.Vector3(Math.cos(ang + Math.PI) * radius, y, Math.sin(ang + Math.PI) * radius);

    const isTrusted = i % 4 !== 1; // ~75-80% high-trust verified chain, rest stale/low-trust
    const isQueryMatch = i >= 16 && i <= 20;

    // Glass temporal shard on strand A
    const matA = isTrusted ? glassShardMat.clone() : obsidianMat.clone();
    const shard = new THREE.Mesh(shardGeo, matA);
    shard.position.copy(pA);
    shard.scale.set(0.75, 1.35, 0.75);
    helixGroup.add(shard);

    // Corroborated evidence node on strand B
    const nodeMat = makeHdrMaterial(isTrusted ? '#22d3aa' : '#64748b', isTrusted ? 1.8 : 0.3);
    const nodeB = new THREE.Mesh(vecNodeGeo, nodeMat);
    nodeB.position.copy(pB);
    helixGroup.add(nodeB);

    shards.push({ shard, matA, nodeB, nodeMat, y, t, isTrusted, isQueryMatch, basePos: pA.clone() });

    // Cross-helix provenance filament rung
    if (isTrusted) {
      rungPositions.push(pA.x, pA.y, pA.z, pB.x, pB.y, pB.z);
    }
  }

  // Silky provenance filaments connecting verified strata
  const rungGeo = new THREE.BufferGeometry();
  rungGeo.setAttribute('position', new THREE.Float32BufferAttribute(rungPositions, 3));
  const rungMat = new THREE.LineBasicMaterial({
    color: '#22d3aa',
    transparent: true,
    opacity: 0.35,
  });
  helixGroup.add(new THREE.LineSegments(rungGeo, rungMat));

  // Sub-millisecond Query Shockwave Ring (sweeps smoothly up the helix in Chapter 2!)
  const queryRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.3, 0.09, 12, 64),
    brightHdr
  );
  queryRing.rotation.x = Math.PI / 2;
  queryRing.position.y = 1.0;
  queryRing.visible = false;
  scene.add(queryRing);

  const queryLight = new THREE.PointLight('#22d3aa', 12, 22, 1.8);
  queryLight.position.set(0, 6.5, 0);
  scene.add(queryLight);

  // Chapter 3: Awesome-MCP Crown Orbital Bridge
  const mcpCrown = new THREE.Group();
  mcpCrown.position.set(0, 11.2, 0);
  const crownRing = new THREE.Mesh(new THREE.TorusGeometry(5.8, 0.12, 12, 48), obsidianMat);
  crownRing.rotation.x = Math.PI / 2;
  mcpCrown.add(crownRing);
  const crownGlow = new THREE.Mesh(new THREE.TorusGeometry(5.8, 0.04, 8, 48), amberHdr);
  crownGlow.rotation.x = Math.PI / 2;
  mcpCrown.add(crownGlow);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const dock = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.35, 0.55), i % 2 === 0 ? tealHdr : amberHdr);
    dock.position.set(Math.cos(a) * 5.8, 0, Math.sin(a) * 5.8);
    mcpCrown.add(dock);
  }
  scene.add(mcpCrown);

  const keyframes = [
    { pos: new THREE.Vector3(0, 5.2, 14.5), lookAt: new THREE.Vector3(0, 6.5, 0), orbitAmp: 0.30 },
    { pos: new THREE.Vector3(10.5, 7.6, 8.8), lookAt: new THREE.Vector3(0, 7.2, 0), orbitAmp: 0.25 },
    { pos: new THREE.Vector3(-9.2, 8.8, 9.8), lookAt: new THREE.Vector3(0, 8.6, 0), orbitAmp: 0.22 },
    { pos: new THREE.Vector3(0, 14.2, 16.5), lookAt: new THREE.Vector3(0, 9.5, 0), orbitAmp: 0.30 },
  ];

  function update(delta, { chapterIndex, chapterProgress, ambientTime }) {
    floor.uniforms.uTime.value = ambientTime;
    helixGroup.rotation.y = ambientTime * 0.28;

    // Provenance filament glow intensifies in Ch 1
    rungMat.opacity = chapterIndex === 1 ? 0.45 + chapterProgress * 0.5 : 0.32;

    // Ch 2: Slow-motion luminous query shockwave sweeps vertically through the helix
    const queryY = 0.8 + chapterProgress * height;
    queryRing.visible = chapterIndex === 2;
    if (chapterIndex === 2) {
      queryRing.position.y = queryY;
      const pulse = 1.0 + Math.sin(chapterProgress * Math.PI) * 0.14;
      queryRing.scale.setScalar(pulse);
      queryLight.position.y = queryY;
      queryLight.intensity = 18;
    } else {
      queryLight.position.y = 6.8;
      queryLight.intensity = 11;
    }

    for (const s of shards) {
      s.shard.rotation.y = ambientTime * 0.8 + s.t * 4.0;
      let sc = 0.95;
      if (chapterIndex === 1) {
        // Highlight verified provenance vs dim stale nodes
        s.nodeMat.emissiveIntensity = s.isTrusted ? 2.4 : 0.15;
        sc = s.isTrusted ? 1.12 : 0.65;
      } else if (chapterIndex === 2) {
        const distToWave = Math.abs(s.y - queryY);
        const waveHit = Math.exp(-distToWave * distToWave * 0.55);
        const lockedMatch = s.isQueryMatch && queryY >= s.y - 0.5;
        s.nodeMat.emissiveIntensity = lockedMatch ? 3.2 : 1.0 + waveHit * 2.4;
        sc = lockedMatch ? 1.35 : 0.85 + waveHit * 0.4;
      } else {
        s.nodeMat.emissiveIntensity = s.isTrusted ? 1.8 : 0.45;
        sc = 0.98;
      }
      s.shard.scale.set(0.75 * sc, 1.35 * sc, 0.75 * sc);
    }

    // Ch 3: MCP Crown Bridge docks smoothly into place
    const dockTargetY = chapterIndex === 3 ? 10.6 : 14.5;
    mcpCrown.position.y = THREE.MathUtils.lerp(mcpCrown.position.y, dockTargetY, 1 - Math.exp(-delta * 3.8));
    mcpCrown.rotation.y = -ambientTime * 0.35;
  }

  return { scene, keyframes, update };
}
