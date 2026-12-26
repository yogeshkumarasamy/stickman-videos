export type SfxName = "whoosh" | "impact" | "wood" | "step" | "gong";

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private music: GainNode | null = null;
  private sfx: GainNode | null = null;
  private started = false;
  private muted = false;
  private nextBeat = 0;
  private lastShowTime = 0;

  get isMuted(): boolean {
    return this.muted;
  }

  async unlock(): Promise<void> {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.music = this.ctx.createGain();
      this.sfx = this.ctx.createGain();
      this.music.gain.value = 0.55;
      this.sfx.gain.value = 0.9;
      this.master.gain.value = this.muted ? 0 : 0.85;
      this.music.connect(this.master);
      this.sfx.connect(this.master);
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state !== "running") await this.ctx.resume();
    this.started = true;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.85, this.ctx.currentTime, 0.03);
    }
  }

  reset(showTime: number): void {
    this.lastShowTime = showTime;
    this.nextBeat = showTime;
  }

  update(showTime: number, playing: boolean, slowmo: boolean): void {
    if (!this.started || !this.ctx || !playing) {
      this.lastShowTime = showTime;
      return;
    }
    if (showTime + 0.05 < this.lastShowTime) this.reset(showTime);
    const bpm = slowmo ? 56 : showTime < 6 ? 84 : showTime < 18 ? 124 : showTime < 32 ? 136 : showTime < 46 ? 144 : showTime < 56 ? 156 : 88;
    const beat = 60 / bpm;
    if (this.nextBeat < showTime) this.nextBeat = showTime;
    while (this.nextBeat < showTime + 0.18) {
      this.scheduleBeat(this.nextBeat, bpm, slowmo, showTime);
      this.nextBeat += beat;
    }
    this.lastShowTime = showTime;
  }

  play(name: SfxName, strength = 1): void {
    if (!this.started || !this.ctx || !this.sfx) return;
    const t = this.ctx.currentTime;
    if (name === "whoosh") this.whoosh(t, strength);
    if (name === "impact") this.impact(t, strength);
    if (name === "wood") this.wood(t, strength);
    if (name === "step") this.step(t, strength);
    if (name === "gong") this.gong(t, strength);
  }

  private scheduleBeat(showT: number, bpm: number, slowmo: boolean, nowShow: number): void {
    if (!this.ctx || !this.music) return;
    const when = this.ctx.currentTime + Math.max(0, showT - nowShow);
    const intensity = Math.min(1, 0.25 + showT / 70);
    const beatIndex = Math.round(showT * (bpm / 60));
    if (slowmo) {
      this.heart(when, 0.7);
      if (beatIndex % 2 === 0) this.flute(when, 220, 0.18);
      return;
    }
    this.taiko(when, beatIndex % 4 === 0 ? 1 : 0.55 * intensity);
    if (beatIndex % 2 === 1) this.taiko(when + 0.0001, 0.28 * intensity, 92);
    if (showT > 6 && beatIndex % 2 === 0) this.shamisen(when + 0.02, this.penta(beatIndex), 0.16 + intensity * 0.1);
    if (showT > 18 && beatIndex % 4 === 2) this.flute(when, this.penta(beatIndex + 3) * 2, 0.12);
    if (showT > 46 && beatIndex % 2 === 0) this.shamisen(when + 0.08, this.penta(beatIndex + 1) * 1.5, 0.12);
    if (showT > 56) this.pad(when, 0.08);
  }

  private penta(i: number): number {
    const scale = [196, 220, 261.63, 293.66, 329.63, 392, 440];
    return scale[Math.abs(i) % scale.length];
  }

  private taiko(when: number, amp: number, freq = 68): void {
    if (!this.ctx || !this.music) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq * 1.8, when);
    osc.frequency.exponentialRampToValueAtTime(freq, when + 0.08);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, amp), when + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.28);
    osc.connect(gain);
    gain.connect(this.music);
    osc.start(when);
    osc.stop(when + 0.3);

    const noise = this.noise(when, 0.08, amp * 0.25, 800);
    noise.connect(this.music);
  }

  private shamisen(when: number, freq: number, amp: number): void {
    if (!this.ctx || !this.music) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, when);
    filter.type = "bandpass";
    filter.frequency.value = freq * 2.2;
    filter.Q.value = 6;
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(amp, when + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.22);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.music);
    osc.start(when);
    osc.stop(when + 0.24);
  }

  private flute(when: number, freq: number, amp: number): void {
    if (!this.ctx || !this.music) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, when);
    osc.frequency.linearRampToValueAtTime(freq * 1.01, when + 0.3);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(amp, when + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.45);
    osc.connect(gain);
    gain.connect(this.music);
    osc.start(when);
    osc.stop(when + 0.48);
  }

  private pad(when: number, amp: number): void {
    if (!this.ctx || !this.music) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = 146.8;
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(amp, when + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.6);
    osc.connect(gain);
    gain.connect(this.music);
    osc.start(when);
    osc.stop(when + 0.62);
  }

  private heart(when: number, amp: number): void {
    this.taiko(when, amp * 0.7, 52);
    this.taiko(when + 0.16, amp * 0.4, 48);
  }

  private whoosh(when: number, strength: number): void {
    if (!this.ctx || !this.sfx) return;
    const src = this.noiseBuffer();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(400, when);
    filter.frequency.exponentialRampToValueAtTime(1800, when + 0.12);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(0.25 * strength, when + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.18);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfx);
    src.start(when);
    src.stop(when + 0.2);
  }

  private impact(when: number, strength: number): void {
    if (!this.ctx || !this.sfx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(180, when);
    osc.frequency.exponentialRampToValueAtTime(50, when + 0.12);
    gain.gain.setValueAtTime(0.4 * strength, when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.16);
    osc.connect(gain);
    gain.connect(this.sfx);
    osc.start(when);
    osc.stop(when + 0.18);
    this.noise(when, 0.06, 0.3 * strength, 1200).connect(this.sfx);
  }

  private wood(when: number, strength: number): void {
    if (!this.ctx || !this.sfx) return;
    this.impact(when, strength);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(420, when);
    osc.frequency.exponentialRampToValueAtTime(90, when + 0.2);
    gain.gain.setValueAtTime(0.12 * strength, when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.22);
    osc.connect(gain);
    gain.connect(this.sfx);
    osc.start(when);
    osc.stop(when + 0.24);
    this.noise(when, 0.18, 0.35 * strength, 2400).connect(this.sfx);
  }

  private step(when: number, strength: number): void {
    this.noise(when, 0.05, 0.18 * strength, 300).connect(this.sfx!);
  }

  private gong(when: number, strength: number): void {
    if (!this.ctx || !this.sfx) return;
    for (const f of [110, 166, 247, 331]) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(0.12 * strength, when + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + 1.8);
      osc.connect(gain);
      gain.connect(this.sfx);
      osc.start(when);
      osc.stop(when + 1.85);
    }
  }

  private noise(when: number, dur: number, amp: number, cutoff: number): GainNode {
    const src = this.noiseBuffer();
    const filter = this.ctx!.createBiquadFilter();
    const gain = this.ctx!.createGain();
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    gain.gain.setValueAtTime(amp, when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    src.connect(filter);
    filter.connect(gain);
    src.start(when);
    src.stop(when + dur + 0.02);
    return gain;
  }

  private noiseBuffer(): AudioBufferSourceNode {
    const ctx = this.ctx!;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    return src;
  }
}
