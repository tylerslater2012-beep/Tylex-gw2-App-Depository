/* ============================================================================
   Tylex' GW2 App Depository - shell part 30 of 44: api-explorer-page
   API Explorer page, Apps directory cards, PIN gate banner, input focus keeper.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 14404-14983.
   ============================================================================ */
    /* Full GW2 API Explorer Page */
    function renderUnlockCatalogTab(titleLabel, bucketKey, idsList) {
      var uCat = state.unlockCatalog[bucketKey] || {};
      var arr = Array.isArray(idsList) ? idsList : [];
      var rows = arr.map(function (rawId) {
        var idVal = typeof rawId === "string" ? rawId : Number(rawId || 0);
        var meta = uCat[idVal] || uCat[String(idVal)] || null;
        var nm = (meta && meta.name) ? meta.name : (typeof rawId === "string" ? rawId : ("#" + idVal));
        var ic = (meta && meta.icon) ? safeIconUrl(meta.icon) : FALLBACK_ICON;
        var bestCopper = 0;
        var linkIds = [];
        var directLink = (meta && Number(meta.unlock_item || meta.item_id || 0)) || 0;
        if (directLink > 0) linkIds.push(directLink);
        if (meta && Array.isArray(meta.items)) {
          meta.items.forEach(function (subIt) {
            var sId = Number((subIt && typeof subIt === "object") ? (subIt.id || subIt.item_id || 0) : (subIt || 0));
            if (sId > 0 && linkIds.indexOf(sId) === -1) linkIds.push(sId);
          });
        }
        for (var li = 0; linkIds.length > li; li += 1) {
          var lid = linkIds[li];
          var cVal = resolveLinkedItemCopper(lid, nm);
          if (cVal > bestCopper) bestCopper = cVal;
          if ((ic === FALLBACK_ICON || !ic) && state.itemCatalog[lid] && state.itemCatalog[lid].icon) {
            ic = safeIconUrl(state.itemCatalog[lid].icon);
          }
        }
        if (0 >= bestCopper && nm) {
          bestCopper = resolveLinkedItemCopper(0, nm);
        }
        return { id: idVal, name: nm, icon: ic, valCopper: bestCopper };
      });
      rows.sort(function (a, b) { return b.valCopper - a.valCopper || String(a.name).localeCompare(String(b.name)); });
      var sumCopper = rows.reduce(function (acc, r) { return acc + Number(r.valCopper || 0); }, 0);

      return "\x3cdiv style='display:flex;flex-direction:column;gap:10px'>" +
        "\x3cdiv class='api-snap-grid'>" +
        "\x3cdiv class='snap-box'>\x3cdiv class='tele-label'>" + escapeHtml(titleLabel) + " Unlocked\x3c/div>\x3cdiv class='tele-val'>" + rows.length.toLocaleString() + "\x3c/div>\x3cdiv class='tele-sub'>Synced via GW2 API\x3c/div>\x3c/div>" +
        "\x3cdiv class='snap-box'>\x3cdiv class='tele-label'>Tracked Value (Est. Net)\x3c/div>\x3cdiv class='tele-val em-amt'>" + (sumCopper > 0 ? escapeHtml(formatGold(sumCopper)) : "Unlocked") + "\x3c/div>\x3cdiv class='tele-sub'>From linked tradeable items where priced\x3c/div>\x3c/div>" +
        "\x3c/div>" +
        "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>\x3cth>" + escapeHtml(titleLabel) + "\x3c/th>\x3cth>ID / Key\x3c/th>\x3cth>Est. Value\x3c/th>\x3c/tr>\x3c/thead>\x3ctbody>" +
        (rows.length > 0
          ? rows.slice(0, 200).map(function (r) {
              return "\x3ctr>\x3ctd>\x3cimg class='item-icon' src='" + escapeHtml(r.icon) + "' alt=''/> \x3cstrong style='margin-left:6px'>" + escapeHtml(r.name) + "\x3c/strong>\x3c/td>" +
                "\x3ctd class='sub'>" + escapeHtml(String(r.id)) + "\x3c/td>" +
                "\x3ctd class='em-amt'>" + (r.valCopper > 0 ? escapeHtml(formatGold(r.valCopper)) : "--") + "\x3c/td>\x3c/tr>";
            }).join("")
          : "\x3ctr>\x3ctd colspan='3' class='sub' style='text-align:center;padding:12px'>No " + escapeHtml(titleLabel.toLowerCase()) + " unlocks returned by API for this account/token.\x3c/td>\x3c/tr>") +
        "\x3c/tbody>\x3c/table>\x3c/div>\x3c/div>";
    }

    function renderApiExplorerPage() {
      var stTab = state.apiSubTab || "items";
      var needsEffModel = (stTab === "overview" || stTab === "characters" || stTab === "wardrobe");
      var effModel = needsEffModel ? computeGw2EfficiencyAccountModel() : {
        totalAccountVal: 0,
        totalLiquidSell: 0,
        totalLiquidBuy: 0,
        characters: [],
        armory: { val: 0 }
      };
      var u = state.accountUnlocks || {};

      var apiTabs = [
        { k: "overview", lbl: "Overview" },
        { k: "characters", lbl: "Characters (" + effModel.characters.length + ")" },
        { k: "guilds", lbl: "Guilds (" + (state.guildDetailsList ? state.guildDetailsList.length : ((state.account && state.account.guilds) ? state.account.guilds.length : 0)) + ")" },
        { k: "pvp", lbl: "PvP" },
        { k: "achievements", lbl: "Achievements" },
        { k: "wallet", lbl: "Wallet (" + (state.wallet || []).length + ")" },
        { k: "wardrobe", lbl: "Wardrobe (" + ((state.account && state.account.skins) ? state.account.skins.length : 0) + ")" },
        { k: "miniatures", lbl: "Miniatures (" + (u.minis || []).length + ")" },
        { k: "mounts", lbl: "Mounts (" + (u.mounts || []).length + ")" },
        { k: "dyes", lbl: "Dyes (" + (u.dyes || []).length + ")" },
        { k: "recipes", lbl: "Recipes (" + Object.keys(state.accountRecipesMap || {}).length + ")" },
        { k: "pvp-heroes", lbl: "PvP Heroes" },
        { k: "mailcarriers", lbl: "Mailcarriers (" + (u.mailcarriers || []).length + ")" },
        { k: "outfits", lbl: "Outfits (" + (u.outfits || []).length + ")" },
        { k: "finishers", lbl: "Finishers (" + (u.finishers || []).length + ")" },
        { k: "homestead", lbl: "Homestead (" + (u.homeNodes || []).length + ")" },
        { k: "gliders", lbl: "Gliders (" + (u.gliders || []).length + ")" },
        { k: "novelties", lbl: "Novelties (" + (u.novelties || []).length + ")" },
        { k: "skiffs", lbl: "Skiffs (" + (u.skiffs || []).length + ")" },
        { k: "emotes", lbl: "Emotes (" + (u.emotes || []).length + ")" },
        { k: "jadebots", lbl: "Jadebots (" + (u.jadebots || []).length + ")" },
        { k: "fishing", lbl: "Fishing" },
        { k: "upgrades", lbl: "Upgrades" },
        { k: "relics", lbl: "Relics" },
        { k: "items", lbl: "All Items & Inventories" },
        { k: "currencies", lbl: "Full Currencies" },
        { k: "inspector", lbl: "Account & Scopes" }
      ];

      var header = "\x3csection class='api-explorer-shell'>\x3cdiv class='app-page-bar'>\x3cdiv>\x3ch2 style='margin:0;color:var(--gold-bright)'>GW2 API Explorer (GW2Efficiency Modeling)\x3c/h2>" +
        (function () {
          if (!state.account) return "\x3cdiv class='sub'>Account Value: -- • Liquid Sell: -- • Liquid Buy: --\x3c/div>\x3c/div>";
          if (needsEffModel) {
            return "\x3cdiv class='sub'>Account Value: \x3cstrong class='gold-amt'>" + escapeHtml(formatGold(effModel.totalAccountVal)) + "\x3c/strong>" +
              " • Liquid Sell: \x3cstrong class='em-amt'>" + escapeHtml(formatGold(effModel.totalLiquidSell)) + "\x3c/strong>" +
              " • Liquid Buy: \x3cstrong class='sky-amt'>" + escapeHtml(formatGold(effModel.totalLiquidBuy)) + "\x3c/strong>\x3c/div>\x3c/div>";
          }
          var wGold = Number(getWalletVal(1) || 0);
          var delivSum = Number(state.deliveryCoins || 0);
          var sellGross = (state.bltcCurrentSells || []).reduce(function (a, sx) { return a + (Number(sx && sx.price || 0) * Number(sx && sx.quantity || 0)); }, 0);
          var buyGross = (state.bltcCurrentBuys || []).reduce(function (a, bx) { return a + (Number(bx && bx.price || 0) * Number(bx && bx.quantity || 0)); }, 0);
          var quickLiquid = wGold + delivSum + Math.round(sellGross * 0.85) + buyGross;
          return "\x3cdiv class='sub'>Wallet + BLTC Liquid: \x3cstrong class='em-amt'>" + escapeHtml(formatGold(quickLiquid)) + "\x3c/strong>" +
            " • Switch to \x3cstrong>Overview\x3c/strong> for full Account Value &amp; Character breakdown\x3c/div>\x3c/div>";
        })() +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:8px'>\x3cbutton type='button' class='btn btn-gold' data-action='sync-api-deep'>" + (state.apiSyncing ? "Syncing..." : "Sync All API Data") + "\x3c/button>" +
        "\x3cbutton type='button' class='btn' data-action='go-home'>&larr; Depository Home\x3c/button>\x3c/div>\x3c/div>" +
        "\x3cdiv class='subtab-bar' id='apiSubTabs'>" +
        apiTabs.map(function (tb) {
          return "\x3cbutton type='button' class='" + (stTab === tb.k ? "subtab-btn active" : "subtab-btn") + "' data-api-tab='" + escapeHtml(tb.k) + "'>" + escapeHtml(tb.lbl) + "\x3c/button>";
        }).join("") +
        "\x3c/div>";

      if (!state.account) {
        return header + "\x3cdiv class='lock-banner'>\x3cspan class='badge badge-lock'>API KEY REQUIRED\x3c/span>" +
          "\x3ch3 style='margin:0;color:#fecdd3'>Sync a GW2 API Key to Inspect Account Items, Currencies &amp; AP\x3c/h3>" +
          "\x3cdiv class='sub'>Enter your 72-character GW2 API key on Depository Home and click Sync Key.\x3c/div>" +
          "\x3cbutton type='button' class='btn btn-gold' data-action='go-home'>Go to Account Vault\x3c/button>\x3c/div>\x3c/section>";
      }

      var bodyHtml = "";
      if (stTab === "overview") {
        bodyHtml += renderGw2EfficiencyModelSection();
      } else if (stTab === "characters") {
        bodyHtml += "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>\x3cth>Character\x3c/th>\x3cth>Lv\x3c/th>\x3cth>Race &amp; Profession\x3c/th>\x3cth>Value\x3c/th>\x3cth>Liquid Gold (sell)\x3c/th>\x3cth>Liquid Gold (buy)\x3c/th>\x3cth>Playtime\x3c/th>\x3cth>Deaths\x3c/th>\x3c/tr>\x3c/thead>\x3ctbody>" +
          (effModel.characters.length > 0
            ? effModel.characters.map(function (ch) {
                return "\x3ctr>\x3ctd>\x3cstrong style='color:var(--gold-bright)'>" + escapeHtml(ch.name) + "\x3c/strong>\x3c/td>" +
                  "\x3ctd>" + ch.level + "\x3c/td>" +
                  "\x3ctd class='sub'>" + escapeHtml([ch.race, ch.profession].filter(Boolean).join(" ")) + "\x3c/td>" +
                  "\x3ctd class='gold-amt'>" + escapeHtml(formatGold(ch.value)) + "\x3c/td>" +
                  "\x3ctd class='em-amt'>" + escapeHtml(formatGold(ch.sell)) + "\x3c/td>" +
                  "\x3ctd class='sky-amt'>" + escapeHtml(formatGold(ch.buy)) + "\x3c/td>" +
                  "\x3ctd>" + ch.ageHours.toLocaleString() + "h\x3c/td>" +
                  "\x3ctd>" + ch.deaths.toLocaleString() + "\x3c/td>\x3c/tr>";
              }).join("")
            : "\x3ctr>\x3ctd colspan='8' class='sub' style='text-align:center;padding:12px'>No characters synced yet.\x3c/td>\x3c/tr>") +
          "\x3c/tbody>\x3c/table>\x3c/div>";
      } else if (stTab === "guilds") {
        var gArr = state.guildDetailsList && state.guildDetailsList.length > 0
          ? state.guildDetailsList
          : ((state.account && Array.isArray(state.account.guilds)) ? state.account.guilds.map(function (id) { return { id: id, name: "Guild (" + id + ")" }; }) : []);
        bodyHtml += "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>\x3cth>Guild Name\x3c/th>\x3cth>Tag\x3c/th>\x3cth>Level\x3c/th>\x3cth>Guild ID\x3c/th>\x3c/tr>\x3c/thead>\x3ctbody>" +
          (gArr.length > 0
            ? gArr.map(function (g) {
                return "\x3ctr>\x3ctd>\x3cstrong style='color:var(--gold-bright)'>" + escapeHtml(g.name || g.id) + "\x3c/strong>\x3c/td>" +
                  "\x3ctd class='em-amt'>" + escapeHtml(g.tag ? ("[" + g.tag + "]") : "--") + "\x3c/td>" +
                  "\x3ctd>" + escapeHtml(g.level !== undefined ? String(g.level) : "--") + "\x3c/td>" +
                  "\x3ctd class='sub'>" + escapeHtml(g.id || "--") + "\x3c/td>\x3c/tr>";
              }).join("")
            : "\x3ctr>\x3ctd colspan='4' class='sub' style='text-align:center;padding:12px'>No guild memberships returned by API.\x3c/td>\x3c/tr>") +
          "\x3c/tbody>\x3c/table>\x3c/div>";
      } else if (stTab === "pvp") {
        var pv = state.pvpStats || {};
        var agg = pv.aggregate || {};
        var wCount = Number(agg.wins || 0), lCount = Number(agg.losses || 0), pCount = Number(agg.played || (wCount + lCount));
        var wrPct = pCount > 0 ? ((wCount / pCount) * 100).toFixed(1) : "0.0";
        bodyHtml += "\x3cdiv class='vault-grid'>" +
          "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>PvP Rank\x3c/div>\x3cdiv class='tele-val'>" + (pv.pvp_rank !== undefined ? Number(pv.pvp_rank).toLocaleString() : "--") + "\x3c/div>\x3cdiv class='tele-sub'>/v2/pvp/stats\x3c/div>\x3c/div>" +
          "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Aggregate Record\x3c/div>\x3cdiv class='tele-val'>" + wCount.toLocaleString() + "W / " + lCount.toLocaleString() + "L\x3c/div>\x3cdiv class='tele-sub'>" + wrPct + "% win rate (" + pCount.toLocaleString() + " played)\x3c/div>\x3c/div>" +
          "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>WvW Rank\x3c/div>\x3cdiv class='tele-val'>" + (state.account && state.account.wvw_rank !== undefined ? Number(state.account.wvw_rank).toLocaleString() : "--") + "\x3c/div>\x3cdiv class='tele-sub'>Account WvW progression\x3c/div>\x3c/div>" +
          "\x3c/div>";
      } else if (stTab === "wallet") {
        var wListFull = (state.wallet || []).slice().sort(function (a, b) { return Number(b.value || 0) - Number(a.value || 0); });
        bodyHtml += "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>\x3cth>Currency\x3c/th>\x3cth>Amount\x3c/th>\x3cth>Notes\x3c/th>\x3c/tr>\x3c/thead>\x3ctbody>" +
          wListFull.map(function (entry) {
            var cMeta = state.currenciesCatalog[entry.id] || {};
            return "\x3ctr>\x3ctd>\x3cimg class='item-icon' src='" + escapeHtml(safeIconUrl(cMeta.icon)) + "' alt=''/> \x3cstrong style='margin-left:6px'>" + escapeHtml(cMeta.name || ("Currency #" + entry.id)) + "\x3c/strong>\x3c/td>" +
              "\x3ctd class='gold-amt'>" + escapeHtml(Number(entry.id) === 1 ? formatGold(entry.value) : Number(entry.value || 0).toLocaleString()) + "\x3c/td>" +
              "\x3ctd class='sub'>" + escapeHtml(cMeta.description || ("Wallet ID #" + entry.id)) + "\x3c/td>\x3c/tr>";
          }).join("") + "\x3c/tbody>\x3c/table>\x3c/div>";
      } else if (stTab === "wardrobe") {
        var skArr = (state.account && Array.isArray(state.account.skins)) ? state.account.skins : [];
        bodyHtml += "\x3cdiv class='vault-grid'>" +
          "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Unlocked Wardrobe Skins\x3c/div>\x3cdiv class='tele-val'>" + skArr.length.toLocaleString() + "\x3c/div>\x3cdiv class='tele-sub'>Account /v2/account skins list\x3c/div>\x3c/div>" +
          "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Legendary Armory Entries\x3c/div>\x3cdiv class='tele-val'>" + (state.legendaryArmory || []).length.toLocaleString() + "\x3c/div>\x3cdiv class='tele-sub'>Value: " + escapeHtml(formatGold(effModel.armory.val)) + "\x3c/div>\x3c/div>" +
          "\x3c/div>";
      } else if (stTab === "miniatures") {
        bodyHtml += renderUnlockCatalogTab("Miniatures", "minis", u.minis);
      } else if (stTab === "mounts") {
        bodyHtml += renderUnlockCatalogTab("Mounts", "mounts", u.mounts);
      } else if (stTab === "dyes") {
        bodyHtml += renderUnlockCatalogTab("Dyes", "dyes", u.dyes);
      } else if (stTab === "recipes") {
        var rIds = Object.keys(state.accountRecipesMap || {});
        bodyHtml += "\x3cdiv class='vault-grid'>" +
          "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Unlocked Account Recipes\x3c/div>\x3cdiv class='tele-val'>" + rIds.length.toLocaleString() + "\x3c/div>\x3cdiv class='tele-sub'>/v2/account/recipes\x3c/div>\x3c/div>" +
          "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Recipe Catalog Hydrated\x3c/div>\x3cdiv class='tele-val'>" + Object.keys(state.recipesCatalog || {}).length.toLocaleString() + "\x3c/div>\x3cdiv class='tele-sub'>Live /v2/recipes definitions\x3c/div>\x3c/div>" +
          "\x3c/div>";
      } else if (stTab === "pvp-heroes") {
        bodyHtml += "\x3cdiv class='sub'>PvP hero unlocks are not exposed as a separate public list endpoint on ArenaNet v2 API; aggregate PvP rank: \x3cstrong class='gold-amt'>" + escapeHtml((state.pvpStats && state.pvpStats.pvp_rank !== undefined) ? String(state.pvpStats.pvp_rank) : "--") + "\x3c/strong>.\x3c/div>";
      } else if (stTab === "mailcarriers") {
        bodyHtml += renderUnlockCatalogTab("Mailcarriers", "mailcarriers", u.mailcarriers);
      } else if (stTab === "outfits") {
        bodyHtml += renderUnlockCatalogTab("Outfits", "outfits", u.outfits);
      } else if (stTab === "finishers") {
        bodyHtml += renderUnlockCatalogTab("Finishers", "finishers", u.finishers);
      } else if (stTab === "homestead") {
        bodyHtml += renderUnlockCatalogTab("Homestead Nodes", "homeNodes", u.homeNodes);
      } else if (stTab === "gliders") {
        bodyHtml += renderUnlockCatalogTab("Gliders", "gliders", u.gliders);
      } else if (stTab === "novelties") {
        bodyHtml += renderUnlockCatalogTab("Novelties", "novelties", u.novelties);
      } else if (stTab === "skiffs") {
        bodyHtml += renderUnlockCatalogTab("Skiffs", "skiffs", u.skiffs);
      } else if (stTab === "emotes") {
        bodyHtml += renderUnlockCatalogTab("Emotes", "emotes", u.emotes);
      } else if (stTab === "jadebots") {
        bodyHtml += renderUnlockCatalogTab("Jadebots", "jadebots", u.jadebots);
      } else if (stTab === "fishing") {
        var fishItems = buildAggregatedAccountItems({ ignoreFilters: true }).filter(function (r) {
          return String(r.name || "").toLowerCase().indexOf("fish") !== -1 || String(r.itemType || "").toLowerCase() === "fishing";
        });
        bodyHtml += "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>\x3cth>Fishing Item / Bait\x3c/th>\x3cth>Qty\x3c/th>\x3cth>Est. Net (-15%)\x3c/th>\x3c/tr>\x3c/thead>\x3ctbody>" +
          (fishItems.length > 0
            ? fishItems.map(function (fi) {
                return "\x3ctr>\x3ctd>\x3cimg class='item-icon' src='" + escapeHtml(fi.icon) + "' alt=''/> \x3cstrong style='margin-left:6px'>" + escapeHtml(fi.name) + "\x3c/strong>\x3c/td>" +
                  "\x3ctd class='sky-amt'>" + fi.totalQty.toLocaleString() + "\x3c/td>" +
                  "\x3ctd class='em-amt'>" + (fi.estNetTotal > 0 ? escapeHtml(formatGold(fi.estNetTotal)) : "--") + "\x3c/td>\x3c/tr>";
              }).join("")
            : "\x3ctr>\x3ctd colspan='3' class='sub' style='text-align:center;padding:12px'>No fish or fishing items found in synced account inventories.\x3c/td>\x3c/tr>") +
          "\x3c/tbody>\x3c/table>\x3c/div>";
      } else if (stTab === "upgrades") {
        var upgItems = buildAggregatedAccountItems({ ignoreFilters: true }).filter(function (r) {
          return r.catLabel === "Upgrades, Runes & Infusions";
        });
        bodyHtml += "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>\x3cth>Upgrade / Rune / Infusion\x3c/th>\x3cth>Qty\x3c/th>\x3cth>Est. Net (-15%)\x3c/th>\x3c/tr>\x3c/thead>\x3ctbody>" +
          (upgItems.length > 0
            ? upgItems.map(function (ui) {
                return "\x3ctr>\x3ctd>\x3cimg class='item-icon' src='" + escapeHtml(ui.icon) + "' alt=''/> \x3cstrong style='margin-left:6px'>" + escapeHtml(ui.name) + "\x3c/strong>\x3c/td>" +
                  "\x3ctd class='sky-amt'>" + ui.totalQty.toLocaleString() + "\x3c/td>" +
                  "\x3ctd class='em-amt'>" + (ui.estNetTotal > 0 ? escapeHtml(formatGold(ui.estNetTotal)) : "--") + "\x3c/td>\x3c/tr>";
              }).join("")
            : "\x3ctr>\x3ctd colspan='3' class='sub' style='text-align:center;padding:12px'>No upgrades, runes, or infusions found in synced inventories.\x3c/td>\x3c/tr>") +
          "\x3c/tbody>\x3c/table>\x3c/div>";
      } else if (stTab === "relics") {
        var relItems = buildAggregatedAccountItems({ ignoreFilters: true }).filter(function (r) {
          return r.itemType === "Relic" || String(r.name || "").toLowerCase().indexOf("relic") !== -1;
        });
        bodyHtml += "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>\x3cth>Relic\x3c/th>\x3cth>Qty\x3c/th>\x3cth>Est. Net (-15%)\x3c/th>\x3c/tr>\x3c/thead>\x3ctbody>" +
          (relItems.length > 0
            ? relItems.map(function (ri) {
                return "\x3ctr>\x3ctd>\x3cimg class='item-icon' src='" + escapeHtml(ri.icon) + "' alt=''/> \x3cstrong style='margin-left:6px'>" + escapeHtml(ri.name) + "\x3c/strong>\x3c/td>" +
                  "\x3ctd class='sky-amt'>" + ri.totalQty.toLocaleString() + "\x3c/td>" +
                  "\x3ctd class='em-amt'>" + (ri.estNetTotal > 0 ? escapeHtml(formatGold(ri.estNetTotal)) : "--") + "\x3c/td>\x3c/tr>";
              }).join("")
            : "\x3ctr>\x3ctd colspan='3' class='sub' style='text-align:center;padding:12px'>No relics found in synced inventories.\x3c/td>\x3c/tr>") +
          "\x3c/tbody>\x3c/table>\x3c/div>";
      } else if (stTab === "inspector") {
        var acctObj = state.account || {};
        var scopesArr = (state.tokenInfo && Array.isArray(state.tokenInfo.permissions)) ? state.tokenInfo.permissions : [];
        bodyHtml += "\x3cdiv class='vault-grid'>" +
          "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Account Name\x3c/div>\x3cdiv class='tele-val'>" + escapeHtml(acctObj.name || "--") + "\x3c/div>\x3cdiv class='tele-sub'>ID: " + escapeHtml(acctObj.id || "--") + "\x3c/div>\x3c/div>" +
          "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>World &amp; Created\x3c/div>\x3cdiv class='tele-val'>" + escapeHtml(acctObj.world ? ("World #" + acctObj.world) : "--") + "\x3c/div>\x3cdiv class='tele-sub'>" + escapeHtml(acctObj.created || "--") + "\x3c/div>\x3c/div>" +
          "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Token Name &amp; Scopes (" + scopesArr.length + ")\x3c/div>\x3cdiv class='tele-val' style='font-size:0.84rem'>" + escapeHtml((state.tokenInfo && state.tokenInfo.name) || "API Key") + "\x3c/div>\x3cdiv class='tele-sub' style='white-space:normal'>" + escapeHtml(scopesArr.join(", ") || "--") + "\x3c/div>\x3c/div>" +
          "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Unlocks &amp; Sync Status\x3c/div>\x3cdiv class='tele-val'>" + (state.apiSyncing ? "Syncing..." : ("Last: " + escapeHtml(state.lastSync))) + "\x3c/div>\x3cdiv class='tele-sub'>Minis: " + (u.minis || []).length + " • Mounts: " + (u.mounts || []).length + " • Dyes: " + (u.dyes || []).length + " • Recipes: " + Object.keys(state.accountRecipesMap || {}).length + "\x3c/div>\x3c/div>" +
          "\x3c/div>";
      } else if (stTab === "items") {
        var locFilter = state.itemLocationFilter || "all";
        var groupBy = state.itemGroupBy || "category";
        var sortBy = state.itemSortBy || "value";
        var sortDir = state.itemSortDir || "desc";
        var searchCounts = computeApiStorageCountsForSearch(state.itemSearch);
        var rows = buildAggregatedAccountItems();
        var groups = groupApiItemRows(rows, groupBy, locFilter, sortBy);

        var totalShownQty = 0;
        var totalShownNet = 0;
        for (var si = 0; rows.length > si; si += 1) {
          totalShownQty += rows[si].totalQty;
          totalShownNet += rows[si].estNetTotal;
        }

        /* Storage / Container Tabs Bar */
        var storageTabsHtml = "\x3cdiv class='inv-storage-tabs' role='tablist' aria-label='Storage &amp; Container Filters'>";
        for (var ti = 0; API_STORAGE_TABS.length > ti; ti += 1) {
          var tDef = API_STORAGE_TABS[ti];
          var tCnt = Number(searchCounts[tDef.key] || 0);
          var isAct = locFilter === tDef.key;
          storageTabsHtml += "\x3cbutton type='button' class='" + (isAct ? "inv-tab-pill active" : "inv-tab-pill") + "' data-action='api-items-select-container' data-loc='" + escapeHtml(tDef.key) + "'>" +
            "\x3cspan>" + escapeHtml(tDef.label) + "\x3c/span>" +
            "\x3cspan class='inv-tab-count'>" + tCnt.toLocaleString() + "\x3c/span>\x3c/button>";
        }
        if (state.deliveryCoins > 0) {
          storageTabsHtml += "\x3cspan class='badge' style='margin-left:auto'>BLTC Pickup Coin: " + escapeHtml(formatGold(state.deliveryCoins)) + "\x3c/span>";
        }
        storageTabsHtml += "\x3c/div>";

        var sortPills = [
          { k: "name", lbl: "Name A–Z / Z–A" },
          { k: "location", lbl: "Location" },
          { k: "value", lbl: "Gold Value (Net)" },
          { k: "sell", lbl: "TP Sell" },
          { k: "qty", lbl: "Qty" },
          { k: "rarity", lbl: "Rarity" }
        ];
        var sortBarHtml = "\x3cdiv class='psna-route-bar' style='padding:8px 10px'>" +
          "\x3cdiv style='display:flex;flex-wrap:wrap;gap:6px;align-items:center'>" +
          "\x3cspan class='tele-label' style='margin-right:2px'>Sort By:\x3c/span>" +
          sortPills.map(function (sp) {
            var active = sortBy === sp.k;
            var arrow = active ? (sortDir === "asc" ? " ▲" : " ▼") : "";
            return "\x3cbutton type='button' class='" + (active ? "btn btn-gold" : "btn") + "' style='min-height:32px;padding:4px 10px;font-size:0.76rem' data-api-sort='" + escapeHtml(sp.k) + "'>" + escapeHtml(sp.lbl + arrow) + "\x3c/button>";
          }).join("") +
          "\x3cbutton type='button' class='btn btn-sky' style='min-height:32px;padding:4px 10px;font-size:0.76rem' data-action='api-items-reset-default'>Default\x3c/button>" +
          "\x3c/div>" +
          "\x3cdiv style='display:flex;flex-wrap:wrap;gap:6px;align-items:center'>" +
          "\x3clabel class='et-check-label' style='padding:4px 8px;font-size:0.74rem'>\x3cinput type='checkbox' id='apiQolHideZero'" + (state.itemHideZeroVal ? " checked" : "") + "/> Hide Zero Gold\x3c/label>" +
          "\x3clabel class='et-check-label' style='padding:4px 8px;font-size:0.74rem'>\x3cinput type='checkbox' id='apiQolPricedOnly'" + (state.itemPricedOnly ? " checked" : "") + "/> TP Priced Only\x3c/label>" +
          "\x3clabel class='et-check-label' style='padding:4px 8px;font-size:0.74rem'>\x3cinput type='checkbox' id='apiQolExoticPlus'" + (state.itemExoticPlusOnly ? " checked" : "") + "/> Exotic+ Only\x3c/label>" +
          "\x3clabel class='et-check-label' style='padding:4px 8px;font-size:0.74rem'>\x3cinput type='checkbox' id='apiQolMultiLoc'" + (state.itemMultiLocOnly ? " checked" : "") + "/> Multi-Location\x3c/label>" +
          "\x3clabel class='et-check-label' style='padding:4px 8px;font-size:0.74rem'>\x3cinput type='checkbox' id='apiQolBltcOnly'" + (state.itemBltcOnly ? " checked" : "") + "/> BLTC Listed\x3c/label>" +
          "\x3c/div>\x3c/div>";

        /* Global Search + Group/Sort + Expand/Collapse All Toolbar */
        var controlsHtml = sortBarHtml + "\x3cdiv style='display:flex;flex-wrap:wrap;gap:8px;align-items:center'>" +
          "\x3cinput type='text' class='input' id='apiItemSearchInput' value='" + escapeHtml(state.itemSearch) + "' placeholder='Search item name, #ID, category, character, or any storage/container...' style='flex:1;min-width:250px'/>" +
          (state.itemSearch ? "\x3cbutton type='button' class='btn' data-action='api-items-clear-search'>Clear\x3c/button>" : "") +
          "\x3cselect class='select' id='apiItemGroupBySelect' style='min-width:175px'>" +
          "\x3coption value='category'" + (groupBy === "category" ? " selected" : "") + ">Group: Item Category\x3c/option>" +
          "\x3coption value='container'" + (groupBy === "container" ? " selected" : "") + ">Group: Storage / Container\x3c/option>" +
          "\x3c/select>" +
          "\x3cselect class='select' id='apiItemSortSelect' style='min-width:175px'>" +
          "\x3coption value='value'" + (sortBy === "value" ? " selected" : "") + ">Sort: Est. Net Value\x3c/option>" +
          "\x3coption value='sell'" + (sortBy === "sell" ? " selected" : "") + ">Sort: TP Sell Price\x3c/option>" +
          "\x3coption value='qty'" + (sortBy === "qty" ? " selected" : "") + ">Sort: Highest Qty\x3c/option>" +
          "\x3coption value='rarity'" + (sortBy === "rarity" ? " selected" : "") + ">Sort: Highest Rarity\x3c/option>" +
          "\x3coption value='name'" + (sortBy === "name" ? " selected" : "") + ">Sort: Name A–Z\x3c/option>" +
          "\x3coption value='location'" + (sortBy === "location" ? " selected" : "") + ">Sort: Location A–Z\x3c/option>" +
          "\x3c/select>" +
          "\x3cbutton type='button' class='btn btn-sky' data-action='api-items-expand-all'>Expand All\x3c/button>" +
          "\x3cbutton type='button' class='btn' data-action='api-items-collapse-all'>Collapse All\x3c/button>" +
          "\x3c/div>" +
          "\x3cdiv style='display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between'>" +
          "\x3cdiv style='display:flex;flex-wrap:wrap;gap:6px;align-items:center'>" +
          "\x3cspan class='badge'>" + rows.length.toLocaleString() + " matching items across " + groups.length + " " + (groupBy === "container" ? "containers" : "categories") + "\x3c/span>" +
          "\x3cspan class='badge badge-mod-lock'>Total Qty: " + totalShownQty.toLocaleString() + "\x3c/span>" +
          "\x3cspan class='badge badge-ok'>Est. TP Net (-15%): " + escapeHtml(formatGold(totalShownNet)) + "\x3c/span>" +
          "\x3c/div>" +
          (locFilter !== "all" && state.itemSearch && searchCounts.all > rows.length
            ? ("\x3cbutton type='button' class='btn btn-gold' style='min-height:30px;padding:3px 10px;font-size:0.76rem' data-action='api-items-select-container' data-loc='all'>Show All " + searchCounts.all + " Matches Across Every Container\x3c/button>")
            : "\x3cspan class='sub' style='font-size:0.75rem'>Searches Shared Inventory, Bank, Material Storage, Character Bags, Equipped Gear, BLTC Delivery &amp; Legendary Armory.\x3c/span>") +
          "\x3c/div>";

        /* Collapsible Category / Container Accordion Stack */
        var groupsHtml = "";
        if (groups.length === 0) {
          groupsHtml = "\x3cdiv class='table-wrap sub' style='padding:18px;text-align:center'>No items match your current filter across this container — try switching to \x3cstrong>All Storage\x3c/strong> or click \x3cstrong>Sync All API Data\x3c/strong>.\x3c/div>";
        } else {
          groupsHtml = "\x3cdiv class='inv-cat-stack'>";
          groups.forEach(function (grp) {
            var collapsed = isApiItemCategoryCollapsed(grp.key, rows.length);
            var chevChar = collapsed ? "&#9654;" : "&#9660;";
            groupsHtml += "\x3csection class='inv-cat-card" + (collapsed ? "" : " is-open") + "'>" +
              "\x3cbutton type='button' class='inv-cat-head' data-action='api-items-toggle-cat' data-cat-key='" + escapeHtml(grp.key) + "' aria-expanded='" + (collapsed ? "false" : "true") + "'>" +
              "\x3cspan class='inv-cat-title-wrap'>\x3cspan class='inv-cat-chev'>" + chevChar + "\x3c/span>\x3cspan>" + escapeHtml(grp.label) + "\x3c/span>\x3c/span>" +
              "\x3cspan class='inv-cat-meta'>" +
              "\x3cspan class='badge'>" + grp.rows.length.toLocaleString() + " item" + (grp.rows.length === 1 ? "" : "s") + "\x3c/span>" +
              "\x3cspan class='badge badge-mod-lock'>" + grp.totalQty.toLocaleString() + " qty\x3c/span>" +
              (grp.totalNet > 0 ? ("\x3cspan class='badge badge-ok'>" + escapeHtml(formatGold(grp.totalNet)) + "\x3c/span>") : "") +
              "\x3c/span>\x3c/button>";

            if (!collapsed) {
              var isBlTab = locFilter === "delivery";
              var thRowHtml = isBlTab
                ? "\x3cth>Item\x3c/th>\x3cth>Rarity\x3c/th>\x3cth>Qty\x3c/th>\x3cth>Sitting in BL\x3c/th>\x3cth>BL Status\x3c/th>\x3cth>TP Sell\x3c/th>\x3cth>Est. Net (-15%)\x3c/th>"
                : "\x3cth>Item\x3c/th>\x3cth>Rarity\x3c/th>\x3cth>Qty\x3c/th>\x3cth>Storage / Container Locations\x3c/th>\x3cth>TP Sell\x3c/th>\x3cth>Est. Net (-15%)\x3c/th>";
              groupsHtml += "\x3cdiv class='inv-cat-body'>\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>" + thRowHtml + "\x3c/tr>\x3c/thead>\x3ctbody>" +
                grp.rows.map(function (r) {
                  var rarCls = "rar-" + String(r.rarity || "Basic").replace(/[^A-Za-z]/g, "");
                  var locDisplay = (groupBy === "container" || locFilter !== "all") ? r.allLocationsText : r.locationsText;
                  var itemCellHtml = "\x3ctd>\x3cimg class='item-icon' src='" + escapeHtml(r.icon) + "' alt=''/> \x3cstrong style='margin-left:6px'>" + escapeHtml(r.name) + "\x3c/strong>" + (r.id > 0 ? (" \x3cspan class='sub'>#" + r.id + "\x3c/span>") : " \x3cspan class='badge badge-ok'>COINS\x3c/span>") + "\x3c/td>";
                  if (isBlTab) {
                    var sitText = r.bltcListedQty > 0
                      ? (r.bltcListedQty.toLocaleString() + (r.bltcListedPrice > 0 ? (" @ " + formatGold(r.bltcListedPrice)) : ""))
                      : "--";
                    var stBadge = "\x3cspan class='sub'>--\x3c/span>";
                    if (r.bltcStatusKind === "lowest") stBadge = "\x3cspan class='badge badge-ok'>" + escapeHtml(r.bltcStatus) + "\x3c/span>";
                    else if (r.bltcStatusKind === "undercut") stBadge = "\x3cspan class='badge badge-pin'>" + escapeHtml(r.bltcStatus) + "\x3c/span>";
                    else if (r.bltcStatusKind === "listed") stBadge = "\x3cspan class='badge badge-mod-lock'>" + escapeHtml(r.bltcStatus) + "\x3c/span>";
                    else if (r.bltcStatusKind === "delivery") stBadge = "\x3cspan class='badge'>AWAITING PICKUP\x3c/span>";
                    return "\x3ctr>" +
                      itemCellHtml +
                      "\x3ctd class='" + escapeHtml(rarCls) + "'>" + escapeHtml(r.rarity) + "\x3c/td>" +
                      "\x3ctd class='sky-amt'>" + r.totalQty.toLocaleString() + "\x3c/td>" +
                      "\x3ctd class='gold-amt'>" + escapeHtml(sitText) + "\x3c/td>" +
                      "\x3ctd>" + stBadge + "\x3c/td>" +
                      "\x3ctd class='gold-amt'>" + (r.unitSell > 0 ? formatGold(r.unitSell) : "--") + "\x3c/td>" +
                      "\x3ctd class='em-amt'>" + (r.estNetTotal > 0 ? formatGold(r.estNetTotal) : "--") + "\x3c/td>" +
                      "\x3c/tr>";
                  }
                  return "\x3ctr>" +
                    itemCellHtml +
                    "\x3ctd class='" + escapeHtml(rarCls) + "'>" + escapeHtml(r.rarity) + "\x3c/td>" +
                    "\x3ctd class='sky-amt'>" + r.totalQty.toLocaleString() + "\x3c/td>" +
                    "\x3ctd class='sub' style='white-space:normal;max-width:360px'>" + escapeHtml(locDisplay) + "\x3c/td>" +
                    "\x3ctd class='gold-amt'>" + (r.unitSell > 0 ? formatGold(r.unitSell) : "--") + "\x3c/td>" +
                    "\x3ctd class='em-amt'>" + (r.estNetTotal > 0 ? formatGold(r.estNetTotal) : "--") + "\x3c/td>" +
                    "\x3c/tr>";
                }).join("") +
                "\x3c/tbody>\x3c/table>\x3c/div>\x3c/div>";
            }
            groupsHtml += "\x3c/section>";
          });
          groupsHtml += "\x3c/div>";
        }

        var bltcBannerHtml = "";
        if (locFilter === "delivery") {
          var delivItemQty = (state.deliveryItems || []).reduce(function (acc, it) { return acc + Number(it && it.count || 0); }, 0);
          var sellTxCount = (state.bltcCurrentSells || []).length;
          var sellUnitQty = (state.bltcCurrentSells || []).reduce(function (acc, tx) { return acc + Number(tx && tx.quantity || 0); }, 0);
          var sellGrossTotal = (state.bltcCurrentSells || []).reduce(function (acc, tx) { return acc + (Number(tx && tx.price || 0) * Number(tx && tx.quantity || 0)); }, 0);
          bltcBannerHtml = "\x3cdiv class='psna-route-bar' style='border-color:rgba(212,175,55,0.4)'>" +
            "\x3cdiv style='display:flex;flex-wrap:wrap;gap:8px;align-items:center'>" +
            "\x3cstrong style='color:var(--gold-bright);font-size:0.86rem'>Black Lion Trading Company:\x3c/strong>" +
            "\x3cspan class='badge badge-ok'>Awaiting Collection: " + escapeHtml(formatGold(state.deliveryCoins || 0)) + " + " + delivItemQty.toLocaleString() + " item(s)\x3c/span>" +
            "\x3cspan class='badge badge-mod-lock'>Currently Selling: " + sellTxCount.toLocaleString() + " listing(s) (" + sellUnitQty.toLocaleString() + " units • " + escapeHtml(formatGold(sellGrossTotal)) + " listed)\x3c/span>" +
            (state.bltcScopeMissing ? "\x3cspan class='badge badge-pin'>Missing 'tradingpost' API scope — enable at account.arena.net\x3c/span>" : "") +
            (state.bltcSyncError ? ("\x3cspan class='badge badge-lock'>" + escapeHtml(state.bltcSyncError) + "\x3c/span>") : "") +
            "\x3c/div>" +
            "\x3cbutton type='button' class='btn btn-sky' style='min-height:30px;padding:3px 10px;font-size:0.76rem' data-action='sync-api-deep'>" + (state.apiSyncing ? "Syncing BLTC..." : "Sync BLTC Now") + "\x3c/button>" +
            "\x3c/div>";
        }
        bodyHtml += storageTabsHtml + bltcBannerHtml + controlsHtml + groupsHtml;
      } else if (stTab === "currencies") {
        var wList = (state.wallet || []).slice().sort(function (a, b) { return Number(b.value || 0) - Number(a.value || 0); });
        bodyHtml += "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>\x3cth>Currency\x3c/th>\x3cth>Amount\x3c/th>\x3cth>Category / Notes\x3c/th>\x3c/tr>\x3c/thead>\x3ctbody>" +
          wList.map(function (entry) {
            var cMeta = state.currenciesCatalog[entry.id] || {};
            return "\x3ctr>\x3ctd>\x3cimg class='item-icon' src='" + escapeHtml(safeIconUrl(cMeta.icon)) + "' alt=''/> \x3cstrong style='margin-left:6px'>" + escapeHtml(cMeta.name || ("Currency #" + entry.id)) + "\x3c/strong>\x3c/td>\x3ctd class='gold-amt'>" + escapeHtml(Number(entry.id) === 1 ? formatGold(entry.value) : Number(entry.value || 0).toLocaleString()) + "\x3c/td>\x3ctd class='sub' style='white-space:normal;max-width:420px'>" + escapeHtml(cMeta.description || ("Wallet ID #" + entry.id)) + "\x3c/td>\x3c/tr>";
          }).join("") + "\x3c/tbody>\x3c/table>\x3c/div>";
      } else if (stTab === "achievements") {
        var ap = computeAchievementPointsSummary();
        bodyHtml += "\x3cdiv class='vault-grid' style='margin-bottom:12px'>" +
          "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Total API-Visible AP\x3c/div>\x3cdiv class='tele-val'>" + ap.totalEarned.toLocaleString() + " AP\x3c/div>\x3cdiv class='tele-sub'>Daily: " + ap.dailyAp.toLocaleString() + " + Monthly: " + ap.monthlyAp.toLocaleString() + " (" + ap.dailyMonthlyCapped.toLocaleString() + " / 15,000 cap)\x3c/div>\x3c/div>" +
          "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Permanent Achievements AP\x3c/div>\x3cdiv class='tele-val'>" + ap.trackedAchPts.toLocaleString() + " AP\x3c/div>\x3cdiv class='tele-sub'>" + ap.hydratedCount.toLocaleString() + " / " + ap.totalAccountAch.toLocaleString() + " hydrated • " + ap.unlistedCount.toLocaleString() + " unlisted/historic by GW2 API" + (state.achFailedChunks > 0 ? (" • " + state.achFailedChunks + " chunk(s) failed — click Sync") : "") + "\x3c/div>\x3c/div>" +
          "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Completed Achievements\x3c/div>\x3cdiv class='tele-val'>" + ap.completedCount.toLocaleString() + "\x3c/div>\x3cdiv class='tele-sub'>Active / In Progress: " + ap.inProgressCount.toLocaleString() + "\x3c/div>\x3c/div>\x3c/div>" +
          "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>\x3cth>Achievement\x3c/th>\x3cth>Progress\x3c/th>\x3cth>Status\x3c/th>\x3c/tr>\x3c/thead>\x3ctbody>" +
          (function () {
            var achList = state.accountAchievements || [];
            var catLen = Object.keys(state.achievementsCatalog || {}).length;
            var cacheSig = achList.length + ":" + catLen;
            if (!state.__achSortedCache || state.__achSortedSig !== cacheSig) {
              state.__achSortedCache = achList.slice().sort(function (x, y) {
                return computeSingleAchievementEarnedAp(y, state.achievementsCatalog[y.id]) - computeSingleAchievementEarnedAp(x, state.achievementsCatalog[x.id]);
              });
              state.__achSortedSig = cacheSig;
            }
            return state.__achSortedCache.slice(0, 120);
          })().map(function (ac) {
            var catInfo = state.achievementsCatalog[ac.id] || {};
            var earnedAp = computeSingleAchievementEarnedAp(ac, catInfo);
            var prog = (ac.current !== undefined && ac.max !== undefined) ? (ac.current + " / " + ac.max) : (ac.current !== undefined ? String(ac.current) : "--");
            if (ac.repeated) prog += " (x" + ac.repeated + ")";
            return "\x3ctr class='clickable-row' data-action='inspect-achievement' data-ach-id='" + Number(ac.id) + "' title='Click for full achievement details or open in Achievement Hunter'>\x3ctd>\x3cstrong>" + escapeHtml(catInfo.name || ("Achievement #" + ac.id)) + "\x3c/strong> \x3cspan class='gold-amt'>(" + earnedAp + " AP)\x3c/span>\x3c/td>\x3ctd>" + escapeHtml(prog) + "\x3c/td>\x3ctd>" + (ac.done ? "\x3cspan class='badge badge-ok'>DONE\x3c/span>" : "\x3cspan class='badge'>ACTIVE\x3c/span>") + " \x3cspan class='sub' style='margin-left:6px'>Inspect &rarr;\x3c/span>\x3c/td>\x3c/tr>";
          }).join("") + "\x3c/tbody>\x3c/table>\x3c/div>";
      } else {
        var acctObj = state.account || {};
        bodyHtml += "\x3cdiv class='vault-grid'>" +
          "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Account Name\x3c/div>\x3cdiv class='tele-val'>" + escapeHtml(acctObj.name || "--") + "\x3c/div>\x3cdiv class='tele-sub'>ID: " + escapeHtml(acctObj.id || "--") + "\x3c/div>\x3c/div>" +
          "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>World ID\x3c/div>\x3cdiv class='tele-val'>" + escapeHtml(acctObj.world || "--") + "\x3c/div>\x3cdiv class='tele-sub'>Home / WvW match world\x3c/div>\x3c/div>" +
          "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Created\x3c/div>\x3cdiv class='tele-val' style='font-size:0.84rem'>" + escapeHtml(acctObj.created || "--") + "\x3c/div>\x3cdiv class='tele-sub'>Account creation UTC\x3c/div>\x3c/div>" +
          "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Token Scopes\x3c/div>\x3cdiv class='tele-val' style='font-size:0.82rem'>" + escapeHtml((state.tokenInfo && state.tokenInfo.permissions ? state.tokenInfo.permissions.join(", ") : "--")) + "\x3c/div>\x3cdiv class='tele-sub'>/v2/tokeninfo\x3c/div>\x3c/div>\x3c/div>";
      }
      return header + bodyHtml + "\x3c/section>";
    }

    function renderDirectoryCards() {
      var grid = "\x3cdiv class='dir-grid'>";
      var showAdminTools = isOwner() && state.adminMode;
      state.apps.forEach(function (a, i) {
        var unlocked = isAppUnlocked(a);
        var modLocked = isModuleLocked(a.id);
        var pStatus = state.payloadStatus[a.id] || "CHECKING...";
        var pMeta = state.payloadMeta[a.id] || { checksum: "--", bytes: 0 };
        var isLoaded = pStatus === "BUNDLED" || pStatus === "ATTACHED (IDB)" || pStatus === "REPO FILE";
        var liveSt = getEffectiveModuleStatus(a);
        var tileCls = "app-tile";
        if (liveSt === "maintenance") tileCls = "app-tile maintenance";
        else if (liveSt === "offline") tileCls = "app-tile offline";
        else if (!unlocked) tileCls = a.accessMode === "pin" ? "app-tile pin-locked" : "app-tile locked";
        grid += "\x3carticle class='" + tileCls + "'>\x3cdiv>" +
          "\x3cdiv style='display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap'>" +
          "\x3ch3 style='margin:0;color:var(--gold-bright);font-size:1.02rem'>" + escapeHtml(a.name) + "\x3c/h3>" +
          "\x3cdiv style='display:flex;gap:5px;align-items:center;flex-wrap:wrap;'>" +
          "\x3cspan class='badge'>" + escapeHtml(a.fileVersion || a.version || "v1.0.0") + "\x3c/span>" +
          (showAdminTools ? ("\x3cspan class='badge badge-mod-lock'>" + (modLocked ? "CODE LOCKED" : "EDITABLE") + "\x3c/span>") : "") +
          (showAdminTools ? ("\x3cspan class='" + (isLoaded ? "badge badge-ok" : "badge badge-lock") + "'>" + escapeHtml(pStatus) + "\x3c/span>") : "") +
          getAccessBadgeHtml(a, unlocked) +
          "\x3c/div>\x3c/div>" +
          "\x3cdiv class='sub' style='margin-top:3px'>" + escapeHtml(a.version || "Module") + " • " + escapeHtml(a.category || "Companion App") +
          (showAdminTools && a.fileHint ? (" • File: " + escapeHtml(a.fileHint)) : "") +
          (showAdminTools && isLoaded ? (" • FNV: " + escapeHtml(pMeta.checksum) + " (" + Math.round(pMeta.bytes / 1024) + " KB)") : "") +
          (showAdminTools && a.accessMode === "pin" ? (" • " + (a.pinHash ? ("PIN v" + a.pinVersion + " SET") : "NO PIN SET")) : "") +
          "\x3c/div>" +
          "\x3cp class='sub' style='margin:8px 0 0;line-height:1.45'>" + escapeHtml(a.description || "") + "\x3c/p>\x3c/div>" +
          "\x3cdiv style='display:flex;flex-wrap:wrap;gap:6px;align-items:center'>" +
          "\x3ca href='#app=" + escapeHtml(encodeURIComponent(String(a.id || ""))) + "' class='btn btn-gold' data-action='open-app' data-idx='" + i + "'>Open App Page\x3c/a>";
        if (showAdminTools) {
          grid += "\x3cbutton type='button' class='btn btn-emerald' data-action='attach-module-file' data-idx='" + i + "'>" + (isLoaded ? "Update .html File" : "Attach .html File") + "\x3c/button>" +
            "\x3cbutton type='button' class='btn btn-amber' data-action='open-pin-config-modal' data-idx='" + i + "'>" + (a.accessMode === "pin" ? "Manage PIN" : "Set PIN Lock") + "\x3c/button>" +
            "\x3cbutton type='button' class='btn' data-action='toggle-module-lock' data-mod-id='" + escapeHtml(a.id) + "'>" + (modLocked ? "Unlock Code" : "Lock Code") + "\x3c/button>" +
            "\x3cbutton type='button' class='btn " + (liveSt === "online" ? "btn-emerald" : (liveSt === "maintenance" ? "btn-amber" : "btn-crimson")) + "' data-action='cycle-module-status' data-idx='" + i + "' title='Cycle live public status via Apps Script (Online / Maintenance / Offline)'>Status: " + escapeHtml(liveSt.toUpperCase()) + "\x3c/button>" +
            "\x3cbutton type='button' class='btn' data-action='toggle-app-lock' data-idx='" + i + "'>" + (a.accessMode === "whitelist" ? "Set Public" : "Lock to Whitelist") + "\x3c/button>" +
            "\x3cbutton type='button' class='btn' data-action='open-edit-app-modal' data-idx='" + i + "'>Edit / Script\x3c/button>" +
            "\x3cbutton type='button' class='btn' data-action='duplicate-app' data-idx='" + i + "' title='Clone app entry for a second Public or PIN-Locked copy'>Clone\x3c/button>" +
            "\x3cbutton type='button' class='btn' data-action='download-app-script' data-idx='" + i + "'>Download HTML\x3c/button>";
          if (!a.trusted) grid += "\x3cbutton type='button' class='btn btn-crimson' data-action='delete-app' data-idx='" + i + "'>Delete\x3c/button>";
        }
        grid += "\x3c/div>\x3c/article>";
      });
      return grid + "\x3c/div>";
    }

    function renderPinGateBanner(app) {
      var acct = state.account && state.account.name ? state.account.name : "";
      if (!acct) {
        return "\x3csection class='app-page-shell'>\x3cdiv class='pin-banner'>" +
          "\x3cspan class='badge badge-pin'>GUILD PIN / ACCESS CODE REQUIRED\x3c/span>" +
          "\x3ch3 style='margin:0;color:#fcd34d'>" + escapeHtml(app.name) + " Requires a Synced GW2 Account + Guild PIN\x3c/h3>" +
          "\x3cdiv class='sub' style='max-width:560px'>Sync your GW2 API key on Depository Home first. Once you enter the Guild PIN, your unlock is saved permanently to your GW2 account name and will auto-unlock whenever your API key syncs.\x3c/div>" +
          "\x3cdiv style='display:flex;gap:8px;margin-top:6px;flex-wrap:wrap;justify-content:center'>\x3cbutton type='button' class='btn btn-gold' data-action='go-home'>Go to Account Vault &amp; Sync Key\x3c/button>\x3cbutton type='button' class='btn' data-action='go-apps-home'>&larr; Apps Home\x3c/button>\x3c/div>\x3c/div>\x3c/section>";
      }
      if (!app.pinHash) {
        return "\x3csection class='app-page-shell'>\x3cdiv class='pin-banner'>" +
          "\x3cspan class='badge badge-lock'>ACCESS CODE NOT CONFIGURED\x3c/span>" +
          "\x3ch3 style='margin:0;color:#fecdd3'>" + escapeHtml(app.name) + " Is Locked Pending Owner PIN Setup\x3c/h3>" +
          "\x3cdiv class='sub'>The Depository owner has set this module to PIN-locked mode but has not published an access code yet.\x3c/div>" +
          "\x3cbutton type='button' class='btn' data-action='go-apps-home'>&larr; Apps Home\x3c/button>\x3c/div>\x3c/section>";
      }
      return "\x3csection class='app-page-shell'>\x3cdiv class='pin-banner'>" +
        "\x3cspan class='badge badge-pin'>GUILD PIN / ACCESS CODE LOCKED\x3c/span>" +
        "\x3ch3 style='margin:0;color:#fcd34d'>" + escapeHtml(app.name) + "\x3c/h3>" +
        "\x3cdiv class='sub' style='max-width:560px'>Enter the guild access code once to bind permanent unlock access to \x3cstrong style='color:var(--emerald-bright)'>" + escapeHtml(acct) + "\x3c/strong>. Next time your API key syncs, this app unlocks automatically.\x3c/div>" +
        (app.pinHint ? ("\x3cdiv class='badge'>Hint: " + escapeHtml(app.pinHint) + "\x3c/div>") : "") +
        "\x3cdiv style='display:flex;gap:8px;flex-wrap:wrap;justify-content:center;align-items:center;margin-top:4px'>" +
        "\x3cinput type='password' class='input' id='appPinUnlockInput' placeholder='Enter Guild PIN / Access Code' autocomplete='off' style='min-width:230px;text-align:center'/>" +
        "\x3cbutton type='button' class='btn btn-gold' data-action='submit-app-pin' data-app-id='" + escapeHtml(app.id) + "'>Unlock &amp; Bind to " + escapeHtml(acct) + "\x3c/button>" +
        "\x3c/div>" +
        (state.pinErrorMsg ? ("\x3cdiv style='color:#fecdd3;font-size:0.82rem;font-weight:700'>" + escapeHtml(state.pinErrorMsg) + "\x3c/div>") : "") +
        "\x3cdiv style='margin-top:6px'>\x3cbutton type='button' class='btn' data-action='go-apps-home'>&larr; Apps Home\x3c/button>\x3c/div>" +
        "\x3c/div>\x3c/section>";
    }

    /* Non-destructive preservation of active inputs across background re-renders */
    function captureFocusedInputState() {
      var active = document.activeElement;
      if (!active || !active.id) return null;
      if (active.id === "vaultApiKeyInput" || active.id === "apiItemSearchInput" || active.id === "allItemSearcherInput" || active.id === "appPinUnlockInput" || active.id === "etSearchInput" || active.id === "psnaRecipeSearchInput" || active.id === "festSearchInput" || active.id === "todoManualInput" || active.id === "todoSearchInput" || active.id === "blSalesSearchInput" || active.id === "patchNotesSearchInput") {
        return {
          id: active.id,
          value: active.value,
          start: typeof active.selectionStart === "number" ? active.selectionStart : null,
          end: typeof active.selectionEnd === "number" ? active.selectionEnd : null
        };
      }
      var vInp = document.getElementById("vaultApiKeyInput");
      if (vInp && vInp.value) return { id: "vaultApiKeyInput", value: vInp.value, start: null, end: null, noFocus: true };
      return null;
    }

    function restoreFocusedInputState(snap) {
      if (!snap || !snap.id) return;
      var el = document.getElementById(snap.id);
      if (!el) return;
      if (snap.id === "vaultApiKeyInput" || snap.id === "appPinUnlockInput" || snap.id === "allItemSearcherInput") el.value = snap.value;
      if (!snap.noFocus) {
        try {
          try { el.focus({ preventScroll: true }); } catch (ef) { el.focus(); }
          if (snap.start !== null && snap.end !== null) el.setSelectionRange(snap.start, snap.end);
        } catch (e) {}
      }
    }

    
