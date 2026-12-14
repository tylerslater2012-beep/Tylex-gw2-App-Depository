const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(
  path.join(__dirname, '..', 'js', 'shell', '43b-window-sync.js'),
  'utf8'
);

function createShell(following = false, popup = true) {
  let openerId = 'opening-main';
  const owned = Object.create(null);
  const applied = [];
  const updates = [];
  const sent = [];
  let onSync;
  const bridge = {
    broadcast(type, payload) { sent.push({ type, payload }); },
    getSyncOpenerId() { return openerId; },
    getOwnedSyncPopout(id) { return owned[id] || null; },
    isSyncFollowing() { return following; },
    setSyncFollow(value) { following = value; return following; },
    onSync(handler) { onSync = handler; return function () {}; }
  };
  const fakeWindow = {
    location: {
      href: 'https://tylexgw2depository.com/' + (popup ? '?tylex_sync_popup=1' : ''),
      origin: 'https://tylexgw2depository.com'
    },
    opener: { location: { origin: 'https://tylexgw2depository.com' } },
    getComputedStyle() { return { opacity: '1' }; }
  };
  fakeWindow.self = fakeWindow;
  fakeWindow.top = fakeWindow;
  fakeWindow.TylexAI = bridge;
  const document = {
    body: {
      appendChild(button) { button.parentNode = this; },
      removeChild(button) { button.parentNode = null; }
    },
    getElementById() { return null; },
    createElement() {
      const attributes = Object.create(null);
      return {
        hidden: false,
        setAttribute(name, value) { attributes[name] = value; },
        getAttribute(name) { return attributes[name]; },
        click() { applied.push(attributes['data-action']); },
        remove() { this.parentNode = null; }
      };
    }
  };
  const state = {
    viewMode: 'home',
    apps: [],
    activeAppId: '',
    apiSubTab: '',
    psna: { subTab: '' },
    todo: { subTab: '' },
    activeThemeInfo: { key: 'voe' },
    themeBiasMode: 'auto'
  };
  const context = {
    window: fakeWindow,
    document,
    URL,
    state,
    SafeStore: { get() { return null; }, set() {}, remove() {} },
    VIEW_TO_HASH: { home: 'home', 'events-page': 'events' },
    HASH_TO_VIEW: { home: 'home', events: 'events-page', psna: 'psna-page' },
    GW2_DYNAMIC_THEMES: {},
    setInterval() { return 1; },
    setTimeout() { return 1; },
    showToast() {}
  };
  vm.runInNewContext(source, context, { filename: '43b-window-sync.js' });
  context.applyShellTheme = (data) => updates.push(['theme', data.theme]);
  context.applyShellAccountChange = (data) => updates.push(['account', data.cleared]);

  return {
    applied,
    sent,
    updates,
    receive(event) { onSync(event); },
    own(id, handle) { owned[id] = handle; },
    setOpener(id) { openerId = id; },
    setView(view) { state.viewMode = view; },
    backToMain() { context.shellBackToMain(); },
    updateControls() { context.updateShellWindowControls(); },
    setFollowing(value) { following = value; },
    sendNavigation(explicit) {
      context.shellSyncPopup = false;
      context.shellPopoutWindow = { closed: false };
      context.sendShellNavigation(explicit);
    }
  };
}

function role(from, role = 'main') {
  return { type: 'WINDOW_ROLE', from, payload: { role, label: role } };
}

function navigation(from, target, explicit) {
  const payload = { target };
  if (explicit) payload.explicit = true;
  return { type: 'NAV_SWITCH', from, payload };
}

test('pop-out ignores automatic navigation when Follow is off', () => {
  const shell = createShell(false);
  shell.receive(role('opening-main'));
  shell.receive(navigation('opening-main', 'events'));
  assert.deepEqual(shell.applied, []);
});

test('pop-out follows automatic navigation only when Follow is on', () => {
  const shell = createShell(true);
  shell.receive(role('opening-main'));
  shell.receive(navigation('opening-main', 'events'));
  assert.deepEqual(shell.applied, ['go-events-page']);
});

test('pop-out ignores navigation and roles from an unrelated main', () => {
  const shell = createShell(true);
  shell.receive(role('unrelated-main'));
  shell.receive(navigation('unrelated-main', 'events'));
  shell.receive(role('opening-main'));
  shell.receive(navigation('unrelated-main', 'psna'));
  assert.deepEqual(shell.applied, []);
});

test('explicit Send applies from the opener while Follow is off', () => {
  const shell = createShell(false);
  shell.receive(role('opening-main'));
  shell.receive(navigation('opening-main', 'events', true));
  assert.deepEqual(shell.applied, ['go-events-page']);
});

test('Send marks navigation explicit while automatic mirroring does not', () => {
  const shell = createShell(false);
  shell.sendNavigation();
  shell.sendNavigation(false);
  const navigationEvents = shell.sent.filter((event) => event.type === 'NAV_SWITCH');
  assert.deepEqual(JSON.parse(JSON.stringify(navigationEvents)), [
    { type: 'NAV_SWITCH', payload: { target: 'home', explicit: true } },
    { type: 'NAV_SWITCH', payload: { target: 'home' } }
  ]);
});

test('Back to main navigates only the main that owns the pop-out', () => {
  const owner = createShell(false, false);
  const other = createShell(false, false);
  const popup = createShell();
  popup.setView('events-page');
  popup.backToMain();
  const back = popup.sent.find((event) => event.type === 'NAV_SWITCH');
  assert.ok(back);
  owner.own('popup', { closed: false, location: { href: 'https://tylexgw2depository.com/?tylex_sync_popup=1' } });
  for (const main of [owner, other]) {
    main.receive(role('popup', 'popout'));
    main.receive({ ...back, from: 'popup' });
  }
  assert.deepEqual(owner.applied, ['go-events-page']);
  assert.deepEqual(other.applied, []);
});

test('pop-out accepts the rebound opener and continues to ignore another main', () => {
  const shell = createShell(true);
  shell.receive(role('opening-main'));
  shell.setOpener('reloaded-main');
  shell.updateControls();
  shell.receive(role('unrelated-main'));
  shell.receive(navigation('unrelated-main', 'events'));
  shell.receive({ type: 'THEME_SYNC', from: 'unrelated-main', payload: { theme: 'wrong' } });
  shell.receive({ type: 'API_KEY_SYNC', from: 'unrelated-main', payload: { cleared: false } });
  shell.receive(role('reloaded-main'));
  shell.receive({ type: 'THEME_SYNC', from: 'reloaded-main', payload: { theme: 'voe' } });
  shell.receive({ type: 'API_KEY_SYNC', from: 'reloaded-main', payload: { cleared: true } });
  shell.receive(navigation('opening-main', 'psna'));
  shell.receive(navigation('reloaded-main', 'psna'));
  assert.deepEqual(shell.applied, ['go-psna-page']);
  assert.deepEqual(shell.updates, [['theme', 'voe'], ['account', true]]);
  assert.ok(shell.sent.some((event) => event.type === 'WINDOW_ROLE' && event.payload.role === 'popout'));
});
