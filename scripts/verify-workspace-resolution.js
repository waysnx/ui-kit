#!/usr/bin/env node

// Verify the ranges consumers actually receive, including peers and the aggregate.
// Run after installing the workspace. No registry access or publishing is needed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, execSync } = require('node:child_process');

const packagesDir = path.resolve(__dirname, '../packages');
const packages = new Map();
for (const folder of fs.readdirSync(packagesDir)) {
  const dir = path.join(packagesDir, folder);
  const file = path.join(dir, 'package.json');
  if (!fs.existsSync(file)) continue;
  const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
  packages.set(manifest.name, { dir, manifest });
}

function pack(dir) {
  // A fresh destination keeps any existing tarballs untouched.
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'waysnx-pack-'));
  try {
    execSync(process.platform === 'win32'
      ? 'pnpm pack --pack-destination "%WAYSNX_PACK_DIR%"'
      : 'pnpm pack --pack-destination "$WAYSNX_PACK_DIR"', {
      cwd: dir,
      env: { ...process.env, WAYSNX_PACK_DIR: dest },
    });
    const files = fs.readdirSync(dest).filter(file => file.endsWith('.tgz'));
    assert.equal(files.length, 1, 'Expected one tarball for ' + dir);
    return JSON.parse(execFileSync('tar', [
      '-xOf', path.join(dest, files[0]), 'package/package.json',
    ], { encoding: 'utf8' }));
  } finally {
    fs.rmSync(dest, { recursive: true, force: true });
  }
}

const formBuilder = '@waysnx/ui-form-builder';
assert.equal(packages.get('@waysnx/ui-kit')?.manifest.dependencies?.[formBuilder], 'workspace:^',
  'The aggregate must include ui-form-builder');

let checked = 0;
for (const [name, { dir, manifest }] of packages) {
  if (manifest.private) continue;
  let packed;
  for (const section of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
    for (const [dependency, range] of Object.entries(manifest[section] || {})) {
      if (!packages.has(dependency) && !range.startsWith('workspace:')) continue;
      const target = packages.get(dependency);
      const label = name + ' ' + section + ' ' + dependency;
      assert.ok(target, 'Unknown package: ' + label);
      assert.equal(range, 'workspace:^', label);
      packed ??= pack(dir);
      const expected = '^' + target.manifest.version;
      assert.equal(packed[section]?.[dependency], expected, label);
      console.log(label + ' -> ' + expected);
      checked++;
    }
  }
}
console.log('Verified ' + checked + ' packed workspace ranges.');
