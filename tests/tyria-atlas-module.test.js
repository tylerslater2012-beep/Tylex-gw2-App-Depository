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

function loadAppsWith(saved, bundledApps) {
  const store = { tylex_dep_apps_v6: JSON.stringify(saved) };
  const hash = fs.readFileSync(path.join(root, 'js/shell/03-hash-utils.js'), 'utf8');
  const cmp = hash.slice(hash.indexOf('function compareModuleSemver'), hash.indexOf('/* Utility Helpers */'));
  const code = cmp + registry + '\nloadApps();';
  return vm.runInNewContext(code, {
    SafeStore: { get: (k) => (k in store ? store[k] : null), set: (k, v) => { store[k] = v; } },
    BUNDLED_CONFIG: bundledApps ? { apps: bundledApps } : {},
    OWNER_ACCOUNT: 'owner'
  });
}

test('saved list with the retired map fileHint migrates only that field', () => {
  const old = {
    id: 'tyria-interactive-map', name: 'Custom name', fileVersion: 'v1.2.2',
    accessMode: 'pin', fileHint: 'tyria-interactive-map.html',
    pinHash: 'h', pinSalt: 's', pinVersion: 3, pinHint: 'hint'
  };
  const other = { id: 'bltc-arb-terminal', name: 'B', fileVersion: 'v2.0.0', accessMode: 'whitelist', fileHint: 'bltc-arbitrage.html' };
  const apps = loadAppsWith([old, other]);
  const map = apps.find((a) => a.id === 'tyria-interactive-map');
  assert.equal(map.fileHint, 'tyria-atlas.html');
  assert.equal(map.name, 'Custom name');
  assert.equal(map.accessMode, 'pin');
  assert.deepEqual([map.pinHash, map.pinSalt, map.pinVersion, map.pinHint], ['h', 's', 3, 'hint']);
  assert.equal(apps.find((a) => a.id === 'bltc-arb-terminal').fileHint, 'bltc-arbitrage.html');
});

test('custom fileHint and bundled apps with the retired hint', () => {
  const custom = { id: 'tyria-interactive-map', fileVersion: 'v1.2.2', fileHint: 'my-map.html' };
  assert.equal(loadAppsWith([custom]).find((a) => a.id === 'tyria-interactive-map').fileHint, 'my-map.html');
  const bundled = [{ id: 'tyria-interactive-map', fileVersion: 'v1.0.0', fileHint: 'tyria-interactive-map.html' }];
  assert.equal(loadAppsWith(null, bundled).find((a) => a.id === 'tyria-interactive-map').fileHint, 'tyria-atlas.html');
});
