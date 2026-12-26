export class AudioManager {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.filter = null;
    this.rainNode = null;
    this.rainGain = null;
    this.subOsc = null;
    this.subGain = null;
    this.timer = null;
    this.on = false;
    this._lastHoverAt = 0;

    // Dark Blade Runner / Mr. Robot tactical minor ambient progression
    this.chords = [
      [73.42, 110.0, 146.83, 174.61], // Dm
      [65.41, 98.0, 130.81, 155.56],  // Cm
      [58.27, 87.31, 116.54, 146.83], // Bbmaj7
      [55.0, 82.41, 110.0, 138.59],   // A7 dark
    ];
    this.pulseNotes = [146.83, 146.83, 174.61, 146.83, 130.81, 146.83, 164.81, 146.83];
    this.chordIndex = 0;

    this.buttons = [];
    const mainBtn = document.querySelector('#audioToggle');
    if (mainBtn) this.registerButton(mainBtn);
  }

  registerButton(btn) {
    if (!btn || this.buttons.includes(btn)) return;
    this.buttons.push(btn);
    btn.addEventListener('click', () => this.toggle());
    this.syncButton(this.on);
  }

  setup() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();

    this.filter = this.ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 640;
    this.filter.Q.value = 1.3;

    this.master = this.ctx.createGain();
    this.master.gain.value = 0.0001;
    this.filter.connect(this.master).connect(this.ctx.destination);

    this.setupStereoRainAmbience();
    this.setupSubDrone();
  }

  setupStereoRainAmbience() {
    if (!this.ctx || this.rainNode) return;
    // Stereophonic decorrelated pink-noise rain on wet asphalt
    const sr = this.ctx.sampleRate;
    const len = sr * 3;
    const buffer = this.ctx.createBuffer(2, len, sr);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        // Subtle random droplet sparkle
        const drop = Math.random() > 0.9992 ? (Math.random() - 0.5) * 0.45 : 0;
        data[i] = (b0 + b1 + b2 + white * 0.016 + drop) * 0.34;
      }
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1280;
    bp.Q.value = 0.58;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.11;

    src.connect(bp).connect(gain).connect(this.master);
    src.start();
    this.rainNode = src;
    this.rainGain = gain;
  }

  setupSubDrone() {
    if (!this.ctx || this.subOsc) return;
    // Discreet cyber-noir D1 sub-drone (36.7Hz) adding deep nocturnal cinema weight
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 36.71;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.055;

    osc.connect(gain).connect(this.master);
    osc.start();
    this.subOsc = osc;
    this.subGain = gain;
  }

  playPad(freqs, start, dur) {
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f, start);
      const peak = idx === 0 ? 0.055 : 0.022;
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(peak, start + 0.95);
      env.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(env).connect(this.filter);
      osc.start(start);
      osc.stop(start + dur + 0.08);
    });
  }

  playTone(freq, start, duration, type = 'triangle', volume = 0.032, dest = null) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(volume, start + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(env).connect(dest || this.filter);
    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  scheduleBar() {
    if (!this.on || !this.ctx) return;
    const start = this.ctx.currentTime + 0.05;
    const chord = this.chords[this.chordIndex % this.chords.length];
    this.chordIndex += 1;

    this.playPad(chord, start, 3.8);
    this.pulseNotes.forEach((n, i) => {
      this.playTone(n, start + i * 0.44, 0.22, 'sawtooth', 0.012);
    });
  }

  playDiscover() {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime + 0.01;
    [440, 587.33, 880, 1174.66].forEach((freq, i) => {
      this.playTone(freq, t + i * 0.052, 0.22, 'triangle', 0.026, this.master);
    });
  }

  // Cinematic filtered noise whoosh + frequency glide synced to the 1s parabolic warp flight!
  playWarp() {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime + 0.01;

    // 1. Sub-turbine pitch sweep
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(520, t + 0.45);
    osc.frequency.exponentialRampToValueAtTime(150, t + 0.92);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.055, t + 0.22);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
    osc.connect(env).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.98);

    // 2. Aerodynamic filtered wind whoosh
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * 0.95);
    const buf = this.ctx.createBuffer(1, len, sr);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2.4;
    bp.frequency.setValueAtTime(240, t);
    bp.frequency.exponentialRampToValueAtTime(2200, t + 0.45);
    bp.frequency.exponentialRampToValueAtTime(320, t + 0.92);

    const wEnv = this.ctx.createGain();
    wEnv.gain.setValueAtTime(0.0001, t);
    wEnv.gain.linearRampToValueAtTime(0.085, t + 0.35);
    wEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.94);

    src.connect(bp).connect(wEnv).connect(this.master);
    src.start(t);
    src.stop(t + 0.95);
  }

  // Expanding 3D sonar pulse when toggling Netrunner Vision [V]
  playVisionSonar(entering = true) {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime + 0.005;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    if (entering) {
      osc.frequency.setValueAtTime(320, t);
      osc.frequency.exponentialRampToValueAtTime(1480, t + 0.38);
      osc.frequency.exponentialRampToValueAtTime(880, t + 0.72);
    } else {
      osc.frequency.setValueAtTime(980, t);
      osc.frequency.exponentialRampToValueAtTime(220, t + 0.45);
    }
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.05, t + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
    osc.connect(env).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.78);
  }

  // Deep radar ping for `nmap citadel`
  playSonarPing() {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime + 0.005;
    this.playTone(1318.5, t, 0.55, 'sine', 0.045, this.master);
    this.playTone(659.25, t + 0.04, 0.65, 'triangle', 0.028, this.master);
  }

  // Crystalline ascending theorem-verified harmonic chime for `lean verify`
  playVerifyStep(index = 0) {
    if (!this.on || !this.ctx) return;
    const scale = [587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5, 1567.98];
    const freq = scale[index % scale.length];
    const t = this.ctx.currentTime + 0.004;
    this.playTone(freq, t, 0.14, 'sine', 0.022, this.master);
  }

  playGlitch() {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime + 0.005;
    [1320, 660, 1760, 520].forEach((freq, i) => {
      this.playTone(freq, t + i * 0.028, 0.045, 'sawtooth', 0.016, this.master);
    });
  }

  playKey() {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime + 0.002;
    this.playTone(1240 + Math.random() * 240, t, 0.02, 'square', 0.01, this.master);
  }

  playHover() {
    if (!this.on || !this.ctx) return;
    const now = performance.now();
    if (now - this._lastHoverAt < 55) return;
    this._lastHoverAt = now;
    const t = this.ctx.currentTime + 0.002;
    this.playTone(1480, t, 0.018, 'sine', 0.008, this.master);
  }

  playClick() {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime + 0.004;
    this.playTone(960, t, 0.032, 'triangle', 0.018, this.master);
  }

  async startMusic() {
    this.setup();
    if (!this.ctx) return false;
    try {
      await this.ctx.resume();
    } catch {
      return false;
    }
    if (this.ctx.state !== 'running') return false;
    if (this.on) return true;

    this.on = true;
    // Smooth fade-in to avoid clicks
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(Math.max(this.master.gain.value, 0.0001), now);
    this.master.gain.linearRampToValueAtTime(0.24, now + 0.48);

    this.scheduleBar();
    this.timer = setInterval(() => this.scheduleBar(), 3600);
    this.syncButton(true);
    return true;
  }

  async stopMusic() {
    this.on = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.ctx && this.master) {
      // Smooth fade-out before suspending audio context
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(this.master.gain.value, now);
      this.master.gain.linearRampToValueAtTime(0.0001, now + 0.28);
      setTimeout(() => {
        if (!this.on && this.ctx && this.ctx.state === 'running') {
          this.ctx.suspend().catch(() => {});
        }
      }, 310);
    }
    this.syncButton(false);
    return false;
  }

  async toggle() {
    return this.on ? this.stopMusic() : this.startMusic();
  }

  syncButton(on) {
    for (const btn of this.buttons) {
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', String(on));
      const stateEl = btn.querySelector('.audio-state');
      if (stateEl) stateEl.textContent = on ? 'ON' : 'OFF';
    }
  }
}
