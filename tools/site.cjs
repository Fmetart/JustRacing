// Static browser build for GitHub project pages. Every request is relative to
// index.html so a repository subpath works, even with no custom domain.
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const esbuild = require('esbuild');
const read = (name) => fs.readFileSync(name, 'utf8');
fs.mkdirSync('dist/assets', { recursive: true });
function emit(name, bytes) {
  const rev = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
  fs.writeFileSync(`dist/assets/${name}`, bytes);
  return `./assets/${name}?v=${rev}`;
}
const files = {};
for (const name of ['city', 'lines', 'stone', 'sky', 'Kaito-R', 'Nami-S']) {
  const car = name.includes('-');
  const bytes = fs.readFileSync(`model/${name}${car ? '.bin.gz' : '.webp'}`);
  // Preserve compressed bytes for the same mesh decoder used in the offline build.
  files[name] = emit(name + (car ? '.mesh' : '.webp'), bytes);
}
const js = esbuild.buildSync({
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: true,
  write: false,
  target: 'es2022',
  legalComments: 'inline',
  banner: { js: `/*! ${read('THREE-LICENSE.txt')} */` },
}).outputFiles[0].contents;
const game = emit('game.js', js);
const bootstrap = read('src/online.js')
  .replace('__ASSET_URLS__', () => JSON.stringify(files))
  .replace('__GAME_URL__', () => JSON.stringify(game));
const html = read('src/index.html')
  .replace('/*STYLE*/', () => read('src/style.css'))
  .replace(
    '</head>',
    () => `<meta name="theme-color" content="#090c18">
<meta name="description" content="NightRun: a Tokyo night racer. Drive two original sports cars, explore neon streets, and compete on three courses.">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Crect width='48' height='48' fill='%23090c18' rx='9'/%3E%3Cpath d='M4 36L16 12H23L11 36ZM15 36L27 12H33L37 22L42 12H47L35 36L29 23L23 36Z' fill='%23e3ff39'/%3E%3C/svg%3E">
<link rel="preload" href="${game}" as="script"></head>`,
  )
  .replace('/*SCRIPT*/', () => bootstrap);
fs.writeFileSync('dist/index.html', html);
fs.writeFileSync('dist/.nojekyll', '');
console.log('Built static site: dist/index.html');
