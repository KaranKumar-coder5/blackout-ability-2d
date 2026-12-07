/**
 * Procedural Web Audio API sound synthesizer for G0844: Blackout Ability.
 * Safe in environments without AudioContext (e.g. automated tests).
 */

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  _ensureContext() {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock() {
    this._ensureContext();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  playBlackoutPulse(disabledCount = 0) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Deep EMP downward sub-sweep
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.42);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(160, now + 0.42);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.46);

    // Subtle confirmation chirp if devices were hit
    if (disabledCount > 0) {
      this._tone(620, 290, 0.14, 'triangle', 0.1, now + 0.06);
    }
  }

  playDeviceReboot() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._tone(240, 520, 0.16, 'sine', 0.08, now);
  }

  playBlackoutReady() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._tone(520, 780, 0.12, 'sine', 0.06, now);
  }

  playDetectionBlip(level = 0.5) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freq = 420 + Math.min(1, Math.max(0, level)) * 360;
    this._tone(freq, freq * 1.12, 0.055, 'triangle', 0.045, now);
  }

  playAlertDetected() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._tone(680, 440, 0.16, 'square', 0.12, now);
    this._tone(680, 340, 0.24, 'square', 0.12, now + 0.17);
  }

  playCountdownTick(urgent = false) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._tone(urgent ? 880 : 620, urgent ? 740 : 540, 0.06, 'sine', urgent ? 0.09 : 0.04, now);
  }

  playGeometryShift() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._tone(140, 80, 0.18, 'triangle', 0.08, now);
  }

  playLevelComplete() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, idx) => {
      this._tone(freq, freq, 0.16, 'triangle', 0.1, now + idx * 0.085);
    });
  }

  _tone(startFreq, endFreq, duration, type, volume, startTime) {
    const ctx = this.ctx;
    if (!ctx || this.muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }
}
