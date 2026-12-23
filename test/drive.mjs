import assert from 'node:assert/strict';
import { Drive } from '../src/drive.js';
const dt = 1 / 120;
function run(sim, s, keys = []) {
  sim.keys = new Set(keys);
  for (let i = 0; i < Math.round(s / dt); i++) sim.step(dt);
}
let sim = new Drive();
sim.start();
run(sim, 3.15);
run(sim, 3.1, ['KeyW']);
assert(sim.d.v > 19, 'initial acceleration');
assert(sim.d.gear > 1, 'automatic transmission');
run(sim, 0.28, ['KeyD', 'Space']);
assert(sim.d.yaw < -0.24 && sim.d.drift > 0, 'right turn / handbrake');
sim.quit();
sim.reset(true);
run(sim, 1.1, ['KeyS']);
assert(sim.d.v < 0, 'reverse');
sim.traffic.length = 0;
Object.assign(sim.d, { angle: -Math.PI / 2, v: 20, x: 4, z: 33 });
run(sim, 0.32);
assert(sim.d.x < 7, 'curb collision');
sim.weather.mode = 1;
run(sim, 8);
assert(sim.weather.rain < 0.01 && sim.weather.wet < 0.065, 'drying');
sim.weather.mode = 2;
run(sim, 8);
assert(sim.weather.rain > 0.99 && sim.weather.wet > 0.93, 'storm');
console.log('Controls, shifting, drift, reverse, curb impact and weather passed');
for (let idx of [0, 1, 2]) {
  sim = new Drive();
  sim.setCourse(idx);
  sim.start();
  run(sim, 3.13);
  let crashes = 0;
  let gate = 0;
  for (let n = 0; n < 2200 && sim.mode === 'race'; n++) {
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
    run(sim, 0.05, keys);
    if (d.crash > 0.5) crashes++;
  }
  assert.equal(sim.mode, 'finished');
  assert.equal(sim.gate, sim.route.gates.length);
  assert(sim.rivals.some((r) => r.done));
  console.log(
    `${sim.route.title}: ${sim.gate} checkpoints, ${sim.elapsed.toFixed(2)}s, position ${sim.place}/4`,
  );
}
