/* ============================================================================
   Tylex' GW2 App Depository - shell part 38 of 44: click-actions
   The one click handler for every data-action button (a single long function).
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 16938-18563.
   ============================================================================ */
    /* Global Click Delegation */
    document.body.addEventListener("click", function (ev) {
      var target = ev.target;
      var apiTabEl = target && target.closest ? target.closest("[data-api-tab]") : null;
      if (apiTabEl) { state.apiSubTab = apiTabEl.getAttribute("data-api-tab") || "items"; renderMainStage(); return; }
      var apiSortEl = target && target.closest ? target.closest("[data-api-sort]") : null;
      if (apiSortEl) { applyApiSortMode(apiSortEl.getAttribute("data-api-sort") || "value"); return; }
      var el = target && target.closest ? target.closest("[data-action]") : null;
      if (!el) { if (appsWrap && !appsWrap.contains(target)) (document.getElementById("appsDdWrap") || { classList: { remove: function () {} } }).classList.remove("open"); return; }

      if (el.tagName === "A" && el.getAttribute("href")) {
        if (ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) {
          return;
        }
        ev.preventDefault();
      }
      var act = el.getAttribute("data-action");
      if (act === "open-shell-popout") { openShellPopout(); return; }
      if (act === "send-shell-view") { sendShellNavigation(); return; }
      if (act === "toggle-shell-follow") { toggleShellFollow(); return; }
      if (act === "shell-back-to-main") { shellBackToMain(); return; }
      var idx = Number(el.getAttribute("data-idx"));
      if (act === "go-apps-home" && state.suppressClick) { state.suppressClick = false; return; }
      if (act === "close-modal") { closeModal(); return; }
      if (act === "et-toggle-soon") { state.etSoonOnly = !state.etSoonOnly; renderMainStage(); return; }
      if (act === "et-toggle-hide-passed") { state.etHidePassed = !state.etHidePassed; SafeStore.set("tylex_et_hide_passed_v1", state.etHidePassed ? "1" : "0"); renderMainStage(); return; }
      if (act === "psna-toggle-hide-visited") { state.psnaHideVisited = !state.psnaHideVisited; SafeStore.set("tylex_psna_hide_visited_v1", state.psnaHideVisited ? "1" : "0"); renderMainStage(); return; }
      if (act === "psna-toggle-needed-only") { state.psnaNeededOnly = !state.psnaNeededOnly; renderMainStage(); return; }
      if (act === "fest-toggle-history-hide") { state.festHideHistory = !state.festHideHistory; SafeStore.set("tylex_fest_hide_hist_v1", state.festHideHistory ? "1" : "0"); renderMainStage(); return; }
      if (act === "bl-toggle-active-only") { state.blActiveOnly = !state.blActiveOnly; renderMainStage(); return; }
      if (act === "go-home") { navigateToView("home"); return; }
      if (act === "open-quick-jump") { openQuickJumpPaletteModal(); return; }
      if (act === "qj-nav") {
        var qjA = el.getAttribute("data-qj-act") || "go-home";
        closeModal();
        if (qjA === "go-home") navigateToView("home");
        else if (qjA === "go-todo-page") navigateToView("todo-page");
        else if (qjA === "go-item-search-page") navigateToView("item-search-page");
        else if (qjA === "go-daily-tasks-page") navigateToView("daily-tasks-page");
        else if (qjA === "go-api-page") navigateToView("api-page");
        else if (qjA === "go-events-page") navigateToView("events-page");
        else if (qjA === "go-psna-page") navigateToView("psna-page");
        else if (qjA === "go-festivals-page") navigateToView("festivals-page");
        else if (qjA === "go-bl-sales-page") navigateToView("bl-sales-page");
        else if (qjA === "go-patch-notes-page") navigateToView("patch-notes-page");
        else if (qjA === "go-apps-home") navigateToView("apps-home");
        return;
      }
      if (act === "qj-app") {
        closeModal();
        openAppByIndex(idx);
        return;
      }
      if (act === "qj-search-now") {
        var qjInp = document.getElementById("qjUniversalSearchInput");
        var qjVal = qjInp ? qjInp.value.trim() : "";
        closeModal();
        state.allItemSearchQuery = qjVal;
        navigateToView("item-search-page");
        if (qjVal) runAllItemSearch(qjVal, true, { fromTyping: false });
        return;
      }
      if (act === "open-batch-attach-modal") { openBatchAttachModulesModal(); return; }
      if (act === "batch-pick-files") {
        var bInp = document.getElementById("batchModuleFilesInput");
        if (bInp) bInp.click();
        return;
      }
      if (act === "dismiss-guest-card") {
        state.guestCardDismissed = true;
        SafeStore.set("tylex_v2_guest_card_dismissed", "1");
        renderMainStage();
        return;
      }
      if (act === "home-jump-bltc-undercut") {
        state.apiSubTab = "items";
        state.itemLocationFilter = "delivery";
        state.itemBltcOnly = true;
        state.itemSearch = "";
        navigateToView("api-page");
        showToast("Showing active Black Lion Trading Post listings & undercuts.");
        return;
      }
      if (act === "home-wv-toggle") {
        homeQolState.wvDrawerOpen = !homeQolState.wvDrawerOpen;
        renderMainStage();
        return;
      }
      if (act === "home-wv-tab") {
        var nextWvTab = el.getAttribute("data-wv-tab") || "daily";
        homeQolState.wvDrawerTab = nextWvTab;
        homeQolState.wvDrawerOpen = true;
        renderMainStage();
        return;
      }
      if (act === "open-legal-credits-modal") {
        openLegalCreditsModal();
        return;
      }
      if (act === "open-accounts-modal") {
        openManageAccountsModal();
        return;
      }
      if (act === "acct-switch-idx") {
        var swAcc = state.savedAccounts && state.savedAccounts[idx];
        closeModal();
        if (swAcc && swAcc.name) switchToSavedAccountByName(swAcc.name);
        return;
      }
      if (act === "acct-remove-idx") {
        var rmAcc = state.savedAccounts && state.savedAccounts[idx];
        if (!rmAcc) return;
        var removedName = rmAcc.name;
        state.savedAccounts = state.savedAccounts.filter(function (x, i) { return i !== idx; });
        persistSavedAccounts();
        invalidateChromeCache();
        renderChrome(true);
        openManageAccountsModal();
        showToast("Removed " + removedName + " from local alt switcher.");
        return;
      }
      if (act === "acct-add-alt-key") {
        var altInp = document.getElementById("altAccountKeyInput");
        var altKv = altInp ? altInp.value.trim() : "";
        if (!TOKEN_RE.test(altKv)) { showToast("Please enter a valid 72-character GW2 API key."); return; }
        state.apiKey = altKv;
        SafeStore.remove("tylex_gw2_key_wiped_v1");
        SafeStore.set("tylex_gw2_api_key", altKv);
        SafeStore.set("gw2_api_key", altKv);
        saveKeyIndexedDb(altKv);
        notifyShellAccount(false);
        closeModal();
        syncBuildAndAccount(true);
        showToast("Syncing alt account key...");
        return;
      }
      if (act === "home-toggle-eff-row") {
        var rLbl = el.getAttribute("data-eff-row") || "";
        homeQolState.expandedEffRow = (homeQolState.expandedEffRow === rLbl) ? "" : rLbl;
        renderMainStage();
        return;
      }
      if (act === "home-jump-char") {
        var cNm = el.getAttribute("data-char-name") || "";
        state.apiSubTab = "items";
        state.itemSearch = cNm;
        state.itemLocationFilter = "all";
        navigateToView("api-page");
        return;
      }
      if (act === "inspect-ach") {
        var achIdNum = Number(el.getAttribute("data-ach-id") || 0);
        if (achIdNum > 0) handleInspectAchievement(achIdNum);
        return;
      }
      if (act === "psna-copy-remaining-home") {
        var remTxt = buildPsnaWaypointCopyText("remaining");
        if (remTxt) {
          copyTextToClipboard(remTxt, "Copied remaining PSNA waypoints!");
        } else if (!state.psna.data) {
          navigateToView("psna-page");
        } else {
          showToast("All 6 PSNA agents already marked visited today!");
        }
        return;
      }
      if (act === "all-item-search-run") {
        var inpS = document.getElementById("allItemSearcherInput");
        runAllItemSearch(inpS ? inpS.value : state.allItemSearchQuery, true);
        return;
      }
      if (act === "all-item-search-clear") {
        state.allItemSearchQuery = "";
        state.allItemSearchCategory = "all";
        state.allItemSearchResults = [];
        state.allItemSearchLastQuery = "";
        state.allItemSearchDropdownOpen = false;
        state.allItemSearchSuggestIndex = -1;
        renderMainStage();
        return;
      }
      if (act === "all-search-pick-cat") {
        state.allItemSearchCategory = el.getAttribute("data-search-cat") || "all";
        var inpCat = document.getElementById("allItemSearcherInput");
        runAllItemSearch(inpCat ? inpCat.value : state.allItemSearchQuery, true, { fromTyping: false });
        return;
      }
      if (act === "all-search-pick-suggestion") {
        var pIdx = Number(el.getAttribute("data-search-idx") || -1);
        var picked = (state.allItemSearchResults || [])[pIdx];
        if (picked) {
          state.allItemSearchQuery = picked.name || "";
          state.allItemSearchDropdownOpen = false;
          state.allItemSearchResults = [picked];
          renderMainStage();
        }
        return;
      }
      if (act === "all-search-show-map") {
        handleShowSearchResultOnMap(Number(el.getAttribute("data-search-idx") || -1));
        return;
      }
      if (act === "all-search-open-app") {
        var searchAppId = el.getAttribute("data-app-id") || "";
        var searchApp = (Array.isArray(state.apps) ? state.apps : []).find(function (a) { return a && a.id === searchAppId; });
        if (searchApp) {
          state.activeAppId = searchApp.id;
          state.viewMode = "app-page";
          state.pinErrorMsg = "";
          var searchAppDd = document.getElementById("appsDdWrap");
          if (searchAppDd) searchAppDd.classList.remove("open");
          renderAll();
        }
        return;
      }
      if (act === "all-search-craft") {
        handleOpenItemInCrafter(Number(el.getAttribute("data-item-id") || 0), el.getAttribute("data-item-name") || "", 1);
        return;
      }
      if (act === "todo-switch-tab") {
        state.todo.subTab = el.getAttribute("data-todo-tab") || "list";
        renderMainStage();
        return;
      }
      if (act === "all-search-add-todo") {
        var sIdx = Number(el.getAttribute("data-search-idx") || -1);
        var cand = (state.allItemSearchResults || [])[sIdx];
        if (cand) addSearchedItemToTodo(cand.id, cand.name, cand.icon, cand.wikiUrl);
        return;
      }
      if (act === "go-api-page") { navigateToView("api-page"); return; }
      if (act === "go-events-page") {
        state.viewMode = "events-page"; state.pinErrorMsg = ""; (document.getElementById("appsDdWrap") || { classList: { remove: function () {} } }).classList.remove("open"); renderAll();
        if (!state.eventTimers.data || (Date.now() - state.eventTimers.lastFetchedAt) >= AUDIT_INTERVAL_MS) syncWikiEventTimers(false);
        return;
      }
      if (act === "sync-event-timers") { syncWikiEventTimers(true); return; }
      if (act === "et-shift") {
        var delta = Number(el.getAttribute("data-shift"));
        state.eventTimers.offsetMin = delta === 0 ? 0 : (state.eventTimers.offsetMin + delta);
        renderMainStage();
        return;
      }
      if (act === "et-hide-row") {
        var hk = el.getAttribute("data-et-key");
        if (hk && state.eventTimers.hiddenKeys.indexOf(hk) === -1) {
          state.eventTimers.hiddenKeys.push(hk);
          SafeStore.set("tylex_et_hidden_v1", JSON.stringify(state.eventTimers.hiddenKeys));
          renderMainStage();
        }
        return;
      }
      if (act === "et-reset-hidden") {
        state.eventTimers.hiddenKeys = [];
        SafeStore.set("tylex_et_hidden_v1", "[]");
        renderMainStage();
        showToast("Restored all hidden Event Timer rows.");
        return;
      }
      if (act === "copy-et-wp") {
        var wpTxt = el.getAttribute("data-wp") || "";
        var wpLbl = el.getAttribute("data-wp-label") || "Event";
        if (wpTxt) copyTextWithFallback(wpTxt, null, "Copied " + wpTxt + " (" + wpLbl + ")!");
        return;
      }
      if (act === "et-seg-click") {
        openEventSegmentModal(el.getAttribute("data-et-key"), el.getAttribute("data-et-r"), Number(el.getAttribute("data-et-s")), Number(el.getAttribute("data-et-e")));
        return;
      }
      if (act === "go-psna-page") {
        state.viewMode = "psna-page"; state.pinErrorMsg = ""; (document.getElementById("appsDdWrap") || { classList: { remove: function () {} } }).classList.remove("open"); renderAll();
        if (!state.psna.data || (Date.now() - state.psna.lastFetchedAt) >= AUDIT_INTERVAL_MS) syncWikiPsnaData(false);
        else if (0 >= state.psna.recipesResolvedCount || (!state.accountRecipesLoaded && TOKEN_RE.test((state.apiKey || "").trim()))) hydratePsnaRecipesLive(false);
        return;
      }
      if (act === "sync-psna") { syncWikiPsnaData(true); return; }
            if (act === "go-item-search-page") {
        navigateToView("item-search-page");
        return;
      }
      if (act === "go-todo-page") {
        state.viewMode = "todo-page"; state.pinErrorMsg = ""; (document.getElementById("appsDdWrap") || { classList: { remove: function () {} } }).classList.remove("open"); renderAll();
        bindTodoToSyncedAccount();
        autoSyncTodoWithAccount();
        return;
      }
      if (act === "go-daily-tasks-page") {
        state.viewMode = "daily-tasks-page"; state.pinErrorMsg = ""; (document.getElementById("appsDdWrap") || { classList: { remove: function () {} } }).classList.remove("open"); renderAll();
        syncDailyTasksFromWikiAndApi(false);
        return;
      }
      if (act === "todo-add-manual") {
        var mTitle = (state.todo.manualTitle || "").trim();
        if (!mTitle) { showToast("Enter a to do item first."); return; }
        var newItem = {
          id: "todo-" + Date.now() + "-" + Math.floor(Math.random() * 10000),
          title: mTitle,
          category: state.todo.manualCategory || "General",
          done: false,
          notes: state.todo.manualNotes || "",
          itemId: 0,
          icon: "",
          wikiTitle: mTitle.replace(/\s+/g, "_"),
          wikiUrl: buildWikiPageUrl(mTitle),
          effUrl: buildGw2EfficiencySearchUrl(mTitle),
          subtasks: []
        };
        state.todo.items.unshift(newItem);
        state.todo.manualTitle = "";
        persistTodoItems();
        renderMainStage();
        hydrateTodoDetailsFromWikiAndApi(newItem).then(function () { persistTodoItems(); renderMainStage(); });
        showToast("Added \x22" + mTitle + "\x22 to your To Do List!");
        return;
      }
      if (act === "todo-search-wiki") {
        searchWikiAndEfficiencyForTodo(state.todo.searchQuery);
        return;
      }
      if (act === "todo-clear-search") {
        state.todo.searchQuery = "";
        state.todo.candidates = [];
        state.todo.searchError = "";
        renderMainStage();
        return;
      }
      if (act === "todo-pick-candidate") {
        var cIdx = Number(el.getAttribute("data-cand-idx") || -1);
        var cand = state.todo.candidates[cIdx];
        if (!cand) return;
        var rawPrefix = (state.todo.searchQuery || "").trim();
        var dispTitle = (/^(?:complete|craft|obtain|collect|farm|get|unlock|make)\s+/i.test(rawPrefix) && rawPrefix.length > cand.name.length)
          ? rawPrefix
          : cand.name;
        var pickedItem = {
          id: "todo-" + Date.now() + "-" + Math.floor(Math.random() * 10000),
          title: dispTitle,
          category: inferTodoCategoryFromQuery(rawPrefix || cand.name),
          done: false,
          notes: cand.type ? (cand.type + " (" + cand.source + ")") : cand.source,
          itemId: Number(cand.id || 0),
          icon: cand.icon || FALLBACK_ICON,
          wikiTitle: cand.wikiTitle || cand.name.replace(/\s+/g, "_"),
          wikiUrl: cand.wikiUrl || buildWikiPageUrl(cand.name),
          effUrl: cand.effUrl || buildGw2EfficiencySearchUrl(cand.name),
          subtasks: []
        };
        state.todo.items.unshift(pickedItem);
        persistTodoItems();
        renderMainStage();
        hydrateTodoDetailsFromWikiAndApi(pickedItem).then(function () { persistTodoItems(); renderMainStage(); });
        showToast("Added \x22" + pickedItem.title + "\x22 with GW2 icon & Wiki sync!");
        return;
      }
      if (act === "todo-set-filter") {
        state.todo.filterStatus = el.getAttribute("data-todo-filter") || "all";
        renderMainStage();
        return;
      }
      if (act === "todo-inspect") {
        openTodoDetailModal(el.getAttribute("data-todo-id") || "");
        return;
      }
      if (act === "todo-hydrate-item") {
        var hid = el.getAttribute("data-todo-id") || "";
        var hItem = (state.todo.items || []).find(function (x) { return x && x.id === hid; });
        if (hItem) {
          hydrateTodoDetailsFromWikiAndApi(hItem).then(function (upd) {
            persistTodoItems();
            renderMainStage();
            if (document.getElementById("modalBackdrop").classList.contains("open")) {
              openTodoDetailModal(upd.id);
            }
            showToast("Synced Wiki & icon data for " + upd.title);
          });
        }
        return;
      }
      if (act === "daily-task-sync") { syncDailyTasksFromWikiAndApi(true); return; }
      if (act === "daily-task-restore-hidden") { restoreAllDailyTasks(); renderMainStage(); showToast("Restored hidden Daily Tasks."); return; }
      if (act === "daily-task-hide") { hideDailyTask(el.getAttribute("data-daily-id") || ""); renderMainStage(); return; }
      if (act === "daily-set-autohide-fest") {
        state.todo.dailyAutoHideInactiveFestivals = el.getAttribute("data-val") === "1";
        SafeStore.set("tylex_dep_daily_autohide_fest_v1", state.todo.dailyAutoHideInactiveFestivals ? "1" : "0");
        renderMainStage();
        return;
      }
            if (act === "daily-set-hide-done") {
        state.todo.dailyHideDone = el.getAttribute("data-val") === "1";
        SafeStore.set("tylex_dep_daily_hide_done_v1", state.todo.dailyHideDone ? "1" : "0");
        renderMainStage();
        return;
      }
      if (act === "daily-set-show-hidden") {
        state.todo.dailyShowHidden = el.getAttribute("data-val") === "1";
        SafeStore.set("tylex_dep_daily_show_hidden_v1", state.todo.dailyShowHidden ? "1" : "0");
        renderMainStage();
        return;
      }
      if (act === "daily-collapse-all") {
        var allT = state.todo.dailyTasks || buildDefaultGw2EfficiencyDailyGroups();
        var cm = {};
        allT.forEach(function (t) { if (t && t.category) cm[t.category] = true; });
        state.todo.dailyCollapsedCats = cm;
        SafeStore.set("tylex_dep_daily_cat_col_v1", JSON.stringify(cm));
        renderMainStage();
        return;
      }
      if (act === "daily-expand-all") {
        state.todo.dailyCollapsedCats = {};
        SafeStore.set("tylex_dep_daily_cat_col_v1", "{}");
        renderMainStage();
        return;
      }
      if (act === "daily-toggle-cat") {
        var dCat = el.getAttribute("data-daily-cat") || "";
        if (dCat) {
          var cm2 = Object.assign({}, state.todo.dailyCollapsedCats || {});
          cm2[dCat] = !cm2[dCat];
          state.todo.dailyCollapsedCats = cm2;
          SafeStore.set("tylex_dep_daily_cat_col_v1", JSON.stringify(cm2));
          renderMainStage();
        }
        return;
      }
      if (act === "daily-open-in-craft-module") { openDailyTaskInCraftModule(el.getAttribute("data-task-id") || ""); return; }
      if (act === "daily-task-open-modal" || act === "daily-task-toggle-expand") {
        var mTaskId = el.getAttribute("data-daily-id") || "";
        if (mTaskId) openDailyTaskDetailModal(mTaskId);
        return;
      }
            if (act === "todo-open-craft-guide") {
        var cgId = el.getAttribute("data-todo-id") || "";
        handleOpenInCraftGuide(cgId);
        return;
      }
            if (act === "todo-open-edit") {
        openTodoEditModal(el.getAttribute("data-todo-id") || "");
        return;
      }
      if (act === "todo-save-edit") {
        var eidEl = document.getElementById("todoEditId");
        var etEl = document.getElementById("todoEditTitle");
        var ecEl = document.getElementById("todoEditCat");
        var enEl = document.getElementById("todoEditNotes");
        var esEl = document.getElementById("todoEditSubtasks");
        var eid = eidEl ? eidEl.value : "";
        var etitle = etEl ? etEl.value.trim() : "";
        if (!etitle) { showToast("Title cannot be empty."); return; }
        var target = (state.todo.items || []).find(function (x) { return x && x.id === eid; });
        if (target) {
          target.title = etitle;
          target.category = ecEl ? ecEl.value : target.category;
          target.notes = enEl ? enEl.value.trim() : target.notes;
          target.wikiUrl = buildWikiPageUrl(etitle);
          target.effUrl = buildGw2EfficiencySearchUrl(etitle);
          if (esEl) {
            target.subtasks = esEl.value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
          }
          persistTodoItems();
          closeModal();
          renderMainStage();
          showToast("Updated to do item!");
        }
        return;
      }
      if (act === "todo-open-sync-modal") {
        openTodoSyncModal();
        return;
      }
      if (act === "todo-save-sync-url") {
        var uEl = document.getElementById("todoSyncUrlInput");
        var uVal = uEl ? uEl.value.trim() : "";
        if (uVal && !isAllowedTodoSyncUrl(uVal)) {
          showToast("Sync URL must be an https://script.google.com or script.googleusercontent.com /exec URL.");
          return;
        }
        state.todo.cloudSyncUrl = uVal;
        SafeStore.set("tylex_dep_todo_sync_url_v1", uVal);
        closeModal();
        if (uVal && currentAccountLower()) {
          pullTodoFromCloud(false).then(function () { pushTodoToCloud(true); });
        } else {
          renderMainStage();
          showToast(uVal ? "Saved To Do sync URL (sync GW2 API key to push/pull by account)." : "Cleared To Do sync URL.");
        }
        return;
      }
      if (act === "todo-clear-sync-url") {
        state.todo.cloudSyncUrl = "";
        state.todo.cloudSyncStatus = "LOCAL-ONLY";
        SafeStore.remove("tylex_dep_todo_sync_url_v1");
        closeModal();
        renderMainStage();
        showToast("Cleared To Do cloud sync URL.");
        return;
      }
      if (act === "todo-copy-gas") {
        var gArea = document.getElementById("todoGasArea");
        copyTextWithFallback(gArea ? gArea.value : "", gArea, "Copied To Do Google Apps Script!");
        return;
      }
            if (act === "todo-delete") {
        var did = el.getAttribute("data-todo-id") || "";
        state.todo.items = (state.todo.items || []).filter(function (x) { return x && x.id !== did; });
        persistTodoItems();
        renderMainStage();
        showToast("Removed to do item.");
        return;
      }
      if (act === "todo-move-up" || act === "todo-move-down") {
        var mid = el.getAttribute("data-todo-id") || "";
        var arr = state.todo.items || [];
        var idx = arr.findIndex(function (x) { return x && x.id === mid; });
        var swapIdx = act === "todo-move-up" ? idx - 1 : idx + 1;
        if (idx >= 0 && swapIdx >= 0 && arr.length > swapIdx) {
          var tmp = arr[idx];
          arr[idx] = arr[swapIdx];
          arr[swapIdx] = tmp;
          persistTodoItems();
          renderMainStage();
        }
        return;
      }
      
            if (act === "go-bl-sales-page") {
        navigateToView("bl-sales-page");
        if (!state.blSales.lastFetchedAt || (Date.now() - Number(state.blSales.lastFetchedAt || 0)) >= 120000) {
          setTimeout(function () { syncBlSalesFromWikiAndNews(false); }, 15);
        }
        return;
      }
      if (act === "go-home") {
        navigateToView("home");
        setTimeout(function () {
          if (!state.resourceAudit.lastCheckedAt || (Date.now() - Number(state.resourceAudit.lastCheckedAt || 0)) >= AUDIT_INTERVAL_MS) {
            runResourceFactCheck(false);
        setTimeout(function () { ensureDataWars2ItemIndex().catch(function () {}); }, 800);
          }
          if (state.apiKey && !state.apiSyncing && ((Date.now() - Number(state.lastDeepSyncAt || 0)) >= DEEP_SYNC_INTERVAL_MS)) {
            syncBuildAndAccount(true);
          }
        }, 25);
        return;
      }
      if (act === "go-events-page") {
        navigateToView("events-page");
        if (!state.eventTimers.data || (Date.now() - Number(state.eventTimers.lastFetchedAt || 0)) >= AUDIT_INTERVAL_MS) {
          setTimeout(function () { syncWikiEventTimers(false); }, 15);
        }
        return;
      }
      if (act === "go-psna-page") {
        navigateToView("psna-page");
        if (!state.psna.data || (Date.now() - Number(state.psna.lastFetchedAt || 0)) >= AUDIT_INTERVAL_MS) {
          setTimeout(function () { syncWikiPsnaData(false); }, 15);
        }
        return;
      }
      if (act === "go-festivals-page") {
        navigateToView("festivals-page");
        if (!state.festivals.events || state.festivals.events.length === 0 || (Date.now() - Number(state.festivals.lastFetchedAt || 0)) >= AUDIT_INTERVAL_MS) {
          setTimeout(function () { syncFestivalsAndEventsLive(false); }, 15);
        }
        return;
      }
      if (act === "sync-bl-sales") { syncBlSalesFromWikiAndNews(true); return; }
      if (act === "bl-sales-view") { state.blSales.viewMode = el.getAttribute("data-bl-view") || "items"; SafeStore.set("tylex_bl_sales_view", state.blSales.viewMode); renderMainStage(); return; }
      if (act === "et-view-mode") { state.eventTimers.viewMode = el.getAttribute("data-et-view") || "list"; SafeStore.set("tylex_et_view", state.eventTimers.viewMode); renderMainStage(); return; }
      if (act === "psna-view-mode") { state.psna.viewMode = el.getAttribute("data-psna-view") || "list"; SafeStore.set("tylex_psna_view", state.psna.viewMode); renderMainStage(); return; }
      if (act === "fest-view-mode") { state.festivals.viewMode = el.getAttribute("data-fest-view") || "list"; SafeStore.set("tylex_fest_view", state.festivals.viewMode); renderMainStage(); return; }
      if (act === "bl-sales-filter") {
        state.blSales.statusFilter = el.getAttribute("data-bl-filter") || "all";
        renderMainStage();
        return;
      }
      if (act === "bl-sales-items-mode") {
        var iMode = el.getAttribute("data-bl-items-mode") || "individual";
        state.blSales.individualItemsOnly = (iMode !== "all");
        renderMainStage();
        return;
      }
      if (act === "bl-sales-type" || act === "bl-sales-type-filter") {
        state.blSales.typeFilter = el.getAttribute("data-bl-type") || "all";
        renderMainStage();
        return;
      }
      if (act === "bl-sale-detail") {
        var sid = el.getAttribute("data-sale-id") || "";
        if (sid) openBlSaleDetailModal(sid);
        return;
      }
      if (act === "bl-subitem-click") {
        if (typeof event !== "undefined" && event && event.stopPropagation) event.stopPropagation();
        var sid2 = el.getAttribute("data-sale-id") || "";
        var subIdx = Number(el.getAttribute("data-sub-idx") || -1);
        if (sid2 && subIdx >= 0) openBlSubItemModal(sid2, subIdx);
        return;
      }
      if (act === "go-contact-page") {
        navigateToView("contact-page");
        applyGw2ApiContactAutofill(false);
        pullContactThreadsFromRelay();
        return;
      }
      if (act === "go-support-page") { navigateToView("support-page"); return; }
      if (act === "submit-contact-request") {
        var cName = String((document.getElementById("contactNameInput") || {}).value || state.contactDraft.name || "").trim();
        var cEmail = String((document.getElementById("contactEmailInput") || {}).value || state.contactDraft.email || "").trim();
        var syncedAcct = getSyncedGw2AccountName();
        var cGw2 = String((document.getElementById("contactGw2Input") || {}).value || state.contactDraft.gw2User || syncedAcct || "").trim();
        var cKind = String((document.getElementById("contactKindSelect") || {}).value || state.contactDraft.kind || "Feature Request").trim();
        var cMsg = String((document.getElementById("contactMessageArea") || {}).value || state.contactDraft.message || "").trim();
        if (!cName || !cEmail || !cMsg) {
          showToast("Please fill in Name, Email, and Message.");
          return;
        }
        if (cEmail.indexOf("@") === -1 || cEmail.indexOf(".") === -1) {
          showToast("Please enter a valid email address.");
          return;
        }
        var hasApiLinked = Boolean(syncedAcct);
        var proceedSubmit = function (allowGuestNoReply) {
          var nowStr = new Date().toLocaleString();
          var threadId = "req-" + Date.now() + "-" + Math.floor(Math.random() * 1000);
          var newThread = normalizeContactThread({
            id: threadId,
            name: cName,
            email: cEmail,
            gw2User: cGw2,
            apiLinked: !allowGuestNoReply && hasApiLinked,
            kind: cKind,
            message: cMsg,
            createdAt: nowStr,
            replyText: "",
            repliedAt: "",
            readByAdmin: false,
            readByUser: true,
            messages: [{
              id: threadId + "-m1",
              senderRole: "user",
              author: cGw2 || cName,
              text: cMsg,
              at: nowStr
            }]
          });
          if (!Array.isArray(state.contactRequests)) state.contactRequests = [];
          state.contactRequests.unshift(newThread);
          persistContactRequests();
          updateContactBadgeUi();
          state.contactDraft = { name: "", email: "", gw2User: syncedAcct, kind: "Feature Request", message: "" };
          renderMainStage();
          postAutomatedRelayEvent({
            event: "contact_request",
            threadId: threadId,
            name: cName,
            email: cEmail,
            gw2User: cGw2,
            apiLinked: !allowGuestNoReply && hasApiLinked,
            kind: cKind,
            message: cMsg,
            messages: newThread.messages,
            sentAt: nowStr
          }).then(function (relRes) {
            showToast(relRes && relRes.sent
              ? "Request submitted & synced to inbox relay."
              : (allowGuestNoReply ? "Sent as guest (two-way replies require a synced GW2 API account)." : "Request saved locally & queued for relay sync."));
          });
        };
        if (!hasApiLinked && el.getAttribute("data-guest-confirmed") !== "1" && typeof openModal === "function") {
          openModal(
            "No GW2 API Key Synced — Guest Mode Notice",
            "<div style='display:flex;flex-direction:column;gap:12px;line-height:1.5'>" +
            "<p style='margin:0;color:var(--gold-bright);font-weight:700'>You can still send this message as a guest, but you won't receive two-way replies.</p>" +
            "<p style='margin:0;font-size:0.86rem;color:var(--text-muted)'>Replies and follow-up chat threads are tied to a synced GW2 API account handle (<code>Name.1234</code>). Without an API key synced, your message can still be sent, but back-and-forth replies won't be delivered back to your chat inbox.</p>" +
            "<div style='display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;margin-top:4px'>" +
            "<button type='button' class='btn' data-action='close-modal'>Cancel</button>" +
            "<button type='button' class='btn btn-gold' id='confirmGuestSendBtn'>Send as Guest Anyway</button>" +
            "</div></div>"
          );
          setTimeout(function () {
            var confirmBtn = document.getElementById("confirmGuestSendBtn");
            if (confirmBtn) {
              confirmBtn.addEventListener("click", function () {
                if (typeof closeModal === "function") closeModal();
                proceedSubmit(true);
              });
            }
          }, 20);
          return;
        }
        proceedSubmit(false);
        return;
      }
      if (act === "send-contact-reply") {
        var reqId = el.getAttribute("data-req-id") || "";
        var rawItem = (state.contactRequests || []).find(function (x) { return x && String(x.id) === reqId; });
        var item = normalizeContactThread(rawItem);
        if (!item) return;
        var isAdm = Boolean(isOwner() && state.adminMode);
        var acct = getSyncedGw2AccountName();
        var canUserReply = Boolean(acct && String(item.gw2User || "").trim().toLowerCase() === acct.toLowerCase());
        if (!isAdm && !canUserReply) {
          showToast("Sync your GW2 API account matching " + (item.gw2User || "this thread") + " to send replies.");
          return;
        }
        var ta = document.querySelector('textarea[data-reply-for="' + reqId.replace(/"/g, "") + '"]');
        var rTxt = String((ta && ta.value) || (state.contactReplyDrafts && state.contactReplyDrafts[reqId]) || "").trim();
        if (!rTxt) { showToast("Enter a reply message first."); return; }
        var nowTime = new Date().toLocaleString();
        var role = isAdm ? "admin" : "user";
        var authorLabel = isAdm ? "Tylex (Admin)" : (acct || item.name || "Visitor");
        item.messages = Array.isArray(item.messages) ? item.messages : [];
        if (!rTxt) {
          if (typeof showToast === "function") showToast("Please enter a message before sending.");
          return;
        }
        item.messages.push({
          id: reqId + "-msg-" + Date.now(),
          senderRole: role,
          author: authorLabel,
          text: rTxt,
          at: nowTime
        });
        if (isAdm) {
          item.replyText = rTxt;
          item.repliedAt = nowTime;
          item.readByAdmin = true;
          item.readByUser = false;
        } else {
          item.readByUser = true;
          item.readByAdmin = false;
        }
        var idxFound = (state.contactRequests || []).findIndex(function (x) { return x && String(x.id) === reqId; });
        if (idxFound !== -1) state.contactRequests[idxFound] = item;
        if (state.contactReplyDrafts) state.contactReplyDrafts[reqId] = "";
        persistContactRequests();
        updateContactBadgeUi();
        renderMainStage();
        postAutomatedRelayEvent({
          event: "contact_reply",
          threadId: reqId,
          senderRole: role,
          author: authorLabel,
          toEmail: item.email || "",
          toName: item.name || "",
          gw2User: item.gw2User || "",
          kind: item.kind || "Request",
          replyText: rTxt,
          messages: item.messages,
          sentAt: nowTime
        });
        showToast(isAdm ? "Reply posted to chat thread." : "Follow-up message sent.");
        return;
      }
      if (act === "open-email-client-reply") {
        if (!isOwner() || !state.adminMode) return;
        var eReqId = el.getAttribute("data-req-id") || "";
        var eItem = normalizeContactThread((state.contactRequests || []).find(function (x) { return x && String(x.id) === eReqId; }));
        if (eItem && eItem.email) {
          var mailHref = "mailto:" + encodeURIComponent(eItem.email) +
            "?subject=" + encodeURIComponent("Re: " + (eItem.kind || "GW2 Depository") + " — Tylex' GW2 Depository") +
            "&body=" + encodeURIComponent((eItem.replyText || "") + "\n\n---\nOriginal message from " + (eItem.name || "") + ":\n" + (eItem.message || ""));
          try { window.open(mailHref, "_blank", "noopener,noreferrer"); } catch (e) {}
        }
        return;
      }
      if (act === "sync-contact-threads") {
        pullContactThreadsFromRelay().then(function (changed) {
          showToast(changed ? "Synced updated feedback threads." : "Feedback threads up to date.");
        });
        return;
      }
            if (act === "test-discord-webhook") {
        if (typeof postToDiscordWebhook !== "function") return;
        postToDiscordWebhook("**Tylex GW2 Depository Test Post** — Discord webhook connection verified.").then(function (res) {
          if (typeof showToast === "function") {
            showToast(res.ok ? "Sent test post to Discord!" : ("Discord webhook check: " + res.reason));
          }
        });
        return;
      }
            function getDiscordWebhookUrl() {
        try {
          if (typeof readInboxStore === "function") {
            var v = String(readInboxStore("tylex_discord_webhook_v1", "") || "").trim();
            if (v) return v;
          }
        } catch (e) {}
        try {
          var ls = String(localStorage.getItem("tylex_discord_webhook_v1") || "").trim();
          if (ls) return ls;
        } catch (e) {}
        try {
          if (window.TYLEX_BUNDLED_CONFIG && typeof window.TYLEX_BUNDLED_CONFIG.discordWebhookUrl === "string") {
            return window.TYLEX_BUNDLED_CONFIG.discordWebhookUrl.trim();
          }
        } catch (e) {}
        return "";
      }
      function saveDiscordWebhookUrl(urlStr) {
        var clean = String(urlStr || "").trim();
        if (typeof writeInboxStore === "function") {
          writeInboxStore("tylex_discord_webhook_v1", clean);
        } else {
          try { localStorage.setItem("tylex_discord_webhook_v1", clean); } catch (e) {}
        }
        return clean;
      }
      function formatDiscordRelayMessage(evt) {
        var data = evt && typeof evt === "object" ? evt : {};
        var kind = String(data.event || data.kind || "Depository Update");
        var lines = ["**Tylex GW2 Depository (" + kind + ")**"];
        if (data.threadId) lines.push("* **Thread:** `" + String(data.threadId) + "`");
        if (data.gw2User) lines.push("* **GW2 Account:** " + String(data.gw2User));
        if (data.name) lines.push("* **From:** " + String(data.name));
        if (typeof data.archived === "boolean") {
          lines.push("* **Archived:** " + (data.archived ? "Yes" : "No") + (data.archiveMonth ? " (" + String(data.archiveMonth) + ")" : ""));
        }
        if (data.deleted) lines.push("* **Status:** Deleted");
        if (data.message) {
          var msgPreview = String(data.message).slice(0, 600);
          lines.push("> " + msgPreview.replace(/\r?\n/g, "\n> "));
        }
        var text = lines.join("\n");
        return text.length > 1950 ? text.slice(0, 1947) + "..." : text;
      }
      function postToDiscordWebhook(contentOrEvent) {
        var hookUrl = getDiscordWebhookUrl();
        if (!hookUrl) return Promise.resolve({ ok: false, reason: "NO_WEBHOOK_URL" });
        var parsed;
        try { parsed = new URL(hookUrl); } catch (e) { return Promise.resolve({ ok: false, reason: "INVALID_WEBHOOK_URL" }); }
        var allowedHost = /^([a-z0-9-]+\.)?(discord\.com|discordapp\.com)$/i.test(parsed.hostname);
        if (parsed.protocol !== "https:" || !allowedHost || !/\/api\/webhooks\//i.test(parsed.pathname)) {
          return Promise.resolve({ ok: false, reason: "UNSUPPORTED_WEBHOOK_HOST" });
        }
        var contentText = typeof contentOrEvent === "string" ? contentOrEvent : formatDiscordRelayMessage(contentOrEvent);
        if (!contentText || !String(contentText).trim()) contentText = "**Tylex GW2 Depository Update**";
        var ctrl = typeof AbortController === "function" ? new AbortController() : null;
        var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 8000) : null;
        return fetch(parsed.href, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: String(contentText).slice(0, 2000) }),
          signal: ctrl ? ctrl.signal : undefined
        }).then(function (res) {
          if (timer) clearTimeout(timer);
          if (!res.ok) {
            return res.text().catch(function () { return ""; }).then(function (txt) {
              return { ok: false, status: res.status, reason: txt || ("HTTP_" + res.status) };
            });
          }
          return { ok: true, status: res.status };
        }).catch(function (err) {
          if (timer) clearTimeout(timer);
          return { ok: false, reason: String(err && err.message ? err.message : err) };
        });
      }
      if (act === "delete-contact-request") {
        if (!isOwner() || !state.adminMode) return;
        var delId = el.getAttribute("data-req-id") || "";
        state.contactRequests = (state.contactRequests || []).filter(function (x) { return x && String(x.id) !== delId; });
        persistContactRequests();
        renderMainStage();
        showToast("Removed message from inbox.");
        return;
      }
      if (act === "toggle-contact-thread") {
        var togId = el.getAttribute("data-req-id") || "";
        if (!togId) return;
        if (!state.expandedContactThreads || typeof state.expandedContactThreads !== "object") state.expandedContactThreads = Object.create(null);
        var nextOpen = !Boolean(state.expandedContactThreads[togId]);
        state.expandedContactThreads[togId] = nextOpen;
        if (nextOpen) {
          var acctNow = typeof getSyncedGw2AccountName === "function" ? String(getSyncedGw2AccountName() || "").trim().toLowerCase() : "";
          var isOwn = typeof isOwner === "function" && isOwner();
          var changedRead = false;
          state.contactRequests = (state.contactRequests || []).map(function (x) {
            if (!x || String(x.id) !== togId) return x;
            var c = Object.assign({}, x);
            if (isOwn && !c.readByAdmin) { c.readByAdmin = true; changedRead = true; }
            if (acctNow && String(c.gw2User || "").trim().toLowerCase() === acctNow && !c.readByUser) { c.readByUser = true; changedRead = true; }
            return c;
          });
          if (changedRead) { persistContactRequests(); updateContactBadgeUi(); }
        }
        renderMainStage();
        return;
      }
      if (act === "toggle-contact-status") {
        var stId = el.getAttribute("data-req-id") || "";
        if (!stId) return;
        var nextClosed = false;
        state.contactRequests = (state.contactRequests || []).map(function (x) {
          if (!x || String(x.id) !== stId) return x;
          var c = Object.assign({}, x);
          nextClosed = !Boolean(c.archived || c.closed || String(c.status || "").toLowerCase() === "closed");
          c.closed = nextClosed;
          c.status = nextClosed ? "closed" : "open";
          if (nextClosed) { c.readByAdmin = true; c.readByUser = true; }
          return c;
        });
        try {
          var sm = JSON.parse(localStorage.getItem("tylex_contact_status_v1") || "{}");
          if (!sm || typeof sm !== "object") sm = {};
          sm[stId] = nextClosed ? "closed" : "open";
          localStorage.setItem("tylex_contact_status_v1", JSON.stringify(sm));
        } catch (e) {}
        persistContactRequests();
        updateContactBadgeUi();
        renderMainStage();
        if (typeof showToast === "function") showToast(nextClosed ? "Marked request as Closed." : "Reopened request.");
        return;
      }
      if (act === "archive-contact-request" || act === "unarchive-contact-request") {
        var archId = el.getAttribute("data-req-id") || "";
        var shouldArch = act === "archive-contact-request";
        var nowIso = new Date().toISOString();
        var ym = nowIso.slice(0, 7);
        var upd = null;
        state.contactRequests = (state.contactRequests || []).map(function (x) {
          if (!x || String(x.id) !== archId) return x;
          var c = Object.assign({}, x);
          c.archived = shouldArch;
          c.archivedAt = shouldArch ? nowIso : "";
          c.archiveMonth = shouldArch ? (c.archiveMonth || ym) : "";
          c.closed = shouldArch;
          c.status = shouldArch ? "closed" : "open";
          if (shouldArch) { c.readByAdmin = true; c.readByUser = true; }
          upd = c;
          return c;
        });
        try {
          var sm2 = JSON.parse(localStorage.getItem("tylex_contact_status_v1") || "{}");
          if (!sm2 || typeof sm2 !== "object") sm2 = {};
          sm2[archId] = shouldArch ? "closed" : "open";
          localStorage.setItem("tylex_contact_status_v1", JSON.stringify(sm2));
        } catch (e) {}
        if (shouldArch && state.expandedContactThreads) state.expandedContactThreads[archId] = false;
        persistContactRequests();
        updateContactBadgeUi();
        renderMainStage();
        if (upd && typeof postAutomatedRelayEvent === "function") {
          postAutomatedRelayEvent({ event: "contact_archive", threadId: archId, archived: shouldArch, archivedAt: upd.archivedAt, archiveMonth: upd.archiveMonth, name: upd.name || "", email: upd.email || "", gw2User: upd.gw2User || "", kind: upd.kind || "Request", message: upd.message || "", messages: upd.messages || [] });
          if (typeof postToDiscordWebhook === "function") { postToDiscordWebhook({ event: "contact_archive", threadId: archId, archived: shouldArch, archivedAt: upd.archivedAt, archiveMonth: upd.archiveMonth, gw2User: upd.gw2User || "", kind: upd.kind || "Request", message: upd.message || "" }).then(function (r) { if (!r.ok && r.reason !== "NO_WEBHOOK_URL" && typeof showToast === "function") showToast("Discord post failed: " + r.reason); }); }
        }
        if (typeof showToast === "function") showToast(shouldArch ? ("Archived under " + ym + ".") : "Restored request to active inbox.");
        return;
      }
      if (act === "select-contact-archive-month") {
        state.contactArchiveMonth = String(el.value || "");
        renderMainStage();
        return;
      }
      if (act === "add-support-payment") {
        if (!isOwner() || !state.adminMode) return;
        var pDate = String((document.getElementById("supportPayDateInput") || {}).value || "").trim() || new Date().toISOString().slice(0, 10);
        var pTime = String((document.getElementById("supportPayTimeInput") || {}).value || "").trim() || new Date().toTimeString().slice(0, 5);
        var pAmtRaw = Number((document.getElementById("supportPayAmountInput") || {}).value || 0);
        var pNote = String((document.getElementById("supportPayNoteInput") || {}).value || "").trim();
        if (!Number.isFinite(pAmtRaw) || 0 >= pAmtRaw) {
          showToast("Enter a valid payment amount greater than 0.");
          return;
        }
        state.siteSupport.payments.unshift({
          id: "pay-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
          date: pDate,
          time: pTime,
          amount: Number(pAmtRaw.toFixed(2)),
          note: pNote
        });
        persistSupportPayments();
        state.siteSupport.draftAmount = "";
        state.siteSupport.draftNote = "";
        renderMainStage();
        showToast("Logged payment of $" + pAmtRaw.toFixed(2) + ".");
        return;
      }
      if (act === "delete-support-payment") {
        if (!isOwner() || !state.adminMode) return;
        var payId = el.getAttribute("data-pay-id") || "";
        state.siteSupport.payments = (state.siteSupport.payments || []).filter(function (p) { return p && String(p.id) !== payId; });
        persistSupportPayments();
        renderMainStage();
        showToast("Deleted payment entry.");
        return;
      }
      if (act === "export-support-excel") {
        exportSupportReportExcelSpreadsheet();
        return;
      }
      if (act === "toggle-kofi-embed") {
        if (!state.siteSupport) state.siteSupport = { payments: [], embedOpen: true };
        state.siteSupport.embedOpen = state.siteSupport.embedOpen === false ? true : false;
        renderMainStage();
        return;
      }
      if (act === "sync-support-webhook") {
        if (!isOwner() || !state.adminMode) return;
        syncAutomatedPaymentsFromRelay(true);
        return;
      }
      if (act === "set-relay-webhook") {
        if (!isOwner() || !state.adminMode) return;
        var curRel = getRelayEndpointUrl();
        openModal("Automated Email & Ko-fi Webhook Relay",
          "<div style='display:flex;flex-direction:column;gap:10px'>" +
          "<div class='sub'>Enter an HTTPS webhook/relay endpoint (for example a Google Apps Script Web App or serverless endpoint) to receive automated Contact/Request alerts and pull Ko-fi webhook payment records.</div>" +
          "<input type='url' class='input' id='relayWebhookUrlInput' value='" + escapeHtml(curRel) + "' placeholder='https://script.google.com/macros/s/.../exec' style='width:100%'/>" +
          "<div style='display:flex;justify-content:flex-end;gap:8px'>" +
          "<button type='button' class='btn' data-action='close-modal'>Cancel</button>" +
          "<button type='button' class='btn btn-gold' data-action='save-relay-webhook'>Save Webhook</button>" +
          "</div></div>");
        return;
      }
      if (act === "save-relay-webhook") {
        if (!isOwner() || !state.adminMode) return;
        var wInp = document.getElementById("relayWebhookUrlInput");
        var wVal = wInp ? String(wInp.value || "").trim() : "";
        if (!wVal) {
          SafeStore.remove("tylex_dep_relay_webhook_v1");
          closeModal();
          showToast("Cleared webhook relay URL.");
          return;
        }
        try {
          var parsedW = new URL(wVal);
          if (parsedW.protocol !== "https:") { showToast("Webhook URL must use https://."); return; }
          SafeStore.set("tylex_dep_relay_webhook_v1", parsedW.href);
          closeModal();
          showToast("Saved automated webhook relay URL.");
          syncAutomatedPaymentsFromRelay(false);
        } catch (e) {
          showToast("Invalid URL.");
        }
        return;
      }

      if (act === "go-patch-notes-page") {
        navigateToView("patch-notes-page");
        if (!state.patchNotes.items || state.patchNotes.items.length === 0 || (Date.now() - Number(state.patchNotes.lastFetchedAt || 0)) >= AUDIT_INTERVAL_MS) {
          setTimeout(function () { syncPatchNotesFromWikiAndForum(false); }, 15);
        }
        return;
      }
      if (act === "sync-patch-notes") { syncPatchNotesFromWikiAndForum(true); return; }
      if (act === "patch-notes-filter") {
        state.patchNotes.filterKind = el.getAttribute("data-pn-filter") || "all";
        state.patchNotes.page = 0;
        renderMainStage();
        return;
      }
      if (act === "patch-notes-page-prev") {
        state.patchNotes.page = Math.max(0, Number(state.patchNotes.page || 0) - 1);
        renderMainStage();
        return;
      }
      if (act === "patch-notes-page-next") {
        state.patchNotes.page = Number(state.patchNotes.page || 0) + 1;
        renderMainStage();
        return;
      }
      if (act === "patch-notes-toggle") {
        var pid = el.getAttribute("data-patch-id") || "";
        if (!pid) return;
        if (!state.patchNotes.expandedIds || typeof state.patchNotes.expandedIds !== "object") state.patchNotes.expandedIds = Object.create(null);
        state.patchNotes.expandedIds[pid] = !state.patchNotes.expandedIds[pid];
        renderMainStage();
        return;
      }
      if (act === "patch-notes-collapse-all") {
        state.patchNotes.expandedIds = Object.create(null);
        renderMainStage();
        return;
      }
      if (act === "sync-festivals") { syncFestivalsAndEventsLive(true); return; }
      if (act === "fest-set-filter") {
        state.festivals.filterKind = el.getAttribute("data-fest-filter") || "all";
        renderMainStage();
        return;
      }
      if (act === "fest-toggle-history") {
        state.festivals.showHistory = !state.festivals.showHistory;
        renderMainStage();
        return;
      }
      if (act === "psna-select-day") {
        state.psna.selectedDayKey = el.getAttribute("data-day-key") || "live";
        renderMainStage();
        return;
      }
      if (act === "psna-toggle-visited") {
        var agIdx = Number(el.getAttribute("data-agent-idx"));
        var curMap = getPsnaVisitedMapToday();
        setPsnaAgentVisited(agIdx, !curMap[String(agIdx)]);
        renderMainStage();
        return;
      }
      if (act === "psna-reset-checks") {
        state.psna.visitedStore = { dayKey: getPsnaDailyResetKey(), agents: {} };
        SafeStore.set("tylex_psna_visited_v1", JSON.stringify(state.psna.visitedStore));
        renderMainStage();
        showToast("Reset today's Pact Supply checklist.");
        return;
      }
      if (act === "psna-copy-agent-wp") {
        var wpCode = el.getAttribute("data-wp") || "";
        var wpLabel = el.getAttribute("data-wp-label") || "Agent";
        var agNum = Number(el.getAttribute("data-agent-idx"));
        if (wpCode) {
          copyTextWithFallback(wpCode, null, "Copied " + wpCode + " (" + wpLabel + ")!");
          if (state.psna.autoCheckOnCopy && Number.isFinite(agNum)) {
            setPsnaAgentVisited(agNum, true);
            renderMainStage();
          }
        }
        return;
      }
      if (act === "psna-copy-route") {
        var cMode = el.getAttribute("data-copy-mode") || "all";
        var routeStr = buildPsnaWaypointCopyText(cMode);
        if (routeStr) copyTextWithFallback(routeStr, null, cMode === "remaining" ? "Copied remaining unvisited PSNA waypoints!" : "Copied PSNA waypoint route!");
        else showToast("No waypoints available to copy for that selection.");
        return;
      }
      if (act === "psna-toggle-schedule") { state.psna.showSchedule = !state.psna.showSchedule; renderMainStage(); return; }
            if (act === "psna-switch-tab") {
        state.psna.subTab = el.getAttribute("data-psna-tab") || "agents";
        renderMainStage();
        if (state.psna.subTab === "mbrp" && !state.mbrp.weeks && !state.mbrp.loading) syncWikiMapBonusProfit(false);
        if (state.psna.subTab === "spotted" && !state.psna.spottedSyncBusy) syncPsnaSpottedFeeds(false);
        if (state.psna.subTab === "recipes" && !state.psna.recipePricingBusy) hydratePsnaRecipesLive(false);
        return;
      }
      if (act === "psna-sync-spotted-feeds") { syncPsnaSpottedFeeds(true); return; }
      if (act === "psna-open-smart-import") { openPsnaSmartImportModal(); return; }
      if (act === "psna-confirm-smart-import") {
        var areaImp = document.getElementById("psnaSmartImportArea");
        var rawImp = areaImp ? areaImp.value : "";
        var parsedImp = parsePsnaSpottedPayload(rawImp, "Imported");
        if (0 >= parsedImp.matchedCount) {
          showToast("No recognizable PSNA recipes or item chat links found in pasted text.");
          return;
        }
        applyParsedSpottedPayload(parsedImp).then(function (res) {
          closeModal();
          renderMainStage();
          showToast("Imported " + res.applied + "/6 daily spotted recipes!" + (res.staleWarning ? (" " + res.staleWarning) : ""));
        });
        return;
      }
      if (act === "psna-open-relay-modal") { openPsnaRelayConfigModal(); return; }
      if (act === "psna-copy-gas-snippet") {
        var gasArea = document.getElementById("psnaGasSnippetArea");
        if (gasArea) copyTextWithFallback(gasArea.value, gasArea, "Copied 6-line Google Apps Script Relay!");
        return;
      }
      if (act === "psna-save-feed-url") {
        var fInp = document.getElementById("psnaFeedUrlInput");
        var fVal = fInp ? fInp.value.trim() : "";
        if (!fVal) { showToast("Enter an HTTPS relay/feed URL, or click Clear Custom URL."); return; }
        if (!isAllowedSpottedFeedUrl(fVal)) {
          showToast("URL must be HTTPS on script.google.com, gw2timer.com, wiki.guildwars2.com, or api.datawars2.ie.");
          return;
        }
        state.psna.spottedFeedUrl = fVal;
        SafeStore.set("tylex_psna_feed_url_v1", fVal);
        closeModal();
        syncPsnaSpottedFeeds(true);
        return;
      }
      if (act === "psna-clear-feed-url") {
        state.psna.spottedFeedUrl = "";
        SafeStore.remove("tylex_psna_feed_url_v1");
        state.psna.spottedFeedStatus = "STANDBY";
        state.psna.spottedFeedNote = "Custom relay cleared — using direct GW2Timer probe.";
        closeModal();
        renderMainStage();
        showToast("Cleared custom relay URL.");
        return;
      }
      if (act === "psna-copy-guild-code") {
        var shareCode = buildPsnaGuildShareCode();
        if (shareCode) copyTextWithFallback(shareCode, null, "Copied Guild Share Code (" + shareCode.slice(0, 28) + "...)!");
        else showToast("Log or import at least 1 spotted recipe first.");
        return;
      }
      if (act === "psna-copy-discord-spotted") {
        var discTxt = buildPsnaDiscordSpottedSummary();
        if (discTxt) copyTextWithFallback(discTxt, null, "Copied formatted Discord PSNA daily summary!");
        return;
      }
      if (act === "psna-clear-spotted-all") {
        state.psna.spottedStore = { dayKey: getPsnaDailyResetKey(), agents: {}, sources: {} };
        SafeStore.set("tylex_psna_spotted_v1", JSON.stringify(state.psna.spottedStore));
        renderMainStage();
        showToast("Cleared today's spotted recipes.");
        return;
      }
      if (act === "sync-mbrp") { syncWikiMapBonusProfit(true); return; }
      if (act === "mbrp-select-week") {
        state.mbrp.selectedWeek = Number(el.getAttribute("data-week") || getCurrentMbrpWeekNumber());
        state.mbrp.expandedZoneKey = "";
        renderMainStage();
        return;
      }
      if (act === "mbrp-price-mode") {
        state.mbrp.priceMode = el.getAttribute("data-mode") === "buy" ? "buy" : "sell";
        renderMainStage();
        return;
      }
      if (act === "mbrp-sort-mode") {
        state.mbrp.sortMode = el.getAttribute("data-sort") === "zone" ? "zone" : "profit";
        renderMainStage();
        return;
      }
      if (act === "mbrp-toggle-zone") {
        var zk = el.getAttribute("data-zone-key") || "";
        state.mbrp.expandedZoneKey = (state.mbrp.expandedZoneKey === zk) ? "" : zk;
        renderMainStage();
        return;
      }
      if (act === "psna-refresh-recipes") { hydratePsnaRecipesLive(true); syncPsnaSpottedFeeds(false); return; }
      if (act === "psna-open-spot-modal") { openPsnaSpotRecipeModal(Number(el.getAttribute("data-agent-idx"))); return; }
      if (act === "psna-save-spotted") {
        var sIdx = Number(document.getElementById("psnaSpotAgentIdx").value);
        var sSel = document.getElementById("psnaSpotRecipeSelect");
        var sVal = sSel ? sSel.value : "";
        setPsnaSpottedRecipe(sIdx, sVal);
        closeModal();
        renderMainStage();
        showToast(sVal ? ("Logged " + sVal + " for today!") : "Cleared spotted recipe.");
        return;
      }
      if (act === "go-apps-home") { navigateToView("apps-home"); return; }
      if (act === "open-audit-modal") { if (isOwner() && state.adminMode) openAuditVersionsModal(state.auditModalTab); return; }
      if (act === "switch-audit-tab") { if (isOwner() && state.adminMode) openAuditVersionsModal(el.getAttribute("data-audit-tab") || "resources"); return; }
      if (act === "sync-eff-leaderboard") { syncGw2EfficiencyLeaderboard(true); return; }
      if (act === "run-fact-check") { if (isOwner() && state.adminMode) runResourceFactCheck(true); return; }
      if (act === "sync-api-deep") { syncDeepAccountData(); return; }
      if (act === "api-items-select-container") {
        state.itemLocationFilter = el.getAttribute("data-loc") || "all";
        if (state.itemLocationFilter === "delivery") {
          state.itemGroupBy = "container";
          state.apiItemsCatToggles = Object.create(null);
          if (!state.bltcLoaded && state.account && !state.apiSyncing) syncDeepAccountData();
        }
        renderMainStage();
        return;
      }
      if (act === "api-items-toggle-cat") {
        var ck = el.getAttribute("data-cat-key") || "";
        if (ck) {
          state.apiItemsCatToggles[ck] = !isApiItemCategoryCollapsed(ck);
          renderMainStage();
        }
        return;
      }
      if (act === "api-items-expand-all") {
        state.apiItemsDefaultCollapsed = false;
        state.apiItemsCatToggles = Object.create(null);
        renderMainStage();
        return;
      }
      if (act === "api-items-collapse-all") {
        state.apiItemsDefaultCollapsed = true;
        state.apiItemsCatToggles = Object.create(null);
        renderMainStage();
        return;
      }
      if (act === "api-items-reset-default") { resetApiItemsDefault(); return; }
      if (act === "api-items-clear-search") {
        state.itemSearch = "";
        renderMainStage();
        var sInp = document.getElementById("apiItemSearchInput");
        if (sInp) sInp.focus();
        return;
      }
      if (act === "submit-app-pin") { handlePinSubmit(el.getAttribute("data-app-id") || state.activeAppId); return; }
      if (act === "inspect-achievement") { handleInspectAchievement(Number(el.getAttribute("data-ach-id"))); return; }
      if (act === "open-app") {
        var aObj = state.apps[idx];
        if (aObj) { closeModal(); state.activeAppId = aObj.id; state.viewMode = "app-page"; state.pinErrorMsg = ""; (document.getElementById("appsDdWrap") || { classList: { remove: function () {} } }).classList.remove("open"); renderAll(); }
        return;
      }

      /* Owner-only Admin Actions */
      if (act === "open-import-bundle-modal") { if (isOwner() && state.adminMode) openImportBundleModal(); return; }
      if (act === "pick-import-bundle-file") { if (isOwner() && state.adminMode && bundleImportInput) bundleImportInput.click(); return; }
      if (act === "confirm-import-bundle-paste") {
        if (!isOwner() || !state.adminMode) return;
        var bPaste = document.getElementById("importBundlePasteArea");
        processImportedBundleHtml(bPaste ? bPaste.value : "");
        return;
      }
      if (act === "open-update-shell-modal") { if (isOwner() && state.adminMode) openUpdateShellModal(); return; }
      if (act === "unlock-and-open-shell-modal") {
        if (!isOwner() || !state.adminMode) return;
        state.moduleLocks["main-depository"] = false;
        saveModuleLocks(state.moduleLocks);
        renderChrome();
        openUpdateShellModal();
        return;
      }
      if (act === "pick-shell-update-file") {
        if (!isOwner() || !state.adminMode || isModuleLocked("main-depository")) return;
        if (shellUpdateInput) shellUpdateInput.click();
        return;
      }
      if (act === "confirm-update-shell-paste") {
        if (!isOwner() || !state.adminMode || isModuleLocked("main-depository")) return;
        var sPaste = document.getElementById("updateShellPasteArea");
        processNewShellHtml(sPaste ? sPaste.value : "");
        return;
      }

      if (act === "attach-module-file") {
        if (!isOwner() || !state.adminMode) return;
        var attApp = state.apps[idx];
        if (attApp && fileInput) { attachedFileAppId = attApp.id; fileInput.click(); }
        return;
      }
      if (act === "open-paste-module-modal") { if (!isOwner() || !state.adminMode) return; openPasteModuleModal(idx); return; }
      if (act === "confirm-paste-module") {
        if (!isOwner() || !state.adminMode) return;
        var pIdx = Number(document.getElementById("pasteModIdx").value);
        var pApp = state.apps[pIdx];
        var pHtml = document.getElementById("pasteModHtml").value || "";
        if (pApp && pHtml.trim()) {
          var pDetVer = extractMetaModuleVersion(pHtml);
          if (pDetVer) { pApp.fileVersion = pDetVer; saveApps(state.apps); }
          var pSum = fnv1aHex(pHtml);
          saveAppPayloadToDb(pApp.id, pHtml).then(function () {
            state.payloadStatus[pApp.id] = "ATTACHED (IDB)";
            state.payloadMeta[pApp.id] = { checksum: pSum, bytes: pHtml.length, metaVer: pDetVer };
            recordVersionEvent(pApp.name, pApp.fileVersion || "v1", "Pasted standalone HTML payload", pSum);
            var oldFrame = document.getElementById("activeAppIframe");
            if (oldFrame && oldFrame.getAttribute("data-app-id") === pApp.id) oldFrame.removeAttribute("data-app-id");
            closeModal(); renderAll(); showToast("Saved HTML payload for " + pApp.name + "!");
          });
        }
        return;
      }
      if (act === "open-pin-config-modal") { if (isOwner() && state.adminMode) openPinConfigModal(idx); return; }
      if (act === "save-app-pin-config") {
        if (!isOwner() || !state.adminMode) return;
        var pcIdx = Number(document.getElementById("pinCfgIdx").value);
        var pcApp = state.apps[pcIdx];
        if (!pcApp) return;
        var rawPin = (document.getElementById("pinCfgCodeInput").value || "").trim();
        var hintTxt = (document.getElementById("pinCfgHintInput").value || "").trim();
        if (!rawPin && !pcApp.pinHash) { showToast("Enter a PIN code (at least 4 characters)."); return; }
        if (rawPin && 4 > rawPin.length) { showToast("Use at least 4 characters for the Guild PIN."); return; }
        pcApp.pinHint = hintTxt;
        pcApp.accessMode = "pin";
        if (rawPin) {
          var newSalt = generateSaltHex();
          hashPinForApp(pcApp.id, newSalt, rawPin).then(function (digest) {
            pcApp.pinSalt = newSalt;
            pcApp.pinHash = digest;
            pcApp.pinVersion = Number(pcApp.pinVersion || 0) + 1;
            saveApps(state.apps);
            recordVersionEvent(pcApp.name, pcApp.fileVersion || "v1", "Set/Rotated SHA-256 Guild PIN (v" + pcApp.pinVersion + ")", digest.slice(0, 8));
            closeModal(); renderAll();
            showToast("Hashed Guild PIN (v" + pcApp.pinVersion + ") saved for " + pcApp.name + "!");
          });
        } else {
          saveApps(state.apps);
          closeModal(); renderAll();
          showToast("Updated PIN hint & mode for " + pcApp.name + ".");
        }
        return;
      }
      if (act === "revoke-app-pin") {
        if (!isOwner() || !state.adminMode) return;
        var rvApp = state.apps[idx];
        if (rvApp) {
          rvApp.pinHash = "";
          rvApp.pinSalt = "";
          rvApp.pinVersion = Number(rvApp.pinVersion || 0) + 1;
          rvApp.pinHint = "";
          rvApp.accessMode = "public";
          saveApps(state.apps);
          recordVersionEvent(rvApp.name, rvApp.fileVersion || "v1", "Cleared Guild PIN & set Public", "--");
          closeModal(); renderAll();
          showToast("Cleared PIN lock on " + rvApp.name + ".");
        }
        return;
      }
      if (act === "duplicate-app") {
        if (!isOwner() || !state.adminMode) return;
        var srcApp = state.apps[idx];
        if (!srcApp) return;
        var cloneId = "app-" + Date.now();
        var cloned = normalizeAppRecord(Object.assign({}, srcApp, {
          id: cloneId,
          name: srcApp.name + " (Copy)",
          accessMode: srcApp.accessMode === "public" ? "pin" : "public",
          trusted: false,
          pinHash: "",
          pinSalt: "",
          pinVersion: 0,
          pinHint: ""
        }));
        state.apps.push(cloned);
        state.moduleLocks[cloneId] = false;
        saveModuleLocks(state.moduleLocks);
        saveApps(state.apps);
        resolveAppSrcdoc(srcApp).then(function (srcHtml) {
          var afterClone = function () {
            recordVersionEvent(cloned.name, cloned.fileVersion, "Cloned from " + srcApp.name, srcHtml ? fnv1aHex(srcHtml) : "--");
            refreshPayloadStatuses();
            renderAll();
            showToast("Cloned " + srcApp.name + " — configure its access mode/PIN or attach a separate file.");
          };
          if (srcHtml && srcHtml.trim()) saveAppPayloadToDb(cloneId, srcHtml).then(afterClone); else afterClone();
        });
        return;
      }
      if (act === "export-google-sites-bundle") { if (!isOwner() || !state.adminMode) return; exportGoogleSitesBundle(); return; }
      if (act === "copy-bundle-textarea") {
        if (!isOwner() || !state.adminMode) return;
        var area = document.getElementById("bundleExportArea");
        if (area) copyTextWithFallback(area.value, area, "Copied complete Google Sites Bundle HTML!");
        return;
      }
      if (act === "save-api-key") {
        var inp = document.getElementById("vaultApiKeyInput");
        var kv = inp ? inp.value.trim() : "";
        if (!TOKEN_RE.test(kv)) { openModal("Invalid GW2 API Key", "\x3cp>Please enter a valid 72-character GW2 API key.\x3c/p>"); return; }
        state.apiKey = kv; SafeStore.remove("tylex_gw2_key_wiped_v1"); SafeStore.set("tylex_gw2_api_key", kv); SafeStore.set("gw2_api_key", kv); saveKeyIndexedDb(kv);
        notifyShellAccount(false);
        if (inp) inp.value = "";
        syncBuildAndAccount(true);
        return;
      }
      if (act === "wipe-api-key") {
        state.apiKey = ""; state.account = null; state.tokenInfo = null; state.wallet = []; state.characters = [];
        state.characterInventories = []; state.sharedInventory = []; state.bankItems = []; state.materialItems = []; state.deliveryItems = []; state.deliveryCoins = 0; state.legendaryArmory = []; state.accountAchievements = []; state.accountRecipesMap = Object.create(null); state.accountRecipesLoaded = false; state.accountRecipesScopeMissing = false;
        state.adminMode = false; state.lastDeepSyncAt = 0; state.pinErrorMsg = "";
        state.savedAccounts = [];
        homeQolState.wizardsVault.daily = null; homeQolState.wizardsVault.weekly = null; homeQolState.wizardsVault.special = null;
        homeQolState.dailyCrafting.craftedIds = []; homeQolState.dailyWorldBosses = []; homeQolState.dailyMapChests = [];
        SafeStore.set("tylex_gw2_key_wiped_v1", "1");
        SafeStore.remove("tylex_gw2_api_key"); SafeStore.remove("gw2_api_key"); SafeStore.remove("tylex_gw2_saved_accounts_v2");
        try { if (window.sessionStorage) window.sessionStorage.clear(); } catch (e) {}
        purgeKeyIndexedDb();
        notifyShellAccount(true);
        invalidateChromeCache();
        renderAll(true); showToast("All API keys & saved alt profiles wiped from browser storage."); return;
      }
      if (act === "refresh-all") { syncBuildAndAccount(true); return; }
      if (act === "toggle-admin") { if (!isOwner()) return; state.adminMode = !state.adminMode; renderAll(); return; }
      if (act === "toggle-module-lock") {
        if (!isOwner()) return;
        var modId = el.getAttribute("data-mod-id");
        if (modId) { state.moduleLocks[modId] = !isModuleLocked(modId); saveModuleLocks(state.moduleLocks); renderAll(); }
        return;
      }
      if (act === "open-whitelist-modal") { if (isOwner()) openWhitelistModal(); return; }
      if (act === "wl-add-one") {
        if (!isOwner()) return;
        var val = (document.getElementById("wlSingleInput").value || "").trim().toLowerCase();
        if (val) { state.whitelist = saveWhitelist(state.whitelist.concat([val])); renderChrome(); openWhitelistModal(); }
        return;
      }
      if (act === "wl-remove-one") {
        if (!isOwner()) return;
        var rm = state.whitelist[Number(el.getAttribute("data-wl-idx"))] || "";
        if (rm && rm !== OWNER_ACCOUNT) { state.whitelist = saveWhitelist(state.whitelist.filter(function (x) { return x !== rm; })); renderChrome(); openWhitelistModal(); }
        return;
      }
      if (act === "wl-save-bulk") {
        if (!isOwner()) return;
        var wlArea = document.getElementById("wlBulkArea");
        if (wlArea) { state.whitelist = saveWhitelist(wlArea.value.split(/[\n,]+/)); closeModal(); renderAll(); showToast("Whitelist updated."); }
        return;
      }
      if (act === "cycle-module-status") {
        if (!isOwner()) return;
        var stTgt = state.apps[idx];
        if (!stTgt) return;
        var curSt = getEffectiveModuleStatus(stTgt);
        var nextSt = curSt === "online" ? "maintenance" : (curSt === "maintenance" ? "offline" : "online");
        pushLiveModuleStatus(stTgt, nextSt, el);
        return;
      }
      if (act === "toggle-app-lock") {
        if (!isOwner()) return;
        var tgt = state.apps[idx];
        if (tgt) {
          tgt.accessMode = tgt.accessMode === "whitelist" ? "public" : "whitelist";
          saveApps(state.apps);
          renderAll();
          if (document.getElementById("modalBackdrop").classList.contains("open")) openWhitelistModal();
        }
        return;
      }
      if (act === "open-add-app-modal") { if (isOwner()) openAddAppModal(); return; }
      if (act === "confirm-add-app") {
        if (!isOwner()) return;
        var nm = (document.getElementById("addAppName").value || "").trim();
        if (!nm) return;
        var newId = "app-" + Date.now();
        var htmlPayload = document.getElementById("addAppHtml").value || "";
        var accessChoice = document.getElementById("addAppAccess").value || "public";
        var rawAddPin = (document.getElementById("addAppPin").value || "").trim();
        var pinHintVal = (document.getElementById("addAppPinHint").value || "").trim();
        var fileVerVal = (document.getElementById("addAppFileVer").value || "").trim() || extractMetaModuleVersion(htmlPayload) || "v1.0.0";
        var finalizeAdd = function (saltVal, hashVal) {
          state.apps.push(normalizeAppRecord({
            id: newId,
            name: nm,
            version: document.getElementById("addAppVer").value.trim() || "Module",
            fileVersion: fileVerVal,
            category: document.getElementById("addAppCat").value.trim() || "GW2 Tool",
            accessMode: accessChoice,
            description: document.getElementById("addAppDesc").value.trim() || "Custom companion module.",
            trusted: false,
            pinSalt: saltVal || "",
            pinHash: hashVal || "",
            pinVersion: hashVal ? 1 : 0,
            pinHint: pinHintVal
          }));
          state.moduleLocks[newId] = true; saveModuleLocks(state.moduleLocks); saveApps(state.apps);
          var done = function () {
            recordVersionEvent(nm, fileVerVal, "Added companion module (" + accessChoice + ")", htmlPayload.trim() ? fnv1aHex(htmlPayload) : "--");
            closeModal(); refreshPayloadStatuses(); renderAll();
          };
          if (htmlPayload.trim()) saveAppPayloadToDb(newId, htmlPayload).then(done); else done();
        };
        if (rawAddPin) {
          var sHex = generateSaltHex();
          hashPinForApp(newId, sHex, rawAddPin).then(function (hHex) { finalizeAdd(sHex, hHex); });
        } else {
          finalizeAdd("", "");
        }
        return;
      }
      if (act === "open-edit-app-modal") { if (isOwner()) openEditAppModal(idx); return; }
      if (act === "confirm-edit-app") {
        if (!isOwner()) return;
        var eIdx = Number(document.getElementById("editAppIdx").value), edApp = state.apps[eIdx];
        if (edApp && !isModuleLocked(edApp.id)) {
          edApp.name = document.getElementById("editAppName").value.trim() || edApp.name;
          edApp.version = document.getElementById("editAppVer").value.trim() || edApp.version;
          edApp.fileVersion = document.getElementById("editAppFileVer").value.trim() || edApp.fileVersion || "v1.0.0";
          edApp.category = document.getElementById("editAppCat").value.trim() || edApp.category;
          edApp.accessMode = document.getElementById("editAppAccess").value || edApp.accessMode;
          edApp.pinHint = (document.getElementById("editAppPinHint").value || "").trim();
          edApp.description = document.getElementById("editAppDesc").value.trim();
          var upHtml = document.getElementById("editAppHtml").value || "";
          var newEditPin = (document.getElementById("editAppPin").value || "").trim();
          var finishEdit = function () {
            if (upHtml.trim()) saveAppPayloadToDb(edApp.id, upHtml);
            saveApps(state.apps);
            recordVersionEvent(edApp.name, edApp.fileVersion, "Edited module metadata/script", upHtml.trim() ? fnv1aHex(upHtml) : "--");
            var oldFrame = document.getElementById("activeAppIframe");
            if (oldFrame && oldFrame.getAttribute("data-app-id") === edApp.id) oldFrame.removeAttribute("data-app-id");
            closeModal(); refreshPayloadStatuses(); renderAll();
          };
          if (newEditPin) {
            var eSalt = generateSaltHex();
            hashPinForApp(edApp.id, eSalt, newEditPin).then(function (eHash) {
              edApp.pinSalt = eSalt;
              edApp.pinHash = eHash;
              edApp.pinVersion = Number(edApp.pinVersion || 0) + 1;
              finishEdit();
            });
          } else {
            finishEdit();
          }
          return;
        }
        closeModal(); refreshPayloadStatuses(); renderAll();
        return;
      }
      if (act === "download-app-script") {
        if (!isOwner() || !state.adminMode) return;
        var dApp = state.apps[idx];
        if (dApp) resolveAppSrcdoc(dApp).then(function (code) { if (code) triggerFileDownload(dApp.fileHint || (dApp.id + ".html"), code); else showToast("No HTML attached to download yet."); });
        return;
      }
      if (act === "delete-app") {
        if (!isOwner()) return;
        var delApp = state.apps[idx];
        if (!delApp || delApp.trusted) return;
        openModal("Delete App — " + delApp.name,
          "\x3cp>Permanently remove \x3cstrong>" + escapeHtml(delApp.name) + "\x3c/strong> from the Depository and IndexedDB?\x3c/p>" +
          "\x3cdiv style='display:flex;justify-content:flex-end;gap:8px;margin-top:12px'>\x3cbutton type='button' class='btn' data-action='close-modal'>Cancel\x3c/button>" +
          "\x3cbutton type='button' class='btn btn-crimson' data-action='confirm-delete-app' data-idx='" + idx + "'>Confirm Delete\x3c/button>\x3c/div>");
        return;
      }
      if (act === "confirm-delete-app") {
        if (!isOwner()) return;
        var removedApp = state.apps[idx];
        state.apps = state.apps.filter(function (a, i) { return i !== idx || a.trusted; });
        saveApps(state.apps);
        if (removedApp && !removedApp.trusted) {
          deleteAppPayloadFromDb(removedApp.id);
          recordVersionEvent(removedApp.name, removedApp.fileVersion || "v1", "Removed custom module", "--");
        }
        closeModal();
        renderAll();
        showToast("Removed app from Depository.");
        return;
      }
      if (act === "backup-json") {
        if (!isOwner()) return;
        var payload = JSON.stringify({ shellVersion: SHELL_VERSION, whitelist: state.whitelist, apps: state.apps, moduleLocks: state.moduleLocks, versionHistory: state.versionHistory, psnaSpottedFeedUrl: state.psna.spottedFeedUrl || "" }, null, 2);
        openModal("Backup Depository Config JSON", "\x3ctextarea rows='10' style='width:100%;background:var(--bg-obsidian);border:1px solid var(--border-subtle);border-radius:8px;padding:8px;font-family:monospace;font-size:0.78rem'>" + escapeHtml(payload) + "\x3c/textarea>");
        return;
      }
      if (act === "restore-json") {
        if (!isOwner()) return;
        openModal("Restore Depository Config JSON", "\x3ctextarea id='restorePayload' rows='8' placeholder='Paste backup JSON...' style='width:100%;background:var(--bg-obsidian);border:1px solid var(--border-subtle);border-radius:8px;padding:8px;font-family:monospace;font-size:0.78rem'>\x3c/textarea>\x3cdiv style='text-align:right;margin-top:8px'>\x3cbutton type='button' class='btn btn-gold' data-action='confirm-restore-json'>Restore\x3c/button>\x3c/div>");
        return;
      }
      if (act === "confirm-restore-json") {
        if (!isOwner()) return;
        try {
          var obj = JSON.parse(document.getElementById("restorePayload").value);
          if (Array.isArray(obj.whitelist)) state.whitelist = saveWhitelist(obj.whitelist);
          if (obj.moduleLocks) { state.moduleLocks = Object.assign(state.moduleLocks, obj.moduleLocks); saveModuleLocks(state.moduleLocks); }
          if (Array.isArray(obj.apps) && obj.apps.length) { state.apps = obj.apps.map(normalizeAppRecord); saveApps(state.apps); }
          if (Array.isArray(obj.versionHistory)) { state.versionHistory = obj.versionHistory.slice(0, 60); SafeStore.set("tylex_dep_ver_history_v1", JSON.stringify(state.versionHistory)); }
          if (typeof obj.psnaSpottedFeedUrl === "string" && isAllowedSpottedFeedUrl(obj.psnaSpottedFeedUrl.trim())) { state.psna.spottedFeedUrl = obj.psnaSpottedFeedUrl.trim(); SafeStore.set("tylex_psna_feed_url_v1", state.psna.spottedFeedUrl); }
          closeModal(); refreshPayloadStatuses(); renderAll(); showToast("Restored Depository JSON config.");
        } catch (e) { openModal("Invalid JSON", "\x3cp>Could not parse JSON backup.\x3c/p>"); }
      }
    });

