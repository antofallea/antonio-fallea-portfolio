export class AudioManager {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.filter = null;
    this.rainNode = null;
    this.rainGain = null;
    this.timer = null;
    this.on = false;

    // Dark Mr. Robot / Watch Dogs tactical minor ambient progression (D minor dark pulse)
    this.chords = [
      [73.42, 110.0, 146.83, 174.61], // Dm
      [65.41, 98.0, 130.81, 155.56],  // Cm
      [58.27, 87.31, 116.54, 146.83], // Bbmaj7
      [55.0, 82.41, 110.0, 138.59],   // A7 dark
    ];
    this.pulseNotes = [146.83, 146.83, 174.61, 146.83, 130.81, 146.83, 164.81, 146.83];
    this.chordIndex = 0;

    this.button = document.querySelector('#audioToggle');
    if (this.button) {
      this.button.addEventListener('click', () => this.toggle());
    }
  }

  setup() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.filter = this.ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 680;
    this.filter.Q.value = 1.4;

    this.master = this.ctx.createGain();
    this.master.gain.value = 0.22;
    this.filter.connect(this.master).connect(this.ctx.destination);

    this.setupRainAmbience();
  }

  setupRainAmbience() {
    if (!this.ctx || this.rainNode) return;
    // Soft filtered pink-ish nocturnal rainfall loop
    const sr = this.ctx.sampleRate;
    const len = sr * 3;
    const buffer = this.ctx.createBuffer(1, len, sr);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.018) * 0.35;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1150;
    bp.Q.value = 0.65;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.085;

    src.connect(bp).connect(gain).connect(this.master);
    src.start();
    this.rainNode = src;
    this.rainGain = gain;
  }

  playPad(freqs, start, dur) {
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f, start);
      const peak = idx === 0 ? 0.065 : 0.024;
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(peak, start + 0.9);
      env.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(env).connect(this.filter);
      osc.start(start);
      osc.stop(start + dur + 0.08);
    });
  }

  playTone(freq, start, duration, type = 'triangle', volume = 0.035, dest = null) {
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
      this.playTone(n, start + i * 0.44, 0.22, 'sawtooth', 0.014);
    });
  }

  playDiscover() {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime + 0.01;
    [440, 587.33, 880].forEach((freq, i) => {
      this.playTone(freq, t + i * 0.055, 0.18, 'square', 0.022, this.master);
    });
  }

  playWarp() {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime + 0.01;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(640, t + 0.22);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(0.05, t + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
    osc.connect(env).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.28);
  }

  playGlitch() {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime + 0.005;
    [1320, 660, 1760, 520].forEach((freq, i) => {
      this.playTone(freq, t + i * 0.028, 0.045, 'sawtooth', 0.018, this.master);
    });
  }

  playKey() {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime + 0.002;
    this.playTone(1280 + Math.random() * 240, t, 0.022, 'square', 0.012, this.master);
  }

  playClick() {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime + 0.004;
    this.playTone(980, t, 0.035, 'square', 0.02, this.master);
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
    if (this.ctx) {
      try {
        await this.ctx.suspend();
      } catch {
        // ignore
      }
    }
    this.syncButton(false);
    return false;
  }

  async toggle() {
    return this.on ? this.stopMusic() : this.startMusic();
  }

  syncButton(on) {
    if (!this.button) return;
    this.button.classList.toggle('active', on);
    this.button.setAttribute('aria-pressed', String(on));
    const stateEl = this.button.querySelector('.audio-state');
    if (stateEl) stateEl.textContent = on ? 'ON' : 'OFF';
  }
}
