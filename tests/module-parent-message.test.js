const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const allowedOrigins = [
  'https://tylexgw2depository.com',
  'https://www.tylexgw2depository.com',
  'https://tylerslater2012-beep.github.io'
];

function extractFunction(source, name, occurrence = 0) {
  const matcher = new RegExp(`function\\s+${name}\\s*\\(`, 'g');
  let match;
  while (occurrence >= 0 && (match = matcher.exec(source))) occurrence -= 1;
  assert.ok(match, `function ${name} exists`);
  const start = match.index;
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
    if (ch === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error(`Could not extract function ${name}`);
}

function makeWindow(parentOrigin) {
  const sent = [];
  const parent = {
    postMessage(payload, targetOrigin) { sent.push({ payload, targetOrigin }); }
  };
  if (parentOrigin === 'unreadable') {
    Object.defineProperty(parent, 'location', { get() { throw new Error('opaque parent'); } });
  } else {
    parent.location = { origin: parentOrigin };
  }
  const window = {
    location: { href: 'https://module.invalid/', origin: 'https://module.invalid' },
    parent,
    top: parent
  };
  return { window, parent, sent };
}

function runHelper(source, functionDefinitions, parentOrigin, referrer = '') {
  const { window, parent, sent } = makeWindow(parentOrigin);
  const document = { referrer };
  const context = { window, document, URL };
  vm.runInNewContext(functionDefinitions.join('\n'), context);
  return {
    sent,
    send(payload) {
      if (source === 'bltc-arbitrage.html') return context.postDepositoryMessage(payload);
      if (source === 'builds_generator_the_mists_bible.html') return context.postToShellWindow(parent, payload);
      return context.__tylexPostSafe(parent, payload, document.referrer);
    }
  };
}

const modules = [
  {
    file: 'bltc-arbitrage.html',
    name: 'postDepositoryMessage',
    occurrence: 1
  },
  {
    file: 'builds_generator_the_mists_bible.html',
    name: 'postToShellWindow',
    occurrence: 0
  },
  {
    file: 'ai-admin.html',
    name: '__tylexPostSafe',
    occurrence: 0,
    dependencies: ['__tylexResolveTargetOrigin']
  }
];

for (const module of modules) {
  const source = fs.readFileSync(path.join(root, module.file), 'utf8');
  const definitions = [
    ...(module.dependencies || []).map((name) => extractFunction(source, name)),
    extractFunction(source, module.name, module.occurrence)
  ];

  test(`${module.file} posts once to a known exact origin`, () => {
    const helper = runHelper(module.file, definitions, 'https://www.tylexgw2depository.com');

    assert.equal(helper.send({ type: 'TEST' }), true);
    assert.equal(helper.sent.length, 1);
    assert.equal(helper.sent[0].targetOrigin, 'https://www.tylexgw2depository.com');
  });

  test(`${module.file} posts once to a valid referrer origin when parent origin is unreadable`, () => {
    const helper = runHelper(
      module.file,
      definitions,
      'unreadable',
      'https://www.tylexgw2depository.com/embedded/module'
    );

    assert.equal(helper.send({ type: 'TEST' }), true);
    assert.equal(helper.sent.length, 1);
    assert.equal(helper.sent[0].targetOrigin, 'https://www.tylexgw2depository.com');
  });

  test(`${module.file} falls back only to the three approved origins`, () => {
    const helper = runHelper(module.file, definitions, 'unreadable');

    assert.equal(helper.send({ type: 'TEST' }), true);
    assert.deepEqual(helper.sent.map((entry) => entry.targetOrigin), allowedOrigins);
    assert.ok(helper.sent.every((entry) => entry.targetOrigin !== '*'));
  });

  test(`${module.file} falls back when the referrer is invalid`, () => {
    const helper = runHelper(module.file, definitions, 'unreadable', 'not a URL');

    assert.equal(helper.send({ type: 'TEST' }), true);
    assert.deepEqual(helper.sent.map((entry) => entry.targetOrigin), allowedOrigins);
    assert.ok(helper.sent.every((entry) => entry.targetOrigin !== '*'));
  });
}
