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

function splitTopLevel(expression, separators) {
  const parts = [];
  let start = 0;
  let quote = "";
  let escaped = false;
  let parens = 0;
  let brackets = 0;
  let braces = 0;
  for (let i = 0; i < expression.length; i += 1) {
    const ch = expression[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === quote) quote = "";
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") { quote = ch; continue; }
    if (ch === "(") parens += 1;
    else if (ch === ")") parens -= 1;
    else if (ch === "[") brackets += 1;
    else if (ch === "]") brackets -= 1;
    else if (ch === "{") braces += 1;
    else if (ch === "}") braces -= 1;
    if (parens || brackets || braces) continue;
    const separator = separators.find((value) => expression.startsWith(value, i));
    if (separator) {
      parts.push(expression.slice(start, i).trim());
      i += separator.length - 1;
      start = i + 1;
    }
  }
  if (start > 0) parts.push(expression.slice(start).trim());
  return parts.length ? parts : [expression.trim()];
}

function decodeTargetString(expression) {
  const match = expression.match(/^(['"`])([\s\S]*)\1$/);
  if (!match || (match[1] === "`" && match[2].includes("${"))) return null;
  return match[2].replace(/\\(?:x([0-9a-f]{2})|u\{([0-9a-f]+)\}|u([0-9a-f]{4})|(.))/gi, (_all, hex, point, unicode, escaped) => {
    if (hex) return String.fromCodePoint(parseInt(hex, 16));
    if (point) return String.fromCodePoint(parseInt(point, 16));
    if (unicode) return String.fromCodePoint(parseInt(unicode, 16));
    return escaped || "";
  });
}

function expressionCanBeWildcard(expression, source, seen = new Set(), depth = 0) {
  if (depth > 5) return false;
  let target = expression.trim();
  while (target.startsWith("(") && target.endsWith(")")) target = target.slice(1, -1).trim();
  if (decodeTargetString(target) === "*") return true;

  const charCodeCall = target.match(/^String\s*\.\s*from(?:CodePoint|CharCode)\s*\(([\s\S]*)\)$/);
  if (charCodeCall) {
    const codes = splitTopLevel(charCodeCall[1], [","]);
    return codes.length === 1 && Number(codes[0]) === 42;
  }

  const pieces = splitTopLevel(target, ["?", ":", "||", "&&"]);
  if (pieces.length > 1 && pieces.some((piece) => expressionCanBeWildcard(piece, source, seen, depth + 1))) return true;

  const identifier = target.match(/^([A-Za-z_$][\w$]*)$/);
  if (!identifier || seen.has(identifier[1])) return false;
  const name = identifier[1].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const assignments = new RegExp(`(?:\\b(?:var|let|const)\\s+)?\\b${name}\\s*=\\s*([^;,}\\n]+)`, "g");
  let assignment;
  const nextSeen = new Set(seen);
  nextSeen.add(identifier[1]);
  while ((assignment = assignments.exec(source))) {
    if (expressionCanBeWildcard(assignment[1], source, nextSeen, depth + 1)) return true;
  }
  return false;
}

function readPostMessageArguments(source, openIndex) {
  const args = [];
  let start = openIndex + 1;
  let parens = 1;
  let brackets = 0;
  let braces = 0;
  let quote = "";
  let escaped = false;
  let lineComment = false;
  let blockComment = false;
  for (let i = start; i < source.length; i += 1) {
    const ch = source[i];
    const next = source[i + 1];
    if (lineComment) {
      if (ch === "\n") lineComment = false;
      continue;
    }
    if (blockComment) {
      if (ch === "*" && next === "/") { blockComment = false; i += 1; }
      continue;
    }
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === quote) quote = "";
      continue;
    }
    if (ch === "/" && next === "/") { lineComment = true; i += 1; continue; }
    if (ch === "/" && next === "*") { blockComment = true; i += 1; continue; }
    if (ch === '"' || ch === "'" || ch === "`") { quote = ch; continue; }
    if (ch === "(") parens += 1;
    else if (ch === ")") {
      parens -= 1;
      if (!parens) {
        args.push(source.slice(start, i).trim());
        return args;
      }
    } else if (ch === "[") brackets += 1;
    else if (ch === "]") brackets -= 1;
    else if (ch === "{") braces += 1;
    else if (ch === "}") braces -= 1;
    else if (ch === "," && parens === 1 && brackets === 0 && braces === 0) {
      args.push(source.slice(start, i).trim());
      start = i + 1;
    }
  }
  return [];
}

function countWildcardPostMessages(source) {
  let count = 0;
  const calls = /\.postMessage\s*\(/g;
  let match;
  while ((match = calls.exec(source))) {
    const args = readPostMessageArguments(source, source.indexOf("(", match.index));
    if (args.length > 1 && expressionCanBeWildcard(args[1], source)) count += 1;
  }
  return count;
}

function countOpaqueChildReplies(source) {
  const replyStart = source.indexOf("function replyToChild(");
  if (replyStart === -1) return 0;
  const nextFunction = source.indexOf("\n  function ", replyStart + 1);
  const replyBody = source.slice(replyStart, nextFunction === -1 ? source.length : nextFunction);
  if (!/isChildModuleFrame\(source\)/.test(replyBody) || !/evt\.origin\s*===\s*["']null["']/.test(replyBody)) return 0;
  return (replyBody.match(/\/\*\s*opaqueChildReply\s*\*\/\s*source\.postMessage\s*\(\s*payload\s*,\s*["']\*["']\s*\)/g) || []).length;
}

function wildcardPostMessages(source) {
  const opaqueChildReply = countOpaqueChildReplies(source);
  return {
    wildcardPostMessage: Math.max(0, countWildcardPostMessages(source) - opaqueChildReply),
    opaqueChildReply
  };
}

const wildcardDetectionCases = [
  ["fromCharCode", 'target.postMessage(payload, String.fromCharCode(42));'],
  ["hex escape", 'target.postMessage(payload, "\\x2a");'],
  ["unicode escape", 'target.postMessage(payload, "\\u002a");'],
  ["assigned target", 'const targetOrigin = "*"; target.postMessage(payload, targetOrigin);'],
  ["conditional target", 'target.postMessage(payload, isOpaque ? "*" : origin);']
];
for (const [name, sample] of wildcardDetectionCases) {
  if (countWildcardPostMessages(sample) !== 1) {
    failures++;
    console.error(`[FAIL] wildcard audit self-check: failed to detect ${name}`);
  }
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
  const { wildcardPostMessage, opaqueChildReply } = wildcardPostMessages(html);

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
    `[CHECK] ${file}: scriptErrs=${scriptErrs}, inlineHandlerConcats=${inlineHandlerConcats}, evalOrWrite=${evalOrWrite}, wildcardPostMessage=${wildcardPostMessage}, opaqueChildReply=${opaqueChildReply}`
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
  const { wildcardPostMessage, opaqueChildReply } = wildcardPostMessages(code);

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

  failures += jsErrs;
  console.log(`[CHECK] ${file}: syntaxErrs=${jsErrs}, evalOrWrite=${evalOrWrite}, windowName=${windowNameRefs}, wildcardPostMessage=${wildcardPostMessage}, opaqueChildReply=${opaqueChildReply}`);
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
    const { wildcardPostMessage } = wildcardPostMessages(part.code);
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
    const { wildcardPostMessage, opaqueChildReply } = wildcardPostMessages(code);
    if (evalOrWrite > 0) { failures++; console.error(`[FAIL] ${rel}: found ${evalOrWrite} eval/new Function/document.write calls`); }
    if (windowNameRefs > 0) { failures++; console.error(`[FAIL] ${rel}: found window.name usage (keep secrets/tokens out of window.name)`); }
    if (wildcardPostMessage > 0) { failures++; console.error(`[FAIL] ${rel}: found ${wildcardPostMessage} postMessage call(s) targeting wildcard "*"`); }
    failures += jsErrs;
    console.log(`[CHECK] ${rel}: syntaxErrs=${jsErrs}, evalOrWrite=${evalOrWrite}, windowName=${windowNameRefs}, wildcardPostMessage=${wildcardPostMessage}, opaqueChildReply=${opaqueChildReply}`);
  }
}

if (failures > 0) {
  console.error(`Security & stability audit failed with ${failures} issue(s).`);
  process.exit(1);
}
console.log("OK: All automated security and stability checks passed.");
