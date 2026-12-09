import type { SoundBus } from "./types.ts";

interface RadioRig {
  noiseSrc: AudioBufferSourceNode;
  noiseGain: GainNode;
  noiseFilter: BiquadFilterNode;
  stationGain: GainNode;
  stationFilter: BiquadFilterNode;
  oscA: OscillatorNode;
  oscB: OscillatorNode;
  oscSub: OscillatorNode;
  lfo: OscillatorNode;
  lfoGain: GainNode;
}

// Five distinct procedural station chord profiles (base Hz, interval ratio, filter cutoff, lfo rate).
const STATIONS: ReadonlyArray<[number, number, number, number]> = [
  [220.0, 1.498, 920, 0.35],  // 88.3 ARCHIVE — warm open fifth organ
  [293.66, 1.335, 1450, 1.4], // 91.7 RAIN — bright suspended fourth shimmer
  [130.81, 1.5, 520, 0.18],   // 96.4 MONOLITH — deep warm sub-drone
  [261.63, 1.25, 1180, 0.72], // 101.5 CHAMBER — pure major glass triad
  [329.63, 1.189, 1720, 2.6], // 106.2 BEACON — soft minor pulse
];

export class CabinetSound implements SoundBus {
  private enabled = false;
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private radio: RadioRig | null = null;

  isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    const ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 4;
    const master = ctx.createGain();
    master.gain.value = 0.52;
    master.connect(comp);
    comp.connect(ctx.destination);
    this.ctx = ctx;
    this.master = master;

    // 2 seconds of looped white noise for paper rustles, clicks, and radio static.
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let seed = 0x51a7c3d1;
    for (let i = 0; i < len; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      data[i] = (seed / 0xffffffff) * 2 - 1;
    }
    this.noiseBuf = buf;
    return ctx;
  }

  async setEnabled(on: boolean): Promise<void> {
    this.enabled = on;
    if (!on) {
      this.stopRadio();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch {
        // Ignore browser autoplay rejection until next gesture.
      }
    }
    this.playChime();
  }

  private ready(): AudioContext | null {
    if (!this.enabled) return null;
    const ctx = this.ensureContext();
    if (!ctx) return null;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  playChime(): void {
    const ctx = this.ready();
    if (!ctx || !this.master) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(523.25, t);
    osc.frequency.exponentialRampToValueAtTime(659.25, t + 0.085);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.08, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.3);
  }

  playTick(pitch = 920, gain = 0.07): void {
    const ctx = this.ready();
    if (!ctx || !this.master) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(pitch, t);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.42, t + 0.028);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.038);
  }

  playFlap(): void {
    const ctx = this.ready();
    if (!ctx || !this.master || !this.noiseBuf) return;
    const t = ctx.currentTime;

    // Crisp plastic flap slap (filtered burst) + chassis thud.
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1850 + Math.random() * 420;
    bp.Q.value = 2.4;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.linearRampToValueAtTime(0.11, t + 0.002);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.026);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(this.master);
    src.start(t, Math.random() * 1.4, 0.03);

    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(210 + Math.random() * 25, t);
    osc.frequency.exponentialRampToValueAtTime(72, t + 0.032);
    og.gain.setValueAtTime(0.06, t);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.036);
    osc.connect(og);
    og.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.04);
  }

  playPaper(intensity = 0.6): void {
    const ctx = this.ready();
    if (!ctx || !this.master || !this.noiseBuf) return;
    const t = ctx.currentTime;
    const dur = 0.055 + intensity * 0.065;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = "bandpass";
    hp.frequency.setValueAtTime(2600 + intensity * 900, t);
    hp.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.065 * Math.max(0.25, intensity), t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.master);
    src.start(t, Math.random() * 1.2, dur + 0.01);
  }

  private ensureRadio(ctx: AudioContext): RadioRig | null {
    if (this.radio) return this.radio;
    if (!this.master || !this.noiseBuf) return null;

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.noiseBuf;
    noiseSrc.loop = true;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = "bandpass";
    noiseFilter.frequency.value = 2100;
    noiseFilter.Q.value = 0.85;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0;
    noiseSrc.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.master);
    noiseSrc.start();

    const stationFilter = ctx.createBiquadFilter();
    stationFilter.type = "lowpass";
    stationFilter.frequency.value = 900;
    const stationGain = ctx.createGain();
    stationGain.gain.value = 0;

    const oscA = ctx.createOscillator();
    oscA.type = "triangle";
    const oscB = ctx.createOscillator();
    oscB.type = "sine";
    const oscSub = ctx.createOscillator();
    oscSub.type = "sine";
    const subGain = ctx.createGain();
    subGain.gain.value = 0.45;

    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 0.4;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 2.2;
    lfo.connect(lfoGain);
    lfoGain.connect(oscB.frequency);

    oscA.connect(stationFilter);
    oscB.connect(stationFilter);
    oscSub.connect(subGain);
    subGain.connect(stationFilter);
    stationFilter.connect(stationGain);
    stationGain.connect(this.master);

    oscA.start();
    oscB.start();
    oscSub.start();
    lfo.start();

    this.radio = {
      noiseSrc,
      noiseGain,
      noiseFilter,
      stationGain,
      stationFilter,
      oscA,
      oscB,
      oscSub,
      lfo,
      lfoGain,
    };
    return this.radio;
  }

  setRadio(active: boolean, staticLevel: number, stationIndex: number, clarity: number): void {
    if (!this.enabled || !active) {
      this.stopRadio();
      return;
    }
    const ctx = this.ready();
    if (!ctx) return;
    const rig = this.ensureRadio(ctx);
    if (!rig) return;
    const t = ctx.currentTime;
    const profile = STATIONS[((stationIndex % STATIONS.length) + STATIONS.length) % STATIONS.length];
    const [base, ratio, cutoff, rate] = profile;

    rig.oscA.frequency.setTargetAtTime(base, t, 0.04);
    rig.oscB.frequency.setTargetAtTime(base * ratio, t, 0.04);
    rig.oscSub.frequency.setTargetAtTime(base * 0.5, t, 0.05);
    rig.stationFilter.frequency.setTargetAtTime(cutoff * (0.45 + clarity * 0.65), t, 0.05);
    rig.lfo.frequency.setTargetAtTime(rate, t, 0.08);
    rig.noiseGain.gain.setTargetAtTime(Math.max(0, Math.min(1, staticLevel)) * 0.055, t, 0.03);
    rig.stationGain.gain.setTargetAtTime(Math.max(0, Math.min(1, clarity)) * 0.095, t, 0.04);
  }

  stopRadio(): void {
    if (!this.radio || !this.ctx) return;
    const t = this.ctx.currentTime;
    this.radio.noiseGain.gain.setTargetAtTime(0, t, 0.04);
    this.radio.stationGain.gain.setTargetAtTime(0, t, 0.04);
  }
}
