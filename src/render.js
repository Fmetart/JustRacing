import * as T from 'three/webgpu';
import {
  uniform,
  vec2,
  vec3,
  vec4,
  normalWorld,
  positionWorld,
  screenUV,
  cameraPosition,
  texture,
  cubeTexture,
  reflectVector,
  pass,
  float,
  mix,
  uv,
} from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { B, carData, canvasTex, fadeTex, random, clamp } from './util.js';
export async function graphics(tex, canvas) {
  const renderer = new T.WebGPURenderer({
    canvas,
    antialias: false,
    powerPreference: 'high-performance',
    forceWebGL: location.search.includes('gl=1'),
  });
  await renderer.init();
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(58, 1, 0.07, 420),
    mirror = camera.clone();
  scene.background = new T.Color(0x504568);
  scene.fog = new T.FogExp2(0x2b365a, 0.0064);
  const rt = new T.RenderTarget(1024, 576, { type: T.HalfFloatType }),
    probe = new T.CubeRenderTarget(192, {
      type: T.HalfFloatType,
      generateMipmaps: true,
      minFilter: T.LinearMipMapLinearFilter,
    }),
    cube = new T.CubeCamera(0.3, 260, probe);
  const mot = uniform(new T.Vector4()),
    wet = uniform(0.86),
    clock = uniform(0),
    light = uniform(1),
    skyBrightness = uniform(1);
  const skyMat = new T.MeshBasicNodeMaterial({ side: T.BackSide, depthWrite: false, fog: false });
  const ray = positionWorld.sub(cameraPosition).normalize();
  const coord = vec2(
    ray.z.atan(ray.x).div(6.283).add(clock.mul(0.0007)),
    ray.y.clamp(0, 1).asin().mul(0.63662),
  );
  skyMat.colorNode = texture(tex.sky, coord).rgb.mul(skyBrightness);
  const sky = new T.Mesh(new T.SphereGeometry(370, 36, 20), skyMat);
  sky.renderOrder = -10;
  scene.add(sky);
  // Fresnel-weighted reflection of a second, mirrored world view. Multi-scale
  // pavement displacement breaks up sharp signage in the water film.
  const roadMat = new T.MeshBasicNodeMaterial();
  const p = positionWorld.xz;
  const small = texture(tex.stone, p.mul(0.109)).toVar(),
    big = texture(tex.stone, p.mul(0.0417).add(0.22)).toVar();
  const paint = texture(tex.lines, vec2(p.x, p.y.negate()).div(B).add(0.5)).rgb.toVar();
  const pool = small.b.mul(0.44).add(big.b.mul(0.56)).smoothstep(0.27, 0.72).toVar(),
    rough = pool.oneMinus().mul(0.76).add(0.21);
  const gap = cameraPosition.sub(positionWorld).length();
  const fresnel = ray.y.abs().oneMinus().pow(4.6);
  const delta = small.rg
    .sub(0.5)
    .add(big.gr.sub(0.5).mul(0.48))
    .mul(rough)
    .mul(vec2(0.03, 0.218))
    .mul(gap.div(3.5).clamp(0.56, 1.35));
  const rc = vec2(screenUV.x, screenUV.y.oneMinus()).add(delta).toVar();
  const tap = (d) => texture(rt.texture, rc.add(vec2(0, d).mul(rough))).rgb;
  const reflection = tap(0)
    .mul(0.36)
    .add(tap(0.016).add(tap(-0.016)).mul(0.21))
    .add(tap(0.039).add(tap(-0.039)).mul(0.11));
  const local = p.sub(mot.xy),
    lx = local.x.mul(mot.w).sub(local.y.mul(mot.z)),
    lz = local.x.mul(mot.z).add(local.y.mul(mot.w));
  const front = lz
    .negate()
    .smoothstep(1.7, 4)
    .mul(lz.negate().div(30).clamp().oneMinus().pow(1.6))
    .mul(lx.abs().sub(1.13).abs().div(lz.abs().mul(0.31).add(0.65)).clamp().oneMinus());
  const ao = vec2(lx.div(1.38), lz.div(3.11)).length().smoothstep(0.72, 1.17).mul(0.965).add(0.035);
  const tail = lx
    .abs()
    .sub(0.68)
    .abs()
    .mul(2.24)
    .add(lz.sub(2.4).abs().mul(0.38))
    .negate()
    .exp()
    .mul(lz.smoothstep(1.9, 2.58))
    .mul(light);
  const grain = small.a.mul(0.94).add(big.a.mul(0.62)).add(0.22).pow(1.72);
  const asphalt = vec3(0.024, 0.028, 0.041)
    .add(front.mul(vec3(0.158, 0.212, 0.27)))
    .add(paint.mul(grain.clamp(0.22, 1.1)).mul(front.add(0.32)))
    .mul(grain);
  const shine = fresnel.mul(0.28).add(0.12).add(pool.mul(0.32)).mul(wet.mul(0.93).add(0.07));
  roadMat.colorNode = asphalt
    .add(reflection.mul(shine).mul(grain.mul(0.35).add(0.48)))
    .add(vec3(0.32, 0.001, 0.006).mul(tail).mul(grain))
    .mul(ao);
  const road = new T.Mesh(new T.PlaneGeometry(1100, 1100).rotateX(-Math.PI / 2), roadMat);
  scene.add(road);
  // Splash streaks in a moving cylindrical volume.
  const R = random(1234),
    rainGeo = new T.BufferGeometry(),
    drops = 3200,
    buf = new Float32Array(drops * 6),
    attr = new T.BufferAttribute(buf, 3).setUsage(T.DynamicDrawUsage);
  rainGeo.setAttribute('position', attr);
  const rains = new T.LineSegments(
    rainGeo,
    new T.LineBasicMaterial({
      transparent: true,
      color: 0xb4cafe,
      opacity: 0.29,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  rains.frustumCulled = false;
  scene.add(rains);
  const seeds = Array.from({ length: drops }, () => [R() * 44, R() * 16, R() * 44, 0.078 + R() * 0.25]);
  const post = new T.RenderPipeline(renderer);
  const view = pass(scene, camera, { samples: 4 }),
    base = view.getTextureNode('output');
  const glow = bloom(base, 0.188, 0.43, 1.19);
  const vignette = screenUV.sub(0.5).length().pow(2).mul(0.79).oneMinus();
  const hdr = base.rgb.add(glow.rgb).mul(vignette).mul(0.95);
  // Soft shoulder retains neon colour without hard clipping white paint.
  const film = hdr.mul(hdr.mul(2.03).add(0.107)).div(hdr.mul(hdr.mul(1.89).add(0.875)).add(0.225));
  post.outputNode = vec4(film.pow(1.075).mul(vec3(0.98, 1, 1.04)), 1);
  let quality = 1,
    lastProbe = new T.Vector3(9999, 9999, 9999),
    frames = 0;
  function resize(scale = quality) {
    quality = scale;
    const w = innerWidth,
      h = innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const d = Math.min(devicePixelRatio, 1.5, 2100 / w) * quality;
    renderer.setSize(Math.round(w * d), Math.round(h * d), false);
    rt.setSize(Math.round(w * d * 0.65), Math.round(h * d * 0.65));
  }
  resize();
  addEventListener('resize', () => resize());
  function render(car, state, weather, time) {
    const { x, z, angle } = state;
    clock.value = time;
    wet.value = weather.wet;
    skyBrightness.value = 1.27 - weather.rain * 0.71;
    scene.fog.density = 0.0043 + 0.0025 * weather.rain;
    mot.value.set(x, z, Math.sin(angle), Math.cos(angle));
    light.value = state.brake ? 2.5 : 1;
    const eyes = camera.position;
    sky.position.copy(eyes);
    road.visible = false;
    rains.visible = false;
    if (lastProbe.distanceTo(car.position) > 5.5 || frames === 0) {
      car.visible = false;
      const rivals = scene.userData.rivals;
      if (rivals) rivals.visible = false;
      cube.position.set(x, 1.14, z);
      cube.update(renderer, scene);
      car.visible = true;
      if (rivals) rivals.visible = true;
      lastProbe.copy(car.position);
    }
    mirror.copy(camera);
    mirror.position.y *= -1;
    const dir = camera.getWorldDirection(new T.Vector3());
    dir.y *= -1;
    mirror.lookAt(mirror.position.clone().add(dir));
    renderer.setRenderTarget(rt);
    renderer.render(scene, mirror);
    renderer.setRenderTarget(null);
    road.visible = true;
    let amount = Math.floor(weather.rain * drops);
    for (let i = 0; i < amount; i++) {
      const [a, b, c, l] = seeds[i],
        j = i * 6;
      buf[j] = ((a - ((time * 1.63) % 44) - eyes.x + 4400) % 44) - 22 + eyes.x;
      buf[j + 1] = (b - (time % 1) * 16 + 16) % 16;
      buf[j + 2] = ((c - eyes.z + 4400) % 44) - 22 + eyes.z;
      buf[j + 3] = buf[j] + l * 0.105;
      buf[j + 4] = buf[j + 1] + l;
      buf[j + 5] = buf[j + 2] - 0.012;
    }
    rains.visible = amount > 0;
    rainGeo.setDrawRange(0, amount * 2);
    attr.needsUpdate = true;
    post.render();
    frames++;
  }
  return { scene, camera, render, probe, renderer, resize, light };
}
export function player(scene, probe, light) {
  const cars = [],
    paints = [0xa7c6e4, 0xf9a90f, 0x981128, 0x235bbc, 0x171d28, 0x5ad4ae];
  const paint = uniform(new T.Color(paints[0]));
  const N = normalWorld,
    V = cameraPosition.sub(positionWorld).normalize(),
    fresnel = N.dot(V).abs().oneMinus().pow(3.7);
  const env = (level) => cubeTexture(probe.texture, reflectVector, float(level)).rgb;
  const sky = N.y.mul(0.46).add(0.54),
    edge = N.dot(vec3(0.71, 0.61, 0.33))
      .clamp()
      .pow(4),
    red = N.dot(vec3(-0.93, 0.28, 0.26))
      .clamp()
      .pow(3);
  const diffuse = vec3(0.055, 0.073, 0.091)
    .add(vec3(0.31, 0.35, 0.43).mul(sky))
    .add(edge.mul(vec3(0.34, 0.51, 0.72)))
    .add(red.mul(vec3(0.73, 0.107, 0.065)))
    .mul(positionWorld.y.smoothstep(0.06, 0.83).mul(0.82).add(0.18));
  const mats = {};
  function node(key, value) {
    const m = new T.MeshBasicNodeMaterial({ side: T.DoubleSide });
    m.colorNode = value;
    mats[key] = m;
  }
  node(
    'paint',
    paint
      .mul(diffuse.add(env(4).mul(0.41)))
      .add(env(1.45).mul(fresnel.mul(0.46).add(0.31)))
      .add(fresnel.mul(0.092)),
  );
  node(
    'glass',
    vec3(0.006, 0.013, 0.027)
      .add(env(0.85).mul(fresnel.mul(0.58).add(0.235)))
      .add(sky.pow(6).mul(vec3(0.025, 0.041, 0.089))),
  );
  node('red', vec3(9, 0.115, 0.093).mul(light));
  node('lamp', vec3(6, 7, 10));
  node('lens', vec3(0.061, 0.001, 0.005).add(env(1).mul(0.054)));
  for (let [n, c, v] of [
    ['chrome', 0x686379, 0.71],
    ['mirror', 0x232237, 0.62],
    ['trim', 0x222531, 0.094],
    ['rim', 0x45434d, 0.32],
    ['black', 0x101119, 0.031],
    ['rubber', 0x171722, 0.009],
    ['gold', 0xee6825, 0.12],
    ['matte', 0x393845, 0.053],
  ])
    node(
      n,
      vec3(new T.Color(c))
        .mul(diffuse)
        .add(
          env(v > 0.1 ? 1.7 : 3.5)
            .mul(v)
            .mul(fresnel.add(0.68)),
        ),
    );
  const shadow = fadeTex();
  for (let [idx, n] of ['Kaito-R', 'Nami-S'].entries()) {
    const car = new T.Group(),
      body = new T.Group(),
      wheels = [];
    car.add(body);
    scene.add(car);
    cars.push(car);
    car.visible = !idx;
    car.userData = { body, wheels };
    for (let [id, g] of Object.entries(carData[n])) {
      const [type, m] = id.split(':');
      if (type === 'Coachwork') body.add(new T.Mesh(g, mats[m]));
    }
    for (let s of [-1, 1])
      for (let z of [-1.36, 1.37]) {
        const pivot = new T.Group(),
          wheel = new T.Group();
        wheel.rotation.y = s < 0 ? Math.PI : 0;
        for (let [id, g] of Object.entries(carData[n]))
          if (id.startsWith('Wheel:')) wheel.add(new T.Mesh(g, mats[id.split(':')[1]]));
        pivot.add(wheel);
        pivot.position.set(0.864 * s, 0.35, z);
        car.add(pivot);
        wheels.push({ pivot, wheel, s, z });
      }
    const plate = canvasTex(512, 260, (c) => {
      c.fillStyle = '#eeeada';
      c.fillRect(0, 0, 512, 260);
      c.fillStyle = '#102d2c';
      c.font = 'bold 60px "Yu Gothic",sans-serif';
      c.fillText('品川  302', 122, 65);
      c.font = 'bold 63px "Yu Gothic"';
      c.fillText('せ', 18, 185);
      c.font = 'bold 158px Bahnschrift,Arial';
      c.fillText(idx ? '21-16' : '86-27', 88, 228, 402);
      for (let x of [62, 450]) {
        c.beginPath();
        c.arc(x, 42, 11, 0, 7);
        c.fill();
      }
    });
    const plaque = new T.Mesh(
      new T.PlaneGeometry(0.373, 0.195),
      new T.MeshBasicMaterial({ map: plate, color: 0xdeddfa }),
    );
    plaque.position.set(0, 0.45, 2.328);
    body.add(plaque);
    const badge = canvasTex(512, 64, (c) => {
      c.font = 'bold 58px Arial';
      c.fillStyle = '#d7d9ec';
      c.textAlign = 'center';
      c.fillText(idx ? 'N  A  M  I' : 'K  A  I  T  O', 256, 59);
    });
    const emblem = new T.Mesh(
      new T.PlaneGeometry(0.366, 0.044),
      new T.MeshBasicMaterial({ map: badge, transparent: true, depthWrite: false }),
    );
    emblem.position.set(0, 0.633, 2.29);
    body.add(emblem);
    let glows = [];
    for (let s of [-1, 1])
      for (let a of [0, 1]) {
        const glow = new T.Sprite(
          new T.SpriteMaterial({
            map: shadow,
            color: 0xff0015,
            transparent: true,
            depthWrite: false,
            blending: T.AdditiveBlending,
            opacity: 0.52,
          }),
        );
        glow.position.set(s * (a ? 0.758 : 0.496), 0.717, 2.34);
        glow.scale.set(0.87, 0.63, 1);
        body.add(glow);
        glows.push(glow);
      }
    car.userData.glows = glows;
  }
  // Rival cars instance the Blender bodies and tyres. Keep them out of the probe pass.
  const rivals = (scene.userData.rivals = new T.Group());
  scene.add(rivals);
  const entries = [];
  for (let [i, color] of [0xff5214, 0x224bea, 0xfec325].entries()) {
    const group = new T.Group(),
      n = i === 1 ? 'Kaito-R' : 'Nami-S';
    rivals.add(group);
    const paintMat = new T.MeshBasicNodeMaterial({ side: T.DoubleSide });
    paintMat.colorNode = vec3(new T.Color(color)).mul(diffuse).add(env(1.4).mul(0.19));
    const tyres = [];
    for (const [id, g] of Object.entries(carData[n])) {
      let [part, key] = id.split(':');
      if (part === 'Coachwork') group.add(new T.Mesh(g, key === 'paint' ? paintMat : mats[key]));
      else
        for (let s of [-1, 1])
          for (let z of [-1.36, 1.37]) {
            let m = new T.Mesh(g, mats[key]);
            m.position.set(s * 0.864, 0.35, z);
            m.rotation.y = s === 1 ? 0 : Math.PI;
            group.add(m);
            tyres.push(m);
          }
    }
    let plate = new T.Mesh(
      new T.BoxGeometry(0.363, 0.186, 0.02),
      new T.MeshBasicMaterial({ color: 0xdaddcf }),
    );
    plate.position.set(0, 0.45, 2.331);
    group.add(plate);
    entries.push({ group, tyres });
  }
  let rot = 0;
  return {
    cars,
    paints,
    opponents(others) {
      for (let [i, { group, tyres }] of entries.entries()) {
        let r = others[i];
        group.visible = !!r && !r.done;
        if (!group.visible) continue;
        group.position.set(r.x, 0, r.z);
        group.rotation.y = r.angle;
        for (let t of tyres) t.rotation.x = (-Math.sign(t.position.x) * r.dist) / 0.35;
      }
    },
    set(i, color) {
      cars.forEach((c, j) => (c.visible = i === j));
      paint.value.setHex(paints[color]);
    },
    update(d, dt) {
      const car = cars[d.model];
      car.position.set(d.x, 0, d.z);
      car.rotation.y = d.angle;
      const { body, wheels, glows } = car.userData;
      body.rotation.set(d.pitch, 0, d.roll);
      body.position.y = d.heave;
      rot -= (d.v * dt) / 0.35;
      for (let { pivot, wheel, s, z } of wheels) {
        pivot.rotation.y = z < 0 ? d.steer : 0;
        wheel.rotation.x = s * rot;
        pivot.position.y = 0.35 + 0.005 * Math.sin(d.travel * 1.17 + z + s);
      }
      for (let g of glows) g.material.opacity = d.brake ? 0.64 : 0.26;
      return car;
    },
  };
}
