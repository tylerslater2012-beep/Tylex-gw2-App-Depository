const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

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

test('Atlas repo payload can be fetched while the crafter exclusion remains', () => {
  const canFetch = payloads.match(/var canFetchRepo = Boolean\(([\s\S]*?)\);/);
  assert.ok(canFetch, 'repo fetch guard exists');
  assert.match(canFetch[1], /repoFile !== "tyria-item-crafter\.html"/);
  assert.doesNotMatch(canFetch[1], /tyria-interactive-map\.html/);
  assert.doesNotMatch(canFetch[1], /tyria-atlas\.html/);
});
