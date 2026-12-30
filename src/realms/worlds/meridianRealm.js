import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createStudioLighting, createStudioFloor, makeObsidianMaterial } from '../realmHelpers.js';

const v = (x, y, z) => new THREE.Vector3(x, y, z);
const tau = Math.PI * 2;
const ink = color => new THREE.MeshBasicMaterial({ color, toneMapped: false });

export function createRealm({ qualityTier = 'high' } = {}) {
  const scene = new THREE.Scene();
  createStudioLighting(scene, {
    bgColor: '#030e10', fogColor: '#030e10', fogDensity: 0.008,
    keyColor: '#f1f8ff', keyIntensity: 2.4,
    rimColor: '#15ffbd', rimIntensity: 2.6,
    fillColor: '#e4a95c', fillIntensity: 1.15,
  });
  const floor = createStudioFloor('#137552', '#15ffbd', 42);
  scene.add(floor.mesh);
  const pivot = new THREE.Object3D();
  const box = new RoundedBoxGeometry(1, 1, 1, 1, 0.075);
  const steel = makeObsidianMaterial('#415668', 0.64, 0.35);
  function add(geometry, material, count) {
    const mesh = count ? new THREE.InstancedMesh(geometry, material, count) : new THREE.Mesh(geometry, material);
    scene.add(mesh);
    return mesh;
  }

  // An open nave. Twelve uprights keep the three forward sight lines clear.
  const basalt = makeObsidianMaterial('#173339', 0.56, 0.29);
  const gold = makeObsidianMaterial('#c89b56', 0.65, 0.32);
  const green = ink('#53f7ae');
  const portalAnchor = v(0, 4.9, 0);
  const altar = add(new THREE.CylinderGeometry(8, 8.5, 0.62, 12), basalt);
  altar.position.y = 0.35;
  const dais = add(new THREE.CylinderGeometry(4.5, 5, 0.58, 12), steel);
  dais.position.y = 0.92;
  const ledges = add(new THREE.TorusGeometry(1, 0.009, 6, 72).rotateX(Math.PI / 2), green, 3);
  [3.7, 5.3, 7.6].forEach((radius, i) => {
    pivot.position.set(0, i ? 0.66 : 1.21, 0);
    pivot.scale.setScalar(radius);
    pivot.updateMatrix();
    ledges.setMatrixAt(i, pivot.matrix);
  });
  const columns = add(box, basalt, 12);
  const bands = add(box, gold, 36);
  const caps = add(box, steel, 24);
  const inlays = add(box, ink('#ffffff'), 12);
  for (let i = 0; i < 12; i++) {
    const a = (i + 0.5) * tau / 12;
    const h = 4.85 - 2.65 * Math.cos(a);
    function place(mesh, index, r, y, w, height, d) {
      pivot.position.set(r * Math.sin(a), y, r * Math.cos(a));
      pivot.rotation.set(0, a, 0);
      pivot.scale.set(w, height, d);
      pivot.updateMatrix();
      mesh.setMatrixAt(index, pivot.matrix);
    }
    place(columns, i, 6.9, 0.65 + h / 2, 0.94, h, 0.72);
    place(caps, i * 2, 6.9, 0.85, 1.18, 0.41, 1.12);
    place(caps, i * 2 + 1, 6.9, 0.77 + h, 1, 0.22, 0.86);
    place(inlays, i, 6.9, h / 2 + 0.75, 0.095, h - 0.62, 0.76);
    for (let j = 0; j < 3; j++) place(bands, 3 * i + j, 6.9, h + 0.53 - j * 0.14, 1, 0.06, 0.8);
  }

  // A cut jade kernel in a brass setting. Keep the centre luminous on ECO.
  const gem = new THREE.DodecahedronGeometry(1.72);
  const crystal = add(gem, new THREE.MeshPhysicalMaterial({
    color: '#104834', roughness: 0.16, metalness: 0.42, clearcoat: 1,
    transparent: true, opacity: 0.61, depthWrite: false, side: THREE.DoubleSide,
    emissive: '#008f57', emissiveIntensity: 0.21, flatShading: true,
  }));
  crystal.position.copy(portalAnchor);
  const cage = new THREE.LineSegments(new THREE.EdgesGeometry(gem), new THREE.LineBasicMaterial({ color: '#9effda' }));
  crystal.add(cage);
  const heart = add(new THREE.OctahedronGeometry(0.82), green);
  heart.position.copy(portalAnchor);
  const lens = add(new THREE.TorusGeometry(2.08, 0.115, 10, 80), gold);
  lens.position.copy(portalAnchor);
  const source = new THREE.PointLight('#30ffae', 44, 13);
  source.position.copy(portalAnchor);
  scene.add(source);

  // The graph is illustrative. Every path has a main step and two alternatives.
  const paths = [];
  const up = v(0, 1, 0);
  const axis = v(0, 0, 0);
  for (const side of [-1, 1]) {
    const origin = v(side * 0.68, 6.47, 0.4);
    const fork = v(side * 2.1, 8.03, 0.48);
    const step = v(side * 3.2, 9.28, 1.12);
    const top = v(side * 4.76, 10.36, 1.08);
    paths.push(
      [origin, fork, side], [fork, step, side], [step, top, side],
      [fork, v(side * 4.75, 8.17, 0.36), 0], [step, v(side * 2.42, 10.85, -0.5), 0],
      [fork, v(side * 1.04, 9.82, -0.65), 0],
    );
  }
  const lines = add(new THREE.CylinderGeometry(1, 1, 1, 7), ink('#ffffff'), paths.length);
  const tips = add(new THREE.OctahedronGeometry(1), ink('#ffffff'), paths.length);
  const cursor = add(new THREE.SphereGeometry(0.16, 12, 8), ink('#fff9ec'));
  const violet = new THREE.Color('#d39aff');
  const idle = new THREE.Color('#377b75');
  const dark = new THREE.Color('#193439');
  const flare = new THREE.Color('#9cffe0');

  // Ninety-two shards in four indexed tiers. Only the documentation reports
  // a verification result. Nothing here evaluates a proof.
  const lattice = add(new THREE.OctahedronGeometry(0.16), ink('#6cd5bc'), 92);
  for (let i = 0; i < 92; i++) {
    const a = tau * (i % 23) / 23 + Math.floor(i / 23) * 0.15;
    pivot.position.set(Math.sin(a) * 4.35, 3.4 + Math.floor(i / 23) * 0.93, Math.cos(a) * 3.45);
    pivot.rotation.set(0, a, 0);
    pivot.scale.set(0.75, 1.22, 0.75);
    pivot.updateMatrix();
    lattice.setMatrixAt(i, pivot.matrix);
  }
  const ports = add(box, gold, 17);
  const lamps = add(box, ink('#ffcf7e'), 17);
  for (let i = 0; i < 17; i++) {
    const a = tau * i / 17;
    pivot.position.set(9.2 * Math.sin(a), 3.8, 9.2 * Math.cos(a));
    pivot.rotation.set(0, a, 0);
    pivot.scale.set(0.94, 0.7, 0.8);
    pivot.updateMatrix();
    ports.setMatrixAt(i, pivot.matrix);
    pivot.scale.set(0.61, 0.76, 0.34);
    pivot.updateMatrix();
    lamps.setMatrixAt(i, pivot.matrix);
  }

  let selected = 0;
  function act(id) {
    if (id === 'left' || id === 'right') {
      const side = id === 'left' ? -1 : 1;
      selected = selected === side ? 0 : side;
    }
    if (id === 'replay') selected = 0;
  }
  function getDemo(chapter, lang) {
    const t = (it, en) => lang === 'it' ? it : en;
    if (chapter === 3) return {
      note: t('I moduli dorati rappresentano gli strumenti MCP.', 'The gold modules represent MCP tools.'),
      actions: [{ id: 'replay', label: t('Rivedi', 'Replay') }, { id: 'code', label: t('Apri il codice', 'Open code') }],
    };
    return {
      note: chapter === 2
        ? t('Schema illustrativo. La fonte documenta la verifica con Lean 4.',
          'Illustration only. The source documents the Lean 4 checks.')
        : selected
          ? t('Il ramo viola isola un percorso possibile. Selezionalo di nuovo per tornare.',
            'The violet branch isolates one possible path. Select it again to reset.')
          : t('Scegli un ramo dello schema. Qui non viene eseguita una prova.',
            'Choose a branch in the diagram. No proof runs here.'),
      actions: [
        { id: 'left', label: t('Ramo sinistro', 'Left branch'), pressed: selected === -1 },
        { id: 'right', label: t('Ramo destro', 'Right branch'), pressed: selected === 1 },
      ],
    };
  }
  function setQuality(tier) { bands.visible = cage.visible = tier !== 'eco'; }
  setQuality(qualityTier);
  let prevChapter, prevSelection;
  function update(_delta, { chapterIndex: ch, simTime: time, chapterProgress: p }) {
    floor.uniforms.uTime.value = time;
    crystal.rotation.set(0.33, time * 0.16, 0.22);
    heart.rotation.y = -time * 0.28;
    lens.rotation.set(0.1, Math.sin(time * 0.36) * 0.36, 0);
    lattice.rotation.y = time * 0.09;
    const side = selected || (ch === 1 || ch === 2 ? 1 : 0);
    if (ch !== prevChapter || selected !== prevSelection) {
      prevChapter = ch;
      prevSelection = selected;
      lines.visible = tips.visible = ch !== 3;
      cursor.visible = Boolean(side) && ch !== 3;
      lattice.visible = ch === 2;
      ports.visible = lamps.visible = ch === 3;
      paths.forEach(([a, b, branch], i) => {
        const lit = branch && branch === side;
        const tint = lit ? violet : side ? dark : idle;
        const radius = lit ? 0.066 : side ? 0.025 : 0.04;
        axis.subVectors(b, a);
        pivot.position.lerpVectors(a, b, 0.5);
        pivot.scale.set(radius, axis.length(), radius);
        pivot.quaternion.setFromUnitVectors(up, axis.normalize());
        pivot.updateMatrix();
        lines.setMatrixAt(i, pivot.matrix);
        lines.setColorAt(i, tint);
        pivot.position.copy(b);
        pivot.scale.setScalar(lit ? 0.36 : 0.18);
        pivot.updateMatrix();
        tips.setMatrixAt(i, pivot.matrix);
        tips.setColorAt(i, tint);
      });
      lines.instanceMatrix.needsUpdate = lines.instanceColor.needsUpdate = true;
      tips.instanceMatrix.needsUpdate = tips.instanceColor.needsUpdate = true;
    }
    if (cursor.visible) {
      const t = p * 3;
      const index = Math.min(2, Math.floor(t));
      const [a, b] = paths[(side > 0 ? 6 : 0) + index];
      cursor.position.lerpVectors(a, b, t - index);
    }
    for (let i = 0; i < 12; i++) inlays.setColorAt(i, side ? dark : ch === 0 && i < p * 12 ? flare : idle);
    inlays.instanceColor.needsUpdate = true;
  }
  const keyframes = [
    { pos: v(0.5, 12, 22), lookAt: v(0, 4.9, 0), fitWidth: 18.5, fitHeight: 14.8, orbitAmp: 0.07 },
    { pos: v(-2.2, 8.6, 16), lookAt: v(0, 6.8, 0), fitWidth: 14.7, fitHeight: 10.6, orbitAmp: 0.04 },
    { pos: v(1.8, 11, 18), lookAt: v(0, 6.3, 0), fitWidth: 15.6, fitHeight: 12.5, orbitAmp: 0.06 },
    { pos: v(1.1, 19, 21), lookAt: v(0, 4.4, 0), fitWidth: 23, fitHeight: 17, orbitAmp: 0.07 },
  ];
  return { scene, portalAnchor, keyframes, update, act, getDemo, setQuality };
}
