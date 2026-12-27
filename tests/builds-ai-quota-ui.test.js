const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '..', 'builds_generator_the_mists_bible.html'), 'utf8');

function functionBody(name) {
  const start = html.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, name + ' should be defined');
  const next = html.indexOf('\n      function ', start + 1);
  assert.notEqual(next, -1, name + ' should have a following function boundary');
  return html.slice(start, next);
}

test('every AI proxy call carries the browser client id, not only build generation', function () {
  const body = functionBody('aiProxyCall');

  assert.match(body, /copy\.clientId = aiClientId\(\);/);
  assert.equal(body.indexOf('if (action === "generate_build")'), -1);
});

test('the AI proxy attaches the owner bypass token only when one is configured', function () {
  const body = functionBody('aiProxyCall');

  assert.match(body, /if \(state\.unlimitedToken\) copy\.unlimitedToken = state\.unlimitedToken;/);
});

test('the bridge panel has a password field for the owner bypass token', function () {
  assert.match(html, /id="adminUnlimitedTokenInput"/);
  assert.match(html, /type="password" id="adminUnlimitedTokenInput"/);
  assert.match(html, /autocomplete="off"/);
});

test('saving the bridge persists the owner token and purging removes it', function () {
  const persist = functionBody('persistCredentials');
  assert.match(persist, /SafeStore\.set\("tylex_unlimited_token"/);
  assert.match(persist, /SafeStore\.remove\("tylex_unlimited_token"\)/);

  const purgeStart = html.indexOf('act === "purge-all-data"');
  const purgeEnd = html.indexOf('act === "', purgeStart + 1);
  const purge = html.slice(purgeStart, purgeEnd === -1 ? undefined : purgeEnd);
  assert.match(purge, /state\.unlimitedToken = ""/);
  assert.match(purge, /SafeStore\.remove\("tylex_unlimited_token"\)/);
});
