/* ============================================================================
   Tylex' GW2 App Depository - shell part 24 of 44: daily-tasks-sync-modals
   Daily Tasks: account matching, wiki/API sync and the detail window.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 11678-12104.
   ============================================================================ */

    function autoMatchDailyTasksWithAccountApi() {
      var td = state.todo;
      var autoMap = {};
      var accAch = Array.isArray(state.accountAchievements) ? state.accountAchievements : [];
      var achByName = Object.create(null);
      accAch.forEach(function (a) {
        if (!a || !a.id) return;
        var cat = state.achievementsCatalog[a.id];
        if (!cat || !cat.name) return;
        var flags = Array.isArray(cat.flags) ? cat.flags : [];
        var isDailyOrRepeatable = (flags.indexOf("Daily") !== -1) || (flags.indexOf("Repeatable") !== -1);
        if (isDailyOrRepeatable && a.done) {
          achByName[normalizeItemLookupKey(cat.name)] = true;
        }
      });
      (td.dailyTasks || []).forEach(function (tk) {
        if (!tk || tk.category === "Jumping Puzzles") return;
        if (achByName[normalizeItemLookupKey(tk.title)]) autoMap[String(tk.id)] = true;
        if (getDailyCompletionStatusForEvent(tk.category || "", tk.title || "")) autoMap[String(tk.id)] = true;
      });
      td.dailyAutoCheckedMap = autoMap;
    }

    function syncDailyTasksFromWikiAndApi(manualTrigger) {
      var td = state.todo;
      if (td.dailyLoading) return Promise.resolve();
      td.dailyLoading = true;
      td.dailyError = "";
      if (state.viewMode === "daily-tasks-page") renderMainStage();

      var pFest = (!state.festivals || !Array.isArray(state.festivals.events) || state.festivals.events.length === 0)
        ? syncFestivalsAndEventsLive(false).catch(function () {})
        : Promise.resolve();

      return pFest.then(function () {
        var baseTasks = buildDefaultGw2EfficiencyDailyGroups();
        var craftItemIds = baseTasks.map(function (t) { return Number(t.itemId || 0); }).filter(function (id) { return id > 0; });

        var pPrices = craftItemIds.length > 0
          ? Promise.all([
              fetchChunked("/items", craftItemIds.filter(function (x) { return !state.itemCatalog[x]; }), "lang=en", 2, 180),
              fetchChunked("/commerce/prices", craftItemIds, "", 2, 180)
            ]).catch(function () { return [[], []]; })
          : Promise.resolve([[], []]);

        var pWiki = fetchWithTimeout(
          WIKI_API + "?action=opensearch&search=" + encodeURIComponent("Daily") + "&limit=8&namespace=0&format=json&origin=*",
          {},
          8000
        ).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });

        return Promise.all([pPrices, pWiki]).then(function (res) {
          var prRes = res[0] || [[], []];
          (prRes[0] || []).forEach(function (m) { if (m && m.id) state.itemCatalog[m.id] = m; });
          (prRes[1] || []).forEach(function (p) { if (p && p.id) state.tpPrices[p.id] = p; });

          var osRes = res[1];
          var wikiTitles = Array.isArray(osRes && osRes[1]) ? osRes[1] : [];
          var merged = baseTasks.slice();
          wikiTitles.forEach(function (wt, idx) {
            if (!wt || wt.toLowerCase().indexOf("daily") === -1) return;
            var exists = merged.some(function (m) { return normalizeItemLookupKey(m.title) === normalizeItemLookupKey(wt); });
            if (!exists) {
              merged.push({
                id: "wiki-extra-" + idx + "-" + wt.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 24),
                title: wt,
                category: "GW2 Wiki Daily",
                wikiTitle: wt.replace(/ /g, "_"),
                itemId: 0,
                method: "Additional daily guide synced from GW2 Wiki — click to open full details, steps & material costs in-place."
              });
            }
          });

          td.dailyTasks = merged;
          td.dailyDateKey = getDailyTaskResetKeyUtc();
          td.dailyLastSynced = new Date().toLocaleTimeString();
          autoMatchDailyTasksWithAccountApi();
          td.dailyLoading = false;
          if (state.viewMode === "daily-tasks-page") renderMainStage();
          if (manualTrigger) showToast("Synced " + merged.length + " Daily Tasks with GW2 Wiki, Festivals & API!");
        });
      }).catch(function (err) {
        td.dailyTasks = buildDefaultGw2EfficiencyDailyGroups();
        td.dailyDateKey = getDailyTaskResetKeyUtc();
        td.dailyLastSynced = new Date().toLocaleTimeString();
        td.dailyLoading = false;
        td.dailyError = String(err && err.message ? err.message : err);
        if (state.viewMode === "daily-tasks-page") renderMainStage();
      });
    }

    function cleanActionableDailySteps(rawSteps, fallbackMethod, titleStr) {
      var badNoise = /^(?:categories|hidden categories|navigation menu|jump to|see also|external links|references|talk|history|edit|view source|what links here|related changes|special pages|printable version|permanent link|page information|cite this page)\b/i;
      var out = [];
      (Array.isArray(rawSteps) ? rawSteps : []).forEach(function (st) {
        var s = String(st || "").replace(/\s+/g, " ").trim();
        if (!s || 6 > s.length || 220 > s.length === false) return;
        if (badNoise.test(s)) return;
        if (/^(?:section:\s*)?(?:see also|external links|references|notes)\b/i.test(s)) return;
        if (out.indexOf(s) === -1) out.push(s);
      });
      if (out.length === 0 && fallbackMethod) {
        var parts = String(fallbackMethod).match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g) || [String(fallbackMethod)];
        parts.forEach(function (part) {
          var p = String(part || "").trim();
          if (p.length >= 6 && out.indexOf(p) === -1) out.push(p);
        });
      }
      if (out.length === 0) {
        out.push("Complete \"" + String(titleStr || "Daily Task") + "\" in-game and mark it done.");
      }
      return out.slice(0, 8);
    }

    function computeDailyTaskRecipeAndMats(tObj, det) {
      var itemId = Number((det && det.itemId) || (tObj && tObj.itemId) || 0);
      var proxy = {
        id: tObj ? tObj.id : "",
        title: tObj ? tObj.title : "",
        itemId: itemId,
        useOwnedMaterials: true,
        wikiIngredients: (det && Array.isArray(det.wikiIngredients)) ? det.wikiIngredients : []
      };
      var mc = computeTodoMaterialsCost(proxy);
      var rec = mc.recipe || findRecipeForItemId(itemId);
      var disciplines = (rec && Array.isArray(rec.disciplines) && rec.disciplines.length > 0)
        ? rec.disciplines.join(", ")
        : "";
      var minRating = (rec && Number(rec.min_rating || 0) > 0) ? Number(rec.min_rating) : 0;
      var outQty = (rec && Number(rec.output_item_count || 1) > 0) ? Number(rec.output_item_count) : 1;
      var unitBuy = itemId > 0 ? getItemUnitBuyCopper(itemId) : 0;
      return {
        itemId: itemId,
        hasRecipe: Boolean(rec && Array.isArray(mc.breakdown) && mc.breakdown.length > 0),
        disciplines: disciplines,
        minRating: minRating,
        outQty: outQty,
        unitBuy: unitBuy,
        ownedCopper: mc.ownedCopper,
        neededBuyCopper: mc.neededBuyCopper,
        totalRecipeCopper: mc.totalRecipeCopper,
        breakdown: mc.breakdown || []
      };
    }

    function hydrateDailyTaskDetailsInPlace(taskObj) {
      var td = state.todo;
      if (!taskObj) return Promise.resolve(null);
      if (td.dailyDetailCache[taskObj.id] && td.dailyDetailCache[taskObj.id].loaded) {
        return Promise.resolve(td.dailyDetailCache[taskObj.id]);
      }
      var wTitle = taskObj.wikiTitle || String(taskObj.title || "").trim().replace(/\s+/g, "_");
      var proxyTodo = {
        id: taskObj.id,
        title: taskObj.title,
        wikiTitle: wTitle,
        itemId: Number(taskObj.itemId || 0),
        useOwnedMaterials: true,
        subtasks: []
      };

      return hydrateTodoDetailsFromWikiAndApi(proxyTodo).then(function (hydrated) {
        var outItemId = Number(hydrated.itemId || taskObj.itemId || 0);
        var pRecSearch = outItemId > 0
          ? fetchWithTimeout(API_BASE + "/recipes/search?output=" + outItemId, {}, 7500)
              .then(function (r) { return r.ok ? r.json() : []; })
              .catch(function () { return []; })
          : Promise.resolve([]);

        return pRecSearch.then(function (foundRecIds) {
          var rIds = [];
          if (outItemId > 0 && state.itemCatalog[outItemId] && state.itemCatalog[outItemId].details) {
            var mainRid = Number(state.itemCatalog[outItemId].details.recipe_id || 0);
            if (mainRid > 0) rIds.push(mainRid);
          }
          (Array.isArray(foundRecIds) ? foundRecIds : []).forEach(function (rid) {
            var n = Number(rid || 0);
            if (n > 0 && rIds.indexOf(n) === -1) rIds.push(n);
          });
          var needRids = rIds.filter(function (x) { return !state.recipesCatalog[x]; });
          return (needRids.length > 0 ? fetchChunked("/recipes", needRids, "", 2, 180) : Promise.resolve([])).then(function (recs) {
            (recs || []).forEach(function (rd) { if (rd && rd.id) state.recipesCatalog[rd.id] = rd; });
            var recDef = findRecipeForItemId(outItemId);
            var ingIds = [];
            if (recDef && Array.isArray(recDef.ingredients)) {
              recDef.ingredients.forEach(function (ing) {
                var iid = Number(ing && ing.item_id || 0);
                if (iid > 0 && ingIds.indexOf(iid) === -1) ingIds.push(iid);
              });
            }
            if (Array.isArray(hydrated.wikiIngredients)) {
              hydrated.wikiIngredients.forEach(function (wi) {
                if (wi && wi.id && ingIds.indexOf(Number(wi.id)) === -1) ingIds.push(Number(wi.id));
              });
            }
            var needMeta = ingIds.filter(function (x) { return !state.itemCatalog[x]; });
            var priceIds = ingIds.concat(outItemId > 0 ? [outItemId] : []);
            return Promise.all([
              needMeta.length > 0 ? fetchChunked("/items", needMeta, "lang=en", 2, 180) : Promise.resolve([]),
              priceIds.length > 0 ? fetchChunked("/commerce/prices", priceIds, "", 2, 180) : Promise.resolve([])
            ]).then(function (ir) {
              (ir[0] || []).forEach(function (it) { if (it && it.id) state.itemCatalog[it.id] = it; });
              (ir[1] || []).forEach(function (pr) { if (pr && pr.id) state.tpPrices[pr.id] = pr; });
              var cleanedSteps = cleanActionableDailySteps(hydrated.subtasks, taskObj.method, taskObj.title);
              var detail = {
                loaded: true,
                itemId: outItemId,
                icon: hydrated.icon || (outItemId && state.itemCatalog[outItemId] ? safeIconUrl(state.itemCatalog[outItemId].icon) : FALLBACK_ICON),
                wikiSummary: hydrated.wikiSummary || taskObj.method || "",
                steps: cleanedSteps,
                wikiIngredients: Array.isArray(hydrated.wikiIngredients) ? hydrated.wikiIngredients.slice() : [],
                wikiUrl: buildWikiPageUrl(wTitle),
                effUrl: buildGw2EfficiencySearchUrl(taskObj.title)
              };
              td.dailyDetailCache[taskObj.id] = detail;
              if (state.viewMode === "daily-tasks-page") renderMainStage();
              return detail;
            });
          });
        });
      }).catch(function () { return null; });
    }

    function openDailyTaskInCraftModule(taskId) {
      var td = state.todo;
      var tasks = Array.isArray(td.dailyTasks) && td.dailyTasks.length > 0 ? td.dailyTasks : buildDefaultGw2EfficiencyDailyGroups();
      var tk = taskId ? tasks.find(function (x) { return x && String(x.id) === String(taskId); }) : null;
      if (!tk) {
        var cApp = findCraftGuideApp();
        closeModal();
        if (cApp && isAppPayloadReady(cApp) && isAppUnlocked(cApp)) {
          state.activeAppId = cApp.id;
          state.viewMode = "app-page";
          state.pinErrorMsg = "";
          renderAll();
          showToast("Opened " + cApp.name + ".");
        } else if (cApp) {
          showToast("Craft module (" + cApp.name + ") is locked or awaiting HTML attachment — attach and publish it in Admin Mode to open it.");
        } else {
          state.viewMode = "apps-home";
          renderAll();
          showToast("Opening Apps directory to select or attach your Crafting module.");
        }
        return;
      }
      var det = td.dailyDetailCache[String(tk.id)] || null;
      var rm = computeDailyTaskRecipeAndMats(tk, det);
      var craftApp = findCraftGuideApp();
      if (craftApp && isAppPayloadReady(craftApp) && isAppUnlocked(craftApp)) {
        state.pendingDeepLink = {
          targetAppId: craftApp.id,
          entityType: "craft-guide",
          todoId: tk.id,
          title: tk.title,
          itemId: rm.itemId,
          useOwnedMaterials: true,
          materialsCost: rm,
          queuedAt: Date.now()
        };
        state.activeAppId = craftApp.id;
        state.viewMode = "app-page";
        state.pinErrorMsg = "";
        closeModal();
        var aw = document.getElementById("appsDdWrap");
        if (aw) aw.classList.remove("open");
        renderAll();
        dispatchPendingDeepLink();
        showToast("Opening " + tk.title + " in " + craftApp.name + "...");
        return;
      }
      if (craftApp) {
        var idx = state.apps.indexOf(craftApp);
        if (idx !== -1) {
          closeModal();
          state.activeAppId = craftApp.id;
          state.viewMode = "app-page";
          state.pinErrorMsg = "";
          renderAll();
          showToast("Opened " + craftApp.name + " tab.");
          return;
        }
      }
      closeModal();
      state.viewMode = "apps-home";
      renderAll();
      showToast("No Crafting module registered yet — opening Apps directory to add or attach your Crafting module.");
    }

    function formatDailyResetCountdownLong() {
      var ms = getMsUntilUtcHour(0);
      var totalSec = Math.max(0, Math.floor(ms / 1000));
      var h = Math.floor(totalSec / 3600);
      var m = Math.floor((totalSec % 3600) / 60);
      var s = totalSec % 60;
      return h + " hours " + m + " minutes and " + s + " seconds";
    }

    function openDailyTaskDetailModal(taskId) {
      var td = state.todo;
      var tasks = Array.isArray(td.dailyTasks) && td.dailyTasks.length > 0 ? td.dailyTasks : buildDefaultGw2EfficiencyDailyGroups();
      var tk = tasks.find(function (x) { return x && String(x.id) === String(taskId); });
      if (!tk) return;

      function renderDailyBody(tObj) {
        var det = td.dailyDetailCache[String(tObj.id)] || null;
        var doneMap = getDailyTaskDoneMapToday();
        var isDone = Boolean(doneMap[String(tObj.id)]);
        var howToText = tObj.method || (det && det.wikiSummary) || ("Complete \"" + tObj.title + "\" in-game and mark it done.");
        var stepsArr = (det && Array.isArray(det.steps) && det.steps.length > 0)
          ? cleanActionableDailySteps(det.steps, tObj.method, tObj.title)
          : cleanActionableDailySteps(tObj.steps, tObj.method, tObj.title);
        var rm = computeDailyTaskRecipeAndMats(tObj, det);
        var craftApp = findCraftGuideApp();
        var wikiHref = buildWikiPageUrl(tObj.wikiTitle || tObj.title);
        var wikiSearchHref = "https://wiki.guildwars2.com/wiki/Special:Search?search=" + encodeURIComponent(String(tObj.title || ""));

        var recipeSectionHtml = "";
        if (rm.hasRecipe || rm.itemId > 0) {
          var metaLine = [
            rm.disciplines ? ("Discipline: " + rm.disciplines) : "",
            rm.minRating > 0 ? ("Rating: " + rm.minRating) : "",
            rm.outQty > 1 ? ("Output: x" + rm.outQty) : "",
            rm.unitBuy > 0 ? ("Instant Buy: " + formatGold(rm.unitBuy)) : ""
          ].filter(Boolean).join(" • ");

          var matRowsHtml = rm.breakdown.length > 0
            ? rm.breakdown.map(function (b) {
                return "\x3ctr>" +
                  "\x3ctd>\x3cimg class='item-icon' style='width:20px;height:20px' src='" + escapeHtml(b.icon) + "' alt=''/> \x3cstrong style='margin-left:5px'>" + escapeHtml(b.name) + "\x3c/strong>\x3c/td>" +
                  "\x3ctd>" + Number(b.reqQty || 0).toLocaleString() + "\x3c/td>" +
                  "\x3ctd class='sky-amt'>" + Number(b.ownedQty || 0).toLocaleString() + "\x3c/td>" +
                  "\x3ctd class='" + (Number(b.missingQty || 0) > 0 ? "gold-amt" : "em-amt") + "'>" + Number(b.missingQty || 0).toLocaleString() + "\x3c/td>" +
                  "\x3ctd class='gold-amt'>" + (Number(b.neededBuyCopper || 0) > 0 ? formatGold(b.neededBuyCopper) : "0c") + "\x3c/td>" +
                  "\x3c/tr>";
              }).join("")
            : "\x3ctr>\x3ctd colspan='5' class='sub' style='text-align:center;padding:8px'>No crafting recipe returned by GW2 API for this item (may be vendor/drop/account-bound).\x3c/td>\x3c/tr>";

          recipeSectionHtml = "\x3cdiv style='background:var(--bg-card);border:1px solid var(--border-strong);border-radius:8px;padding:10px 12px;display:flex;flex-direction:column;gap:8px'>" +
            "\x3cdiv style='display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px'>" +
            "\x3cdiv>\x3cdiv class='tele-label'>Recipe Requirements, Materials &amp; Gold Cost\x3c/div>" +
            (metaLine ? ("\x3cdiv class='sub' style='margin-top:2px'>" + escapeHtml(metaLine) + "\x3c/div>") : "") +
            "\x3c/div>" +
            "\x3cdiv style='display:flex;gap:6px;flex-wrap:wrap'>" +
            "\x3cspan class='badge badge-pin'>Need to Buy: " + escapeHtml(formatGold(rm.neededBuyCopper)) + "\x3c/span>" +
            "\x3cspan class='badge'>Full Craft Cost: " + escapeHtml(formatGold(rm.totalRecipeCopper)) + "\x3c/span>" +
            "\x3c/div>\x3c/div>" +
            "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>\x3cth>Material\x3c/th>\x3cth>Req\x3c/th>\x3cth>Owned\x3c/th>\x3cth>Missing\x3c/th>\x3cth>Buy Cost\x3c/th>\x3c/tr>\x3c/thead>\x3ctbody>" + matRowsHtml + "\x3c/tbody>\x3c/table>\x3c/div>" +
            "\x3c/div>";
        }

        return "\x3cdiv style='display:flex;flex-direction:column;gap:12px'>" +
          "\x3cdiv style='display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding-bottom:10px;border-bottom:1px solid var(--border-subtle)'>" +
          "\x3cdiv style='display:flex;align-items:center;gap:10px'>" +
          "\x3cimg class='item-icon' style='width:34px;height:34px' src='" + escapeHtml((det && det.icon) || FALLBACK_ICON) + "' alt=''/>" +
          "\x3cdiv>\x3cstrong style='color:var(--gold-bright);font-size:1.04rem'>" + escapeHtml(tObj.title) + "\x3c/strong>" +
          "\x3cdiv class='sub'>" + escapeHtml(tObj.category || "Daily") + " • Resets 00:00 UTC\x3c/div>\x3c/div>\x3c/div>" +
          "\x3cspan class='badge " + (isDone ? "badge-ok" : "badge-pin") + "'>" + (isDone ? "DONE TODAY" : "PENDING") + "\x3c/span>\x3c/div>" +
          "\x3cdiv style='background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:8px;padding:10px 12px'>" +
          "\x3cdiv class='tele-label'>How To Complete\x3c/div>" +
          "\x3cdiv style='margin-top:4px;font-size:0.86rem;line-height:1.48'>" + escapeHtml(howToText) + "\x3c/div>\x3c/div>" +
          "\x3cdiv>\x3cdiv class='tele-label' style='margin-bottom:6px'>Actionable Steps (" + stepsArr.length + ")\x3c/div>" +
          "\x3cdiv class='ach-bit-list'>" +
          stepsArr.map(function (st, si) {
            return "\x3cdiv class='ach-bit-item" + (isDone ? " done" : "") + "'>\x3cspan>" + (isDone ? "[x]" : ((si + 1) + ".")) + "\x3c/span>\x3cspan>" + escapeHtml(st) + "\x3c/span>\x3c/div>";
          }).join("") +
          "\x3c/div>\x3c/div>" +
          recipeSectionHtml +
          "\x3cdiv style='background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:8px;padding:10px 12px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px'>" +
          "\x3cdiv class='sub'>" + (craftApp ? ("Crafting module: \x3cstrong style='color:var(--gold-bright)'>" + escapeHtml(craftApp.name) + "\x3c/strong>") : "Open Crafting Module or GW2 Wiki guide:") + "\x3c/div>" +
          "\x3cdiv style='display:flex;gap:8px;flex-wrap:wrap'>" +
          "\x3cbutton type='button' class='btn btn-gold' data-action='daily-open-in-craft-module' data-task-id='" + escapeHtml(String(tObj.id)) + "'>" + (craftApp ? ("Open in " + escapeHtml(craftApp.name)) : "Crafting Module &rarr;") + "\x3c/button>" +
          "\x3ca class='btn btn-sky' style='text-decoration:none;display:inline-flex;align-items:center' href='" + escapeHtml(wikiHref) + "' target='_blank' rel='noopener noreferrer'>GW2 Wiki Page &nearr;\x3c/a>" +
          "\x3ca class='btn' style='text-decoration:none;display:inline-flex;align-items:center' href='" + escapeHtml(wikiSearchHref) + "' target='_blank' rel='noopener noreferrer'>Wiki Search &nearr;\x3c/a>" +
          "\x3c/div>\x3c/div>\x3c/div>";
      }

      openModal("Daily Task — " + tk.title, renderDailyBody(tk));
      hydrateDailyTaskDetailsInPlace(tk).then(function () {
        if (document.getElementById("modalBackdrop").classList.contains("open")) {
          openModal("Daily Task — " + tk.title, renderDailyBody(tk));
        }
      });
    }

    function renderDailyTaskGlyphHtml(tk, det) {
      if (det && det.icon && det.icon !== FALLBACK_ICON) {
        return "\x3cspan class='daily-cond-icon-wrap'>\x3cimg src='" + escapeHtml(det.icon) + "' alt='' style='width:20px;height:20px;border-radius:4px;object-fit:cover'/>\x3c/span>";
      }
      var cat = String((tk && tk.category) || "").toLowerCase();
      var title = String((tk && tk.title) || "").toLowerCase();
      var svgInner = "";
      var tint = "#f5d76e";

      if (cat.indexOf("craft") !== -1 || title.indexOf("ingot") !== -1 || title.indexOf("leather") !== -1 || title.indexOf("bolt") !== -1 || title.indexOf("planks") !== -1 || title.indexOf("jewel") !== -1 || title.indexOf("refined") !== -1) {
        tint = "#fbbf24";
        svgInner = "\x3cpath d='M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z'/\x3e";
      } else if (cat.indexOf("merchant") !== -1 || title.indexOf("vendor") !== -1 || title.indexOf("pact") !== -1) {
        tint = "#48d597";
        svgInner = "\x3cpath d='M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z'/\x3e\x3cpath d='M3 6h18'/\x3e\x3cpath d='M16 10a4 4 0 0 1-8 0'/\x3e";
      } else if (cat.indexOf("convert") !== -1) {
        tint = "#7dd3fc";
        svgInner = "\x3cpath d='M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8'/\x3e\x3cpath d='M3 3v5h5'/\x3e\x3cpath d='M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16'/\x3e\x3cpath d='M16 21h5v-5'/\x3e";
      } else if (cat.indexOf("jumping") !== -1 || cat.indexOf("puzzle") !== -1) {
        tint = "#d8b4fe";
        svgInner = "\x3ccircle cx='12' cy='12' r='10'/\x3e\x3cpolygon points='16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76'/\x3e";
      } else if (cat.indexOf("worldboss") !== -1 || cat.indexOf("raid") !== -1 || cat.indexOf("strike") !== -1) {
        tint = "#f87171";
        svgInner = "\x3cpath d='M12 2 4 6v6c0 5.5 3.4 10.7 8 12 4.6-1.3 8-6.5 8-12V6l-8-4Z'/\x3e\x3cpath d='m9 12 2 2 4-4'/\x3e";
      } else if (cat.indexOf("fractal") !== -1) {
        tint = "#bfdbfe";
        svgInner = "\x3cpolygon points='12 2 20 7 20 17 12 22 4 17 4 7'/\x3e\x3ccircle cx='12' cy='12' r='3'/\x3e";
      } else if (cat.indexOf("adventure") !== -1 || cat.indexOf("activit") !== -1) {
        tint = "#34d399";
        svgInner = "\x3cpath d='M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z'/\x3e\x3cline x1='4' y1='22' x2='4' y2='15'/\x3e";
      } else if (cat.indexOf("festival") !== -1 || cat.indexOf("wintersday") !== -1 || cat.indexOf("halloween") !== -1 || cat.indexOf("lunar") !== -1 || cat.indexOf("dragon bash") !== -1) {
        tint = "#f5d76e";
        svgInner = "\x3cpolygon points='12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2'/\x3e";
      } else {
        tint = "#bfdbfe";
        svgInner = "\x3cpath d='M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'/\x3e";
      }

      return "\x3cspan class='daily-cond-icon-wrap' style='color:" + tint + "'>" +
        "\x3csvg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'>" +
        svgInner + "\x3c/svg>\x3c/span>";
    }

