export class AudioManager {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.filter = null;
    this.timer = null;
    this.on = false;

    // Lush minor-9th ambient cyber-architectural harmonic scale (A minor 9)
    this.chords = [
      [110.0, 164.81, 220.0, 261.63, 329.63], // Am9
      [87.31, 130.81, 174.61, 220.0, 261.63], // Fmaj7
      [130.81, 196.0, 246.94, 293.66, 392.0], // Cmaj9
      [98.0, 146.83, 196.0, 246.94, 293.66],  // G6
    ];
    this.arpNotes = [220, 261.63, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66];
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
    this.filter.frequency.value = 1400;
    this.filter.Q.value = 0.7;

    this.master = this.ctx.createGain();
    this.master.gain.value = 0.22;
    this.filter.connect(this.master).connect(this.ctx.destination);
  }

  playPad(freqs, start, dur) {
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, start);
      const peak = idx === 0 ? 0.08 : 0.028;
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(peak, start + 0.85);
      env.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(env).connect(this.filter);
      osc.start(start);
      osc.stop(start + dur + 0.08);
    });
  }

  playTone(freq, start, duration, type = 'sine', volume = 0.04, dest = null) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(volume, start + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(env).connect(dest || this.filter);
    osc.start(start);
    osc.stop(start + duration + 0.04);
  }

  scheduleBar() {
    if (!this.on || !this.ctx) return;
    const start = this.ctx.currentTime + 0.06;
    const chord = this.chords[this.chordIndex % this.chords.length];
    this.chordIndex += 1;

    this.playPad(chord, start, 3.6);
    this.arpNotes.forEach((n, i) => {
      this.playTone(n * 2, start + i * 0.42, 0.36, 'sine', 0.018);
    });
  }

  // Tactile UI SFX (silent if audio is muted)
  playDiscover() {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime + 0.01;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      this.playTone(freq, t + i * 0.065, 0.35, 'triangle', 0.05, this.master);
    });
  }

  playWarp() {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime + 0.01;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(880, t + 0.28);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(0.065, t + 0.06);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    osc.connect(env).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.36);
  }

  playClick() {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime + 0.005;
    this.playTone(740, t, 0.06, 'sine', 0.035, this.master);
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
    this.timer = setInterval(() => this.scheduleBar(), 3400);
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
