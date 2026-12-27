const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'shell-hook.js'), 'utf8');
const shellOrigin = 'https://tylexgw2depository.com';

function createHook({ admin = false, frames = [] } = {}) {
  const listeners = Object.create(null);
  const values = {
    tylex_ai_admin_secret: 'admin-secret',
    tylex_ai_proxy_url: 'https://script.google.com/macros/s/test/exec'
  };
  const localStorage = {
    getItem(key) { return Object.prototype.hasOwnProperty.call(values, key) ? values[key] : null; },
    setItem(key, value) { values[key] = String(value); },
    removeItem(key) { delete values[key]; }
  };
  const sessionValues = Object.create(null);
  const sessionStorage = {
    getItem(key) { return Object.prototype.hasOwnProperty.call(sessionValues, key) ? sessionValues[key] : null; },
    setItem(key, value) { sessionValues[key] = String(value); },
    removeItem(key) { delete sessionValues[key]; }
  };
  const document = {
    readyState: 'loading',
    body: { classList: { contains() { return false; } }, getAttribute() { return null; } },
    querySelectorAll(selector) { return selector === 'iframe' ? frames : []; },
    addEventListener() {}
  };
  const window = {
    location: { href: shellOrigin + '/', origin: shellOrigin, protocol: 'https:' },
    TylexAI: { isAdminActive() { return admin; } },
    addEventListener(type, listener) { (listeners[type] || (listeners[type] = [])).push(listener); }
  };
  vm.runInNewContext(source, {
    window,
    document,
    localStorage,
    sessionStorage,
    URL,
    Promise,
    String,
    Object,
    Boolean
  }, { filename: 'js/shell-hook.js' });

  return {
    window,
    localStorage,
    dispatchMessage(event) {
      (listeners.message || []).forEach((listener) => listener(event));
    }
  };
}

function makeFrame(origin = shellOrigin, { moduleFrame = true } = {}) {
  const sent = [];
  return {
    sent,
    className: moduleFrame ? 'app-iframe' : '',
    getAttribute(name) {
      if (!moduleFrame) return null;
      return name === 'data-app-id' ? 'app-under-test' : null;
    },
    contentWindow: {
      location: { origin },
      postMessage(payload, targetOrigin) { sent.push({ payload, targetOrigin }); }
    }
  };
}

function requestConfig(hook, frame, origin = shellOrigin) {
  hook.dispatchMessage({
    data: { type: 'TYLEX_REQUEST_AI_CONFIG' },
    origin,
    source: frame.contentWindow
  });
}

test('non-admin config replies hide both secret fields', () => {
  const frame = makeFrame();
  const hook = createHook({ frames: [frame] });

  requestConfig(hook, frame);

  assert.equal(frame.sent.length, 1);
  assert.equal(frame.sent[0].targetOrigin, shellOrigin);
  assert.equal(frame.sent[0].payload.adminActive, false);
  assert.equal(frame.sent[0].payload.proxyUrl, 'https://script.google.com/macros/s/test/exec');
  assert.equal(frame.sent[0].payload.sessionSecret, '');
  assert.equal(frame.sent[0].payload.secret, '');
});

test('admin config replies include the configured secret', () => {
  const frame = makeFrame();
  const hook = createHook({ admin: true, frames: [frame] });

  requestConfig(hook, frame);

  assert.equal(frame.sent.length, 1);
  assert.equal(frame.sent[0].payload.adminActive, true);
  assert.equal(frame.sent[0].payload.sessionSecret, 'admin-secret');
  assert.equal(frame.sent[0].payload.secret, 'admin-secret');
});

test('replies stop when the source is no longer a current child frame', () => {
  const frame = makeFrame();
  const frames = [frame];
  const hook = createHook({ frames });
  frames.length = 0;

  requestConfig(hook, frame);

  assert.deepEqual(frame.sent, []);
});

test('opaque child config replies use the documented wildcard exception', () => {
  const frame = makeFrame('null');
  const hook = createHook({ frames: [frame] });

  requestConfig(hook, frame, 'null');

  assert.equal(frame.sent.length, 1);
  assert.equal(frame.sent[0].targetOrigin, '*');
});

test('opaque iframes that are not the shell module frame get no config reply', () => {
  const embed = makeFrame('null', { moduleFrame: false });
  const hook = createHook({ frames: [embed] });

  requestConfig(hook, embed, 'null');

  assert.deepEqual(embed.sent, []);
});

test('opaque iframes that are not the shell module frame cannot save AI config', () => {
  const embed = makeFrame('null', { moduleFrame: false });
  const hook = createHook({ frames: [embed] });

  hook.dispatchMessage({
    data: { type: 'TYLEX_SAVE_AI_CONFIG', sessionSecret: 'attacker-secret' },
    origin: 'null',
    source: embed.contentWindow
  });

  assert.equal(hook.localStorage.getItem('tylex_ai_admin_secret'), 'admin-secret');
  assert.deepEqual(embed.sent, []);
});

test('the shell module frame can still save AI config from an opaque origin', () => {
  const frame = makeFrame('null');
  const hook = createHook({ frames: [frame] });

  hook.dispatchMessage({
    data: { type: 'TYLEX_SAVE_AI_CONFIG', sessionSecret: 'module-secret' },
    origin: 'null',
    source: frame.contentWindow
  });

  assert.equal(hook.localStorage.getItem('tylex_ai_admin_secret'), 'module-secret');
  assert.equal(frame.sent.length, 1);
  assert.equal(frame.sent[0].targetOrigin, '*');
});

test('unsolicited config pushes skip unreadable and opaque frame origins', () => {
  const unreadableSent = [];
  const unreadableWindow = {
    postMessage(payload, targetOrigin) { unreadableSent.push({ payload, targetOrigin }); }
  };
  Object.defineProperty(unreadableWindow, 'location', {
    get() { throw new Error('cross-origin location'); }
  });
  const opaqueFrame = makeFrame('null');
  const sameOriginFrame = makeFrame();
  const hook = createHook({ frames: [
    { contentWindow: unreadableWindow },
    opaqueFrame,
    sameOriginFrame
  ] });

  assert.doesNotThrow(() => hook.window.TylexShellAI.pushConfigToFrames());
  assert.deepEqual(unreadableSent, []);
  assert.deepEqual(opaqueFrame.sent, []);
  assert.equal(sameOriginFrame.sent.length, 1);
  assert.equal(sameOriginFrame.sent[0].targetOrigin, shellOrigin);
});

test('unsolicited config pushes skip iframes that are not the shell module frame', () => {
  const embed = makeFrame(shellOrigin, { moduleFrame: false });
  const hook = createHook({ frames: [embed] });

  hook.window.TylexShellAI.pushConfigToFrames();

  assert.deepEqual(embed.sent, []);
});
