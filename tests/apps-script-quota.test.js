const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Code.gs'), 'utf8');
const DAY = '20261227';

function makeHarness(options) {
  const opts = options || {};
  const propertyValues = new Map(Object.entries(opts.properties || {}));
  const cacheValues = new Map();
  let lockAvailable = opts.lockAvailable !== false;
  let fetchCount = 0;
  let lastFetch = null;

  const properties = {
    getProperty: function (key) {
      return propertyValues.has(key) ? propertyValues.get(key) : null;
    },
    setProperty: function (key, value) {
      propertyValues.set(key, String(value));
    },
    deleteProperty: function (key) {
      propertyValues.delete(key);
    }
  };

  const cache = {
    get: function (key) {
      return cacheValues.has(key) ? cacheValues.get(key) : null;
    },
    put: function (key, value) {
      cacheValues.set(key, String(value));
    },
    remove: function (key) {
      cacheValues.delete(key);
    }
  };

  const lock = {
    tryLock: function () {
      return lockAvailable;
    },
    releaseLock: function () {}
  };

  const output = {
    content: '',
    mimeType: '',
    setMimeType: function (mime) {
      output.mimeType = mime;
      return output;
    },
    getContent: function () {
      return output.content;
    }
  };

  const context = {
    console: console,
    CacheService: { getScriptCache: function () { return cache; } },
    PropertiesService: { getScriptProperties: function () { return properties; } },
    LockService: { getScriptLock: function () { return lock; } },
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput: function (content) {
        output.content = content;
        return output;
      }
    },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'SHA_256' },
      computeDigest: function (_algorithm, text) {
        return Array.from(crypto.createHash('sha256').update(String(text || '')).digest());
      },
      formatDate: function () {
        return DAY;
      }
    },
    UrlFetchApp: {
      fetch: function (url, params) {
        fetchCount += 1;
        lastFetch = { url: url, params: params };
        if (opts.fetch) return opts.fetch(url, params);
        throw new Error('Unexpected network call');
      }
    }
  };

  vm.createContext(context);
  vm.runInContext(source, context, { filename: 'Code.gs' });

  function post(body) {
    const response = context.doPost({ postData: { contents: JSON.stringify(body) } });
    return JSON.parse(response.getContent());
  }

  function clientKey(bucket, clientId) {
    return 'rl_' + bucket + '_' + context.hashShort_(clientId);
  }

  return {
    context: context,
    properties: properties,
    propertyValues: propertyValues,
    cacheValues: cacheValues,
    post: post,
    clientKey: clientKey,
    setLockAvailable: function (value) { lockAvailable = value; },
    fetchCount: function () { return fetchCount; },
    lastFetch: function () { return lastFetch; }
  };
}

function actionBody(action, payload) {
  return { action: action, payload: payload || {} };
}

test('build quota keeps six per client but raises the global generation cap to 400', function () {
  const harness = makeHarness();

  assert.equal(harness.context.QUOTAS.generate_build.perClientHour, 6);
  assert.equal(harness.context.QUOTAS.generate_build.globalDay, 400);
});

test('owner bypass token is separate, accepts either payload position, and ignores whitespace', function () {
  const unset = makeHarness();
  assert.equal(unset.context.isUnlimited_({ unlimitedToken: 'owner-secret' }), false);

  const harness = makeHarness({ properties: { TYLEX_UNLIMITED_TOKEN: 'owner-secret' } });
  assert.equal(harness.context.isUnlimited_({ unlimitedToken: 'owner-secret' }), true);
  assert.equal(harness.context.isUnlimited_({ payload: { unlimitedToken: 'owner-secret' } }), true);
  assert.equal(harness.context.isUnlimited_({ payload: { unlimitedToken: ' owner-secret ' } }), true);
  assert.equal(harness.context.isUnlimited_({ unlimitedToken: 'wrong-secret' }), false);
  assert.equal(harness.context.isUnlimited_({ secret: 'owner-secret' }), false);
});

test('quota reservation records the client and global counters without leaking the client id', function () {
  const harness = makeHarness();
  const reservation = harness.context.takeQuota_('generate_build', 'client-one');

  assert.equal(reservation.ok, true);
  assert.equal(reservation.globalKey, 'QD_generate_build');
  assert.equal(reservation.day, DAY);
  assert.equal(harness.cacheValues.get(reservation.clientKey), '1');
  assert.equal(harness.propertyValues.get('QD_generate_build'), DAY + ':1');
  assert.equal(reservation.clientKey.indexOf('client-one'), -1);
});

test('quota refund restores both counters and never goes below zero', function () {
  const harness = makeHarness();
  const reservation = harness.context.takeQuota_('generate_build', 'client-one');

  harness.context.refundQuota_(reservation);
  assert.equal(harness.cacheValues.get(reservation.clientKey), '0');
  assert.equal(harness.propertyValues.get('QD_generate_build'), DAY + ':0');

  harness.context.refundQuota_(reservation);
  assert.equal(harness.cacheValues.get(reservation.clientKey), '0');
  assert.equal(harness.propertyValues.get('QD_generate_build'), DAY + ':0');
});

test('quota refund still lowers the global counter when the client cache entry expired', function () {
  const harness = makeHarness();
  const reservation = harness.context.takeQuota_('generate_build', 'client-one');

  harness.cacheValues.delete(reservation.clientKey);
  harness.context.refundQuota_(reservation);

  assert.equal(harness.cacheValues.has(reservation.clientKey), false);
  assert.equal(harness.propertyValues.get('QD_generate_build'), DAY + ':0');
});

test('quota refund leaves counters alone when the lock is unavailable or the day changed', function () {
  const harness = makeHarness();
  const reservation = harness.context.takeQuota_('generate_build', 'client-one');

  harness.setLockAvailable(false);
  harness.context.refundQuota_(reservation);
  assert.equal(harness.cacheValues.get(reservation.clientKey), '1');
  assert.equal(harness.propertyValues.get('QD_generate_build'), DAY + ':1');

  harness.setLockAvailable(true);
  harness.propertyValues.set('QD_generate_build', '20261228:1');
  harness.context.refundQuota_(reservation);
  assert.equal(harness.cacheValues.get(reservation.clientKey), '0');
  assert.equal(harness.propertyValues.get('QD_generate_build'), '20261228:1');
});

test('a request that fails before the model runs gets its quota refunded', function () {
  const harness = makeHarness();
  harness.context.runPublicAiAction_ = function () {
    return { ok: false, error: 'Choose a profession first.' };
  };

  const response = harness.post(actionBody('generate_build', { clientId: 'client-one', prompt: 'test' }));

  assert.equal(response.ok, false);
  assert.equal(harness.cacheValues.get(harness.clientKey('generate_build', 'client-one')), '0');
  assert.equal(harness.propertyValues.get('QD_generate_build'), DAY + ':0');
  assert.equal(harness.fetchCount(), 0);
});

test('a successful AI action keeps its quota reservation', function () {
  const harness = makeHarness();
  harness.context.runPublicAiAction_ = function () {
    return { ok: true, build: { title: 'Fixture' } };
  };

  const response = harness.post(actionBody('generate_build', { clientId: 'client-one', prompt: 'test' }));

  assert.equal(response.ok, true);
  assert.equal(harness.cacheValues.get(harness.clientKey('generate_build', 'client-one')), '1');
  assert.equal(harness.propertyValues.get('QD_generate_build'), DAY + ':1');
});

test('a provider outage is refunded because the model never produced a billable response', function () {
  const harness = makeHarness({
    properties: { TYLEX_GEMINI_API_KEY: 'test-key' },
    fetch: function () {
      return { getResponseCode: function () { return 503; }, getContentText: function () { return ''; } };
    }
  });
  harness.context.runPublicAiAction_ = function () {
    return harness.context.callModel_('system', { prompt: 'test' }, 100);
  };

  const response = harness.post(actionBody('generate_build', { clientId: 'client-one', prompt: 'test' }));

  assert.equal(response.ok, false);
  assert.match(response.error, /HTTP 503/);
  assert.equal(harness.cacheValues.get(harness.clientKey('generate_build', 'client-one')), '0');
  assert.equal(harness.propertyValues.get('QD_generate_build'), DAY + ':0');
});

test('a billable model response that later fails validation still consumes quota', function () {
  const harness = makeHarness({
    properties: { TYLEX_GEMINI_API_KEY: 'test-key' },
    fetch: function () {
      return {
        getResponseCode: function () { return 200; },
        getContentText: function () {
          return JSON.stringify({ candidates: [{ content: { parts: [{ text: 'not-json' }] } }] });
        }
      };
    }
  });
  harness.context.runPublicAiAction_ = function () {
    return harness.context.callModel_('system', { prompt: 'test' }, 100);
  };

  const response = harness.post(actionBody('generate_build', { clientId: 'client-one', prompt: 'test' }));

  assert.equal(response.ok, false);
  assert.match(response.error, /not valid JSON/);
  assert.equal(harness.cacheValues.get(harness.clientKey('generate_build', 'client-one')), '1');
  assert.equal(harness.propertyValues.get('QD_generate_build'), DAY + ':1');
});

test('a valid owner bypass skips quota while a wrong token stays rate limited', function () {
  const harness = makeHarness({ properties: { TYLEX_UNLIMITED_TOKEN: 'owner-secret' } });
  const key = harness.clientKey('generate_build', 'heavy-client');
  harness.cacheValues.set(key, '6');
  harness.propertyValues.set('QD_generate_build', DAY + ':400');
  harness.context.runPublicAiAction_ = function () {
    return { ok: true, build: { title: 'Fixture' } };
  };

  const allowed = harness.post(actionBody('generate_build', {
    clientId: 'heavy-client',
    prompt: 'test',
    unlimitedToken: 'owner-secret'
  }));
  assert.equal(allowed.ok, true);
  assert.equal(harness.cacheValues.get(key), '6');
  assert.equal(harness.propertyValues.get('QD_generate_build'), DAY + ':400');

  const limited = harness.post(actionBody('generate_build', {
    clientId: 'heavy-client',
    prompt: 'test',
    unlimitedToken: 'wrong-secret'
  }));
  assert.equal(limited.ok, false);
  assert.equal(limited.status, 'RATE_LIMITED');
  assert.equal(harness.cacheValues.get(key), '6');
  assert.equal(harness.propertyValues.get('QD_generate_build'), DAY + ':400');
});

test('the owner bypass token is not accepted as an admin secret', function () {
  const harness = makeHarness({ properties: { TYLEX_UNLIMITED_TOKEN: 'owner-secret' } });

  assert.equal(harness.context.isAdmin_({ unlimitedToken: 'owner-secret' }), false);
  assert.equal(harness.context.isAdmin_({ payload: { unlimitedToken: 'owner-secret' } }), false);
});
