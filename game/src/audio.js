// Gobble Run — every sound is synthesized with WebAudio.
// One job: small named effects (a gobble, a flap, a pickup chirp, an alarm)
// built from oscillators and noise, with no audio files anywhere.
// Audio only starts after the player's first gesture, as browsers require.

export class SoundBank {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
  }

  // Create the context lazily, on the first user gesture.
  ensure() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.context.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  _tone({ freq = 440, freqEnd = null, type = 'sine', dur = 0.12, vol = 0.5, delay = 0 }) {
    if (!this.context || this.muted) return;
    const t0 = this.context.currentTime + delay;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  _noise({ dur = 0.15, vol = 0.4, delay = 0, lowpass = 1200 }) {
    if (!this.context || this.muted) return;
    const t0 = this.context.currentTime + delay;
    const length = Math.max(1, Math.floor(this.context.sampleRate * dur));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(t0);
  }

  click() {
    this._tone({ freq: 660, dur: 0.06, type: 'triangle', vol: 0.35 });
  }

  jump() {
    this._tone({ freq: 300, freqEnd: 620, type: 'triangle', dur: 0.14, vol: 0.4 });
  }

  flap() {
    this._noise({ dur: 0.09, vol: 0.25, lowpass: 2400 });
    this._tone({ freq: 420, freqEnd: 700, type: 'sine', dur: 0.1, vol: 0.25 });
  }

  pickup() {
    this._tone({ freq: 880, dur: 0.07, type: 'sine', vol: 0.45 });
    this._tone({ freq: 1320, dur: 0.1, type: 'sine', vol: 0.45, delay: 0.06 });
  }

  golden() {
    this._tone({ freq: 1046, dur: 0.08, type: 'triangle', vol: 0.45 });
    this._tone({ freq: 1318, dur: 0.08, type: 'triangle', vol: 0.45, delay: 0.07 });
    this._tone({ freq: 1568, dur: 0.14, type: 'triangle', vol: 0.45, delay: 0.14 });
  }

  stumble() {
    this._noise({ dur: 0.18, vol: 0.5, lowpass: 700 });
    this._tone({ freq: 160, freqEnd: 70, type: 'sawtooth', dur: 0.2, vol: 0.35 });
  }

  // Two-tone "he sees you!" alarm.
  spotted() {
    this._tone({ freq: 520, dur: 0.11, type: 'square', vol: 0.22 });
    this._tone({ freq: 392, dur: 0.16, type: 'square', vol: 0.22, delay: 0.12 });
  }

  caught() {
    this._tone({ freq: 392, freqEnd: 98, type: 'sawtooth', dur: 0.5, vol: 0.4 });
    this._noise({ dur: 0.3, vol: 0.3, lowpass: 500, delay: 0.05 });
  }

  // The turkey's own war-cry: three wobbling low honks.
  gobble() {
    for (let i = 0; i < 3; i += 1) {
      this._tone({ freq: 220, freqEnd: 150, type: 'square', dur: 0.11, vol: 0.2, delay: i * 0.13 });
      this._tone({ freq: 330, freqEnd: 210, type: 'square', dur: 0.08, vol: 0.12, delay: i * 0.13 + 0.03 });
    }
  }

  stage() {
    this._tone({ freq: 523, dur: 0.1, type: 'triangle', vol: 0.35 });
    this._tone({ freq: 659, dur: 0.1, type: 'triangle', vol: 0.35, delay: 0.09 });
    this._tone({ freq: 784, dur: 0.18, type: 'triangle', vol: 0.35, delay: 0.18 });
  }

  win() {
    const notes = [523, 659, 784, 1046, 784, 1046];
    notes.forEach((freq, i) => {
      this._tone({ freq, dur: 0.16, type: 'triangle', vol: 0.4, delay: i * 0.12 });
    });
  }
}
