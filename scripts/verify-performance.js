// Run after building the workspace. Measures consumer JS with dependencies external.
const { createRequire } = require('node:module');
const { resolve } = require('node:path');
const { gzipSync } = require('node:zlib');
const esbuild = createRequire(require.resolve('tsup', { paths: [resolve('packages/ui-core')] }))('esbuild');

async function measure(pkg, symbol) {
  const entry = `./packages/${pkg}/dist/index.js`;
  const source = symbol
    ? `import { ${symbol} } from '${entry}'; console.log(${symbol});`
    : `import * as exports from '${entry}'; console.log(exports);`;
  const result = await esbuild.build({
    stdin: { contents: source, resolveDir: process.cwd(), sourcefile: 'consumer.js' },
    bundle: true, write: false, minify: true, format: 'esm', platform: 'browser',
    splitting: true, outdir: '.performance-output', metafile: true,
    packages: 'external', loader: { '.css': 'empty' }, logLevel: 'silent',
  });
  const outputs = result.metafile.outputs;
  const entryKey = Object.keys(outputs).find(key => outputs[key].entryPoint === 'consumer.js');
  if (!entryKey) throw new Error('Consumer entry output missing');
  const initial = new Set();
  function visit(key) {
    if (initial.has(key) || !outputs[key]) return;
    initial.add(key);
    for (const dependency of outputs[key].imports) {
      if (!dependency.external && dependency.kind !== 'dynamic-import') visit(dependency.path);
    }
  }
  visit(entryKey);
  const files = result.outputFiles.filter(file => initial.has(require('node:path').relative(process.cwd(), file.path).replace(/\\/g, '/')) && file.path.endsWith('.js'));
  const inputs = [...initial].flatMap(key => Object.keys(outputs[key].inputs));
  const imports = [...initial].flatMap(key => outputs[key].imports.map(item => item.path));
  if (symbol === 'Button' && [...inputs, ...imports].some(name => /HtmlEditor|react-imask/i.test(name))) {
    throw new Error('Button initial bundle includes editor or masking code: ' + [...inputs, ...imports].filter(name => /HtmlEditor|react-imask/i.test(name)).join(', '));
  }
  return {
    bytes: files.reduce((sum, file) => sum + file.contents.length, 0),
    gzip: files.reduce((sum, file) => sum + gzipSync(file.contents).length, 0),
  };
}

async function main() {
  for (const [pkg, symbol] of [
    ['ui-core', 'Button'], ['ui-form-builder', 'DynamicForm'],
    ['ui-grid-builder', 'Grid'], ['ui-visualization', 'Tree'],
  ]) {
    const single = await measure(pkg, symbol);
    const all = await measure(pkg);
    console.log(`${pkg}: ${symbol} ${single.bytes} B / ${single.gzip} B gzip; all exports ${all.bytes} B / ${all.gzip} B gzip`);
    if (single.bytes >= all.bytes) throw new Error(`${pkg}: named import did not reduce bundled JS`);
  }
  console.log('Tree-shaking checks passed. CSS and external dependencies are excluded.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
