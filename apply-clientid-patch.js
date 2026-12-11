const fs = require('fs');
const vm = require('vm');
let raw = fs.readFileSync('tylex-ai-bridge.js', 'utf8');
const crlf = raw.indexOf('\r\n') !== -1;
let b = raw.replace(/\r\n/g, '\n');
function rep(from, to, label) {
  if (b.split(from).length !== 2) { console.error('ANCHOR MISSING OR NOT UNIQUE: ' + label); process.exit(1); }
  b = b.replace(from, function () { return to; });
}
if (b.indexOf('function getClientId()') !== -1) { console.log('Already patched: getClientId exists.'); process.exit(0); }

const helper = [
"  function getClientId() {",
"    var existing = SafeStore.get('tylex_client_id', false);",
"    if (existing && /^[a-f0-9]{24}$/.test(existing)) return existing;",
"    var hex = '';",
"    try {",
"      if (root.crypto && typeof root.crypto.getRandomValues === 'function') {",
"        var arr = new Uint8Array(12);",
"        root.crypto.getRandomValues(arr);",
"        for (var i = 0; arr.length > i; i += 1) hex += (16 > arr[i] ? '0' : '') + arr[i].toString(16);",
"      }",
"    } catch (e) { hex = ''; }",
"    if (hex.length !== 24) {",
"      hex = '';",
"      while (24 > hex.length) hex += Math.floor(Math.random() * 16).toString(16);",
"    }",
"    SafeStore.set('tylex_client_id', hex, false);",
"    return hex;",
"  }",
"",
"  function callProxy(action, payload, options) {"
].join('\n');

rep('  function callProxy(action, payload, options) {', helper, 'callProxy header');
rep("    var bodyObj = {\n      action: String(action || ''),\n      payload: payload && typeof payload === 'object' ? payload : {}\n    };",
"    var safePayload = {};\n    if (payload && typeof payload === 'object') {\n      for (var pk in payload) {\n        if (Object.prototype.hasOwnProperty.call(payload, pk)) safePayload[pk] = payload[pk];\n      }\n    }\n    safePayload.clientId = getClientId();\n    var bodyObj = {\n      action: String(action || ''),\n      payload: safePayload\n    };", 'bodyObj');

new vm.Script(b, { filename: 'tylex-ai-bridge.js' });
fs.writeFileSync('tylex-ai-bridge.js', crlf ? b.replace(/\n/g, '\r\n') : b, 'utf8');
console.log('OK: bridge now sends a persistent random clientId with every proxy call.');
