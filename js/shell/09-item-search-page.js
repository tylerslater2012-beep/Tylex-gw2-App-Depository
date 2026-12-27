/* ============================================================================
   Tylex' GW2 App Depository - shell part 09 of 44: item-search-page
   Universal Search page and the achievement detail window.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 3601-4126.
   ============================================================================ */
    function runAllItemSearch(rawQuery, manualTrigger, opts) {
      var cfg = opts || {};
      var q = String(rawQuery !== undefined ? rawQuery : state.allItemSearchQuery).trim();
      var catKey = state.allItemSearchCategory || "all";
      state.allItemSearchQuery = q;
      state.allItemSearchSuggestIndex = -1;

      if (1 > q.length && (!manualTrigger || catKey === "all")) {
        state.allItemSearchResults = [];
        state.allItemSearchLoading = false;
        state.allItemSearchLastQuery = "";
        state.allItemSearchDropdownOpen = false;
        if (state.viewMode === "item-search-page") renderMainStage();
        if (manualTrigger) showToast("Type a partial item, NPC, waypoint, location, or hero point name.");
        return Promise.resolve();
      }

      var qLow = q.toLowerCase();
      var qTokens = qLow.split(/\s+/).filter(Boolean);
      var prefixIds = [];
      var substringIds = [];
      var seen = Object.create(null);

      function scoreAndQueueId(idVal, nameStr) {
        var idN = Number(idVal || 0);
        if (!Number.isFinite(idN) || 0 >= idN || seen[idN]) return;
        var nmLow = String(nameStr || "").toLowerCase();
        var idStr = String(idN);
        var m = state.itemCatalog[idN];
        if (m && !matchesSearchCategory({ kind: "item", catKey: normalizeSearchCategoryLabel(m.type) }, catKey)) return;

        if (!qLow) {
          seen[idN] = true;
          prefixIds.push(idN);
          return;
        }
        var allMatch = matchesTokensSpaceAgnostic(nmLow, qTokens) || qTokens.every(function (tok) { return idStr === tok || idStr.indexOf(tok) === 0; });
        if (!allMatch) return;
        seen[idN] = true;
        if (nmLow.indexOf(qLow) === 0 || idStr === qLow) {
          prefixIds.push(idN);
        } else {
          substringIds.push(idN);
        }
      }

      Object.keys(state.itemCatalog || {}).forEach(function (idStr) {
        var m = state.itemCatalog[idStr];
        if (m && m.id) scoreAndQueueId(m.id, m.name || "");
      });

      function matchesTokensSpaceAgnostic(hayStr, tokensArr) {
        if (!tokensArr || tokensArr.length === 0) return true;
        var normHay = String(hayStr || "").toLowerCase().replace(/[_-]+/g, " ");
        var compactHay = normHay.replace(/\s+/g, "");
        return tokensArr.every(function (tok) {
          if (!tok) return true;
          return normHay.indexOf(tok) !== -1 || compactHay.indexOf(tok) !== -1;
        });
      }

      if (state.dwNameToIds && typeof state.dwNameToIds === "object") {
        Object.keys(state.dwNameToIds).forEach(function (k) {
          if (!qLow || matchesTokensSpaceAgnostic(k, qTokens)) {
            (state.dwNameToIds[k] || []).forEach(function (idVal) { scoreAndQueueId(idVal, k); });
          }
        });
      }

      /* Immediate instant dropdown/results while typing so mid-search never stalls */
      var instantIds = prefixIds.concat(substringIds).slice(0, 14);
      var instantCards = buildLocalItemCards(instantIds, catKey);
      var instantAppCards = buildLocalAppCards();
      if ((instantCards.length > 0 || instantAppCards.length > 0) && state.viewMode === "item-search-page") {
        state.allItemSearchResults = instantAppCards.concat(instantCards);
        state.allItemSearchDropdownOpen = true;
        renderMainStage();
      }

      state.allItemSearchLoading = true;

      var pDw = ensureDataWars2ItemIndex().then(function (dwMap) {
        if (!dwMap) return;
        Object.keys(dwMap).forEach(function (k) {
          if (!qLow || matchesTokensSpaceAgnostic(k, qTokens)) {
            (dwMap[k] || []).forEach(function (idVal) { scoreAndQueueId(idVal, k); });
          }
        });
      }).catch(function () {});

      var pWiki = q.length >= 2 ? syncWikiEntitiesAndDetails(q) : Promise.resolve([]);

      function buildLocalAppCards() {
        var outCards = [];
        var apps = Array.isArray(state.apps) ? state.apps : [];
        for (var ai = 0; ai < apps.length && outCards.length < 8; ai += 1) {
          var aObj = apps[ai];
          if (!aObj || !aObj.id || !aObj.name) continue;
          if (!matchesSearchCategory({ kind: "app", catKey: "app" }, catKey)) continue;
          var aHay = [
            String(aObj.name || ""),
            String(aObj.category || ""),
            String(aObj.description || ""),
            Array.isArray(aObj.handles) ? aObj.handles.join(" ") : ""
          ].join(" ").toLowerCase();
          if (qLow && !matchesTokensSpaceAgnostic(aHay, qTokens)) continue;
          outCards.push({
            kind: "app",
            appId: String(aObj.id),
            id: 0,
            name: String(aObj.name),
            rarity: "Ascended",
            type: "App",
            catKey: "app",
            description: String(aObj.description || aObj.category || "Depository app module"),
            icon: FALLBACK_ICON,
            sellPrice: 0,
            buyPrice: 0,
            owned: 0,
            hasRecipe: false,
            wikiUrl: ""
          });
        }
        return outCards;
      }

      function buildLocalAchievementCards() {
        var outCards = [];
        var achCat = state.achievementsCatalog || {};
        var accAchList = Array.isArray(state.accountAchievements) ? state.accountAchievements : [];
        var accById = Object.create(null);
        for (var ai = 0; accAchList.length > ai; ai += 1) {
          if (accAchList[ai] && accAchList[ai].id) accById[Number(accAchList[ai].id)] = accAchList[ai];
        }
        var keys = Object.keys(achCat);
        for (var ki = 0; keys.length > ki && 12 > outCards.length; ki += 1) {
          var aObj = achCat[keys[ki]];
          if (!aObj || !aObj.id || !aObj.name) continue;
          var idStrA = String(aObj.id);
          var hay = (idStrA + " " + String(aObj.name) + " " + String(aObj.requirement || "") + " " + String(aObj.description || "")).toLowerCase();
          if (qLow && !matchesTokensSpaceAgnostic(hay, qTokens)) continue;
          var flags = Array.isArray(aObj.flags) ? aObj.flags : [];
          var isColl = flags.indexOf("Collections") !== -1 || String(aObj.name).toLowerCase().indexOf("collection") !== -1 || String(aObj.description || "").toLowerCase().indexOf("collection") !== -1;
          var kindVal = isColl ? "collection" : "achievement";
          var catVal = isColl ? "collection" : "achievement";
          var typeLbl = isColl ? "Collection" : "Achievement";
          if (!matchesSearchCategory({ kind: kindVal, catKey: catVal }, catKey)) continue;
          var prog = accById[Number(aObj.id)] || null;
          var earnedApA = computeSingleAchievementEarnedAp(prog, aObj);
          var statusBits = [];
          if (prog && prog.done) statusBits.push("Completed");
          else if (prog) statusBits.push("In Progress");
          if (earnedApA > 0) statusBits.push(earnedApA + " AP");
          if (prog && prog.current !== undefined && prog.max !== undefined) statusBits.push(Number(prog.current).toLocaleString() + "/" + Number(prog.max).toLocaleString());
          if (aObj.requirement) statusBits.push(String(aObj.requirement));
          else if (aObj.description) statusBits.push(String(aObj.description));
          outCards.push({
            kind: kindVal,
            id: Number(aObj.id),
            name: String(aObj.name),
            rarity: isColl ? "Ascended" : "Exotic",
            type: typeLbl,
            catKey: catVal,
            mapLayer: "pois",
            description: statusBits.join(" • ") || ("GW2 " + typeLbl + " #" + Number(aObj.id)),
            icon: isValidRenderUrl(aObj.icon) ? aObj.icon : FALLBACK_ICON,
            sellPrice: 0,
            buyPrice: 0,
            owned: 0,
            hasRecipe: false,
            wikiUrl: buildWikiPageUrl(String(aObj.name))
          });
        }
        return outCards;
      }

      return Promise.all([pDw, pWiki]).then(function (res) {
        var wikiCards = Array.isArray(res[1]) ? res[1] : [];
        var combinedIds = prefixIds.concat(substringIds).slice(0, 48);
        var pWikiIds = (q.length >= 2 && combinedIds.length === 0)
          ? resolveWikiPageTitlesToGameIds([q]).catch(function () { return {}; })
          : Promise.resolve({});

        return pWikiIds.then(function (wikiIdMap) {
          if (wikiIdMap && typeof wikiIdMap === "object") {
            Object.keys(wikiIdMap).forEach(function (wk) {
              var wIds = Array.isArray(wikiIdMap[wk]) ? wikiIdMap[wk] : [];
              wIds.forEach(function (wid) {
                var idNum = Number(wid || 0);
                if (Number.isFinite(idNum) && idNum > 0 && !seen[idNum] && combinedIds.length < 48) {
                  seen[idNum] = true;
                  combinedIds.push(idNum);
                }
              });
            });
          }
          var needMetaIds = combinedIds.filter(function (idN) { return !state.itemCatalog[idN]; });
          return fetchChunked("/items", needMetaIds, "lang=en", 2, 180);
        }).then(function (metaList) {
          (metaList || []).forEach(function (it) { if (it && it.id) state.itemCatalog[it.id] = it; });

          var filteredIds = combinedIds.filter(function (idN) {
            var m = state.itemCatalog[idN];
            return !m || matchesSearchCategory({ kind: "item", catKey: normalizeSearchCategoryLabel(m.type) }, catKey);
          }).slice(0, 20);

          return fetchChunked("/commerce/prices", filteredIds, "", 2, 180).then(function (priceList) {
            (priceList || []).forEach(function (pr) { if (pr && pr.id) state.tpPrices[pr.id] = pr; });

            var itemCards = buildLocalItemCards(filteredIds, catKey);
            var filteredWiki = wikiCards.filter(function (wc) {
              if (!qLow) return matchesSearchCategory(wc, catKey);
              var hay = (String(wc.name || "") + " " + String(wc.description || "") + " " + String(wc.type || "")).toLowerCase();
              var tokOk = qTokens.every(function (tok) { return hay.indexOf(tok) !== -1; });
              return tokOk && matchesSearchCategory(wc, catKey);
            });

            var achCards = buildLocalAchievementCards();
            var prioritizedItems = itemCards.slice().sort(function (a, b) {
              var aExact = normalizeItemLookupKey(a.name) === qLow ? 1 : 0;
              var bExact = normalizeItemLookupKey(b.name) === qLow ? 1 : 0;
              if (aExact !== bExact) return bExact - aExact;
              var aPre = String(a.name || "").toLowerCase().indexOf(qLow) === 0 ? 1 : 0;
              var bPre = String(b.name || "").toLowerCase().indexOf(qLow) === 0 ? 1 : 0;
              return bPre - aPre;
            });
            var appCards = buildLocalAppCards();
            var mergedBase = catKey === "item"
              ? prioritizedItems.slice(0, 32)
              : prioritizedItems.slice(0, 16).concat(achCards.slice(0, 10)).concat(filteredWiki.slice(0, 10)).slice(0, 36);
            var allMerged = appCards.concat(mergedBase).slice(0, 36);
            state.allItemSearchResults = allMerged;
            state.allItemSearchLoading = false;
            state.allItemSearchLastQuery = q + "|" + catKey;
            state.allItemSearchDropdownOpen = Boolean(cfg.fromTyping && allMerged.length > 0 && q.length >= 1);
            if (state.viewMode === "item-search-page") renderMainStage();
          });
        });
      }).catch(function () {
        state.allItemSearchLoading = false;
        if (state.viewMode === "item-search-page") renderMainStage();
      });
    }

    function addSearchedItemToTodo(itemId, itemName, iconUrl, wikiUrl) {
      var nm = String(itemName || "").trim();
      var idN = Number(itemId || 0);
      if (!nm && idN <= 0) return;
      var titleStr = idN > 0 ? ("Craft / Acquire: " + (nm || ("Item #" + idN))) : ("Guide: " + nm);
      var exists = (state.todo.items || []).some(function (it) {
        return it && ((idN > 0 && Number(it.itemId) === idN) || String(it.title || "").toLowerCase() === titleStr.toLowerCase());
      });
      if (exists) {
        showToast(titleStr + " is already in your To Do List.");
        return;
      }
      var newEntry = {
        id: "todo-" + Date.now() + "-" + Math.floor(Math.random() * 10000),
        title: titleStr,
        category: "Crafting",
        done: false,
        notes: "Added from Item Searcher — open in Item Crafter for full recipe/owned breakdown or Map for NPCs/locations.",
        itemId: idN,
        icon: isValidRenderUrl(iconUrl) ? iconUrl : "",
        wikiTitle: nm.replace(/ /g, "_"),
        wikiUrl: wikiUrl || ("https://wiki.guildwars2.com/wiki/Special:Search?search=" + encodeURIComponent(nm)),
        effUrl: "https://gw2efficiency.com/crafting/calculator",
        useOwnedMaterials: true,
        subtasks: ["Review owned vs. needed materials in Item Crafter", "Check NPC vendor / map locations"]
      };
      state.todo.items.unshift(newEntry);
      SafeStore.set("tylex_dep_todo_v1", JSON.stringify(state.todo.items));
      saveTodoListDb(state.todo.items);
      if (state.viewMode === "todo-page") renderMainStage();
      showToast("Added \"" + titleStr + "\" to To Do List!");
    }

    function renderItemSearchPage() {
      var q = state.allItemSearchQuery || "";
      var catKey = state.allItemSearchCategory || "all";
      var results = Array.isArray(state.allItemSearchResults) ? state.allItemSearchResults : [];
      var sugIdx = Number(state.allItemSearchSuggestIndex);

      var catSelectHtml = "<select class='select' id='allItemSearchCatSelect' style='min-width:190px'>" +
        ITEM_SEARCH_CATEGORIES.map(function (ct) {
          return "<option value='" + escapeHtml(ct.key) + "'" + (catKey === ct.key ? " selected" : "") + ">" + escapeHtml(ct.label) + "</option>";
        }).join("") +
        "</select>";

      var itemsOnlyChecked = (catKey === "item");
      var allModeChecked = (catKey !== "item" && catKey !== "achievement" && catKey !== "collection");
      var modeCheckboxesHtml = "<div style='display:flex;flex-wrap:wrap;gap:10px;align-items:center'>" +
        "<label class='et-check-label'><input type='checkbox' id='allSearchItemsOnlyChk'" + (itemsOnlyChecked ? " checked" : "") + "/> <strong>Items Only</strong></label>" +
        "<label class='et-check-label'><input type='checkbox' id='allSearchAllChk'" + (allModeChecked ? " checked" : "") + "/> <strong>All (Items + Achievements + Wiki)</strong></label>" +
        "<label class='et-check-label'><input type='checkbox' id='allSearchOwnedOnlyChk'" + (state.allSearchOwnedOnly ? " checked" : "") + "/> <strong>Owned Only</strong></label>" +
        "<label class='et-check-label'><input type='checkbox' id='allSearchCraftableOnlyChk'" + (state.allSearchCraftableOnly ? " checked" : "") + "/> <strong>Craftable Only</strong></label>" +
        "<label class='et-check-label'><input type='checkbox' id='allSearchMapOnlyChk'" + (state.allSearchHasMapOnly ? " checked" : "") + "/> <strong>Map / NPCs Only</strong></label>" +
        "</div>";

      var catChipsHtml = "<div style='display:flex;flex-wrap:wrap;gap:6px;align-items:center'>" +
        modeCheckboxesHtml +
        "<span class='sub' style='font-weight:700;margin-left:4px'>Categories:</span>" +
        ITEM_SEARCH_CATEGORIES.map(function (ct) {
          var active = catKey === ct.key;
          return "<button type='button' class='" + (active ? "btn btn-gold" : "btn") + "' style='min-height:28px;padding:3px 9px;font-size:0.74rem' data-action='all-search-pick-cat' data-search-cat='" + escapeHtml(ct.key) + "'>" + escapeHtml(ct.label) + "</button>";
        }).join("") +
        "</div>";

      var dropdownHtml = "";
      var dropdownEntries = results.map(function (c, cIdx) { return { card: c, idx: cIdx }; }).filter(function (entry) { return entry.card.kind !== "app"; }).slice(0, 10);
      if (state.allItemSearchDropdownOpen && dropdownEntries.length > 0) {
        dropdownHtml = "<div id='allItemSearchDropdown' style='position:relative;margin-top:4px;background:var(--bg-panel);border:1px solid var(--border-strong);border-radius:9px;padding:6px;display:flex;flex-direction:column;gap:5px;max-height:340px;overflow-y:auto;box-shadow:0 12px 28px rgba(0,0,0,0.72);z-index:50'>" +
          dropdownEntries.map(function (entry) {
            var c = entry.card;
            var cIdx = entry.idx;
            var hi = cIdx === sugIdx;
            var pTxt = c.kind === "item" && c.sellPrice > 0 ? formatGold(c.sellPrice) : c.type;
            var descShort = String(c.description || "").slice(0, 95);
            return "<button type='button' class='apps-dd-item' style='flex-direction:column;align-items:stretch;gap:3px;" + (hi ? "background:var(--bg-elevated);border-color:var(--gold-bright);color:var(--gold-bright);" : "") + "' data-action='all-search-pick-suggestion' data-search-idx='" + cIdx + "'>" +
              "<div style='display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%'>" +
              "<span style='display:inline-flex;align-items:center;gap:8px;min-width:0;flex:1'>" +
              "<img class='item-icon' style='width:24px;height:24px;flex-shrink:0' src='" + escapeHtml(c.icon) + "' alt=''/>" +
              "<span class='rar-" + escapeHtml(c.rarity) + "' style='overflow:hidden;text-overflow:ellipsis;white-space:nowrap'>" + escapeHtml(c.name) + "</span>" +
              "<span class='badge' style='font-size:0.65rem;padding:1px 6px'>" + escapeHtml(c.type) + "</span></span>" +
              "<span class='sub' style='font-size:0.72rem;flex-shrink:0'>" + escapeHtml(pTxt) + (c.id > 0 ? (" • #" + c.id) : "") + "</span></div>" +
              (descShort ? ("<div class='sub' style='font-size:0.71rem;padding-left:32px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'>" + escapeHtml(descShort) + "</div>") : "") +
              "</button>";
          }).join("") +
          "</div>";
      }

      var listHtml = "";
      if (state.allItemSearchLoading && results.length === 0) {
        listHtml = "<div class='sub'>Syncing GW2 items, NPCs, waypoints, locations, hero points &amp; Wiki...</div>";
      } else if (results.length > 0) {
        var catGroupsOrder = [];
        var catBuckets = Object.create(null);
        results.forEach(function (c, cIdx) {
          if (state.allSearchOwnedOnly && Number(c.owned || 0) <= 0) return;
          if (state.allSearchCraftableOnly && !c.hasRecipe) return;
          if (state.allSearchHasMapOnly && c.kind !== "npc" && c.kind !== "waypoint" && c.kind !== "location" && c.kind !== "heropoint") return;
          var gLbl = c.type || c.catKey || "Results";
          if (!catBuckets[gLbl]) {
            catBuckets[gLbl] = [];
            catGroupsOrder.push(gLbl);
          }
          catBuckets[gLbl].push({ card: c, idx: cIdx });
        });

        listHtml = "<div style='display:flex;flex-direction:column;gap:12px;margin-top:6px'>" +
          (state.allItemSearchLoading ? "<div class='sub' style='color:var(--sky)'>Refreshing Wiki descriptions, icons &amp; live TP prices...</div>" : "") +
          catGroupsOrder.map(function (gLbl) {
            var itemsInCat = catBuckets[gLbl] || [];
            return "<div style='display:flex;flex-direction:column;gap:6px'>" +
              "<div style='display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border-subtle);padding-bottom:4px'>" +
              "<strong style='color:var(--gold-bright);font-size:0.86rem'>" + escapeHtml(gLbl) + "</strong>" +
              "<span class='badge'>" + itemsInCat.length + "</span></div>" +
              "<div class='todo-search-results'>" + itemsInCat.map(function (entry) {
                var c = entry.card;
                var cIdx = entry.idx;
                var isItem = c.kind === "item";
                var priceLine = c.kind === "app"
                  ? "Built-in app module"
                  : (isItem
                    ? ((c.sellPrice > 0 ? ("Sell: <span class='em-amt'>" + formatGold(c.sellPrice) + "</span>") : "No TP sell") +
                       (c.owned > 0 ? (" • Owned: <strong class='sky-amt'>" + c.owned.toLocaleString() + "</strong>") : ""))
                    : ("Wiki " + escapeHtml(c.type)));
                return "<div class='todo-cand-card' style='flex-direction:column;align-items:stretch;gap:8px'>" +
                  "<div style='display:flex;align-items:flex-start;gap:8px'>" +
                  (c.kind === "app"
                    ? "<span class='item-icon' aria-hidden='true' style='width:30px;height:30px;flex-shrink:0;margin-top:2px;display:inline-flex;align-items:center;justify-content:center;font-size:16px;background:var(--bg-elevated);border:1px solid var(--border-strong);border-radius:5px'>🧭</span>"
                    : "<img class='item-icon' style='width:30px;height:30px;flex-shrink:0;margin-top:2px' src='" + escapeHtml(c.icon) + "' alt=''/>") +
                  "<div style='min-width:0;flex:1'><div style='display:flex;align-items:center;gap:6px;flex-wrap:wrap'>" +
                  "<strong class='rar-" + escapeHtml(c.rarity) + "' style='overflow:hidden;text-overflow:ellipsis;white-space:nowrap'>" + escapeHtml(c.name) + "</strong>" +
                  "<span class='badge' style='font-size:0.64rem;padding:1px 6px'>" + escapeHtml(c.type) + "</span></div>" +
                  "<div class='sub' style='font-size:0.72rem;margin-top:2px'>" + (c.id > 0 ? ("#" + c.id + " • ") : "") + priceLine + "</div>" +
                  "<div class='sub' style='font-size:0.73rem;color:var(--text-main);margin-top:3px;line-height:1.35'>" + escapeHtml(c.description || c.type) + "</div></div></div>" +
                  "<div style='display:flex;flex-wrap:wrap;gap:6px'>" +
                  (c.kind === "app"
                    ? ("<button type='button' class='btn btn-gold' style='min-height:30px;padding:3px 8px;font-size:0.74rem' data-action='all-search-open-app' data-app-id='" + escapeHtml(c.appId) + "'>Open App &rarr;</button>")
                    : ("<button type='button' class='btn btn-sky' style='min-height:30px;padding:3px 8px;font-size:0.74rem' data-action='all-search-show-map' data-search-idx='" + cIdx + "'>Map</button>" +
                       ((c.kind === "achievement" || c.kind === "collection") && Number(c.id || 0) > 0 ? ("<button type='button' class='btn btn-gold' style='min-height:30px;padding:3px 8px;font-size:0.74rem' data-action='inspect-ach' data-ach-id='" + Number(c.id) + "'>Hunter</button>") : "") +
                       (isItem ? ("<button type='button' class='btn btn-gold' style='min-height:30px;padding:3px 8px;font-size:0.74rem' data-action='all-search-craft' data-item-id='" + Number(c.id || 0) + "' data-item-name='" + escapeHtml(c.name) + "'>Crafter</button>") : "") +
                       "<button type='button' class='btn btn-emerald' style='min-height:30px;padding:3px 8px;font-size:0.74rem' data-action='all-search-add-todo' data-search-idx='" + cIdx + "'>+ To Do</button>" +
                       "<a class='btn' style='text-decoration:none;display:inline-flex;align-items:center;min-height:30px;padding:3px 8px;font-size:0.74rem' href='" + escapeHtml(c.wikiUrl) + "' target='_blank' rel='noopener noreferrer'>Wiki &nearr;</a>")) +
                  "</div></div>";
              }).join("") + "</div></div>";
          }).join("") + "</div>";
      } else if (q.length >= 1 || catKey !== "all") {
        listHtml = "<div class='sub'>No matches found" + (q ? (" for <strong>" + escapeHtml(q) + "</strong>") : "") + ". Try another partial name or category.</div>";
      } else {
        listHtml = "<div class='sub'>Type any partial item, NPC, waypoint, location, or hero point name for live dropdown matches, or choose a category and hit <strong>Search</strong> to sync from the Wiki.</div>";
      }

      return "<section class='todo-shell' id='itemSearchPageSection'>" +
        "<div class='app-page-bar'>" +
        "<div><h2 style='margin:0;color:var(--gold-bright)'>GW2 Universal Search (Achievements, Collections, Items, NPCs &amp; Maps)</h2>" +
        "<div class='sub'>Live Wiki + GW2 API sync across everything • Route achievements &amp; collections to Hunter, items to Crafter &amp; locations to Map.</div></div>" +
        "<div style='display:flex;flex-wrap:wrap;gap:8px;align-items:center'>" +
        "<button type='button' class='btn btn-sky' data-action='go-todo-page'>To Do List &rarr;</button>" +
        "<button type='button' class='btn' data-action='go-home'>&larr; Home</button>" +
        "</div></div>" +
        "<div class='todo-add-panel'>" +
        "<div style='display:flex;flex-wrap:wrap;gap:8px;align-items:center'>" +
        "<input type='text' class='input' id='allItemSearcherInput' value='" + escapeHtml(q) + "' placeholder='Search achievements, collections, items, NPCs, waypoints, maps...' autocomplete='off' style='flex:1;min-width:220px'/>" +
        catSelectHtml +
        "<button type='button' class='btn btn-gold' data-action='all-item-search-run'>Search</button>" +
        ((q || catKey !== "all") ? "<button type='button' class='btn' data-action='all-item-search-clear'>Clear</button>" : "") +
        "</div>" +
        catChipsHtml +
        dropdownHtml +
        listHtml +
        "</div></section>";
    }

    function dispatchPendingDeepLink() {
      var link = state.pendingDeepLink;
      if (!link) return;
      if ((Date.now() - Number(link.queuedAt || 0)) > 15000) {
        state.pendingDeepLink = null;
        return;
      }
      var ctx = getActiveFrameSecurityContext();
      if (!ctx || !ctx.isUnlocked) return;
      if (link.targetAppId && ctx.appId !== link.targetAppId) return;
      var payload = Object.assign({
        type: "TYLEX_GW2_DEEP_LINK",
        entityType: link.entityType || "achievement",
        achievementId: Number(link.achievementId || 0),
        accountProgress: ctx.isTrusted ? (link.accountProgress || null) : null,
        achievementMeta: state.achievementsCatalog[link.achievementId] || null
      }, link);
      if (!ctx.isTrusted) payload.accountProgress = null;
      postToChildSecurely(ctx, payload, false);
    }

    function renderAchievementModalBody(achId, fullObj, accProg, hunterApp) {
      var cat = fullObj || state.achievementsCatalog[achId] || {};
      var name = cat.name || ("Achievement #" + achId);
      var earnedAp = computeSingleAchievementEarnedAp(accProg, cat);
      var maxAp = 0;
      var tiers = Array.isArray(cat.tiers) ? cat.tiers : [];
      for (var t = 0; tiers.length > t; t += 1) maxAp += Number(tiers[t].points || 0);
      var cap = Number(cat.point_cap);
      if (Number.isFinite(cap) && cap > 0) maxAp = cap;
      var curProg = accProg
        ? ((accProg.current !== undefined && accProg.current !== null) ? Number(accProg.current) : (Array.isArray(accProg.bits) ? accProg.bits.length : 0))
        : 0;
      var maxProg = accProg && accProg.max !== undefined ? Number(accProg.max) : (tiers.length ? Number(tiers[tiers.length - 1].count || 0) : 0);
      var wikiUrl = "https://wiki.guildwars2.com/wiki/Special:Search?search=" + encodeURIComponent(name);
      var flags = Array.isArray(cat.flags) ? cat.flags : [];

      var html = "\x3cdiv style='display:flex;flex-direction:column;gap:12px'>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding-bottom:10px;border-bottom:1px solid var(--border-subtle)'>" +
        "\x3cdiv style='display:flex;align-items:center;gap:8px;flex-wrap:wrap'>" +
        (cat.icon ? ("\x3cimg class='item-icon' style='width:34px;height:34px' src='" + escapeHtml(safeIconUrl(cat.icon)) + "' alt=''/>") : "") +
        "\x3cdiv>\x3cstrong style='color:var(--gold-bright);font-size:1.02rem'>" + escapeHtml(name) + "\x3c/strong>" +
        "\x3cdiv class='sub'>Achievement #" + Number(achId) + (flags.length ? (" • " + escapeHtml(flags.join(", "))) : "") + "\x3c/div>\x3c/div>\x3c/div>" +
        "\x3cdiv style='display:flex;gap:6px;flex-wrap:wrap;align-items:center'>" +
        "\x3cspan class='badge'>" + earnedAp + " / " + maxAp + " AP\x3c/span>" +
        (accProg && accProg.done ? "\x3cspan class='badge badge-ok'>DONE\x3c/span>" : "\x3cspan class='badge'>ACTIVE\x3c/span>") +
        (accProg && accProg.repeated ? ("\x3cspan class='badge badge-mod-lock'>Repeated x" + Number(accProg.repeated) + "\x3c/span>") : "") +
        "\x3c/div>\x3c/div>";

      if (cat.description) {
        html += "\x3cdiv style='background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:8px;padding:10px 12px'>" +
          "\x3cdiv class='tele-label'>Description\x3c/div>\x3cdiv style='margin-top:4px;font-size:0.86rem;line-height:1.45'>" + escapeHtml(cat.description) + "\x3c/div>\x3c/div>";
      }
      if (cat.requirement || cat.locked_text) {
        html += "\x3cdiv style='background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:8px;padding:10px 12px'>" +
          "\x3cdiv class='tele-label'>Requirement &amp; Progress\x3c/div>" +
          (cat.requirement ? ("\x3cdiv style='margin-top:4px;font-size:0.86rem'>" + escapeHtml(cat.requirement) + "\x3c/div>") : "") +
          (cat.locked_text ? ("\x3cdiv class='sub' style='margin-top:4px'>Unlock: " + escapeHtml(cat.locked_text) + "\x3c/div>") : "") +
          "\x3cdiv class='sub' style='margin-top:4px'>Your Progress: \x3cstrong style='color:var(--sky)'>" + curProg.toLocaleString() + (maxProg > 0 ? (" / " + maxProg.toLocaleString()) : "") + "\x3c/strong>\x3c/div>\x3c/div>";
      }

      if (tiers.length > 0) {
        html += "\x3cdiv>\x3cdiv class='tele-label' style='margin-bottom:6px'>Achievement Tiers\x3c/div>\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>\x3cth>Tier\x3c/th>\x3cth>Target Count\x3c/th>\x3cth>AP\x3c/th>\x3cth>Status\x3c/th>\x3c/tr>\x3c/thead>\x3ctbody>" +
          tiers.map(function (tier, ti) {
            var reqC = Number(tier.count || 0);
            var hit = Boolean((accProg && accProg.done) || (accProg && Number(accProg.repeated || 0) > 0) || (reqC > 0 && curProg >= reqC));
            return "\x3ctr>\x3ctd>Tier " + (ti + 1) + "\x3c/td>\x3ctd>" + reqC.toLocaleString() + "\x3c/td>\x3ctd class='gold-amt'>+" + Number(tier.points || 0) + " AP\x3c/td>\x3ctd>" + (hit ? "\x3cspan class='badge badge-ok'>EARNED\x3c/span>" : "\x3cspan class='badge'>PENDING\x3c/span>") + "\x3c/td>\x3c/tr>";
          }).join("") +
          "\x3c/tbody>\x3c/table>\x3c/div>\x3c/div>";
      }

      var bitsDef = Array.isArray(cat.bits) ? cat.bits : [];
      if (bitsDef.length > 0) {
        var doneBits = (accProg && Array.isArray(accProg.bits)) ? accProg.bits : [];
        var allDone = Boolean(accProg && accProg.done);
        html += "\x3cdiv>\x3cdiv class='tele-label'>Checklist Objectives (" + (allDone ? bitsDef.length : doneBits.length) + " / " + bitsDef.length + ")\x3c/div>\x3cdiv class='ach-bit-list'>" +
          bitsDef.slice(0, 60).map(function (bObj, bi) {
            var bDone = allDone || doneBits.indexOf(bi) !== -1;
            var label = bObj && bObj.text ? bObj.text : (bObj && bObj.type ? (bObj.type + (bObj.id ? (" #" + bObj.id) : "")) : ("Objective #" + (bi + 1)));
            return "\x3cdiv class='ach-bit-item" + (bDone ? " done" : "") + "'>\x3cspan>" + (bDone ? "[x]" : "[ ]") + "\x3c/span>\x3cspan>" + escapeHtml(label) + "\x3c/span>\x3c/div>";
          }).join("") +
          "\x3c/div>" + (bitsDef.length > 60 ? ("\x3cdiv class='sub' style='margin-top:4px'>Showing first 60 of " + bitsDef.length + " objectives.\x3c/div>") : "") + "\x3c/div>";
      }

      var rewards = Array.isArray(cat.rewards) ? cat.rewards : [];
      if (rewards.length > 0) {
        html += "\x3cdiv style='display:flex;flex-wrap:wrap;gap:6px;align-items:center'>\x3cspan class='tele-label'>Rewards:\x3c/span>" +
          rewards.map(function (rw) {
            var rTxt = rw.type || "Reward";
            if (rw.type === "Mastery" && rw.region) rTxt = "Mastery Point (" + rw.region + ")";
            else if (rw.type === "Title" && rw.id) rTxt = "Title #" + rw.id;
            else if (rw.type === "Item" && rw.id) rTxt = "Item #" + rw.id + (rw.count ? (" x" + rw.count) : "");
            else if (rw.type === "Coins" && rw.count) rTxt = formatGold(rw.count);
            return "\x3cspan class='badge badge-mod-lock'>" + escapeHtml(rTxt) + "\x3c/span>";
          }).join("") + "\x3c/div>";
      }

      var hunterNote = hunterApp
        ? "Achievement Hunter module is registered (" + (isAppPayloadReady(hunterApp) ? "locked — unlock to jump directly" : "attach its HTML in Admin Mode to enable 1-click jump") + ")."
        : "Once your Achievement & Collection Hunter module is added & attached in Admin Mode, clicking any achievement row opens it directly there.";

      html += "\x3cdiv style='display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding-top:10px;border-top:1px solid var(--border-subtle)'>" +
        "\x3cdiv class='sub' style='max-width:480px'>" + escapeHtml(hunterNote) + "\x3c/div>" +
        "\x3cdiv style='display:flex;gap:8px;flex-wrap:wrap'>" +
        "\x3ca class='btn btn-sky' style='text-decoration:none;display:inline-flex;align-items:center' href='" + escapeHtml(wikiUrl) + "' target='_blank' rel='noopener noreferrer'>Open on GW2 Wiki &nearr;\x3c/a>" +
        (hunterApp ? ("\x3cbutton type='button' class='btn btn-gold' data-action='open-app' data-idx='" + state.apps.indexOf(hunterApp) + "'>Open Achievement Hunter\x3c/button>") : "") +
        "\x3c/div>\x3c/div>\x3c/div>";
      return html;
    }

    function openAchievementFallbackModal(achId, accProg, hunterApp) {
      var cachedFull = state.achievementDetailsCache[achId];
      var quickCat = cachedFull || state.achievementsCatalog[achId] || {};
      var modalHeading = "Achievement Details — " + (quickCat.name || ("#" + achId));
      if (cachedFull) {
        openModal(modalHeading, renderAchievementModalBody(achId, cachedFull, accProg, hunterApp));
        return;
      }
      openModal(modalHeading, renderAchievementModalBody(achId, quickCat, accProg, hunterApp) + "\x3cdiv class='sub' style='margin-top:8px'>Fetching full description, checklist bits &amp; rewards from GW2 API...\x3c/div>");
      fetchWithTimeout(API_BASE + "/achievements/" + Number(achId) + "?lang=en", {}, 8500)
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (fullObj) {
          if (!fullObj || !fullObj.id) return;
          state.achievementDetailsCache[achId] = fullObj;
          if (document.getElementById("modalBackdrop").classList.contains("open")) {
            openModal("Achievement Details — " + (fullObj.name || ("#" + achId)), renderAchievementModalBody(achId, fullObj, accProg, hunterApp));
          }
        }).catch(function () {});
    }

    function handleInspectAchievement(achId) {
      var id = Number(achId || 0);
      if (!Number.isFinite(id) || 0 >= id) return;
      var accProg = (state.accountAchievements || []).find(function (a) { return a && Number(a.id) === id; }) || null;
      var hunterApp = findAchievementHunterApp();
      if (hunterApp && isAppPayloadReady(hunterApp) && isAppUnlocked(hunterApp)) {
        state.pendingDeepLink = {
          targetAppId: hunterApp.id,
          entityType: "achievement",
          achievementId: id,
          accountProgress: accProg,
          queuedAt: Date.now()
        };
        state.activeAppId = hunterApp.id;
        state.viewMode = "app-page";
        state.pinErrorMsg = "";
        var awAch = document.getElementById("appsDdWrap");
        if (awAch) awAch.classList.remove("open");
        renderAll();
        dispatchPendingDeepLink();
        showToast("Opening Achievement #" + id + " in " + hunterApp.name + "...");
        return;
      }
      openAchievementFallbackModal(id, accProg, hunterApp);
    }

