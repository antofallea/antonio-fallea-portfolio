import * as THREE from 'three';
import { CITADEL_CONFIG } from '../config/citadelConfig.js';

/**
 * Shared cinematic camera & chapter pacing director for all 7 Dedicated 3D Worlds.
 * Features:
 *  - Play / Pause (SPACE)
 *  - Pace selector: 0.5x, 1x, 1.5x, 2x, STEP (auto-pause at end of each chapter with CONTINUE CTA)
 *  - 4-chapter interactive scrubber + Left/Right arrow navigation
 *  - Immediate zero-fight Free Exploration handoff on pointer drag / wheel zoom ([F] toggle)
 *  - Smooth "Resume Director" blend back into guided cinematic path
 */
export class WorldDirector {
  constructor(camera, canvas, { onStateChange = null, onChapterChange = null } = {}) {
    this.camera = camera;
    this.canvas = canvas;
    this.onStateChange = onStateChange;
    this.onChapterChange = onChapterChange;

    this.keyframes = [];
    this.chapterCount = 4;
    this.chapterIndex = 0;
    this.chapterProgress = 0; // 0..1
    this.chapterDuration = CITADEL_CONFIG.realmChapterDuration || 9.0;

    this.playing = true;
    this.pace = CITADEL_CONFIG.defaultRealmPace ?? 1.0; // 0.5 | 1 | 1.5 | 2 | 'step'
    this.awaitingStepContinue = false;
    this.freeExplore = false;

    this.ambientTime = 0;
    this.simTime = 0;

    // Guided camera interpolation state
    this.currentPos = new THREE.Vector3(0, 6, 16);
    this.currentLookAt = new THREE.Vector3(0, 2.5, 0);
    this._desiredPos = new THREE.Vector3();
    this._desiredLook = new THREE.Vector3();
    this._upAxis = new THREE.Vector3(0, 1, 0);
    this._tmpRel = new THREE.Vector3();

    // Free-explore spherical orbit state (initialized seamlessly from active pose -> zero snap!)
    this.orbitTarget = new THREE.Vector3(0, 2.5, 0);
    this.orbitTheta = 0;
    this.orbitPhi = 1.15;
    this.orbitRadius = 16;
    this.targetOrbitTheta = 0;
    this.targetOrbitPhi = 1.15;
    this.targetOrbitRadius = 16;

    this.active = false;
    this._dragging = false;
    this._lastX = 0;
    this._lastY = 0;

    this._onPointerDown = this.handlePointerDown.bind(this);
    this._onPointerMove = this.handlePointerMove.bind(this);
    this._onPointerUp = this.handlePointerUp.bind(this);
    this._onWheel = this.handleWheel.bind(this);
  }

  attach(keyframes, initialPace = null) {
    this.keyframes = keyframes && keyframes.length ? keyframes : this.defaultKeyframes();
    this.chapterCount = this.keyframes.length;
    this.chapterIndex = 0;
    this.chapterProgress = 0;
    this.playing = true;
    this.pace = initialPace !== null ? initialPace : CITADEL_CONFIG.defaultRealmPace ?? 1.0;
    this.awaitingStepContinue = false;
    this.freeExplore = false;
    this.ambientTime = 0;
    this.simTime = 0;
    this.active = true;

    const kf0 = this.keyframes[0];
    this.currentPos.copy(kf0.pos);
    this.currentLookAt.copy(kf0.lookAt);
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLookAt);

    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    this.canvas.addEventListener('wheel', this._onWheel, { passive: false });

    this.emitState();
    this.onChapterChange?.(0);
  }

  detach() {
    this.active = false;
    this._dragging = false;
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    this.canvas.removeEventListener('wheel', this._onWheel);
  }

  defaultKeyframes() {
    return [
      { pos: new THREE.Vector3(0, 6.5, 17), lookAt: new THREE.Vector3(0, 2.5, 0), orbitAmp: 0.25 },
      { pos: new THREE.Vector3(12, 5.5, 11), lookAt: new THREE.Vector3(0, 2.8, 0), orbitAmp: 0.25 },
      { pos: new THREE.Vector3(-11, 7.5, 12), lookAt: new THREE.Vector3(0, 3.0, 0), orbitAmp: 0.22 },
      { pos: new THREE.Vector3(0, 11.5, 19), lookAt: new THREE.Vector3(0, 2.5, 0), orbitAmp: 0.3 },
    ];
  }

  getState() {
    return {
      chapterIndex: this.chapterIndex,
      chapterCount: this.chapterCount,
      chapterProgress: this.chapterProgress,
      playing: this.playing,
      pace: this.pace,
      awaitingStepContinue: this.awaitingStepContinue,
      freeExplore: this.freeExplore,
    };
  }

  emitState() {
    this.onStateChange?.(this.getState());
  }

  togglePlay() {
    if (this.awaitingStepContinue) {
      this.continueStep();
      return;
    }
    if (this.freeExplore && !this.playing) {
      // Pressing play while in free explore resumes guided director seamlessly
      this.resumeDirector();
      return;
    }
    this.playing = !this.playing;
    this.emitState();
  }

  setPace(pace) {
    this.pace = pace;
    if (pace !== 'step' && this.awaitingStepContinue) {
      this.awaitingStepContinue = false;
      this.playing = true;
    }
    this.emitState();
  }

  continueStep() {
    this.awaitingStepContinue = false;
    const nextIdx = (this.chapterIndex + 1) % this.chapterCount;
    this.chapterIndex = nextIdx;
    this.chapterProgress = 0;
    this.freeExplore = false;
    this.playing = true;
    this.onChapterChange?.(nextIdx);
    this.emitState();
  }

  jumpToChapter(index, autoPlay = true) {
    const clamped = ((index % this.chapterCount) + this.chapterCount) % this.chapterCount;
    this.chapterIndex = clamped;
    this.chapterProgress = 0;
    this.awaitingStepContinue = false;
    if (autoPlay) {
      this.freeExplore = false;
      this.playing = true;
    }
    this.onChapterChange?.(clamped);
    this.emitState();
  }

  nextChapter() {
    this.jumpToChapter(this.chapterIndex + 1, !this.freeExplore);
  }

  prevChapter() {
    this.jumpToChapter(this.chapterIndex - 1, !this.freeExplore);
  }

  enterFreeExplore() {
    if (this.freeExplore) return;
    this.freeExplore = true;
    this.playing = false;

    // Seed spherical orbit seamlessly from current guided camera pose so there is ZERO jump!
    this.orbitTarget.copy(this.currentLookAt);
    const offset = this.camera.position.clone().sub(this.orbitTarget);
    const r = Math.max(4.5, offset.length());
    this.orbitRadius = this.targetOrbitRadius = r;
    this.orbitPhi = this.targetOrbitPhi = THREE.MathUtils.clamp(Math.acos(THREE.MathUtils.clamp(offset.y / r, -0.98, 0.98)), 0.25, 1.48);
    this.orbitTheta = this.targetOrbitTheta = Math.atan2(offset.x, offset.z);

    this.emitState();
  }

  resumeDirector() {
    this.freeExplore = false;
    this.awaitingStepContinue = false;
    this.playing = true;
    this.currentPos.copy(this.camera.position);
    this.currentLookAt.copy(this.orbitTarget);
    this.emitState();
  }

  toggleFreeExplore() {
    if (this.freeExplore) this.resumeDirector();
    else this.enterFreeExplore();
  }

  handlePointerDown(e) {
    if (!this.active || e.button !== 0) return;
    this._dragging = true;
    this._lastX = e.clientX;
    this._lastY = e.clientY;
    this.canvas.classList.add('dragging');
  }

  handlePointerMove(e) {
    if (!this.active || !this._dragging) return;
    const dx = e.clientX - this._lastX;
    const dy = e.clientY - this._lastY;
    this._lastX = e.clientX;
    this._lastY = e.clientY;

    if (Math.abs(dx) + Math.abs(dy) > 1.5 && !this.freeExplore) {
      // Immediately yield camera control on drag — NEVER fight the user!
      this.enterFreeExplore();
    }
    if (this.freeExplore) {
      const sens = e.pointerType === 'mouse' ? 0.0062 : 0.0085;
      this.targetOrbitTheta -= dx * sens;
      this.targetOrbitPhi = THREE.MathUtils.clamp(this.targetOrbitPhi - dy * sens * 0.85, 0.22, 1.46);
    }
  }

  handlePointerUp() {
    if (!this._dragging) return;
    this._dragging = false;
    this.canvas.classList.remove('dragging');
  }

  handleWheel(e) {
    if (!this.active) return;
    e.preventDefault();
    if (!this.freeExplore) {
      this.enterFreeExplore();
    }
    this.targetOrbitRadius = THREE.MathUtils.clamp(this.targetOrbitRadius + e.deltaY * 0.012, 5.0, 34.0);
  }

  update(delta) {
    if (!this.active) return { chapterIndex: 0, chapterProgress: 0, simTime: 0, ambientTime: 0, paused: true };

    const speedMult = this.pace === 'step' ? 1.0 : Number(this.pace) || 1.0;
    const isAdvancing = this.playing && !this.freeExplore && !this.awaitingStepContinue;

    // Ambient motion gently breathes even when paused so the world never feels dead/frozen
    this.ambientTime += delta * (isAdvancing ? speedMult : 0.22);

    if (isAdvancing) {
      this.simTime += delta * speedMult;
      const stepDelta = (delta * speedMult) / this.chapterDuration;
      this.chapterProgress += stepDelta;

      if (this.chapterProgress >= 1.0) {
        if (this.pace === 'step') {
          this.chapterProgress = 1.0;
          this.awaitingStepContinue = true;
          this.playing = false;
          this.emitState();
        } else {
          this.chapterProgress = 0;
          this.chapterIndex = (this.chapterIndex + 1) % this.chapterCount;
          this.onChapterChange?.(this.chapterIndex);
          this.emitState();
        }
      }
    }

    if (this.freeExplore) {
      const damp = 1 - Math.exp(-delta * 10);
      this.orbitTheta = THREE.MathUtils.lerp(this.orbitTheta, this.targetOrbitTheta, damp);
      this.orbitPhi = THREE.MathUtils.lerp(this.orbitPhi, this.targetOrbitPhi, damp);
      this.orbitRadius = THREE.MathUtils.lerp(this.orbitRadius, this.targetOrbitRadius, damp);

      const sinPhi = Math.sin(this.orbitPhi);
      const x = this.orbitTarget.x + this.orbitRadius * sinPhi * Math.sin(this.orbitTheta);
      const y = Math.max(0.8, this.orbitTarget.y + this.orbitRadius * Math.cos(this.orbitPhi));
      const z = this.orbitTarget.z + this.orbitRadius * sinPhi * Math.cos(this.orbitTheta);

      this.camera.position.set(x, y, z);
      this.camera.lookAt(this.orbitTarget);
      this.currentPos.copy(this.camera.position);
      this.currentLookAt.copy(this.orbitTarget);
    } else {
      const kf = this.keyframes[this.chapterIndex] || this.keyframes[0];
      const orbitAmp = CITADEL_CONFIG.reducedMotion ? 0 : (kf.orbitAmp ?? 0.24);
      const sweepAngle = (this.chapterProgress - 0.5) * orbitAmp * 2.0 + Math.sin(this.ambientTime * 0.28) * 0.06;

      // Subtle architectural dolly/arc around the chapter's focal point
      this._tmpRel.copy(kf.pos).sub(kf.lookAt).applyAxisAngle(this._upAxis, sweepAngle);
      this._desiredPos.copy(kf.lookAt).add(this._tmpRel);
      this._desiredPos.y += Math.sin(this.ambientTime * 0.5) * (CITADEL_CONFIG.reducedMotion ? 0 : 0.16);
      this._desiredLook.copy(kf.lookAt);

      const smooth = 1 - Math.exp(-delta * 4.4);
      this.currentPos.lerp(this._desiredPos, smooth);
      this.currentLookAt.lerp(this._desiredLook, smooth);

      this.camera.position.copy(this.currentPos);
      this.camera.lookAt(this.currentLookAt);
    }

    return {
      chapterIndex: this.chapterIndex,
      chapterProgress: this.chapterProgress,
      simTime: this.simTime,
      ambientTime: this.ambientTime,
      paused: !isAdvancing,
      freeExplore: this.freeExplore,
    };
  }
}
