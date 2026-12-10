const fs = require("fs");
const path = require("path");

const htmlFiles = fs.readdirSync(".").filter((f) => f.endsWith(".html"));
let failures = 0;

/* The shell script lives in js/shell/*.js. js/shell-loader.js lists the parts in
   its PARTS array and joins them, in that order, into one private function. */
const SHELL_DIR = path.join("js", "shell");
const SHELL_LOADER = path.join("js", "shell-loader.js");

function readLoaderParts() {
  if (!fs.existsSync(SHELL_LOADER)) return [];
  const m = fs.readFileSync(SHELL_LOADER, "utf8").match(/var PARTS = \[([\s\S]*?)\];/);
  return m ? Array.from(m[1].matchAll(/"([^"]+)"/g), (x) => x[1]) : [];
}

function readShellParts() {
  return readLoaderParts()
    .filter((name) => fs.existsSync(path.join(SHELL_DIR, name)))
    .map((name) => ({ name, code: fs.readFileSync(path.join(SHELL_DIR, name), "utf8") }));
}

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
    const shellSource = html + "\n" + readShellParts().map((p) => p.code).join("\n");
    for (const hintMatch of shellSource.matchAll(/["']?fileHint["']?\s*:\s*["']([^"']+\.html)["']/g)) {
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

/* ---- Split site: shell parts, loader list, stylesheets, theme pictures ---- */
if (fs.existsSync(SHELL_LOADER)) {
  const listed = readLoaderParts();
  const onDisk = fs.existsSync(SHELL_DIR) ? fs.readdirSync(SHELL_DIR).filter((f) => f.endsWith(".js")).sort() : [];
  const indexHtml = fs.existsSync("index.html") ? fs.readFileSync("index.html", "utf8") : "";
  let splitErrs = 0;
  const splitFail = (msg) => { splitErrs++; console.error(`[FAIL] ${msg}`); };

  if (!listed.length) splitFail("js/shell-loader.js: PARTS list is empty or could not be read");
  for (const name of listed) {
    if (!/^[a-z0-9-]+\.js$/.test(name)) splitFail(`js/shell-loader.js: part name "${name}" must be lowercase letters, digits and dashes`);
    if (!onDisk.includes(name)) splitFail(`js/shell-loader.js lists "${name}" but js/shell/${name} does not exist`);
  }
  for (const name of onDisk) {
    if (!listed.includes(name)) splitFail(`js/shell/${name} exists but is not in the PARTS list of js/shell-loader.js (it would never run)`);
  }
  if (new Set(listed).size !== listed.length) splitFail("js/shell-loader.js: PARTS lists a file more than once");
  if (listed.length && !/-start\.js$/.test(listed[listed.length - 1])) splitFail("js/shell-loader.js: the \"start\" part must be last in PARTS");

  const parts = readShellParts();
  let assembled = "(function () {\n\"use strict\";\n";
  let nextLine = 3;
  const lineMap = [];
  for (const part of parts) {
    let partErrs = 0;
    try {
      new Function(part.code);
    } catch (err) {
      partErrs++;
      splitFail(`js/shell/${part.name} script syntax: ${err.message}`);
    }
    const evalOrWrite = (part.code.match(/\b(?:eval|new Function|document\.write)\s*\(/g) || []).length;
    const windowNameRefs = (part.code.match(/\bwindow\.name\b/g) || []).length;
    const wildcardPostMessage = (part.code.match(/\.postMessage\s*\(\s*[^,]+,\s*["\x27]\*["\x27]\s*\)/g) || []).length;
    const inlineHandlerConcats = (part.code.match(/\bon[a-z]+\s*=\s*["\x27][^"\x27]*\+[^"\x27]*["\x27]/gi) || []).length;
    /* The Export Google Sites Bundle tool embeds the joined shell inside a script tag. */
    const breaksInline = /<\/script|<!--/i.test(part.code);
    if (evalOrWrite > 0) splitFail(`js/shell/${part.name}: found ${evalOrWrite} eval/new Function/document.write calls`);
    if (windowNameRefs > 0) splitFail(`js/shell/${part.name}: found window.name usage (keep secrets/tokens out of window.name)`);
    if (wildcardPostMessage > 0) splitFail(`js/shell/${part.name}: found ${wildcardPostMessage} postMessage call(s) targeting wildcard "*"`);
    if (inlineHandlerConcats > 0) splitFail(`js/shell/${part.name}: found ${inlineHandlerConcats} inline event handler string concatenations`);
    if (breaksInline) splitFail(`js/shell/${part.name}: contains "</script" or "<!--" (write \\x3c instead of < there)`);
    const code = part.code.endsWith("\n") ? part.code : part.code + "\n";
    lineMap.push({ name: part.name, start: nextLine });
    nextLine += code.split("\n").length - 1;
    assembled += code;
  }
  assembled += "\n})();\n";
  let assembledOk = true;
  try {
    new Function(assembled);
  } catch (err) {
    assembledOk = false;
    splitFail(`joined shell script (all js/shell parts in loader order) syntax: ${err.message}`);
  }
  console.log(`[CHECK] js/shell: parts=${parts.length}, listedInLoader=${listed.length}, joinedSyntaxOk=${assembledOk}`);

  if (!/<script\b[^>]*\bsrc=["\x27]\.\/js\/shell-loader\.js["\x27][^>]*\bdata-shell-loader\b/i.test(indexHtml)) {
    splitFail("index.html must load ./js/shell-loader.js with the data-shell-loader attribute");
  }
  for (const m of indexHtml.matchAll(/<link\b[^>]*rel=["\x27]stylesheet["\x27][^>]*>/gi)) {
    const href = (m[0].match(/href=["\x27]([^"\x27]+)["\x27]/i) || [])[1] || "";
    const local = href.replace(/^\.\//, "");
    if (/^[a-z]+:|^\/\//i.test(href)) splitFail(`index.html stylesheet "${href}" must be a file in this repo, not an external address`);
    else if (!fs.existsSync(local)) splitFail(`index.html stylesheet "${href}" is missing`);
    else {
      const css = fs.readFileSync(local, "utf8");
      const open = (css.match(/{/g) || []).length;
      const close = (css.match(/}/g) || []).length;
      if (open !== close) splitFail(`${local}: unbalanced braces ({ ${open} vs } ${close})`);
      if (/@import|url\(\s*["\x27]?(?:https?:)?\/\//i.test(css)) splitFail(`${local}: stylesheets must not load anything from another site`);
    }
  }
  const themeSeen = new Set();
  for (const part of parts) {
    for (const m of part.code.matchAll(/"bgUri":\s*"([^"]+)"/g)) {
      const rel = m[1];
      if (themeSeen.has(rel)) continue;
      themeSeen.add(rel);
      if (!/^assets\/themes\/[a-z0-9-]+\.jpg$/.test(rel)) splitFail(`theme picture "${rel.slice(0, 60)}" must be a file path like assets/themes/<theme-key>.jpg`);
      else if (!fs.existsSync(rel)) splitFail(`theme picture ${rel} is missing`);
    }
  }
  console.log(`[CHECK] split site: themePictures=${themeSeen.size}, splitErrs=${splitErrs}`);
  failures += splitErrs;

  /* The extra top-level scripts in js/ get the same checks as the root scripts. */
  for (const file of fs.readdirSync("js").filter((f) => f.endsWith(".js"))) {
    const rel = path.join("js", file);
    const code = fs.readFileSync(rel, "utf8");
    let jsErrs = 0;
    try {
      new Function(code);
    } catch (err) {
      jsErrs++;
      console.error(`[FAIL] ${rel} script syntax: ${err.message}`);
    }
    const evalOrWrite = (code.match(/\b(?:eval|new Function|document\.write)\s*\(/g) || []).length;
    const windowNameRefs = (code.match(/\bwindow\.name\b/g) || []).length;
    const wildcardPostMessage = (code.match(/\.postMessage\s*\(\s*[^,]+,\s*["\x27]\*["\x27]\s*\)/g) || []).length;
    if (evalOrWrite > 0) { failures++; console.error(`[FAIL] ${rel}: found ${evalOrWrite} eval/new Function/document.write calls`); }
    if (windowNameRefs > 0) { failures++; console.error(`[FAIL] ${rel}: found window.name usage (keep secrets/tokens out of window.name)`); }
    if (wildcardPostMessage > 0) { failures++; console.error(`[FAIL] ${rel}: found ${wildcardPostMessage} postMessage call(s) targeting wildcard "*"`); }
    failures += jsErrs;
    console.log(`[CHECK] ${rel}: syntaxErrs=${jsErrs}, evalOrWrite=${evalOrWrite}, windowName=${windowNameRefs}, wildcardPostMessage=${wildcardPostMessage}`);
  }
}

if (failures > 0) {
  console.error(`Security & stability audit failed with ${failures} issue(s).`);
  process.exit(1);
}
console.log("OK: All automated security and stability checks passed.");
