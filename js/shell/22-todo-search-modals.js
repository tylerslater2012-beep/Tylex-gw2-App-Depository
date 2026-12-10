/* ============================================================================
   Tylex' GW2 App Depository - shell part 22 of 44: todo-search-modals
   To Do List: search, detail and edit windows; Daily Task done/hidden helpers.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 10805-11194.
   ============================================================================ */
    function inferTodoCategoryFromQuery(qStr) {
      var low = String(qStr || "").toLowerCase();
      if (low.indexOf("legendary") !== -1 || low.indexOf("nevermore") !== -1 || low.indexOf("wages of stars") !== -1 || low.indexOf("aurora") !== -1 || low.indexOf("vision") !== -1 || low.indexOf("conflux") !== -1 || low.indexOf("coalescence") !== -1) return "Legendary";
      if (low.indexOf("collection") !== -1 || low.indexOf("achievement") !== -1) return "Collections";
      if (low.indexOf("craft") !== -1 || low.indexOf("rune") !== -1 || low.indexOf("sigil") !== -1 || low.indexOf("recipe") !== -1) return "Crafting";
      if (low.indexOf("karma") !== -1 || low.indexOf("sap") !== -1 || low.indexOf("currency") !== -1 || low.indexOf("collect") !== -1 || low.indexOf("farm") !== -1) return "Currency & Farming";
      return "General";
    }

    function buildGw2EfficiencySearchUrl(titleStr) {
      var clean = String(titleStr || "").trim();
      var low = clean.toLowerCase();
      if (low.indexOf("legendary") !== -1 || low.indexOf("nevermore") !== -1 || low.indexOf("wages of stars") !== -1) {
        return "https://gw2efficiency.com/crafting/legendaries";
      }
      if (low.indexOf("collection") !== -1 || low.indexOf("achievement") !== -1) {
        return "https://gw2efficiency.com/account/achievements";
      }
      return "https://gw2efficiency.com/items?filter.name=" + encodeURIComponent(clean);
    }

    function searchWikiAndEfficiencyForTodo(rawQuery) {
      var q = String(rawQuery || "").trim();
      var td = state.todo;
      if (!q) {
        td.searchError = "Type a goal, item, collection, or legendary name to search GW2 Wiki & GW2Efficiency.";
        renderMainStage();
        return Promise.resolve();
      }
      td.searching = true;
      td.searchError = "";
      td.candidates = [];
      renderMainStage();

      var cleanTopic = q
        .replace(/^(?:complete|craft|obtain|collect|farm|get|unlock|make)\s+/i, "")
        .replace(/\b(?:legendary|skin|collection|achievement)\b/gi, "")
        .replace(/\s+/g, " ")
        .trim() || q;

      var pWikiSearch = fetchWithTimeout(
        WIKI_API + "?action=opensearch&search=" + encodeURIComponent(cleanTopic) + "&limit=6&namespace=0&format=json&origin=*",
        {},
        8500
      ).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });

      var pDw = ensureDataWars2ItemIndex().catch(function () { return Object.create(null); });
      var pEff = fetchWithTimeout(EFF_API, {}, 5500)
        .then(function (r) { return { ok: r.ok, status: r.status }; })
        .catch(function () { return { ok: false, status: 0 }; });

      return Promise.all([pWikiSearch, pDw, pEff]).then(function (res) {
        var osRes = res[0];
        var dwMap = res[1] || Object.create(null);
        var effProbe = res[2];

        td.effStatus = (effProbe && effProbe.ok) ? "LIVE" : "CORS-GATED";
        td.effNote = (effProbe && effProbe.ok)
          ? ("GW2Efficiency API reachable (HTTP " + effProbe.status + ") • Direct GW2Efficiency & Wiki links synced")
          : "GW2Efficiency blocks direct cross-origin search in-browser; synced from GW2 Wiki + GW2 API with direct GW2Efficiency links";

        var wikiTitles = Array.isArray(osRes && osRes[1]) ? osRes[1] : [];
        var wikiUrls = Array.isArray(osRes && osRes[3]) ? osRes[3] : [];
        var cands = [];
        var idSet = Object.create(null);

        var lookupKeys = [normalizeItemLookupKey(cleanTopic), normalizeItemLookupKey(q)];
        wikiTitles.forEach(function (wt) {
          var wk = normalizeItemLookupKey(wt);
          if (wk && lookupKeys.indexOf(wk) === -1) lookupKeys.push(wk);
        });
        lookupKeys.forEach(function (lk) {
          var arr = dwMap[lk];
          if (Array.isArray(arr)) {
            arr.slice(0, 4).forEach(function (idNum) {
              if (idNum > 0) idSet[idNum] = true;
            });
          }
        });

        var idsToFetch = Object.keys(idSet).map(Number).filter(function (x) { return x > 0; }).slice(0, 8);
        return fetchChunked("/items", idsToFetch, "lang=en", 2, 180).then(function (apiItems) {
          (apiItems || []).forEach(function (it) {
            if (!it || !it.id) return;
            state.itemCatalog[it.id] = it;
            cands.push({
              id: Number(it.id),
              name: it.name || ("Item #" + it.id),
              icon: safeIconUrl(it.icon),
              rarity: it.rarity || "",
              type: it.type || "GW2 Item",
              wikiTitle: (it.name || "").replace(/ /g, "_"),
              wikiUrl: buildWikiPageUrl(it.name || ""),
              effUrl: buildGw2EfficiencySearchUrl(it.name || q),
              source: "GW2 API + Wiki"
            });
          });

          wikiTitles.forEach(function (wt, idx) {
            if (!wt) return;
            var exists = cands.some(function (c) { return c.name.toLowerCase() === wt.toLowerCase(); });
            if (!exists) {
              cands.push({
                id: 0,
                name: wt,
                icon: FALLBACK_ICON,
                rarity: "",
                type: "Wiki Topic / Guide",
                wikiTitle: wt.replace(/ /g, "_"),
                wikiUrl: (wikiUrls[idx] && sanitizeWikiHref(wikiUrls[idx])) || buildWikiPageUrl(wt),
                effUrl: buildGw2EfficiencySearchUrl(wt),
                source: "GW2 Wiki"
              });
            }
          });

          if (cands.length === 0) {
            cands.push({
              id: 0,
              name: q,
              icon: FALLBACK_ICON,
              rarity: "",
              type: "Custom Wiki / GW2Efficiency Goal",
              wikiTitle: cleanTopic.replace(/ /g, "_"),
              wikiUrl: buildWikiPageUrl(cleanTopic),
              effUrl: buildGw2EfficiencySearchUrl(cleanTopic),
              source: "Wiki + GW2Efficiency"
            });
          }

          td.candidates = cands.slice(0, 8);
          td.searching = false;
          td.lastSyncedAt = new Date().toLocaleTimeString();
          renderMainStage();
        });
      }).catch(function (err) {
        td.searching = false;
        td.searchError = "Search sync issue (" + String(err && err.message ? err.message : err) + ").";
        renderMainStage();
      });
    }

    function hydrateTodoDetailsFromWikiAndApi(todoObj) {
      if (!todoObj) return Promise.resolve(todoObj);
      var wTitle = todoObj.wikiTitle || String(todoObj.title || "").replace(/^(?:complete|craft|obtain|collect|farm|get|unlock|make)\s+/i, "").trim().replace(/\s+/g, "_");
      if (!wTitle) return Promise.resolve(todoObj);

      var pWiki = fetchWithTimeout(
        WIKI_API + "?action=parse&page=" + encodeURIComponent(wTitle) + "&prop=text|wikitext&format=json&formatversion=2&origin=*",
        {},
        9000
      ).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });

      return pWiki.then(function (j) {
        if (!j || !j.parse) return todoObj;
        var html = j.parse.text || "";
        var wtext = j.parse.wikitext || "";
        if (html) {
          var parser = new DOMParser();
          var doc = parser.parseFromString(html, "text/html");
          hydrateAndCleanWikiDom(doc);
          var firstP = doc.querySelector("p");
          var pTxt = firstP ? String(firstP.textContent || "").replace(/\s+/g, " ").trim() : "";
          if (pTxt && (!todoObj.notes || todoObj.notes.indexOf("Track ") === 0 || todoObj.notes.indexOf("Gather ") === 0 || todoObj.notes.indexOf("Complete ") === 0)) {
            todoObj.wikiSummary = pTxt.slice(0, 260);
          }
          var extractedSubtasks = [];
          var stepNodes = Array.from(doc.querySelectorAll("h2, h3, ul li, ol li, dd"));
          for (var i = 0; stepNodes.length > i && 10 > extractedSubtasks.length; i += 1) {
            var sn = stepNodes[i];
            var tagN = String(sn.tagName || "").toUpperCase();
            var lt = String(sn.textContent || "").replace(/\[edit\]/gi, "").replace(/\s+/g, " ").trim();
            if (tagN === "H2" || tagN === "H3") {
              if (lt && /^(?:acquisition|crafting|recipe|ingredients|steps|usage|notes)/i.test(lt)) {
                extractedSubtasks.push("Section: " + lt);
              }
              continue;
            }
            if (lt.length >= 8 && 150 >= lt.length && extractedSubtasks.indexOf(lt) === -1) {
              extractedSubtasks.push(lt);
            }
          }
          if (extractedSubtasks.length > 0 && (!Array.isArray(todoObj.subtasks) || 1 >= todoObj.subtasks.length)) {
            todoObj.subtasks = extractedSubtasks;
          }
        }
        function fetchRecipeAndIngs(recId) {
          var rid = Number(recId || 0);
          if (!rid || state.recipesCatalog[rid]) {
            var existingR = state.recipesCatalog[rid];
            if (!existingR || !Array.isArray(existingR.ingredients)) return Promise.resolve();
            var ingIds = existingR.ingredients.map(function (ing) { return Number(ing && ing.item_id || 0); }).filter(function (x) { return x > 0; });
            var needMeta = ingIds.filter(function (iid) { return !state.itemCatalog[iid]; });
            return Promise.all([
              fetchChunked("/items", needMeta, "lang=en", 2, 180),
              fetchChunked("/commerce/prices", ingIds, "", 2, 180)
            ]).then(function (r2) {
              (r2[0] || []).forEach(function (m) { if (m && m.id) state.itemCatalog[m.id] = m; });
              (r2[1] || []).forEach(function (p) { if (p && p.id) state.tpPrices[p.id] = p; });
            });
          }
          return fetchChunked("/recipes", [rid], "", 1, 180).then(function (rArr) {
            var rDef = rArr && rArr[0] ? rArr[0] : null;
            if (!rDef || !rDef.id) return;
            state.recipesCatalog[rDef.id] = rDef;
            var ingIds = (Array.isArray(rDef.ingredients) ? rDef.ingredients : [])
              .map(function (ing) { return Number(ing && ing.item_id || 0); })
              .filter(function (x) { return x > 0; });
            var needMeta = ingIds.filter(function (iid) { return !state.itemCatalog[iid]; });
            return Promise.all([
              fetchChunked("/items", needMeta, "lang=en", 2, 180),
              fetchChunked("/commerce/prices", ingIds, "", 2, 180)
            ]).then(function (r2) {
              (r2[0] || []).forEach(function (m) { if (m && m.id) state.itemCatalog[m.id] = m; });
              (r2[1] || []).forEach(function (p) { if (p && p.id) state.tpPrices[p.id] = p; });
            });
          });
        }

        var candIds = wtext ? extractIdsFromInfoboxWikitext(wtext) : [];
        if (wtext) {
          var ingMatches = wtext.match(/\{\{\s*ingredient\s*\|([^}\n]+)\}\}/gi) || [];
          var parsedWIngs = [];
          for (var imi = 0; ingMatches.length > imi && 15 > parsedWIngs.length; imi += 1) {
            var inner = ingMatches[imi].replace(/^\{\{\s*ingredient\s*\|/i, "").replace(/\}\}$/, "");
            var parts = inner.split("|");
            var qtyP = Number(String(parts[0] || "1").trim()) || 1;
            var nmP = "";
            for (var pi = 1; parts.length > pi; pi += 1) {
              var seg = String(parts[pi] || "").trim();
              if (seg && seg.indexOf("=") === -1) { nmP = seg; break; }
            }
            if (nmP) parsedWIngs.push({ id: 0, name: nmP, count: qtyP });
          }
          if (parsedWIngs.length > 0) todoObj.wikiIngredients = parsedWIngs;
        }
        var pickedId = Number(todoObj.itemId || 0);
        if (!pickedId && candIds.length > 0) {
          pickedId = pickBestCanonicalItemId(candIds, todoObj.title);
          if (pickedId > 0) todoObj.itemId = pickedId;
        }
        if (pickedId > 0) {
          var pItemAndPrice = Promise.all([
            state.itemCatalog[pickedId] ? Promise.resolve([state.itemCatalog[pickedId]]) : fetchChunked("/items", [pickedId], "lang=en", 1, 180),
            state.tpPrices[pickedId] ? Promise.resolve([state.tpPrices[pickedId]]) : fetchChunked("/commerce/prices", [pickedId], "", 1, 180)
          ]).then(function (ir) {
            var m = ir[0] && ir[0][0] ? ir[0][0] : null;
            var pr = ir[1] && ir[1][0] ? ir[1][0] : null;
            if (m && m.id) {
              state.itemCatalog[m.id] = m;
              todoObj.icon = safeIconUrl(m.icon);
            }
            if (pr && pr.id) state.tpPrices[pr.id] = pr;
            var recId = (m && m.details && Number(m.details.recipe_id || 0)) || 0;
            return recId > 0 ? fetchRecipeAndIngs(recId) : Promise.resolve();
          });
          return pItemAndPrice.then(function () { return todoObj; });
        }
        return todoObj;
      }).catch(function () { return todoObj; });
    }

    function openTodoDetailModal(todoId) {
      var list = state.todo.items || [];
      var item = list.find(function (x) { return x && x.id === todoId; });
      if (!item) return;

      function renderBody(itObj) {
        var meta = itObj.itemId ? state.itemCatalog[itObj.itemId] : null;
        var tp = itObj.itemId ? state.tpPrices[itObj.itemId] : null;
        var sellRaw = tp && tp.sells ? Number(tp.sells.unit_price || 0) : 0;
        var buyRaw = tp && tp.buys ? Number(tp.buys.unit_price || 0) : 0;
        var subs = Array.isArray(itObj.subtasks) ? itObj.subtasks : [];

        return "\x3cdiv style='display:flex;flex-direction:column;gap:12px'>" +
          "\x3cdiv style='display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding-bottom:10px;border-bottom:1px solid var(--border-subtle)'>" +
          "\x3cdiv style='display:flex;align-items:center;gap:10px'>" +
          "\x3cimg class='item-icon' style='width:36px;height:36px' src='" + escapeHtml(itObj.icon || (meta ? safeIconUrl(meta.icon) : FALLBACK_ICON)) + "' alt=''/>" +
          "\x3cdiv>\x3cstrong style='color:var(--gold-bright);font-size:1.05rem'>" + escapeHtml(itObj.title) + "\x3c/strong>" +
          "\x3cdiv class='sub'>" + escapeHtml(itObj.category || "General") + (itObj.itemId ? (" • GW2 Item #" + itObj.itemId) : "") + (meta && meta.rarity ? (" • " + escapeHtml(meta.rarity)) : "") + "\x3c/div>\x3c/div>\x3c/div>" +
          "\x3cdiv style='display:flex;gap:6px;flex-wrap:wrap'>" +
          "\x3cspan class='badge " + (itObj.done ? "badge-ok" : "badge-pin") + "'>" + (itObj.done ? "COMPLETED" : "IN PROGRESS") + "\x3c/span>" +
          (sellRaw > 0 ? ("\x3cspan class='badge badge-ok'>TP Sell: " + escapeHtml(formatGold(sellRaw)) + "\x3c/span>") : "") +
          (buyRaw > 0 ? ("\x3cspan class='badge badge-mod-lock'>TP Buy: " + escapeHtml(formatGold(buyRaw)) + "\x3c/span>") : "") +
          "\x3c/div>\x3c/div>" +
          "\x3cdiv style='background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:8px;padding:10px 12px'>" +
          "\x3cdiv class='tele-label'>Notes &amp; Goal Details\x3c/div>" +
          "\x3cdiv style='margin-top:4px;font-size:0.86rem;line-height:1.45'>" + escapeHtml(itObj.notes || "No extra notes yet.") + "\x3c/div>" +
          (itObj.wikiSummary ? ("\x3cdiv class='sub' style='margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.06);line-height:1.45'>\x3cstrong style='color:var(--sky)'>GW2 Wiki Summary:\x3c/strong> " + escapeHtml(itObj.wikiSummary) + "\x3c/div>") : "") +
          "\x3c/div>" +
          "\x3cdiv>\x3cdiv class='tele-label' style='margin-bottom:6px'>Steps / Checklist (" + subs.length + ")\x3c/div>" +
          (subs.length > 0
            ? ("\x3cdiv class='ach-bit-list'>" + subs.map(function (st) {
                return "\x3cdiv class='ach-bit-item" + (itObj.done ? " done" : "") + "'>\x3cspan>" + (itObj.done ? "[x]" : "[ ]") + "\x3c/span>\x3cspan>" + escapeHtml(st) + "\x3c/span>\x3c/div>";
              }).join("") + "\x3c/div>")
            : "\x3cdiv class='sub'>No checklist steps populated yet — click Sync Wiki Info below.\x3c/div>") +
          "\x3c/div>" +
          "\x3cdiv style='display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding-top:10px;border-top:1px solid var(--border-subtle)'>" +
          "\x3cdiv style='display:flex;gap:8px;flex-wrap:wrap'>" +
          "\x3cbutton type='button' class='btn btn-sky' data-action='todo-hydrate-item' data-todo-id='" + escapeHtml(itObj.id) + "'>Sync Wiki &amp; Icon\x3c/button>" +
          "\x3cbutton type='button' class='btn btn-gold' data-action='todo-open-edit' data-todo-id='" + escapeHtml(itObj.id) + "'>Edit Goal\x3c/button>" +
          "\x3c/div>" +
          "\x3cdiv style='display:flex;gap:8px;flex-wrap:wrap'>" +
          "\x3ca class='btn' style='text-decoration:none;display:inline-flex;align-items:center' href='" + escapeHtml(itObj.wikiUrl || buildWikiPageUrl(itObj.title)) + "' target='_blank' rel='noopener noreferrer'>GW2 Wiki &nearr;\x3c/a>" +
          "\x3cbutton type='button' class='btn btn-emerald' data-action='todo-open-craft-guide' data-todo-id='" + escapeHtml(itObj.id) + "'>Open in Craft Guide\x3c/button>" +
          "\x3ca class='btn' style='text-decoration:none;display:inline-flex;align-items:center' href='" + escapeHtml(itObj.effUrl || buildGw2EfficiencySearchUrl(itObj.title)) + "' target='_blank' rel='noopener noreferrer'>GW2Efficiency &nearr;\x3c/a>" +
          "\x3c/div>\x3c/div>\x3c/div>";
      }

      openModal("To Do Details — " + item.title, renderBody(item));
      if (!item.wikiSummary || !item.icon) {
        hydrateTodoDetailsFromWikiAndApi(item).then(function (updated) {
          persistTodoItems();
          renderMainStage();
          if (document.getElementById("modalBackdrop").classList.contains("open")) {
            openModal("To Do Details — " + updated.title, renderBody(updated));
          }
        });
      }
    }

    function openTodoEditModal(todoId) {
      var list = state.todo.items || [];
      var item = list.find(function (x) { return x && x.id === todoId; });
      if (!item) return;
      var cats = ["General", "Legendary", "Collections", "Crafting", "Currency & Farming"];
      var subText = Array.isArray(item.subtasks) ? item.subtasks.join("\n") : "";
      openModal("Edit To Do Item",
        "\x3cdiv style='display:flex;flex-direction:column;gap:10px'>" +
        "\x3cinput type='hidden' id='todoEditId' value='" + escapeHtml(item.id) + "'/>" +
        "\x3cdiv>\x3clabel class='sub' style='display:block;margin-bottom:4px'>Title\x3c/label>" +
        "\x3cinput type='text' class='input' id='todoEditTitle' value='" + escapeHtml(item.title) + "' style='width:100%'/>\x3c/div>" +
        "\x3cdiv>\x3clabel class='sub' style='display:block;margin-bottom:4px'>Category\x3c/label>" +
        "\x3cselect class='select' id='todoEditCat' style='width:100%'>" +
        cats.map(function (c) { return "\x3coption value='" + escapeHtml(c) + "'" + (item.category === c ? " selected" : "") + ">" + escapeHtml(c) + "\x3c/option>"; }).join("") +
        "\x3c/select>\x3c/div>" +
        "\x3cdiv>\x3clabel class='sub' style='display:block;margin-bottom:4px'>Notes\x3c/label>" +
        "\x3cinput type='text' class='input' id='todoEditNotes' value='" + escapeHtml(item.notes || "") + "' style='width:100%'/>\x3c/div>" +
        "\x3cdiv>\x3clabel class='sub' style='display:block;margin-bottom:4px'>Checklist Steps (one per line)\x3c/label>" +
        "\x3ctextarea id='todoEditSubtasks' rows='5' style='width:100%;background:var(--bg-obsidian);border:1px solid var(--border-subtle);border-radius:8px;padding:8px;font-size:0.82rem'>" + escapeHtml(subText) + "\x3c/textarea>\x3c/div>" +
        "\x3cdiv style='display:flex;justify-content:flex-end;gap:8px'>" +
        "\x3cbutton type='button' class='btn' data-action='close-modal'>Cancel\x3c/button>" +
        "\x3cbutton type='button' class='btn btn-gold' data-action='todo-save-edit'>Save Changes\x3c/button>" +
        "\x3c/div>\x3c/div>");
    }

    function getDailyTaskResetKeyUtc() {
      return getUtcDateKeyFromDate(new Date());
    }

    function getDailyTaskDoneMapToday() {
      var td = state.todo;
      var todayKey = getDailyTaskResetKeyUtc();
      var st = td.dailyDoneStore;
      if (!st || st.dayKey !== todayKey || !st.map || typeof st.map !== "object") {
        td.dailyDoneStore = { dayKey: todayKey, map: {} };
        SafeStore.set("tylex_dep_daily_tasks_done_v1", JSON.stringify(td.dailyDoneStore));
      }
      var autoMap = td.dailyAutoCheckedMap || {};
      return Object.assign({}, autoMap, st.map);
    }

    function setDailyTaskDoneToday(taskId, isDone) {
      var td = state.todo;
      var todayKey = getDailyTaskResetKeyUtc();
      if (!td.dailyDoneStore || td.dailyDoneStore.dayKey !== todayKey || !td.dailyDoneStore.map) {
        td.dailyDoneStore = { dayKey: todayKey, map: {} };
      }
      td.dailyDoneStore.map[String(taskId)] = Boolean(isDone);
      SafeStore.set("tylex_dep_daily_tasks_done_v1", JSON.stringify(td.dailyDoneStore));
    }

    function hideDailyTask(taskId) {
      var td = state.todo;
      var idStr = String(taskId || "");
      if (!idStr) return;
      if (!Array.isArray(td.dailyHiddenIds)) td.dailyHiddenIds = [];
      if (td.dailyHiddenIds.indexOf(idStr) === -1) {
        td.dailyHiddenIds.push(idStr);
        SafeStore.set("tylex_dep_daily_tasks_hidden_v1", JSON.stringify(td.dailyHiddenIds));
      }
    }

    function restoreAllDailyTasks() {
      state.todo.dailyHiddenIds = [];
      state.todo.dailyShowHidden = false;
      SafeStore.set("tylex_dep_daily_tasks_hidden_v1", "[]");
      SafeStore.set("tylex_dep_daily_show_hidden_v1", "0");
    }

