import { clamp, mix, lerpAngle, B, limit, random } from './util.js';
export const courses = [
  {
    title: 'Shinjuku Sprint',
    points: [
      [0, 42],
      [0, -112],
      [224, -112],
      [224, 112],
      [0, 112],
      [0, 42],
    ],
  },
  {
    title: 'Ginza Express',
    points: [
      [0, 42],
      [0, -224],
      [-224, -224],
      [-224, 112],
      [-112, 112],
      [-112, 224],
      [0, 224],
      [0, 42],
    ],
  },
  {
    title: 'Kanda Loop',
    points: [
      [0, 42],
      [0, 0],
      [112, 0],
      [112, -224],
      [224, -224],
      [224, 224],
      [-112, 224],
      [-112, 112],
      [0, 112],
      [0, 42],
    ],
  },
];
const dist = (a, b) => Math.hypot(b.x - a.x, b.z - a.z),
  damp = (a, b, s, dt) => mix(a, b, 1 - Math.exp(-s * dt)),
  pi = Math.PI;
export function course(k) {
  const raw = courses[k].points.map(([x, z]) => ({ x, z }));
  let path = [],
    gates = [],
    length = 0;
  function add(x, z, curve = false) {
    let prev = path.at(-1);
    if (prev) {
      if (x === prev.x && z === prev.z) return;
      length += Math.hypot(x - prev.x, z - prev.z);
      prev.angle = Math.atan2(prev.x - x, prev.z - z);
    }
    path.push({ x, z, d: length, curve });
  }
  let p = raw[0];
  add(p.x, p.z);
  for (let j = 1; j < raw.length; j++) {
    const a = raw[j - 1],
      b = raw[j],
      c = raw[j + 1],
      len = dist(a, b),
      dx = (b.x - a.x) / len,
      dz = (b.z - a.z) / len,
      r = c ? 12 : 0;
    const h = path.at(-1),
      x = b.x - dx * r,
      z = b.z - dz * r;
    let n = Math.ceil(Math.hypot(x - h.x, z - h.z));
    for (let i = 1; i <= n; i++) add(mix(h.x, x, i / n), mix(h.z, z, i / n));
    if (c) {
      const ex = (c.x - b.x) / dist(b, c),
        ez = (c.z - b.z) / dist(b, c);
      for (let i = 1; i <= 26; i++) {
        let t = i / 26;
        add(b.x - dx * r * (1 - t) ** 2 + ex * r * t * t, b.z - dz * r * (1 - t) ** 2 + ez * r * t * t, true);
      }
      gates.push({
        x: b.x + ex * 19,
        z: b.z + ez * 19,
        angle: Math.atan2(-ex, -ez),
        d: length + 7,
        corner: b,
        dir: dx * ez - dz * ex > 0 ? 'RIGHT' : 'LEFT',
      });
    } else gates.push({ x, z, angle: 0, d: length, corner: b, dir: 'FINISH' });
  }
  path.at(-1).angle = 0;
  function at(d) {
    let l = 0,
      h = path.length - 1;
    while (h - l > 1) {
      let i = (h + l) >> 1;
      if (path[i].d > d) h = i;
      else l = i;
    }
    let a = path[l],
      b = path[h],
      f = clamp((d - a.d) / (b.d - a.d));
    return {
      x: mix(a.x, b.x, f),
      z: mix(a.z, b.z, f),
      angle: lerpAngle(a.angle, b.angle, f),
      curve: a.curve,
    };
  }
  return { gates, path, length, at, title: courses[k].title };
}
function fresh() {
  return {
    x: -2.05,
    z: 42,
    v: 0,
    lateral: 0,
    angle: 0,
    yaw: 0,
    steer: 0,
    slip: 0,
    model: 0,
    gear: 1,
    rpm: 930,
    shift: 0,
    brake: false,
    pitch: 0,
    roll: 0,
    heave: 0,
    hv: 0,
    pv: 0,
    rv: 0,
    travel: 0,
    crash: 0,
    drift: 0,
    score: 0,
  };
}
function nearest(x) {
  return Math.round(x / B) * B;
}
export class Drive {
  constructor() {
    this.d = fresh();
    this.keys = new Set();
    this.time = 0;
    this.weather = { rain: 0.44, wet: 0.9, mode: 0 };
    this.setCourse(0);
    this.mode = 'roam';
    this.traffic = [];
    this.rivals = [];
    this.respawn = 0;
    let R = random(631);
    for (let i = -3; i <= 3; i++)
      for (let axis = 0; axis < 2; axis++)
        for (let s of [-1, 1])
          for (let j = 0; j < 5; j++) {
            const lane = j % 2 ? 6.1 : 2.04,
              coord = B * i + (axis ? -s : s) * lane,
              pos = -limit + ((j + 0.15 + R() * 0.58) * 2 * limit) / 5,
              ang = axis ? (-s * Math.PI) / 2 : s === 1 ? pi : 0;
            this.traffic.push({
              axis,
              s,
              coord,
              lane,
              x: axis ? pos : coord,
              z: axis ? coord : pos,
              angle: ang,
              v: 7 + R() * 4,
              cap: 9 + R() * 8,
              id: this.traffic.length,
              wait: 0,
            });
          }
    // Stagger the opening traffic flow so the player has a clear lane.
    let cars = this.traffic.filter((c) => !c.axis && Math.abs(c.coord) < 8);
    for (const a of cars) if (a.z > 5 && a.z < 90) a.z = -32 - (a.id % 3) * 13;
    Object.assign(
      cars.find((c) => c.coord < -5 && c.z < 0),
      { z: 29, v: 8, cap: 10 },
    );
    Object.assign(
      cars.find((c) => c.coord > 0 && c.z < 0),
      { z: -16, v: 10, cap: 11 },
    );
  }
  setCourse(i) {
    this.index = i;
    this.route = course(i);
    // A street race closes its junctions, not the entire city. Approach roads
    // outside the closure keep their live traffic and pedestrians.
    this.closed = this.route.path.filter((_, n) => n % 5 === 0);
    this.gate = 0;
    this.progress = 0;
    this.elapsed = 0;
    this.place = 1;
  }
  reset(start = false) {
    const d = this.d;
    let pos;
    if (start) pos = { x: -2.05, z: 42, angle: 0 };
    else if (this.mode === 'race')
      pos = this.gate ? this.route.gates[this.gate - 1] : { x: -2.05, z: 42, angle: 0 };
    else {
      let a = Math.round(d.angle / (pi / 2));
      if (Math.abs(d.x - nearest(d.x)) > 8 && !(a % 2)) a++;
      if (Math.abs(d.z - nearest(d.z)) > 8 && a % 2) a++;
      let angle = (a * pi) / 2;
      pos = {
        angle,
        x: a % 2 ? d.x : nearest(d.x) - Math.cos(angle) * 2.05,
        z: a % 2 ? nearest(d.z) + Math.sin(angle) * 2.05 : d.z,
      };
    }
    Object.assign(d, fresh(), { x: pos.x, z: pos.z, angle: pos.angle, model: d.model, score: d.score });
    this.respawn = 1.5;
  }
  start() {
    this.setCourse(this.index);
    this.reset(true);
    this.mode = 'count';
    this.place = 4;
    this.count = 3.12;
    this.rivals = [
      { dist: 6, lane: -5.4, v: 0, skill: 0.84 },
      { dist: 11, lane: 0.58, v: 0, skill: 0.74 },
      { dist: 16, lane: 4.65, v: 0, skill: 0.68 },
    ];
    for (let r of this.rivals) {
      this.driveAI(r, 0);
    }
    for (let t of this.traffic) {
      t.blocks = this.closed
        .filter((p) => Math.abs((t.axis ? p.z : p.x) - t.coord) < 11)
        .map((p) => (t.axis ? p.x : p.z));
      t.hidden = t.blocks.some((n) => Math.abs((t.axis ? t.x : t.z) - n) < 14);
    }
  }
  quit() {
    for (let c of this.traffic) c.hidden = false;
    this.mode = 'roam';
    this.rivals = [];
    this.setCourse(this.index);
  }
  driveAI(r, dt) {
    const a = this.route.at(r.dist),
      ahead = this.route.at(r.dist + clamp((r.v * r.v) / 20, 13, 65));
    let goal = 41 * r.skill;
    if (a.curve || ahead.curve || Math.abs(ahead.angle - a.angle) > 0.1) goal = 11.2 * r.skill;
    let targetLane = r.lane * (a.curve ? 0.61 : 1);
    for (const t of [...this.rivals, this.d]) {
      if (t === r || t.done) continue;
      const dx = t.x - a.x,
        dz = t.z - a.z,
        f = -dx * Math.sin(a.angle) - dz * Math.cos(a.angle),
        side = dx * Math.cos(a.angle) - dz * Math.sin(a.angle);
      if (f > 1 && f < 17 && Math.abs(side - targetLane) < 2.2) {
        targetLane = side < 0 ? 1.3 : -2.4;
        if (f < 6) goal = Math.min(goal, Math.max(4, Math.abs(t.v) * 0.88));
      }
    }
    r.offset = damp(r.offset ?? r.lane, targetLane, 3, dt);
    r.v += clamp(goal - r.v, -13 * dt, 6.6 * r.skill * dt);
    r.dist += r.v * dt;
    r.x = a.x + Math.cos(a.angle) * r.offset;
    r.z = a.z - Math.sin(a.angle) * r.offset;
    r.angle = a.angle;
    r.done = r.dist >= this.route.length;
  }
  step(dt) {
    this.time += dt;
    this.respawn -= dt;
    const d = this.d,
      W = this.weather;
    const auto = 0.46 + 0.42 * Math.sin(this.time * 0.038) * Math.cos(this.time * 0.013);
    W.rain = damp(W.rain, [auto, 0, 1][W.mode], 0.77, dt);
    W.wet = damp(W.wet, W.mode === 1 ? 0.03 : 0.67 + W.rain * 0.33, 0.45, dt);
    if (this.mode === 'count') {
      this.count -= dt;
      if (this.count <= 0) {
        this.mode = 'race';
        this.elapsed = 0;
      }
    }
    if (this.mode === 'race') {
      this.elapsed += dt;
      for (let r of this.rivals) if (!r.done) this.driveAI(r, dt);
    }
    for (let c of this.traffic) {
      let z = c.axis ? 'x' : 'z',
        s = c.s,
        a = c[z] * s,
        rem = (B - (((a % B) + B) % B)) % B;
      let red = Math.floor(this.time / 13) % 2 !== c.axis;
      if (c.hidden) continue;
      let target =
        red && rem > 9 && rem < 48 ? Math.min(c.cap, Math.sqrt(9 * Math.max(0, rem - 13.5))) : c.cap;
      if (this.mode !== 'roam')
        for (const k of c.blocks) {
          let reach = (k - c[z]) * s;
          if (reach > 0 && reach < 46) target = Math.min(target, Math.sqrt(10 * Math.max(0, reach - 15)));
        }
      if (Math.abs(c[z]) < 8.7) target = Math.max(5.6, target);
      if (this.mode === 'roam' && c.axis && Math.abs(c.coord) < 9 && this.time < 7 && c[z] * s < -12)
        target = Math.min(target, Math.sqrt(12 * Math.max(0, -c[z] * s - 16)));
      for (let j = c.id - (c.id % 5); j < c.id - (c.id % 5) + 5; j++) {
        let car = this.traffic[j];
        if (car.hidden || c.lane !== car.lane) continue;
        let diff = (car[z] - c[z]) * s;
        if (diff > 0 && diff < 22) target = Math.min(target, Math.max(0, (diff - 6) * 1.7));
      }
      if (
        Math.abs((c.axis ? d.z : d.x) - c.coord) < 1.8 &&
        Math.abs(d[z] - c[z]) > 3.85 &&
        (d[z] - c[z]) * s > 0 &&
        (d[z] - c[z]) * s < 15
      )
        target = Math.min(target, Math.max(0, ((d[z] - c[z]) * s - 5) * 1.07));
      c.v += clamp(target - c.v, -10 * dt, 2.7 * dt);
      c[z] += s * c.v * dt;
      if (c[z] * s > limit + 30) c[z] = (-limit - 30) * s;
    }
    const key = (...k) => k.some((n) => this.keys.has(n)),
      lock = this.mode === 'count' || this.mode === 'finished';
    let gas = !lock && key('KeyW', 'ArrowUp'),
      reverse = !lock && key('KeyS', 'ArrowDown'),
      hand = !lock && key('Space'),
      turn = lock ? 0 : +key('KeyA', 'ArrowLeft') - key('KeyD', 'ArrowRight');
    const v = d.v,
      speed = Math.abs(v),
      sign = Math.sign(v),
      v0 = d.lateral,
      braking = (gas && v < -0.45) || (reverse && v > 0.45) || lock;
    d.brake = braking || hand;
    let steerLim = 0.565 / (1 + 0.00195 * speed * speed);
    if (hand) steerLim *= 1.48;
    d.steer = damp(d.steer, turn * steerLim, turn ? 8.7 : 12.2, dt);
    const ratios = [0, 429, 289, 213, 167, 135, 109];
    d.shift = Math.max(0, d.shift - dt);
    let rpm = speed * ratios[d.gear];
    if (!d.shift) {
      if (rpm > 7330 && d.gear < 6) {
        d.gear++;
        d.shift = 0.147;
      } else if (rpm < 3550 && d.gear > 1) {
        d.gear--;
        d.shift = 0.103;
      }
    }
    d.rpm = damp(
      d.rpm,
      clamp(
        Math.max(
          930 + Math.sin(this.time * 15) * 23,
          speed * ratios[d.gear],
          gas && speed < 6 ? 2700 : 0,
          hand ? 4200 : 0,
        ),
        820,
        7950,
      ),
      17,
      dt,
    );
    let drive = braking ? 0 : gas ? 1 : reverse ? -1 : 0;
    // Two-axle bicycle model, saturating lateral tyre forces and longitudinal weight transfer.
    let grip = (d.model ? 12.7 : 13.38) * (1 - 0.204 * W.wet),
      mass = d.model ? 1320 : 1480,
      front = 1.24,
      rear = 1.49;
    let af = Math.atan2(v0 - front * d.yaw, Math.max(3, speed)) + d.steer * sign,
      ar = Math.atan2(v0 + rear * d.yaw, Math.max(3, speed));
    let load = clamp(0.546 - (d.ax || 0) * 0.011, 0.42, 0.69),
      F = -Math.tanh(af * 11) * mass * grip * load,
      G = -Math.tanh(ar * 11) * mass * grip * (1 - load) * (hand ? 0.28 : 1);
    let ax =
      drive * (drive === 1 ? Math.min(d.model ? 7.65 : 8.5, 335 / (speed + 9)) : 4.8) * (d.shift ? 0.21 : 1) -
      sign * (0.24 + 0.00236 * speed * speed + (!drive ? 0.81 : 0));
    if (braking || hand) ax -= sign * (braking ? grip * 1.18 : 4.65);
    const lat = (F + G) / mass;
    let yaw = d.yaw + ((rear * G - front * F) / (mass * 1.36) - d.yaw * (hand ? 0.32 : 1.08)) * dt;
    const balance = clamp((speed - 4.5) / 7.8);
    d.yaw = clamp(mix((Math.tan(d.steer) * v) / 2.73, yaw, balance), -1.56, 1.56);
    d.lateral = clamp(mix(0.45 * d.yaw, v0 + (lat + v * d.yaw) * dt, balance), -speed * 0.72, speed * 0.72);
    if (!hand && Math.abs(ar) > 0.16) {
      d.yaw *= 1 - dt * 3.4;
      d.lateral *= 1 - dt * 2.54;
    }
    d.v = clamp(v + (ax - v0 * d.yaw) * dt, -13, 77);
    if ((sign * d.v < 0 && !drive) || lock || (!drive && speed < 0.055)) d.v = 0;
    d.ax = (d.v - v) / dt;
    d.angle += d.yaw * dt;
    const si = Math.sin(d.angle),
      co = Math.cos(d.angle);
    d.x += (-si * d.v + co * d.lateral) * dt;
    d.z += (-co * d.v - si * d.lateral) * dt;
    d.travel += Math.abs(d.v) * dt;
    d.slip = Math.abs(ar) + (hand && speed > 4 ? 0.23 : 0);
    if (d.slip > 0.14 && speed > 6) {
      d.drift += d.slip * speed * dt * 30;
      d.combo = 0.84;
    } else if (d.combo > 0) {
      d.combo -= dt;
      if (d.combo <= 0) {
        d.score += Math.round(d.drift);
        d.drift = 0;
      }
    }
    // Two contact discs cover the nose and tail. Project them out of every neighbouring block and remove inward momentum.
    d.crash = Math.max(0, d.crash - dt * 3.5);
    const impact = (nx, nz, depth, other = 0) => {
      d.x += nx * depth;
      d.z += nz * depth;
      let nf = -nx * si - nz * co,
        ns = nx * co - nz * si;
      let vn = d.v * nf + d.lateral * ns - other;
      if (vn < -0.05) {
        d.v -= vn * nf * 1.18;
        d.lateral -= vn * ns * 1.18;
        d.v *= 0.965;
        d.yaw *= 0.58;
        if (vn < -2) {
          d.crash = clamp(-vn / 21);
          d.drift = 0;
          d.hv = 0.72 * d.crash;
        }
      }
    };
    for (let off of [-1.29, 1.29]) {
      let x = d.x + si * off,
        z = d.z + co * off,
        cx = (Math.floor(x / B) + 0.5) * B,
        cz = (Math.floor(z / B) + 0.5) * B;
      const xx = x - clamp(x, cx - 47.52, cx + 47.52),
        zz = z - clamp(z, cz - 47.52, cz + 47.52),
        l = Math.hypot(xx, zz);
      if (l < 1.01 && l > 0.0001) impact(xx / l, zz / l, 1.01 - l);
      for (let k of [-1, 1]) {
        if (x * k > limit + 7.5) impact(-k, 0, x * k - limit - 7.5);
        if (z * k > limit + 7.5) impact(0, -k, z * k - limit - 7.5);
      }
      if (this.respawn < 0 && !lock)
        for (let list of [this.traffic, this.rivals])
          for (let car of list) {
            if (car.hidden || car.done || Math.abs(car.x - x) > 4 || Math.abs(car.z - z) > 4) continue;
            let ss = Math.sin(car.angle),
              cc = Math.cos(car.angle),
              f = clamp((x - car.x) * ss + (z - car.z) * cc, -1.27, 1.27),
              dx = x - car.x - f * ss,
              dz = z - car.z - f * cc,
              ll = Math.hypot(dx, dz);
            if (ll < 1.88 && ll > 0.001) {
              let normal = -(dx * ss + dz * cc) / ll;
              impact(dx / ll, dz / ll, 1.88 - ll, clamp(car.v * normal, -42, 9));
              if (list === this.traffic) car.v = Math.max(2.75, car.v * 0.99);
              else if (normal < -0.75) car.v += Math.max(0, d.v - car.v) * 0.24;
            }
          }
    }
    // Spring-damper suspension response around the centre of mass.
    for (let [k, h, goal] of [
      ['pitch', 'pv', clamp(d.ax * 0.0034, -0.044, 0.029)],
      ['roll', 'rv', -lat * 0.0042],
      ['heave', 'hv', Math.sin(d.travel * 1.47) * 0.009 * clamp(speed * 0.19)],
    ]) {
      d[h] += ((goal - d[k]) * 126 - 16 * d[h]) * dt;
      d[k] += d[h] * dt;
    }
    if (this.mode === 'race') {
      const { path, gates, length } = this.route,
        g = gates[this.gate];
      let best = Infinity;
      for (let p of path) {
        if (p.d > g.d + 3 || p.d < (gates[this.gate - 1]?.d || 0) - 18) continue;
        let v = (p.x - d.x) ** 2 + (p.z - d.z) ** 2;
        if (v < best) {
          best = v;
          this.progress = p.d;
        }
      }
      this.place = 1 + this.rivals.filter((r) => r.dist > this.progress).length;
      if (
        dist(g, d) < 8.32 &&
        Math.abs((d.x - g.x) * Math.sin(g.angle) + (d.z - g.z) * Math.cos(g.angle)) < 1.18
      ) {
        this.gate++;
        if (this.gate === gates.length) {
          this.progress = length;
          this.place = 1 + this.rivals.filter((r) => r.done).length;
          this.mode = 'finished';
          d.v = d.lateral = d.yaw = 0;
          d.steer = 0;
        }
      }
    }
  }
}
