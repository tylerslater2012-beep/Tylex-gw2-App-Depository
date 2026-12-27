/* ============================================================================
   Tylex' GW2 App Depository - shell part 12 of 44: navigation-chrome
   Apps dropdown, URL hash routes, saved-account switcher, legal/credits window, header (renderChrome).
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 4829-5278.
   ============================================================================ */
    /* Navigation & Chrome Rendering */
    function positionAppsDropdown() {
      var menu = document.getElementById("appsDdMenu"), btn = document.getElementById("navAppsBtn");
      if (!menu || !btn) return;
      var rect = btn.getBoundingClientRect();
      var vw = window.innerWidth || document.documentElement.clientWidth || 1024;
      var vh = window.innerHeight || document.documentElement.clientHeight || 800;
      var pad = 12;
      var gap = 6;
      var belowTop = Math.round(rect.bottom + gap);
      var safeBottom = vh - pad;
      var helpBtn = document.querySelector(".tylex-ai-fab");
      if (helpBtn && helpBtn.getBoundingClientRect) {
        var helpRect = helpBtn.getBoundingClientRect();
        if (helpRect.height && helpRect.top > rect.bottom) {
          safeBottom = Math.min(safeBottom, Math.round(helpRect.top) - 8);
        }
      }
      var belowSpace = Math.max(0, safeBottom - belowTop);
      var aboveSpace = Math.max(0, Math.round(rect.top) - gap - pad);
      if (180 > belowSpace && aboveSpace > belowSpace) {
        menu.style.top = "auto";
        menu.style.bottom = (vh - Math.round(rect.top) + gap) + "px";
        menu.style.maxHeight = aboveSpace + "px";
      } else {
        menu.style.bottom = "auto";
        menu.style.top = belowTop + "px";
        menu.style.maxHeight = belowSpace + "px";
      }
      if (640 > vw) {
        menu.style.left = pad + "px";
        menu.style.right = pad + "px";
      } else {
        menu.style.left = "auto";
        var rightOffset = Math.max(pad, Math.round(vw - rect.right));
        var menuW = Math.min(340, vw - pad * 2);
        if (pad > (vw - rightOffset - menuW)) rightOffset = Math.max(pad, vw - pad - menuW);
        menu.style.right = rightOffset + "px";
      }
    }

    function getAccessBadgeHtml(a, unlocked) {
      var liveSt = getEffectiveModuleStatus(a);
      if (liveSt === "maintenance") {
        return "\x3cspan class='badge badge-pin'>" + (isOwner() ? "MAINTENANCE (OWNER BYPASS)" : "MAINTENANCE") + "\x3c/span>";
      }
      if (liveSt === "offline") {
        return "\x3cspan class='badge badge-lock'>" + (isOwner() ? "OFFLINE (OWNER BYPASS)" : "OFFLINE") + "\x3c/span>";
      }
      if (a.accessMode === "whitelist") {
        return "\x3cspan class='" + (unlocked ? "badge badge-ok" : "badge badge-lock") + "'>" + (unlocked ? "WHITELIST UNLOCKED" : "WHITELIST LOCKED") + "\x3c/span>";
      }
      if (a.accessMode === "pin") {
        if (isOwner()) return "\x3cspan class='badge badge-ok'>PIN (OWNER BYPASS)\x3c/span>";
        if (unlocked) return "\x3cspan class='badge badge-ok'>PIN UNLOCKED\x3c/span>";
        return "\x3cspan class='badge badge-pin'>PIN LOCKED\x3c/span>";
      }
      return "\x3cspan class='badge badge-ok'>PUBLIC\x3c/span>";
    }

    function renderAppsDropdown() {
      var menu = document.getElementById("appsDdMenu");
      if (!menu) return;
      var html = "\x3ca href='#apps' class='apps-dd-item' data-action='go-apps-home'>\x3cspan>Apps Home\x3c/span>\x3cspan class='badge'>DIRECTORY\x3c/span>\x3c/a>\x3cdiv class='apps-dd-sep'>\x3c/div>";
      state.apps.forEach(function (a, i) {
        var ok = isAppUnlocked(a);
        var liveSt = getEffectiveModuleStatus(a);
        var tagCls = liveSt === "maintenance" ? "badge badge-pin"
          : (liveSt === "offline" ? "badge badge-lock"
            : (ok ? "badge badge-ok" : (a.accessMode === "pin" ? "badge badge-pin" : "badge badge-lock")));
        var tagLbl = liveSt === "maintenance" ? "MAINT"
          : (liveSt === "offline" ? "OFFLINE"
            : (ok ? "OPEN" : (a.accessMode === "pin" ? "PIN" : "LOCKED")));
        var appHref = "#app=" + escapeHtml(encodeURIComponent(String(a.id || "")));
        html += "\x3ca href='" + appHref + "' class='apps-dd-item' data-action='open-app' data-idx='" + i + "'>" +
          "\x3cspan>" + escapeHtml(a.name) + " \x3cspan class='sub'>(" + escapeHtml(a.fileVersion || a.version || "") + ")\x3c/span>\x3c/span>" +
          "\x3cspan class='" + tagCls + "'>" + tagLbl + "\x3c/span>\x3c/a>";
      });
      menu.innerHTML = html;
      positionAppsDropdown();
    }

    function renderModuleLockStrip() {
      var strip = document.getElementById("moduleLockStrip");
      if (!strip) return;
      var html = "\x3cspan class='sub' style='font-weight:700;'>Module Edit Locks:\x3c/span>";
      var mods = [{ id: "main-depository", label: "Module 1: Depository Shell (" + SHELL_VERSION + ")" }].concat(
        state.apps.map(function (a) { return { id: a.id, label: a.name + " (" + (a.fileVersion || a.version || "v1") + ")" }; })
      );
      mods.forEach(function (m) {
        var locked = isModuleLocked(m.id);
        html += "\x3cbutton type='button' class='mod-pill " + (locked ? "locked" : "unlocked") + "' data-action='toggle-module-lock' data-mod-id='" + escapeHtml(m.id) + "'>" +
          "\x3cspan>" + (locked ? "LOCKED" : "ACTIVE EDIT") + "\x3c/span> • \x3cspan>" + escapeHtml(m.label) + "\x3c/span>\x3c/button>";
      });
      strip.innerHTML = html;
    }

    var VIEW_TO_HASH = {
      "home": "home",
      "todo-page": "todo",
      "item-search-page": "search",
      "daily-tasks-page": "daily",
      "api-page": "api",
      "events-page": "events",
      "psna-page": "psna",
      "festivals-page": "festivals",
      "bl-sales-page": "bltc",
      "patch-notes-page": "patchnotes",
      "contact-page": "contact",
      "support-page": "support",
      "apps-home": "apps"
    };
    var HASH_TO_VIEW = {
      "home": "home",
      "todo": "todo-page",
      "search": "item-search-page",
      "daily": "daily-tasks-page",
      "api": "api-page",
      "events": "events-page",
      "psna": "psna-page",
      "festivals": "festivals-page",
      "bltc": "bl-sales-page",
      "patchnotes": "patch-notes-page",
      "contact": "contact-page",
      "support": "support-page",
      "apps": "apps-home"
    };
    var __lastSyncedHash = "";

    function syncUrlHashForCurrentView() {
      try {
        var desired = "";
        if (state.viewMode === "app-page" && state.activeAppId) {
          desired = "#app=" + encodeURIComponent(state.activeAppId);
        } else {
          desired = "#" + (VIEW_TO_HASH[state.viewMode] || "home");
        }
        var currentHash = (window.location && window.location.hash) ? window.location.hash : "";
        if (desired === __lastSyncedHash && currentHash === desired) return;
        if (currentHash === desired) { __lastSyncedHash = desired; return; }
        if (!window.history || !window.location) return;
        var nextUrl = window.location.pathname + window.location.search + desired;
        var canPush = Boolean(__lastSyncedHash) && currentHash === __lastSyncedHash && currentHash !== desired && typeof window.history.pushState === "function";
        if (canPush) {
          window.history.pushState(null, "", nextUrl);
        } else if (typeof window.history.replaceState === "function") {
          window.history.replaceState(null, "", nextUrl);
        }
        __lastSyncedHash = desired;
      } catch (e) {}
    }

    function applyRouteFromUrlHash(isInitialBoot) {
      try {
        var rawHash = (window.location && window.location.hash) ? String(window.location.hash).replace(/^#+/, "").trim() : "";
        if (!rawHash) return false;
        if (rawHash.indexOf("app=") === 0) {
          var appSlug = decodeURIComponent(rawHash.slice(4)).trim();
          var foundApp = state.apps.find(function (a) { return a && a.id === appSlug; });
          if (foundApp) {
            state.activeAppId = foundApp.id;
            state.viewMode = "app-page";
            state.pinErrorMsg = "";
            if (!isInitialBoot) renderAll(true);
            return true;
          }
        }
        var norm = rawHash.toLowerCase().split("?")[0].split("&")[0];
        if (Object.prototype.hasOwnProperty.call(HASH_TO_VIEW, norm)) {
          var targetMode = HASH_TO_VIEW[norm];
          if (state.viewMode !== targetMode || isInitialBoot) {
            state.viewMode = targetMode;
            state.pinErrorMsg = "";
            if (!isInitialBoot) renderAll(true);
          }
          return true;
        }
      } catch (e) {}
      return false;
    }

    function persistSavedAccounts() {
      var clean = (Array.isArray(state.savedAccounts) ? state.savedAccounts : []).filter(function (x) {
        return x && x.name && TOKEN_RE.test(String(x.key || "").trim());
      }).slice(0, 12);
      state.savedAccounts = clean;
      SafeStore.set("tylex_gw2_saved_accounts_v2", JSON.stringify(clean));
      saveAccountProfilesIndexedDb(clean);
    }

    function upsertSavedAccountProfile(acctName, apiKeyStr) {
      var nm = String(acctName || "").trim();
      var kv = String(apiKeyStr || "").trim();
      if (!nm || !TOKEN_RE.test(kv)) return;
      var low = nm.toLowerCase();
      var list = Array.isArray(state.savedAccounts) ? state.savedAccounts.slice() : [];
      var idx = list.findIndex(function (x) { return x && String(x.name || "").toLowerCase() === low; });
      var rec = { name: nm, key: kv, updatedAt: Date.now() };
      if (idx !== -1) list[idx] = rec;
      else list.push(rec);
      list.sort(function (a, b) { return String(a.name || "").localeCompare(String(b.name || "")); });
      state.savedAccounts = list;
      persistSavedAccounts();
    }

    function switchToSavedAccountByName(targetName) {
      var low = String(targetName || "").trim().toLowerCase();
      var hit = (state.savedAccounts || []).find(function (x) { return x && String(x.name || "").toLowerCase() === low; });
      if (!hit || !TOKEN_RE.test(String(hit.key || "").trim())) return;
      state.apiKey = hit.key;
      SafeStore.remove("tylex_gw2_key_wiped_v1");
      state.account = null;
      state.tokenInfo = null;
      state.wallet = [];
      state.characters = [];
      state.characterInventories = [];
      state.sharedInventory = [];
      state.bankItems = [];
      state.materialItems = [];
      state.deliveryItems = [];
      state.deliveryCoins = 0;
      state.bltcCurrentSells = [];
      state.bltcCurrentBuys = [];
      state.legendaryArmory = [];
      state.accountAchievements = [];
      state.accountRecipesMap = Object.create(null);
      state.accountRecipesLoaded = false;
      state.accountRecipesScopeMissing = false;
      state.adminMode = false;
      state.lastDeepSyncAt = 0;
      state.pinErrorMsg = "";
      homeQolState.wizardsVault.daily = null;
      homeQolState.wizardsVault.weekly = null;
      homeQolState.wizardsVault.special = null;
      homeQolState.dailyCrafting.craftedIds = [];
      homeQolState.dailyWorldBosses = [];
      homeQolState.dailyMapChests = [];
      invalidateAccountInventoryCache();
      __effModelCacheKey = "";
      SafeStore.set("tylex_gw2_api_key", hit.key);
      SafeStore.set("gw2_api_key", hit.key);
      saveKeyIndexedDb(hit.key);
      notifyShellAccount(false);
      invalidateChromeCache();
      syncBuildAndAccount(true);
      showToast("Switching vault to " + hit.name + "...");
    }

    function openManageAccountsModal() {
      var list = Array.isArray(state.savedAccounts) ? state.savedAccounts : [];
      var curLow = currentAccountLower();
      var rowsHtml = list.length > 0
        ? list.map(function (acc, i) {
            var isCur = curLow && String(acc.name || "").toLowerCase() === curLow;
            return "\x3cdiv class='todo-cand-card'>" +
              "\x3cdiv>\x3cstrong style='color:var(--gold-bright)'>" + escapeHtml(acc.name) + "\x3c/strong>" +
              (isCur ? " \x3cspan class='badge badge-ok'>ACTIVE\x3c/span>" : "") +
              "\x3cdiv class='sub'>Saved locally in browser IndexedDB/SafeStore\x3c/div>\x3c/div>" +
              "\x3cdiv style='display:flex;gap:6px;align-items:center'>" +
              (!isCur ? ("\x3cbutton type='button' class='btn btn-gold' style='min-height:30px;padding:3px 9px;font-size:0.74rem' data-action='acct-switch-idx' data-idx='" + i + "'>Switch\x3c/button>") : "") +
              "\x3cbutton type='button' class='btn btn-crimson' style='min-height:30px;padding:3px 9px;font-size:0.74rem' data-action='acct-remove-idx' data-idx='" + i + "'>Remove\x3c/button>" +
              "\x3c/div>\x3c/div>";
          }).join("")
        : "\x3cdiv class='sub'>No saved GW2 accounts yet. Sync any valid 72-character API key and it will automatically appear here for 1-click switching.\x3c/div>";

      openModal("Multi-Account Vault Switcher (Local Browser Only)",
        "\x3cdiv style='display:flex;flex-direction:column;gap:12px'>" +
        "\x3cdiv class='sub'>All saved alt keys stay strictly inside \x3cstrong>your own browser\x3c/strong> (localStorage + IndexedDB). They are never sent to any third-party server or included in exported HTML bundles.\x3c/div>" +
        "\x3cdiv style='display:flex;gap:8px;flex-wrap:wrap'>" +
        "\x3cinput type='password' class='input' id='altAccountKeyInput' placeholder='Paste 72-char Alt GW2 API Key...' autocomplete='off' style='flex:1;min-width:220px'/>" +
        "\x3cbutton type='button' class='btn btn-gold' data-action='acct-add-alt-key'>Sync &amp; Save Alt\x3c/button>\x3c/div>" +
        "\x3cdiv style='display:flex;flex-direction:column;gap:6px'>" + rowsHtml + "\x3c/div>" +
        "\x3c/div>");
    }

    function openLegalCreditsModal() {
      var sources = [
        {
          name: "ArenaNet Official GW2 API, Assets & Forums",
          url: "https://api.guildwars2.com/v2",
          extraUrl: "https://en-forum.guildwars2.com/",
          extraLabel: "Official Forums",
          desc: "Live account vault, Trading Post prices, recipes, achievements, Wizard's Vault, World Bosses, Map Chests, item icons (render.guildwars2.com), map tiles (tiles.guildwars2.com), and official game news."
        },
        {
          name: "Guild Wars 2 Wiki",
          url: "https://wiki.guildwars2.com/",
          desc: "Event Timers (Widget:Event_timer/data.json), Pact Supply Network Agent routes & recipe pool, Map Bonus Rewards, Festivals, Gem Store data, Patch Notes, and Universal Search. Credit to the GW2 Wiki community & contributors."
        },
        {
          name: "DataWars2 Community API",
          url: "https://api.datawars2.ie/",
          desc: "Free community item name-to-ID index powering instant search lookups across tradable GW2 items."
        },
        {
          name: "GW2Efficiency",
          url: "https://gw2efficiency.com/",
          desc: "Account valuation model reference and external crafting/account links. Independent community project — not affiliated with this site."
        },
        {
          name: "GW2Timer",
          url: "https://gw2timer.com/",
          desc: "Optional community reference & feed source for daily Pact Supply Network Agent spotted recipes. Independent community project — not affiliated with this site."
        },
        {
          name: "Ko-fi & Optional Google Apps Script Relay",
          url: "https://ko-fi.com/",
          desc: "Optional creator support link on the Support / Tip page and optional user-configured Apps Script relay URLs."
        },
        {
          name: "Built by Tylex with Gemini (AI Collaborator)",
          url: "https://gemini.google.com/",
          desc: "Architecture, live GW2 API / Wiki syncing, security hardening, and UI polish co-engineered with Gemini."
        }
      ];

      var srcHtml = sources.map(function (s) {
        return "\x3cdiv style='background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:8px;padding:9px 11px;display:flex;flex-direction:column;gap:4px'>" +
          "\x3cdiv style='display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px'>" +
          "\x3cstrong style='color:var(--gold-bright);font-size:0.86rem'>" + escapeHtml(s.name) + "\x3c/strong>" +
          "\x3cdiv style='display:flex;gap:8px;align-items:center'>" +
          "\x3ca class='ext-link' style='font-size:0.74rem' href='" + escapeHtml(s.url) + "' target='_blank' rel='noopener noreferrer'>Visit &nearr;\x3c/a>" +
          (s.extraUrl ? ("\x3ca class='ext-link' style='font-size:0.74rem' href='" + escapeHtml(s.extraUrl) + "' target='_blank' rel='noopener noreferrer'>" + escapeHtml(s.extraLabel || "Link") + " &nearr;\x3c/a>") : "") +
          "\x3c/div>\x3c/div>" +
          "\x3cdiv class='sub' style='font-size:0.76rem;line-height:1.4'>" + escapeHtml(s.desc) + "\x3c/div>" +
          "\x3c/div>";
      }).join("");

      openModal("Legal, Privacy & External Data Credits",
        "\x3cdiv style='display:flex;flex-direction:column;gap:12px'>" +
        "\x3cdiv style='background:var(--bg-card);border:1px solid var(--border-strong);border-radius:9px;padding:11px 13px'>" +
        "\x3cdiv class='tele-label' style='color:var(--gold-bright);margin-bottom:5px'>ArenaNet / NCSOFT Trademark &amp; Non-Affiliation Notice\x3c/div>" +
        "\x3cdiv class='sub' style='font-size:0.78rem;line-height:1.48'>" +
        "Tylex' GW2 App Depository is an independent, fan-made community tool and is \x3cstrong>not affiliated with, endorsed by, or sponsored by ArenaNet LLC, NCSOFT Corporation, GW2Efficiency, GW2Timer, or DataWars2\x3c/strong>. " +
        "\x3cbr/>\x3cbr/>&copy; ArenaNet LLC. All rights reserved. NCSOFT, ArenaNet, Guild Wars, Guild Wars 2, GW2, Guild Wars 2: Heart of Thorns, Guild Wars 2: Path of Fire, Guild Wars 2: End of Dragons, Guild Wars 2: Secrets of the Obscure, Guild Wars 2: Janthir Wilds, Guild Wars 2: Visions of Eternity, and all associated logos, designs, and composite marks are trademarks or registered trademarks of NCSOFT Corporation." +
        "\x3c/div>\x3c/div>" +
        "\x3cdiv style='background:var(--bg-card);border:1px solid rgba(72,213,151,0.45);border-radius:9px;padding:10px 13px'>" +
        "\x3cdiv class='tele-label' style='color:var(--emerald-bright);margin-bottom:4px'>Client-Side Privacy &amp; API Key Guarantee\x3c/div>" +
        "\x3cdiv class='sub' style='font-size:0.78rem;line-height:1.45'>" +
        "Your GW2 API key(s), saved alt profiles, and preferences are stored \x3cstrong>strictly inside your own browser\x3c/strong> (\x3ccode>localStorage\x3c/code> and \x3ccode>IndexedDB\x3c/code>). Requests go directly from your browser to official GW2 / Wiki endpoints. Clicking \x3cstrong>Wipe Key\x3c/strong> immediately clears all stored keys from memory, localStorage, sessionStorage, and IndexedDB." +
        "\x3c/div>\x3c/div>" +
        "\x3cdiv>\x3cdiv class='tele-label' style='margin-bottom:6px'>External Data Sources &amp; Community Credits\x3c/div>" +
        "\x3cdiv style='display:flex;flex-direction:column;gap:6px'>" + srcHtml + "\x3c/div>\x3c/div>" +
        "\x3cdiv style='display:flex;justify-content:flex-end'>" +
        "\x3cbutton type='button' class='btn btn-gold' data-action='close-modal'>Close\x3c/button>" +
        "\x3c/div>\x3c/div>");
    }

    function renderAccountSwitcherSelect() {
      var sel = document.getElementById("acctSwitcherSelect");
      if (!sel) return;
      var list = Array.isArray(state.savedAccounts) ? state.savedAccounts : [];
      if (2 > list.length) {
        sel.classList.add("hidden");
        sel.innerHTML = "";
        return;
      }
      var curLow = currentAccountLower();
      sel.classList.remove("hidden");
      sel.innerHTML = list.map(function (acc) {
        var isSel = curLow && String(acc.name || "").toLowerCase() === curLow;
        return "\x3coption value='" + escapeHtml(acc.name) + "'" + (isSel ? " selected" : "") + ">Alt: " + escapeHtml(acc.name) + "\x3c/option>";
      }).join("");
    }

    var __lastChromeSig = "";
    function invalidateChromeCache() {
      __lastChromeSig = "";
    }
    function renderChrome(forceChrome) {
      syncUrlHashForCurrentView();
      renderAccountSwitcherSelect();
      var curChromeSig = [
        state.viewMode || "",
        state.activeAppId || "",
        state.account && state.account.name ? state.account.name : "",
        state.apiKey ? "1" : "0",
        state.apiSyncing ? "1" : "0",
        state.adminMode ? "1" : "0",
        state.lastSync || "",
        state.themeBiasMode || "auto",
        state.pinErrorMsg || "",
        (state.apps || []).length,
        (state.whitelist || []).length,
        (state.savedAccounts || []).length,
        Object.keys(state.payloadStatus || {}).map(function (k) { return k + ":" + state.payloadStatus[k]; }).join(","),
        Object.keys(state.childHealth || {}).map(function (k) { return k + ":" + (state.childHealth[k] && state.childHealth[k].status || ""); }).join(","),
        Object.keys(state.moduleLocks || {}).map(function (k) { return k + ":" + (state.moduleLocks[k] ? 1 : 0); }).join(",")
      ].join("|");
      if (!forceChrome && curChromeSig === __lastChromeSig && document.getElementById("navHomeBtn")) {
        return;
      }
      __lastChromeSig = curChromeSig;
      var shellEl = document.getElementById("depShell");
      if (shellEl) shellEl.classList.toggle("app-full-bleed", state.viewMode === "app-page");

      var acctBadge = document.getElementById("acctHeaderBadge");
      if (acctBadge) {
        acctBadge.textContent = state.account ? ("Account: " + state.account.name) : "Account: Unsynced";
        acctBadge.className = state.account ? "badge badge-ok" : "badge badge-lock";
      }

      document.getElementById("navHomeBtn").className = state.viewMode === "home" ? "nav-btn active" : "nav-btn";
      document.getElementById("navApiBtn").className = state.viewMode === "api-page" ? "nav-btn active" : "nav-btn";
      var evNavBtn = document.getElementById("navEventsBtn");
      if (evNavBtn) evNavBtn.className = state.viewMode === "events-page" ? "nav-btn active" : "nav-btn";
      var psnaNavBtn = document.getElementById("navPsnaBtn");
      if (psnaNavBtn) psnaNavBtn.className = state.viewMode === "psna-page" ? "nav-btn active" : "nav-btn";
      var todoNavBtn = document.getElementById("navTodoBtn");
      if (todoNavBtn) todoNavBtn.className = state.viewMode === "todo-page" ? "nav-btn active" : "nav-btn";
      var itemSearchNavBtn = document.getElementById("navItemSearchBtn");
      if (itemSearchNavBtn) itemSearchNavBtn.className = state.viewMode === "item-search-page" ? "nav-btn active" : "nav-btn";
      var dailyTasksNavBtn = document.getElementById("navDailyTasksBtn");
      if (dailyTasksNavBtn) dailyTasksNavBtn.className = state.viewMode === "daily-tasks-page" ? "nav-btn active" : "nav-btn";
      var festNavBtn = document.getElementById("navFestivalsBtn");
      if (festNavBtn) festNavBtn.className = state.viewMode === "festivals-page" ? "nav-btn active" : "nav-btn";
      var blSalesNavBtn = document.getElementById("navBlSalesBtn");
      if (blSalesNavBtn) blSalesNavBtn.className = state.viewMode === "bl-sales-page" ? "nav-btn active" : "nav-btn";
      var pnNavBtn = document.getElementById("navPatchNotesBtn");
      if (pnNavBtn) pnNavBtn.className = state.viewMode === "patch-notes-page" ? "nav-btn active" : "nav-btn";
      var cNavBtn = document.getElementById("navContactBtn");
      if (cNavBtn) cNavBtn.className = state.viewMode === "contact-page" ? "nav-btn active" : "nav-btn";
      var sNavBtn = document.getElementById("navSupportBtn");
      if (sNavBtn) sNavBtn.className = state.viewMode === "support-page" ? "nav-btn active" : "nav-btn";
      document.getElementById("navAppsBtn").className = (state.viewMode === "apps-home" || state.viewMode === "app-page") ? "nav-btn active" : "nav-btn";

      var activeMetaEl = document.getElementById("activeAppHeaderMeta");
      if (activeMetaEl) {
        if (state.viewMode === "app-page") {
          var curApp = state.apps.find(function (x) { return x.id === state.activeAppId; });
          if (curApp) {
            var curUnlocked = isAppUnlocked(curApp);
            var hRec = state.childHealth[curApp.id];
            var hHtml = hRec
              ? ("\x3cspan class='" + (hRec.ok ? "badge badge-ok" : "badge badge-pin") + "'>Health: " + escapeHtml(hRec.status || (hRec.ok ? "OK" : "WARN")) + "\x3c/span>")
              : "";
            activeMetaEl.innerHTML = "\x3cspan class='badge'>" + escapeHtml(curApp.name) + " (" + escapeHtml(curApp.fileVersion || curApp.version || "") + ")\x3c/span>" +
              (curUnlocked
                ? ("\x3cspan class='badge badge-ok'>" + (state.apiKey ? "API INJECTED" : "PUBLIC MODE") + "\x3c/span>" + hHtml +
                   (isOwner() && state.adminMode ? ("\x3cspan class='badge badge-mod-lock'>" + (isModuleLocked(curApp.id) ? "MODULE LOCKED" : "ACTIVE EDIT TARGET") + "\x3c/span>") : ""))
                : getAccessBadgeHtml(curApp, false));
            activeMetaEl.classList.remove("hidden");
          }
        } else {
          activeMetaEl.innerHTML = "";
          activeMetaEl.classList.add("hidden");
        }
      }

      renderAppsDropdown();
      renderModuleLockStrip();

      var adminBtn = document.getElementById("adminToggleBtn");
      var adminBox = document.getElementById("adminWorkbench");
      var wlSummary = document.getElementById("adminWlSummary");
      if (adminBtn) {
        if (isOwner()) {
          adminBtn.classList.remove("hidden");
          adminBtn.textContent = "Admin / Build Mode: " + (state.adminMode ? "ON" : "OFF");
        } else {
          adminBtn.classList.add("hidden");
          state.adminMode = false;
        }
      }
      var showAdminUi = isOwner() && state.adminMode;
      var auditNavBtn = document.getElementById("navAuditBtn");
      var shellVerBtn = document.getElementById("shellVerBadge");
      var themeBiasSel = document.getElementById("gw2ThemeBiasSelect");
      var themeSel = document.getElementById("gw2ThemeSelect");
      if (auditNavBtn) auditNavBtn.classList.toggle("hidden", !showAdminUi);
      if (shellVerBtn) shellVerBtn.classList.toggle("hidden", !showAdminUi);
      if (themeBiasSel) themeBiasSel.classList.toggle("hidden", !showAdminUi);
      if (themeSel) themeSel.classList.toggle("hidden", !showAdminUi);
      if (adminBox) adminBox.classList.toggle("open", showAdminUi);
      if (wlSummary) {
        var pinCount = state.apps.filter(function (a) { return a.accessMode === "pin"; }).length;
        wlSummary.textContent = "Whitelist (" + state.whitelist.length + "): " + state.whitelist.join(", ") + " • PIN-Locked Apps: " + pinCount;
      }
    }

