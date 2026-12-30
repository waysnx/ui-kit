// Run after building the workspace to verify published stylesheet entry points.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../packages');
const visited = new Set();
let entries = 0;

function checkCss(file) {
  if (visited.has(file)) return;
  visited.add(file);
  if (!fs.existsSync(file)) throw new Error('Missing stylesheet: ' + file);
  const css = fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const match of css.matchAll(/@import\s+(?:url\(\s*)?["']([^"']+)["']/g)) {
    const specifier = match[1];
    if (specifier.startsWith('.')) checkCss(path.resolve(path.dirname(file), specifier));
  }
}

for (const folder of fs.readdirSync(root)) {
  const dir = path.join(root, folder);
  const manifest = path.join(dir, 'package.json');
  if (!fs.existsSync(manifest)) continue;
  const pkg = JSON.parse(fs.readFileSync(manifest, 'utf8'));
  for (const [key, target] of Object.entries(pkg.exports || {})) {
    if (!key.endsWith('.css') || typeof target !== 'string') continue;
    checkCss(path.resolve(dir, target));
    if (pkg.sideEffects === false) throw new Error(pkg.name + ' drops CSS side effects');
    entries++;
  }
  for (const file of ['dist/index.js', 'dist/index.cjs']) {
    const output = path.join(dir, file);
    if (!fs.existsSync(output)) continue;
    const js = fs.readFileSync(output, 'utf8');
    if (/(?:\bimport\s*(?:\(\s*)?|\brequire\s*\(\s*)["'][^"']+\.css["']/.test(js)) {
      throw new Error(pkg.name + ' imports CSS from JavaScript: ' + file);
    }
  }
}
console.log('Verified ' + entries + ' stylesheet exports and ' + visited.size + ' CSS files.');
