const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(
  path.join(__dirname, '..', 'js', 'shell', '12-navigation-chrome.js'),
  'utf8'
);

function extractFunction(name) {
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

function positionDropdown({
  width,
  height,
  button,
  help = null
}) {
  const menu = { style: {} };
  const btn = { getBoundingClientRect: () => button };
  const helpBtn = help ? { getBoundingClientRect: () => help } : null;
  const document = {
    documentElement: { clientWidth: width, clientHeight: height },
    getElementById(id) {
      if (id === 'appsDdMenu') return menu;
      if (id === 'navAppsBtn') return btn;
      return null;
    },
    querySelector(selector) {
      assert.equal(selector, '.tylex-ai-fab');
      return helpBtn;
    }
  };
  const context = {
    document,
    window: { innerWidth: width, innerHeight: height },
    Math
  };
  vm.runInNewContext(`${extractFunction('positionAppsDropdown')}`, context);
  context.positionAppsDropdown();
  return menu.style;
}

test('apps dropdown fits above the AI Help button at 360px wide', () => {
  const style = positionDropdown({
    width: 360,
    height: 800,
    button: { top: 450, bottom: 490, left: 21, right: 76 },
    help: { top: 747, bottom: 782, left: 264, right: 342, height: 35 }
  });

  assert.equal(style.top, '496px');
  assert.equal(style.bottom, 'auto');
  assert.equal(style.maxHeight, '243px');
  assert.equal(style.left, '12px');
  assert.equal(style.right, '12px');
});

test('apps dropdown uses the full safe area above the AI Help button at 390px wide', () => {
  const style = positionDropdown({
    width: 390,
    height: 844,
    button: { top: 450, bottom: 490, left: 21, right: 76 },
    help: { top: 791, bottom: 826, left: 294, right: 372, height: 35 }
  });

  assert.equal(style.top, '496px');
  assert.equal(style.bottom, 'auto');
  assert.equal(style.maxHeight, '287px');
});

test('apps dropdown moves above its button when there is no room below', () => {
  const style = positionDropdown({
    width: 360,
    height: 480,
    button: { top: 450, bottom: 490, left: 21, right: 76 },
    help: { top: 427, bottom: 462, left: 264, right: 342, height: 35 }
  });

  assert.equal(style.top, 'auto');
  assert.equal(style.bottom, '36px');
  assert.equal(style.maxHeight, '432px');
});

test('apps dropdown keeps desktop placement and does not clip its content', () => {
  const style = positionDropdown({
    width: 1280,
    height: 800,
    button: { top: 80, bottom: 120, left: 900, right: 955 },
    help: { top: 747, bottom: 782, left: 1184, right: 1262, height: 35 }
  });

  assert.equal(style.top, '126px');
  assert.equal(style.bottom, 'auto');
  assert.equal(style.maxHeight, '613px');
  assert.equal(style.left, 'auto');
  assert.equal(style.right, '325px');
});
