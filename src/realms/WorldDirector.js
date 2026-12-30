import * as THREE from 'three';
import { CITADEL_CONFIG } from '../config/citadelConfig.js';

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const UP = new THREE.Vector3(0, 1, 0);

// Start with a wide establishing shot, track the action, hold a detail, pull back.
// Each move settles early enough to read the chapter before its final frame.
const SHOTS = [
  { turn: -0.75, dolly: 0.085, lift: 0.02 },
  { turn: 0.85, dolly: 0.025, lift: -0.025 },
  { turn: -0.18, dolly: 0.045, lift: 0 },
  { turn: 0.32, dolly: -0.085, lift: -0.035 },
];

export class WorldDirector {
  constructor(camera, canvas, { onStateChange = null, onChapterChange = null } = {}) {
    this.camera = camera;
    this.canvas = canvas;
    this.onStateChange = onStateChange;
    this.onChapterChange = onChapterChange;

    this.keyframes = [];
    this.chapterCount = 4;
    this.chapterIndex = 0;
    this.chapterProgress = 0;
    this.chapterDuration = CITADEL_CONFIG.realmChapterDuration || 9;
    this.playing = true;
    this.pace = CITADEL_CONFIG.defaultRealmPace ?? 1;
    this.awaitingStepContinue = false;
    this.freeExplore = false;
    this.ambientTime = 0;
    this.simTime = 0;

    this.currentPos = new THREE.Vector3();
    this.currentLookAt = new THREE.Vector3();
    this._relative = new THREE.Vector3();
    this._startLook = new THREE.Vector3();
    this._startOrbit = new THREE.Spherical();
    this._shotOrbit = new THREE.Spherical();
    this._blend = 1;
    this._viewport = null;
    this.orbit = new THREE.Spherical();
    this.active = false;
    this._pointerId = null;

    this._onPointerDown = this.handlePointerDown.bind(this);
    this._onPointerMove = this.handlePointerMove.bind(this);
    this._onPointerUp = this.handlePointerUp.bind(this);
    this._onWheel = this.handleWheel.bind(this);
  }

  attach(keyframes, initialPace = null) {
    if (this.active) this.detach();
    this.keyframes = keyframes?.length ? keyframes : this.defaultKeyframes();
    this.chapterCount = this.keyframes.length;
    this.pace = initialPace ?? CITADEL_CONFIG.defaultRealmPace ?? 1;
    this.active = true;
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    this.canvas.addEventListener('lostpointercapture', this._onPointerUp);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
    window.addEventListener('blur', this._onPointerUp);
    this.canvas.addEventListener('wheel', this._onWheel, { passive: false });
    this.jumpToChapter(0, true, { direct: true });
  }

  detach() {
    this.active = false;
    this.handlePointerUp();
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    this.canvas.removeEventListener('lostpointercapture', this._onPointerUp);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
    window.removeEventListener('blur', this._onPointerUp);
    this.canvas.removeEventListener('wheel', this._onWheel);
  }

  defaultKeyframes() {
    return [[0, 6.5, 17], [12, 5.5, 11], [-11, 7.5, 12], [0, 11.5, 19]].map(
      coords => ({ pos: new THREE.Vector3(...coords), lookAt: new THREE.Vector3(0, 2.5, 0) })
    );
  }

  setViewport(viewport) {
    this._viewport = viewport;
    // A resize or INFO toggle is explicit, so it can reframe even a paused shot.
    if (this.active && !this.freeExplore) this.guidedPose(0);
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
    if (this.awaitingStepContinue) return this.continueStep();
    if (this.freeExplore) return this.resumeDirector();
    this.playing = !this.playing;
    this.emitState();
  }

  setPace(pace) {
    this.pace = pace;
    if (pace !== 'step' && this.awaitingStepContinue) {
      this.awaitingStepContinue = false;
      this.playing = !this.freeExplore;
    }
    this.emitState();
  }

  continueStep() {
    if (this.awaitingStepContinue) this.jumpToChapter(this.chapterIndex + 1);
  }

  jumpToChapter(index, autoPlay = true, { direct = false } = {}) {
    this.handlePointerUp();
    this.chapterIndex = ((index % this.chapterCount) + this.chapterCount) % this.chapterCount;
    this.chapterProgress = 0;
    this.awaitingStepContinue = false;
    if (autoPlay) this.freeExplore = false;
    this.playing = autoPlay;
    this.syncTime();
    if (!this.freeExplore && this.active) {
      if (direct || !autoPlay) this._blend = 1;
      else this.beginBlend();
      this.guidedPose(0);
    }
    this.onChapterChange?.(this.chapterIndex);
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
    this.orbit.setFromVector3(this._relative.subVectors(this.currentPos, this.currentLookAt));
    this.emitState();
  }

  resumeDirector() {
    this.handlePointerUp();
    if (this.awaitingStepContinue) return this.continueStep();
    if (this.freeExplore) this.beginBlend();
    this.freeExplore = false;
    this.playing = true;
    this.emitState();
  }

  toggleFreeExplore() {
    if (this.freeExplore) this.resumeDirector();
    else this.enterFreeExplore();
  }

  handlePointerDown(e) {
    if (!this.active || e.button !== 0 || this._pointerId !== null) return;
    this._pointerId = e.pointerId;
    this._lastX = e.clientX;
    this._lastY = e.clientY;
    this.canvas.setPointerCapture?.(e.pointerId);
    this.canvas.classList.add('dragging');
  }

  handlePointerMove(e) {
    if (!this.active || this._pointerId !== e.pointerId) return;
    const dx = e.clientX - this._lastX;
    const dy = e.clientY - this._lastY;
    if (!this.freeExplore && Math.abs(dx) + Math.abs(dy) < 2) return;
    this._lastX = e.clientX;
    this._lastY = e.clientY;
    this.enterFreeExplore();
    const sens = e.pointerType === 'mouse' ? 0.0062 : 0.0085;
    this.orbit.theta -= dx * sens;
    // Some guided views look upward. Do not clamp a low-angle shot on first drag.
    const maxPhi = Math.acos(clamp((0.6 - this.currentLookAt.y) / this.orbit.radius, -1, 1));
    this.orbit.phi = clamp(this.orbit.phi - dy * sens * 0.85, 0.1, maxPhi);
    this.applyOrbit();
  }

  handlePointerUp(e) {
    const id = this._pointerId;
    if (id === null || (e?.pointerId != null && id !== e.pointerId)) return;
    this._pointerId = null;
    if (this.canvas.hasPointerCapture?.(id)) this.canvas.releasePointerCapture(id);
    this.canvas.classList.remove('dragging');
  }

  handleWheel(e) {
    if (!this.active || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    this.enterFreeExplore();
    const factor = e.deltaMode === 1 ? 0.025 : 0.0009;
    this.orbit.radius = clamp(this.orbit.radius * Math.exp(e.deltaY * factor), 4, this.camera.far * 0.8);
    this.applyOrbit();
  }

  applyOrbit() {
    this.currentPos.setFromSpherical(this.orbit).add(this.currentLookAt);
    this.currentPos.y = Math.max(0.6, this.currentPos.y);
    this.renderPose();
  }

  renderPose() {
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLookAt);
  }

  beginBlend() {
    this._blend = 0;
    this._startLook.copy(this.currentLookAt);
    this._startOrbit.setFromVector3(this._relative.subVectors(this.currentPos, this.currentLookAt));
  }

  guidedPose(delta) {
    const kf = this.keyframes[this.chapterIndex];
    const shot = SHOTS[this.chapterIndex % SHOTS.length];
    const reduced = CITADEL_CONFIG.reducedMotion;
    const rest = reduced ? 0 : 1 - smoothstep(this.chapterProgress, 0.13, 0.82);
    const amp = kf.orbitAmp ?? 0.24;
    const rel = this._relative.subVectors(kf.pos, kf.lookAt);
    const authoredDistance = rel.length();
    rel.applyAxisAngle(UP, rest * amp * shot.turn);
    if (amp) rel.y += rest * authoredDistance * shot.lift;
    const orbit = this._shotOrbit.setFromVector3(rel);
    orbit.radius = authoredDistance * (1 + (amp ? rest * shot.dolly : 0));

    // The full frustum is shifted by RealmManager. Fit an authored rectangle in
    // the unobscured pixels without scaling objects or narrowing the lens.
    const vp = this._viewport;
    if (vp?.width > 0 && vp.height > 0) {
      const focalLength = vp.fullHeight / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5)));
      const w = kf.fitWidth ?? authoredDistance * 0.79;
      const h = kf.fitHeight ?? authoredDistance * 0.62;
      const fitDistance = focalLength * Math.max(w / vp.width, h / vp.height);
      // During rotation the layout may report an intermediate 1 px strip.
      // A transient, unbounded fit distance would push every object beyond far.
      orbit.radius = Math.min(this.camera.far * 0.8, Math.max(orbit.radius, fitDistance));
    }

    // Interpolate around the target along the shorter arc. A linear position
    // blend would pass through the subject after a 180° manual orbit.
    this._blend = reduced ? 1 : Math.min(1, this._blend + delta / 0.9);
    if (this._blend < 1) {
      const t = smoothstep(this._blend, 0, 1);
      const from = this._startOrbit;
      const turn = orbit.theta - from.theta;
      orbit.theta = from.theta + Math.atan2(Math.sin(turn), Math.cos(turn)) * t;
      orbit.phi = lerp(from.phi, orbit.phi, t);
      orbit.radius = lerp(from.radius, orbit.radius, t);
      this.currentLookAt.lerpVectors(this._startLook, kf.lookAt, t);
    } else {
      this.currentLookAt.copy(kf.lookAt);
    }
    this.currentPos.setFromSpherical(orbit).add(this.currentLookAt);
    this.renderPose();
  }

  syncTime() {
    const pose = CITADEL_CONFIG.reducedMotion ? 0.9 : this.chapterProgress;
    this.simTime = this.ambientTime = (this.chapterIndex + pose) * this.chapterDuration;
    return pose;
  }

  update(delta) {
    if (!this.active) return { chapterIndex: 0, chapterProgress: 0, simTime: 0, ambientTime: 0, paused: true };
    if (this.playing && !this.freeExplore) {
      const speed = this.pace === 'step' ? 1 : Number(this.pace) || 1;
      this.chapterProgress += delta * speed / this.chapterDuration;
      if (this.chapterProgress >= 1 - 1e-10) {
        if (this.pace === 'step') {
          this.chapterProgress = 1;
          this.awaitingStepContinue = true;
          this.playing = false;
          this.emitState();
        } else {
          const remainder = Math.max(0, this.chapterProgress - 1);
          this.jumpToChapter(this.chapterIndex + 1);
          this.chapterProgress = remainder;
        }
      }
      this.guidedPose(delta);
    }

    return {
      chapterIndex: this.chapterIndex,
      chapterProgress: this.syncTime(),
      simTime: this.simTime,
      ambientTime: this.ambientTime,
      paused: !this.playing || this.freeExplore,
      freeExplore: this.freeExplore,
      reducedMotion: CITADEL_CONFIG.reducedMotion,
    };
  }
}
