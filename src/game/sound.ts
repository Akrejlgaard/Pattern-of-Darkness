/**
 * Procedural 8-bit chiptune sound effects synthesizer using Web Audio API.
 * Zero external audio files — works offline and on GitHub Pages.
 */

class RetroSoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'square',
    gainPeak: number = 0.12,
    delay: number = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playUiClick(): void {
    this.playTone(540, 720, 0.055, 'square', 0.06);
  }

  public playSwordSlash(isCrit: boolean = false): void {
    const pitchJitter = 0.94 + Math.random() * 0.12;
    this.playTone(420 * pitchJitter, 110, 0.11, 'sawtooth', 0.12);
    if (isCrit) {
      this.playTone(660, 1080, 0.12, 'square', 0.11, 0.05);
      this.playTone(990, 1480, 0.14, 'square', 0.1, 0.11);
    }
  }

  public playPowerStrike(): void {
    this.playTone(220, 660, 0.1, 'sawtooth', 0.13);
    this.playTone(520, 85, 0.18, 'square', 0.15, 0.09);
  }

  public playShieldBlock(): void {
    this.playTone(320, 480, 0.09, 'triangle', 0.14);
    this.playTone(640, 520, 0.11, 'triangle', 0.1, 0.06);
  }

  public playHeal(): void {
    this.playTone(440, 554, 0.1, 'triangle', 0.11, 0);
    this.playTone(554, 659, 0.1, 'triangle', 0.11, 0.09);
    this.playTone(659, 880, 0.16, 'triangle', 0.12, 0.18);
  }

  public playEnemyHit(): void {
    this.playTone(170, 68, 0.15, 'sawtooth', 0.15);
  }

  public playEnemyCharge(): void {
    this.playTone(180, 480, 0.24, 'sawtooth', 0.09);
  }

  public playCoin(): void {
    this.playTone(988, 988, 0.07, 'square', 0.08, 0);
    this.playTone(1319, 1319, 0.16, 'square', 0.09, 0.07);
  }

  public playShopBuy(): void {
    this.playTone(587, 587, 0.07, 'square', 0.08, 0);
    this.playTone(880, 880, 0.12, 'square', 0.09, 0.07);
  }

  public playLevelUp(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n, 0.14, 'square', 0.1, idx * 0.09);
    });
  }

  public playLootTick(step: number): void {
    const freq = 340 + (step % 5) * 75;
    this.playTone(freq, freq, 0.04, 'triangle', 0.07);
  }

  public playLootJackpot(): void {
    const notes = [587.3, 739.9, 880, 1174.7, 1479.9];
    notes.forEach((n, idx) => {
      this.playTone(n, n, 0.16, 'square', 0.11, idx * 0.08);
    });
  }

  public playDefeat(): void {
    const notes = [392, 349.2, 311.1, 261.6];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 0.96, 0.22, 'sawtooth', 0.1, idx * 0.16);
    });
  }
}

export const soundEngine = new RetroSoundEngine();
