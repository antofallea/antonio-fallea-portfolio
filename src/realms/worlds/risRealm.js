import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createStudioLighting, createStudioFloor, makeObsidianMaterial } from '../realmHelpers.js';

const v = (x, y, z) => new THREE.Vector3(x, y, z);
const tau = Math.PI * 2;
const ink = color => new THREE.MeshBasicMaterial({ color, toneMapped: false });

export function createRealm({ qualityTier = 'high' } = {}) {
  const scene = new THREE.Scene();
  createStudioLighting(scene, {
    bgColor: '#040b18', fogColor: '#040b18', fogDensity: 0.008,
    keyColor: '#f1f8ff', keyIntensity: 2.4,
    rimColor: '#41cdff', rimIntensity: 2.6,
    fillColor: '#ff9b43', fillIntensity: 1.15,
  });
  const floor = createStudioFloor('#245185', '#41cdff', 42);
  scene.add(floor.mesh);
  const pivot = new THREE.Object3D();
  const box = new RoundedBoxGeometry(1, 1, 1, 1, 0.075);
  const steel = makeObsidianMaterial('#415668', 0.64, 0.35);
  function add(geometry, material, count) {
    const mesh = count ? new THREE.InstancedMesh(geometry, material, count) : new THREE.Mesh(geometry, material);
    scene.add(mesh);
    return mesh;
  }

  const portalAnchor = v(0, 5.2, 1.5);
  const gold = ink('#ffce80');
  const white = ink('#e0fff8');
  const glassBlue = makeObsidianMaterial('#188ccc', 0.39, 0.26);
  const glassGold = makeObsidianMaterial('#e48731', 0.43, 0.31);
  glassBlue.emissive.set('#084377');
  glassGold.emissive.set('#783111');
  const sphere = new THREE.SphereGeometry(1, 16, 12);
  const ball = add(new THREE.SphereGeometry(0.85, 32, 24), glassBlue);
  const cube = add(box, glassGold);
  const alternate = add(box, glassGold);
  cube.scale.setScalar(1.43);
  alternate.scale.setScalar(1.43);

  // The secondary populations remain behind the foreground pair. The two
  // datasets share a layout so comparable neighborhoods remain easy to see.
  const n = 36;
  const left = add(sphere, glassBlue, n);
  const right = add(box, glassGold, n);
  const strands = [];
  for (const sign of [-1, 1]) {
    const cloud = sign < 0 ? left : right;
    const points = [];
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const a = i * 2.39996;
      const r = 3.3 * Math.sqrt(1 - (2 * t - 1) ** 2);
      pivot.position.set(sign * (6.6 + Math.cos(a) * r), 1.66 + t * 7.1, -2.35 + Math.sin(a) * r);
      pivot.rotation.set(0.3, a, 0.24);
      pivot.scale.setScalar((0.2 + i % 4 * 0.045) * (sign > 0 ? 1.72 : 1));
      pivot.updateMatrix();
      cloud.setMatrixAt(i, pivot.matrix);
      points.push(pivot.position.clone());
      if (i >= 5) strands.push(points[i - 5], points[i]);
      if (i >= 8) strands.push(points[i - 8], points[i]);
    }
  }
  const graph = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(strands),
    new THREE.LineBasicMaterial({ color: '#548c9e', transparent: true, opacity: 0.44, depthWrite: false }));
  scene.add(graph);
  const plinths = add(new THREE.CylinderGeometry(3.62, 3.84, 0.45, 54), steel, 2);
  const rims = add(new THREE.TorusGeometry(3.4, 0.041, 8, 70).rotateX(Math.PI / 2), ink('#709cb2'), 2);
  for (let i = 0; i < 2; i++) {
    pivot.position.set(i ? 6.6 : -6.6, 0.32, -2.35);
    pivot.rotation.set(0, 0, 0);
    pivot.scale.setScalar(1);
    pivot.updateMatrix();
    plinths.setMatrixAt(i, pivot.matrix);
    pivot.position.y = 0.56;
    pivot.updateMatrix();
    rims.setMatrixAt(i, pivot.matrix);
  }

  // A complete solid edge means one candidate. A fork of separate dashes
  // means that the very same neighbors support both alternatives.
  const links = add(new THREE.CylinderGeometry(0.05, 0.05, 1, 7), white, 18);
  const ties = add(new THREE.CylinderGeometry(0.03, 0.03, 1, 6), gold, 9);
  const supportsA = add(sphere, white, 3);
  const supportsB = add(box, white, 3);
  const rings = add(new THREE.TorusGeometry(1.28, 0.041, 8, 54), gold, 3);
  for (const item of [links, ties, supportsA, supportsB, rings]) item.frustumCulled = false;
  const up = v(0, 1, 0);
  const axis = v(0, 0, 0);
  const neighbor = v(0, 0, 0);
  function segment(batch, index, from, to, start = 0, end = 1) {
    axis.subVectors(to, from);
    pivot.position.lerpVectors(from, to, (start + end) / 2);
    pivot.scale.set(1, axis.length() * (end - start), 1);
    pivot.quaternion.setFromUnitVectors(up, axis.normalize());
    pivot.updateMatrix();
    batch.setMatrixAt(index, pivot.matrix);
  }
  const probe = add(new THREE.SphereGeometry(0.17, 12, 8), gold);
  const lamp = new THREE.PointLight('#d3f0ff', 38, 12);
  lamp.position.set(0, 7.5, 5.9);
  scene.add(lamp);

  let choice = null;
  const mode = chapter => choice ?? (chapter === 0 ? 'all' : chapter === 3 ? 'ambiguous' : 'pair');
  function act(id, chapter) {
    if (id === 'pair' || id === 'ambiguous') choice = mode(chapter) === id ? 'all' : id;
    if (id === 'all') choice = 'all';
  }
  function getDemo(chapter, lang) {
    const t = (it, en) => lang === 'it' ? it : en;
    const state = mode(chapter);
    return {
      note: state === 'ambiguous'
        ? t('Esempio. Due cubi hanno gli stessi vicini. Le linee tratteggiate indicano il dubbio.',
          'Example. Two cubes share the same neighbors. Dashed lines signal uncertainty.')
        : state === 'pair'
          ? t('Esempio. Tre legami in comune sostengono la coppia, senza provarne l’identità.',
            'Example. Three shared links support this match without proving identity.')
          : t('Esempio. Scegli una coppia per confrontare i vicini nei due archivi.',
            'Example. Select a pair to compare neighbors from the two collections.'),
      actions: [
        { id: 'pair', label: t('Isola coppia', 'Isolate pair'), pressed: state === 'pair' },
        { id: 'ambiguous', label: t('Caso ambiguo', 'Ambiguous case'), pressed: state === 'ambiguous' },
        ...(state === 'all' ? [] : [{ id: 'all', label: t('Tutti', 'All') }]),
      ],
    };
  }
  let detail;
  function setQuality(tier) {
    detail = tier !== 'eco';
    rims.visible = graph.visible = detail;
    left.count = right.count = detail ? n : 24;
  }
  setQuality(qualityTier);
  let previousState, previousChapter;
  function update(_delta, { chapterIndex, simTime: time, chapterProgress: p }) {
    floor.uniforms.uTime.value = time;
    const state = mode(chapterIndex);
    const split = state === 'ambiguous';
    const focus = state !== 'all';
    if (previousState !== state || previousChapter !== chapterIndex) {
      previousState = state;
      previousChapter = chapterIndex;
      const spread = focus ? (chapterIndex === 2 ? 1.9 : 2.55) : 3.37;
      ball.position.set(-spread, 5.2, 2.6);
      cube.position.set(spread, split ? 6.74 : 5.2, 2.6);
      alternate.position.set(spread, 3.66, 2.6);
      alternate.visible = split;
      graph.material.opacity = focus ? 0.1 : 0.44;
      const tint = new THREE.Color().setScalar(focus ? 0.095 : 1);
      for (let i = 0; i < n; i++) {
        left.setColorAt(i, tint);
        right.setColorAt(i, tint);
      }
      left.instanceColor.needsUpdate = right.instanceColor.needsUpdate = true;
      ties.visible = supportsA.visible = supportsB.visible = links.visible = rings.visible = focus;
      probe.visible = focus && !split;
      rings.count = split ? 3 : 2;
      [ball, cube, alternate].forEach((object, i) => {
        pivot.position.copy(object.position);
        pivot.rotation.set(0, 0, 0);
        pivot.scale.setScalar(1);
        pivot.updateMatrix();
        rings.setMatrixAt(i, pivot.matrix);
      });
      links.count = split ? 18 : 1;
      if (!split) segment(links, 0, ball.position, cube.position);
      else for (let i = 0; i < 18; i++) {
        const node = i < 9 ? cube : alternate;
        segment(links, i, ball.position, node.position, (i % 9) / 9, ((i % 9) + 0.53) / 9);
      }
      ties.count = split ? 9 : 6;
      for (let i = 0; i < 3; i++) {
        for (const sign of [-1, 1]) {
          neighbor.set(sign * (spread + (i === 1 ? 3.25 : 2.31)), 5.2 + (i - 1) * 2.8, 2.4);
          pivot.position.copy(neighbor);
          pivot.rotation.set(0.22, 0.45, 0.18);
          pivot.scale.setScalar(sign < 0 ? 0.36 : 0.62);
          pivot.updateMatrix();
          (sign < 0 ? supportsA : supportsB).setMatrixAt(i, pivot.matrix);
          segment(ties, i + (sign < 0 ? 0 : 3), sign < 0 ? ball.position : cube.position, neighbor);
          if (sign > 0 && split) segment(ties, i + 6, alternate.position, neighbor);
        }
      }
      for (const mesh of [rings, links, ties, supportsA, supportsB]) mesh.instanceMatrix.needsUpdate = true;
    }
    probe.position.lerpVectors(ball.position, cube.position, 0.5 - 0.42 * Math.cos(p * tau));
    cube.rotation.set(0.24, 0.51 + 0.15 * Math.sin(time), -0.12);
    alternate.rotation.copy(cube.rotation);
  }
  const keyframes = [
    { pos: v(1.2, 9, 22), lookAt: portalAnchor, fitWidth: 22.4, fitHeight: 11.6, orbitAmp: 0.11 },
    { pos: v(-3.8, 8.5, 18), lookAt: portalAnchor, fitWidth: 17.5, fitHeight: 10.4, orbitAmp: 0.08 },
    { pos: v(2.6, 7.3, 16), lookAt: portalAnchor, fitWidth: 15.7, fitHeight: 9.6, orbitAmp: 0.08 },
    { pos: v(-1.6, 9, 18), lookAt: portalAnchor, fitWidth: 17.7, fitHeight: 11.1, orbitAmp: 0.06 },
  ];
  return { scene, keyframes, portalAnchor, update, getDemo, act, setQuality };
}
