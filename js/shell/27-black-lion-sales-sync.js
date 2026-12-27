/* ============================================================================
   Tylex' GW2 App Depository - shell part 27 of 44: black-lion-sales-sync
   Black Lion sales: wiki/news sync and pricing.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 13178-13691.
   ============================================================================ */
        /* Live Guild Wars 2 Black Lion Trading Company Current & Upcoming/Announced Sales Page */
    function formatSaleDateRange(startIso, endIso, useUtc) {
      function fmtOne(isoStr, isEnd) {
        if (!isoStr) return isEnd ? "Until announced end" : "Announced / TBD";
        var d = new Date(isoStr);
        if (!Number.isFinite(d.getTime())) return String(isoStr);
        var opts = { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" };
        if (useUtc) opts.timeZone = "UTC";
        return d.toLocaleString([], opts) + (useUtc ? " UTC" : "");
      }
      return fmtOne(startIso, false) + " → " + fmtOne(endIso, true);
    }

    function computeBlSaleStatus(entry, nowMs) {
      var ts = Number(nowMs || Date.now());
      var sMs = entry.startIso ? Date.parse(entry.startIso) : NaN;
      var eMs = entry.endIso ? Date.parse(entry.endIso) : NaN;
      if (entry.isAnnouncedUpcoming || (Number.isFinite(sMs) && sMs > ts)) {
        return "upcoming";
      }
      if (Number.isFinite(sMs) && Number.isFinite(eMs) && ts >= sMs && eMs >= ts) {
        return "active";
      }
      if (entry.statusHint === "active") return "active";
      if (entry.statusHint === "upcoming") return "upcoming";
      return "past";
    }

    function syncBlSalesFromWikiAndNews(manualTrigger) {
      var itemIdsToPrice = [];
      var bs = state.blSales;
      if (bs.loading) return Promise.resolve();
      if (!manualTrigger && Array.isArray(bs.items) && bs.items.length > 0 && (Date.now() - Number(bs.lastFetchedAt || 0)) < 120000) {
        return Promise.resolve();
      }
      bs.loading = true;
      bs.error = "";
      if (state.viewMode === "bl-sales-page") renderMainStage();

      var now = new Date();
      var nowMs = now.getTime();
      var GRACE_MS = 36 * 3600000;
      var MAX_UNDATED_AGE_MS = 21 * 86400000;
      var liveFeedItems = [];
      var seenKeys = Object.create(null);
      var historicalItems = [];
      var seenHistoryKeys = Object.create(null);

      function pushUniqueEntry(entry) {
        if (!entry || !entry.name) return;
        var k = (String(entry.saleType || "gemstore") + "|" + String(entry.name)).toLowerCase().replace(/\s+/g, " ").trim();
        if (seenKeys[k]) return;
        seenKeys[k] = true;
        liveFeedItems.push(entry);
      }

      function pushHistoryEntry(entry) {
        if (!entry || !entry.name) return;
        /* The same product is discounted in several past sales, so the start date is
           part of the key or a later year would hide an earlier one. */
        var hk = (String(entry.name) + "|" + String(entry.startIso)).toLowerCase().replace(/\s+/g, " ").trim();
        if (seenHistoryKeys[hk]) return;
        seenHistoryKeys[hk] = true;
        historicalItems.push(entry);
      }

      function classifySaleType(titleStr, notesStr, catStr) {
        var hay = (String(titleStr || "") + " " + String(notesStr || "") + " " + String(catStr || "")).toLowerCase();
        if (hay.indexOf("expansion") !== -1 ||
            hay.indexOf("deluxe") !== -1 ||
            hay.indexOf("ultimate") !== -1 ||
            hay.indexOf("elder dragon saga") !== -1 ||
            hay.indexOf("complete collection") !== -1 ||
            hay.indexOf("heart of thorns") !== -1 ||
            hay.indexOf("path of fire") !== -1 ||
            hay.indexOf("end of dragons") !== -1 ||
            hay.indexOf("secrets of the obscure") !== -1 ||
            hay.indexOf("janthir wilds") !== -1 ||
            hay.indexOf("visions of eternity") !== -1 ||
            hay.indexOf("start your journey") !== -1 ||
            hay.indexOf("continue your journey") !== -1 ||
            hay.indexOf("steam") !== -1 ||
            hay.indexOf("epic games") !== -1 ||
            hay.indexOf("buy.guildwars2.com") !== -1 ||
            hay.indexOf("digital edition") !== -1) {
          return "site";
        }
        return "gemstore";
      }

      function parseYearSafeDate(rawDateStr, fallbackYear) {
        var cleaned = String(rawDateStr || "").replace(/\s+/g, " ").trim();
        if (!cleaned) return NaN;
        var hasYr = /\b20\d{2}\b/.test(cleaned);
        var cand = hasYr ? cleaned : (cleaned + ", " + fallbackYear);
        var ts = Date.parse(cand);
        if (!Number.isFinite(ts) && !hasYr) {
          ts = Date.parse(cleaned + ", " + (fallbackYear - 1));
        }
        return ts;
      }

      function isSaleWindowCurrentOrUpcoming(startMs, endMs, fallbackRefMs) {
        if (Number.isFinite(endMs)) {
          return endMs >= (nowMs - GRACE_MS);
        }
        if (Number.isFinite(startMs)) {
          if (startMs > nowMs) return true;
          return (nowMs - startMs) <= MAX_UNDATED_AGE_MS;
        }
        if (Number.isFinite(fallbackRefMs)) {
          return (nowMs - fallbackRefMs) <= MAX_UNDATED_AGE_MS;
        }
        return false;
      }

      function extractSaleDatesFromText(rawText) {
        var datesFound = String(rawText || "").match(/\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2}(?:,\s*\d{4})?\b/gi) || [];
        var sMs = datesFound.length >= 1 ? parseYearSafeDate(datesFound[0], now.getUTCFullYear()) : NaN;
        var eMs = datesFound.length >= 2 ? (parseYearSafeDate(datesFound[1], now.getUTCFullYear()) + 86399000) : NaN;
        return { startMs: sMs, endMs: eMs, datesFound: datesFound };
      }

      function safeWikiCall(queryString, timeoutMs) {
        return fetchWithTimeout(WIKI_API + "?" + queryString + "&format=json&origin=*", {}, timeoutMs || 7000)
          .then(function (r) { return r.ok ? r.json() : null; })
          .catch(function () { return null; });
      }

      /* Fast parallel Wiki calls (7s timeout each, no heavy search crawl)
         The wiki marks a live Gem Store markdown with [[Is discounted::Y]] on the
         Gem Store/data subobjects, and the marked-down price is what it stores in
         Has item cost. "Has gem cost" and "Has discounted gem cost" do not exist as
         wiki properties, so the old conditions matched nothing and this page always
         reported zero sales. Has vendor =Gem Store only covers on-sale items; the
         unavailable and historical rows are filed under Gem Store/unavailable etc. */
      var smwPrintouts = "|?Sells item|?Has item cost";
      var smwGemQuery = "[[Has vendor::Gem Store]][[Is discounted::Y]]" + smwPrintouts + "|?Has end date|limit=250";
      var pSmwGem = safeWikiCall("action=ask&query=" + encodeURIComponent(smwGemQuery), 7000);

      var smwBlQuery = "[[Has vendor::Black Lion Trading Company||Black Lion Chest||Black Lion Statuette Vendor]][[Is discounted::Y]]" + smwPrintouts + "|limit=250";
      var pSmwBl = safeWikiCall("action=ask&query=" + encodeURIComponent(smwBlQuery), 7000);

      var pGemStorePage = safeWikiCall("action=parse&page=" + encodeURIComponent("Gem_Store") + "&prop=text&formatversion=2", 7500);
      var pGemPromoPage = safeWikiCall("action=parse&page=" + encodeURIComponent("Gem_Store/Promotions") + "&prop=text&formatversion=2", 7500);
      var pExpSalesPage = safeWikiCall("action=parse&page=" + encodeURIComponent("User:Dak393/Expansion_Sales") + "&prop=text&formatversion=2", 7500);
      var pSpecialEv = safeWikiCall("action=parse&page=" + encodeURIComponent("Special_event") + "&prop=text&formatversion=2", 7500);
      var pRev = safeWikiCall("action=query&prop=revisions&titles=" + encodeURIComponent("Gem_Store|Special_event|User:Dak393/Expansion_Sales") + "&rvprop=timestamp&formatversion=2", 6000);

      return Promise.all([pSmwGem, pSmwBl, pGemStorePage, pGemPromoPage, pExpSalesPage, pSpecialEv, pRev]).then(function (res) {
        var smwGemJson = res[0];
        var smwBlJson = res[1];
        var gemStoreJson = res[2];
        var gemPromoJson = res[3];
        var expSalesJson = res[4];
        var specialEvJson = res[5];
        var revJson = res[6];

        var revTs = "";
        try {
          var pages = revJson && revJson.query && Array.isArray(revJson.query.pages) ? revJson.query.pages : [];
          for (var pgi = 0; pages.length > pgi; pgi += 1) {
            var pg = pages[pgi];
            if (pg && Array.isArray(pg.revisions) && pg.revisions[0] && pg.revisions[0].timestamp) {
              revTs = String(pg.revisions[0].timestamp);
              break;
            }
          }
        } catch (e) {}

    function ingestSmwVendorJson(smwObj, defaultCat, srcLabel) {
      try {
        if (!smwObj || !smwObj.query || !smwObj.query.results) return;
        var smwResults = smwObj.query.results;
          Object.keys(smwResults).forEach(function (resKey, idx) {
            var entry = smwResults[resKey];
            if (!entry || !entry.printouts) return;
            var po = entry.printouts;
            var soldArr = Array.isArray(po["Sells item"]) ? po["Sells item"] : [];
            var costArr = Array.isArray(po["Has item cost"]) ? po["Has item cost"] : [];

            /* Has item cost is an SMW record shaped
               { "Has item value": { item: ["400"] }, "Has item currency": { item: ["Gem"] } }.
               While a markdown is running this value is the marked-down price, so it is
               used as the sale price. The wiki does not publish the regular price for a
               markdown, so it stays empty rather than being estimated; the sale end date
               is read from Has end date when an entry carries one. */
            function smwRecordField(record, key) {
              if (!record || typeof record !== "object") return "";
              var field = record[key];
              if (field === undefined || field === null) return "";
              var raw = field && typeof field === "object" && field.item !== undefined ? field.item : field;
              if (Array.isArray(raw)) raw = raw[0];
              return raw === undefined || raw === null ? "" : String(raw).trim();
            }

            /* Has end date comes back as [{ timestamp: "1514851200", raw: "1/2018/1/2" }],
               with the timestamp in seconds. Fall back to the raw string if a value ever
               arrives without one. */
            function smwDateMs(value) {
              if (!value) return NaN;
              var first = Array.isArray(value) ? value[0] : value;
              if (!first) return NaN;
              if (typeof first === "object" && first.timestamp !== undefined) {
                var secs = Number(first.timestamp);
                if (Number.isFinite(secs) && 0 < secs) return secs * 1000;
              }
              var rawText = typeof first === "string" ? first : String(first.raw || "");
              var parsedMs = Date.parse(rawText);
              return Number.isFinite(parsedMs) ? parsedMs : NaN;
            }

            var discCost = Number(smwRecordField(costArr[0], "Has item value").replace(/[^0-9.]/g, ""));
            if (!Number.isFinite(discCost) || 0 >= discCost) return;
            var costCurrency = smwRecordField(costArr[0], "Has item currency").toLowerCase();
            if (costCurrency && costCurrency !== "gem") return;
            var regCost = 0;
            var noteStr = "";

            /* The wiki does not set Has end date on Gem Store markdowns yet. When editors
               start publishing one, this picks it up with no further change, and an end
               date already in the past drops the row instead of showing it as live. */
            var wikiEndMs = smwDateMs(po["Has end date"]);
            if (Number.isFinite(wikiEndMs) && wikiEndMs < nowMs) return;

            var dtInfo = extractSaleDatesFromText(noteStr);
            if ((dtInfo.datesFound.length >= 1 || Number.isFinite(dtInfo.endMs)) && !isSaleWindowCurrentOrUpcoming(dtInfo.startMs, dtInfo.endMs, NaN)) return;
            var saleEndMs = Number.isFinite(wikiEndMs) ? wikiEndMs : dtInfo.endMs;

            var sold = soldArr[0] && typeof soldArr[0] === "object" ? soldArr[0] : null;
            var itemName = sold && sold.fulltext ? String(sold.fulltext).trim() : "";
            if (!itemName) itemName = String(entry.fulltext || resKey).replace(/#.*$/, "").trim();
            var soldUrl = sold && sold.fullurl ? String(sold.fullurl) : "";

            var pctOff = (regCost > 0 && discCost > 0 && regCost > discCost)
              ? Math.round(((regCost - discCost) / regCost) * 100)
              : 0;
            var discLabel = pctOff > 0
              ? (pctOff + "% Off (" + discCost + " vs " + regCost + " Gems)")
              : (discCost + " Gems (Discounted)");
            var sType = classifySaleType(itemName, noteStr, defaultCat);
            var isUpc = Number.isFinite(dtInfo.startMs) && dtInfo.startMs > nowMs;

            var detailParts = [];
            if (regCost > 0) detailParts.push("Regular: " + regCost + " Gems → Sale: " + discCost + " Gems");
            else detailParts.push("Current Sale Price: " + discCost + " Gems");
            if (noteStr) detailParts.push(noteStr);

            pushUniqueEntry({
              id: "bl-smw-" + srcLabel.slice(0, 4) + "-" + idx + "-" + itemName.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 28),
              name: itemName,
              saleType: sType,
              itemId: 0,
              gemCost: regCost > 0 ? regCost : 0,
              discountedGemCost: discCost > 0 ? discCost : 0,
              discount: discLabel,
              category: sType === "site" ? "Site & Expansion Offer" : defaultCat,
              startIso: Number.isFinite(dtInfo.startMs) ? new Date(dtInfo.startMs).toISOString() : "",
              endIso: Number.isFinite(saleEndMs) ? new Date(saleEndMs).toISOString() : "",
              statusHint: isUpc ? "upcoming" : "active",
              isAnnouncedUpcoming: isUpc,
              notes: detailParts.join(" • "),
              source: srcLabel,
              storeUrl: sType === "site" ? "https://buy.guildwars2.com/" : "",
              wikiUrl: sanitizeWikiHref(soldUrl) || buildWikiPageUrl(itemName)
            });
          });
        } catch (e) {}
      }

      ingestSmwVendorJson(smwGemJson, "Black Lion Gem Store Discount", "GW2 Wiki (SMW Gem Store)");
        ingestSmwVendorJson(smwBlJson, "Black Lion Trading Company Sale", "GW2 Wiki (SMW Black Lion)");

        try {
          var gsHtml = gemStoreJson && gemStoreJson.parse ? gemStoreJson.parse.text : "";
          if (gsHtml) {
            var gsParser = new DOMParser();
            var gsDoc = gsParser.parseFromString(String(gsHtml), "text/html");
            hydrateAndCleanWikiDom(gsDoc);
            var gsRows = Array.from(gsDoc.querySelectorAll("table tr"));
            for (var gi = 0; gsRows.length > gi; gi += 1) {
              var tr = gsRows[gi];
              var rowTxt = String(tr.textContent || "").replace(/\s+/g, " ").trim();
              var hasStrike = Boolean(tr.querySelector("s, del, strike"));
              var pctMatch = rowTxt.match(/(\d{1,2}%)\s*(?:off|discount)/i);
              var weeklySaleHit = /\b(?:weekly\s*sale|sale|discount|markdown|gem\s*store\s*sale)\b/i.test(rowTxt) && (hasStrike || pctMatch || /\d+\s*gems?/i.test(rowTxt));
              if (!hasStrike && !pctMatch && !weeklySaleHit) continue;
              var dtInfoGs = extractSaleDatesFromText(rowTxt);
              if (!isSaleWindowCurrentOrUpcoming(dtInfoGs.startMs, dtInfoGs.endMs, NaN)) continue;

              var cells = Array.from(tr.querySelectorAll("th, td"));
              if (2 > cells.length) continue;
              var rowLinks = Array.from(tr.querySelectorAll("a[title]")).filter(function (a) {
                var t = String(a.getAttribute("title") || "").trim();
                var tl = t.toLowerCase();
                if (!t || t.indexOf("File:") === 0 || t.indexOf("Category:") === 0 || t.indexOf("Special:") === 0) return false;
                if (tl === "gem" || tl === "gems" || tl === "gem store" || tl === "black lion trading company" || tl === "coin" || tl === "gold" || tl === "historical") return false;
                return true;
              });
              var aEl = rowLinks[0] || cells[0].querySelector("a[title]");
              var title = aEl ? String(aEl.getAttribute("title") || aEl.textContent || "").trim() : String(cells[0].textContent || "").replace(/\s+/g, " ").trim();
              if (!title || title.toLowerCase() === "item" || title.toLowerCase() === "cost") continue;

              var subItems = [];
              var seenSub = Object.create(null);
              rowLinks.forEach(function (lnk) {
                var subNm = String(lnk.getAttribute("title") || lnk.textContent || "").trim();
                if (!subNm || subNm.indexOf("File:") === 0) return;
                var slk = subNm.toLowerCase();
                if (seenSub[slk]) return;
                seenSub[slk] = true;
                var subIdNode = lnk.parentElement ? lnk.parentElement.querySelector("[data-id]") : null;
                var subId = subIdNode && Number(subIdNode.getAttribute("data-id")) > 0 ? Number(subIdNode.getAttribute("data-id")) : 0;
                if (subId > 0 && itemIdsToPrice.indexOf(subId) === -1) itemIdsToPrice.push(subId);
                subItems.push({
                  name: subNm,
                  itemId: subId,
                  wikiUrl: sanitizeWikiHref(lnk.getAttribute("href")) || buildWikiPageUrl(subNm)
                });
              });

              var gid2 = 0;
              var idNode = tr.querySelector("[data-id]");
              if (idNode && Number(idNode.getAttribute("data-id")) > 0) gid2 = Number(idNode.getAttribute("data-id"));
              if (gid2 > 0 && itemIdsToPrice.indexOf(gid2) === -1) itemIdsToPrice.push(gid2);
              var notesGs = cells.slice(1).map(function (c) { return String(c.textContent || "").replace(/\s+/g, " ").trim(); }).filter(Boolean).join(" • ");
              var sTypeGs = classifySaleType(title, notesGs + " " + rowTxt, "Gem Store");
              var isUpcGs = Number.isFinite(dtInfoGs.startMs) && dtInfoGs.startMs > nowMs;
              var gemNums = (rowTxt.match(/(\d{2,4})\s*gems?/gi) || []).map(function (gm) { return Number(gm.replace(/\D+/g, "")); }).filter(function (n) { return n > 0; });
              var discGemsGs = gemNums.length > 0 ? Math.min.apply(null, gemNums) : 0;
              var regGemsGs = gemNums.length > 1 ? Math.max.apply(null, gemNums) : 0;

              pushUniqueEntry({
                id: "bl-gs-" + gi + "-" + title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 28),
                name: subItems.length > 1 ? (title + " (" + subItems.length + " Items)") : title,
                saleType: sTypeGs,
                itemId: gid2,
                gemCost: regGemsGs,
                discountedGemCost: discGemsGs,
                subItems: subItems,
                discount: pctMatch ? (pctMatch[1] + " Off") : (discGemsGs > 0 ? (discGemsGs + " Gems Sale") : "Gem Store Discount"),
                category: sTypeGs === "site" ? "Site & Expansion Offer" : "Black Lion Gem Store",
                startIso: Number.isFinite(dtInfoGs.startMs) ? new Date(dtInfoGs.startMs).toISOString() : "",
                endIso: Number.isFinite(dtInfoGs.endMs) ? new Date(dtInfoGs.endMs).toISOString() : "",
                statusHint: isUpcGs ? "upcoming" : "active",
                isAnnouncedUpcoming: isUpcGs,
                notes: notesGs || rowTxt.slice(0, 240),
                source: "GW2 Wiki (Gem_Store)",
                storeUrl: sTypeGs === "site" ? "https://buy.guildwars2.com/" : "",
                wikiUrl: sanitizeWikiHref(aEl ? aEl.getAttribute("href") : "") || buildWikiPageUrl(title)
              });
            }
          }
        } catch (e) {}

        try {
          var expHtml = expSalesJson && expSalesJson.parse ? expSalesJson.parse.text : "";
          if (expHtml) {
            var expParser = new DOMParser();
            var expDoc = expParser.parseFromString(String(expHtml), "text/html");
            hydrateAndCleanWikiDom(expDoc);
            var expTables = Array.from(expDoc.querySelectorAll("table"));

            /* The expansion sale table abbreviates its product columns (PoF, EoD, EDS)
               and keeps the real product name in a title attribute, with the edition in
               a second header row under each product's colspan. */
            var expCell = function (node) {
              var text = String((node && node.textContent) || "").replace(/\s+/g, " ").trim();
              var titled = node && node.getAttribute ? String(node.getAttribute("title") || "") : "";
              if (!titled && node && node.querySelector) {
                var innerNode = node.querySelector("[title]");
                titled = innerNode ? String(innerNode.getAttribute("title") || "") : "";
              }
              return { text: text, title: String(titled || "").replace(/\s+/g, " ").trim() };
            };

            var expExpand = function (nodes) {
              var expanded = [];
              for (var xi = 0; nodes.length > xi; xi += 1) {
                var info = expCell(nodes[xi]);
                var span = Number(nodes[xi].getAttribute("colspan") || 1);
                if (!Number.isFinite(span) || 1 > span) span = 1;
                for (var sj = 0; span > sj; sj += 1) expanded.push(info);
              }
              return expanded;
            };

            for (var eti = 0; expTables.length > eti; eti += 1) {
              var eRows = Array.from(expTables[eti].querySelectorAll("tr"));
              var expGroups = null;
              var expSubs = [];
              var expYear = now.getUTCFullYear();
              for (var eri = 0; eRows.length > eri; eri += 1) {
                var eNodes = Array.from(eRows[eri].querySelectorAll("th, td"));
                if (0 === eNodes.length) continue;

                /* Year separator rows hold a single four-digit cell and set the year
                   for every sale row listed beneath them. */
                if (1 === eNodes.length) {
                  var yearTxt = String(eNodes[0].textContent || "").replace(/\s+/g, " ").trim();
                  if (/^(?:19|20)\d{2}$/.test(yearTxt)) expYear = Number(yearTxt);
                  continue;
                }

                /* Two-row header: the product groups with their colspans, then the
                   edition cells that sit under them. */
                if (null === expGroups && "start" === String(eNodes[0].textContent || "").trim().toLowerCase()) {
                  expGroups = expExpand(eNodes);
                  var subRow = eRows[eri + 1];
                  expSubs = subRow ? expExpand(Array.from(subRow.querySelectorAll("th, td"))) : [];
                  continue;
                }
                if (null === expGroups) continue;

                var eCells = eNodes.map(expCell);
                var datesInRow = (eCells[0].text + " " + eCells[1].text).match(/\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2}(?:,\s*\d{4})?\b/gi) || [];
                if (2 > datesInRow.length) continue;
                var dStart = parseYearSafeDate(datesInRow[0], expYear);
                var dEnd = parseYearSafeDate(datesInRow[1], expYear);
                if (!Number.isFinite(dStart) || !Number.isFinite(dEnd)) continue;

                /* A sale that opens in December and closes in January ends in the
                   following year, which is why these rows used to read as expired. */
                if (dStart > dEnd) {
                  var bumpedEnd = parseYearSafeDate(datesInRow[1], expYear + 1);
                  if (Number.isFinite(bumpedEnd) && bumpedEnd > dStart) dEnd = bumpedEnd;
                }
                var dEndFull = dEnd + 86399000;
                var isLiveWindow = isSaleWindowCurrentOrUpcoming(dStart, dEndFull, NaN);

                var expPlatform = eCells[3] ? eCells[3].text : "";
                var expLabel = eCells[2] ? eCells[2].text : "";
                var expNote = eCells[18] ? eCells[18].text : "";
                var isUpcomingExp = dStart > nowMs;

                /* One entry per discounted edition, so the page lists what is actually
                   on sale instead of one card with the details tucked into small text.
                   Expired rows are kept for the Past Sales tab rather than discarded. */
                for (var pci = 4; eCells.length > pci; pci += 1) {
                  var expGroup = expGroups[pci];
                  if (!expGroup || !expGroup.text) continue;
                  if ("notes" === expGroup.text.toLowerCase()) continue;
                  var rawVal = String(eCells[pci].text || "").replace(/\s+/g, " ").trim();
                  if (!rawVal || "\u2014" === rawVal || "-" === rawVal || "\u2013" === rawVal || "N/A" === rawVal) continue;
                  var subInfo = expSubs[pci];
                  var subLabel = subInfo ? String(subInfo.title || subInfo.text || "").replace(/\s*\([^()]*\)\s*$/, "").trim() : "";
                  var expProduct = expGroup.title || expGroup.text;
                  if (subLabel && subLabel.toLowerCase() !== expProduct.toLowerCase()) expProduct += " \u2014 " + subLabel;
                  var expName = expPlatform ? (expProduct + " (" + expPlatform + ")") : expProduct;
                  var expNoteParts = [];
                  if (expLabel) expNoteParts.push(expLabel);
                  if (expPlatform) expNoteParts.push("Platform: " + expPlatform);
                  if (expNote) expNoteParts.push(expNote);
                  var expEntry = {
                    id: "bl-exp-" + eti + "-" + eri + "-" + pci,
                    name: expName,
                    saleType: "site",
                    itemId: 0,
                    discount: rawVal,
                    category: "Site & Expansion Sale",
                    startIso: new Date(dStart).toISOString(),
                    endIso: new Date(dEndFull).toISOString(),
                    statusHint: isLiveWindow ? (isUpcomingExp ? "upcoming" : "active") : "past",
                    isAnnouncedUpcoming: isLiveWindow && isUpcomingExp,
                    notes: expNoteParts.join(" \u2022 ") || "Official ArenaNet / Steam expansion sale tracked on GW2 Wiki.",
                    source: "GW2 Wiki (Expansion Sales)",
                    storeUrl: "https://buy.guildwars2.com/",
                    wikiUrl: "https://wiki.guildwars2.com/wiki/User:Dak393/Expansion_Sales"
                  };
                  if (isLiveWindow) pushUniqueEntry(expEntry);
                  else pushHistoryEntry(expEntry);
                }
              }
            }
          }
        } catch (e) {}

        try {
          var spHtml = specialEvJson && specialEvJson.parse ? specialEvJson.parse.text : "";
          if (spHtml) {
            var spParser = new DOMParser();
            var spDoc = spParser.parseFromString(String(spHtml), "text/html");
            hydrateAndCleanWikiDom(spDoc);
            var spRows = Array.from(spDoc.querySelectorAll("table tr"));
            for (var sri = 0; spRows.length > sri; sri += 1) {
              var sCells = Array.from(spRows[sri].querySelectorAll("th, td"));
              if (2 > sCells.length) continue;
              var fullRowTxt = String(spRows[sri].textContent || "").replace(/\s+/g, " ").trim();
              var fullRowLow = fullRowTxt.toLowerCase();
              if (fullRowLow.indexOf("gem store") === -1 &&
                  fullRowLow.indexOf("black lion") === -1 &&
                  fullRowLow.indexOf("sale") === -1 &&
                  fullRowLow.indexOf("discount") === -1 &&
                  fullRowLow.indexOf("gnashbash") === -1) {
                continue;
              }
              var spDates = fullRowTxt.match(/\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2}(?:,\s*\d{4})?\b/gi) || [];
              if (2 > spDates.length) continue;
              var spStart = parseYearSafeDate(spDates[0], now.getUTCFullYear());
              var spEnd = parseYearSafeDate(spDates[1], now.getUTCFullYear());
              if (!Number.isFinite(spStart) || !Number.isFinite(spEnd)) continue;
              var spEndFull = spEnd + 86399000;
              if (!isSaleWindowCurrentOrUpcoming(spStart, spEndFull, NaN)) continue;

              var spLinks = Array.from(spRows[sri].querySelectorAll("a[title]")).filter(function (a) {
                var t = String(a.getAttribute("title") || "");
                return t && t.indexOf("File:") !== 0 && t.indexOf("Category:") !== 0;
              });
              var spLink = spLinks[0] || sCells[0].querySelector("a[title]");
              var spTitle = spLink ? String(spLink.getAttribute("title") || spLink.textContent || "").trim() : String(sCells[0].textContent || "").split(":")[0].trim();
              if (!spTitle) continue;
              var subEvItems = [];
              var seenEvSub = Object.create(null);
              spLinks.forEach(function (lnk) {
                var subNm = String(lnk.getAttribute("title") || lnk.textContent || "").trim();
                if (!subNm || subNm.indexOf("File:") === 0) return;
                var slk = subNm.toLowerCase();
                if (seenEvSub[slk]) return;
                seenEvSub[slk] = true;
                subEvItems.push({
                  name: subNm,
                  itemId: 0,
                  wikiUrl: sanitizeWikiHref(lnk.getAttribute("href")) || buildWikiPageUrl(subNm)
                });
              });
              var isUpcSp = spStart > nowMs;
              var spType = classifySaleType(spTitle, fullRowTxt, "Special Event");
              pushUniqueEntry({
                id: "bl-spev-" + sri + "-" + spTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 28),
                name: spTitle + " — Black Lion / Gem Store Discounts",
                saleType: spType,
                itemId: 0,
                subItems: subEvItems,
                discount: "Event Gem Store Discounts",
                category: "Black Lion Event Promotion",
                startIso: new Date(spStart).toISOString(),
                endIso: new Date(spEndFull).toISOString(),
                statusHint: isUpcSp ? "upcoming" : "active",
                isAnnouncedUpcoming: isUpcSp,
                notes: fullRowTxt.slice(0, 240),
                source: "GW2 Wiki (Special_event)",
                storeUrl: spType === "site" ? "https://buy.guildwars2.com/" : "",
                wikiUrl: sanitizeWikiHref(spLink ? spLink.getAttribute("href") : "") || buildWikiPageUrl(spTitle)
              });
            }
          }
        } catch (e) {}

        /* Cap TP price lookups to top 60 IDs so sync finishes quickly */
        var cappedPriceIds = itemIdsToPrice.slice(0, 60);
        var pPrices = cappedPriceIds.length > 0
          ? fetchChunked("/commerce/prices", cappedPriceIds, "", 3, 180).then(function (prList) {
              (prList || []).forEach(function (pr) { if (pr && pr.id) state.tpPrices[pr.id] = pr; });
            }).catch(function () {})
          : Promise.resolve();

        return pPrices.then(function () {
          bs.items = liveFeedItems;
          bs.history = historicalItems;
          bs.wikiRevisionTs = revTs;
          bs.lastFetched = new Date().toLocaleTimeString();
          bs.lastFetchedAt = Date.now();
          bs.loading = false;
          bs.error = "";
          if (state.viewMode === "bl-sales-page") renderMainStage();
          if (manualTrigger) showToast("Synced current Gem Store & Site/Expansion sales (" + liveFeedItems.length + " entries)!");
        });
      }).catch(function (err) {
        bs.loading = false;
        bs.error = "Unable to sync live Black Lion & Site sales (" + String(err && err.message ? err.message : err) + ").";
        if (state.viewMode === "bl-sales-page") renderMainStage();
        if (manualTrigger) showToast(bs.error);
      });
    }

    function isIndividualSaleItem(row) {
      if (!row) return false;
      var nm = String(row.name || "").trim();
      var nml = nm.toLowerCase();
      var catl = String(row.category || "").toLowerCase();
      var notel = String(row.notes || "").toLowerCase();
      if (!nml) return false;
      if (catl.indexOf("event promotion") !== -1) return false;
      var genericBuffNames = [
        "experience", "magic find", "reward track", "karma",
        "wvw", "pvp", "bonus experience", "guild commendations",
        "account bonus", "world vs. world", "structured pvp"
      ];
      for (var i = 0; genericBuffNames.length > i; i += 1) {
        if (nml === genericBuffNames[i] || nml.indexOf(genericBuffNames[i] + " bonus") === 0) {
          return false;
        }
      }
      if (nml.indexOf("black lion / gem store discounts") !== -1) return false;
      if (/\b(magic find|experience|reward track|karma|wvw|pvp|bonus|commendation|event promotion)\b/i.test(nm) && !/\b(contract|pass|voucher|license|mount|glider|outfit|skin|appearance|package|bundle|bag|slot|key|node|tool|finisher|chair|expansion|deluxe|ultimate)\b/i.test(nm)) {
        return false;
      }
      if (row.itemId && Number(row.itemId) > 0) return true;
      if (Number(row.discountedGemCost || 0) > 0 || Number(row.gemCost || 0) > 0) return true;
      if (row.saleType === "site") return true;
      if (/\b(contract|pass|voucher|license|mount|glider|outfit|skin|appearance|package|bundle|bag|slot|key|node|tool|finisher|chair|skiff|warclaw|skyscale|expansion|deluxe|ultimate|upgrade)\b/i.test(nm)) return true;
      if (notel.indexOf("gems") !== -1 && nml.indexOf("bonus") === -1) return true;
      return false;
    }

    function computeSalePricing(row) {
      var saleGems = Number(row && row.discountedGemCost ? row.discountedGemCost : 0);
      var usualGems = Number(row && row.gemCost ? row.gemCost : 0);
      var discStr = String((row && row.discount) || "");
      var noteStr = String((row && row.notes) || "");
      if (!saleGems) {
        var mSale = (discStr + " " + noteStr).match(/(\d{2,4})\s*gems?/i);
        if (mSale) saleGems = Number(mSale[1]) || 0;
      }
      if (!usualGems) {
        var mUsual = (discStr + " " + noteStr).match(/(?:regular|usual|was|orig(?:inal)?|list)[:\s]*(\d{2,4})\s*gems?/i);
        if (mUsual) usualGems = Number(mUsual[1]) || 0;
      }
      var savingsPct = 0;
      if (usualGems > 0 && saleGems > 0 && usualGems > saleGems) {
        savingsPct = Math.round(((usualGems - saleGems) / usualGems) * 100);
      } else {
        var mPct = (discStr + " " + noteStr).match(/(\d{1,2})\s*%\s*(?:off|save|savings|discount)/i);
        if (mPct) {
          var pVal = Number(mPct[1]) || 0;
          if (pVal > 0 && pVal < 100) savingsPct = pVal;
        }
      }
      return { saleGems: saleGems, usualGems: usualGems, savingsPct: savingsPct };
    }

