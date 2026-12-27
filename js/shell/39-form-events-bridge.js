/* ============================================================================
   Tylex' GW2 App Depository - shell part 39 of 44: form-events-bridge
   Other listeners (mousedown, input, change, keys), debounced search, messages from module frames, footer.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 18564-18853.
   ============================================================================ */
    document.body.addEventListener("mousedown", function (ev) {
      var t = ev.target && ev.target.closest ? ev.target.closest('[data-action="all-search-pick-suggestion"]') : null;
      if (!t) return;
      ev.preventDefault();
      var pIdx = Number(t.getAttribute("data-search-idx") || -1);
      var picked = (state.allItemSearchResults || [])[pIdx];
      if (picked) {
        state.allItemSearchQuery = picked.name || "";
        state.allItemSearchDropdownOpen = false;
        state.allItemSearchResults = [picked];
        renderMainStage();
      }
    });

    var __searchDebounceTimer = 0;
    function scheduleDebouncedSearchRender() {
      if (__searchDebounceTimer) clearTimeout(__searchDebounceTimer);
      __searchDebounceTimer = setTimeout(function () {
        __searchDebounceTimer = 0;
        renderMainStage();
      }, 150);
    }

    document.body.addEventListener("input", function (ev) {
      if (ev.target && ev.target.id === "apiItemSearchInput") {
        state.itemSearch = ev.target.value || ""; scheduleDebouncedSearchRender(); return;
      }
      if (ev.target && ev.target.id === "etSearchInput") {
        state.eventTimers.search = ev.target.value || ""; scheduleDebouncedSearchRender(); return;
      }
      if (ev.target && ev.target.id === "psnaRecipeSearchInput") {
        state.psna.recipeSearch = ev.target.value || ""; scheduleDebouncedSearchRender(); return;
      }
      if (ev.target && ev.target.id === "festSearchInput") {
        state.festivals.search = ev.target.value || ""; scheduleDebouncedSearchRender(); return;
      }
      if (ev.target && ev.target.id === "blSalesSearchInput") {
        state.blSales.search = ev.target.value || ""; scheduleDebouncedSearchRender(); return;
      }
      if (ev.target && ev.target.id === "patchNotesSearchInput") {
        state.patchNotes.search = ev.target.value || ""; scheduleDebouncedSearchRender(); return;
      }
      if (ev.target && ev.target.id === "contactNameInput") { state.contactDraft.name = ev.target.value || ""; return; }
      if (ev.target && ev.target.id === "contactEmailInput") { state.contactDraft.email = ev.target.value || ""; return; }
      if (ev.target && ev.target.id === "contactGw2Input") { state.contactDraft.gw2User = ev.target.value || ""; return; }
      if (ev.target && ev.target.id === "contactMessageArea") { state.contactDraft.message = ev.target.value || ""; return; }
      if (ev.target && ev.target.hasAttribute("data-reply-for")) {
        var rKey = ev.target.getAttribute("data-reply-for") || "";
        if (!state.contactReplyDrafts || typeof state.contactReplyDrafts !== "object") state.contactReplyDrafts = Object.create(null);
        state.contactReplyDrafts[rKey] = ev.target.value || "";
        return;
      }
      if (ev.target && ev.target.id === "supportPayDateInput") { state.siteSupport.draftDate = ev.target.value || ""; return; }
      if (ev.target && ev.target.id === "supportPayTimeInput") { state.siteSupport.draftTime = ev.target.value || ""; return; }
      if (ev.target && ev.target.id === "supportPayAmountInput") { state.siteSupport.draftAmount = ev.target.value || ""; return; }
      if (ev.target && ev.target.id === "supportPayNoteInput") { state.siteSupport.draftNote = ev.target.value || ""; return; }

      if (ev.target && ev.target.id === "todoManualInput") {
        state.todo.manualTitle = ev.target.value || "";
      }
      if (ev.target && ev.target.id === "todoSearchInput") {
        state.todo.searchQuery = ev.target.value || "";
      }
      if (ev.target && ev.target.id === "allItemSearcherInput") {
        var nextQ = ev.target.value || "";
        state.allItemSearchQuery = nextQ;
        if (window.__allSearchDebounceTimer) {
          clearTimeout(window.__allSearchDebounceTimer);
          window.__allSearchDebounceTimer = null;
        }
        if (nextQ.trim().length >= 1) {
          window.__allSearchDebounceTimer = setTimeout(function () {
            window.__allSearchDebounceTimer = null;
            runAllItemSearch(state.allItemSearchQuery, false, { fromTyping: true });
          }, 140);
        } else {
          state.allItemSearchResults = [];
          state.allItemSearchDropdownOpen = false;
          renderMainStage();
        }
      }
    });

    document.body.addEventListener("change", function (ev) {
      if (ev.target && ev.target.id === "contactArchiveMonthSelect") { state.contactArchiveMonth = String(ev.target.value || ""); renderMainStage(); return; }
      if (ev.target && ev.target.id === "apiItemLocSelect") { state.itemLocationFilter = ev.target.value || "all"; renderMainStage(); return; }
      if (ev.target && ev.target.id === "apiItemGroupBySelect") { state.itemGroupBy = ev.target.value === "container" ? "container" : "category"; state.apiItemsCatToggles = Object.create(null); renderMainStage(); return; }
      if (ev.target && ev.target.id === "apiItemSortSelect") { applyApiSortMode(ev.target.value || "value"); return; }
      if (ev.target && ev.target.id === "apiQolHideZero") { state.itemHideZeroVal = Boolean(ev.target.checked); renderMainStage(); return; }
      if (ev.target && ev.target.id === "apiQolPricedOnly") { state.itemPricedOnly = Boolean(ev.target.checked); renderMainStage(); return; }
      if (ev.target && ev.target.id === "apiQolExoticPlus") { state.itemExoticPlusOnly = Boolean(ev.target.checked); renderMainStage(); return; }
      if (ev.target && ev.target.id === "apiQolMultiLoc") { state.itemMultiLocOnly = Boolean(ev.target.checked); renderMainStage(); return; }
      if (ev.target && ev.target.id === "apiQolBltcOnly") {
      if (ev.target && ev.target.id === "allSearchOwnedOnlyChk") {
        state.allSearchOwnedOnly = Boolean(ev.target.checked);
        renderMainStage();
        return;
      }
      if (ev.target && ev.target.id === "allSearchCraftableOnlyChk") {
        state.allSearchCraftableOnly = Boolean(ev.target.checked);
        renderMainStage();
        return;
      }
      if (ev.target && ev.target.id === "allSearchMapOnlyChk") {
        state.allSearchHasMapOnly = Boolean(ev.target.checked);
        renderMainStage();
        return;
      } state.itemBltcOnly = Boolean(ev.target.checked); renderMainStage(); return; }
      if (ev.target && ev.target.id === "allItemSearchCatSelect") {
        state.allItemSearchCategory = ev.target.value || "all";
        var curInp = document.getElementById("allItemSearcherInput");
        runAllItemSearch(curInp ? curInp.value : state.allItemSearchQuery, true, { fromTyping: false });
        return;
      }
      if (ev.target && ev.target.id === "gw2ThemeBiasSelect") {
        if (!isOwner() || !state.adminMode) return;
        shellReceivedTheme = null;
        state.themeBiasMode = ev.target.value || "auto";
        SafeStore.set("tylex_gw2_theme_bias", state.themeBiasMode);
        applyDynamicGw2ThemeAndBackground(true);
        showToast("Theme rotation mode set to " + (state.themeBiasMode === "auto" ? "Week-On / Week-Off" : (state.themeBiasMode === "expansion" ? "Expansion Bias" : "Season Bias")));
        return;
      }
      if (ev.target && ev.target.id === "acctSwitcherSelect") {
        var chosenAlt = ev.target.value || "";
        if (chosenAlt) switchToSavedAccountByName(chosenAlt);
        return;
      }
      if (ev.target && ev.target.id === "gw2ThemeSelect") {
        if (!isOwner() || !state.adminMode) return;
        shellReceivedTheme = null;
        var pickedTheme = ev.target.value || "auto";
        SafeStore.set("tylex_gw2_theme_override", pickedTheme);
        applyDynamicGw2ThemeAndBackground(true);
        showToast("Theme switched to " + (pickedTheme === "auto" ? ("Auto (" + ((state.activeThemeInfo && state.activeThemeInfo.label) || "Live") + ")") : ((state.activeThemeInfo && state.activeThemeInfo.label) || pickedTheme)));
        return;
      }
      if (ev.target && ev.target.id === "etCategorySelect") { state.eventTimers.categoryFilter = ev.target.value || "all"; renderMainStage(); return; }
      if (ev.target && ev.target.id === "etToggle12h") { state.eventTimers.use12h = Boolean(ev.target.checked); SafeStore.set("tylex_et_12h", state.eventTimers.use12h ? "1" : "0"); renderMainStage(); return; }
      if (ev.target && ev.target.id === "etToggleUtc") { state.eventTimers.useUtc = Boolean(ev.target.checked); SafeStore.set("tylex_et_utc", state.eventTimers.useUtc ? "1" : "0"); renderMainStage(); return; }
      if (ev.target && ev.target.id === "etToggleFest") { state.eventTimers.showFestivals = Boolean(ev.target.checked); SafeStore.set("tylex_et_fest", state.eventTimers.showFestivals ? "1" : "0"); renderMainStage(); return; }
      if (ev.target && ev.target.id === "psnaAutoCheckToggle") { state.psna.autoCheckOnCopy = Boolean(ev.target.checked); SafeStore.set("tylex_psna_autocopy", state.psna.autoCheckOnCopy ? "1" : "0"); return; }
      if (ev.target && ev.target.id === "psnaRecipeFilterSelect") { state.psna.recipeFilter = ev.target.value || "all"; renderMainStage(); return; }
      if (ev.target && ev.target.id === "psnaRecipeSortSelect") { state.psna.recipeSort = ev.target.value || "tp-desc"; renderMainStage(); return; }
      if (ev.target && ev.target.id === "festToggleUtc") {
        state.festivals.useUtc = Boolean(ev.target.checked);
        SafeStore.set("tylex_fest_utc", state.festivals.useUtc ? "1" : "0");
        renderMainStage();
        return;
      }
      if (ev.target && ev.target.id === "blSalesToggleUtc") {
        state.blSales.useUtc = Boolean(ev.target.checked);
        SafeStore.set("tylex_bl_sales_utc", state.blSales.useUtc ? "1" : "0");
        renderMainStage();
        return;
      }
      if (ev.target && ev.target.id === "contactKindSelect") { state.contactDraft.kind = ev.target.value || "Feature Request"; return; }
      if (ev.target && ev.target.id === "todoManualCat") {
        state.todo.manualCategory = ev.target.value || "General";
        return;
      }
      if (ev.target && ev.target.hasAttribute("data-daily-check-id")) {
        ev.stopPropagation();
        var dcid = ev.target.getAttribute("data-daily-check-id") || "";
        if (dcid) {
          setDailyTaskDoneToday(dcid, Boolean(ev.target.checked));
          renderMainStage();
        }
        return;
      }
            if (ev.target && ev.target.hasAttribute("data-todo-check-id")) {
        ev.stopPropagation();
        var cid = ev.target.getAttribute("data-todo-check-id") || "";
        var hitTodo = (state.todo.items || []).find(function (x) { return x && x.id === cid; });
        if (hitTodo) {
          hitTodo.done = Boolean(ev.target.checked);
          persistTodoItems();
          renderMainStage();
        }
        return;
      }
      if (ev.target && ev.target.hasAttribute("data-todo-use-owned-id")) {
        ev.stopPropagation();
        var uoid = ev.target.getAttribute("data-todo-use-owned-id") || "";
        var hitTodo2 = (state.todo.items || []).find(function (x) { return x && x.id === uoid; });
        if (hitTodo2) {
          hitTodo2.useOwnedMaterials = Boolean(ev.target.checked);
          persistTodoItems();
          renderMainStage();
        }
        return;
      }
      if (ev.target && ev.target.hasAttribute("data-spot-agent-idx")) {
        var spIdx = Number(ev.target.getAttribute("data-spot-agent-idx"));
        var spVal = ev.target.value || "";
        setPsnaSpottedRecipe(spIdx, spVal, "Manual");
        renderMainStage();
        if (spVal) showToast("Logged " + spVal + " for today!");
        return;
      }
      if (ev.target && ev.target.hasAttribute("data-access-idx")) {
        if (!isOwner()) return;
        var aIdx = Number(ev.target.getAttribute("data-access-idx"));
        var targetApp = state.apps[aIdx];
        if (targetApp) {
          targetApp.accessMode = ev.target.value || "public";
          saveApps(state.apps);
          renderAll();
          if (targetApp.accessMode === "pin" && !targetApp.pinHash) {
            openPinConfigModal(aIdx);
          } else {
            openWhitelistModal();
          }
        }
      }
    });

    document.body.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" && ev.target && ev.target.id === "todoManualInput") {
        ev.preventDefault();
        state.todo.manualTitle = ev.target.value || "";
        var addBtn = document.querySelector('[data-action="todo-add-manual"]');
        if (addBtn) addBtn.click();
        return;
      }
      if (ev.key === "Enter" && ev.target && ev.target.id === "todoSearchInput") {
        ev.preventDefault();
        state.todo.searchQuery = ev.target.value || "";
        searchWikiAndEfficiencyForTodo(state.todo.searchQuery);
        return;
      }
      if (ev.key === "Enter" && ev.target && ev.target.id === "appPinUnlockInput") {
        ev.preventDefault();
        handlePinSubmit(state.activeAppId);
      }
    });

    /* Owner Admin Shortcut (3-tap footer or Ctrl+Shift+M) */
    var footer = document.getElementById("depFooter");
    if (footer) {
      footer.addEventListener("click", function (ev) {
        if (ev && ev.target && ev.target.closest && ev.target.closest("button, a")) return;
        if (!isOwner()) return;
        state.footerTaps += 1;
        if (state.footerTimer) clearTimeout(state.footerTimer);
        state.footerTimer = setTimeout(function () { state.footerTaps = 0; }, 1200);
        if (state.footerTaps >= 3) { state.footerTaps = 0; state.adminMode = !state.adminMode; renderAll(); }
      });
    }
    document.addEventListener("keydown", function (ev) {
      if ((ev.ctrlKey || ev.metaKey) && String(ev.key).toLowerCase() === "k") {
        ev.preventDefault();
        openQuickJumpPaletteModal();
        return;
      }
      if (ev.ctrlKey && ev.shiftKey && String(ev.key).toUpperCase() === "M" && isOwner()) { state.adminMode = !state.adminMode; renderAll(); }
    });

    /* Parent / Child PostMessage Bridge (TYLEX_GW2_READY + TYLEX_APP_HEALTH) */
    window.addEventListener("message", function (ev) {
      var ctx = getActiveFrameSecurityContext(ev ? ev.source : null);
      if (!ev || !ctx || !ev.data || typeof ev.data !== "object") return;
      if (ctx.isTrusted && ctx.hasHttpOrigin && ev.origin !== ctx.origin) return;
      if (!ctx.isTrusted && ev.origin !== "null") return;
      if (ctx.isLocalFile && ev.origin !== "null") return;
      var frame = ctx.frame;
      if (ev.data.type === "TYLEX_GW2_ROUTE_SYNC") {
        var syncKeys = Object.keys(ev.data).sort();
        if (ctx.appId !== "fishing-tracker-full" || !ctx.isTrusted ||
            syncKeys.length !== 4 || syncKeys[0] !== "module" || syncKeys[1] !== "openInteractableMap" ||
            syncKeys[2] !== "payload" || syncKeys[3] !== "type" ||
            ev.data.module !== "fishing-tracker" || typeof ev.data.openInteractableMap !== "boolean" ||
            !ev.data.payload || typeof ev.data.payload !== "object" || Array.isArray(ev.data.payload)) return;
        setPendingAtlasFishingRoutePayload(ev.data.openInteractableMap ? ev.data.payload : null);
        return;
      }
      if (ev.data.type === "TYLEX_GW2_OPEN_MODULE") {
        var openKeys = Object.keys(ev.data).sort();
        if (ctx.appId !== "fishing-tracker-full" || !ctx.isTrusted ||
            openKeys.length !== 5 || openKeys[0] !== "label" || openKeys[1] !== "source" ||
            openKeys[2] !== "target" || openKeys[3] !== "type" || openKeys[4] !== "waypoint" ||
            ev.data.source !== "fishing-tracker" || ev.data.target !== "tyria-interactive-map") return;
        var focusWaypoint = isSafeAtlasWaypoint(ev.data.waypoint) ? ev.data.waypoint : "";
        var focusLabel = typeof ev.data.label === "string" && ev.data.label.trim() && ev.data.label.length <= 80
          ? ev.data.label.trim()
          : "Fishing waypoint";
        var routePayload = takePendingAtlasFishingRoutePayload();
        if (routePayload) navigateToAtlas(focusWaypoint, focusLabel, "Fishing Tracker", routePayload);
        else navigateToAtlas(focusWaypoint, focusLabel, "Fishing Tracker");
        return;
      }
      if (ev.data.type === "TYLEX_GW2_READY") {
        injectApiKeyIntoActiveIframe();
        dispatchPendingDeepLink();
        return;
      }
      if (ev.data.type === "TYLEX_GW2_REQUEST_DATA") {
        sendSharedDataResponseToChild(ev.source, ev.data.requestId || "");
        return;
      }
      if (ev.data.type === "TYLEX_GW2_DEEP_LINK_ACK") {
        state.pendingDeepLink = null;
        return;
      }
      if (ev.data.type === "TYLEX_APP_HEALTH") {
        var activeId = frame.getAttribute("data-app-id") || state.activeAppId;
        state.childHealth[activeId] = {
          ok: ev.data.ok !== false,
          status: String(ev.data.status || (ev.data.ok !== false ? "OK" : "WARN")),
          version: String(ev.data.version || ""),
          warnings: Array.isArray(ev.data.warnings) ? ev.data.warnings : [],
          ts: new Date().toLocaleTimeString()
        };
        renderChrome();
      }
    });

