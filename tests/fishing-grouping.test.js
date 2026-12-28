const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(
  path.join(__dirname, '..', 'fishing-tracker.html'),
  'utf8'
);

function loadGroupingHelpers() {
  const start = source.indexOf('const MAP_EXPANSION_KEY');
  const end = source.indexOf('const EXPANSION_ORDER', start);
  assert.ok(start >= 0 && end > start, 'grouping constants exist');
  const block = source.slice(start, end);
  const context = {};
  vm.runInNewContext(
    `${block}; this.getFishMapLabel = getFishMapLabel; this.FISH_GROUP_MODES = FISH_GROUP_MODES; this.NO_FISH_REGION_LABEL = NO_FISH_REGION_LABEL; this.normalizeFishGroupMode = normalizeFishGroupMode;`,
    context
  );
  return context;
}

test('fish map labels keep known regions and visibly mark unknown collection locations', () => {
  const { getFishMapLabel, NO_FISH_REGION_LABEL } = loadGroupingHelpers();

  assert.equal(getFishMapLabel({ map: 'Kryta' }), 'Kryta');
  assert.equal(getFishMapLabel({ map: 'Shiverpeak Mountains' }), 'Shiverpeak Mountains');
  assert.equal(getFishMapLabel({ map: 'Aquatic Treasure Collector' }), NO_FISH_REGION_LABEL);
  assert.equal(getFishMapLabel({}), NO_FISH_REGION_LABEL);
});

test('grouping modes use map/region, fishing spot, and collection dimensions', () => {
  const { FISH_GROUP_MODES } = loadGroupingHelpers();
  const fish = {
    map: 'Kryta',
    hole: 'Lake Fish',
    achName: 'Krytan Fisher'
  };

  assert.equal(FISH_GROUP_MODES.map_spot.primary(fish), 'Kryta');
  assert.equal(FISH_GROUP_MODES.map_spot.secondary(fish), 'Lake Fish');
  assert.equal(FISH_GROUP_MODES.spot_map.primary(fish), 'Lake Fish');
  assert.equal(FISH_GROUP_MODES.spot_map.secondary(fish), 'Kryta');
  assert.equal(FISH_GROUP_MODES.collection_spot.primary(fish), 'Krytan Fisher');
  assert.equal(FISH_GROUP_MODES.collection_spot.secondary(fish), 'Lake Fish');
  assert.equal(FISH_GROUP_MODES.map_spot.secondary({ map: 'Kryta' }), 'Unknown Fishing Spot');
  assert.equal(FISH_GROUP_MODES.spot_map.primary({ map: 'Kryta' }), 'Unknown Fishing Spot');
  assert.equal(FISH_GROUP_MODES.collection_spot.primary({ map: 'Kryta' }), 'Unknown Collection');

  assert.deepEqual(Object.keys(FISH_GROUP_MODES), ['map_spot', 'spot_map', 'collection_spot']);
});

test('group mode rejects inherited and unknown values', () => {
  const { normalizeFishGroupMode } = loadGroupingHelpers();

  assert.equal(normalizeFishGroupMode('map_spot'), 'map_spot');
  assert.equal(normalizeFishGroupMode('spot_map'), 'spot_map');
  assert.equal(normalizeFishGroupMode('collection_spot'), 'collection_spot');
  assert.equal(normalizeFishGroupMode('__proto__'), 'map_spot');
  assert.equal(normalizeFishGroupMode('constructor'), 'map_spot');
  assert.equal(normalizeFishGroupMode('not-a-mode'), 'map_spot');
  assert.equal(normalizeFishGroupMode(undefined), 'map_spot');
});
