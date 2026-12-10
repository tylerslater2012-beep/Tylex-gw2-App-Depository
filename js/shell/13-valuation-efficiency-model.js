/* ============================================================================
   Tylex' GW2 App Depository - shell part 13 of 44: valuation-efficiency-model
   Home audit strip, item valuation, gem prices, GW2Efficiency-style account value model, leaderboard sync.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 5279-5875.
   ============================================================================ */
    /* Resource Fact-Check & Auto-Audit Strip on Home */
    function renderResourceAuditStrip() {
      var checks = computeIntegrityChecks();
      var passCount = checks.filter(function (c) { return c.pass; }).length;
      var ra = state.resourceAudit;
      var apiCls = ra.gw2Api.status === "LIVE" ? "badge badge-ok" : "badge badge-lock";
      var wikiCls = ra.gw2Wiki.status === "LIVE" ? "badge badge-ok" : "badge badge-lock";
      var effCls = ra.gw2Eff.status === "LIVE" ? "badge badge-ok" : (ra.gw2Eff.status === "CORS-GATED" ? "badge badge-mod-lock" : "badge badge-lock");
      var cspCls = ra.cspCheck.pass ? "badge badge-ok" : "badge badge-lock";
      var scoreCls = passCount === checks.length ? "badge badge-ok" : "badge badge-pin";

      return "\x3csection class='audit-strip-card'>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px'>" +
        "\x3cdiv>\x3cstrong style='color:var(--sky);font-size:0.95rem'>Live Resource Fact-Check &amp; Auto-Audit (GW2 API • Wiki • GW2Efficiency)\x3c/strong>" +
        "\x3cdiv class='sub'>Auto-syncs every 1m (60s) • Last audit: " + escapeHtml(ra.lastChecked) + " • Shell " + escapeHtml(SHELL_VERSION) + "\x3c/div>\x3c/div>" +
        "\x3cdiv style='display:flex;gap:8px;flex-wrap:wrap'>" +
        "\x3cbutton type='button' class='btn btn-sky' data-action='run-fact-check'>" + (ra.running ? "Fact-Checking..." : "Fact-Check Now") + "\x3c/button>" +
        "\x3cbutton type='button' class='btn' data-action='open-audit-modal'>Open Audit &amp; Versions\x3c/button>\x3c/div>\x3c/div>" +
        "\x3cdiv class='audit-pill-row'>" +
        "\x3cspan class='" + apiCls + "'>GW2 API: " + escapeHtml(ra.gw2Api.status) + (ra.gw2Api.buildId ? (" #" + escapeHtml(ra.gw2Api.buildId)) : "") + (ra.gw2Api.gemToGold100 ? (" • 100g=" + escapeHtml(formatGold(ra.gw2Api.gemToGold100))) : "") + "\x3c/span>" +
        "\x3cspan class='" + wikiCls + "'>GW2 Wiki: " + escapeHtml(ra.gw2Wiki.status) + (ra.gw2Wiki.latestUpdate ? (" (" + escapeHtml(ra.gw2Wiki.latestUpdate.slice(0, 10)) + ")") : "") + "\x3c/span>" +
        "\x3cspan class='" + effCls + "'>GW2Efficiency: " + escapeHtml(ra.gw2Eff.status) + "\x3c/span>" +
        "\x3cspan class='" + cspCls + "'>CSP Modules 1–3: " + (ra.cspCheck.pass ? "VERIFIED" : "REVIEW") + "\x3c/span>" +
        "\x3cspan class='" + scoreCls + "'>Integrity Audit: " + passCount + "/" + checks.length + " PASS\x3c/span>" +
        "\x3c/div>\x3c/section>";
    }

    function calcItemValuationsForSlot(itemId, count) {
      var id = Number(itemId || 0);
      var qty = Number(count || 0);
      if (!id || 0 >= qty) return { value: 0, sell: 0, buy: 0, isGemstore: false };
      var meta = state.itemCatalog[id] || null;
      var tp = state.tpPrices[id] || state.unlockItemPrices[id] || null;
      var sellUnit = (tp && tp.sells && Number(tp.sells.unit_price || 0) > 0) ? Math.round(Number(tp.sells.unit_price) * 0.85) : 0;
      var buyUnit = (tp && tp.buys && Number(tp.buys.unit_price || 0) > 0) ? Math.round(Number(tp.buys.unit_price) * 0.85) : 0;
      var flags = (meta && Array.isArray(meta.flags)) ? meta.flags : [];
      var vendorUnit = (flags.indexOf("NoSell") === -1 && meta && Number(meta.vendor_value || 0) > 0) ? Number(meta.vendor_value) : 0;

      var gemUnit = 0;
      if (0 >= sellUnit && 0 >= buyUnit && 0 >= vendorUnit && meta && meta.name) {
        gemUnit = resolveWikiGemCopperByName(meta.name);
      }
      var bestLiquidUnit = Math.max(sellUnit, vendorUnit);
      var bestBuyUnit = Math.max(buyUnit, vendorUnit);
      /* GW2Efficiency uses sell listing price (or buy/vendor/live gem-store conversion fallback) for item value */
      var bestValUnit = sellUnit > 0 ? sellUnit : (buyUnit > 0 ? buyUnit : (vendorUnit > 0 ? vendorUnit : gemUnit));

      var isGemstore = false;
      if (meta) {
        var det = meta.details || {};
        if (meta.type === "Gizmo" || meta.type === "MiniPet" || meta.type === "Consumable") {
          if (flags.indexOf("AccountBound") !== -1 && (meta.rarity === "Rare" || meta.rarity === "Exotic" || meta.rarity === "Ascended")) {
            isGemstore = true;
          }
        }
        if (det.type === "ContractNpc" || det.type === "UnlimitedConsumable") isGemstore = true;
      }

      return {
        value: bestValUnit * qty,
        sell: bestLiquidUnit * qty,
        buy: bestBuyUnit * qty,
        isGemstore: isGemstore
      };
    }

    function getLiveCoinsPerGem() {
      var g100 = state.resourceAudit && state.resourceAudit.gw2Api ? Number(state.resourceAudit.gw2Api.gemToGold100 || 0) : 0;
      if (Number.isFinite(g100) && g100 > 0) return g100 / 100;
      var c1 = state.currenciesCatalog && state.currenciesCatalog[4] ? Number(state.currenciesCatalog[4].coins_per_gem || 0) : 0;
      if (Number.isFinite(c1) && c1 > 0) return c1;
      return 0;
    }

    function ensureWikiGemStorePrices() {
      if (state.wikiGemPricesLoaded) return Promise.resolve(state.wikiGemPrices);
      if (state.wikiGemPricesPromise) return state.wikiGemPricesPromise;
      var map = Object.create(null);
      function fetchGemPage(offset, guard) {
        if (guard >= 8) return Promise.resolve();
        var qStr = "[[Has gem cost::+]]|?Has gem cost|?Has canonical name|limit=500|offset=" + Number(offset || 0);
        var url = WIKI_API + "?action=ask&query=" + encodeURIComponent(qStr) + "&format=json&origin=*";
        return fetchWithTimeout(url, {}, 12000).then(function (r) {
          if (!r.ok) throw new Error("SMW Gem HTTP " + r.status);
          return r.json();
        }).then(function (j) {
          var resObj = j && j.query && j.query.results ? j.query.results : null;
          if (resObj && typeof resObj === "object") {
            Object.keys(resObj).forEach(function (pgTitle) {
              var entry = resObj[pgTitle] || {};
              var po = entry.printouts || {};
              var costs = Array.isArray(po["Has gem cost"]) ? po["Has gem cost"] : [];
              var gemVal = 0;
              for (var ci = 0; costs.length > ci; ci += 1) {
                var rawC = (costs[ci] && typeof costs[ci] === "object") ? (costs[ci].fulltext || costs[ci].raw || costs[ci].value || 0) : costs[ci];
                var nC = Number(String(rawC || "").replace(/[^0-9.]/g, ""));
                if (Number.isFinite(nC) && nC > 0 && (0 >= gemVal || gemVal > nC)) gemVal = nC;
              }
              if (0 >= gemVal) return;
              var names = [pgTitle];
              if (entry.fulltext) names.push(entry.fulltext);
              if (Array.isArray(po["Has canonical name"])) {
                po["Has canonical name"].forEach(function (cn) {
                  var s = (cn && typeof cn === "object") ? (cn.fulltext || cn.raw || "") : String(cn || "");
                  if (s) names.push(s);
                });
              }
              names.forEach(function (nm) {
                var k = normalizeItemLookupKey(nm);
                if (!k) return;
                if (!map[k] || map[k] > gemVal) map[k] = gemVal;
                var stripped = k.replace(/\s*\((?:skin|glider|outfit|mount|chair|novelty|finisher|mail carrier|mini|package|bundle)\)\s*$/i, "").trim();
                if (stripped && (!map[stripped] || map[stripped] > gemVal)) map[stripped] = gemVal;
              });
            });
          }
          var nextOff = j && Number(j["query-continue-offset"] || 0);
          if (Number.isFinite(nextOff) && nextOff > Number(offset || 0)) {
            return delayMs(70).then(function () { return fetchGemPage(nextOff, guard + 1); });
          }
        }).catch(function () {});
      }
      state.wikiGemPricesPromise = fetchGemPage(0, 0).then(function () {
        if (Object.keys(map).length > 0) {
          state.wikiGemPrices = map;
          state.wikiGemPricesLoaded = true;
        }
        state.wikiGemPricesPromise = null;
        return state.wikiGemPrices;
      }).catch(function () {
        state.wikiGemPricesPromise = null;
        return state.wikiGemPrices;
      });
      return state.wikiGemPricesPromise;
    }

    function resolveWikiGemCopperByName(nameStr) {
      var cpg = getLiveCoinsPerGem();
      if (0 >= cpg || !nameStr) return 0;
      var k = normalizeItemLookupKey(nameStr);
      if (!k) return 0;
      var gems = state.wikiGemPrices[k] ||
        state.wikiGemPrices[k + " skin"] ||
        state.wikiGemPrices[k + " glider"] ||
        state.wikiGemPrices[k + " outfit"] ||
        state.wikiGemPrices[k + " finisher"] ||
        state.wikiGemPrices[k + " mail carrier"] ||
        state.wikiGemPrices["mini " + k] ||
        state.wikiGemPrices["permanent " + k] ||
        0;
      return gems > 0 ? Math.round(gems * cpg) : 0;
    }

        function findMatchingItemCopperByName(nameStr) {
      var q = normalizeItemLookupKey(nameStr || "");
      if (!q || 3 > q.length) return 0;
      var best = 0;
      Object.keys(state.itemCatalog || {}).forEach(function (kId) {
        var m = state.itemCatalog[kId];
        if (!m || !m.name) return;
        var mn = normalizeItemLookupKey(m.name);
        if (mn === q || mn === ("mini " + q) || ("mini " + mn) === q || mn.indexOf(q) === 0 || q.indexOf(mn) === 0) {
          var idNum = Number(kId);
          var tp = state.tpPrices[idNum] || state.unlockItemPrices[idNum] || null;
          var v = 0;
          if (tp && tp.sells && Number(tp.sells.unit_price || 0) > 0) v = Number(tp.sells.unit_price);
          else if (tp && tp.buys && Number(tp.buys.unit_price || 0) > 0) v = Number(tp.buys.unit_price);
          else {
            var flags = Array.isArray(m.flags) ? m.flags : [];
            if (flags.indexOf("NoSell") === -1 && Number(m.vendor_value || 0) > 0) v = Number(m.vendor_value);
          }
          if (v > best) best = v;
        }
      });
      if (0 >= best && state.dwNameToIds && typeof state.dwNameToIds === "object") {
        var dwIds = state.dwNameToIds[q] || state.dwNameToIds["mini " + q] || null;
        if (Array.isArray(dwIds)) {
          for (var di = 0; dwIds.length > di; di += 1) {
            var did = Number(dwIds[di] || 0);
            var dtp = did > 0 ? (state.tpPrices[did] || state.unlockItemPrices[did] || null) : null;
            var dv = dtp && dtp.sells && Number(dtp.sells.unit_price || 0) > 0 ? Number(dtp.sells.unit_price) : (dtp && dtp.buys && Number(dtp.buys.unit_price || 0) > 0 ? Number(dtp.buys.unit_price) : 0);
            if (dv > best) best = dv;
          }
        }
      }
      return best;
    }

    function resolveLinkedItemCopper(itemId, fallbackName) {
      var id = Number(itemId || 0);
      var meta = id > 0 ? (state.itemCatalog[id] || null) : null;
      if (id > 0) {
        var tp = state.tpPrices[id] || state.unlockItemPrices[id] || null;
        if (tp && tp.sells && Number(tp.sells.unit_price || 0) > 0) {
          return Number(tp.sells.unit_price);
        }
        if (tp && tp.buys && Number(tp.buys.unit_price || 0) > 0) {
          return Number(tp.buys.unit_price);
        }
        var flags = (meta && Array.isArray(meta.flags)) ? meta.flags : [];
        if (meta && flags.indexOf("NoSell") === -1 && Number(meta.vendor_value || 0) > 0) {
          return Number(meta.vendor_value);
        }
      }
      var lookupName = fallbackName || (meta && meta.name ? meta.name : "");
      if (lookupName) {
        var byItem = findMatchingItemCopperByName(lookupName);
        if (byItem > 0) return byItem;
        var byGem = resolveWikiGemCopperByName(lookupName);
        if (byGem > 0) return byGem;
      }
      return 0;
    }

    function sumCatalogLinkedCopper(bucketKey, idsList) {
      var uCat = state.unlockCatalog[bucketKey] || {};
      var arr = Array.isArray(idsList) ? idsList : [];
      var sum = 0;
      for (var i = 0; arr.length > i; i += 1) {
        var idVal = rawIdVal(arr[i]);
        var meta = uCat[idVal] || uCat[String(idVal)] || null;
        if (!meta) continue;
        var bestC = 0;
        var linkId = Number(meta.unlock_item || meta.item_id || 0);
        if (linkId > 0) bestC = Math.max(bestC, resolveLinkedItemCopper(linkId, meta.name || ""));
        if (Array.isArray(meta.items)) {
          for (var j = 0; meta.items.length > j; j += 1) {
            var subIt = meta.items[j];
            var sId = Number((subIt && typeof subIt === "object") ? (subIt.id || subIt.item_id || 0) : (subIt || 0));
            if (sId > 0) bestC = Math.max(bestC, resolveLinkedItemCopper(sId, meta.name || ""));
          }
        }
        if (0 >= bestC && meta.name) {
          var nmClean = String(meta.name).trim();
          var variants = [nmClean];
          if (bucketKey === "dyes") {
            if (!/dye$/i.test(nmClean)) variants.push(nmClean + " Dye");
            variants.push("Unidentified Dye");
          } else if (bucketKey === "gliders") {
            if (!/glider$/i.test(nmClean)) variants.push(nmClean + " Glider");
          } else if (bucketKey === "finishers") {
            if (!/finisher$/i.test(nmClean)) variants.push(nmClean + " Finisher");
          } else if (bucketKey === "skiffs") {
            if (!/skiff/i.test(nmClean)) variants.push(nmClean + " Skiff");
          } else if (bucketKey === "homeNodes") {
            variants.push(nmClean.replace(/\s*node$/i, "") + " Node");
          }
          for (var vi = 0; variants.length > vi && 0 >= bestC; vi += 1) {
            bestC = Math.max(bestC, resolveLinkedItemCopper(0, variants[vi]));
          }
        }
        sum += bestC;
      }
      return sum;
    }

    function rawIdVal(x) {
      return typeof x === "string" ? x : Number(x || 0);
    }

    var __effModelCacheKey = "";
    var __effModelCacheVal = null;
    function computeGw2EfficiencyAccountModel() {
      var u0 = state.accountUnlocks || {};
      var effKey = [
        state.account ? (state.account.name || "1") : "0",
        state.lastSync || "",
        state.lastDeepSyncAt || 0,
        Object.keys(state.tpPrices || {}).length,
        Object.keys(state.itemCatalog || {}).length,
        Object.keys(state.recipesCatalog || {}).length,
        (state.bankItems || []).length,
        (state.sharedInventory || []).length,
        (state.materialItems || []).length,
        (state.characterInventories || []).length,
        (state.bltcCurrentSells || []).length,
        (state.bltcCurrentBuys || []).length,
        (state.deliveryItems || []).length,
        Number(state.deliveryCoins || 0),
        (state.legendaryArmory || []).length,
        (state.account && Array.isArray(state.account.skins)) ? state.account.skins.length : 0,
        (u0.dyes || []).length, (u0.minis || []).length, (u0.mounts || []).length,
        (u0.novelties || []).length, (u0.outfits || []).length, (u0.finishers || []).length,
        (u0.mailcarriers || []).length, (u0.homeNodes || []).length, (u0.gliders || []).length,
        (u0.skiffs || []).length, (u0.emotes || []).length, (u0.jadebots || []).length
      ].join("|");
      if (__effModelCacheVal && __effModelCacheKey === effKey) return __effModelCacheVal;
      var __effRes = (function () {

      var hasAcct = Boolean(state.account);
      var walletGold = Number(getWalletVal(1) || 0);

      var bankVal = 0, bankSell = 0, bankBuy = 0, bankGem = 0;
      (state.bankItems || []).forEach(function (s) {
        if (!s || !s.id) return;
        var v = calcItemValuationsForSlot(s.id, s.count || 1);
        bankVal += v.value; bankSell += v.sell; bankBuy += v.buy;
        if (v.isGemstore) bankGem += v.value;
      });

      var sharedVal = 0, sharedSell = 0, sharedBuy = 0, sharedGem = 0;
      (state.sharedInventory || []).forEach(function (s) {
        if (!s || !s.id) return;
        var v = calcItemValuationsForSlot(s.id, s.count || 1);
        sharedVal += v.value; sharedSell += v.sell; sharedBuy += v.buy;
        if (v.isGemstore) sharedGem += v.value;
      });

      var matVal = 0, matSell = 0, matBuy = 0, matGem = 0;
      (state.materialItems || []).forEach(function (m) {
        if (!m || !m.id || !m.count) return;
        var v = calcItemValuationsForSlot(m.id, m.count);
        matVal += v.value; matSell += v.sell; matBuy += v.buy;
        if (v.isGemstore) matGem += v.value;
      });

      var buyOrdersVal = 0, buyOrdersSell = 0, buyOrdersBuy = 0;
      (state.bltcCurrentBuys || []).forEach(function (bx) {
        if (!bx || !bx.item_id) return;
        var q = Number(bx.quantity || 1);
        var p = Number(bx.price || 0);
        var gross = p * q;
        buyOrdersVal += gross;
        buyOrdersSell += gross;
        buyOrdersBuy += gross;
      });

      var sellOrdersVal = 0, sellOrdersSell = 0, sellOrdersBuy = 0;
      (state.bltcCurrentSells || []).forEach(function (sx) {
        if (!sx || !sx.item_id) return;
        var q = Number(sx.quantity || 1);
        var p = Number(sx.price || 0);
        var gross = p * q;
        var netSell = Math.round(gross * 0.85);
        var tpItem = state.tpPrices[Number(sx.item_id)] || null;
        var instantBuyUnit = (tpItem && tpItem.buys && Number(tpItem.buys.unit_price || 0) > 0) ? Number(tpItem.buys.unit_price) : 0;
        var netBuy = instantBuyUnit > 0 ? Math.round(instantBuyUnit * 0.85) * q : 0;
        sellOrdersVal += gross;
        sellOrdersSell += netSell;
        sellOrdersBuy += netBuy;
      });

      var delivCoins = Number(state.deliveryCoins || 0);
      var delivItemsVal = 0, delivItemsSell = 0, delivItemsBuy = 0;
      (state.deliveryItems || []).forEach(function (di) {
        if (!di || !di.id) return;
        var v = calcItemValuationsForSlot(di.id, di.count || 1);
        delivItemsVal += v.value; delivItemsSell += v.sell; delivItemsBuy += v.buy;
      });
      var delivTotalVal = delivCoins + delivItemsVal;
      var delivTotalSell = delivCoins + delivItemsSell;
      var delivTotalBuy = delivCoins + delivItemsBuy;

      var armoryVal = 0, armoryGem = 0;
      (state.legendaryArmory || []).forEach(function (la) {
        if (!la || !la.id) return;
        var v = calcItemValuationsForSlot(la.id, la.count || 1);
        armoryVal += v.value;
        if (v.isGemstore) armoryGem += v.value;
      });

      var u = state.accountUnlocks || {};
      var unlockedSkinsCount = Array.isArray(state.account && state.account.skins) ? state.account.skins.length : 0;
      var unlockedDyesCount = Array.isArray(u.dyes) ? u.dyes.length : (Array.isArray(state.account && state.account.dyes) ? state.account.dyes.length : 0);
      var unlockedRecipesCount = state.accountRecipesLoaded ? Object.keys(state.accountRecipesMap || {}).length : 0;

      var skinsVal = 0;
      var invSkinsVal = 0;
      (state.account && Array.isArray(state.account.skins) ? state.account.skins : []).forEach(function (skId) {
        var idN = Number(skId || 0);
        var skObj = state.unlockCatalog.skins ? state.unlockCatalog.skins[idN] : null;
        var bestSk = 0;
        if (skObj && Array.isArray(skObj.items)) {
          for (var si = 0; skObj.items.length > si; si += 1) {
            bestSk = Math.max(bestSk, resolveLinkedItemCopper(skObj.items[si], skObj.name || ""));
          }
        }
        if (0 >= bestSk && skObj && skObj.name) {
          bestSk = Math.max(bestSk, resolveLinkedItemCopper(0, skObj.name));
        }
        skinsVal += bestSk;
      });
      (state.bankItems || []).concat(state.sharedInventory || []).forEach(function (sl) {
        if (!sl || !sl.id) return;
        var m = state.itemCatalog[sl.id];
        if (m && (m.type === "Weapon" || m.type === "Armor" || m.type === "Back")) {
          invSkinsVal += calcItemValuationsForSlot(sl.id, sl.count || 1).value;
        }
      });

      var dyesVal = sumCatalogLinkedCopper("dyes", u.dyes);
      var minisVal = sumCatalogLinkedCopper("minis", u.minis);
      var mountsVal = sumCatalogLinkedCopper("mounts", u.mounts) + sumCatalogLinkedCopper("mountSkins", u.mountSkins || []);
      var noveltiesVal = sumCatalogLinkedCopper("novelties", u.novelties);
      var outfitsVal = sumCatalogLinkedCopper("outfits", u.outfits);
      var finishersVal = sumCatalogLinkedCopper("finishers", u.finishers);
      var recipesVal = 0;
      Object.keys(state.accountRecipesMap || {}).forEach(function (rIdStr) {
        var rd = state.recipesCatalog[rIdStr];
        var outId = (rd && Number(rd.output_item_id || 0)) || 0;
        if (outId > 0) recipesVal += resolveLinkedItemCopper(outId);
      });
      var cpgLive = getLiveCoinsPerGem();
      var pvpHeroesVal = 0;
      var mailcarriersVal = sumCatalogLinkedCopper("mailcarriers", u.mailcarriers);
      var homeNodesVal = sumCatalogLinkedCopper("homeNodes", u.homeNodes);
      var homesteadDecorVal = 0;
      (state.homesteadDecorations || []).forEach(function (hd) {
        var hid = Number((hd && typeof hd === "object") ? (hd.id || 0) : hd);
        var hcnt = Number((hd && typeof hd === "object") ? (hd.count || 1) : 1);
        if (hid > 0) homesteadDecorVal += resolveLinkedItemCopper(hid) * Math.max(1, hcnt);
      });
      var homesteadGlyphsVal = 0;
      (state.homesteadGlyphs || []).forEach(function (hg) {
        var gid = Number((hg && typeof hg === "object") ? (hg.id || 0) : hg);
        if (gid > 0) homesteadGlyphsVal += resolveLinkedItemCopper(gid);
      });
      var glidersVal = sumCatalogLinkedCopper("gliders", u.gliders);
      var skiffsVal = sumCatalogLinkedCopper("skiffs", u.skiffs);
      var emotesVal = sumCatalogLinkedCopper("emotes", u.emotes);
      var jadebotsVal = sumCatalogLinkedCopper("jadebots", u.jadebots);
      var accountUpgradesVal = 0;
      if (state.account && cpgLive > 0) {
        var extraChars = Math.max(0, (state.characters || []).length - 5);
        var charSlotGems = state.wikiGemPrices["character slot expansion"] || 800;
        var extraBankTabs = Math.max(0, Math.floor((state.bankItems || []).length / 30) - 1);
        var bankTabGems = state.wikiGemPrices["bank tab expansion"] || 600;
        var sharedSlots = (state.sharedInventory || []).length;
        var sharedSlotGems = state.wikiGemPrices["shared inventory slot"] || 700;
        var extraMatExpanders = (state.materialItems || []).some(function (m) { return m && Number(m.count || 0) > 250; })
          ? Math.max(0, Math.ceil(Math.max.apply(null, [250].concat((state.materialItems || []).map(function (m) { return Number(m && m.count || 0); }))) / 250) - 1)
          : 0;
        var matExpGems = state.wikiGemPrices["storage expander"] || 800;
        var totalUpgradeGems = (extraChars * charSlotGems) + (extraBankTabs * bankTabGems) + (sharedSlots * sharedSlotGems) + (extraMatExpanders * matExpGems);
        accountUpgradesVal = Math.round(totalUpgradeGems * cpgLive);
      }

      var unlockedItemsVal = skinsVal + dyesVal + minisVal + mountsVal + noveltiesVal + outfitsVal +
        finishersVal + recipesVal + pvpHeroesVal + mailcarriersVal + homeNodesVal +
        homesteadDecorVal + homesteadGlyphsVal + glidersVal + skiffsVal + emotesVal +
        jadebotsVal + accountUpgradesVal;

      var charList = [];
      var totalAgeSec = 0;
      var totalDeaths = 0;
      var charTotalVal = 0, charTotalSell = 0, charTotalBuy = 0, charTotalGem = 0;

      (state.characterInventories || []).forEach(function (ch) {
        if (!ch) return;
        var ageS = Number(ch.age || 0);
        var dth = Number(ch.deaths || 0);
        totalAgeSec += ageS;
        totalDeaths += dth;

        var cVal = 0, cSell = 0, cBuy = 0, cGem = 0;
        (ch.bags || []).forEach(function (bg) {
          if (!bg) return;
          if (bg.id) {
            var bv = calcItemValuationsForSlot(bg.id, 1);
            cVal += bv.value; cSell += bv.sell; cBuy += bv.buy;
            if (bv.isGemstore) cGem += bv.value;
          }
          (bg.inventory || []).forEach(function (it) {
            if (!it || !it.id) return;
            var iv = calcItemValuationsForSlot(it.id, it.count || 1);
            cVal += iv.value; cSell += iv.sell; cBuy += iv.buy;
            if (iv.isGemstore) cGem += iv.value;
          });
        });
        var armorySet = Object.create(null);
        (state.legendaryArmory || []).forEach(function (la) { if (la && la.id) armorySet[Number(la.id)] = true; });
        var seenEqKeys = Object.create(null);
        (ch.equipment || []).forEach(function (eq) {
          if (!eq || !eq.id) return;
          if (eq.binding === "Character" || eq.binding === "Account") return;
          if (eq.location === "EquippedFromLegendaryArmory" || eq.location === "Armory" || eq.location === "LegendaryArmory" || armorySet[Number(eq.id)]) return;
          var eKey = String(eq.id) + ":" + String(eq.slot || "") + ":" + String(eq.location || "");
          if (seenEqKeys[eKey]) return;
          seenEqKeys[eKey] = true;
          var mEq = state.itemCatalog[Number(eq.id)] || null;
          var eqFlags = (mEq && Array.isArray(mEq.flags)) ? mEq.flags : [];
          if (eqFlags.indexOf("AccountBound") !== -1 || eqFlags.indexOf("SoulbindOnAcquire") !== -1 || mEq && mEq.rarity === "Legendary") return;
          var eqQty = Math.min(250, Math.max(1, Number(eq.count || 1)));
          var ev = calcItemValuationsForSlot(eq.id, eqQty);
          cVal += ev.value; cSell += ev.sell; cBuy += ev.buy;
          if (ev.isGemstore) cGem += ev.value;
        });

        charTotalVal += cVal; charTotalSell += cSell; charTotalBuy += cBuy; charTotalGem += cGem;
        charList.push({
          name: ch.name || "Character",
          level: Number(ch.level || 0),
          race: ch.race || "",
          profession: ch.profession || "",
          ageHours: Math.round(ageS / 3600),
          deaths: dth,
          value: cVal,
          sell: cSell,
          buy: cBuy
        });
      });

      var totalAccountVal = walletGold + bankVal + sharedVal + matVal + buyOrdersVal + sellOrdersVal + delivTotalVal + armoryVal + charTotalVal + unlockedItemsVal;
      var totalGemVal = bankGem + sharedGem + matGem + armoryGem + charTotalGem;
      var totalExclGemstore = Math.max(0, totalAccountVal - totalGemVal);
      var totalLiquidSell = walletGold + bankSell + sharedSell + matSell + buyOrdersSell + sellOrdersSell + delivTotalSell + charTotalSell;
      var totalLiquidBuy = walletGold + bankBuy + sharedBuy + matBuy + buyOrdersBuy + sellOrdersBuy + delivTotalBuy + charTotalBuy;
      var totalHours = totalAgeSec / 3600;
      var deathsPerHour = totalHours > 0 ? (totalDeaths / totalHours) : 0;

      return {
        hasAcct: hasAcct,
        wallet: { val: walletGold, sell: walletGold, buy: walletGold },
        bank: { val: bankVal, sell: bankSell, buy: bankBuy },
        shared: { val: sharedVal, sell: sharedSell, buy: sharedBuy },
        materials: { val: matVal, sell: matSell, buy: matBuy },
        tpBuys: { val: buyOrdersVal, sell: buyOrdersSell, buy: buyOrdersBuy },
        tpSells: { val: sellOrdersVal, sell: sellOrdersSell, buy: sellOrdersBuy },
        tpDelivery: { val: delivTotalVal, sell: delivTotalSell, buy: delivTotalBuy },
        armory: { val: armoryVal, sell: 0, buy: 0 },
        unlocks: {
          val: unlockedItemsVal,
          skins: unlockedSkinsCount,
          skinsVal: skinsVal,
          invSkinsVal: invSkinsVal,
          dyes: unlockedDyesCount,
          dyesVal: dyesVal,
          minis: (u.minis || []).length,
          minisVal: minisVal,
          mounts: (u.mounts || []).length,
          mountsVal: mountsVal,
          novelties: (u.novelties || []).length,
          noveltiesVal: noveltiesVal,
          outfits: (u.outfits || []).length,
          outfitsVal: outfitsVal,
          finishers: (u.finishers || []).length,
          finishersVal: finishersVal,
          recipes: unlockedRecipesCount,
          recipesVal: recipesVal,
          pvpHeroesVal: pvpHeroesVal,
          mailcarriers: (u.mailcarriers || []).length,
          mailcarriersVal: mailcarriersVal,
          homeNodes: (u.homeNodes || []).length,
          homeNodesVal: homeNodesVal,
          homesteadDecorVal: homesteadDecorVal,
          homesteadGlyphsVal: homesteadGlyphsVal,
          gliders: (u.gliders || []).length,
          glidersVal: glidersVal,
          skiffs: (u.skiffs || []).length,
          skiffsVal: skiffsVal,
          emotes: (u.emotes || []).length,
          emotesVal: emotesVal,
          jadebots: (u.jadebots || []).length,
          jadebotsVal: jadebotsVal,
          accountUpgradesVal: accountUpgradesVal
        },
        characters: charList,
        totalHours: Math.round(totalHours),
        totalDeaths: totalDeaths,
        deathsPerHour: deathsPerHour,
        totalAccountVal: totalAccountVal,
        totalExclGemstore: totalExclGemstore,
        totalLiquidSell: totalLiquidSell,
        totalLiquidBuy: totalLiquidBuy
      };
          })();
      __effModelCacheKey = effKey;
      __effModelCacheVal = __effRes;
      return __effRes;
    }

    function syncGw2EfficiencyLeaderboard(manualTrigger) {
      var lb = state.effLeaderboard;
      lb.lastChecked = new Date().toLocaleTimeString();
      var acctName = currentAccountLower();
      var probeUrl = acctName
        ? ("https://gw2efficiency.com/account/overview?account=" + encodeURIComponent(acctName))
        : "https://gw2efficiency.com/account/overview";
      return fetchWithTimeout(probeUrl, {}, 7000).then(function (r) {
        if (r.ok) {
          lb.status = "LIVE";
          lb.note = "GW2Efficiency account endpoint reachable (HTTP " + r.status + ") • Direct leaderboard link ready";
        } else {
          lb.status = "CORS-GATED";
          lb.note = "GW2Efficiency leaderboard requires browser session/CORS; live account gold & asset totals synced via GW2 API";
        }
        if (state.viewMode === "home" || state.viewMode === "item-search-page") renderMainStage();
        if (manualTrigger) showToast("Leaderboard check: " + lb.note);
      }).catch(function () {
        lb.status = "CORS-GATED";
        lb.note = "Browser CORS restricts direct GW2Efficiency leaderboard scrape; live GW2 API asset & liquid gold totals calculated from synced data";
        if (state.viewMode === "home" || state.viewMode === "item-search-page") renderMainStage();
        if (manualTrigger) showToast(lb.note);
      });
    }

    
