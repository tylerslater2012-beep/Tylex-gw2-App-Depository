/* ============================================================================
   Tylex' GW2 App Depository - shell part 20 of 44: pact-supply-pages
   Pact Supply page and its sub-tabs (Map Bonus, recipe pool, spotted).
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 9492-10215.
   ============================================================================ */
    function renderPsnaMbrpSubTab(mappingMatOwned) {
      var mb = state.mbrp;
      var curWeek = getCurrentMbrpWeekNumber();
      var selWeek = (mb.selectedWeek >= 1 && 8 >= mb.selectedWeek) ? mb.selectedWeek : curWeek;

      if (!mb.weeks) {
        return "\x3cdiv class='attach-banner'>" +
          "\x3cspan class='badge'>" + (mb.loading ? "SYNCING GW2 WIKI + TP..." : "MAP BONUS PROFIT STANDBY") + "\x3c/span>" +
          "\x3ch3 style='margin:0;color:var(--gold-bright)'>" + (mb.loading ? "Building Live 8-Week Map Bonus Reward Profit Tracker..." : "Sync Live 8-Week Map Bonus Reward Profit") + "\x3c/h3>" +
          "\x3cdiv class='sub' id='mbrpSyncProgressText' style='max-width:580px'>" + escapeHtml(mb.loading ? (mb.progressMsg || "Fetching 8-week Core Tyria reward tracks & live Trading Post prices...") : (mb.error || "Pulls all 21 Core Tyria map bonus reward tracks across Weeks 1–8 from GW2 Wiki and calculates real-time -15% Trading Post profit + Shiny Bauble vendor values.")) + "\x3c/div>" +
          "\x3cdiv style='display:flex;gap:8px;flex-wrap:wrap;margin-top:4px'>" +
          "\x3cbutton type='button' class='btn btn-gold' data-action='sync-mbrp'>" + (mb.loading ? "Syncing..." : "Sync Live 8-Week Profit Now") + "\x3c/button>" +
          "\x3ca class='btn btn-sky' style='text-decoration:none;display:inline-flex;align-items:center' href='https://wiki.guildwars2.com/wiki/Map_bonus_reward/profit' target='_blank' rel='noopener noreferrer'>Open Wiki MBRP &nearr;\x3c/a>" +
          "\x3c/div>\x3c/div>";
      }

      /* Compute top map for every week (1..8) so we can highlight Current Week Best + All-Time 8-Week Peak */
      var weekBest = Object.create(null);
      var overallBest = null;
      for (var w = 1; 8 >= w; w += 1) {
        var wRanked = computeRankedZonesForWeek(w, mb.priceMode);
        var byProfit = wRanked.slice().sort(function (a, b) { return b.totalCopper - a.totalCopper; });
        weekBest[w] = byProfit[0] || null;
        if (byProfit[0] && (!overallBest || byProfit[0].totalCopper > overallBest.totalCopper)) {
          overallBest = byProfit[0];
        }
      }

      var curWeekTop = weekBest[curWeek];
      var selRanked = computeRankedZonesForWeek(selWeek, mb.priceMode);
      var stockNowVal = (mappingMatOwned !== null && curWeekTop) ? Math.round((curWeekTop.totalCopper / 40) * mappingMatOwned) : null;
      var stockPeakVal = (mappingMatOwned !== null && overallBest) ? Math.round((overallBest.totalCopper / 40) * mappingMatOwned) : null;
      var peakWaitWks = overallBest ? weeksUntilMbrpWeek(overallBest.week) : 0;

      var topCallouts = "\x3cdiv class='psna-kpi-grid'>" +
        "\x3cdiv class='tele-tile' style='border-color:rgba(72,213,151,0.5)'>\x3cdiv class='tele-label'>Active Cycle • Week " + curWeek + " of 8\x3c/div>" +
        "\x3cdiv class='tele-val' style='color:var(--emerald-bright)'>" + escapeHtml(curWeekTop ? curWeekTop.zone : "--") + "\x3c/div>" +
        "\x3cdiv class='tele-sub'>" + (curWeekTop ? (formatGold(curWeekTop.totalCopper) + " / 40 mats (" + formatGold(curWeekTop.perMatCopper) + " each)") : "--") + " • Rotates in \x3cstrong id='psnaMbrpCountdown'>" + escapeHtml(formatMbrpRotationCountdown(getMsUntilNextMbrpRotation())) + "\x3c/strong>\x3c/div>\x3c/div>" +
        "\x3cdiv class='tele-tile' style='border-color:var(--border-strong)'>\x3cdiv class='tele-label'>Best Across All 8 Weeks (Hoard Target)\x3c/div>" +
        "\x3cdiv class='tele-val'>" + escapeHtml(overallBest ? (overallBest.zone + " (Week " + overallBest.week + ")") : "--") + "\x3c/div>" +
        "\x3cdiv class='tele-sub'>" + (overallBest ? (formatGold(overallBest.totalCopper) + " / 40 mats • " + (peakWaitWks === 0 ? "LIVE THIS WEEK!" : ("In " + peakWaitWks + " week" + (peakWaitWks === 1 ? "" : "s") + " (Thu 20:00 UTC)"))) : "--") + "\x3c/div>\x3c/div>" +
        "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Your Owned Mapping Materials Value\x3c/div>" +
        "\x3cdiv class='tele-val'>" + (stockNowVal !== null ? formatGold(stockNowVal) : "Sync API Key") + "\x3c/div>" +
        "\x3cdiv class='tele-sub'>" + (stockPeakVal !== null ? (mappingMatOwned.toLocaleString() + " mats now • Peak Week " + overallBest.week + ": \x3cspan class='em-amt'>" + formatGold(stockPeakVal) + "\x3c/span>") : "Sync your GW2 API key to value your stock") + "\x3c/div>\x3c/div>" +
        "\x3c/div>";

      var controlsBar = "\x3cdiv class='psna-route-bar'>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:6px;align-items:center'>" +
        "\x3cbutton type='button' class='" + (mb.priceMode === "sell" ? "btn btn-gold" : "btn") + "' data-action='mbrp-price-mode' data-mode='sell'>Sell Listing (-15% Tax)\x3c/button>" +
        "\x3cbutton type='button' class='" + (mb.priceMode === "buy" ? "btn btn-gold" : "btn") + "' data-action='mbrp-price-mode' data-mode='buy'>Instant Buy Order (-15% Tax)\x3c/button>" +
        "\x3cbutton type='button' class='" + (mb.sortMode === "profit" ? "btn btn-sky" : "btn") + "' data-action='mbrp-sort-mode' data-sort='profit'>Sort: Profit\x3c/button>" +
        "\x3cbutton type='button' class='" + (mb.sortMode === "zone" ? "btn btn-sky" : "btn") + "' data-action='mbrp-sort-mode' data-sort='zone'>Sort: Zone A–Z\x3c/button>" +
        "\x3c/div>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:6px;align-items:center'>" +
        "\x3cspan class='sub' style='font-size:0.74rem'>" + escapeHtml(mb.sourceLabel || "GW2 Wiki + TP API") + " • Wiki: " + escapeHtml(mb.lastFetched) + " • TP (1m): " + escapeHtml(mb.tpLastSynced || mb.lastFetched) + "\x3c/span>" +
        "\x3cbutton type='button' class='btn btn-sky' data-action='sync-mbrp'>" + (mb.loading ? "Syncing..." : "Refresh Profit &amp; TP") + "\x3c/button>" +
        "\x3ca class='btn' style='text-decoration:none;display:inline-flex;align-items:center' href='https://wiki.guildwars2.com/wiki/Map_bonus_reward/profit' target='_blank' rel='noopener noreferrer'>Wiki MBRP &nearr;\x3c/a>" +
        "\x3c/div>\x3c/div>";

      /* 8-Week Selector Pills */
      var pillsHtml = "\x3cdiv class='mbrp-week-pills'>";
      for (var wp = 1; 8 >= wp; wp += 1) {
        var wb = weekBest[wp];
        var isCur = wp === curWeek;
        var isSel = wp === selWeek;
        var cls = "mbrp-week-pill" + (isSel ? " active" : "") + (isCur ? " is-now" : "");
        pillsHtml += "\x3cbutton type='button' class='" + cls + "' data-action='mbrp-select-week' data-week='" + wp + "'>" +
          "\x3cdiv style='display:flex;justify-content:space-between;align-items:center;gap:4px'>" +
          "\x3cstrong style='color:var(--gold-bright);font-size:0.82rem'>Week " + wp + "\x3c/strong>" +
          (isCur ? "\x3cspan class='badge badge-ok'>NOW\x3c/span>" : (overallBest && overallBest.week === wp ? "\x3cspan class='badge badge-pin'>PEAK\x3c/span>" : "")) +
          "\x3c/div>" +
          "\x3cdiv class='em-amt' style='font-size:0.8rem'>" + (wb ? formatGold(wb.totalCopper) : "--") + "\x3c/div>" +
          "\x3cdiv class='sub' style='font-size:0.7rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap'>" + escapeHtml(wb ? wb.zone : "Standby") + "\x3c/div>" +
          "\x3c/button>";
      }
      pillsHtml += "\x3c/div>";

      /* Ranked Map Profit Table with Expandable 40-Reward Item Breakdown */
      var rowsHtml = "";
      selRanked.forEach(function (zr, zIdx) {
        var rowKey = selWeek + ":" + zr.zone;
        var isExpanded = mb.expandedZoneKey === rowKey;
        var topChips = zr.items.slice(0, 3).map(function (it) {
          return "\x3cspan class='mbrp-drop-chip'>\x3cimg class='item-icon' style='width:18px;height:18px' src='" + escapeHtml(it.icon) + "' alt=''/> " +
            "\x3cspan>" + it.qty + "x " + escapeHtml(it.name) + "\x3c/span>\x3c/span>";
        }).join("");

        rowsHtml += "\x3ctr class='clickable-row" + (zIdx === 0 && mb.sortMode === "profit" ? " psna-row-active" : "") + "' data-action='mbrp-toggle-zone' data-zone-key='" + escapeHtml(rowKey) + "'>" +
          "\x3ctd class='sub'>#" + (zIdx + 1) + "\x3c/td>" +
          "\x3ctd>\x3cstrong style='color:var(--text-main)'>" + escapeHtml(zr.zone) + "\x3c/strong>" + (zIdx === 0 && mb.sortMode === "profit" ? " \x3cspan class='badge badge-ok'>TOP\x3c/span>" : "") + "\x3c/td>" +
          "\x3ctd class='em-amt'>" + escapeHtml(formatGold(zr.totalCopper)) + "\x3c/td>" +
          "\x3ctd class='gold-amt'>" + escapeHtml(formatGold(zr.perMatCopper)) + "\x3c/td>" +
          "\x3ctd class='sky-amt'>" + escapeHtml(formatGold(zr.per1kKarmaCopper)) + "\x3c/td>" +
          "\x3ctd style='white-space:normal;min-width:260px'>\x3cdiv class='mbrp-drop-chips'>" + topChips + "\x3c/div>\x3c/td>" +
          "\x3ctd>\x3cspan class='sub'>" + (isExpanded ? "Hide &#9650;" : (zr.stepsCount + " Steps &#9660;")) + (zr.unresolvedItemsCount > 0 ? (" • " + zr.unresolvedItemsCount + " ID?") : "") + "\x3c/span>\x3c/td>" +
          "\x3c/tr>";

        if (isExpanded) {
          var subRows = zr.items.map(function (it) {
            return "\x3ctr>" +
              "\x3ctd>\x3cimg class='item-icon' style='width:22px;height:22px' src='" + escapeHtml(it.icon) + "' alt=''/> \x3cstrong style='margin-left:6px'>" + escapeHtml(it.name) + "\x3c/strong>" + (it.itemId ? (" \x3cspan class='sub'>#" + it.itemId + "\x3c/span>") : "") + "\x3c/td>" +
              "\x3ctd class='sky-amt'>" + it.qty.toLocaleString() + "\x3c/td>" +
              "\x3ctd class='sub'>" + escapeHtml(it.sourceKind) + "\x3c/td>" +
              "\x3ctd class='gold-amt'>" + (it.unitNet > 0 ? formatGold(it.unitNet) : "--") + "\x3c/td>" +
              "\x3ctd class='em-amt'>" + (it.totalNet > 0 ? formatGold(it.totalNet) : "--") + "\x3c/td>" +
              "\x3c/tr>";
          }).join("");
          rowsHtml += "\x3ctr>\x3ctd colspan='7' style='padding:0'>\x3cdiv class='mbrp-expand-panel'>" +
            "\x3cdiv style='display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:6px'>" +
            "\x3cstrong style='color:var(--gold-bright);font-size:0.84rem'>" + escapeHtml(zr.zone) + " — Week " + selWeek + " Complete 40-Reward Breakdown (8,000 pts / 40 Pact Scout's Mapping Materials)\x3c/strong>" +
            "\x3ca class='ext-link' style='font-size:0.78rem' href='" + escapeHtml(buildWikiPageUrl(zr.zone + "#Map_bonus_rewards")) + "' target='_blank' rel='noopener noreferrer'>Full Wiki 40-Step Sequence &nearr;\x3c/a>" +
            "\x3c/div>" +
            "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>\x3cth>Reward Item\x3c/th>\x3cth>Total Qty (40 Steps)\x3c/th>\x3cth>Pricing Source\x3c/th>\x3cth>Unit Net\x3c/th>\x3cth>Subtotal Net\x3c/th>\x3c/tr>\x3c/thead>\x3ctbody>" + subRows + "\x3c/tbody>\x3c/table>\x3c/div>" +
            "\x3c/div>\x3c/td>\x3c/tr>";
        }
      });

      var tableHtml = "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>" +
        "\x3cth>#\x3c/th>\x3cth>Core Tyria Map (Week " + selWeek + (selWeek === curWeek ? " — Active Now" : "") + ")\x3c/th>" +
        "\x3cth>Net Profit (40 Mats)\x3c/th>\x3cth>Per Mapping Mat\x3c/th>\x3cth>Gold / 1k Karma\x3c/th>\x3cth>Top Value Rewards\x3c/th>\x3cth>Details\x3c/th>" +
        "\x3c/tr>\x3c/thead>\x3ctbody>" +
        (rowsHtml || "\x3ctr>\x3ctd colspan='7' class='sub' style='text-align:center;padding:16px'>No maps found for Week " + selWeek + " — click Refresh Profit &amp; TP.\x3c/td>\x3c/tr>") +
        "\x3c/tbody>\x3c/table>\x3c/div>" +
        "\x3cdiv class='sub'>Note: Pact Scout's Mapping Materials only advance Central Tyria map bonus reward tracks (200 pts per material; 40 materials = 1 full track of 8,000 pts, including the 10x rewards at steps 20 and 40). Non-tradable vendor items such as Shiny Baubles use their official ArenaNet /v2/items vendor value.\x3c/div>";

      return topCallouts + controlsBar + pillsHtml + tableHtml;
    }

    function getSpottedVendorsForRecipe(rc, liveRow) {
      var ps = state.psna;
      var spottedMap = getPsnaSpottedMapToday();
      var matches = [];
      if (!rc || !ps.data || !Array.isArray(ps.data.agents)) return matches;
      var rcKey = normalizeItemLookupKey(rc.name);
      var rcShort = normalizeItemLookupKey(rc.name.replace(/^recipe:\s*/i, ""));

      for (var i = 0; ps.data.agents.length > i; i += 1) {
        var spName = spottedMap[String(i)];
        if (!spName) continue;
        var spKey = normalizeItemLookupKey(spName);
        var spShort = normalizeItemLookupKey(spName.replace(/^recipe:\s*/i, ""));
        if (spKey === rcKey || spShort === rcShort) {
          var ag = ps.data.agents[i];
          var loc = liveRow && liveRow.locations && liveRow.locations[i] ? liveRow.locations[i] : {};
          matches.push({
            agentIdx: i,
            agentName: ag.name,
            region: ag.region,
            location: loc.location || "",
            waypoint: loc.waypointChatlink || loc.wikiRowChatlink || "",
            source: getPsnaSpottedSourceToday(i)
          });
        }
      }
      return matches;
    }

    function renderPsnaRecipePoolSubTab(liveRow) {
      var ps = state.psna;
      var rq = (ps.recipeSearch || "").trim().toLowerCase();
      var rFilt = ps.recipeFilter || "all";
      var rSort = ps.recipeSort || "spotted";
      var visitedMap = getPsnaVisitedMapToday();

      var allRows = (ps.data.recipes || []).map(function (rc) {
        var meta = rc.itemId ? (state.itemCatalog[rc.itemId] || {}) : {};
        var tp = getBestTpListingForSheet(rc);
        var sellRaw = tp && tp.sells ? Number(tp.sells.unit_price || 0) : 0;
        var buyRaw = tp && tp.buys ? Number(tp.buys.unit_price || 0) : 0;
        var tpValue = sellRaw > 0 ? sellRaw : buyRaw;
        var sellNet = sellRaw > 0 ? Math.round(sellRaw * 0.85) : 0;
        var buyNet = buyRaw > 0 ? Math.round(buyRaw * 0.85) : 0;
        var karmaCost = Number(rc.karmaCost || 25200);
        var per1kKarma = tpValue > 0 && karmaCost > 0 ? Math.round(tpValue / (karmaCost / 1000)) : 0;
        var unlockInfo = getRecipeUnlockInfo(rc);
        var unlockState = getRecipeUnlockStatus(rc);
        var discText = getDisciplinesSummaryForSheet(rc);
        var spottedVendors = getSpottedVendorsForRecipe(rc, liveRow);
        var vendorSearchStr = spottedVendors.map(function (v) { return v.agentName + " " + v.region + " " + v.location; }).join(" ").toLowerCase();
        return {
          rc: rc,
          icon: safeIconUrl(meta.icon),
          sellRaw: sellRaw,
          buyRaw: buyRaw,
          sellNet: sellNet,
          buyNet: buyNet,
          tpValue: tpValue,
          karmaCost: karmaCost,
          per1kKarma: per1kKarma,
          unlockInfo: unlockInfo,
          unlockState: unlockState,
          discText: discText,
          spottedVendors: spottedVendors,
          isSpotted: spottedVendors.length > 0,
          vendorSearchStr: vendorSearchStr
        };
      });

      var spottedTotal = allRows.filter(function (row) { return row.isSpotted; }).length;
      var neededTotal = allRows.filter(function (row) { return row.unlockState === "needed"; }).length;
      var unlockedTotal = allRows.filter(function (row) { return row.unlockState === "unlocked"; }).length;
      var matchedIdsTotal = allRows.filter(function (row) { return row.rc.itemId > 0; }).length;
      var tpPricedTotal = allRows.filter(function (row) { return row.tpValue > 0; }).length;

      var enriched = allRows.filter(function (row) {
        if (rq &&
          row.rc.name.toLowerCase().indexOf(rq) === -1 &&
          row.rc.tier.toLowerCase().indexOf(rq) === -1 &&
          row.rc.rarity.toLowerCase().indexOf(rq) === -1 &&
          row.discText.toLowerCase().indexOf(rq) === -1 &&
          row.vendorSearchStr.indexOf(rq) === -1) return false;
        if (rFilt === "spotted" && !row.isSpotted) return false;
        if (rFilt === "needed" && row.unlockState !== "needed") return false;
        if (rFilt === "unlocked" && row.unlockState !== "unlocked") return false;
        if (rFilt === "tradable" && 0 >= row.tpValue) return false;
        if (rFilt === "bound" && !row.rc.accountBound) return false;
        return true;
      });

      if (rSort === "name") {
        enriched.sort(function (a, b) { return a.rc.name.localeCompare(b.rc.name); });
      } else if (rSort === "karma") {
        enriched.sort(function (a, b) { return a.karmaCost - b.karmaCost || b.tpValue - a.tpValue; });
      } else if (rSort === "roi") {
        enriched.sort(function (a, b) { return b.per1kKarma - a.per1kKarma || a.rc.name.localeCompare(b.rc.name); });
      } else if (rSort === "needed") {
        enriched.sort(function (a, b) {
          var aNeed = a.unlockState === "needed" ? 1 : 0;
          var bNeed = b.unlockState === "needed" ? 1 : 0;
          if (aNeed !== bNeed) return bNeed - aNeed;
          if (a.isSpotted !== b.isSpotted) return a.isSpotted ? -1 : 1;
          return b.tpValue - a.tpValue || a.rc.name.localeCompare(b.rc.name);
        });
      } else if (rSort === "spotted") {
        enriched.sort(function (a, b) {
          if (a.isSpotted !== b.isSpotted) return a.isSpotted ? -1 : 1;
          return b.tpValue - a.tpValue || a.rc.name.localeCompare(b.rc.name);
        });
      } else {
        enriched.sort(function (a, b) { return b.tpValue - a.tpValue || a.rc.name.localeCompare(b.rc.name); });
      }

      var unlockSummaryHtml = "";
      if (state.accountRecipesLoaded) {
        unlockSummaryHtml = "Synced account unlocks: \x3cstrong style='color:var(--emerald-bright)'>" + unlockedTotal + " known\x3c/strong> • \x3cstrong style='color:#fcd34d'>" + neededTotal + " needed\x3c/strong> • \x3cstrong style='color:var(--sky)'>" + spottedTotal + " spotted up today\x3c/strong>.";
      } else if (state.accountRecipesScopeMissing) {
        unlockSummaryHtml = "\x3cspan class='badge badge-pin'>API Key Missing 'unlocks' Scope\x3c/span> Enable the \x3ccode>unlocks\x3c/code> permission on your GW2 API key at account.arena.net to track known vs. needed recipes.";
      } else if (state.account) {
        unlockSummaryHtml = "Syncing your \x3ccode>/v2/account/recipes\x3c/code> unlock list...";
      } else {
        unlockSummaryHtml = "Sync your GW2 API key (with \x3ccode>unlocks\x3c/code> scope) on Depository Home to highlight which recipes your account still needs.";
      }

      var feedCls = ps.spottedFeedStatus === "LIVE"
        ? "badge badge-ok"
        : (ps.spottedFeedStatus === "RELAY-NEEDED" ? "badge badge-pin" : "badge badge-mod-lock");

      return "\x3cdiv style='display:flex;flex-direction:column;gap:10px'>" +
        "\x3cdiv class='psna-route-bar'>" +
        "\x3cdiv style='max-width:740px'>" +
        "\x3cstrong style='color:var(--gold-bright);font-size:0.9rem'>PSNA Daily Recipe Pool, Spotted Vendors &amp; Account Unlocks (" + enriched.length + " shown)\x3c/strong>" +
        "\x3cdiv class='sub'>" + unlockSummaryHtml + " Live Spotted Feed: \x3cspan class='" + feedCls + "'>" + escapeHtml(ps.spottedFeedStatus) + "\x3c/span>" +
        (ps.spottedFeedStatus !== "LIVE" ? (" • \x3ca class='ext-link' href='https://gw2timer.com/' target='_blank' rel='noopener noreferrer'>GW2Timer &nearr;\x3c/a>") : "") +
        "\x3c/div>" +
        (ps.recipesProgressMsg ? ("\x3cdiv class='sub' style='color:var(--sky);margin-top:4px'>" + escapeHtml(ps.recipesProgressMsg) + "\x3c/div>") : "") +
        (ps.recipesError ? ("\x3cdiv style='color:#fecdd3;font-size:0.78rem;margin-top:4px'>" + escapeHtml(ps.recipesError) + "\x3c/div>") : "") +
        "\x3c/div>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:6px;align-items:center'>" +
        "\x3cspan class='badge badge-ok'>Matched: " + matchedIdsTotal + "/" + allRows.length + " • TP (1m): " + escapeHtml(ps.recipesLastSynced) + "\x3c/span>" +
        "\x3cbutton type='button' class='btn btn-sky' data-action='psna-refresh-recipes'>" + (ps.recipePricingBusy ? "Syncing..." : "Sync Recipes &amp; Spotted Now") + "\x3c/button>" +
        "\x3cbutton type='button' class='btn' data-action='psna-open-relay-modal'>" + (ps.spottedFeedUrl ? "Auto-Sync Relay: ON" : "Connect Auto-Sync Relay") + "\x3c/button>\x3c/div>" +
        "\x3c/div>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:8px;align-items:center'>" +
        "\x3cinput type='text' class='input' id='psnaRecipeSearchInput' value='" + escapeHtml(ps.recipeSearch) + "' placeholder='Search recipe name, vendor NPC, discipline, rarity...' style='flex:1;min-width:220px'/>" +
        "\x3cselect class='select' id='psnaRecipeFilterSelect' style='min-width:210px'>" +
        "\x3coption value='all'" + (rFilt === "all" ? " selected" : "") + ">All Pool Recipes (" + allRows.length + ")\x3c/option>" +
        "\x3coption value='spotted'" + (rFilt === "spotted" ? " selected" : "") + ">Spotted Up Today (" + spottedTotal + ")\x3c/option>" +
        "\x3coption value='needed'" + (rFilt === "needed" ? " selected" : "") + ">Needed on My Account (" + neededTotal + ")\x3c/option>" +
        "\x3coption value='unlocked'" + (rFilt === "unlocked" ? " selected" : "") + ">Already Unlocked (" + unlockedTotal + ")\x3c/option>" +
        "\x3coption value='tradable'" + (rFilt === "tradable" ? " selected" : "") + ">With Live TP Price (" + tpPricedTotal + ")\x3c/option>" +
        "\x3coption value='bound'" + (rFilt === "bound" ? " selected" : "") + ">Account Bound Only\x3c/option>" +
        "\x3c/select>" +
        "\x3cselect class='select' id='psnaRecipeSortSelect' style='min-width:205px'>" +
        "\x3coption value='spotted'" + (rSort === "spotted" ? " selected" : "") + ">Sort: Up Today First + TP Value\x3c/option>" +
        "\x3coption value='tp-desc'" + (rSort === "tp-desc" ? " selected" : "") + ">Sort: Highest TP Value\x3c/option>" +
        "\x3coption value='needed'" + (rSort === "needed" ? " selected" : "") + ">Sort: Needed First + Up Today\x3c/option>" +
        "\x3coption value='roi'" + (rSort === "roi" ? " selected" : "") + ">Sort: Gold Saved / 1k Karma\x3c/option>" +
        "\x3coption value='name'" + (rSort === "name" ? " selected" : "") + ">Sort: Name A–Z\x3c/option>" +
        "\x3coption value='karma'" + (rSort === "karma" ? " selected" : "") + ">Sort: Lowest Karma\x3c/option>" +
        "\x3c/select>" +
        "\x3c/div>" +
        "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>\x3cth>Recipe &amp; Discipline\x3c/th>\x3cth>Spotted\x3c/th>\x3cth>Vendor / NPC\x3c/th>\x3cth>Rarity\x3c/th>\x3cth>Karma Cost\x3c/th>\x3cth>Account Unlock\x3c/th>\x3cth>Live TP Value (Sell / Buy)\x3c/th>\x3cth>Gold / 1k Karma\x3c/th>\x3c/tr>\x3c/thead>\x3ctbody>" +
        (enriched.length
          ? enriched.map(function (row) {
              var ui = row.unlockInfo;
              var uBadge = "\x3cspan class='sub'>--\x3c/span>";
              if (ui.status === "unlocked") {
                uBadge = "\x3cspan class='badge badge-ok'>UNLOCKED" + (ui.total > 1 ? (" (" + ui.known + "/" + ui.total + ")") : "") + "\x3c/span>";
              } else if (ui.status === "partial") {
                uBadge = "\x3cspan class='badge badge-pin'>PARTIAL (" + ui.known + "/" + ui.total + ")\x3c/span>";
              } else if (ui.status === "needed") {
                uBadge = "\x3cspan class='badge badge-pin'>NEEDED" + (ui.total > 1 ? (" (0/" + ui.total + ")") : "") + "\x3c/span>";
              } else if (ui.status === "no-scope") {
                uBadge = "\x3cspan class='badge badge-lock'>No 'unlocks' scope\x3c/span>";
              } else if (ui.status === "loading") {
                uBadge = "\x3cspan class='sub'>Syncing...\x3c/span>";
              } else if (ui.status === "no-key") {
                uBadge = "\x3cspan class='sub'>Sync API key\x3c/span>";
              }

              var spottedCell = row.isSpotted
                ? ("\x3cdiv style='display:flex;flex-direction:column;gap:3px'>\x3cspan class='badge badge-ok'>UP TODAY\x3c/span>\x3cspan class='sub' style='font-size:0.68rem'>" + escapeHtml(row.spottedVendors[0].source || "Live") + "\x3c/span>\x3c/div>")
                : "\x3cspan class='sub'>--\x3c/span>";

              var vendorCell = "\x3cspan class='sub'>--\x3c/span>";
              if (row.isSpotted) {
                vendorCell = row.spottedVendors.map(function (v) {
                  return "\x3cdiv style='display:flex;flex-direction:column;gap:3px;margin-bottom:2px'>" +
                    "\x3cstrong style='color:var(--gold-bright);font-size:0.8rem'>" + escapeHtml(v.agentName) + "\x3c/strong>" +
                    "\x3cdiv style='display:flex;align-items:center;gap:5px;flex-wrap:wrap'>" +
                    "\x3cspan class='sub' style='font-size:0.71rem'>" + escapeHtml(v.location || v.region) + "\x3c/span>" +
                    (v.waypoint
                      ? ("\x3cbutton type='button' class='btn' style='padding:1px 6px;min-height:22px;font-size:0.69rem;font-family:monospace' data-action='psna-copy-agent-wp' data-agent-idx='" + v.agentIdx + "' data-wp='" + escapeHtml(v.waypoint) + "' data-wp-label='" + escapeHtml(v.agentName + " — " + (v.location || v.region)) + "'>" + escapeHtml(v.waypoint) + (visitedMap[String(v.agentIdx)] ? " &#10003;" : "") + "\x3c/button>")
                      : "") +
                    "\x3c/div>\x3c/div>";
                }).join("");
              }

              var tpCell = "";
              if (row.sellRaw > 0 || row.buyRaw > 0) {
                tpCell = "\x3cspan class='em-amt'>" + formatGold(row.sellRaw > 0 ? row.sellRaw : row.buyRaw) + "\x3c/span>" +
                  (row.buyRaw > 0 && row.sellRaw > 0 ? (" \x3cspan class='sub'>(Buy: " + formatGold(row.buyRaw) + ")\x3c/span>") : "") +
                  (row.rc.accountBound ? " \x3cspan class='badge badge-mod-lock'>Karma Bound\x3c/span>" : "");
              } else if (row.rc.accountBound) {
                tpCell = "\x3cspan class='badge badge-lock'>Account Bound (Karma Only)\x3c/span>";
              } else {
                tpCell = "\x3cspan class='sub'>No TP listing\x3c/span>";
              }

              return "\x3ctr" + (row.isSpotted ? " class='psna-row-active'" : "") + ">" +
                "\x3ctd style='white-space:normal;min-width:240px'>\x3cdiv style='display:flex;align-items:center;gap:7px'>\x3cimg class='item-icon' style='width:22px;height:22px;flex-shrink:0' src='" + escapeHtml(row.icon) + "' alt=''/>\x3cdiv>\x3ca class='ext-link' href='" + escapeHtml(row.rc.wikiUrl) + "' target='_blank' rel='noopener noreferrer'>" + escapeHtml(row.rc.name) + "\x3c/a>" +
                (row.discText ? ("\x3cdiv class='sub' style='font-size:0.71rem'>" + escapeHtml(row.discText) + "\x3c/div>") : "") +
                "\x3c/div>\x3c/div>\x3c/td>" +
                "\x3ctd>" + spottedCell + "\x3c/td>" +
                "\x3ctd style='white-space:normal;min-width:170px'>" + vendorCell + "\x3c/td>" +
                "\x3ctd>" + escapeHtml(row.rc.rarity || row.rc.tier) + "\x3c/td>" +
                "\x3ctd class='gold-amt'>" + escapeHtml(row.rc.cost || (row.karmaCost.toLocaleString() + " Karma")) + "\x3c/td>" +
                "\x3ctd>" + uBadge + "\x3c/td>" +
                "\x3ctd>" + tpCell + "\x3c/td>" +
                "\x3ctd class='sky-amt'>" + (row.per1kKarma > 0 ? formatGold(row.per1kKarma) : "--") + "\x3c/td>" +
                "\x3c/tr>";
            }).join("")
          : "\x3ctr>\x3ctd colspan='8' class='sub' style='text-align:center;padding:14px'>No recipes match your filter.\x3c/td>\x3c/tr>") +
        "\x3c/tbody>\x3c/table>\x3c/div>\x3c/div>";
    }

    function renderPsnaSpottedSubTab(liveRow) {
      var ps = state.psna;
      var spottedMap = getPsnaSpottedMapToday();
      var visitedMap = getPsnaVisitedMapToday();
      var spottedCount = 0;
      var neededSpottedCount = 0;
      var sortedPool = (ps.data.recipes || []).slice().sort(function (a, b) { return a.name.localeCompare(b.name); });

      for (var si = 0; 6 > si; si += 1) {
        var rnm = spottedMap[String(si)];
        if (rnm) {
          spottedCount += 1;
          var rObj = findPsnaPoolRecipeByName(rnm);
          if (rObj && getRecipeUnlockStatus(rObj) === "needed") neededSpottedCount += 1;
        }
      }

      var statusCls = ps.spottedFeedStatus === "LIVE"
        ? "badge badge-ok"
        : ((ps.spottedFeedStatus === "CORS-GATED" || ps.spottedFeedStatus === "RELAY-NEEDED") ? "badge badge-pin" : "badge badge-mod-lock");

      var syncBar = "\x3cdiv class='psna-route-bar'>" +
        "\x3cdiv style='max-width:700px;display:flex;flex-direction:column;gap:4px'>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:6px;align-items:center'>" +
        "\x3cstrong style='color:var(--gold-bright);font-size:0.92rem'>Up Today — Live 6-NPC Spotted Stock (" + spottedCount + "/6)\x3c/strong>" +
        "\x3cspan class='" + statusCls + "'>Feed: " + escapeHtml(ps.spottedFeedStatus) + " • " + escapeHtml(ps.spottedFeedLastSynced) + "\x3c/span>" +
        (neededSpottedCount > 0 ? ("\x3cspan class='badge badge-pin'>" + neededSpottedCount + " NEEDED ON YOUR ACCOUNT!\x3c/span>") : "") +
        "\x3c/div>" +
        "\x3cdiv class='sub' style='font-size:0.78rem'>" + escapeHtml(ps.spottedFeedNote || "Daily recipes are server-side RNG at 00:00 UTC (no official API). Sync via GW2Timer/Relay, Smart Paste, or pick directly below.") + "\x3c/div>" +
        "\x3c/div>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:6px;align-items:center'>" +
        "\x3cbutton type='button' class='btn btn-sky' data-action='psna-sync-spotted-feeds'>" + (ps.spottedSyncBusy ? "Syncing..." : "Sync GW2Timer / Feed") + "\x3c/button>" +
        "\x3cbutton type='button' class='btn btn-gold' data-action='psna-open-smart-import'>Smart Paste Import\x3c/button>" +
        (isOwner() && state.adminMode ? ("\x3cbutton type='button' class='btn' data-action='psna-open-relay-modal'>" + (ps.spottedFeedUrl ? "Edit Relay URL" : "Set Auto-Sync Relay") + "\x3c/button>") : "") +
        "\x3ca class='btn' style='text-decoration:none;display:inline-flex;align-items:center' href='https://gw2timer.com/' target='_blank' rel='noopener noreferrer'>GW2Timer &nearr;\x3c/a>" +
        "\x3c/div>\x3c/div>";

      var shareBar = "\x3cdiv class='psna-route-bar'>" +
        "\x3cdiv class='sub' style='font-size:0.78rem'>Daily offerings reset at \x3cstrong style='color:var(--gold-bright)'>00:00 UTC\x3c/strong> (randomized daily — no fixed next-due rotation). Share your guild's 6 spotted recipes in 1 click:\x3c/div>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:6px;align-items:center'>" +
        "\x3cbutton type='button' class='btn btn-emerald' data-action='psna-copy-guild-code'>Copy Guild Share Code\x3c/button>" +
        "\x3cbutton type='button' class='btn' data-action='psna-copy-discord-spotted'>Copy Discord Post\x3c/button>" +
        (spottedCount > 0 ? "\x3cbutton type='button' class='btn btn-crimson' data-action='psna-clear-spotted-all'>Clear Today's Spotted\x3c/button>" : "") +
        "\x3c/div>\x3c/div>";

      var cardsHtml = "\x3cdiv class='psna-spotted-grid'>";
      (ps.data.agents || []).forEach(function (ag, idx) {
        var loc = liveRow && liveRow.locations[idx] ? liveRow.locations[idx] : {};
        var wp = loc.waypointChatlink || loc.wikiRowChatlink || "";
        var curName = spottedMap[String(idx)] || "";
        var srcLbl = curName ? getPsnaSpottedSourceToday(idx) : "";
        var recObj = curName ? findPsnaPoolRecipeByName(curName) : null;
        var unlockInfo = recObj ? getRecipeUnlockInfo(recObj) : null;
        var unlockState = recObj ? getRecipeUnlockStatus(recObj) : "unknown";
        var tp = recObj ? getBestTpListingForSheet(recObj) : null;
        var sellRaw = tp && tp.sells ? Number(tp.sells.unit_price || 0) : 0;
        var buyRaw = tp && tp.buys ? Number(tp.buys.unit_price || 0) : 0;
        var tpVal = sellRaw > 0 ? sellRaw : buyRaw;
        var karmaCost = recObj ? Number(recObj.karmaCost || 25200) : 25200;
        var per1k = tpVal > 0 ? Math.round(tpVal / (karmaCost / 1000)) : 0;
        var discText = recObj ? getDisciplinesSummaryForSheet(recObj) : "";
        var metaIcon = (recObj && recObj.itemId && state.itemCatalog[recObj.itemId]) ? safeIconUrl(state.itemCatalog[recObj.itemId].icon) : FALLBACK_ICON;

        var cardCls = "psna-spot-card" + (unlockState === "needed" ? " is-needed" : (unlockState === "unlocked" ? " is-unlocked" : ""));
        var uBadge = "\x3cspan class='badge'>STANDBY\x3c/span>";
        if (recObj && unlockInfo) {
          if (unlockInfo.status === "unlocked") uBadge = "\x3cspan class='badge badge-ok'>UNLOCKED\x3c/span>";
          else if (unlockInfo.status === "partial") uBadge = "\x3cspan class='badge badge-pin'>PARTIAL (" + unlockInfo.known + "/" + unlockInfo.total + ")\x3c/span>";
          else if (unlockInfo.status === "needed") uBadge = "\x3cspan class='badge badge-pin'>NEEDED!\x3c/span>";
          else if (unlockInfo.status === "no-scope") uBadge = "\x3cspan class='badge badge-lock'>No 'unlocks' scope\x3c/span>";
          else if (unlockInfo.status === "no-key") uBadge = "\x3cspan class='badge'>Sync API Key\x3c/span>";
        }

        var optionsHtml = "\x3coption value=''>-- Select Today's Spotted Recipe (" + sortedPool.length + " in pool) --\x3c/option>" +
          sortedPool.map(function (rc) {
            return "\x3coption value='" + escapeHtml(rc.name) + "'" + (curName === rc.name ? " selected" : "") + ">" + escapeHtml(rc.name) + "\x3c/option>";
          }).join("");

        cardsHtml += "\x3carticle class='" + cardCls + "'>" +
          "\x3cdiv style='display:flex;flex-direction:column;gap:8px'>" +
          "\x3cdiv style='display:flex;justify-content:space-between;align-items:flex-start;gap:6px'>" +
          "\x3cdiv>\x3cdiv class='tele-label'>" + (idx + 1) + ". " + escapeHtml(ag.region) + (loc.zone ? (" • " + escapeHtml(loc.zone)) : "") + "\x3c/div>" +
          "\x3cstrong style='font-size:1rem;color:var(--gold-bright)'>" + escapeHtml(ag.name) + "\x3c/strong>\x3c/div>" +
          "\x3cdiv style='display:flex;gap:5px;align-items:center;flex-wrap:wrap'>" + uBadge +
          (srcLbl ? ("\x3cspan class='badge badge-mod-lock'>" + escapeHtml(srcLbl) + "\x3c/span>") : "") + "\x3c/div>" +
          "\x3c/div>" +
          "\x3cdiv style='display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap'>" +
          "\x3cspan class='sub' style='font-size:0.78rem;color:var(--text-main)'>" + escapeHtml(loc.location || "Active Location") + "\x3c/span>" +
          (wp
            ? ("\x3cbutton type='button' class='btn' style='padding:3px 8px;min-height:26px;font-size:0.74rem;font-family:monospace' data-action='psna-copy-agent-wp' data-agent-idx='" + idx + "' data-wp='" + escapeHtml(wp) + "' data-wp-label='" + escapeHtml(ag.name + " — " + (loc.location || "")) + "'>" + escapeHtml(wp) + (visitedMap[String(idx)] ? " &#10003;" : "") + "\x3c/button>")
            : "") +
          "\x3c/div>" +
          "\x3cselect class='select' style='width:100%;min-height:36px;padding:6px 9px;font-size:0.8rem' data-spot-agent-idx='" + idx + "'>" + optionsHtml + "\x3c/select>" +
          (recObj
            ? ("\x3cdiv style='background:rgba(8,11,17,0.55);border:1px solid var(--border-subtle);border-radius:8px;padding:8px 10px;display:flex;flex-direction:column;gap:5px'>" +
               "\x3cdiv style='display:flex;align-items:center;gap:7px'>\x3cimg class='item-icon' style='width:24px;height:24px;flex-shrink:0' src='" + escapeHtml(metaIcon) + "' alt=''/>" +
               "\x3cdiv>\x3ca class='ext-link' style='font-size:0.84rem' href='" + escapeHtml(recObj.wikiUrl) + "' target='_blank' rel='noopener noreferrer'>" + escapeHtml(recObj.name) + "\x3c/a>" +
               "\x3cdiv class='sub' style='font-size:0.72rem'>" + escapeHtml(recObj.rarity || recObj.tier) + (discText ? (" • " + escapeHtml(discText)) : "") + " • " + escapeHtml(recObj.cost) + "\x3c/div>\x3c/div>\x3c/div>" +
               "\x3cdiv style='display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;font-size:0.78rem'>" +
               "\x3cspan>TP Value: " + (tpVal > 0 ? ("\x3cstrong class='em-amt'>" + formatGold(tpVal) + "\x3c/strong>" + (buyRaw > 0 && sellRaw > 0 ? (" \x3cspan class='sub'>(Buy " + formatGold(buyRaw) + ")\x3c/span>") : "")) : (recObj.accountBound ? "\x3cspan class='badge badge-lock'>Account Bound (Karma Only)\x3c/span>" : "\x3cspan class='sub'>No TP listing\x3c/span>")) + "\x3c/span>" +
               (per1k > 0 ? ("\x3cspan class='sky-amt'>" + formatGold(per1k) + " / 1k Karma\x3c/span>") : "") +
               "\x3c/div>\x3c/div>")
            : "\x3cdiv class='sub' style='font-size:0.76rem;padding:6px 2px'>Not spotted yet for today — pick from the dropdown above or use Smart Paste Import.\x3c/div>") +
          "\x3c/div>\x3c/article>";
      });
      cardsHtml += "\x3c/div>";

      return syncBar + shareBar + cardsHtml;
    }

    function renderPsnaPage() {
      var ps = state.psna;
      var mb = state.mbrp;
      var subTab = ps.subTab || "agents";
      var now = new Date();
      var utcNowStr = String(now.getUTCHours()).padStart(2, "0") + ":" + String(now.getUTCMinutes()).padStart(2, "0") + ":" + String(now.getUTCSeconds()).padStart(2, "0") + " UTC";
      var utcHour = now.getUTCHours();
      var isPostResetWindow = 8 > utcHour;
      var curMbrpWk = getCurrentMbrpWeekNumber();

      var header = "\x3csection class='psna-shell'>" +
        "\x3cdiv class='app-page-bar'>" +
        "\x3cdiv>\x3ch2 style='margin:0;color:var(--gold-bright)'>PSNA / Map Rewards / Rift Farm\x3c/h2>" +
        "\x3cdiv class='sub'>Live-synced from GW2 Wiki • Auto-flips locations at 08:00 UTC • Map Bonus Week " + curMbrpWk + " (Thu 20:00 UTC)" +
        (ps.wikiRevisionTs ? (" • Wiki rev: " + escapeHtml(ps.wikiRevisionTs)) : "") +
        " • Synced: " + escapeHtml(ps.lastFetched) + "\x3c/div>\x3c/div>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:8px;align-items:center'>" +
        "\x3cspan class='badge badge-mod-lock'>\x3cspan id='psnaUtcClock'>" + escapeHtml(utcNowStr) + "\x3c/span>\x3c/span>" +
        "\x3cbutton type='button' class='btn btn-sky' data-action='sync-psna'>" + (ps.loading ? "Syncing Wiki..." : "Sync Wiki Now") + "\x3c/button>" +
        "\x3ca class='btn' style='text-decoration:none;display:inline-flex;align-items:center' href='https://wiki.guildwars2.com/wiki/Pact_Supply_Network_Agent' target='_blank' rel='noopener noreferrer'>GW2 Wiki &nearr;\x3c/a>" +
        "\x3cbutton type='button' class='btn' data-action='go-home'>&larr; Home\x3c/button>" +
        "\x3c/div>\x3c/div>";

      if (!ps.data || !ps.data.agents || !ps.data.scheduleRows.length) {
        if (subTab === "rift") {
          return header + "\x3cdiv class='subtab-bar'>\x3cbutton type='button' class='subtab-btn' data-action='psna-switch-tab' data-psna-tab='agents'>Daily Agents &amp; Route\x3c/button>\x3cbutton type='button' class='subtab-btn active' data-action='psna-switch-tab' data-psna-tab='rift'>Rift Farm\x3c/button>\x3c/div>" + renderPsnaRiftSubTab() + "\x3c/section>";
        }
        return header + "\x3cdiv class='attach-banner'>" +
          "\x3cspan class='badge'>" + (ps.loading ? "SYNCING GW2 WIKI..." : "WIKI DATA STANDBY") + "\x3c/span>" +
          "\x3ch3 style='margin:0;color:var(--gold-bright)'>" + (ps.loading ? "Fetching Live Pact Supply Locations & Directions..." : "Waiting for Live GW2 Wiki PSNA Schedule") + "\x3c/h3>" +
          "\x3cdiv class='sub' style='max-width:560px'>" + escapeHtml(ps.error || "Pulling all 6 Pact Supply Network Agents, 7-day rotation, waypoints, and turn-by-turn directions directly from wiki.guildwars2.com.") + "\x3c/div>" +
          "\x3cdiv style='display:flex;gap:8px;flex-wrap:wrap;margin-top:4px'>" +
          "\x3cbutton type='button' class='btn btn-gold' data-action='sync-psna'>Retry Live Wiki Sync\x3c/button>" +
          "\x3cbutton type='button' class='btn' data-action='psna-switch-tab' data-psna-tab='rift'>Rift Farm\x3c/button>" +
          "\x3ca class='btn btn-sky' style='text-decoration:none;display:inline-flex;align-items:center' href='https://wiki.guildwars2.com/wiki/Pact_Supply_Network_Agent' target='_blank' rel='noopener noreferrer'>Open Official Wiki Page &nearr;\x3c/a>" +
          "\x3c/div>\x3c/div>\x3c/section>";
      }

      var activeDate = getPsnaActiveLocationDate();
      var nextMoveDate = new Date(activeDate.getTime() + 86400000);
      var liveRow = resolvePsnaRowForDate(ps.data.scheduleRows, activeDate);
      var nextRow = resolvePsnaRowForDate(ps.data.scheduleRows, nextMoveDate);
      var viewingRow = ps.selectedDayKey === "live"
        ? liveRow
        : (ps.data.scheduleRows.find(function (r) { return r.dateKey === ps.selectedDayKey; }) || liveRow);
      var isViewingLive = viewingRow && liveRow && viewingRow.dateKey === liveRow.dateKey;

      var visitedMap = getPsnaVisitedMapToday();
      var spottedMap = getPsnaSpottedMapToday();
      var visitedCount = 0;
      for (var vi = 0; 6 > vi; vi += 1) {
        if (visitedMap[String(vi)]) visitedCount += 1;
      }
      var pctDone = Math.round((visitedCount / 6) * 100);
      var karmaVal = getWalletVal(2);
      var mappingMatOwned = state.account ? countAccountMappingMaterials() : null;
      var karmaDays = karmaVal !== null ? Math.floor(karmaVal / 31500) : null;

      /* Dual Reset Timers + Account Karma / Mapping Materials KPIs (Always Visible Above Tabs) */
      var kpiHtml = "\x3cdiv class='psna-kpi-grid'>" +
        "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Daily Buy &amp; Recipe Reset (00:00 UTC)\x3c/div>" +
        "\x3cdiv class='tele-val' id='psnaRecipeCountdown'>" + escapeHtml(formatCountdownHms(getMsUntilUtcHour(0))) + "\x3c/div>" +
        "\x3cdiv class='tele-sub'>Local: " + escapeHtml(formatUtcHourInLocal(0)) + " • Recipes &amp; 1/day limit reset\x3c/div>\x3c/div>" +
        "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Agent Location Move (08:00 UTC)\x3c/div>" +
        "\x3cdiv class='tele-val' style='color:var(--sky)' id='psnaMoveCountdown'>" + escapeHtml(formatCountdownHms(getMsUntilUtcHour(8))) + "\x3c/div>" +
        "\x3cdiv class='tele-sub'>Local: " + escapeHtml(formatUtcHourInLocal(8)) + " • " + (isPostResetWindow ? "Post-reset window (still at yesterday's spots)" : "Standard window (today's spots active)") + "\x3c/div>\x3c/div>" +
        "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Daily Karma Budget (6x Mapping Mats)\x3c/div>" +
        "\x3cdiv class='tele-val'>" + (karmaVal !== null ? (karmaVal.toLocaleString() + " Karma") : "31,500 Karma / day") + "\x3c/div>" +
        "\x3cdiv class='tele-sub'>" + (karmaDays !== null ? ("Funds " + karmaDays.toLocaleString() + " full daily runs (5,250 each)") : "5,250 Karma each • Sync API key for balance") + "\x3c/div>\x3c/div>" +
        "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Pact Scout's Mapping Materials\x3c/div>" +
        "\x3cdiv class='tele-val'>" + (mappingMatOwned !== null ? (mappingMatOwned.toLocaleString() + " owned") : "--") + "\x3c/div>" +
        "\x3cdiv class='tele-sub' style='display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap'>" +
        "\x3cspan>" + (mappingMatOwned !== null ? (Math.floor(mappingMatOwned / 40) + " full track(s) of 40") : "40 = 1 full map reward track") + "\x3c/span>" +
        "\x3cbutton type='button' class='btn btn-gold' style='padding:2px 8px;min-height:24px;font-size:0.72rem' data-action='psna-switch-tab' data-psna-tab='mbrp'>Best Week Profit &rarr;\x3c/button>" +
        "\x3c/div>\x3c/div>" +
        "\x3c/div>";

      var spottedCountTab = 0;
      for (var sct = 0; 6 > sct; sct += 1) { if (spottedMap[String(sct)]) spottedCountTab += 1; }

      /* Sub-Tab Bar Directly Under the Main KPI Data */
      var subTabBar = "\x3cdiv class='subtab-bar' id='psnaSubTabs'>" +
        "\x3cbutton type='button' class='" + (subTab === "agents" ? "subtab-btn active" : "subtab-btn") + "' data-action='psna-switch-tab' data-psna-tab='agents'>Daily Agents &amp; Route (" + visitedCount + "/6)\x3c/button>" +
        "\x3cbutton type='button' class='" + (subTab === "spotted" ? "subtab-btn active" : "subtab-btn") + "' data-action='psna-switch-tab' data-psna-tab='spotted'>Up Today / Spotted (" + spottedCountTab + "/6)\x3c/button>" +
        "\x3cbutton type='button' class='" + (subTab === "mbrp" ? "subtab-btn active" : "subtab-btn") + "' data-action='psna-switch-tab' data-psna-tab='mbrp'>Map Bonus Profit (Week " + curMbrpWk + " / 8)\x3c/button>" +
        "\x3cbutton type='button' class='" + (subTab === "rift" ? "subtab-btn active" : "subtab-btn") + "' data-action='psna-switch-tab' data-psna-tab='rift'>Rift Farm\x3c/button>" +
        "\x3cbutton type='button' class='" + (subTab === "recipes" ? "subtab-btn active" : "subtab-btn") + "' data-action='psna-switch-tab' data-psna-tab='recipes'>Recipe Pool &amp; Unlocks (" + (ps.data.recipes ? ps.data.recipes.length : 0) + ")\x3c/button>" +
        "\x3c/div>";

      if (subTab === "spotted") {
        return header + kpiHtml + subTabBar + renderPsnaSpottedSubTab(liveRow) + "\x3c/section>";
      }
      if (subTab === "mbrp") {
        return header + kpiHtml + subTabBar + renderPsnaMbrpSubTab(mappingMatOwned) + "\x3c/section>";
      }
      if (subTab === "rift") {
        return header + kpiHtml + subTabBar + renderPsnaRiftSubTab() + "\x3c/section>";
      }
      if (subTab === "recipes") {
        return header + kpiHtml + subTabBar + renderPsnaRecipePoolSubTab(liveRow) + "\x3c/section>";
      }

      /* Tab 1: Daily Agents & Route (6 Interactive Cards + Offerings + Spotted Recipe Logger + 7-Day Table) */
      var dayPillsHtml = "\x3cbutton type='button' class='" + (ps.selectedDayKey === "live" ? "psna-day-pill active" : "psna-day-pill") + "' data-action='psna-select-day' data-day-key='live'>Active Now (" + escapeHtml(liveRow ? (liveRow.weekdayName + " " + liveRow.dateLabel.slice(5)) : "Live") + ")\x3c/button>";
      if (nextRow && (!liveRow || nextRow.dateKey !== liveRow.dateKey)) {
        dayPillsHtml += "\x3cbutton type='button' class='" + (ps.selectedDayKey === nextRow.dateKey ? "psna-day-pill active" : "psna-day-pill") + "' data-action='psna-select-day' data-day-key='" + escapeHtml(nextRow.dateKey) + "'>Next Move 08:00 UTC (" + escapeHtml(nextRow.weekdayName + " " + nextRow.dateLabel.slice(5)) + ")\x3c/button>";
      }

      var progressHtml = "\x3cdiv class='psna-progress-wrap'>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px'>" +
        "\x3cdiv style='display:flex;align-items:center;gap:8px;flex-wrap:wrap'>" +
        "\x3cstrong style='color:var(--gold-bright)'>Today's PSNA Run Progress: " + visitedCount + " / 6 Agents\x3c/strong>" +
        "\x3cspan class='" + (visitedCount === 6 ? "badge badge-ok" : "badge") + "'>" + (visitedCount === 6 ? "ALL 6 COMPLETE!" : (pctDone + "% • Resets 00:00 UTC")) + "\x3c/span>" +
        "\x3c/div>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:6px;align-items:center'>" +
        "\x3clabel class='et-check-label'>\x3cinput type='checkbox' id='psnaAutoCheckToggle'" + (ps.autoCheckOnCopy ? " checked" : "") + "/> Auto-check when WP copied\x3c/label>" +
        (visitedCount > 0 ? "\x3cbutton type='button' class='btn' data-action='psna-reset-checks'>Reset Checks\x3c/button>" : "") +
        "\x3c/div>\x3c/div>" +
        "\x3cdiv class='psna-progress-bar-bg'>\x3cdiv class='psna-progress-bar-fill' style='width:" + pctDone + "%'>\x3c/div>\x3c/div>" +
        "\x3c/div>";

      var routeBarHtml = "\x3cdiv class='psna-route-bar'>" +
        "\x3cdiv class='psna-day-pills'>" + dayPillsHtml + "\x3c/div>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:6px;align-items:center'>" +
        "\x3cbutton type='button' class='btn btn-gold' data-action='psna-copy-route' data-copy-mode='all'>Copy All 6 WPs\x3c/button>" +
        "\x3cbutton type='button' class='btn btn-emerald' data-action='psna-copy-route' data-copy-mode='remaining'>Copy Remaining (" + (6 - visitedCount) + ")\x3c/button>" +
        "\x3cbutton type='button' class='btn " + (state.psnaHideVisited ? "btn-sky" : "") + "' data-action='psna-toggle-hide-visited'>" + (state.psnaHideVisited ? "Showing Unvisited Only" : "Hide Visited") + "\x3c/button>" +
        "\x3cbutton type='button' class='btn " + (state.psnaNeededOnly ? "btn-amber" : "") + "' data-action='psna-toggle-needed-only'>" + (state.psnaNeededOnly ? "Needed Recipes Only: ON" : "Needed Recipes Only") + "\x3c/button>" +
        "\x3cbutton type='button' class='btn' data-action='psna-copy-route' data-copy-mode='labeled'>Copy Labeled Route\x3c/button>" +
        "\x3cbutton type='button' class='btn " + ((ps.viewMode || "list") === "list" ? "btn-gold" : "") + "' data-action='psna-view-mode' data-psna-view='list'>List View\x3c/button>" +
        "\x3cbutton type='button' class='btn " + (ps.viewMode === "cards" ? "btn-gold" : "") + "' data-action='psna-view-mode' data-psna-view='cards'>Cards View\x3c/button>" +
        "\x3cbutton type='button' class='btn btn-sky' data-action='psna-toggle-schedule'>" + (ps.showSchedule ? "Hide 7-Day Table" : "7-Day Schedule") + "\x3c/button>" +
        "\x3ca class='btn' style='text-decoration:none;display:inline-flex;align-items:center' href='https://gw2timer.com/' target='_blank' rel='noopener noreferrer'>GW2Timer Stock &nearr;\x3c/a>" +
        "\x3c/div>\x3c/div>";

      var cardsHtml = "\x3cdiv class='psna-cards-grid'>";
      ps.data.agents.forEach(function (ag, idx) {
        var loc = viewingRow && viewingRow.locations[idx] ? viewingRow.locations[idx] : { location: "--", waypointChatlink: "", directions: "" };
        var isVis = Boolean(visitedMap[String(idx)]);
        if (state.psnaHideVisited && isVis) return;
        var spotNameCheck = spottedMap[String(idx)] || "";
        var spotObjCheck = spotNameCheck ? (ps.data.recipes || []).find(function (rc) { return rc.name === spotNameCheck; }) : null;
        if (state.psnaNeededOnly && (!spotObjCheck || getRecipeUnlockStatus(spotObjCheck) === "unlocked")) return;
        var wp = loc.waypointChatlink || loc.wikiRowChatlink || "";
        var locWiki = loc.wikiUrl || ag.wikiUrl || buildWikiPageUrl("Pact_Supply_Network_Agent");

        var spotName = spottedMap[String(idx)] || "";
        var spotObj = spotName ? (ps.data.recipes || []).find(function (rc) { return rc.name === spotName; }) : null;
        var spotDetailHtml = "";
        if (spotObj) {
          var sTp = getBestTpListingForSheet(spotObj);
          var sSellNet = (sTp && sTp.sells) ? Number(sTp.sells.unit_price || 0) : (sTp && sTp.buys ? Number(sTp.buys.unit_price || 0) : 0);
          var sUnlock = getRecipeUnlockStatus(spotObj);
          spotDetailHtml = "\x3cdiv style='display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap'>" +
            "\x3ca class='ext-link' href='" + escapeHtml(spotObj.wikiUrl) + "' target='_blank' rel='noopener noreferrer'>" + escapeHtml(spotObj.name) + "\x3c/a>" +
            "\x3cdiv style='display:flex;gap:4px;flex-wrap:wrap'>" +
            (spotObj.accountBound ? "\x3cspan class='badge badge-lock'>Acct Bound\x3c/span>" : (sSellNet > 0 ? ("\x3cspan class='badge badge-ok'>" + formatGold(sSellNet) + " net\x3c/span>") : "")) +
            (sUnlock === "unlocked" ? "\x3cspan class='badge badge-ok'>KNOWN\x3c/span>" : (sUnlock === "needed" ? "\x3cspan class='badge badge-pin'>NEEDED\x3c/span>" : "")) +
            "\x3c/div>\x3c/div>";
        } else {
          spotDetailHtml = "\x3cdiv class='sub' style='font-size:0.74rem'>Slot 3 Recipe: Random daily roll (00:00 UTC • not in GW2 API)\x3c/div>";
        }

        cardsHtml += "\x3carticle class='psna-agent-card" + (isVis ? " visited" : "") + "'>" +
          "\x3cdiv style='display:flex;flex-direction:column;gap:8px'>" +
          "\x3cdiv style='display:flex;justify-content:space-between;align-items:flex-start;gap:8px'>" +
          "\x3cdiv>\x3cdiv class='tele-label'>" + (idx + 1) + ". " + escapeHtml(ag.region) + (loc.zone ? (" • " + escapeHtml(loc.zone)) : "") + "\x3c/div>" +
          "\x3cstrong style='font-size:1.02rem;color:var(--gold-bright)'>" + escapeHtml(ag.name) + "\x3c/strong>\x3c/div>" +
          "\x3cbutton type='button' class='" + (isVis ? "btn btn-emerald" : "btn") + "' style='min-height:32px;padding:4px 10px;font-size:0.76rem' data-action='psna-toggle-visited' data-agent-idx='" + idx + "'>" + (isVis ? "Visited &#10003;" : "Mark Visited") + "\x3c/button>" +
          "\x3c/div>" +
          "\x3cdiv style='display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap'>" +
          "\x3cspan style='font-weight:700;font-size:0.92rem;color:var(--text-main)'>" + escapeHtml(loc.location || "Location pending") + "\x3c/span>" +
          (isViewingLive ? "\x3cspan class='badge badge-ok'>ACTIVE NOW\x3c/span>" : "\x3cspan class='badge badge-pin'>PREVIEW\x3c/span>") +
          "\x3c/div>" +
          (wp
            ? ("\x3cbutton type='button' class='psna-wp-btn' data-action='psna-copy-agent-wp' data-agent-idx='" + idx + "' data-wp='" + escapeHtml(wp) + "' data-wp-label='" + escapeHtml(ag.name + " — " + loc.location) + "'>" +
               "\x3cspan>" + escapeHtml(loc.waypointName || ("Copy " + loc.location + " Waypoint")) + "\x3c/span>" +
               "\x3cspan class='psna-wp-code'>" + escapeHtml(wp) + "\x3c/span>\x3c/button>")
            : "\x3cdiv class='sub'>No waypoint chat link listed for this entry on Wiki.\x3c/div>") +
          (loc.altChatlink ? ("\x3cdiv style='display:flex;justify-content:space-between;align-items:center;gap:6px' class='sub'>\x3cspan>Nearest POI / Wiki Link:\x3c/span>\x3cbutton type='button' class='btn' style='padding:2px 7px;min-height:24px;font-size:0.72rem;font-family:monospace' data-action='copy-et-wp' data-wp='" + escapeHtml(loc.altChatlink) + "' data-wp-label='" + escapeHtml(loc.location + " POI") + "'>" + escapeHtml(loc.altChatlink) + "\x3c/button>\x3c/div>") : "") +
          (loc.directions ? ("\x3cdiv class='psna-dir-box'>\x3cstrong style='color:var(--sky);font-size:0.72rem;text-transform:uppercase;display:block;margin-bottom:2px'>Directions\x3c/strong>" + escapeHtml(loc.directions) + "\x3c/div>") : "") +
          "\x3cdiv class='psna-offer-box'>" +
          "\x3cdiv style='display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap'>" +
          "\x3cspan class='tele-label'>Daily Stock (Buy 1/Agent/Day)\x3c/span>" +
          "\x3cbutton type='button' class='btn' style='padding:2px 8px;min-height:24px;font-size:0.72rem' data-action='psna-open-spot-modal' data-agent-idx='" + idx + "'>" + (spotObj ? "Change Recipe" : "Log Spotted Recipe") + "\x3c/button>" +
          "\x3c/div>" +
          "\x3cdiv class='sub' style='font-size:0.74rem'>Guaranteed: \x3cstrong style='color:var(--gold-bright)'>Mapping Materials\x3c/strong> (5,250) • \x3cstrong>Torn Page\x3c/strong> (7,777)\x3c/div>" +
          spotDetailHtml +
          "\x3c/div>" +
          "\x3c/div>" +
          "\x3cdiv style='display:flex;justify-content:space-between;align-items:center;gap:6px;padding-top:6px;border-top:1px solid rgba(255,255,255,0.06)'>" +
          "\x3cspan class='sub' style='font-size:0.74rem'>Requires Pact Commander III (Supply Line Mgmt)\x3c/span>" +
          "\x3ca class='ext-link' style='font-size:0.76rem' href='" + escapeHtml(locWiki) + "' target='_blank' rel='noopener noreferrer'>Wiki &nearr;\x3c/a>" +
          "\x3c/div>\x3c/article>";
      });
      cardsHtml += "\x3c/div>";

      /* Optional 7-Day Schedule Table */
      var schedHtml = "";
      if (ps.showSchedule) {
        schedHtml = "\x3cdiv>\x3cstrong style='color:var(--gold-bright);font-size:0.9rem;display:block;margin-bottom:6px'>Live 7-Day Rotation Table (Synced from GW2 Wiki • Moves at 08:00 UTC)\x3c/strong>" +
          "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>\x3cth>PSNA Day (08:00 UTC)\x3c/th>" +
          ps.data.agents.map(function (a) { return "\x3cth>" + escapeHtml(a.region) + "\x3cbr/>\x3cspan class='sub' style='font-weight:500'>" + escapeHtml(a.name) + "\x3c/span>\x3c/th>"; }).join("") +
          "\x3c/tr>\x3c/thead>\x3ctbody>" +
          ps.data.scheduleRows.map(function (r) {
            var isAct = liveRow && r.dateKey === liveRow.dateKey;
            var isNxt = nextRow && r.dateKey === nextRow.dateKey;
            var rCls = isAct ? "psna-row-active clickable-row" : (isNxt ? "psna-row-next clickable-row" : "clickable-row");
            return "\x3ctr class='" + rCls + "' data-action='psna-select-day' data-day-key='" + escapeHtml(isAct ? "live" : r.dateKey) + "'>" +
              "\x3ctd>\x3cstrong>" + escapeHtml(r.weekdayName + " • " + r.dateLabel) + "\x3c/strong>" +
              (isAct ? " \x3cspan class='badge badge-ok'>NOW\x3c/span>" : (isNxt ? " \x3cspan class='badge badge-pin'>NEXT\x3c/span>" : "")) + "\x3c/td>" +
              r.locations.map(function (l) {
                return "\x3ctd>" + escapeHtml(l.location) + (l.waypointChatlink ? (" \x3ccode>" + escapeHtml(l.waypointChatlink) + "\x3c/code>") : "") + "\x3c/td>";
              }).join("") +
              "\x3c/tr>";
          }).join("") +
          "\x3c/tbody>\x3c/table>\x3c/div>\x3c/div>";
      }

      var psnaListRowsHtml = ps.data.agents.map(function (ag, idx) {
        var loc = viewingRow && viewingRow.locations[idx] ? viewingRow.locations[idx] : { location: "--", waypointChatlink: "", directions: "" };
        var isVis = Boolean(visitedMap[String(idx)]);
        var wp = loc.waypointChatlink || loc.wikiRowChatlink || "";
        var locWiki = loc.wikiUrl || ag.wikiUrl || buildWikiPageUrl("Pact_Supply_Network_Agent");
        var spotName = spottedMap[String(idx)] || "";
        var spotObj = spotName ? (ps.data.recipes || []).find(function (rc) { return rc.name === spotName; }) : null;
        var spotCellHtml = "";
        if (spotObj) {
          var sTp = getBestTpListingForSheet(spotObj);
          var sSellNet = (sTp && sTp.sells) ? Number(sTp.sells.unit_price || 0) : (sTp && sTp.buys ? Number(sTp.buys.unit_price || 0) : 0);
          var sUnlock = getRecipeUnlockStatus(spotObj);
          spotCellHtml = "\x3cdiv style='display:flex;flex-direction:column;gap:4px'>" +
            "\x3ca class='ext-link' style='font-size:0.78rem' href='" + escapeHtml(spotObj.wikiUrl) + "' target='_blank' rel='noopener noreferrer'>" + escapeHtml(spotObj.name) + "\x3c/a>" +
            "\x3cdiv style='display:flex;gap:4px;flex-wrap:wrap;align-items:center'>" +
            (spotObj.accountBound ? "\x3cspan class='badge badge-lock'>Acct Bound\x3c/span>" : (sSellNet > 0 ? ("\x3cspan class='badge badge-ok'>" + formatGold(sSellNet) + "\x3c/span>") : "")) +
            (sUnlock === "unlocked" ? "\x3cspan class='badge badge-ok'>KNOWN\x3c/span>" : (sUnlock === "needed" ? "\x3cspan class='badge badge-pin'>NEEDED\x3c/span>" : "")) +
            "\x3cbutton type='button' class='btn' style='padding:1px 7px;min-height:22px;font-size:0.7rem' data-action='psna-open-spot-modal' data-agent-idx='" + idx + "'>Change\x3c/button>" +
            "\x3c/div>\x3c/div>";
        } else {
          spotCellHtml = "\x3cbutton type='button' class='btn' style='padding:2px 8px;min-height:26px;font-size:0.72rem' data-action='psna-open-spot-modal' data-agent-idx='" + idx + "'>Log Spotted Recipe\x3c/button>";
        }
        return "\x3ctr class='" + (isVis ? "psna-row-active" : "") + "'>" +
          "\x3ctd>\x3cbutton type='button' class='" + (isVis ? "btn btn-emerald" : "btn") + "' style='min-height:28px;padding:3px 9px;font-size:0.74rem' data-action='psna-toggle-visited' data-agent-idx='" + idx + "'>" + (isVis ? "Visited &#10003;" : "Mark") + "\x3c/button>\x3c/td>" +
          "\x3ctd style='white-space:normal;min-width:170px'>\x3cstrong style='color:var(--gold-bright)'>" + (idx + 1) + ". " + escapeHtml(ag.name) + "\x3c/strong>" +
          "\x3cdiv class='sub' style='font-size:0.72rem'>" + escapeHtml(ag.region) + (loc.zone ? (" • " + escapeHtml(loc.zone)) : "") + "\x3c/div>\x3c/td>" +
          "\x3ctd style='white-space:normal;min-width:150px'>\x3cstrong>" + escapeHtml(loc.location || "Location pending") + "\x3c/strong> " +
          (isViewingLive ? "\x3cspan class='badge badge-ok' style='font-size:0.64rem;padding:1px 6px'>NOW\x3c/span>" : "\x3cspan class='badge badge-pin' style='font-size:0.64rem;padding:1px 6px'>PREVIEW\x3c/span>") + "\x3c/td>" +
          "\x3ctd>" + (wp
            ? ("\x3cbutton type='button' class='btn btn-gold' style='padding:3px 8px;min-height:28px;font-size:0.74rem;font-family:monospace' data-action='psna-copy-agent-wp' data-agent-idx='" + idx + "' data-wp='" + escapeHtml(wp) + "' data-wp-label='" + escapeHtml(ag.name + " — " + loc.location) + "'>" + escapeHtml(wp) + "\x3c/button>")
            : "\x3cspan class='sub'>--\x3c/span>") +
            (loc.altChatlink ? (" \x3cbutton type='button' class='btn' style='padding:2px 6px;min-height:26px;font-size:0.7rem;font-family:monospace' data-action='copy-et-wp' data-wp='" + escapeHtml(loc.altChatlink) + "' data-wp-label='" + escapeHtml(loc.location + " POI") + "'>" + escapeHtml(loc.altChatlink) + "\x3c/button>") : "") +
          "\x3c/td>" +
          "\x3ctd class='sub' style='white-space:normal;min-width:210px;max-width:340px;font-size:0.75rem'>" + escapeHtml(loc.directions || "--") + "\x3c/td>" +
          "\x3ctd style='white-space:normal;min-width:170px'>" + spotCellHtml + "\x3c/td>" +
          "\x3ctd style='text-align:right'>\x3ca class='ext-link' style='font-size:0.75rem' href='" + escapeHtml(locWiki) + "' target='_blank' rel='noopener noreferrer'>Wiki &nearr;\x3c/a>\x3c/td>" +
          "\x3c/tr>";
      }).join("");

      var psnaListTableHtml = "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>" +
        "\x3cth>Status\x3c/th>\x3cth>Agent &amp; Region\x3c/th>\x3cth>Location\x3c/th>\x3cth>Waypoint\x3c/th>\x3cth>Directions\x3c/th>\x3cth>Spotted Recipe (Slot 3)\x3c/th>\x3cth style='text-align:right'>Wiki\x3c/th>" +
        "\x3c/tr>\x3c/thead>\x3ctbody>" + psnaListRowsHtml + "\x3c/tbody>\x3c/table>\x3c/div>";

      var psnaAgentsBodyHtml = ((ps.viewMode || "list") === "list") ? psnaListTableHtml : cardsHtml;
      return header + kpiHtml + subTabBar + progressHtml + routeBarHtml + psnaAgentsBodyHtml + schedHtml + "\x3c/section>";
    }

