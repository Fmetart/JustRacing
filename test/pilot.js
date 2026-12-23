// A repeatable test driver: only steering, throttle and brake inputs. No teleporting.
window.beginTest = () => {
  const { sim } = testGame,
    step = sim.step.bind(sim);
  let substep = 0;
  sim.step = (dt) => {
    if (sim.mode === 'race' && substep++ % 6 === 0) {
      const d = sim.d,
        route = sim.route,
        len = sim.progress,
        g = route.gates[sim.gate],
        p = route.at(len + Math.max(7, Math.abs(d.v) * 0.55));
      const face = Math.atan2(d.x - p.x, d.z - p.z);
      let angle = Math.atan2(Math.sin(face - d.angle), Math.cos(face - d.angle));
      let limit = 28;
      for (let k = 1; k < 62; k += 3) {
        if (route.at(len + k).curve && len + k < route.length - 1) {
          limit = Math.min(limit, Math.sqrt(80 + 14 * (k - 1)));
          break;
        }
      }
      let keys = [];
      if (angle > 0.065) keys.push('KeyA');
      if (angle < -0.065) keys.push('KeyD');
      if (d.v < limit - 0.25) keys.push('KeyW');
      if (d.v > limit + 0.4) keys.push('KeyS');
      sim.keys = new Set(keys);
    }
    step(dt);
  };
  const deltas = [],
    scales = [];
  let prev = 0,
    first = 0;
  function frame(now) {
    if (sim.mode === 'race') {
      if (prev) {
        deltas.push(now - prev);
        scales.push(raceStats.scale);
      } else first = now;
      prev = now;
    }
    if (sim.mode === 'finished') {
      const sorted = deltas.slice().sort((a, b) => a - b),
        q = (p) => sorted[Math.floor(p * sorted.length)];
      window.report = {
        ...raceStats,
        course: sim.route.title,
        checkpoints: sim.gate,
        position: sim.place,
        clock: sim.elapsed,
        frames: deltas.length,
        seconds: (prev - first) / 1000,
        meanFPS: (1000 * deltas.length) / (prev - first),
        medianMs: q(0.5),
        p95Ms: q(0.95),
        p99Ms: q(0.99),
        slowFrames: deltas.filter((v) => v > 16.68).length,
        minimumScale: Math.min(...scales),
      };
    } else requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
};
