import { clamp, B, random } from './util';
export const $ = (id) => document.getElementById(id);
export const duration = (t) =>
  `${String(Math.floor(t / 60)).padStart(2, '0')}:${(t % 60).toFixed(2).padStart(5, '0')}`;
export const weatherName = ['Dynamic', 'Clear', 'Heavy rain'];
const lime = '#e3ff39';
const digits = [
  'M18 0H42Q55 0 55 14V64Q55 80 39 80H14Q0 80 0 66V16Q0 0 18 0M20 14Q16 14 16 19V62Q16 66 20 66H35Q39 66 39 61V18Q39 14 35 14Z',
  'M4 11 26 0H45V80H28V17L4 28Z',
  'M0 27V15Q0 0 16 0H40Q55 0 55 15V29Q55 38 43 45L18 60V66H55V80H0V59Q0 52 8 48L39 29V17Q39 14 35 14H20Q16 14 16 18V27Z',
  'M1 0H54V16L36 33H40Q55 33 55 47V65Q55 80 40 80H0V65H35Q39 65 39 61V50Q39 46 35 46H13V34L34 15H1Z',
  'M27 0H48V48H56V62H48V80H32V62H0V45ZM32 17 14 48H32Z',
  'M2 0H54V14H17V31H40Q55 31 55 45V64Q55 80 39 80H0V66H35Q39 66 39 62V49Q39 45 35 45H2Z',
  'M54 0V14H20Q16 14 16 19V31H41Q55 31 55 45V66Q55 80 40 80H15Q0 80 0 66V16Q0 0 16 0ZM16 45V62Q16 66 20 66H35Q39 66 39 62V49Q39 45 35 45Z',
  'M0 0H55V16L25 80H6L37 15H0Z',
  'M15 0H40Q54 0 54 14V27Q54 36 46 39Q55 42 55 51V66Q55 80 40 80H15Q0 80 0 66V51Q0 42 9 39Q1 36 1 27V14Q1 0 15 0M20 14Q16 14 16 18V28Q16 32 20 32H35Q39 32 39 28V18Q39 14 35 14ZM20 46Q16 46 16 50V62Q16 66 20 66H35Q39 66 39 62V50Q39 46 35 46Z',
  'M1 80V66H35Q39 66 39 61V49H14Q0 49 0 35V14Q0 0 15 0H40Q55 0 55 14V64Q55 80 39 80ZM39 35V18Q39 14 35 14H20Q16 14 16 18V31Q16 35 20 35Z',
];
function drawSpeed(speed) {
  let chars = String(speed).padStart(3, '0');
  $('speed').innerHTML = [...chars]
    .map(
      (n, i) =>
        `<svg class="${speed < 10 ** (2 - i) && i < 2 ? 'dim' : ''}" viewBox="0 0 55 80"><path fill-rule="evenodd" d="${digits[n]}"/></svg>`,
    )
    .join('');
}
function tach(d) {
  let ctx = $('dial').getContext('2d'),
    rpm = d.rpm / 1000;
  ctx.resetTransform();
  ctx.clearRect(0, 0, 680, 544);
  ctx.scale(2, 2);
  ctx.translate(184, 170);
  const a = (i) => ((-192 + i * 23.3) * Math.PI) / 180;
  const arc = (r, s, e, w, c) => {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.arc(0, 0, r, a(s), a(e));
    ctx.stroke();
  };
  let bg = ctx.createRadialGradient(0, 0, 20, 0, 0, 146);
  bg.addColorStop(0, 'rgba(8,12,23,.39)');
  bg.addColorStop(0.74, 'rgba(7,11,18,.34)');
  bg.addColorStop(1, 'rgba(8,11,18,0)');
  ctx.fillStyle = bg;
  ctx.fillRect(-153, -156, 310, 260);
  arc(135, 0, 8.52, 8, '#eef2ff32');
  arc(143, 0, 8.55, 1.3, '#ffffff73');
  for (let j = 0; j <= 85; j++) {
    let v = j / 10,
      red = v >= 7.3,
      major = j % 10 === 0;
    ctx.save();
    ctx.rotate(a(v));
    ctx.fillStyle = red ? '#ff404b' : v < rpm ? lime : major ? 'white' : '#ffffffa6';
    ctx.fillRect(major ? 118 : 125, major ? -1.6 : -0.66, major ? 12 : 5, major ? 3.2 : 1.32);
    ctx.restore();
    if (major) {
      ctx.fillStyle = red ? '#ff4c56' : 'white';
      ctx.font = 'italic bold 16px Bahnschrift, Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(j / 10, 104 * Math.cos(a(v)), 104 * Math.sin(a(v)) + 1);
    }
  }
  for (let i = 0; i < 43; i++) {
    let h = i * 0.2;
    if (h < rpm || h > 7.2) arc(135, h, h + 0.173, 8.6, h > 7.2 ? '#fa354a' : lime);
  }
  ctx.save();
  ctx.rotate(a(rpm));
  ctx.shadowColor = lime;
  ctx.shadowBlur = 9;
  ctx.fillStyle = lime;
  ctx.beginPath();
  ctx.moveTo(115, 0);
  ctx.lineTo(151, -3);
  ctx.lineTo(151, 3);
  ctx.fill();
  ctx.restore();
}
function path(ctx, pts, color, size) {
  ctx.strokeStyle = color;
  ctx.lineWidth = size;
  ctx.beginPath();
  for (let p of pts) ctx.lineTo(p.x, p.z);
  ctx.stroke();
}
function dot(ctx, x, y, r, c) {
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
const streets = document.createElement('canvas');
streets.width = streets.height = 1536;
function paintMap() {
  const c = streets.getContext('2d'),
    R = random(197);
  c.translate(768, 768);
  c.scale(2, 2);
  c.fillStyle = '#101522';
  c.fillRect(-384, -384, 768, 768);
  for (let i = -4; i < 4; i++)
    for (let j = -4; j < 4; j++) {
      const x = i * B,
        z = j * B;
      c.fillStyle = '#252d3a';
      c.fillRect(x + 7, z + 7, 98, 98);
      for (let m = 0; m < 5; m++)
        for (let n = 0; n < 5; n++) {
          let u = x + 9 + m * 19,
            v = z + 9 + n * 19;
          c.fillStyle = ['#1a2130', '#1e2531', '#191f2c', '#121b28', '#202732'][Math.floor(R() * 5)];
          c.fillRect(u, v, 16, 16);
          if (R() < 0.41) {
            c.fillStyle = '#303744';
            c.fillRect(u + 4, v + 3, 6 + R() * 8, 9);
          }
        }
      for (let k of [21, 45, 89]) {
        let a = k + R() * 8;
        c.fillStyle = '#3f4854';
        c.fillRect(x + a, z + 6, 1.2, 99);
        c.fillRect(x + 6, z + a, 99, 1.2);
      }
    }
  for (let i = -3; i <= 3; i++) {
    let x = B * i;
    for (let w of [13, 9]) {
      c.fillStyle = w === 13 ? '#242a38' : '#707987';
      c.fillRect(x - w / 2, -336, w, 672);
      c.fillRect(-336, x - w / 2, 672, w);
    }
  }
  for (let z of [-153, 201]) {
    c.setLineDash([4, 3]);
    path(
      c,
      [
        { x: -389, z },
        { x: 389, z },
      ],
      '#9395a3',
      2.5,
    );
    c.setLineDash([]);
  }
}
export function map(sim, full = false) {
  let ctx = $(full ? 'bigmap' : 'map').getContext('2d'),
    { d, route } = sim,
    a = full ? 0 : d.angle,
    scale = full ? 0.73 : 1.405,
    size = full ? 560 : 480;
  ctx.resetTransform();
  ctx.clearRect(0, 0, size, size);
  ctx.translate(size / 2, size / 2);
  if (!full) {
    dot(ctx, 0, 0, 222, '#0a0f1ac9');
    ctx.strokeStyle = '#edf5ff91';
    ctx.lineWidth = 3;
    ctx.stroke();
    dot(ctx, 0, 0, 212, '#0e121a');
    ctx.clip();
  }
  ctx.save();
  ctx.rotate(a);
  ctx.scale(scale, scale);
  if (!full) ctx.translate(-d.x, -d.z);
  ctx.globalAlpha = 0.92;
  ctx.drawImage(streets, -384, -384, 768, 768);
  ctx.globalAlpha = 1;
  ctx.lineJoin = ctx.lineCap = 'round';
  const pts = route.path.filter((p, i) => i % 3 === 0 && p.d >= sim.progress - 3);
  path(ctx, pts, '#050b13', full ? 12 : 10);
  path(ctx, pts, lime, full ? 7 : 5.7);
  if (!full)
    for (let c of sim.traffic)
      if (!c.hidden && Math.abs(c.x - d.x) < 156 && Math.abs(c.z - d.z) < 156)
        dot(ctx, c.x, c.z, 2.9, '#fff9');
  for (let r of sim.rivals) if (!r.done) dot(ctx, r.x, r.z, 6, '#ff6748');
  if (full) {
    for (let q of route.gates) {
      dot(ctx, q.x, q.z, 11, '#0a0f1e');
      dot(ctx, q.x, q.z, 6, lime);
    }
  } else {
    const g = route.gates[sim.gate];
    if (g) {
      let dx = g.x - d.x,
        dz = g.z - d.z,
        k = Math.min(102 / Math.hypot(dx, dz), 1);
      ctx.save();
      ctx.translate(d.x + dx * k, d.z + dz * k);
      ctx.rotate(-a);
      dot(ctx, 0, 0, 17, '#111522');
      ctx.strokeStyle = lime;
      ctx.lineWidth = 2;
      ctx.stroke();
      for (let x = 0; x < 4; x++)
        for (let y = 0; y < 3; y++) {
          ctx.fillStyle = (x + y) % 2 ? '#1a2031' : '#fff';
          ctx.fillRect(-10 + x * 5, -8 + y * 5, 5, 5);
        }
      ctx.restore();
    }
  }
  ctx.restore();
  if (!full) {
    ctx.save();
    ctx.rotate(a);
    ctx.translate(0, -192);
    ctx.rotate(-a);
    dot(ctx, 0, 0, 18, '#0c101d');
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('N', 0, 10);
    ctx.restore();
  }
  if (full) {
    ctx.translate(d.x * scale, d.z * scale);
    ctx.rotate(-d.angle);
    ctx.scale(0.52, 0.52);
  }
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#080e1d';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -32);
  ctx.lineTo(-23, 23);
  ctx.lineTo(0, 14);
  ctx.lineTo(23, 23);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
  ctx.resetTransform();
}
let lastSpeed = -1,
  lastUpdate = -1,
  toastUntil = 0;
export function message(s, seconds = 1.6) {
  toastUntil = performance.now() + seconds * 1000;
  $('notice').hidden = false;
  $('notice').className = '';
  $('notice').textContent = s;
}
export function initHud() {
  paintMap();
  drawSpeed(0);
  $('loading').hidden = true;
  $('hud').hidden = false;
}
export function hud(sim, now) {
  if (now - lastUpdate < 1000 / 40) return;
  lastUpdate = now;
  let { d, route, mode, gate, weather } = sim;
  const speed = Math.round(3.6 * Math.hypot(d.v, d.lateral));
  if (speed !== lastSpeed) {
    drawSpeed(speed);
    lastSpeed = speed;
  }
  $('gear').textContent = d.v < -0.24 ? 'R' : speed === 0 ? 'N' : d.gear;
  $('abs').classList.toggle('on', d.brake);
  $('tcs').classList.toggle('on', d.slip > 0.16);
  tach(d);
  map(sim);
  let race = mode !== 'roam';
  $('mode').textContent = race ? 'STREET RACE' : 'FREE ROAM';
  $('event').hidden = race;
  $('timing').hidden = !race;
  $('navigation').hidden = mode !== 'race';
  $('courseName').textContent = route.title;
  $('weatherIcon').setAttribute('href', weather.rain > 0.09 ? '#rain' : '#moon');
  const mins = (22 * 60 + 48 + Math.floor(sim.time / 25)) % 1440;
  $('clock').textContent =
    `${String((mins / 60) | 0).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
  $('zone').textContent =
    d.z < -162 ? 'KANDA' : d.x > 141 ? 'GINZA' : d.z > 141 ? 'SHIBUYA' : d.x < -125 ? 'NAKANO' : 'SHINJUKU';
  $('hints').classList.toggle('faded', speed > 11 || race);
  if (race) {
    $('rank').textContent = sim.place + ' / 4';
    $('gates').textContent = `${gate} / ${route.gates.length}`;
    $('elapsed').textContent = duration(sim.elapsed);
    let g = route.gates[gate];
    if (g) {
      let dx = g.x - d.x,
        dz = g.z - d.z,
        angle = Math.atan2(dx, -dz) + d.angle;
      let reach = Math.hypot(g.corner.x - d.x, g.corner.z - d.z);
      let turn = g.dir !== 'FINISH' && g.d - sim.progress > 16 && reach < 85;
      let warning = turn && d.v > 12 && (d.v * d.v) / 20 + 9 > reach;
      $('navigation').style.borderColor = warning ? '#ff5239' : lime;
      $('arrow').style.color = warning ? '#ff5239' : lime;
      $('arrow').textContent = g.dir === 'FINISH' ? '⚑' : turn ? (g.dir === 'RIGHT' ? '↱' : '↰') : '↑';
      $('arrow').style.transform = $('arrow').textContent === '↑' ? `rotate(${angle}rad)` : '';
      $('direction').textContent =
        (warning ? 'BRAKE  ·  ' : '') + Math.round(turn ? reach : Math.hypot(dx, dz)) + ' m';
    }
  }
  if (mode === 'count' || (mode === 'race' && sim.elapsed < 0.7)) {
    $('notice').hidden = false;
    $('notice').className = 'count';
    $('notice').textContent = mode === 'count' ? Math.min(3, Math.ceil(sim.count)) : 'GO!';
  } else if (now > toastUntil) $('notice').hidden = true;
  $('combo').hidden = !(d.drift > 4);
  if (d.drift > 4) $('combo').textContent = `${Math.floor(d.drift)}   DRIFT`;
}
