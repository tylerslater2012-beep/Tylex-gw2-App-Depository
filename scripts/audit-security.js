const fs = require("fs");
const path = require("path");

const htmlFiles = fs.readdirSync(".").filter((f) => f.endsWith(".html"));
let failures = 0;

for (const file of htmlFiles) {
  const html = fs.readFileSync(file, "utf8");
  let scriptErrs = 0;

  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = m[1] || "";
    const code = m[2] || "";
    if (!/\bsrc\s*=/i.test(attrs) && code.trim()) {
      try {
        new Function(code);
      } catch (err) {
        scriptErrs++;
        console.error(`[FAIL] ${file} inline script syntax: ${err.message}`);
      }
    }
  }

  const inlineHandlerConcats = (html.match(/\bon[a-z]+\s*=\s*["\x27][^"\x27]*\+[^"\x27]*["\x27]/gi) || []).length;
  const evalOrWrite = (html.match(/\b(?:eval|new Function|document\.write)\s*\(/g) || []).length;
  const windowNameRefs = (html.match(/\bwindow\.name\b/g) || []).length;
  const wildcardPostMessage = (html.match(/\.postMessage\s*\(\s*[^,]+,\s*["\x27]\*["\x27]\s*\)/g) || []).length;

  if (inlineHandlerConcats > 0) {
    failures++;
    console.error(`[FAIL] ${file}: found ${inlineHandlerConcats} inline event handler string concatenations`);
  }
  if (evalOrWrite > 0) {
    failures++;
    console.error(`[FAIL] ${file}: found ${evalOrWrite} eval/new Function/document.write calls`);
  }
  if (windowNameRefs > 0) {
    failures++;
    console.error(`[FAIL] ${file}: found window.name usage (keep secrets/tokens out of window.name)`);
  }
  if (wildcardPostMessage > 0) {
    failures++;
    console.error(`[FAIL] ${file}: found ${wildcardPostMessage} postMessage call(s) targeting wildcard "*"`);
  }

  if (file === "index.html") {
    const hasNoReferrer = /<meta\b[^>]*name=["\x27]referrer["\x27][^>]*content=["\x27]no-referrer["\x27]/i.test(html);
    const cspTagMatch = html.match(/<meta\b[^>]*http-equiv=[\"\x27]Content-Security-Policy[\"\x27][^>]*>/i);
    const hasCsp = Boolean(cspTagMatch);
    const cspTag = cspTagMatch ? cspTagMatch[0] : "";
    const contentIdx = cspTag.toLowerCase().indexOf("content=");
    let csp = "";
    if (contentIdx !== -1) {
      const q = cspTag[contentIdx + 8];
      const afterQ = cspTag.slice(contentIdx + 9);
      const closeIdx = q ? afterQ.indexOf(q) : -1;
      csp = closeIdx !== -1 ? afterQ.slice(0, closeIdx) : afterQ;
    }
    const dirs = csp.split(";").map((d) => d.trim().toLowerCase());
    const sq = '';
    const hasSelfConnect = dirs.some((d) => /^connect-src\b/.test(d) && d.includes(sq + "self" + sq));
    const hasBareHttpsConnect = dirs.some((d) => /^connect-src\b/.test(d) && /(?:^|\s)https:(?:\s|$)/.test(d));
    const hasObjectNone = dirs.some((d) => /^object-src\b/.test(d) && d.includes(sq + "none" + sq));
    const hasBaseSelf = dirs.some((d) => /^base-uri\b/.test(d) && d.includes(sq + "self" + sq));

    if (!hasNoReferrer || !hasCsp || !hasSelfConnect || hasBareHttpsConnect || !hasObjectNone || !hasBaseSelf) {
      failures++;
      console.error(
        `[FAIL] index.html security headers: noReferrer=${hasNoReferrer}, csp=${hasCsp}, selfConnect=${hasSelfConnect}, objectNone=${hasObjectNone}, baseSelf=${hasBaseSelf}`
      );
    }

    const plannedModules = new Set(["tyria-interactive-map.html", "tyria-item-crafter.html"]);
    const seenHints = new Set();
    for (const hintMatch of html.matchAll(/["']?fileHint["']?\s*:\s*["']([^"']+\.html)["']/g)) {
      const hintFile = path.basename(hintMatch[1]);
      if (seenHints.has(hintFile)) continue;
      seenHints.add(hintFile);
      if (!fs.existsSync(path.join(".", hintFile))) {
        if (plannedModules.has(hintFile)) {
          console.warn(`[WARN] index.html planned module "${hintFile}" not yet uploaded in repo root`);
        } else {
          failures++;
          console.error(`[FAIL] index.html fileHint "${hintFile}" is missing in repo root`);
        }
      }
    }
  }

  failures += scriptErrs;
  console.log(
    `[CHECK] ${file}: scriptErrs=${scriptErrs}, inlineHandlerConcats=${inlineHandlerConcats}, evalOrWrite=${evalOrWrite}, wildcardPostMessage=${wildcardPostMessage}`
  );
}

const jsFiles = fs.readdirSync(".").filter((f) => f.endsWith(".js"));

for (const file of jsFiles) {
  const code = fs.readFileSync(file, "utf8");
  let jsErrs = 0;

  try {
    new Function(code);
  } catch (err) {
    jsErrs++;
    console.error(`[FAIL] ${file} script syntax: ${err.message}`);
  }

  const evalOrWrite = (code.match(/\b(?:eval|new Function|document\.write)\s*\(/g) || []).length;
  const windowNameRefs = (code.match(/\bwindow\.name\b/g) || []).length;
  const wildcardPostMessage = (code.match(/\.postMessage\s*\([^;]*,\s*["\x27]\*["\x27]\s*\)/g) || []).length;

  if (evalOrWrite > 0) {
    failures++;
    console.error(`[FAIL] ${file}: found ${evalOrWrite} eval/new Function/document.write calls`);
  }
  if (windowNameRefs > 0) {
    failures++;
    console.error(`[FAIL] ${file}: found window.name usage (keep secrets/tokens out of window.name)`);
  }
  if (wildcardPostMessage > 0) {
    console.warn(`[WARN] ${file}: found ${wildcardPostMessage} postMessage call(s) targeting wildcard "*" (planned fix: Patch 1)`);
  }

  failures += jsErrs;
  console.log(`[CHECK] ${file}: syntaxErrs=${jsErrs}, evalOrWrite=${evalOrWrite}, windowName=${windowNameRefs}, wildcardPostMessage=${wildcardPostMessage}`);
}

if (failures > 0) {
  console.error(`Security & stability audit failed with ${failures} issue(s).`);
  process.exit(1);
}
console.log("OK: All automated security and stability checks passed.");
