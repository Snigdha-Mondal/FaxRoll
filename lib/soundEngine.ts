/**
 * SoundEngine — all sound synthesized via Web Audio API.
 * Zero external audio files. Zero copyrighted assets.
 *
 * Sequence:
 *   1. dialSequence()  — DTMF tones for a fake phone number
 *   2. handshake()     — frequency sweep (fax carrier tone)
 *   3. tick()          — short noise burst called once per revealed line
 */

// Standard DTMF frequency pairs [row Hz, col Hz]
const DTMF: Record<string, [number, number]> = {
  "1": [697, 1209],
  "2": [697, 1336],
  "3": [697, 1477],
  "4": [770, 1209],
  "5": [770, 1336],
  "6": [770, 1477],
  "7": [852, 1209],
  "8": [852, 1336],
  "9": [852, 1477],
  "0": [941, 1336],
};

// A fake fax number to dial
const FAX_NUMBER = "18005329255"; // spells 1-800-FAXROLL

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private stopped = false;

  /** Call once — creates the AudioContext (must be from a user gesture). */
  init(): void {
    if (this.ctx) return;
    this.ctx = new AudioContext();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.18;
    this.masterGain.connect(this.ctx.destination);
    this.stopped = false;
  }

  mute(): void {
    this.muted = true;
    if (this.masterGain) this.masterGain.gain.value = 0;
  }

  unmute(): void {
    this.muted = false;
    if (this.masterGain) this.masterGain.gain.value = 0.18;
  }

  stop(): void {
    this.stopped = true;
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
    }
  }

  get isMuted(): boolean {
    return this.muted;
  }

  /**
   * Plays the full dial sequence (DTMF tones for FAX_NUMBER).
   * Returns a Promise that resolves when the sequence finishes.
   */
  async dialSequence(): Promise<void> {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const gain = this.masterGain;

    const toneDuration = 0.14; // seconds per digit
    const gapDuration = 0.05;  // silence between digits

    for (const digit of FAX_NUMBER) {
      if (this.stopped) return;
      const pair = DTMF[digit];
      if (!pair) continue;

      const [rowHz, colHz] = pair;
      const startTime = ctx.currentTime;

      // Two simultaneous sine oscillators per DTMF tone
      for (const freq of [rowHz, colHz]) {
        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        oscGain.gain.setValueAtTime(0.5, startTime);
        oscGain.gain.setValueAtTime(0, startTime + toneDuration);
        osc.connect(oscGain);
        oscGain.connect(gain);
        osc.start(startTime);
        osc.stop(startTime + toneDuration);
      }

      await this._wait(toneDuration + gapDuration);
    }
  }

  /**
   * Plays the fax handshake chirp:
   * a sawtooth sweep from 300 Hz → 3000 Hz over 1.6 seconds,
   * followed by a CNG tone (1100 Hz, 500 ms) — the calling-fax signature.
   */
  async handshake(): Promise<void> {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const gain = this.masterGain;
    const now = ctx.currentTime;

    // Sweep
    const sweep = ctx.createOscillator();
    const sweepGain = ctx.createGain();
    sweep.type = "sawtooth";
    sweep.frequency.setValueAtTime(300, now);
    sweep.frequency.exponentialRampToValueAtTime(3000, now + 1.6);
    sweepGain.gain.setValueAtTime(0.3, now);
    sweepGain.gain.setValueAtTime(0, now + 1.6);
    sweep.connect(sweepGain);
    sweepGain.connect(gain);
    sweep.start(now);
    sweep.stop(now + 1.6);

    await this._wait(1.7);
    if (this.stopped) return;

    // CNG tone (1100 Hz)
    const cng = ctx.createOscillator();
    const cngGain = ctx.createGain();
    cng.type = "sine";
    cng.frequency.value = 1100;
    cngGain.gain.setValueAtTime(0.25, ctx.currentTime);
    cngGain.gain.setValueAtTime(0, ctx.currentTime + 0.5);
    cng.connect(cngGain);
    cngGain.connect(gain);
    cng.start(ctx.currentTime);
    cng.stop(ctx.currentTime + 0.5);

    await this._wait(0.55);
  }

  /**
   * Plays one short printer tick — called once per revealed line of text.
   * White noise burst filtered through a bandpass to sound like a dot-matrix head.
   */
  tick(): void {
    if (!this.ctx || !this.masterGain || this.stopped) return;
    const ctx = this.ctx;
    const gain = this.masterGain;

    // White noise via AudioBuffer
    const bufferSize = ctx.sampleRate * 0.07; // 70 ms
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    // Bandpass filter to shape the noise into a tick
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 2800;
    filter.Q.value = 1.2;

    const tickGain = ctx.createGain();
    tickGain.gain.setValueAtTime(0.6, ctx.currentTime);
    tickGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.07);

    source.connect(filter);
    filter.connect(tickGain);
    tickGain.connect(gain);
    source.start();
  }

  /**
   * Plays the full startup sequence: dial → handshake.
   * Returns when both finish. Ticks are fired externally per line.
   */
  async playStartupSequence(): Promise<void> {
    if (!this.ctx) return;
    await this.dialSequence();
    if (this.stopped) return;
    await this.handshake();
  }

  private _wait(seconds: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, seconds * 1000));
  }
}

/** Singleton — one instance for the app lifetime. */
let _engine: SoundEngine | null = null;

export function getSoundEngine(): SoundEngine {
  if (!_engine) _engine = new SoundEngine();
  return _engine;
}

/** Reset the singleton (used in tests and on "Fax Another"). */
export function resetSoundEngine(): void {
  if (_engine) {
    _engine.stop();
    _engine = null;
  }
}
