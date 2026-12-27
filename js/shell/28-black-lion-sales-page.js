/* ============================================================================
   Tylex' GW2 App Depository - shell part 28 of 44: black-lion-sales-page
   BLTC Sales page and the sale detail windows.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 13692-14064.
   ============================================================================ */
    function renderBlSalesPage() {
      var bs = state.blSales;
      var nowMs = Date.now();
      var q = (bs.search || "").trim().toLowerCase();
      var sFilt = bs.statusFilter || "all";
      var tFilt = bs.typeFilter || "all";
      var g100 = state.resourceAudit && state.resourceAudit.gw2Api ? Number(state.resourceAudit.gw2Api.gemToGold100 || 0) : null;

      var indOnly = bs.individualItemsOnly !== false;
      function enrichBlRow(it) {
        var st = computeBlSaleStatus(it, nowMs);
        var tp = it.itemId ? state.tpPrices[it.itemId] : null;
        var tpSell = tp && tp.sells ? Number(tp.sells.unit_price || 0) : 0;
        var tpBuy = tp && tp.buys ? Number(tp.buys.unit_price || 0) : 0;
        var sType = it.saleType === "site" ? "site" : "gemstore";
        var prInfo = computeSalePricing(it);
        var isInd = isIndividualSaleItem(it);
        return Object.assign({}, it, {
          computedStatus: st,
          tpSell: tpSell,
          tpBuy: tpBuy,
          saleType: sType,
          saleGems: prInfo.saleGems,
          usualGems: prInfo.usualGems,
          savingsPct: prInfo.savingsPct,
          isIndividualItem: isInd
        });
      }
      var allEnriched = (bs.items || []).map(enrichBlRow);

      /* Expired sales live in their own pool so the current-sales counts, filters and
         default views stay exactly as they are unless the Past Sales tab is chosen. */
      var histEnriched = (bs.history || []).map(enrichBlRow).sort(function (a, b) {
        return Date.parse(b.endIso || "") - Date.parse(a.endIso || "");
      });
      var histMode = bs.statusFilter === "historical";

      var indPool = allEnriched.filter(function (x) { return x.isIndividualItem; });
      var activePool = indOnly ? indPool : allEnriched;

      var enriched = (histMode ? histEnriched : activePool).filter(function (row) {
        if (!histMode && state.blActiveOnly && row.computedStatus !== "active") return false;
        if (!histMode && sFilt !== "all" && row.computedStatus !== sFilt) return false;
        if (tFilt !== "all" && row.saleType !== tFilt) return false;
        if (q) {
          var subHay = Array.isArray(row.subItems) ? row.subItems.map(function (s) { return s && s.name ? s.name : ""; }).join(" ") : "";
          var hay = (row.name + " " + row.discount + " " + row.category + " " + row.notes + " " + row.saleType + " " + subHay).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });

      var activeCount = allEnriched.filter(function (x) { return x.computedStatus === "active"; }).length;
      var upcomingCount = allEnriched.filter(function (x) { return x.computedStatus === "upcoming"; }).length;
      var gemstoreCount = allEnriched.filter(function (x) { return x.saleType === "gemstore"; }).length;
      var siteCount = allEnriched.filter(function (x) { return x.saleType === "site"; }).length;
      var histCount = histEnriched.length;

      var header = "\x3csection class='fest-shell'>" +
        "\x3cdiv class='app-page-bar'>" +
        "\x3cdiv>\x3ch2 style='margin:0;color:var(--gold-bright)'>GW2 Black Lion &amp; Site Sales (Gem Store, Expansions &amp; Upgrades)\x3c/h2>" +
        "\x3cdiv class='sub'>Live-synced from GW2 Wiki &amp; ArenaNet API • Gem Store: " + gemstoreCount + " • Site / Expansions: " + siteCount +
        (g100 ? (" • 100 Gems ≈ " + escapeHtml(formatGold(g100))) : "") +
        (bs.wikiRevisionTs ? (" • Wiki rev: " + escapeHtml(bs.wikiRevisionTs)) : "") +
        " • Synced: " + escapeHtml(bs.lastFetched) + "\x3c/div>\x3c/div>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:8px;align-items:center'>" +
        "\x3cspan class='badge'>Gem Store Sales: " + gemstoreCount + "\x3c/span>" +
        "\x3cspan class='badge badge-ok'>Active: " + activeCount + "\x3c/span>" +
        "\x3cspan class='badge badge-pin'>Upcoming: " + upcomingCount + "\x3c/span>" +
        "\x3cbutton type='button' class='btn btn-sky' data-action='sync-bl-sales'>" + (bs.loading ? "Syncing..." : "Sync Sales Now") + "\x3c/button>" +
        "\x3ca class='btn' style='text-decoration:none;display:inline-flex;align-items:center' href='https://wiki.guildwars2.com/wiki/Gem_Store' target='_blank' rel='noopener noreferrer'>Gem Store Wiki &nearr;\x3c/a>" +
        "\x3ca class='btn' style='text-decoration:none;display:inline-flex;align-items:center' href='https://buy.guildwars2.com/' target='_blank' rel='noopener noreferrer'>GW2 Store &nearr;\x3c/a>" +
        "\x3cbutton type='button' class='btn' data-action='go-home'>&larr; Home\x3c/button>" +
        "\x3c/div>\x3c/div>";

      var toolbar = "\x3cdiv class='et-toolbar'>" +
        "\x3cdiv class='et-controls-group'>" +
        "\x3cinput type='text' class='input' id='blSalesSearchInput' value='" + escapeHtml(bs.search) + "' placeholder='Filter Gem Store, expansion or site sale...' style='min-width:220px'/>" +
        "\x3cbutton type='button' class='" + (indOnly ? "btn btn-gold" : "btn") + "' data-action='bl-sales-items-mode' data-bl-items-mode='individual'>Individual Items (" + indPool.length + ")\x3c/button>" +
        "\x3cbutton type='button' class='" + (!indOnly ? "btn btn-gold" : "btn") + "' data-action='bl-sales-items-mode' data-bl-items-mode='all'>All / Buffs (" + allEnriched.length + ")\x3c/button>" +
        "\x3cbutton type='button' class='" + (tFilt === "all" ? "btn btn-gold" : "btn") + "' data-action='bl-sales-type' data-bl-type='all'>All (" + allEnriched.length + ")\x3c/button>" +
        "\x3cbutton type='button' class='" + (tFilt === "gemstore" ? "btn btn-gold" : "btn") + "' data-action='bl-sales-type' data-bl-type='gemstore'>Gem Store (" + gemstoreCount + ")\x3c/button>" +
        "\x3cbutton type='button' class='" + (tFilt === "site" ? "btn btn-gold" : "btn") + "' data-action='bl-sales-type' data-bl-type='site'>Site / Expansions (" + siteCount + ")\x3c/button>" +
        "\x3cbutton type='button' class='" + (sFilt === "all" ? "btn btn-sky" : "btn") + "' data-action='bl-sales-filter' data-bl-filter='all'>All Status\x3c/button>" +
        "\x3cbutton type='button' class='" + (sFilt === "active" ? "btn btn-sky" : "btn") + "' data-action='bl-sales-filter' data-bl-filter='active'>Active Now (" + activeCount + ")\x3c/button>" +
        "\x3cbutton type='button' class='" + (sFilt === "upcoming" ? "btn btn-sky" : "btn") + "' data-action='bl-sales-filter' data-bl-filter='upcoming'>Announced / Upcoming (" + upcomingCount + ")\x3c/button>" +
        "\x3cbutton type='button' class='" + (sFilt === "historical" ? "btn btn-sky" : "btn") + "' data-action='bl-sales-filter' data-bl-filter='historical'>Past Sales (" + histCount + ")\x3c/button>" +
        "\x3cbutton type='button' class='btn " + (state.blActiveOnly ? "btn-emerald" : "") + "' data-action='bl-toggle-active-only'>Live Discounts Only\x3c/button>" +
        "\x3c/div>" +
        "\x3cdiv class='et-controls-group'>" +
        "\x3cbutton type='button' class='btn " + ((bs.viewMode || "items") === "items" ? "btn-gold" : "") + "' data-action='bl-sales-view' data-bl-view='items'>List: All Items\x3c/button>" +
        "\x3cbutton type='button' class='btn " + (bs.viewMode === "list" ? "btn-gold" : "") + "' data-action='bl-sales-view' data-bl-view='list'>List: Outlines\x3c/button>" +
        "\x3cbutton type='button' class='btn " + (bs.viewMode === "cards" ? "btn-gold" : "") + "' data-action='bl-sales-view' data-bl-view='cards'>Cards View\x3c/button>" +
        "\x3clabel class='et-check-label'>\x3cinput type='checkbox' id='blSalesToggleUtc'" + (bs.useUtc ? " checked" : "") + "/> UTC Dates\x3c/label>" +
        "\x3c/div>\x3c/div>";

      if (bs.loading && allEnriched.length === 0) {
        return header + toolbar + "\x3cdiv class='attach-banner'>" +
          "\x3cspan class='badge'>SYNCING LIVE SALES...\x3c/span>" +
          "\x3ch3 style='margin:0;color:var(--gold-bright)'>Fetching Current Gem Store &amp; Site / Expansion Sales...\x3c/h3>" +
          "\x3cdiv class='sub'>Checking GW2 Wiki Gem Store discounts, weekly rotations, expansion/web store windows, and Trading Post prices.\x3c/div>" +
          "\x3c/div>\x3c/section>";
      }

      if (enriched.length === 0) {
        return header + toolbar + "\x3cdiv class='attach-banner'>" +
          "\x3cspan class='badge'>" + (bs.error ? "SYNC NOTICE" : (histMode ? "NO PAST SALES MATCH" : "NO ACTIVE / UPCOMING SALES MATCH")) + "\x3c/span>" +
          "\x3ch3 style='margin:0;color:var(--gold-bright)'>" + (bs.error ? "Unable to Load Live Sales Feed" : (histMode ? "No Past Sales Match This Filter" : "No Current or Announced Sales Match This Filter")) + "\x3c/h3>" +
          "\x3cdiv class='sub' style='max-width:540px'>" + escapeHtml(bs.error || (histMode ? "Past site and expansion sales are read from the GW2 Wiki sales table. Adjust the search or type filter to see more." : "Expired or undated legacy sales are filtered out so only current in-game Gem Store discounts and active/upcoming site or expansion sales are shown.")) + "\x3c/div>" +
          "\x3cbutton type='button' class='btn btn-gold' data-action='sync-bl-sales'>Refresh Sales Feed\x3c/button>" +
          "\x3c/div>\x3c/section>";
      }

      var cardsHtml = "\x3cdiv class='fest-cards-grid'>";
      enriched.forEach(function (row) {
        var isLive = row.computedStatus === "active";
        var isSite = row.saleType === "site";
        var meta = row.itemId ? state.itemCatalog[row.itemId] : null;
        var iconUrl = meta && meta.icon ? safeIconUrl(meta.icon) : FALLBACK_ICON;
        var startStr = row.startIso ? formatFestDateOnlyDisplay(Date.parse(row.startIso), bs.useUtc) : "Current";
        var endStr = row.endIso ? formatFestDateOnlyDisplay(Date.parse(row.endIso), bs.useUtc) : "Active Window";
        var subItems = Array.isArray(row.subItems) ? row.subItems : [];
        var subChipsHtml = "";
        if (subItems.length > 0) {
          subChipsHtml = "\x3cdiv class='mbrp-drop-chips' style='margin-top:4px'>" +
            subItems.slice(0, 6).map(function (si, sIdx) {
              var sTp = si.itemId ? state.tpPrices[si.itemId] : null;
              var sSell = sTp && sTp.sells ? Number(sTp.sells.unit_price || 0) : 0;
              return "\x3cbutton type='button' class='mbrp-drop-chip' style='cursor:pointer;color:var(--gold-bright)' data-action='bl-subitem-click' data-sale-id='" + escapeHtml(row.id) + "' data-sub-idx='" + sIdx + "' title='Click for list price &amp; item info'>" +
                "\x3cspan>" + escapeHtml(si.name) + (sSell > 0 ? (" • " + formatGold(sSell)) : "") + "\x3c/span>\x3c/button>";
            }).join("") +
            (subItems.length > 6 ? ("\x3cspan class='sub' style='font-size:0.72rem'>+" + (subItems.length - 6) + " more\x3c/span>") : "") +
            "\x3c/div>";
        }

        cardsHtml += "\x3carticle class='fest-card clickable-row " + (isLive ? "is-live" : "is-confirmed") + "' data-action='bl-sale-detail' data-sale-id='" + escapeHtml(row.id) + "'>" +
          "\x3cdiv style='display:flex;flex-direction:column;gap:8px'>" +
          "\x3cdiv style='display:flex;justify-content:space-between;align-items:flex-start;gap:8px'>" +
          "\x3cdiv style='display:flex;align-items:center;gap:8px'>" +
          (iconUrl !== FALLBACK_ICON ? ("\x3cimg class='item-icon' style='width:28px;height:28px;flex-shrink:0' src='" + escapeHtml(iconUrl) + "' alt=''/>") : "") +
          "\x3cdiv>\x3cdiv class='tele-label'>" + (isSite ? "SITE / EXPANSION SALE" : "GEM STORE SALE") + " • " + escapeHtml(row.category || "") + "\x3c/div>" +
          "\x3cstrong style='font-size:1rem;color:var(--gold-bright)'>" + escapeHtml(row.name) + "\x3c/strong>\x3c/div>\x3c/div>" +
          "\x3cspan class='" + (isLive ? "badge badge-ok" : (row.computedStatus === "past" ? "badge" : "badge badge-pin")) + "'>" + (isLive ? "ACTIVE NOW" : (row.computedStatus === "past" ? "PAST" : "UPCOMING")) + "\x3c/span>\x3c/div>" +
          "\x3cdiv style='display:flex;flex-wrap:wrap;gap:6px;align-items:center'>" +
          "\x3cspan class='badge badge-mod-lock'>" + escapeHtml(row.discount || "Sale") + "\x3c/span>" +
          (row.tpSell > 0 ? ("\x3cspan class='badge badge-ok'>TP List: " + formatGold(row.tpSell) + "\x3c/span>") : "") +
          (subItems.length > 1 ? ("\x3cspan class='badge'>" + subItems.length + " Items — Click for Info\x3c/span>") : "") +
          "\x3c/div>" +
          "\x3cdiv class='fest-time-box'>" +
          "\x3cdiv>\x3cstrong style='color:var(--sky)'>Window:\x3c/strong> " + escapeHtml(startStr) + " → " + escapeHtml(endStr) + "\x3c/div>" +
          (row.notes ? ("\x3cdiv class='sub'>" + escapeHtml(row.notes) + "\x3c/div>") : "") +
          subChipsHtml +
          "\x3c/div>\x3c/div>" +
          "\x3cdiv style='display:flex;justify-content:space-between;align-items:center;gap:8px;padding-top:6px;border-top:1px solid rgba(255,255,255,0.06)'>" +
          "\x3cspan class='sub' style='font-size:0.74rem'>Source: " + escapeHtml(row.source || "GW2 Wiki") + " • Click card for details\x3c/span>" +
          "\x3cdiv style='display:flex;gap:8px;align-items:center'>" +
          "\x3cbutton type='button' class='btn' style='padding:2px 8px;min-height:26px;font-size:0.74rem' data-action='bl-sale-detail' data-sale-id='" + escapeHtml(row.id) + "'>" + (subItems.length > 0 ? ("Full List (" + subItems.length + ") &amp; Info") : "Details &amp; Info") + "\x3c/button>" +
          (row.storeUrl ? ("\x3ca class='ext-link' style='font-size:0.76rem' href='" + escapeHtml(row.storeUrl) + "' target='_blank' rel='noopener noreferrer'>Store &nearr;\x3c/a>") : "") +
          (row.wikiUrl ? ("\x3ca class='ext-link' style='font-size:0.76rem' href='" + escapeHtml(row.wikiUrl) + "' target='_blank' rel='noopener noreferrer'>Wiki &nearr;\x3c/a>") : "") +
          "\x3c/div>\x3c/div>\x3c/article>";
      });
      cardsHtml += "\x3c/div>";

      var listRowsHtml = enriched.map(function (row) {
        var isLive = row.computedStatus === "active";
        var isSite = row.saleType === "site";
        var meta = row.itemId ? state.itemCatalog[row.itemId] : null;
        var iconUrl = meta && meta.icon ? safeIconUrl(meta.icon) : FALLBACK_ICON;
        var startStr = row.startIso ? formatFestDateOnlyDisplay(Date.parse(row.startIso), bs.useUtc) : "Current";
        var endStr = row.endIso ? formatFestDateOnlyDisplay(Date.parse(row.endIso), bs.useUtc) : "Active Window";
        var subItems = Array.isArray(row.subItems) ? row.subItems : [];
        return "\x3ctr class='clickable-row' data-action='bl-sale-detail' data-sale-id='" + escapeHtml(row.id) + "'>" +
          "\x3ctd>\x3cspan class='badge " + (isLive ? "badge-ok" : (row.computedStatus === "past" ? "" : "badge-pin")) + "'>" + (isLive ? "ACTIVE NOW" : (row.computedStatus === "past" ? "PAST" : "UPCOMING")) + "\x3c/span>\x3c/td>" +
          "\x3ctd style='white-space:normal;min-width:220px'>\x3cdiv style='display:flex;align-items:center;gap:8px'>" +
          (iconUrl !== FALLBACK_ICON ? ("\x3cimg class='item-icon' style='width:22px;height:22px;flex-shrink:0' src='" + escapeHtml(iconUrl) + "' alt=''/>") : "") +
          "\x3cdiv>\x3cstrong style='color:var(--gold-bright)'>" + escapeHtml(row.name) + "\x3c/strong>" +
          (row.notes ? ("\x3cdiv class='sub' style='font-size:0.72rem'>" + escapeHtml(row.notes) + "\x3c/div>") : "") +
          "\x3c/div>\x3c/div>\x3c/td>" +
          "\x3ctd>\x3cspan class='badge badge-mod-lock'>" + escapeHtml(isSite ? "Site / Expac" : "Gem Store") + "\x3c/span>\x3c/td>" +
          "\x3ctd class='gold-amt'>" + (row.saleGems > 0 ? (escapeHtml(row.saleGems) + " Gems") : "\x3cspan class='sub'>--\x3c/span>") + "\x3c/td>" +
          "\x3ctd class='sub'>" + (row.usualGems > 0 ? ("\x3cs style='opacity:0.78'>" + escapeHtml(row.usualGems) + " Gems\x3c/s>") : "\x3cspan class='sub'>--\x3c/span>") + "\x3c/td>" +
          "\x3ctd class='em-amt'>" + (row.savingsPct > 0 ? ("\x3cspan class='badge badge-ok'>-" + escapeHtml(row.savingsPct) + "%\x3c/span>") : escapeHtml(row.discount || "--")) + "\x3c/td>" +
          "\x3ctd class='sky-amt'>" + escapeHtml(startStr + " → " + endStr) + "\x3c/td>" +
          "\x3ctd>" + (row.tpSell > 0 ? ("\x3cspan class='gold-amt'>" + formatGold(row.tpSell) + "\x3c/span>") : (subItems.length > 0 ? ("\x3cspan class='badge'>" + subItems.length + " items\x3c/span>") : "\x3cspan class='sub'>--\x3c/span>")) + "\x3c/td>" +
          "\x3ctd style='text-align:right'>" +
          (row.storeUrl ? ("\x3ca class='ext-link' style='margin-right:8px;font-size:0.76rem' href='" + escapeHtml(row.storeUrl) + "' target='_blank' rel='noopener noreferrer'>Store &nearr;\x3c/a>") : "") +
          (row.wikiUrl ? ("\x3ca class='ext-link' style='font-size:0.76rem' href='" + escapeHtml(row.wikiUrl) + "' target='_blank' rel='noopener noreferrer'>Wiki &nearr;\x3c/a>") : "") +
          "\x3c/td>\x3c/tr>";
      }).join("");

      var listTableHtml = "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>" +
        "\x3cth>Status\x3c/th>\x3cth>Sale Outline\x3c/th>\x3cth>Type\x3c/th>\x3cth>Gem Cost\x3c/th>\x3cth>Usual Cost\x3c/th>\x3cth>Savings %\x3c/th>\x3cth>Window\x3c/th>\x3cth>TP / Items\x3c/th>\x3cth style='text-align:right'>Links\x3c/th>" +
        "\x3c/tr>\x3c/thead>\x3ctbody>" + listRowsHtml + "\x3c/tbody>\x3c/table>\x3c/div>";

      /* Flattened All-Items Breakdown Table: expands every sale outline into individual items on sale */
      var flatItemRows = [];
      enriched.forEach(function (row) {
        var isLive = row.computedStatus === "active";
        var isSite = row.saleType === "site";
        var startStr = row.startIso ? formatFestDateOnlyDisplay(Date.parse(row.startIso), bs.useUtc) : "Current";
        var endStr = row.endIso ? formatFestDateOnlyDisplay(Date.parse(row.endIso), bs.useUtc) : "Active Window";
        var subItems = Array.isArray(row.subItems) ? row.subItems : [];
        if (subItems.length > 0) {
          subItems.forEach(function (si, sIdx) {
            if (!si || !si.name) return;
            var sId = Number(si.itemId || 0);
            var sMeta = sId > 0 ? state.itemCatalog[sId] : null;
            var sIcon = sMeta && sMeta.icon ? safeIconUrl(sMeta.icon) : FALLBACK_ICON;
            var sTp = sId > 0 ? state.tpPrices[sId] : null;
            var sSell = sTp && sTp.sells ? Number(sTp.sells.unit_price || 0) : 0;
            flatItemRows.push(
              "\x3ctr class='clickable-row' data-action='bl-subitem-click' data-sale-id='" + escapeHtml(row.id) + "' data-sub-idx='" + sIdx + "'>" +
              "\x3ctd>\x3cspan class='badge " + (isLive ? "badge-ok" : (row.computedStatus === "past" ? "" : "badge-pin")) + "'>" + (isLive ? "ACTIVE NOW" : (row.computedStatus === "past" ? "PAST" : "UPCOMING")) + "\x3c/span>\x3c/td>" +
              "\x3ctd style='white-space:normal;min-width:220px'>\x3cdiv style='display:flex;align-items:center;gap:8px'>" +
              (sIcon !== FALLBACK_ICON ? ("\x3cimg class='item-icon' style='width:22px;height:22px;flex-shrink:0' src='" + escapeHtml(sIcon) + "' alt=''/>") : "") +
              "\x3cstrong style='color:var(--gold-bright)'>" + escapeHtml(si.name) + "\x3c/strong>\x3c/div>\x3c/td>" +
              "\x3ctd class='sub' style='white-space:normal;min-width:170px;font-size:0.75rem'>" + escapeHtml(row.name) + "\x3c/td>" +
              "\x3ctd>\x3cspan class='badge badge-mod-lock'>" + escapeHtml(isSite ? "Site / Expac" : "Gem Store") + "\x3c/span>\x3c/td>" +
              "\x3ctd class='gold-amt'>" + (row.saleGems > 0 ? (escapeHtml(row.saleGems) + " Gems") : "\x3cspan class='sub'>--\x3c/span>") + "\x3c/td>" +
          "\x3ctd class='sub'>" + (row.usualGems > 0 ? ("\x3cs style='opacity:0.78'>" + escapeHtml(row.usualGems) + " Gems\x3c/s>") : "\x3cspan class='sub'>--\x3c/span>") + "\x3c/td>" +
          "\x3ctd class='em-amt'>" + (row.savingsPct > 0 ? ("\x3cspan class='badge badge-ok'>-" + escapeHtml(row.savingsPct) + "%\x3c/span>") : escapeHtml(row.discount || "--")) + "\x3c/td>" +
              "\x3ctd class='sky-amt'>" + escapeHtml(startStr + " → " + endStr) + "\x3c/td>" +
              "\x3ctd>" + (sSell > 0 ? ("\x3cspan class='gold-amt'>" + formatGold(sSell) + "\x3c/span>") : (row.discountedGemCost > 0 ? ("\x3cspan class='gold-amt'>" + row.discountedGemCost + " Gems\x3c/span>") : "\x3cspan class='sub'>--\x3c/span>")) + "\x3c/td>" +
              "\x3ctd style='text-align:right'>" +
              (row.storeUrl ? ("\x3ca class='ext-link' style='margin-right:8px;font-size:0.76rem' href='" + escapeHtml(row.storeUrl) + "' target='_blank' rel='noopener noreferrer'>Store &nearr;\x3c/a>") : "") +
              (si.wikiUrl ? ("\x3ca class='ext-link' style='font-size:0.76rem' href='" + escapeHtml(si.wikiUrl) + "' target='_blank' rel='noopener noreferrer'>Wiki &nearr;\x3c/a>") : "") +
              "\x3c/td>\x3c/tr>"
            );
          });
        } else {
          var meta = row.itemId ? state.itemCatalog[row.itemId] : null;
          var iconUrl = meta && meta.icon ? safeIconUrl(meta.icon) : FALLBACK_ICON;
          var priceCell = row.tpSell > 0
            ? ("\x3cspan class='gold-amt'>" + formatGold(row.tpSell) + "\x3c/span>")
            : (row.discountedGemCost > 0 ? ("\x3cspan class='gold-amt'>" + row.discountedGemCost + " Gems\x3c/span>") : "\x3cspan class='sub'>--\x3c/span>");
          flatItemRows.push(
            "\x3ctr class='clickable-row' data-action='bl-sale-detail' data-sale-id='" + escapeHtml(row.id) + "'>" +
            "\x3ctd>\x3cspan class='badge " + (isLive ? "badge-ok" : (row.computedStatus === "past" ? "" : "badge-pin")) + "'>" + (isLive ? "ACTIVE NOW" : (row.computedStatus === "past" ? "PAST" : "UPCOMING")) + "\x3c/span>\x3c/td>" +
            "\x3ctd style='white-space:normal;min-width:220px'>\x3cdiv style='display:flex;align-items:center;gap:8px'>" +
            (iconUrl !== FALLBACK_ICON ? ("\x3cimg class='item-icon' style='width:22px;height:22px;flex-shrink:0' src='" + escapeHtml(iconUrl) + "' alt=''/>") : "") +
            "\x3cstrong style='color:var(--gold-bright)'>" + escapeHtml(row.name) + "\x3c/strong>\x3c/div>\x3c/td>" +
            "\x3ctd class='sub' style='white-space:normal;min-width:170px;font-size:0.75rem'>" + escapeHtml(row.category || "Direct Sale") + "\x3c/td>" +
            "\x3ctd>\x3cspan class='badge badge-mod-lock'>" + escapeHtml(isSite ? "Site / Expac" : "Gem Store") + "\x3c/span>\x3c/td>" +
            "\x3ctd class='gold-amt'>" + (row.saleGems > 0 ? (escapeHtml(row.saleGems) + " Gems") : "\x3cspan class='sub'>--\x3c/span>") + "\x3c/td>" +
          "\x3ctd class='sub'>" + (row.usualGems > 0 ? ("\x3cs style='opacity:0.78'>" + escapeHtml(row.usualGems) + " Gems\x3c/s>") : "\x3cspan class='sub'>--\x3c/span>") + "\x3c/td>" +
          "\x3ctd class='em-amt'>" + (row.savingsPct > 0 ? ("\x3cspan class='badge badge-ok'>-" + escapeHtml(row.savingsPct) + "%\x3c/span>") : escapeHtml(row.discount || "--")) + "\x3c/td>" +
            "\x3ctd class='sky-amt'>" + escapeHtml(startStr + " → " + endStr) + "\x3c/td>" +
            "\x3ctd>" + priceCell + "\x3c/td>" +
            "\x3ctd style='text-align:right'>" +
            (row.storeUrl ? ("\x3ca class='ext-link' style='margin-right:8px;font-size:0.76rem' href='" + escapeHtml(row.storeUrl) + "' target='_blank' rel='noopener noreferrer'>Store &nearr;\x3c/a>") : "") +
            (row.wikiUrl ? ("\x3ca class='ext-link' style='font-size:0.76rem' href='" + escapeHtml(row.wikiUrl) + "' target='_blank' rel='noopener noreferrer'>Wiki &nearr;\x3c/a>") : "") +
            "\x3c/td>\x3c/tr>"
          );
        }
      });

      var allItemsTableHtml = "\x3cdiv class='sub' style='font-size:0.76rem'>Showing \x3cstrong style='color:var(--gold-bright)'>" + flatItemRows.length + "\x3c/strong> individual item(s) across " + enriched.length + " active/upcoming sale(s) — click any item row for full details. Switch to \x3cstrong>List: Outlines\x3c/strong> for grouped sale headers.\x3c/div>" +
        "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>" +
        "\x3cth>Status\x3c/th>\x3cth>Item on Sale\x3c/th>\x3cth>Sale Group / Category\x3c/th>\x3cth>Type\x3c/th>\x3cth>Gem Cost\x3c/th>\x3cth>Usual Cost\x3c/th>\x3cth>Savings %\x3c/th>\x3cth>Window\x3c/th>\x3cth>TP Price\x3c/th>\x3cth style='text-align:right'>Links\x3c/th>" +
        "\x3c/tr>\x3c/thead>\x3ctbody>" + flatItemRows.join("") + "\x3c/tbody>\x3c/table>\x3c/div>";

      var activeBlView = bs.viewMode || "items";
      var bodyHtml = activeBlView === "cards" ? cardsHtml : (activeBlView === "list" ? listTableHtml : allItemsTableHtml);
      return header + toolbar + bodyHtml + "\x3c/section>";
    }

    function findBlSaleById(saleId) {
      var list = (state.blSales && Array.isArray(state.blSales.items)) ? state.blSales.items : [];
      for (var i = 0; list.length > i; i += 1) {
        if (list[i] && String(list[i].id) === String(saleId)) return list[i];
      }
      return null;
    }

    function openBlSaleDetailModal(saleId) {
      var sale = findBlSaleById(saleId);
      if (!sale) { showToast("Sale entry not found."); return; }
      var bs = state.blSales || {};
      var nowMs = Date.now();
      var st = computeBlSaleStatus(sale, nowMs);
      var meta = sale.itemId ? state.itemCatalog[sale.itemId] : null;
      var tp = sale.itemId ? state.tpPrices[sale.itemId] : null;
      var tpSell = tp && tp.sells ? Number(tp.sells.unit_price || 0) : 0;
      var tpBuy = tp && tp.buys ? Number(tp.buys.unit_price || 0) : 0;
      var g100 = state.resourceAudit && state.resourceAudit.gw2Api ? Number(state.resourceAudit.gw2Api.gemToGold100 || 0) : 0;
      var cpg = g100 > 0 ? (g100 / 100) : 0;
      var startStr = sale.startIso ? formatFestDateOnlyDisplay(Date.parse(sale.startIso), bs.useUtc) : "Current";
      var endStr = sale.endIso ? formatFestDateOnlyDisplay(Date.parse(sale.endIso), bs.useUtc) : "Active Window";
      var subItems = Array.isArray(sale.subItems) ? sale.subItems : [];

      var costLine = "--";
      if (sale.discountedGemCost > 0 || sale.gemCost > 0) {
        var curGems = sale.discountedGemCost > 0 ? Number(sale.discountedGemCost) : Number(sale.gemCost);
        var regGems = Number(sale.gemCost || 0);
        costLine = curGems.toLocaleString() + " Gems" +
          (regGems > 0 && sale.discountedGemCost > 0 && regGems !== curGems ? (" (was " + regGems.toLocaleString() + " Gems)") : "") +
          (cpg > 0 ? (" ≈ " + formatGold(Math.round(curGems * cpg))) : "");
      } else if (sale.discount) {
        costLine = sale.discount;
      }

      var listRowsHtml = "";
      if (subItems.length > 0) {
        listRowsHtml = "<div style='margin-top:4px'><div class='tele-label' style='margin-bottom:6px'>Included Items &amp; List (" + subItems.length + ")</div>" +
          "<div class='table-wrap'><table><thead><tr><th>Item Name</th><th>Sale / Offer</th><th>TP Sell List</th><th>TP Buy</th><th>Links</th></tr></thead><tbody>" +
          subItems.map(function (si, idx) {
            var sTp = si.itemId ? state.tpPrices[si.itemId] : null;
            var sSell = sTp && sTp.sells ? Number(sTp.sells.unit_price || 0) : 0;
            var sBuy = sTp && sTp.buys ? Number(sTp.buys.unit_price || 0) : 0;
            var sDisc = si.discount || sale.discount || "--";
            var sWiki = si.wikiUrl || sale.wikiUrl || buildWikiPageUrl(si.name || sale.name);
            return "<tr>" +
              "<td><strong style='color:var(--gold-bright)'>" + escapeHtml(si.name || ("Item #" + (idx + 1))) + "</strong>" + (si.itemId ? (" <span class='sub'>#" + Number(si.itemId) + "</span>") : "") + "</td>" +
              "<td><span class='badge badge-mod-lock'>" + escapeHtml(sDisc) + "</span></td>" +
              "<td class='em-amt'>" + (sSell > 0 ? formatGold(sSell) : "--") + "</td>" +
              "<td class='sky-amt'>" + (sBuy > 0 ? formatGold(sBuy) : "--") + "</td>" +
              "<td><a class='ext-link' href='" + escapeHtml(sWiki) + "' target='_blank' rel='noopener noreferrer'>Wiki &nearr;</a></td>" +
              "</tr>";
          }).join("") +
          "</tbody></table></div></div>";
      } else {
        listRowsHtml = "<div class='table-wrap'><table><thead><tr><th>Sale / Item</th><th>Offer / Discount</th><th>TP Sell List</th><th>TP Buy</th></tr></thead><tbody>" +
          "<tr>" +
          "<td><strong style='color:var(--gold-bright)'>" + escapeHtml(sale.name) + "</strong>" + (sale.itemId ? (" <span class='sub'>#" + Number(sale.itemId) + "</span>") : "") + "</td>" +
          "<td><span class='badge badge-mod-lock'>" + escapeHtml(sale.discount || "Sale") + "</span></td>" +
          "<td class='em-amt'>" + (tpSell > 0 ? formatGold(tpSell) : "--") + "</td>" +
          "<td class='sky-amt'>" + (tpBuy > 0 ? formatGold(tpBuy) : "--") + "</td>" +
          "</tr></tbody></table></div>";
      }

      var html = "<div style='display:flex;flex-direction:column;gap:12px'>" +
        "<div style='display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding-bottom:10px;border-bottom:1px solid var(--border-subtle)'>" +
        "<div style='display:flex;align-items:center;gap:10px'>" +
        (meta && meta.icon ? ("<img class='item-icon' style='width:34px;height:34px' src='" + escapeHtml(safeIconUrl(meta.icon)) + "' alt=''/>") : "") +
        "<div><strong style='color:var(--gold-bright);font-size:1.05rem'>" + escapeHtml(sale.name) + "</strong>" +
        "<div class='sub'>" + (sale.saleType === "site" ? "Site / Expansion Sale" : "Gem Store Sale") + (sale.category ? (" • " + escapeHtml(sale.category)) : "") + (sale.source ? (" • " + escapeHtml(sale.source)) : "") + "</div></div></div>" +
        "<span class='" + (st === "active" ? "badge badge-ok" : "badge badge-pin") + "'>" + escapeHtml(st.toUpperCase()) + "</span></div>" +
        "<div class='vault-grid'>" +
        "<div class='tele-tile'><div class='tele-label'>Sale Window</div><div class='tele-val' style='font-size:0.86rem'>" + escapeHtml(startStr + " → " + endStr) + "</div><div class='tele-sub'>" + (bs.useUtc ? "UTC Dates" : "Local Dates") + "</div></div>" +
        "<div class='tele-tile'><div class='tele-label'>Gem / Offer Cost</div><div class='tele-val' style='font-size:0.86rem'>" + escapeHtml(costLine) + "</div><div class='tele-sub'>" + (sale.discount ? escapeHtml(sale.discount) : "Live Wiki / Store") + "</div></div>" +
        "<div class='tele-tile'><div class='tele-label'>Trading Post List</div><div class='tele-val em-amt'>" + (tpSell > 0 ? formatGold(tpSell) : "--") + "</div><div class='tele-sub'>" + (tpBuy > 0 ? ("Buy: " + formatGold(tpBuy)) : "Gemstore / No TP listing") + "</div></div>" +
        "</div>" +
        (sale.notes ? ("<div style='background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:8px;padding:10px 12px'><div class='tele-label'>Details &amp; Notes</div><div style='margin-top:4px;font-size:0.86rem;line-height:1.45'>" + escapeHtml(sale.notes) + "</div></div>") : "") +
        listRowsHtml +
        "<div style='display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;padding-top:8px;border-top:1px solid var(--border-subtle)'>" +
        (sale.storeUrl ? ("<a class='btn btn-gold' style='text-decoration:none;display:inline-flex;align-items:center' href='" + escapeHtml(sale.storeUrl) + "' target='_blank' rel='noopener noreferrer'>Open Store &nearr;</a>") : "") +
        (sale.wikiUrl ? ("<a class='btn btn-sky' style='text-decoration:none;display:inline-flex;align-items:center' href='" + escapeHtml(sale.wikiUrl) + "' target='_blank' rel='noopener noreferrer'>GW2 Wiki &nearr;</a>") : "") +
        "</div></div>";

      openModal("Sale Details — " + sale.name, html);
    }

    function openBlSubItemModal(saleId, subIdx) {
      var sale = findBlSaleById(saleId);
      var subs = (sale && Array.isArray(sale.subItems)) ? sale.subItems : [];
      var si = subs[Number(subIdx)];
      if (!sale || !si) { openBlSaleDetailModal(saleId); return; }
      var sTp = si.itemId ? state.tpPrices[si.itemId] : null;
      var sMeta = si.itemId ? state.itemCatalog[si.itemId] : null;
      var sSell = sTp && sTp.sells ? Number(sTp.sells.unit_price || 0) : 0;
      var sBuy = sTp && sTp.buys ? Number(sTp.buys.unit_price || 0) : 0;
      var sWiki = si.wikiUrl || sale.wikiUrl || buildWikiPageUrl(si.name || sale.name);

      var html = "<div style='display:flex;flex-direction:column;gap:12px'>" +
        "<div style='display:flex;align-items:center;gap:10px;padding-bottom:10px;border-bottom:1px solid var(--border-subtle)'>" +
        (sMeta && sMeta.icon ? ("<img class='item-icon' style='width:34px;height:34px' src='" + escapeHtml(safeIconUrl(sMeta.icon)) + "' alt=''/>") : "") +
        "<div><strong style='color:var(--gold-bright);font-size:1.02rem'>" + escapeHtml(si.name || "Sale Item") + "</strong>" +
        "<div class='sub'>Part of: " + escapeHtml(sale.name) + (si.itemId ? (" • Item #" + Number(si.itemId)) : "") + "</div></div></div>" +
        "<div class='vault-grid'>" +
        "<div class='tele-tile'><div class='tele-label'>Offer / Discount</div><div class='tele-val'>" + escapeHtml(si.discount || sale.discount || "Sale") + "</div><div class='tele-sub'>" + escapeHtml(sale.category || "Gem Store") + "</div></div>" +
        "<div class='tele-tile'><div class='tele-label'>TP Sell List</div><div class='tele-val em-amt'>" + (sSell > 0 ? formatGold(sSell) : "--") + "</div><div class='tele-sub'>" + (sBuy > 0 ? ("Buy: " + formatGold(sBuy)) : "No TP listing") + "</div></div>" +
        "</div>" +
        "<div style='display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap'>" +
        "<button type='button' class='btn' data-action='bl-sale-detail' data-sale-id='" + escapeHtml(sale.id) + "'>&larr; Full Sale &amp; List</button>" +
        "<div style='display:flex;gap:8px'>" +
        "<a class='btn btn-sky' style='text-decoration:none;display:inline-flex;align-items:center' href='" + escapeHtml(sWiki) + "' target='_blank' rel='noopener noreferrer'>GW2 Wiki &nearr;</a>" +
        (sale.storeUrl ? ("<a class='btn btn-gold' style='text-decoration:none;display:inline-flex;align-items:center' href='" + escapeHtml(sale.storeUrl) + "' target='_blank' rel='noopener noreferrer'>Store &nearr;</a>") : "") +
        "</div></div></div>";

      openModal("Sale Item — " + (si.name || "Item"), html);
    }


    
