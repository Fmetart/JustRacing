import * as T from 'three/webgpu';
import { assets, clamp, mix, lerpAngle, B } from './util';
import { graphics, player } from './render';
import { city } from './city';
import { Drive, courses, course } from './drive';
import { populate } from './actors';
import { AudioEngine } from './audio';
import { $, hud, initHud, message, weatherName, duration, map } from './hud';
const store = {
  get(k, def) {
    try {
      return JSON.parse(localStorage.getItem('nightrun.' + k)) ?? def;
    } catch {
      return def;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('nightrun.' + k, JSON.stringify(v));
    } catch {}
  },
};
async function start() {
  const tex = await assets();
  let { scene, camera, render, probe, light, renderer, resize } = await graphics(tex, $('game'));
  const backend = renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2';
  const district = city(scene, tex),
    garage = player(scene, probe, light),
    sim = new Drive(),
    actors = populate(scene),
    d = sim.d,
    sound = new AudioEngine();
  let cam = 0,
    menu = '',
    angle = d.angle,
    offset = 1,
    orbit = 0,
    pointer = null,
    returning = false,
    paused = false,
    playing = false,
    last = 0,
    acc = 0,
    frames = 0,
    measure = 0,
    avg = 0,
    fps = 0,
    quality = 1,
    soundOff = store.get('mute', false),
    colors = store.get('colors', [0, 1]),
    laps = store.get('times', []),
    perf = false,
    manualHud = false;
  d.model = store.get('model', 0);
  garage.set(d.model, colors[d.model]);
  const telemetry = { backend, fps: 0, scale: 1 };
  window.raceStats = telemetry;
  if (new URLSearchParams(location.search).has('test')) window.testGame = { sim, garage, renderer };
  let previousScore = 0,
    lastAudio = 0;
  const labels = ['Chase', 'Wide chase', 'Hood', 'Bumper'],
    carNames = ['Kaito R', 'Nami S'],
    tints = ['Glacier', 'Sunburst', 'Vermilion', 'Voltage', 'Graphite', 'Jade'];
  function updateAudio() {
    if (!soundOff && !sound.on) sound.enable();
    if (soundOff && sound.on) sound.mute();
    $('audioIcon').setAttribute('href', sound.on ? '#sound' : '#mute');
  }
  function toggleAudio() {
    soundOff = sound.on;
    store.set('mute', soundOff);
    updateAudio();
    message(soundOff ? 'Sound off' : 'Sound on');
  }
  function setWeather() {
    sim.weather.mode = (sim.weather.mode + 1) % 3;
    message('Weather  /  ' + weatherName[sim.weather.mode]);
    if (menu === 'pause') open('pause');
  }
  function cameraChange() {
    cam = (cam + 1) % 4;
    orbit = 0;
    offset = 0;
    message(labels[cam]);
  }
  function reset() {
    sim.reset();
    angle = d.angle;
    orbit = 0;
    offset = 0;
    message('Back on the road');
  }
  function race() {
    sim.start();
    angle = 0;
    orbit = 0;
    offset = 0;
    updateAudio();
    close();
  }
  function close() {
    if (menu === 'garage') {
      orbit = 0;
      returning = false;
    }
    menu = '';
    paused = false;
    last = measure = performance.now();
    frames = 0;
    $('overlay').hidden = true;
    $('hud').hidden = manualHud;
    $('game').focus({ preventScroll: true });
    $('overlay').className = '';
    garage.cars[d.model].visible = true;
  }
  const btn = (key, txt, label = '', css = '') =>
    `<button data-action="${key}" class="${css}">${txt}<small>${label}</small></button>`;
  function open(which) {
    if (which === 'garage' && sim.mode !== 'roam') {
      message('Garage available in free roam');
      return;
    }
    if (which === 'garage') {
      d.v = d.yaw = d.lateral = d.steer = d.pitch = d.roll = d.heave = 0;
      d.gear = 1;
      d.rpm = 930;
    }
    menu = which;
    paused = true;
    sim.keys.clear();
    pointer = null;
    $('hud').hidden = true;
    $('overlay').hidden = false;
    $('overlay').className = which;
    sound.update(sim, true);
    let kicker = '',
      title = '',
      body = '';
    if (which === 'pause') {
      kicker = 'NIGHTRUN   /   TOKYO';
      title = 'Paused';
      body =
        btn('resume', 'Resume', 'ESC', 'primary') +
        btn('restart', sim.mode === 'roam' ? 'Start race' : 'Restart race', sim.route.title) +
        (sim.mode === 'roam'
          ? btn('garage', 'Garage', carNames[d.model])
          : btn('quit', 'Leave race', 'Free roam')) +
        btn('map', 'Route map', 'TAB') +
        btn('weather', 'Weather', weatherName[sim.weather.mode]) +
        btn('sound', 'Engine & ambience', sound.on ? 'On' : 'Off') +
        btn('perf', 'Performance readout', perf ? 'On' : 'Off') +
        `<p class="help">WASD / Arrows  ·  Drive　 Space  ·  Handbrake<br>C  ·  Camera　 R  ·  Recover　 H  ·  Hide HUD<br>T  ·  Weather　 M  ·  Sound　 Drag to look around<br>${backend}　 /　 ${fps} FPS　 /　 ${Math.round(quality * 100)}% scale</p>`;
    } else if (which === 'garage') {
      kicker = 'Garage   /   0' + (d.model + 1) + ' of 02';
      title = carNames[d.model];
      body =
        `<p>${d.model ? 'Lightweight fastback　 /　 1,320 kg' : 'Twin-turbo coupe　 /　 1,480 kg'}</p>` +
        btn('model', 'Switch car', carNames[1 - d.model] + '　›') +
        `<div class="swatches">${garage.paints.map((v, i) => `<button class="swatch ${colors[d.model] === i ? 'selected' : ''}" data-action="paint${i}" title="${tints[i]}" aria-label="${tints[i]}" style="background:#${v.toString(16).padStart(6, '0')}"></button>`).join('')}</div>` +
        btn('resume', 'Drive', 'ENTER', 'primary') +
        '<p class="help">Drag the scene to inspect your car.</p>';
    } else if (which === 'map') {
      kicker = 'Tokyo   /   Street races';
      title = 'Route map';
      body =
        '<canvas id="bigmap" width="560" height="560"></canvas>' +
        (sim.mode === 'roam'
          ? courses
              .map((c, i) =>
                btn(
                  'course' + i,
                  c.title,
                  (course(i).length / 1000).toFixed(2) + ' km' + (laps[i] ? '　' + duration(laps[i]) : ''),
                  sim.index === i ? 'primary' : '',
                ),
              )
              .join('') + btn('restart', 'Start race', 'ENTER')
          : `<p>${sim.route.title}　 /　 ${sim.gate} of ${sim.route.gates.length} checkpoints</p>`) +
        btn('resume', 'Back', 'ESC');
    } else if (which === 'finish') {
      let record = !laps[sim.index] || sim.elapsed < laps[sim.index];
      if (record) {
        laps[sim.index] = sim.elapsed;
        store.set('times', laps);
      }
      kicker = sim.route.title + '  /  FINISH';
      title = ['Winner', '2nd place', '3rd place', '4th place'][sim.place - 1];
      body =
        `<p>Race time　 ${duration(sim.elapsed)}${record ? '　 ·　 PERSONAL BEST' : ''}<br>Best time　 ${duration(laps[sim.index])}</p>` +
        btn('restart', 'Race again', 'ENTER', 'primary') +
        btn('quit', 'Free roam', 'ESC');
    }
    $('panel').innerHTML = `<div class="kicker">${kicker}</div><h1>${title}</h1>${body}`;
    if (which === 'map') map(sim, true);
    $('overlay').scrollTop = 0;
  }
  function act(a) {
    if (a === 'resume') close();
    else if (a === 'restart') race();
    else if (a === 'quit') {
      sim.quit();
      sim.respawn = 1.5;
      close();
    } else if (a === 'garage' || a === 'map') open(a);
    else if (a === 'weather') setWeather();
    else if (a === 'sound') {
      toggleAudio();
      open('pause');
    } else if (a === 'perf') {
      perf = !perf;
      open('pause');
    } else if (a.startsWith('course')) {
      sim.setCourse(+a.at(-1));
      open('map');
    } else if (a === 'model' || a.startsWith('paint')) {
      if (a === 'model') d.model = 1 - d.model;
      else colors[d.model] = +a.at(-1);
      store.set('model', d.model);
      store.set('colors', colors);
      garage.set(d.model, colors[d.model]);
      open('garage');
    }
  }
  $('panel').onclick = (e) => {
    let a = e.target.closest('[data-action]');
    if (a) act(a.dataset.action);
  };
  $('event').onclick = race;
  $('pauseBtn').onclick = () => open('pause');
  $('audio').onclick = toggleAudio;
  $('weather').onclick = setWeather;
  $('camBtn').onclick = cameraChange;
  $('garageBtn').onclick = () => open('garage');
  $('mapBtn').onclick = () => open('map');
  function exit() {
    if (menu === 'finish') act('quit');
    else if (menu) close();
    else open('pause');
  }
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.altKey || e.ctrlKey) return;
    let k = e.code;
    if (menu && k === 'Tab' && menu !== 'map') return;
    if ((k === 'Enter' || k === 'Space') && menu && e.target.closest('button')) return;
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Tab', 'Enter'].includes(k))
      e.preventDefault();
    if (e.repeat) return;
    if (k === 'Escape' || k === 'KeyP') {
      exit();
      return;
    }
    if (k === 'KeyM') {
      toggleAudio();
      if (menu === 'pause') open('pause');
      return;
    }
    if (k === 'Enter') {
      if (menu === 'garage' || menu === 'pause' || (menu === 'map' && sim.mode !== 'roam')) close();
      else if (sim.mode === 'roam' || menu === 'finish') race();
      return;
    }
    if (menu) {
      if ((k === 'KeyG' && menu === 'garage') || (k === 'Tab' && menu === 'map')) close();
      return;
    }
    if (k === 'KeyG') open('garage');
    else if (k === 'Tab') open('map');
    else if (k === 'KeyC') cameraChange();
    else if (k === 'KeyR') reset();
    else if (k === 'KeyT') setWeather();
    else if (k === 'KeyH') {
      manualHud = !manualHud;
      $('hud').hidden = manualHud;
    } else if (k === 'KeyF') {
      perf = !perf;
    } else if (
      ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(k)
    ) {
      sim.keys.add(k);
      updateAudio();
    }
  });
  addEventListener('keyup', (e) => sim.keys.delete(e.code));
  for (let b of document.querySelectorAll('[data-key]')) {
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      sim.keys.add(b.dataset.key);
      updateAudio();
    };
    b.onlostpointercapture = () => sim.keys.delete(b.dataset.key);
  }
  $('game').onpointerdown = (e) => {
    if (paused && menu !== 'garage') return;
    pointer = { x: e.clientX, start: orbit };
    returning = false;
    $('game').setPointerCapture(e.pointerId);
  };
  $('game').onpointermove = (e) => {
    if (pointer) orbit = pointer.start + (e.clientX - pointer.x) * 0.009;
  };
  $('game').onlostpointercapture = () => {
    pointer = null;
    returning = true;
  };
  addEventListener('blur', () => {
    sim.keys.clear();
    if (!paused && (Math.abs(d.v) > 0.5 || sim.mode !== 'roam')) open('pause');
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      sim.keys.clear();
      sound.update(sim, true);
      if (!paused && playing) open('pause');
    }
    last = performance.now();
  });
  const speedText = document.createElement('output');
  speedText.style.cssText =
    'position:absolute;top:1%;left:50%;transform:translateX(-50%);background:#040812ab;padding:6px 12px;font:600 13px Bahnschrift;letter-spacing:.5px;color:#e3ff39';
  $('hud').append(speedText);
  speedText.hidden = true;
  const focus = new T.Vector3();
  let garaTime = 0;
  function chase(dt) {
    const garageView = menu === 'garage',
      speed = Math.abs(d.v);
    if (returning && !garageView) {
      orbit *= Math.exp(-dt * 5.6);
      if (Math.abs(orbit) < 0.002) orbit = 0;
    }
    if (speed > 0.3 || sim.mode !== 'roam') offset *= Math.exp(-dt * 3.3);
    angle = lerpAngle(angle, d.angle, 1 - Math.exp(-dt * 9.2));
    let a = angle + orbit;
    if (garageView) {
      garaTime += dt * 0.103;
      a = d.angle + 1.04 + Math.sin(garaTime) * 0.53 + orbit;
    } else garaTime = 0;
    const s = Math.sin(a),
      c = Math.cos(a),
      wide = cam === 1,
      fast = clamp(speed / 54);
    let fov = garageView ? 48 : 57 + fast * 12 + (wide ? 5 : 0);
    if (garageView || cam < 2) {
      let h = garageView ? 1.45 : wide ? 3.13 : 2.13 - 0.47 * offset + fast * 0.39,
        l = garageView ? 6.62 : wide ? 7.73 : 5.92 + fast * 0.68,
        k = garageView ? 0 : offset * 1.54;
      camera.position.set(d.x + s * l + c * k, h + d.heave * 0.35, d.z + c * l - s * k);
      const behind = garageView ? 0 : wide ? 5 : 2.36,
        b = garageView ? -(innerWidth / innerHeight < 1 ? 0.25 : 1.38) : -0.89 * offset;
      focus.set(
        d.x - s * behind + c * b,
        garageView ? 0.76 : wide ? 0.91 : 1.22 + fast * 0.2,
        d.z - c * behind - s * b,
      );
      for (let j = 1; j <= 15; j++) {
        let f = j / 15,
          x = mix(d.x, camera.position.x, f),
          z = mix(d.z, camera.position.z, f);
        if (Math.abs(x - Math.round(x / B) * B) > 9.3 && Math.abs(z - Math.round(z / B) * B) > 9.3) {
          camera.position.x = mix(d.x, camera.position.x, f - 0.1);
          camera.position.z = mix(d.z, camera.position.z, f - 0.1);
          camera.position.y += 1.56 * (1 - f);
          break;
        }
      }
    } else {
      const front = cam === 2 ? 0.87 : 2.42,
        y = cam === 2 ? 1.14 : 0.51;
      camera.position.set(d.x - front * Math.sin(d.angle), y + d.heave, d.z - front * Math.cos(d.angle));
      focus.set(
        d.x - 12 * Math.sin(d.angle + orbit),
        y - 0.38 + d.pitch * 4,
        d.z - 12 * Math.cos(d.angle + orbit),
      );
      fov += 7;
    }
    camera.position.y += d.crash * 0.055 * Math.sin(sim.time * 103);
    camera.lookAt(focus);
    camera.rotateZ(d.crash * Math.sin(sim.time * 64) * 0.012 + d.roll * 0.06);
    camera.fov = Math.min(100, fov + Math.max(0, 1.29 - innerWidth / innerHeight) * 42);
    camera.updateProjectionMatrix();
  }
  function frame(now) {
    let dt = clamp((now - last) * 0.001, 0, 0.08);
    last = now;
    if (!paused) {
      acc += dt;
      while (acc >= 1 / 120) {
        sim.step(1 / 120);
        acc -= 1 / 120;
      }
      if (d.score > previousScore) {
        message(`Drift  +${d.score - previousScore}     /     ${d.score} pts`);
        previousScore = d.score;
      }
      if (sim.mode === 'finished') open('finish');
      if (Math.abs(d.v) > 1) playing = true;
    }
    if (!paused || menu === 'garage' || !window.tick) {
      chase(dt);
      district(d.x, d.z, sim.time);
      actors(sim);
      garage.opponents(sim.rivals);
      const car = garage.update(d, paused ? 0 : dt);
      render(car, d, sim.weather, sim.time);
      window.tick = (window.tick || 0) + 1;
      if (!paused) hud(sim, now);
      if (!paused && now - lastAudio >= 23) {
        sound.update(sim, false);
        lastAudio = now;
      }
      frames++;
      if (now - measure > 1100) {
        fps = Math.round((frames * 1000) / (now - measure));
        measure = now;
        frames = 0;
        avg = avg ? mix(avg, fps, 0.5) : fps;
        if (now > 4600 && !paused) {
          let want =
            avg < 51 ? Math.max(0.6, quality - 0.1) : avg > 77 ? Math.min(1, quality + 0.05) : quality;
          if (want !== quality) {
            quality = want;
            resize(quality);
          }
        }
        Object.assign(telemetry, { fps, scale: quality });
        speedText.textContent = `${backend}　 ${fps} FPS　 ${Math.round(quality * 100)}%`;
      }
      speedText.hidden = !perf;
    }
    requestAnimationFrame(frame);
  }
  last = measure = performance.now();
  frame(last);
  initHud();
  hud(sim, last + 100);
  console.log('NightRun ready:', backend);
}
function fail(e) {
  console.error(e.stack || e);
  $('loading').hidden = false;
  $('loadingStatus').textContent =
    'Could not start the renderer. Please open NightRun in a hardware-accelerated browser. ' + e.message;
}
start().catch(fail);
