// src/modules/core-pet-ux.js
export class AudioEngine {
  constructor() {
    this.muted = false;
    this.ambientOn = false;
    this._ambNode = null; this.ctx = null; this.muted = false; this.noiseBuffer = null; }
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      const len = this.ctx.sampleRate * 0.5;
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
  }
  toggleMute() { this.muted = !this.muted; return this.muted; }
  _tone({ type = "sine", startFreq = 440, endFreq = 440, dur = 0.12, vol = 0.15, delay = 0 }) {
    if (this.muted) return; this.unlock();
    const t = this.ctx.currentTime + delay, osc = this.ctx.createOscillator(), g = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(startFreq, t);
    if (endFreq !== startFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.ctx.destination); osc.start(t); osc.stop(t + dur + 0.02);
  }
  _noise({ dur = 0.08, vol = 0.12, filterFreq = 1200, filterType = "bandpass" }) {
    if (this.muted) return; this.unlock();
    const t = this.ctx.currentTime, src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    f.type = filterType; f.frequency.setValueAtTime(filterFreq, t);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.ctx.destination); src.start(t); src.stop(t + dur + 0.02);
  }
  chop(crit = false) { this._tone({ type: "triangle", startFreq: crit ? 240 : 185, endFreq: 52, dur: 0.095, vol: 0.28 }); this._noise({ dur: 0.06, vol: 0.18, filterFreq: 950 }); }
  mine(crit = false) { this._tone({ type: "square", startFreq: crit ? 1480 : 1120, endFreq: 740, dur: 0.08, vol: 0.12 }); this._noise({ dur: 0.05, vol: 0.14, filterFreq: 2600 }); }
  forage() { this._noise({ dur: 0.09, vol: 0.1, filterFreq: 2200, filterType: "highpass" }); this._tone({ type: "sine", startFreq: 523.25, endFreq: 783.99, dur: 0.12, vol: 0.14 }); }
  petVoice(pitch = 1.0, happy = true) { const b = 360 * Math.max(0.5, Math.min(2, pitch)); this._tone({ type: "sine", startFreq: b, endFreq: happy ? b * 1.42 : b * 0.78, dur: 0.16, vol: 0.15 }); }
  kitchenBell() { this._tone({ type: "sine", startFreq: 1318, endFreq: 1318, dur: 0.35, vol: 0.18 }); }
  orderFail() { this._tone({ type: "sawtooth", startFreq: 220, endFreq: 140, dur: 0.22, vol: 0.12 }); }
  gateOpen() { this._tone({ type: "square", startFreq: 320, endFreq: 140, dur: 0.12, vol: 0.16 }); }
  skillProc() { [587.33, 880, 1174.66].forEach((f, i) => this._tone({ type: "triangle", startFreq: f, endFreq: f * 1.04, dur: 0.18, vol: 0.14, delay: i * 0.05 })); }
  fanfare() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this._tone({ type: "triangle", startFreq: f, endFreq: f, dur: 0.28, vol: 0.14, delay: i * 0.09 })); }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted && this.ambientOn) this.stopAmbient();
    return this.muted;
  }

  toggleAmbient() {
    if (this.ambientOn) { this.stopAmbient(); return false; }
    this.muted = false;
    this.startAmbient();
    return this.ambientOn;
  }

  startAmbient() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!this.ctx) this.ctx = new AC();
      if (this.ctx.state === 'suspended') this.ctx.resume();
      this.stopAmbient();
      const ctx = this.ctx;
      const len = ctx.sampleRate * 3;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 2.4;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      const gain = ctx.createGain();
      gain.gain.value = 0.045;
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 0.028;
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
      lfo.start();
      this._ambNode = { src, lfo, gain };
      this.ambientOn = true;
    } catch {}
  }

  stopAmbient() {
    if (this._ambNode) {
      try { this._ambNode.src.stop(); this._ambNode.lfo.stop(); } catch {}
      this._ambNode = null;
    }
    this.ambientOn = false;
  }
}

export class TutorialManager {
  static STEPS = [
    { id: "pet", label: "1. Pet Companion", hint: "Click your companion on the island to bond.", reward: 20 },
    { id: "gather", label: "2. Chop or Forage", hint: "Click a Tree, Bush, or Vein on the island.", reward: 25 },
    { id: "feed", label: "3. Feed Companion", hint: "Use a food button in the sidebar.", reward: 25 },
    { id: "lunch_rush", label: "4. Work 1 Bistro Shift", hint: "Complete a shift in the Bistro tab.", reward: 50 },
  ];
  static currentStep(done = {}) { return this.STEPS.find((s) => !done[s.id]) || null; }
}
