import { ACTS, type LensId, type SceneId } from "@/lib/storyData";

interface LandmarkVoice {
  id: string;
  panner: PannerNode;
  gain: GainNode;
  oscA: OscillatorNode;
  oscB: OscillatorNode;
  lfo: OscillatorNode;
}

/**
 * 100% procedural Web Audio API 3D spatial soundscape for Skotoprigonyevsk.
 * Zero external audio files — synthesizes winter wind, distant Orthodox
 * monastery bell tolling, spatial character acoustic motifs, snow footsteps,
 * lens-shift chimes, and lantern flame pulses.
 */
export class SpatialAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;

  // Wind bed nodes
  private windFilterLow: BiquadFilterNode | null = null;
  private windFilterBand: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  private windLfo: OscillatorNode | null = null;

  // Monastery bell panner & timer
  private bellPanner: PannerNode | null = null;
  private bellTimer: ReturnType<typeof setInterval> | null = null;

  // Active character landmark spatial emitters
  private landmarkVoices: LandmarkVoice[] = [];

  private enabled = false;
  private currentScene: SceneId = "scene1";
  private currentLens: LensId = "alyosha";
  private stepAccumulator = 0;

  public isEnabled(): boolean {
    return this.enabled;
  }

  public async enable(scene: SceneId, lens: LensId): Promise<boolean> {
    this.currentScene = scene;
    this.currentLens = lens;

    if (typeof window === "undefined") return false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.setupGraph();
    }

    if (this.ctx.state === "suspended") {
      await this.ctx.resume();
    }

    this.enabled = true;
    const now = this.ctx.currentTime;
    this.masterGain?.gain.cancelScheduledValues(now);
    this.masterGain?.gain.setTargetAtTime(0.75, now, 0.45);

    this.rebuildLandmarks(scene);
    this.applyAtmosphere(scene, lens);
    this.startBellSchedule();
    this.ringMonasteryBell(0.32);

    return true;
  }

  public disable(): void {
    this.enabled = false;
    this.stopBellSchedule();
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.25);
    }
  }

  public setScene(scene: SceneId): void {
    this.currentScene = scene;
    if (!this.ctx || !this.enabled) return;
    this.rebuildLandmarks(scene);
    this.applyAtmosphere(scene, this.currentLens);
    this.ringMonasteryBell(0.24);
  }

  public setLens(lens: LensId): void {
    const changed = this.currentLens !== lens;
    this.currentLens = lens;
    if (!this.ctx || !this.enabled) return;
    this.applyAtmosphere(this.currentScene, lens);
    if (changed) {
      this.playLensChime(lens);
    }
  }

  /** Sync 3D AudioListener to the player's first-person camera. */
  public updateListener(
    px: number,
    py: number,
    pz: number,
    fx: number,
    fy: number,
    fz: number
  ): void {
    if (!this.ctx || !this.enabled) return;
    const listener = this.ctx.listener;
    const t = this.ctx.currentTime;

    if (listener.positionX) {
      listener.positionX.setTargetAtTime(px, t, 0.04);
      listener.positionY.setTargetAtTime(py, t, 0.04);
      listener.positionZ.setTargetAtTime(pz, t, 0.04);
      listener.forwardX.setTargetAtTime(fx, t, 0.04);
      listener.forwardY.setTargetAtTime(fy, t, 0.04);
      listener.forwardZ.setTargetAtTime(fz, t, 0.04);
      listener.upX.setTargetAtTime(0, t, 0.04);
      listener.upY.setTargetAtTime(1, t, 0.04);
      listener.upZ.setTargetAtTime(0, t, 0.04);
    } else if (
      typeof (listener as unknown as { setPosition?: (...args: number[]) => void })
        .setPosition === "function"
    ) {
      (
        listener as unknown as {
          setPosition: (x: number, y: number, z: number) => void;
          setOrientation: (
            fx: number,
            fy: number,
            fz: number,
            ux: number,
            uy: number,
            uz: number
          ) => void;
        }
      ).setPosition(px, py, pz);
      (
        listener as unknown as {
          setOrientation: (
            fx: number,
            fy: number,
            fz: number,
            ux: number,
            uy: number,
            uz: number
          ) => void;
        }
      ).setOrientation(fx, fy, fz, 0, 1, 0);
    }
  }

  /** Trigger soft snow/frost footsteps synced to walking distance. */
  public recordWalkDistance(deltaDist: number): void {
    if (!this.ctx || !this.enabled || deltaDist <= 0) return;
    this.stepAccumulator += deltaDist;
    if (this.stepAccumulator >= 1.35) {
      this.stepAccumulator = 0;
      this.playFootstep();
    }
  }

  /** Subtle warm crackle/whoosh when the lantern pulses during AI streaming. */
  public playLanternPulse(): void {
    if (!this.ctx || !this.enabled || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    const base =
      this.currentLens === "alyosha"
        ? 392
        : this.currentLens === "ivan"
          ? 466.16
          : 349.23;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.12, now + 0.35);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.035, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.6);
  }

  public dispose(): void {
    this.stopBellSchedule();
    this.clearLandmarks();
    try {
      this.windSource?.stop();
      this.windLfo?.stop();
    } catch {
      // Ignore already-stopped nodes
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.enabled = false;
  }

  private setupGraph(): void {
    if (!this.ctx) return;
    const ctx = this.ctx;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0.0001;
    this.masterGain.connect(ctx.destination);

    // 1. Looping pink-ish noise buffer for Russian winter wind
    const bufferLength = ctx.sampleRate * 4;
    const noiseBuffer = ctx.createBuffer(1, bufferLength, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferLength; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.015) * 1.6;
    }

    this.windSource = ctx.createBufferSource();
    this.windSource.buffer = noiseBuffer;
    this.windSource.loop = true;

    this.windFilterLow = ctx.createBiquadFilter();
    this.windFilterLow.type = "lowpass";
    this.windFilterLow.frequency.value = 420;
    this.windFilterLow.Q.value = 0.9;

    this.windFilterBand = ctx.createBiquadFilter();
    this.windFilterBand.type = "bandpass";
    this.windFilterBand.frequency.value = 340;
    this.windFilterBand.Q.value = 1.6;

    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.14;

    // Gentle LFO sweeping wind gusts
    this.windLfo = ctx.createOscillator();
    this.windLfo.type = "sine";
    this.windLfo.frequency.value = 0.13;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 120;
    this.windLfo.connect(lfoGain);
    lfoGain.connect(this.windFilterBand.frequency);

    this.windSource.connect(this.windFilterLow);
    this.windFilterLow.connect(this.windFilterBand);
    this.windFilterBand.connect(this.windGain);
    this.windGain.connect(this.masterGain);

    this.windSource.start();
    this.windLfo.start();

    // 2. Monastery bell 3D panner positioned on the northern hill
    this.bellPanner = ctx.createPanner();
    this.bellPanner.panningModel = "HRTF";
    this.bellPanner.distanceModel = "inverse";
    this.bellPanner.refDistance = 12;
    this.bellPanner.maxDistance = 140;
    this.bellPanner.rolloffFactor = 0.7;
    this.bellPanner.positionX.value = 0;
    this.bellPanner.positionY.value = 14;
    this.bellPanner.positionZ.value = -50;
    this.bellPanner.connect(this.masterGain);
  }

  private applyAtmosphere(scene: SceneId, lens: LensId): void {
    if (!this.ctx || !this.windFilterLow || !this.windFilterBand || !this.windGain) {
      return;
    }
    const act = ACTS.find((a) => a.id === scene) ?? ACTS[0];
    const now = this.ctx.currentTime;

    const windBase = 0.08 + act.weather.windSpeed * 0.14;
    let lowCutoff = 380 + act.weather.windSpeed * 280;
    let bandCenter = 280 + act.weather.windSpeed * 220;
    let bandQ = 1.4;

    if (lens === "alyosha") {
      lowCutoff *= 0.82;
      bandCenter *= 0.85;
      bandQ = 1.15;
    } else if (lens === "ivan") {
      lowCutoff *= 1.3;
      bandCenter *= 1.45;
      bandQ = 3.2;
    } else if (lens === "dmitri") {
      lowCutoff *= 1.12;
      bandCenter *= 1.08;
      bandQ = 2.0;
    }

    this.windGain.gain.setTargetAtTime(windBase, now, 0.7);
    this.windFilterLow.frequency.setTargetAtTime(lowCutoff, now, 0.7);
    this.windFilterBand.frequency.setTargetAtTime(bandCenter, now, 0.7);
    this.windFilterBand.Q.setTargetAtTime(bandQ, now, 0.7);

    // Subtle harmonic detuning of spatial landmark voices per lens
    this.landmarkVoices.forEach((voice) => {
      const actChar = act.characters.find((c) => c.id === voice.id);
      if (!actChar) return;
      const baseHz = actChar.acousticHz;
      const ratio =
        lens === "alyosha" ? 1.5 : lens === "ivan" ? 1.4142 : 1.1892; // fifth / tritone / minor third
      voice.oscA.frequency.setTargetAtTime(baseHz, now, 0.5);
      voice.oscB.frequency.setTargetAtTime(baseHz * ratio, now, 0.5);
    });
  }

  private rebuildLandmarks(scene: SceneId): void {
    this.clearLandmarks();
    if (!this.ctx || !this.masterGain) return;

    const ctx = this.ctx;
    const act = ACTS.find((a) => a.id === scene) ?? ACTS[0];

    act.characters.forEach((char, idx) => {
      const panner = ctx.createPanner();
      panner.panningModel = "HRTF";
      panner.distanceModel = "inverse";
      panner.refDistance = 3.2;
      panner.maxDistance = 44;
      panner.rolloffFactor = 1.35;
      panner.positionX.value = char.position[0];
      panner.positionY.value = char.position[1];
      panner.positionZ.value = char.position[2];

      const gain = ctx.createGain();
      gain.gain.value = 0.024;

      // Delicate harmonic chime-hum radiating from each character's window
      const oscA = ctx.createOscillator();
      oscA.type = "sine";
      oscA.frequency.value = char.acousticHz;

      const oscB = ctx.createOscillator();
      oscB.type = "triangle";
      oscB.frequency.value = char.acousticHz * 1.5;

      const oscBGain = ctx.createGain();
      oscBGain.gain.value = 0.3;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 720;

      // Slow breathing tremolo synced visually with the concentric sound rings
      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 0.32 + idx * 0.07;
      const lfoAmp = ctx.createGain();
      lfoAmp.gain.value = 0.011;
      lfo.connect(lfoAmp);
      lfoAmp.connect(gain.gain);

      oscA.connect(filter);
      oscB.connect(oscBGain);
      oscBGain.connect(filter);
      filter.connect(gain);
      gain.connect(panner);
      panner.connect(this.masterGain!);

      oscA.start();
      oscB.start();
      lfo.start();

      this.landmarkVoices.push({
        id: char.id,
        panner,
        gain,
        oscA,
        oscB,
        lfo,
      });
    });
  }

  private clearLandmarks(): void {
    this.landmarkVoices.forEach((v) => {
      try {
        v.oscA.stop();
        v.oscB.stop();
        v.lfo.stop();
        v.panner.disconnect();
      } catch {
        // Ignore cleanup errors
      }
    });
    this.landmarkVoices = [];
  }

  private startBellSchedule(): void {
    this.stopBellSchedule();
    this.bellTimer = setInterval(() => {
      if (this.enabled && this.ctx?.state === "running") {
        this.ringMonasteryBell(0.28);
      }
    }, 11500);
  }

  private stopBellSchedule(): void {
    if (this.bellTimer) {
      clearInterval(this.bellTimer);
      this.bellTimer = null;
    }
  }

  /** Synthesizes a deep Russian Orthodox bronze bell with authentic inharmonic partials. */
  private ringMonasteryBell(peakGain: number): void {
    if (!this.ctx || !this.bellPanner) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Hum, fundamental, minor third, fifth, nominal octave
    const partials: Array<[number, number, number]> = [
      [55, 0.45, 7.2],
      [110, 0.9, 6.2],
      [131.8, 0.48, 4.6],
      [164.8, 0.35, 3.8],
      [220.4, 0.28, 3.0],
      [329.2, 0.14, 1.9],
    ];

    partials.forEach(([freq, weight, decay]) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peakGain * weight * 0.28, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + decay);

      osc.connect(g);
      g.connect(this.bellPanner!);
      osc.start(now);
      osc.stop(now + decay + 0.15);
    });
  }

  private playLensChime(lens: LensId): void {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const chord =
      lens === "alyosha"
        ? [293.66, 440, 587.33] // Warm open D5 sacred chord
        : lens === "ivan"
          ? [311.13, 440, 622.25] // Cold Euclidean tritone glass shimmer
          : [261.63, 311.13, 392]; // Passionate C minor spark

    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = lens === "ivan" ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.045);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + i * 0.045);
      g.gain.linearRampToValueAtTime(0.05, now + i * 0.045 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.045 + 1.35);

      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + i * 0.045);
      osc.stop(now + i * 0.045 + 1.45);
    });
  }

  private playFootstep(): void {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const len = Math.floor(ctx.sampleRate * 0.11);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      ch[i] = (Math.random() * 2 - 1) * env * 0.35;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = this.currentScene === "scene1" ? 520 : 980;
    filter.Q.value = 1.2;

    const g = ctx.createGain();
    g.gain.value = 0.11;

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }
}
