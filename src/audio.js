// Procedural Web Audio API synthesizer — zero copyrighted audio assets.
export class AudioManager {
  constructor() {
    this.context = null;
    this.masterGain = null;
    this.musicTimer = null;
    this.musicStep = 0;

    try {
      this.muted = localStorage.getItem("potion-runner-muted") === "true";
      const savedVol = Number(localStorage.getItem("potion-runner-volume"));
      this.volume = Number.isFinite(savedVol) && savedVol >= 0 && savedVol <= 1 ? savedVol : 0.45;
    } catch {
      this.muted = false;
      this.volume = 0.45;
    }
  }

  ensureContext() {
    if (!this.context) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.context = new AudioCtx();
      this.masterGain = this.context.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.context.destination);
    }
    if (this.context.state === "suspended") {
      this.context.resume().catch(() => {});
    }
    return true;
  }

  setVolume(value) {
    this.volume = Math.max(0, Math.min(1, value));
    if (this.masterGain) {
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
    }
    try {
      localStorage.setItem("potion-runner-volume", String(this.volume));
    } catch {
      // Ignore storage errors in restricted environments.
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain) {
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
    }
    try {
      localStorage.setItem("potion-runner-muted", String(this.muted));
    } catch {
      // Ignore storage errors in restricted environments.
    }
  }

  playTone(freq, duration, type = "sine", gainLevel = 0.2, delay = 0, slideTo = null) {
    if (this.muted || this.volume <= 0 || !this.ensureContext()) return;
    const now = this.context.currentTime + delay;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainLevel, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playButton() {
    this.playTone(580, 0.08, "triangle", 0.14, 0, 720);
  }

  playPickup() {
    this.playTone(523.25, 0.11, "sine", 0.2, 0);
    this.playTone(783.99, 0.16, "triangle", 0.16, 0.07);
  }

  playCollision() {
    this.playTone(145, 0.1, "triangle", 0.18, 0, 68);
  }

  playDelivery() {
    this.playTone(440, 0.18, "sine", 0.18, 0);
    this.playTone(554.37, 0.2, "sine", 0.16, 0.08);
    this.playTone(659.25, 0.28, "triangle", 0.18, 0.16);
  }

  playLevelComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((note, i) => {
      this.playTone(note, 0.28, "triangle", 0.18, i * 0.11);
    });
  }

  playGameOver() {
    this.playTone(260, 0.2, "sawtooth", 0.12, 0, 180);
    this.playTone(170, 0.32, "sawtooth", 0.12, 0.16, 95);
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5];
    notes.forEach((note, i) => {
      this.playTone(note, 0.42, "triangle", 0.2, i * 0.12);
    });
  }

  startMusic() {
    if (this.musicTimer) return;
    const notes = [220, 261.63, 329.63, 392, 329.63, 261.63, 246.94, 293.66];
    this.musicTimer = window.setInterval(() => {
      if (this.muted || this.volume <= 0 || !this.context || this.context.state !== "running") return;
      const freq = notes[this.musicStep % notes.length];
      this.playTone(freq, 0.42, "sine", 0.055, 0);
      this.musicStep += 1;
    }, 520);
  }

  stopMusic() {
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
