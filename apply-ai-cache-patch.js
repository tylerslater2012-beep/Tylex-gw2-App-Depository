const fs = require('fs');
const vm = require('vm');
let h = fs.readFileSync('bltc-arbitrage.html', 'utf8');
function rep(from, to, label) {
  if (h.split(from).length !== 2) { console.error('ANCHOR MISSING OR NOT UNIQUE: ' + label); process.exit(1); }
  h = h.replace(from, function () { return to; });
}

rep('var AI_COOLDOWN_MS = 20000;',
    'var AI_COOLDOWN_MS = 20000;\n      var AI_CACHE_MS = 300000;', 'cache const');

rep('        if (pool.length === 0) return;\n\n        state.aiTop10Busy = true;',
['        if (pool.length === 0) return;',
 '',
 '        var cacheKey = pool.map(function (e) { return e.item.id; }).sort(function (a, b) { return a - b; }).join(",");',
 '        var cached = state.aiTop10Cache;',
 '        if (cached && cached.key === cacheKey && lt(now - cached.at, AI_CACHE_MS) && Array.isArray(cached.ranked) && cached.ranked.length > 0) {',
 '          state.aiTop10Ranked = cached.ranked;',
 '          state.aiTop10VerifiedLabel = "Central AI Brain: Ranked " + Math.min(cached.ranked.length, AI_PICK_COUNT) + " (cached)";',
 '          state.aiTop10Note = "Showing the AI ranking from " + Math.round((now - cached.at) / 1000) + "s ago (reused for up to 5 minutes to save AI quota). Prices and depth are live Trading Post figures.";',
 '          renderAiTop10();',
 '          return;',
 '        }',
 '',
 '        state.aiTop10Busy = true;'].join('\n'), 'cache check');

rep('            state.aiTop10Ranked = ranked;\n',
    '            state.aiTop10Ranked = ranked;\n            state.aiTop10Cache = { key: cacheKey, at: Date.now(), ranked: ranked };\n', 'cache store');

const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
let m, n = 0;
while ((m = re.exec(h)) !== null) { n++; new vm.Script(m[1], { filename: 'inline-' + n + '.js' }); }
fs.writeFileSync('bltc-arbitrage.html', h, 'utf8');
console.log('OK: 5-minute AI ranking cache added (' + n + ' script block verified).');
