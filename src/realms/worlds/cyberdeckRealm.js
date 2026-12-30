import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createStudioLighting, createStudioFloor, makeHdrMaterial } from '../realmHelpers.js';

const v = (x, y, z) => new THREE.Vector3(x, y, z);

// A physical motherboard and a translucent guest. Only the guest state changes.
export function createRealm({ qualityTier = 'high' } = {}) {
  const scene = new THREE.Scene();
  createStudioLighting(scene, {
    bgColor: '#0c0815', fogColor: '#1e0e2d', fogDensity: 0.012, keyIntensity: 2.45,
    rimColor: '#b378ff', rimIntensity: 3.65, fillColor: '#ffa777', fillIntensity: 1.4,
  });
  const floor = createStudioFloor('#9154d4', '#694097', 36);
  scene.add(floor.mesh);
  const metal = (color, roughness = 0.31) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.54 });
  const graphite = metal('#272735');
  const steel = metal('#83889d', 0.23);
  const ceramic = metal('#53386e');
  const rim = makeHdrMaterial('#935ce8', 0.92);
  const current = makeHdrMaterial('#ff9d3e', 1.42);
  const original = makeHdrMaterial('#86f2fa', 0.94);
  const cover = new THREE.MeshPhysicalMaterial({
    color: '#b48cff', emissive: '#4b1f89', emissiveIntensity: 0.55,
    roughness: 0.13, metalness: 0.18, clearcoat: 1, transparent: true, opacity: 0.28, depthWrite: false,
  });
  const box = new THREE.BoxGeometry(1, 1, 1);
  const bevel = new RoundedBoxGeometry(1, 1, 1, 2, 0.07);
  const post = new THREE.CylinderGeometry(1, 1, 1, 16);
  const guest = new THREE.Group();
  scene.add(guest);
  guest.position.y = 4;
  function part(parent, geometry, material, x, y, z, w, h, d) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    parent.add(mesh);
    return mesh;
  }
  const stamp = new THREE.Object3D();
  function batch(parent, material, pieces) {
    const mesh = new THREE.InstancedMesh(box, material, pieces.length);
    pieces.forEach(([x, y, z, w, h, d], i) => {
      stamp.position.set(x, y, z);
      stamp.scale.set(w, h, d);
      stamp.updateMatrix();
      mesh.setMatrixAt(i, stamp.matrix);
    });
    parent.add(mesh);
    return mesh;
  }

  part(scene, bevel, graphite, 0, 0.49, 0, 12, 0.84, 8.6);
  part(scene, bevel, steel, 0, 0.96, 0, 11.9, 0.16, 8.5);
  part(scene, bevel, graphite, 0, 1.14, 0, 11.5, 0.3, 8.12);
  part(scene, bevel, steel, 0, 1.43, 0, 4.65, 0.26, 3.58);
  part(scene, bevel, graphite, 0, 1.65, 0, 3.96, 0.28, 2.89);
  const fins = [], slots = [], pins = [], traces = [];
  for (let i = 0; i < 38; i++) slots.push([-5.05 + i * 0.273, 0.52, 4.302, 0.097, 0.48, 0.025]);
  for (let i = 0; i < 14; i++) fins.push([-1.73 + i * 0.266, 1.96, 0, 0.107, 0.37, 2.46]);
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const z = (i - 3) * 0.64;
      pins.push([sign * 4.27, 1.49, z, 1.12, 0.34, 0.48]);
      traces.push([sign * 3.01, 1.31, z * 0.84, 2.19, 0.018, 0.041]);
    }
    for (let i = 0; i < 12; i++) {
      traces.push([(i - 5.5) * 0.26, 1.31, sign * 2.51, 0.038, 0.013, 1.76]);
    }
    for (const z of [-2.84, 2.84]) {
      part(scene, post, steel, sign * 4.58, 1.71, z, 0.27, 0.84, 0.27);
      part(scene, post, rim, sign * 4.58, 2.16, z, 0.21, 0.08, 0.21);
      part(scene, post, cover, sign * 4.58, 3.02, z, 0.067, 1.7, 0.067);
    }
  }
  batch(scene, steel, pins);
  batch(scene, rim, traces);
  const vents = batch(scene, steel, slots);
  const heatsink = batch(scene, steel, fins);

  // The illuminated positions on the three parallel rails encode a snapshot.
  part(guest, bevel, ceramic, 0, 0, 0, 10.1, 0.42, 6.72);
  part(guest, bevel, rim, 0, 0.22, 0, 10.15, 0.065, 6.74);
  part(guest, bevel, graphite, 0, 0.34, 0, 9.91, 0.2, 6.55);
  part(guest, bevel, cover, 0, 1.86, 0, 10.22, 3.18, 6.91);
  const rails = [], markers = [];
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 2.78;
    part(guest, bevel, ceramic, x, 0.6, 0, 2.31, 0.27, 5.48);
    const tower = new THREE.Group();
    tower.position.set(x, 0.73, 0);
    guest.add(tower);
    part(tower, bevel, steel, 0, 0.5, 0, 1.88, 1, 3.85);
    part(tower, bevel, graphite, 0, 1.03, 0, 1.71, 0.05, 3.64);
    const cap = part(tower, box, current, 0, 0.88, 0, 1.9, 0.095, 3.87);
    const top = part(tower, box, current, 0, 1.064, 0, 1.19, 0.02, 0.25);
    for (let j = 0; j < 5; j++) markers.push([x, 0.91 + 0.43 * j, 2.6, 0.95, 0.056, 0.091]);
    rails.push({ tower, cap, top });
  }
  const scale = batch(guest, rim, markers);
  const portalAnchor = v(0, 4.9, 0);
  const keyframes = [
    { pos: v(8.7, 10.4, 17.4), lookAt: v(0, 3.6, 0), fitWidth: 16.8, fitHeight: 12.6, orbitAmp: 0.095 },
    { pos: v(-6.4, 12, 14), lookAt: v(0, 4.8, 0), fitWidth: 15.6, fitHeight: 11, orbitAmp: 0.08 },
    { pos: v(0.9, 8.6, 16), lookAt: v(0, 4.25, 0), fitWidth: 14.2, fitHeight: 11.2, orbitAmp: 0.035 },
    { pos: v(7, 9, 16.7), lookAt: v(0, 3.6, 0), fitWidth: 16.6, fitHeight: 12.2, orbitAmp: 0.1 },
  ];

  let restored = false;
  function act(id) {
    if (id === 'rewind') restored = true;
    if (id === 'edited' || id === 'replay') restored = false;
  }
  function getDemo(chapter, lang) {
    const t = (it, en) => lang === 'it' ? it : en;
    return {
      note: restored
        ? t('Snapshot simulato. I tre moduli tornano alla stessa altezza. La base resta ferma.',
          'Simulated snapshot. The three modules align again. The host stays unchanged.')
        : t('Esempio. I tre moduli della macchina virtuale hanno altezze diverse.',
          'Example. The three virtual machine modules have different heights.'),
      actions: [
        { id: 'rewind', label: t('Ripristina', 'Restore'), pressed: restored },
        { id: 'edited', label: t('Modifiche', 'Edited'), pressed: !restored },
      ],
    };
  }
  function setQuality(tier) {
    vents.visible = heatsink.visible = scale.visible = tier !== 'eco';
  }
  setQuality(qualityTier);
  const heights = [0.59, 2.24, 1.26];
  function update(_delta, { simTime, chapterIndex }) {
    floor.uniforms.uTime.value = simTime;
    rim.emissiveIntensity = chapterIndex === 0 || chapterIndex === 3 ? 0.82 : 0.49;
    for (let i = 0; i < rails.length; i++) {
      const { tower, cap, top } = rails[i];
      tower.scale.y = restored ? 1.32 : heights[i];
      cap.material = top.material = restored ? original : current;
    }
  }
  return { scene, portalAnchor, keyframes, update, getDemo, act, setQuality };
}
