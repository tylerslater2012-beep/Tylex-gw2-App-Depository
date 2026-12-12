/* ============================================================================
   Tylex' GW2 App Depository - shell part 06 of 44: access-live-status
   Owner / whitelist / PIN checks, live module status sync, modal open and close, rate backoff.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 2634-2983.
   ============================================================================ */

    function currentAccountLower() {
      return state.account && state.account.name ? String(state.account.name).trim().toLowerCase() : "";
    }

    function isOwner() { return currentAccountLower() === OWNER_ACCOUNT; }

    function isWhitelisted() {
      var n = currentAccountLower();
      if (!n) return false;
      return n === OWNER_ACCOUNT || state.whitelist.indexOf(n) !== -1;
    }

    function isAppPinUnlockedForAccount(appObj, acctLower) {
      if (!appObj || appObj.accessMode !== "pin") return false;
      if (!acctLower || !appObj.pinHash) return false;
      var acctRec = state.pinUnlocks[acctLower];
      if (!acctRec || !acctRec[appObj.id]) return false;
      var saved = acctRec[appObj.id];
      return saved.pinHash === appObj.pinHash && Number(saved.pinVersion || 0) === Number(appObj.pinVersion || 0);
    }

    var LIVE_STATUS_ALLOWED = ["online", "maintenance", "offline"];

    function getLiveStatusMap() {
      if (!state.liveModuleStatuses || typeof state.liveModuleStatuses !== "object") {
        state.liveModuleStatuses = {};
      }
      return state.liveModuleStatuses;
    }

    function getEffectiveModuleStatus(appObj) {
      if (!appObj || !appObj.id) return "online";
      var map = getLiveStatusMap();
      var raw = String(map[appObj.id] || appObj.liveStatus || "online").toLowerCase().trim();
      return LIVE_STATUS_ALLOWED.indexOf(raw) !== -1 ? raw : "online";
    }

    function isValidLiveProxyUrl(raw) {
      try {
        var u = new URL(String(raw || "").trim());
        var host = u.hostname.toLowerCase();
        return u.protocol === "https:" && (host === "script.google.com" || host === "script.googleusercontent.com");
      } catch (e) {
        return false;
      }
    }

    function resolveLiveProxyUrl() {
      var candidates = [];
      try {
        if (window.TylexAI) {
          if (typeof window.TylexAI.getProxyUrl === "function") candidates.push(window.TylexAI.getProxyUrl());
          if (typeof window.TylexAI.getConfig === "function") {
            var cfg = window.TylexAI.getConfig();
            if (cfg && cfg.proxyUrl) candidates.push(cfg.proxyUrl);
          }
          if (window.TylexAI.config && window.TylexAI.config.proxyUrl) candidates.push(window.TylexAI.config.proxyUrl);
          if (window.TylexAI.proxyUrl) candidates.push(window.TylexAI.proxyUrl);
        }
      } catch (e) {}
      try {
        candidates.push(localStorage.getItem("tylex_ai_proxy_url") || "");
      } catch (e) {}
      try {
        if (typeof BUNDLED_CONFIG !== "undefined" && BUNDLED_CONFIG && BUNDLED_CONFIG.proxyUrl) candidates.push(BUNDLED_CONFIG.proxyUrl);
        if (window.TYLEX_BUNDLED_CONFIG && window.TYLEX_BUNDLED_CONFIG.proxyUrl) candidates.push(window.TYLEX_BUNDLED_CONFIG.proxyUrl);
      } catch (e) {}
      for (var i = 0; candidates.length > i; i += 1) {
        var c = String(candidates[i] || "").trim().split("?")[0];
        if (isValidLiveProxyUrl(c)) return c;
      }
      return "";
    }

    function resolveLiveAdminSecret() {
      var candidates = [];
      try {
        if (window.TylexAI && typeof window.TylexAI.getAdminSecret === "function") {
          candidates.push(window.TylexAI.getAdminSecret());
        }
      } catch (e) {}
      try { candidates.push(localStorage.getItem("tylex_ai_admin_secret") || ""); } catch (e) {}
      try { candidates.push(sessionStorage.getItem("tylex_ai_admin_secret_session") || ""); } catch (e) {}
      for (var i = 0; candidates.length > i; i += 1) {
        var clean = String(candidates[i] || "").replace(/[\r\n\t\s]+/g, "").trim();
        if (clean) return clean;
      }
      return "";
    }

    function syncLiveModuleStatuses(isRetry) {
      var proxyUrl = resolveLiveProxyUrl();
      if (!proxyUrl) {
        if (!isRetry) {
          setTimeout(function () { syncLiveModuleStatuses(true); }, 900);
        }
        return;
      }
      var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 8000) : null;
      fetch(proxyUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "get_module_statuses", payload: {} }),
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      }).then(function (data) {
        if (!data || !data.ok || !data.statuses || typeof data.statuses !== "object") return;
        var prev = JSON.stringify(getLiveStatusMap());
        var nextMap = {};
        Object.keys(data.statuses).forEach(function (k) {
          var v = String(data.statuses[k] || "").toLowerCase().trim();
          if (LIVE_STATUS_ALLOWED.indexOf(v) !== -1) nextMap[k] = v;
        });
        state.liveModuleStatuses = nextMap;
        if (JSON.stringify(nextMap) !== prev) {
          renderAll(true);
        }
      }).catch(function () {
        // Non-blocking fallback to default online/accessMode states
      }).finally(function () {
        if (timer) clearTimeout(timer);
      });
    }

    function syncLiveAccessConfig() {
      var proxyUrl = resolveLiveProxyUrl();
      if (!proxyUrl) return;
      var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 8000) : null;
      fetch(proxyUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "get_access_config", payload: {} }),
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      }).then(function (data) {
        if (!data || !data.ok) return;
        var changed = false;
        if (data.accessModes && typeof data.accessModes === "object" && Array.isArray(state.apps)) {
          state.apps.forEach(function (ap) {
            if (!ap || !ap.id) return;
            var mode = String(data.accessModes[ap.id] || "").toLowerCase().trim();
            if ((mode === "public" || mode === "whitelist" || mode === "pin") && ap.accessMode !== mode) {
              ap.accessMode = mode;
              changed = true;
            }
          });
        }
        if (Array.isArray(data.whitelist) && !SafeStore.get("tylex_dep_whitelist_v6")) {
          var nextWl = normalizeWhitelist(data.whitelist);
          if (nextWl.length) {
            state.whitelist = nextWl;
            changed = true;
          }
        }
        if (data.moduleLocks && typeof data.moduleLocks === "object" && !SafeStore.get("tylex_dep_module_locks_v2")) {
          Object.keys(data.moduleLocks).forEach(function (mid) {
            state.moduleLocks[mid] = Boolean(data.moduleLocks[mid]);
          });
          changed = true;
        }
        if (changed && typeof renderAll === "function") renderAll(true);
      }).catch(function () {
        // Non-blocking fallback when backend has no get_access_config handler
      }).finally(function () {
        if (timer) clearTimeout(timer);
      });
    }

    function pushLiveModuleStatus(appObj, nextStatus, btnEl) {
      if (!isOwner() || !appObj || !appObj.id) return;
      var proxyUrl = resolveLiveProxyUrl();
      if (!proxyUrl) {
        showToast("Proxy URL not configured. Set your Apps Script URL in AI Proxy Settings first.");
        return;
      }
      var secret = resolveLiveAdminSecret();
      if (!secret) {
        showToast("Admin Proxy Secret not found. Save your Admin Secret in AI Proxy Settings first.");
        return;
      }
      if (btnEl) {
        btnEl.disabled = true;
        btnEl.textContent = "Saving...";
      }
      var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 9000) : null;
      fetch(proxyUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "set_module_status",
          secret: secret,
          payload: { moduleId: appObj.id, status: nextStatus }
        }),
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      }).then(function (data) {
        if (!data || !data.ok) {
          throw new Error((data && data.error) ? data.error : "Status update rejected by proxy.");
        }
        if (data.statuses && typeof data.statuses === "object") {
          state.liveModuleStatuses = data.statuses;
        } else {
          getLiveStatusMap()[appObj.id] = nextStatus;
        }
        renderAll(true);
        showToast(appObj.name + " is now LIVE set to: " + nextStatus.toUpperCase());
      }).catch(function (err) {
        renderAll(true);
        showToast("Status sync failed: " + String(err && err.message ? err.message : "Network/Timeout error"));
      }).finally(function () {
        if (timer) clearTimeout(timer);
      });
    }

    function renderStatusGateBanner(app, liveSt) {
      var isMaint = liveSt === "maintenance";
      var badgeCls = isMaint ? "badge badge-pin" : "badge badge-lock";
      var badgeTxt = isMaint ? "MODULE UNDER MAINTENANCE" : "MODULE OFFLINE";
      var heading = isMaint
        ? (escapeHtml(app.name) + " Is Currently Under Maintenance")
        : (escapeHtml(app.name) + " Is Currently Offline");
      var msg = isMaint
        ? "This module is temporarily paused while updates or live data checks are being applied. Check back shortly."
        : "This module is currently offline for public visitors while it is being built or updated.";
      return "\x3csection class='app-page-shell'>\x3cdiv class='pin-banner'>" +
        "\x3cspan class='" + badgeCls + "'>" + badgeTxt + "\x3c/span>" +
        "\x3ch3 style='margin:0;color:" + (isMaint ? "#fcd34d" : "#fecdd3") + "'>" + heading + "\x3c/h3>" +
        "\x3cdiv class='sub' style='max-width:560px'>" + msg + "\x3c/div>" +
        "\x3cdiv style='display:flex;gap:8px;margin-top:6px;flex-wrap:wrap;justify-content:center'>" +
        "\x3ca href='#apps' class='btn btn-gold' data-action='go-apps-home'>&larr; Apps Home\x3c/a>" +
        "\x3ca href='#home' class='btn' data-action='go-home'>Depository Home\x3c/a>" +
        "\x3c/div>\x3c/div>\x3c/section>";
    }

    function isAppUnlocked(appObj) {
      if (!appObj) return true;
      if (isOwner()) return true;
      var liveSt = getEffectiveModuleStatus(appObj);
      if (liveSt === "maintenance" || liveSt === "offline") return false;
      if (appObj.accessMode === "whitelist") return isWhitelisted();
      if (appObj.accessMode === "pin") return isAppPinUnlockedForAccount(appObj, currentAccountLower());
      return true;
    }

    function isModuleLocked(moduleId) { return state.moduleLocks[moduleId] !== false; }

    function triggerRateBackoff() {
      if (state.rateBackoffSec === 0) state.rateBackoffSec = 60;
      else if (state.rateBackoffSec === 60) state.rateBackoffSec = 120;
      else state.rateBackoffSec = 240;
      showToast("GW2 API HTTP 429 throttle detected — backing off " + state.rateBackoffSec + "s.");
    }

    function openModal(title, html) {
      var t = document.getElementById("modalTitle");
      var b = document.getElementById("modalBody");
      var m = document.getElementById("modalBackdrop");
      if (t) t.textContent = title;
      if (b) b.innerHTML = html;
      if (m) m.classList.add("open");
    }

    function closeModal() {
      var m = document.getElementById("modalBackdrop");
      if (m) m.classList.remove("open");
    }

    
    function hydrateAllReferencedItemMetadata(retryOnce) {
      var idSet = Object.create(null);
      function addId(v) {
        var n = Number(v || 0);
        if (Number.isFinite(n) && n > 0) idSet[n] = true;
      }
      (state.sharedInventory || []).forEach(function (s) { if (s) addId(s.id); });
      (state.bankItems || []).forEach(function (s) { if (s) addId(s.id); });
      (state.materialItems || []).forEach(function (m) { if (m && Number(m.count || 0) > 0) addId(m.id); });
      (state.deliveryItems || []).forEach(function (d) { if (d) addId(d.id); });
      (state.legendaryArmory || []).forEach(function (la) { if (la) addId(la.id); });
      (state.bltcCurrentSells || []).forEach(function (sx) { if (sx) addId(sx.item_id); });
      (state.bltcCurrentBuys || []).forEach(function (bx) { if (bx) addId(bx.item_id); });
      (state.characterInventories || []).forEach(function (ch) {
        if (!ch) return;
        (ch.bags || []).forEach(function (bg) {
          if (!bg) return;
          addId(bg.id);
          (bg.inventory || []).forEach(function (it) { if (it) addId(it.id); });
        });
        (ch.equipment || []).forEach(function (eq) { if (eq) addId(eq.id); });
      });
      if (state.todo && Array.isArray(state.todo.items)) {
        state.todo.items.forEach(function (td) { if (td) addId(td.itemId); });
      }

      var allIds = Object.keys(idSet).map(Number).filter(function (x) { return x > 0; });
      if (allIds.length === 0) return Promise.resolve();

      var missingMetaIds = allIds.filter(function (x) {
        var m = state.itemCatalog[x];
        return !m || !m.name || !m.icon;
      });
      if (missingMetaIds.length === 0) return Promise.resolve();

      var receivedMetadata = false;
      var metadataFailed = false;
      return fetchChunked("/items", missingMetaIds, "lang=en", 3, 180).then(function (itemsArr) {
        metadataFailed = Boolean(itemsArr.failedChunks);
        (itemsArr || []).forEach(function (it) {
          if (it && it.id) {
            receivedMetadata = true;
            var prev = state.itemCatalog[it.id];
            state.itemCatalog[it.id] = prev ? Object.assign({}, prev, it) : it;
          }
        });
        var stillMissing = retryOnce ? missingMetaIds.filter(function (x) {
          var m = state.itemCatalog[x];
          return !m || !m.name;
        }) : [];
        if (stillMissing.length > 0) {
          return delayMs(600).then(function () {
            return fetchChunked("/items", stillMissing, "lang=en", 2, 180);
          }).then(function (retryArr) {
            metadataFailed = metadataFailed || Boolean(retryArr.failedChunks);
            (retryArr || []).forEach(function (it) {
              if (it && it.id) {
                receivedMetadata = true;
                var prev = state.itemCatalog[it.id];
                state.itemCatalog[it.id] = prev ? Object.assign({}, prev, it) : it;
              }
            });
          });
        }
      }).then(function () {
        if (metadataFailed && !receivedMetadata) return;
        invalidateAccountInventoryCache();
        __effModelCacheKey = "";
        if (state.viewMode === "home" || state.viewMode === "api-page" || state.viewMode === "todo-page") {
          renderMainStage();
        }
      }).catch(function () {});
    }

    function getWalletVal(currId) {
      var hit = (state.wallet || []).find(function (w) { return Number(w.id) === Number(currId); });
      return hit ? Number(hit.value || 0) : null;
    }

