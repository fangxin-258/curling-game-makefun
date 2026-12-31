// Northlight Curling Club — rink sounds, synthesised with WebAudio.
// No audio files: granite rumble, the clack of a take-out, broom swish and
// a soft chime when an end is scored. Everything starts on first input,
// as browsers require, and M or the SOUND button silences it.

export class RinkAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.slideGain = null;
  }

  ensureStarted() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.ctx = new AudioCtor();

    // Looping filtered noise is the stone's rumble; its gain follows speed.
    const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buffer;

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    this.slideGain = this.ctx.createGain();
    this.slideGain.gain.value = 0;
    source.connect(filter).connect(this.slideGain).connect(this.ctx.destination);
    source.start();
  }

  setSlideLevel(speed, sweeping) {
    if (!this.ctx || !this.slideGain) return;
    const level = this.muted ? 0 : Math.min(0.16, speed / 3200) + (sweeping ? 0.05 : 0);
    this.slideGain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.08);
  }

  clack(strength) {
    if (!this.ctx || this.muted || strength <= 0.02) return;
    const now = this.ctx.currentTime;
    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1900;
    filter.Q.value = 2.2;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.5 * strength, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    source.connect(filter).connect(gain).connect(this.ctx.destination);
    source.start(now, Math.random() * 0.5, 0.16);

    const knock = this.ctx.createOscillator();
    knock.frequency.value = 210;
    const knockGain = this.ctx.createGain();
    knockGain.gain.setValueAtTime(0.18 * strength, now);
    knockGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    knock.connect(knockGain).connect(this.ctx.destination);
    knock.start(now);
    knock.stop(now + 0.12);
  }

  chime(good) {
    if (!this.ctx || this.muted) return;
    const notes = good ? [523.25, 659.25, 783.99] : [392, 329.63];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const gain = this.ctx.createGain();
      const start = this.ctx.currentTime + i * 0.13;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.14, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.7);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 0.75);
    });
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.setSlideLevel(0, false);
    return this.muted;
  }
}
