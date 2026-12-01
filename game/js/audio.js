// Bloomstead — synthesized sound engine.
// Every sound is generated with the Web Audio API; no audio files exist.
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.padNodes = null;
    this.muted = false;
    this.padOn = false;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      return true;
    } catch (e) {
      return false;
    }
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  }

  blip(freq, dur, type, vol, slideTo) {
    if (!this.ensure() || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol || 0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  plant() { this.blip(320, 0.14, "triangle", 0.2, 520); }
  water() {
    this.blip(900, 0.22, "sine", 0.12, 420);
    setTimeout(() => this.blip(700, 0.18, "sine", 0.1, 380), 70);
  }
  harvest() {
    this.blip(660, 0.12, "triangle", 0.2, 990);
    setTimeout(() => this.blip(880, 0.16, "triangle", 0.18, 1320), 90);
  }
  sell() {
    this.blip(1180, 0.1, "square", 0.08, 1180);
    setTimeout(() => this.blip(1560, 0.16, "square", 0.07, 1560), 80);
  }
  error() { this.blip(180, 0.18, "sawtooth", 0.1, 120); }
  shoo() { this.blip(500, 0.1, "square", 0.12, 900); }
  levelUp() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.blip(f, 0.22, "triangle", 0.18), i * 110));
  }
  rain() { this.blip(300, 0.5, "sine", 0.06, 180); }

  // Gentle two-oscillator pad that drifts slowly; started once per session.
  startPad() {
    if (!this.ensure() || this.padOn) return;
    this.padOn = true;
    const t = this.ctx.currentTime;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.045;
    gain.connect(this.master);
    const o1 = this.ctx.createOscillator();
    o1.type = "sine"; o1.frequency.value = 220;
    const o2 = this.ctx.createOscillator();
    o2.type = "sine"; o2.frequency.value = 329.63;
    const o3 = this.ctx.createOscillator();
    o3.type = "triangle"; o3.frequency.value = 110;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.08;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.02;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    o1.connect(gain); o2.connect(gain); o3.connect(gain);
    o1.start(t); o2.start(t); o3.start(t); lfo.start(t);
    this.padNodes = { gain, o1, o2, o3, lfo };
  }
}
