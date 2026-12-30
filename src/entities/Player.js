import * as THREE from 'three';
import gsap from 'gsap';
import { CITADEL_CONFIG, QUALITY_PRESETS } from '../config/citadelConfig.js';

// Contact speeds of the supplied Walk and Run clips, at the model's 1.62 scale.
const GAIT = {
  Walk: { speed: 3.8, contactSpeed: 2.8 },
  Run: { speed: 10.1, contactSpeed: 7.2 },
};

export class Player {
  constructor(
    scene,
    camera,
    assetManager,
    colliders,
    qualityTier = 'ultra',
    onWaypointChange = null,
    engine = null
  ) {
    this.scene = scene;
    this.camera = camera;
    this.assets = assetManager;
    this.colliders = colliders;
    this.engine = engine;
    this.qualityTier = typeof qualityTier === 'boolean' ? (qualityTier ? 'ultra' : 'eco') : qualityTier;
    this.preset = QUALITY_PRESETS[this.qualityTier] || QUALITY_PRESETS.ultra;
    this.highQuality = this.qualityTier !== 'eco';
    this.onWaypointChange = onWaypointChange;

    this.group = new THREE.Group();
    this.characterGroup = new THREE.Group();
    this.group.add(this.characterGroup);

    // Spawn on South Grand Avenue facing North directly toward the AF_ Central Monolith
    this.group.position.set(0, 0.06, 13.8);
    this.group.rotation.y = Math.PI;
    this.scene.add(this.group);

    this.mixer = null;
    this.actions = {};
    this.activeAction = null;
    this.modelReadyPromise = null;

    // Reskinned armor material handles for dynamic Sprint / Netrunner Vision reactions
    this.visorMaterial = null;
    this.accentStripMaterial = null;
    this.armorMaterial = null;
    this.reticleUniforms = null;
    this.playerRimLight = null;

    this.keys = new Set();
    this.touch = new Set();

    // Physical locomotion state
    this.velocity = new THREE.Vector3();
    this.bankAngle = 0;
    this.stepPhase = 0;
    this.lastStepSign = 1;
    this.idleTime = 0;
    this.headBobPhase = 0;

    // Camera state machine: 'intro' | 'introSwoop' | 'thirdPerson' | 'warp' | 'inspect'
    this.cameraMode = 'intro';
    this.cameraIntroPhase = true;
    this._dive = null;
    this._sightline = new THREE.Vector3();
    this._previousPosition = new THREE.Vector3();

    this.cameraYaw = 0;
    this.targetCameraYaw = 0;
    this.cameraPitch = 0.32;
    this.targetCameraPitch = 0.32;
    this.cameraDistance = 8.2;
    this.targetCameraDistance = 8.2;
    this.terminalTilt = 0;
    this.targetTerminalTilt = 0;

    this.target = this.group.position.clone();
    this.currentLookAt = new THREE.Vector3(0, 5.2, 0);

    // Active spline / inspect transition state
    this._swoopState = null;
    this._warpState = null;
    this._inspectState = null;
    this._viewOffsetRatio = 0; // animated 0 -> 1 for desktop left-42% monument framing

    this.destination = null;
    this.onArriveCallback = null;
    this.moving = false;
    this.sprinting = false;
    this.visionActive = false;

    this.setupAvatar();
    this.setupListeners();
  }

  createContactShadowTexture() {
    const size = 128;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
    grad.addColorStop(0.45, 'rgba(0, 0, 0, 0.44)');
    grad.addColorStop(0.78, 'rgba(0, 0, 0, 0.14)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(c);
    return tex;
  }

  createDiegeticGroundReticle() {
    // Ultra-subtle diegetic holographic ground projector (replaces flat green RTS ring!)
    // Features razor-thin radial ticks, soft edge attenuation, and a dynamic forward heading chevron
    this.reticleUniforms = {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color('#00ff66') },
      uSpeed: { value: 0 },
    };

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: this.reticleUniforms,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        uniform float uSpeed;
        varying vec2 vUv;

        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p);
          if (r > 1.0) discard;

          float ang = atan(p.x, -p.y); // 0 along local +Z (forward after plane rotation)
          // Hairline outer segmented ring
          float ringDist = abs(r - 0.78);
          float hairline = smoothstep(0.018, 0.004, ringDist);
          float segMask = smoothstep(0.15, 0.35, abs(sin(ang * 4.0 + uTime * 0.35)));

          // Subtle 16 radial micro-ticks
          float tickBand = smoothstep(0.055, 0.01, abs(r - 0.85));
          float ticks = smoothstep(0.92, 0.99, cos(ang * 16.0)) * tickBand;

          // Dynamic directional chevron pointing forward along operative facing (+Y in UV)
          vec2 fwd = vec2(p.x, p.y - 0.88);
          float chevron = smoothstep(0.045, 0.01, abs(abs(fwd.x) * 1.4 + fwd.y) ) *
                          step(-0.14, fwd.y) * step(fwd.y, 0.04) * step(abs(fwd.x), 0.14);

          // Soft ambient center glow around boots
          float innerGlow = exp(-r * r * 7.0) * (0.14 + uSpeed * 0.14);

          float alpha = hairline * segMask * 0.38 + ticks * 0.34 + chevron * (0.55 + uSpeed * 0.35) + innerGlow;
          alpha *= smoothstep(1.0, 0.88, r);
          gl_FragColor = vec4(uColor * (1.0 + uSpeed * 0.45), clamp(alpha, 0.0, 0.72));
        }
      `,
    });

    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.035;
    return mesh;
  }

  setupAvatar() {
    // True soft radial contact shadow anchored directly beneath the operative's boots
    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.86,
    });
    const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.55), shadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.025;
    this.group.add(contactShadow);

    // Diegetic holographic ground reticle (ultra-thin ticks + forward chevron)
    const reticle = this.createDiegeticGroundReticle();
    this.group.add(reticle);

    // Subtle localized emerald/cyan tactical fill light (replaces harsh white PointLight!)
    this.playerRimLight = new THREE.PointLight('#22f59a', 1.45, 7.5, 2.0);
    this.playerRimLight.position.set(0, 2.4, -0.9);
    this.group.add(this.playerRimLight);

    // Load & cyber-noir reskin soldier.glb -> Matte Carbon/Obsidian Armor + Rain Clearcoat + HDR Visor
    this.modelReadyPromise = this.assets.loadSoldierAsync().then((gltf) => {
      const model = gltf.scene;
      model.scale.setScalar(1.62);
      model.rotation.y = Math.PI;

      const bounds = new THREE.Box3().setFromObject(model);
      model.position.y = -bounds.min.y;

      // Custom Cyber-Noir Operative PBR Materials
      this.visorMaterial = new THREE.MeshStandardMaterial({
        color: '#00ff66',
        emissive: '#00ff66',
        emissiveIntensity: 2.8,
        roughness: 0.08,
        metalness: 0.2,
        toneMapped: false,
      });

      this.accentStripMaterial = new THREE.MeshStandardMaterial({
        color: '#00ff66',
        emissive: '#00ff66',
        emissiveIntensity: 2.3,
        roughness: 0.14,
        metalness: 0.3,
        toneMapped: false,
      });

      model.traverse((node) => {
        if (!node.isMesh) return;
        node.castShadow = this.preset.shadows;
        node.receiveShadow = this.preset.shadows;

        const mName = (node.material?.name || '').toLowerCase();
        const nName = (node.name || '').toLowerCase();

        if (mName.includes('visor') || nName.includes('visor')) {
          node.material = this.visorMaterial;
        } else {
          // Preserve baked normal/roughness micro-detail from soldier.glb -> carbon-graphite + wet clearcoat
          const orig = node.material;
          this.armorMaterial = new THREE.MeshPhysicalMaterial({
            color: '#141d26',
            metalness: 0.72,
            roughness: 0.34,
            normalMap: orig?.normalMap || null,
            normalScale: orig?.normalScale ? orig.normalScale.clone() : new THREE.Vector2(1.15, 1.15),
            aoMap: orig?.aoMap || null,
            clearcoat: this.preset.clearcoat ? 0.78 : 0.0,
            clearcoatRoughness: 0.14,
            envMapIntensity: 1.35,
            emissive: new THREE.Color('#041612'),
            emissiveIntensity: 0.22,
          });
          node.material = this.armorMaterial;
        }
      });

      // Attach sleek cyber-noir emissive spine & collar micro-accents directly to torso/neck bones
      let spineBone = null;
      let neckBone = null;
      model.traverse((obj) => {
        if (obj.isBone) {
          const bn = obj.name.toLowerCase();
          if (bn.includes('spine2') || bn.includes('spine1')) spineBone = spineBone || obj;
          if (bn.includes('neck') || bn.includes('head')) neckBone = neckBone || obj;
        }
      });

      if (spineBone) {
        // Subtle glowing dorsal neural-link spine nodes along back armor
        const spineGroup = new THREE.Group();
        for (let i = 0; i < 4; i++) {
          const seg = new THREE.Mesh(
            new THREE.BoxGeometry(0.022, 0.055, 0.018),
            this.accentStripMaterial
          );
          seg.position.set(0, 0.04 + i * 0.075, -0.145);
          spineGroup.add(seg);
        }
        spineBone.add(spineGroup);
      }
      if (neckBone) {
        // Subtle cybernetic collar arc
        const collar = new THREE.Mesh(
          new THREE.TorusGeometry(0.095, 0.0085, 8, 24, Math.PI * 1.25),
          this.accentStripMaterial
        );
        collar.rotation.x = Math.PI / 2;
        collar.rotation.z = -Math.PI * 0.125;
        collar.position.set(0, 0.01, -0.01);
        neckBone.add(collar);
      }

      this.characterGroup.add(model);
      this.mixer = new THREE.AnimationMixer(model);

      gltf.animations.forEach((clip) => {
        this.actions[clip.name] = this.mixer.clipAction(clip);
      });

      this.switchAnimation('Idle');
      return model;
    });
  }

  setQuality(tier) {
    this.qualityTier = tier;
    this.preset = QUALITY_PRESETS[tier] || QUALITY_PRESETS.ultra;
    this.highQuality = tier !== 'eco';
    if (this.armorMaterial) {
      this.armorMaterial.clearcoat = this.preset.clearcoat ? 0.82 : 0.0;
    }
    this.characterGroup.traverse((n) => {
      if (n.isMesh) {
        n.castShadow = this.preset.shadows;
        n.receiveShadow = this.preset.shadows;
      }
    });
  }

  setVisionState(active) {
    this.visionActive = Boolean(active);
    const targetHex = this.visionActive ? '#00f5d4' : '#00ff66';
    const targetColor = new THREE.Color(targetHex);
    if (this.visorMaterial) {
      gsap.to(this.visorMaterial.color, { r: targetColor.r, g: targetColor.g, b: targetColor.b, duration: 0.45 });
      gsap.to(this.visorMaterial.emissive, { r: targetColor.r, g: targetColor.g, b: targetColor.b, duration: 0.45 });
    }
    if (this.accentStripMaterial) {
      gsap.to(this.accentStripMaterial.color, { r: targetColor.r, g: targetColor.g, b: targetColor.b, duration: 0.45 });
      gsap.to(this.accentStripMaterial.emissive, { r: targetColor.r, g: targetColor.g, b: targetColor.b, duration: 0.45 });
    }
    if (this.reticleUniforms) {
      gsap.to(this.reticleUniforms.uColor.value, { r: targetColor.r, g: targetColor.g, b: targetColor.b, duration: 0.45 });
    }
    if (this.playerRimLight) {
      gsap.to(this.playerRimLight.color, { r: targetColor.r, g: targetColor.g, b: targetColor.b, duration: 0.45 });
    }
  }

  setTerminalOpen(open) {
    if (open) this.stopMoving();
    this.targetTerminalTilt = open && !CITADEL_CONFIG.reducedMotion ? 0.14 : 0;
  }

  stopMoving() {
    this.touch.clear();
    this.keys.clear();
    if (this.destination) this.clearDestination();
    this.velocity.set(0, 0, 0);
    this.moving = this.sprinting = false;
    this.switchAnimation('Idle');
  }

  canMove() {
    return this.cameraMode === 'thirdPerson' &&
      !document.body.classList.contains('realm-active') &&
      !document.body.classList.contains('realm-loading') &&
      !document.querySelector('dialog[open], #hackerTerminal.open');
  }

  switchAnimation(name) {
    if (!this.mixer) return;
    const next = this.actions[name] || this.actions.Idle;
    if (!next || this.activeAction === next) return;

    const previous = this.activeAction;
    if (previous) previous.fadeOut(0.16);
    next.reset().fadeIn(0.16).play();
    if (previous && name !== 'Idle' && previous !== this.actions.Idle) {
      // Match the planted foot across a Walk ↔ Run change.
      next.time = previous.time / previous.getClip().duration * next.getClip().duration;
    }
    this.activeAction = next;
  }

  setupListeners() {
    window.addEventListener('keydown', (e) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target?.closest?.('input, textarea, select, [contenteditable], [role="slider"]')) return;
      const direction = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code);
      if (this._swoopState && (direction || e.code === 'Escape')) this.finishIntro();
      if (!this.canMove()) return;
      if (direction && e.code.startsWith('Arrow') && e.target?.closest?.('button, a')) return;
      if (direction) {
        e.preventDefault();
        this.keys.add(e.code);
      }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        this.keys.add('Shift');
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        this.keys.delete('Shift');
      }
    });

    window.addEventListener('blur', () => this.stopMoving());
    document.addEventListener('focusin', (event) => {
      if (event.target.closest('dialog, #hackerTerminal, input, textarea, select')) this.stopMoving();
    });

    window.addEventListener(
      'wheel',
      (e) => {
        if (!this.canMove() || e.ctrlKey || e.metaKey || e.target !== this.engine?.canvas) return;
        this.targetCameraDistance = THREE.MathUtils.clamp(
          this.targetCameraDistance + e.deltaY * 0.008,
          5.2,
          15.5
        );
      },
      { passive: true }
    );
  }

  // Keep the architecture and the reflection on the same axis as the intro copy.
  frameIntro() {
    const portrait = window.innerHeight > window.innerWidth;
    if (document.body.dataset.shot === 'b') {
      this.camera.position.set(portrait ? -0.6 : -1.2, 1.9, 19.5);
      this.currentLookAt.set(portrait ? -0.65 : -4.5, portrait ? 1.55 : 2.2, 0);
    } else {
      this.camera.position.set(portrait ? 2.1 : 2.65, portrait ? 2.9 : 3, portrait ? 23 : 23.5);
      this.currentLookAt.set(portrait ? -1.4 : -7, portrait ? 5.75 : 6, 0);
    }
    this.camera.lookAt(this.currentLookAt);
  }

  finishIntro() {
    const flight = this._swoopState;
    if (flight) gsap.killTweensOf(flight);
    this._swoopState = null;
    this.cameraIntroPhase = false;
    this.cameraMode = 'thirdPerson';
    this.target.copy(this.group.position);
    this.camera.position.copy(this.computeThirdPersonCamPos());
    this.currentLookAt.copy(this.group.position);
    this.currentLookAt.y += 2;
    this.camera.lookAt(this.currentLookAt);
    flight?.onComplete?.();
  }

  // The opening is a brief over-the-shoulder lift. Movement skips it immediately.
  startIntroSwoop(onComplete = null) {
    if (!this.cameraIntroPhase) {
      if (onComplete) onComplete();
      return;
    }
    this.cameraIntroPhase = false;
    this.target.copy(this.group.position);

    const startPos = this.camera.position.clone();
    const endPos = this.computeThirdPersonCamPos();
    const startLook = this.currentLookAt.clone();
    const endLook = this.group.position.clone().add(new THREE.Vector3(0, 2.0, 0));

    if (CITADEL_CONFIG.reducedMotion) {
      this.camera.position.copy(endPos);
      this.currentLookAt.copy(endLook);
      this.camera.lookAt(endLook);
      this.cameraMode = 'thirdPerson';
      this.engine?.setFocusBlur?.(0, 0.15);
      if (onComplete) onComplete();
      return;
    }

    const mid = startPos.clone().lerp(endPos, 0.55);
    mid.y += 0.35;
    const curve = new THREE.CatmullRomCurve3([startPos, mid, endPos]);
    const dur = CITADEL_CONFIG.introSwoopDuration * 0.72;

    this.cameraMode = 'introSwoop';
    this._swoopState = {
      progress: 0,
      onComplete,
      curve,
      startLook,
      endLook,
    };

    gsap.to(this._swoopState, {
      progress: 1,
      duration: dur,
      ease: 'sine.inOut',
      onUpdate: () => {
        if (!this._swoopState) return;
        const t = this._swoopState.progress;
        const pos = this._swoopState.curve.getPoint(t);
        this.camera.position.copy(pos);
        this.currentLookAt.lerpVectors(startLook, endLook, t);
        this.camera.lookAt(this.currentLookAt);
      },
      onComplete: () => {
        this._swoopState = null;
        this.cameraMode = 'thirdPerson';
        if (onComplete) onComplete();
      },
    });
  }

  setIntroPhase(active) {
    if (!active) {
      this.startIntroSwoop();
    } else {
      if (this._swoopState) gsap.killTweensOf(this._swoopState);
      this._swoopState = null;
      this.cancelPortalDive();
      this.cancelWarp();
      this.exitInspect(true);
      this.stopMoving();
      this.cameraIntroPhase = true;
      this.cameraMode = 'intro';
      this.frameIntro();
    }
  }

  computeThirdPersonCamPos() {
    const pitch = THREE.MathUtils.clamp(this.cameraPitch - this.terminalTilt * 0.45, 0.14, 0.78);
    const dist = this.cameraDistance;
    const horizDist = Math.cos(pitch) * dist;
    const vertDist = Math.sin(pitch) * dist + 1.55;
    return this.group.position.clone().add(
      new THREE.Vector3(Math.sin(this.cameraYaw) * horizDist, vertDist, Math.cos(this.cameraYaw) * horizDist)
    );
  }

  travelTo(position, onArrive = null) {
    this.destination = position.clone();
    this.destination.y = 0.06;
    this.onArriveCallback = onArrive;
    if (this.onWaypointChange) this.onWaypointChange(this.destination);
  }

  clearDestination() {
    this.destination = null;
    this.onArriveCallback = null;
    if (this.onWaypointChange) this.onWaypointChange(null);
  }

  computeClearLandingForPlace(place) {
    const toCenter = new THREE.Vector3(-place.position.x, 0, -place.position.z);
    if (toCenter.lengthSq() < 0.01) toCenter.set(0, 0, 1);
    toCenter.normalize();

    const isClearSightline = (dir) => {
      const stand = place.position.clone().addScaledVector(dir, 6.4);
      const camPos = place.position.clone().addScaledVector(dir, 14.2);
      const midPos = place.position.clone().addScaledVector(dir, 10.2);
      return this.free(stand) && this.free(midPos) && this.free(camPos);
    };

    let chosenDir = toCenter.clone();
    if (!isClearSightline(chosenDir)) {
      for (let i = 1; i <= 12; i++) {
        const ang = (i % 2 === 1 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 6);
        const testDir = toCenter.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
        if (isClearSightline(testDir)) {
          chosenDir = testDir;
          break;
        }
      }
    }

    const dest = place.position.clone().addScaledVector(chosenDir, 6.4);
    dest.y = 0.06;
    const lookDir = place.position.clone().sub(dest);
    const facing = Math.atan2(lookDir.x, lookDir.z);
    return { dest, facing, chosenDir };
  }

  cancelWarp() {
    if (!this._warpState) return;
    this._warpState.tween.kill();
    this._warpState = null;
    this.camera.fov = CITADEL_CONFIG.baseFov;
    this.camera.updateProjectionMatrix();
    this.engine?.setSpeedPulse?.(0);
    this.finishIntro();
  }

  warpTo(place, onArrive = null) {
    if (!place || !place.position) return;
    if (this.cameraMode === 'inspect') {
      this.exitInspect(true);
    }
    this.cancelWarp();
    if (this._swoopState) this.finishIntro();

    const { dest, facing } = this.computeClearLandingForPlace(place);
    this.stopMoving();

    const endYaw = facing + Math.PI;
    const endPitch = 0.29;
    const endHoriz = Math.cos(endPitch) * this.targetCameraDistance;
    const endVert = Math.sin(endPitch) * this.targetCameraDistance + 1.55;
    const endCamPos = dest
      .clone()
      .add(new THREE.Vector3(Math.sin(endYaw) * endHoriz, endVert, Math.cos(endYaw) * endHoriz));
    const endLook = place.position.clone().add(new THREE.Vector3(0, 3.2, 0));

    if (CITADEL_CONFIG.reducedMotion) {
      this.group.position.copy(dest);
      this.target.copy(dest);
      this.group.rotation.y = facing;
      this.cameraYaw = this.targetCameraYaw = endYaw;
      this.cameraPitch = this.targetCameraPitch = endPitch;
      this.camera.position.copy(endCamPos);
      this.currentLookAt.copy(dest);
      this.currentLookAt.y += 2;
      this.camera.lookAt(this.currentLookAt);
      this.cameraMode = 'thirdPerson';
      if (onArrive) onArrive(place);
      return;
    }

    const startCamPos = this.camera.position.clone();
    const startLook = this.currentLookAt.clone();
    const travelDist = startCamPos.distanceTo(endCamPos);
    const peakHeight = THREE.MathUtils.clamp(12.5 + travelDist * 0.22, 13.5, 25.0);

    const p1 = startCamPos.clone().lerp(endCamPos, 0.32);
    p1.y = Math.max(startCamPos.y + 4.5, peakHeight * 0.92);
    const p2 = startCamPos.clone().lerp(endCamPos, 0.68);
    p2.y = Math.max(endCamPos.y + 5.0, peakHeight);

    const camCurve = new THREE.CatmullRomCurve3([startCamPos, p1, p2, endCamPos]);
    const dur = THREE.MathUtils.clamp(CITADEL_CONFIG.warpDuration * (0.85 + travelDist / 90), 0.9, 1.2);
    const baseFov = CITADEL_CONFIG.baseFov;
    const peakFov = CITADEL_CONFIG.warpPeakFov;

    // Relocate operative to landing spot mid-flight while hidden behind high altitude arc
    let movedOperative = false;
    this.cameraMode = 'warp';
    this.cameraIntroPhase = false;

    const state = { t: 0 };
    const tween = gsap.to(state, {
      t: 1,
      duration: dur,
      ease: 'power2.inOut',
      onUpdate: () => {
        const t = state.t;
        const pos = camCurve.getPoint(t);
        this.camera.position.copy(pos);

        // Smooth FOV surge 50 -> 78 -> 50 + motion streaks & chromatic aberration pulse
        const bell = Math.sin(t * Math.PI);
        const fov = baseFov + (peakFov - baseFov) * Math.pow(bell, 0.85);
        if (Math.abs(this.camera.fov - fov) > 0.02) {
          this.camera.fov = fov;
          this.camera.updateProjectionMatrix();
        }
        this.engine?.setSpeedPulse?.(bell * 1.15);

        if (!movedOperative && t > 0.55) {
          movedOperative = true;
          this.group.position.copy(dest);
          this.target.copy(dest);
          this.group.rotation.y = facing;
        }

        const lookLerp = THREE.MathUtils.smoothstep(t, 0.08, 0.92);
        this.currentLookAt.lerpVectors(startLook, endLook, lookLerp);
        this.camera.lookAt(this.currentLookAt);
      },
      onComplete: () => {
        if (!movedOperative) {
          this.group.position.copy(dest);
          this.target.copy(dest);
          this.group.rotation.y = facing;
        }
        this.cameraYaw = this.targetCameraYaw = endYaw;
        this.cameraPitch = this.targetCameraPitch = endPitch;
        this.camera.fov = baseFov;
        this.camera.updateProjectionMatrix();
        this.engine?.setSpeedPulse?.(0);
        this._warpState = null;
        this.cameraMode = 'thirdPerson';
        // Subtle boot splash on arrival
        this.assets.emitFootstepRipple(dest.x, dest.z, 1.35);
        if (onArrive) onArrive(place);
      },
    });
    this._warpState = { state, tween };
  }

  // 3D-to-UI Inspection Mode: frames the live rotating monument in the LEFT ~42% of the viewport
  // while the translucent glass Dossier panel opens on the right ~58%!
  enterInspect(place) {
    if (!place || !place.position) return;
    this.cancelWarp();
    if (this._swoopState) this.finishIntro();

    const isDesktopSplit = window.innerWidth >= 900;
    const monumentCenter = place.position.clone().add(new THREE.Vector3(0, 3.6, 0));

    // Approach direction from central plaza or player so view is unobstructed
    const toView = this.group.position.clone().sub(place.position);
    toView.y = 0;
    if (toView.lengthSq() < 1.0) {
      toView.set(-place.position.x, 0, -place.position.z);
    }
    if (toView.lengthSq() < 0.01) toView.set(0, 0, 1);
    toView.normalize();

    const baseAngle = Math.atan2(toView.x, toView.z);
    const radius = place.procedural === 'meridian' ? 11.4 : 10.4;
    const camHeight = place.procedural === 'meridian' ? 5.6 : 5.0;

    this._inspectState = {
      place,
      center: monumentCenter,
      angle: baseAngle,
      radius,
      height: camHeight,
      desktopSplit: isDesktopSplit,
      blend: 0,
      startCamPos: this.camera.position.clone(),
      startLookAt: this.currentLookAt.clone(),
    };

    this.cameraMode = 'inspect';
    this.keys.clear();
    this.clearDestination();

    const dur = CITADEL_CONFIG.reducedMotion ? 0 : CITADEL_CONFIG.inspectTransitionDuration;
    gsap.to(this._inspectState, {
      blend: 1,
      duration: dur,
      ease: 'power3.out',
    });

    // Shift camera frustum so the 3D subject sits centered inside the left 42% viewport window!
    gsap.killTweensOf(this, '_viewOffsetRatio');
    gsap.to(this, {
      _viewOffsetRatio: isDesktopSplit ? 1 : 0,
      duration: dur,
      ease: 'power3.out',
      onUpdate: () => this.applyInspectViewOffset(),
    });
  }

  exitInspect(immediate = false) {
    if (this.cameraMode !== 'inspect' && !this._inspectState) return;
    this._inspectState = null;
    this.cameraMode = 'thirdPerson';

    gsap.killTweensOf(this, '_viewOffsetRatio');
    if (immediate || CITADEL_CONFIG.reducedMotion) {
      this._viewOffsetRatio = 0;
      this.camera.clearViewOffset();
      this.camera.updateProjectionMatrix();
    } else {
      gsap.to(this, {
        _viewOffsetRatio: 0,
        duration: 0.55,
        ease: 'power3.out',
        onUpdate: () => this.applyInspectViewOffset(),
        onComplete: () => {
          this.camera.clearViewOffset();
          this.camera.updateProjectionMatrix();
        },
      });
    }
  }

  applyInspectViewOffset() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (this._viewOffsetRatio <= 0.002 || w < 900) {
      this.camera.clearViewOffset();
      this.camera.updateProjectionMatrix();
      return;
    }
    // Positive x offset shifts the rendered viewport rightward -> moves 3D subject cleanly into left ~42%
    const xOffset = w * 0.275 * this._viewOffsetRatio;
    this.camera.setViewOffset(w, h, xOffset, 0, w, h);
    this.camera.updateProjectionMatrix();
  }

  resetToBase() {
    if (this.cameraMode === 'inspect') this.exitInspect(true);
    this.warpTo({
      id: 'base',
      short: 'SEC-00 // ROOT CITADEL',
      position: new THREE.Vector3(0, 0, 7.4),
    });
  }

  free(pos) {
    if (Math.abs(pos.x) > 49.5 || Math.abs(pos.z) > 49.5) return false;
    for (const c of this.colliders) {
      if (c.type === 'circle') {
        const dx = pos.x - c.x;
        const dz = pos.z - c.z;
        if (dx * dx + dz * dz < c.r * c.r) return false;
      } else {
        if (Math.abs(pos.x - c.x) < c.hw && Math.abs(pos.z - c.z) < c.hd) return false;
      }
    }
    return true;
  }

  moveWithSlide(deltaVec) {
    const next = this.group.position.clone().add(deltaVec);
    if (this.free(next)) {
      this.group.position.copy(next);
      return true;
    }
    const slideX = this.group.position.clone().add(new THREE.Vector3(deltaVec.x, 0, 0));
    if (Math.abs(deltaVec.x) > 1e-4 && this.free(slideX)) {
      this.group.position.copy(slideX);
      return true;
    }
    const slideZ = this.group.position.clone().add(new THREE.Vector3(0, 0, deltaVec.z));
    if (Math.abs(deltaVec.z) > 1e-4 && this.free(slideZ)) {
      this.group.position.copy(slideZ);
      return true;
    }
    return false;
  }

  turnAngle(current, target, amount) {
    return current + Math.atan2(Math.sin(target - current), Math.cos(target - current)) * amount;
  }

  updateMovement(delta, time) {
    const raw = new THREE.Vector3(
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.touch.has('right') ? 1 : 0) -
        (this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.touch.has('left') ? 1 : 0),
      0,
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.touch.has('down') ? 1 : 0) -
        (this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.touch.has('up') ? 1 : 0)
    );

    const forward = new THREE.Vector3(-Math.sin(this.cameraYaw), 0, -Math.cos(this.cameraYaw));
    const right = new THREE.Vector3(Math.cos(this.cameraYaw), 0, -Math.sin(this.cameraYaw));
    const desiredDir = forward.multiplyScalar(-raw.z).add(right.multiplyScalar(raw.x));

    this.group.position.y = 0.06;
    let targetVel = new THREE.Vector3();
    let wantsMove = false;
    this.sprinting = this.keys.has('Shift');

    if (desiredDir.lengthSq() > 0.0001) {
      if (this.destination) this.clearDestination();
      wantsMove = true;
      const maxSpeed = this.sprinting ? GAIT.Run.speed : GAIT.Walk.speed;
      targetVel.copy(desiredDir).normalize().multiplyScalar(maxSpeed);
    } else if (this.destination) {
      const diff = this.destination.clone().sub(this.group.position);
      diff.y = 0;
      const dist = diff.length();
      if (dist < 0.78) {
        const cb = this.onArriveCallback;
        this.clearDestination();
        if (cb) cb();
      } else {
        wantsMove = true;
        this.sprinting = dist > 14;
        const maxSpeed = this.sprinting ? GAIT.Run.speed : GAIT.Walk.speed;
        targetVel.copy(diff).normalize().multiplyScalar(maxSpeed);
      }
    }

    // Physical inertia: responsive acceleration + smooth deceleration damping
    const accel = wantsMove ? 11.5 : 13.0;
    this.velocity.lerp(targetVel, 1 - Math.exp(-delta * accel));

    this._previousPosition.copy(this.group.position);
    if (this.velocity.lengthSq() > 0.01) {
      if (!this.moveWithSlide(this.velocity.clone().multiplyScalar(delta))) {
        if (this.destination) this.clearDestination();
        this.velocity.set(0, 0, 0);
      }
    }
    // Measure the actual slide along the wall, not the requested velocity.
    const speed = this._previousPosition.distanceTo(this.group.position) / Math.max(delta, 0.0001);
    this.moving = speed > 0.35;
    this.sprinting = speed > (this.activeAction === this.actions.Run ? 4.6 : 5.3);
    const clip = !this.moving ? 'Idle' : this.sprinting ? 'Run' : 'Walk';
    const clipSpeed = this.moving ? speed / GAIT[clip].contactSpeed : 1;

    if (this.moving) {
      this.characterGroup.position.y = 0;
      this.characterGroup.rotation.y = 0;

      // Compute yaw turn rate & apply subtle athletic lean/banking into curves
      const targetYaw = Math.atan2(this.group.position.x - this._previousPosition.x,
        this.group.position.z - this._previousPosition.z);
      const prevYaw = this.group.rotation.y;
      const nextYaw = this.turnAngle(prevYaw, targetYaw, 1 - Math.exp(-delta * 13.5));
      const yawDelta = Math.atan2(Math.sin(nextYaw - prevYaw), Math.cos(nextYaw - prevYaw));
      this.group.rotation.y = nextYaw;

      const desiredBank = CITADEL_CONFIG.reducedMotion
        ? 0
        : THREE.MathUtils.clamp(-yawDelta * 1.9 * (this.sprinting ? 1.35 : 0.9), -0.14, 0.14);
      this.bankAngle = THREE.MathUtils.lerp(this.bankAngle, desiredBank, 1 - Math.exp(-delta * 10));
      const forwardLean = CITADEL_CONFIG.reducedMotion ? 0 : this.sprinting ? 0.085 : 0.03;
      this.characterGroup.rotation.z = this.bankAngle;
      this.characterGroup.rotation.x = THREE.MathUtils.lerp(
        this.characterGroup.rotation.x,
        forwardLean,
        1 - Math.exp(-delta * 8)
      );

      // Rhythmic wet-asphalt footstep ripple emitter beneath alternating boots
      const cycle = this.actions[clip]?.getClip().duration || 1;
      this.stepPhase += delta * clipSpeed * Math.PI * 2 / cycle;
      const sign = Math.sin(this.stepPhase) >= 0 ? 1 : -1;
      if (sign !== this.lastStepSign) {
        this.lastStepSign = sign;
        const sideOffset = sign * 0.18;
        const rx = Math.cos(this.group.rotation.y) * sideOffset;
        const rz = -Math.sin(this.group.rotation.y) * sideOffset;
        this.assets.emitFootstepRipple(
          this.group.position.x + rx,
          this.group.position.z + rz,
          this.sprinting ? 1.25 : 0.78
        );
      }
      this.headBobPhase = this.stepPhase;
    } else {
      // Subtle idle breathing & tactical look-around poise
      this.idleTime += delta;
      this.bankAngle = THREE.MathUtils.lerp(this.bankAngle, 0, 1 - Math.exp(-delta * 9));
      this.characterGroup.rotation.z = this.bankAngle;
      this.characterGroup.rotation.x = THREE.MathUtils.lerp(
        this.characterGroup.rotation.x,
        0,
        1 - Math.exp(-delta * 8)
      );
      if (!CITADEL_CONFIG.reducedMotion) {
        this.characterGroup.position.y = Math.sin(this.idleTime * 2.1) * 0.016;
        this.characterGroup.rotation.y = Math.sin(this.idleTime * 0.55) * 0.055;
      }
    }

    // Dynamic armor emissive & diegetic reticle response during Sprint
    const normSpeed = THREE.MathUtils.clamp(speed / GAIT.Run.speed, 0, 1);
    if (this.reticleUniforms) {
      this.reticleUniforms.uTime.value = CITADEL_CONFIG.reducedMotion ? 0 : time;
      this.reticleUniforms.uSpeed.value = normSpeed;
    }
    const emissiveBoost = this.sprinting && this.moving ? 1.48 : 1.0;
    if (this.visorMaterial) {
      this.visorMaterial.emissiveIntensity = THREE.MathUtils.lerp(
        this.visorMaterial.emissiveIntensity,
        2.8 * emissiveBoost,
        0.12
      );
    }
    if (this.accentStripMaterial) {
      this.accentStripMaterial.emissiveIntensity = THREE.MathUtils.lerp(
        this.accentStripMaterial.emissiveIntensity,
        2.3 * emissiveBoost,
        0.12
      );
    }

    // Smooth Sprint FOV ramp (50° -> 62°) & subtle peripheral wind speed-lines
    if (this.cameraMode === 'thirdPerson') {
      const wantSprintFx = this.moving && this.sprinting && !CITADEL_CONFIG.reducedMotion;
      const targetFov = wantSprintFx ? CITADEL_CONFIG.sprintFov : CITADEL_CONFIG.baseFov;
      if (Math.abs(this.camera.fov - targetFov) > 0.02) {
        this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, 1 - Math.exp(-delta * 6.5));
        this.camera.updateProjectionMatrix();
      }
      this.engine?.setSpeedPulse?.(wantSprintFx ? 0.52 : 0.0);
    }

    if (this.mixer) {
      this.switchAnimation(clip);
      this.activeAction?.setEffectiveTimeScale(clipSpeed);
      this.mixer.update(delta);
    }
  }

  updateCamera(delta) {
    if (this.cameraMode === 'intro') {
      this.frameIntro();
      return;
    }

    if (this.cameraMode === 'introSwoop' || this.cameraMode === 'warp' || this.cameraMode === 'portal') {
      return;
    }

    if (this.cameraMode === 'inspect' && this._inspectState) {
      const st = this._inspectState;
      const orbitRate = CITADEL_CONFIG.reducedMotion ? 0 : 0.09;
      st.angle += delta * orbitRate;

      const idealPos = new THREE.Vector3(
        st.center.x + Math.sin(st.angle) * st.radius,
        st.height + Math.sin(st.angle * 1.5) * 0.25,
        st.center.z + Math.cos(st.angle) * st.radius
      );

      this.camera.position.lerpVectors(st.startCamPos, idealPos, st.blend);
      this.currentLookAt.lerpVectors(st.startLookAt, st.center, st.blend);
      this.camera.lookAt(this.currentLookAt);
      return;
    }

    // Damped third-person orbital camera with subtle sprint headbob & terminal tilt-up
    const damp = 1 - Math.exp(-delta * 10.5);
    this.cameraYaw = THREE.MathUtils.lerp(this.cameraYaw, this.targetCameraYaw, damp);
    this.cameraPitch = THREE.MathUtils.lerp(this.cameraPitch, this.targetCameraPitch, damp);
    this.cameraDistance = THREE.MathUtils.lerp(this.cameraDistance, this.targetCameraDistance, damp);
    this.terminalTilt = THREE.MathUtils.lerp(this.terminalTilt, this.targetTerminalTilt, 1 - Math.exp(-delta * 7.5));

    const smoothing = 1 - Math.exp(-delta * 8.2);
    this.target.lerp(this.group.position, 1 - Math.exp(-delta * 11));

    const zoomOut = CITADEL_CONFIG.reducedMotion ? 0 : this.sprinting && this.moving ? 1.1 : this.moving ? 0.3 : 0;
    const dist = this.cameraDistance + zoomOut;
    const pitch = THREE.MathUtils.clamp(this.cameraPitch - this.terminalTilt * 0.45, 0.14, 0.78);

    const horizDist = Math.cos(pitch) * dist;
    const vertDist = Math.max(1.15, Math.sin(pitch) * dist + 1.55);

    const headBob =
      this.moving && !CITADEL_CONFIG.reducedMotion
        ? Math.sin(this.headBobPhase) * (this.sprinting ? 0.055 : 0.025)
        : 0;

    const desiredCamPos = this.target.clone().add(
      new THREE.Vector3(
        Math.sin(this.cameraYaw) * horizDist,
        vertDist + headBob,
        Math.cos(this.cameraYaw) * horizDist
      )
    );
    // Clean ground collision clamp
    desiredCamPos.y = Math.max(desiredCamPos.y, 1.05);

    // Subtle look-up lift when Root Shell is open so operative & monolith stay visible above console
    const lookLift = 2.0 + this.terminalTilt * 4.2;
    const desiredLookAt = this.target.clone().add(new THREE.Vector3(0, lookLift, 0));

    this.camera.position.lerp(desiredCamPos, smoothing);
    this.currentLookAt.lerp(desiredLookAt, smoothing);
    // Probe the same collision volumes used by the operative. Lift the lens
    // into an overhead view at near contact rather than clipping the avatar.
    const steps = Math.ceil(this.camera.position.distanceTo(this.currentLookAt) / 0.42);
    for (let i = 1; i <= steps; i++) {
      this._sightline.lerpVectors(this.currentLookAt, this.camera.position, i / steps);
      if (this.free(this._sightline)) continue;
      this.camera.position.lerpVectors(this.currentLookAt, this.camera.position, Math.max(0.6, i - 1) / steps);
      this.camera.position.y = Math.max(this.camera.position.y, this.currentLookAt.y + 3.8 - i * 0.36);
      break;
    }
    this.camera.lookAt(this.currentLookAt);
  }

  cancelPortalDive() {
    const dive = this._dive;
    if (!dive) return;
    this._dive = null;
    gsap.killTweensOf(dive);
    this.camera.position.copy(dive.returnPos);
    this.currentLookAt.copy(dive.returnLook);
    this.camera.lookAt(this.currentLookAt);
    this.camera.fov = CITADEL_CONFIG.baseFov;
    this.camera.updateProjectionMatrix();
    this.cameraMode = 'thirdPerson';
    this.engine?.setSpeedPulse?.(0);
    dive.resolve();
  }

  // Hold on the centre of the monument until the matching iris has closed.
  // The host can cancel even after this promise resolves to restore the pose.
  portalDive(place, duration = 0.55) {
    if (!place?.position) return Promise.resolve();
    this.cancelPortalDive();
    this.cancelWarp();
    if (this.cameraIntroPhase || this._swoopState) this.finishIntro();
    this.stopMoving();
    const inspecting = this._inspectState || this._viewOffsetRatio > 0;
    this.exitInspect(true);
    gsap.killTweensOf(this, '_viewOffsetRatio');
    this._viewOffsetRatio = 0;
    this.camera.clearViewOffset();
    if (CITADEL_CONFIG.reducedMotion) {
      if (inspecting) this.finishIntro();
      return Promise.resolve();
    }
    this.cameraMode = 'portal';

    const startPos = this.camera.position.clone();
    const targetCore = place.position.clone().add(new THREE.Vector3(0, 4.0, 0));
    const length = startPos.distanceTo(targetCore);
    const diveEnd = targetCore.clone().lerp(startPos, Math.min(0.85, 6.5 / Math.max(0.1, length)));
    const startLook = this.currentLookAt.clone();
    const startFov = this.camera.fov;

    return new Promise((resolve) => {
      const st = this._dive = {
        t: 0,
        returnPos: inspecting ? this.computeThirdPersonCamPos() : startPos,
        returnLook: inspecting ? this.group.position.clone().add(new THREE.Vector3(0, 2, 0)) : startLook,
        resolve,
      };
      gsap.to(st, {
        t: 1,
        duration,
        ease: 'sine.inOut',
        onUpdate: () => {
          this.camera.position.lerpVectors(startPos, diveEnd, st.t);
          this.camera.position.y += Math.min(6, length * 0.1) * Math.sin(st.t * Math.PI);
          this.currentLookAt.lerpVectors(startLook, targetCore, Math.min(1, st.t * 1.4));
          this.camera.lookAt(this.currentLookAt);
          this.camera.fov = THREE.MathUtils.lerp(startFov, CITADEL_CONFIG.baseFov, st.t);
          this.camera.updateProjectionMatrix();
          this.engine?.setSpeedPulse?.(0.36 * Math.sin(st.t * Math.PI));
        },
        onComplete: resolve,
      });
    });
  }

  // Smooth orbital input helper for drag-orbit
  orbitBy(deltaYaw, deltaPitch) {
    if (this.cameraMode !== 'thirdPerson') return;
    this.targetCameraYaw -= deltaYaw;
    this.targetCameraPitch = THREE.MathUtils.clamp(this.targetCameraPitch + deltaPitch, 0.16, 0.74);
  }

  update(delta, time = 0) {
    if (this._swoopState && this.touch.size) this.finishIntro();
    if (this.cameraMode === 'thirdPerson') {
      if ((this.keys.size || this.touch.size || this.destination || this.moving) && !this.canMove()) this.stopMoving();
      this.updateMovement(delta, time);
    } else if (this.mixer) {
      this.mixer.update(delta);
    }
    this.updateCamera(delta);
  }
}
