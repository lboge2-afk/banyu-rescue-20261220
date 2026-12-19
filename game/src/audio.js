// WebAudio engine + wind + beacon chime, generated, no assets.
export function makeAudio() {
  let ctx = null, osc = null, gain = null, windGain = null;
  function start() {
    if (ctx) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      osc = ctx.createOscillator(); gain = ctx.createGain();
      osc.type = 'sawtooth'; gain.gain.value = 0;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
      osc.connect(lp).connect(gain).connect(ctx.destination); osc.start();
      const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const wind = ctx.createBufferSource(); wind.buffer = buf; wind.loop = true;
      const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 640;
      windGain = ctx.createGain(); windGain.gain.value = 0.012;
      wind.connect(filter).connect(windGain).connect(ctx.destination); wind.start();
    } catch { ctx = null; }
  }
  addEventListener('pointerdown', start, { once: true });
  addEventListener('keydown', start, { once: true });
  return {
    update(g) {
      if (!ctx) return;
      osc.frequency.value = 58 + g.throttle * 74;
      gain.gain.value = 0.012 + g.throttle * 0.03;
      windGain.gain.value = 0.006 + g.speed / 5200;
    },
  };
}
