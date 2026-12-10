/* ============================================================================
   Tylex' GW2 App Depository - shell part 11 of 44: account-inventory
   Account item aggregation, sorting and achievement point summary (data for the API Explorer).
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 4310-4828.
   ============================================================================ */
    /* Account Aggregation & Categorization for GW2Efficiency-style API Explorer (All Game Storage & Containers) */
    var API_RARITY_RANK = { Legendary: 8, Ascended: 7, Exotic: 6, Rare: 5, Masterwork: 4, Fine: 3, Basic: 2, Junk: 1 };
    var API_CATEGORY_ORDER = {
      "Crafting Materials": 1,
      "Consumables & Food": 2,
      "Containers & Bags": 3,
      "Weapons": 4,
      "Armor & Backpieces": 5,
      "Trinkets": 6,
      "Upgrades, Runes & Infusions": 7,
      "Tools, Relics & Gizmos": 8,
      "Trophies, Minis & Misc": 9,
      "Other / Uncategorized": 10
    };
    var API_STORAGE_TABS = [
      { key: "all", label: "All Storage" },
      { key: "shared", label: "Shared Inventory" },
      { key: "bank", label: "Account Bank" },
      { key: "materials", label: "Material Storage" },
      { key: "characters", label: "Character Bags" },
      { key: "equipment", label: "Equipped Gear" },
      { key: "delivery", label: "Black Lion TC" },
      { key: "armory", label: "Legendary Armory" }
    ];

    function mapItemMetaToCategory(meta, materialCatId, activeLocTab) {
      if (activeLocTab === "materials" && materialCatId && state.materialCategories[materialCatId]) {
        var mc = state.materialCategories[materialCatId];
        return {
          key: "matcat:" + materialCatId,
          label: mc.name || ("Material Category #" + materialCatId),
          order: Number(mc.order || 500)
        };
      }
      var t = meta && meta.type ? String(meta.type) : "";
      var label = "Other / Uncategorized";
      if (t === "CraftingMaterial") label = "Crafting Materials";
      else if (t === "Consumable") label = "Consumables & Food";
      else if (t === "Container" || t === "Bag") label = "Containers & Bags";
      else if (t === "Weapon") label = "Weapons";
      else if (t === "Armor" || t === "Back") label = "Armor & Backpieces";
      else if (t === "Trinket") label = "Trinkets";
      else if (t === "UpgradeComponent") label = "Upgrades, Runes & Infusions";
      else if (t === "Gathering" || t === "Tool" || t === "Gizmo" || t === "JadeTechModule" || t === "PowerCore" || t === "Relic") label = "Tools, Relics & Gizmos";
      else if (t === "Trophy" || t === "Junk" || t === "Key" || t === "MiniPet" || t === "Trait" || t === "CraftingRecipe") label = "Trophies, Minis & Misc";
      else if (t) label = t;
      return {
        key: "cat:" + label,
        label: label,
        order: Object.prototype.hasOwnProperty.call(API_CATEGORY_ORDER, label) ? API_CATEGORY_ORDER[label] : 50
      };
    }

    function isApiItemCategoryCollapsed(catKey, totalRowsCount) {
      if (Object.prototype.hasOwnProperty.call(state.apiItemsCatToggles, catKey)) {
        return Boolean(state.apiItemsCatToggles[catKey]);
      }
      if (state.apiItemsDefaultCollapsed) return true;
      if (!state.itemSearch && Number(totalRowsCount || 0) > 120) return true;
      return false;
    }

    
    var __invCacheKey = "";
    var __invCacheGrouped = null;
    function invalidateAccountInventoryCache() {
      __invCacheKey = "";
      __invCacheGrouped = null;
    }

    function buildAccountInventoryIndex() {
      var curKey = String(state.lastDeepSyncAt || 0) + '|' + String((state.bankItems || []).length) + '|' + String((state.materialItems || []).length) + '|' + String((state.characterInventories || []).length) + '|' + String((state.bltcCurrentSells || []).length) + '|' + String(Number(state.deliveryCoins || 0));
      if (__invCacheGrouped && __invCacheKey === curKey) return __invCacheGrouped;

      var grouped = Object.create(null);
      var hasArmory = Array.isArray(state.legendaryArmory) && state.legendaryArmory.length > 0;

      function addEntry(itemId, count, locationLabel, sourceType, containerGroupKey, containerGroupLabel, containerOrder, materialCatId) {
        var id = Number(itemId || 0), qty = Number(count || 0);
        if (!id || 0 >= qty) return;
        if (!grouped[id]) {
          grouped[id] = {
            id: id,
            totalQty: 0,
            locations: Object.create(null),
            sourceTypes: Object.create(null),
            sourceQty: Object.create(null),
            sourceLocations: Object.create(null),
            containers: Object.create(null),
            materialCatId: 0
          };
        }
        var g = grouped[id];
        g.totalQty += qty;
        g.locations[locationLabel] = (g.locations[locationLabel] || 0) + qty;
        g.sourceTypes[sourceType] = true;
        g.sourceQty[sourceType] = (g.sourceQty[sourceType] || 0) + qty;
        if (!g.sourceLocations[sourceType]) g.sourceLocations[sourceType] = Object.create(null);
        g.sourceLocations[sourceType][locationLabel] = (g.sourceLocations[sourceType][locationLabel] || 0) + qty;
        if (!g.containers[containerGroupKey]) {
          g.containers[containerGroupKey] = {
            key: containerGroupKey,
            label: containerGroupLabel,
            order: containerOrder,
            sourceType: sourceType,
            qty: 0
          };
        }
        g.containers[containerGroupKey].qty += qty;
        if (materialCatId && !g.materialCatId) g.materialCatId = Number(materialCatId);
      }

      /* 1. Shared Inventory Slots */
      (state.sharedInventory || []).forEach(function (slot) {
        if (slot && slot.id) addEntry(slot.id, slot.count || 1, "Shared Inventory", "shared", "cont:shared", "Shared Inventory Slots", 1, 0);
      });

      /* 2. Account Bank */
      (state.bankItems || []).forEach(function (slot) {
        if (slot && slot.id) addEntry(slot.id, slot.count || 1, "Account Bank", "bank", "cont:bank", "Account Bank", 2, 0);
      });

      /* 3. Material Storage */
      (state.materialItems || []).forEach(function (mat) {
        if (mat && mat.id && mat.count) {
          var mcObj = mat.category ? state.materialCategories[mat.category] : null;
          var locLbl = mcObj && mcObj.name ? ("Material Storage (" + mcObj.name + ")") : "Material Storage";
          addEntry(mat.id, mat.count, locLbl, "materials", "cont:materials", "Material Storage", 3, mat.category || 0);
        }
      });

      /* 4. Black Lion TC — Awaiting Collection (Delivery Box: Money + Items) */
      if (Number(state.deliveryCoins || 0) > 0) {
        addEntry(-1, 1, "BLTC Awaiting Collection (Coins)", "delivery", "cont:bltc-delivery", "BLTC — Awaiting Collection (Delivery Box)", 4, 0);
      }
      (state.deliveryItems || []).forEach(function (it) {
        if (it && it.id) addEntry(it.id, it.count || 1, "BLTC Awaiting Collection", "delivery", "cont:bltc-delivery", "BLTC — Awaiting Collection (Delivery Box)", 4, 0);
      });

      /* 4b. Black Lion TC — Currently Selling (Active Sell Listings) */
      (state.bltcCurrentSells || []).forEach(function (tx) {
        if (tx && tx.item_id) {
          var txQty = Number(tx.quantity || 1);
          var txPrice = Number(tx.price || 0);
          var lbl = "BLTC Selling" + (txPrice > 0 ? (" @ " + formatGold(txPrice)) : "");
          addEntry(tx.item_id, txQty, lbl, "delivery", "cont:bltc-selling", "BLTC — Currently Selling (Active Listings)", 5, 0);
          var gRef = grouped[Number(tx.item_id)];
          if (gRef) {
            gRef.bltcListedQty = (gRef.bltcListedQty || 0) + txQty;
            gRef.bltcListedGross = (gRef.bltcListedGross || 0) + (txPrice * txQty);
            if (txPrice > 0 && (!gRef.bltcMinListedPrice || gRef.bltcMinListedPrice > txPrice)) {
              gRef.bltcMinListedPrice = txPrice;
            }
          }
        }
      });

      /* 5. Legendary Armory */
      (state.legendaryArmory || []).forEach(function (la) {
        if (la && la.id) addEntry(la.id, la.count || 1, "Legendary Armory", "armory", "cont:armory", "Legendary Armory", 6, 0);
      });

      /* 6 & 7. Character Bags, Equipped Bag Containers & Equipped Gear */
      (state.characterInventories || []).forEach(function (ch, chIdx) {
        var chName = ch && ch.name ? ch.name : ("Character #" + (chIdx + 1));
        (ch && ch.bags ? ch.bags : []).forEach(function (bag) {
          if (!bag) return;
          if (bag.id) {
            addEntry(bag.id, 1, chName + " (Equipped Bag)", "characters", "cont:char-bag:" + chName, chName + " — Bags & Inventory", 20 + chIdx, 0);
          }
          (bag.inventory || []).forEach(function (it) {
            if (it && it.id) {
              addEntry(it.id, it.count || 1, chName + " (Bag)", "characters", "cont:char-bag:" + chName, chName + " — Bags & Inventory", 20 + chIdx, 0);
            }
          });
        });

        var seenEquipTabs = Object.create(null);
        (ch && ch.equipment ? ch.equipment : []).forEach(function (eq) {
          if (!eq || !eq.id) return;
          if (hasArmory && eq.location === "EquippedFromLegendaryArmory") return;
          var slotLbl = eq.slot ? String(eq.slot) : "Gear";
          var dedupeK = String(eq.id) + ":" + slotLbl + ":" + String(eq.location || "");
          if (seenEquipTabs[dedupeK]) return;
          seenEquipTabs[dedupeK] = true;
          addEntry(eq.id, eq.count || 1, chName + " (Equipped: " + slotLbl + ")", "equipment", "cont:char-eq:" + chName, chName + " — Equipped Gear", 200 + chIdx, 0);
        });
      });

      __invCacheKey = curKey;
      __invCacheGrouped = grouped;
      return grouped;
    }

    function applyApiSortMode(nextMode) {
      var m = nextMode || "value";
      var defaultDirs = { name: "asc", location: "asc", value: "desc", qty: "desc", rarity: "desc", sell: "desc" };
      if (state.itemSortBy === m) {
        state.itemSortDir = (state.itemSortDir === "asc") ? "desc" : "asc";
      } else {
        state.itemSortBy = m;
        state.itemSortDir = defaultDirs[m] || "desc";
      }
      renderMainStage();
    }

    function resetApiItemsDefault() {
      state.itemSortBy = "value";
      state.itemSortDir = "desc";
      state.itemHideZeroVal = false;
      state.itemPricedOnly = false;
      state.itemExoticPlusOnly = false;
      state.itemMultiLocOnly = false;
      state.itemBltcOnly = false;
      renderMainStage();
    }

    function sortApiItemRows(rows, sortMode, sortDir) {
      var mode = sortMode || "value";
      var dir = (sortDir === "asc" || sortDir === "desc")
        ? sortDir
        : ((mode === "name" || mode === "location") ? "asc" : "desc");
      var mult = dir === "asc" ? -1 : 1;
      rows.sort(function (a, b) {
        var cmp = 0;
        if (mode === "qty") {
          cmp = (b.totalQty - a.totalQty) * mult || (b.estNetTotal - a.estNetTotal) * mult;
        } else if (mode === "name") {
          cmp = a.name.localeCompare(b.name) * (dir === "asc" ? 1 : -1);
        } else if (mode === "location") {
          var la = String(a.allLocationsText || a.locationsText || "");
          var lb = String(b.allLocationsText || b.locationsText || "");
          cmp = la.localeCompare(lb) * (dir === "asc" ? 1 : -1);
        } else if (mode === "sell") {
          cmp = ((b.unitSell || 0) - (a.unitSell || 0)) * mult || (b.estNetTotal - a.estNetTotal) * mult;
        } else if (mode === "rarity") {
          var ra = API_RARITY_RANK[a.rarity] || 0;
          var rb = API_RARITY_RANK[b.rarity] || 0;
          cmp = (rb - ra) * mult || (b.estNetTotal - a.estNetTotal) * mult;
        } else {
          cmp = (b.estNetTotal - a.estNetTotal) * mult || (b.totalQty - a.totalQty) * mult;
        }
        return cmp || a.name.localeCompare(b.name);
      });
      return rows;
    }

    var __aggItemsCacheKey = "";
    var __aggItemsCacheRows = null;
    function buildAggregatedAccountItems(opts) {
      var cfg = opts || {};
      var aggKey = [
        cfg.ignoreFilters ? "1" : "0",
        state.lastDeepSyncAt || 0,
        Object.keys(state.tpPrices || {}).length,
        Object.keys(state.itemCatalog || {}).length,
        cfg.ignoreFilters ? "" : (state.itemSearch || ""),
        cfg.ignoreFilters ? "all" : (state.itemLocationFilter || "all"),
        cfg.ignoreFilters ? "value" : (state.itemSortBy || "value"),
        cfg.ignoreFilters ? "desc" : (state.itemSortDir || "desc"),
        cfg.ignoreFilters ? "0" : (state.itemHideZeroVal ? "1" : "0"),
        cfg.ignoreFilters ? "0" : (state.itemPricedOnly ? "1" : "0"),
        cfg.ignoreFilters ? "0" : (state.itemExoticPlusOnly ? "1" : "0"),
        cfg.ignoreFilters ? "0" : (state.itemMultiLocOnly ? "1" : "0"),
        cfg.ignoreFilters ? "0" : (state.itemBltcOnly ? "1" : "0")
      ].join("|");
      if (__aggItemsCacheRows && __aggItemsCacheKey === aggKey) return __aggItemsCacheRows;
      var __aggOut = (function () {

      var cfg = opts || {};
      var grouped = buildAccountInventoryIndex();
      var q = cfg.ignoreFilters ? "" : (state.itemSearch || "").trim().toLowerCase();
      var locFilter = cfg.ignoreFilters ? "all" : (state.itemLocationFilter || "all");
      var sortMode = cfg.ignoreFilters ? "value" : (state.itemSortBy || "value");
      var rows = [];

      Object.keys(grouped).forEach(function (idStr) {
        var gObj = grouped[idStr];
        if (locFilter !== "all" && !gObj.sourceTypes[locFilter]) return;
        var isCoinEntry = gObj.id === -1;
        var coinMeta = isCoinEntry ? (state.currenciesCatalog[1] || {}) : null;
        var meta = isCoinEntry ? { name: "Coins Awaiting Collection (BLTC)", rarity: "Basic", icon: coinMeta.icon || "" } : (state.itemCatalog[gObj.id] || {});
        var name = meta.name || ("Item #" + gObj.id);
        var rarity = meta.rarity || "Basic";
        var catInfo = isCoinEntry
          ? { key: "cat:Currency / Coins", label: "Currency / Coins", order: 0 }
          : mapItemMetaToCategory(meta, gObj.materialCatId, locFilter);
        var locMap = (locFilter !== "all" && gObj.sourceLocations[locFilter]) ? gObj.sourceLocations[locFilter] : gObj.locations;
        var allLocationsText = Object.keys(gObj.locations).map(function (k) { return k + " (" + gObj.locations[k] + ")"; }).join(", ");
        var activeLocationsText = Object.keys(locMap).map(function (k) { return k + " (" + locMap[k] + ")"; }).join(", ");

        if (q) {
          var hitName = name.toLowerCase().indexOf(q) !== -1;
          var hitId = String(gObj.id).indexOf(q) !== -1;
          var hitCat = catInfo.label.toLowerCase().indexOf(q) !== -1;
          var hitRar = rarity.toLowerCase().indexOf(q) !== -1;
          var hitLoc = allLocationsText.toLowerCase().indexOf(q) !== -1;
          if (!hitName && !hitId && !hitCat && !hitRar && !hitLoc) return;
        }

        var displayQty = (locFilter !== "all" && gObj.sourceQty[locFilter]) ? gObj.sourceQty[locFilter] : gObj.totalQty;
        var tp = isCoinEntry ? null : state.tpPrices[gObj.id];
        var sellUnit = isCoinEntry ? Number(state.deliveryCoins || 0) : (tp && tp.sells ? Number(tp.sells.unit_price || 0) : 0);
        if (!isCoinEntry && 0 >= sellUnit && gObj.bltcListedQty > 0 && gObj.bltcListedGross > 0) {
          sellUnit = Math.round(gObj.bltcListedGross / gObj.bltcListedQty);
        }
        var netUnit = isCoinEntry ? Number(state.deliveryCoins || 0) : (sellUnit > 0 ? Math.round(sellUnit * 0.85) : 0);

        var liveTpSell = (!isCoinEntry && tp && tp.sells) ? Number(tp.sells.unit_price || 0) : 0;
        var bltcListedQty = Number(gObj.bltcListedQty || 0);
        var bltcListedPrice = bltcListedQty > 0
          ? (Number(gObj.bltcMinListedPrice || 0) || Math.round(Number(gObj.bltcListedGross || 0) / bltcListedQty))
          : 0;
        var bltcStatus = "";
        var bltcStatusKind = "none";
        if (bltcListedQty > 0) {
          if (liveTpSell > 0 && bltcListedPrice > 0) {
            if (bltcListedPrice > liveTpSell) {
              bltcStatus = "UNDERCUT (+" + formatGold(bltcListedPrice - liveTpSell) + ")";
              bltcStatusKind = "undercut";
            } else {
              bltcStatus = "LOWEST PRICE";
              bltcStatusKind = "lowest";
            }
          } else {
            bltcStatus = "LISTED";
            bltcStatusKind = "listed";
          }
        } else if (isCoinEntry || (gObj.sourceTypes && gObj.sourceTypes.delivery)) {
          bltcStatus = "AWAITING COLLECTION";
          bltcStatusKind = "delivery";
        }

        var estNetRow = netUnit * displayQty;
        var locCountRow = Object.keys(gObj.locations || {}).length;
        var rarRankRow = API_RARITY_RANK[rarity] || 0;
        if (!cfg.ignoreFilters) {
          if (state.itemHideZeroVal && 0 >= estNetRow && 0 >= sellUnit) return;
          if (state.itemPricedOnly && 0 >= sellUnit && 0 >= estNetRow) return;
          if (state.itemExoticPlusOnly && rarRankRow >= 0 && 6 > rarRankRow) return;
          if (state.itemMultiLocOnly && locCountRow >= 0 && 2 > locCountRow) return;
          if (state.itemBltcOnly && 0 >= bltcListedQty && !gObj.sourceTypes.delivery) return;
        }

        rows.push({
          id: gObj.id,
          name: name,
          rarity: rarity,
          itemType: meta.type || "",
          catKey: catInfo.key,
          catLabel: catInfo.label,
          catOrder: catInfo.order,
          icon: safeIconUrl(meta.icon),
          totalQty: displayQty,
          accountTotalQty: gObj.totalQty,
          locationsText: activeLocationsText,
          allLocationsText: allLocationsText,
          locCount: locCountRow,
          sourceTypes: gObj.sourceTypes,
          containers: gObj.containers,
          unitSell: sellUnit,
          netUnit: netUnit,
          estNetTotal: estNetRow,
          bltcListedQty: bltcListedQty,
          bltcListedPrice: bltcListedPrice,
          bltcStatus: bltcStatus,
          bltcStatusKind: bltcStatusKind
        });
      });

      return sortApiItemRows(rows, sortMode, cfg.ignoreFilters ? "desc" : state.itemSortDir);
          })();
      __aggItemsCacheKey = aggKey;
      __aggItemsCacheRows = __aggOut;
      return __aggOut;
    }

    function computeApiStorageCountsForSearch(searchStr) {
      var grouped = buildAccountInventoryIndex();
      var q = String(searchStr || "").trim().toLowerCase();
      var counts = { all: 0, shared: 0, bank: 0, materials: 0, characters: 0, equipment: 0, delivery: 0, armory: 0 };

      Object.keys(grouped).forEach(function (idStr) {
        var gObj = grouped[idStr];
        if (q) {
          var isCoinEntry = gObj.id === -1;
          var meta = isCoinEntry ? { name: "Coins Awaiting Collection (BLTC)", rarity: "Basic" } : (state.itemCatalog[gObj.id] || {});
          var name = (meta.name || ("Item #" + gObj.id)).toLowerCase();
          var rarity = (meta.rarity || "Basic").toLowerCase();
          var catLbl = mapItemMetaToCategory(meta, gObj.materialCatId, "all").label.toLowerCase();
          var locTxt = Object.keys(gObj.locations).join(" ").toLowerCase();
          if (name.indexOf(q) === -1 && String(gObj.id).indexOf(q) === -1 && rarity.indexOf(q) === -1 && catLbl.indexOf(q) === -1 && locTxt.indexOf(q) === -1) {
            return;
          }
        }
        counts.all += 1;
        Object.keys(gObj.sourceTypes).forEach(function (st) {
          if (Object.prototype.hasOwnProperty.call(counts, st)) counts[st] += 1;
        });
      });
      return counts;
    }

    function groupApiItemRows(rows, groupBy, locFilter, sortMode) {
      var buckets = Object.create(null);

      if (groupBy === "container") {
        rows.forEach(function (r) {
          var contKeys = Object.keys(r.containers || {});
          contKeys.forEach(function (ck) {
            var cInfo = r.containers[ck];
            if (!cInfo) return;
            if (locFilter !== "all" && cInfo.sourceType !== locFilter) return;
            if (!buckets[ck]) {
              buckets[ck] = { key: ck, label: cInfo.label, order: cInfo.order, totalQty: 0, totalNet: 0, rows: [] };
            }
            var isSellingCont = ck === "cont:bltc-selling";
            var contQty = isSellingCont && r.bltcListedQty > 0 ? r.bltcListedQty : cInfo.qty;
            var contNet = isSellingCont && r.bltcListedPrice > 0
              ? (Math.round(r.bltcListedPrice * 0.85) * contQty)
              : (r.netUnit * contQty);
            var rowCopy = Object.assign({}, r, {
              totalQty: contQty,
              estNetTotal: contNet
            });
            buckets[ck].rows.push(rowCopy);
            buckets[ck].totalQty += cInfo.qty;
            buckets[ck].totalNet += rowCopy.estNetTotal;
          });
        });
      } else {
        rows.forEach(function (r) {
          var ck = r.catKey || ("cat:" + r.catLabel);
          if (!buckets[ck]) {
            buckets[ck] = { key: ck, label: r.catLabel, order: r.catOrder, totalQty: 0, totalNet: 0, rows: [] };
          }
          buckets[ck].rows.push(r);
          buckets[ck].totalQty += r.totalQty;
          buckets[ck].totalNet += r.estNetTotal;
        });
      }

      var groups = Object.keys(buckets).map(function (k) {
        var g = buckets[k];
        sortApiItemRows(g.rows, sortMode, state.itemSortDir);
        return g;
      });
      groups.sort(function (a, b) {
        if (a.order !== b.order) return a.order - b.order;
        return a.label.localeCompare(b.label);
      });
      return groups;
    }

    function computeSingleAchievementEarnedAp(a, cat) {
      if (!a || !cat || !Array.isArray(cat.tiers) || cat.tiers.length === 0) return 0;
      var flags = Array.isArray(cat.flags) ? cat.flags : [];
      var isNonPermReset = (flags.indexOf("Daily") !== -1 || flags.indexOf("Monthly") !== -1) && flags.indexOf("Permanent") === -1;
      if (isNonPermReset) return 0;

      var allTierPts = 0;
      var currentCyclePts = 0;
      var curProg = (a.current !== undefined && a.current !== null)
        ? Number(a.current)
        : (Array.isArray(a.bits) ? a.bits.length : 0);
      if (!Number.isFinite(curProg)) curProg = 0;
      for (var t = 0; cat.tiers.length > t; t += 1) {
        var tier = cat.tiers[t] || {};
        var tPts = Number(tier.points || 0);
        var tReq = Number(tier.count || 0);
        allTierPts += tPts;
        if (curProg >= tReq && tReq > 0) currentCyclePts += tPts;
      }

      var repeated = Number(a.repeated || 0);
      var pts = 0;
      if (repeated > 0) {
        if (a.done && currentCyclePts >= allTierPts) {
          pts = repeated * allTierPts;
        } else {
          pts = (repeated * allTierPts) + currentCyclePts;
        }
      } else if (a.done) {
        pts = allTierPts;
      } else {
        pts = currentCyclePts;
      }

      var cap = Number(cat.point_cap);
      if (Number.isFinite(cap) && cap > 0 && pts > cap) pts = cap;
      return pts;
    }

    function computeAchievementPointsSummary() {
      var totalEarned = 0, completedCount = 0, inProgressCount = 0, hydratedCount = 0;
      (state.accountAchievements || []).forEach(function (a) {
        if (!a) return;
        var cat = state.achievementsCatalog[a.id];
        if (cat) hydratedCount += 1;
        totalEarned += computeSingleAchievementEarnedAp(a, cat);
        if (a.done) completedCount += 1; else inProgressCount += 1;
      });
      var dailyAp = state.account && state.account.daily_ap ? Number(state.account.daily_ap) : 0;
      var monthlyAp = state.account && state.account.monthly_ap ? Number(state.account.monthly_ap) : 0;
      var dailyMonthlyCapped = Math.min(15000, dailyAp + monthlyAp);
      return {
        totalEarned: totalEarned + dailyMonthlyCapped,
        trackedAchPts: totalEarned,
        dailyAp: dailyAp,
        monthlyAp: monthlyAp,
        dailyMonthlyCapped: dailyMonthlyCapped,
        completedCount: completedCount,
        inProgressCount: inProgressCount,
        hydratedCount: hydratedCount,
        totalAccountAch: (state.accountAchievements || []).length,
        unlistedCount: Math.max(0, (state.accountAchievements || []).length - hydratedCount)
      };
    }

