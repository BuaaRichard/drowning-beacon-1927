// Procedural Lovecraftian Web Audio Engine — Zero external audio files required

export type CardSoundKind = 'light' | 'insight' | 'occult' | 'recovery' | 'madness';

class LovecraftSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private eldritchGain: GainNode | null = null;
  private surfFilter: BiquadFilterNode | null = null;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private eldritchOsc: OscillatorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private foghornTimer: number | null = null;
  private heartbeatTimer: number | null = null;
  private muted = false;
  private started = false;
  private currentSanity = 10;
  private currentVigor = 12;

  public isMuted(): boolean {
    return this.muted;
  }

  public isStarted(): boolean {
    return this.started;
  }

  public init(): void {
    if (this.started && this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.72;
    this.masterGain.connect(this.ctx.destination);

    this.noiseBuffer = this.createNoiseBuffer(4);
    this.startAmbientSoundscape();
    this.started = true;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.12);
    }
    return this.muted;
  }

  public updateVitals(sanity: number, vigor: number): void {
    this.currentSanity = sanity;
    this.currentVigor = vigor;
    if (!this.ctx || !this.eldritchGain || !this.surfFilter || !this.eldritchOsc) return;

    const now = this.ctx.currentTime;
    // Lower sanity -> stronger eldritch harmonic dissonance + darker resonant sea filter
    const madnessFactor = Math.max(0, Math.min(1, (8 - sanity) / 7));
    this.eldritchGain.gain.setTargetAtTime(0.015 + madnessFactor * 0.085, now, 0.8);
    this.eldritchOsc.frequency.setTargetAtTime(138.59 - madnessFactor * 9.5, now, 1.2);
    this.surfFilter.frequency.setTargetAtTime(340 - madnessFactor * 110, now, 0.9);

    this.manageHeartbeat();
  }

  private createNoiseBuffer(seconds: number): AudioBuffer {
    const ctx = this.ctx!;
    const length = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Brown-pink hybrid noise for authentic ocean surf & rain
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.035 * white) / 1.035;
      data[i] = lastOut * 2.8;
    }
    return buffer;
  }

  private startAmbientSoundscape(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const ctx = this.ctx;

    this.ambientGain = ctx.createGain();
    this.ambientGain.gain.value = 0.24;
    this.ambientGain.connect(this.masterGain);

    // 1. Ocean surf with slow wave-swell LFO
    const surfSource = ctx.createBufferSource();
    surfSource.buffer = this.noiseBuffer;
    surfSource.loop = true;

    this.surfFilter = ctx.createBiquadFilter();
    this.surfFilter.type = 'lowpass';
    this.surfFilter.frequency.value = 340;
    this.surfFilter.Q.value = 1.4;

    const surfGain = ctx.createGain();
    surfGain.gain.value = 0.55;

    const waveLfo = ctx.createOscillator();
    waveLfo.type = 'sine';
    waveLfo.frequency.value = 0.11;
    const waveLfoGain = ctx.createGain();
    waveLfoGain.gain.value = 150;
    waveLfo.connect(waveLfoGain);
    waveLfoGain.connect(this.surfFilter.frequency);

    surfSource.connect(this.surfFilter);
    this.surfFilter.connect(surfGain);
    surfGain.connect(this.ambientGain);
    surfSource.start();
    waveLfo.start();

    // 2. Deep abyssal sub-drone (detuned beating fundamental)
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 160;
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.22;

    this.droneOsc1 = ctx.createOscillator();
    this.droneOsc1.type = 'sine';
    this.droneOsc1.frequency.value = 46.25; // F#1

    this.droneOsc2 = ctx.createOscillator();
    this.droneOsc2.type = 'triangle';
    this.droneOsc2.frequency.value = 46.92; // slow ominous beating

    this.droneOsc1.connect(droneFilter);
    this.droneOsc2.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(this.ambientGain);
    this.droneOsc1.start();
    this.droneOsc2.start();

    // 3. Sanity-reactive eerie eldritch overtone (tritone shimmer)
    this.eldritchOsc = ctx.createOscillator();
    this.eldritchOsc.type = 'sine';
    this.eldritchOsc.frequency.value = 138.59; // C#3
    const eldritchLfo = ctx.createOscillator();
    eldritchLfo.frequency.value = 0.27;
    const eldritchLfoGain = ctx.createGain();
    eldritchLfoGain.gain.value = 3.5;
    eldritchLfo.connect(eldritchLfoGain);
    eldritchLfoGain.connect(this.eldritchOsc.frequency);

    this.eldritchGain = ctx.createGain();
    this.eldritchGain.gain.value = 0.015;
    this.eldritchOsc.connect(this.eldritchGain);
    this.eldritchGain.connect(this.ambientGain);
    this.eldritchOsc.start();
    eldritchLfo.start();

    this.scheduleFoghorn();
    this.manageHeartbeat();
  }

  private scheduleFoghorn(): void {
    if (this.foghornTimer !== null) window.clearTimeout(this.foghornTimer);
    const delay = 16000 + Math.random() * 14000;
    this.foghornTimer = window.setTimeout(() => {
      if (!this.muted && this.ctx && this.ctx.state === 'running') {
        this.playFoghorn(0.11);
      }
      this.scheduleFoghorn();
    }, delay);
  }

  public playFoghorn(volume = 0.16): void {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(73.4, now);
    osc1.frequency.exponentialRampToValueAtTime(68.2, now + 4.4);
    osc2.frequency.setValueAtTime(110.0, now);
    osc2.frequency.exponentialRampToValueAtTime(102.5, now + 4.4);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 210;
    filter.Q.value = 2.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 1.3);
    gain.gain.setValueAtTime(volume * 0.9, now + 2.5);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 4.6);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 4.7);
    osc2.stop(now + 4.7);
  }

  private manageHeartbeat(): void {
    const stressed = this.currentSanity <= 4 || this.currentVigor <= 3;
    if (!stressed) {
      if (this.heartbeatTimer !== null) {
        window.clearInterval(this.heartbeatTimer);
        this.heartbeatTimer = null;
      }
      return;
    }

    if (this.heartbeatTimer !== null) return;
    this.heartbeatTimer = window.setInterval(() => {
      if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;
      if (this.currentSanity > 4 && this.currentVigor > 3) return;
      this.playHeartbeatPulse();
    }, 1150);
  }

  private playHeartbeatPulse(): void {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    [0, 0.24].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const baseFreq = idx === 0 ? 58 : 48;
      osc.frequency.setValueAtTime(baseFreq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(28, now + offset + 0.16);
      const peak = idx === 0 ? 0.17 : 0.11;
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.linearRampToValueAtTime(peak, now + offset + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.18);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.2);
    });
  }

  public playUiClick(): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.045);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playCardHover(): void {
    if (!this.ctx || !this.masterGain || this.muted || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1800;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.025, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 2, 0.08);
  }

  public playCardPlay(kind: CardSoundKind): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Paper snap base
    if (this.noiseBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 1200;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      n.connect(f);
      f.connect(g);
      g.connect(this.masterGain);
      n.start(now, Math.random() * 1.5, 0.13);
    }

    if (kind === 'light') {
      // Warm brass flare chord
      [293.66, 440, 587.33].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.025);
        g.gain.setValueAtTime(0.09, now + i * 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
        osc.connect(g);
        g.connect(this.masterGain!);
        osc.start(now + i * 0.025);
        osc.stop(now + 0.42);
      });
    } else if (kind === 'insight') {
      // Crystalline eerie minor arpeggio
      [392, 466.16, 587.33].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.04);
        g.gain.setValueAtTime(0.085, now + i * 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45 + i * 0.04);
        osc.connect(g);
        g.connect(this.masterGain!);
        osc.start(now + i * 0.04);
        osc.stop(now + 0.52 + i * 0.04);
      });
    } else if (kind === 'occult') {
      // Deep eldritch gong + dissonant shimmer
      const low = ctx.createOscillator();
      const lg = ctx.createGain();
      low.type = 'sawtooth';
      low.frequency.setValueAtTime(98, now);
      low.frequency.exponentialRampToValueAtTime(65.4, now + 0.7);
      const lf = ctx.createBiquadFilter();
      lf.type = 'lowpass';
      lf.frequency.value = 380;
      lg.gain.setValueAtTime(0.18, now);
      lg.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);
      low.connect(lf);
      lf.connect(lg);
      lg.connect(this.masterGain);
      low.start(now);
      low.stop(now + 0.78);

      [277.18, 392, 554.37].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.03);
        osc.frequency.linearRampToValueAtTime(freq * 0.97, now + 0.65);
        g.gain.setValueAtTime(0.06, now + i * 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.68);
        osc.connect(g);
        g.connect(this.masterGain!);
        osc.start(now + i * 0.03);
        osc.stop(now + 0.7);
      });
    } else if (kind === 'recovery') {
      // Calm apothecary chime
      [329.63, 493.88].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.06);
        g.gain.setValueAtTime(0.08, now + i * 0.06);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
        osc.connect(g);
        g.connect(this.masterGain!);
        osc.start(now + i * 0.06);
        osc.stop(now + 0.58);
      });
    } else {
      this.playSanityDrain();
    }
  }

  public playDiceRoll(): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    // Bone dice tumbling on oak desk
    const taps = [0, 0.065, 0.135, 0.21, 0.3];
    taps.forEach((t, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const startFreq = 420 + ((idx * 137) % 260);
      osc.frequency.setValueAtTime(startFreq, now + t);
      osc.frequency.exponentialRampToValueAtTime(140, now + t + 0.04);
      g.gain.setValueAtTime(0.11 - idx * 0.014, now + t);
      g.gain.exponentialRampToValueAtTime(0.0001, now + t + 0.05);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + t);
      osc.stop(now + t + 0.055);
    });
  }

  public playDiceUse(isTentacle: boolean): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    if (isTentacle) {
      this.playSanityDrain();
      return;
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, now);
    osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.14);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playDamage(heavy = false): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(heavy ? 130 : 165, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + (heavy ? 0.34 : 0.22));
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = heavy ? 420 : 620;
    g.gain.setValueAtTime(heavy ? 0.26 : 0.18, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + (heavy ? 0.38 : 0.25));
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + (heavy ? 0.4 : 0.27));
  }

  public playWardBlock(): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.18);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playSanityDrain(): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Eerie descending tritone whisper
    [415.3, 293.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.05);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.81, now + 0.6);
      g.gain.setValueAtTime(0.08, now + i * 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + i * 0.05);
      osc.stop(now + 0.68);
    });

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(900, now);
      filter.frequency.exponentialRampToValueAtTime(2400, now + 0.4);
      filter.Q.value = 5;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.14);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      src.start(now, Math.random() * 2, 0.58);
    }
  }

  public playSealForged(): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    // Cathedral Elder Sign harmonic swell
    [146.83, 220, 293.66, 440, 554.37].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx < 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      g.gain.setValueAtTime(0.0001, now + idx * 0.06);
      g.gain.linearRampToValueAtTime(0.09, now + idx * 0.06 + 0.12);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + idx * 0.06);
      osc.stop(now + 1.85);
    });
  }

  public playBeaconSweep(): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    this.playFoghorn(0.22);
    this.playSealForged();
  }
}

export const soundEngine = new LovecraftSoundEngine();
