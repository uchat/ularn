// Procedural Web Audio API sound effects (zero external assets required)

const MASTER_VOLUME = 1.5; // Master gain multiplier (applied after each tone's envelope)

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.muted = false;
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = MASTER_VOLUME;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type = 'sine', vol = 0.08, slideTo = null, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  play(name) {
    if (this.muted) return;
    switch (name) {
      case 'step':
        this.tone(110 + Math.random() * 25, 0.045, 'triangle', 0.08, 65);
        break;
      case 'hit':
        this.tone(240, 0.09, 'sawtooth', 0.08, 90);
        break;
      case 'miss':
        this.tone(320, 0.07, 'sine', 0.04, 180);
        break;
      case 'kill':
        this.tone(260, 0.08, 'square', 0.07, 420);
        this.tone(520, 0.14, 'triangle', 0.07, 680, 0.06);
        break;
      case 'hurt':
        this.tone(150, 0.14, 'sawtooth', 0.1, 60);
        break;
      case 'gold':
        this.tone(980, 0.08, 'sine', 0.06, 1320);
        this.tone(1320, 0.12, 'sine', 0.06, 1560, 0.06);
        break;
      case 'pickup':
        this.tone(540, 0.08, 'triangle', 0.06, 760);
        break;
      case 'potion':
        this.tone(420, 0.07, 'sine', 0.06, 620);
        this.tone(620, 0.1, 'sine', 0.06, 860, 0.07);
        break;
      case 'spell':
      case 'magic':
        this.tone(440, 0.16, 'sine', 0.07, 880);
        this.tone(660, 0.22, 'triangle', 0.05, 1180, 0.05);
        break;
      case 'teleport':
        this.tone(900, 0.22, 'sawtooth', 0.06, 200);
        break;
      case 'door':
        this.tone(160, 0.11, 'square', 0.05, 110);
        break;
      case 'bump':
        this.tone(95, 0.06, 'triangle', 0.06, 55);
        break;
      case 'equip':
        this.tone(360, 0.07, 'triangle', 0.05, 480);
        break;
      case 'stairs':
        this.tone(320, 0.08, 'triangle', 0.06, 260);
        this.tone(240, 0.12, 'triangle', 0.06, 180, 0.08);
        break;
      case 'explosion':
        this.tone(120, 0.28, 'sawtooth', 0.11, 35);
        break;
      case 'dart':
        this.tone(920, 0.08, 'sawtooth', 0.07, 240);
        this.tone(170, 0.11, 'triangle', 0.08, 70, 0.05);
        break;
      case 'levelup':
        [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.07, null, i * 0.09));
        break;
      case 'victory':
        [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.26, 'triangle', 0.08, null, i * 0.11));
        break;
      case 'death':
        [300, 250, 200, 130].forEach((f, i) => this.tone(f, 0.24, 'sawtooth', 0.07, f * 0.85, i * 0.14));
        break;
    }
  }
}

export const sound = new SoundEngine();
