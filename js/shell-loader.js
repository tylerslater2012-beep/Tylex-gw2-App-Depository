/* ============================================================================
   Tylex' GW2 App Depository - shell loader
   ----------------------------------------------------------------------------
   The Depository shell (Module 1) used to be one very large <script> inside
   index.html. It now lives in the small files listed in PARTS below
   (folder js/shell/). This loader:

     1. downloads every part,
     2. joins them, in the order listed, inside ONE private function
        (so the parts share names with each other, but nothing leaks to
        window - the API key, owner checks and state stay private),
     3. runs the joined script once, then
     4. loads the three follow-up scripts in AFTER_SCRIPTS, in order.

   There is no build step. Editing a part file and publishing it is enough.

   To add a part:    create the file in js/shell/ and add its name to PARTS
                     at the position where its code should run.
   To rename a part: rename the file and change its name in PARTS.
   The order of PARTS matters. Keep "start" last.
   ============================================================================ */
(function () {
  "use strict";

  var PART_DIR = "./js/shell/";
  var PARTS = [
    "01-config-storage.js",
    "02-vault-indexeddb.js",
    "03-hash-utils.js",
    "04-app-registry.js",
    "05-state.js",
    "06-access-live-status.js",
    "07-module-payloads-messaging.js",
    "08-deep-links-search-data.js",
    "09-item-search-page.js",
    "10-self-audit.js",
    "11-account-inventory.js",
    "12-navigation-chrome.js",
    "13-valuation-efficiency-model.js",
    "14-home-page.js",
    "15-event-timers.js",
    "16-pact-supply-parse.js",
    "17-pact-supply-spotted-sync.js",
    "18-pact-supply-item-resolve.js",
    "19-map-bonus-rewards.js",
    "19b-home-map-bonus-card.js",
    "19c-home-api-snapshot-card.js",
    "19c-rift-farm.js",
    "20-pact-supply-pages.js",
    "21-todo-data-sync.js",
    "22-todo-search-modals.js",
    "23-daily-tasks-data.js",
    "24-daily-tasks-sync-modals.js",
    "25-todo-daily-pages.js",
    "26-festivals-data.js",
    "27-black-lion-sales-sync.js",
    "28-black-lion-sales-page.js",
    "29-festivals-page.js",
    "30-api-explorer-page.js",
    "31-patch-notes.js",
    "32-main-stage-render.js",
    "33-bundle-export-import.js",
    "34-split-site-support.js",
    "35-account-sync.js",
    "36-admin-modals.js",
    "37-input-wiring.js",
    "38-click-actions.js",
    "39-form-events-bridge.js",
    "40-theme-table.js",
    "41-theme-engine.js",
    "42-boot.js",
    "43-contact-support.js",
    "43b-window-sync.js",
    "44-start.js"
  ];

  /* Loaded one after another once the shell has run.
     mode "inline" = the Export Google Sites Bundle tool embeds this file. */
  var AFTER_SCRIPTS = [
    { src: "./tylex-fresh-cache.js", mode: "external" },
    { src: "./tylex-ai-bridge.js", mode: "external" },
    { src: "./js/shell-hook.js", mode: "inline" }
  ];

  var FETCH_TIMEOUT_MS = 10000;
  var MAX_TRIES = 3;
  var ASSEMBLED_NAME = "tylex-shell-assembled.js";
  var HEAD = "(function () {\n\"use strict\";\n";
  var HEAD_LINES = 2;
  var TAIL = "\n})();\n//# sourceURL=" + ASSEMBLED_NAME + "\n";

  var loaderEl = document.currentScript || document.querySelector("script[data-shell-loader]");
  var lineMap = [];

  function countLines(text) {
    var n = 0;
    var i = text.indexOf("\n");
    while (i !== -1) { n += 1; i = text.indexOf("\n", i + 1); }
    return n;
  }

  /* Turns a line number of the joined script into "part file + line". */
  function locate(lineNo) {
    for (var i = lineMap.length - 1; i >= 0; i -= 1) {
      if (lineNo >= lineMap[i].start) {
        return { file: lineMap[i].file, line: lineNo - lineMap[i].start + 1 };
      }
    }
    return null;
  }

  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  /* Same freshness as index.html itself: a normal visit may use the browser's
     stored copy of a part; pressing Reload asks the server again for each part. */
  function pickCacheMode() {
    try {
      var nav = performance.getEntriesByType("navigation")[0];
      if (nav && nav.type === "reload") return "no-cache";
    } catch (e) {}
    return "default";
  }

  function fetchPart(name, attempt, cacheMode) {
    var ctrl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, FETCH_TIMEOUT_MS) : null;
    var opts = { cache: cacheMode, credentials: "same-origin" };
    if (ctrl) opts.signal = ctrl.signal;
    return fetch(PART_DIR + name, opts)
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.text();
      })
      .then(function (text) {
        if (timer) clearTimeout(timer);
        /* A JavaScript part never starts with "<"; an HTML error page does. */
        if (!text || !text.trim() || text.trim().charAt(0) === "<") throw new Error("unexpected content");
        return text;
      })
      .catch(function (err) {
        if (timer) clearTimeout(timer);
        if (attempt < MAX_TRIES) {
          return wait(400 * attempt).then(function () { return fetchPart(name, attempt + 1, cacheMode); });
        }
        var reason = (err && err.name === "AbortError") ? "timed out" : String((err && err.message) || err || "failed");
        throw new Error(PART_DIR.replace(/^\.\//, "") + name + " (" + reason + ")");
      });
  }

  function showLoadError(detail) {
    try {
      if (document.getElementById("shellLoadError")) return;
      var box = document.createElement("div");
      box.id = "shellLoadError";
      box.setAttribute("role", "alert");
      box.style.cssText = "position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:99999;" +
        "width:min(560px,92vw);box-sizing:border-box;padding:14px 16px;border-radius:10px;border:1px solid #d4af37;" +
        "background:#141b2b;color:#f1f5f9;font:14px/1.45 system-ui,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.55)";
      var title = document.createElement("div");
      title.style.cssText = "font-weight:700;margin-bottom:6px";
      title.textContent = "The Depository could not finish loading.";
      var msg = document.createElement("div");
      msg.style.cssText = "margin-bottom:10px;word-break:break-word";
      msg.textContent = detail;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = "Reload";
      btn.style.cssText = "padding:6px 14px;border-radius:8px;border:1px solid #d4af37;background:#1e293b;color:#f1f5f9;cursor:pointer;font:inherit";
      btn.addEventListener("click", function () { window.location.reload(); });
      box.appendChild(title);
      box.appendChild(msg);
      box.appendChild(btn);
      document.body.appendChild(box);
    } catch (e) {}
  }

  function insertBeforeLoader(el) {
    if (loaderEl && loaderEl.parentNode) loaderEl.parentNode.insertBefore(el, loaderEl);
    else document.body.appendChild(el);
  }

  /* When something in the joined script throws, say which part file it is in. */
  window.addEventListener("error", function (ev) {
    try {
      if (!ev || !ev.lineno || String(ev.filename || "").indexOf(ASSEMBLED_NAME) === -1) return;
      var at = locate(ev.lineno);
      if (at) console.error("[Tylex shell] " + (ev.message || "Error") + " -> js/shell/" + at.file + " line " + at.line);
    } catch (e) {}
  });

  function runShell(texts) {
    lineMap.length = 0;
    var body = "";
    var nextLine = HEAD_LINES + 1;
    for (var i = 0; i < PARTS.length; i += 1) {
      var text = texts[i];
      if (text.charAt(text.length - 1) !== "\n") text += "\n";
      lineMap.push({ file: PARTS[i], start: nextLine });
      nextLine += countLines(text);
      body += text;
    }

    var syntaxProblem = "";
    function onSyntax(ev) {
      if (!ev || !/SyntaxError/.test(String(ev.message || ""))) return;
      var at = ev.lineno ? locate(ev.lineno) : null;
      var what = String(ev.message || "Syntax error").replace(/^Uncaught\s+/, "").replace(/Failed to execute '[^']*' on '[^']*':\s*/, "");
      syntaxProblem = what + (at ? " in js/shell/" + at.file + " (line " + at.line + ")" : "");
    }
    window.addEventListener("error", onSyntax);
    var main = document.createElement("script");
    main.setAttribute("data-shell-main", "");
    main.textContent = HEAD + body + TAIL;
    insertBeforeLoader(main);
    window.removeEventListener("error", onSyntax);
    if (syntaxProblem) {
      var problem = new Error(syntaxProblem);
      problem.isScriptError = true;
      throw problem;
    }
  }

  function loadAfterScripts(index) {
    if (index >= AFTER_SCRIPTS.length) return;
    var entry = AFTER_SCRIPTS[index];
    var el = document.createElement("script");
    el.async = false;
    el.src = entry.src;
    el.setAttribute("data-shell-after", entry.mode);
    el.addEventListener("load", function () { loadAfterScripts(index + 1); });
    el.addEventListener("error", function () {
      console.error("[Tylex shell] Could not load " + entry.src);
      loadAfterScripts(index + 1);
    });
    insertBeforeLoader(el);
  }

  if (typeof fetch !== "function" || typeof Promise !== "function") {
    showLoadError("This browser is too old to load the site files.");
    return;
  }
  if (window.location.protocol !== "https:" && window.location.protocol !== "http:") {
    showLoadError("Open the site through a web address (https://...). The site files cannot be loaded when index.html is opened straight from a folder.");
    return;
  }

  function loadShell(cacheMode) {
    return Promise.all(PARTS.map(function (name) { return fetchPart(name, 1, cacheMode); }))
      .then(function (texts) { runShell(texts); })
      .catch(function (err) {
        /* A joined script that will not even start can mean the browser kept an old copy
           of one part next to new copies of the others: fetch everything fresh, once. */
        if (err && err.isScriptError && cacheMode !== "reload") {
          var stale = document.querySelector("script[data-shell-main]");
          if (stale && stale.parentNode) stale.parentNode.removeChild(stale);
          return loadShell("reload");
        }
        throw err;
      });
  }

  loadShell(pickCacheMode())
    .then(function () { loadAfterScripts(0); })
    .catch(function (err) {
      console.error("[Tylex shell] Load failed: " + String((err && err.message) || err));
      if (err && err.isScriptError) {
        showLoadError("A site file has a mistake in it and could not run: " + String(err.message) + ".");
      } else {
        showLoadError("A site file did not load: " + String((err && err.message) || err) +
          ". Check your connection and press Reload.");
      }
    });
})();
