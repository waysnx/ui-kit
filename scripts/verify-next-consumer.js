// Requires pnpm, npm registry access, and a Playwright Chromium installation.
// Run after building the workspace. The temporary app is removed on exit.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const { execSync, spawn } = require('node:child_process');
const { createRequire } = require('node:module');
const root = path.resolve(__dirname, '..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'waysnx-next-'));
const run = (cmd, cwd, env = process.env) => execSync(cmd, { cwd, env, stdio: 'inherit' });
let server;
let browser;

async function main() {
  const tarballs = [];
  for (const folder of ['ui-i18n', 'ui-core', 'ui-form-builder', 'ui-layout', 'ui-feedback', 'ui-grid-builder', 'ui-kit-meta']) {
    const dest = path.join(temp, folder);
    fs.mkdirSync(dest);
    run(process.platform === 'win32'
      ? 'pnpm pack --pack-destination "%WAYSNX_DEST%"'
      : 'pnpm pack --pack-destination "$WAYSNX_DEST"',
    path.join(root, 'packages', folder), { ...process.env, WAYSNX_DEST: dest });
    const files = fs.readdirSync(dest).filter(f => f.endsWith('.tgz'));
    assert.equal(files.length, 1);
    tarballs.push(path.join(dest, files[0]));
  }
  const app = path.join(temp, 'app-project');
  fs.mkdirSync(path.join(app, 'app'), { recursive: true });
  fs.writeFileSync(path.join(app, 'package.json'), JSON.stringify({
    name: 'waysnx-next-check', private: true,
  }));
  const env = { ...process.env };
  tarballs.forEach((file, i) => { env['WAYSNX_TGZ_' + i] = file; });
  const args = tarballs.map((_, i) => process.platform === 'win32'
    ? '"%WAYSNX_TGZ_' + i + '%"' : '"$WAYSNX_TGZ_' + i + '"').join(' ');
  run('npm install --no-audit --no-fund next react react-dom ' + args, app, env);
  fs.writeFileSync(path.join(app, 'app/layout.js'), `
    import '@waysnx/ui-kit/styles.css';
    export default function Layout({ children }) {
      return <html lang="en"><body>{children}</body></html>;
    }
  `);
  fs.writeFileSync(path.join(app, 'app/page.js'), `
    import Counter from './Counter';
    export default function Page() { return <main><Counter /></main>; }
  `);
  fs.writeFileSync(path.join(app, 'app/Counter.js'), `
    'use client';
    import { useState } from 'react';
    import { Button } from '@waysnx/ui-kit';
    export default function Counter() {
      const [count, setCount] = useState(0);
      return <Button onClick={() => setCount(n => n + 1)}>Count {count}</Button>;
    }
  `);
  run('npm exec -- next build', app);
  const port = await new Promise((resolve, reject) => {
    const socket = net.createServer();
    socket.once('error', reject);
    socket.listen(0, '127.0.0.1', () => {
      const port = socket.address().port;
      socket.close(() => resolve(port));
    });
  });
  const nextBin = path.join(app, 'node_modules/next/dist/bin/next');
  server = spawn(process.execPath, [nextBin, 'start', '-H', '127.0.0.1', '-p', String(port)], {
    cwd: app, stdio: 'inherit',
  });
  const url = 'http://127.0.0.1:' + port;
  let response;
  for (let i = 0; i < 60; i++) {
    if (server.exitCode !== null) throw new Error('Next server exited');
    try { response = await fetch(url); break; } catch {}
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  assert.ok(response?.ok, 'Next server did not respond successfully');
  assert.match(await response.text(), /Count (?:<!-- -->)?0/);
  const playwright = createRequire(path.join(root, 'playwright/package.json'))('@playwright/test');
  browser = await playwright.chromium.launch({ headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  await page.goto(url);
  const button = page.getByRole('button', { name: 'Count 0' });
  await button.click();
  await page.getByRole('button', { name: 'Count 1' }).waitFor();
  assert.deepEqual(errors, []);
  console.log('Next.js production build, SSR and Chromium hydration passed.');
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  if (browser) await browser.close();
  if (server) {
    server.kill();
    if (server.exitCode === null) await new Promise(resolve => server.once('exit', resolve));
  }
  fs.rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
});
