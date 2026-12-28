const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(
  path.join(__dirname, '..', 'js', 'shell', '43-contact-support.js'),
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

function renderPublicSupportPage() {
  const context = {
    state: {
      siteSupport: { payments: [] }
    },
    isOwner: () => false,
    computeSupportTotals: () => ({ months: [], years: [], count: 0, total: 0 }),
    escapeHtml: (value) => String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;'),
    buildKoFiTipUrl: () => 'https://ko-fi.com/tylex'
  };

  vm.runInNewContext(
    `${extractFunction('renderSiteSupportPage')}; this.renderSiteSupportPage = renderSiteSupportPage;`,
    context
  );
  return context.renderSiteSupportPage();
}

test('public Support page links to Ko-fi without embedding a blocked iframe', () => {
  const html = renderPublicSupportPage();

  assert.match(html, /Support on Ko-fi/);
  assert.match(html, /href='https:\/\/ko-fi\.com\/tylex'/);
  assert.match(html, /target='_blank'/);
  assert.match(html, /rel='noopener noreferrer'/);
  assert.match(html, /secure Ko-fi page opens in a new tab/);
  assert.doesNotMatch(html, /kofiframe/i);
  assert.doesNotMatch(html, /<iframe/i);
  assert.doesNotMatch(html, /embedded Ko-fi panel/i);
});
