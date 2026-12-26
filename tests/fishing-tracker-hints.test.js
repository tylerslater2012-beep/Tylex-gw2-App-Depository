const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const tracker = fs.readFileSync(path.join(root, 'fishing-tracker.html'), 'utf8');
const registry = fs.readFileSync(path.join(root, 'js/shell/04-app-registry.js'), 'utf8');

function extractFunction(name) {
  const match = tracker.match(new RegExp(`^    function ${name}\\([^\\n]*\\) \\{[\\s\\S]*?^    \\}`, 'm'));
  assert.ok(match, `${name} exists`);
  return match[0];
}

function fishContext() {
  const database = tracker.match(/^    const FISH_DB = \{[\s\S]*?^    \};/m);
  assert.ok(database, 'fish database exists');
  const context = { LT: '<', GT: '>' };
  vm.runInNewContext([
    database[0],
    ...['stripGw2Markup', 'inferMapFromAchievementName', 'parseFishHintFields', 'lookupFishMeta'].map(extractFunction)
  ].join('\n'), context);
  return context;
}

function plain(value) {
  return value == null ? value : JSON.parse(JSON.stringify(value));
}

test('live fish hints override database fields and normalize markup and values', () => {
  const { lookupFishMeta } = fishContext();
  const result = lookupFishMeta('mega prawn', 'Seitung Fisher', {
    description: '<c=@flavor>Fishing Hole: Any</c><br>Favored Bait: Shrimplings<br>Time of Day: Day and Night'
  });
  assert.deepEqual(plain(result), {
    map: 'Seitung Province', hole: 'Any / Open Water', bait: 'Shrimpling', time: 'Any Time'
  });
});

test('partial and missing hints retain database and heuristic fallbacks', () => {
  const { lookupFishMeta, parseFishHintFields } = fishContext();
  assert.equal(parseFishHintFields(null), null);
  assert.equal(parseFishHintFields({ description: 'No structured hints' }), null);
  assert.deepEqual(plain(lookupFishMeta('Mega Prawn', '', { description: 'Time of Day: Dusk' })), {
    map: 'Seitung Province', hole: 'Coastal Fish', bait: 'Sardines', time: 'Dawn / Dusk'
  });
  assert.deepEqual(plain(lookupFishMeta('Mega Prawn', '', null)), {
    map: 'Seitung Province', hole: 'Coastal Fish', bait: 'Sardines', time: 'Any Time'
  });
  assert.deepEqual(plain(lookupFishMeta('Unknown fish', 'Mistburned Barrens Fisher', {
    description: 'Favored Bait: Any'
  })), {
    map: 'Mistburned Barrens', hole: 'Any / Open Water', bait: 'Any Bait', time: 'Any Time'
  });
  assert.deepEqual(plain(lookupFishMeta('Unknown fish', 'Seitung Fisher', {
    description: 'River fish at night'
  })), {
    map: 'Seitung Province', hole: 'River Fish', bait: 'Any Bait', time: 'Night'
  });
});

test('parent origin prefers an allowed referrer, then allowed ancestor, then wildcard', () => {
  const location = { origin: 'https://module.example', ancestorOrigins: ['https://sites.google.com'] };
  const context = { window: { location }, document: { referrer: '' }, URL };
  vm.runInNewContext(['getTargetParentOrigin', 'isAllowedParentOrigin'].map(extractFunction).join('\n'), context);
  assert.equal(context.getTargetParentOrigin(), 'https://sites.google.com');
  context.document.referrer = 'https://tylexgw2depository.com/page';
  assert.equal(context.getTargetParentOrigin(), 'https://tylexgw2depository.com');
  context.document.referrer = 'not a URL';
  assert.equal(context.getTargetParentOrigin(), 'https://sites.google.com');
  for (const origin of ['null', '', 'https://evil.example', 'https://sites.google.com.evil.example']) {
    location.ancestorOrigins = [origin];
    assert.equal(context.getTargetParentOrigin(), '*');
  }
  Object.defineProperty(location, 'ancestorOrigins', { get() { throw new Error('inaccessible'); } });
  assert.equal(context.getTargetParentOrigin(), '*');
});

test('tracker and registry use the same release version', () => {
  assert.match(tracker, /id="appVersionBadge">v5\.11\.1 /);
  assert.match(tracker, /const APP_VERSION = 'v5\.11\.1'/);
  assert.match(registry, /id: "fishing-tracker-full",[\s\S]*?fileVersion: "v5\.11\.1"/);
  assert.match(registry, /rec\.id === "fishing-tracker-full"\) rec\.fileVersion = "v5\.11\.1"/);
});
