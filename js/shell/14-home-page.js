/* ============================================================================
   Tylex' GW2 App Depository - shell part 14 of 44: home-page
   Depository Home page: reset clocks, Wizard's Vault, daily strip, account value section, vault section.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 5876-6623.
   ============================================================================ */
    /* =========================================================================
       DEPOSITORY HOME QoL SUITE (Reset Banner, Value Delta, Category Drawers,
       Wizard's Vault & Daily Crafting Cooldowns, BLTC Alert, Char Jump, Toggles)
       ========================================================================= */
    var homeQolState = {
      expandedEffRow: "",
      wvDrawerOpen: false,
      wvDrawerTab: "daily",
      wizardsVault: {
        loading: false,
        lastFetched: "Pending",
        daily: null,
        weekly: null,
        special: null,
        error: ""
      },
      dailyCrafting: {
        loading: false,
        lastFetched: "Pending",
        craftedIds: [],
        error: ""
      },
      dailyWorldBosses: [],
      worldBossCatalogCount: 0,
      dailyMapChests: [],
      prevValuationSnap: (function () {
        try {
          var raw = SafeStore.get("tylex_home_val_snap_v1");
          return raw ? JSON.parse(raw) : null;
        } catch (e) { return null; }
      })()
    };

    var DAILY_CRAFTING_SLUGS = [
      { slug: "charged_quartz_crystal", label: "Charged Quartz Crystal" },
      { slug: "glob_of_elder_spirit_residue", label: "Elder Spirit Residue" },
      { slug: "lump_of_mithrillium", label: "Lump of Mithrillium" },
      { slug: "spool_of_thick_elonian_cord", label: "Thick Elonian Cord" },
      { slug: "spool_of_silk_weaving_thread", label: "Silk Weaving Thread" },
      { slug: "grow_lamp", label: "Grow Lamp" },
      { slug: "heat_stone", label: "Heat Stone" },
      { slug: "vial_of_maize_balm", label: "Vial of Maize Balm" }
    ];

    function getMsUntilWeeklyResetUtc() {
      var now = new Date();
      var day = now.getUTCDay();
      var daysUntilMon = (8 - day) % 7;
      var targetMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysUntilMon, 7, 30, 0, 0);
      if (now.getTime() >= targetMs) targetMs += 7 * 86400000;
      return Math.max(0, targetMs - now.getTime());
    }

    function formatWeeklyCountdown(ms) {
      var totalSec = Math.max(0, Math.floor(ms / 1000));
      var d = Math.floor(totalSec / 86400);
      var h = Math.floor((totalSec % 86400) / 3600);
      var m = Math.floor((totalSec % 3600) / 60);
      return (d > 0 ? (d + "d ") : "") + String(h).padStart(2, "0") + "h " + String(m).padStart(2, "0") + "m";
    }

    function recordAccountValuationSnapshot() {
      if (!state.account) return;
      var m = computeGw2EfficiencyAccountModel();
      if (!m || !m.hasAcct || 0 >= m.totalAccountVal) return;
      var acctKey = currentAccountLower() || "default";
      var prev = homeQolState.prevValuationSnap;
      var nowTs = Date.now();
      if (!prev || prev.acct !== acctKey) {
        homeQolState.prevValuationSnap = {
          acct: acctKey,
          baselineVal: m.totalAccountVal,
          baselineSell: m.totalLiquidSell,
          latestVal: m.totalAccountVal,
          latestSell: m.totalLiquidSell,
          baselineTs: nowTs,
          latestTs: nowTs
        };
        SafeStore.set("tylex_home_val_snap_v1", JSON.stringify(homeQolState.prevValuationSnap));
        return;
      }
      if ((nowTs - Number(prev.latestTs || 0)) > 1800000 && prev.latestVal > 0) {
        prev.baselineVal = prev.latestVal;
        prev.baselineSell = prev.latestSell;
        prev.baselineTs = prev.latestTs;
      }
      prev.latestVal = m.totalAccountVal;
      prev.latestSell = m.totalLiquidSell;
      prev.latestTs = nowTs;
      SafeStore.set("tylex_home_val_snap_v1", JSON.stringify(prev));
    }

    function getHomeValuationDeltas(curVal, curSell) {
      var prev = homeQolState.prevValuationSnap;
      var acctKey = currentAccountLower() || "default";
      if (!prev || prev.acct !== acctKey || !prev.baselineVal) return { valDelta: 0, sellDelta: 0 };
      return {
        valDelta: Number(curVal || 0) - Number(prev.baselineVal || 0),
        sellDelta: Number(curSell || 0) - Number(prev.baselineSell || 0)
      };
    }

    function formatSignedGoldDelta(copperDiff) {
      var n = Math.round(Number(copperDiff || 0));
      if (!Number.isFinite(n) || n === 0) return "";
      var sign = n > 0 ? "+" : "-";
      if (n > 0) {
        return "\x3cspan class='badge badge-ok' style='font-size:0.66rem;padding:1px 6px'>" + sign + formatGold(Math.abs(n)) + "\x3c/span>";
      }
      return "\x3cspan class='badge badge-lock' style='font-size:0.66rem;padding:1px 6px'>" + sign + formatGold(Math.abs(n)) + "\x3c/span>";
    }

    function syncWizardsVaultAndDailyCrafting() {
      var key = (state.apiKey || "").trim();
      if (!TOKEN_RE.test(key)) return Promise.resolve();
      var perms = (state.tokenInfo && Array.isArray(state.tokenInfo.permissions)) ? state.tokenInfo.permissions : null;
      var hasProg = !perms || perms.indexOf("progression") !== -1;
      var tokParam = "access_token=" + encodeURIComponent(key);

      var pWv = hasProg ? Promise.all([
        fetchWithTimeout(API_BASE + "/account/wizardsvault/daily?" + tokParam, {}, 8500).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
        fetchWithTimeout(API_BASE + "/account/wizardsvault/weekly?" + tokParam, {}, 8500).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
        fetchWithTimeout(API_BASE + "/account/wizardsvault/special?" + tokParam, {}, 8500).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
      ]).then(function (res) {
        homeQolState.wizardsVault.daily = res[0];
        homeQolState.wizardsVault.weekly = res[1];
        homeQolState.wizardsVault.special = res[2];
        homeQolState.wizardsVault.lastFetched = new Date().toLocaleTimeString();
        homeQolState.wizardsVault.error = "";
      }) : Promise.resolve();

      var pDc = hasProg ? fetchWithTimeout(API_BASE + "/account/dailycrafting?" + tokParam, {}, 8500)
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (arr) {
          if (Array.isArray(arr)) {
            homeQolState.dailyCrafting.craftedIds = arr.map(function (x) { return String(x || "").toLowerCase(); });
            homeQolState.dailyCrafting.lastFetched = new Date().toLocaleTimeString();
          }
        }).catch(function () {}) : Promise.resolve();

      var pWb = hasProg ? fetchWithTimeout(API_BASE + "/account/worldbosses?" + tokParam, {}, 8500)
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (arr) {
          if (Array.isArray(arr)) {
            homeQolState.dailyWorldBosses = arr.map(function (x) { return String(x || "").toLowerCase(); });
          }
        }).catch(function () {}) : Promise.resolve();

      var pWbAll = (homeQolState.worldBossCatalogCount > 0) ? Promise.resolve() : fetchWithTimeout(API_BASE + "/worldbosses", {}, 8500)
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (arr) {
          if (Array.isArray(arr) && arr.length > 0) homeQolState.worldBossCatalogCount = arr.length;
        }).catch(function () {});

      var pMc = hasProg ? fetchWithTimeout(API_BASE + "/account/mapchests?" + tokParam, {}, 8500)
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (arr) {
          if (Array.isArray(arr)) {
            homeQolState.dailyMapChests = arr.map(function (x) { return String(x || "").toLowerCase(); });
          }
        }).catch(function () {}) : Promise.resolve();

      return Promise.all([pWv, pDc, pWb, pWbAll, pMc]).then(function () {
        autoMatchDailyTasksWithAccountApi();
        if (state.viewMode === "home" || state.viewMode === "events-page" || state.viewMode === "daily-tasks-page") renderMainStage();
      });
    }

    var WORLD_BOSS_ALIASES = {
      "admiral_taidha_covington": ["taidha", "admiral taidha covington"],
      "claw_of_jormag": ["claw of jormag", "jormag"],
      "drakkar": ["drakkar"],
      "fire_elemental": ["fire elemental"],
      "great_jungle_wurm": ["great jungle wurm", "jungle wurm"],
      "inquest_golem_mark_ii": ["golem mark ii", "inquest golem mark ii"],
      "karka_queen": ["karka queen"],
      "megadestroyer": ["megadestroyer"],
      "modniir_ulgoth": ["modniir ulgoth", "ulgoth"],
      "shadow_behemoth": ["shadow behemoth"],
      "svanir_shaman_chief": ["svanir shaman", "svanir shaman chief"],
      "tequatl_the_sunless": ["tequatl", "tequatl the sunless"],
      "the_shatterer": ["shatterer", "the shatterer"],
      "triple_trouble_wurm": ["triple trouble", "evolved jungle wurm"]
    };

    var MAP_CHEST_ALIASES = {
      "verdant_brink_heros_choice_chest": ["verdant brink", "matriarch", "night bosses"],
      "auric_basin_heros_choice_chest": ["auric basin", "octovine", "tarir"],
      "tangled_depths_heros_choice_chest": ["tangled depths", "chak gerent"],
      "dragons_stand_heros_choice_chest": ["dragon's stand", "dragons stand", "mouth of mordremoth"],
      "crystal_oasis_heros_choice_chest": ["crystal oasis", "casino blitz", "pinata", "choya"],
      "domain_of_vabbi_heros_choice_chest": ["domain of vabbi", "forged with fire", "serpents' ire"],
      "elon_riverlands_heros_choice_chest": ["elon riverlands", "doppelganger"],
      "the_desolation_heros_choice_chest": ["the desolation", "junundu", "maws of torment"],
      "seitung_province_heros_choice_chest": ["seitung province", "aetherblade assault"],
      "new_kaineng_city_heros_choice_chest": ["new kaineng", "kaineng blackout"],
      "the_echovald_wilds_heros_choice_chest": ["echovald", "gang war", "aspenwood"],
      "dragons_end_heros_choice_chest": ["dragon's end", "dragons end", "soo-won", "jade sea"],
      "amnytas_heros_choice_chest": ["amnytas", "defense of amnytas"],
      "skywatch_archipelago_heros_choice_chest": ["skywatch archipelago", "unlocking the wizard's tower"],
      "inner_nayos_heros_choice_chest": ["inner nayos", "eparch", "ignaxious", "knaebelag"],
      "convergence_heros_choice_chest": ["outer nayos", "convergences: outer nayos", "convergence"],
      "citadel_of_zakiros_heros_choice_chest": ["citadel of zakiros"],
      "janthir_syntri_heros_choice_chest": ["janthir syntri", "of mists and monsters", "greer", "decima"],
      "mount_balrior_convergence_heros_choice_chest": ["mount balrior"]
    };

    function getDailyCompletionStatusForEvent(mapName, eventName) {
      if (!state.account) return null;
      var hay = (String(mapName || "") + " " + String(eventName || "")).toLowerCase();
      var wbList = Array.isArray(homeQolState.dailyWorldBosses) ? homeQolState.dailyWorldBosses : [];
      for (var i = 0; wbList.length > i; i += 1) {
        var slug = wbList[i];
        var aliases = WORLD_BOSS_ALIASES[slug] || [slug.replace(/_/g, " ")];
        for (var j = 0; aliases.length > j; j += 1) {
          if (hay.indexOf(aliases[j]) !== -1) return { kind: "boss", label: "DEFEATED" };
        }
      }
      var mcList = Array.isArray(homeQolState.dailyMapChests) ? homeQolState.dailyMapChests : [];
      for (var k = 0; mcList.length > k; k += 1) {
        var cSlug = mcList[k];
        var cAliases = MAP_CHEST_ALIASES[cSlug] || [cSlug.replace(/_heros_choice_chest$/i, "").replace(/_/g, " ")];
        for (var m = 0; cAliases.length > m; m += 1) {
          if (cAliases[m] && hay.indexOf(cAliases[m]) !== -1) return { kind: "chest", label: "LOOTED" };
        }
      }
      return null;
    }

    function computeBltcUndercutSummary() {
      var sells = Array.isArray(state.bltcCurrentSells) ? state.bltcCurrentSells : [];
      var listingsCount = 0;
      var totalQty = 0;
      var totalGross = 0;
      for (var i = 0; sells.length > i; i += 1) {
        var tx = sells[i];
        if (!tx || !tx.item_id) continue;
        var tp = state.tpPrices[Number(tx.item_id)];
        var liveSell = (tp && tp.sells && Number(tp.sells.unit_price || 0) > 0) ? Number(tp.sells.unit_price) : 0;
        var myPrice = Number(tx.price || 0);
        if (liveSell > 0 && myPrice > liveSell) {
          listingsCount += 1;
          var q = Number(tx.quantity || 1);
          totalQty += q;
          totalGross += myPrice * q;
        }
      }
      return { listingsCount: listingsCount, totalQty: totalQty, totalGross: totalGross };
    }

    function updateHomeLiveClocksInPlace() {
      if (state.viewMode !== "home") return;
      var dEl = document.getElementById("homeDailyResetCd");
      var pEl = document.getElementById("homePsnaMoveCd");
      var wEl = document.getElementById("homeWeeklyResetCd");
      if (dEl) dEl.textContent = formatCountdownHms(getMsUntilUtcHour(0));
      if (pEl) pEl.textContent = formatCountdownHms(getMsUntilUtcHour(8));
      if (wEl) wEl.textContent = formatWeeklyCountdown(getMsUntilWeeklyResetUtc());
    }

    function getTopItemsForEffCategory(catKey) {
      var items = [];
      function pushSlot(id, qty, extraLabel) {
        var idN = Number(id || 0);
        var qN = Number(qty || 1);
        if (!idN || 0 >= qN) return;
        var v = calcItemValuationsForSlot(idN, qN);
        var m = state.itemCatalog[idN] || {};
        items.push({
          id: idN,
          name: m.name || ("Item #" + idN),
          icon: safeIconUrl(m.icon),
          qty: qN,
          val: v.value,
          extra: extraLabel || ""
        });
      }

      if (catKey === "Bank") {
        (state.bankItems || []).forEach(function (s) { if (s && s.id) pushSlot(s.id, s.count || 1, "Bank"); });
      } else if (catKey === "Shared Inventory") {
        (state.sharedInventory || []).forEach(function (s) { if (s && s.id) pushSlot(s.id, s.count || 1, "Shared"); });
      } else if (catKey === "Material Storage") {
        (state.materialItems || []).forEach(function (m) { if (m && m.id && m.count) pushSlot(m.id, m.count, "Material"); });
      } else if (catKey === "Tradingpost: Buy Orders") {
        (state.bltcCurrentBuys || []).forEach(function (b) {
          if (!b || !b.item_id) return;
          var m = state.itemCatalog[Number(b.item_id)] || {};
          var q = Number(b.quantity || 1);
          var p = Number(b.price || 0);
          items.push({ id: Number(b.item_id), name: m.name || ("Item #" + b.item_id), icon: safeIconUrl(m.icon), qty: q, val: p * q, extra: formatGold(p) + " ea" });
        });
      } else if (catKey === "Tradingpost: Sell Orders") {
        (state.bltcCurrentSells || []).forEach(function (s) {
          if (!s || !s.item_id) return;
          var m = state.itemCatalog[Number(s.item_id)] || {};
          var q = Number(s.quantity || 1);
          var p = Number(s.price || 0);
          items.push({ id: Number(s.item_id), name: m.name || ("Item #" + s.item_id), icon: safeIconUrl(m.icon), qty: q, val: p * q, extra: formatGold(p) + " ea" });
        });
      } else if (catKey === "Tradingpost: Delivery Box") {
        if (Number(state.deliveryCoins || 0) > 0) {
          items.push({ id: 0, name: "Unclaimed Gold Coins", icon: FALLBACK_ICON, qty: 1, val: Number(state.deliveryCoins), extra: "Coins" });
        }
        (state.deliveryItems || []).forEach(function (d) { if (d && d.id) pushSlot(d.id, d.count || 1, "Delivery Box"); });
      } else if (catKey === "Legendary Armory") {
        (state.legendaryArmory || []).forEach(function (la) { if (la && la.id) pushSlot(la.id, la.count || 1, "Armory"); });
      } else if (catKey.indexOf("Unlocked ") === 0) {
        var bucketMap = {
          "Unlocked Dyes": "dyes",
          "Unlocked Miniatures": "minis",
          "Unlocked Mounts": "mounts",
          "Unlocked Novelties": "novelties",
          "Unlocked Outfits": "outfits",
          "Unlocked Finishers": "finishers",
          "Unlocked Mailcarriers": "mailcarriers",
          "Unlocked Home Instance Nodes": "homeNodes",
          "Unlocked Gliders": "gliders",
          "Unlocked Skiffs": "skiffs",
          "Unlocked Emotes": "emotes",
          "Unlocked Jadebots": "jadebots"
        };
        var bKey = bucketMap[catKey];
        if (bKey) {
          var uCat = state.unlockCatalog[bKey] || {};
          var ids = (state.accountUnlocks && Array.isArray(state.accountUnlocks[bKey])) ? state.accountUnlocks[bKey] : [];
          ids.forEach(function (rawId) {
            var idV = rawIdVal(rawId);
            var meta = uCat[idV] || uCat[String(idV)];
            if (!meta) return;
            var linkId = Number(meta.unlock_item || meta.item_id || 0);
            var cVal = linkId > 0 ? resolveLinkedItemCopper(linkId, meta.name || "") : (meta.name ? resolveLinkedItemCopper(0, meta.name) : 0);
            items.push({
              id: linkId,
              name: meta.name || (bKey + " #" + idV),
              icon: safeIconUrl(meta.icon),
              qty: 1,
              val: cVal,
              extra: cVal > 0 ? "Matched TP/Gem" : "0c (Unlinked)"
            });
          });
        }
      }

      items.sort(function (a, b) { return b.val - a.val || a.name.localeCompare(b.name); });
      return items.slice(0, 10);
    }

    function renderHomeDailyCommandStrip() {
      var visitedMap = getPsnaVisitedMapToday();
      var visitedCount = 0;
      for (var i = 0; 6 > i; i += 1) { if (visitedMap[String(i)]) visitedCount += 1; }
      var remPsna = Math.max(0, 6 - visitedCount);

      var dtList = Array.isArray(state.todo.dailyTasks) ? state.todo.dailyTasks : [];
      var doneMap = (state.todo.dailyDoneStore && state.todo.dailyDoneStore.tasks) ? state.todo.dailyDoneStore.tasks : {};
      var autoMap = state.todo.dailyAutoCheckedMap || {};
      var dtDone = 0;
      dtList.forEach(function (t) {
        if (t && (doneMap[t.id] || autoMap[t.id])) dtDone += 1;
      });

      var nextEvents = [];
      if (state.eventTimers && state.eventTimers.data && state.eventTimers.data.events) {
        nextEvents = collectActiveAndUpcomingEvents(state.eventTimers.data.events, getCurrentUtcMinutesFloat()).slice(0, 2);
      }
      var nextEvHtml = nextEvents.length > 0
        ? nextEvents.map(function (ev) {
            return "\x3cspan class='badge " + (ev.isLive ? "badge-ok" : "badge-pin") + "' style='font-size:0.68rem'>" +
              escapeHtml(ev.name) + " (" + (ev.isLive ? "LIVE" : ("in " + Math.max(1, Math.ceil(ev.minsUntil)) + "m")) + ")\x3c/span>";
          }).join(" ")
        : "\x3cspan class='sub'>Open Event Timers for live schedule\x3c/span>";

      var delivCoins = Number(state.deliveryCoins || 0);
      var delivItemsCnt = (state.deliveryItems || []).length;
      var hasDelivery = delivCoins > 0 || delivItemsCnt > 0;

      return "\x3cdiv style='background:linear-gradient(135deg,rgba(19,27,44,0.95),rgba(13,18,29,0.98));border:1px solid var(--border-strong);border-radius:10px;padding:10px 13px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px'>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:8px;align-items:center'>" +
        "\x3cspan class='badge badge-ok'>Daily Reset (00:00 UTC / " + escapeHtml(formatUtcHourInLocal(0)) + "): \x3cstrong id='homeDailyResetCd' style='margin-left:4px'>" + escapeHtml(formatCountdownHms(getMsUntilUtcHour(0))) + "\x3c/strong>\x3c/span>" +
        "\x3cspan class='badge badge-mod-lock'>PSNA Move (08:00 UTC / " + escapeHtml(formatUtcHourInLocal(8)) + "): \x3cstrong id='homePsnaMoveCd' style='margin-left:4px'>" + escapeHtml(formatCountdownHms(getMsUntilUtcHour(8))) + "\x3c/strong>\x3c/span>" +
        "\x3cspan class='badge'>Weekly Reset (Mon 07:30 UTC): \x3cstrong id='homeWeeklyResetCd' style='margin-left:4px'>" + escapeHtml(formatWeeklyCountdown(getMsUntilWeeklyResetUtc())) + "\x3c/strong>\x3c/span>" +
        (hasDelivery ? ("\x3cspan class='badge badge-pin'>BLTC Delivery Box: " + (delivCoins > 0 ? formatGold(delivCoins) : "") + (delivCoins > 0 && delivItemsCnt > 0 ? " + " : "") + (delivItemsCnt > 0 ? (delivItemsCnt + " item" + (delivItemsCnt === 1 ? "" : "s")) : "") + "\x3c/span>") : "") +
        (function () {
          var uc = computeBltcUndercutSummary();
          if (!state.account || 0 >= uc.listingsCount) return "";
          return "\x3cbutton type='button' class='btn btn-amber' style='min-height:28px;padding:2px 9px;font-size:0.72rem' data-action='home-jump-bltc-undercut' title='Click to inspect undercut Black Lion sell listings'>BLTC: " + uc.listingsCount + " Undercut (" + uc.totalQty.toLocaleString() + " qty) &rarr;\x3c/button>";
        })() +
        "\x3c/div>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:6px;align-items:center'>" +
        "\x3cbutton type='button' class='btn' style='min-height:32px;padding:4px 10px;font-size:0.76rem' data-action='go-daily-tasks-page'>Daily Tasks: \x3cstrong>" + dtDone + "/" + dtList.length + "\x3c/strong>\x3c/button>" +
        "\x3cbutton type='button' class='btn' style='min-height:32px;padding:4px 10px;font-size:0.76rem' data-action='go-psna-page'>PSNA: \x3cstrong>" + visitedCount + "/6\x3c/strong>\x3c/button>" +
        (remPsna > 0 ? "\x3cbutton type='button' class='btn btn-gold' style='min-height:32px;padding:4px 10px;font-size:0.76rem' data-action='psna-copy-remaining-home'>Copy " + remPsna + " Remaining WPs\x3c/button>" : "\x3cspan class='badge badge-ok'>PSNA Done!\x3c/span>") +
        "\x3cbutton type='button' class='btn btn-sky' style='min-height:32px;padding:4px 10px;font-size:0.76rem' data-action='go-events-page'>Events &rarr;\x3c/button>" +
        nextEvHtml +
        "\x3c/div>\x3c/div>";
    }

    function renderHomeWizardsVaultAndCraftingStrip(isHome) {
      if (!state.account) return "";
      var aaVal = Number(getWalletVal(63) || 0);
      var aaCapWarn = aaVal >= 1100;
      var wv = homeQolState.wizardsVault;
      var dc = homeQolState.dailyCrafting;

      function sumWvObj(obj) {
        if (!obj || !Array.isArray(obj.objectives)) return null;
        var done = 0;
        for (var i = 0; obj.objectives.length > i; i += 1) {
          if (obj.objectives[i] && obj.objectives[i].claimed) done += 1;
        }
        return { done: done, total: obj.objectives.length, metaDone: Boolean(obj.meta_reward_claimed) };
      }
      var dSum = sumWvObj(wv.daily);
      var wSum = sumWvObj(wv.weekly);
      var sSum = sumWvObj(wv.special);

      var craftedSet = Object.create(null);
      (dc.craftedIds || []).forEach(function (slug) { craftedSet[slug] = true; });

      var craftPills = DAILY_CRAFTING_SLUGS.slice(0, 5).map(function (c) {
        var done = Boolean(craftedSet[c.slug]);
        return "\x3cspan class='badge " + (done ? "badge-ok" : "badge-pin") + "' style='font-size:0.68rem'>" + (done ? "&#10003; " : "&#9203; ") + escapeHtml(c.label) + "\x3c/span>";
      }).join(" ");

      var activeWvTab = homeQolState.wvDrawerTab || "daily";
      var activeWvData = activeWvTab === "weekly" ? wv.weekly : (activeWvTab === "special" ? wv.special : wv.daily);
      var wbCount = Array.isArray(homeQolState.dailyWorldBosses) ? homeQolState.dailyWorldBosses.length : 0;
      var wbTotal = Number(homeQolState.worldBossCatalogCount || 0);
      var wbLabel = wbTotal > 0 ? (wbCount + "/" + wbTotal) : String(wbCount);
      var mcCount = Array.isArray(homeQolState.dailyMapChests) ? homeQolState.dailyMapChests.length : 0;

      var wvDrawerHtml = "";
      if (isHome || homeQolState.wvDrawerOpen) {
        var objs = (activeWvData && Array.isArray(activeWvData.objectives)) ? activeWvData.objectives : [];
        var metaBarHtml = "";
        if (activeWvData && Number(activeWvData.meta_progress_complete || 0) > 0) {
          var mCur = Number(activeWvData.meta_progress_current || 0);
          var mMax = Number(activeWvData.meta_progress_complete || 0);
          var mPct = Math.min(100, Math.round((mCur / Math.max(1, mMax)) * 100));
          var mAa = Number(activeWvData.meta_reward_astral || 0);
          metaBarHtml = "\x3cdiv style='display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding:6px 9px;background:var(--bg-obsidian);border:1px solid var(--border-subtle);border-radius:7px'>" +
            "\x3cspan class='sub'>\x3cstrong style='color:var(--gold-bright)'>Meta Chest:\x3c/strong> " + mCur + "/" + mMax + (mAa > 0 ? (" (+" + mAa + " AA)") : "") + "\x3c/span>" +
            "\x3cspan class='badge " + (activeWvData.meta_reward_claimed ? "badge-ok" : "badge-pin") + "'>" + (activeWvData.meta_reward_claimed ? "CLAIMED" : (mPct + "%")) + "\x3c/span>" +
            "\x3c/div>";
        }
        var objCardsHtml = objs.length > 0
          ? objs.map(function (ob) {
              var pCur = Number(ob.progress_current || 0);
              var pMax = Math.max(1, Number(ob.progress_complete || 1));
              var pct = Math.min(100, Math.round((pCur / pMax) * 100));
              var isClaimed = Boolean(ob.claimed);
              var isReady = !isClaimed && pCur >= pMax;
              var stCls = isClaimed ? "badge-ok" : (isReady ? "badge-pin" : "badge-mod-lock");
              var stTxt = isClaimed ? "CLAIMED" : (isReady ? "CLAIM READY" : (pCur.toLocaleString() + "/" + pMax.toLocaleString()));
              return "\x3cdiv style='background:var(--bg-obsidian);border:1px solid var(--border-subtle);border-radius:7px;padding:7px 9px;display:flex;flex-direction:column;gap:4px'>" +
                "\x3cdiv style='display:flex;justify-content:space-between;align-items:center;gap:6px'>" +
                "\x3cstrong style='font-size:0.78rem;color:" + (isClaimed ? "var(--emerald-bright)" : "var(--text-main)") + "'>" + escapeHtml(ob.title || ("Objective #" + ob.id)) + "\x3c/strong>" +
                "\x3cspan class='badge " + stCls + "' style='font-size:0.65rem;flex-shrink:0'>" + escapeHtml(stTxt) + "\x3c/span>\x3c/div>" +
                "\x3cdiv style='display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:0.7rem' class='sub'>" +
                "\x3cspan>" + escapeHtml(ob.track || "PvE") + "\x3c/span>" +
                "\x3cspan class='gold-amt'>+" + Number(ob.acclaim || 0) + " AA\x3c/span>\x3c/div>" +
                "\x3cdiv class='psna-progress-bar-bg' style='height:5px'>\x3cdiv class='psna-progress-bar-fill' style='width:" + pct + "%'>\x3c/div>\x3c/div>" +
                "\x3c/div>";
            }).join("")
          : "\x3cdiv class='sub'>No Wizard's Vault objectives loaded for this tab yet (requires \x3ccode>progression\x3c/code> API scope).\x3c/div>";

        wvDrawerHtml = "\x3cdiv class='snap-box' style='border-color:var(--border-strong);gap:8px'>" +
          "\x3cdiv style='display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px'>" +
          "\x3cdiv style='display:flex;gap:5px;flex-wrap:wrap'>" +
          "\x3cbutton type='button' class='btn " + (activeWvTab === "daily" ? "btn-gold" : "") + "' style='min-height:28px;padding:2px 9px;font-size:0.74rem' data-action='home-wv-tab' data-wv-tab='daily'>Daily (" + (dSum ? (dSum.done + "/" + dSum.total) : "--") + ")\x3c/button>" +
          "\x3cbutton type='button' class='btn " + (activeWvTab === "weekly" ? "btn-gold" : "") + "' style='min-height:28px;padding:2px 9px;font-size:0.74rem' data-action='home-wv-tab' data-wv-tab='weekly'>Weekly (" + (wSum ? (wSum.done + "/" + wSum.total) : "--") + ")\x3c/button>" +
          "\x3cbutton type='button' class='btn " + (activeWvTab === "special" ? "btn-gold" : "") + "' style='min-height:28px;padding:2px 9px;font-size:0.74rem' data-action='home-wv-tab' data-wv-tab='special'>Special (" + (sSum ? (sSum.done + "/" + sSum.total) : "--") + ")\x3c/button>" +
          "\x3c/div>" +
          (isHome ? "" : "\x3cbutton type='button' class='btn' style='min-height:26px;padding:1px 8px;font-size:0.72rem' data-action='home-wv-toggle'>Collapse Drawer &#9650;\x3c/button>") +
          "\x3c/div>" +
          metaBarHtml +
          "\x3cdiv style='display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:6px'>" + objCardsHtml + "\x3c/div>" +
          "\x3c/div>";
      }

      return "\x3cdiv style='display:flex;flex-direction:column;gap:8px'>" +
        "\x3cdiv style='display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:10px'>" +
        "\x3cdiv class='snap-box'>" +
        "\x3cdiv style='display:flex;justify-content:space-between;align-items:center;gap:6px'>" +
        "\x3cdiv class='tele-label'>Wizard's Vault &amp; Astral Acclaim\x3c/div>" +
        "\x3cdiv style='display:flex;align-items:center;gap:5px'>" +
        (aaCapWarn ? "\x3cspan class='badge badge-pin'>NEAR 1,300 AA CAP!\x3c/span>" : "\x3cspan class='badge badge-ok'>AA: " + aaVal.toLocaleString() + " / 1,300\x3c/span>") +
        (isHome ? "" : ("\x3cbutton type='button' class='btn' style='min-height:24px;padding:1px 7px;font-size:0.7rem' data-action='home-wv-toggle'>" + (homeQolState.wvDrawerOpen ? "Hide &#9650;" : "Objectives &#9660;") + "\x3c/button>")) +
        "\x3c/div>\x3c/div>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:6px;margin-top:4px'>" +
        "\x3cbutton type='button' class='badge badge-btn' data-action='home-wv-tab' data-wv-tab='daily'>Daily: " + (dSum ? (dSum.done + "/" + dSum.total + (dSum.metaDone ? " (Claimed)" : "")) : "Syncing...") + "\x3c/button>" +
        "\x3cbutton type='button' class='badge badge-btn' data-action='home-wv-tab' data-wv-tab='weekly'>Weekly: " + (wSum ? (wSum.done + "/" + wSum.total + (wSum.metaDone ? " (Claimed)" : "")) : "Syncing...") + "\x3c/button>" +
        "\x3cbutton type='button' class='badge badge-btn' data-action='home-wv-tab' data-wv-tab='special'>Special: " + (sSum ? (sSum.done + "/" + sSum.total) : "Syncing...") + "\x3c/button>" +
        "\x3c/div>\x3c/div>" +
        "\x3cdiv class='snap-box'>" +
        "\x3cdiv style='display:flex;justify-content:space-between;align-items:center;gap:6px'>" +
        "\x3cdiv class='tele-label'>Daily Crafting, World Bosses &amp; Hero's Choice\x3c/div>" +
        "\x3cdiv style='display:flex;gap:5px;flex-wrap:wrap'>" +
        "\x3cspan class='badge " + (wbCount > 0 ? "badge-ok" : "badge-mod-lock") + "' style='font-size:0.66rem'>Bosses: " + escapeHtml(wbLabel) + "\x3c/span>" +
        "\x3cspan class='badge " + (mcCount > 0 ? "badge-ok" : "badge-mod-lock") + "' style='font-size:0.66rem'>Chests: " + mcCount + "\x3c/span>" +
        "\x3c/div>\x3c/div>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:5px;margin-top:4px'>" + craftPills + "\x3c/div>" +
        "\x3c/div>\x3c/div>" +
        wvDrawerHtml +
        "\x3c/div>";
    }

    function renderGw2EfficiencyModelSection(isHome) {
      var m = computeGw2EfficiencyAccountModel();
      var un = m.unlocks || {};
      var lb = state.effLeaderboard || {};
      var deltas = getHomeValuationDeltas(m.totalAccountVal, m.totalLiquidSell);
      var fmt = function (c) { return m.hasAcct ? formatGold(c) : "--"; };
      var dashOrFmt = function (c, hasLiquid) {
        if (!m.hasAcct) return "--";
        if (!hasLiquid) return "-";
        return formatGold(c);
      };
      var lbBadgeCls = lb.status === "LIVE" ? "badge badge-ok" : "badge badge-mod-lock";
      var hasDelivAlert = (Number(state.deliveryCoins || 0) > 0 || (state.deliveryItems || []).length > 0);

      var breakdownRows = [
        { label: "Wallet", v: m.wallet.val, s: m.wallet.sell, b: m.wallet.buy, hasL: true, extra: "Coin #1", expandable: false },
        { label: "Bank", v: m.bank.val, s: m.bank.sell, b: m.bank.buy, hasL: true, extra: (state.bankItems || []).length + " slots", expandable: true },
        { label: "Shared Inventory", v: m.shared.val, s: m.shared.sell, b: m.shared.buy, hasL: true, extra: (state.sharedInventory || []).length + " slots", expandable: true },
        { label: "Material Storage", v: m.materials.val, s: m.materials.sell, b: m.materials.buy, hasL: true, extra: (state.materialItems || []).length + " mats", expandable: true },
        { label: "Tradingpost: Buy Orders", v: m.tpBuys.val, s: m.tpBuys.sell, b: m.tpBuys.buy, hasL: true, extra: (state.bltcCurrentBuys || []).length + " active", expandable: true },
        { label: "Tradingpost: Sell Orders", v: m.tpSells.val, s: m.tpSells.sell, b: m.tpSells.buy, hasL: true, extra: (state.bltcCurrentSells || []).length + " active", expandable: true },
        { label: "Tradingpost: Delivery Box", v: m.tpDelivery.val, s: m.tpDelivery.sell, b: m.tpDelivery.buy, hasL: true, extra: (state.deliveryItems || []).length + " items" + (hasDelivAlert ? " • UNCLAIMED" : ""), expandable: true, alert: hasDelivAlert },
        { label: "Legendary Armory", v: m.armory.val, s: 0, b: 0, hasL: false, extra: (state.legendaryArmory || []).length + " legendaries", expandable: true },
        { label: "Unlocked Skins", v: un.skinsVal || 0, s: 0, b: 0, hasL: false, extra: (un.skins || 0).toLocaleString() + " skins", expandable: false },
        { label: "including items in inventories:", v: un.invSkinsVal || 0, s: 0, b: 0, hasL: false, isSubRow: true, extra: "Bank & Shared gear", expandable: false },
        { label: "Unlocked Dyes", v: un.dyesVal || 0, s: 0, b: 0, hasL: false, extra: (un.dyes || 0).toLocaleString() + " dyes", expandable: true },
        { label: "Unlocked Miniatures", v: un.minisVal || 0, s: 0, b: 0, hasL: false, extra: (un.minis || 0).toLocaleString() + " minis", expandable: true },
        { label: "Unlocked Mounts", v: un.mountsVal || 0, s: 0, b: 0, hasL: false, extra: (un.mounts || 0).toLocaleString() + " mounts", expandable: true },
        { label: "Unlocked Novelties", v: un.noveltiesVal || 0, s: 0, b: 0, hasL: false, extra: (un.novelties || 0).toLocaleString() + " novelties", expandable: true },
        { label: "Unlocked Outfits", v: un.outfitsVal || 0, s: 0, b: 0, hasL: false, extra: (un.outfits || 0).toLocaleString() + " outfits", expandable: true },
        { label: "Unlocked Finishers", v: un.finishersVal || 0, s: 0, b: 0, hasL: false, extra: (un.finishers || 0).toLocaleString() + " finishers", expandable: true },
        { label: "Unlocked Recipes", v: un.recipesVal || 0, s: 0, b: 0, hasL: false, extra: (un.recipes || 0).toLocaleString() + " recipes", expandable: false },
        { label: "Unlocked PvP Heroes", v: un.pvpHeroesVal || 0, s: 0, b: 0, hasL: false, extra: "Account", expandable: false },
        { label: "Unlocked Mailcarriers", v: un.mailcarriersVal || 0, s: 0, b: 0, hasL: false, extra: (un.mailcarriers || 0).toLocaleString() + " mailcarriers", expandable: true },
        { label: "Unlocked Home Instance Nodes", v: un.homeNodesVal || 0, s: 0, b: 0, hasL: false, extra: (un.homeNodes || 0).toLocaleString() + " nodes", expandable: true },
        { label: "Unlocked Homestead Decorations", v: un.homesteadDecorVal || 0, s: 0, b: 0, hasL: false, extra: "Homestead", expandable: false },
        { label: "Unlocked Homestead Glyphs", v: un.homesteadGlyphsVal || 0, s: 0, b: 0, hasL: false, extra: "Homestead", expandable: false },
        { label: "Unlocked Gliders", v: un.glidersVal || 0, s: 0, b: 0, hasL: false, extra: (un.gliders || 0).toLocaleString() + " gliders", expandable: true },
        { label: "Unlocked Skiffs", v: un.skiffsVal || 0, s: 0, b: 0, hasL: false, extra: (un.skiffs || 0).toLocaleString() + " skiffs", expandable: true },
        { label: "Unlocked Emotes", v: un.emotesVal || 0, s: 0, b: 0, hasL: false, extra: (un.emotes || 0).toLocaleString() + " emotes", expandable: true },
        { label: "Unlocked Jadebots", v: un.jadebotsVal || 0, s: 0, b: 0, hasL: false, extra: (un.jadebots || 0).toLocaleString() + " jadebots", expandable: true },
        { label: "Account Upgrades", v: un.accountUpgradesVal || 0, s: 0, b: 0, hasL: false, extra: "Account", expandable: false }
      ];

      var rowsHtml = breakdownRows.map(function (r) {
        var isExp = r.expandable && homeQolState.expandedEffRow === r.label;
        var rowCls = r.expandable ? "clickable-row" : "";
        var rowAttrs = r.expandable ? (" data-action='home-toggle-eff-row' data-eff-row='" + escapeHtml(r.label) + "'") : "";
        var lblHtml = r.isSubRow
          ? ("\x3cspan class='sub' style='padding-left:14px;font-style:italic'>" + escapeHtml(r.label) + "\x3c/span>")
          : ("\x3cstrong style='color:var(--gold-bright)'>" + escapeHtml(r.label) + "\x3c/strong> \x3cspan class='sub'>(" + escapeHtml(r.extra) + ")\x3c/span>" +
             (r.alert ? " \x3cspan class='badge badge-pin' style='font-size:0.64rem;padding:1px 6px'>PICKUP\x3c/span>" : "") +
             (r.expandable && m.hasAcct ? (" \x3cspan class='sub' style='font-size:0.7rem;margin-left:4px'>" + (isExp ? "&#9650;" : "&#9660;") + "\x3c/span>") : ""));
        var mainTr = "\x3ctr class='" + rowCls + "'" + rowAttrs + ">" +
          "\x3ctd>" + lblHtml + "\x3c/td>" +
          "\x3ctd class='gold-amt'>" + escapeHtml(fmt(r.v)) + "\x3c/td>" +
          "\x3ctd class='em-amt'>" + escapeHtml(dashOrFmt(r.s, r.hasL)) + "\x3c/td>" +
          "\x3ctd class='sky-amt'>" + escapeHtml(dashOrFmt(r.b, r.hasL)) + "\x3c/td>" +
          "\x3c/tr>";
        if (!isExp || !m.hasAcct) return mainTr;

        var topList = getTopItemsForEffCategory(r.label);
        var drawerHtml = topList.length > 0
          ? topList.map(function (ti) {
              return "\x3cdiv style='display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 8px;background:var(--bg-obsidian);border:1px solid var(--border-subtle);border-radius:6px;font-size:0.76rem'>" +
                "\x3cspan style='display:inline-flex;align-items:center;gap:6px;min-width:0'>\x3cimg class='item-icon' style='width:20px;height:20px' src='" + escapeHtml(ti.icon) + "' alt=''/>" +
                "\x3cstrong style='overflow:hidden;text-overflow:ellipsis;white-space:nowrap'>" + escapeHtml(ti.name) + "\x3c/strong>" +
                "\x3cspan class='sub'>x" + escapeHtml(ti.qty.toLocaleString()) + (ti.extra ? (" • " + escapeHtml(ti.extra)) : "") + "\x3c/span>\x3c/span>" +
                "\x3cspan class='gold-amt'>" + escapeHtml(formatGold(ti.val)) + "\x3c/span>\x3c/div>";
            }).join("")
          : "\x3cdiv class='sub'>No items synced in this category yet.\x3c/div>";

        return mainTr + "\x3ctr>\x3ctd colspan='4' style='background:rgba(8,11,17,0.65);padding:8px 12px;white-space:normal'>" +
          "\x3cdiv style='display:flex;justify-content:space-between;align-items:center;margin-bottom:6px'>\x3cstrong style='color:var(--sky);font-size:0.78rem'>Top Value Contributors — " + escapeHtml(r.label) + "\x3c/strong>" +
          "\x3cbutton type='button' class='btn' style='min-height:24px;padding:1px 8px;font-size:0.7rem' data-action='go-api-page'>Inspect All in API Explorer &rarr;\x3c/button>\x3c/div>" +
          "\x3cdiv style='display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:6px'>" + drawerHtml + "\x3c/div>\x3c/td>\x3c/tr>";
      }).join("");

      var characterRows = isHome ? m.characters.slice().sort(function (a, b) { return b.value - a.value; }) : m.characters;
      var charRowsHtml = characterRows.length > 0
        ? characterRows.map(function (ch) {
            return "\x3ctr class='clickable-row' data-action='home-jump-char' data-char-name='" + escapeHtml(ch.name) + "' title='Click to inspect " + escapeHtml(ch.name) + " bags & gear in API Explorer'>" +
              "\x3ctd>\x3cstrong style='color:var(--text-main)'>" + escapeHtml(ch.name) + "\x3c/strong> \x3cspan class='sub' style='font-size:0.7rem'>&rarr;\x3c/span>\x3c/td>" +
              "\x3ctd>" + escapeHtml(ch.level) + "\x3c/td>" +
              "\x3ctd class='sub'>" + escapeHtml([ch.race, ch.profession].filter(Boolean).join(" ")) + "\x3c/td>" +
              "\x3ctd class='gold-amt'>" + escapeHtml(fmt(ch.value)) + "\x3c/td>" +
              (isHome ? ("\x3ctd>" + escapeHtml(m.totalAccountVal > 0 && Number.isFinite(ch.value) ? (ch.value / m.totalAccountVal * 100).toFixed(2) + "%" : "--") + "\x3c/td>") : "") +
              "\x3ctd class='em-amt'>" + escapeHtml(fmt(ch.sell)) + "\x3c/td>" +
              "\x3ctd class='sky-amt'>" + escapeHtml(fmt(ch.buy)) + "\x3c/td>" +
              "\x3ctd>" + escapeHtml(ch.ageHours.toLocaleString()) + "h\x3c/td>" +
              "\x3ctd>" + escapeHtml(ch.deaths.toLocaleString()) + "\x3c/td>" +
              "\x3c/tr>";
          }).join("")
        : "\x3ctr>\x3ctd colspan='" + (isHome ? "9" : "8") + "' class='sub' style='text-align:center;padding:12px'>" + (m.hasAcct ? "Syncing character details..." : "Sync your GW2 API key to view per-character Value, Liquid Gold & playtime.") + "\x3c/td>\x3c/tr>";

      return "\x3cdiv style='margin-top:4px;padding-top:12px;border-top:1px solid var(--border-strong);display:flex;flex-direction:column;gap:10px'>" +
        (isHome ? "" : renderHomeDailyCommandStrip() + renderHomeWizardsVaultAndCraftingStrip()) +
        "\x3cdiv style='display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px'>" +
        "\x3cdiv>\x3cstrong style='color:var(--gold-bright);font-size:0.98rem'>GW2Efficiency Account Value, Liquid Gold &amp; Leaderboard\x3c/strong>" +
        "\x3cdiv class='sub'>Live GW2 API &amp; Trading Post verified breakdown (" + escapeHtml(state.lastSync) + ") • Click any source row to inspect top items or a character to open their bags\x3c/div>\x3c/div>" +
        "\x3cdiv style='display:flex;gap:6px;flex-wrap:wrap;align-items:center'>" +
        (isOwner() && state.adminMode ? ("\x3cspan class='" + lbBadgeCls + "'>Leaderboard: " + escapeHtml(lb.status || "STANDBY") + "\x3c/span>") : "") +
        "\x3cbutton type='button' class='btn btn-sky' data-action='sync-eff-leaderboard'>Sync Leaderboard\x3c/button>" +
        "\x3ca class='btn' style='text-decoration:none;display:inline-flex;align-items:center' href='https://gw2efficiency.com/account/overview' target='_blank' rel='noopener noreferrer'>GW2Efficiency &nearr;\x3c/a>\x3c/div>\x3c/div>" +
        "\x3cdiv class='api-snap-grid'>" +
        "\x3cdiv class='snap-box'>\x3cdiv class='tele-label' style='display:flex;justify-content:space-between;align-items:center'>\x3cspan>Account Value\x3c/span>" + formatSignedGoldDelta(deltas.valDelta) + "\x3c/div>" +
        "\x3cdiv class='tele-val'>" + escapeHtml(fmt(m.totalAccountVal)) + "\x3c/div>" +
        "\x3cdiv class='tele-sub'>" + escapeHtml(fmt(m.totalExclGemstore)) + " excl. gemstore items\x3c/div>\x3c/div>" +
        "\x3cdiv class='snap-box'>\x3cdiv class='tele-label' style='display:flex;justify-content:space-between;align-items:center'>\x3cspan>Liquid Gold (sell)\x3c/span>" + formatSignedGoldDelta(deltas.sellDelta) + "\x3c/div>" +
        "\x3cdiv class='tele-val em-amt'>" + escapeHtml(fmt(m.totalLiquidSell)) + "\x3c/div>" +
        "\x3cdiv class='tele-sub'>Wallet + Bank + Bags + TP (-15%)\x3c/div>\x3c/div>" +
        "\x3cdiv class='snap-box'>\x3cdiv class='tele-label'>Liquid Gold (buy)\x3c/div>" +
        "\x3cdiv class='tele-val sky-amt'>" + escapeHtml(fmt(m.totalLiquidBuy)) + "\x3c/div>" +
        "\x3cdiv class='tele-sub'>Instant buy / vendor baseline (-15%)\x3c/div>\x3c/div>" +
        "\x3cdiv class='snap-box'>\x3cdiv class='tele-label'>Playtime &amp; Deaths\x3c/div>" +
        "\x3cdiv class='tele-val'>" + (m.hasAcct ? (m.totalHours.toLocaleString() + " hrs") : "--") + "\x3c/div>" +
        "\x3cdiv class='tele-sub'>" + (m.hasAcct ? (m.totalDeaths.toLocaleString() + " deaths (" + m.deathsPerHour.toFixed(2) + "/hr)") : "Sync API key with characters scope") + "\x3c/div>\x3c/div>" +
        "\x3c/div>" +
        "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>\x3cth>Source\x3c/th>\x3cth>Value\x3c/th>\x3cth>Liquid Gold (sell)\x3c/th>\x3cth>Liquid Gold (buy)\x3c/th>\x3c/tr>\x3c/thead>\x3ctbody>" + rowsHtml + "\x3c/tbody>\x3c/table>\x3c/div>" +
        "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>\x3cth>Character\x3c/th>\x3cth>Lv\x3c/th>\x3cth>Race &amp; Profession\x3c/th>\x3cth>Value\x3c/th>" + (isHome ? "\x3cth>Share of account\x3c/th>" : "") + "\x3cth>Liquid Gold (sell)\x3c/th>\x3cth>Liquid Gold (buy)\x3c/th>\x3cth>Playtime\x3c/th>\x3cth>Deaths\x3c/th>\x3c/tr>\x3c/thead>\x3ctbody>" + charRowsHtml + "\x3c/tbody>\x3c/table>\x3c/div>" +
        "\x3c/div>";
    }

    /* Full 4-Box API Explorer Snapshot Grid inside the Vault Card */
    function renderApiPageSnapshotInner() {
      var allItems = buildAggregatedAccountItems({ ignoreFilters: true });
      var totalItemStacks = 0;
      var totalEstTpCopper = 0;
      for (var i = 0; allItems.length > i; i += 1) {
        totalItemStacks += allItems[i].totalQty;
        totalEstTpCopper += allItems[i].estNetTotal;
      }
      var apSum = computeAchievementPointsSummary();
      var currCount = (state.wallet || []).length;

      return "\x3cdiv style='margin-top:4px;padding-top:12px;border-top:1px solid var(--border-strong);display:flex;flex-direction:column;gap:10px'>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px'>" +
        "\x3cdiv>\x3cstrong style='color:var(--gold-bright);font-size:0.96rem'>API Explorer Snapshot (GW2Efficiency Model)\x3c/strong>" +
        "\x3cdiv class='sub'>Cross-character inventories, bank &amp; material storage • Full account wallet • Achievement points &amp; account inspector\x3c/div>\x3c/div>" +
        "\x3cdiv style='display:flex;gap:8px;flex-wrap:wrap'>\x3cbutton type='button' class='btn btn-gold' data-action='go-api-page'>Open Full API Explorer &rarr;\x3c/button>" +
        "\x3cbutton type='button' class='btn btn-gold' data-action='go-api-page'>Open Full API Explorer &rarr;\x3c/button>" +
        "\x3cbutton type='button' class='btn' data-action='sync-api-deep'>Deep Sync Items &amp; AP\x3c/button>\x3c/div>\x3c/div>" +
        "\x3cdiv class='api-snap-grid'>" +
        "\x3cdiv class='snap-box'>\x3cdiv class='tele-label'>Cross-Character &amp; Storage Items\x3c/div>\x3cdiv class='tele-val'>" + escapeHtml(state.account ? (allItems.length + " unique • " + totalItemStacks.toLocaleString() + " qty") : "--") + "\x3c/div>\x3cdiv class='tele-sub'>Est. TP Net (-15%): \x3cspan class='em-amt'>" + escapeHtml(state.account ? formatGold(totalEstTpCopper) : "--") + "\x3c/span>\x3c/div>\x3c/div>" +
        "\x3cdiv class='snap-box'>\x3cdiv class='tele-label'>Full Account Currencies\x3c/div>\x3cdiv class='tele-val'>" + escapeHtml(state.account ? (currCount + " wallet currencies") : "--") + "\x3c/div>\x3cdiv class='tele-sub'>Gold, Karma, Laurels, Gems, AA &amp; more\x3c/div>\x3c/div>" +
        "\x3cdiv class='snap-box'>\x3cdiv class='tele-label'>Achievement Points Snapshot\x3c/div>\x3cdiv class='tele-val'>" + escapeHtml(state.account ? (apSum.totalEarned.toLocaleString() + " AP") : "--") + "\x3c/div>\x3cdiv class='tele-sub'>" + escapeHtml(state.account ? (apSum.completedCount + " completed • " + apSum.inProgressCount + " active") : "Requires achievements scope") + "\x3c/div>\x3c/div>" +
        "\x3cdiv class='snap-box'>\x3cdiv class='tele-label'>Characters &amp; Account Scopes\x3c/div>\x3cdiv class='tele-val'>" + escapeHtml(state.account ? (state.characters.length + " chars") : "--") + "\x3c/div>\x3cdiv class='tele-sub'>" + (state.apiSyncing ? "Syncing API data..." : ("Status: " + (state.account ? "Connected" : "Standby"))) + "\x3c/div>\x3c/div>" +
        "\x3c/div>" + "\x3c/div>";
    }

    /* Full 12-Tile Central GW2 Account Vault & Telemetry Section */
    function renderGuestOnboardingCard() {
      if (state.account || state.guestCardDismissed) return "";
      return "\x3csection class='audit-strip-card' style='border-color:var(--border-strong);background:linear-gradient(135deg,rgba(20,28,46,0.94),rgba(13,18,30,0.96))'>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px'>" +
        "\x3cdiv>\x3cspan class='badge badge-ok' style='margin-right:6px'>v2.0.0 LAUNCH\x3c/span>" +
        "\x3cstrong style='color:var(--gold-bright);font-size:1rem'>Welcome to Tylex' GW2 App Depository\x3c/strong>" +
        "\x3cdiv class='sub' style='margin-top:3px'>100% browser-side GW2 companion hub — your API key stays strictly on your own device (localStorage &amp; IndexedDB) and is never sent to any external server.\x3c/div>\x3c/div>" +
        "\x3cbutton type='button' class='btn' style='min-height:30px;padding:3px 10px;font-size:0.74rem' data-action='dismiss-guest-card'>Dismiss\x3c/button>\x3c/div>" +
        "\x3cdiv class='api-snap-grid'>" +
        "\x3cdiv class='snap-box'>\x3cdiv class='tele-label'>1. Create a GW2 API Key\x3c/div>" +
        "\x3cdiv class='sub'>Enable \x3ccode>account\x3c/code>, \x3ccode>inventories\x3c/code>, \x3ccode>characters\x3c/code>, \x3ccode>wallet\x3c/code>, \x3ccode>unlocks\x3c/code>, \x3ccode>progression\x3c/code>, \x3ccode>tradingpost\x3c/code>.\x3c/div>" +
        "\x3ca class='btn btn-sky' style='text-decoration:none;display:inline-flex;align-items:center;justify-content:center;margin-top:4px;min-height:32px;font-size:0.76rem' href='https://account.arena.net/applications' target='_blank' rel='noopener noreferrer'>Open ArenaNet API Keys &nearr;\x3c/a>\x3c/div>" +
        "\x3cdiv class='snap-box'>\x3cdiv class='tele-label'>2. Sync Vault (or Multiple Alts)\x3c/div>" +
        "\x3cdiv class='sub'>Paste your 72-character key below to unlock live account valuation, Wizard's Vault, BLTC undercut alerts, and daily Boss/Chest auto-checks.\x3c/div>\x3c/div>" +
        "\x3cdiv class='snap-box'>\x3cdiv class='tele-label'>3. Zero-Key Tools Ready Now\x3c/div>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:6px;margin-top:4px'>" +
        "\x3cbutton type='button' class='btn btn-gold' style='min-height:30px;padding:3px 9px;font-size:0.74rem' data-action='go-events-page'>Event Timers\x3c/button>" +
        "\x3cbutton type='button' class='btn btn-gold' style='min-height:30px;padding:3px 9px;font-size:0.74rem' data-action='go-psna-page'>PSNA / Map Rewards / Rift Farm\x3c/button>" +
        "\x3cbutton type='button' class='btn btn-sky' style='min-height:30px;padding:3px 9px;font-size:0.74rem' data-action='go-item-search-page'>Universal Search\x3c/button>" +
        "\x3cbutton type='button' class='btn' style='min-height:30px;padding:3px 9px;font-size:0.74rem' data-action='go-festivals-page'>Festivals\x3c/button>" +
        "\x3c/div>\x3c/div>\x3c/div>\x3c/section>";
    }

    function renderVaultSection() {
      var acct = state.account;
      var acctLogin = acct && acct.name ? acct.name : "Unsynced";
      var accessExp = acct && Array.isArray(acct.access) ? acct.access.join(", ") : "--";
      var fractalLv = acct && acct.fractal_level !== undefined ? ("Fractal Lv." + acct.fractal_level) : "--";
      var wvwRank = acct && acct.wvw_rank !== undefined ? ("WvW R" + acct.wvw_rank) : "--";
      var apSumVault = computeAchievementPointsSummary();
      var apTotal = acct ? (apSumVault.hydratedCount > 0 ? (apSumVault.totalEarned.toLocaleString() + " AP") : (state.apiSyncing ? "Syncing AP..." : (apSumVault.dailyMonthlyCapped.toLocaleString() + "+ AP"))) : "";
      var fwaStr = acct ? [fractalLv, wvwRank, apTotal].filter(Boolean).join(" • ") : "--";
      var goldVal = getWalletVal(1);
      var karmaVal = getWalletVal(2);
      var laurelVal = getWalletVal(3);
      var gemsVal = getWalletVal(4);
      var shardsVal = getWalletVal(23);
      var aaVal = getWalletVal(63);
      var rosterStr = state.characters.length > 0 ? state.characters.map(function (c) { return typeof c === "string" ? c : (c.name || ""); }).filter(Boolean).join(", ") : (acct ? "0 characters" : "--");
      var scopesStr = state.tokenInfo && Array.isArray(state.tokenInfo.permissions) ? state.tokenInfo.permissions.join(", ") : "--";
      var wlBadgeText = isOwner() ? "OWNER ADMIN + WHITELISTED" : (isWhitelisted() ? "WHITELISTED" : "PUBLIC / PIN READY");

      return "\x3csection class='vault-card'>" +
        "\x3cdiv class='vault-top'>\x3cdiv>\x3cstrong style='color:var(--gold-bright);font-size:1.02rem'>Central GW2 Account Vault &amp; Telemetry\x3c/strong>" +
        "\x3cdiv class='sub'>Central API injection • API-confirmed account whitelist &amp; persistent Guild PIN unlocks • IndexedDB &amp; Vault • Last sync: " + escapeHtml(state.lastSync) + "\x3c/div>\x3c/div>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:8px;align-items:center'>" +
        "\x3cinput type='password' class='input' id='vaultApiKeyInput' placeholder='72-char GW2 API Key' autocomplete='off'/>" +
        "\x3cbutton type='button' class='btn btn-gold' data-action='save-api-key'>Sync Key\x3c/button>" +
        "\x3cbutton type='button' class='btn' data-action='refresh-all'>Refresh\x3c/button>" +
        "\x3cbutton type='button' class='btn btn-sky' data-action='open-accounts-modal'>Alts (" + (state.savedAccounts ? state.savedAccounts.length : 0) + ")\x3c/button>" +
        "\x3cbutton type='button' class='btn' data-action='wipe-api-key'>Wipe Key\x3c/button>\x3c/div>\x3c/div>" +
        (function () {
          if (!state.account || !state.tokenInfo || !Array.isArray(state.tokenInfo.permissions)) return "";
          var perms = state.tokenInfo.permissions;
          var wanted = [
            { s: "tradingpost", desc: "BLTC Orders & Undercuts" },
            { s: "progression", desc: "Wizard's Vault, Bosses & Chests" },
            { s: "unlocks", desc: "Dyes, Mounts, Skins & Recipes" },
            { s: "inventories", desc: "Bank, Shared & Materials" },
            { s: "characters", desc: "Character Bags & Playtime" }
          ];
          var missing = wanted.filter(function (w) { return perms.indexOf(w.s) === -1; });
          if (missing.length === 0) return "";
          return "\x3cdiv style='background:rgba(245,158,11,0.12);border:1px dashed rgba(245,158,11,0.55);border-radius:8px;padding:7px 10px;font-size:0.78rem;color:#fde68a;display:flex;flex-wrap:wrap;gap:6px;align-items:center'>" +
            "\x3cstrong>Optional API Scopes Missing:\x3c/strong> " +
            missing.map(function (m) { return "\x3ccode>" + escapeHtml(m.s) + "\x3c/code> (" + escapeHtml(m.desc) + ")"; }).join(" • ") +
            "\x3c/div>";
        })() +
        "\x3cdiv class='vault-grid'>" +
        "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Synced GW2 Account\x3c/div>\x3cdiv class='tele-val'>" + escapeHtml(acctLogin) + "\x3c/div>\x3cdiv class='tele-sub'>" + escapeHtml(wlBadgeText) + "\x3c/div>\x3c/div>" +
        "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Access &amp; Expacs\x3c/div>\x3cdiv class='tele-val'>" + escapeHtml(accessExp) + "\x3c/div>\x3cdiv class='tele-sub'>Verified via /v2/account\x3c/div>\x3c/div>" +
        "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Fractal / WvW / AP\x3c/div>\x3cdiv class='tele-val'>" + escapeHtml(fwaStr) + "\x3c/div>\x3cdiv class='tele-sub'>Account progression\x3c/div>\x3c/div>" +
        "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Token &amp; Sync Time\x3c/div>\x3cdiv class='tele-val'>" + (state.apiKey ? "Key Stored" : "Standby") + "\x3c/div>\x3cdiv class='tele-sub'>" + escapeHtml(state.lastSync) + "\x3c/div>\x3c/div>" +
        "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Gold (Coin)\x3c/div>\x3cdiv class='tele-val'>" + (goldVal !== null ? formatGold(goldVal) : "--") + "\x3c/div>\x3cdiv class='tele-sub'>Wallet ID #1\x3c/div>\x3c/div>" +
        "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Karma\x3c/div>\x3cdiv class='tele-val'>" + (karmaVal !== null ? karmaVal.toLocaleString() : "--") + "\x3c/div>\x3cdiv class='tele-sub'>Wallet ID #2\x3c/div>\x3c/div>" +
        "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Laurels\x3c/div>\x3cdiv class='tele-val'>" + (laurelVal !== null ? laurelVal.toLocaleString() : "--") + "\x3c/div>\x3cdiv class='tele-sub'>Wallet ID #3\x3c/div>\x3c/div>" +
        "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Gems\x3c/div>\x3cdiv class='tele-val'>" + (gemsVal !== null ? gemsVal.toLocaleString() : "--") + "\x3c/div>\x3cdiv class='tele-sub'>Wallet ID #4\x3c/div>\x3c/div>" +
        "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Spirit Shards\x3c/div>\x3cdiv class='tele-val'>" + (shardsVal !== null ? shardsVal.toLocaleString() : "--") + "\x3c/div>\x3cdiv class='tele-sub'>Wallet ID #23\x3c/div>\x3c/div>" +
        "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Astral Acclaim\x3c/div>\x3cdiv class='tele-val'>" + (aaVal !== null ? aaVal.toLocaleString() : "--") + "\x3c/div>\x3cdiv class='tele-sub'>Wallet ID #63\x3c/div>\x3c/div>" +
        "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Character Roster\x3c/div>\x3cdiv class='tele-val' style='font-size:0.84rem'>" + escapeHtml(rosterStr) + "\x3c/div>\x3cdiv class='tele-sub'>" + state.characters.length + " characters\x3c/div>\x3c/div>" +
        "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Active Token Scopes\x3c/div>\x3cdiv class='tele-val' style='font-size:0.82rem'>" + escapeHtml(scopesStr) + "\x3c/div>\x3cdiv class='tele-sub'>/v2/tokeninfo\x3c/div>\x3c/div>" +
        "\x3c/div>" +
        "\x3cdiv style='margin-top:4px;padding-top:12px;border-top:1px solid var(--border-strong);display:flex;flex-direction:column;gap:10px'>" +
        renderHomeDailyCommandStrip() +
        renderHomeMapBonusCard() +
        renderHomeWizardsVaultAndCraftingStrip(true) +
        renderHomeApiSnapshotCard() +
        "\x3c/div>" +
        "\x3c/section>";
    }

