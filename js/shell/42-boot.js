/* ============================================================================
   Tylex' GW2 App Depository - shell part 42 of 44: boot
   bootDepository(): the start-up sequence.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 19120-19302.
   ============================================================================ */
    function bootDepository() {
      var bootAccountRevision = shellAccountRevision;
      evaluateCspAllowlist();
      applyRouteFromUrlHash(true);
      applyDynamicGw2ThemeAndBackground(true);
      setTimeout(function () { syncLiveModuleStatuses(false); }, 150);
      setTimeout(function () { syncFestivalsAndEventsLive(false); }, 400);
      loadAccountProfilesIndexedDb().then(function (idbProfiles) {
        if (bootAccountRevision !== shellAccountRevision || SafeStore.get("tylex_gw2_key_wiped_v1") === "1") return;
        if (Array.isArray(idbProfiles) && idbProfiles.length > 0) {
          idbProfiles.forEach(function (pr) {
            if (pr && pr.name && TOKEN_RE.test(String(pr.key || "").trim())) {
              upsertSavedAccountProfile(pr.name, pr.key);
            }
          });
          invalidateChromeCache();
          renderChrome(true);
        }
      }).catch(function () {});
      renderAll(true);
      refreshPayloadStatuses();
      runResourceFactCheck(false);

      Promise.all([loadKeyIndexedDb(), loadPinUnlocksIndexedDb(), loadAchCatalogIndexedDb(), loadEventTimersCacheDb(), loadPsnaCacheDb(), loadMbrpCacheDb(), loadFestivalsCacheDb(), loadTodoListDb()]).then(function (idbRes) {
        var idbKey = (idbRes[0] || "").trim();
        var idbUnlocks = idbRes[1] || {};
        var idbAchCat = idbRes[2] || {};
        var idbEt = idbRes[3];
        if (idbEt && idbEt.data && idbEt.data.events) {
          state.eventTimers.data = idbEt.data;
          state.eventTimers.wikiExcludes = Array.isArray(idbEt.wikiExcludes) ? idbEt.wikiExcludes : [];
          state.eventTimers.wikiVersion = idbEt.wikiVersion || "";
          state.eventTimers.wikiRevisionTs = idbEt.wikiRevisionTs || "";
          state.eventTimers.lastFetched = "Cached";
          if (state.viewMode === "events-page") renderMainStage();
        }
        syncWikiEventTimers(false);
        var idbPsna = idbRes[4];
        if (idbPsna && idbPsna.data && Array.isArray(idbPsna.data.agents) && idbPsna.data.agents.length) {
          state.psna.data = idbPsna.data;
          state.psna.wikiRevisionTs = idbPsna.wikiRevisionTs || "";
          state.psna.lastFetched = "Cached";
          if (state.viewMode === "psna-page") renderMainStage();
          hydratePsnaRecipesLive(false);
          syncPsnaSpottedFeeds(false);
        }
        syncWikiPsnaData(false);
        var idbMbrp = idbRes[5];
        if (idbMbrp && idbMbrp.weeks) {
          state.mbrp.weeks = idbMbrp.weeks;
          state.mbrp.sourceLabel = idbMbrp.sourceLabel || "Cached Wiki";
          state.mbrp.wikiRevisionTs = idbMbrp.wikiRevisionTs || "";
          state.mbrp.selectedWeek = getCurrentMbrpWeekNumber();
          state.mbrp.lastFetched = "Cached";
          hydrateMbrpItemMetadataAndPrices(state.mbrp.weeks).then(function () {
            if (state.viewMode === "psna-page" && (state.psna.subTab === "mbrp" || state.psna.subTab === "rift")) renderMainStage();
          });
        }
        var idbFest = idbRes[6];
        var idbTodo = idbRes[7];
        if (Array.isArray(idbTodo) && idbTodo.length > 0 && !SafeStore.get("tylex_dep_todo_v1")) {
          state.todo.items = idbTodo;
        }
        if (idbFest && Array.isArray(idbFest.events) && idbFest.events.length > 0) {
          state.festivals.events = mergeWikiEventLists(idbFest.events, []);
          state.festivals.wikiFestivalNotes = idbFest.wikiFestivalNotes || {};
          state.festivals.wikiRevisionTs = idbFest.wikiRevisionTs || "";
          state.festivals.lastFetched = "Cached";
          if (state.viewMode === "festivals-page") renderMainStage();
        }
        syncFestivalsAndEventsLive(false);
        syncDailyTasksFromWikiAndApi(false);
        loadPatchNotesCacheDb().then(function (idbPn) {
          if (idbPn && Array.isArray(idbPn.items) && idbPn.items.length > 0 && (!state.patchNotes.items || state.patchNotes.items.length === 0)) {
            state.patchNotes.items = idbPn.items;
            state.patchNotes.wikiRevisionTs = idbPn.wikiRevisionTs || "";
            state.patchNotes.lastFetched = "Cached";
            if (state.viewMode === "patch-notes-page") renderMainStage();
          }
          syncPatchNotesFromWikiAndForum(false);
        }).catch(function () { syncPatchNotesFromWikiAndForum(false); });
        syncBlSalesFromWikiAndNews(false);
        if (idbAchCat && typeof idbAchCat === "object") {
          Object.keys(idbAchCat).forEach(function (aid) {
            if (idbAchCat[aid] && idbAchCat[aid].id) state.achievementsCatalog[aid] = idbAchCat[aid];
          });
        }
        if (idbUnlocks && Object.keys(idbUnlocks).length > 0) {
          state.pinUnlocks = mergePinUnlockMaps(state.pinUnlocks, idbUnlocks);
          SafeStore.set("tylex_dep_pin_unlocks_v1", JSON.stringify(state.pinUnlocks));
        }
        if (bootAccountRevision === shellAccountRevision && SafeStore.get("tylex_gw2_key_wiped_v1") !== "1" && (!state.apiKey || !TOKEN_RE.test(state.apiKey)) && TOKEN_RE.test(idbKey)) {
          state.apiKey = idbKey;
          SafeStore.set("tylex_gw2_api_key", idbKey);
          SafeStore.set("gw2_api_key", idbKey);
        } else if (bootAccountRevision === shellAccountRevision && state.apiKey && TOKEN_RE.test(state.apiKey)) {
          SafeStore.set("tylex_gw2_api_key", state.apiKey);
          SafeStore.set("gw2_api_key", state.apiKey);
          saveKeyIndexedDb(state.apiKey);
        }
        syncBuildAndAccount(true);
        runMinuteSyncCycle();
      });

      var minuteCycleBusy = false;
      function runMinuteSyncCycle() {
        if (minuteCycleBusy) return;
        if (typeof document !== "undefined" && document.hidden) return;
        minuteCycleBusy = true;
        var vm = state.viewMode || "home";
        var tasks = [];
        /* Lightweight account/build refresh; deep sync only every 5m or when on home/api-page */
        var deepStale = (Date.now() - Number(state.lastDeepSyncAt || 0)) >= 300000;
        if (vm === "home" || vm === "api-page") {
          tasks.push(Promise.resolve().then(function () { return syncBuildAndAccount(deepStale); }));
          tasks.push(Promise.resolve().then(function () { return runResourceFactCheck(false); }));
        } else {
          tasks.push(Promise.resolve().then(function () { return syncBuildAndAccount(false); }));
        }
        if (vm === "events-page") {
          tasks.push(Promise.resolve().then(function () { return syncWikiEventTimers(false); }));
        } else if (vm === "psna-page") {
          tasks.push(Promise.resolve().then(function () { return syncPsnaSpottedFeeds(false); }));
          if (state.psna.subTab === "mbrp") {
            tasks.push(Promise.resolve().then(function () { return state.mbrp.weeks ? refreshMbrpPricesOnly() : syncWikiMapBonusProfit(false); }));
          } else if (state.psna.subTab === "recipes") {
            tasks.push(Promise.resolve().then(function () { return hydratePsnaRecipesLive(false); }));
          }
        } else if (vm === "festivals-page") {
          tasks.push(Promise.resolve().then(function () { return syncFestivalsAndEventsLive(false); }));
        } else if (vm === "bl-sales-page") {
          tasks.push(Promise.resolve().then(function () { return syncBlSalesFromWikiAndNews(false); }));
        } else if (vm === "patch-notes-page") {
          tasks.push(Promise.resolve().then(function () { return syncPatchNotesFromWikiAndForum(false); }));
        } else if (vm === "daily-tasks-page") {
          tasks.push(Promise.resolve().then(function () { return syncDailyTasksFromWikiAndApi(false); }));
        } else if (vm === "todo-page" && state.account && TOKEN_RE.test((state.apiKey || "").trim())) {
          tasks.push(Promise.resolve().then(function () { return autoSyncTodoWithAccount(); }));
        }
        applyDynamicGw2ThemeAndBackground(false);
        var settleAll = typeof Promise.allSettled === "function"
          ? Promise.allSettled(tasks)
          : Promise.all(tasks.map(function (p) { return Promise.resolve(p).catch(function () {}); }));
        settleAll.then(function () { minuteCycleBusy = false; }, function () { minuteCycleBusy = false; });
      }

      var depCountdown = 60;
      var lastEtRenderMin = Math.floor(getCurrentUtcMinutesFloat());
      var lastPsnaLocKey = getUtcDateKeyFromDate(getPsnaActiveLocationDate());
      var lastPsnaResetKey = getPsnaDailyResetKey();
      setInterval(function () {
        updateEventTimersLiveClockInPlace();
        updateHomeLiveClocksInPlace();
        updatePsnaLiveCountdownsInPlace();
        updateFestivalsLiveCountdownsInPlace();
        var curMinInt = Math.floor(getCurrentUtcMinutesFloat());
        if (state.viewMode === "events-page" && curMinInt !== lastEtRenderMin) {
          lastEtRenderMin = curMinInt;
          renderMainStage();
        }
        var curPsnaLocKey = getUtcDateKeyFromDate(getPsnaActiveLocationDate());
        var curPsnaResetKey = getPsnaDailyResetKey();
        if (curPsnaLocKey !== lastPsnaLocKey || curPsnaResetKey !== lastPsnaResetKey) {
          lastPsnaLocKey = curPsnaLocKey;
          lastPsnaResetKey = curPsnaResetKey;
          if (state.viewMode === "psna-page") renderMainStage();
        }
        var bEl = document.getElementById("liveAutoSyncBadge");
        if (state.rateBackoffSec > 0) {
          state.rateBackoffSec -= 1;
          if (bEl) bEl.textContent = "Backoff: " + state.rateBackoffSec + "s";
          return;
        }
        depCountdown -= 1;
        if (0 >= depCountdown) {
          depCountdown = 60;
          if (bEl) bEl.textContent = "Live Sync: Syncing...";
          runMinuteSyncCycle();
        } else if (bEl) {
          bEl.textContent = "Live Sync: " + depCountdown + "s";
        }
      }, 1000);
    }


