import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createStudioLighting, createStudioFloor, makeObsidianMaterial } from '../realmHelpers.js';

const { smoothstep, lerp } = THREE.MathUtils;
const v = (x, y, z) => new THREE.Vector3(x, y, z);
const tau = Math.PI * 2;
const lane = 11;
const centre = 4.2;

// A ring with a polished chamfer. The cut-out makes the optical path visible
// from both sides, including during a manual orbit.
function collar(sides, radius, thickness, depth) {
  const shape = new THREE.Shape();
  const hole = new THREE.Path();
  for (let i = 0; i <= sides; i++) {
    const a = i * tau / sides;
    const command = i ? 'lineTo' : 'moveTo';
    shape[command](Math.cos(a) * radius, Math.sin(a) * radius);
    hole[command](Math.cos(a) * (radius - thickness), -Math.sin(a) * (radius - thickness));
  }
  shape.holes.push(hole);
  const bevel = Math.min(0.055, thickness * 0.23);
  return new THREE.ExtrudeGeometry(shape, {
    depth, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2,
  }).translate(0, 0, -depth / 2).rotateY(Math.PI / 2);
}

function haloMap() {
  const n = 64;
  const bytes = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const r = Math.hypot((i % n) - 31.5, (i >> 6) - 31.5) / 32;
    const a = Math.max(0, 1 - r);
    bytes.set([255, 255, 255, Math.round(255 * a * a * a)], i * 4);
  }
  const map = new THREE.DataTexture(bytes, n, n);
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

export function createRealm({ qualityTier = 'high' } = {}) {
  const scene = new THREE.Scene();
  createStudioLighting(scene, {
    bgColor: '#020912', fogColor: '#03101c', fogDensity: 0.006,
    keyColor: '#ecf8ff', keyIntensity: 2.45,
    rimColor: '#5acaff', rimIntensity: 2.8,
    fillColor: '#49eccb', fillIntensity: 1.1,
  });

  const add = (geometry, material, x = 0, y = centre, z = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return mesh;
  };
  const transform = new THREE.Object3D();
  function batch(geometry, material, count) {
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    scene.add(mesh);
    return mesh;
  }
  function place(mesh, i, x, y, z, sx = 1, sy = 1, sz = 1, angle = 0) {
    transform.position.set(x, y, z);
    transform.scale.set(sx, sy, sz);
    transform.rotation.x = angle;
    transform.updateMatrix();
    mesh.setMatrixAt(i, transform.matrix);
  }
  const solid = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const titanium = makeObsidianMaterial('#728c9c', 0.69, 0.37);
  const graphite = makeObsidianMaterial('#23364a', 0.62, 0.38);
  titanium.clearcoat = graphite.clearcoat = 0.22;
  const enclosure = new RoundedBoxGeometry(1, 1, 1, 1, 0.09);
  const cyan = solid('#84eeff');
  const brass = solid('#ffb949');
  const box = new THREE.BoxGeometry();
  const floor = createStudioFloor('#18537c', '#136679', 44);
  scene.add(floor.mesh);

  // Localised lights stay visible on ECO, which has no bloom pass.
  const map = haloMap();
  function glow(x, y, z, color, size, opacity) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map, color, opacity, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, toneMapped: false,
    }));
    sprite.position.set(x, y, z);
    sprite.scale.setScalar(size);
    scene.add(sprite);
    return sprite;
  }
  glow(-1, centre + 2.8, -6, '#1689b9', 31, 0.39);
  const apertureLight = glow(-9, centre, 0, '#21e3fc', 12, 0.27);
  const spot = add(new THREE.PlaneGeometry(24, 13), new THREE.MeshBasicMaterial({
    map, color: '#06769e', transparent: true, opacity: 0.46, depthWrite: false,
    blending: THREE.AdditiveBlending,
  }), 0, 0.02);
  spot.rotation.x = -Math.PI / 2;

  // Intake aperture and its engraved index marks.
  const portalAnchor = v(-9, centre, 0);
  add(collar(80, 3.64, 0.43, 0.55), graphite, -9);
  add(collar(80, 3.61, 0.095, 0.08), titanium, -9.36);
  add(collar(80, 3.19, 0.06, 0.31), cyan, -9.22);
  add(collar(80, 3.45, 0.09, 0.22), titanium, -8.45);
  const ticks = batch(box, solid('#789aab'), 96);
  for (let i = 0; i < ticks.count; i++) {
    const a = tau * i / ticks.count;
    place(ticks, i, -9.31, centre + 3.34 * Math.cos(a), 3.34 * Math.sin(a),
      0.08, i % 8 ? 0.08 : 0.23, i % 8 ? 0.022 : 0.06, a);
  }

  // Optical core. Facet reflections follow the eye rather than a screen-space
  // overlay. The axis remains transparent to reveal the request in transit.
  const crystal = new THREE.CylinderGeometry(2.42, 2.42, 5.2, 6).rotateZ(Math.PI / 2).toNonIndexed();
  crystal.computeVertexNormals();
  const prism = add(crystal,
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `
        varying vec3 vNormalEye, vEye, vLocal;
        void main() {
          vec4 eye = modelViewMatrix * vec4(position, 1.);
          vNormalEye = normalMatrix * normal;
          vEye = -eye.xyz;
          vLocal = position;
          gl_Position = projectionMatrix * eye;
        }`,
      fragmentShader: `
        varying vec3 vNormalEye, vEye, vLocal;
        void main() {
          vec3 n = normalize(vNormalEye);
          vec3 eye = normalize(vEye);
          float rim = pow(max(1. - abs(dot(n, eye)), 0.), 2.);
          vec3 r = reflect(-eye, n);
          float strip = .55 * pow(max(0., 1. - abs(r.y - .48)), 42.);
          float edge = smoothstep(2.36, 2.6, abs(vLocal.x));
          float fringe = pow(max(0., 1. - abs(r.z + .45)), 16.);
          // A narrow strip light and the colour split at the ground ends
          // reveal the six polished faces even in the lateral view.
          float band = abs(r.x + .26 * r.y + .22);
          float highlight = .85 * exp(-band * 68.) + .17 * exp(-band * 8.);
          float bevel = exp(-abs(abs(vLocal.x) - 2.48) * 55.);
          vec3 color = vec3(.002, .047, .105) + vec3(.004, .29, .57) * rim
            + vec3(.45, .85, 1.) * (strip + .22 * edge + highlight)
            + vec3(.01, .52, .45) * fringe + vec3(.1, .95, .75) * bevel;
          gl_FragColor = vec4(color, min(.82, .22 + .26 * rim + .41 * (strip + highlight + bevel)));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(prism.geometry), new THREE.LineBasicMaterial({
    color: '#54c4eb', transparent: true, opacity: 0.67,
  }));
  edges.position.copy(prism.position);
  scene.add(edges);
  const frame = collar(6, 2.94, 0.39, 0.3);
  const inset = collar(6, 2.88, 0.066, 0.05);
  const flange = collar(6, 2.98, 0.15, 0.066);
  const plates = [-2.27, -1.72, 1.72, 2.27];
  const metals = batch(frame, titanium, 4);
  const trims = batch(inset, cyan, 4);
  const rims = batch(flange, graphite, 4);
  for (const mesh of [metals, trims, rims]) mesh.frustumCulled = false;
  for (let i = 0; i < 4; i++) metals.setColorAt(i, new THREE.Color(i === 1 || i === 2 ? '#445f72' : '#ffffff'));
  const pins = batch(box, titanium, 48);
  for (let i = 0; i < pins.count; i++) {
    const a = (i % 6) * tau / 6;
    place(pins, i, ((i / 6 | 0) - 3.5) * 0.28, centre + 2.32 * Math.sin(a),
      2.32 * Math.cos(a), 0.074, 0.13, 0.13, -a);
  }

  // A 4×4 array depicts sixteen model calls, not sixteen physical GPUs.
  const slots = Array.from({ length: 16 }, (_, i) =>
    v(8.7, centre + (Math.floor(i / 4) - 1.5) * 1.12, ((i % 4) - 1.5) * 1.12));
  const blades = batch(enclosure, graphite, 16);
  const faces = batch(enclosure, titanium, 16);
  const led = batch(box, solid('#ffffff'), 16);
  const vents = batch(box, graphite, 16 * 5);
  const rails = batch(box, new THREE.MeshBasicMaterial({
    color: '#57dcff', transparent: true, depthWrite: false, opacity: 0.3,
  }), 16);
  const outputs = batch(box, solid('#7ce4fa'), 15);
  outputs.frustumCulled = false;
  slots.forEach(({ x, y, z }, i) => {
    place(blades, i, x + 0.8, y, z, 1.48, 0.8, 0.9);
    place(faces, i, x + 0.08, y, z, 0.12, 0.65, 0.78);
    place(led, i, x - 0.04, y, z, 0.17, 0.17, 0.57);
    led.setColorAt(i, new THREE.Color(i === lane ? '#ffb841' : '#50baca'));
    place(rails, i, 5.56, y, z, 6.1, 0.027, 0.027);
    for (let j = 0; j < 5; j++) place(vents, 5 * i + j, x + 0.37 + j * 0.22, y, z, 0.044, 0.83, 0.92);
  });

  // One representative request and its 15 peers use the same timeline as
  // the other 240 requests. Only one pulse per group leaves the router.
  const requests = batch(box, solid('#ffffff'), 240);
  requests.frustumCulled = false;
  const flow = Array.from({ length: 240 }, (_, i) => {
    const group = i % 15;
    const a = 2.4 * i;
    const r = 0.6 + ((i * 13) % 31) / 13;
    requests.setColorAt(i, new THREE.Color(i % 3 === 0 ? '#6fe8df' : '#5bbeed'));
    return { slot: slots[group < lane ? group : group + 1], phase: ((i * 127) % 241) / 241,
      y: centre + Math.sin(a) * r, z: Math.cos(a) * r };
  });
  const target = slots[lane];
  const peers = batch(box, brass, 15);
  peers.frustumCulled = false;
  const marker = add(new THREE.OctahedronGeometry(0.235), solid('#fff4cb'));
  marker.name = 'request';
  const loop = add(new THREE.TorusGeometry(0.47, 0.045, 8, 44), brass);
  const trail = add(box, brass);
  const light = glow(0, 0, 0, '#ff830e', 2.7, 0.93);
  const arrival = glow(8.42, target.y, target.z, '#ff7515', 3.8, 0.58);
  // A translucent tracking reticle stays legible when the request passes
  // behind the metal collar, including at the most oblique viewing angles.
  loop.material = brass.clone();
  for (const indicator of [loop, marker, light]) {
    indicator.material.transparent = true;
    indicator.material.depthWrite = indicator.material.depthTest = false;
  }
  light.renderOrder = 3;
  marker.renderOrder = 4;
  loop.renderOrder = 5;
  loop.onBeforeRender = (_, __, camera) => {
    loop.quaternion.copy(camera.quaternion);
    loop.updateMatrixWorld();
  };
  const context = batch(enclosure, graphite, 8);
  const accents = batch(box, solid('#ffffff'), 8 * 5);
  accents.frustumCulled = context.frustumCulled = false;
  const retained = [0, 3, 5];
  // Draw only the retained prefix in compact mode. Never submit singular transforms.
  const fragments = [...retained, ...Array.from({ length: 8 }, (_, i) => i).filter(i => !retained.includes(i))];
  for (let i = 0; i < fragments.length; i++) {
    const color = new THREE.Color(i < retained.length ? '#ffc057' : '#6ebad5');
    for (let j = 0; j < 5; j++) accents.setColorAt(i * 5 + j, color);
  }

  let following = false;
  let compact = true;
  function getDemo(chapter, lang) {
    const t = (it, en) => lang === 'it' ? it : en;
    if (chapter === 3) return {
      note: t('Gli anelli separano le parti del gateway. Il codice mostra come comunicano.',
        'The rings separate gateway layers. See how they connect in the code.'),
      actions: [{ id: 'replay', label: t('Rivedi', 'Replay') }, { id: 'code', label: t('Apri il codice', 'Open code') }],
    };
    if (chapter === 2) return {
      note: compact
        ? t('Restano i frammenti ambra scelti per la risposta. Esempio illustrativo.',
          'Only the amber fragments selected for this answer remain. Illustrative example.')
        : t('Tutti i frammenti sono disponibili, anche quelli estranei alla domanda.',
          'All fragments are available, even those unrelated to the question.'),
      actions: [{ id: 'context', pressed: compact, label: compact
        ? t('Mostra tutto il contesto', 'Show full context') : t('Riduci il contesto', 'Reduce context') }],
    };
    return {
      note: chapter === 0
        ? t('L’anello segue una richiesta HTTP dall’ingresso al prisma.', 'The ring tracks one HTTP request from the entrance to the prism.')
        : t('La corsia ambra indica una chiamata condivisa da 16 richieste identiche.',
          'The amber lane represents one call shared by 16 identical requests.'),
      actions: [{ id: 'follow', pressed: following, label: following
        ? t('Mostra il flusso', 'Show all requests') : t('Segui una richiesta', 'Follow one request') }],
    };
  }
  function act(id) {
    if (id === 'follow') following = !following;
    if (id === 'context') compact = !compact;
    if (id === 'replay') { following = false; compact = true; }
  }

  function setQuality(tier) {
    const detailed = tier !== 'eco';
    vents.visible = ticks.visible = pins.visible = detailed;
    apertureLight.visible = detailed;
  }
  setQuality(qualityTier);

  const shots = globalThis.document?.body?.dataset;
  const diagonal = (shots?.nexusShot || shots?.shot) === 'b';
  const keyframes = [
    { pos: v(-15, 9.5, 19.5), lookAt: v(-2.2, centre, 0), fitWidth: 24.7, fitHeight: 12, orbitAmp: 0.14 },
    { pos: diagonal ? v(-5.3, 9.1, 15) : v(1.5, 8.5, 16), lookAt: v(1.9, centre, 0), fitWidth: 19.3, fitHeight: 10, orbitAmp: 0.08 },
    { pos: v(-4.2, 8.25, 12.5), lookAt: v(-1.3, centre, 1), fitWidth: 16, fitHeight: 10, orbitAmp: 0.08 },
    { pos: v(-10, 11, 20), lookAt: v(-1.2, centre, 0), fitWidth: 25.8, fitHeight: 12, orbitAmp: 0.13 },
  ];

  let previousTime = -1;
  let previousFollow, previousCompact, previousChapter, previousExplode, previousReduced;
  function update(_delta, { chapterIndex, chapterProgress: p, simTime: time, reducedMotion }) {
    // All transforms are functions of the director's position, not frame count.
    // Pausing, orbiting and changing quality do not advance the demonstration.
    if (previousTime === time && previousChapter === chapterIndex &&
        previousFollow === following && previousCompact === compact && previousReduced === reducedMotion) return;
    const layoutChanged = previousCompact !== compact;
    previousTime = time;
    previousChapter = chapterIndex;
    previousReduced = reducedMotion;
    previousFollow = following;
    previousCompact = compact;
    floor.uniforms.uTime.value = time;
    const showContext = chapterIndex === 2;
    const overview = chapterIndex === 3;
    const focus = following ? 1 : chapterIndex === 0 ? smoothstep(p, 0.1, 0.62) * 0.6 : 0.6;
    const explode = overview ? smoothstep(p, 0.02, 0.57) : 0;
    if (previousExplode !== explode) {
      previousExplode = explode;
      for (let i = 0; i < plates.length; i++) {
        const x = plates[i] * (1 + explode * 1.12);
        place(metals, i, x, centre, 0);
        place(trims, i, x - 0.23, centre, 0);
        place(rims, i, x + 0.23, centre, 0);
      }
      metals.instanceMatrix.needsUpdate = trims.instanceMatrix.needsUpdate = rims.instanceMatrix.needsUpdate = true;
    }
    const intensity = overview ? 0.55 : lerp(1, 0.09, focus);
    requests.material.color.setScalar(intensity);
    rails.material.opacity = lerp(0.52, 0.14, focus);
    outputs.material.color.set('#7ce4fa').multiplyScalar(intensity);
    for (let i = 0; i < flow.length; i++) {
      const m = flow[i];
      const u = (m.phase + time * (0.157 + (i % 3) * 0.012)) % 1;
      const k = smoothstep(u, 0.09, 1);
      const x = -12 + u * 13.2;
      place(requests, i, x, lerp(m.y, m.slot.y, k), lerp(m.z, m.slot.z, k),
        0.21 + 0.22 * u, 0.057, 0.057);
    }
    requests.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 15; i++) {
      const slot = slots[i < lane ? i : i + 1];
      const x = 2.45 + ((i * 0.618 + time * 0.34) % 1) * 6;
      place(outputs, i, x, slot.y, slot.z, 0.48, 0.065, 0.065);
    }
    outputs.instanceMatrix.needsUpdate = true;
    outputs.visible = requests.visible = !showContext;
    marker.visible = loop.visible = trail.visible = light.visible = arrival.visible = !showContext;
    context.visible = accents.visible = showContext;
    if (layoutChanged) {
      context.count = compact ? retained.length : fragments.length;
      accents.count = context.count * 5;
      for (let i = 0; i < fragments.length; i++) {
        const original = fragments[i];
        const x = (compact && i < retained.length ? i - 1 : original - 3.5) * 1.12 - 1.4;
        const h = 2.4 + (original % 3) * 0.35;
        const y = centre - 0.2;
        place(context, i, x, y, 3.8, 0.94, h, 0.25);
        place(accents, i * 5, x, y, 3.94, 0.65, h - 1.15, 0.03);
        for (let j = 1; j <= 4; j++) {
          place(accents, i * 5 + j, x + (j - 2.5) * 0.175, y - h / 2 + 0.22, 3.94, 0.075, 0.17, 0.03);
        }
      }
      context.instanceMatrix.needsUpdate = accents.instanceMatrix.needsUpdate = true;
    }

    const ingress = chapterIndex === 0;
    const group = ingress ? smoothstep(p, 0.28, 1) * 0.45 : lerp(0.45, 1, smoothstep(p, 0.04, 0.32));
    const travel = ingress ? smoothstep(p, 0.05, 0.89) : smoothstep(p, 0.12, 0.86);
    // At rest show both the incoming group and the single output in one pose.
    const diagram = reducedMotion && chapterIndex === 1;
    const x = diagram ? -0.5 : ingress ? lerp(-9.8, -4.7, travel) : lerp(-4.7, 8.44, travel);
    const shrink = smoothstep(x, -1.6, 1.9);
    const width = following ? 0.093 : 0.059;
    const end = diagram ? 8.44 : x;
    trail.position.set((end - 11.6) / 2, target.y, target.z);
    trail.scale.set(end + 11.6, width, width);
    marker.position.set(x, target.y, target.z);
    marker.rotation.x = time * 1.4;
    loop.position.copy(marker.position);
    light.position.copy(marker.position);
    loop.scale.setScalar(following ? 1.25 : 0.92);
    light.material.opacity = following ? 1 : 0.73;
    arrival.visible = chapterIndex === 1 && end > 7.8;
    peers.visible = !showContext && !overview && shrink < 1;
    if (peers.visible) {
      for (let i = 0; i < 15; i++) {
        const a = i * tau / 15;
        const radius = (1 - shrink) * lerp(1.7 + 0.48 * Math.cos(i * 4), 0.63, group);
        place(peers, i, x - (1 - shrink) * (0.38 + (i % 5) * lerp(0.72, 0.24, group)),
          target.y + radius * Math.cos(a), target.z + radius * Math.sin(a),
          0.31 * (1 - shrink), 0.09, 0.09);
      }
      peers.instanceMatrix.needsUpdate = true;
    }
  }

  return { scene, keyframes, portalAnchor, update, getDemo, act, setQuality };
}
