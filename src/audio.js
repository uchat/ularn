// Procedural Web Audio API sound effects (zero external assets required)

const MASTER_VOLUME = 2.5; // Master gain multiplier (applied after each tone's envelope)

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

  noise(dur, filterFreq, slideFreq = null, vol = 0.08, delay = 0, q = 1.5) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(filterFreq, t0);
    if (slideFreq !== null) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, slideFreq), t0 + dur);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  play(name) {
    if (this.muted) return;
    switch (name) {
      case 'step':
        this.tone(110 + Math.random() * 25, 0.045, 'triangle', 0.15, 65);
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
      case 'fizzle':
        this.noise(0.18, 1300, 420, 0.075, 0, 1.6);
        this.tone(290, 0.16, 'triangle', 0.055, 130, 0.01);
        break;
      case 'teleport':
        this.tone(900, 0.22, 'sawtooth', 0.06, 200);
        break;
      case 'summon':
        this.noise(0.18, 400, 1400, 0.065, 0, 1.8);
        this.tone(220, 0.22, 'triangle', 0.06, 311, 0.01);
        this.tone(155, 0.24, 'sawtooth', 0.045, 220, 0.04);
        this.tone(110, 0.16, 'sine', 0.095, 55, 0.08);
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
      case 'fall':
        this.tone(520, 0.16, 'sine', 0.06, 120, 0);
        this.tone(110, 0.14, 'triangle', 0.11, 42, 0.13);
        this.tone(75, 0.12, 'sawtooth', 0.07, 36, 0.14);
        break;
      case 'explosion':
        this.tone(120, 0.28, 'sawtooth', 0.11, 35);
        break;
      case 'fire':
        this.noise(0.38, 900, 320, 0.12, 0, 1.4);
        this.tone(140, 0.30, 'sawtooth', 0.055, 55, 0.02);
        break;
      case 'frost':
        this.noise(0.36, 2600, 1400, 0.09, 0, 2.2);
        this.tone(1280, 0.14, 'sine', 0.04, 1760, 0.03);
        this.tone(1620, 0.16, 'triangle', 0.035, 980, 0.08);
        break;
      case 'water':
        this.noise(0.34, 1400, 500, 0.11, 0, 1.3);
        this.tone(280, 0.12, 'sine', 0.055, 460, 0.01);
        this.tone(420, 0.16, 'triangle', 0.05, 190, 0.10);
        break;
      case 'psionic':
        this.tone(680, 0.34, 'sine', 0.065, 390, 0);
        this.tone(715, 0.34, 'triangle', 0.055, 425, 0.015);
        this.tone(1120, 0.22, 'sine', 0.035, 640, 0.05);
        break;
      case 'confuse':
        this.tone(540, 0.26, 'sine', 0.055, 760, 0);
        this.tone(575, 0.26, 'triangle', 0.045, 420, 0.02);
        break;
      case 'disenchant':
        this.tone(880, 0.16, 'triangle', 0.05, 420, 0);
        this.tone(660, 0.20, 'sine', 0.055, 240, 0.06);
        this.tone(420, 0.20, 'triangle', 0.04, 150, 0.14);
        break;
      case 'rust':
        this.noise(0.22, 1800, 700, 0.08, 0, 2.0);
        this.tone(310, 0.14, 'sawtooth', 0.045, 145, 0.02);
        break;
      case 'dart':
        this.tone(920, 0.08, 'sawtooth', 0.07, 240);
        this.tone(170, 0.11, 'triangle', 0.08, 70, 0.05);
        break;
      case 'alarm':
        this.tone(880, 0.11, 'sawtooth', 0.065, 1480, 0);
        this.tone(880, 0.11, 'sawtooth', 0.065, 1480, 0.12);
        this.tone(940, 0.16, 'square', 0.055, 1680, 0.24);
        break;
      case 'shock':
        this.tone(120, 0.24, 'sawtooth', 0.065, 95, 0);
        this.tone(1650, 0.045, 'sawtooth', 0.065, 420, 0);
        this.tone(2100, 0.04, 'square', 0.055, 680, 0.045);
        this.tone(1450, 0.05, 'sawtooth', 0.065, 340, 0.095);
        this.tone(1900, 0.045, 'square', 0.05, 520, 0.155);
        this.tone(1100, 0.07, 'sawtooth', 0.05, 240, 0.21);
        break;
      case 'lightning':
        this.noise(0.09, 3200, 900, 0.11, 0, 1.2);
        this.tone(2200, 0.06, 'sawtooth', 0.065, 320, 0);
        this.tone(1800, 0.04, 'square', 0.05, 520, 0.045);
        this.tone(1400, 0.045, 'sawtooth', 0.05, 360, 0.095);
        this.noise(0.34, 340, 90, 0.09, 0.03, 0.9);
        this.tone(110, 0.28, 'triangle', 0.075, 42, 0.04);
        break;
      case 'cloudkill':
        this.noise(0.52, 2200, 520, 0.10, 0, 1.1);
        this.noise(0.48, 720, 260, 0.065, 0.04, 0.9);
        this.tone(185, 0.36, 'triangle', 0.045, 125, 0.02);
        this.tone(520, 0.05, 'sine', 0.035, 780, 0.16);
        this.tone(640, 0.045, 'sine', 0.03, 920, 0.29);
        this.tone(460, 0.05, 'sine', 0.028, 700, 0.41);
        break;
      case 'invis':
        this.noise(0.36, 2600, 1100, 0.055, 0, 1.8);
        this.tone(1180, 0.22, 'sine', 0.045, 740, 0);
        this.tone(1480, 0.28, 'triangle', 0.035, 880, 0.04);
        this.tone(880, 0.26, 'sine', 0.035, 520, 0.10);
        break;
      case 'sonic':
        this.noise(0.16, 3600, 1600, 0.06, 0, 3.0);
        this.tone(1320, 0.14, 'sawtooth', 0.05, 620, 0);
        this.tone(1980, 0.22, 'sine', 0.055, 980, 0.015);
        this.tone(990, 0.20, 'triangle', 0.045, 440, 0.05);
        break;
      case 'web':
        this.noise(0.11, 2800, 950, 0.09, 0, 2.2);
        this.tone(720, 0.08, 'triangle', 0.055, 290, 0.01);
        this.noise(0.16, 1500, 620, 0.06, 0.07, 1.5);
        this.tone(420, 0.09, 'sine', 0.04, 180, 0.08);
        break;
      case 'sleep':
        this.tone(784, 0.20, 'sine', 0.05, 740, 0);
        this.tone(659, 0.24, 'triangle', 0.045, 622, 0.11);
        this.tone(523, 0.34, 'sine', 0.05, 440, 0.22);
        break;
      case 'deathRay':
        this.noise(0.14, 1800, 280, 0.11, 0, 1.4);
        this.tone(440, 0.18, 'sawtooth', 0.065, 110, 0);
        this.tone(165, 0.36, 'sawtooth', 0.08, 52, 0.03);
        this.tone(98, 0.44, 'triangle', 0.095, 38, 0.05);
        break;
      case 'dehydrate':
        this.noise(0.32, 1100, 3400, 0.085, 0, 2.0);
        this.tone(420, 0.24, 'triangle', 0.05, 190, 0.02);
        this.noise(0.18, 2800, 1400, 0.055, 0.16, 2.6);
        break;
      case 'phantasm':
        this.tone(520, 0.24, 'sine', 0.05, 780, 0);
        this.tone(555, 0.26, 'triangle', 0.045, 360, 0.02);
        this.tone(1040, 0.18, 'sine', 0.035, 1320, 0.08);
        this.tone(880, 0.22, 'triangle', 0.035, 580, 0.14);
        break;
      case 'demonSlash':
        this.tone(150, 0.24, 'sawtooth', 0.085, 58, 0);
        this.noise(0.14, 2600, 650, 0.11, 0.01, 1.8);
        this.noise(0.16, 1500, 420, 0.085, 0.07, 1.4);
        this.tone(240, 0.14, 'triangle', 0.055, 88, 0.05);
        break;
      case 'vaporize':
        this.tone(110, 0.28, 'triangle', 0.1, 42, 0);
        this.noise(0.18, 900, 260, 0.12, 0, 1.2);
        this.noise(0.28, 1600, 480, 0.08, 0.06, 1.5);
        this.tone(185, 0.12, 'sawtooth', 0.045, 72, 0.04);
        break;
      case 'makeWall':
        this.noise(0.18, 420, 1250, 0.1, 0, 1.4);
        this.tone(72, 0.22, 'triangle', 0.11, 125, 0);
        this.tone(95, 0.16, 'sine', 0.11, 46, 0.14);
        this.noise(0.14, 1400, 620, 0.055, 0.13, 1.8);
        break;
      case 'scare':
        this.tone(110, 0.36, 'sawtooth', 0.065, 62, 0);
        this.tone(156, 0.32, 'sawtooth', 0.05, 88, 0.02);
        this.noise(0.28, 1800, 620, 0.075, 0.01, 2.8);
        this.tone(620, 0.24, 'sine', 0.04, 240, 0.04);
        break;
      case 'hold':
        this.tone(1320, 0.14, 'triangle', 0.055, 880, 0);
        this.noise(0.16, 4200, 1800, 0.06, 0.01, 3.2);
        this.tone(990, 0.24, 'sine', 0.05, 660, 0.04);
        this.tone(330, 0.22, 'triangle', 0.05, 220, 0.09);
        break;
      case 'timeStop':
        this.tone(1120, 0.04, 'triangle', 0.05, 980, 0);
        this.tone(880, 0.05, 'triangle', 0.045, 720, 0.1);
        this.tone(360, 0.42, 'sine', 0.08, 72, 0.04);
        this.tone(540, 0.38, 'triangle', 0.045, 216, 0.08);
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
