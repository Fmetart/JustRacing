const esbuild = require('esbuild'),
  fs = require('fs');
const read = (f) => fs.readFileSync(f, 'utf8');
let files = 'const FILES={};';
for (let f of fs.readdirSync('model').filter((n) => n.endsWith('.webp') || n.endsWith('.bin.gz'))) {
  const n = f.split('.')[0];
  files += `FILES['${n}']=Uint8Array.from(atob('${fs.readFileSync('model/' + f).toString('base64')}'),c=>c.charCodeAt(0));\n`;
}
const js = esbuild.buildSync({
  entryPoints: ['src/main.js'],
  bundle: true,
  write: false,
  minify: true,
  legalComments: 'inline',
  target: 'es2022',
}).outputFiles[0].text;
const html =
  '<!--\n' +
  read('node_modules/three/LICENSE') +
  '\n-->\n' +
  read('src/index.html')
    .replace('/*STYLE*/', () => read('src/style.css'))
    .replace('/*SCRIPT*/', () => files + js.replaceAll('</script', '<\\/script'));
fs.mkdirSync('build', { recursive: true });
fs.writeFileSync('build/NightRun.html', html);
