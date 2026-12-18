/* ============================================================================
   Tylex' GW2 App Depository - shell part 35 of 44: account-sync
   Live GW2 account sync (syncDeepAccountData, syncBuildAndAccount).
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 16050-16537.
   ============================================================================ */
    /* Live GW2 Account & Deep Inventory Sync (Staggered: 30s Lightweight / 5m Deep) */
    function syncDeepAccountData() {
      var key = (state.apiKey || "").trim();
      var accountRevision = shellAccountRevision;
      if (!TOKEN_RE.test(key) || state.apiSyncing) return;
      state.apiSyncing = true;
      state.lastDeepSyncAt = Date.now();
      renderChrome();
      bindTodoToSyncedAccount();
      if (state.viewMode === "api-page" || state.viewMode === "home") renderMainStage();
      var tokParam = "access_token=" + encodeURIComponent(key);
      var pUnlocksHydrate = (function () {
        function sArr(ep) {
          function attemptFetch(tryNum) {
            return fetchWithTimeout(API_BASE + ep + "?" + tokParam, {}, 9500)
              .then(function (r) {
                if (r.status === 429) triggerRateBackoff();
                if ((r.status === 429 || r.status >= 500) && 2 > tryNum) {
                  return delayMs(650 * (tryNum + 1)).then(function () { return attemptFetch(tryNum + 1); });
                }
                return r.ok ? r.json() : [];
              })
              .catch(function () {
                if (2 > tryNum) {
                  return delayMs(650 * (tryNum + 1)).then(function () { return attemptFetch(tryNum + 1); });
                }
                return [];
              });
          }
          return attemptFetch(0);
        }
        function sObj(ep) {
          return fetchWithTimeout(API_BASE + ep + "?" + tokParam, {}, 9000)
            .then(function (r) { return r.ok ? r.json() : null; })
            .catch(function () { return null; });
        }
        return Promise.all([
          sObj("/pvp/stats"), sArr("/account/minis"), sArr("/account/mounts"), sArr("/account/dyes"),
          sArr("/account/mailcarriers"), sArr("/account/outfits"), sArr("/account/finishers"), sArr("/account/gliders"),
          sArr("/account/novelties"), sArr("/account/skiffs"), sArr("/account/emotes"), sArr("/account/jadebots"), sArr("/account/home/nodes"),
          sArr("/account/mounts/skins"), sArr("/account/skins"),
          sArr("/account/homestead/decorations"), sArr("/account/homestead/glyphs"),
          ensureWikiGemStorePrices()
        ]).then(function (ur) {
          if (accountRevision !== shellAccountRevision || key !== (state.apiKey || "").trim()) return;
          state.homesteadDecorations = Array.isArray(ur[15]) ? ur[15] : [];
          state.homesteadGlyphs = Array.isArray(ur[16]) ? ur[16] : [];
          state.pvpStats = ur[0] || null;
          state.accountUnlocks.minis = Array.isArray(ur[1]) ? ur[1] : [];
          var mountTypesArr = Array.isArray(ur[2]) ? ur[2] : [];
          var mountSkinsArr = Array.isArray(ur[13]) ? ur[13] : [];
          state.accountUnlocks.mounts = mountTypesArr.length > 0 ? mountTypesArr : mountSkinsArr;
          state.accountUnlocks.dyes = Array.isArray(ur[3]) ? ur[3] : [];
          state.accountUnlocks.mailcarriers = Array.isArray(ur[4]) ? ur[4] : [];
          state.accountUnlocks.outfits = Array.isArray(ur[5]) ? ur[5] : [];
          state.accountUnlocks.finishers = Array.isArray(ur[6]) ? ur[6] : [];
          state.accountUnlocks.gliders = Array.isArray(ur[7]) ? ur[7] : [];
          state.accountUnlocks.novelties = Array.isArray(ur[8]) ? ur[8] : [];
          state.accountUnlocks.skiffs = Array.isArray(ur[9]) ? ur[9] : [];
          state.accountUnlocks.emotes = Array.isArray(ur[10]) ? ur[10] : [];
          state.accountUnlocks.jadebots = Array.isArray(ur[11]) ? ur[11] : [];
          state.accountUnlocks.homeNodes = Array.isArray(ur[12]) ? ur[12] : [];
          var accSkinsDirect = Array.isArray(ur[14]) ? ur[14] : [];
          if (accSkinsDirect.length > 0) {
            if (!state.account || typeof state.account !== "object") state.account = {};
            state.account.skins = accSkinsDirect;
          }

          var gIds = (state.account && Array.isArray(state.account.guilds)) ? state.account.guilds.slice(0, 10) : [];
          if (gIds.length > 0) {
            Promise.all(gIds.map(function (gid) {
              return fetchWithTimeout(API_BASE + "/guild/" + encodeURIComponent(gid) + "?" + tokParam, {}, 8000)
                .then(function (gr) { return gr.ok ? gr.json() : { id: gid, name: "Guild (" + gid + ")" }; })
                .catch(function () { return { id: gid, name: "Guild (" + gid + ")" }; });
            })).then(function (gList) {
              if (accountRevision !== shellAccountRevision || key !== (state.apiKey || "").trim()) return;
              state.guildDetailsList = gList || [];
              if (state.viewMode === "api-page") renderMainStage();
            }).catch(function () {});
          }

          function hCat(ep, idsList, bucketKey) {
            var rawArr = Array.isArray(idsList) ? idsList : [];
            var numIds = [], strIds = [];
            rawArr.forEach(function (raw) {
              if (raw === null || raw === undefined) return;
              if (typeof raw === "string" && !/^\d+$/.test(raw.trim())) {
                var sk = raw.trim();
                if (sk && !state.unlockCatalog[bucketKey][sk] && strIds.indexOf(sk) === -1) strIds.push(sk);
              } else {
                var n = Number(raw);
                if (Number.isFinite(n) && n > 0 && !state.unlockCatalog[bucketKey][n] && numIds.indexOf(n) === -1) numIds.push(n);
              }
            });
            var pN = numIds.length > 0
              ? fetchChunked(ep, numIds, "lang=en", 2, 180).then(function (arr) {
                  (arr || []).forEach(function (obj) { if (obj && obj.id !== undefined) state.unlockCatalog[bucketKey][obj.id] = obj; });
                })
              : Promise.resolve();
            var pS = strIds.length > 0
              ? fetchWithTimeout(API_BASE + ep + "?ids=all&lang=en", {}, 10000)
                  .then(function (r) { return r.ok ? r.json() : []; })
                  .then(function (arr) {
                    (Array.isArray(arr) ? arr : []).forEach(function (obj) {
                      if (!obj || obj.id === undefined) return;
                      var oid = String(obj.id).trim();
                      var oidClean = oid.replace(/^\[&|\]$/g, "");
                      for (var si = 0; strIds.length > si; si += 1) {
                        var reqS = strIds[si];
                        if (oid === reqS || oidClean === reqS.replace(/^\[&|\]$/g, "") || oid.toLowerCase() === reqS.toLowerCase()) {
                          state.unlockCatalog[bucketKey][reqS] = obj;
                        }
                      }
                      state.unlockCatalog[bucketKey][oid] = obj;
                    });
                  })
                  .catch(function () {})
              : Promise.resolve();
            return Promise.all([pN, pS]);
          }

          state.accountUnlocks.mountSkins = mountSkinsArr;
          var mountEp = mountTypesArr.length > 0 ? "/mounts/types" : "/mounts/skins";
          var missingAccRecIds = Object.keys(state.accountRecipesMap || {}).map(Number).filter(function (rid) {
            return rid > 0 && !state.recipesCatalog[rid];
          });
          var pAccRecHydrate = missingAccRecIds.length > 0
            ? fetchChunked("/recipes", missingAccRecIds, "", 3, 180).then(function (recDefs) {
                (recDefs || []).forEach(function (rd) { if (rd && rd.id) state.recipesCatalog[rd.id] = rd; });
              }).catch(function () {})
            : Promise.resolve();
          return Promise.all([
            hCat("/minis", state.accountUnlocks.minis, "minis"),
            hCat(mountEp, state.accountUnlocks.mounts, "mounts"),
            hCat("/mounts/skins", mountSkinsArr, "mountSkins"),
            hCat("/colors", state.accountUnlocks.dyes, "dyes"),
            hCat("/mailcarriers", state.accountUnlocks.mailcarriers, "mailcarriers"),
            hCat("/outfits", state.accountUnlocks.outfits, "outfits"),
            hCat("/finishers", state.accountUnlocks.finishers, "finishers"),
            hCat("/gliders", state.accountUnlocks.gliders, "gliders"),
            hCat("/novelties", state.accountUnlocks.novelties, "novelties"),
            hCat("/skiffs", state.accountUnlocks.skiffs, "skiffs"),
            hCat("/emotes", state.accountUnlocks.emotes, "emotes"),
            hCat("/jadebots", state.accountUnlocks.jadebots, "jadebots"),
            hCat("/home/nodes", state.accountUnlocks.homeNodes, "homeNodes"),
            hCat("/skins", (state.account && Array.isArray(state.account.skins)) ? state.account.skins : [], "skins"),
            pAccRecHydrate
          ]).then(function () {
            var linked = Object.create(null);
            Object.keys(state.unlockCatalog || {}).forEach(function (bk) {
              var bMap = state.unlockCatalog[bk] || {};
              Object.keys(bMap).forEach(function (kId) {
                var obj = bMap[kId];
                if (!obj) return;
                var lid = Number(obj.unlock_item || obj.item_id || 0);
                if (lid > 0) linked[lid] = true;
                if (Array.isArray(obj.items)) {
                  obj.items.forEach(function (subIt) {
                    var sId = Number((subIt && typeof subIt === "object") ? (subIt.id || subIt.item_id || 0) : (subIt || 0));
                    if (sId > 0) linked[sId] = true;
                  });
                }
              });
            });
            Object.keys(state.accountRecipesMap || {}).forEach(function (rIdStr) {
              var rd = state.recipesCatalog[rIdStr];
              var outId = (rd && Number(rd.output_item_id || 0)) || 0;
              if (outId > 0) linked[outId] = true;
            });
            var catNames = [];
            Object.keys(state.unlockCatalog || {}).forEach(function (bk) {
              var bMap = state.unlockCatalog[bk] || {};
              Object.keys(bMap).forEach(function (kId) {
                var obj = bMap[kId];
                if (obj && obj.name && catNames.indexOf(String(obj.name).trim()) === -1) {
                  catNames.push(String(obj.name).trim());
                }
              });
            });
            var pDwMatch = catNames.length > 0
              ? ensureDataWars2ItemIndex().then(function (dwMap) {
                  if (!dwMap) return;
                  catNames.forEach(function (nm) {
                    var k = normalizeItemLookupKey(nm);
                    var cands = [].concat(
                      Array.isArray(dwMap[k]) ? dwMap[k] : [],
                      Array.isArray(dwMap["mini " + k]) ? dwMap["mini " + k] : [],
                      Array.isArray(dwMap["recipe: " + k]) ? dwMap["recipe: " + k] : []
                    );
                    cands.slice(0, 4).forEach(function (hid) {
                      if (Number(hid) > 0) linked[Number(hid)] = true;
                    });
                  });
                }).catch(function () {})
              : Promise.resolve();
            return pDwMatch.then(function () {
              var lIds = Object.keys(linked).map(Number).filter(function (x) { return x > 0; });
              var nMeta = lIds.filter(function (x) { return !state.itemCatalog[x]; });
              return Promise.all([
                nMeta.length > 0 ? fetchChunked("/items", nMeta, "lang=en", 3, 180) : Promise.resolve([]),
                lIds.length > 0 ? fetchChunked("/commerce/prices", lIds, "", 3, 180) : Promise.resolve([])
              ]);
            }).then(function (pr) {
              (pr[0] || []).forEach(function (m) { if (m && m.id) state.itemCatalog[m.id] = m; });
              (pr[1] || []).forEach(function (p) { if (p && p.id) { state.tpPrices[p.id] = p; state.unlockItemPrices[p.id] = p; } });
            });
          });
        }).catch(function () {});
      })();
      var pMatCats = Object.keys(state.materialCategories).length > 0
        ? Promise.resolve(null)
        : fetchWithTimeout(API_BASE + "/materials?ids=all&lang=en", {}, 9000).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; });

      Promise.all([
        pUnlocksHydrate,
        fetchWithTimeout(API_BASE + "/characters?" + tokParam + "&ids=all", {}, 9500).then(function (r) { if (r.status === 429) triggerRateBackoff(); return r.ok ? r.json() : []; }).catch(function () { return []; }),
        fetchWithTimeout(API_BASE + "/account/bank?" + tokParam, {}, 9000).then(function (r) { if (r.status === 429) triggerRateBackoff(); return r.ok ? r.json() : []; }).catch(function () { return []; }),
        fetchWithTimeout(API_BASE + "/account/materials?" + tokParam, {}, 9000).then(function (r) { if (r.status === 429) triggerRateBackoff(); return r.ok ? r.json() : []; }).catch(function () { return []; }),
        fetchWithTimeout(API_BASE + "/account/achievements?" + tokParam, {}, 9000).then(function (r) { if (r.status === 429) triggerRateBackoff(); return r.ok ? r.json() : []; }).catch(function () { return []; }),
        fetchWithTimeout(API_BASE + "/currencies?ids=all&lang=en", {}, 9000).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }),
        fetchWithTimeout(API_BASE + "/account/recipes?" + tokParam, {}, 9000).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
        fetchWithTimeout(API_BASE + "/account/inventory?" + tokParam, {}, 9000).then(function (r) { if (r.status === 429) triggerRateBackoff(); return r.ok ? r.json() : []; }).catch(function () { return []; }),
        fetchWithTimeout(API_BASE + "/commerce/delivery?" + tokParam, {}, 9000).then(function (r) {
          if (r.status === 403) return { __forbidden: true };
          if (r.status === 429) { triggerRateBackoff(); return { __error: "HTTP 429" }; }
          if (!r.ok) return { __error: "HTTP " + r.status };
          return r.json();
        }).catch(function () { return { __error: "Network error" }; }),
        fetchWithTimeout(API_BASE + "/account/legendaryarmory?" + tokParam, {}, 9000).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }),
        pMatCats,
        (function () {
          function fetchSellPage(pg, acc) {
            return fetchWithTimeout(API_BASE + "/commerce/transactions/current/sells?" + tokParam + "&page=" + pg + "&page_size=200", {}, 9500).then(function (r) {
              if (r.status === 403) return { __forbidden: true };
              if (r.status === 429) { triggerRateBackoff(); return { __error: "HTTP 429", items: acc }; }
              if (!r.ok) return { __error: "HTTP " + r.status, items: acc };
              var totalPages = Math.min(5, Math.max(1, Number(r.headers.get("X-Page-Total") || 1)));
              return r.json().then(function (arr) {
                var merged = acc.concat(Array.isArray(arr) ? arr : []);
                if (totalPages > pg + 1) return fetchSellPage(pg + 1, merged);
                return { items: merged };
              });
            }).catch(function () { return { __error: "Network error", items: acc }; });
          }
          return fetchSellPage(0, []);
        })()
      ]).then(function (res) {
        if (accountRevision !== shellAccountRevision || key !== (state.apiKey || "").trim()) return;
        state.characterInventories = Array.isArray(res[1]) ? res[1] : [];
        if (state.characterInventories.length > 0) state.characters = state.characterInventories.map(function (c) { return c.name || ""; }).filter(Boolean);
        state.bankItems = Array.isArray(res[2]) ? res[2] : [];
        state.materialItems = Array.isArray(res[3]) ? res[3] : [];
        (function hydrateInvIdsAndPrices() {
          var idSet = Object.create(null);
          (state.sharedInventory || []).forEach(function (s) { if (s && s.id) idSet[Number(s.id)] = true; });
          (state.bankItems || []).forEach(function (s) { if (s && s.id) idSet[Number(s.id)] = true; });
          (state.materialItems || []).forEach(function (m) { if (m && m.id) idSet[Number(m.id)] = true; });
          (state.deliveryItems || []).forEach(function (d) { if (d && d.id) idSet[Number(d.id)] = true; });
          (state.characterInventories || []).forEach(function (ch) {
            (ch && ch.bags ? ch.bags : []).forEach(function (bg) {
              if (!bg) return;
              if (bg.id) idSet[Number(bg.id)] = true;
              (bg.inventory || []).forEach(function (it) { if (it && it.id) idSet[Number(it.id)] = true; });
            });
            (ch && ch.equipment ? ch.equipment : []).forEach(function (eq) { if (eq && eq.id) idSet[Number(eq.id)] = true; });
          });
          var allIds = Object.keys(idSet).map(Number).filter(function (x) { return x > 0; });
          var missingMeta = allIds.filter(function (x) { return !state.itemCatalog[x]; });
          if (missingMeta.length > 0 || allIds.length > 0) {
            Promise.all([
              missingMeta.length > 0 ? fetchChunked("/items", missingMeta, "lang=en", 3, 180) : Promise.resolve([]),
              allIds.length > 0 ? fetchChunked("/commerce/prices", allIds, "", 3, 180) : Promise.resolve([])
            ]).then(function (hp) {
              if ((hp[0].failedChunks || hp[1].failedChunks) && !hp[0].length && !hp[1].length) return;
              (hp[0] || []).forEach(function (it) { if (it && it.id) state.itemCatalog[it.id] = it; });
              (hp[1] || []).forEach(function (pr) { if (pr && pr.id) state.tpPrices[pr.id] = pr; });
              invalidateAccountInventoryCache();
              __effModelCacheKey = "";
              if (state.viewMode === "home" || state.viewMode === "api-page") renderMainStage();
            }).catch(function () {});
          }
          hydrateAllReferencedItemMetadata(true);
        })();
        state.accountAchievements = Array.isArray(res[4]) ? res[4] : [];
        (Array.isArray(res[5]) ? res[5] : []).forEach(function (c) { if (c && c.id) state.currenciesCatalog[c.id] = c; });
        if (Array.isArray(res[6])) {
          var recMap = Object.create(null);
          var newRecIds = [];
          for (var rci = 0; res[6].length > rci; rci += 1) {
            var rIdN = Number(res[6][rci]);
            recMap[rIdN] = true;
            if (rIdN > 0 && !state.recipesCatalog[rIdN]) newRecIds.push(rIdN);
          }
          state.accountRecipesMap = recMap;
          state.accountRecipesLoaded = true;
          if (newRecIds.length > 0) {
            fetchChunked("/recipes", newRecIds, "", 3, 180).then(function (rDefs) {
              var outIds = [];
              (rDefs || []).forEach(function (rd) {
                if (rd && rd.id) {
                  state.recipesCatalog[rd.id] = rd;
                  var oid = Number(rd.output_item_id || 0);
                  if (oid > 0 && !state.tpPrices[oid] && outIds.indexOf(oid) === -1) outIds.push(oid);
                }
              });
              if (outIds.length > 0) {
                var needOutMeta = outIds.filter(function (x) { return !state.itemCatalog[x]; });
                Promise.all([
                  needOutMeta.length > 0 ? fetchChunked("/items", needOutMeta, "lang=en", 3, 180) : Promise.resolve([]),
                  fetchChunked("/commerce/prices", outIds, "", 3, 180)
                ]).then(function (oRes) {
                  if ((oRes[0].failedChunks || oRes[1].failedChunks) && !oRes[0].length && !oRes[1].length) return;
                  (oRes[0] || []).forEach(function (m) { if (m && m.id) state.itemCatalog[m.id] = m; });
                  (oRes[1] || []).forEach(function (p) { if (p && p.id) { state.tpPrices[p.id] = p; state.unlockItemPrices[p.id] = p; } });
                  if (state.viewMode === "home" || state.viewMode === "api-page") renderMainStage();
                }).catch(function () {});
              }
            }).catch(function () {});
          }
        }
        state.sharedInventory = Array.isArray(res[7]) ? res[7] : [];
        var delivRes = res[8];
        var sellsRes = res[11];
        var scopeMissing = Boolean((delivRes && delivRes.__forbidden) || (sellsRes && sellsRes.__forbidden));
        state.bltcScopeMissing = scopeMissing;
        state.bltcSyncError = (!scopeMissing && ((delivRes && delivRes.__error) || (sellsRes && sellsRes.__error)))
          ? String((delivRes && delivRes.__error) || (sellsRes && sellsRes.__error))
          : "";
        if (delivRes && typeof delivRes === "object" && !delivRes.__forbidden && !delivRes.__error) {
          state.deliveryCoins = Number(delivRes.coins || 0);
          state.deliveryItems = Array.isArray(delivRes.items) ? delivRes.items : [];
        } else {
          state.deliveryCoins = 0;
          state.deliveryItems = [];
        }
        state.bltcCurrentSells = (sellsRes && Array.isArray(sellsRes.items)) ? sellsRes.items : [];
        state.bltcLoaded = true;
        (function () {
          function fetchBuyPage(pg, acc) {
            return fetchWithTimeout(API_BASE + "/commerce/transactions/current/buys?" + tokParam + "&page=" + pg + "&page_size=200", {}, 9000).then(function (r) {
              if (!r.ok) return { items: acc };
              var tPages = Math.min(5, Math.max(1, Number(r.headers.get("X-Page-Total") || 1)));
              return r.json().then(function (arr) {
                var merged = acc.concat(Array.isArray(arr) ? arr : []);
                if (tPages > pg + 1) return fetchBuyPage(pg + 1, merged);
                return { items: merged };
              });
            }).catch(function () { return { items: acc }; });
          }
          fetchBuyPage(0, []).then(function (bRes) {
            if (accountRevision !== shellAccountRevision || key !== (state.apiKey || "").trim()) return;
            state.bltcCurrentBuys = (bRes && Array.isArray(bRes.items)) ? bRes.items : [];
            var bIds = [];
            state.bltcCurrentBuys.forEach(function (bx) {
              var iid = Number(bx && bx.item_id || 0);
              if (iid > 0 && !state.tpPrices[iid] && bIds.indexOf(iid) === -1) bIds.push(iid);
            });
            var needBmeta = bIds.filter(function (x) { return !state.itemCatalog[x]; });
            if (bIds.length > 0) {
              Promise.all([
                needBmeta.length > 0 ? fetchChunked("/items", needBmeta, "lang=en", 2, 180) : Promise.resolve([]),
                fetchChunked("/commerce/prices", bIds, "", 2, 180)
              ]).then(function (ir) {
                if ((ir[0].failedChunks || ir[1].failedChunks) && !ir[0].length && !ir[1].length) return;
                (ir[0] || []).forEach(function (m) { if (m && m.id) state.itemCatalog[m.id] = m; });
                (ir[1] || []).forEach(function (p) { if (p && p.id) state.tpPrices[p.id] = p; });
                if (state.viewMode === "home" || state.viewMode === "item-search-page") renderMainStage();
              }).catch(function () {});
            } else if (state.viewMode === "home") {
              renderMainStage();
            }
          });
        })();

        state.legendaryArmory = Array.isArray(res[9]) ? res[9] : [];
        if (Array.isArray(res[10])) {
          res[10].forEach(function (mc) {
            if (mc && mc.id) state.materialCategories[mc.id] = { id: mc.id, name: mc.name || "", order: Number(mc.order || 500) };
          });
        }

        var itemIdsSet = Object.create(null);
        state.sharedInventory.forEach(function (s) { if (s && s.id) itemIdsSet[s.id] = true; });
        state.bankItems.forEach(function (s) { if (s && s.id) itemIdsSet[s.id] = true; });
        state.materialItems.forEach(function (m) { if (m && m.id && m.count) itemIdsSet[m.id] = true; });
        state.deliveryItems.forEach(function (d) { if (d && d.id) itemIdsSet[d.id] = true; });
        state.bltcCurrentSells.forEach(function (tx) { if (tx && tx.item_id) itemIdsSet[tx.item_id] = true; });
        state.legendaryArmory.forEach(function (la) { if (la && la.id) itemIdsSet[la.id] = true; });
        (state.homesteadDecorations || []).forEach(function (hd) { var id = Number((hd && typeof hd === "object") ? hd.id : hd); if (id > 0) itemIdsSet[id] = true; });
        (state.homesteadGlyphs || []).forEach(function (hg) { var id = Number((hg && typeof hg === "object") ? hg.id : hg); if (id > 0) itemIdsSet[id] = true; });
        state.characterInventories.forEach(function (ch) {
          (ch.bags || []).forEach(function (bg) {
            if (bg && bg.id) itemIdsSet[bg.id] = true;
            (bg && bg.inventory ? bg.inventory : []).forEach(function (it) { if (it && it.id) itemIdsSet[it.id] = true; });
          });
          (ch.equipment || []).forEach(function (eq) { if (eq && eq.id) itemIdsSet[eq.id] = true; });
        });
        var allItemIds = Object.keys(itemIdsSet).map(Number);
        var missingItemIds = allItemIds.filter(function (id) { return !state.itemCatalog[id]; });
        var missingAchIds = state.accountAchievements
          .map(function (a) { return Number(a && a.id); })
          .filter(function (id) { return Number.isFinite(id) && id > 0 && !state.achievementsCatalog[id]; });
        state.achFailedChunks = 0;
        return Promise.all([
          fetchChunked("/items", missingItemIds, "lang=en", 3, 180),
          fetchChunked("/commerce/prices", allItemIds, "", 3, 180)
        ]).then(function (itemRes) {
          (itemRes[0] || []).forEach(function (it) { if (it && it.id) state.itemCatalog[it.id] = it; });
          (itemRes[1] || []).forEach(function (pr) { if (pr && pr.id) state.tpPrices[pr.id] = pr; });
          return fetchChunked("/achievements", missingAchIds, "lang=en", 2, 200, function () {
            state.achFailedChunks += 1;
          });
        }).then(function (achList) {
          if (accountRevision !== shellAccountRevision || key !== (state.apiKey || "").trim()) return;
          var addedNewAch = false;
          (achList || []).forEach(function (ac) {
            if (ac && ac.id) {
              state.achievementsCatalog[ac.id] = {
                id: ac.id,
                name: ac.name || "",
                flags: Array.isArray(ac.flags) ? ac.flags : [],
                tiers: Array.isArray(ac.tiers) ? ac.tiers : [],
                point_cap: ac.point_cap
              };
              addedNewAch = true;
            }
          });
          if (addedNewAch) saveAchCatalogIndexedDb(state.achievementsCatalog);
          state.apiSyncing = false; state.lastSync = new Date().toLocaleTimeString();
        recordAccountValuationSnapshot();
        syncWizardsVaultAndDailyCrafting();
        autoSyncTodoWithAccount();
          renderAll(); injectApiKeyIntoActiveIframe();
        });
      }).catch(function () { state.apiSyncing = false; renderAll(); });
    }

    function syncBuildAndAccount(forceDeep) {
      var accountRevision = shellAccountRevision;
      var buildBadge = document.getElementById("buildBadge");
      if (buildBadge) buildBadge.classList.toggle("hidden", !(isOwner() && state.adminMode));
      fetchWithTimeout(API_BASE + "/build", {}, 7500)
        .then(function (r) { if (r.status === 429) triggerRateBackoff(); return r.ok ? r.json() : null; })
        .then(function (b) {
          if (b && b.id) {
            var newId = String(b.id);
            if (state.prevBuildId && state.prevBuildId !== newId) state.patchDriftDetected = true;
            state.buildId = newId;
            SafeStore.set("tylex_gw2_build_id", newId);
            if (buildBadge) {
              buildBadge.textContent = "Build: " + newId + (state.patchDriftDetected ? " (NEW)" : "");
              buildBadge.className = state.patchDriftDetected ? "badge badge-pin" : "badge badge-ok";
            }
          }
        }).catch(function () {});

      var key = (state.apiKey || "").trim();
      if (!TOKEN_RE.test(key)) {
        state.account = null; state.tokenInfo = null; state.wallet = []; state.characters = [];
        state.characterInventories = []; state.sharedInventory = []; state.bankItems = []; state.materialItems = []; state.deliveryItems = []; state.deliveryCoins = 0; state.legendaryArmory = []; state.accountAchievements = []; state.accountRecipesMap = Object.create(null); state.accountRecipesLoaded = false; state.accountRecipesScopeMissing = false;
        state.adminMode = false; renderAll(); return;
      }
      var qTok = "?access_token=" + encodeURIComponent(key);
      Promise.all([
        fetchWithTimeout(API_BASE + "/account" + qTok, {}, 8500).then(function (r) { if (r.status === 429) triggerRateBackoff(); return r.ok ? r.json() : null; }).catch(function () { return null; }),
        fetchWithTimeout(API_BASE + "/tokeninfo" + qTok, {}, 8500).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
        fetchWithTimeout(API_BASE + "/account/wallet" + qTok, {}, 8500).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }),
        fetchWithTimeout(API_BASE + "/characters" + qTok, {}, 8500).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }),
        fetchWithTimeout(API_BASE + "/commerce/exchange/gems?quantity=100", {}, 7500).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
      ]).then(function (res) {
        if (accountRevision !== shellAccountRevision || key !== (state.apiKey || "").trim()) return;
        if (res[4]) {
          var rawCpg = Number(res[4].coins_per_gem || 0);
          var rawQty = Number(res[4].quantity || 0);
          var cpg100 = rawCpg > 0 ? Math.round(rawCpg * 100) : (rawQty > 0 ? Math.round((10000 / rawQty) * 100) : 0);
          if (cpg100 > 0) state.resourceAudit.gw2Api.gemToGold100 = cpg100;
        }
        var prevAcct = currentAccountLower();
        state.account = res[0]; state.tokenInfo = res[1];
        state.wallet = Array.isArray(res[2]) ? res[2] : [];
        state.characters = Array.isArray(res[3]) ? res[3] : [];
        if (!isOwner()) state.adminMode = false;
        state.lastSync = new Date().toLocaleTimeString();
        var nextAcct = currentAccountLower();
        if (state.account && state.account.name && TOKEN_RE.test(key)) {
          upsertSavedAccountProfile(state.account.name, key);
        }
        if (nextAcct && nextAcct !== prevAcct) {
          state.pinErrorMsg = "";
          var autoPinCount = state.apps.filter(function (a) { return isAppPinUnlockedForAccount(a, nextAcct); }).length;
          if (autoPinCount > 0) showToast("Auto-unlocked " + autoPinCount + " Guild PIN module(s) saved for " + state.account.name + ".");
        }
        renderAll();
        injectApiKeyIntoActiveIframe();
        var deepDue = forceDeep || state.lastDeepSyncAt === 0 || (Date.now() - state.lastDeepSyncAt) >= DEEP_SYNC_INTERVAL_MS;
        if (state.account && deepDue && !state.apiSyncing) syncDeepAccountData();
      });
    }

