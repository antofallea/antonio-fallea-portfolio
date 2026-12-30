import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createStudioLighting, createStudioFloor, makeObsidianMaterial } from '../realmHelpers.js';

const v = (x, y, z) => new THREE.Vector3(x, y, z);
const tau = Math.PI * 2;
const ink = color => new THREE.MeshBasicMaterial({ color, toneMapped: false });

export function createRealm({ qualityTier = 'high' } = {}) {
  const scene = new THREE.Scene();
  createStudioLighting(scene, {
    bgColor: '#030e13', fogColor: '#030e13', fogDensity: 0.008,
    keyColor: '#f1f8ff', keyIntensity: 2.4,
    rimColor: '#15e8ce', rimIntensity: 2.6,
    fillColor: '#ffb361', fillIntensity: 1.15,
  });
  const floor = createStudioFloor('#096966', '#15e8ce', 42);
  scene.add(floor.mesh);
  const pivot = new THREE.Object3D();
  const box = new RoundedBoxGeometry(1, 1, 1, 1, 0.075);
  const steel = makeObsidianMaterial('#415668', 0.64, 0.35);
  function add(geometry, material, count) {
    const mesh = count ? new THREE.InstancedMesh(geometry, material, count) : new THREE.Mesh(geometry, material);
    scene.add(mesh);
    return mesh;
  }

  // Three dates of a fictional notice. A turn is one time interval. Offset
  // both helices so each stop faces the visitor at the same azimuth.
  const stages = [3.1, 7.3, 11.5];
  const portalAnchor = v(0, stages[1], 0);
  const a = ink('#309d9b');
  const b = ink('#a57d54');
  const pearl = ink('#eafffa');
  const amber = ink('#ffb655');
  const bronze = makeObsidianMaterial('#c97f40', 0.63, 0.34);
  function point(turn, offset, radius = 3.08) {
    const angle = turn * tau + offset;
    return v(Math.cos(angle) * radius, stages[0] + turn * 4.2, Math.sin(angle) * radius);
  }
  const filaments = [];
  for (const phase of [0, Math.PI]) {
    const points = Array.from({ length: 97 }, (_, i) => point(i / 32 - 0.5, phase));
    const curve = new THREE.CatmullRomCurve3(points);
    add(new THREE.TubeGeometry(curve, 160, 0.125, 8), phase ? steel : bronze);
    const inner = points.map(p => v(p.x * 0.93, p.y, p.z * 0.93));
    filaments.push(add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(inner), 144, 0.044, 6), phase ? a : b));
  }

  const base = add(new THREE.CylinderGeometry(3.96, 4.12, 0.48, 72), steel);
  base.position.y = 0.29;
  const hoop = new THREE.TorusGeometry(3.94, 0.073, 8, 88).rotateX(Math.PI / 2);
  const collar = add(hoop, bronze, 2);
  for (let i = 0; i < 2; i++) {
    pivot.position.y = i ? 14.06 : 0.57;
    pivot.updateMatrix();
    collar.setMatrixAt(i, pivot.matrix);
  }
  const ruler = add(box, steel, 144);
  for (let i = 0; i < 144; i++) {
    const angle = i * tau / 72;
    pivot.position.set(Math.sin(angle) * 3.89, i < 72 ? 0.71 : 13.93, Math.cos(angle) * 3.89);
    pivot.rotation.y = angle;
    pivot.scale.set(0.083, 0.14, i % 6 ? 0.22 : 0.61);
    pivot.updateMatrix();
    ruler.setMatrixAt(i, pivot.matrix);
  }

  // The actual evidence glyphs are independent of the strands and cursor.
  // Never project future evidence onto an earlier date.
  const beads = add(new THREE.OctahedronGeometry(0.24), ink('#ffffff'), 72);
  const rungs = add(new THREE.CylinderGeometry(0.018, 0.018, 5.86, 5).rotateZ(Math.PI / 2), ink('#ffffff'), 36);
  for (let i = 0; i < 36; i++) {
    const turn = i / 12 - 0.5;
    pivot.rotation.set(0, -turn * tau, 0);
    for (let j = 0; j < 2; j++) {
      pivot.position.copy(point(turn, j * Math.PI));
      pivot.scale.set(0.72, 1.25, 0.72);
      pivot.updateMatrix();
      beads.setMatrixAt(i * 2 + j, pivot.matrix);
    }
    pivot.position.set(0, pivot.position.y, 0);
    pivot.scale.setScalar(1);
    pivot.updateMatrix();
    rungs.setMatrixAt(i, pivot.matrix);
  }
  const glyphs = add(new THREE.OctahedronGeometry(0.61), ink('#ffffff'), 3);
  stages.forEach((y, i) => {
    pivot.position.set(0, y, 0);
    pivot.rotation.set(0, Math.PI / 4, 0);
    pivot.scale.set(1, 1.32, 1);
    pivot.updateMatrix();
    glyphs.setMatrixAt(i, pivot.matrix);
  });
  const rail = add(new THREE.CylinderGeometry(0.045, 0.045, 8.4, 8), steel);
  rail.position.copy(portalAnchor);
  const cursor = add(hoop, amber);
  const bracket = add(new THREE.TorusGeometry(1.05, 0.063, 8, 48), pearl);
  const sources = add(box, amber, 2);
  const pulse = add(new THREE.SphereGeometry(0.13, 12, 8), pearl);
  const lamp = new THREE.PointLight('#3bf2c9', 26, 8);
  scene.add(lamp);

  let date = 1;
  function getDemo(_chapter, lang) {
    const t = (it, en) => lang === 'it' ? it : en;
    return {
      note: [
        t('Esempio. Un avviso indica la sala A. Manca una seconda fonte.',
          'Example. A notice names room A. There is no second source yet.'),
        t('Esempio. Una seconda fonte conferma la sala A.',
          'Example. A second source confirms room A.'),
        t('Esempio. Una rettifica sposta l’incontro in sala B.',
          'Example. A correction moves the meeting to room B.'),
      ][date],
      actions: stages.map((_, i) => ({
        id: 'day' + i, label: t('Giorno ', 'Day ') + (i + 1), pressed: i === date,
      })),
    };
  }
  function act(id) {
    if (['day0', 'day1', 'day2'].includes(id)) date = Number(id.slice(-1));
  }
  function setQuality(tier) {
    ruler.visible = tier !== 'eco';
    for (const stripe of filaments) stripe.visible = tier !== 'eco';
  }
  setQuality(qualityTier);
  const off = new THREE.Color('#183b47');
  const available = new THREE.Color('#3bbcaf');
  const active = new THREE.Color('#ffb63f');
  const white = new THREE.Color('#f5ffed');
  let lastDate, lastChapter;
  function update(_delta, { chapterIndex, simTime: time, chapterProgress: p }) {
    floor.uniforms.uTime.value = time;
    const y = stages[date];
    if (date !== lastDate || lastChapter !== chapterIndex) {
      lastDate = date;
      lastChapter = chapterIndex;
      cursor.position.y = bracket.position.y = lamp.position.y = y;
      for (let i = 0; i < 3; i++) glyphs.setColorAt(i, i === date ? white : i < date ? available : off);
      glyphs.instanceColor.needsUpdate = true;
      for (let i = 0; i < 36; i++) {
        const d = i - (date * 12 + 6);
        const shade = d > 0 || (chapterIndex === 2 && d < -2) ? off : available;
        beads.setColorAt(i * 2, d === 0 ? white : shade);
        beads.setColorAt(i * 2 + 1, d === 0 && date === 1 ? white : shade);
        rungs.setColorAt(i, d === 0 ? active : shade);
      }
      beads.instanceColor.needsUpdate = rungs.instanceColor.needsUpdate = true;
      sources.count = date === 1 ? 2 : 1;
      sources.frustumCulled = false;
      for (let i = 0; i < sources.count; i++) {
        pivot.position.set(i ? -2.44 : 2.44, y, 0);
        pivot.rotation.set(0, 0.42, 0);
        pivot.scale.set(0.49, 0.76, 0.27);
        pivot.updateMatrix();
        sources.setMatrixAt(i, pivot.matrix);
      }
      sources.instanceMatrix.needsUpdate = true;
    }
    pulse.position.set(2.44 * (1 - (p * 3) % 1) * (date === 1 && p > 0.66 ? -1 : 1), y, 0);
    bracket.rotation.y = Math.sin(time * 0.7) * 0.2;
    glyphs.rotation.y = time * 0.44;
    cursor.scale.setScalar(chapterIndex === 2 ? 0.97 : 1);
  }
  const keyframes = [
    { pos: v(4.5, 9.5, 18), lookAt: portalAnchor, fitWidth: 10, fitHeight: 16.8, orbitAmp: 0.15 },
    { pos: v(-6.1, 10.4, 16), lookAt: portalAnchor, fitWidth: 10, fitHeight: 15.6, orbitAmp: 0.1 },
    { pos: v(1.8, 6.8, 15), lookAt: portalAnchor, fitWidth: 10, fitHeight: 15.1, orbitAmp: 0.12 },
    { pos: v(6.7, 12.7, 17), lookAt: portalAnchor, fitWidth: 10, fitHeight: 16.5, orbitAmp: 0.11 },
  ];
  return { scene, keyframes, portalAnchor, update, getDemo, act, setQuality };
}
