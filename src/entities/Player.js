import * as THREE from 'three';

export class Player {
  constructor(scene, camera, assetManager, colliders, highQuality = true, onWaypointChange = null) {
    this.scene = scene;
    this.camera = camera;
    this.assets = assetManager;
    this.colliders = colliders;
    this.highQuality = highQuality;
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

    this.keys = new Set();
    this.touch = new Set();
    this.cameraYaw = 0;
    this.cameraPitch = 0.34;
    this.cameraDistance = 8.4;
    this.target = this.group.position.clone();

    this.destination = null;
    this.onArriveCallback = null;
    this.moving = false;
    this.sprinting = false;
    this.cameraIntroPhase = true;
    this.introAngle = 0.42;

    this.setupAvatar();
    this.setupListeners();
  }

  setupAvatar() {
    this.assets.loadSoldier((gltf) => {
      const model = gltf.scene;
      model.scale.setScalar(1.62);
      model.rotation.y = Math.PI;

      const bounds = new THREE.Box3().setFromObject(model);
      model.position.y = -bounds.min.y;

      model.traverse((node) => {
        if (node.isMesh) {
          node.castShadow = this.highQuality;
          node.receiveShadow = this.highQuality;
        }
      });

      this.characterGroup.add(model);
      this.mixer = new THREE.AnimationMixer(model);

      gltf.animations.forEach((clip) => {
        this.actions[clip.name] = this.mixer.clipAction(clip);
      });

      this.switchAnimation('Idle');
    });

    // Crisp tactical phosphor-green locator reticle beneath Antonio
    const footRing = new THREE.Mesh(
      new THREE.RingGeometry(0.56, 0.63, 32),
      new THREE.MeshBasicMaterial({
        color: '#00ff66',
        transparent: true,
        opacity: 0.58,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    footRing.rotation.x = -Math.PI / 2;
    footRing.position.y = 0.04;
    this.group.add(footRing);

    const playerLight = new THREE.PointLight('#d6e6ec', 4.6, 12, 2);
    playerLight.position.set(0, 3.6, 2.2);
    this.group.add(playerLight);
  }

  switchAnimation(name) {
    if (!this.mixer) return;
    const next = this.actions[name] || this.actions.Idle;
    if (!next || this.activeAction === next) return;

    if (this.activeAction) this.activeAction.fadeOut(0.16);
    next.reset().fadeIn(0.16).play();
    this.activeAction = next;
  }

  setupListeners() {
    window.addEventListener('keydown', (e) => {
      if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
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

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.touch.clear();
    });

    window.addEventListener(
      'wheel',
      (e) => {
        if (this.cameraIntroPhase) return;
        this.cameraDistance = THREE.MathUtils.clamp(
          this.cameraDistance + e.deltaY * 0.0085,
          5.2,
          15.5
        );
      },
      { passive: true }
    );
  }

  setIntroPhase(active) {
    this.cameraIntroPhase = active;
    if (!active) {
      this.target.copy(this.group.position);
    }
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

  warpTo(place) {
    // Compute a clear scenic standing point where BOTH Antonio AND the camera behind him have zero occlusion
    const toCenter = new THREE.Vector3(-place.position.x, 0, -place.position.z);
    if (toCenter.lengthSq() < 0.01) toCenter.set(0, 0, 1);
    toCenter.normalize();

    const isClearSightline = (dir) => {
      const stand = place.position.clone().addScaledVector(dir, 6.2);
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

    const dest = place.position.clone().addScaledVector(chosenDir, 6.2);
    dest.y = 0.06;

    this.clearDestination();
    this.group.position.copy(dest);
    this.target.copy(dest);

    // Turn Antonio & camera cleanly toward the sculpted Blender pavilion
    const lookDir = place.position.clone().sub(dest);
    const facing = Math.atan2(lookDir.x, lookDir.z);
    this.group.rotation.y = facing;
    this.cameraYaw = facing + Math.PI;
    this.cameraPitch = 0.30;
  }

  resetToBase() {
    this.clearDestination();
    this.group.position.set(0, 0.06, 13.8);
    this.group.rotation.y = Math.PI;
    this.cameraYaw = 0;
    this.target.copy(this.group.position);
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
    // Try sliding smoothly along X or Z axis individually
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

  updateMovement(delta) {
    const raw = new THREE.Vector3(
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.touch.has('right') ? 1 : 0) -
        (this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.touch.has('left') ? 1 : 0),
      0,
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.touch.has('down') ? 1 : 0) -
        (this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.touch.has('up') ? 1 : 0)
    );

    const forward = new THREE.Vector3(-Math.sin(this.cameraYaw), 0, -Math.cos(this.cameraYaw));
    const right = new THREE.Vector3(Math.cos(this.cameraYaw), 0, -Math.sin(this.cameraYaw));
    const input = forward.multiplyScalar(-raw.z).add(right.multiplyScalar(raw.x));

    this.group.position.y = 0.06;
    let moving = false;
    this.sprinting = this.keys.has('Shift');

    if (input.lengthSq() > 0.0001) {
      if (this.destination) this.clearDestination();
      moving = true;
      const speed = this.sprinting ? 14.2 : 8.6;
      input.normalize().multiplyScalar(speed * delta);
      this.moveWithSlide(input);
      this.group.rotation.y = this.turnAngle(this.group.rotation.y, Math.atan2(input.x, input.z), 0.22);
    } else if (this.destination) {
      const diff = this.destination.clone().sub(this.group.position);
      diff.y = 0;
      if (diff.length() < 0.75) {
        const cb = this.onArriveCallback;
        this.clearDestination();
        if (cb) cb();
      } else {
        moving = true;
        this.sprinting = diff.length() > 14;
        const speed = this.sprinting ? 13.0 : 9.2;
        const step = diff.normalize().multiplyScalar(speed * delta);
        const moved = this.moveWithSlide(step);
        if (moved) {
          this.group.rotation.y = this.turnAngle(this.group.rotation.y, Math.atan2(step.x, step.z), 0.18);
        } else {
          this.clearDestination();
        }
      }
    }

    this.moving = moving;
    if (this.mixer) {
      this.mixer.update(delta);
      const clip = !moving ? 'Idle' : this.sprinting ? 'Run' : 'Walk';
      this.switchAnimation(clip);
    }
  }

  updateCamera(delta) {
    if (this.cameraIntroPhase) {
      // Sweeping dramatic architectural cinema crane orbit around the Central Citadel!
      this.introAngle += delta * 0.14;
      const radius = 34;
      const targetPos = new THREE.Vector3(
        Math.sin(this.introAngle) * radius,
        16.5 + Math.sin(this.introAngle * 1.5) * 2.5,
        Math.cos(this.introAngle) * radius
      );
      this.camera.position.lerp(targetPos, 1 - Math.exp(-delta * 3.5));
      this.camera.lookAt(0, 5.2, 0);
      return;
    }

    const smoothing = 1 - Math.exp(-delta * 7.5);
    this.target.lerp(this.group.position, 1 - Math.exp(-delta * 10));

    const zoomOut = this.sprinting ? 1.15 : this.moving ? 0.35 : 0;
    const dist = this.cameraDistance + zoomOut;
    const pitch = THREE.MathUtils.clamp(this.cameraPitch, 0.14, 0.78);

    const horizDist = Math.cos(pitch) * dist;
    const vertDist = Math.sin(pitch) * dist + 1.6;

    const offset = new THREE.Vector3(
      Math.sin(this.cameraYaw) * horizDist,
      vertDist,
      Math.cos(this.cameraYaw) * horizDist
    );

    const lookAt = this.target.clone().add(new THREE.Vector3(0, 2.05, 0));
    this.camera.position.lerp(this.target.clone().add(offset), smoothing);
    this.camera.lookAt(lookAt);
  }

  update(delta) {
    if (!this.cameraIntroPhase) {
      this.updateMovement(delta);
    }
    this.updateCamera(delta);
  }
}
