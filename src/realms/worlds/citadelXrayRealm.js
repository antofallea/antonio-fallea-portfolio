import * as THREE from 'three';
import {
  createStudioLighting,
  createStudioFloor,
  makeHdrMaterial,
  makeObsidianMaterial,
  createAmbientDust,
} from '../realmHelpers.js';

/**
 * 07 · ROOT_CITADEL — "La Sala Macchine WebGL2 (X-Ray Diorama Interattivo)"
 * Meta-Experience: Live Rotating Scale Diorama of ROOT_CITADEL with Real-Time GLSL Render-Pass Sweeps
 * (Ch 0: Clay/Wireframe -> Ch 1: Vertical PBR & Wet Puddles Sweep -> Ch 2: Horizontal AgX HDR vs Sobel Netrunner Sweep -> Ch 3: Live Engine Telemetry)
 */
export function createRealm() {
  const scene = new THREE.Scene();
  createStudioLighting(scene, {
    bgColor: '#040a0e',
    fogColor: '#040a0e',
    fogDensity: 0.010,
    keyColor: '#e8f7ff',
    keyIntensity: 1.7,
    rimColor: '#00ff66',
    rimIntensity: 1.55,
    fillColor: '#00f5d4',
    fillIntensity: 0.75,
  });

  const floor = createStudioFloor('#00ff66', '#00f5d4', 42);
  scene.add(floor.mesh);
  scene.add(createAmbientDust(120, 32, '#00ff66', '#00f5d4'));

  const obsidianMat = makeObsidianMaterial('#0b131a', 0.88, 0.22);
  const emeraldHdr = makeHdrMaterial('#00ff66', 2.4);
  const cyanHdr = makeHdrMaterial('#00f5d4', 2.4);

  // Shared uniforms driving live X-Ray / PBR / Netrunner Sobel split sweeps across the entire miniature Citadel!
  const sweepUniforms = {
    uTime: { value: 0 },
    uMode: { value: 0 }, // 0 = clay/wire, 1 = vertical PBR scan, 2 = horizontal Sobel split, 3 = full HDR showcase
    uScanY: { value: 0.0 },
    uSplitX: { value: 0.0 },
  };

  function createDioramaMaterial(baseHex, accentHex) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: sweepUniforms.uTime,
        uMode: sweepUniforms.uMode,
        uScanY: sweepUniforms.uScanY,
        uSplitX: sweepUniforms.uSplitX,
        uBaseColor: { value: new THREE.Color(baseHex) },
        uAccentColor: { value: new THREE.Color(accentHex) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        varying vec3 vLocalPos;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vLocalPos = position;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vec4 mv = viewMatrix * wp;
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uMode;
        uniform float uScanY;
        uniform float uSplitX;
        uniform vec3 uBaseColor;
        uniform vec3 uAccentColor;
        varying vec3 vWorldPos;
        varying vec3 vLocalPos;
        varying vec3 vNormal;
        varying vec3 vViewDir;

        void main() {
          vec3 N = normalize(vNormal);
          vec3 V = normalize(vViewDir);
          vec3 L = normalize(vec3(0.55, 0.80, 0.45));
          float diff = max(dot(N, L), 0.0);
          float fres = pow(1.0 - abs(dot(N, V)), 2.4);

          // Pass A: Crisp architectural Clay + Wireframe grid
          vec3 grid = abs(fract(vWorldPos * 2.2 - 0.5) - 0.5) / max(fwidth(vWorldPos * 2.2), vec3(0.002));
          float wire = 1.0 - min(min(grid.x, grid.y), grid.z);
          vec3 clayCol = vec3(0.11, 0.16, 0.21) * (0.45 + diff * 0.85) + vec3(0.0, 0.95, 0.65) * wire * 0.65;

          // Pass B: Photorealistic Wet PBR + Neon Accent
          float spec = pow(max(dot(reflect(-L, N), V), 0.0), 32.0);
          vec3 pbrCol = uBaseColor * (0.28 + diff * 0.95) + vec3(0.55, 0.82, 0.95) * spec * 0.7 + uAccentColor * (fres * 1.1 + 0.14);

          // Pass C: Netrunner Sobel Cyber-Vision (#00f5d4 edge highlight + phosphor)
          vec3 sobelCol = vec3(0.02, 0.12, 0.14) * (0.4 + diff) + vec3(0.0, 0.96, 0.83) * (fres * 1.9 + wire * 0.95);

          vec3 col = pbrCol;
          if (uMode < 0.5) {
            col = clayCol;
          } else if (uMode < 1.5) {
            // Vertical scan plane revealing wet PBR below uScanY
            float revealed = 1.0 - smoothstep(uScanY - 0.18, uScanY + 0.18, vWorldPos.y);
            float scanLine = exp(-pow((vWorldPos.y - uScanY) * 8.0, 2.0));
            col = mix(clayCol, pbrCol, revealed) + vec3(0.0, 1.0, 0.55) * scanLine * 1.8;
          } else if (uMode < 2.5) {
            // Horizontal split comparing AgX HDR PBR (left) vs Netrunner Sobel (right)
            float isSobel = smoothstep(uSplitX - 0.15, uSplitX + 0.15, vWorldPos.x);
            float splitBeam = exp(-pow((vWorldPos.x - uSplitX) * 7.5, 2.0));
            col = mix(pbrCol, sobelCol, isSobel) + vec3(0.0, 0.96, 0.83) * splitBeam * 2.0;
          } else {
            col = pbrCol;
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }

  // Suspended Pedestal Table + Rotating Miniature ROOT_CITADEL Diorama
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.8, 0.45, 48), obsidianMat);
  pedestal.position.y = 1.1;
  scene.add(pedestal);
  const pedRing = new THREE.Mesh(new THREE.TorusGeometry(7.45, 0.055, 10, 64), emeraldHdr);
  pedRing.rotation.x = Math.PI / 2;
  pedRing.position.y = 1.34;
  scene.add(pedRing);

  const diorama = new THREE.Group();
  diorama.position.set(0, 1.35, 0);
  scene.add(diorama);

  // Miniature wet plaza disc & cardinal grand avenues
  const baseMat = createDioramaMaterial('#0e1720', '#00ff66');
  const miniGround = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 6.8, 0.16, 48), baseMat);
  miniGround.position.y = 0.08;
  diorama.add(miniGround);

  const roadMat = createDioramaMaterial('#141e28', '#38bdf8');
  const roadX = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.06, 0.95), roadMat);
  roadX.position.y = 0.18;
  const roadZ = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 12.6), roadMat);
  roadZ.position.y = 0.18;
  diorama.add(roadX, roadZ);

  // Miniature Central HQ Monolith
  const hqMat = createDioramaMaterial('#121e28', '#00ff66');
  const miniHq = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 1.05, 3.6, 8), hqMat);
  miniHq.position.y = 1.9;
  diorama.add(miniHq);
  const miniHqCrown = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), emeraldHdr);
  miniHqCrown.position.y = 4.15;
  diorama.add(miniHqCrown);

  // 7 Color-Coded Miniature Flagship Monuments arranged at scaled real Citadel positions!
  const flagshipMiniSpecs = [
    { x: -1.8, z: -3.2, h: 2.3, color: '#a855f7' }, // MERIDIAN
    { x: 3.1, z: -3.1, h: 2.0, color: '#00ff66' },  // NEXUS
    { x: 4.3, z: -1.6, h: 1.85, color: '#10f5a8' }, // ChronoWeave
    { x: -3.5, z: -2.6, h: 1.8, color: '#22d3aa' }, // RIS
    { x: 3.4, z: 2.7, h: 2.0, color: '#38bdf8' },   // VaultCloud
    { x: -3.2, z: 2.7, h: 1.95, color: '#f59e0b' }, // CyberDeck
    { x: 1.7, z: 1.7, h: 1.65, color: '#00e676' },  // ROOT_CITADEL
  ];
  for (const fm of flagshipMiniSpecs) {
    const fMat = createDioramaMaterial('#101924', fm.color);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, fm.h, 6), fMat);
    tower.position.set(fm.x, 0.18 + fm.h * 0.5, fm.z);
    diorama.add(tower);

    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), makeHdrMaterial(fm.color, 2.2));
    orb.position.set(fm.x, 0.45 + fm.h, fm.z);
    diorama.add(orb);

    // Miniature glowing fiber-optic conduit linking HQ -> Flagship
    const len = Math.hypot(fm.x, fm.z);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, len), makeHdrMaterial(fm.color, 1.8));
    strip.position.set(fm.x * 0.5, 0.2, fm.z * 0.5);
    strip.rotation.y = Math.atan2(fm.x, fm.z);
    diorama.add(strip);
  }

  // Outer Miniature Brutalist Skyline Ring (16 scale skyscrapers)
  const skyMat = createDioramaMaterial('#0e1722', '#38bdf8');
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = 5.65;
    const h = 1.6 + ((i * 29) % 10) * 0.24;
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.72, h, 0.72), skyMat);
    b.position.set(Math.cos(a) * r, 0.18 + h * 0.5, Math.sin(a) * r);
    b.rotation.y = -a;
    diorama.add(b);
  }

  // Miniature Orbiting Hovercars
  const miniCars = [];
  for (let c = 0; c < 6; c++) {
    const car = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.14), c % 2 === 0 ? cyanHdr : makeHdrMaterial('#ff5232', 2.2));
    diorama.add(car);
    miniCars.push({ mesh: car, radius: 4.5 + (c % 2) * 0.85, y: 2.6 + (c % 3) * 0.55, speed: (0.7 + c * 0.12) * (c % 2 === 0 ? 1 : -1), phase: c });
  }

  // Visible Glowing Vertical & Horizontal Scan Planes for Ch 1 & Ch 2!
  const vScanPlane = new THREE.Mesh(
    new THREE.RingGeometry(0.2, 7.2, 48),
    new THREE.MeshBasicMaterial({
      color: '#00ff66',
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  vScanPlane.rotation.x = -Math.PI / 2;
  vScanPlane.visible = false;
  scene.add(vScanPlane);

  const hSplitPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(14.5, 6.4),
    new THREE.MeshBasicMaterial({
      color: '#00f5d4',
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  hSplitPlane.rotation.y = Math.PI / 2;
  hSplitPlane.position.y = 4.2;
  hSplitPlane.visible = false;
  scene.add(hSplitPlane);

  const keyframes = [
    { pos: new THREE.Vector3(0, 7.2, 14.5), lookAt: new THREE.Vector3(0, 3.2, 0), orbitAmp: 0.28 },
    { pos: new THREE.Vector3(10.5, 6.2, 10.5), lookAt: new THREE.Vector3(0, 3.4, 0), orbitAmp: 0.26 },
    { pos: new THREE.Vector3(0, 5.8, 15.8), lookAt: new THREE.Vector3(0, 3.3, 0), orbitAmp: 0.16 },
    { pos: new THREE.Vector3(-10.2, 9.6, 13.8), lookAt: new THREE.Vector3(0, 3.2, 0), orbitAmp: 0.30 },
  ];

  function update(delta, { chapterIndex, chapterProgress, ambientTime }) {
    floor.uniforms.uTime.value = ambientTime;
    sweepUniforms.uTime.value = ambientTime;
    sweepUniforms.uMode.value = chapterIndex;

    diorama.rotation.y = ambientTime * 0.24;
    miniHqCrown.rotation.y = -ambientTime * 1.1;

    for (const mc of miniCars) {
      const a = ambientTime * mc.speed + mc.phase;
      mc.mesh.position.set(Math.cos(a) * mc.radius, mc.y, Math.sin(a) * mc.radius);
      mc.mesh.rotation.y = -a;
    }

    // Ch 1: Vertical scanning plane sweeps up the diorama lighting PBR & puddles
    vScanPlane.visible = chapterIndex === 1;
    if (chapterIndex === 1) {
      const y = 1.4 + chapterProgress * 4.8;
      sweepUniforms.uScanY.value = y;
      vScanPlane.position.y = y;
    }

    // Ch 2: Horizontal split optic sweep comparing AgX HDR vs Netrunner Sobel
    hSplitPlane.visible = chapterIndex === 2;
    if (chapterIndex === 2) {
      const x = -6.8 + chapterProgress * 13.6;
      sweepUniforms.uSplitX.value = x;
      hSplitPlane.position.x = x;
    }
  }

  return { scene, keyframes, update };
}
