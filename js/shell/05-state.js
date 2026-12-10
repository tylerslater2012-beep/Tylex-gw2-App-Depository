/* ============================================================================
   Tylex' GW2 App Depository - shell part 05 of 44: state
   The shared state object used by every page.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 2267-2633.
   ============================================================================ */
    var state = {
      apiKey: stripUrlToken() || SafeStore.get("tylex_gw2_api_key") || SafeStore.get("gw2_api_key") || "",
      savedAccounts: (function () {
        try {
          var raw = SafeStore.get("tylex_gw2_saved_accounts_v2");
          var arr = raw ? JSON.parse(raw) : [];
          return Array.isArray(arr) ? arr.filter(function (x) { return x && x.name && TOKEN_RE.test(String(x.key || "").trim()); }) : [];
        } catch (e) { return []; }
      })(),
      guestCardDismissed: SafeStore.get("tylex_v2_guest_card_dismissed") === "1",
      account: null,
      tokenInfo: null,
      wallet: [],
      currenciesCatalog: Object.create(null),
      characters: [],
      characterInventories: [],
      sharedInventory: [],
      bankItems: [],
      materialItems: [],
      materialCategories: Object.create(null),
      deliveryItems: [],
      deliveryCoins: 0,
      bltcCurrentSells: [],
      bltcCurrentBuys: [],
      bltcScopeMissing: false,
      bltcSyncError: "",
      bltcLoaded: false,
      effLeaderboard: {
        status: "STANDBY",
        rank: null,
        percentile: null,
        totalAccounts: null,
        note: "Sync API key & probe GW2Efficiency leaderboard",
        lastChecked: "Pending"
      },
      legendaryArmory: [],
      accountAchievements: [],
      accountRecipesMap: Object.create(null),
      accountRecipesLoaded: false,
      accountRecipesScopeMissing: false,
      pvpStats: null,
      guildDetailsList: [],
      accountUnlocks: {
        minis: [],
        mounts: [],
        dyes: [],
        mailcarriers: [],
        outfits: [],
        finishers: [],
        gliders: [],
        novelties: [],
        skiffs: [],
        emotes: [],
        jadebots: [],
        homeNodes: []
      },
      unlockCatalog: {
        minis: Object.create(null),
        mounts: Object.create(null),
        dyes: Object.create(null),
        mailcarriers: Object.create(null),
        outfits: Object.create(null),
        finishers: Object.create(null),
        gliders: Object.create(null),
        novelties: Object.create(null),
        skiffs: Object.create(null),
        emotes: Object.create(null),
        jadebots: Object.create(null),
        homeNodes: Object.create(null),
        mountSkins: Object.create(null),
        skins: Object.create(null)
      },
      unlockItemPrices: Object.create(null),
      wikiGemPrices: Object.create(null),
      wikiGemPricesLoaded: false,
      wikiGemPricesPromise: null,
      homesteadDecorations: [],
      homesteadGlyphs: [],
      recipesCatalog: Object.create(null),
      achievementsCatalog: Object.create(null),
      achievementDetailsCache: Object.create(null),
      achFailedChunks: 0,
      pendingDeepLink: null,
      itemCatalog: Object.create(null),
      dwNameToIds: Object.create(null),
      dwIndexLoaded: false,
      dwIndexPromise: null,
      tpPrices: Object.create(null),
      buildId: SafeStore.get("tylex_gw2_build_id") || "",
      prevBuildId: SafeStore.get("tylex_gw2_build_id") || "",
      patchDriftDetected: false,
      lastSync: "Pending",
      lastDeepSyncAt: 0,
      apiSyncing: false,
      rateBackoffSec: 0,
      whitelist: loadWhitelist(),
      apps: loadApps(),
      payloadStatus: Object.create(null),
      payloadMeta: Object.create(null),
      childHealth: Object.create(null),
      moduleLocks: loadModuleLocks(),
      versionHistory: loadVersionHistory(),
      pinUnlocks: loadPinUnlocks(),
      pinErrorMsg: "",
      viewMode: "home",
      apiSubTab: "items",
      auditModalTab: "resources",
      eventTimers: {
        loading: false,
        error: "",
        wikiVersion: "",
        wikiRevisionTs: "",
        lastFetched: "Pending",
        lastFetchedAt: 0,
        data: null,
        wikiExcludes: [],
        offsetMin: 0,
        use12h: SafeStore.get("tylex_et_12h") === "1",
        useUtc: SafeStore.get("tylex_et_utc") === "1",
        showFestivals: SafeStore.get("tylex_et_fest") === "1",
        hideEmptyRows: SafeStore.get("tylex_et_hide_empty") === "1",
        viewMode: SafeStore.get("tylex_et_view") || "list",
        search: "",
        categoryFilter: "all",
        hiddenKeys: (function () {
          try {
            var arr = JSON.parse(SafeStore.get("tylex_et_hidden_v1") || "[]");
            return Array.isArray(arr) ? arr : [];
          } catch (e) { return []; }
        })()
      },
      psna: {
        subTab: "agents",
        viewMode: SafeStore.get("tylex_psna_view") || "list",
        loading: false,
        error: "",
        wikiRevisionTs: "",
        lastFetched: "Pending",
        lastFetchedAt: 0,
        data: null,
        selectedDayKey: "live",
        showSchedule: false,
        recipeSearch: "",
        recipeFilter: "all",
        recipeSort: "spotted",
        recipePricingBusy: false,
        recipesLastSynced: "Pending",
        recipesResolvedCount: 0,
        recipesProgressMsg: "",
        recipesError: "",
        autoCheckOnCopy: SafeStore.get("tylex_psna_autocopy") !== "0",
        visitedStore: (function () {
          try {
            var parsed = JSON.parse(SafeStore.get("tylex_psna_visited_v1") || "{}");
            return (parsed && typeof parsed === "object") ? parsed : {};
          } catch (e) { return {}; }
        })(),
        spottedStore: (function () {
          try {
            var parsed = JSON.parse(SafeStore.get("tylex_psna_spotted_v1") || "{}");
            return (parsed && typeof parsed === "object") ? parsed : {};
          } catch (e) { return {}; }
        })(),
        spottedFeedUrl: (SafeStore.get("tylex_psna_feed_url_v1") || String(BUNDLED_CONFIG.psnaSpottedFeedUrl || "")).trim(),
        spottedSyncBusy: false,
        spottedFeedStatus: "STANDBY",
        spottedFeedNote: "Waiting for live sync check",
        spottedFeedLastSynced: "Pending",
        spottedFeedSource: ""
      },
      mbrp: {
        loading: false,
        progressMsg: "",
        error: "",
        sourceLabel: "",
        wikiRevisionTs: "",
        lastFetched: "Pending",
        lastFetchedAt: 0,
        tpLastSynced: "Pending",
        weeks: null,
        selectedWeek: 0,
        priceMode: "sell",
        sortMode: "profit",
        expandedZoneKey: ""
      },
      festivals: {
        loading: false,
        error: "",
        wikiRevisionTs: "",
        effStatus: "PENDING",
        effNote: "Checking GW2Efficiency probe...",
        lastFetched: "Pending",
        lastFetchedAt: 0,
        events: [],
        wikiFestivalNotes: {},
        search: "",
        filterKind: "all",
        useUtc: SafeStore.get("tylex_fest_utc") === "1",
        viewMode: SafeStore.get("tylex_fest_view") || "list",
        showHistory: false
      },
      blSales: {
        individualItemsOnly: true,
        loading: false,
        error: "",
        wikiRevisionTs: "",
        lastFetched: "Pending",
        lastFetchedAt: 0,
        search: "",
        statusFilter: "all",
        typeFilter: "all",
        useUtc: SafeStore.get("tylex_bl_sales_utc") === "1",
        viewMode: SafeStore.get("tylex_bl_sales_view") || "items",
        items: []
      },
      patchNotes: {
        loading: false,
        error: "",
        wikiRevisionTs: "",
        lastFetched: "Pending",
        lastFetchedAt: 0,
        search: "",
        filterKind: "all",
        page: 0,
        items: [],
        expandedIds: Object.create(null)
      },
      todo: (function () {
        var defaultTodo = [];
        var savedRaw = SafeStore.get("tylex_dep_todo_v1");
        var list = defaultTodo;
        if (savedRaw) {
          try {
            var p = JSON.parse(savedRaw);
            if (Array.isArray(p)) list = p;
          } catch (e) {}
        }
        return {
          items: list,
          manualTitle: "",
          manualCategory: "General",
          manualNotes: "",
          searchQuery: "",
          searching: false,
          searchError: "",
          candidates: [],
          filterStatus: "all",
          effStatus: "PENDING",
          effNote: "Checking GW2Efficiency probe...",
          lastSyncedAt: "Pending",
          byAccount: (function () {
            try {
              var p = JSON.parse(SafeStore.get("tylex_dep_todo_by_acct_v1") || "{}");
              return (p && typeof p === "object") ? p : {};
            } catch (e) { return {}; }
          })(),
          boundAccountLower: "",
          cloudSyncUrl: (SafeStore.get("tylex_dep_todo_sync_url_v1") || String(BUNDLED_CONFIG.todoSyncUrl || "")).trim(),
          cloudSyncStatus: "LOCAL-ONLY",
          cloudSyncNote: "Per-account local/IDB storage active; optional cloud endpoint saves per GW2 account across devices",
          cloudLastSynced: "Pending",
          cloudBusy: false,
          apiConfirmedAccountId: "",
          apiConfirmedAccountName: "",
          apiLastConfirmedAt: "Pending",
          apiAutoSaveStatus: "STANDBY",
          subTab: "list",
          dailyTasks: [],
          dailyLoading: false,
          dailyError: "",
          dailyLastSynced: "Pending",
          dailyDateKey: "",
          dailyHiddenIds: (function () {
            try {
              var arr = JSON.parse(SafeStore.get("tylex_dep_daily_tasks_hidden_v1") || "[]");
              return Array.isArray(arr) ? arr : [];
            } catch (e) { return []; }
          })(),
          dailyDoneStore: (function () {
            try {
              var p = JSON.parse(SafeStore.get("tylex_dep_daily_tasks_done_v1") || "{}");
              return (p && typeof p === "object") ? p : {};
            } catch (e) { return {}; }
          })(),
          dailyExpandedId: "",
          dailyDetailCache: Object.create(null),
          dailyHideDone: SafeStore.get("tylex_dep_daily_hide_done_v1") === "1",
          dailyShowHidden: SafeStore.get("tylex_dep_daily_show_hidden_v1") === "1",
          dailyAutoHideInactiveFestivals: SafeStore.get("tylex_dep_daily_autohide_fest_v1") !== "0",
          dailyCollapsedCats: (function () {
            try {
              var p = JSON.parse(SafeStore.get("tylex_dep_daily_cat_col_v1") || "{}");
              return (p && typeof p === "object") ? p : {};
            } catch (e) { return {}; }
          })(),
          dailyAutoCheckedMap: {}
        };
      })(),
      itemSearch: "",
      allItemSearchQuery: "",
      allItemSearchCategory: "all",
      allItemSearchResults: [],
      allItemSearchLoading: false,
      allItemSearchLastQuery: "",
      allItemSearchDropdownOpen: false,
      allItemSearchSuggestIndex: -1,
      itemLocationFilter: "all",
      itemGroupBy: "category",
      itemSortBy: "value",
      itemSortDir: "desc",
      itemHideZeroVal: false,
      itemPricedOnly: false,
      itemExoticPlusOnly: false,
      itemMultiLocOnly: false,
      itemBltcOnly: false,
      contactRequests: (function () {
        try {
          var raw = SafeStore.get("tylex_dep_contact_req_v1");
          var arr = raw ? JSON.parse(raw) : [];
          return Array.isArray(arr) ? arr : [];
        } catch (e) { return []; }
      })(),
      contactDraft: { name: "", email: "", gw2User: "", kind: "Feature Request", message: "" },
      contactReplyDrafts: Object.create(null),
      siteSupport: (function () {
        try {
          var raw = SafeStore.get("tylex_dep_support_log_v1");
          var arr = raw ? JSON.parse(raw) : [];
          return {
            payments: Array.isArray(arr) ? arr : [],
            draftDate: "",
            draftTime: "",
            draftAmount: "",
            draftNote: "",
            embedOpen: true
          };
        } catch (e) {
          return { payments: [], draftDate: "", draftTime: "", draftAmount: "", draftNote: "", embedOpen: true };
        }
      })(),
      apiItemsDefaultCollapsed: false,
      etSoonOnly: false,
      etHidePassed: SafeStore.get("tylex_et_hide_passed_v1") === "1",
      psnaHideVisited: SafeStore.get("tylex_psna_hide_visited_v1") === "1",
      psnaNeededOnly: false,
      festHideHistory: SafeStore.get("tylex_fest_hide_hist_v1") === "1",
      blActiveOnly: false,
      allSearchOwnedOnly: false,
      allSearchCraftableOnly: false,
      allSearchHasMapOnly: false,
      themeBiasMode: SafeStore.get("tylex_gw2_theme_bias") || "auto",
      apiItemsCatToggles: Object.create(null),
      activeAppId: "fishing-tracker-full",
      adminMode: false,
      longPressTimer: null,
      suppressClick: false,
      footerTaps: 0,
      footerTimer: null,
      resourceAudit: {
        running: false,
        lastChecked: "Pending",
        gw2Api: { status: "PENDING", buildId: "", gemToGold100: null, note: "Waiting for sync" },
        gw2Wiki: { status: "PENDING", latestUpdate: "", pages: [], note: "Waiting for check" },
        gw2Eff: { status: "PENDING", reachable: false, note: "Waiting for probe" },
        cspCheck: { pass: false, missing: [] }
      }
    };
