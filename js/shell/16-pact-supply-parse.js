/* ============================================================================
   Tylex' GW2 App Depository - shell part 16 of 44: pact-supply-parse
   Pact Supply: date and reset helpers, wiki schedule sync and parsing.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 7155-7793.
   ============================================================================ */
    /* Live GW2 Wiki Pact Supply Network Agent (PSNA) Sync Engine & Improved Daily Route UI */
    var PSNA_MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
    var PSNA_WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    var PSNA_MAPPING_MAT_ID = 72500;

    function getUtcDateKeyFromDate(d) {
      return d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0") + "-" + String(d.getUTCDate()).padStart(2, "0");
    }

    function getPsnaActiveLocationDate() {
      /* Agent locations move daily at 08:00 UTC -> active PSNA day is UTC minus 8 hours */
      return new Date(Date.now() - (8 * 3600000));
    }

    function getPsnaDailyResetKey() {
      /* Daily 1-per-agent purchase limit & offered recipes reset at 00:00 UTC */
      return getUtcDateKeyFromDate(new Date());
    }

    function getPsnaVisitedMapToday() {
      var todayKey = getPsnaDailyResetKey();
      var store = state.psna.visitedStore;
      if (!store || store.dayKey !== todayKey || !store.agents || typeof store.agents !== "object") {
        state.psna.visitedStore = { dayKey: todayKey, agents: {} };
        SafeStore.set("tylex_psna_visited_v1", JSON.stringify(state.psna.visitedStore));
      }
      return state.psna.visitedStore.agents;
    }

    function setPsnaAgentVisited(agentIdx, isDone) {
      var map = getPsnaVisitedMapToday();
      map[String(agentIdx)] = Boolean(isDone);
      SafeStore.set("tylex_psna_visited_v1", JSON.stringify(state.psna.visitedStore));
    }

    function getMsUntilUtcHour(targetHourUtc) {
      var now = new Date();
      var nextMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), targetHourUtc, 0, 0, 0);
      if (now.getTime() >= nextMs) nextMs += 86400000;
      return Math.max(0, nextMs - now.getTime());
    }

    function formatCountdownHms(ms) {
      var totalSec = Math.max(0, Math.floor(ms / 1000));
      var h = Math.floor(totalSec / 3600);
      var m = Math.floor((totalSec % 3600) / 60);
      var s = totalSec % 60;
      return String(h).padStart(2, "0") + "h " + String(m).padStart(2, "0") + "m " + String(s).padStart(2, "0") + "s";
    }

    function formatUtcHourInLocal(targetHourUtc) {
      var now = new Date();
      var d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), targetHourUtc, 0, 0, 0));
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }

    function parseWikiDateString(rawText) {
      var clean = String(rawText || "").replace(/\s+/g, " ").trim();
      var m = clean.match(/^(\d{4})\s+([A-Za-z]{3,9})\s+(\d{1,2})$/);
      if (!m) return null;
      var yr = Number(m[1]);
      var monKey = m[2].slice(0, 3).toLowerCase();
      var day = Number(m[3]);
      if (!Object.prototype.hasOwnProperty.call(PSNA_MONTHS, monKey)) return null;
      var monIdx = PSNA_MONTHS[monKey];
      var d = new Date(Date.UTC(yr, monIdx, day, 12, 0, 0));
      return {
        key: yr + "-" + String(monIdx + 1).padStart(2, "0") + "-" + String(day).padStart(2, "0"),
        label: clean,
        weekday: d.getUTCDay(),
        weekdayName: PSNA_WEEKDAYS[d.getUTCDay()] || ""
      };
    }

    function sanitizeWikiHref(href) {
      var raw = String(href || "").trim();
      if (!raw) return "";
      if (raw.indexOf("/wiki/") === 0) return "https://wiki.guildwars2.com" + raw;
      try {
        var u = new URL(raw);
        if (u.protocol === "https:" && u.hostname === "wiki.guildwars2.com") return u.href;
      } catch (e) {}
      return "";
    }

    function normalizeMatchTokens(str) {
      return String(str || "")
        .toLowerCase()
        .replace(/['’]/g, "")
        .replace(/\bwaypoint\b/g, "")
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    }

    function encodeGw2ChatLink(typeStr, idVal) {
      var typeMap = { item: 2, text: 3, map: 4, skill: 6, trait: 7, recipe: 9, skin: 10, outfit: 11 };
      var header = typeMap[String(typeStr || "").trim().toLowerCase()] || 0;
      var num = Number(idVal);
      if (!header || !Number.isFinite(num) || 0 >= num) return "";
      var bytes = [];
      var n = Math.floor(num);
      while (n > 0) {
        bytes.push(n & 255);
        n = Math.floor(n / 256);
      }
      while (4 > bytes.length || (bytes.length % 2) !== 0) bytes.push(0);
      if (header === 2) bytes.unshift(1);
      bytes.unshift(header);
      var bin = "";
      for (var i = 0; bytes.length > i; i += 1) bin += String.fromCharCode(bytes[i]);
      try { return "[&" + btoa(bin) + "]"; } catch (e) { return ""; }
    }

    function hydrateAndCleanWikiDom(doc) {
      /* 1. Decode GW2 Wiki Game link elements from data-type/data-id before stripping scripts */
      var links = Array.from(doc.querySelectorAll("[data-type][data-id]"));
      for (var li = 0; links.length > li; li += 1) {
        var el = links[li];
        var existing = String(el.textContent || "");
        if (existing.indexOf("[&") !== -1) continue;
        var code = encodeGw2ChatLink(el.getAttribute("data-type"), el.getAttribute("data-id"));
        if (code) el.textContent = code;
      }
      /* 2. Remove all script, style, noscript, and Wiki edit-section chrome so raw JS never leaks into textContent */
      var junk = Array.from(doc.querySelectorAll("script, style, noscript, .mw-editsection, .sortkey, [style*=\"display:none\"], [style*=\"display: none\"]"));
      for (var ji = 0; junk.length > ji; ji += 1) junk[ji].remove();
    }

    function parsePsnaWikiDocument(rawHtml) {
      var parser = new DOMParser();
      var doc = parser.parseFromString(String(rawHtml || ""), "text/html");
      hydrateAndCleanWikiDom(doc);
      var tables = Array.from(doc.querySelectorAll("table"));
      var locTable = null;
      for (var ti = 0; tables.length > ti; ti += 1) {
        var txt = (tables[ti].textContent || "").toLowerCase();
        if (txt.indexOf("maguuma wastes") !== -1 && txt.indexOf("mehem the traveled") !== -1) {
          locTable = tables[ti];
          break;
        }
      }
      if (!locTable) throw new Error("Could not find Locations table on GW2 Wiki PSNA page.");

      var regions = [];
      var agents = [];
      var scheduleRows = [];
      var trList = Array.from(locTable.querySelectorAll("tr"));

      for (var ri = 0; trList.length > ri; ri += 1) {
        var cells = Array.from(trList[ri].querySelectorAll("th, td"));
        if (2 > cells.length) continue;
        var c0 = String(cells[0].textContent || "").replace(/\s+/g, " ").trim();
        var c0Low = c0.toLowerCase();

        if (c0Low === "date" && cells.length >= 7) {
          regions = cells.slice(1, 7).map(function (c) { return String(c.textContent || "").replace(/\s+/g, " ").trim(); });
          continue;
        }
        if ((c0Low.indexOf("npc") !== -1) && cells.length >= 7) {
          agents = cells.slice(1, 7).map(function (c, idx) {
            var aEl = c.querySelector("a");
            return {
              index: idx,
              name: String(c.textContent || "").replace(/\s+/g, " ").trim(),
              region: regions[idx] || ("Region " + (idx + 1)),
              wikiUrl: sanitizeWikiHref(aEl ? aEl.getAttribute("href") : "") || buildWikiPageUrl("Pact_Supply_Network_Agent")
            };
          });
          continue;
        }

        var parsedDate = parseWikiDateString(c0);
        if (parsedDate && cells.length >= 7) {
          var rowLocs = cells.slice(1, 7).map(function (c) {
            var aEl = c.querySelector("a");
            var cellTxt = String(c.textContent || "").replace(/\s+/g, " ").trim();
            var clMatch = cellTxt.match(/\[\&[A-Za-z0-9+/=]+\]/);
            return {
              location: cellTxt.replace(/\[\&[A-Za-z0-9+/=]+\]/g, "").replace(/\s+/g, " ").trim(),
              wikiUrl: sanitizeWikiHref(aEl ? aEl.getAttribute("href") : ""),
              wikiRowChatlink: clMatch ? clMatch[0] : ""
            };
          });
          scheduleRows.push({
            dateKey: parsedDate.key,
            dateLabel: parsedDate.label,
            weekday: parsedDate.weekday,
            weekdayName: parsedDate.weekdayName,
            wikiHighlighted: false,
            locations: rowLocs
          });
          continue;
        }

        /* Active arrow chatlink row immediately after today's date row */
        var rowTxtAll = String(trList[ri].textContent || "");
        if (rowTxtAll.indexOf("[&") !== -1 && scheduleRows.length > 0 && cells.length >= 7) {
          var prevRow = scheduleRows[scheduleRows.length - 1];
          prevRow.wikiHighlighted = true;
          for (var ci = 0; 6 > ci; ci += 1) {
            var clm = String(cells[ci + 1].textContent || "").match(/\[\&[A-Za-z0-9+/=]+\]/);
            if (clm && prevRow.locations[ci]) prevRow.locations[ci].wikiRowChatlink = clm[0];
          }
        }
      }

      /* Parse detailed turn-by-turn directions & waypoint chatlinks from each of the 6 Agent sections */
      var agentDirections = Object.create(null);
      var allHeadings = Array.from(doc.querySelectorAll("h2, h3, h4"));

      agents.forEach(function (ag) {
        var entries = [];
        var agLow = ag.name.toLowerCase();
        var startHeading = null;
        for (var hi = 0; allHeadings.length > hi; hi += 1) {
          var hTxt = String(allHeadings[hi].textContent || "").replace(/\[edit\]/gi, "").replace(/\s+/g, " ").trim().toLowerCase();
          if (hTxt === agLow || hTxt.indexOf(agLow) !== -1) {
            startHeading = allHeadings[hi];
            break;
          }
        }
        if (!startHeading) {
          agentDirections[ag.index] = entries;
          return;
        }

        /* MediaWiki wraps headings inside .mw-heading divs on newer skins; step from wrapper if present */
        var cursor = (startHeading.parentElement && startHeading.parentElement.classList && startHeading.parentElement.classList.contains("mw-heading"))
          ? startHeading.parentElement.nextElementSibling
          : startHeading.nextElementSibling;
        var currentZone = "";
        var currentZoneWp = "";
        var currentZoneWpName = "";

        while (cursor) {
          var tag = String(cursor.tagName || "").toUpperCase();
          if (tag === "H2" || tag === "H3" || (cursor.classList && cursor.classList.contains("mw-heading") && cursor.querySelector("h2, h3"))) {
            break;
          }
          if (tag === "H4" || (cursor.classList && cursor.classList.contains("mw-heading") && cursor.querySelector("h4"))) {
            var h4Txt = String(cursor.textContent || "").replace(/\[edit\]/gi, "").replace(/\s+/g, " ").trim();
            if (h4Txt && h4Txt.toLowerCase() !== ag.region.toLowerCase()) {
              var h4Wps = h4Txt.match(/\[\&[A-Za-z0-9+/=]+\]/g) || [];
              var h4WpNm = h4Txt.match(/([A-Z][A-Za-z0-9'’\-\s]{2,42}Waypoint)/);
              currentZone = h4Txt.replace(/[—–-].*$/, "").trim();
              currentZoneWp = h4Wps[0] || "";
              currentZoneWpName = h4WpNm ? h4WpNm[1].trim() : "";
            }
            cursor = cursor.nextElementSibling;
            continue;
          }
          var nodes = [];
          if (tag === "DL" || tag === "UL") {
            nodes = Array.from(cursor.querySelectorAll("dt, dd, li"));
          } else {
            nodes = [cursor];
          }
          for (var ni = 0; nodes.length > ni; ni += 1) {
            var nd = nodes[ni];
            var nTag = String(nd.tagName || "").toUpperCase();
            if (nTag === "DD" && nd.querySelector("dl, ul")) {
              /* Skip wrapper DD when its child DT/DD/LI nodes are already in nodes list */
              continue;
            }
            var rawLine = String(nd.textContent || "").replace(/\s+/g, " ").trim();
            if (!rawLine) continue;
            var wpCodes = rawLine.match(/\[\&[A-Za-z0-9+/=]+\]/g) || [];
            var wpNameM = rawLine.match(/([A-Z][A-Za-z0-9'’\-\s]{2,42}Waypoint)/);

            if (nTag === "DT" || (nTag === "P" && 44 >= rawLine.length && wpCodes.length === 0)) {
              if (rawLine.toLowerCase() !== ag.region.toLowerCase()) {
                currentZone = rawLine.replace(/[—–].*$/, "").trim();
                currentZoneWp = wpCodes[0] || "";
                currentZoneWpName = wpNameM ? wpNameM[1].trim() : "";
                if (wpCodes.length > 0) {
                  entries.push({
                    zone: currentZone,
                    text: rawLine,
                    chatlink: wpCodes[0],
                    altChatlink: wpCodes[1] || "",
                    waypointName: currentZoneWpName
                  });
                }
              }
            } else if (nTag === "DD" || nTag === "LI" || nTag === "P") {
              var hasNestedList = nTag === "LI" && Boolean(nd.querySelector("ul, dl"));
              var extraNotes = [];
              if (hasNestedList) {
                var ownClone = nd.cloneNode(true);
                var subLis = Array.from(ownClone.querySelectorAll("ul > li, dl > dd"));
                for (var si = 0; subLis.length > si; si += 1) {
                  var sTxt = String(subLis[si].textContent || "").replace(/\s+/g, " ").trim();
                  if (sTxt && sTxt.toLowerCase().indexOf("possible location") !== -1) extraNotes.push(sTxt);
                }
                Array.from(ownClone.querySelectorAll("ul, dl")).forEach(function (u) { u.remove(); });
                rawLine = String(ownClone.textContent || "").replace(/\s+/g, " ").trim();
                wpCodes = rawLine.match(/\[\&[A-Za-z0-9+/=]+\]/g) || [];
                wpNameM = rawLine.match(/([A-Z][A-Za-z0-9'’\-\s]{2,42}Waypoint)/);
                if (rawLine && rawLine.toLowerCase() !== ag.region.toLowerCase()) {
                  currentZone = rawLine.replace(/[—–].*$/, "").trim();
                  if (wpCodes[0]) currentZoneWp = wpCodes[0];
                  if (wpNameM && wpNameM[1]) currentZoneWpName = wpNameM[1].trim();
                }
              }
              if (!rawLine) continue;
              var combinedText = extraNotes.length ? (rawLine + " • " + extraNotes.join(" • ")) : rawLine;
              entries.push({
                zone: currentZone,
                text: combinedText,
                chatlink: wpCodes[0] || currentZoneWp || "",
                altChatlink: wpCodes[1] || "",
                waypointName: (wpNameM ? wpNameM[1].trim() : "") || currentZoneWpName
              });
            }
          }
          cursor = cursor.nextElementSibling;
        }
        agentDirections[ag.index] = entries;
      });

      /* Enrich every schedule cell with matched Zone, Walking Directions, and Waypoint Chat Link */
      scheduleRows.forEach(function (row) {
        row.locations.forEach(function (cell, agIdx) {
          var list = agentDirections[agIdx] || [];
          var normLoc = normalizeMatchTokens(cell.location);
          var best = null;
          var bestScore = 0;

          for (var ei = 0; list.length > ei; ei += 1) {
            var ent = list[ei];
            var normText = normalizeMatchTokens(ent.text);
            var score = 0;
            if (normLoc && normText.indexOf(normLoc) !== -1) {
              score = 100 + normLoc.length;
              if (ent.chatlink) score += 20;
            } else if (normLoc) {
              var words = normLoc.split(" ").filter(function (w) { return w.length >= 3; });
              var hits = 0;
              for (var wi = 0; words.length > wi; wi += 1) {
                if (normText.indexOf(words[wi]) !== -1) hits += 1;
              }
              if (words.length > 0 && hits === words.length) {
                score = 60 + hits * 10 + (ent.chatlink ? 15 : 0);
              }
            }
            if (score > bestScore) {
              bestScore = score;
              best = ent;
            }
          }

          if (best) {
            cell.zone = best.zone || "";
            cell.directions = best.text || "";
            cell.waypointName = best.waypointName || "";
            cell.waypointChatlink = best.chatlink || cell.wikiRowChatlink || "";
            cell.altChatlink = (cell.wikiRowChatlink && cell.wikiRowChatlink !== cell.waypointChatlink)
              ? cell.wikiRowChatlink
              : (best.altChatlink || "");
          } else {
            cell.zone = "";
            cell.directions = "";
            cell.waypointName = "";
            cell.waypointChatlink = cell.wikiRowChatlink || "";
            cell.altChatlink = "";
          }
        });
      });

      /* Parse the Recipes Pool table from the Items Offered section (Karma is rendered as an image icon on GW2 Wiki, NOT text) */
      var recipes = [];
      var seenRecKeys = Object.create(null);
      for (var t2 = 0; tables.length > t2; t2 += 1) {
        if (tables[t2] === locTable) continue;
        var tTxt = (tables[t2].textContent || "").toLowerCase();
        if (tTxt.indexOf("recipe:") === -1) continue;
        var rRows = Array.from(tables[t2].querySelectorAll("tr"));
        var curTier = "Crafting Recipe";
        for (var rr = 0; rRows.length > rr; rr += 1) {
          if (rRows[rr].querySelector("table")) continue;
          var rCells = Array.from(rRows[rr].children).filter(function (ch) {
            var tn = String(ch.tagName || "").toUpperCase();
            return tn === "TH" || tn === "TD";
          });
          if (rCells.length === 1) {
            var headTxt = String(rCells[0].textContent || "").replace(/\s+/g, " ").trim();
            if (headTxt.toLowerCase().indexOf("recipes") !== -1) curTier = headTxt;
            continue;
          }
          if (3 > rCells.length) continue;

          var rLinks = Array.from(rCells[0].querySelectorAll("a"));
          var rLinkEl = null;
          for (var rli = 0; rLinks.length > rli; rli += 1) {
            var rHref = String(rLinks[rli].getAttribute("href") || "");
            var rTit = String(rLinks[rli].getAttribute("title") || "");
            if (rHref.indexOf("File:") === -1 && rTit.indexOf("File:") !== 0) { rLinkEl = rLinks[rli]; break; }
          }
          if (!rLinkEl && rLinks.length > 0) rLinkEl = rLinks[rLinks.length - 1];

          var rawName = rLinkEl
            ? String(rLinkEl.textContent || rLinkEl.getAttribute("title") || "").replace(/\s+/g, " ").trim()
            : String(rCells[0].textContent || "").replace(/\s+/g, " ").trim();
          var recPos = rawName.toLowerCase().indexOf("recipe:");
          if (recPos === -1) {
            rawName = String(rCells[0].textContent || "").replace(/\s+/g, " ").trim();
            recPos = rawName.toLowerCase().indexOf("recipe:");
          }
          if (recPos === -1) continue;
          var rName = rawName.slice(recPos).trim();
          if (rName.toLowerCase().indexOf("random recipe") !== -1) continue;

          /* Extract Karma cost from Cost cell (index 3 or any cell with Karma icon / 12,600-50,400 number) */
          var costCell = rCells[3] || rCells[rCells.length - 1];
          for (var cci = 1; rCells.length > cci; cci += 1) {
            if (rCells[cci].querySelector('a[title="Karma"], img[alt*="Karma"]')) { costCell = rCells[cci]; break; }
          }
          var rCostRaw = costCell ? String(costCell.textContent || "").replace(/\s+/g, " ").trim() : "";
          var karmaNumMatch = rCostRaw.replace(/,/g, "").match(/(\d{4,6})/);
          var karmaNum = karmaNumMatch ? Number(karmaNumMatch[1]) : 25200;
          var rCostDisplay = karmaNum.toLocaleString() + " Karma";

          /* Rarity cell (index 2 on standard 5-col table) */
          var rarRaw = rCells[2] ? String(rCells[2].textContent || "").replace(/\s+/g, " ").trim() : "";
          var rarityClean = rarRaw.replace(/^[A-H](?=[A-Z])/, "");
          if (!rarityClean) {
            var tierLow = curTier.toLowerCase();
            if (tierLow.indexOf("fine") !== -1) rarityClean = "Fine";
            else if (tierLow.indexOf("masterwork") !== -1) rarityClean = "Masterwork";
            else if (tierLow.indexOf("rare") !== -1) rarityClean = "Rare";
            else if (tierLow.indexOf("exotic") !== -1) rarityClean = "Exotic";
            else rarityClean = curTier;
          }

          /* Binding & TP data-ids (check last cell + full row) */
          var tpCell = rCells[4] || rCells[rCells.length - 1];
          var rBound = tpCell ? String(tpCell.textContent || "").replace(/\s+/g, " ").trim() : "";
          var rowFullLow = String(rRows[rr].textContent || "").toLowerCase();
          var isAcctBound = rBound.toLowerCase().indexOf("account bound") !== -1 || rowFullLow.indexOf("account bound") !== -1;

          var candIds = [];
          var idNodes = Array.from(rRows[rr].querySelectorAll("[data-id], [data-tp-id], [data-item-id]"));
          for (var idi = 0; idNodes.length > idi; idi += 1) {
            var rawAttr = String(
              idNodes[idi].getAttribute("data-id") ||
              idNodes[idi].getAttribute("data-tp-id") ||
              idNodes[idi].getAttribute("data-item-id") ||
              ""
            );
            var nums = rawAttr.match(/\d+/g) || [];
            for (var nmi = 0; nums.length > nmi; nmi += 1) {
              var nVal = Number(nums[nmi]);
              if (Number.isFinite(nVal) && nVal > 0 && candIds.indexOf(nVal) === -1) candIds.push(nVal);
            }
          }
          var itemId = candIds.length === 1 ? candIds[0] : 0;
          var wikiTitle = rLinkEl && rLinkEl.getAttribute("title") ? String(rLinkEl.getAttribute("title")).trim() : rName;
          var dedupeKey = rName.toLowerCase() + "|" + rarityClean.toLowerCase();
          if (seenRecKeys[dedupeKey]) continue;
          seenRecKeys[dedupeKey] = true;

          recipes.push({
            name: rName,
            wikiTitle: wikiTitle,
            itemId: itemId,
            candidateIds: candIds,
            tier: curTier,
            rarity: rarityClean,
            cost: rCostDisplay,
            karmaCost: karmaNum,
            accountBound: isAcctBound,
            wikiUrl: sanitizeWikiHref(rLinkEl ? rLinkEl.getAttribute("href") : "") || buildWikiPageUrl(wikiTitle)
          });
        }
      }

      return {
        agents: agents,
        scheduleRows: scheduleRows,
        recipes: recipes
      };
    }

    function syncWikiPsnaData(manualTrigger) {
      var ps = state.psna;
      if (ps.loading) return Promise.resolve();
      ps.loading = true;
      ps.error = "";
      if (state.viewMode === "psna-page") renderMainStage();

      /* Read the wiki's cached render first (fast). Only purge the wiki cache when that render
         predates the latest PSNA reset (00:00 / 08:00 UTC) or the user pressed Sync, then re-read
         with a longer timeout because a fresh wiki render takes roughly 9-14 seconds. */
      function fetchPsnaParse(timeoutMs) {
        return fetchWithTimeout(
          WIKI_API + "?action=parse&page=Pact_Supply_Network_Agent&prop=text&format=json&formatversion=2&origin=*&_t=" + Date.now(),
          { cache: "no-store" },
          timeoutMs
        ).then(function (r) {
          if (!r.ok) throw new Error("GW2 Wiki HTTP " + r.status);
          return r.json();
        });
      }

      function isPsnaWikiRenderStale(parseJson) {
        var html = parseJson && parseJson.parse ? String(parseJson.parse.text || "") : "";
        var m = html.match(/Cached time:\s*(\d{14})/);
        if (!m) return false;
        var s = m[1];
        var cachedMs = Date.UTC(
          Number(s.slice(0, 4)), Number(s.slice(4, 6)) - 1, Number(s.slice(6, 8)),
          Number(s.slice(8, 10)), Number(s.slice(10, 12)), Number(s.slice(12, 14))
        );
        var now = new Date();
        var midnightUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
        var lastResetMs = now.getUTCHours() >= 8 ? midnightUtc + (8 * 3600000) : midnightUtc;
        return lastResetMs > cachedMs;
      }

      function purgePsnaWikiCache() {
        var fc = window.TylexFreshCache;
        if (fc && typeof fc.guardedWikiPurge === "function") {
          return Promise.resolve(fc.guardedWikiPurge(WIKI_API, "Pact_Supply_Network_Agent", { timeoutMs: 7000 }))
            .then(function (res) { return !(res && res.reason === "cooldown-active"); })
            .catch(function () { return true; });
        }
        return fetchWithTimeout(
          WIKI_API + "?action=purge&titles=Pact_Supply_Network_Agent&format=json&origin=*",
          { method: "POST" },
          7000
        ).then(function () { return true; }).catch(function () { return true; });
      }

      var pParse = fetchPsnaParse(10500).then(function (firstJson) {
        if (!manualTrigger && !isPsnaWikiRenderStale(firstJson)) return firstJson;
        return purgePsnaWikiCache().then(function (attempted) {
          if (!attempted) return firstJson;
          return fetchPsnaParse(25000).catch(function () { return firstJson; });
        });
      });

      var pRev = fetchWithTimeout(
        WIKI_API + "?action=query&prop=revisions&titles=Pact_Supply_Network_Agent&rvprop=timestamp&format=json&formatversion=2&origin=*",
        {},
        8500
      ).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });

      return Promise.all([pParse, pRev]).then(function (res) {
        var parseJson = res[0], revJson = res[1];
        var rawHtml = parseJson && parseJson.parse ? parseJson.parse.text : "";
        if (!rawHtml) throw new Error("GW2 Wiki returned empty Pact Supply HTML.");
        var parsedData = parsePsnaWikiDocument(rawHtml);
        if (!parsedData.agents.length || !parsedData.scheduleRows.length) {
          throw new Error("Could not extract 6 agents and schedule from GW2 Wiki.");
        }

        var revTs = "";
        try {
          var pg = revJson && revJson.query && Array.isArray(revJson.query.pages) ? revJson.query.pages[0] : null;
          if (pg && Array.isArray(pg.revisions) && pg.revisions[0] && pg.revisions[0].timestamp) {
            revTs = String(pg.revisions[0].timestamp).replace("T", " ").replace("Z", " UTC");
          }
        } catch (e) {}

        ps.data = parsedData;
        ps.wikiRevisionTs = revTs;
        ps.lastFetched = new Date().toLocaleTimeString();
        ps.lastFetchedAt = Date.now();
        ps.loading = false;
        ps.error = "";

        savePsnaCacheDb({
          data: parsedData,
          wikiRevisionTs: revTs,
          savedAt: Date.now()
        });
        syncTylexFreshCacheForPsna(parsedData, revTs, manualTrigger);
        if (state.viewMode === "psna-page") renderMainStage();
        hydratePsnaRecipesLive();
        syncPsnaSpottedFeeds(false);
        if (manualTrigger) showToast("Synced live GW2 Wiki Pact Supply Network Agents!");
      }).catch(function (err) {
        ps.loading = false;
        ps.error = "Unable to sync live GW2 Wiki Pact Supply page (" + String(err && err.message ? err.message : err) + ").";
        if (state.viewMode === "psna-page") renderMainStage();
        if (manualTrigger) showToast(ps.error);
      });
    }

    function syncTylexFreshCacheForPsna(parsedData, revTs, manualTrigger) {
  if (!window.TylexFreshCache) return null;
  window.TylexFreshCache.invalidateByResetMode("00utc");
  window.TylexFreshCache.invalidateByResetMode("08utc");
  window.TylexFreshCache.set("psna_offerings_current", {
    scheduleRows: parsedData && parsedData.scheduleRows ? parsedData.scheduleRows : [],
    wikiRevisionTs: revTs || ""
  }, { domain: "psna-offerings", resetMode: "00utc", source: manualTrigger ? "wiki-manual" : "wiki-sync" });
  window.TylexFreshCache.set("psna_locations_current", {
    agents: parsedData && parsedData.agents ? parsedData.agents : [],
    wikiRevisionTs: revTs || ""
  }, { domain: "psna-locations", resetMode: "08utc", source: manualTrigger ? "wiki-manual" : "wiki-sync" });
  return window.TylexFreshCache.getFreshnessSnapshot();
}

function getTylexAiFreshnessContext() {
  if (!window.TylexFreshCache || typeof window.TylexFreshCache.getFreshnessSnapshot !== "function") return null;
  window.TylexFreshCache.invalidateByResetMode("00utc");
  window.TylexFreshCache.invalidateByResetMode("08utc");
  return window.TylexFreshCache.getFreshnessSnapshot();
}

function resolvePsnaRowForDate(scheduleRows, targetDateObj) {
      if (!Array.isArray(scheduleRows) || scheduleRows.length === 0) return null;
      var targetKey = getUtcDateKeyFromDate(targetDateObj);
      for (var i = 0; scheduleRows.length > i; i += 1) {
        if (scheduleRows[i].dateKey === targetKey) return scheduleRows[i];
      }
      /* Fallback to strict 7-day weekday cycle if Wiki date window is ahead/behind */
      var wd = targetDateObj.getUTCDay();
      for (var j = 0; scheduleRows.length > j; j += 1) {
        if (scheduleRows[j].weekday === wd) return scheduleRows[j];
      }
      return scheduleRows[0];
    }

    function countAccountMappingMaterials() {
      var total = 0;
      (state.bankItems || []).forEach(function (s) { if (s && Number(s.id) === PSNA_MAPPING_MAT_ID) total += Number(s.count || 1); });
      (state.characterInventories || []).forEach(function (ch) {
        (ch.bags || []).forEach(function (bg) {
          (bg && bg.inventory ? bg.inventory : []).forEach(function (it) {
            if (it && Number(it.id) === PSNA_MAPPING_MAT_ID) total += Number(it.count || 1);
          });
        });
      });
      return total;
    }

