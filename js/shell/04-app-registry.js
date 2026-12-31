/* ============================================================================
   Tylex' GW2 App Depository - shell part 04 of 44: app-registry
   Default app registry; saving and loading apps, whitelist, module locks, version history, PIN unlocks.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 2067-2266.
   ============================================================================ */
    /* Default App Registry */
    var DEFAULT_APPS = [
      {
        id: "bltc-arb-terminal",
        name: "Black Lion Market & Arbitrage Terminal",
        version: "Module 2",
        fileVersion: "v2.0.0",
        category: "Trading Post & Arbitrage",
        accessMode: "whitelist",
        fileHint: "bltc-arbitrage.html",
        description: "Full 5-tab BLTC Arbitrage Terminal: Quick Buy & Sell Picks, Day Trading Flip Scanner, 76 Festival Cycles, Portfolio & All-Time Profit Tracker, and Market History.",
        trusted: true,
        pinHash: "",
        pinSalt: "",
        pinVersion: 0,
        pinHint: ""
      },
      {
        id: "fishing-tracker-full",
        name: "GW2 Live Fishing Map Completion Tracker",
        version: "Module 3",
        fileVersion: "v5.11.0",
        category: "Fishing & Exploration",
        accessMode: "public",
        fileHint: "fishing-tracker.html",
        description: "Full 4-tab fishing suite: Dual Tyria & Cantha clocks, 5 KPI cards (with Fishing Vault & Mastery), 0–30 Titles milestone bar, Avid Ambergris queue, Central AI Brain Advisor, 9 profitable skiff routes, Daily Catch Wiki sync, and live Karma Fishing tab.",
        trusted: true,
        pinHash: "",
        pinSalt: "",
        pinVersion: 0,
        pinHint: ""
      },
      {
        id: "tyria-interactive-map",
        name: "Tyria & Expansions Interactive Map",
        version: "Map Module",
        fileVersion: "v1.2.2",
        category: "Interactive World Map",
        accessMode: "public",
        fileHint: "tyria-atlas.html",
        handles: ["map", "world-map", "npc-vendor"],
        description: "Tyria Interactive Atlas",
        trusted: true,
        pinHash: "",
        pinSalt: "",
        pinVersion: 0,
        pinHint: ""
      },
      {
        id: "tyria-item-crafter",
        name: "GW2 Recursive Item Crafter & Acquisition Guide",
        version: "Crafter Module",
        fileVersion: "v1.0.0",
        category: "Crafting & Acquisition",
        accessMode: "public",
        fileHint: "tyria-item-crafter.html",
        handles: ["craft", "crafting", "item-crafter"],
        description: "Recursive item crafting & acquisition walkthrough: owned vs. buy breakdown, refining -> components -> gifts steps, non-tradable paths, NPC vendor multi-buy totals, and map/module links.",
        trusted: true,
        pinHash: "",
        pinSalt: "",
        pinVersion: 0,
        pinHint: ""
      },
      {
        id: "currency-farm-guide",
        name: "GW2 Currency & Grind Command Center",
        version: "Currency & Farm Module",
        fileVersion: "v1.0.0",
        category: "Farming",
        accessMode: "public",
        fileHint: "gw2-currency-farm-guide.html",
        handles: ["currency", "farm", "currency-farm"],
        description: "Untradable currency & farm command center: legendary currency goals with owned vs. needed tracking, daily express routines, step-by-step farm walkthroughs with interactive route maps, and GW2 API wallet, materials, bank and character sync.",
        trusted: true,
        pinHash: "",
        pinSalt: "",
        pinVersion: 0,
        pinHint: ""
      },
      {
        id: "ai-admin-console",
        name: "Central AI Brain & Admin Suite",
        version: "AI Admin Module",
        fileVersion: "v2.2.1",
        category: "AI & Administration",
        accessMode: "whitelist",
        fileHint: "ai-admin.html",
        description: "Owner admin console for the Central AI Brain: proxy and bridge settings, diagnostics and admin tools for the Depository.",
        trusted: true,
        pinHash: "",
        pinSalt: "",
        pinVersion: 0,
        pinHint: ""
      },
      {
        id: "builds-generator-mists-bible",
        name: "Builds Generator & The Mists Bible",
        version: "Builds Module",
        fileVersion: "v3.27.1",
        category: "Builds & WvW",
        accessMode: "public",
        fileHint: "builds_generator_the_mists_bible.html",
        description: "All-profession build lab and WvW playbook.",
        trusted: true,
        pinHash: "",
        pinSalt: "",
        pinVersion: 0,
        pinHint: ""
      },
      {
        id: "zz-embed-test",
        name: "Embed Test (temporary)",
        version: "Test",
        fileVersion: "v0.0.1",
        category: "Test",
        accessMode: "public",
        description: "Temporary Phase 1 embed handshake test. Remove after testing.",
        trusted: false,
        embedUrl: "https://script.google.com/macros/s/AKfycbzotwyFiZJ7hcEv6ipuyAV7QGeNaZsbZlrYCC9iLSXadBf3encLUPb5GooTk9indsfl/exec",
        pinHash: "",
        pinSalt: "",
        pinVersion: 0,
        pinHint: ""
      },
      {
        id: "zz-embed-pin-test",
        name: "Embed PIN Test (temporary)",
        version: "Test",
        fileVersion: "v0.0.1",
        category: "Test",
        accessMode: "pin",
        description: "Temporary Phase 1 PIN embed test. Remove after testing.",
        trusted: false,
        embedUrl: "https://script.google.com/macros/s/AKfycbzotwyFiZJ7hcEv6ipuyAV7QGeNaZsbZlrYCC9iLSXadBf3encLUPb5GooTk9indsfl/exec",
        pinHash: "ee12a99aad1dfccf153576d9436535fe9e6df4a1b9605eb3b8d708fcd63489a1",
        pinSalt: "phase1test",
        pinVersion: 1,
        pinHint: "Phase 1 test PIN"
      },
      {
        id: "zz-embed-http-test",
        name: "Embed HTTP Test (temporary)",
        version: "Test",
        fileVersion: "v0.0.1",
        category: "Test",
        accessMode: "public",
        description: "Temporary Phase 1 non-HTTPS embed test. Remove after testing.",
        trusted: false,
        embedUrl: "http://example.com/",
        pinHash: "",
        pinSalt: "",
        pinVersion: 0,
        pinHint: ""
      },
      {
        id: "zz-embed-cred-test",
        name: "Embed Credential URL Test (temporary)",
        version: "Test",
        fileVersion: "v0.0.1",
        category: "Test",
        accessMode: "public",
        description: "Temporary Phase 1 credentialed URL embed test. Remove after testing.",
        trusted: false,
        embedUrl: "https://user:pass@example.com/",
        pinHash: "",
        pinSalt: "",
        pinVersion: 0,
        pinHint: ""
      }
    ];

    function normalizeAppRecord(a) {
      var rec = Object.assign({}, a || {});
      if (!rec.fileVersion) {
        if (rec.id === "bltc-arb-terminal") rec.fileVersion = "v2.0.0";
        else if (rec.id === "fishing-tracker-full") rec.fileVersion = "v5.11.0";
        else rec.fileVersion = rec.version || "v1.0.0";
      }
      if (rec.accessMode !== "whitelist" && rec.accessMode !== "pin") rec.accessMode = "public";
      if (typeof rec.pinHash !== "string") rec.pinHash = "";
      if (typeof rec.pinSalt !== "string") rec.pinSalt = "";
      if (!Number.isFinite(Number(rec.pinVersion))) rec.pinVersion = rec.pinHash ? 1 : 0;
      if (typeof rec.pinHint !== "string") rec.pinHint = "";
      return rec;
    }

    function loadModuleLocks() {
      var raw = SafeStore.get("tylex_dep_module_locks_v2");
      var base = (BUNDLED_CONFIG.moduleLocks && typeof BUNDLED_CONFIG.moduleLocks === "object")
        ? BUNDLED_CONFIG.moduleLocks
        : { "main-depository": true, "bltc-arb-terminal": true, "fishing-tracker-full": true };
      var defaults = Object.assign({ "main-depository": true, "bltc-arb-terminal": true, "fishing-tracker-full": true }, base);
      if (!raw) return defaults;
      try {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") return Object.assign(defaults, parsed);
      } catch (e) {}
      return defaults;
    }

    function saveModuleLocks(locks) { SafeStore.set("tylex_dep_module_locks_v2", JSON.stringify(locks || {})); }

    function loadWhitelist() {
      var raw = SafeStore.get("tylex_dep_whitelist_v6");
      var base = Array.isArray(BUNDLED_CONFIG.whitelist) && BUNDLED_CONFIG.whitelist.length ? BUNDLED_CONFIG.whitelist : [OWNER_ACCOUNT];
      if (!raw) return base.slice();
      try {
        var arr = JSON.parse(raw);
        if (Array.isArray(arr) && arr.length > 0) return arr.map(function (x) { return String(x).trim().toLowerCase(); }).filter(Boolean);
      } catch (e) {}
      return base.slice();
    }

    function saveWhitelist(list) {
      var clean = Array.from(new Set((list || []).map(function (x) { return String(x).trim().toLowerCase(); }).filter(Boolean)));
      if (clean.indexOf(OWNER_ACCOUNT) === -1) clean.unshift(OWNER_ACCOUNT);
      SafeStore.set("tylex_dep_whitelist_v6", JSON.stringify(clean));
      return clean;
    }

    var DEFAULTS_ALREADY_OFFERED = ["bltc-arb-terminal", "fishing-tracker-full", "tyria-interactive-map", "tyria-item-crafter"];

    function loadOfferedDefaultIds() {
      var raw = SafeStore.get("tylex_dep_offered_defaults_v1");
      if (raw) {
        try {
          var ids = JSON.parse(raw);
          if (Array.isArray(ids)) return ids.map(String);
        } catch (e) {}
      }
      return DEFAULTS_ALREADY_OFFERED.slice();
    }

    var RETIRED_FILE_HINTS = { "tyria-interactive-map": ["tyria-interactive-map.html"] };

    function migrateRetiredFileHint(rec) {
      var retired = rec && RETIRED_FILE_HINTS[rec.id];
      if (!retired || retired.indexOf(rec.fileHint) === -1) return rec;
      for (var i = 0; i !== DEFAULT_APPS.length; i += 1) {
        if (DEFAULT_APPS[i].id === rec.id && DEFAULT_APPS[i].fileHint) {
          rec.fileHint = DEFAULT_APPS[i].fileHint;
          break;
        }
      }
      return rec;
    }

    function loadApps() {
      var raw = SafeStore.get("tylex_dep_apps_v6");
      var base = Array.isArray(BUNDLED_CONFIG.apps) && BUNDLED_CONFIG.apps.length ? BUNDLED_CONFIG.apps : DEFAULT_APPS;
      if (!raw) return base.map(function (d) { return migrateRetiredFileHint(normalizeAppRecord(d)); });
      try {
        var arr = JSON.parse(raw);
        if (Array.isArray(arr) && arr.length > 0) {
          var defById = Object.create(null);
          base.forEach(function (d) { if (d && d.id) defById[d.id] = migrateRetiredFileHint(normalizeAppRecord(d)); });
          var out = arr.map(function (item) {
            var rec = migrateRetiredFileHint(normalizeAppRecord(item));
            var def = defById[rec.id];
            if (def && def.fileVersion && compareModuleSemver(def.fileVersion, rec.fileVersion) > 0) {
              rec.fileVersion = def.fileVersion;
              if (def.description) rec.description = def.description;
            }
            return rec;
          });
          var haveId = Object.create(null);
          var haveHint = Object.create(null);
          out.forEach(function (r) {
            if (r && r.id) haveId[r.id] = true;
            if (r && r.fileHint) haveHint[r.fileHint] = true;
          });
          var offered = loadOfferedDefaultIds();
          var added = false;
          base.forEach(function (d) {
            if (!d || !d.id || haveId[d.id] || (d.fileHint && haveHint[d.fileHint]) || offered.indexOf(d.id) !== -1) return;
            out.push(migrateRetiredFileHint(normalizeAppRecord(d)));
            offered.push(d.id);
            added = true;
          });
          if (added) {
            saveApps(out);
            SafeStore.set("tylex_dep_offered_defaults_v1", JSON.stringify(offered));
          }
          return out;
        }
      } catch (e) {}
      return base.map(function (d) { return migrateRetiredFileHint(normalizeAppRecord(d)); });
    }

    function saveApps(list) { SafeStore.set("tylex_dep_apps_v6", JSON.stringify((list || []).map(normalizeAppRecord))); }

    function loadVersionHistory() {
      var raw = SafeStore.get("tylex_dep_ver_history_v1");
      var base = Array.isArray(BUNDLED_CONFIG.versionHistory) ? BUNDLED_CONFIG.versionHistory : [];
      if (!raw) return base.slice(0, 60);
      try {
        var arr = JSON.parse(raw);
        if (Array.isArray(arr)) return arr.slice(0, 60);
      } catch (e) {}
      return base.slice(0, 60);
    }

    function recordVersionEvent(moduleLabel, versionTag, actionDesc, checksum) {
      var entry = {
        ts: new Date().toISOString(),
        module: String(moduleLabel || "Shell"),
        version: String(versionTag || SHELL_VERSION),
        action: String(actionDesc || "Updated"),
        checksum: checksum ? String(checksum) : "--"
      };
      var hasState = typeof state !== "undefined" && state && Array.isArray(state.versionHistory);
      var hist = hasState ? state.versionHistory : loadVersionHistory();
      hist.unshift(entry);
      if (hist.length > 60) hist = hist.slice(0, 60);
      if (hasState) { state.versionHistory = hist; }
      SafeStore.set("tylex_dep_ver_history_v1", JSON.stringify(hist));
    }

    function loadPinUnlocks() {
      var raw = SafeStore.get("tylex_dep_pin_unlocks_v1");
      if (!raw) return Object.create(null);
      try {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") return parsed;
      } catch (e) {}
      return Object.create(null);
    }

    function savePinUnlocks(mapObj) {
      SafeStore.set("tylex_dep_pin_unlocks_v1", JSON.stringify(mapObj || {}));
      savePinUnlocksIndexedDb(mapObj || {});
    }

    function mergePinUnlockMaps(baseMap, incomingMap) {
      var out = Object.assign({}, baseMap || {});
      Object.keys(incomingMap || {}).forEach(function (acctKey) {
        var acctNorm = String(acctKey || "").trim().toLowerCase();
        if (!acctNorm || !incomingMap[acctKey] || typeof incomingMap[acctKey] !== "object") return;
        if (!out[acctNorm] || typeof out[acctNorm] !== "object") out[acctNorm] = {};
        Object.keys(incomingMap[acctKey]).forEach(function (appId) {
          var rec = incomingMap[acctKey][appId];
          if (rec && rec.pinHash) {
            if (!out[acctNorm][appId] || Number(rec.pinVersion || 0) >= Number(out[acctNorm][appId].pinVersion || 0)) {
              out[acctNorm][appId] = rec;
            }
          }
        });
      });
      return out;
    }

