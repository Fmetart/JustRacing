import * as T from 'three/webgpu';
import { Batch, B, random, clamp } from './util.js';
const dark = 0x161928,
  rail = 0x676779,
  metal = 0x45495b;
const face = (batch, x, z, j) => {
  const a = (j * Math.PI) / 2;
  batch.frame(x + Math.sin(a) * 44, z + Math.cos(a) * 44, a);
};
export function city(scene, tex) {
  const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    pictures = new T.MeshBasicMaterial({ map: tex.city, vertexColors: true, side: T.DoubleSide });
  const districts = [];
  const lamps = [0, 1].map(() => new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
  const signals = [new Batch(), new Batch()];
  for (let i = -4; i < 4; i++)
    for (let j = -4; j < 4; j++)
      for (let side = 0; side < 4; side++)
        for (let phase = 0; phase < 2; phase++) {
          let b = signals[phase];
          face(b, i * B + 56, j * B + 56, side);
          const green = side % 2 !== phase;
          let z = green ? 9.26 : 10.36;
          for (let s of [-1, 1])
            b.box(45.8 + s * 0.26, 5.448, z, 0.056, 0.315, 0.31, green ? 0x1fffcf : 0xff2811, 7.24);
        }
  const heads = signals.map((s, i) => s.add(scene, lamps[i]));
  // Construction barricades at the perimeter. They also mark the end of the drivable grid.
  const ends = new Batch();
  for (let j = 0; j < 4; j++)
    for (let n = -3; n <= 3; n++) {
      let a = (j * Math.PI) / 2;
      ends.frame(344 * Math.sin(a) + 112 * n * Math.cos(a), 344 * Math.cos(a) - 112 * n * Math.sin(a), a);
      ends.box(0, 0, 0, 16.92, 0.82, 0.46, 0x3d4855);
      for (let x = -8; x <= 8; x++) {
        ends.beam([x - 0.28, 0.1, -0.24], [x + 0.28, 0.73, -0.24], 0.244, 0xffb523, 1.43);
        if (x % 2 === 0) ends.box(x, 0.82, 0, 0.148, 0.195, 0.161, 0xff3011, 6);
      }
    }
  ends.add(scene, mat);
  for (let i = -4; i <= 3; i++)
    for (let j = -4; j <= 3; j++) {
      const cx = i * B + 56,
        cz = j * B + 56,
        seed = (7693 + i * 342111 + j * 87645) >>> 0;
      let R = random(seed),
        a = new Batch(),
        p = new Batch();
      a.box(cx, 0, cz, 95.1, 0.151, 95.1, 0x393748);
      let buildings = [];
      for (let side = 0; side < 4; side++) {
        face(a, cx, cz, side);
        face(p, cx, cz, side);
        let count = 6 + Math.floor(R() * 3),
          left = -44;
        for (let n = 0; n < count; n++) {
          const w = n === count - 1 ? 44 - left : (88 / count) * (0.79 + 0.36 * R()),
            x = left + w / 2;
          left += w;
          const H = 13 + Math.floor(R() * 7) * 3.44 + (R() < 0.16 ? 13 : 0),
            depth = 7 + R() * 6,
            wall = Math.floor(R() * 8),
            store = Math.floor(R() * 16),
            light = 0.31 + R() * 0.36;
          const z = 0 - R() * 0.016;
          buildings.push({ side, x, z, w, H, n, wall, store });
          a.box(x, 0.14, z - depth / 2 - 0.13, w - 0.17, H, depth, 0x262a3b, 1, false);
          a.box(x, H, z - depth / 2, w + 0.04, 0.28, depth + 0.37, metal);
          a.box(x + 1, H + 0.21, z - 3, w * 0.42, 1.8, 3, 0x242639, 1, false);
          for (let h = 4.44; h < H; h += 15.7) {
            let size = Math.min(H - h, 15.7);
            p.panel(x, h, z, w - 0.12, size, 'wall', wall, light);
            if (n === 0 || n === count - 1)
              p.panel(
                x + Math.sign(x) * (w / 2 - 0.127),
                h,
                z - depth / 2,
                depth,
                size,
                'wall',
                wall,
                light * 0.72,
                0,
                1,
              );
          }
          for (let m = 0; m < 2; m++)
            p.panel(
              x + ((m - 0.5) * w) / 2,
              0.16,
              z,
              w / 2 - 0.06,
              3.19,
              'shop',
              (store + m) % 16,
              0.49 + 0.33 * ((store % 5) / 4),
            );
          p.panel(x, 3.32, z + 0.21, w - 0.13, 1.42, 'sign', store, 1.21 + ((n + 1) % 3) * 0.32);
          a.box(x, 3.22, z + 0.15, w, 0.12, 0.69, metal, 1, false);
          if (R() < 0.57) {
            let ad = Math.floor(R() * 8),
              width = w * 0.84;
            a.box(x, 5.37, z + 0.129, width + 0.33, width * 0.83 + 0.23, 0.25, dark);
            p.panel(x, 5.46, z + 0.272, width, width * 0.83, 'ad', ad, 1.33);
          }
          if (R() < 0.55) {
            let k = Math.floor(R() * 16);
            a.box(x, H + 0.37, z - 0.45, w * 0.91, 3.36, 0.43, dark);
            p.panel(x, H + 0.54, z - 0.205, w * 0.88, 3.06, 'sign', k, 2.21);
          }
          let v = Math.floor(R() * 24),
            h = 6 + R() * 7,
            sw = h / 6.32,
            px = x + w * 0.41,
            zz = z + 1.28;
          if (i === -1 && j === 0 && side === 1 && x > 10 && x < 40) v = n % 2 ? 0 : 3;
          if (i === 0 && j === 0 && side === 3 && x > -40 && x < -10) v = n % 2 ? 1 : 5;
          a.box(px, 4.64, zz, 0.31, h, sw, dark);
          for (let s of [-1, 1]) p.panel(px + s * 0.16, 4.71, zz, sw - 0.06, h - 0.13, 'v', v, 2.8, 0, -s);
          if (n % 2 === 1) {
            p.panel(x - w * 0.41, 5, z + 0.44, 1.39, 8.4, 'v', (v + 5) % 24, 2.25);
            a.box(x - w * 0.41, 4.9, z + 0.275, 1.5, 8.6, 0.3, dark);
          }
        }
      }
      a.frame(0, 0);
      p.frame(0, 0);
      for (let n = 0; n < 7; n++) {
        let x = cx + (R() - 0.5) * 50,
          z = cz + (R() - 0.5) * 48,
          w = 13 + R() * 14,
          h = 39 + R() * 69,
          t = Math.floor(R() * 7);
        a.box(x, 0, z, w, h, w, 0x232940, 0.66);
        a.box(x, h, z, w * 0.73, R() * 6, w * 0.75, 0x181d30);
        for (let s of [-1, 1])
          for (let y = 4; y < h; y += 21) {
            let yy = Math.min(21, h - y);
            p.panel(x, y, z + s * (w / 2 + 0.03), w, yy, 'wall', t, 0.45, s, 0);
            p.panel(x + s * (w / 2 + 0.03), y, z, w, yy, 'wall', t, 0.47, 0, s);
          }
        a.box(x, h, z, 0.19, 6, 0.19, rail);
        a.box(x, h + 6, z, 0.41, 0.55, 0.41, 0xff1823, 5);
      }
      districts.push({ cx, cz, seed, buildings, base: [a.add(scene, mat), p.add(scene, pictures)] });
    }
  function detail(D) {
    let a = new Batch(),
      p = new Batch(),
      R = random(D.seed * 27);
    let { cx, cz } = D;
    for (let j = 0; j < 4; j++) {
      face(a, cx, cz, j);
      face(p, cx, cz, j);
      // raised kerbs, tactile wayfinding, storm drains, railings and machinery
      a.box(0, 0.153, 3.43, 94.76, 0.032, 0.22, 0x696c7a);
      a.box(0, 0.156, 2.044, 93, 0.008, 0.22, 0xb3964a);
      for (let n = -46; n <= 46; n += 2) {
        a.panel(n, 0.001, 3.556, 0.026, 0.15, null, 0, 1, 1, 0, dark);
        a.quad(
          [
            [n, 0.158, 0.07],
            [n + 0.013, 0.158, 0.07],
            [n + 0.013, 0.158, 3.3],
            [n, 0.158, 3.3],
          ],
          dark,
        );
        if (n % 10 === 0) {
          a.box(n, 0.002, 3.93, 0.63, 0.007, 0.39, 0x151925);
          for (let f = -3; f <= 3; f++) a.box(n + f * 0.08, 0.01, 3.93, 0.021, 0.009, 0.37, rail);
        }
      }
      for (let n = -39; n < 43; n += 18) {
        for (let m = 0; m < 5; m++) a.box(n + m * 2.5, 0.16, 3.11, 0.06, 0.76, 0.06, rail);
        for (let h of [0.39, 0.85]) a.box(n + 5, h, 3.11, 10, 0.048, 0.046, rail);
      }
      for (let x of [-41, -17, 8, 33]) {
        a.box(x, 0.17, 2.92, 0.128, 7.77, 0.128, metal);
        a.box(x, 0.17, 2.92, 0.32, 0.9, 0.32, metal);
        a.beam([x, 7.71, 2.92], [x, 8.34, 5.3], 0.061, rail);
        a.box(x, 8.17, 5.41, 0.42, 0.22, 1.19, 0x686575);
        a.box(x, 8.139, 5.43, 0.38, 0.035, 1.07, 0xffefd3, 9);
        a.box(x, 3.27, 2.93, 0.24, 0.083, 0.24, 0x9da5b4);
        a.box(x + 0.69, 3.37, 2.87, 1.34, 0.06, 0.05, rail);
        p.panel(x + 0.57, 1.7, 2.92, 0.83, 1.57, 'ad', j * 2, 1.46);
      }
      if (Math.abs(cx) > 90 || Math.abs(cz) > 90) {
        // Oblique branch silhouettes and layered leaf clusters along outer avenues.
        for (let x of [-30, 15, 39]) {
          a.box(x, 0.16, 2.72, 0.84, 0.32, 1.14, 0x292634);
          a.box(x, 0.38, 2.72, 0.14, 3.36, 0.14, 0x2b2532);
          for (let k = 0; k < 6; k++) {
            let tx = x + (R() - 0.5) * 2.2,
              y = 3.2 + R() * 1.35,
              tz = 2.69 + (R() - 0.5) * 1.3;
            a.beam([x, 1.93, 2.72], [tx, y, tz], 0.048, 0x2d2431);
            for (let j = 0; j < 18; j++) {
              let u = tx + (R() - 0.5) * 1.4,
                v = y + (R() - 0.5) * 1.51,
                r = tz + R() - 0.5,
                w = 0.12 + 0.31 * R();
              a.quad(
                [
                  [u - w, v, r],
                  [u, v - w, r - 0.17],
                  [u + w, v, r + 0.11],
                  [u, v + w, r + 0.17],
                ],
                k % 3 === 0 ? 0x27494d : 0x17373d,
                null,
                0,
                0.46 + R(),
              );
            }
          }
        }
      }
      for (let x of [-37, 0, 37]) {
        a.box(x, 0.15, 2.58, 0.18, 10.1, 0.18, metal);
        for (let y of [6.34, 8.73, 9.97]) a.box(x, y, 2.58, 0.15, 0.096, 2.39, rail);
        for (let q of [-0.6, 0.61]) a.box(x, 7.4, 2.58 + q, 0.61, 1, 0.56, metal);
      }
      for (let k = 0; k < 5; k++)
        for (let n = -1; n <= 0; n++) {
          let f = (t) => [
            (n + t) * 37,
            (k < 3 ? 9.98 : 6.46) - (0.55 + k * 0.13) * Math.sin(Math.PI * t),
            1.61 + (k % 3) * 0.87,
          ];
          for (let m = 0; m < 8; m++) a.beam(f(m / 8), f((m + 1) / 8), 0.016, dark);
        }
      for (let b of D.buildings.filter((t) => t.side === j)) {
        let { x, z, w, H, wall, n, store } = b;
        for (let u of [-1, -0.5, 0, 0.5, 1])
          a.box(x + u * w * 0.494, 0.165, z + 0.065, 0.145, 3.13, 0.283, metal, 1, false);
        for (let u of [-1, 1])
          a.box(x + u * w * 0.475, 4.76, z + 0.118, 0.163, H - 4.8, 0.27, metal, 1, false);
        for (let y = 4.78; y < H - 2; y += 3.24) {
          a.box(x, y, z + 0.12, w, 0.106, 0.38, metal, 0.95, false);
          if (wall % 2 === 0) {
            a.box(x - w * 0.29, y + 0.22, z + 0.38, 1, 0.58, 0.5, 0x696b7d, 1, false);
            for (let m = 0; m < 3; m++)
              a.box(x - w * 0.29, y + 0.31 + m * 0.155, z + 0.64, 0.79, 0.052, 0.018, dark, 1, false);
          }
        }
        a.box(x, 3.16, z + 0.33, w - 0.43, 0.055, 0.125, 0xffe6c7, 3);
        if (n % 2 === 0) {
          let xx = x - w * 0.34;
          a.box(xx, 0.156, z + 0.52, 1.26, 2.03, 0.86, store % 2 ? 0x9e1a20 : 0xc1c9d4);
          p.panel(xx, 1.04, z + 0.961, 1.133, 1.003, 'shop', store, 1.69);
          a.box(xx, 0.37, z + 0.966, 0.881, 0.222, 0.034, dark);
          a.box(xx + 0.29, 0.68, z + 0.963, 0.172, 0.19, 0.02, 0x43cdff, 3);
        }
        if ((store % 4 === 0 || store % 5 === 0) && w > 8) {
          // Short noren curtains and a line of internally lit paper lanterns.
          const shade = [0x321e2d, 0x282b42, 0x6b1d26][store % 3];
          a.box(x, 2.98, z + 0.55, w - 0.55, 0.127, 1.16, shade);
          for (let q = -3; q <= 3; q++)
            a.box(x + (q * (w - 0.7)) / 7, 2.48, z + 0.914, (w - 0.94) / 7, 0.54, 0.043, shade);
          for (let q of [-0.39, -0.24, 0.24, 0.39]) {
            let xx = x + w * q;
            a.box(xx, 2.52, z + 1.23, 0.176, 0.56, 0.181, dark);
            for (let t = 0; t < 5; t++) {
              let r = 0.271 + Math.sin(t * 0.786) * 0.102;
              a.box(xx, 2.55 + t * 0.086, z + 1.24, r, 0.082, r, 0xff3a13, 2.14);
            }
          }
        }
        for (let n = 0; n < 3; n++) a.box(x + w * 0.41, 5.3 + n * 2.61, z + 0.52, 0.09, 0.093, 1.166, rail);
        a.box(x + w * 0.41, 4.74, z + 1.295, 0.314, 6.11, 0.11, 0xa49291);
      }
      // hanging signals; traffic travels on the left
      const pole = 45.8;
      a.box(pole, 0.15, 2.5, 0.19, 6.51, 0.19, rail);
      a.box(pole, 5.94, 6.7, 0.128, 0.146, 8.43, rail);
      a.box(pole, 5.27, 9.81, 0.49, 0.63, 1.82, 0x181f2c);
      for (let n = 0; n < 3; n++) {
        a.box(pole + 0.255, 5.452, 9.26 + n * 0.55, 0.042, 0.298, 0.29, 0x2e3541, 1.2);
        a.box(pole + 0.38, 5.75, 9.26 + n * 0.55, 0.346, 0.036, 0.426, dark);
      }
      if (j === 1 || j === 2) {
        let x = 27;
        a.box(x, 0.15, 2.66, 0.268, 7.45, 0.268, metal);
        a.box(x, 7.22, 6.83, 0.19, 0.28, 8.6, rail);
        a.box(x, 5.44, 8.21, 0.235, 2.43, 6.44, 0x28283a);
        for (let s of [-1, 1]) p.panel(x + s * 0.127, 5.48, 8.21, 6.31, 2.31, 'road', j - 1, 1.41, 0, -s);
      }
    }
    return [a.add(scene, mat), p.add(scene, pictures)];
  }
  // Orange observation mast above the entertainment district.
  const steel = new Batch();
  steel.frame(10, -273);
  for (let j = 0; j < 4; j++) {
    steel.frame(10, -273, (j * Math.PI) / 2);
    let width = (y) => 1.1 + 9 * (1 - y / 98) ** 3;
    for (let i = 3; i < 20; i++) {
      let y = i * 4.9,
        w = width(y),
        v = width(y + 4.9),
        col = i % 6 < 4 ? 0xff5819 : 0xffe3b2;
      steel.beam([-w, y, w], [-v, y + 4.9, v], 0.38, col, 3.5);
      steel.beam([-w, y, w], [w, y, w], 0.167, col, 3.1);
      for (let s of [-1, 1]) steel.beam([w * s, y, w], [-v * s, y + 4.9, v], 0.123, col, 2.7);
    }
  }
  steel.frame(0, 0);
  steel.box(0, 8, -273, 48, 6.8, 19, 0x25283a);
  for (let j = 0; j < 4; j++) steel.box(0, 9.2 + j * 0.52, -273, 47, 0.24, 19.1, 0xff9754, 2);
  for (let x of [-15, 15]) steel.box(x, 0.14, -273, 4, 8, 18, 0x3e4155);
  steel.frame(10, -273);
  for (let y of [55, 87]) {
    let w = y === 55 ? 14 : 7;
    steel.box(0, y, 0, w, 4, w, dark);
    for (let k = 0; k < 4; k++) steel.box(0, y + k, 0, w + 0.21, 0.35, w + 0.21, 0xff8a35, 3);
  }
  for (let i = 0; i < 10; i++)
    steel.box(0, 98 + i * 3, 0, 1.21 - i * 0.09, 3, 1.21 - i * 0.09, i % 2 ? 0xff3322 : 0xffefa9, 3.2);
  steel.add(
    scene,
    new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true, fog: false, color: 0xe6c2a4 }),
  );
  // Raised commuter line, piers between streets.
  const viaduct = new Batch();
  for (const z of [-153, 201]) {
    viaduct.box(0, 7, z, 860, 1.29, 8, metal);
    viaduct.box(0, 8.21, z, 860, 0.86, 8.52, 0x686579);
    viaduct.box(0, 7.62, z, 860, 0.115, 8.51, 0xff8941, 1.73);
    for (let x = -392; x < 400; x += 56)
      if (Math.abs(x % B) > 10) {
        viaduct.box(x, 0.04, z, 3.85, 7.2, 4.45, rail);
        viaduct.box(x, 6.18, z, 6.37, 0.83, 7.8, metal);
      }
  }
  viaduct.add(scene, mat);
  const train = new Batch();
  for (let i = 0; i < 8; i++) {
    let x = i * 15.6;
    train.box(x, 9, 0, 15.42, 3.25, 3.1, 0x747a86);
    train.box(x, 9.4, 0, 15.44, 0.39, 3.13, 0x1baaff, 1.63);
    for (let j = -4; j <= 4; j++) train.box(x + j * 1.61, 10.14, 0, 1.19, 1.48, 3.17, 0xffe6c2, 1.8);
  }
  const trains = [train.add(scene, mat), train.add(scene, mat)];
  return (x, z, t) => {
    heads[0].visible = Math.floor(t / 13) % 2 === 0;
    heads[1].visible = !heads[0].visible;
    for (let D of districts) {
      const d = Math.hypot(D.cx - x, D.cz - z);
      for (let b of D.base) b.visible = d < 323;
      if (d < 152 && !D.detail) D.detail = detail(D);
      if (D.detail) {
        for (let b of D.detail) b.visible = d < 152;
        if (d > 244) {
          for (let b of D.detail) {
            scene.remove(b);
            b.geometry.dispose();
          }
          D.detail = null;
        }
      }
    }
    trains[0].position.set(((t * 17) % 912) - 460, 0, -153);
    trains[1].position.set(380 - ((t * 21) % 912), 0, 201);
  };
}
