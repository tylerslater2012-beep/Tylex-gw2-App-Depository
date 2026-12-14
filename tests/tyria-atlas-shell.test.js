const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const registrySource = fs.readFileSync(path.join(root, 'js/shell/04-app-registry.js'), 'utf8');
const payloadSource = fs.readFileSync(path.join(root, 'js/shell/07-module-payloads-messaging.js'), 'utf8');
const atlasSource = fs.readFileSync(path.join(root, 'tyria-atlas.html'), 'utf8');

function createShell(fetch) {
  const context = {
    state: { payloadStatus: {}, payloadMeta: {} },
    BUNDLED_PAYLOADS: {},
    memPayloads: {},
    window: { location: { protocol: 'https:' } },
    fetch,
    loadAppPayloadFromDb() { return Promise.resolve(''); },
    extractMetaModuleVersion() { return '1.2.2'; },
    compareModuleSemver() { return 0; },
    fnv1aHex() { return 'checksum'; }
  };
  vm.createContext(context);
  vm.runInContext(registrySource, context, { filename: '04-app-registry.js' });
  vm.runInContext(payloadSource, context, { filename: '07-module-payloads-messaging.js' });
  return context;
}

test('map registry points to the Atlas version and metadata', () => {
  const context = createShell();
  const app = context.DEFAULT_APPS.find(({ id }) => id === 'tyria-interactive-map');
  const moduleName = atlasSource.match(/moduleName:\s*"([^"]+)"/)[1];
  const version = atlasSource.match(/version:\s*"([^"]+)"/)[1];

  assert.equal(app.fileHint, 'tyria-atlas.html');
  assert.equal(app.fileVersion, version);
  assert.equal(app.description, moduleName);
  assert.equal(app.name, 'Tyria & Expansions Interactive Map');
  assert.deepEqual(Array.from(app.handles), ['map', 'world-map', 'npc-vendor']);
  assert.equal(app.accessMode, 'public');
});

test('Atlas repo file can be fetched while the item-crafter remains excluded', async () => {
  const requested = [];
  const context = createShell((url) => {
    requested.push(url);
    return Promise.resolve({ ok: true, text: () => Promise.resolve('<!doctype html><html></html>') });
  });
  const atlas = context.DEFAULT_APPS.find(({ id }) => id === 'tyria-interactive-map');

  await context.resolveAppSrcdoc(atlas);
  assert.match(requested[0], /^\.\/tyria-atlas\.html\?v=1\.2\.2&/);

  await context.resolveAppSrcdoc({ id: 'tyria-item-crafter', fileHint: 'tyria-item-crafter.html' });
  assert.equal(requested.length, 1);
});
