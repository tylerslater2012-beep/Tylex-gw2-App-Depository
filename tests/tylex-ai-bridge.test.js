const assert = require('node:assert/strict');
const { webcrypto } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'tylex-ai-bridge.js'), 'utf8');

function makeNetwork(blocked = false) {
  const channels = [];
  class Channel {
    constructor(name) {
      this.name = name;
      this.onmessage = null;
      channels.push(this);
    }

    postMessage(data) {
      if (blocked) throw new Error('blocked channel');
      channels.filter((channel) => channel !== this && channel.name === this.name)
        .forEach((channel) => {
          if (channel.onmessage) channel.onmessage({ data });
        });
    }
  }
  return { channels, BroadcastChannel: Channel };
}

function makeWindow(network) {
  const listeners = Object.create(null);
  const values = Object.create(null);
  const intervals = Object.create(null);
  let nextTimerId = 0;
  const win = {
    location: {
      href: 'https://tylexgw2depository.com/',
      origin: 'https://tylexgw2depository.com',
      protocol: 'https:'
    },
    document: { referrer: '', readyState: 'complete', querySelectorAll() { return []; } },
    localStorage: {
      getItem(key) { return Object.prototype.hasOwnProperty.call(values, key) ? values[key] : null; },
      setItem(key, value) { values[key] = String(value); },
      removeItem(key) { delete values[key]; }
    },
    sessionStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
    screenX: 0,
    screenY: 0,
    crypto: webcrypto,
    parent: null,
    addEventListener(type, callback) {
      (listeners[type] || (listeners[type] = [])).push(callback);
    },
    dispatchMessage(event) {
      (listeners.message || []).forEach((callback) => callback(event));
    },
    dispatchStorage(event) {
      (listeners.storage || []).forEach((callback) => callback(event));
    },
    setTimeout() { return 1; },
    clearTimeout() {},
    setInterval(callback) {
      const id = ++nextTimerId;
      intervals[id] = callback;
      return id;
    },
    clearInterval(id) { delete intervals[id]; },
    runIntervals() { Object.keys(intervals).forEach((id) => intervals[id]()); },
    open() { return null; }
  };
  win.parent = win;
  if (network) win.BroadcastChannel = network.BroadcastChannel;
  return win;
}

function loadBridge(win) {
  const context = {
    window: win,
    document: win.document,
    URL,
    Promise,
    Date,
    Math,
    Object,
    Array,
    String,
    Number,
    Boolean,
    RegExp,
    Error,
    JSON,
    Uint8Array,
    isFinite,
    AbortController
  };
  vm.runInNewContext(source, context, { filename: 'tylex-ai-bridge.js' });
  return win.TylexAI;
}

function validPayloads() {
  return [
    ['ATLAS_FOCUS', {
      mapId: 1, floor: 1, coords: [1234, 5678], waypoint: '[&BNQCAAA=]',
      label: 'Waypoint', sourceModule: 'Tyria Atlas'
    }],
    ['WAYPOINT_COPY', { chatCode: '[&BNQCAAA=]', label: 'Queensdale waypoint' }],
    ['THEME_SYNC', { theme: 'voe', mode: 'auto', bgOpacity: 0.65 }],
    ['API_KEY_SYNC', { updatedAt: Date.now(), cleared: false }],
    ['SESSION_STOP', {
      stepId: 4, type: 'map-step', label: 'Stop at camp',
      mapId: 1, floor: 1, waypoint: '[&BNQCAAA=]'
    }],
    ['NAV_SWITCH', { target: 'home' }],
    ['NAV_SWITCH', { target: 'home', explicit: true }],
    ['NAV_SWITCH', { target: 'app:tyria-interactive-map', subTab: 'overview' }],
    ['WINDOW_ROLE', { role: 'popout', label: 'follow-off' }]
  ];
}

test('secure bus uses a separate channel and accepts only documented payload schemas', () => {
  const network = makeNetwork();
  const win = makeWindow(network);
  const ai = loadBridge(win);
  ai.init({ autoCaptureErrors: false });

  assert.equal(ai.version, '2.3.0');
  assert.deepEqual(network.channels.map((channel) => channel.name).sort(), [
    'tylex_dep_sync_v1',
    'tylex_depository_bus'
  ]);
  for (const [type, payload] of validPayloads()) {
    assert.equal(ai.broadcast(type, payload), true, type);
  }

  assert.equal(ai.broadcast('WAYPOINT_COPY', { chatCode: '[&BNQCAAA=]', label: 'token=secret' }), false);
  assert.equal(ai.broadcast('NAV_SWITCH', { target: 'app:unknown-module' }), false);
  assert.equal(ai.broadcast('NAV_SWITCH', { target: 'home', explicit: 'yes' }), false);
  assert.equal(ai.broadcast('NAV_SWITCH', { target: 'home', explicit: false }), false);
  assert.equal(ai.broadcast('NAV_SWITCH', { target: 'home', extra: true }), false);
  assert.equal(ai.broadcast('THEME_SYNC', { theme: 'unknown', mode: 'auto', bgOpacity: 0.5 }), false);
  assert.equal(ai.broadcast('API_KEY_SYNC', { updatedAt: Date.now(), cleared: false, token: 'secret' }), false);
  assert.equal(ai.broadcast('SESSION_STOP', null), false);
  assert.equal(ai.broadcast('ATLAS_FOCUS', {
    mapId: 1, floor: 1, coords: [1, 2], waypoint: '', label: 'x'.repeat(81), sourceModule: 'Atlas'
  }), false);

  assert.equal(ai.isSyncFollowing(), false);
  ai.setSyncFollow(true);
  assert.equal(ai.isSyncFollowing(), true);
  assert.equal(win.localStorage.getItem('tylex_sync_follow'), null);
});

test('outgoing payloads cannot contain configured credentials in any field', () => {
  const network = makeNetwork();
  const win = makeWindow(network);
  const ai = loadBridge(win);
  ai.init({ autoCaptureErrors: false });
  const observer = new network.BroadcastChannel('tylex_dep_sync_v1');
  const sent = [];
  observer.onmessage = ({ data }) => sent.push(data);

  ai.setAdminSecret('abc123');
  assert.equal(ai.broadcast('WINDOW_ROLE', { role: 'main', label: 'abc123' }), false);
  assert.equal(ai.broadcast('WINDOW_ROLE', { role: 'main', label: 'prefixabc123suffix' }), false);
  assert.equal(ai.broadcast('SESSION_STOP', {
    stepId: 'abc123', type: 'map-step', label: 'Camp', mapId: 1, floor: 1, waypoint: ''
  }), false);
  assert.equal(sent.length, 0);
  assert.equal(win.localStorage.getItem('tylex_dep_sync_evt_v1'), null);

  ai.setAdminSecret('');
  win.localStorage.setItem('tylex_ai_admin_secret', 'camp');
  assert.equal(ai.broadcast('WINDOW_ROLE', { role: 'main', label: 'camp' }), false);
  win.localStorage.removeItem('tylex_ai_admin_secret');
  win.localStorage.setItem('tylex_ai_proxy_url', 'camp');
  assert.equal(ai.broadcast('WINDOW_ROLE', { role: 'main', label: 'camp' }), false);
  win.localStorage.removeItem('tylex_ai_proxy_url');
  win.localStorage.setItem('gw2_api_key', 'BNQ');
  assert.equal(ai.broadcast('WAYPOINT_COPY', { chatCode: '[&BNQCAAA=]', label: 'Camp' }), false);
  win.localStorage.removeItem('gw2_api_key');
  assert.equal(ai.broadcast('WINDOW_ROLE', { role: 'main', label: 'Camp' }), true);
  assert.equal(sent.length, 1);
});

test('sync fails safely without secure randomness and recovers when available', () => {
  for (const crypto of [undefined, { getRandomValues() { throw new Error('unavailable'); } }]) {
    const network = makeNetwork();
    const win = makeWindow(network);
    win.crypto = crypto;
    const ai = loadBridge(win);
    assert.doesNotThrow(() => ai.init({ autoCaptureErrors: false }));
    assert.doesNotThrow(() => ai.onSync(() => {}));
    assert.equal(ai.broadcast('NAV_SWITCH', { target: 'home' }), false);
    assert.deepEqual(network.channels.map((channel) => channel.name), ['tylex_depository_bus']);
    assert.equal(win.localStorage.getItem('tylex_dep_sync_evt_v1'), null);

    win.crypto = webcrypto;
    assert.equal(ai.broadcast('NAV_SWITCH', { target: 'home' }), true);
    assert.equal(network.channels.filter((channel) => channel.name === 'tylex_dep_sync_v1').length, 1);
    win.crypto = { getRandomValues() { throw new Error('unavailable'); } };
    assert.equal(ai.broadcast('NAV_SWITCH', { target: 'home' }), false);
  }
});

test('cross-tab and postMessage fallback deduplicate; late subscribers receive future events', () => {
  const network = makeNetwork(true);
  const parent = makeWindow(network);
  const child = makeWindow(network);
  child.location.href += '?tylex_sync_popup=1';
  const childMessages = [];
  const postOrigins = [];
  const parentHandle = {
    location: { origin: parent.location.origin },
    postMessage(data, origin) {
      postOrigins.push(origin);
      parent.dispatchMessage({ data, origin, source: childHandle });
    }
  };
  const childHandle = {
    location: { origin: child.location.origin },
    closed: false,
    postMessage(data, origin) {
      postOrigins.push(origin);
      childMessages.push(data);
      child.dispatchMessage({ data, origin, source: parentHandle });
    }
  };
  child.opener = parentHandle;
  parent.open = function (url, name, features) {
    parent.lastOpenFeatures = features;
    return features.indexOf('noopener') === -1 ? childHandle : null;
  };

  const parentAi = loadBridge(parent);
  const childAi = loadBridge(child);
  parentAi.init({ autoCaptureErrors: false });
  childAi.init({ autoCaptureErrors: false });
  const events = [];
  childAi.onSync((event) => events.push(event));

  assert.equal(parentAi.openInNewScreen('/index.html', '_blank', { shellSync: true }), childHandle);
  assert.equal(parent.lastOpenFeatures.includes('noopener'), false);
  assert.equal(child.opener, null);
  assert.ok(childMessages.some((message) => message.type === 'DEP_SYNC_HELLO'));

  assert.equal(parentAi.broadcast('NAV_SWITCH', { target: 'psna' }), true);
  const nav = childMessages.find((message) => message.type === 'NAV_SWITCH');
  assert.ok(nav);
  child.dispatchMessage({ data: nav, origin: parent.location.origin, source: parentHandle });
  assert.equal(events.filter((event) => event.type === 'NAV_SWITCH').length, 1);
  assert.equal(events[0].payload.target, 'psna');
  assert.equal(typeof events[0].ts, 'string');
  assert.equal(typeof events[0].from, 'string');
  assert.ok(postOrigins.every((origin) => origin === parent.location.origin));

  const untrusted = makeWindow(null);
  const forged = {
    version: 1,
    type: 'NAV_SWITCH',
    payload: { target: 'home' },
    id: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa-bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
    ts: new Date().toISOString(),
    from: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    targetId: ''
  };
  child.dispatchMessage({ data: forged, origin: parent.location.origin, source: untrusted });
  child.dispatchMessage({ data: forged, origin: 'https://untrusted.invalid', source: parentHandle });
  assert.equal(events.filter((event) => event.type === 'NAV_SWITCH').length, 1);

  assert.equal(childAi.broadcast('API_KEY_SYNC', { updatedAt: Date.now(), cleared: true }), true);
  parentAi.openInNewScreen('/index.html', 'DefaultChild');
  assert.ok(parent.lastOpenFeatures.includes('noopener'));
});

test('independent tabs establish peers over BroadcastChannel for late subscribers', () => {
  const network = makeNetwork();
  const first = makeWindow(network);
  const second = makeWindow(network);
  const firstAi = loadBridge(first);
  const secondAi = loadBridge(second);
  firstAi.init({ autoCaptureErrors: false });
  secondAi.init({ autoCaptureErrors: false });

  const received = [];
  secondAi.onSync((event) => received.push(event));
  assert.equal(firstAi.broadcast('WINDOW_ROLE', { role: 'main', label: 'main' }), true);
  assert.equal(secondAi.broadcast('WINDOW_ROLE', { role: 'popout', label: 'follow-on' }), true);
  for (const [type, payload] of validPayloads()) {
    assert.equal(firstAi.broadcast(type, payload), true, type);
  }
  const receivedTypes = new Set(received.map((event) => event.type));
  for (const [type] of validPayloads()) assert.ok(receivedTypes.has(type), type);
  assert.equal(firstAi.broadcast('NAV_SWITCH', { target: 'events' }), true);
  const navEvents = received.filter((event) => event.type === 'NAV_SWITCH');
  assert.equal(navEvents.length, 4);
  assert.equal(navEvents[navEvents.length - 1].payload.target, 'events');
});

test('late popup retries its private handshake and closed popups stop receiving', () => {
  const network = makeNetwork(true);
  const parent = makeWindow(network);
  const child = makeWindow(network);
  child.location.href += '?tylex_sync_popup=1';
  let sendsToChild = 0;
  const parentHandle = {
    location: { origin: parent.location.origin },
    postMessage(data, origin) {
      parent.dispatchMessage({ data, origin, source: childHandle });
    }
  };
  const childHandle = {
    location: { origin: child.location.origin },
    closed: false,
    postMessage(data, origin) {
      sendsToChild += 1;
      child.dispatchMessage({ data, origin, source: parentHandle });
    }
  };
  parent.open = function () { return childHandle; };
  const parentAi = loadBridge(parent);
  parentAi.init({ autoCaptureErrors: false });
  assert.equal(parentAi.openInNewScreen('/index.html', '_blank', { shellSync: true }), childHandle);
  const sentBeforeLoad = sendsToChild;

  child.opener = parentHandle;
  const childAi = loadBridge(child);
  childAi.init({ autoCaptureErrors: false });
  const received = [];
  childAi.onSync((event) => received.push(event));
  assert.equal(child.opener, null);
  parent.runIntervals();
  assert.ok(sendsToChild > sentBeforeLoad);
  assert.equal(parentAi.broadcast('NAV_SWITCH', { target: 'home' }), true);
  assert.equal(received.filter((event) => event.type === 'NAV_SWITCH').length, 1);
  parentAi.broadcast('WINDOW_ROLE', { role: 'main', label: 'main' });
  assert.equal(childAi.getSyncOpenerId(), received.find((event) => event.type === 'WINDOW_ROLE').from);

  childHandle.closed = true;
  const sentBeforeClosedBroadcast = sendsToChild;
  parentAi.broadcast('THEME_SYNC', { theme: 'voe', mode: 'auto', bgOpacity: 0.4 });
  assert.equal(sendsToChild, sentBeforeClosedBroadcast);
});

test('a reloaded opener reclaims its popup only through a direct window handshake', () => {
  for (const blocked of [false, true]) {
    const network = makeNetwork(blocked);
    let parent = makeWindow(network);
    const child = makeWindow(network);
    const other = makeWindow(network);
    child.location.href += '?tylex_sync_popup=1';
    const parentHandle = {
      location: { origin: parent.location.origin },
      closed: false,
      postMessage(data, origin) {
        parent.dispatchMessage({ data, origin, source: childHandle });
      }
    };
    const childHandle = {
      location: child.location,
      closed: false,
      postMessage(data, origin) {
        child.dispatchMessage({ data, origin, source: parentHandle });
      }
    };
    child.opener = parentHandle;
    parent.open = () => childHandle;
    const originalAi = loadBridge(parent);
    const childAi = loadBridge(child);
    const otherAi = loadBridge(other);
    originalAi.init({ autoCaptureErrors: false });
    childAi.init({ autoCaptureErrors: false });
    otherAi.init({ autoCaptureErrors: false });
    const childEvents = [];
    const originalEvents = [];
    childAi.onSync((event) => childEvents.push(event));
    originalAi.onSync((event) => originalEvents.push(event));
    originalAi.openInNewScreen('/index.html', '_blank', { shellSync: true });
    childAi.broadcast('WINDOW_ROLE', { role: 'popout', label: 'follow-on' });
    const popupId = originalEvents.find((event) => event.type === 'WINDOW_ROLE').from;
    assert.equal(originalAi.getOwnedSyncPopout(popupId), childHandle);
    assert.equal(otherAi.getOwnedSyncPopout(popupId), null);
    const oldOpenerId = childAi.getSyncOpenerId();

    parent = makeWindow(network);
    const reloadedAi = loadBridge(parent);
    reloadedAi.init({ autoCaptureErrors: false });
    const reloadedEvents = [];
    reloadedAi.onSync((event) => reloadedEvents.push(event));
    assert.equal(reloadedAi.getOwnedSyncPopout(popupId), null);
    child.runIntervals();
    assert.equal(reloadedAi.getOwnedSyncPopout(popupId), childHandle);
    assert.notEqual(childAi.getSyncOpenerId(), oldOpenerId);

    reloadedAi.broadcast('WINDOW_ROLE', { role: 'main', label: 'main' });
    reloadedAi.broadcast('THEME_SYNC', { theme: 'voe', mode: 'auto', bgOpacity: 0.4 });
    reloadedAi.broadcast('API_KEY_SYNC', { updatedAt: Date.now(), cleared: true });
    reloadedAi.broadcast('NAV_SWITCH', { target: 'events', explicit: true });
    const newId = childAi.getSyncOpenerId();
    for (const type of ['WINDOW_ROLE', 'THEME_SYNC', 'API_KEY_SYNC', 'NAV_SWITCH']) {
      assert.ok(childEvents.some((event) => event.type === type && event.from === newId), type);
    }
    childAi.broadcast('NAV_SWITCH', { target: 'psna' });
    assert.ok(reloadedEvents.some((event) => event.type === 'NAV_SWITCH' && event.from === popupId));
    otherAi.broadcast('WINDOW_ROLE', { role: 'main', label: 'main' });
    assert.equal(childAi.getSyncOpenerId(), newId);
    assert.equal(otherAi.getOwnedSyncPopout(popupId), null);
  }
});

test('popup ownership cannot be established by a channel or unrelated window acknowledgement', () => {
  const network = makeNetwork();
  const parent = makeWindow(network);
  let hello;
  const popup = {
    location: { origin: parent.location.origin },
    closed: false,
    postMessage(message) { if (message.type === 'DEP_SYNC_HELLO') hello = message; }
  };
  parent.open = () => popup;
  const ai = loadBridge(parent);
  ai.init({ autoCaptureErrors: false });
  ai.openInNewScreen('/index.html', '_blank', { shellSync: true });
  const sender = 'a'.repeat(32);
  const ack = {
    version: 1, type: 'DEP_SYNC_ACK', payload: { replyTo: hello.id },
    id: sender + '-' + 'b'.repeat(32), ts: new Date().toISOString(),
    from: sender, targetId: hello.from
  };
  const attacker = new network.BroadcastChannel('tylex_dep_sync_v1');
  attacker.postMessage(ack);
  assert.equal(ai.getOwnedSyncPopout(sender), null);
  parent.dispatchMessage({ data: ack, origin: parent.location.origin, source: {} });
  assert.equal(ai.getOwnedSyncPopout(sender), null);
  parent.dispatchMessage({ data: ack, origin: parent.location.origin, source: popup });
  assert.equal(ai.getOwnedSyncPopout(sender), popup);
});

test('only marked same-origin popouts capture and clear their opener', () => {
  for (const suffix of ['', '?tylex_sync_popup=0', '#tylex_sync_popup=1']) {
    const win = makeWindow(null);
    win.location.href += suffix;
    let messages = 0;
    const opener = {
      location: { origin: win.location.origin },
      postMessage() { messages += 1; }
    };
    win.opener = opener;
    const ai = loadBridge(win);
    ai.init({ autoCaptureErrors: false });
    ai.broadcast('NAV_SWITCH', { target: 'home' });
    assert.equal(win.opener, opener, suffix);
    assert.ok(messages > 0, suffix);
  }

  const win = makeWindow(null);
  win.location.href += '?tylex_sync_popup=1';
  const foreignOpener = { location: { origin: 'https://other.invalid' } };
  win.opener = foreignOpener;
  loadBridge(win).init({ autoCaptureErrors: false });
  assert.equal(win.opener, foreignOpener);
});

test('unmarked same-origin opener supports postMessage without being cleared', () => {
  const network = makeNetwork(true);
  const parent = makeWindow(network);
  const child = makeWindow(network);
  const parentHandle = {
    location: { origin: parent.location.origin },
    postMessage(data, origin) {
      parent.dispatchMessage({ data, origin, source: childHandle });
    }
  };
  const childHandle = {
    location: { origin: child.location.origin },
    closed: false,
    postMessage(data, origin) {
      child.dispatchMessage({ data, origin, source: parentHandle });
    }
  };
  child.opener = parentHandle;
  parent.open = () => childHandle;
  const parentAi = loadBridge(parent);
  parentAi.init({ autoCaptureErrors: false });
  parentAi.openInNewScreen('/index.html', '_blank', { shellSync: true });
  const childAi = loadBridge(child);
  childAi.init({ autoCaptureErrors: false });
  const parentEvents = [];
  const childEvents = [];
  parentAi.onSync((event) => parentEvents.push(event));
  childAi.onSync((event) => childEvents.push(event));

  childAi.broadcast('NAV_SWITCH', { target: 'home' });
  parentAi.broadcast('NAV_SWITCH', { target: 'events' });
  assert.equal(parentEvents[0].payload.target, 'home');
  assert.equal(childEvents[0].payload.target, 'events');
  assert.equal(child.opener, parentHandle);

  parentHandle.location.origin = 'https://other.invalid';
  parentAi.broadcast('NAV_SWITCH', { target: 'psna' });
  assert.equal(childEvents.length, 1);
  const sent = parentEvents.length;
  childAi.broadcast('NAV_SWITCH', { target: 'psna' });
  assert.equal(parentEvents.length, sent);
});

test('storage-only transport derives stable sender and ignores own and duplicate IDs', () => {
  const win = makeWindow(null);
  const ai = loadBridge(win);
  ai.init({ autoCaptureErrors: false });
  const received = [];
  ai.onSync((event) => received.push(event));
  const sender = '0123456789abcdef0123456789abcdef';
  const message = {
    type: 'WINDOW_ROLE',
    payload: { role: 'main', label: 'main' },
    id: sender + '-abcdef0123456789abcdef0123456789',
    ts: new Date().toISOString()
  };
  const storageEvent = {
    key: 'tylex_dep_sync_evt_v1',
    newValue: JSON.stringify(message)
  };
  win.dispatchStorage(storageEvent);
  win.dispatchStorage(storageEvent);
  assert.equal(received.length, 1);
  assert.equal(received[0].from, sender);

  ai.broadcast('WINDOW_ROLE', { role: 'popout', label: 'follow-on' });
  const ownEvent = JSON.parse(win.localStorage.getItem('tylex_dep_sync_evt_v1'));
  win.dispatchStorage({ key: 'tylex_dep_sync_evt_v1', newValue: JSON.stringify(ownEvent) });
  assert.equal(received.length, 1);
});
