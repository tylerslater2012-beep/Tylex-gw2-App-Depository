/* ============================================================================
   Tylex' GW2 App Depository - shell part 17 of 44: pact-supply-spotted-sync
   Pact Supply: spotted recipes, feed sync, share codes, import and relay windows.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 7794-8276.
   ============================================================================ */
    /* Spotted Daily Recipe Helpers (00:00 UTC auto-resetting per-agent tracker with source attribution) */
    function getPsnaSpottedMapToday() {
      var todayKey = getPsnaDailyResetKey();
      var store = state.psna.spottedStore;
      if (!store || store.dayKey !== todayKey || !store.agents || typeof store.agents !== "object") {
        state.psna.spottedStore = { dayKey: todayKey, agents: {}, sources: {} };
        SafeStore.set("tylex_psna_spotted_v1", JSON.stringify(state.psna.spottedStore));
      }
      if (!state.psna.spottedStore.sources || typeof state.psna.spottedStore.sources !== "object") {
        state.psna.spottedStore.sources = {};
      }
      return state.psna.spottedStore.agents;
    }

    function getPsnaSpottedSourceToday(agentIdx) {
      getPsnaSpottedMapToday();
      return (state.psna.spottedStore.sources && state.psna.spottedStore.sources[String(agentIdx)]) || "Manual";
    }

    function setPsnaSpottedRecipe(agentIdx, recipeName, sourceLabel) {
      var map = getPsnaSpottedMapToday();
      var srcs = state.psna.spottedStore.sources;
      if (recipeName) {
        map[String(agentIdx)] = String(recipeName);
        srcs[String(agentIdx)] = String(sourceLabel || "Manual");
      } else {
        delete map[String(agentIdx)];
        delete srcs[String(agentIdx)];
      }
      SafeStore.set("tylex_psna_spotted_v1", JSON.stringify(state.psna.spottedStore));
    }

    function isAllowedSpottedFeedUrl(u) {
      try {
        var parsed = new URL(String(u || "").trim());
        if (parsed.protocol !== "https:") return false;
        var host = parsed.hostname.toLowerCase();
        return host === "gw2timer.com" ||
          host === "script.google.com" ||
          host === "script.googleusercontent.com" ||
          host === "wiki.guildwars2.com" ||
          host === "api.guildwars2.com" ||
          host === "api.datawars2.ie";
      } catch (e) { return false; }
    }

    /* Decode GW2 Item Chat Link ([&Ag...]) -> numeric GW2 Item ID (pure JS, zero eval) */
    function decodeGw2ItemChatLink(codeStr) {
      try {
        var m = String(codeStr || "").match(/\[\&([A-Za-z0-9+/=]+)\]/);
        if (!m || !m[1]) return 0;
        var bin = atob(m[1]);
        if (5 > bin.length) return 0;
        var hdr = bin.charCodeAt(0);
        if (hdr !== 2) return 0;
        var id = (bin.charCodeAt(2) & 255) | ((bin.charCodeAt(3) & 255) * 256) | ((bin.charCodeAt(4) & 255) * 65536);
        return (Number.isFinite(id) && id > 0) ? id : 0;
      } catch (e) { return 0; }
    }

    function findPsnaPoolRecipeByItemId(itemId) {
      var idNum = Number(itemId || 0);
      if (!idNum || !state.psna.data || !Array.isArray(state.psna.data.recipes)) return null;
      var recs = state.psna.data.recipes;
      for (var i = 0; recs.length > i; i += 1) {
        var rc = recs[i];
        if (Number(rc.itemId) === idNum) return rc;
        if (Array.isArray(rc.candidateIds) && rc.candidateIds.indexOf(idNum) !== -1) return rc;
      }
      var meta = state.itemCatalog[idNum];
      if (meta && meta.name) return findPsnaPoolRecipeByName(meta.name);
      return null;
    }

    function findPsnaPoolRecipeByName(rawName) {
      if (!rawName || !state.psna.data || !Array.isArray(state.psna.data.recipes)) return null;
      var q = normalizeItemLookupKey(String(rawName).replace(/^recipe:\s*/i, ""));
      if (3 > q.length) return null;
      var recs = state.psna.data.recipes;
      for (var i = 0; recs.length > i; i += 1) {
        var normFull = normalizeItemLookupKey(recs[i].name);
        var normShort = normalizeItemLookupKey(recs[i].name.replace(/^recipe:\s*/i, ""));
        if (normFull === q || normShort === q) return recs[i];
      }
      for (var j = 0; recs.length > j; j += 1) {
        var nShort = normalizeItemLookupKey(recs[j].name.replace(/^recipe:\s*/i, ""));
        if (nShort.length >= 5 && (q.indexOf(nShort) !== -1 || nShort.indexOf(q) !== -1)) return recs[j];
      }
      return null;
    }

    /* Map any NPC alias (including GW2Timer's "Katyn") -> Wiki Agent Index 0..5 */
    function detectPsnaAgentIndexFromText(textLine) {
      var low = String(textLine || "").toLowerCase();
      if (low.indexOf("mehem") !== -1 || low.indexOf("maguuma wastes") !== -1) return 0;
      if (low.indexOf("fox") !== -1 || low.indexOf("maguuma jungle") !== -1) return 1;
      if (low.indexOf("yana") !== -1 || low.indexOf("orr") !== -1) return 2;
      if (low.indexOf("derwena") !== -1 || low.indexOf("kryta") !== -1) return 3;
      if (low.indexOf("despina") !== -1 || low.indexOf("katelyn") !== -1 || low.indexOf("katyn") !== -1 || low.indexOf("shiverpeak") !== -1) return 4;
      if (low.indexOf("verma") !== -1 || low.indexOf("giftrender") !== -1 || low.indexOf("ascalon") !== -1) return 5;
      return -1;
    }

    /* Safe Multi-Format Parser for GW2Timer general.js, Guild Share Code (PSNA1|...), JSON Feeds, Chatlinks & Discord Text */
    function parsePsnaSpottedPayload(rawInput, defaultSourceLabel) {
      var raw = String(rawInput || "").trim();
      var result = { matched: {}, unresolvedIds: {}, matchedCount: 0, dayKey: getPsnaDailyResetKey(), staleWarning: "", source: defaultSourceLabel || "Imported" };
      if (!raw) return result;
      var todayKey = getPsnaDailyResetKey();

      function assignSlot(slotIdx, recipeObjOrName, itemIdFallback) {
        if (0 > slotIdx || slotIdx > 5) return;
        if (recipeObjOrName && typeof recipeObjOrName === "object" && recipeObjOrName.name) {
          result.matched[String(slotIdx)] = recipeObjOrName.name;
          return;
        }
        if (typeof recipeObjOrName === "string" && recipeObjOrName.trim()) {
          var hit = findPsnaPoolRecipeByName(recipeObjOrName);
          if (hit) { result.matched[String(slotIdx)] = hit.name; return; }
        }
        var idNum = Number(itemIdFallback || 0);
        if (Number.isFinite(idNum) && idNum > 0) {
          var byId = findPsnaPoolRecipeByItemId(idNum);
          if (byId) result.matched[String(slotIdx)] = byId.name;
          else result.unresolvedIds[String(slotIdx)] = idNum;
        }
      }

      /* 1) Compact Guild Share Code: PSNA1|YYYY-MM-DD|0=41577;1=67387;... */
      if (raw.indexOf("PSNA1|") === 0) {
        var parts = raw.split("|");
        var codeDay = parts[1] ? parts[1].trim() : "";
        if (codeDay && codeDay !== todayKey) {
          result.staleWarning = "Share code is dated " + codeDay + " UTC (today is " + todayKey + " UTC).";
        }
        var pairs = (parts[2] || "").split(";");
        for (var pi = 0; pairs.length > pi; pi += 1) {
          var eq = pairs[pi].indexOf("=");
          if (eq === -1) continue;
          var sIdx = Number(pairs[pi].slice(0, eq).trim());
          var valStr = decodeURIComponent(pairs[pi].slice(eq + 1).trim());
          if (/^\d+$/.test(valStr)) assignSlot(sIdx, null, Number(valStr));
          else assignSlot(sIdx, valStr, 0);
        }
        result.source = "Guild Share Code";
        result.matchedCount = Object.keys(result.matched).length + Object.keys(result.unresolvedIds).length;
        return result;
      }

      /* 2) Structured JSON (e.g. Custom Guild Relay / Apps Script JSON wrapper) */
      if (raw.charAt(0) === "{") {
        try {
          var obj = JSON.parse(raw);
          if (obj && typeof obj === "object") {
            if (typeof obj.raw === "string" && obj.raw.trim()) {
              return parsePsnaSpottedPayload(obj.raw, obj.source || defaultSourceLabel || "Live Relay");
            }
            if (obj.dayKey && String(obj.dayKey) !== todayKey) {
              result.staleWarning = "Feed data is dated " + String(obj.dayKey) + " UTC (today is " + todayKey + " UTC).";
            }
            if (obj.agents && typeof obj.agents === "object") {
              Object.keys(obj.agents).forEach(function (k) {
                var sIdx = /^\d+$/.test(k) ? Number(k) : detectPsnaAgentIndexFromText(k);
                var v = obj.agents[k];
                if (typeof v === "number" || (typeof v === "string" && /^\d+$/.test(v.trim()))) assignSlot(sIdx, null, Number(v));
                else if (typeof v === "string") assignSlot(sIdx, v, 0);
                else if (v && typeof v === "object") assignSlot(sIdx, v.name || v.recipe || "", Number(v.itemId || v.id || 0));
              });
              result.source = obj.source || defaultSourceLabel || "Guild Relay";
              result.matchedCount = Object.keys(result.matched).length + Object.keys(result.unresolvedIds).length;
              return result;
            }
          }
        } catch (e) {}
      }

      /* 3) GW2Timer general.js format (safe regex scan, zero eval!):
            Verified from GW2 Wiki Pact_Supply_Network_Agent/research: GW2Timer order is [Mehem, Fox, Derwena, Yana, Katyn, Verma] -> Wiki indices [0, 1, 3, 2, 4, 5] */
      var gw2TimerToWikiOrder = [0, 1, 3, 2, 4, 5];
      var pactIdx = raw.toLowerCase().search(/pact|psna|supply/);
      var scanRegion = pactIdx !== -1 ? raw.slice(Math.max(0, pactIdx - 120)) : raw;
      var sixIdMatches = scanRegion.match(/\[\s*(\d{4,6})\s*,\s*(\d{4,6})\s*,\s*(\d{4,6})\s*,\s*(\d{4,6})\s*,\s*(\d{4,6})\s*,\s*(\d{4,6})\s*\]/g);
      if (sixIdMatches && sixIdMatches.length > 0) {
        var latestArrStr = sixIdMatches[sixIdMatches.length - 1];
        var sixNums = (latestArrStr.match(/\d{4,6}/g) || []).map(Number);
        if (sixNums.length === 6) {
          for (var gi = 0; 6 > gi; gi += 1) {
            assignSlot(gw2TimerToWikiOrder[gi], null, sixNums[gi]);
          }
          result.source = defaultSourceLabel || "GW2Timer";
          result.matchedCount = Object.keys(result.matched).length + Object.keys(result.unresolvedIds).length;
          return result;
        }
      }

      /* 4) Line-by-line Freeform Text (GW2Timer UI copy-paste, Discord messages, GW2 chatlinks [&Ag...]) */
      var lines = raw.split(/\r?\n/).map(function (ln) { return ln.trim(); }).filter(Boolean);
      var poolSorted = (state.psna.data && Array.isArray(state.psna.data.recipes))
        ? state.psna.data.recipes.slice().sort(function (a, b) { return b.name.length - a.name.length; })
        : [];
      var seqCursor = 0;

      for (var li = 0; lines.length > li; li += 1) {
        var line = lines[li];
        var slot = detectPsnaAgentIndexFromText(line);
        var clMatches = line.match(/\[\&[A-Za-z0-9+/=]+\]/g) || [];
        var foundItemId = 0;
        for (var ci = 0; clMatches.length > ci; ci += 1) {
          var decId = decodeGw2ItemChatLink(clMatches[ci]);
          if (decId > 0) { foundItemId = decId; break; }
        }

        var foundRec = null;
        if (foundItemId > 0) foundRec = findPsnaPoolRecipeByItemId(foundItemId);
        if (!foundRec) {
          var normLine = normalizeItemLookupKey(line);
          for (var ri = 0; poolSorted.length > ri; ri += 1) {
            var shortKey = normalizeItemLookupKey(poolSorted[ri].name.replace(/^recipe:\s*/i, ""));
            if (shortKey.length >= 6 && normLine.indexOf(shortKey) !== -1) {
              foundRec = poolSorted[ri];
              break;
            }
          }
        }

        if (foundRec || foundItemId > 0) {
          if (slot === -1) {
            while (6 > seqCursor && (result.matched[String(seqCursor)] || result.unresolvedIds[String(seqCursor)])) seqCursor += 1;
            slot = 6 > seqCursor ? seqCursor : -1;
          }
          if (slot >= 0) {
            assignSlot(slot, foundRec, foundItemId);
            if (slot === seqCursor) seqCursor += 1;
          }
        }
      }

      result.matchedCount = Object.keys(result.matched).length + Object.keys(result.unresolvedIds).length;
      return result;
    }

    function applyParsedSpottedPayload(parsed) {
      if (!parsed || 0 >= parsed.matchedCount) return Promise.resolve({ applied: 0, staleWarning: parsed ? parsed.staleWarning : "" });
      var unresolvedKeys = Object.keys(parsed.unresolvedIds || {});
      var unresolvedIdList = unresolvedKeys.map(function (k) { return Number(parsed.unresolvedIds[k]); }).filter(function (x) { return x > 0; });

      var pHydrate = unresolvedIdList.length > 0
        ? fetchChunked("/items", unresolvedIdList, "lang=en", 2, 180).then(function (items) {
            (items || []).forEach(function (it) { if (it && it.id) state.itemCatalog[it.id] = it; });
            unresolvedKeys.forEach(function (slotKey) {
              var id = Number(parsed.unresolvedIds[slotKey]);
              var meta = state.itemCatalog[id];
              if (meta && meta.name) {
                var poolHit = findPsnaPoolRecipeByName(meta.name);
                parsed.matched[slotKey] = poolHit ? poolHit.name : meta.name;
              }
            });
          })
        : Promise.resolve();

      return pHydrate.then(function () {
        var applied = 0;
        Object.keys(parsed.matched || {}).forEach(function (slotKey) {
          var sIdx = Number(slotKey);
          var rName = parsed.matched[slotKey];
          if (Number.isFinite(sIdx) && sIdx >= 0 && 5 >= sIdx && rName) {
            setPsnaSpottedRecipe(sIdx, rName, parsed.source || "Imported");
            applied += 1;
          }
        });
        return { applied: applied, staleWarning: parsed.staleWarning || "" };
      });
    }

    /* Check GW2 Wiki Pact_Supply_Network_Agent/research (CORS-open) strictly for SAME-DAY UTC entries */
    function checkWikiPsnaResearchToday() {
      var now = new Date();
      var monthsFull = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      var monthsShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      var dayNum = now.getUTCDate();
      var yrNum = now.getUTCFullYear();
      var monFull = monthsFull[now.getUTCMonth()];
      var monShort = monthsShort[now.getUTCMonth()];
      var todayDmy = dayNum + ' ' + monFull + ' ' + yrNum;
      var todayDmyShort = dayNum + ' ' + monShort + ' ' + yrNum;
      var todayMdy = monFull + ' ' + dayNum + ', ' + yrNum;
      var todayIso = getPsnaDailyResetKey();
      function matchesTodayStr(txt) {
        var s = String(txt || '');
        return s.indexOf(todayDmy) !== -1 || s.indexOf(todayDmyShort) !== -1 || s.indexOf(todayMdy) !== -1 || s.indexOf(todayIso) !== -1;
      }
      var url = WIKI_API + '?action=parse&page=' + encodeURIComponent('Pact_Supply_Network_Agent/research') + '&prop=text&format=json&formatversion=2&origin=*';
      return fetchWithTimeout(url, {}, 9500).then(function (r) {
        if (!r.ok) return null;
        return r.json();
      }).then(function (j) {
        var rawHtml = j && j.parse ? j.parse.text : '';
        if (rawHtml && window.TylexFreshCache && typeof window.TylexFreshCache.set === "function") {
          window.TylexFreshCache.set("psna_research_today", { dateKey: todayIso, hasHtml: true }, { domain: "psna-offerings", resetMode: "00utc", source: "wiki-research" });
        }
        if (!rawHtml) return null;
        var parser = new DOMParser();
        var doc = parser.parseFromString(rawHtml, 'text/html');
        hydrateAndCleanWikiDom(doc);
        var matchedLines = [];
        var trs = Array.from(doc.querySelectorAll('table tr'));
        for (var i = 0; trs.length > i; i += 1) {
          var tds = Array.from(trs[i].querySelectorAll('td, th'));
          if (2 > tds.length) continue;
          var rowTxt = String(trs[i].textContent || '').replace(/\s+/g, ' ').trim();
          if (!matchesTodayStr(rowTxt)) continue;
          if (tds.length >= 3) {
            var npcTxt = String(tds[1].textContent || '').replace(/\s+/g, ' ').trim();
            var itemTxt = String(tds[2].textContent || '').replace(/\s+/g, ' ').trim();
            if (npcTxt && itemTxt) matchedLines.push(npcTxt + ': ' + itemTxt);
          } else {
            matchedLines.push(rowTxt);
          }
        }
        if (matchedLines.length === 0) {
          var lis = Array.from(doc.querySelectorAll('li, p, dd'));
          for (var li = 0; lis.length > li; li += 1) {
            var lTxt = String(lis[li].textContent || '').replace(/\s+/g, ' ').trim();
            if (lTxt && matchesTodayStr(lTxt) && (lTxt.toLowerCase().indexOf('recipe:') !== -1 || detectPsnaAgentIndexFromText(lTxt) !== -1)) {
              matchedLines.push(lTxt);
            }
          }
        }
        if (matchedLines.length === 0) return null;
        var parsed = parsePsnaSpottedPayload(matchedLines.join('\n'), 'GW2 Wiki (Live)');
        return parsed.matchedCount > 0 ? parsed : null;
      }).catch(function () { return null; });
    }

    /* Automatic Multi-Source Live Sync (60s): 1) Owner-Bundled/Custom Relay -> 2) Direct GW2Timer -> 3) Same-Day GW2 Wiki Research */
    function syncPsnaSpottedFeeds(manualTrigger) {
      var ps = state.psna;
      if (ps.spottedSyncBusy) return Promise.resolve();
      ps.spottedSyncBusy = true;
      if (state.viewMode === "psna-page" && (ps.subTab === "spotted" || ps.subTab === "recipes")) renderMainStage();

      var customUrl = (ps.spottedFeedUrl || "").trim();
      var useCustom = Boolean(customUrl && isAllowedSpottedFeedUrl(customUrl));

      function tryFetchFeed(urlStr, srcLabel) {
        return fetchWithTimeout(urlStr, {}, 9500).then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.text();
        }).then(function (rawText) {
          var parsed = parsePsnaSpottedPayload(rawText, srcLabel);
          if (parsed.matchedCount > 0) return { ok: true, parsed: parsed, label: srcLabel };
          return { ok: false, reason: "no-data", label: srcLabel };
        }).catch(function () {
          return { ok: false, reason: "cors-or-network", label: srcLabel };
        });
      }

      var pChain = useCustom
        ? tryFetchFeed(customUrl, "GW2Timer Auto-Relay").then(function (r1) {
            if (r1.ok) return r1;
            return tryFetchFeed(GW2TIMER_GENERAL_URL, "GW2Timer Direct").then(function (r2) { return r2.ok ? r2 : r1; });
          })
        : tryFetchFeed(GW2TIMER_GENERAL_URL, "GW2Timer Direct");

      return pChain.then(function (res) {
        if (res.ok) return res;
        return checkWikiPsnaResearchToday().then(function (wikiParsed) {
          if (wikiParsed) return { ok: true, parsed: wikiParsed, label: "GW2 Wiki (Today)" };
          return res;
        });
      }).then(function (finalRes) {
        if (finalRes.ok && finalRes.parsed) {
          return applyParsedSpottedPayload(finalRes.parsed).then(function (appliedObj) {
            ps.spottedFeedStatus = "LIVE";
            ps.spottedFeedSource = finalRes.parsed.source || finalRes.label;
            ps.spottedFeedNote = "Auto-synced " + appliedObj.applied + "/6 NPCs from " + finalRes.label + " (refreshes every 60s)" + (appliedObj.staleWarning ? (" • " + appliedObj.staleWarning) : "");
            ps.spottedFeedLastSynced = new Date().toLocaleTimeString();
            ps.spottedSyncBusy = false;
            if (state.viewMode === "psna-page") renderMainStage();
            if (manualTrigger) showToast(ps.spottedFeedNote);
          });
        }
        ps.spottedFeedStatus = useCustom ? "OFFLINE" : "RELAY-NEEDED";
        ps.spottedFeedNote = useCustom
          ? "Configured Auto-Sync Relay URL did not return 6-NPC data (check Apps Script deployment access = Anyone)."
          : (isOwner() && state.adminMode ? "Optional relay URL available in Admin if external feed is needed; GW2 Wiki & GW2 API auto-sync runs every 60s." : "Auto-syncing live GW2 Wiki & GW2 API data every 60s.");
        ps.spottedFeedLastSynced = new Date().toLocaleTimeString();
        ps.spottedSyncBusy = false;
        if (state.viewMode === "psna-page") renderMainStage();
        if (manualTrigger) showToast(ps.spottedFeedNote);
      }).catch(function () {
        ps.spottedSyncBusy = false;
        if (state.viewMode === "psna-page") renderMainStage();
      });
    }

    function buildPsnaGuildShareCode() {
      var map = getPsnaSpottedMapToday();
      var todayKey = getPsnaDailyResetKey();
      var parts = [];
      for (var i = 0; 6 > i; i += 1) {
        var rName = map[String(i)];
        if (!rName) continue;
        var poolRec = findPsnaPoolRecipeByName(rName);
        if (poolRec && Number(poolRec.itemId) > 0) parts.push(i + "=" + Number(poolRec.itemId));
        else parts.push(i + "=" + encodeURIComponent(rName));
      }
      return parts.length > 0 ? ("PSNA1|" + todayKey + "|" + parts.join(";")) : "";
    }

    function buildPsnaDiscordSpottedSummary() {
      var ps = state.psna;
      if (!ps.data || !ps.data.agents) return "";
      var activeDate = getPsnaActiveLocationDate();
      var liveRow = resolvePsnaRowForDate(ps.data.scheduleRows, activeDate);
      var map = getPsnaSpottedMapToday();
      var lines = ["**Daily Pact Supply Network Agents (" + getPsnaDailyResetKey() + " UTC)**"];
      var any = false;
      ps.data.agents.forEach(function (ag, idx) {
        var loc = liveRow && liveRow.locations[idx] ? liveRow.locations[idx] : {};
        var wp = loc.waypointChatlink || loc.wikiRowChatlink || "";
        var rName = map[String(idx)] || "";
        if (!rName) {
          lines.push((idx + 1) + ". **" + ag.name + "** (" + ag.region + ") `" + (wp || "--") + "` — *Not spotted yet*");
          return;
        }
        any = true;
        var recObj = findPsnaPoolRecipeByName(rName);
        var tp = recObj ? getBestTpListingForSheet(recObj) : null;
        var sellVal = tp && tp.sells ? Number(tp.sells.unit_price || 0) : (tp && tp.buys ? Number(tp.buys.unit_price || 0) : 0);
        var priceStr = sellVal > 0 ? (" (" + formatGold(sellVal) + " TP)") : (recObj && recObj.accountBound ? " (Account Bound)" : "");
        lines.push((idx + 1) + ". **" + ag.name + "** (" + ag.region + ") `" + (wp || "--") + "` — " + rName + priceStr);
      });
      var code = buildPsnaGuildShareCode();
      if (any && code) lines.push("", "Depository Import Code: `" + code + "`");
      return lines.join("\n");
    }

    function openPsnaSmartImportModal() {
      openModal("Smart Import Today's 6-NPC Recipes (GW2Timer / Discord / Guild Code)",
        "\x3cdiv style='display:flex;flex-direction:column;gap:10px'>" +
        "\x3cdiv class='sub'>Paste \x3cstrong>any\x3c/strong> of the following — the importer automatically detects NPCs, GW2 item chat links (\x3ccode>[&amp;Ag...]\x3c/code>), recipe names, raw \x3ccode>gw2timer.com/data/general.js\x3c/code> snippets, or a Guild Share Code (\x3ccode>PSNA1|...\x3c/code>):\x3c/div>" +
        "\x3cul class='sub' style='margin:0;padding-left:18px;line-height:1.5'>" +
        "\x3cli>Copy-paste the 6 lines from \x3ca class='ext-link' href='https://gw2timer.com/' target='_blank' rel='noopener noreferrer'>GW2Timer.com &nearr;\x3c/a> (Pact Supply panel) or \x3ca class='ext-link' href='https://gw2timer.com/data/general.js' target='_blank' rel='noopener noreferrer'>gw2timer.com/data/general.js &nearr;\x3c/a>\x3c/li>" +
        "\x3cli>Paste a guildmate's \x3ccode>PSNA1|...\x3c/code> Share Code or Discord summary\x3c/li>" +
        "\x3cli>Paste lines like \x3ccode>Mehem: Recipe: Bowl of Sweet and Spicy Butternut Squash Soup\x3c/code>\x3c/li>\x3c/ul>" +
        "\x3ctextarea id='psnaSmartImportArea' rows='8' placeholder='Paste GW2Timer text, general.js snippet, Discord list, or PSNA1|... code here...' style='width:100%;background:var(--bg-obsidian);border:1px solid var(--border-subtle);border-radius:8px;padding:9px;font-family:monospace;font-size:0.78rem'>\x3c/textarea>" +
        "\x3cdiv style='display:flex;justify-content:flex-end;gap:8px'>" +
        "\x3cbutton type='button' class='btn' data-action='close-modal'>Cancel\x3c/button>" +
        "\x3cbutton type='button' class='btn btn-gold' data-action='psna-confirm-smart-import'>Parse &amp; Import to Up Today\x3c/button>" +
        "\x3c/div>\x3c/div>");
    }

    function openPsnaRelayConfigModal() {
      var curUrl = state.psna.spottedFeedUrl || "";
      var gasSnippet = [
        "function doGet() {",
        "  var cache = CacheService.getScriptCache();",
        "  var cached = cache.get('gw2timer_general_js');",
        "  if (!cached) {",
        "    cached = UrlFetchApp.fetch('https://gw2timer.com/data/general.js', { muteHttpExceptions: true }).getContentText();",
        "    cache.put('gw2timer_general_js', cached, 60);",
        "  }",
        "  return ContentService",
        "    .createTextOutput(JSON.stringify({ source: 'GW2Timer Auto-Relay', fetchedAt: new Date().toISOString(), raw: cached }))",
        "    .setMimeType(ContentService.MimeType.JSON);",
        "}"
      ].join("\n");
      openModal("Automatic GW2Timer Live Sync Relay (Zero Pasting for All Visitors)",
        "\x3cdiv style='display:flex;flex-direction:column;gap:10px'>" +
        "\x3cdiv class='sub'>Why a relay? \x3ccode>gw2timer.com\x3c/code> blocks direct cross-origin browser \x3ccode>fetch()\x3c/code> (CORS), and neither ArenaNet's API nor \x3ccode>gw2efficiency.com\x3c/code> publishes daily PSNA vendor stock. Deploy the 11-line Google Apps Script below once, paste its \x3ccode>/exec\x3c/code> URL here, and export your Google Sites Bundle — \x3cstrong style='color:var(--emerald-bright)'>every visitor then gets 100% automatic 60-second GW2Timer syncing with zero manual pasting\x3c/strong>.\x3c/div>" +
        "\x3cdiv>\x3clabel class='sub' style='display:block;margin-bottom:4px'>HTTPS Auto-Sync Relay URL (saved in your browser &amp; packed into Google Sites Bundle exports):\x3c/label>" +
        "\x3cinput type='url' class='input' id='psnaFeedUrlInput' value='" + escapeHtml(curUrl) + "' placeholder='https://script.google.com/macros/s/.../exec' style='width:100%'/>\x3c/div>" +
        "\x3cdiv>\x3cdiv style='display:flex;justify-content:space-between;align-items:center;margin-bottom:4px'>\x3cstrong style='color:var(--gold-bright);font-size:0.82rem'>11-Line Google Apps Script Relay (60s Server Cache • Deploy &rarr; Web App &rarr; Anyone):\x3c/strong>" +
        "\x3cbutton type='button' class='btn' style='min-height:26px;padding:2px 8px;font-size:0.72rem' data-action='psna-copy-gas-snippet'>Copy Script\x3c/button>\x3c/div>" +
        "\x3ctextarea id='psnaGasSnippetArea' rows='10' readonly style='width:100%;background:var(--bg-obsidian);border:1px solid var(--border-subtle);border-radius:8px;padding:8px;font-family:monospace;font-size:0.75rem'>" + escapeHtml(gasSnippet) + "\x3c/textarea>\x3c/div>" +
        "\x3cdiv style='display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap'>" +
        "\x3cbutton type='button' class='btn btn-crimson' data-action='psna-clear-feed-url'>Clear Custom URL\x3c/button>" +
        "\x3cdiv style='display:flex;gap:8px'>\x3cbutton type='button' class='btn' data-action='close-modal'>Cancel\x3c/button>" +
        "\x3cbutton type='button' class='btn btn-gold' data-action='psna-save-feed-url'>Save &amp; Auto-Sync Now\x3c/button>\x3c/div>" +
        "\x3c/div>\x3c/div>");
    }

