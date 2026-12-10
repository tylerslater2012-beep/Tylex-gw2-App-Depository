/* ============================================================================
   Tylex' GW2 App Depository - shell part 02 of 44: vault-indexeddb
   IndexedDB vault: API key, account profiles, PIN unlocks, page caches, To Do list, attached module files.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 1542-1811.
   ============================================================================ */
    /* IndexedDB Vault (v2) for API Key, Standalone App Payloads & Account-Bound PIN Unlocks */
    function openDepositoryDb() {
      return new Promise(function (resolve, reject) {
        try {
          if (!window.indexedDB) { reject(new Error("IndexedDB unavailable")); return; }
          var req = window.indexedDB.open(DB_NAME, DB_VERSION);
          req.onupgradeneeded = function (e) {
            var db = e.target.result;
            if (!db.objectStoreNames.contains("keys")) db.createObjectStore("keys");
            if (!db.objectStoreNames.contains("appPayloads")) db.createObjectStore("appPayloads");
            if (!db.objectStoreNames.contains("pinUnlocks")) db.createObjectStore("pinUnlocks");
            if (!db.objectStoreNames.contains("achCatalog")) db.createObjectStore("achCatalog");
            if (!db.objectStoreNames.contains("eventTimers")) db.createObjectStore("eventTimers");
            if (!db.objectStoreNames.contains("psnaCache")) db.createObjectStore("psnaCache");
            if (!db.objectStoreNames.contains("mbrpCache")) db.createObjectStore("mbrpCache");
            if (!db.objectStoreNames.contains("festivalsCache")) db.createObjectStore("festivalsCache");
            if (!db.objectStoreNames.contains("todoStore")) db.createObjectStore("todoStore");
          };
          req.onsuccess = function (e) { idbReady = true; resolve(e.target.result); };
          req.onerror = function () { reject(new Error("IndexedDB open failed")); };
        } catch (err) {
          reject(err);
        }
      });
    }

    function saveKeyIndexedDb(val) {
      openDepositoryDb().then(function (db) {
        try { db.transaction(["keys"], "readwrite").objectStore("keys").put(val, "apiKey"); } catch (e) {}
      }).catch(function () {});
    }

    function loadKeyIndexedDb() {
      return openDepositoryDb().then(function (db) {
        return new Promise(function (resolve) {
          try {
            var req = db.transaction(["keys"], "readonly").objectStore("keys").get("apiKey");
            req.onsuccess = function () { resolve(typeof req.result === "string" ? req.result : ""); };
            req.onerror = function () { resolve(""); };
          } catch (e) { resolve(""); }
        });
      }).catch(function () { return ""; });
    }

    function purgeKeyIndexedDb() {
      openDepositoryDb().then(function (db) {
        try {
          var st = db.transaction(["keys"], "readwrite").objectStore("keys");
          st.delete("apiKey");
          st.delete("accountProfiles");
        } catch (e) {}
      }).catch(function () {});
    }

    function saveAccountProfilesIndexedDb(profilesArr) {
      openDepositoryDb().then(function (db) {
        try { db.transaction(["keys"], "readwrite").objectStore("keys").put(Array.isArray(profilesArr) ? profilesArr : [], "accountProfiles"); } catch (e) {}
      }).catch(function () {});
    }

    function loadAccountProfilesIndexedDb() {
      return openDepositoryDb().then(function (db) {
        return new Promise(function (resolve) {
          try {
            var req = db.transaction(["keys"], "readonly").objectStore("keys").get("accountProfiles");
            req.onsuccess = function () { resolve(Array.isArray(req.result) ? req.result : []); };
            req.onerror = function () { resolve([]); };
          } catch (e) { resolve([]); }
        });
      }).catch(function () { return []; });
    }

    function savePinUnlocksIndexedDb(mapObj) {
      openDepositoryDb().then(function (db) {
        try { db.transaction(["pinUnlocks"], "readwrite").objectStore("pinUnlocks").put(mapObj || {}, "accountPinUnlocks"); } catch (e) {}
      }).catch(function () {});
    }

    function loadPinUnlocksIndexedDb() {
      return openDepositoryDb().then(function (db) {
        return new Promise(function (resolve) {
          try {
            var req = db.transaction(["pinUnlocks"], "readonly").objectStore("pinUnlocks").get("accountPinUnlocks");
            req.onsuccess = function () { resolve(req.result && typeof req.result === "object" ? req.result : {}); };
            req.onerror = function () { resolve({}); };
          } catch (e) { resolve({}); }
        });
      }).catch(function () { return {}; });
    }

    function saveAchCatalogIndexedDb(catalogObj) {
      openDepositoryDb().then(function (db) {
        try {
          if (!db.objectStoreNames.contains("achCatalog")) return;
          db.transaction(["achCatalog"], "readwrite").objectStore("achCatalog").put(catalogObj || {}, "catalog_v1");
        } catch (e) {}
      }).catch(function () {});
    }

    function loadAchCatalogIndexedDb() {
      return openDepositoryDb().then(function (db) {
        return new Promise(function (resolve) {
          try {
            if (!db.objectStoreNames.contains("achCatalog")) { resolve({}); return; }
            var req = db.transaction(["achCatalog"], "readonly").objectStore("achCatalog").get("catalog_v1");
            req.onsuccess = function () { resolve(req.result && typeof req.result === "object" ? req.result : {}); };
            req.onerror = function () { resolve({}); };
          } catch (e) { resolve({}); }
        });
      }).catch(function () { return {}; });
    }

    function saveEventTimersCacheDb(payloadObj) {
      openDepositoryDb().then(function (db) {
        try {
          if (!db.objectStoreNames.contains("eventTimers")) return;
          db.transaction(["eventTimers"], "readwrite").objectStore("eventTimers").put(payloadObj || {}, "wiki_et_v1");
        } catch (e) {}
      }).catch(function () {});
    }

    function loadEventTimersCacheDb() {
      return openDepositoryDb().then(function (db) {
        return new Promise(function (resolve) {
          try {
            if (!db.objectStoreNames.contains("eventTimers")) { resolve(null); return; }
            var req = db.transaction(["eventTimers"], "readonly").objectStore("eventTimers").get("wiki_et_v1");
            req.onsuccess = function () { resolve(req.result && typeof req.result === "object" ? req.result : null); };
            req.onerror = function () { resolve(null); };
          } catch (e) { resolve(null); }
        });
      }).catch(function () { return null; });
    }

    function savePsnaCacheDb(payloadObj) {
      openDepositoryDb().then(function (db) {
        try {
          if (!db.objectStoreNames.contains("psnaCache")) return;
          db.transaction(["psnaCache"], "readwrite").objectStore("psnaCache").put(payloadObj || {}, "wiki_psna_v6");
        } catch (e) {}
      }).catch(function () {});
    }

    function loadPsnaCacheDb() {
      return openDepositoryDb().then(function (db) {
        return new Promise(function (resolve) {
          try {
            if (!db.objectStoreNames.contains("psnaCache")) { resolve(null); return; }
            var req = db.transaction(["psnaCache"], "readonly").objectStore("psnaCache").get("wiki_psna_v6");
            req.onsuccess = function () { resolve(req.result && typeof req.result === "object" ? req.result : null); };
            req.onerror = function () { resolve(null); };
          } catch (e) { resolve(null); }
        });
      }).catch(function () { return null; });
    }

    function saveMbrpCacheDb(payloadObj) {
      openDepositoryDb().then(function (db) {
        try {
          if (!db.objectStoreNames.contains("mbrpCache")) return;
          db.transaction(["mbrpCache"], "readwrite").objectStore("mbrpCache").put(payloadObj || {}, "wiki_mbrp_v4");
        } catch (e) {}
      }).catch(function () {});
    }

    function loadMbrpCacheDb() {
      return openDepositoryDb().then(function (db) {
        return new Promise(function (resolve) {
          try {
            if (!db.objectStoreNames.contains("mbrpCache")) { resolve(null); return; }
            var req = db.transaction(["mbrpCache"], "readonly").objectStore("mbrpCache").get("wiki_mbrp_v4");
            req.onsuccess = function () { resolve(req.result && typeof req.result === "object" ? req.result : null); };
            req.onerror = function () { resolve(null); };
          } catch (e) { resolve(null); }
        });
      }).catch(function () { return null; });
    }

    function saveFestivalsCacheDb(payloadObj) {
      openDepositoryDb().then(function (db) {
        try {
          if (!db.objectStoreNames.contains("festivalsCache")) return;
          db.transaction(["festivalsCache"], "readwrite").objectStore("festivalsCache").put(payloadObj || {}, "wiki_festivals_v2");
        } catch (e) {}
      }).catch(function () {});
    }

    function loadFestivalsCacheDb() {
      return openDepositoryDb().then(function (db) {
        return new Promise(function (resolve) {
          try {
            if (!db.objectStoreNames.contains("festivalsCache")) { resolve(null); return; }
            var req = db.transaction(["festivalsCache"], "readonly").objectStore("festivalsCache").get("wiki_festivals_v2");
            req.onsuccess = function () { resolve(req.result && typeof req.result === "object" ? req.result : null); };
            req.onerror = function () { resolve(null); };
          } catch (e) { resolve(null); }
        });
      }).catch(function () { return null; });
    }

    function saveTodoListDb(itemsArr) {
      openDepositoryDb().then(function (db) {
        try {
          if (!db.objectStoreNames.contains("todoStore")) return;
          db.transaction(["todoStore"], "readwrite").objectStore("todoStore").put(Array.isArray(itemsArr) ? itemsArr : [], "todo_items_v1");
        } catch (e) {}
      }).catch(function () {});
    }

    function loadTodoListDb() {
      return openDepositoryDb().then(function (db) {
        return new Promise(function (resolve) {
          try {
            if (!db.objectStoreNames.contains("todoStore")) { resolve(null); return; }
            var req = db.transaction(["todoStore"], "readonly").objectStore("todoStore").get("todo_items_v1");
            req.onsuccess = function () { resolve(Array.isArray(req.result) ? req.result : null); };
            req.onerror = function () { resolve(null); };
          } catch (e) { resolve(null); }
        });
      }).catch(function () { return null; });
    }

    function saveAppPayloadToDb(appId, htmlText) {
      memPayloads[appId] = String(htmlText || "");
      return openDepositoryDb().then(function (db) {
        return new Promise(function (resolve) {
          try {
            var tx = db.transaction(["appPayloads"], "readwrite");
            tx.objectStore("appPayloads").put(String(htmlText || ""), String(appId));
            tx.oncomplete = function () { resolve(true); };
            tx.onerror = function () { resolve(false); };
          } catch (e) { resolve(false); }
        });
      }).catch(function () { return false; });
    }

    function loadAppPayloadFromDb(appId) {
      if (Object.prototype.hasOwnProperty.call(memPayloads, appId) && memPayloads[appId]) {
        return Promise.resolve(memPayloads[appId]);
      }
      return openDepositoryDb().then(function (db) {
        return new Promise(function (resolve) {
          try {
            var tx = db.transaction(["appPayloads"], "readonly");
            var req = tx.objectStore("appPayloads").get(String(appId));
            req.onsuccess = function () {
              var val = req.result || "";
              if (val) memPayloads[appId] = val;
              resolve(val);
            };
            req.onerror = function () { resolve(""); };
          } catch (e) { resolve(""); }
        });
      }).catch(function () { return ""; });
    }

    function deleteAppPayloadFromDb(appId) {
      delete memPayloads[appId];
      return openDepositoryDb().then(function (db) {
        return new Promise(function (resolve) {
          try {
            var tx = db.transaction(["appPayloads"], "readwrite");
            tx.objectStore("appPayloads").delete(String(appId));
            tx.oncomplete = function () { resolve(true); };
            tx.onerror = function () { resolve(false); };
          } catch (e) { resolve(false); }
        });
      }).catch(function () { return false; });
    }

