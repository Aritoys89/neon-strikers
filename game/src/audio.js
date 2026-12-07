// NEON STRIKERS — every sound is synthesised live with WebAudio.
// No audio files ship in the game, so there is nothing to download.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function unlock() {
    if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function tone({ freq, freqEnd, duration, type = 'sine', volume = 0.3, delay = 0 }) {
    if (muted || !ensure()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + duration);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  }

  function noiseBurst({ duration, volume = 0.3, delay = 0, lowpass = 1200 }) {
    if (muted || !ensure()) return;
    const t0 = ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    unlock,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    kick(power = 1) {
      noiseBurst({ duration: 0.08, volume: 0.25 + 0.2 * power, lowpass: 900 });
      tone({ freq: 160, freqEnd: 55, duration: 0.12, type: 'sine', volume: 0.4 });
    },
    superKick() {
      tone({ freq: 90, freqEnd: 28, duration: 0.35, type: 'sawtooth', volume: 0.35 });
      noiseBurst({ duration: 0.3, volume: 0.4, lowpass: 2400 });
      tone({ freq: 880, freqEnd: 1760, duration: 0.22, type: 'sine', volume: 0.12, delay: 0.02 });
    },
    pass() {
      tone({ freq: 420, freqEnd: 640, duration: 0.08, type: 'triangle', volume: 0.18 });
    },
    bounce() {
      tone({ freq: 220, freqEnd: 140, duration: 0.07, type: 'sine', volume: 0.12 });
    },
    whistle(times = 1) {
      for (let i = 0; i < times; i++) {
        tone({ freq: 2350, duration: 0.22, type: 'square', volume: 0.08, delay: i * 0.3 });
        tone({ freq: 2450, duration: 0.22, type: 'square', volume: 0.06, delay: i * 0.3 });
      }
    },
    goalCheer() {
      // A rising crowd swell, then a little four-note jingle.
      noiseBurst({ duration: 1.6, volume: 0.5, lowpass: 3000 });
      noiseBurst({ duration: 1.2, volume: 0.3, lowpass: 1800, delay: 0.25 });
      [523, 659, 784, 1047].forEach((freq, i) => {
        tone({ freq, duration: 0.22, type: 'triangle', volume: 0.2, delay: 0.15 + i * 0.13 });
      });
    },
    fullTime() {
      [392, 523, 659].forEach((freq, i) => {
        tone({ freq, duration: 0.3, type: 'triangle', volume: 0.2, delay: i * 0.18 });
      });
      this.whistle(3);
    },
  };
}
