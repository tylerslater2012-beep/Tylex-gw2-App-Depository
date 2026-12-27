const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const registry = fs.readFileSync(path.join(root, 'js/shell/04-app-registry.js'), 'utf8');
const payloads = fs.readFileSync(path.join(root, 'js/shell/07-module-payloads-messaging.js'), 'utf8');
const atlas = fs.readFileSync(path.join(root, 'tyria-atlas.html'), 'utf8');

test('interactive map registry entry points to the Atlas metadata', () => {
  const entry = registry.match(/\{\s*id:\s*"tyria-interactive-map"([\s\S]*?)\n\s*\},/);
  const meta = atlas.match(/window\.TYLEX_MODULE_META\s*=\s*Object\.freeze\(\{([\s\S]*?)\}\);/);
  assert.ok(entry, 'interactive map registry entry exists');
  assert.ok(meta, 'Atlas module metadata exists');

  const version = meta[1].match(/\bversion:\s*"([^"]+)"/);
  const moduleName = meta[1].match(/\bmoduleName:\s*"([^"]+)"/);
  assert.ok(version, 'Atlas metadata contains a version');
  assert.ok(moduleName, 'Atlas metadata contains a module name');
  assert.match(entry[1], /\bfileHint:\s*"tyria-atlas\.html"/);
  assert.ok(entry[1].includes(`fileVersion: "v${version[1]}"`));
  assert.ok(entry[1].includes(`description: "${moduleName[1]}"`));
});

test('registry map app resolves through the live repo-file fetch path', async () => {
  const registryContext = {};
  vm.runInNewContext(registry, registryContext, { filename: '04-app-registry.js' });
  const app = registryContext.DEFAULT_APPS.find(({ id }) => id === 'tyria-interactive-map');
  assert.ok(app, 'interactive map registry entry exists');

  const requests = [];
  const resolverContext = {
    AbortController,
    BUNDLED_PAYLOADS: {},
    Date,
    Promise,
    clearTimeout,
    compareModuleSemver: () => 0,
    encodeURIComponent,
    extractMetaModuleVersion: () => '',
    fetch: (url, options) => {
      requests.push({ url, options });
      return Promise.resolve({
        ok: true,
        text: () => Promise.resolve('<!doctype html><html><body>Atlas</body></html>')
      });
    },
    fnv1aHex: () => 'checksum',
    loadAppPayloadFromDb: () => Promise.resolve(''),
    memPayloads: {},
    setTimeout,
    state: { payloadMeta: {}, payloadStatus: {} },
    window: { location: { protocol: 'https:' } }
  };
  vm.runInNewContext(payloads, resolverContext, { filename: '07-module-payloads-messaging.js' });
  const html = await resolverContext.resolveAppSrcdoc(app);

  assert.equal(requests.length, 1);
  assert.match(requests[0].url, /^\.\/tyria-atlas\.html\?v=v1\.2\.2&_t=/);
  assert.match(html, /<body>Atlas<\/body>/);
  assert.equal(resolverContext.state.payloadStatus[app.id], 'REPO FILE');
});

test('Atlas accepts approved parent origins and rejects unrelated origins', () => {
  const originContext = { window: { location: { origin: 'https://shell.example' } } };
  const trustedOrigins = atlas.match(/var TRUSTED_PARENT_ORIGINS = \{[\s\S]*?\n  \};/);
  const isTrustedOrigin = atlas.match(/function isTrustedOrigin\(origin\) \{[\s\S]*?\n  \}/);
  assert.ok(trustedOrigins, 'approved parent origin list exists');
  assert.ok(isTrustedOrigin, 'origin validation function exists');
  vm.runInNewContext(`${trustedOrigins[0]}\n${isTrustedOrigin[0]}`, originContext);

  for (const origin of [
    'https://sites.google.com',
    'https://tylexgw2depository.com',
    'https://www.tylexgw2depository.com',
    'https://tylerslater2012-beep.github.io',
    'https://sites.googleusercontent.com'
  ]) {
    assert.equal(originContext.isTrustedOrigin(origin), true, origin);
  }
  for (const origin of ['https://evil.example', 'https://googleusercontent.com.evil.example', 'null']) {
    assert.equal(originContext.isTrustedOrigin(origin), false, origin);
  }
});

test('Atlas repo payload fetch leaves the crafter exclusion in place', () => {
  const canFetch = payloads.match(/var canFetchRepo = Boolean\(([\s\S]*?)\);/);
  assert.ok(canFetch, 'repo fetch guard exists');
  assert.match(canFetch[1], /repoFile !== "tyria-item-crafter\.html"/);
  assert.doesNotMatch(canFetch[1], /tyria-interactive-map\.html/);
  assert.doesNotMatch(canFetch[1], /tyria-atlas\.html/);
});

test('loadApps migrates only the retired Atlas hint and preserves saved access fields', () => {
  const savedMap = {
    id: 'tyria-interactive-map',
    name: 'Saved map label',
    fileVersion: 'v1.2.2',
    fileHint: 'tyria-interactive-map.html',
    description: 'Saved map description',
    accessMode: 'pin',
    pinHash: 'saved-hash',
    pinSalt: 'saved-salt',
    pinVersion: 4,
    pinHint: 'saved hint',
    whitelist: ['saved-account']
  };
  const unrelatedApp = {
    id: 'another-module',
    name: 'Other module',
    fileVersion: 'v1.0.0',
    fileHint: 'tyria-interactive-map.html',
    description: 'Other description',
    accessMode: 'whitelist',
    pinHash: 'other-hash',
    pinSalt: 'other-salt',
    pinVersion: 2,
    pinHint: 'other hint',
    whitelist: ['other-account']
  };
  const storage = {
    tylex_dep_apps_v6: JSON.stringify([savedMap, unrelatedApp]),
    tylex_dep_offered_defaults_v1: JSON.stringify([
      'bltc-arb-terminal',
      'fishing-tracker-full',
      'tyria-interactive-map',
      'tyria-item-crafter',
      'ai-admin-console',
      'builds-generator-mists-bible'
    ])
  };
  const registryContext = {
    BUNDLED_CONFIG: {},
    SafeStore: { get: (key) => storage[key] || null, set: () => {} },
    compareModuleSemver: () => 0
  };
  vm.runInNewContext(registry, registryContext, { filename: '04-app-registry.js' });

  const loaded = registryContext.loadApps();
  const map = loaded.find(({ id }) => id === savedMap.id);
  const other = loaded.find(({ id }) => id === unrelatedApp.id);

  assert.equal(map.fileHint, 'tyria-atlas.html');
  for (const field of ['name', 'fileVersion', 'description', 'accessMode', 'pinHash', 'pinSalt', 'pinVersion', 'pinHint']) {
    assert.equal(map[field], savedMap[field], field);
    assert.equal(other[field], unrelatedApp[field], `unrelated ${field}`);
  }
  assert.deepEqual(Array.from(map.whitelist), savedMap.whitelist);
  assert.deepEqual(Array.from(other.whitelist), unrelatedApp.whitelist);
  assert.equal(other.fileHint, unrelatedApp.fileHint);
});

test('loadApps preserves a custom Atlas fileHint', () => {
  const registryContext = {
    BUNDLED_CONFIG: {},
    SafeStore: {
      get: (key) => key === 'tylex_dep_apps_v6'
        ? JSON.stringify([{ id: 'tyria-interactive-map', fileHint: 'custom-atlas.html' }])
        : JSON.stringify([
          'bltc-arb-terminal',
          'fishing-tracker-full',
          'tyria-interactive-map',
          'tyria-item-crafter',
          'ai-admin-console',
          'builds-generator-mists-bible'
        ]),
      set: () => {}
    },
    compareModuleSemver: () => 0
  };
  vm.runInNewContext(registry, registryContext, { filename: '04-app-registry.js' });

  assert.equal(registryContext.loadApps()[0].fileHint, 'custom-atlas.html');
});

test('loadApps migrates the retired Atlas hint in bundled app defaults', () => {
  const registryContext = {
    BUNDLED_CONFIG: {},
    SafeStore: { get: () => null },
    compareModuleSemver: () => 0
  };
  vm.runInNewContext(registry, registryContext, { filename: '04-app-registry.js' });
  const legacyBundleApps = JSON.parse(JSON.stringify(registryContext.DEFAULT_APPS));
  legacyBundleApps.find(({ id }) => id === 'tyria-interactive-map').fileHint = 'tyria-interactive-map.html';
  registryContext.BUNDLED_CONFIG = { apps: legacyBundleApps };

  const loaded = registryContext.loadApps();
  assert.equal(loaded.find(({ id }) => id === 'tyria-interactive-map').fileHint, 'tyria-atlas.html');
});
