#!/usr/bin/env node
// Syncs fishing-tracker.html APP_VERSION + offline Base64 fallback into index.html.
// Usage: node scripts/sync-depository.mjs          (write changes)
//        node scripts/sync-depository.mjs --check  (exit 1 if out of sync, no writes)
import fs from "node:fs";

const CHECK = process.argv.includes("--check");
const FT = "fishing-tracker.html";
const IDX = "index.html";

const ft = fs.readFileSync(FT, "utf8");
const verMatch = ft.match(/const APP_VERSION = '(v\d+\.\d+\.\d+)';/);
if (!verMatch) throw new Error("APP_VERSION not found in " + FT);
const ver = verMatch[1];
const b64 = Buffer.from(ft, "utf8").toString("base64");

const idx = fs.readFileSync(IDX, "utf8");
const tplRe = /(<template id="bundledPublicFallbackB64" data-app-id="fishing-tracker-full">)([\s\S]*?)(<\/template>)/;
const defRe = /(id:\s*"fishing-tracker-full"[\s\S]*?fileVersion:\s*")v\d+\.\d+\.\d+(")/;
const normRe = /(else if \(rec\.id === "fishing-tracker-full"\) rec\.fileVersion = ")v\d+\.\d+\.\d+(")/;

for (const [name, re] of [["bundledPublicFallbackB64 template", tplRe], ["DEFAULT_APPS fileVersion", defRe], ["normalizeAppRecord fileVersion", normRe]]) {
  if (!re.test(idx)) throw new Error("Anchor not found in " + IDX + ": " + name);
}

const out = idx
  .replace(tplRe, (_m, a, _b, c) => a + b64 + c)
  .replace(defRe, (_m, a, b) => a + ver + b)
  .replace(normRe, (_m, a, b) => a + ver + b);

if (out === idx) {
  console.log("In sync:", ver);
  process.exit(0);
}
if (CHECK) {
  console.error("index.html is OUT OF SYNC with " + FT + " (" + ver + "). Run: node scripts/sync-depository.mjs");
  process.exit(1);
}
fs.writeFileSync(IDX, out, "utf8");
console.log("Synced", ver, "into", IDX);
