/* ============================================================================
   Tylex' GW2 App Depository - shell part 01 of 44: config-storage
   Constants, safe localStorage wrapper, readers for the embedded bundle containers.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 1445-1541.
   ============================================================================ */
    var SHELL_VERSION = "v2.0.1";
    var OWNER_ACCOUNT = "tylex.3457";
    var API_BASE = "https://api.guildwars2.com/v2";
    var WIKI_API = "https://wiki.guildwars2.com/api.php";
    var EFF_API = "https://api.guildwars2.com/v2/currencies";
    var DATAWARS2_ITEMS_URL = "https://api.datawars2.ie/gw2/v1/items/json?fields=id,name";
    var GW2TIMER_GENERAL_URL = "https://gw2timer.com/data/general.js";
    var TOKEN_RE = /^[A-F0-9-]{72}$/i;
    var DB_NAME = "TylexGw2DepositoryVault_v2";
    var DB_VERSION = 8;
    var DEEP_SYNC_INTERVAL_MS = 60000;
    var AUDIT_INTERVAL_MS = 60000;
    var REQUIRED_CSP_HOSTS = [
      "api.guildwars2.com",
      "render.guildwars2.com",
      "wiki.guildwars2.com",
      "tiles.guildwars2.com",
      "api.datawars2.ie",
      "api.gw2efficiency.com",
      "gw2efficiency.com",
      "gw2timer.com",
      "script.google.com",
      "script.googleusercontent.com"
    ];
    var FALLBACK_ICON = "data:image/svg+xml;utf8," + encodeURIComponent(
      "\x3csvg xmlns='http://www.w3.org/2000/svg' width='26' height='26'>\x3crect width='26' height='26' rx='5' fill='#141b2b' stroke='#d4af37'/>\x3c/svg>"
    );

    /* SafeStore: localStorage with silent memory fallback for sandboxed iframes */
    var memStorage = Object.create(null);
    var SafeStore = {
      available: (function () {
        try {
          if (!window.localStorage) return false;
          window.localStorage.setItem("__tylex_probe", "1");
          window.localStorage.removeItem("__tylex_probe");
          return true;
        } catch (e) { return false; }
      })(),
      get: function (k) {
        try { if (window.localStorage) return window.localStorage.getItem(k); } catch (e) {}
        return Object.prototype.hasOwnProperty.call(memStorage, k) ? memStorage[k] : null;
      },
      set: function (k, v) {
        memStorage[k] = String(v);
        try { if (window.localStorage) window.localStorage.setItem(k, String(v)); } catch (e) {}
      },
      remove: function (k) {
        delete memStorage[k];
        try { if (window.localStorage) window.localStorage.removeItem(k); } catch (e) {}
      }
    };

    /* Parse pre-bundled app HTML payloads & config embedded in exported Google Sites HTML */
    function readEmbeddedJson(elId, fallback) {
      try {
        if (elId === "bundledConfigJson" && window.TYLEX_BUNDLED_CONFIG && typeof window.TYLEX_BUNDLED_CONFIG === "object") return window.TYLEX_BUNDLED_CONFIG;
        var el = document.getElementById(elId);
        if (!el || !el.textContent) return fallback;
        var parsed = JSON.parse(el.textContent);
        return (parsed && typeof parsed === "object") ? parsed : fallback;
      } catch (e) {
        return fallback;
      }
    }

    function safeJsonForScriptTag(obj) {
      return JSON.stringify(obj)
        .replace(/\x3c/g, "\\u003c")
        .replace(/\u2028/g, "\\u2028")
        .replace(/\u2029/g, "\\u2029");
    }

    var BUNDLED_CONFIG = readEmbeddedJson("bundledConfigJson", {});
    var BUNDLED_PAYLOADS = readEmbeddedJson("bundledAppPayloadsJson", {});
    (function hydratePublicFallbackTemplates() {
      try {
        var tpls = document.querySelectorAll('template[id^="bundledPublicFallbackB64"]');
        for (var ti = 0; tpls.length > ti; ti += 1) {
          var appId = String(tpls[ti].getAttribute("data-app-id") || "").trim();
          var rawTplTxt = (tpls[ti].content && typeof tpls[ti].content.textContent === "string") ? tpls[ti].content.textContent : (tpls[ti].textContent || "");
          var b64 = String(rawTplTxt).replace(/\s+/g, "");
          if (!appId || !b64 || BUNDLED_PAYLOADS[appId]) continue;
          var binStr = atob(b64);
          var bytes = new Uint8Array(binStr.length);
          for (var bi = 0; binStr.length > bi; bi += 1) bytes[bi] = binStr.charCodeAt(bi);
          var decoded = (typeof TextDecoder === "function")
            ? new TextDecoder("utf-8").decode(bytes)
            : decodeURIComponent(escape(binStr));
          if (decoded) BUNDLED_PAYLOADS[appId] = decoded;
        }
      } catch (e) {}
    })();
    var memPayloads = Object.create(null);
    var attachedFileAppId = "";
    var idbReady = false;

