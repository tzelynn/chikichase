// Web Audio synthesized sound. No asset files. Safe no-ops if audio unavailable.
export class AudioEngine {
  constructor(storage) {
    this.storage = storage;
    this.ctx = null;
    this.muted = storage.isMuted();
    this._musicTimer = null;
  }

  // Call from a user gesture (click/tap/keydown) to satisfy autoplay policies.
  resume() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
      }
      if (this.ctx.state === "suspended") this.ctx.resume();
    } catch { /* ignore */ }
  }

  setMuted(m) {
    this.muted = m;
    this.storage.setMuted(m);
    if (m) this.stopMusic();
  }
  toggleMuted() { this.setMuted(!this.muted); return this.muted; }

  _tone(freq, durationMs, type = "square", gain = 0.15) {
    if (this.muted || !this.ctx) return;
    try {
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(gain, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + durationMs / 1000);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + durationMs / 1000);
    } catch { /* ignore */ }
  }

  jump() { this._tone(660, 120, "square", 0.12); }
  collect() { this._tone(880, 90); setTimeout(() => this._tone(1175, 140), 90); }
  die() { this._tone(220, 250, "sawtooth", 0.18); }

  // Simple looping melody using setInterval-driven tones.
  startMusic() {
    if (this.muted || !this.ctx || this._musicTimer) return;
    const notes = [523, 587, 659, 587, 523, 659, 784, 659];
    let i = 0;
    this._musicTimer = setInterval(() => {
      if (this.muted) return;
      this._tone(notes[i % notes.length], 180, "triangle", 0.05);
      i += 1;
    }, 320);
  }
  stopMusic() {
    if (this._musicTimer) { clearInterval(this._musicTimer); this._musicTimer = null; }
  }
}
