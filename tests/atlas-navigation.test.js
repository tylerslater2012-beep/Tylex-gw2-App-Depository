const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const atlasSource = fs.readFileSync(path.join(root, 'tyria-atlas.html'), 'utf8');
const shellDeepLinks = fs.readFileSync(path.join(root, 'js/shell/08-deep-links-search-data.js'), 'utf8');
const shellSearchPage = fs.readFileSync(path.join(root, 'js/shell/09-item-search-page.js'), 'utf8');
const shellClickActions = fs.readFileSync(path.join(root, 'js/shell/38-click-actions.js'), 'utf8');
const shellRender = fs.readFileSync(path.join(root, 'js/shell/32-main-stage-render.js'), 'utf8');
const shellMessages = fs.readFileSync(path.join(root, 'js/shell/39-form-events-bridge.js'), 'utf8');
const fishingSource = fs.readFileSync(path.join(root, 'fishing-tracker.html'), 'utf8');

function extractFunction(source, name) {
  const matcher = new RegExp(`function\\s+${name}\\s*\\(`, 'g');
  const match = matcher.exec(source);
  assert.ok(match, `function ${name} exists`);
  const open = source.indexOf('{', matcher.lastIndex);
  let depth = 1;
  let quote = '';
  let escaped = false;
  for (let i = open + 1; i < source.length; i += 1) {
    const ch = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      continue;
    }
    if (ch === '/' && source[i + 1] === '/') {
      i = source.indexOf('\n', i + 2);
      if (i === -1) break;
      continue;
    }
    if (ch === '/' && source[i + 1] === '*') {
      const end = source.indexOf('*/', i + 2);
      if (end === -1) break;
      i = end + 1;
      continue;
    }
    if (ch === '{') depth += 1;
    if (ch === '}' && --depth === 0) return source.slice(match.index, i + 1);
  }
  throw new Error(`Could not extract function ${name}`);
}

function runAtlasFunctions(names, extra = {}) {
  const context = {
    CONTINENTS: {
      1: { dims: [81920, 114688] },
      2: { dims: [16384, 16384] }
    },
    ...extra
  };
  vm.runInNewContext(names.map((name) => extractFunction(atlasSource, name)).join('\n'), context);
  return context;
}

function makeNavigationContext(searchResults = []) {
  const state = {
    apps: [{ id: 'tyria-interactive-map' }],
    viewMode: 'item-search-page',
    activeAppId: '',
    allItemSearchResults: searchResults
  };
  const historyCalls = [];
  const actionCalls = [];
  const sent = [];
  const window = {
    location: { pathname: '/', search: '?from=search' },
    history: { pushState(_state, _title, url) { historyCalls.push(url); } }
  };
  const document = {
    body: { appendChild() {} },
    createElement() {
      const attrs = {};
      return {
        setAttribute(name, value) { attrs[name] = value; },
        click() {
          actionCalls.push({ ...attrs });
          if (attrs['data-action'] === 'open-app') {
            const app = state.apps[Number(attrs['data-idx'])];
            state.activeAppId = app.id;
            state.viewMode = 'app-page';
          }
        },
        remove() {}
      };
    }
  };
  const context = {
    state,
    window,
    document,
    Date,
    isAppPayloadReady: () => true,
    isAppUnlocked: () => true,
    openModal() {},
    getActiveFrameSecurityContext: () => ({
      isUnlocked: true,
      isTrusted: true,
      appId: 'tyria-interactive-map'
    }),
    postToChildSecurely(_ctx, payload) {
      sent.push(payload);
      return true;
    }
  };
  const functions = [
    'isSafeAtlasWaypoint',
    'navigateToAtlas',
    'dispatchPendingAtlasWaypointFocus',
    'handleShowSearchResultOnMap'
  ];
  vm.runInNewContext(
    `var pendingAtlasWaypointFocus = null;\n${functions.map((name) => extractFunction(shellDeepLinks, name)).join('\n')}`,
    context
  );
  return { context, state, historyCalls, actionCalls, sent };
}

test('waypoint focus messages require the exact validated schema', () => {
  const { isAtlasWaypointFocusMessage } = runAtlasFunctions([
    'isAtlasWaypointCode',
    'isAtlasWaypointFocusMessage'
  ]);
  const valid = {
    type: 'TYLEX_ATLAS_WAYPOINT_FOCUS',
    waypoint: '[&BNQCAAA=]',
    label: 'Verified Waypoint',
    sourceModule: 'Fishing Tracker'
  };

  assert.equal(isAtlasWaypointFocusMessage(valid), true);
  assert.equal(isAtlasWaypointFocusMessage({ ...valid, extra: true }), false);
  assert.equal(isAtlasWaypointFocusMessage({ ...valid, waypoint: 'not-a-chat-link' }), false);
  assert.equal(isAtlasWaypointFocusMessage({ ...valid, label: 'x'.repeat(81) }), false);
});

test('Atlas accepts focus only from its trusted parent or opener', () => {
  const listenerMatch = atlasSource.match(/window\.addEventListener\("message", function \(event\) \{[\s\S]*?\n  \}\);/);
  assert.ok(listenerMatch, 'Atlas message listener exists');
  const calls = [];
  const parent = {};
  const opener = {};
  const context = {
    window: {
      parent,
      opener,
      addEventListener(_type, listener) { context.listener = listener; }
    },
    isTrustedOrigin: (origin) => origin === 'https://shell.example',
    isAtlasWaypointFocusMessage: () => true,
    focusAtlasWaypointMessage: (data) => calls.push(data),
    handleIncomingBusMessage() {}
  };
  vm.runInNewContext(listenerMatch[0], context);

  const data = { type: 'TYLEX_ATLAS_WAYPOINT_FOCUS' };
  context.listener({ source: {}, origin: 'https://shell.example', data });
  context.listener({ source: parent, origin: 'https://evil.example', data });
  assert.equal(calls.length, 0);

  context.listener({ source: parent, origin: 'https://shell.example', data });
  context.listener({ source: opener, origin: 'https://shell.example', data });
  assert.equal(calls.length, 2);
});

test('shell accepts only the Fishing module Atlas-open message shape', () => {
  const listenerMatch = shellMessages.match(/window\.addEventListener\("message", function \(ev\) \{[\s\S]*?\n    \}\);/);
  assert.ok(listenerMatch, 'shell message listener exists');
  const activeSource = {};
  const calls = [];
  const context = {
    window: { addEventListener(_type, listener) { context.listener = listener; } },
    getActiveFrameSecurityContext: (source) => source === activeSource
      ? {
          appId: 'fishing-tracker-full',
          isTrusted: true,
          hasHttpOrigin: true,
          isLocalFile: false,
          origin: 'https://shell.example',
          frame: {}
        }
      : null,
    isSafeAtlasWaypoint: (value) => typeof value === 'string' && /^\[&[A-Za-z0-9+/=]+\]$/.test(value),
    navigateToAtlas: (...args) => calls.push(args),
    injectApiKeyIntoActiveIframe() {},
    dispatchPendingDeepLink() {},
    sendSharedDataResponseToChild() {},
    state: {},
    renderChrome() {},
    Date
  };
  vm.runInNewContext(listenerMatch[0], context);

  const message = {
    type: 'TYLEX_GW2_OPEN_MODULE',
    target: 'tyria-interactive-map',
    source: 'fishing-tracker',
    waypoint: '[&BNQCAAA=]',
    label: 'Fishing spot'
  };
  context.listener({ source: activeSource, origin: 'https://shell.example', data: message });
  assert.deepEqual(calls, [['[&BNQCAAA=]', 'Fishing spot', 'Fishing Tracker']]);

  context.listener({
    source: activeSource,
    origin: 'https://shell.example',
    data: { ...message, waypoint: 'bad', extra: true }
  });
  context.listener({
    source: activeSource,
    origin: 'https://shell.example',
    data: { ...message, waypoint: 'bad' }
  });
  assert.deepEqual(calls, [
    ['[&BNQCAAA=]', 'Fishing spot', 'Fishing Tracker'],
    ['', 'Fishing spot', 'Fishing Tracker']
  ]);
});

test('live waypoint lookup uses HTTPS, omits credentials, validates API shape, and fails safely', async () => {
  const { lookupAtlasWaypoint } = runAtlasFunctions(['findWaypointInFloor', 'lookupAtlasWaypoint'], {
    GW2_API: 'https://api.guildwars2.com/v2',
    window: { location: { protocol: 'https:' } },
    AbortController,
    setTimeout,
    clearTimeout,
    fetch(url, options) {
      assert.match(url, /^https:\/\/api\.guildwars2\.com\/v2\/continents\/[12]\/floors\/1$/);
      assert.equal(options.credentials, 'omit');
      assert.ok(options.signal);
      const floor = {
        regions: {
          '1': {
            maps: {
              '100': {
                id: 100,
                name: 'Verified Map',
                points_of_interest: {
                  '1': { type: 'waypoint', chat_link: '[&BNQCAAA=]', coord: [40000, 30000], name: 'Waypoint' }
                }
              }
            }
          }
        }
      };
      return Promise.resolve({ ok: true, json: () => Promise.resolve(url.includes('/1/') ? floor : {}) });
    }
  });
  const found = await lookupAtlasWaypoint('[&BNQCAAA=]');
  assert.deepEqual(
    { mapId: found.mapId, floor: found.floor, continentId: found.continentId, coords: Array.from(found.coords) },
    { mapId: 100, floor: 1, continentId: 1, coords: [40000, 30000] }
  );

  const noMatch = runAtlasFunctions(['findWaypointInFloor']);
  assert.equal(noMatch.findWaypointInFloor({ regions: {} }, '[&BNQCAAA=]', 1, 1), null);

  let aborted = 0;
  const timedOut = runAtlasFunctions(['findWaypointInFloor', 'lookupAtlasWaypoint'], {
    GW2_API: 'https://api.guildwars2.com/v2',
    window: { location: { protocol: 'https:' } },
    AbortController: class extends AbortController {
      abort() {
        aborted += 1;
        super.abort();
      }
    },
    setTimeout(callback, timeout) {
      assert.equal(timeout, 8500);
      callback();
      return 1;
    },
    clearTimeout() {},
    fetch(_url, options) {
      assert.equal(options.signal.aborted, true);
      return Promise.reject(new Error('aborted'));
    }
  });
  assert.equal(await timedOut.lookupAtlasWaypoint('[&BNQCAAA=]'), null);
  assert.equal(aborted, 1);
});

test('map-local coordinates are transformed using the live map and continent rectangles', () => {
  const { convertMapCoordinatesToContinent } = runAtlasFunctions(['convertMapCoordinatesToContinent']);
  const mapData = {
    map_rect: [[100, 200], [1100, 1200]],
    continent_rect: [[20000, 30000], [40000, 50000]]
  };

  assert.deepEqual(
    Array.from(convertMapCoordinatesToContinent(mapData, [600, 450])),
    [30000, 35000]
  );
  assert.equal(convertMapCoordinatesToContinent(mapData, [1200, 450]), null);
});

test('ATLAS_FOCUS resolves map-local coordinates and renders its label safely', async () => {
  const focused = [];
  const payload = {
    mapId: 1442,
    floor: 1,
    coords: [600, 450],
    waypoint: '[&BNQCAAA=]',
    label: '<b>Selected spot</b>',
    sourceModule: 'Universal Search'
  };
  const context = runAtlasFunctions([
    'isAtlasWaypointCode',
    'validateAtlasFocusPayload',
    'convertMapCoordinatesToContinent',
    'focusAtlasMapPayload'
  ], {
    GW2_API: 'https://api.guildwars2.com/v2',
    window: { location: { protocol: 'https:' } },
    AbortController,
    setTimeout,
    clearTimeout,
    atlasFocusRequestId: 0,
    fetch: () => Promise.resolve({
      ok: true,
      json: () => Promise.resolve({
        id: 1442,
        continent_id: 1,
        name: 'Seitung Province',
        map_rect: [[100, 200], [1100, 1200]],
        continent_rect: [[20000, 30000], [40000, 50000]]
      })
    }),
    state: { floorId: 1 },
    document: { getElementById: () => null },
    setContinent: (continentId) => focused.push(['continent', continentId]),
    flyTo: (coords, zoom, continentId) => focused.push(['fly', Array.from(coords), zoom, continentId]),
    openEntityPopup: (info) => focused.push(['popup', info])
  });
  context.focusAtlasMapPayload(payload);
  await new Promise((resolve) => setImmediate(resolve));

  assert.deepEqual(focused[0], ['continent', 1]);
  assert.deepEqual(focused[1], ['fly', [30000, 35000], 5, 1]);
  assert.equal(focused[2][1].title, '<b>Selected spot</b>');
});

test('only the latest asynchronous waypoint focus can move Atlas', async () => {
  const pending = [];
  const focusedLabels = [];
  const context = runAtlasFunctions(['focusAtlasWaypointMessage'], {
    atlasFocusRequestId: 0,
    lookupAtlasWaypoint: () => new Promise((resolve) => pending.push(resolve)),
    setContinent() {},
    state: { floorId: 1 },
    document: { getElementById: () => null },
    flyTo() {},
    openEntityPopup: (info) => focusedLabels.push(info.title)
  });
  context.focusAtlasWaypointMessage({ waypoint: '[&BNQCAAA=]', label: 'Old focus' });
  context.focusAtlasWaypointMessage({ waypoint: '[&BEcAAAA=]', label: 'Latest focus' });
  pending[1]({ continentId: 1, floor: 1, coords: [40000, 30000], mapName: 'Map', waypointName: 'Latest' });
  await new Promise((resolve) => setImmediate(resolve));
  pending[0]({ continentId: 1, floor: 1, coords: [41000, 31000], mapName: 'Map', waypointName: 'Old' });
  await new Promise((resolve) => setImmediate(resolve));

  assert.deepEqual(focusedLabels, ['Latest focus']);
});

test('search navigation uses the existing app switch, creates a Back entry, and optionally focuses verified waypoints', () => {
  const { context, state, historyCalls, actionCalls, sent } = makeNavigationContext([
    { name: 'Verified spot', waypoint: '[&BNQCAAA=]' },
    { name: 'Wiki-only result' }
  ]);

  assert.equal(context.handleShowSearchResultOnMap(0), true);
  assert.equal(state.activeAppId, 'tyria-interactive-map');
  assert.equal(historyCalls[0], '/?from=search#app=tyria-interactive-map');
  assert.equal(actionCalls[0]['data-action'], 'open-app');
  assert.equal(sent.length, 0);

  assert.equal(context.dispatchPendingAtlasWaypointFocus(), true);
  assert.deepEqual({ ...sent[0] }, {
    type: 'TYLEX_ATLAS_WAYPOINT_FOCUS',
    waypoint: '[&BNQCAAA=]',
    label: 'Verified spot',
    sourceModule: 'Universal Search'
  });

  const noWaypoint = makeNavigationContext([{ name: 'Wiki-only result' }]);
  assert.equal(noWaypoint.context.handleShowSearchResultOnMap(0), true);
  assert.equal(noWaypoint.context.dispatchPendingAtlasWaypointFocus(), false);
  assert.equal(noWaypoint.sent.length, 0);
  assert.equal(noWaypoint.state.activeAppId, 'tyria-interactive-map');
});

test('Fishing and Universal Search route through the Atlas app action and focus dispatch', () => {
  assert.match(fishingSource, /target: 'tyria-interactive-map'/);
  assert.match(fishingSource, /waypoint: payload\.selectedNode\?\.waypoint \|\| payload\.waypoint/);
  assert.match(shellMessages, /ev\.data\.type === "TYLEX_GW2_OPEN_MODULE"/);
  assert.match(shellSearchPage, /data-action='all-search-show-map'[^>]*data-search-idx='/);
  assert.match(shellClickActions, /handleShowSearchResultOnMap\(Number\(el\.getAttribute\("data-search-idx"\)/);
  assert.match(shellRender, /dispatchPendingAtlasWaypointFocus\(\);/);
});
