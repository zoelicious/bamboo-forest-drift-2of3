// Bamboo Forest Drift — synthesized sound.
// No audio files: a WebAudio engine hum that follows speed, filtered
// noise for the drift skid, beeps for the countdown and a short fanfare
// at the finish. Everything starts on the first keypress, never before.

export function createAudio() {
  const audio = {
    ctx: null, master: null, engineOsc: null, engineGain: null,
    engineFilter: null, skidSrc: null, skidGain: null,
    muted: false, started: false,
  };

  function ensure() {
    if (audio.ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      audio.ctx = new AC();
      audio.master = audio.ctx.createGain();
      audio.master.gain.value = 0.5;
      audio.master.connect(audio.ctx.destination);
      // Engine: a sawtooth through a low-pass, pitch follows speed.
      audio.engineOsc = audio.ctx.createOscillator();
      audio.engineOsc.type = 'sawtooth';
      audio.engineOsc.frequency.value = 55;
      audio.engineFilter = audio.ctx.createBiquadFilter();
      audio.engineFilter.type = 'lowpass';
      audio.engineFilter.frequency.value = 620;
      audio.engineGain = audio.ctx.createGain();
      audio.engineGain.gain.value = 0;
      audio.engineOsc.connect(audio.engineFilter);
      audio.engineFilter.connect(audio.engineGain);
      audio.engineGain.connect(audio.master);
      audio.engineOsc.start();
      // Skid: looped white noise through a band-pass.
      const len = audio.ctx.sampleRate;
      const buf = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      audio.skidSrc = audio.ctx.createBufferSource();
      audio.skidSrc.buffer = buf;
      audio.skidSrc.loop = true;
      const bp = audio.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 900;
      bp.Q.value = 0.8;
      audio.skidGain = audio.ctx.createGain();
      audio.skidGain.gain.value = 0;
      audio.skidSrc.connect(bp);
      bp.connect(audio.skidGain);
      audio.skidGain.connect(audio.master);
      audio.skidSrc.start();
      audio.started = true;
      return true;
    } catch (err) {
      audio.ctx = null;
      return false;
    }
  }

  audio.unlock = () => {
    if (ensure() && audio.ctx.state === 'suspended') audio.ctx.resume();
  };

  audio.setEngine = (speed01, drifting, racing) => {
    if (!audio.ctx || audio.muted) return;
    const t = audio.ctx.currentTime;
    const target = racing ? 0.05 + speed01 * 0.11 : 0;
    audio.engineGain.gain.setTargetAtTime(target, t, 0.08);
    audio.engineOsc.frequency.setTargetAtTime(52 + speed01 * 165, t, 0.06);
    audio.engineFilter.frequency.setTargetAtTime(480 + speed01 * 1500, t, 0.1);
    audio.skidGain.gain.setTargetAtTime(drifting ? 0.12 : 0, t, 0.05);
  };

  audio.beep = (freq, dur) => {
    if (!ensure() || audio.muted) return;
    const t = audio.ctx.currentTime;
    const o = audio.ctx.createOscillator();
    const g = audio.ctx.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.35, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(audio.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  };

  audio.countBeep = (label) => {
    if (label === 'GO!') { audio.beep(880, 0.5); audio.beep(1320, 0.35); }
    else if (label) audio.beep(440, 0.18);
  };

  audio.fanfare = () => {
    if (!ensure() || audio.muted) return;
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => audio.beep(f, 0.4), i * 130);
    });
  };

  audio.setMuted = (m) => {
    audio.muted = m;
    if (audio.master) audio.master.gain.value = m ? 0 : 0.5;
  };

  return audio;
}
