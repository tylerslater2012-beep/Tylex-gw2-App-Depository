/* Tylex' GW2 App Depository - shell hook (AI bridge / module script hook, HOOK_VERSION 2.2.5).
   Loaded last by js/shell-loader.js, after tylex-fresh-cache.js and tylex-ai-bridge.js.
   Moved unchanged from the second inline script of the old single-file index.html (lines 19977-20556). */
(function () {
  "use strict";

  var HOOK_VERSION = "2.2.5";
  var ALLOWED_PROXY_HOSTS = ["script.google.com", "script.googleusercontent.com"];
  var SCRIPT_PREFIXES = ["tylex_module_script_", "tylex_custom_script_"];
  var volatileAdminSecretMem = (function () {
    try {
      return String(
        localStorage.getItem("tylex_ai_admin_secret") ||
        sessionStorage.getItem("tylex_ai_admin_secret_session") ||
        ""
      ).replace(/[\r\n\t\s]+/g, "").trim();
    } catch (e) {
      return "";
    }
  })();
  var bc = null;

  try {
    if ("BroadcastChannel" in window) {
      bc = new BroadcastChannel("tylex_depository_bus");
    }
  } catch (e) {}

  function isValidProxyUrl(raw) {
    try {
      var u = new URL(String(raw || "").trim());
      return u.protocol === "https:" && ALLOWED_PROXY_HOSTS.indexOf(u.hostname.toLowerCase()) !== -1;
    } catch (e) {
      return false;
    }
  }

  function getSavedProxyUrl() {
    try {
      var saved = localStorage.getItem("tylex_ai_proxy_url") || "";
      return isValidProxyUrl(saved) ? saved : "";
    } catch (e) {
      return "";
    }
  }

  function openAiConfigIdb() {
    return new Promise(function (resolve, reject) {
      try {
        if (!window.indexedDB) { reject(new Error("no-idb")); return; }
        var req = window.indexedDB.open("tylex_ai_vault_v1", 1);
        req.onupgradeneeded = function (ev) {
          var db = ev.target.result;
          if (!db.objectStoreNames.contains("cfg")) db.createObjectStore("cfg");
        };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error || new Error("idb-err")); };
      } catch (e) { reject(e); }
    });
  }
  function saveAiConfigIdb(k, v) {
    openAiConfigIdb().then(function (db) {
      try { db.transaction(["cfg"], "readwrite").objectStore("cfg").put(String(v || ""), String(k)); } catch (e) {}
    }).catch(function () {});
  }
  function loadAiConfigIdb(k) {
    return openAiConfigIdb().then(function (db) {
      return new Promise(function (resolve) {
        try {
          var req = db.transaction(["cfg"], "readonly").objectStore("cfg").get(String(k));
          req.onsuccess = function () { resolve(typeof req.result === "string" ? req.result : ""); };
          req.onerror = function () { resolve(""); };
        } catch (e) { resolve(""); }
      });
    }).catch(function () { return ""; });
  }
  function deleteAiConfigIdb(k) {
    openAiConfigIdb().then(function (db) {
      try { db.transaction(["cfg"], "readwrite").objectStore("cfg").delete(String(k)); } catch (e) {}
    }).catch(function () {});
  }

  function saveProxyUrl(url) {
    var clean = String(url || "").trim().split("?")[0];
    if (!isValidProxyUrl(clean)) return false;
    try {
      localStorage.setItem("tylex_ai_proxy_url", clean);
    } catch (e) {}
    saveAiConfigIdb("tylex_ai_proxy_url", clean);
    if (window.TylexAI && typeof window.TylexAI.setProxyUrl === "function") {
      window.TylexAI.setProxyUrl(clean);
    }
    return true;
  }

  function isAdminEnabled() {
    try {
      if (window.TylexAI && typeof window.TylexAI.isAdminActive === "function") {
        if (window.TylexAI.isAdminActive()) return true;
      }
    } catch (e) {}
    var bodyAdmin = document.body && (
      document.body.classList.contains("admin-mode") ||
      document.body.getAttribute("data-admin") === "true"
    );
    var flag = false;
    try {
      flag = localStorage.getItem("tylex_admin_mode") === "true" ||
             localStorage.getItem("tylex_admin_mode_active") === "1" ||
             localStorage.getItem("tylex_admin_unlocked") === "true" ||
             sessionStorage.getItem("tylex_admin_unlocked") === "true";
    } catch (e) {}
    return Boolean(bodyAdmin || flag);
  }

  function buildConfigPayload() {
    var adminActive = isAdminEnabled();
    var adminSecret = adminActive ? volatileAdminSecretMem : "";
    return {
      type: "TYLEX_AI_CONFIG",
      proxyUrl: getSavedProxyUrl(),
      sessionSecret: adminSecret,
      secret: adminSecret,
      adminActive: adminActive,
      source: "tylex-shell-relay",
      version: HOOK_VERSION
    };
  }

  function __tylexResolveTargetOrigin(targetWin, explicitOrigin) {
    try {
      if (typeof explicitOrigin === "string" && /^https?:\/\//i.test(explicitOrigin)) {
        var explicitUrl = new URL(explicitOrigin, window.location.href);
        if (explicitUrl.protocol === "https:" || explicitUrl.protocol === "http:") return explicitUrl.origin;
      }
    } catch (e) {}
    try {
      var targetOrigin = targetWin && targetWin.location && targetWin.location.origin;
      if (targetOrigin && targetOrigin !== "null") return targetOrigin;
    } catch (e2) {}
    return "";
  }
  function __tylexPostSafe(targetWin, payload, explicitOrigin) {
    if (!targetWin || typeof targetWin.postMessage !== "function") return false;
    var targetOrigin = __tylexResolveTargetOrigin(targetWin, explicitOrigin);
    if (!targetOrigin) return false;
    try {
      targetWin.postMessage(payload, targetOrigin);
      return true;
    } catch (e) {
      return false;
    }
  }
  window.__tylexPostSafe = __tylexPostSafe;

  function pushConfigToFrames() {
    var payload = buildConfigPayload();
    var frames = document.querySelectorAll("iframe");
    for (var i = 0; frames.length > i; i += 1) {
      try {
        var frameWindow = frames[i] && frames[i].contentWindow;
        if (!frameWindow) continue;
        // Only the shell's own module iframe receives unsolicited config.
        if (!isShellModuleFrame(frameWindow)) continue;
        var frameOrigin = frameWindow.location.origin;
        if (!frameOrigin || frameOrigin === "null") continue;
        frameWindow.postMessage(payload, frameOrigin);
      } catch (e) {}
    }
    if (bc) {
      try {
        bc.postMessage({ type: "TYLEX_AI_CONFIG", proxyUrl: payload.proxyUrl, sessionSecret: payload.sessionSecret || "" });
      } catch (e) {}
    }
  }

  function isChildModuleFrame(winSource) {
    if (!winSource) return false;
    var frames = document.querySelectorAll("iframe");
    for (var i = 0; frames.length > i; i += 1) {
      if (frames[i].contentWindow === winSource) return true;
    }
    return false;
  }

  // Stricter than isChildModuleFrame: true only for the shell's own module
  // iframe (created by js/shell/32-main-stage-render.js with class
  // "app-iframe" and a data-app-id). Third-party embeds such as the Ko-fi
  // frame never match, so they can never receive a wildcard reply.
  function isShellModuleFrame(winSource) {
    if (!winSource) return false;
    var frames = document.querySelectorAll("iframe");
    for (var i = 0; frames.length > i; i += 1) {
      var el = frames[i];
      if (!el || el.contentWindow !== winSource) continue;
      try {
        if (typeof el.getAttribute !== "function") return false;
        if (!el.getAttribute("data-app-id")) return false;
        return /(^|\s)app-iframe(\s|$)/.test(String(el.className || ""));
      } catch (e) {
        return false;
      }
    }
    return false;
  }

  // Inbound gate. Same-origin windows stay trusted as before; opaque ("null")
  // origins are accepted only from the shell's own module iframe, so a
  // third-party embed or an injected frame cannot post config-changing
  // messages such as TYLEX_SAVE_AI_CONFIG.
  function isTrustedFrameMessage(evt) {
    if (!evt) return false;
    if (evt.origin === window.location.origin) return true;
    if (evt.origin === "null" && isShellModuleFrame(evt.source)) return true;
    return false;
  }

  function replyToChild(source, payload, evt) {
    try {
      if (!source || !evt || !isChildModuleFrame(source)) return;
      if (evt.origin === "null") {
        // Opaque sandboxed origins have no exact target origin for this trusted child reply.
        // Narrowed to the shell's own module iframe only; no other frame may receive it.
        if (!isShellModuleFrame(source)) return;
        /* opaqueChildReply */
        source.postMessage(payload, "*");
        return;
      }
      if (evt.origin !== window.location.origin) return;
      source.postMessage(payload, evt.origin);
    } catch (e) {}
  }

  // Restore AI proxy URL & admin secret from IndexedDB backup if localStorage was cleared
  (function hydrateAiConfigFromIdb() {
    var curUrl = getSavedProxyUrl();
    if (curUrl) {
      saveAiConfigIdb("tylex_ai_proxy_url", curUrl);
    } else {
      loadAiConfigIdb("tylex_ai_proxy_url").then(function (idbUrl) {
        if (idbUrl && isValidProxyUrl(idbUrl) && !getSavedProxyUrl()) {
          saveProxyUrl(idbUrl);
          pushConfigToFrames();
        }
      });
    }
    var curSec = "";
    try { curSec = String(localStorage.getItem("tylex_ai_admin_secret") || "").trim(); } catch (e) {}
    if (curSec) {
      saveAiConfigIdb("tylex_ai_admin_secret", curSec);
    } else {
      loadAiConfigIdb("tylex_ai_admin_secret").then(function (idbSec) {
        var cleanSec = String(idbSec || "").replace(/[\r\n\t\s]+/g, "").trim();
        if (!cleanSec) return;
        try {
          if (!localStorage.getItem("tylex_ai_admin_secret")) {
            volatileAdminSecretMem = cleanSec;
            localStorage.setItem("tylex_ai_admin_secret", cleanSec);
            sessionStorage.setItem("tylex_ai_admin_secret_session", cleanSec);
            if (window.TylexAI && typeof window.TylexAI.setAdminSecret === "function") {
              window.TylexAI.setAdminSecret(cleanSec);
            }
            pushConfigToFrames();
          }
        } catch (e) {}
      });
    }
  })();

  // 1. Parent-to-Child Iframe Relay (Persists Proxy URL on Reload & Secret Across Tab Switches)
  window.addEventListener("message", function (evt) {
    if (!isTrustedFrameMessage(evt)) return;
    var msg = evt.data;
    if (!msg || typeof msg !== "object") return;

    if (msg.type === "TYLEX_SAVE_AI_CONFIG") {
      if (msg.proxyUrl) saveProxyUrl(msg.proxyUrl);
      var incomingSecret = msg.sessionSecret || msg.secret || "";
      if (typeof incomingSecret === "string" && incomingSecret.trim()) {
        volatileAdminSecretMem = incomingSecret.replace(/[\r\n\t\s]+/g, "").trim();
        try {
          localStorage.setItem("tylex_ai_admin_secret", volatileAdminSecretMem);
          sessionStorage.setItem("tylex_ai_admin_secret_session", volatileAdminSecretMem);
        } catch (e) {}
        saveAiConfigIdb("tylex_ai_admin_secret", volatileAdminSecretMem);
        if (window.TylexAI && typeof window.TylexAI.setAdminSecret === "function") {
          window.TylexAI.setAdminSecret(volatileAdminSecretMem);
        }
      }
      replyToChild(evt.source, buildConfigPayload(), evt);
      pushConfigToFrames();
      return;
    }

    if (msg.type === "TYLEX_REQUEST_AI_CONFIG") {
      replyToChild(evt.source, buildConfigPayload(), evt);
      return;
    }

    if (msg.type === "TYLEX_SECRETS_WIPED") {
      volatileAdminSecretMem = "";
      try {
        localStorage.removeItem("tylex_ai_proxy_url");
        localStorage.removeItem("tylex_ai_admin_secret");
        sessionStorage.removeItem("tylex_ai_admin_secret_session");
      } catch (e) {}
      deleteAiConfigIdb("tylex_ai_proxy_url");
      deleteAiConfigIdb("tylex_ai_admin_secret");
      pushConfigToFrames();
    }
  });

  // 2. Hide Admin-Only Elements & Uploaded "AI Admin / AI Brain" Module Tabs/Cards
  function syncAdminVisibility() {
    var adminOn = isAdminEnabled();
    var explicitNodes = document.querySelectorAll("[data-admin-only='true'], .admin-ai-only");
    for (var i = 0; explicitNodes.length > i; i += 1) {
      explicitNodes[i].style.display = adminOn ? "" : "none";
    }

    var candidates = document.querySelectorAll(
      "[data-module-key], [data-slot-id], .module-card, .slot-card, nav button, nav a, .tab-btn"
    );
    for (var j = 0; candidates.length > j; j += 1) {
      var el = candidates[j];
      var label = (
        (el.getAttribute("data-module-key") || "") + " " +
        (el.getAttribute("data-module-title") || "") + " " +
        (el.textContent || "")
      ).toLowerCase();
      if (label.indexOf("ai admin") !== -1 || label.indexOf("ai brain") !== -1) {
        el.setAttribute("data-admin-only", "true");
        el.style.display = adminOn ? "" : "none";
      }
    }
  }

  // 3. Right-Click Context Menu: Open Page / Module on Another Screen
  var menuEl = null;
  var activeTargetUrl = "";
  var activeTargetLabel = "";

  function hideContextMenu() {
    if (menuEl) menuEl.style.display = "none";
  }

  function openOnScreen(url, label, newTab) {
    if (!url) return;
    if (window.TylexAI && typeof window.TylexAI.openInNewScreen === "function") {
      var win = window.TylexAI.openInNewScreen(
        url,
        "tylex_screen_" + String(label || "view").replace(/[^a-zA-Z0-9_-]/g, "_"),
        { newTab: Boolean(newTab), width: 1280, height: 860 }
      );
      if (win) return;
    }
    try {
      var parsed = new URL(url, window.location.href);
      if (parsed.origin === window.location.origin || parsed.protocol === "https:") {
        window.open(
          parsed.href,
          "_blank",
          newTab ? "noopener,noreferrer" : "noopener,noreferrer,popup=yes,width=1280,height=860"
        );
      }
    } catch (e) {}
  }

  function ensureContextMenu() {
    if (menuEl) return menuEl;
    menuEl = document.createElement("div");
    menuEl.id = "tylexScreenContextMenu";
    menuEl.setAttribute("role", "menu");
    menuEl.style.cssText = [
      "position:fixed;z-index:2147483647;display:none;min-width:225px;",
      "background:#0f172a;color:#f8fafc;border:1px solid rgba(250,204,21,0.55);",
      "border-radius:8px;padding:6px;box-shadow:0 12px 30px rgba(0,0,0,0.65);",
      "font:600 13px/1.35 system-ui,sans-serif;"
    ].join("");

    function makeItem(text, fn) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = text;
      btn.style.cssText = [
        "display:block;width:100%;text-align:left;background:transparent;",
        "color:#f8fafc;border:none;border-radius:6px;padding:8px 10px;cursor:pointer;"
      ].join("");
      btn.addEventListener("mouseenter", function () { btn.style.background = "rgba(56,189,248,0.18)"; });
      btn.addEventListener("mouseleave", function () { btn.style.background = "transparent"; });
      btn.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        hideContextMenu();
        fn();
      });
      return btn;
    }

    menuEl.appendChild(makeItem("Open on Another Screen (Window)", function () {
      openOnScreen(activeTargetUrl, activeTargetLabel, false);
    }));
    menuEl.appendChild(makeItem("Open in New Tab", function () {
      openOnScreen(activeTargetUrl, activeTargetLabel, true);
    }));

    document.body.appendChild(menuEl);
    document.addEventListener("click", function (ev) {
      if (menuEl && !menuEl.contains(ev.target)) hideContextMenu();
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") hideContextMenu();
    });
    window.addEventListener("scroll", hideContextMenu, true);
    return menuEl;
  }

  function resolveCandidateUrl(el) {
    if (!el || !el.closest) return "";
    var node = el.closest("[data-screen-url], [data-href], [data-module-url], a[href]");
    if (!node) return "";
    var raw = node.getAttribute("data-screen-url") ||
              node.getAttribute("data-module-url") ||
              node.getAttribute("data-href") ||
              node.getAttribute("href") || "";
    if (!raw || raw.indexOf("#") === 0 || raw.toLowerCase().indexOf("javascript:") === 0) return "";
    return raw;
  }

  document.addEventListener("contextmenu", function (ev) {
    var candidate = resolveCandidateUrl(ev.target);
    if (!candidate) return;
    var labelNode = ev.target.closest("a, button, [data-module-key], [data-screen-url]");
    activeTargetUrl = candidate;
    activeTargetLabel = (labelNode && (labelNode.getAttribute("data-module-key") || labelNode.textContent || "")).trim().slice(0, 40);

    var menu = ensureContextMenu();
    menu.style.display = "block";
    var vw = window.innerWidth || 1280;
    var vh = window.innerHeight || 800;
    var x = Math.min(ev.clientX, Math.max(8, vw - (menu.offsetWidth || 230) - 8));
    var y = Math.min(ev.clientY, Math.max(8, vh - (menu.offsetHeight || 84) - 8));
    menu.style.left = x + "px";
    menu.style.top = y + "px";
    ev.preventDefault();
  });

  // 4. Two-Step Confirmed Module Script Deletion (Admin Mode Only)
  function findModuleScriptKeys(moduleKey) {
    var cleanKey = String(moduleKey || "").trim();
    var matched = [];
    if (!cleanKey) return matched;
    try {
      for (var i = 0; localStorage.length > i; i += 1) {
        var k = localStorage.key(i);
        if (!k) continue;
        if (k === cleanKey || k.indexOf(cleanKey) !== -1) {
          for (var p = 0; SCRIPT_PREFIXES.length > p; p += 1) {
            if (k.indexOf(SCRIPT_PREFIXES[p]) === 0) {
              matched.push(k);
              break;
            }
          }
        }
      }
    } catch (e) {}
    return matched;
  }

  function downloadScriptBackup(moduleKey, keys) {
    var bundle = { exportedAt: new Date().toISOString(), moduleKey: moduleKey, entries: {} };
    for (var i = 0; keys.length > i; i += 1) {
      try { bundle.entries[keys[i]] = localStorage.getItem(keys[i]); } catch (e) {}
    }
    try {
      var blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "tylex-script-backup-" + String(moduleKey).replace(/[^a-zA-Z0-9_-]/g, "_") + ".json";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    } catch (e) {}
  }

  function confirmDeleteModuleScript(moduleKey, onDeleted) {
    if (!isAdminEnabled()) {
      alert("Admin Mode must be active to delete module scripts.");
      return false;
    }
    var cleanKey = String(moduleKey || "").trim();
    if (!cleanKey) return false;

    var matchedKeys = findModuleScriptKeys(cleanKey);
    var step1 = confirm(
      "STEP 1 OF 2 - DELETE MODULE SCRIPT?\n\n" +
      "Module: " + cleanKey + "\n" +
      "Matched local storage script keys: " + matchedKeys.length + "\n\n" +
      "Click OK to continue to backup and final confirmation."
    );
    if (!step1) return false;

    if (matchedKeys.length > 0 && confirm("Download a JSON backup of '" + cleanKey + "' first?")) {
      downloadScriptBackup(cleanKey, matchedKeys);
    }

    var typed = prompt("STEP 2 OF 2 - Type DELETE (or '" + cleanKey + "') to permanently erase:");
    if (typed !== "DELETE" && typed !== cleanKey) return false;

    for (var j = 0; matchedKeys.length > j; j += 1) {
      try { localStorage.removeItem(matchedKeys[j]); } catch (e) {}
    }

    if (window.TylexAI && typeof window.TylexAI.reportIssue === "function") {
      window.TylexAI.reportIssue({
        category: "Sync Changes",
        severity: "WARN",
        module: "Shell Script Manager",
        title: "Deleted script for module: " + cleanKey,
        details: "Removed keys: " + (matchedKeys.join(", ") || "none")
      });
    }

    if (typeof onDeleted === "function") onDeleted(cleanKey, matchedKeys);
    return true;
  }

  // 5. Expanded Credits & Legal Attribution Block
  function ensureExpandedCredits() {
    if (document.getElementById("tylexExpandedCreditsBlock")) return;
    var box = document.createElement("section");
    box.id = "tylexExpandedCreditsBlock";
    box.style.cssText = [
      "margin:18px auto;max-width:1280px;padding:12px 16px;border-radius:10px;",
      "background:rgba(15,23,42,0.72);border:1px solid rgba(255,255,255,0.14);",
      "color:#cbd5e1;font-size:12.5px;line-height:1.5;"
    ].join("");

    var heading = document.createElement("strong");
    heading.style.color = "#fef08a";
    heading.textContent = "Data Sources, Community Credits & Legal Notices";
    box.appendChild(heading);

    var p1 = document.createElement("p");
    p1.style.margin = "6px 0 0 0";
    p1.textContent =
      "Guild Wars 2, ArenaNet, and NCSOFT are trademarks or registered trademarks of NCSOFT Corporation. " +
      "Live item, recipe, build, achievement, and Trading Post data are queried from the official Guild Wars 2 API v2 " +
      "and Guild Wars 2 Wiki (CC BY-NC-SA 3.0).";
    box.appendChild(p1);

    var p2 = document.createElement("p");
    p2.style.margin = "6px 0 0 0";
    p2.textContent =
      "Community & Economy References: GW2Mists, GuildJen, MetaBattle, Snow Crows, Hardstuck, Discretize, " +
      "fast.farming-community, GW2Efficiency, GW2BLTC, and DataWars2. YouTube build/guide videos are treated as " +
      "unverified community media until cross-checked against live ArenaNet API data and official patch notes. " +
      "AI-assisted auditing, build suggestions, and help responses are generated via Gemini through a private Google Apps Script proxy.";
    box.appendChild(p2);

    var footer = document.querySelector("footer");
    if (footer && footer.parentNode) {
      footer.parentNode.insertBefore(box, footer.nextSibling);
    } else {
      document.body.appendChild(box);
    }
  }

  function bootShellHook() {
    var savedUrl = getSavedProxyUrl();
    if (window.TylexAI && typeof window.TylexAI.init === "function") {
      window.TylexAI.init({
        moduleName: "Tylex GW2 Depository Shell",
        version: HOOK_VERSION,
        proxyUrl: savedUrl || undefined,
      secret: volatileAdminSecretMem || undefined,
        mountHelpButton: true,
        autoCaptureErrors: true
      });
    }
    syncAdminVisibility();
    ensureExpandedCredits();
    pushConfigToFrames();
    window.addEventListener("storage", function () {
      syncAdminVisibility();
      pushConfigToFrames();
    });
    document.addEventListener("click", function () {
      setTimeout(function () {
        syncAdminVisibility();
        pushConfigToFrames();
      }, 40);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootShellHook);
  } else {
    bootShellHook();
  }

  window.TylexShellAI = Object.freeze({
    version: HOOK_VERSION,
    isAdminEnabled: isAdminEnabled,
    getSavedProxyUrl: getSavedProxyUrl,
    saveProxyUrl: saveProxyUrl,
    pushConfigToFrames: pushConfigToFrames,
    openOnScreen: openOnScreen,
    confirmDeleteModuleScript: confirmDeleteModuleScript,
    syncAdminVisibility: syncAdminVisibility
  });
})();
