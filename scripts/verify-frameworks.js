// Run after building the workspace. Exercises Vite SSR and browser hydration
// using the workspace's existing Vite, React and jsdom installations.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const { pathToFileURL } = require('node:url');

async function main() {
  const root = path.resolve(__dirname, '..');
  const coreRequire = createRequire(path.join(root, 'packages/ui-core/package.json'));
  const storyRequire = createRequire(path.join(root, 'storybook/package.json'));
  const vitePath = path.join(path.dirname(storyRequire.resolve('vite/package.json')), 'dist/node/index.js');
  const { createServer, build } = await import(pathToFileURL(vitePath).href);
  const React = coreRequire('react');
  const { renderToString } = coreRequire('react-dom/server');
  const { JSDOM } = coreRequire('jsdom');
  const meta = path.join(root, 'packages/ui-kit-meta');
  const dir = fs.mkdtempSync(path.join(meta, 'framework-check-'));
  let server;
  let dom;
  try {
    const app = path.join(dir, 'App.mjs');
    const client = path.join(dir, 'client.mjs');
    fs.writeFileSync(app, `
      import React from 'react';
      import { Button } from '@waysnx/ui-kit';
      export function App() {
        const [count, setCount] = React.useState(0);
        return React.createElement(Button, { onClick: () => setCount(n => n + 1) }, 'Count ' + count);
      }
    `);
    fs.writeFileSync(client, `
      import React from 'react';
      import { hydrateRoot } from 'react-dom/client';
      import '@waysnx/ui-kit/styles.css';
      import { App } from './App.mjs';
      hydrateRoot(document.getElementById('root'), React.createElement(App), {
        onRecoverableError: error => window.__hydrationErrors.push(String(error))
      });
    `);
    const config = { configFile: false, root: meta, logLevel: 'error',
      resolve: { alias: [
        { find: /^react$/, replacement: coreRequire.resolve('react') },
        { find: /^react-dom\/client$/, replacement: coreRequire.resolve('react-dom/client') },
        { find: /^react-dom$/, replacement: coreRequire.resolve('react-dom') },
      ], dedupe: ['react', 'react-dom'] },
    };
    server = await createServer({ ...config, resolve: { dedupe: ['react', 'react-dom'] },
      ssr: { external: ['react', 'react-dom', '@waysnx/ui-kit'] },
      server: { middlewareMode: true }, appType: 'custom' });
    const { App } = await server.ssrLoadModule(app);
    const html = renderToString(React.createElement(App));
    assert.match(html, /Count 0/);
    await server.close();
    server = null;
    const output = await build({ ...config, define: { 'process.env.NODE_ENV': '"production"' },
      build: { write: false, minify: false,
      lib: { entry: client, name: 'WaysNXCheck', formats: ['iife'] } } });
    const chunks = (Array.isArray(output) ? output : [output]).flatMap(item => item.output);
    const js = chunks.find(item => item.type === 'chunk' && item.isEntry);
    const css = chunks.filter(item => item.type === 'asset' && item.fileName.endsWith('.css'));
    assert.ok(js, 'Missing browser bundle');
    assert.ok(css.some(item => String(item.source).includes('wx-button')), 'Missing button styles');
    dom = new JSDOM('<!doctype html><div id="root">' + html + '</div>', {
      runScripts: 'dangerously', pretendToBeVisual: true, url: 'http://localhost/',
    });
    dom.window.__hydrationErrors = [];
    dom.window.eval(js.code);
    const wait = () => new Promise(resolve => setTimeout(resolve, 100));
    await wait();
    dom.window.document.querySelector('button').click();
    await wait();
    assert.match(dom.window.document.getElementById('root').textContent, /Count 1/);
    assert.deepEqual(Array.from(dom.window.__hydrationErrors), []);
    console.log('Vite production build, CSS, SSR and jsdom hydration passed.');
  } finally {
    if (server) await server.close();
    if (dom) dom.window.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
