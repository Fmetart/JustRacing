import * as T from 'three/webgpu';
import { Batch, clamp, random, B, fadeTex, canvasTex } from './util';
const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
const black = 0x101420,
  glass = 0x192239;
function trafficMesh(color, index) {
  let b = new Batch(),
    taxi = index === 2 || index === 4,
    race = index > 4;
  // Faceted low distance body panels, luminous marker lights, tyres, and undertray.
  const shell = [
    [-2.25, 0.75, 0.54],
    [-2.04, 0.906, 0.716],
    [-1.34, 0.92, 0.796],
    [-0.88, 0.905, 0.833],
    [0.754, 0.917, 0.86],
    [1.59, 0.94, 0.858],
    [2.13, 0.863, 0.82],
    [2.23, 0.768, 0.663],
  ];
  for (let i = 1; i < shell.length; i++) {
    let [z, w, h] = shell[i - 1],
      [r, v, l] = shell[i];
    b.quad(
      [
        [-w, h, z],
        [w, h, z],
        [v, l, r],
        [-v, l, r],
      ],
      color,
      null,
      0,
      0.93,
    );
    for (let s of [-1, 1])
      b.quad(
        [
          [s * w, h, z],
          [s * v, l, r],
          [s * (v - 0.017), 0.192, r],
          [s * (w - 0.017), 0.192, z],
        ],
        color,
        null,
        0,
        s > 0 ? 0.53 : 0.42,
      );
  }
  b.box(0, 0.16, 0, 1.565, 0.505, 4.475, color, 0.52);
  b.box(0, 0.145, 0, 1.7, 0.114, 4.36, black);
  let y = race ? 1.247 : taxi ? 1.548 : 1.425,
    rear = taxi ? 0.913 : 0.631,
    front = race ? -0.11 : -0.416;
  b.box(0, y - 0.076, (front + rear) / 2, 1.39, 0.085, rear - front, color, 1.14);
  for (let s of [-1, 1]) {
    let a = [s * 0.847, 0.811, -1.11],
      c = [s * 0.691, y, front],
      d = [s * 0.693, y, rear],
      e = [s * 0.84, 0.833, 1.476];
    b.quad([a, c, d, e], glass);
    b.beam(a, c, 0.039, color);
    b.beam(d, e, 0.067, color);
    b.beam(a, e, 0.029, 0x72768c);
    b.beam([s * 0.84, 0.835, 0.24], [s * 0.693, y, 0.24], 0.052, black);
    let f = s < 0 ? front : rear,
      g = s < 0 ? -1.11 : 1.476;
    b.quad(
      [
        [-0.847, 0.827, g],
        [0.847, 0.827, g],
        [0.69, y, f],
        [-0.69, y, f],
      ],
      s < 0 ? 0x283047 : 0x22273c,
    );
    b.box(s * 0.961, 0.906, -0.742, 0.205, 0.098, 0.144, color);
    b.box(s * 0.916, 0.598, -0.06, 0.024, 0.04, 0.184, 0x907c78);
    if (taxi) b.box(s * 0.926, 0.591, 0, 0.019, 0.105, 3.49, 0xffc841);
    for (let z of [-1.374, 1.379]) {
      for (let j = 0; j < 16; j++) {
        const f = (k, r, x) => [
          s * x,
          0.337 + r * Math.cos((k * Math.PI) / 8),
          z + r * Math.sin((k * Math.PI) / 8),
        ];
        b.quad(
          [f(j, 0.341, 0.975), f(j + 1, 0.341, 0.975), f(j + 1, 0.341, 0.696), f(j, 0.341, 0.696)],
          black,
        );
        b.quad(
          [f(j, 0.341, 0.975), f(j + 1, 0.341, 0.975), f(j + 1, 0.226, 0.975), f(j, 0.226, 0.975)],
          0x14141c,
        );
        b.quad(
          [f(j, 0.226, 0.976), f(j + 1, 0.226, 0.976), f(j + 1, 0, 0.976), f(j, 0, 0.976)],
          j % 2 ? 0x656879 : 0x242431,
        );
      }
    }
    b.box(s * 0.668, 0.575, -2.193, 0.425, 0.114, 0.134, 0xfff8e9, 8);
    b.box(s * 0.668, 0.528, -2.232, 0.461, 0.044, 0.062, 0xa4d7ff, 4);
    b.box(s * 0.62, 0.545, 2.217, 0.478, 0.153, 0.067, 0x930525);
    b.box(s * 0.62, 0.578, 2.255, 0.436, 0.074, 0.023, 0xff1028, 8);
    b.box(s * 0.63, 0.308, 2.227, 0.25, 0.03, 0.045, 0xff1111, 2);
  }
  b.box(0, 0.342, -2.241, 0.916, 0.176, 0.018, 0x191929);
  b.box(0, 0.354, 2.255, 0.42, 0.211, 0.01, 0xf3e8c6);
  if (taxi) b.box(0, y, 0.178, 0.489, 0.183, 0.229, 0xffdb73, 3.5);
  if (race) {
    b.box(0, 0.981, 2.021, 1.915, 0.055, 0.294, black);
    for (let s of [-1, 1]) b.box(s * 0.593, 0.765, 2.023, 0.066, 0.246, 0.156, black);
  }
  const g = b.geo();
  if (race) g.scale(1.052, 0.929, 1);
  return g;
}
function person(coat, hair, skin) {
  const b = new Batch();
  function section(y1, y2, w0, w1, r, col) {
    for (let i = 0; i < 8; i++) {
      let point = (j, y, w) => [w * Math.sin((j * Math.PI) / 4), y, r * Math.cos((j * Math.PI) / 4)];
      b.quad(
        [point(i, y1, w0), point(i + 1, y1, w0), point(i + 1, y2, w1), point(i, y2, w1)],
        col,
        null,
        0,
        0.73 + 0.29 * Math.sin(i * 0.785),
      );
    }
  }
  section(0.73, 0.96, 0.211, 0.155, 0.127, coat);
  section(0.96, 1.327, 0.157, 0.225, 0.121, coat);
  section(1.327, 1.399, 0.225, 0.092, 0.106, coat);
  section(1.39, 1.52, 0.072, 0.071, 0.07, skin);
  section(1.462, 1.58, 0.081, 0.116, 0.11, skin);
  section(1.58, 1.66, 0.12, 0.111, 0.111, hair);
  section(1.66, 1.715, 0.111, 0, 0.085, hair);
  b.box(0, 1.487, 0.091, 0.184, 0.152, 0.072, hair);
  b.beam([0.201, 1.32, 0], [0.244, 1.07, -0.125], 0.07, coat);
  b.beam([0.244, 1.07, -0.125], [0.136, 1.273, -0.23], 0.056, coat);
  b.box(0.136, 1.26, -0.24, 0.071, 0.097, 0.08, skin);
  b.beam([-0.205, 1.317, 0], [-0.235, 0.836, 0.13], 0.066, coat);
  b.box(-0.235, 0.762, 0.124, 0.079, 0.119, 0.09, skin);
  b.box(-0.25, 0.403, 0.12, 0.167, 0.316, 0.24, 0x292534);
  b.beam([-0.238, 0.71, 0.067], [-0.238, 0.832, 0.12], 0.012, black);
  return b.geo();
}
function umbrella(color) {
  let b = new Batch();
  b.beam([0.136, 1.12, -0.239], [0.136, 2.151, -0.239], 0.013, 0x777583);
  for (let j = 0; j < 12; j++) {
    let p = (i, r, h) => [
      0.136 + r * Math.sin((i * Math.PI) / 6),
      h,
      -0.239 + r * Math.cos((i * Math.PI) / 6),
    ];
    for (let [v, w, h, k] of [
      [0, 0.386, 2.146, 2.051],
      [0.386, 0.613, 2.051, 1.861],
    ])
      b.quad(
        [p(j, v, h), p(j + 1, v, h), p(j + 1, w, k), p(j, w, k)],
        color,
        null,
        0,
        0.66 + 0.32 * Math.sin(j * 0.525),
      );
    b.beam(p(j, 0.386, 2.051), p(j, 0.613, 1.861), 0.006, black);
  }
  return b.geo();
}
function pool(scene, geo, n = 256, material = mat) {
  const mesh = new T.InstancedMesh(geo, material, n),
    o = new T.Object3D();
  mesh.count = 0;
  mesh.frustumCulled = false;
  scene.add(mesh);
  return {
    mesh,
    start() {
      mesh.count = 0;
    },
    put(x, y, z, a = 0, h = 1, pitch = 0, w = h, l = h) {
      if (mesh.count >= n) return;
      o.position.set(x, y, z);
      o.rotation.set(pitch, a, 0, 'YXZ');
      o.scale.set(w, h, l);
      o.updateMatrix();
      mesh.setMatrixAt(mesh.count++, o.matrix);
    },
    finish() {
      mesh.visible = mesh.count !== 0;
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
export function populate(scene) {
  const cars = [0xc4cee0, 0x292d42, 0x292639, 0x7c1f32, 0xbd7923, 0xfa4514, 0x3858e7, 0xedebd9]
    .map((c) => c)
    .map((c, i) => pool(scene, trafficMesh(c, i), 48));
  const people = [0xdfd3be, 0x35334d, 0x944843, 0xd18f36, 0x373848, 0x292e44, 0x334754, 0x9499ac].map(
    (c, i) => pool(scene, person(c, i % 2 ? 0x1c1821 : 0x33222a, 0xb98772), 72),
  );
  const canopies = [0x263649, 0xcc344a, 0x242136, 0xd7d9ed, 0x37528a, 0x715071].map((c) =>
    pool(scene, umbrella(c), 84),
  );
  let legs = new Batch();
  legs.box(0, -0.735, 0, 0.136, 0.782, 0.148, 0x222537);
  legs.box(0, -0.831, -0.044, 0.145, 0.121, 0.248, 0x141420);
  const step = pool(scene, legs.geo(), 560);
  const overlay = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    flare = fadeTex();
  function decal(c, a, blend = T.NormalBlending) {
    return pool(
      scene,
      overlay,
      370,
      new T.MeshBasicMaterial({
        map: flare,
        transparent: true,
        depthWrite: false,
        color: c,
        opacity: a,
        blending: blend,
      }),
    );
  }
  const feet = decal(0x050814, 0.91),
    head = decal(0x9bcaff, 0.57, T.AdditiveBlending),
    tail = decal(0xff0e29, 0.54, T.AdditiveBlending);
  const beams = pool(
    scene,
    new T.PlaneGeometry(1, 1),
    80,
    new T.MeshBasicMaterial({
      map: flare,
      color: 0xa9d7ff,
      opacity: 0.7,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
    }),
  );
  // History-based wheel tracks and translucent spray. Mesh pools are reused each frame.
  const marks = pool(
    scene,
    overlay,
    380,
    new T.MeshBasicMaterial({ color: 0x080914, transparent: true, opacity: 0.47, depthWrite: false }),
  );
  const spray = pool(
    scene,
    new T.PlaneGeometry(1, 1),
    166,
    new T.MeshBasicMaterial({
      map: flare,
      color: 0xa7b7d5,
      transparent: true,
      opacity: 0.116,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    }),
  );
  const trail = [],
    mist = [];
  let lastTrail = 0,
    lastMist = 0;
  const all = [marks, spray, ...cars, ...people, ...canopies, step, feet, head, tail, beams],
    R = random(6993),
    crowds = [];
  for (let i = -4; i <= 3; i++)
    for (let j = -4; j <= 3; j++)
      for (let k = 0; k < 4; k++) {
        let angle = (k * Math.PI) / 2,
          s = Math.sin(angle),
          c = Math.cos(angle),
          x = i * 112 + 56 + s * 46,
          z = j * 112 + 56 + c * 46,
          persons = [];
        for (let m = 0; m < 16; m++)
          persons.push({
            t: R() * 177,
            skin: Math.floor(R() * 8),
            hat: Math.floor(R() * 6),
            pace: 0.66 + R() * 0.81,
            size: 0.885 + R() * 0.179,
            offset: R() * 0.92 - 0.41,
          });
        crowds.push({ x, z, s, c, angle, persons });
      }
  const arrows = [];
  for (const color of [0xe3ff39, 0xff4533]) {
    let b = new Batch();
    for (let side of [-1, 1])
      b.quad(
        [
          [0, 0, -0.54],
          [side * 0.82, 0, 0.04],
          [side * 0.82, 0, 0.4],
          [0, 0, -0.15],
        ],
        color,
        null,
        0,
        1.43,
      );
    arrows.push(
      pool(
        scene,
        b.geo(),
        32,
        new T.MeshBasicMaterial({
          vertexColors: true,
          side: T.DoubleSide,
          transparent: true,
          opacity: 0.69,
          depthWrite: false,
        }),
      ),
    );
  }
  all.push(...arrows);
  const gate = new T.Group();
  let check = new Batch();
  for (let s of [-1, 1]) {
    check.box(s * 7.16, 0.04, 0, 0.176, 4.5, 0.15, 0xd8ff2b, 3);
    for (let y = 0; y < 4; y += 0.81) {
      check.beam([s * 7.1, y + 0.099, 0.046], [s * 6.52, y + 0.475, 0.046], 0.091, 0xd7ff25, 2);
      check.beam([s * 6.52, y + 0.475, 0.046], [s * 7.1, y + 0.819, 0.046], 0.091, 0xd7ff25, 2);
    }
  }
  check.add(gate, mat);
  scene.add(gate);
  let finish = new Batch();
  for (let i = 0; i < 30; i++)
    for (let j = 0; j < 3; j++)
      finish.box(
        (i - 14.5) * 0.52,
        0.025,
        (j - 1) * 0.52,
        0.519,
        0.006,
        0.519,
        (i + j) % 2 ? 0xfaf9ef : 0x131625,
      );
  const stripe = finish.add(gate, mat);
  return (sim) => {
    for (let a of all) a.start();
    let d = sim.d,
      t = sim.time;
    const intensity = clamp(d.slip * 2.5) + sim.weather.wet * clamp((Math.abs(d.v) - 5) / 30) * 0.58;
    if (Math.abs(d.v) > 4 && intensity > 0.011) {
      let s = Math.sin(d.angle),
        c = Math.cos(d.angle);
      for (let side of [-1, 1]) {
        let x = d.x + s * 1.37 + c * 0.86 * side,
          z = d.z + c * 1.37 - s * 0.86 * side;
        if (d.slip > 0.165 && d.travel - lastTrail > 0.154)
          trail.push({ x, z, t, a: d.angle, len: clamp(d.travel - lastTrail, 0.22, 0.7) });
        if (t - lastMist > 0.015)
          mist.push({ x, z, t, a: d.angle, drift: (R() - 0.5) * 1.28, side, amount: intensity });
      }
      if (d.travel - lastTrail > 0.154 || d.travel < lastTrail) lastTrail = d.travel;
      if (t - lastMist > 0.015) lastMist = t;
    }
    while (trail.length > 370 || (trail.length && t - trail[0].t > 14)) trail.shift();
    while (mist.length && t - mist[0].t > 0.87) mist.shift();
    for (let q of trail) marks.put(q.x, 0.017, q.z, q.a, 1, 0, 0.239, q.len + 0.044);
    for (let q of mist) {
      let age = t - q.t,
        k = age / 0.87,
        r = (0.23 + k * 2.44) * q.amount * (1 - k * k),
        u = age * (q.drift + q.side * 0.74);
      spray.put(q.x + Math.cos(q.a) * u, 0.09 + age * 0.51, q.z - Math.sin(q.a) * u, q.a, r, 0, r * 1.5, 1);
    }
    for (let [items, race] of [
      [sim.traffic, false],
      [sim.rivals, true],
    ])
      for (let [i, v] of items.entries()) {
        let { x, z, angle: a } = v;
        if (v.hidden || v.done || Math.hypot(x - d.x, z - d.z) > 162) continue;
        if (!race) cars[i % 5].put(x, 0, z, a);
        feet.put(x, 0.021, z, a, 1, 0, 3.48, 7.24);
        let s = Math.sin(a),
          c = Math.cos(a);
        for (let h of [-0.661, 0.661]) {
          let left = x + h * c,
            top = z - h * s;
          tail.put(left + s * 2.79, 0.022, top + c * 2.79, a, 1, 0, 1.67, 3.94);
          head.put(left - s * 4.765, 0.019, top - c * 4.765, a, 1, 0, 3.14, 9.2);
          beams.put(left - s * 2.31, 0.585, top - c * 2.31, a, 1.16, 0, 2.58, 1);
        }
      }
    for (let group of crowds) {
      if (Math.hypot(group.x - d.x, group.z - d.z) > 115) continue;
      let { s, c, angle } = group;
      for (let w of group.persons) {
        let f = (w.t + t * w.pace) % 176,
          u = 44 - Math.abs(f - 88),
          dir = f < 88 ? 1 : -1,
          x = group.x + u * c + w.offset * s,
          z = group.z - u * s + w.offset * c;
        if (Math.hypot(x - d.x, z - d.z) > 75) continue;
        const a = angle - (dir * Math.PI) / 2,
          h = w.size,
          phase = Math.sin(t * w.pace * 5.8 + w.t),
          y = 0.168 + phase * phase * 0.031;
        people[w.skin].put(x, y, z, a, h);
        if (sim.weather.rain > 0.065) canopies[w.hat].put(x, y, z, a, h);
        for (let m of [-1, 1])
          step.put(
            x + m * Math.cos(a) * 0.092,
            y + 0.831 * h,
            z - m * Math.sin(a) * 0.092,
            a,
            h,
            phase * 0.34 * m,
          );
        feet.put(x, 0.169, z, 0, 1, 0, 1.18, 1.41);
      }
    }
    if (sim.mode === 'race')
      for (
        let m = Math.ceil((sim.progress + 5) / 4) * 4;
        m < Math.min(sim.progress + 83, sim.route.length);
        m += 4
      ) {
        const p = sim.route.at(m);
        let braking = sim.route.at(m + clamp((d.v * d.v) / 21 - 4, 2, 54));
        const hot =
          d.v > 12 && (p.curve || braking.curve || Math.abs(Math.sin(p.angle - braking.angle)) > 0.36);
        arrows[hot ? 1 : 0].put(p.x, 0.052, p.z, p.angle, 1);
      }
    for (let a of all) a.finish();
    let target = sim.route.gates[sim.gate];
    gate.visible = sim.mode === 'race' && !!target;
    if (gate.visible) {
      stripe.visible = target.dir === 'FINISH';
      gate.position.set(target.x, 0, target.z);
      gate.rotation.y = target.angle;
    }
  };
}
