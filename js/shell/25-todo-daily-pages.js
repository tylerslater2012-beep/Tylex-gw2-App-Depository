/* ============================================================================
   Tylex' GW2 App Depository - shell part 25 of 44: todo-daily-pages
   Daily Tasks page and To Do List page.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 12105-12414.
   ============================================================================ */
    function renderDailyTasksSubTab() {
      var td = state.todo;
      var tasks = Array.isArray(td.dailyTasks) && td.dailyTasks.length > 0 ? td.dailyTasks : buildDefaultGw2EfficiencyDailyGroups();
      var hiddenIds = Array.isArray(td.dailyHiddenIds) ? td.dailyHiddenIds : [];
      var doneMap = getDailyTaskDoneMapToday();
      var hideDone = Boolean(td.dailyHideDone);
      var showHidden = Boolean(td.dailyShowHidden);
      var autoHideFest = td.dailyAutoHideInactiveFestivals !== false;
      var colMap = td.dailyCollapsedCats || {};

      var catOrder = [];
      var byCat = Object.create(null);
      tasks.forEach(function (tk) {
        if (!tk) return;
        var cName = tk.category || "Daily";
        if (catOrder.indexOf(cName) === -1) catOrder.push(cName);
        if (!byCat[cName]) byCat[cName] = [];
        byCat[cName].push(tk);
      });

      var activeCatNames = [];
      var hiddenInactiveFestCats = [];
      catOrder.forEach(function (cName) {
        if (isFestivalDailyGroup(cName)) {
          var liveFest = getActiveFestivalMatchForGroup(cName);
          if (liveFest) {
            activeCatNames.push(cName);
          } else if (autoHideFest) {
            hiddenInactiveFestCats.push(cName);
          } else {
            activeCatNames.push(cName);
          }
        } else {
          activeCatNames.push(cName);
        }
      });

      var activePoolTasks = tasks.filter(function (tk) {
        return tk && activeCatNames.indexOf(tk.category || "Daily") !== -1;
      });
      var totalAll = activePoolTasks.length;
      var totalDoneAll = activePoolTasks.filter(function (tk) { return Boolean(doneMap[String(tk.id)]); }).length;
      var pctAll = totalAll > 0 ? ((totalDoneAll / totalAll) * 100).toFixed(1) : "0.0";

      var festSyncNote = (state.festivals && state.festivals.lastFetched && state.festivals.lastFetched !== "Pending")
        ? ("Synced with Festivals & Events (" + escapeHtml(state.festivals.lastFetched) + ")")
        : "Synced with Festivals & Events calendar";

      var topCompletionBanner = "\x3cdiv class='psna-progress-wrap'>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px'>" +
        "\x3cdiv>\x3cstrong style='color:var(--gold-bright);font-size:0.96rem'>You have completed " + totalDoneAll + " of " + totalAll + " (" + pctAll + "%) dailies\x3c/strong>" +
        "\x3cdiv class='sub' id='dailyResetCountdownLine'>Daily reset is in " + escapeHtml(formatDailyResetCountdownLong()) + " • Auto-unchecks at 00:00 UTC • " + festSyncNote + " • Synced: " + escapeHtml(td.dailyLastSynced) + "\x3c/div>\x3c/div>" +
        "\x3cdiv style='display:flex;gap:6px;flex-wrap:wrap;align-items:center'>" +
        "\x3cbutton type='button' class='btn btn-sky' data-action='daily-task-sync'>" + (td.dailyLoading ? "Syncing..." : "Auto-Sync Now") + "\x3c/button>" +
        "\x3cbutton type='button' class='btn' data-action='go-festivals-page'>Festivals &amp; Events &rarr;\x3c/button>" +
        "\x3ca class='btn' style='text-decoration:none;display:inline-flex;align-items:center' href='https://gw2efficiency.com/tasks/daily' target='_blank' rel='noopener noreferrer'>GW2Efficiency Daily &nearr;\x3c/a>\x3c/div>\x3c/div>" +
        "\x3cdiv class='psna-progress-bar-bg'>\x3cdiv class='psna-progress-bar-fill' style='width:" + Math.min(100, Number(pctAll)) + "%'>\x3c/div>\x3c/div>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;padding-top:4px;border-top:1px solid rgba(255,255,255,0.06);font-size:0.8rem'>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:12px;align-items:center'>" +
        "\x3cspan>\x3cstrong>Hide done:\x3c/strong> " +
        "\x3cbutton type='button' class='" + (hideDone ? "btn btn-gold" : "btn") + "' style='min-height:28px;padding:2px 8px;font-size:0.74rem' data-action='daily-set-hide-done' data-val='1'>Yes\x3c/button> / " +
        "\x3cbutton type='button' class='" + (!hideDone ? "btn btn-gold" : "btn") + "' style='min-height:28px;padding:2px 8px;font-size:0.74rem' data-action='daily-set-hide-done' data-val='0'>No\x3c/button>\x3c/span>" +
        "\x3cspan>\x3cbutton type='button' class='btn' style='min-height:28px;padding:2px 9px;font-size:0.74rem' data-action='daily-collapse-all'>Collapse all\x3c/button> / " +
        "\x3cbutton type='button' class='btn' style='min-height:28px;padding:2px 9px;font-size:0.74rem' data-action='daily-expand-all'>Expand all\x3c/button>\x3c/span>" +
        "\x3cspan>\x3cstrong>Auto-hide inactive festivals:\x3c/strong> " +
        "\x3cbutton type='button' class='" + (autoHideFest ? "btn btn-emerald" : "btn") + "' style='min-height:28px;padding:2px 8px;font-size:0.74rem' data-action='daily-set-autohide-fest' data-val='1'>Yes\x3c/button> / " +
        "\x3cbutton type='button' class='" + (!autoHideFest ? "btn btn-emerald" : "btn") + "' style='min-height:28px;padding:2px 8px;font-size:0.74rem' data-action='daily-set-autohide-fest' data-val='0'>No\x3c/button>\x3c/span>" +
        "\x3cspan>\x3cstrong>Show " + hiddenIds.length + " hidden dailies:\x3c/strong> " +
        "\x3cbutton type='button' class='" + (showHidden ? "btn btn-amber" : "btn") + "' style='min-height:28px;padding:2px 8px;font-size:0.74rem' data-action='daily-set-show-hidden' data-val='1'>Yes\x3c/button> / " +
        "\x3cbutton type='button' class='" + (!showHidden ? "btn btn-amber" : "btn") + "' style='min-height:28px;padding:2px 8px;font-size:0.74rem' data-action='daily-set-show-hidden' data-val='0'>No\x3c/button>\x3c/span>" +
        "\x3c/div>" +
        (hiddenIds.length > 0 ? ("\x3cbutton type='button' class='btn' style='min-height:28px;padding:2px 9px;font-size:0.74rem' data-action='daily-task-restore-hidden'>Unhide All (" + hiddenIds.length + ")\x3c/button>") : "") +
        "\x3c/div>" +
        (hiddenInactiveFestCats.length > 0
          ? ("\x3cdiv class='sub' style='font-size:0.75rem;color:var(--sky)'>Auto-hidden inactive festival dailies (" + hiddenInactiveFestCats.length + "): " + escapeHtml(hiddenInactiveFestCats.join(", ")) + " • Synced with Festivals &amp; Events.\x3c/div>")
          : "") +
        "\x3c/div>";

      var catCardsHtml = "\x3cdiv class='inv-cat-stack'>";
      activeCatNames.forEach(function (cName) {
        var cAllItems = byCat[cName] || [];
        var cDoneCount = cAllItems.filter(function (x) { return Boolean(doneMap[String(x.id)]); }).length;
        var filteredItems = cAllItems.filter(function (tk) {
          var tid = String(tk.id);
          var isHidden = hiddenIds.indexOf(tid) !== -1;
          if (isHidden && !showHidden) return false;
          if (hideDone && Boolean(doneMap[tid])) return false;
          return true;
        });
        var isCollapsed = Boolean(colMap[cName]);
        var chev = isCollapsed ? "&#9654;" : "&#9660;";
        var liveFestMatch = isFestivalDailyGroup(cName) ? getActiveFestivalMatchForGroup(cName) : null;
        var catDesc = getDailyCategoryDescription(cName);

        var rowsHtml = "";
        if (!isCollapsed) {
          rowsHtml += "\x3cdiv class='sub' style='padding:8px 12px 2px;font-size:0.75rem;line-height:1.38'>" + escapeHtml(catDesc) + "\x3c/div>";
          if (filteredItems.length === 0) {
            rowsHtml += "\x3cdiv class='sub' style='padding:8px 14px 12px'>" +
              (cAllItems.length === 0
                ? "You have not created any custom dailies yet! Add items in To Do List or track your daily routines here."
                : "All items in this group are currently completed or hidden.") +
              "\x3c/div>";
          } else {
            rowsHtml += "\x3cdiv class='daily-condensed-grid'>" + filteredItems.map(function (tk) {
              var tid = String(tk.id);
              var isDone = Boolean(doneMap[tid]);
              var isHidden = hiddenIds.indexOf(tid) !== -1;
              var det = td.dailyDetailCache[tid] || null;
              var wikiHref = buildWikiPageUrl(tk.wikiTitle || tk.title);
              var hintSub = tk.method || (tk.category || "Daily");
              return "\x3cdiv class='daily-cond-card" + (isDone ? " is-done" : "") + "'>" +
                "\x3cdiv class='daily-cond-main' data-action='daily-task-open-modal' data-daily-id='" + escapeHtml(tid) + "' title='Click for description &amp; step-by-step guide'>" +
                "\x3cinput type='checkbox' data-daily-check-id='" + escapeHtml(tid) + "'" + (isDone ? " checked" : "") + " style='width:17px;height:17px;cursor:pointer;flex-shrink:0;accent-color:var(--gold)'/>" +
                renderDailyTaskGlyphHtml(tk, det) +
                "\x3cdiv style='min-width:0;flex:1'>" +
                "\x3cdiv class='daily-cond-title'>" + escapeHtml(tk.title) + (isHidden ? " \x3cspan class='badge badge-pin'>HIDDEN\x3c/span>" : "") + "\x3c/div>" +
                "\x3cdiv class='daily-cond-sub'>" + escapeHtml(hintSub) + "\x3c/div>" +
                "\x3c/div>\x3c/div>" +
                "\x3cdiv style='display:flex;gap:5px;align-items:center;flex-shrink:0'>" +
                "\x3ca class='btn' style='min-height:26px;padding:2px 8px;font-size:0.71rem;text-decoration:none;display:inline-flex;align-items:center' href='" + escapeHtml(wikiHref) + "' target='_blank' rel='noopener noreferrer' title='Open GW2 Wiki page'>Wiki\x3c/a>" +
                "\x3cbutton type='button' class='btn' style='min-height:26px;padding:2px 7px;font-size:0.71rem' data-action='daily-task-hide' data-daily-id='" + escapeHtml(tid) + "' title='Hide daily'>x\x3c/button>" +
                "\x3c/div>\x3c/div>";
            }).join("") + "\x3c/div>";
          }
        }

        catCardsHtml += "\x3cdiv class='inv-cat-card" + (!isCollapsed ? " is-open" : "") + "'>" +
          "\x3cbutton type='button' class='inv-cat-head' data-action='daily-toggle-cat' data-daily-cat='" + escapeHtml(cName) + "'>" +
          "\x3cspan class='inv-cat-title-wrap'>\x3cspan class='inv-cat-chev'>" + chev + "\x3c/span>\x3cspan>" + escapeHtml(cName) + "\x3c/span>" +
          (liveFestMatch ? " \x3cspan class='badge badge-ok'>FESTIVAL ACTIVE NOW\x3c/span>" : "") +
          "\x3c/span>" +
          "\x3cspan class='inv-cat-meta'>\x3cspan class='badge " + (cDoneCount === cAllItems.length && cAllItems.length > 0 ? "badge-ok" : "") + "'>" + cDoneCount + " of " + cAllItems.length + "\x3c/span>\x3c/span>\x3c/button>" +
          rowsHtml +
          "\x3c/div>";
      });
      catCardsHtml += "\x3c/div>";

      return topCompletionBanner + catCardsHtml;
    }

    function renderDailyTasksPage() {
      var td = state.todo;
      var tasks = Array.isArray(td.dailyTasks) && td.dailyTasks.length > 0 ? td.dailyTasks : buildDefaultGw2EfficiencyDailyGroups();
      var doneMap = getDailyTaskDoneMapToday();
      var doneCount = tasks.filter(function (tk) { return tk && Boolean(doneMap[String(tk.id)]); }).length;

      var header = "\x3csection class='todo-shell'>" +
        "\x3cdiv class='app-page-bar'>" +
        "\x3cdiv>\x3ch2 style='margin:0;color:var(--gold-bright)'>GW2 Daily Tasks (Wiki &amp; API Synced)\x3c/h2>" +
        "\x3cdiv class='sub'>Resets at 00:00 UTC • Auto-unchecks on reset • Click any item for obtain method, recipe &amp; material TP costs in-place\x3c/div>\x3c/div>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:8px;align-items:center'>" +
        "\x3cspan class='badge " + (state.account ? "badge-ok" : "badge-pin") + "'>" + (state.account ? ("Account: " + escapeHtml(state.account.name)) : "Guest Local") + "\x3c/span>" +
        "\x3cspan class='badge badge-ok'>" + doneCount + " / " + tasks.length + " Done\x3c/span>" +
        "\x3cbutton type='button' class='btn btn-gold' data-action='daily-open-in-craft-module'>Crafting Module &rarr;\x3c/button>" +
        "\x3cbutton type='button' class='btn' data-action='go-todo-page'>To Do List\x3c/button>" +
        "\x3cbutton type='button' class='btn' data-action='go-home'>&larr; Home\x3c/button>" +
        "\x3c/div>\x3c/div>" +
        renderDailyTasksSubTab() +
        "\x3c/section>";
      return header;
    }

    function renderTodoPage() {
      var td = state.todo;
      var allItems = Array.isArray(td.items) ? td.items : [];
      var doneCount = allItems.filter(function (x) { return x && x.done; }).length;
      var openCount = allItems.length - doneCount;
      var fStatus = td.filterStatus || "all";

      var visible = allItems.filter(function (it) {
        if (!it) return false;
        if (fStatus === "open" && it.done) return false;
        if (fStatus === "done" && !it.done) return false;
        return true;
      });

      var header = "\x3csection class='todo-shell'>" +
        "\x3cdiv class='app-page-bar'>" +
        "\x3cdiv>\x3ch2 style='margin:0;color:var(--gold-bright)'>GW2 Account To Do List (Wiki &amp; GW2Efficiency Synced)\x3c/h2>" +
        "\x3cdiv class='sub'>Add manually or search GW2 Wiki &amp; GW2Efficiency to populate items, icons &amp; steps • Reorder, edit &amp; inspect details • Eff: " + escapeHtml(td.effStatus) + "\x3c/div>\x3c/div>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:8px;align-items:center'>" +
        "\x3cspan class='badge " + (state.account ? "badge-ok" : "badge-pin") + "'>" + (state.account ? ("Account: " + escapeHtml(state.account.name)) : "Guest Local") + "\x3c/span>" +
        "\x3cspan class='badge " + (state.account ? "badge-ok" : "badge-mod-lock") + "'>" + escapeHtml(td.apiAutoSaveStatus || "STANDBY") + "\x3c/span>" +
        "\x3cspan class='badge badge-ok'>" + doneCount + " / " + allItems.length + " Done\x3c/span>" +
        (isOwner() && state.adminMode ? ("\x3cbutton type='button' class='btn btn-sky' data-action='todo-open-sync-modal'>" + (td.cloudSyncUrl ? "Account Sync: ON" : "Account Sync") + "\x3c/button>") : "") +
        "\x3cbutton type='button' class='btn' data-action='go-home'>&larr; Home\x3c/button>" +
        "\x3c/div>\x3c/div>";

      var addPanelHtml = "\x3cdiv class='todo-add-panel'>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:8px;align-items:center'>" +
        "\x3cinput type='text' class='input' id='todoManualInput' value='" + escapeHtml(td.manualTitle) + "' placeholder='Add a custom to do item manually (e.g. Collect 3.5M karma)...' style='flex:2;min-width:230px'/>" +
        "\x3cselect class='select' id='todoManualCat' style='min-width:165px'>" +
        ["General", "Legendary", "Collections", "Crafting", "Currency & Farming"].map(function (c) {
          return "\x3coption value='" + escapeHtml(c) + "'" + (td.manualCategory === c ? " selected" : "") + ">" + escapeHtml(c) + "\x3c/option>";
        }).join("") +
        "\x3c/select>" +
        "\x3cbutton type='button' class='btn btn-gold' data-action='todo-add-manual'>+ Add Item\x3c/button>" +
        "\x3c/div>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding-top:8px;border-top:1px solid rgba(255,255,255,0.06)'>" +
        "\x3cinput type='text' class='input' id='todoSearchInput' value='" + escapeHtml(td.searchQuery) + "' placeholder='Search GW2 Wiki &amp; GW2Efficiency (e.g. \x22craft nevermore legendary\x22, \x22Wages of Stars\x22, \x22Sap\x22)...' style='flex:2;min-width:250px'/>" +
        "\x3cbutton type='button' class='btn btn-sky' data-action='todo-search-wiki'>" + (td.searching ? "Syncing..." : "Sync &amp; Search Wiki / Eff") + "\x3c/button>" +
        (td.candidates.length > 0 ? "\x3cbutton type='button' class='btn' data-action='todo-clear-search'>Clear Results\x3c/button>" : "") +
        "\x3c/div>" +
        (td.searchError ? ("\x3cdiv style='color:#fecdd3;font-size:0.78rem'>" + escapeHtml(td.searchError) + "\x3c/div>") : "");

      if (td.candidates.length > 0) {
        addPanelHtml += "\x3cdiv class='todo-search-results'>" + td.candidates.map(function (cand, ci) {
          return "\x3cdiv class='todo-cand-card'>" +
            "\x3cdiv style='display:flex;align-items:center;gap:8px;min-width:0'>" +
            "\x3cimg class='item-icon' style='width:28px;height:28px;flex-shrink:0' src='" + escapeHtml(cand.icon || FALLBACK_ICON) + "' alt=''/>" +
            "\x3cdiv style='min-width:0'>\x3cstrong style='color:var(--gold-bright);font-size:0.84rem;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap'>" + escapeHtml(cand.name) + "\x3c/strong>" +
            "\x3cspan class='sub' style='font-size:0.71rem'>" + escapeHtml(cand.type || cand.source) + (cand.id ? (" • #" + cand.id) : "") + "\x3c/span>\x3c/div>\x3c/div>" +
            "\x3cbutton type='button' class='btn btn-emerald' style='min-height:30px;padding:3px 9px;font-size:0.74rem;flex-shrink:0' data-action='todo-pick-candidate' data-cand-idx='" + ci + "'>+ Add\x3c/button>" +
            "\x3c/div>";
        }).join("") + "\x3c/div>";
      }
      addPanelHtml += "\x3c/div>";

      var filterBarHtml = "\x3cdiv class='psna-route-bar'>" +
        "\x3cdiv class='psna-day-pills'>" +
        "\x3cbutton type='button' class='" + (fStatus === "all" ? "psna-day-pill active" : "psna-day-pill") + "' data-action='todo-set-filter' data-todo-filter='all'>All (" + allItems.length + ")\x3c/button>" +
        "\x3cbutton type='button' class='" + (fStatus === "open" ? "psna-day-pill active" : "psna-day-pill") + "' data-action='todo-set-filter' data-todo-filter='open'>Active (" + openCount + ")\x3c/button>" +
        "\x3cbutton type='button' class='" + (fStatus === "done" ? "psna-day-pill active" : "psna-day-pill") + "' data-action='todo-set-filter' data-todo-filter='done'>Completed (" + doneCount + ")\x3c/button>" +
        "\x3c/div>" +
        "\x3cdiv class='sub' style='font-size:0.74rem'>" + escapeHtml(td.effNote) + "\x3c/div>" +
        "\x3c/div>";

      var listHtml = "\x3cdiv class='todo-list-stack'>";
      if (visible.length === 0) {
        listHtml += "\x3cdiv class='table-wrap sub' style='padding:16px;text-align:center'>No to do items in this view — add a goal above or switch filters.\x3c/div>";
      } else {
        visible.forEach(function (it) {
          var realIdx = allItems.indexOf(it);
          var isFirst = 0 >= realIdx;
          var isLast = realIdx >= allItems.length - 1;
          var subCount = Array.isArray(it.subtasks) ? it.subtasks.length : 0;

          listHtml += "\x3carticle class='todo-item-card" + (it.done ? " is-done" : "") + "'>" +
            "\x3cdiv class='todo-item-main' data-action='todo-inspect' data-todo-id='" + escapeHtml(it.id) + "'>" +
            "\x3cinput type='checkbox' data-todo-check-id='" + escapeHtml(it.id) + "'" + (it.done ? " checked" : "") + " style='width:18px;height:18px;cursor:pointer;flex-shrink:0'/>" +
            "\x3cimg class='item-icon' style='width:30px;height:30px;flex-shrink:0' src='" + escapeHtml(it.icon || FALLBACK_ICON) + "' alt=''/>" +
            "\x3cdiv style='min-width:0;flex:1'>" +
            "\x3cdiv class='todo-item-title'>" + escapeHtml(it.title) + "\x3c/div>" +
            "\x3cdiv class='sub' style='font-size:0.75rem;margin-top:2px'>" +
            "\x3cspan class='badge badge-mod-lock' style='margin-right:6px'>" + escapeHtml(it.category || "General") + "\x3c/span>" +
            (it.notes ? escapeHtml(it.notes) : "") +
            (subCount > 0 ? (" • \x3cspan style='color:var(--sky)'>" + subCount + " step" + (subCount === 1 ? "" : "s") + "\x3c/span>") : "") +
            " • \x3cspan style='color:var(--gold)'>Click for details\x3c/span>" +
            "\x3c/div>\x3c/div>\x3c/div>" +
            "\x3cdiv class='todo-item-actions'>" +
            "\x3cbutton type='button' class='btn' style='min-height:30px;padding:3px 8px;font-size:0.74rem'" + (isFirst ? " disabled" : "") + " data-action='todo-move-up' data-todo-id='" + escapeHtml(it.id) + "' title='Move up'>&#9650;\x3c/button>" +
            "\x3cbutton type='button' class='btn' style='min-height:30px;padding:3px 8px;font-size:0.74rem'" + (isLast ? " disabled" : "") + " data-action='todo-move-down' data-todo-id='" + escapeHtml(it.id) + "' title='Move down'>&#9660;\x3c/button>" +
            "\x3cbutton type='button' class='btn btn-sky' style='min-height:30px;padding:3px 9px;font-size:0.74rem' data-action='todo-open-edit' data-todo-id='" + escapeHtml(it.id) + "'>Edit\x3c/button>" +
            "\x3cbutton type='button' class='btn btn-crimson' style='min-height:30px;padding:3px 9px;font-size:0.74rem' data-action='todo-delete' data-todo-id='" + escapeHtml(it.id) + "'>Delete\x3c/button>" +
            "\x3c/div>\x3c/article>";
        });
      }
      listHtml += "\x3c/div>";

      var todoTab = td.subTab === "crafter-bridge" ? "crafter-bridge" : "list";
      var todoSubBar = "<div class='subtab-bar'>" +
        "<button type='button' class='" + (todoTab === "list" ? "subtab-btn active" : "subtab-btn") + "' data-action='todo-switch-tab' data-todo-tab='list'>To Do Goals (" + allItems.length + ")</button>" +
        "<button type='button' class='" + (todoTab === "crafter-bridge" ? "subtab-btn active" : "subtab-btn") + "' data-action='todo-switch-tab' data-todo-tab='crafter-bridge'>Crafter Bridge</button>" +
        "</div>";

      if (todoTab === "crafter-bridge") {
        var craftApp = findCraftGuideApp();
        var craftReady = Boolean(craftApp && isAppPayloadReady(craftApp) && isAppUnlocked(craftApp));
        var goalRows = allItems.map(function (goal) {
          var mc = computeTodoMaterialsCost(goal);
          var hasRec = Boolean(mc && mc.recipe);
          var idN = Number(goal.itemId || 0);
          var tp = idN > 0 ? state.tpPrices[idN] : null;
          var sellRaw = tp && tp.sells ? Number(tp.sells.unit_price || 0) : 0;
          var buyRaw = tp && tp.buys ? Number(tp.buys.unit_price || 0) : 0;
          var itemValCopper = sellRaw > 0 ? sellRaw : (buyRaw > 0 ? buyRaw : (mc && mc.totalRecipeCopper > 0 ? mc.totalRecipeCopper : 0));
          var ownMatsCopper = mc && Number(mc.ownedCopper || 0) > 0 ? Number(mc.ownedCopper) : 0;
          var goldLeftCopper = mc && Number(mc.neededBuyCopper || 0) > 0 ? Number(mc.neededBuyCopper) : 0;
          var wikiHref = goal.wikiUrl || buildWikiPageUrl(goal.wikiTitle || goal.title);

          return "<tr>" +
            "<td><strong style='color:var(--gold-bright)'>" + escapeHtml(goal.title) + "</strong>" +
            (idN > 0 ? (" <span class='sub'>#" + idN + "</span>") : "") + "</td>" +
            "<td>" + (goal.done ? "<span class='badge badge-ok'>DONE</span>" : "<span class='badge badge-pin'>OPEN</span>") + "</td>" +
            "<td>" + (hasRec ? "<span class='badge badge-ok'>Recipe Ready</span>" : "<span class='sub'>Wiki / Manual</span>") + "</td>" +
            "<td class='sky-amt'>" + (ownMatsCopper > 0 ? formatGold(ownMatsCopper) : "--") + "</td>" +
            "<td class='gold-amt'>" + (itemValCopper > 0 ? formatGold(itemValCopper) : "--") + "</td>" +
            "<td class='em-amt'>" + (goldLeftCopper > 0 ? formatGold(goldLeftCopper) : (hasRec ? formatGold(0) : "--")) + "</td>" +
            "<td style='white-space:nowrap;display:flex;gap:5px;align-items:center'>" +
            "<a class='btn btn-sky' style='text-decoration:none;display:inline-flex;align-items:center;min-height:30px;padding:3px 8px;font-size:0.74rem' href='" + escapeHtml(wikiHref) + "' target='_blank' rel='noopener noreferrer'>Wiki &nearr;</a>" +
            "<button type='button' class='btn' style='min-height:30px;padding:3px 8px;font-size:0.74rem' data-action='todo-open-edit' data-todo-id='" + escapeHtml(goal.id) + "'>Manual</button>" +
            "<button type='button' class='btn btn-gold' style='min-height:30px;padding:3px 8px;font-size:0.74rem' data-action='todo-open-craft-guide' data-todo-id='" + escapeHtml(goal.id) + "'>Crafter</button>" +
            "</td>" +
            "</tr>";
        }).join("");

        return header + todoSubBar +
          "<div class='api-snap-grid'>" +
          "<div class='snap-box'><div class='tele-label'>Item Crafter Module</div><div class='tele-val'>" + (craftApp ? escapeHtml(craftApp.name) : "Not Registered") + "</div><div class='tele-sub'>" + (craftReady ? "Ready for deep-link handoff" : "Attach & unlock in Admin Mode") + "</div></div>" +
          "<div class='snap-box'><div class='tele-label'>To Do &rarr; Crafter Link</div><div class='tele-val'>" + allItems.length + " Goals Synced</div><div class='tele-sub'>Send any goal directly to the Item Crafter with owned/needed materials</div></div>" +
          "</div>" +
          "<div class='table-wrap'><table><thead><tr><th>To Do Goal</th><th>Status</th><th>Recipe</th><th>Value Own Mats</th><th>Value of Item</th><th>Gold Left to Make</th><th>Actions</th></tr></thead><tbody>" +
          (goalRows || "<tr><td colspan='7' class='sub' style='text-align:center;padding:14px'>No To Do items yet.</td></tr>") +
          "</tbody></table></div></section>";
      }

      return header + todoSubBar + addPanelHtml + filterBarHtml + listHtml + "</section>";
    }

