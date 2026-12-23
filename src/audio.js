// No samples: periodic pressure pulses, subharmonic vibration, drivetrain whine,
// gravel, brake squeal and rain are all generated locally.
export class AudioEngine {
  constructor() {
    this.on = false;
    this.ctx = null;
    this.parts = [];
  }
  enable() {
    if (!this.ctx) {
      const c = (this.ctx = new AudioContext()),
        master = (this.master = c.createGain()),
        lim = c.createDynamicsCompressor();
      master.connect(lim).connect(c.destination);
      lim.threshold.value = -13;
      lim.ratio.value = 8;
      let wave = c.createPeriodicWave(
        new Float32Array(14),
        new Float32Array([0, 1, 0.48, 0.28, 0.36, 0.21, 0.18, 0.1, 0.16, 0.04, 0.04, 0.06, 0.02, 0.03]),
      );
      for (let i = 0; i < 5; i++) {
        let osc = c.createOscillator(),
          gain = c.createGain();
        gain.gain.value = 0;
        if (i < 3) osc.setPeriodicWave(wave);
        else osc.type = 'sine';
        osc.connect(gain).connect(master);
        osc.start();
        this.parts.push([osc, gain]);
      }
      const buf = c.createBuffer(1, c.sampleRate * 3, c.sampleRate),
        raw = buf.getChannelData(0);
      for (let i = 0; i < raw.length; i++) raw[i] = Math.random() * 2 - 1;
      for (let freq of [2500, 460, 1400, 115]) {
        const src = c.createBufferSource(),
          f = c.createBiquadFilter(),
          g = c.createGain();
        src.buffer = buf;
        src.loop = true;
        f.frequency.value = freq;
        f.type = 'lowpass';
        g.gain.value = 0;
        src.connect(f).connect(g).connect(master);
        src.start();
        this.parts.push([f, g]);
      }
    }
    this.on = true;
    this.ctx.resume();
    this.master.gain.setTargetAtTime(0.75, this.ctx.currentTime, 0.06);
  }
  mute() {
    this.on = false;
    if (this.ctx) this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
  }
  update(sim, paused) {
    if (!this.on) return;
    let d = sim.d,
      c = this.ctx,
      t = c.currentTime,
      f = d.rpm / 60,
      rate = Math.min(1, Math.abs(d.v) / 42),
      gas = sim.keys.has('KeyW') || sim.keys.has('ArrowUp'),
      power = (gas ? 0.207 : 0.089) * (d.shift ? 0.53 : 1);
    let skid = Math.min(1, Math.max(0, d.slip - 0.12) * 2.2) * Math.min(1, rate * 4);
    let hz = [
        f * 0.993,
        f * (d.model ? 2 : 3),
        f * 3.031,
        640 + f * 1.2,
        330 + rate * 784,
        3500,
        240 + rate * 1240,
        1750 + skid * 800,
        187,
      ],
      vol = [
        power * 0.62,
        power * 0.95,
        power * 0.31,
        skid * 0.032,
        rate * 0.009,
        sim.weather.rain * 0.049,
        rate * 0.178,
        skid * 0.19,
        d.crash * d.crash * 0.83,
      ];
    this.parts.forEach(([o, g], i) => {
      o.frequency.setTargetAtTime(hz[i], t, 0.027);
      g.gain.setTargetAtTime(paused ? 0 : vol[i], t, 0.034);
    });
  }
}
