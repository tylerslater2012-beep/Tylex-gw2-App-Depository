/* ============================================================================
   Tylex' GW2 App Depository - shell part 19 of 44: map-bonus-rewards
   Map Bonus Rewards: rotation, wiki parsing, prices, zone ranking; Pact Supply waypoint text.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 8879-9491.
   ============================================================================ */
    /* =========================================================================
       LIVE MAP BONUS REWARD PROFIT ENGINE (8-Week Cycle • Thursday 20:00 UTC)
       Synced directly from GW2 Wiki (21 Core Tyria 40-Step Reward Tables)
       + Small-Batch SMW ID Resolution + ArenaNet v2 /items & /commerce/prices
       ========================================================================= */
    var MBRP_WEEK6_ANCHOR_MS = Date.UTC(2026, 10, 26, 20, 0, 0, 0); /* Thu 26 Nov 2026 20:00 UTC = Week 6 */
    var WEEK_MS = 7 * 86400000;

    function getCurrentMbrpWeekNumber(nowMs) {
      var ts = Number(nowMs || Date.now());
      var weeksSince = Math.floor((ts - MBRP_WEEK6_ANCHOR_MS) / WEEK_MS);
      return ((((5 + weeksSince) % 8) + 8) % 8) + 1;
    }

    function getMsUntilNextMbrpRotation(nowMs) {
      var ts = Number(nowMs || Date.now());
      var weeksSince = Math.floor((ts - MBRP_WEEK6_ANCHOR_MS) / WEEK_MS);
      var nextBoundary = MBRP_WEEK6_ANCHOR_MS + ((weeksSince + 1) * WEEK_MS);
      return Math.max(0, nextBoundary - ts);
    }

    function formatMbrpRotationCountdown(ms) {
      var totalSec = Math.max(0, Math.floor(ms / 1000));
      var d = Math.floor(totalSec / 86400);
      var h = Math.floor((totalSec % 86400) / 3600);
      var m = Math.floor((totalSec % 3600) / 60);
      var s = totalSec % 60;
      return (d > 0 ? (d + "d ") : "") + String(h).padStart(2, "0") + "h " + String(m).padStart(2, "0") + "m " + String(s).padStart(2, "0") + "s";
    }

    function weeksUntilMbrpWeek(targetWeek) {
      var cur = getCurrentMbrpWeekNumber();
      return (((Number(targetWeek) - cur) % 8) + 8) % 8;
    }

    /* Parse Map_bonus_reward/profit HTML if Wiki ever pre-renders full 8-week .weekcontainer boxes */
    function parseMbrpFromProfitHtml(rawHtml) {
      if (!rawHtml) return null;
      var parser = new DOMParser();
      var doc = parser.parseFromString(String(rawHtml), "text/html");
      var weekEls = Array.from(doc.querySelectorAll(".weekcontainer"));
      if (8 > weekEls.length) return null;

      var weeksMap = Object.create(null);
      var validWeeks = 0;

      weekEls.forEach(function (wEl, wIdx) {
        var wkNum = Number(wEl.getAttribute("data-week") || (wIdx + 1));
        if (!Number.isFinite(wkNum) || 1 > wkNum || wkNum > 8) wkNum = wIdx + 1;
        var boxes = Array.from(wEl.querySelectorAll(".moreinfo"));
        var zones = [];

        boxes.forEach(function (bx) {
          var zoneName = String(bx.getAttribute("data-zone") || "").trim();
          if (!zoneName) {
            var zLink = bx.querySelector("a[title]");
            if (zLink) zoneName = String(zLink.getAttribute("title") || zLink.textContent || "").trim();
          }
          if (!zoneName) return;

          var itemQtyMap = Object.create(null);
          var subTables = Array.from(bx.querySelectorAll("table, ul"));
          var primaryContainer = subTables.length > 0 ? subTables[0] : bx;
          var rows = Array.from(primaryContainer.querySelectorAll("tr, li"));
          if (rows.length === 0) rows = [primaryContainer];

          rows.forEach(function (rEl) {
            var idEl = rEl.querySelector("[data-id]");
            var linkEl = rEl.querySelector("a[title]");
            var itemId = idEl ? Number(idEl.getAttribute("data-id") || 0) : 0;
            var itemName = linkEl ? String(linkEl.getAttribute("title") || linkEl.textContent || "").trim() : "";
            if (!itemId && !itemName) return;
            var rawTxt = String(rEl.textContent || "").replace(/\s+/g, " ").trim();
            var qtyAttr = idEl ? Number(idEl.getAttribute("data-qty") || idEl.getAttribute("data-count") || 0) : 0;
            var qty = qtyAttr > 0 ? qtyAttr : 0;
            if (!qty) {
              var qm = rawTxt.match(/(?:^|\s)(\d{1,3})\s*(?:x|×)?(?:\s|$)/i);
              qty = qm ? Number(qm[1]) : 1;
            }
            if (0 >= qty) qty = 1;
            var key = itemId > 0 ? ("id:" + itemId) : ("name:" + itemName.toLowerCase());
            if (!itemQtyMap[key]) itemQtyMap[key] = { itemId: itemId, name: itemName, qty: 0 };
            itemQtyMap[key].qty += qty;
          });

          var itemsArr = Object.keys(itemQtyMap).map(function (k) { return itemQtyMap[k]; });
          if (itemsArr.length > 0) {
            zones.push({ zone: zoneName, stepsCount: 40, items: itemsArr });
          }
        });

        if (zones.length >= 18) {
          weeksMap[wkNum] = zones;
          validWeeks += 1;
        }
      });

      return validWeeks === 8 ? weeksMap : null;
    }

    /* Parse ALL tables inside a Zone page's Map bonus rewards section (both rows 200-2000 AND collapsible [Further rewards] rows 2200-8000!) */
    function parseZoneMbrTableHtml(zoneName, rawHtml) {
      var parser = new DOMParser();
      var doc = parser.parseFromString(String(rawHtml || ""), "text/html");
      hydrateAndCleanWikiDom(doc);
      var tables = Array.from(doc.querySelectorAll("table"));
      if (tables.length === 0) return null;

      var perWeekItems = Object.create(null);
      var seenStepsByWeek = Object.create(null);
      for (var w = 1; 8 >= w; w += 1) {
        perWeekItems[w] = Object.create(null);
        seenStepsByWeek[w] = Object.create(null);
      }

      var sharedWeekCols = null;

      for (var ti = 0; tables.length > ti; ti += 1) {
        var tbl = tables[ti];
        var trList = Array.from(tbl.querySelectorAll("tr"));
        var weekColIndices = sharedWeekCols ? sharedWeekCols.slice() : [];

        for (var ri = 0; trList.length > ri; ri += 1) {
          var trEl = trList[ri];
          /* Never parse an outer wrapper TR that itself contains a nested table (prevents double-reading collapsible tables) */
          if (trEl.querySelector("table")) continue;

          var cells = Array.from(trEl.children).filter(function (ch) {
            var tn = String(ch.tagName || "").toUpperCase();
            return tn === "TH" || tn === "TD";
          });
          if (9 > cells.length) continue;

          /* Detect Week 1..Week 8 header row */
          var foundCols = [];
          for (var ci = 0; cells.length > ci; ci += 1) {
            var hLow = String(cells[ci].textContent || "").toLowerCase();
            var wm = hLow.match(/week\s*([1-8])/);
            if (wm) foundCols.push({ col: ci, week: Number(wm[1]) });
          }
          if (foundCols.length >= 8) {
            weekColIndices = foundCols.slice(0, 8);
            sharedWeekCols = weekColIndices.slice();
            continue;
          }

          /* Points row: 200, 400, ..., 8000 */
          var ptsTxt = String(cells[0] ? cells[0].textContent : "").replace(/[,\s]/g, "").trim();
          if (!/^\d{3,4}$/.test(ptsTxt)) continue;
          var ptsNum = Number(ptsTxt);
          if (200 > ptsNum || ptsNum > 8000 || (ptsNum % 200) !== 0) continue;

          /* If this is a sibling [Further rewards] table with no header row, default columns 1..8 -> Week 1..8 */
          if (8 > weekColIndices.length) {
            weekColIndices = [];
            for (var dwi = 1; 8 >= dwi; dwi += 1) weekColIndices.push({ col: dwi, week: dwi });
          }

          for (var wi = 0; weekColIndices.length > wi; wi += 1) {
            var mapCol = weekColIndices[wi];
            if (seenStepsByWeek[mapCol.week][ptsNum]) continue;
            var cell = cells[mapCol.col];
            if (!cell) continue;
            var cTxt = String(cell.textContent || "").replace(/\s+/g, " ").trim();
            if (!cTxt || cTxt === "-" || cTxt === "—") continue;

            var aEls = Array.from(cell.querySelectorAll("a[title]"));
            var itemName = "";
            for (var ai = 0; aEls.length > ai; ai += 1) {
              var tVal = String(aEls[ai].getAttribute("title") || "").trim();
              if (tVal && tVal.indexOf("File:") !== 0) { itemName = tVal; break; }
            }
            if (!itemName) itemName = cTxt.replace(/^\d+\s*(?:x|×)?\s*/i, "").trim();
            if (!itemName) continue;

            var qMatch = cTxt.match(/(?:^|\s)(\d{1,3})\s*(?:x|×)(?=\s|$)/i) || cTxt.match(/^(\d{1,3})\s+/);
            var qty = qMatch ? Number(qMatch[1]) : 1;
            if (!Number.isFinite(qty) || 0 >= qty) qty = 1;
            /* Every 20th Core Tyria reward tier (4000 & 8000 pts) grants 10x quantity on Wiki if omitted from cell text */
            var isEvery20thStep = (ptsNum === 4000 || ptsNum === 8000);
            if (isEvery20thStep && 10 > qty && cTxt.toLowerCase().indexOf("10") === -1) {
              qty = qty * 10;
            }

            var idEl = cell.querySelector("[data-id]");
            var itemId = idEl ? Number(idEl.getAttribute("data-id") || 0) : 0;
            if (!Number.isFinite(itemId) || 0 >= itemId) itemId = 0;

            seenStepsByWeek[mapCol.week][ptsNum] = true;
            var k = itemName.toLowerCase();
            var wkBucket = perWeekItems[mapCol.week];
            if (!wkBucket[k]) wkBucket[k] = { itemId: itemId, name: itemName, qty: 0 };
            if (itemId > 0 && !wkBucket[k].itemId) wkBucket[k].itemId = itemId;
            wkBucket[k].qty += qty;
          }
        }
      }

      var result = Object.create(null);
      var anyFound = false;
      for (var wn = 1; 8 >= wn; wn += 1) {
        var arr = Object.keys(perWeekItems[wn]).map(function (k) { return perWeekItems[wn][k]; });
        var stepCnt = Object.keys(seenStepsByWeek[wn]).length;
        if (arr.length > 0) anyFound = true;
        result[wn] = { zone: zoneName, stepsCount: stepCnt, items: arr };
      }
      return anyFound ? result : null;
    }

    /* Extract the official list of Central Tyria Map Bonus Reward zones directly from GW2 Wiki Map_bonus_reward */
    function parseCentralTyriaZonesFromMainPage(rawHtml) {
      var parser = new DOMParser();
      var doc = parser.parseFromString(String(rawHtml || ""), "text/html");
      hydrateAndCleanWikiDom(doc);
      var tables = Array.from(doc.querySelectorAll("table"));
      var zones = [];
      for (var ti = 0; tables.length > ti; ti += 1) {
        var tLow = String(tables[ti].textContent || "").toLowerCase();
        if (tLow.indexOf("frostgorge sound") !== -1 && tLow.indexOf("cursed shore") !== -1 && tLow.indexOf("reward 1") !== -1) {
          var trs = Array.from(tables[ti].querySelectorAll("tr"));
          for (var ri = 1; trs.length > ri; ri += 1) {
            var c0 = trs[ri].querySelector("td, th");
            if (!c0) continue;
            var aEl = c0.querySelector("a[title]");
            var zName = aEl ? String(aEl.getAttribute("title") || aEl.textContent || "").trim() : "";
            if (zName && zName.indexOf("File:") !== 0 && zones.indexOf(zName) === -1) zones.push(zName);
          }
          break;
        }
      }
      return zones;
    }

    function fetchSingleZoneMbrSection(zoneName, attempt) {
      var curAttempt = Number(attempt || 0);
      return fetchWithTimeout(
        WIKI_API + "?action=parse&page=" + encodeURIComponent(zoneName) + "&prop=sections&format=json&formatversion=2&origin=*",
        {},
        11500
      ).then(function (r) {
        if (!r.ok) throw new Error("Sections HTTP " + r.status);
        return r.json();
      }).then(function (j) {
        var secs = j && j.parse && Array.isArray(j.parse.sections) ? j.parse.sections : [];
        var secIdx = "";
        for (var i = 0; secs.length > i; i += 1) {
          var ln = String(secs[i].line || "").toLowerCase();
          if (ln.indexOf("map bonus reward") !== -1) { secIdx = String(secs[i].index); break; }
        }
        if (!secIdx) return null;
        return fetchWithTimeout(
          WIKI_API + "?action=parse&page=" + encodeURIComponent(zoneName) + "&section=" + encodeURIComponent(secIdx) + "&prop=text&format=json&formatversion=2&origin=*",
          {},
          12000
        ).then(function (r2) {
          if (!r2.ok) throw new Error("Section HTML HTTP " + r2.status);
          return r2.json();
        }).then(function (j2) {
          var html = j2 && j2.parse ? j2.parse.text : "";
          return html ? parseZoneMbrTableHtml(zoneName, html) : null;
        });
      }).catch(function () {
        if (2 > curAttempt) {
          return delayMs(650 * (curAttempt + 1)).then(function () {
            return fetchSingleZoneMbrSection(zoneName, curAttempt + 1);
          });
        }
        return null;
      });
    }

    function hydrateMbrpItemMetadataAndPrices(weeksObj) {
      var missingNames = [];
      var candidateIdsByName = Object.create(null);
      var allKnownIds = Object.create(null);

      for (var w = 1; 8 >= w; w += 1) {
        (weeksObj[w] || []).forEach(function (zEntry) {
          (zEntry.items || []).forEach(function (it) {
            if (it.itemId > 0) {
              allKnownIds[it.itemId] = true;
            } else if (it.name) {
              missingNames.push(it.name);
            }
          });
        });
      }

      var pResolve = missingNames.length > 0 ? resolveWikiPageTitlesToGameIds(missingNames) : Promise.resolve({});
      return pResolve.then(function (nameToIdsMap) {
        Object.keys(nameToIdsMap || {}).forEach(function (k) {
          var arr = Array.isArray(nameToIdsMap[k]) ? nameToIdsMap[k] : [];
          candidateIdsByName[k] = arr;
          arr.forEach(function (cid) { if (cid > 0) allKnownIds[cid] = true; });
        });

        var allItemIds = Object.keys(allKnownIds).map(Number).filter(function (x) { return x > 0; });
        var uncachedItems = allItemIds.filter(function (id) { return !state.itemCatalog[id]; });
        return Promise.all([
          fetchChunked("/items", uncachedItems, "lang=en", 3, 180),
          fetchChunked("/commerce/prices", allItemIds, "", 3, 180)
        ]).then(function (apiRes) {
          (apiRes[0] || []).forEach(function (item) { if (item && item.id) state.itemCatalog[item.id] = item; });
          (apiRes[1] || []).forEach(function (pr) { if (pr && pr.id) state.tpPrices[pr.id] = pr; });

          /* Now pick the best canonical TP/Vendor Item ID for every unresolved item across all 8 weeks */
          for (var w2 = 1; 8 >= w2; w2 += 1) {
            (weeksObj[w2] || []).forEach(function (zEntry) {
              (zEntry.items || []).forEach(function (it) {
                if (!it.itemId && it.name) {
                  var cands = candidateIdsByName[normalizeItemLookupKey(it.name)] || candidateIdsByName[it.name.toLowerCase()] || [];
                  var picked = pickBestCanonicalItemId(cands, it.name);
                  if (picked > 0) it.itemId = picked;
                }
              });
            });
          }
          state.mbrp.tpLastSynced = new Date().toLocaleTimeString();
          return weeksObj;
        });
      });
    }

    function refreshMbrpPricesOnly() {
      var mb = state.mbrp;
      if (!mb.weeks || mb.loading) return Promise.resolve();
      var allIds = Object.create(null);
      for (var w = 1; 8 >= w; w += 1) {
        (mb.weeks[w] || []).forEach(function (zEntry) {
          (zEntry.items || []).forEach(function (it) {
            if (it && Number(it.itemId) > 0) allIds[Number(it.itemId)] = true;
          });
        });
      }
      var idsArr = Object.keys(allIds).map(Number).filter(function (x) { return x > 0; });
      if (idsArr.length === 0) return hydrateMbrpItemMetadataAndPrices(mb.weeks);
      return fetchChunked("/commerce/prices", idsArr, "", 3, 180).then(function (prList) {
        if (prList.failedChunks && !prList.length) return;
        (prList || []).forEach(function (pr) { if (pr && pr.id) state.tpPrices[pr.id] = pr; });
        mb.tpLastSynced = new Date().toLocaleTimeString();
        if (state.viewMode === "psna-page" && (state.psna.subTab === "mbrp" || state.psna.subTab === "rift")) renderMainStage();
      }).catch(function () {});
    }

    function syncWikiMapBonusProfit(manualTrigger) {
      var mb = state.mbrp;
      if (mb.loading) return Promise.resolve();
      mb.loading = true;
      mb.error = "";
      mb.progressMsg = "Contacting GW2 Wiki Map bonus reward/profit...";
      if (state.viewMode === "psna-page" && state.psna.subTab === "mbrp") renderMainStage();

      var pProfit = fetchWithTimeout(
        WIKI_API + "?action=parse&page=" + encodeURIComponent("Map_bonus_reward/profit") + "&prop=text&format=json&formatversion=2&origin=*",
        {},
        10500
      ).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });

      var pMain = fetchWithTimeout(
        WIKI_API + "?action=parse&page=" + encodeURIComponent("Map_bonus_reward") + "&prop=text&format=json&formatversion=2&origin=*",
        {},
        10500
      ).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });

      var pRev = fetchWithTimeout(
        WIKI_API + "?action=query&prop=revisions&titles=" + encodeURIComponent("Map_bonus_reward/profit|Map_bonus_reward") + "&rvprop=timestamp&format=json&formatversion=2&origin=*",
        {},
        8500
      ).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });

      return Promise.all([pProfit, pMain, pRev]).then(function (res) {
        var profitHtml = res[0] && res[0].parse ? res[0].parse.text : "";
        var mainHtml = res[1] && res[1].parse ? res[1].parse.text : "";
        var revTs = "";
        try {
          var pgs = res[2] && res[2].query && Array.isArray(res[2].query.pages) ? res[2].query.pages : [];
          for (var pi = 0; pgs.length > pi; pi += 1) {
            var ts = pgs[pi] && Array.isArray(pgs[pi].revisions) && pgs[pi].revisions[0] ? pgs[pi].revisions[0].timestamp : "";
            if (ts && ts > revTs) revTs = ts;
          }
        } catch (e) {}

        var weeksParsed = parseMbrpFromProfitHtml(profitHtml);
        var sourceUsed = "GW2 Wiki Map_bonus_reward/profit";

        if (weeksParsed) {
          mb.progressMsg = "Resolving GW2 Item IDs & live Trading Post prices...";
          if (state.viewMode === "psna-page" && state.psna.subTab === "mbrp") renderMainStage();
          return hydrateMbrpItemMetadataAndPrices(weeksParsed).then(function (finalWeeks) {
            return { weeks: finalWeeks, source: sourceUsed, revTs: revTs };
          });
        }

        /* Tier 2: Fetch all 21 live Core Tyria zone pages' 40-step Map bonus rewards tables with gentle concurrency + retries */
        var zoneList = parseCentralTyriaZonesFromMainPage(mainHtml);
        if (zoneList.length === 0) {
          throw new Error("Could not extract Core Tyria zone list from GW2 Wiki Map_bonus_reward.");
        }
        sourceUsed = "GW2 Wiki Live " + zoneList.length + " Zone Tables + ArenaNet TP API";
        var weeksOut = Object.create(null);
        for (var w = 1; 8 >= w; w += 1) weeksOut[w] = [];
        var doneCount = 0;
        var loadedZones = 0;
        var cursor = 0;

        function zoneWorker() {
          if (cursor >= zoneList.length) return Promise.resolve();
          var zName = zoneList[cursor];
          cursor += 1;
          return fetchSingleZoneMbrSection(zName, 0).then(function (zData) {
            doneCount += 1;
            if (zData) {
              loadedZones += 1;
              for (var wn = 1; 8 >= wn; wn += 1) {
                if (zData[wn] && zData[wn].items && zData[wn].items.length > 0) {
                  weeksOut[wn].push(zData[wn]);
                }
              }
            }
            mb.progressMsg = "Syncing 8-week reward tracks from GW2 Wiki (" + doneCount + " / " + zoneList.length + " maps • " + loadedZones + " parsed)...";
            if (state.viewMode === "psna-page" && state.psna.subTab === "mbrp") {
              var progEl = document.getElementById("mbrpSyncProgressText");
              if (progEl) progEl.textContent = mb.progressMsg;
            }
            return delayMs(100);
          }).then(zoneWorker);
        }

        var workers = [];
        for (var wc = 0; Math.min(2, zoneList.length) > wc; wc += 1) workers.push(zoneWorker());
        return Promise.all(workers).then(function () {
          mb.progressMsg = "Resolving GW2 Item IDs (small-batch SMW) & live Trading Post prices...";
          if (state.viewMode === "psna-page" && state.psna.subTab === "mbrp") {
            var progEl = document.getElementById("mbrpSyncProgressText");
            if (progEl) progEl.textContent = mb.progressMsg;
          }
          return hydrateMbrpItemMetadataAndPrices(weeksOut).then(function (finalWeeks) {
            return { weeks: finalWeeks, source: sourceUsed + " (" + loadedZones + "/" + zoneList.length + ")", revTs: revTs, loadedZones: loadedZones };
          });
        });
      }).then(function (out) {
        mb.weeks = out.weeks;
        mb.sourceLabel = out.source;
        mb.wikiRevisionTs = out.revTs ? out.revTs.replace("T", " ").replace("Z", " UTC") : "";
        mb.lastFetched = new Date().toLocaleTimeString();
        mb.lastFetchedAt = Date.now();
        mb.loading = false;
        mb.progressMsg = "";
        mb.error = "";
        if (!mb.selectedWeek || 1 > mb.selectedWeek || mb.selectedWeek > 8) {
          mb.selectedWeek = getCurrentMbrpWeekNumber();
        }
        /* Only persist to IndexedDB cache when at least 15 maps loaded cleanly */
        var w1Count = Array.isArray(out.weeks[1]) ? out.weeks[1].length : 0;
        if (w1Count >= 15) {
          saveMbrpCacheDb({
            weeks: out.weeks,
            sourceLabel: out.source,
            wikiRevisionTs: mb.wikiRevisionTs,
            savedAt: Date.now()
          });
        }
        if (state.viewMode === "psna-page") renderMainStage();
        if (manualTrigger) showToast("Synced 8-week Map Bonus Reward profits (" + w1Count + " maps) with live TP prices!");
      }).catch(function (err) {
        mb.loading = false;
        mb.progressMsg = "";
        mb.error = "Unable to sync Map Bonus Reward profits (" + String(err && err.message ? err.message : err) + ").";
        if (state.viewMode === "psna-page") renderMainStage();
        if (manualTrigger) showToast(mb.error);
      });
    }

    function computeMbrpItemValuation(it, priceMode) {
      var id = Number(it && it.itemId || 0);
      var qty = Number(it && it.qty || 0);
      var meta = id > 0 ? (state.itemCatalog[id] || {}) : {};
      var tp = id > 0 ? state.tpPrices[id] : null;
      var sellUnit = tp && tp.sells ? Number(tp.sells.unit_price || 0) : 0;
      var buyUnit = tp && tp.buys ? Number(tp.buys.unit_price || 0) : 0;
      var flags = Array.isArray(meta.flags) ? meta.flags : [];
      var canVendor = flags.indexOf("NoSell") === -1;
      var vendorUnit = canVendor ? Number(meta.vendor_value || 0) : 0;

      var unitNet = 0;
      var sourceKind = "Unpriced";
      var tpRaw = priceMode === "buy" ? buyUnit : sellUnit;
      if (tpRaw > 0) {
        var tpNet = Math.round(tpRaw * 0.85);
        if (vendorUnit > tpNet) {
          unitNet = vendorUnit;
          sourceKind = "Vendor";
        } else {
          unitNet = tpNet;
          sourceKind = priceMode === "buy" ? "TP Buy (-15%)" : "TP Sell (-15%)";
        }
      } else if (vendorUnit > 0) {
        unitNet = vendorUnit;
        sourceKind = "Vendor";
      } else if (id > 0 && (flags.indexOf("AccountBound") !== -1 || flags.indexOf("SoulbindOnAcquire") !== -1 || meta.type === "Container")) {
        sourceKind = "Account Bound / Container";
      }

      return {
        itemId: id,
        name: meta.name || it.name || ("Item #" + id),
        icon: safeIconUrl(meta.icon),
        qty: qty,
        unitNet: unitNet,
        totalNet: unitNet * qty,
        sourceKind: sourceKind
      };
    }

    function computeRankedZonesForWeek(weekNum, priceMode) {
      var mb = state.mbrp;
      if (!mb.weeks || !Array.isArray(mb.weeks[weekNum])) return [];
      var rows = mb.weeks[weekNum].map(function (zEntry) {
        var valuedItems = (zEntry.items || []).map(function (it) { return computeMbrpItemValuation(it, priceMode); });
        valuedItems.sort(function (a, b) { return b.totalNet - a.totalNet; });
        var totalCopper = 0;
        var pricedItemsCount = 0;
        var unresolvedItemsCount = 0;
        for (var i = 0; valuedItems.length > i; i += 1) {
          totalCopper += valuedItems[i].totalNet;
          if (valuedItems[i].unitNet > 0) pricedItemsCount += 1;
          else if (!valuedItems[i].itemId) unresolvedItemsCount += 1;
        }
        var steps = Number(zEntry.stepsCount || 40);
        return {
          zone: zEntry.zone,
          week: weekNum,
          stepsCount: steps,
          totalCopper: totalCopper,
          perMatCopper: Math.round(totalCopper / Math.max(1, steps)),
          per1kKarmaCopper: Math.round((totalCopper / Math.max(1, steps)) / 5.25),
          pricedItemsCount: pricedItemsCount,
          unresolvedItemsCount: unresolvedItemsCount,
          items: valuedItems
        };
      });
      if (mb.sortMode === "zone") {
        rows.sort(function (a, b) { return a.zone.localeCompare(b.zone); });
      } else {
        rows.sort(function (a, b) { return b.totalCopper - a.totalCopper || a.zone.localeCompare(b.zone); });
      }
      return rows;
    }

    function updatePsnaLiveCountdownsInPlace() {
      if (state.viewMode !== "psna-page") return;
      var recipeEl = document.getElementById("psnaRecipeCountdown");
      var moveEl = document.getElementById("psnaMoveCountdown");
      var utcEl = document.getElementById("psnaUtcClock");
      var mbrpCdEl = document.getElementById("psnaMbrpCountdown");
      var riftCdEl = document.getElementById("psnaRiftCountdown");
      if (recipeEl) recipeEl.textContent = formatCountdownHms(getMsUntilUtcHour(0));
      if (moveEl) moveEl.textContent = formatCountdownHms(getMsUntilUtcHour(8));
      if (mbrpCdEl) mbrpCdEl.textContent = formatMbrpRotationCountdown(getMsUntilNextMbrpRotation());
      if (riftCdEl) {
        var riftNow = Date.now();
        if (Number(riftCdEl.getAttribute("data-rift-week")) !== getRiftWeekNumber(riftNow) ||
            Number(riftCdEl.getAttribute("data-mbrp-week")) !== getCurrentMbrpWeekNumber(riftNow)) {
          renderMainStage();
        } else {
          riftCdEl.textContent = formatMbrpRotationCountdown(getRiftWeekStart(riftNow) + WEEK_MS - riftNow);
        }
      }
      if (utcEl) {
        var now = new Date();
        utcEl.textContent = String(now.getUTCHours()).padStart(2, "0") + ":" + String(now.getUTCMinutes()).padStart(2, "0") + ":" + String(now.getUTCSeconds()).padStart(2, "0") + " UTC";
      }
    }

    function buildPsnaWaypointCopyText(mode) {
      var ps = state.psna;
      if (!ps.data || !ps.data.scheduleRows.length) return "";
      var activeDate = getPsnaActiveLocationDate();
      var row = ps.selectedDayKey === "live"
        ? resolvePsnaRowForDate(ps.data.scheduleRows, activeDate)
        : (ps.data.scheduleRows.find(function (r) { return r.dateKey === ps.selectedDayKey; }) || resolvePsnaRowForDate(ps.data.scheduleRows, activeDate));
      if (!row) return "";
      var visitedMap = getPsnaVisitedMapToday();
      var parts = [];
      row.locations.forEach(function (loc, idx) {
        if (mode === "remaining" && visitedMap[String(idx)]) return;
        var wp = loc.waypointChatlink || loc.wikiRowChatlink || "";
        if (!wp) return;
        var ag = ps.data.agents[idx];
        if (mode === "labeled" && ag) {
          parts.push((ag.region || ag.name) + ": " + wp);
        } else {
          parts.push(wp);
        }
      });
      return parts.join(mode === "labeled" ? " | " : " ");
    }

    function openPsnaSpotRecipeModal(agentIdx) {
      var ps = state.psna;
      if (!ps.data || !ps.data.agents || !ps.data.agents[agentIdx]) return;
      var ag = ps.data.agents[agentIdx];
      var spottedMap = getPsnaSpottedMapToday();
      var curRec = spottedMap[String(agentIdx)] || "";
      var optionsHtml = "\x3coption value=''>-- None / Clear Spotted Recipe --\x3c/option>" +
        (ps.data.recipes || []).slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).map(function (rc) {
          var tp = rc.itemId ? state.tpPrices[rc.itemId] : null;
          var sellNet = tp && tp.sells ? Math.round(Number(tp.sells.unit_price || 0) * 0.85) : 0;
          var suffix = rc.accountBound ? " [Account Bound]" : (sellNet > 0 ? (" [" + formatGold(sellNet) + " net]") : "");
          return "\x3coption value='" + escapeHtml(rc.name) + "'" + (curRec === rc.name ? " selected" : "") + ">" + escapeHtml(rc.name + suffix) + "\x3c/option>";
        }).join("");

      openModal("Log Today's Spotted Recipe — " + ag.name,
        "\x3cdiv style='display:flex;flex-direction:column;gap:10px'>" +
        "\x3cinput type='hidden' id='psnaSpotAgentIdx' value='" + Number(agentIdx) + "'/>" +
        "\x3cdiv class='sub'>ArenaNet's API does not publish daily PSNA recipe rolls. Log what \x3cstrong>" + escapeHtml(ag.name) + "\x3c/strong> (" + escapeHtml(ag.region) + ") is holding today so your card displays its live TP value and your Account Unlock status. Resets automatically at 00:00 UTC.\x3c/div>" +
        "\x3cselect class='select' id='psnaSpotRecipeSelect' style='width:100%'>" + optionsHtml + "\x3c/select>" +
        "\x3cdiv style='display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap'>" +
        "\x3ca class='ext-link' href='https://gw2timer.com/' target='_blank' rel='noopener noreferrer'>Check Crowdsourced Daily Stock on GW2Timer &nearr;\x3c/a>" +
        "\x3cdiv style='display:flex;gap:8px'>\x3cbutton type='button' class='btn' data-action='close-modal'>Cancel\x3c/button>" +
        "\x3cbutton type='button' class='btn btn-gold' data-action='psna-save-spotted'>Save for Today\x3c/button>\x3c/div>" +
        "\x3c/div>\x3c/div>");
    }

