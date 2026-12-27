/* ============================================================================
   Tylex' GW2 App Depository - shell part 21 of 44: todo-data-sync
   To Do List: owned counts, recipes, material costs, storage and cloud sync.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 10216-10804.
   ============================================================================ */
    /* =========================================================================
       USER-CREATABLE TO DO LIST (GW2 WIKI + GW2EFFICIENCY + GW2 API SYNC)
       Supports manual add, search & auto-populate with icons/subtasks,
       reordering, editing, completion toggle, and detail inspection modal.
       ========================================================================= */
    function countOwnedItemQtyAcrossAccount(itemId) {
      var id = Number(itemId || 0);
      if (!id || 0 >= id) return 0;
      var grouped = buildAccountInventoryIndex();
      return grouped[id] ? Number(grouped[id].totalQty || 0) : 0;
    }

    function getItemUnitBuyCopper(itemId) {
      var id = Number(itemId || 0);
      if (!id) return 0;
      var tp = state.tpPrices[id];
      if (tp && tp.buys && Number(tp.buys.unit_price || 0) > 0) return Number(tp.buys.unit_price);
      if (tp && tp.sells && Number(tp.sells.unit_price || 0) > 0) return Number(tp.sells.unit_price);
      var meta = state.itemCatalog[id];
      return (meta && Number(meta.vendor_value || 0) > 0) ? Number(meta.vendor_value) : 0;
    }

    function findRecipeForTodoItem(todoObj) {
      if (!todoObj) return null;
      var id = Number(todoObj.itemId || 0);
      var meta = id > 0 ? state.itemCatalog[id] : null;
      var recId = (meta && meta.details && Number(meta.details.recipe_id || 0)) || 0;
      if (recId > 0 && state.recipesCatalog[recId]) return state.recipesCatalog[recId];
      if (id > 0) {
        var keys = Object.keys(state.recipesCatalog || {});
        for (var i = 0; keys.length > i; i += 1) {
          var rd = state.recipesCatalog[keys[i]];
          if (rd && Number(rd.output_item_id || 0) === id) return rd;
        }
      }
      return null;
    }

    function findRecipeForItemId(itemId) {
      var id = Number(itemId || 0);
      if (!id) return null;
      var meta = state.itemCatalog[id] || null;
      var recId = (meta && meta.details && Number(meta.details.recipe_id || 0)) || 0;
      if (recId > 0 && state.recipesCatalog[recId]) return state.recipesCatalog[recId];
      var keys = Object.keys(state.recipesCatalog || {});
      for (var i = 0; keys.length > i; i += 1) {
        var rd = state.recipesCatalog[keys[i]];
        if (rd && Number(rd.output_item_id || 0) === id) return rd;
      }
      return null;
    }

    function flattenRecipeLeafIngredients(itemId, qtyNeeded, depth, visited, accMap) {
      var id = Number(itemId || 0);
      var req = Number(qtyNeeded || 0);
      if (!id || 0 >= req) return;
      if (!accMap[id]) accMap[id] = { id: id, reqQty: 0 };
      if (depth >= 3 || visited[id]) {
        accMap[id].reqQty += req;
        return;
      }
      var subRec = findRecipeForItemId(id);
      if (subRec && Array.isArray(subRec.ingredients) && subRec.ingredients.length > 0) {
        var outCnt = Math.max(1, Number(subRec.output_item_count || 1));
        var mult = req / outCnt;
        var nextVis = Object.assign({}, visited);
        nextVis[id] = true;
        for (var i = 0; subRec.ingredients.length > i; i += 1) {
          var ing = subRec.ingredients[i] || {};
          var ingId = Number(ing.item_id || 0);
          var ingCnt = Number(ing.count || 0) * mult;
          if (ingId > 0 && ingCnt > 0) {
            flattenRecipeLeafIngredients(ingId, ingCnt, depth + 1, nextVis, accMap);
          }
        }
        return;
      }
      accMap[id].reqQty += req;
    }

    function getUnitPriceForTodoOrIng(itemId, fallbackName) {
      var id = Number(itemId || 0);
      var direct = id > 0 ? getItemUnitBuyCopper(id) : 0;
      if (direct > 0) return direct;
      var qKey = normalizeItemLookupKey(fallbackName || (id > 0 && state.itemCatalog[id] ? state.itemCatalog[id].name : ""));
      if (!qKey) return 0;
      var best = 0;
      Object.keys(state.itemCatalog || {}).forEach(function (kId) {
        var m = state.itemCatalog[kId];
        if (!m || !m.name) return;
        if (normalizeItemLookupKey(m.name) === qKey) {
          var pr = getItemUnitBuyCopper(Number(kId));
          if (pr > best) best = pr;
        }
      });
      return best;
    }

    function computeTodoMaterialsCost(todoObj) {
      var out = { ownedCopper: 0, neededBuyCopper: 0, totalRecipeCopper: 0, useOwned: true, hasData: false, recipe: null, breakdown: [] };
      if (!todoObj) return out;
      var useOwned = todoObj.useOwnedMaterials !== false;
      out.useOwned = useOwned;
      var id = Number(todoObj.itemId || 0);
      var meta = id > 0 ? state.itemCatalog[id] : null;
      var recDef = findRecipeForTodoItem(todoObj);
      out.recipe = recDef;

      if (recDef && Array.isArray(recDef.ingredients) && recDef.ingredients.length > 0) {
        var leafAcc = Object.create(null);
        for (var i = 0; recDef.ingredients.length > i; i += 1) {
          var ing = recDef.ingredients[i] || {};
          var ingId = Number(ing.item_id || 0);
          var reqQty = Number(ing.count || 0);
          if (!ingId || 0 >= reqQty) continue;
          var vis = Object.create(null);
          vis[id] = true;
          flattenRecipeLeafIngredients(ingId, reqQty, 0, vis, leafAcc);
        }
        var leafIds = Object.keys(leafAcc);
        for (var li = 0; leafIds.length > li; li += 1) {
          var lid = Number(leafIds[li]);
          var reqInt = Math.ceil(Number(leafAcc[lid].reqQty || 0));
          if (!lid || 0 >= reqInt) continue;
          var owned = countOwnedItemQtyAcrossAccount(lid);
          var effectiveOwned = useOwned ? Math.min(reqInt, owned) : 0;
          var missing = useOwned ? Math.max(0, reqInt - owned) : reqInt;
          var ingMeta = state.itemCatalog[lid] || {};
          var unitCost = getUnitPriceForTodoOrIng(lid, ingMeta.name || "");
          var ownedVal = effectiveOwned * unitCost;
          var needVal = missing * unitCost;
          out.ownedCopper += ownedVal;
          out.neededBuyCopper += needVal;
          out.totalRecipeCopper += (reqInt * unitCost);
          if (unitCost > 0) out.hasData = true;
          out.breakdown.push({
            id: lid,
            name: ingMeta.name || ("Item #" + lid),
            icon: safeIconUrl(ingMeta.icon),
            reqQty: reqInt,
            ownedQty: owned,
            effectiveOwnedQty: effectiveOwned,
            missingQty: missing,
            unitCost: unitCost,
            ownedCopper: ownedVal,
            neededBuyCopper: needVal
          });
        }
        return out;
      }

      if (Array.isArray(todoObj.wikiIngredients) && todoObj.wikiIngredients.length > 0) {
        for (var wi = 0; todoObj.wikiIngredients.length > wi; wi += 1) {
          var wIng = todoObj.wikiIngredients[wi] || {};
          var wReq = Math.max(1, Number(wIng.count || 1));
          var wOwned = wIng.id ? countOwnedItemQtyAcrossAccount(wIng.id) : 0;
          var wEff = useOwned ? Math.min(wReq, wOwned) : 0;
          var wMiss = useOwned ? Math.max(0, wReq - wOwned) : wReq;
          var wUnit = getUnitPriceForTodoOrIng(wIng.id || 0, wIng.name || "");
          var wOwnVal = wEff * wUnit;
          var wNeedVal = wMiss * wUnit;
          out.ownedCopper += wOwnVal;
          out.neededBuyCopper += wNeedVal;
          out.totalRecipeCopper += (wReq * wUnit);
          if (wUnit > 0) out.hasData = true;
          out.breakdown.push({
            id: Number(wIng.id || 0),
            name: wIng.name || "Ingredient",
            icon: safeIconUrl(wIng.id && state.itemCatalog[wIng.id] ? state.itemCatalog[wIng.id].icon : ""),
            reqQty: wReq,
            ownedQty: wOwned,
            effectiveOwnedQty: wEff,
            missingQty: wMiss,
            unitCost: wUnit,
            ownedCopper: wOwnVal,
            neededBuyCopper: wNeedVal
          });
        }
        return out;
      }

      if (id > 0 || todoObj.title) {
        var ownedItem = id > 0 ? countOwnedItemQtyAcrossAccount(id) : 0;
        var effOwnedItem = useOwned ? Math.min(1, ownedItem) : 0;
        var needQtyItem = useOwned ? (ownedItem > 0 ? 0 : 1) : 1;
        var unitBuy = getUnitPriceForTodoOrIng(id, (meta && meta.name) || todoObj.title);
        if (unitBuy > 0) {
          out.hasData = true;
          out.ownedCopper = effOwnedItem * unitBuy;
          out.neededBuyCopper = needQtyItem * unitBuy;
          out.totalRecipeCopper = unitBuy;
          out.breakdown.push({
            id: id,
            name: (meta && meta.name) || todoObj.title,
            icon: safeIconUrl(meta && meta.icon),
            reqQty: 1,
            ownedQty: ownedItem,
            effectiveOwnedQty: effOwnedItem,
            missingQty: needQtyItem,
            unitCost: unitBuy,
            ownedCopper: out.ownedCopper,
            neededBuyCopper: out.neededBuyCopper
          });
        }
      }
      return out;
    }

    function autoSyncTodoWithAccount() {
      var td = state.todo;
      var list = Array.isArray(td.items) ? td.items : [];
      var itemIdsNeed = Object.create(null);
      var recIdsNeed = Object.create(null);
      var outputSearchIds = [];

      var wIngNames = [];
      list.forEach(function (it) {
        if (!it) return;
        if (Array.isArray(it.wikiIngredients)) {
          it.wikiIngredients.forEach(function (wi) { if (wi && wi.name) wIngNames.push(wi.name); });
        }
        var iid = Number(it.itemId || 0);
        if (iid > 0) {
          itemIdsNeed[iid] = true;
          if (outputSearchIds.indexOf(iid) === -1) outputSearchIds.push(iid);
          var m = state.itemCatalog[iid];
          var rid = (m && m.details && Number(m.details.recipe_id || 0)) || 0;
          if (rid > 0) recIdsNeed[rid] = true;
        }
      });

      var pWIngIds = wIngNames.length > 0 ? resolveWikiPageTitlesToGameIds(wIngNames) : Promise.resolve({});
      pWIngIds.then(function (wMap) {
        list.forEach(function (it) {
          if (!it || !Array.isArray(it.wikiIngredients)) return;
          it.wikiIngredients.forEach(function (wi) {
            if (!wi || !wi.name) return;
            var cArr = wMap[normalizeItemLookupKey(wi.name)] || [];
            if (cArr.length > 0) {
              var chosen = pickBestCanonicalItemId(cArr, wi.name);
              if (chosen > 0) { wi.id = chosen; itemIdsNeed[chosen] = true; }
            }
          });
        });
      }).catch(function () {});

      var pEff = fetchWithTimeout(EFF_API, {}, 5500)
        .then(function (r) { return { ok: r.ok, status: r.status }; })
        .catch(function () { return { ok: false, status: 0 }; });

      var pRecSearch = Promise.all(outputSearchIds.map(function (outId) {
        return fetchWithTimeout(API_BASE + "/recipes/search?output=" + Number(outId), {}, 7500)
          .then(function (r) { return r.ok ? r.json() : []; })
          .catch(function () { return []; });
      }));

      return Promise.all([pEff, pRecSearch]).then(function (sr) {
        var effProbe = sr[0];
        td.effStatus = (effProbe && effProbe.ok) ? "LIVE" : "CORS-GATED";
        td.effNote = (effProbe && effProbe.ok)
          ? ("GW2Efficiency API reachable (HTTP " + effProbe.status + ") • Recipes & TP synced")
          : "GW2Efficiency blocks direct cross-origin calls; live GW2 API recipes & TP prices synced directly";
        (sr[1] || []).forEach(function (rArr) {
          if (Array.isArray(rArr)) {
            rArr.forEach(function (rid) { if (Number(rid) > 0) recIdsNeed[Number(rid)] = true; });
          }
        });
        var ridsArr = Object.keys(recIdsNeed).map(Number).filter(function (x) { return x > 0; });
        return ridsArr.length > 0 ? fetchChunked("/recipes", ridsArr, "", 2, 180) : Promise.resolve([]);
      }).then(function (recList) {
        var subSearchIds = [];
        (recList || []).forEach(function (rd) {
          if (rd && rd.id) {
            state.recipesCatalog[rd.id] = rd;
            if (Array.isArray(rd.ingredients)) {
              rd.ingredients.forEach(function (ing) {
                var iidN = Number(ing && ing.item_id || 0);
                if (iidN > 0) {
                  itemIdsNeed[iidN] = true;
                  if (subSearchIds.indexOf(iidN) === -1) subSearchIds.push(iidN);
                }
              });
            }
          }
        });
        return Promise.all(subSearchIds.map(function (sid) {
          return fetchWithTimeout(API_BASE + "/recipes/search?output=" + Number(sid), {}, 7500)
            .then(function (r) { return r.ok ? r.json() : []; })
            .catch(function () { return []; });
        })).then(function (subRes) {
          var subRids = [];
          (subRes || []).forEach(function (arr) {
            if (Array.isArray(arr)) {
              arr.forEach(function (rid) {
                var rn = Number(rid || 0);
                if (rn > 0 && !state.recipesCatalog[rn] && subRids.indexOf(rn) === -1) subRids.push(rn);
              });
            }
          });
          return subRids.length > 0 ? fetchChunked("/recipes", subRids, "", 2, 180) : Promise.resolve([]);
        }).then(function (subDefs) {
          (subDefs || []).forEach(function (srd) {
            if (srd && srd.id) {
              state.recipesCatalog[srd.id] = srd;
              if (Array.isArray(srd.ingredients)) {
                srd.ingredients.forEach(function (ing) {
                  var iidN = Number(ing && ing.item_id || 0);
                  if (iidN > 0) itemIdsNeed[iidN] = true;
                });
              }
            }
          });
          return Promise.resolve();
        });
      }).then(function () {
        var allIds = Object.keys(itemIdsNeed).map(Number).filter(function (x) { return x > 0; });
        var needMeta = allIds.filter(function (x) { return !state.itemCatalog[x]; });
        return Promise.all([
          fetchChunked("/items", needMeta, "lang=en", 3, 180),
          fetchChunked("/commerce/prices", allIds, "", 3, 180)
        ]);
      }).then(function (res) {
        (res[0] || []).forEach(function (m) { if (m && m.id) state.itemCatalog[m.id] = m; });
        (res[1] || []).forEach(function (pr) { if (pr && pr.id) state.tpPrices[pr.id] = pr; });
        list.forEach(function (it) {
          if (it && it.itemId && state.itemCatalog[it.itemId] && !it.icon) {
            it.icon = safeIconUrl(state.itemCatalog[it.itemId].icon);
          }
        });
        td.lastSyncedAt = new Date().toLocaleTimeString();
        if (state.viewMode === "todo-page") renderMainStage();
      }).catch(function () {});
    }

    function getTodoAccountKey() {
      var apiName = (state.account && state.account.name) ? String(state.account.name).trim().toLowerCase() : "";
      if (apiName) return "api:" + apiName;
      return "__guest__";
    }

    function getTodoApiConfirmedCacheKey() {
      var acctId = (state.account && state.account.id) ? String(state.account.id).trim() : "";
      var acctName = (state.account && state.account.name) ? String(state.account.name).trim().toLowerCase() : "";
      if (!acctId && !acctName) return "";
      return "tylex_dep_todo_api_v1_" + (acctId || acctName);
    }

    function saveTodoToApiAccountCache(itemsArr) {
      var td = state.todo;
      var acct = state.account;
      if (!acct || (!acct.id && !acct.name)) {
        td.apiAutoSaveStatus = "LOCAL-ONLY";
        return;
      }
      var cacheKey = getTodoApiConfirmedCacheKey();
      var acctIdStr = acct.id ? String(acct.id) : "";
      var acctNameStr = acct.name ? String(acct.name) : "";
      var record = {
        accountId: acctIdStr,
        accountName: acctNameStr,
        savedAt: new Date().toISOString(),
        items: Array.isArray(itemsArr) ? itemsArr : []
      };
      td.apiConfirmedAccountId = acctIdStr;
      td.apiConfirmedAccountName = acctNameStr;
      td.apiLastConfirmedAt = new Date().toLocaleTimeString();
      td.apiAutoSaveStatus = "API-SAVED";
      SafeStore.set(cacheKey, JSON.stringify(record));
      openDepositoryDb().then(function (db) {
        try {
          if (!db.objectStoreNames.contains("todoStore")) return;
          db.transaction(["todoStore"], "readwrite").objectStore("todoStore").put(record, "todo_api_" + (acctIdStr || acctNameStr.toLowerCase()));
        } catch (e) {}
      }).catch(function () {});
    }

    function loadTodoFromApiAccountCache() {
      var td = state.todo;
      var editSeqAtStart = Number(td.localEditSeq) || 0;
      var acct = state.account;
      if (!acct || (!acct.id && !acct.name)) return Promise.resolve(false);
      var cacheKey = getTodoApiConfirmedCacheKey();
      var acctIdStr = acct.id ? String(acct.id) : "";
      var acctNameStr = acct.name ? String(acct.name) : "";
      var loadedRec = null;
      var raw = SafeStore.get(cacheKey);
      if (raw) {
        try {
          var parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.items)) loadedRec = parsed;
        } catch (e) {}
      }

      return openDepositoryDb().then(function (db) {
        return new Promise(function (resolve) {
          try {
            if (!db.objectStoreNames.contains("todoStore")) { resolve(loadedRec); return; }
            var req = db.transaction(["todoStore"], "readonly").objectStore("todoStore").get("todo_api_" + (acctIdStr || acctNameStr.toLowerCase()));
            req.onsuccess = function () {
              var idbVal = req.result;
              if (idbVal && Array.isArray(idbVal.items)) {
                if (!loadedRec || String(idbVal.savedAt || "") > String(loadedRec.savedAt || "")) {
                  loadedRec = idbVal;
                }
              }
              resolve(loadedRec);
            };
            req.onerror = function () { resolve(loadedRec); };
          } catch (e) { resolve(loadedRec); }
        });
      }).catch(function () { return loadedRec; }).then(function (bestRec) {
        td.apiConfirmedAccountId = acctIdStr;
        td.apiConfirmedAccountName = acctNameStr;
        td.apiLastConfirmedAt = new Date().toLocaleTimeString();
        /* A toggle or edit saved while this read was in flight is newer than the
           snapshot that came back, so keep the local state instead of replacing it. */
        if ((Number(td.localEditSeq) || 0) !== editSeqAtStart) return false;
        if (bestRec && Array.isArray(bestRec.items) && bestRec.items.length > 0) {
          td.items = bestRec.items.slice();
          var acctKey = getTodoAccountKey();
          if (!td.byAccount || typeof td.byAccount !== "object") td.byAccount = Object.create(null);
          td.byAccount[acctKey] = td.items.slice();
          td.boundAccountLower = acctKey;
          SafeStore.set("tylex_dep_todo_v1", JSON.stringify(td.items));
          SafeStore.set("tylex_dep_todo_by_acct_v1", JSON.stringify(td.byAccount));
          saveTodoListDb(td.items);
          td.apiAutoSaveStatus = "API-LOADED";
          return true;
        }
        saveTodoToApiAccountCache(td.items || []);
        return false;
      });
    }

    function persistTodoItems() {
      var td = state.todo;
      /* Bumped on every local change so a cache or cloud read that started earlier
         cannot overwrite it when it lands. */
      td.localEditSeq = (Number(td.localEditSeq) || 0) + 1;
      var arr = Array.isArray(td.items) ? td.items : [];
      var acctKey = getTodoAccountKey();
      if (!td.byAccount || typeof td.byAccount !== "object") td.byAccount = Object.create(null);
      td.byAccount[acctKey] = arr.slice();
      td.boundAccountLower = acctKey;
      SafeStore.set("tylex_dep_todo_v1", JSON.stringify(arr));
      SafeStore.set("tylex_dep_todo_by_acct_v1", JSON.stringify(td.byAccount));
      saveTodoListDb(arr);
      saveTodoToApiAccountCache(arr);
      if (acctKey !== "__guest__" && td.cloudSyncUrl) {
        pushTodoToCloud(false);
      }
    }

    function bindTodoToSyncedAccount() {
      var td = state.todo;
      var acctKey = getTodoAccountKey();
      if (!td.byAccount || typeof td.byAccount !== "object") td.byAccount = Object.create(null);
      if (td.boundAccountLower === acctKey) {
        if (acctKey !== "__guest__" && td.cloudSyncUrl) pullTodoFromCloud(false);
        return;
      }
      if (Array.isArray(td.byAccount[acctKey]) && td.byAccount[acctKey].length > 0) {
        td.items = td.byAccount[acctKey].slice();
      } else if (acctKey !== "__guest__" && Array.isArray(td.byAccount["__guest__"]) && td.byAccount["__guest__"].length > 0 && (!td.items || td.items.length === 0)) {
        td.items = td.byAccount["__guest__"].slice();
        td.byAccount[acctKey] = td.items.slice();
      } else if (!Array.isArray(td.byAccount[acctKey])) {
        td.byAccount[acctKey] = (td.items || []).slice();
      }
      td.boundAccountLower = acctKey;
      SafeStore.set("tylex_dep_todo_v1", JSON.stringify(td.items || []));
      SafeStore.set("tylex_dep_todo_by_acct_v1", JSON.stringify(td.byAccount));
      saveTodoListDb(td.items || []);
      if (acctKey !== "__guest__") {
        loadTodoFromApiAccountCache().then(function (didLoad) {
          if (didLoad && state.viewMode === "todo-page") renderMainStage();
        });
      }
      if (acctKey !== "__guest__" && td.cloudSyncUrl) {
        pullTodoFromCloud(false);
      }
    }

    function isAllowedTodoSyncUrl(u) {
      try {
        var parsed = new URL(String(u || "").trim());
        if (parsed.protocol !== "https:") return false;
        var host = parsed.hostname.toLowerCase();
        return host === "script.google.com" || host === "script.googleusercontent.com";
      } catch (e) { return false; }
    }

    function pushTodoToCloud(manualTrigger) {
      var td = state.todo;
      var acctKey = currentAccountLower();
      var url = (td.cloudSyncUrl || "").trim();
      if (!url || !isAllowedTodoSyncUrl(url)) {
        if (manualTrigger) showToast("Set a valid HTTPS Google Apps Script /exec URL first.");
        return Promise.resolve();
      }
      if (!acctKey) {
        td.cloudSyncStatus = "NO-API-ACCT";
        td.cloudSyncNote = "Sync your GW2 API key first so your To Do list saves under your GW2 account name.";
        if (manualTrigger) showToast(td.cloudSyncNote);
        return Promise.resolve();
      }
      td.cloudBusy = true;
      var payload = { action: "saveTodo", account: acctKey, items: td.items || [], updatedAt: new Date().toISOString() };
      return fetchWithTimeout(url, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      }, 9500).then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json().catch(function () { return { ok: true }; });
      }).then(function () {
        td.cloudBusy = false;
        td.cloudSyncStatus = "SYNCED";
        td.cloudLastSynced = new Date().toLocaleTimeString();
        td.cloudSyncNote = "Saved for " + acctKey + " to cloud sync endpoint";
        if (state.viewMode === "todo-page") renderMainStage();
        if (manualTrigger) showToast("Saved To Do List for " + acctKey + "!");
      }).catch(function (err) {
        td.cloudBusy = false;
        td.cloudSyncStatus = "OFFLINE";
        td.cloudSyncNote = "Cloud save failed (" + String(err && err.message ? err.message : err) + ") — kept safely in local & IDB vault.";
        if (state.viewMode === "todo-page") renderMainStage();
        if (manualTrigger) showToast(td.cloudSyncNote);
      });
    }

    function pullTodoFromCloud(manualTrigger) {
      var td = state.todo;
      var pullEditSeq = Number(td.localEditSeq) || 0;
      var acctKey = currentAccountLower();
      var url = (td.cloudSyncUrl || "").trim();
      if (!url || !isAllowedTodoSyncUrl(url) || !acctKey) return Promise.resolve();
      td.cloudBusy = true;
      var sep = url.indexOf("?") === -1 ? "?" : "&";
      return fetchWithTimeout(url + sep + "account=" + encodeURIComponent(acctKey), {}, 9500)
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (res) {
          td.cloudBusy = false;
          /* Skip the overwrite when a local change was saved during the pull. */
          if (res && Array.isArray(res.items) && (Number(td.localEditSeq) || 0) === pullEditSeq) {
            td.items = res.items;
            td.byAccount[acctKey] = res.items.slice();
            td.boundAccountLower = acctKey;
            SafeStore.set("tylex_dep_todo_v1", JSON.stringify(td.items));
            SafeStore.set("tylex_dep_todo_by_acct_v1", JSON.stringify(td.byAccount));
            saveTodoListDb(td.items);
          }
          td.cloudSyncStatus = "SYNCED";
          td.cloudLastSynced = new Date().toLocaleTimeString();
          td.cloudSyncNote = "Synced with cloud endpoint for " + acctKey;
          if (state.viewMode === "todo-page") renderMainStage();
          if (manualTrigger) showToast("Synced To Do List for " + acctKey + "!");
        })
        .catch(function () {
          td.cloudBusy = false;
          if (state.viewMode === "todo-page") renderMainStage();
        });
    }

    function openTodoSyncModal() {
      var curUrl = state.todo.cloudSyncUrl || "";
      var gasCode = [
        "function doGet(e) {",
        "  var acct = String((e && e.parameter && e.parameter.account) || '').trim().toLowerCase();",
        "  var props = PropertiesService.getUserProperties();",
        "  var raw = acct ? props.getProperty('todo_' + acct) : null;",
        "  return ContentService.createTextOutput(JSON.stringify({ ok: true, items: raw ? JSON.parse(raw) : null }))",
        "    .setMimeType(ContentService.MimeType.JSON);",
        "}",
        "function doPost(e) {",
        "  var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');",
        "  var acct = String(body.account || '').trim().toLowerCase();",
        "  if (acct && Array.isArray(body.items)) {",
        "    PropertiesService.getUserProperties().setProperty('todo_' + acct, JSON.stringify(body.items.slice(0, 200)));",
        "  }",
        "  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);",
        "}"
      ].join("\n");
      openModal("Per-Account To Do Sync (Browser Vault + Optional Cloud Endpoint)",
        "\x3cdiv style='display:flex;flex-direction:column;gap:10px'>" +
        "\x3cdiv class='sub'>ArenaNet's official GW2 API is read-only for account items/achievements and has no custom To Do endpoint. Each visitor's list is automatically isolated per synced GW2 account name in their browser/IndexedDB, and you can optionally connect a Google Apps Script Web App below so each GW2 account's list persists across devices &amp; sessions.\x3c/div>" +
        "\x3cdiv>\x3clabel class='sub' style='display:block;margin-bottom:4px'>Optional Google Apps Script /exec Sync URL:\x3c/label>" +
        "\x3cinput type='url' class='input' id='todoSyncUrlInput' value='" + escapeHtml(curUrl) + "' placeholder='https://script.google.com/macros/s/.../exec' style='width:100%'/>\x3c/div>" +
        "\x3cdiv>\x3cdiv style='display:flex;justify-content:space-between;align-items:center;margin-bottom:4px'>\x3cstrong style='color:var(--gold-bright);font-size:0.82rem'>Google Apps Script Per-Account Store (Deploy &rarr; Web App &rarr; Anyone):\x3c/strong>" +
        "\x3cbutton type='button' class='btn' style='min-height:26px;padding:2px 8px;font-size:0.72rem' data-action='todo-copy-gas'>Copy Script\x3c/button>\x3c/div>" +
        "\x3ctextarea id='todoGasArea' rows='10' readonly style='width:100%;background:var(--bg-obsidian);border:1px solid var(--border-subtle);border-radius:8px;padding:8px;font-family:monospace;font-size:0.74rem'>" + escapeHtml(gasCode) + "\x3c/textarea>\x3c/div>" +
        "\x3cdiv style='display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap'>" +
        "\x3cbutton type='button' class='btn btn-crimson' data-action='todo-clear-sync-url'>Clear Sync URL\x3c/button>" +
        "\x3cdiv style='display:flex;gap:8px'>\x3cbutton type='button' class='btn' data-action='close-modal'>Cancel\x3c/button>" +
        "\x3cbutton type='button' class='btn btn-gold' data-action='todo-save-sync-url'>Save &amp; Sync Account\x3c/button>\x3c/div>" +
        "\x3c/div>\x3c/div>");
    }

