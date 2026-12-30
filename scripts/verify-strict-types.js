// Check public package exports in strict NodeNext and Bundler consumers.
// Run after building the workspace.
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const root = path.resolve(__dirname, '..');
const ts = createRequire(path.join(root, 'packages/ui-core/package.json'))('typescript');
const temporary = [];
try {
  const files = [];
  for (const folder of fs.readdirSync(path.join(root, 'packages'))) {
    const dir = path.join(root, 'packages', folder);
    const manifest = path.join(dir, 'package.json');
    if (!fs.existsSync(manifest)) continue;
    const pkg = JSON.parse(fs.readFileSync(manifest, 'utf8'));
    if (pkg.private) continue;
    const fixture = fs.mkdtempSync(path.join(dir, 'type-check-'));
    temporary.push(fixture);
    for (const ext of ['mts', 'cts']) {
      const file = path.join(fixture, 'consumer.' + ext);
      fs.writeFileSync(file, 'import * as library from ' + JSON.stringify(pkg.name) + ';\nvoid library;\n');
      files.push(file);
    }
  }
  for (const [module, moduleResolution, inputs] of [
    [ts.ModuleKind.NodeNext, ts.ModuleResolutionKind.NodeNext, files],
    [ts.ModuleKind.ESNext, ts.ModuleResolutionKind.Bundler, files.filter(f => f.endsWith('.mts'))],
  ]) {
    const program = ts.createProgram(inputs, {
      module, moduleResolution, target: ts.ScriptTarget.ES2022,
      strict: true, noEmit: true, skipLibCheck: false, esModuleInterop: true,
    });
    const errors = ts.getPreEmitDiagnostics(program);
    if (errors.length) throw new Error(ts.formatDiagnosticsWithColorAndContext(errors, {
      getCurrentDirectory: () => root, getCanonicalFileName: f => f, getNewLine: () => '\n',
    }));
  }
  console.log('Strict NodeNext and Bundler checks passed for ' + temporary.length + ' packages.');
} finally {
  for (const dir of temporary) fs.rmSync(dir, { recursive: true, force: true });
}
