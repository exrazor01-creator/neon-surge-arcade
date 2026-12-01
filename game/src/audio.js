// Sound effects, synthesized live with WebAudio — no audio files, no
// network. Every sound is a tiny oscillator/noise recipe, created lazily
// on the first user gesture so browsers allow it.
export class SoundFX {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  ensure() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.context = new AC();
      this.master = this.context.createGain();
      this.master.gain.value = 0.32;
      this.master.connect(this.context.destination);
      return true;
    } catch {
      return false;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.32;
    return this.muted;
  }

  // A short oscillator blip that slides from one frequency to another.
  blip(fromHz, toHz, seconds, type = 'sine', volume = 0.5) {
    if (!this.ensure() || this.muted) return;
    const t = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(fromHz, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, toHz), t + seconds);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + seconds + 0.02);
  }

  // Filtered white-noise burst, for explosions and hits.
  noise(seconds, volume = 0.5, cutoffHz = 1200) {
    if (!this.ensure() || this.muted) return;
    const t = this.context.currentTime;
    const length = Math.max(1, Math.floor(this.context.sampleRate * seconds));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoffHz;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(t);
  }

  pickup(combo) {
    const base = 520 + Math.min(combo, 8) * 45;
    this.blip(base, base * 1.6, 0.12, 'sine', 0.5);
    this.blip(base * 2, base * 2.4, 0.09, 'triangle', 0.22);
  }

  shoot() {
    this.blip(880, 240, 0.09, 'square', 0.16);
  }

  explode() {
    this.noise(0.35, 0.55, 900);
    this.blip(180, 42, 0.3, 'sawtooth', 0.3);
  }

  hit() {
    this.noise(0.22, 0.6, 1600);
    this.blip(320, 70, 0.25, 'sawtooth', 0.4);
  }

  waveClear() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((hz, i) => {
      window.setTimeout(() => this.blip(hz, hz, 0.16, 'triangle', 0.4), i * 90);
    });
  }

  gameOver() {
    const notes = [392, 330, 262, 196];
    notes.forEach((hz, i) => {
      window.setTimeout(() => this.blip(hz, hz * 0.94, 0.3, 'triangle', 0.4), i * 160);
    });
  }

  // A quiet two-bar bass pulse loop while playing. Started once per game.
  startMusic() {
    if (!this.ensure() || this.musicTimer) return;
    const bass = [55, 55, 82.4, 65.4, 55, 55, 98, 82.4];
    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const hz = bass[this.musicStep % bass.length];
      this.musicStep += 1;
      this.blip(hz, hz, 0.22, 'sine', 0.16);
    }, 240);
  }

  stopMusic() {
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
