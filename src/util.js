import * as T from 'three/webgpu';
export const B = 112,
  limit = 336;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  mix = (a, b, f) => a + (b - a) * f,
  lerpAngle = (a, b, f) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * f;
export function random(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
export const carData = {};
export async function assets() {
  const out = {};
  await Promise.all(
    ['city', 'lines', 'stone', 'sky', 'Kaito-R', 'Nami-S'].map(async (n) => {
      if (n.includes('-')) {
        const data = await new Response(
          new Blob([FILES[n]]).stream().pipeThrough(new DecompressionStream('gzip')),
        ).arrayBuffer();
        const end = new Uint8Array(data).indexOf(10);
        let o = end + 1;
        const parts = {};
        for (const [id, count, faces] of JSON.parse(new TextDecoder().decode(data.slice(0, end)))) {
          const v = new Int16Array(data.slice(o, (o += count * 12)));
          const p = new Float32Array(count * 3),
            norm = new Float32Array(count * 3);
          for (let j = 0; j < count * 3; j++) {
            const k = ((j / 3) | 0) * 6 + (j % 3);
            p[j] = v[k] / 10000;
            norm[j] = v[k + 3] / 10000;
          }
          const g = new T.BufferGeometry();
          g.setAttribute('position', new T.BufferAttribute(p, 3));
          g.setAttribute('normal', new T.BufferAttribute(norm, 3));
          g.setIndex(new T.BufferAttribute(new Uint16Array(data.slice(o, (o += faces * 2))), 1));
          parts[id] = g;
        }
        carData[n] = parts;
      } else {
        const url = URL.createObjectURL(new Blob([FILES[n]], { type: 'image/webp' }));
        const t = await new T.TextureLoader().loadAsync(url);
        URL.revokeObjectURL(url);
        if (n === 'city' || n === 'sky') t.colorSpace = T.SRGBColorSpace;
        t.wrapS = T.RepeatWrapping;
        if (n !== 'sky') t.wrapT = T.RepeatWrapping;
        t.anisotropy = n === 'lines' ? 16 : 4;
        t.needsUpdate = true;
        out[n] = t;
      }
    }),
  );
  return out;
}
const atlas = {
  wall: (i) => [(i % 4) * 1024, Math.floor(i / 4) * 1024, 1024, 1024],
  shop: (i) => [(i % 8) * 512, 2048 + Math.floor(i / 8) * 256, 512, 256],
  v: (i) => [i * 128, 2560, 128, 768],
  sign: (i) => [(i % 8) * 512, 3328 + Math.floor(i / 8) * 128, 512, 128],
  ad: (i) => [i * 512, 3584, 512, 512],
  road: (i) => [3072, 2560 + 384 * i, 1024, 384],
  plain: () => [3200, 2510, 4, 4],
};
const colorCache = new Map();
function col(c) {
  if (Array.isArray(c)) return c;
  if (!colorCache.has(c)) colorCache.set(c, new T.Color(c).toArray());
  return colorCache.get(c);
}
// Packed, district-local vertex batches. Geometry is subdivided spatially for culling.
export class Batch {
  constructor() {
    this.p = [];
    this.c = [];
    this.u = [];
    this.i = [];
    this.frame(0, 0);
  }
  frame(x, z, a = 0) {
    this.x = x;
    this.z = z;
    this.s = Math.sin(a);
    this.b = Math.cos(a);
  }
  quad(q, c, t = null, k = 0, gain = 1) {
    let [x, y, w, h] = t ? atlas[t](k) : [0, 0, 1, 1],
      i = this.p.length / 3;
    const co = col(c);
    for (const [u, v, w] of q) {
      this.p.push(this.x + this.b * u + this.s * w, v, this.z - this.s * u + this.b * w);
      this.c.push(co[0] * gain, co[1] * gain, co[2] * gain);
    }
    const l = (x + 2) / 4096,
      r = (x + w - 2) / 4096,
      bot = 1 - (y + h - 2) / 4096,
      top = 1 - (y + 2) / 4096;
    this.u.push(l, bot, r, bot, r, top, l, top);
    this.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  panel(x, y, z, w, h, k, n, g = 1, dx = 1, dz = 0, c = 0xffffff) {
    let a = (dx * w) / 2,
      b = (dz * w) / 2;
    this.quad(
      [
        [x - a, y, z - b],
        [x + a, y, z + b],
        [x + a, y + h, z + b],
        [x - a, y + h, z - b],
      ],
      c,
      k,
      n,
      g,
    );
  }
  box(x, y, z, w, h, d, c, g = 1, all = true) {
    w /= 2;
    d /= 2;
    const a = x - w,
      b = x + w,
      l = z - d,
      r = z + d,
      t = y + h;
    this.quad(
      [
        [a, y, r],
        [b, y, r],
        [b, t, r],
        [a, t, r],
      ],
      c,
      null,
      0,
      g,
    );
    this.quad(
      [
        [b, y, r],
        [b, y, l],
        [b, t, l],
        [b, t, r],
      ],
      c,
      null,
      0,
      g * 0.61,
    );
    this.quad(
      [
        [a, y, l],
        [a, y, r],
        [a, t, r],
        [a, t, l],
      ],
      c,
      null,
      0,
      g * 0.74,
    );
    this.quad(
      [
        [a, t, r],
        [b, t, r],
        [b, t, l],
        [a, t, l],
      ],
      c,
      null,
      0,
      g * 1.35,
    );
    if (all) {
      this.quad(
        [
          [b, y, l],
          [a, y, l],
          [a, t, l],
          [b, t, l],
        ],
        c,
        null,
        0,
        g * 0.81,
      );
      this.quad(
        [
          [a, y, l],
          [b, y, l],
          [b, y, r],
          [a, y, r],
        ],
        c,
        null,
        0,
        g * 0.45,
      );
    }
  }
  beam(a, b, r, c, g = 1) {
    let v = new T.Vector3(...a),
      w = new T.Vector3(...b),
      axis = w.clone().sub(v).normalize(),
      side = axis
        .clone()
        .cross(Math.abs(axis.y) > 0.9 ? new T.Vector3(0, 0, 1) : new T.Vector3(0, 1, 0))
        .normalize()
        .multiplyScalar(r),
      up = axis.clone().cross(side);
    for (let [o, s] of [
      [side, 1],
      [up, 0.76],
    ])
      this.quad(
        [
          v.clone().sub(o).toArray(),
          w.clone().sub(o).toArray(),
          w.clone().add(o).toArray(),
          v.clone().add(o).toArray(),
        ],
        c,
        null,
        0,
        g * s,
      );
  }
  geo() {
    let geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
    geo.setIndex(this.i);
    geo.computeBoundingSphere();
    return geo;
  }
  add(scene, mat) {
    const m = new T.Mesh(this.geo(), mat);
    scene.add(m);
    return m;
  }
}
export function canvasTex(w, h, fn) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  fn(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
export const fadeTex = () =>
  canvasTex(128, 128, (c) => {
    let g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [p, v] of [
      [0, 1],
      [0.08, 0.69],
      [0.23, 0.36],
      [0.5, 0.115],
      [1, 0],
    ])
      g.addColorStop(p, `rgba(255,255,255,${v})`);
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
