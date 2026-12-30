import * as THREE from 'three';
import { createStudioLighting, createStudioFloor, makeHdrMaterial } from '../realmHelpers.js';

const v = (x, y, z) => new THREE.Vector3(x, y, z);
const tau = Math.PI * 2;

// Two drives in section. The middle platter moves clear of the housing.
export function createRealm({ qualityTier = 'high' } = {}) {
  const scene = new THREE.Scene();
  createStudioLighting(scene, {
    bgColor: '#040b17', fogColor: '#0b203b', fogDensity: 0.012, keyIntensity: 1.95,
    rimColor: '#3e98ff', rimIntensity: 1.85, fillColor: '#9abaff', fillIntensity: 1.1,
  });
  const floor = createStudioFloor('#2294ff', '#3264ad', 35);
  scene.add(floor.mesh);

  const metal = (color, roughness, metalness = 0.68) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const shell = metal('#526888', 0.51);
  const dark = metal('#19273a', 0.58, 0.45);
  const nickel = metal('#9fb5cf', 0.43);
  const platter = metal('#6c99c5', 0.49, 0.84);
  const track = makeHdrMaterial('#207bfc', 0.8);
  const active = makeHdrMaterial('#ff9529', 1.45);
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 64);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const shape = new THREE.Shape();
  // Leave the front of the sleeve open. The solid end faces show wall thickness.
  shape.absarc(0, 0, 3.12, -0.22, Math.PI + 0.22, false);
  shape.absarc(0, 0, 2.79, Math.PI + 0.22, -0.22, true);
  shape.closePath();
  const sleeve = new THREE.ExtrudeGeometry(shape, {
    depth: 1, bevelSize: 0.04, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 32,
  });
  sleeve.rotateX(-Math.PI / 2);
  const engravings = [];
  function part(parent, geometry, material, y, r = 1, h = 1) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.scale.set(r, h, r);
    mesh.position.y = y;
    parent.add(mesh);
    return mesh;
  }
  function drive(x, z, scale) {
    const bay = new THREE.Group();
    scene.add(bay);
    bay.position.set(x, 0, z);
    bay.scale.setScalar(scale);
    part(bay, cylinder, dark, 0.39, 3.33, 0.66);
    part(bay, cylinder, track, 0.64, 3.35, 0.05);
    part(bay, cylinder, shell, 0.81, 3.26, 0.25);
    part(bay, sleeve, shell, 1.1, 1, 3.94);
    part(bay, sleeve, nickel, 5.13, 1.01, 0.09);
    part(bay, sleeve, track, 4.93, 1.013, 0.065);
    const lid = new THREE.Group();
    bay.add(lid);
    part(lid, cylinder, dark, 0, 3.07, 0.27);
    part(lid, cylinder, shell, 0.18, 2.97, 0.12);
    part(lid, cylinder, dark, 0.26, 1.35, 0.09);
    part(lid, cylinder, nickel, 0.33, 0.81, 0.1);
    part(lid, cylinder, track, 0.4, 0.38, 0.05);
    const discs = [];
    const marks = new THREE.InstancedMesh(box, nickel, 72);
    const stamp = new THREE.Object3D();
    for (let i = 0; i < 72; i++) {
      const a = i * tau / 72;
      stamp.position.set(2.57 * Math.sin(a), 0.25, 2.57 * Math.cos(a));
      stamp.scale.set(0.022, 0.014, i % 6 === 0 ? 0.36 : 0.13);
      stamp.rotation.y = a;
      stamp.updateMatrix();
      marks.setMatrixAt(i, stamp.matrix);
    }
    engravings.push(marks);
    lid.add(marks);
    for (let i = 0; i < 3; i++) {
      const disc = new THREE.Group();
      bay.add(disc);
      part(disc, cylinder, dark, -0.17, 2.71, 0.22);
      part(disc, cylinder, platter, 0, 2.65, 0.17);
      const rim = part(disc, cylinder, track, -0.06, 2.74, 0.08);
      part(disc, cylinder, nickel, 0.16, 0.74, 0.16);
      const hub = part(disc, cylinder, track, 0.27, 0.46, 0.08);
      discs.push({ disc, rim, hub });
    }
    return { lid, discs };
  }
  const main = drive(-2.7, 0, 1);
  const backup = drive(4.5, -1.15, 0.74);
  const curve = new THREE.CubicBezierCurve3(v(-0.75, 3.36, 3.16), v(1.05, 6, 3.3),
    v(4.4, 6.1, 3.3), v(4.5, 2.61, 0.65));
  const cable = part(scene, new THREE.TubeGeometry(curve, 42, 0.05, 8), track, 0);
  const jacket = part(scene, new THREE.TubeGeometry(curve, 42, 0.19, 8),
    new THREE.MeshBasicMaterial({ color: '#409fff', transparent: true, opacity: 0.17, depthWrite: false }), 0);
  const bead = part(scene, new THREE.SphereGeometry(0.25, 18, 12), active, 0);
  const portalAnchor = v(-2.7, 3.2, 1);
  const keyframes = [
    { pos: v(3, 10.1, 15), lookAt: v(-0.5, 3.45, 1.1), fitWidth: 15.1, fitHeight: 11, orbitAmp: 0.11 },
    { pos: v(-2.5, 8.5, 15), lookAt: v(0, 3.35, 1), fitWidth: 15.8, fitHeight: 10.6, orbitAmp: 0.09 },
    { pos: v(4.4, 11.6, 14), lookAt: v(0, 3.25, 1.25), fitWidth: 15.2, fitHeight: 11.5, orbitAmp: 0.09 },
    { pos: v(6.6, 12.6, 15), lookAt: v(-0.2, 3.4, 1.2), fitWidth: 15, fitHeight: 11.7, orbitAmp: 0.11 },
  ];

  let selection = null;
  let tier;
  const state = chapter => selection ?? [0, 1, 1, 2][chapter];
  function act(id, chapter) {
    if (id === 'volume') selection = state(chapter) ? 0 : 1;
    if (id === 'transfer') selection = state(chapter) === 2 ? 1 : 2;
    if (id === 'replay') selection = null;
  }
  function getDemo(chapter, lang) {
    const t = (it, en) => lang === 'it' ? it : en;
    const step = state(chapter);
    return {
      note: [
        t('Il taglio nel guscio rivela i tre dischi. Seleziona quello centrale.',
          'The cutaway reveals three drives. Select the middle one.'),
        t('Simulazione. La traccia collega il volume estratto al secondo alloggiamento.',
          'Simulation. The link leads from the selected volume to the second bay.'),
        t('Copia simulata. I due dischi con il bordo ambra contengono gli stessi dati.',
          'Simulated copy. Both amber-edged platters hold the same data.'),
      ][step],
      actions: [
        { id: 'volume', pressed: step > 0, label: step ? t('Ricomponi', 'Close bay') : t('Apri volume', 'Open volume') },
        { id: 'transfer', pressed: step === 2, label: step === 2 ? t('Annulla copia', 'Undo copy') : t('Simula copia', 'Simulate copy') },
      ],
    };
  }
  function setQuality(next) {
    tier = next;
    for (const m of engravings) m.visible = tier !== 'eco';
  }
  setQuality(qualityTier);
  function pose(bay, open, hot) {
    bay.lid.position.y = open ? 6.62 : 5.41;
    for (let i = 0; i < 3; i++) {
      const { disc, hub, rim } = bay.discs[i];
      disc.position.y = 3.1 + (i - 1) * (open ? 1.73 : 1.04);
      disc.position.z = open && i === 1 ? 2.12 : 0;
      hub.material = rim.material = hot && i === 1 ? active : track;
    }
  }
  function update(_delta, { chapterIndex, simTime, reducedMotion }) {
    const step = state(chapterIndex);
    floor.uniforms.uTime.value = simTime;
    pose(main, step > 0, step > 0);
    pose(backup, step === 2, step === 2);
    cable.visible = bead.visible = step > 0;
    jacket.visible = step > 0 && tier !== 'eco';
    cable.material = step === 2 ? active : track;
    const u = reducedMotion ? 0.55 : (simTime * 0.29) % 1;
    curve.getPoint(step === 2 ? 1 : u, bead.position);
  }
  return { scene, portalAnchor, keyframes, update, getDemo, act, setQuality };
}
