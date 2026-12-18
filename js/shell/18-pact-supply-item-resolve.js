/* ============================================================================
   Tylex' GW2 App Depository - shell part 18 of 44: pact-supply-item-resolve
   Item name to ID lookup (DataWars2, wiki), recipes and Trading Post listing helpers.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 8277-8878.
   ============================================================================ */
    /* Tier 1 Live Item Name -> GW2 IDs Index via DataWars2 (1 fast JSON call, cached for session) */
    function normalizeItemLookupKey(nameStr) {
      return String(nameStr || "")
        .toLowerCase()
        .replace(/['’]/g, "'")
        .replace(/\s+/g, " ")
        .trim();
    }

    function ensureDataWars2ItemIndex() {
      if (state.dwIndexLoaded) return Promise.resolve(state.dwNameToIds);
      if (state.dwIndexPromise) return state.dwIndexPromise;
      state.dwIndexPromise = fetchWithTimeout(DATAWARS2_ITEMS_URL, {}, 14000)
        .then(function (r) {
          if (!r.ok) throw new Error("DataWars2 HTTP " + r.status);
          return r.json();
        })
        .then(function (arr) {
          if (!Array.isArray(arr) || arr.length === 0) throw new Error("DataWars2 empty response");
          var map = Object.create(null);
          for (var i = 0; arr.length > i; i += 1) {
            var it = arr[i];
            if (!it || !it.id || !it.name) continue;
            var idNum = Number(it.id);
            if (!Number.isFinite(idNum) || 0 >= idNum) continue;
            var k = normalizeItemLookupKey(it.name);
            if (!k) continue;
            if (!map[k]) map[k] = [];
            if (map[k].indexOf(idNum) === -1) map[k].push(idNum);
          }
          state.dwNameToIds = map;
          state.dwIndexLoaded = true;
          state.dwIndexPromise = null;
          return map;
        })
        .catch(function () {
          state.dwIndexPromise = null;
          return state.dwNameToIds;
        });
      return state.dwIndexPromise;
    }

    /* Tier 2 & 3 Fallback: GW2 Wiki SMW [[Has canonical name::...]] (handles colons like "Recipe: ...") + Redirects */
    function extractNumericIdsFromSmwPrintout(arr) {
      var out = [];
      if (!Array.isArray(arr)) return out;
      for (var i = 0; arr.length > i; i += 1) {
        var val = arr[i];
        var num = (val && typeof val === "object")
          ? Number(val.fulltext || val.raw || val.value || 0)
          : Number(val || 0);
        if (Number.isFinite(num) && num > 0 && out.indexOf(num) === -1) out.push(num);
      }
      return out;
    }

    function querySmwIdsBatch(titlesBatch, outMap, attempt, useCanonicalProp) {
      var cleanBatch = (titlesBatch || []).filter(Boolean);
      if (cleanBatch.length === 0) return Promise.resolve();
      var qStr = useCanonicalProp
        ? ("[[Has canonical name::" + cleanBatch.join("||") + "]]|?Has canonical name|?Has game id|limit=200")
        : ("[[" + cleanBatch.join("||") + "]]|?Has canonical name|?Has game id|limit=200");
      var url = WIKI_API + "?action=ask&query=" + encodeURIComponent(qStr) + "&format=json&origin=*";
      return fetchWithTimeout(url, {}, 11000).then(function (r) {
        if (!r.ok) throw new Error("SMW HTTP " + r.status);
        return r.json();
      }).then(function (j) {
        if (j && j.error) throw new Error(String(j.error.info || "SMW error"));
        var resObj = j && j.query && j.query.results ? j.query.results : null;
        if (resObj && typeof resObj === "object") {
          Object.keys(resObj).forEach(function (pgTitle) {
            var entry = resObj[pgTitle] || {};
            var po = entry.printouts || null;
            var ids = po ? extractNumericIdsFromSmwPrintout(po["Has game id"]) : [];
            if (ids.length === 0) return;
            var keysToSet = [normalizeItemLookupKey(pgTitle)];
            if (entry.fulltext) keysToSet.push(normalizeItemLookupKey(entry.fulltext));
            if (po && Array.isArray(po["Has canonical name"])) {
              po["Has canonical name"].forEach(function (cn) {
                var s = (cn && typeof cn === "object") ? (cn.fulltext || cn.raw || "") : String(cn || "");
                if (s) keysToSet.push(normalizeItemLookupKey(s));
              });
            }
            keysToSet.forEach(function (k) {
              if (!k) return;
              var existing = Array.isArray(outMap[k]) ? outMap[k] : [];
              ids.forEach(function (id) { if (existing.indexOf(id) === -1) existing.push(id); });
              outMap[k] = existing;
            });
          });
        }
      }).catch(function () {
        if (cleanBatch.length > 2) {
          var mid = Math.ceil(cleanBatch.length / 2);
          return delayMs(200).then(function () {
            return querySmwIdsBatch(cleanBatch.slice(0, mid), outMap, 0, useCanonicalProp);
          }).then(function () {
            return querySmwIdsBatch(cleanBatch.slice(mid), outMap, 0, useCanonicalProp);
          });
        }
        if (2 > Number(attempt || 0)) {
          return delayMs(500 * (Number(attempt || 0) + 1)).then(function () {
            return querySmwIdsBatch(cleanBatch, outMap, Number(attempt || 0) + 1, useCanonicalProp);
          });
        }
      });
    }

    function resolveWikiRedirects(titlesList) {
      var unique = Array.from(new Set((titlesList || []).map(function (t) { return String(t || "").trim(); }).filter(Boolean)));
      if (unique.length === 0) return Promise.resolve({});
      var chunks = [];
      for (var i = 0; unique.length > i; i += 40) chunks.push(unique.slice(i, i + 40));
      var redirectMap = Object.create(null);
      var cursor = 0;
      function worker() {
        if (cursor >= chunks.length) return Promise.resolve();
        var ch = chunks[cursor];
        cursor += 1;
        var url = WIKI_API + "?action=query&titles=" + encodeURIComponent(ch.join("|")) + "&redirects=1&format=json&formatversion=2&origin=*";
        return fetchWithTimeout(url, {}, 9500)
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (j) {
            var q = j && j.query ? j.query : null;
            if (!q) return;
            var normMap = Object.create(null);
            (q.normalized || []).forEach(function (n) { if (n && n.from && n.to) normMap[n.to] = n.from; });
            (q.redirects || []).forEach(function (rd) {
              if (rd && rd.from && rd.to) {
                var orig = normMap[rd.from] || rd.from;
                redirectMap[normalizeItemLookupKey(orig)] = String(rd.to);
                redirectMap[normalizeItemLookupKey(rd.from)] = String(rd.to);
              }
            });
          })
          .catch(function () {})
          .then(worker);
      }
      return worker().then(function () { return redirectMap; });
    }

    /* Core MediaWiki Batch Infobox Wikitext Resolver (35 pages/call, redirects=1, handles colons & account-bound items!) */
    function extractIdsFromInfoboxWikitext(wikitext) {
      var out = [];
      var src = String(wikitext || "");
      if (!src) return out;
      var matches = src.match(/\|\s*(?:id\d*|game[\s_]*id)\s*=\s*([^\n|{}]+)/gi) || [];
      for (var i = 0; matches.length > i; i += 1) {
        var rhs = matches[i].replace(/^[^=]+=/, "");
        var nums = rhs.match(/\d{3,7}/g) || [];
        for (var j = 0; nums.length > j; j += 1) {
          var n = Number(nums[j]);
          if (Number.isFinite(n) && n > 0 && out.indexOf(n) === -1) out.push(n);
        }
      }
      return out;
    }

    function resolveWikiTitlesViaInfoboxWikitext(titlesList) {
      var unique = Array.from(new Set((titlesList || []).map(function (t) { return String(t || "").trim(); }).filter(Boolean)));
      if (unique.length === 0) return Promise.resolve({});
      var chunks = [];
      for (var i = 0; unique.length > i; i += 35) chunks.push(unique.slice(i, i + 35));
      var outMap = Object.create(null);
      var cursor = 0;

      function addIds(keyStr, ids) {
        var k = normalizeItemLookupKey(keyStr);
        if (!k || !Array.isArray(ids) || ids.length === 0) return;
        if (!outMap[k]) outMap[k] = [];
        for (var ii = 0; ids.length > ii; ii += 1) {
          if (outMap[k].indexOf(ids[ii]) === -1) outMap[k].push(ids[ii]);
        }
      }

      function worker() {
        if (cursor >= chunks.length) return Promise.resolve();
        var ch = chunks[cursor];
        cursor += 1;
        var url = WIKI_API + "?action=query&prop=revisions&titles=" + encodeURIComponent(ch.join("|")) +
          "&rvslots=main&rvprop=content&redirects=1&format=json&formatversion=2&origin=*";
        return fetchWithTimeout(url, {}, 12500)
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (j) {
            var q = j && j.query ? j.query : null;
            if (!q) return;
            var targetToAliases = Object.create(null);
            function linkAlias(fromTitle, toTitle) {
              var fk = normalizeItemLookupKey(fromTitle);
              var tk = normalizeItemLookupKey(toTitle);
              if (!fk || !tk) return;
              if (!targetToAliases[tk]) targetToAliases[tk] = [];
              if (targetToAliases[tk].indexOf(fk) === -1) targetToAliases[tk].push(fk);
            }
            (q.normalized || []).forEach(function (n) { if (n && n.from && n.to) linkAlias(n.from, n.to); });
            (q.redirects || []).forEach(function (rd) {
              if (rd && rd.from && rd.to) {
                linkAlias(rd.from, rd.to);
                var prevAliases = targetToAliases[normalizeItemLookupKey(rd.from)] || [];
                prevAliases.forEach(function (pa) { linkAlias(pa, rd.to); });
              }
            });
            var pages = Array.isArray(q.pages) ? q.pages : [];
            for (var pi = 0; pages.length > pi; pi += 1) {
              var pg = pages[pi];
              if (!pg || pg.missing || !Array.isArray(pg.revisions) || !pg.revisions[0]) continue;
              var rev = pg.revisions[0];
              var content = (rev.slots && rev.slots.main && rev.slots.main.content) ? rev.slots.main.content : (rev.content || "");
              var ids = extractIdsFromInfoboxWikitext(content);
              if (ids.length === 0) continue;
              var pgTitle = String(pg.title || "");
              addIds(pgTitle, ids);
              var pk = normalizeItemLookupKey(pgTitle);
              var aliases = targetToAliases[pk] || [];
              aliases.forEach(function (ak) { addIds(ak, ids); });
            }
          })
          .catch(function () {})
          .then(function () { return delayMs(70); })
          .then(worker);
      }

      var workers = [];
      var wCount = Math.min(3, chunks.length);
      for (var w = 0; wCount > w; w += 1) workers.push(worker());
      return Promise.all(workers).then(function () { return outMap; });
    }

    function resolveWikiPageTitlesToGameIds(titlesList) {
      var unique = Array.from(new Set((titlesList || []).map(function (t) { return String(t || "").trim(); }).filter(Boolean)));
      if (unique.length === 0) return Promise.resolve({});
      var outMap = Object.create(null);

      /* Tier 1: Core MediaWiki Batch Infobox Wikitext (handles ALL tradable & account-bound items + Recipe: colons + redirects!) */
      return resolveWikiTitlesViaInfoboxWikitext(unique).then(function (boxMap) {
        Object.keys(boxMap || {}).forEach(function (k) {
          if (Array.isArray(boxMap[k]) && boxMap[k].length > 0) outMap[k] = boxMap[k].slice();
        });
        var stillMissing = unique.filter(function (t) {
          var arr = outMap[normalizeItemLookupKey(t)];
          return !Array.isArray(arr) || arr.length === 0;
        });
        if (stillMissing.length === 0) return outMap;

        /* Tier 2: DataWars2 live full tradable item index */
        return ensureDataWars2ItemIndex().then(function (dwMap) {
          var remAfterDw = [];
          for (var i = 0; stillMissing.length > i; i += 1) {
            var t = stillMissing[i];
            var k = normalizeItemLookupKey(t);
            var dwHit = dwMap && Array.isArray(dwMap[k]) ? dwMap[k] : null;
            if (dwHit && dwHit.length > 0) {
              outMap[k] = dwHit.slice();
              outMap[t.toLowerCase()] = dwHit.slice();
            } else {
              remAfterDw.push(t);
            }
          }
          if (remAfterDw.length === 0) return outMap;

          /* Tier 3: GW2 Wiki SMW [[Has canonical name::...]] fallback */
          var chunks = [];
          for (var ci = 0; remAfterDw.length > ci; ci += 8) chunks.push(remAfterDw.slice(ci, ci + 8));
          var cursor = 0;
          function runSmwWorker() {
            if (cursor >= chunks.length) return Promise.resolve();
            var ch = chunks[cursor];
            cursor += 1;
            return querySmwIdsBatch(ch, outMap, 0, true).then(function () {
              return delayMs(60);
            }).then(runSmwWorker);
          }
          var workers = [];
          var wCount = Math.min(2, chunks.length);
          for (var w = 0; wCount > w; w += 1) workers.push(runSmwWorker());
          return Promise.all(workers).then(function () { return outMap; });
        });
      });
    }

    /* Given an array of candidate GW2 Item IDs for a Wiki page name, pick the best canonical TP/Vendor ID */
    function pickBestCanonicalItemId(candidateIds, preferredName) {
      var list = Array.isArray(candidateIds)
        ? candidateIds.map(Number).filter(function (x) { return Number.isFinite(x) && x > 0; })
        : (Number(candidateIds) > 0 ? [Number(candidateIds)] : []);
      if (list.length === 0) return 0;
      if (list.length === 1) return list[0];

      var prefLow = normalizeItemLookupKey(preferredName || "");
      var bestId = list[0];
      var bestScore = -1;
      for (var i = 0; list.length > i; i += 1) {
        var id = list[i];
        var meta = state.itemCatalog[id] || null;
        var tp = state.tpPrices[id] || null;
        var score = 0;
        if (tp && tp.sells && Number(tp.sells.unit_price || 0) > 0) {
          score += 100000 + Math.min(50000, Number(tp.sells.quantity || 0));
        } else if (tp && tp.buys && Number(tp.buys.unit_price || 0) > 0) {
          score += 80000;
        }
        if (meta) {
          score += 1000;
          var flags = Array.isArray(meta.flags) ? meta.flags : [];
          if (flags.indexOf("NoSell") === -1 && Number(meta.vendor_value || 0) > 0) score += 5000 + Math.min(2000, Number(meta.vendor_value || 0));
          if (flags.indexOf("AccountBound") === -1 && flags.indexOf("SoulbindOnAcquire") === -1) score += 1500;
          if (meta.details && Number(meta.details.recipe_id || 0) > 0) score += 2000;
          if (meta.type === "CraftingMaterial" || meta.type === "Trophy" || meta.type === "Consumable" || meta.type === "UpgradeComponent" || meta.type === "Container") score += 800;
          if (prefLow && normalizeItemLookupKey(meta.name || "") === prefLow) score += 600;
        }
        if (score > bestScore) {
          bestScore = score;
          bestId = id;
        }
      }
      return bestId;
    }

    /* Direct GW2 API /v2/account/recipes Sync (checks 'unlocks' scope cleanly so Recipe Pool never waits) */
    function syncAccountRecipesDirect() {
      var key = (state.apiKey || "").trim();
      if (!TOKEN_RE.test(key)) {
        state.accountRecipesLoaded = false;
        state.accountRecipesScopeMissing = false;
        return Promise.resolve(false);
      }
      if (state.tokenInfo && Array.isArray(state.tokenInfo.permissions) && state.tokenInfo.permissions.indexOf("unlocks") === -1) {
        state.accountRecipesLoaded = false;
        state.accountRecipesScopeMissing = true;
        return Promise.resolve(false);
      }
      var url = API_BASE + "/account/recipes?access_token=" + encodeURIComponent(key);
      return fetchWithTimeout(url, {}, 9500).then(function (r) {
        if (r.status === 403) {
          state.accountRecipesLoaded = false;
          state.accountRecipesScopeMissing = true;
          return false;
        }
        if (r.status === 429) { triggerRateBackoff(); return false; }
        if (!r.ok) return false;
        return r.json().then(function (arr) {
          if (!Array.isArray(arr)) return false;
          var recMap = Object.create(null);
          for (var i = 0; arr.length > i; i += 1) recMap[Number(arr[i])] = true;
          state.accountRecipesMap = recMap;
          state.accountRecipesLoaded = true;
          state.accountRecipesScopeMissing = false;
          return true;
        });
      }).catch(function () { return false; });
    }

    /* Native GW2 Wiki SMW Vendor Query: pulls ALL Pact Supply Network Agent items + ALL official Game IDs in 1-2 calls */
    function fetchPsnaVendorSmwBundle() {
      var outMap = Object.create(null);
      function addIds(keyRaw, idsArr) {
        var k = normalizeItemLookupKey(keyRaw);
        if (!k || !Array.isArray(idsArr) || idsArr.length === 0) return;
        if (!outMap[k]) outMap[k] = [];
        for (var i = 0; idsArr.length > i; i += 1) {
          var idNum = Number(idsArr[i]);
          if (Number.isFinite(idNum) && idNum > 0 && outMap[k].indexOf(idNum) === -1) outMap[k].push(idNum);
        }
      }
      function fetchPage(offset, pageGuard) {
        if (pageGuard >= 5) return Promise.resolve();
        var qStr = "[[Has vendor::Pact Supply Network Agent]]|?Sells item|?Sells item.Has game id|?Sells item.Has canonical name|limit=500|offset=" + Number(offset || 0);
        var url = WIKI_API + "?action=ask&query=" + encodeURIComponent(qStr) + "&format=json&origin=*";
        return fetchWithTimeout(url, {}, 12000).then(function (r) {
          if (!r.ok) throw new Error("SMW Vendor HTTP " + r.status);
          return r.json();
        }).then(function (j) {
          var resObj = j && j.query && j.query.results ? j.query.results : null;
          if (resObj && typeof resObj === "object") {
            Object.keys(resObj).forEach(function (subKey) {
              var entry = resObj[subKey] || {};
              var po = entry.printouts || {};
              var ids = extractNumericIdsFromSmwPrintout(po["Has game id"] || po["Sells item.Has game id"]);
              if (ids.length === 0) return;
              var sellArr = Array.isArray(po["Sells item"]) ? po["Sells item"] : [];
              sellArr.forEach(function (sv) {
                var nm = (sv && typeof sv === "object") ? (sv.fulltext || sv.raw || "") : String(sv || "");
                if (nm) addIds(nm, ids);
              });
              var canonArr = Array.isArray(po["Has canonical name"] || po["Sells item.Has canonical name"])
                ? (po["Has canonical name"] || po["Sells item.Has canonical name"])
                : [];
              canonArr.forEach(function (cv) {
                var cnm = (cv && typeof cv === "object") ? (cv.fulltext || cv.raw || "") : String(cv || "");
                if (cnm) addIds(cnm, ids);
              });
            });
          }
          var nextOff = j && Number(j["query-continue-offset"] || 0);
          if (Number.isFinite(nextOff) && nextOff > Number(offset || 0)) {
            return delayMs(80).then(function () { return fetchPage(nextOff, pageGuard + 1); });
          }
        }).catch(function () {});
      }
      return fetchPage(0, 0).then(function () { return outMap; });
    }

    function getAllRecipeIdsForSheet(rc) {
      var out = [];
      if (!rc) return out;
      var itemIds = [];
      if (Number(rc.itemId) > 0) itemIds.push(Number(rc.itemId));
      if (Array.isArray(rc.candidateIds)) {
        rc.candidateIds.forEach(function (cid) {
          var n = Number(cid);
          if (Number.isFinite(n) && n > 0 && itemIds.indexOf(n) === -1) itemIds.push(n);
        });
      }
      for (var i = 0; itemIds.length > i; i += 1) {
        var meta = state.itemCatalog[itemIds[i]];
        var det = meta && meta.details ? meta.details : null;
        if (!det) continue;
        var mainRec = Number(det.recipe_id || 0);
        if (Number.isFinite(mainRec) && mainRec > 0 && out.indexOf(mainRec) === -1) out.push(mainRec);
        if (Array.isArray(det.extra_recipe_ids)) {
          for (var ei = 0; det.extra_recipe_ids.length > ei; ei += 1) {
            var exId = Number(det.extra_recipe_ids[ei] || 0);
            if (Number.isFinite(exId) && exId > 0 && out.indexOf(exId) === -1) out.push(exId);
          }
        }
      }
      return out;
    }

    function getBestTpListingForSheet(rc) {
      var ids = [];
      if (rc && Number(rc.itemId) > 0) ids.push(Number(rc.itemId));
      if (rc && Array.isArray(rc.candidateIds)) {
        rc.candidateIds.forEach(function (cid) {
          var n = Number(cid);
          if (Number.isFinite(n) && n > 0 && ids.indexOf(n) === -1) ids.push(n);
        });
      }
      var bestTp = null;
      var bestSell = 0;
      for (var i = 0; ids.length > i; i += 1) {
        var pr = state.tpPrices[ids[i]];
        if (!pr) continue;
        var s = pr.sells ? Number(pr.sells.unit_price || 0) : 0;
        var b = pr.buys ? Number(pr.buys.unit_price || 0) : 0;
        if (s > bestSell || (!bestTp && (s > 0 || b > 0))) {
          bestSell = s;
          bestTp = pr;
        }
      }
      return bestTp;
    }

    function getDisciplinesSummaryForSheet(rc) {
      var recIds = getAllRecipeIdsForSheet(rc);
      var discSet = [];
      var minRating = 0;
      for (var i = 0; recIds.length > i; i += 1) {
        var rDef = state.recipesCatalog[recIds[i]];
        if (!rDef) continue;
        if (Number(rDef.min_rating || 0) > minRating) minRating = Number(rDef.min_rating || 0);
        if (Array.isArray(rDef.disciplines)) {
          rDef.disciplines.forEach(function (d) {
            if (d && discSet.indexOf(d) === -1) discSet.push(d);
          });
        }
      }
      if (discSet.length === 0) return "";
      return discSet.join(", ") + (minRating > 0 ? (" (" + minRating + ")") : "");
    }

    function getRecipeUnlockInfo(rc) {
      if (!state.account && !TOKEN_RE.test((state.apiKey || "").trim())) {
        return { status: "no-key", known: 0, total: 0 };
      }
      if (state.accountRecipesScopeMissing) {
        return { status: "no-scope", known: 0, total: 0 };
      }
      if (!state.accountRecipesLoaded) {
        return { status: "loading", known: 0, total: 0 };
      }
      var recIds = getAllRecipeIdsForSheet(rc);
      if (recIds.length === 0) return { status: "unknown", known: 0, total: 0 };
      var known = 0;
      for (var i = 0; recIds.length > i; i += 1) {
        if (state.accountRecipesMap[recIds[i]]) known += 1;
      }
      if (known === recIds.length) return { status: "unlocked", known: known, total: recIds.length };
      if (known > 0) return { status: "partial", known: known, total: recIds.length };
      return { status: "needed", known: 0, total: recIds.length };
    }

    function getRecipeUnlockStatus(rc) {
      var info = getRecipeUnlockInfo(rc);
      if (info.status === "unlocked") return "unlocked";
      if (info.status === "needed" || info.status === "partial") return "needed";
      return "unknown";
    }

    /* Hydrate PSNA Recipe Pool: SMW Vendor IDs + DataWars2/SMW fallback + /v2/items + /v2/recipes + /v2/commerce/prices + /v2/account/recipes */
    function hydratePsnaRecipesLive(manualTrigger) {
      var ps = state.psna;
      if (!ps.data || !Array.isArray(ps.data.recipes) || ps.data.recipes.length === 0) {
        if (!ps.loading) return syncWikiPsnaData(Boolean(manualTrigger));
        return Promise.resolve();
      }
      if (ps.recipePricingBusy) return Promise.resolve();
      ps.recipePricingBusy = true;
      ps.recipesError = "";
      ps.recipesProgressMsg = "Syncing GW2 Wiki vendor IDs & account unlocks...";
      if (state.viewMode === "psna-page" && state.psna.subTab === "recipes") renderMainStage();

      var pAccountRec = syncAccountRecipesDirect();
      var failedChunks = false;
      var receivedChunks = false;
      var missingCount = ps.data.recipes.filter(function (rc) {
        return !rc.itemId && (!Array.isArray(rc.candidateIds) || rc.candidateIds.length === 0);
      }).length;

      var pResolve = missingCount > 0
        ? (function () {
            var needTitles = ps.data.recipes
              .filter(function (rc) { return !rc.itemId && (!Array.isArray(rc.candidateIds) || rc.candidateIds.length === 0); })
              .map(function (rc) { return rc.wikiTitle || rc.name; });
            ps.recipesProgressMsg = "Resolving " + needTitles.length + " recipe sheet IDs from GW2 Wiki infoboxes...";
            return resolveWikiPageTitlesToGameIds(needTitles);
          })()
        : Promise.resolve({});

      return Promise.all([pAccountRec, pResolve]).then(function (prepRes) {
        var extraMap = prepRes[1] || {};
        var allCandidateIds = Object.create(null);
        ps.data.recipes.forEach(function (rc) {
          if (rc.itemId > 0) allCandidateIds[rc.itemId] = true;
          if (Array.isArray(rc.candidateIds)) {
            rc.candidateIds.forEach(function (cid) { if (cid > 0) allCandidateIds[cid] = true; });
          }
          var arr = extraMap[normalizeItemLookupKey(rc.wikiTitle || rc.name)] ||
            extraMap[normalizeItemLookupKey(rc.name)] || [];
          if (arr.length > 0) {
            var merged = Array.isArray(rc.candidateIds) ? rc.candidateIds.slice() : [];
            arr.forEach(function (cid) {
              if (cid > 0) {
                if (merged.indexOf(cid) === -1) merged.push(cid);
                allCandidateIds[cid] = true;
              }
            });
            rc.candidateIds = merged;
          }
        });

        var idsArr = Object.keys(allCandidateIds).map(Number).filter(function (id) { return id > 0; });
        var uncachedItems = idsArr.filter(function (id) { return !state.itemCatalog[id]; });
        ps.recipesProgressMsg = "Fetching live GW2 API item details & Trading Post prices (" + idsArr.length + " IDs)...";
        return Promise.all([
          fetchChunked("/items", uncachedItems, "lang=en", 3, 180),
          fetchChunked("/commerce/prices", idsArr, "", 3, 180)
        ]);
      }).then(function (apiRes) {
        failedChunks = Boolean(apiRes[0].failedChunks || apiRes[1].failedChunks);
        receivedChunks = Boolean(apiRes[0].length || apiRes[1].length);
        (apiRes[0] || []).forEach(function (it) { if (it && it.id) state.itemCatalog[it.id] = it; });
        (apiRes[1] || []).forEach(function (pr) { if (pr && pr.id) state.tpPrices[pr.id] = pr; });

        var changed = false;
        var resolvedCount = 0;
        var allRecipeIdsSet = Object.create(null);
        ps.data.recipes.forEach(function (rc) {
          var pool = Array.isArray(rc.candidateIds) && rc.candidateIds.length > 0
            ? rc.candidateIds
            : (rc.itemId > 0 ? [rc.itemId] : []);
          if (pool.length > 0) {
            var best = pickBestCanonicalItemId(pool, rc.name);
            if (best > 0 && best !== rc.itemId) { rc.itemId = best; changed = true; }
          }
          if (rc.itemId > 0) resolvedCount += 1;
          var rIds = getAllRecipeIdsForSheet(rc);
          rIds.forEach(function (rid) { if (rid > 0 && !state.recipesCatalog[rid]) allRecipeIdsSet[rid] = true; });
        });

        var missingRecDefIds = Object.keys(allRecipeIdsSet).map(Number).filter(function (x) { return x > 0; });
        return fetchChunked("/recipes", missingRecDefIds, "", 3, 180).then(function (recDefs) {
          failedChunks = failedChunks || Boolean(recDefs.failedChunks);
          receivedChunks = receivedChunks || Boolean(recDefs.length);
          (recDefs || []).forEach(function (rd) { if (rd && rd.id) state.recipesCatalog[rd.id] = rd; });
          ps.recipesResolvedCount = resolvedCount;
          ps.recipesLastSynced = new Date().toLocaleTimeString();
          ps.recipesProgressMsg = "";
          if (changed) {
            savePsnaCacheDb({ data: ps.data, wikiRevisionTs: ps.wikiRevisionTs, savedAt: Date.now() });
          }
          ps.recipePricingBusy = false;
          if ((!failedChunks || receivedChunks || changed) && state.viewMode === "psna-page") renderMainStage();
          if (manualTrigger) {
            var unlockNote = state.accountRecipesLoaded
              ? (" • Account unlocks synced (" + Object.keys(state.accountRecipesMap).length.toLocaleString() + " total)")
              : (state.accountRecipesScopeMissing ? " • API key missing 'unlocks' scope" : "");
            showToast("Synced " + resolvedCount + "/" + ps.data.recipes.length + " PSNA recipes & live TP prices" + unlockNote + "!");
          }
        });
      }).catch(function (err) {
        ps.recipePricingBusy = false;
        ps.recipesProgressMsg = "";
        ps.recipesError = "Recipe sync error (" + String(err && err.message ? err.message : err) + ").";
        if (state.viewMode === "psna-page") renderMainStage();
      });
    }

