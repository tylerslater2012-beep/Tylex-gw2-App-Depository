/* Cross-window shell controls. The bridge loads after the shell has booted. */
    var shellSyncApplying = false;
    var shellSyncLastNavigation = "";
    var shellSyncLastTheme = "";
    var shellReceivedTheme = null;
    var shellSyncReady = false;
    var shellAccountRevision = 0;
    var shellSyncEmbedded = window.self !== window.top;
    var shellParentWindow = null;
    var shellMainSenderId = "";
    try {
      if (!shellSyncEmbedded && window.opener && window.opener.location.origin === window.location.origin) shellParentWindow = window.opener;
    } catch (e) {}
    var shellSyncPopup = !shellSyncEmbedded && new URL(window.location.href).searchParams.get("tylex_sync_popup") === "1";
    var shellSyncPeers = Object.create(null);
    var shellPopoutWindow = null;
    var shellPopoutFollowKey = "";
    var shellFollowKey = "";
    if (shellSyncPopup) {
      try {
        var followId = new URL(window.location.href).searchParams.get("tylex_sync_window") || "";
        if (/^[0-9a-f]{32}$/.test(followId)) shellFollowKey = "tylex_shell_follow_" + followId;
      } catch (e) {}
    }
    var shellSyncTabs = {
      "api-page": ["overview", "characters", "guilds", "pvp", "achievements", "wallet", "wardrobe", "miniatures", "mounts", "dyes", "recipes", "pvp-heroes", "mailcarriers", "outfits", "finishers", "homestead", "gliders", "novelties", "skiffs", "emotes", "jadebots", "fishing", "upgrades", "relics", "items", "currencies", "inspector"],
      "psna-page": ["agents", "spotted", "mbrp", "rift", "recipes"],
      "todo-page": ["list", "crafter-bridge"]
    };
    var shellSyncActions = {
      "home": "go-home", "api-page": "go-api-page", "events-page": "go-events-page",
      "psna-page": "go-psna-page", "festivals-page": "go-festivals-page",
      "bl-sales-page": "go-bl-sales-page", "patch-notes-page": "go-patch-notes-page",
      "item-search-page": "go-item-search-page", "todo-page": "go-todo-page",
      "daily-tasks-page": "go-daily-tasks-page", "contact-page": "go-contact-page",
      "support-page": "go-support-page", "apps-home": "go-apps-home"
    };

    function shellSyncBridge() {
      var bridge = window.TylexAI;
      return bridge && typeof bridge.broadcast === "function" && typeof bridge.onSync === "function" ? bridge : null;
    }

    function shellNavigationSnapshot() {
      var view = state.viewMode;
      if (view !== "app-page" && !Object.prototype.hasOwnProperty.call(shellSyncActions, view)) return null;
      if (view !== "app-page" && ["home", "api", "events", "psna", "festivals", "bltc", "patchnotes", "daily", "search"].indexOf(VIEW_TO_HASH[view]) === -1) return null;
      var app = view === "app-page" ? state.apps.find(function (item) { return item.id === state.activeAppId; }) : null;
      if (view === "app-page" && (!app || !/^[a-z0-9][a-z0-9_-]{0,63}$/i.test(app.id))) return null;
      var tab = view === "api-page" ? state.apiSubTab : view === "psna-page" ? state.psna.subTab : view === "todo-page" ? state.todo.subTab : "";
      var tabs = shellSyncTabs[view];
      var payload = { target: app ? "app:" + app.id : VIEW_TO_HASH[view] };
      if (tabs && tabs.indexOf(tab) !== -1) payload.subTab = tab;
      return payload;
    }

    function sendShellNavigation(explicit) {
      var bridge = shellSyncBridge();
      var snapshot = shellNavigationSnapshot();
      if (bridge && snapshot && !shellSyncPopup && shellPopoutWindow && !shellPopoutWindow.closed) {
        if (explicit !== false) snapshot.explicit = true;
        bridge.broadcast("NAV_SWITCH", snapshot);
      }
      else if (explicit !== false) showToast("No second screen is available for this view.");
    }

    function noteShellNavigation() {
      var snapshot = shellNavigationSnapshot();
      if (!snapshot) return;
      var signature = JSON.stringify(snapshot);
      if (signature === shellSyncLastNavigation) return;
      shellSyncLastNavigation = signature;
      var bridge = shellSyncBridge();
      var following = shellPopoutWindow && !shellPopoutWindow.closed && bridge && typeof bridge.getOwnedSyncPopout === "function" && Object.keys(shellSyncPeers).some(function (id) { return bridge.getOwnedSyncPopout(id) === shellPopoutWindow && shellSyncPeers[id].role === "popout" && shellSyncPeers[id].label === "follow-on"; });
      if (shellSyncReady && !shellSyncApplying && !shellSyncPopup && following) sendShellNavigation(false);
    }

    function shellSyncClick(action, attribute, value) {
      var button = document.createElement("button");
      if (action) button.setAttribute("data-action", action);
      if (attribute) button.setAttribute(attribute, String(value));
      button.hidden = true;
      document.body.appendChild(button);
      button.click();
      button.remove();
    }

    function applyShellNavigation(data) {
      var appMatch = /^app:([a-z0-9][a-z0-9_-]{0,63})$/i.exec(data.target);
      var view = appMatch ? "app-page" : HASH_TO_VIEW[data.target];
      var appIndex = appMatch ? state.apps.findIndex(function (item) { return item.id === appMatch[1]; }) : -1;
      var action = shellSyncActions[view];
      if (appMatch) {
        if (appIndex === -1) return;
        action = "open-app";
      } else if (!action) return;
      var tabs = shellSyncTabs[view];
      var tab = tabs && tabs.indexOf(data.subTab) !== -1 ? data.subTab : null;
      shellSyncApplying = true;
      try {
        shellSyncClick(action, appMatch ? "data-idx" : null, appIndex);
        if (tab && view === "api-page") shellSyncClick("", "data-api-tab", tab);
        if (tab && view === "psna-page") shellSyncClick("psna-switch-tab", "data-psna-tab", tab);
        if (tab && view === "todo-page") shellSyncClick("todo-switch-tab", "data-todo-tab", tab);
      } finally {
        noteShellNavigation();
        shellSyncApplying = false;
      }
    }

    function openShellPopout() {
      var bridge = shellSyncBridge();
      if (shellSyncEmbedded || !bridge || typeof bridge.openInNewScreen !== "function") {
        showToast("Window synchronization is not ready.");
        return;
      }
      if (shellPopoutWindow && !shellPopoutWindow.closed) {
        try { shellPopoutWindow.focus(); } catch (e) {}
        return;
      }
      shellSyncPeers = Object.create(null);
      var url = new URL(window.location.href);
      url.search = "";
      url.searchParams.set("tylex_sync_popup", "1");
      try {
        var randomBytes = new Uint8Array(16);
        window.crypto.getRandomValues(randomBytes);
        url.searchParams.set("tylex_sync_window", Array.prototype.map.call(randomBytes, function (n) { return ("0" + n.toString(16)).slice(-2); }).join(""));
      } catch (e2) {
        showToast("A secure pop-out identifier could not be created.");
        return;
      }
      var win = bridge.openInNewScreen(url.href, "tylex_depository_popout", { shellSync: true });
      if (!win) showToast("The pop-out was blocked. Allow pop-ups and try again.");
      else {
        shellPopoutWindow = win;
        shellPopoutFollowKey = "tylex_shell_follow_" + url.searchParams.get("tylex_sync_window");
        updateShellWindowControls();
      }
    }

    function toggleShellFollow() {
      var bridge = shellSyncBridge();
      if (!bridge || typeof bridge.setSyncFollow !== "function") {
        showToast("Window synchronization is not ready.");
        return;
      }
      bridge.setSyncFollow(!bridge.isSyncFollowing());
      if (shellFollowKey) SafeStore.set(shellFollowKey, bridge.isSyncFollowing() ? "1" : "0");
      announceShellRole();
      var button = document.getElementById("shellFollowBtn");
      if (button) {
        button.textContent = bridge.isSyncFollowing() ? "Follow: On" : "Follow: Off";
        button.setAttribute("aria-pressed", bridge.isSyncFollowing() ? "true" : "false");
      }
    }

    function shellBackToMain() {
      var bridge = shellSyncBridge();
      var snapshot = shellNavigationSnapshot();
      var hasMain = shellParentWindow && !shellParentWindow.closed;
      if (!hasMain) hasMain = Object.keys(shellSyncPeers).some(function (id) { return shellSyncPeers[id].role === "main"; });
      if (!bridge || !hasMain || !snapshot) {
        showToast("The main window or this view is unavailable.");
        updateShellWindowControls();
        return;
      }
      bridge.broadcast("NAV_SWITCH", snapshot);
      try { if (shellParentWindow) shellParentWindow.focus(); } catch (e) {}
    }

    function updateShellWindowControls() {
      var bridge = shellSyncBridge();
      var openerId = shellSyncPopup && bridge && typeof bridge.getSyncOpenerId === "function" ? bridge.getSyncOpenerId() : "";
      if (openerId && openerId !== shellMainSenderId) {
        shellMainSenderId = openerId;
        shellSyncPeers = Object.create(null);
        announceShellRole();
      }
      if (shellPopoutWindow && shellPopoutWindow.closed) {
        if (shellPopoutFollowKey) SafeStore.remove(shellPopoutFollowKey);
        shellPopoutWindow = null;
        shellPopoutFollowKey = "";
        shellSyncPeers = Object.create(null);
      }
      var mainAvailable = shellSyncPopup && ((shellParentWindow && !shellParentWindow.closed) ||
        Object.keys(shellSyncPeers).some(function (id) { return shellSyncPeers[id].role === "main"; }));
      var popoutAvailable = !shellSyncPopup && shellPopoutWindow && !shellPopoutWindow.closed;
      var followButton = document.getElementById("shellFollowBtn");
      var sendButton = document.getElementById("shellSendViewBtn");
      var backButton = document.getElementById("shellBackBtn");
      if (followButton) followButton.classList.toggle("hidden", shellSyncEmbedded || !mainAvailable);
      if (backButton) backButton.classList.toggle("hidden", shellSyncEmbedded || !mainAvailable);
      if (sendButton) sendButton.classList.toggle("hidden", shellSyncEmbedded || !popoutAvailable);
    }

    function initShellSync(attempt) {
      if (shellSyncEmbedded) return;
      var bridge = shellSyncBridge();
      if (!bridge || typeof bridge.isSyncFollowing !== "function") {
        if (attempt !== 300) setTimeout(function () { initShellSync(attempt + 1); }, 100);
        return;
      }
      bridge.onSync(function (event) {
        var type = event.type;
        var data = event.payload;
        var openerId = shellSyncPopup && typeof bridge.getSyncOpenerId === "function"
          ? bridge.getSyncOpenerId()
          : "";
        if (shellSyncPopup && (!openerId || event.from !== openerId)) return;
        if (shellSyncPopup && openerId !== shellMainSenderId) {
          shellMainSenderId = openerId;
          shellSyncPeers = Object.create(null);
          announceShellRole();
        }
        if (type === "WINDOW_ROLE") {
          var ownedPopout = !shellSyncPopup && data.role === "popout" && typeof bridge.getOwnedSyncPopout === "function"
            ? bridge.getOwnedSyncPopout(event.from) : null;
          var restored = ownedPopout && !shellPopoutWindow;
          if (restored) {
            shellPopoutWindow = ownedPopout;
            try {
              var restoredId = new URL(ownedPopout.location.href).searchParams.get("tylex_sync_window") || "";
              if (/^[0-9a-f]{32}$/.test(restoredId)) shellPopoutFollowKey = "tylex_shell_follow_" + restoredId;
            } catch (e) {}
            updateShellWindowControls();
          }
          var isNew = !shellSyncPeers[event.from];
          shellSyncPeers[event.from] = data;
          if (isNew || restored) {
            announceShellRole();
            if (!shellSyncPopup && data.role === "popout") {
              shellSyncLastTheme = "";
              noteShellTheme();
            }
          }
        }
        if (type === "NAV_SWITCH" && shellSyncPeers[event.from] &&
            (shellSyncPopup
              ? event.from === shellMainSenderId && shellSyncPeers[event.from].role === "main" &&
                (data.explicit === true || bridge.isSyncFollowing())
              : shellSyncPeers[event.from].role === "popout" && typeof bridge.getOwnedSyncPopout === "function" &&
                Boolean(bridge.getOwnedSyncPopout(event.from)))) applyShellNavigation(data);
        if (type === "API_KEY_SYNC") applyShellAccountChange(data);
        if (type === "THEME_SYNC") applyShellTheme(data);
      });
      if (shellSyncPopup && shellFollowKey) bridge.setSyncFollow(SafeStore.get(shellFollowKey) === "1");
      var followButton = document.getElementById("shellFollowBtn");
      if (followButton) {
        followButton.textContent = bridge.isSyncFollowing() ? "Follow: On" : "Follow: Off";
        followButton.setAttribute("aria-pressed", bridge.isSyncFollowing() ? "true" : "false");
      }
      updateShellWindowControls();
      setInterval(updateShellWindowControls, 1000);
      shellSyncReady = true;
      announceShellRole();
      noteShellNavigation();
      noteShellTheme();
    }

    function announceShellRole() {
      var bridge = shellSyncBridge();
      if (bridge) bridge.broadcast("WINDOW_ROLE", {
        role: shellSyncPopup ? "popout" : "main",
        label: shellSyncPopup ? (bridge.isSyncFollowing() ? "follow-on" : "follow-off") : "main"
      });
    }

    function noteShellTheme() {
      var theme = state.activeThemeInfo && state.activeThemeInfo.key;
      var mode = state.themeBiasMode || "auto";
      var scenic = document.getElementById("gw2ScenicBackdrop");
      var opacity = scenic ? Number(window.getComputedStyle(scenic).opacity) : 1;
      var signature = theme + ":" + mode + ":" + opacity;
      if (signature === shellSyncLastTheme) return;
      shellSyncLastTheme = signature;
      var bridge = shellSyncBridge();
      if (shellSyncReady && !shellSyncApplying && bridge && theme && isFinite(opacity)) {
        bridge.broadcast("THEME_SYNC", { theme: theme, mode: mode, bgOpacity: opacity });
      }
    }

    function applyShellTheme(data) {
      var theme = GW2_DYNAMIC_THEMES[data.theme];
      var bias = data.mode;
      if (!theme || !bias) return;
      shellSyncApplying = true;
      try {
        state.themeBiasMode = bias;
        shellReceivedTheme = theme;
        var scenic = document.getElementById("gw2ScenicBackdrop");
        if (scenic && typeof data.bgOpacity === "number") scenic.style.opacity = String(data.bgOpacity);
        applyDynamicGw2ThemeAndBackground(true, theme);
      } finally {
        shellSyncApplying = false;
      }
    }

    function notifyShellAccount(wiped) {
      shellAccountRevision += 1;
      state.apiSyncing = false;
      var bridge = shellSyncBridge();
      if (bridge) bridge.broadcast("API_KEY_SYNC", { updatedAt: Date.now(), cleared: Boolean(wiped) });
    }

    function applyShellAccountChange(data) {
      shellAccountRevision += 1;
      var wiped = SafeStore.get("tylex_gw2_key_wiped_v1") === "1";
      var key = wiped ? "" : String(SafeStore.get("tylex_gw2_api_key") || SafeStore.get("gw2_api_key") || "").trim();
      state.apiKey = TOKEN_RE.test(key) ? key : "";
      state.account = null; state.tokenInfo = null; state.wallet = []; state.characters = [];
      state.characterInventories = []; state.sharedInventory = []; state.bankItems = []; state.materialItems = [];
      state.deliveryItems = []; state.deliveryCoins = 0; state.bltcCurrentSells = []; state.bltcCurrentBuys = [];
      state.legendaryArmory = []; state.accountAchievements = []; state.accountRecipesMap = Object.create(null);
      state.accountRecipesLoaded = false; state.accountRecipesScopeMissing = false;
      state.adminMode = false; state.apiSyncing = false; state.lastDeepSyncAt = 0; state.pinErrorMsg = "";
      if (wiped || (data.cleared && !state.apiKey)) state.savedAccounts = [];
      homeQolState.wizardsVault.daily = null; homeQolState.wizardsVault.weekly = null; homeQolState.wizardsVault.special = null;
      homeQolState.dailyCrafting.craftedIds = []; homeQolState.dailyWorldBosses = []; homeQolState.dailyMapChests = [];
      invalidateAccountInventoryCache();
      invalidateChromeCache();
      renderAll(true);
      injectApiKeyIntoActiveIframe();
      if (state.apiKey) syncBuildAndAccount(true);
    }

    initShellSync(0);
