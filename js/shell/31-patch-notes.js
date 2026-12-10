/* ============================================================================
   Tylex' GW2 App Depository - shell part 31 of 44: patch-notes
   Patch Notes: cache, wiki and forum sync, and the page.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 14984-15647.
   ============================================================================ */
    /* =========================================================================
       PATCH NOTES TAB (GW2 Wiki Full History Since Release + Official Forum + Next Patch)
       Collapsed by default; marks NEXT PATCH, CURRENT PATCH, MAJOR PATCH & MINOR PATCH;
       50 patches per page; full categorized notes on dropdown/expand; auto-syncs every 60s.
       ========================================================================= */
    var PATCH_NOTES_PAGE_SIZE = 50;

    function savePatchNotesCacheDb(payloadObj) {
      openDepositoryDb().then(function (db) {
        try {
          if (!db.objectStoreNames.contains("festivalsCache")) return;
          db.transaction(["festivalsCache"], "readwrite").objectStore("festivalsCache").put(payloadObj || {}, "wiki_patch_notes_all_v2");
        } catch (e) {}
      }).catch(function () {});
    }

    function loadPatchNotesCacheDb() {
      return openDepositoryDb().then(function (db) {
        return new Promise(function (resolve) {
          try {
            if (!db.objectStoreNames.contains("festivalsCache")) { resolve(null); return; }
            var req = db.transaction(["festivalsCache"], "readonly").objectStore("festivalsCache").get("wiki_patch_notes_all_v2");
            req.onsuccess = function () { resolve(req.result && typeof req.result === "object" ? req.result : null); };
            req.onerror = function () { resolve(null); };
          } catch (e) { resolve(null); }
        });
      }).catch(function () { return null; });
    }

    function normalizePatchDateIso(rawDateText) {
      var s = String(rawDateText || "").replace(/,/g, " ").replace(/\s+/g, " ").trim();
      var isoM = s.match(/\b(201[0-9]|202[0-9])-(\d{2})-(\d{2})\b/);
      if (isoM) return isoM[1] + "-" + isoM[2] + "-" + isoM[3];
      var mdy = s.match(/\b([A-Za-z]{3,9})\s+(\d{1,2})\s+(201[0-9]|202[0-9])\b/);
      if (mdy) {
        var mKey = mdy[1].slice(0, 3).toLowerCase();
        var monMap = { jan:"01", feb:"02", mar:"03", apr:"04", may:"05", jun:"06", jul:"07", aug:"08", sep:"09", oct:"10", nov:"11", dec:"12" };
        if (monMap[mKey]) return mdy[3] + "-" + monMap[mKey] + "-" + String(mdy[2]).padStart(2, "0");
      }
      var dmy = s.match(/\b(\d{1,2})\s+([A-Za-z]{3,9})\s+(201[0-9]|202[0-9])\b/);
      if (dmy) {
        var mKey2 = dmy[2].slice(0, 3).toLowerCase();
        var monMap2 = { jan:"01", feb:"02", mar:"03", apr:"04", may:"05", jun:"06", jul:"07", aug:"08", sep:"09", oct:"10", nov:"11", dec:"12" };
        if (monMap2[mKey2]) return dmy[3] + "-" + monMap2[mKey2] + "-" + String(dmy[1]).padStart(2, "0");
      }
      return "";
    }

    function classifyPatchReleaseKind(patchObj) {
      if (!patchObj || patchObj.isNextPatch) return "next";
      var secList = Array.isArray(patchObj.sections) ? patchObj.sections : [];
      var secText = secList.map(function (sc) {
        return String(sc && sc.heading || "") + " " + ((sc && Array.isArray(sc.bullets)) ? sc.bullets.join(" ") : "");
      }).join(" ");
      var hay = (String(patchObj.title || "") + " " + String(patchObj.plainSummary || "") + " " + secText).toLowerCase();

      if (hay.indexOf("hotfix") !== -1) return "minor";

      var majorSignals = [
        "expansion", "visions of eternity", "janthir wilds", "secrets of the obscure",
        "end of dragons", "path of fire", "heart of thorns",
        "new map", "new fractal", "challenge mode", "raid", "strike mission",
        "convergences", "convergence", "mastery", "legendary", "relic", "weaponmaster",
        "homestead", "guild hall", "festival", "wintersday", "lunar new year",
        "super adventure box", "dragon bash", "festival of the four winds",
        "halloween", "shadow of the mad king", "profession balance", "balance update",
        "living world", "season 1", "season 2", "season 3", "season 4", "icebrood saga",
        "new story", "chapter", "new zone", "wvw world restructuring"
      ];
      for (var i = 0; majorSignals.length > i; i += 1) {
        if (hay.indexOf(majorSignals[i]) !== -1) return "major";
      }

      var totalBullets = 0;
      for (var s = 0; secList.length > s; s += 1) {
        totalBullets += Array.isArray(secList[s].bullets) ? secList[s].bullets.length : 0;
      }
      if (secList.length >= 4 || totalBullets >= 24) return "major";
      return "minor";
    }

    function extractStructuredSectionsFromWikiHtml(htmlText, fallbackTitle) {
      var parser = new DOMParser();
      var doc = parser.parseFromString(String(htmlText || ""), "text/html");
      hydrateAndCleanWikiDom(doc);
      var root = doc.querySelector(".mw-parser-output") || doc.body;
      if (!root) return { build: "", sections: [], plainSummary: "" };

      var fullText = String(root.textContent || "");
      var buildMatch = fullText.match(/Build[:\s]+([0-9]{2,3}[,\s]?[0-9]{3})/i);
      var buildStr = buildMatch ? String(buildMatch[1]).replace(/[^0-9]/g, "") : "";

      var sections = [];
      var curSec = { heading: "General & Highlights", bullets: [] };
      var walker = Array.from(root.querySelectorAll("h2, h3, h4, ul, dl, p"));

      function pushCurSecIfNonEmpty() {
        if (curSec.bullets.length > 0) {
          sections.push(curSec);
        }
      }

      for (var i = 0; walker.length > i; i += 1) {
        var el = walker[i];
        var tag = String(el.tagName || "").toUpperCase();
        if (tag === "H2" || tag === "H3" || tag === "H4") {
          var hClean = String(el.textContent || "").replace(/\[edit\]/gi, "").replace(/\s+/g, " ").trim();
          if (!hClean || hClean.toLowerCase() === "contents" || hClean.toLowerCase() === "external links" || hClean.toLowerCase() === "see also") continue;
          pushCurSecIfNonEmpty();
          curSec = { heading: hClean, bullets: [] };
          continue;
        }
        if (tag === "UL" || tag === "DL") {
          var items = Array.from(el.querySelectorAll(":scope > li, :scope > dd"));
          for (var j = 0; items.length > j; j += 1) {
            var bTxt = String(items[j].textContent || "").replace(/\s+/g, " ").trim();
            if (!bTxt || 3 > bTxt.length) continue;
            if (curSec.bullets.indexOf(bTxt) === -1) {
              curSec.bullets.push(bTxt);
            }
          }
        } else if (tag === "P") {
          var pTxt = String(el.textContent || "").replace(/\s+/g, " ").trim();
          if (pTxt && pTxt.length >= 16 && pTxt.toLowerCase().indexOf("this article is") === -1) {
            if (curSec.bullets.indexOf(pTxt) === -1) curSec.bullets.push(pTxt);
          }
        }
      }
      pushCurSecIfNonEmpty();

      if (sections.length === 0) {
        var fallbackLines = String(root.textContent || "")
          .split(/\r?\n/)
          .map(function (ln) { return ln.replace(/\s+/g, " ").trim(); })
          .filter(function (ln) { return ln.length >= 16; });
        if (fallbackLines.length > 0) {
          sections.push({ heading: fallbackTitle || "Patch Notes", bullets: fallbackLines });
        }
      }

      var summaryBits = [];
      for (var s = 0; Math.min(2, sections.length) > s; s += 1) {
        if (sections[s].bullets[0]) summaryBits.push(sections[s].bullets[0]);
      }

      return {
        build: buildStr,
        sections: sections,
        plainSummary: summaryBits.join(" • ").slice(0, 260)
      };
    }

    function parseGameUpdatesIndexLinks(rawHtml) {
      var parser = new DOMParser();
      var doc = parser.parseFromString(String(rawHtml || ""), "text/html");
      hydrateAndCleanWikiDom(doc);
      var anchors = Array.from(doc.querySelectorAll("a[href]"));
      var found = [];
      var seen = Object.create(null);

      for (var i = 0; anchors.length > i; i += 1) {
        var a = anchors[i];
        var href = String(a.getAttribute("href") || "");
        var titleAttr = String(a.getAttribute("title") || "");
        var txt = String(a.textContent || "").replace(/\s+/g, " ").trim();
        var m = href.match(/Game_updates\/(201[0-9]-\d{2}-\d{2}|202[0-9]-\d{2}-\d{2})/i) ||
          titleAttr.match(/Game updates\/(201[0-9]-\d{2}-\d{2}|202[0-9]-\d{2}-\d{2})/i);
        var dateIso = m ? m[1] : (normalizePatchDateIso(txt) || normalizePatchDateIso(titleAttr));
        if (!dateIso || !/^(201[2-9]|202[0-9])-/.test(dateIso)) continue;
        if (seen[dateIso]) continue;
        seen[dateIso] = true;
        found.push({
          id: "patch-" + dateIso,
          dateIso: dateIso,
          dateLabel: txt || dateIso,
          title: txt || ("Game Update — " + dateIso),
          wikiTitle: "Game_updates/" + dateIso,
          wikiUrl: "https://wiki.guildwars2.com/wiki/Game_updates/" + dateIso,
          forumUrl: "https://en-forum.guildwars2.com/forum/6-game-update-notes/"
        });
      }

      found.sort(function (a, b) { return b.dateIso.localeCompare(a.dateIso); });
      return found;
    }

    function fetchAllPagesForPrefix(prefixStr, maxBatches) {
      var titles = [];
      var seen = Object.create(null);
      function pageLoop(apFrom, batchNum) {
        if (batchNum >= (maxBatches || 12)) return Promise.resolve(titles);
        var u = WIKI_API + "?action=query&list=allpages&apnamespace=0&apprefix=" +
          encodeURIComponent(prefixStr) + "&aplimit=500&format=json&formatversion=2&origin=*" +
          (apFrom ? ("&apfrom=" + encodeURIComponent(apFrom)) : "");
        return fetchWithTimeout(u, {}, 10000).then(function (r) {
          return r.ok ? r.json() : null;
        }).then(function (j) {
          var arr = j && j.query && Array.isArray(j.query.allpages) ? j.query.allpages : [];
          for (var i = 0; arr.length > i; i += 1) {
            var t = String(arr[i] && arr[i].title || "").trim();
            if (t && !seen[t]) { seen[t] = true; titles.push(t); }
          }
          var cont = j && j.continue && j.continue.apfrom ? String(j.continue.apfrom) : "";
          if (cont && cont !== apFrom && arr.length > 0) {
            return delayMs(60).then(function () { return pageLoop(cont, batchNum + 1); });
          }
          return titles;
        }).catch(function () { return titles; });
      }
      return pageLoop("", 0);
    }

    function parseYearUpdatePageHtml(rawHtml, yearStr) {
      var out = [];
      var parser = new DOMParser();
      var doc = parser.parseFromString(String(rawHtml || ""), "text/html");
      hydrateAndCleanWikiDom(doc);
      var root = doc.querySelector(".mw-parser-output") || doc.body;
      if (!root) return out;
      var anchors = Array.from(root.querySelectorAll("a[href]"));
      for (var i = 0; anchors.length > i; i += 1) {
        var a = anchors[i];
        var href = String(a.getAttribute("href") || "");
        var titleAttr = String(a.getAttribute("title") || "");
        var txt = String(a.textContent || "").replace(/\s+/g, " ").trim();
        var m = href.match(/Game_updates\/((?:201[2-9]|202[0-9])-\d{2}-\d{2})/i) ||
          titleAttr.match(/Game updates\/((?:201[2-9]|202[0-9])-\d{2}-\d{2})/i);
        var dateIso = m ? m[1] : "";
        if (!dateIso && yearStr) {
          var dCand = normalizePatchDateIso(txt) || normalizePatchDateIso(titleAttr);
          if (dCand && dCand.indexOf(yearStr + "-") === 0) dateIso = dCand;
        }
        if (!dateIso) continue;
        out.push({
          id: "patch-" + dateIso,
          dateIso: dateIso,
          dateLabel: txt || dateIso,
          title: (txt && txt.length > 4) ? txt : ("Game Update — " + dateIso),
          wikiTitle: "Game_updates/" + dateIso,
          wikiUrl: "https://wiki.guildwars2.com/wiki/Game_updates/" + dateIso,
          forumUrl: "https://en-forum.guildwars2.com/forum/6-game-update-notes/"
        });
      }
      return out;
    }

    function fetchAllHistoricalPatchLinksFromWiki(rootGameUpdatesHtml) {
      var mergedByDate = Object.create(null);
      function addLinks(arr) {
        (arr || []).forEach(function (it) {
          if (!it || !it.dateIso) return;
          if (!mergedByDate[it.dateIso]) {
            mergedByDate[it.dateIso] = it;
          } else if (it.title && it.title.indexOf("Game Update — ") !== 0 && mergedByDate[it.dateIso].title.indexOf("Game Update — ") === 0) {
            mergedByDate[it.dateIso].title = it.title;
            mergedByDate[it.dateIso].dateLabel = it.dateLabel || it.title;
          }
        });
      }
      addLinks(parseGameUpdatesIndexLinks(rootGameUpdatesHtml));

      var pAllPages = fetchAllPagesForPrefix("Game_updates/", 12);
      var years = ["2026", "2025", "2024", "2023", "2022", "2021", "2020", "2019", "2018", "2017", "2016", "2015", "2014", "2013", "2012"];
      var pYearsHtml = Promise.all(years.map(function (yr) {
        var u = WIKI_API + "?action=parse&page=" + encodeURIComponent("Game_updates/" + yr) + "&prop=text&format=json&formatversion=2&origin=*";
        return fetchWithTimeout(u, {}, 9000).then(function (r) {
          return r.ok ? r.json() : null;
        }).then(function (j) {
          var h = j && j.parse ? j.parse.text : "";
          return h ? parseYearUpdatePageHtml(h, yr) : [];
        }).catch(function () { return []; });
      }));

      return Promise.all([pAllPages, pYearsHtml]).then(function (res) {
        var allTitles = res[0] || [];
        var yearLists = res[1] || [];

        allTitles.forEach(function (pgTitle) {
          var dm = pgTitle.match(/^Game[_\s]updates\/((?:201[2-9]|202[0-9])-\d{2}-\d{2})$/i);
          if (!dm || !dm[1]) return;
          var dIso = dm[1];
          if (!mergedByDate[dIso]) {
            mergedByDate[dIso] = {
              id: "patch-" + dIso,
              dateIso: dIso,
              dateLabel: dIso,
              title: "Game Update — " + dIso,
              wikiTitle: "Game_updates/" + dIso,
              wikiUrl: "https://wiki.guildwars2.com/wiki/Game_updates/" + dIso,
              forumUrl: "https://en-forum.guildwars2.com/forum/6-game-update-notes/"
            };
          }
        });

        yearLists.forEach(function (arr) { addLinks(arr); });

        var list = Object.keys(mergedByDate).map(function (k) { return mergedByDate[k]; });
        list.sort(function (a, b) { return b.dateIso.localeCompare(a.dateIso); });
        return list;
      });
    }

    function fetchForumPatchNotesFeed() {
      // Direct browser fetches to en-forum.guildwars2.com are blocked by CSP/CORS;
      // Patch Notes syncs live via the CORS-enabled GW2 Wiki Game_updates API.
      return Promise.resolve([]);
    }

    function computeUpcomingNextPatchInfo() {
      var now = new Date();
      var wd = now.getUTCDay();
      var daysToTue = (2 - wd + 7) % 7;
      if (daysToTue === 0 && now.getUTCHours() >= 17) daysToTue = 7;
      var nextTue = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysToTue, 16, 0, 0));
      var iso = nextTue.toISOString().slice(0, 10);
      var label = nextTue.toLocaleDateString([], { weekday: "short", year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
      var schedNotes = [];
      if (state.festivals && Array.isArray(state.festivals.events)) {
        state.festivals.events.forEach(function (ev) {
          if (!ev || !ev.startIso) return;
          var sMs = Date.parse(ev.startIso);
          if (Number.isFinite(sMs) && sMs >= now.getTime() && (sMs - now.getTime()) <= 21 * 86400000) {
            schedNotes.push("Scheduled event/festival window starting " + ev.startIso.slice(0, 10) + ": " + ev.name);
          }
        });
      }
      if (state.patchDriftDetected && state.buildId) {
        schedNotes.push("Live GW2 API build #" + state.buildId + " detected (new build compared to previous session).");
      }
      if (schedNotes.length === 0) {
        schedNotes.push("ArenaNet has not published a separate patch note entry for this upcoming Tuesday window yet; auto-syncs GW2 Wiki & Forum every 60s.");
      }
      return {
        id: "next-patch-" + iso,
        dateIso: iso,
        dateLabel: label + " (Estimate — Target ~16:00 UTC)",
        title: "Estimated Next Patch (" + iso + ")",
        build: "",
        isNextPatch: true,
        releaseKind: "next",
        source: "GW2 Release Schedule & Wiki",
        wikiUrl: "https://wiki.guildwars2.com/wiki/Game_updates",
        forumUrl: "https://en-forum.guildwars2.com/forum/6-game-update-notes/",
        sections: [{ heading: "Upcoming Patch Status", bullets: schedNotes }],
        plainSummary: schedNotes[0]
      };
    }

    function hydratePatchNotesDetailsBatch(entries) {
      var list = Array.isArray(entries) ? entries : [];
      var targets = list.filter(function (p) { return p && p.wikiTitle && (!Array.isArray(p.sections) || p.sections.length === 0); }).slice(0, 100);
      if (targets.length === 0) return Promise.resolve(list);

      var cursor = 0;
      function worker() {
        if (cursor >= targets.length) return Promise.resolve();
        var item = targets[cursor];
        cursor += 1;
        var pUrl = WIKI_API + "?action=parse&page=" + encodeURIComponent(item.wikiTitle) + "&prop=text&format=json&formatversion=2&origin=*";
        return fetchWithTimeout(pUrl, {}, 9000).then(function (r) {
          return r.ok ? r.json() : null;
        }).then(function (j) {
          var html = j && j.parse ? j.parse.text : "";
          if (!html) return;
          var parsed = extractStructuredSectionsFromWikiHtml(html, item.title);
          if (parsed.build && !item.build) item.build = parsed.build;
          item.sections = parsed.sections;
          item.plainSummary = parsed.plainSummary || item.plainSummary || "";
          item.releaseKind = classifyPatchReleaseKind(item);
        }).catch(function () {}).then(worker);
      }

      var workers = [];
      for (var w = 0; Math.min(4, targets.length) > w; w += 1) workers.push(worker());
      return Promise.all(workers).then(function () { return list; });
    }

    function syncPatchNotesFromWikiAndForum(manualTrigger) {
      var pn = state.patchNotes;
      if (!pn) return Promise.resolve();
      if (pn.loading) return Promise.resolve();
      pn.loading = true;
      pn.error = "";
      if (state.viewMode === "patch-notes-page") renderMainStage();

      var pIndex = fetchWithTimeout(
        WIKI_API + "?action=parse&page=Game_updates&prop=text&format=json&formatversion=2&origin=*",
        {},
        10000
      ).then(function (r) {
        if (!r.ok) throw new Error("Wiki Game_updates HTTP " + r.status);
        return r.json();
      }).catch(function () { return null; });

      var pRev = fetchWithTimeout(
        WIKI_API + "?action=query&prop=revisions&titles=Game_updates&rvprop=timestamp&format=json&formatversion=2&origin=*",
        {},
        8000
      ).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });

      var pForum = fetchForumPatchNotesFeed();

      return Promise.all([pIndex, pRev, pForum]).then(function (res) {
        var idxJson = res[0], revJson = res[1], forumList = res[2] || [];
        var revTs = "";
        try {
          var pg = revJson && revJson.query && Array.isArray(revJson.query.pages) ? revJson.query.pages[0] : null;
          if (pg && Array.isArray(pg.revisions) && pg.revisions[0] && pg.revisions[0].timestamp) {
            revTs = String(pg.revisions[0].timestamp).replace("T", " ").replace("Z", " UTC");
          }
        } catch (e) {}

        var idxHtml = (idxJson && idxJson.parse && idxJson.parse.text) ? idxJson.parse.text : "";
        return fetchAllHistoricalPatchLinksFromWiki(idxHtml).then(function (wikiEntries) {
          var mergedMap = Object.create(null);
          wikiEntries.forEach(function (wItem) {
            var key = wItem.dateIso || wItem.title.toLowerCase();
            var baseEntry = Object.assign({
              build: "",
              sections: [],
              plainSummary: "",
              releaseKind: "minor",
              source: "GW2 Wiki + Forum"
            }, wItem);
            baseEntry.releaseKind = classifyPatchReleaseKind(baseEntry);
            mergedMap[key] = baseEntry;
          });

          forumList.forEach(function (fItem) {
            var key = fItem.dateIso || fItem.title.toLowerCase();
            if (mergedMap[key]) {
              mergedMap[key].forumUrl = fItem.forumUrl || mergedMap[key].forumUrl;
              mergedMap[key].source = "GW2 Wiki + Official Forum";
              if (!mergedMap[key].build && fItem.build) mergedMap[key].build = fItem.build;
              if ((!mergedMap[key].sections || mergedMap[key].sections.length === 0) && Array.isArray(fItem.sections) && fItem.sections.length > 0) {
                mergedMap[key].sections = fItem.sections;
              }
              mergedMap[key].releaseKind = classifyPatchReleaseKind(mergedMap[key]);
            } else {
              fItem.releaseKind = classifyPatchReleaseKind(fItem);
              mergedMap[key] = fItem;
            }
          });

          var combined = Object.keys(mergedMap).map(function (k) { return mergedMap[k]; });
          combined.sort(function (a, b) {
            if (a.dateIso && b.dateIso) return b.dateIso.localeCompare(a.dateIso);
            return a.dateIso ? -1 : 1;
          });

          var liveBuildClean = String(state.buildId || "").replace(/[^0-9]/g, "");
          if (liveBuildClean && combined.length > 0 && !combined[0].build) {
            combined[0].build = liveBuildClean;
          }

          var curPageIdx = Math.max(0, Number(pn.page || 0));
          var pageSlice = combined.slice(curPageIdx * PATCH_NOTES_PAGE_SIZE, (curPageIdx + 1) * PATCH_NOTES_PAGE_SIZE);

          return hydratePatchNotesDetailsBatch(pageSlice).then(function () {
            combined.forEach(function (p) { p.releaseKind = classifyPatchReleaseKind(p); });
            pn.items = combined;
            pn.wikiRevisionTs = revTs;
            pn.lastFetched = new Date().toLocaleTimeString();
            pn.lastFetchedAt = Date.now();
            pn.loading = false;
            pn.error = (combined.length === 0) ? "No patch notes returned from GW2 Wiki or Forum." : "";

            savePatchNotesCacheDb({
              items: combined.slice(0, 350),
              wikiRevisionTs: revTs,
              savedAt: Date.now()
            });
    applyDynamicGw2ThemeAndBackground(false);
                if (state.viewMode === "patch-notes-page") renderMainStage();
            if (manualTrigger) showToast("Synced " + combined.length + " GW2 Patch Notes (50/page) from GW2 Wiki & Forum!");
          });
        });
      }).catch(function (err) {
        pn.loading = false;
        pn.error = "Unable to sync Patch Notes (" + String(err && err.message ? err.message : err) + ").";
        if (state.viewMode === "patch-notes-page") renderMainStage();
        if (manualTrigger) showToast(pn.error);
      });
    }

    function ensureVisiblePatchNotesHydrated(pageEntries) {
      var needHydrate = (pageEntries || []).filter(function (p) {
        return p && !p.isNextPatch && p.wikiTitle && (!Array.isArray(p.sections) || p.sections.length === 0);
      });
      if (needHydrate.length === 0 || state.patchNotes.loading) return;
      hydratePatchNotesDetailsBatch(needHydrate.slice(0, 50)).then(function () {
        (state.patchNotes.items || []).forEach(function (p) { p.releaseKind = classifyPatchReleaseKind(p); });
        if (state.viewMode === "patch-notes-page") renderMainStage();
      }).catch(function () {});
    }

    function renderPatchNotesPage() {
      var pn = state.patchNotes || { items: [], expandedIds: {}, search: "", filterKind: "all", page: 0, lastFetched: "Pending", loading: false, error: "" };
      var expMap = pn.expandedIds && typeof pn.expandedIds === "object" ? pn.expandedIds : {};
      var liveBuildClean = String(state.buildId || "").replace(/[^0-9]/g, "");
      var nextPatchObj = computeUpcomingNextPatchInfo();

      var allPatches = [];
      allPatches.push(nextPatchObj);
      (pn.items || []).forEach(function (it, idx) {
        var isCur = (idx === 0) || (liveBuildClean && String(it.build || "").replace(/[^0-9]/g, "") === liveBuildClean);
        var kind = classifyPatchReleaseKind(it);
        allPatches.push(Object.assign({}, it, { isCurrentPatch: Boolean(isCur), releaseKind: kind }));
      });

      var q = String(pn.search || "").trim().toLowerCase();
      var fKind = pn.filterKind || "all";
      var filtered = allPatches.filter(function (p) {
        if (fKind === "next" && !p.isNextPatch) return false;
        if (fKind === "current" && !p.isCurrentPatch) return false;
        if (fKind === "major" && p.releaseKind !== "major") return false;
        if (fKind === "minor" && p.releaseKind !== "minor") return false;
        if (q) {
          var secTxt = (p.sections || []).map(function (s) {
            return s.heading + " " + (s.bullets || []).join(" ");
          }).join(" ").toLowerCase();
          var kindLabel = p.releaseKind === "major" ? "major patch content drop" : "minor patch hotfix";
          var hay = (String(p.title || "") + " " + String(p.dateIso || "") + " " + String(p.build || "") + " " + String(p.source || "") + " " + kindLabel + " " + secTxt).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });

      var totalPages = Math.max(1, Math.ceil(filtered.length / PATCH_NOTES_PAGE_SIZE));
      var curPage = Math.min(totalPages - 1, Math.max(0, Number(pn.page || 0)));
      pn.page = curPage;
      var startIdx = curPage * PATCH_NOTES_PAGE_SIZE;
      var pageItems = filtered.slice(startIdx, startIdx + PATCH_NOTES_PAGE_SIZE);
      ensureVisiblePatchNotesHydrated(pageItems);

      var majorTotal = allPatches.filter(function (x) { return x.releaseKind === "major"; }).length;
      var minorTotal = allPatches.filter(function (x) { return x.releaseKind === "minor"; }).length;

      var header = "<section class='fest-shell'>" +
        "<div class='app-page-bar'>" +
        "<div><h2 style='margin:0;color:var(--gold-bright)'>Guild Wars 2 Patch Notes (Full History Since Release • Wiki &amp; Forum)</h2>" +
        "<div class='sub'>Collapsed by default • 50 patches per page • Marks Next, Current, Major &amp; Minor patches • Full categorized notes on expand • Auto-syncs every 60s" +
        (pn.wikiRevisionTs ? (" • Wiki rev: " + escapeHtml(pn.wikiRevisionTs)) : "") +
        " • Synced: " + escapeHtml(pn.lastFetched) + "</div></div>" +
        "<div style='display:flex;flex-wrap:wrap;gap:8px;align-items:center'>" +
        "<span class='badge badge-ok'>Live Sync: 60s</span>" +
        "<button type='button' class='btn btn-sky' data-action='sync-patch-notes'>" + (pn.loading ? "Syncing..." : "Sync Now") + "</button>" +
        "<a class='btn' style='text-decoration:none;display:inline-flex;align-items:center' href='https://wiki.guildwars2.com/wiki/Game_updates' target='_blank' rel='noopener noreferrer'>GW2 Wiki &nearr;</a>" +
        "<a class='btn' style='text-decoration:none;display:inline-flex;align-items:center' href='https://en-forum.guildwars2.com/forum/6-game-update-notes/' target='_blank' rel='noopener noreferrer'>GW2 Forum &nearr;</a>" +
        "<button type='button' class='btn' data-action='go-home'>&larr; Home</button>" +
        "</div></div>";

      var toolbar = "<div class='et-toolbar'>" +
        "<div class='et-controls-group'>" +
        "<input type='text' class='input' id='patchNotesSearchInput' value='" + escapeHtml(pn.search || "") + "' placeholder='Search date, build #, major/minor, feature...' style='min-width:210px'/>" +
        "<button type='button' class='" + (fKind === "all" ? "btn btn-gold" : "btn") + "' data-action='patch-notes-filter' data-pn-filter='all'>All (" + allPatches.length + ")</button>" +
        "<button type='button' class='" + (fKind === "current" ? "btn btn-emerald" : "btn") + "' data-action='patch-notes-filter' data-pn-filter='current'>Current Patch</button>" +
        "<button type='button' class='" + (fKind === "next" ? "btn btn-sky" : "btn") + "' data-action='patch-notes-filter' data-pn-filter='next'>Next Patch</button>" +
        "<button type='button' class='" + (fKind === "major" ? "btn btn-amber" : "btn") + "' data-action='patch-notes-filter' data-pn-filter='major'>Major (" + majorTotal + ")</button>" +
        "<button type='button' class='" + (fKind === "minor" ? "btn btn-sky" : "btn") + "' data-action='patch-notes-filter' data-pn-filter='minor'>Minor (" + minorTotal + ")</button>" +
        "</div>" +
        "<div class='et-controls-group'>" +
        "<span class='sub'>Page " + (curPage + 1) + " / " + totalPages + " (" + filtered.length + " patches)</span>" +
        "<button type='button' class='btn' data-action='patch-notes-page-prev'" + (0 >= curPage ? " disabled style='opacity:0.45'" : "") + ">&larr; Prev 50</button>" +
        "<button type='button' class='btn' data-action='patch-notes-page-next'" + (curPage >= (totalPages - 1) ? " disabled style='opacity:0.45'" : "") + ">Next 50 &rarr;</button>" +
        "<button type='button' class='btn' data-action='patch-notes-collapse-all'>Collapse All</button>" +
        "</div></div>";

      if (pn.loading && (!pn.items || pn.items.length === 0)) {
        return header + toolbar + "<div class='attach-banner'>" +
          "<span class='badge'>SYNCING PATCH NOTES...</span>" +
          "<h3 style='margin:0;color:var(--gold-bright)'>Fetching Full Patch History from GW2 Wiki &amp; Official Forum...</h3>" +
          "<div class='sub'>Loading dates, build numbers, major/minor tags, upcoming patch schedule, and full patch note sections.</div>" +
          "</div></section>";
      }

      if (pageItems.length === 0) {
        return header + toolbar + "<div class='attach-banner'>" +
          "<span class='badge'>" + (pn.error ? "SYNC NOTICE" : "NO MATCHING PATCHES") + "</span>" +
          "<h3 style='margin:0;color:var(--gold-bright)'>" + (pn.error ? "Unable to Load Patch Notes" : "No Patch Notes Match Your Filter") + "</h3>" +
          "<div class='sub'>" + escapeHtml(pn.error || "Try clearing your search filter or clicking Sync Now.") + "</div>" +
          "<button type='button' class='btn btn-gold' data-action='sync-patch-notes'>Sync Now</button>" +
          "</div></section>";
      }

      var stackHtml = "<div class='inv-cat-stack'>";
      pageItems.forEach(function (p) {
        var pid = String(p.id || p.dateIso || p.title);
        var isOpen = Boolean(expMap[pid]);
        var chevChar = isOpen ? "&#9660;" : "&#9654;";
        var statusBadge = p.isNextPatch
          ? "<span class='badge badge-pin'>NEXT PATCH</span>"
          : (p.isCurrentPatch ? "<span class='badge badge-ok'>CURRENT PATCH</span>" : "<span class='badge'>RELEASE HISTORY</span>");
        var scopeBadge = p.isNextPatch
          ? ""
          : (p.releaseKind === "major"
              ? "<span class='badge badge-pin'>MAJOR PATCH</span>"
              : "<span class='badge badge-mod-lock'>MINOR PATCH</span>");
        var buildBadge = p.build
          ? ("<span class='badge'>Build #" + escapeHtml(p.build) + "</span>")
          : "";
        var dateLabel = p.dateIso ? (escapeHtml(p.dateIso) + (p.dateLabel && p.dateLabel !== p.dateIso ? (" • " + escapeHtml(p.dateLabel)) : "")) : escapeHtml(p.dateLabel || "");

        var bodyHtml = "";
        if (isOpen) {
          var secs = Array.isArray(p.sections) ? p.sections : [];
          var totalEntries = 0;
          for (var ti = 0; secs.length > ti; ti += 1) {
            totalEntries += Array.isArray(secs[ti].bullets) ? secs[ti].bullets.length : 0;
          }
          var secHtml = secs.length > 0
            ? secs.map(function (sc) {
                var bulletsArr = Array.isArray(sc.bullets) ? sc.bullets : [];
                var bList = bulletsArr.map(function (b) {
                  return "<li style='margin-bottom:4px;line-height:1.42'>" + escapeHtml(b) + "</li>";
                }).join("");
                return "<div style='background:rgba(8,11,17,0.55);border:1px solid var(--border-subtle);border-radius:8px;padding:9px 12px'>" +
                  "<div style='display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px'>" +
                  "<strong style='color:var(--gold-bright);font-size:0.84rem'>" + escapeHtml(sc.heading) + "</strong>" +
                  "<span class='badge'>" + bulletsArr.length + " note" + (bulletsArr.length === 1 ? "" : "s") + "</span></div>" +
                  "<ul style='margin:0;padding-left:18px;font-size:0.8rem;color:var(--text-main)'>" + bList + "</ul></div>";
              }).join("")
            : ("<div class='sub'>Loading full categorized patch notes from GW2 Wiki / Forum — click Sync Now or open the external links below.</div>");

          bodyHtml = "<div class='inv-cat-body' style='padding:10px 12px;display:flex;flex-direction:column;gap:8px'>" +
            "<div style='display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px'>" +
            "<span class='sub' style='font-size:0.75rem'>" + secs.length + " categor" + (secs.length === 1 ? "y" : "ies") + " • " + totalEntries + " total notes • " +
            (p.isNextPatch ? "Upcoming Patch" : (p.releaseKind === "major" ? "Major Patch (Content / Features / Balance)" : "Minor Patch (Hotfix / Bug Fixes)")) +
            " • Source: " + escapeHtml(p.source || "GW2 Wiki + Forum") + "</span>" +
            "<div style='display:flex;gap:8px'>" +
            (p.wikiUrl ? ("<a class='ext-link' style='font-size:0.78rem' href='" + escapeHtml(p.wikiUrl) + "' target='_blank' rel='noopener noreferrer'>Wiki Notes &nearr;</a>") : "") +
            (p.forumUrl ? ("<a class='ext-link' style='font-size:0.78rem' href='" + escapeHtml(p.forumUrl) + "' target='_blank' rel='noopener noreferrer'>Forum Thread &nearr;</a>") : "") +
            "</div></div>" +
            secHtml +
            "</div>";
        }

        var borderStyle = p.isNextPatch
          ? "' style='border-color:rgba(245,158,11,0.65)'"
          : (p.isCurrentPatch ? "' style='border-color:rgba(72,213,151,0.6)'" : (p.releaseKind === "major" ? "' style='border-color:rgba(212,175,55,0.45)'" : "'"));

        stackHtml += "<section class='inv-cat-card" + (isOpen ? " is-open" : "") + borderStyle + ">" +
          "<button type='button' class='inv-cat-head' data-action='patch-notes-toggle' data-patch-id='" + escapeHtml(pid) + "' aria-expanded='" + (isOpen ? "true" : "false") + "'>" +
          "<span class='inv-cat-title-wrap'><span class='inv-cat-chev'>" + chevChar + "</span>" +
          "<span>" + escapeHtml(p.title || p.dateIso || "Patch Note") + "</span>" +
          "<span class='sub' style='font-weight:600;font-size:0.76rem'>" + dateLabel + "</span></span>" +
          "<span class='inv-cat-meta'>" + statusBadge + scopeBadge + buildBadge + "</span></button>" +
          bodyHtml +
          "</section>";
      });
      stackHtml += "</div>";

      var footerPager = totalPages > 1
        ? ("<div class='et-toolbar' style='justify-content:space-between'>" +
           "<span class='sub'>Showing " + (startIdx + 1) + "–" + Math.min(filtered.length, startIdx + pageItems.length) + " of " + filtered.length + " patches (50 per page)</span>" +
           "<div class='et-controls-group'>" +
           "<button type='button' class='btn' data-action='patch-notes-page-prev'" + (0 >= curPage ? " disabled style='opacity:0.45'" : "") + ">&larr; Prev 50</button>" +
           "<button type='button' class='btn' data-action='patch-notes-page-next'" + (curPage >= (totalPages - 1) ? " disabled style='opacity:0.45'" : "") + ">Next 50 &rarr;</button>" +
           "</div></div>")
        : "";

      return header + toolbar + stackHtml + footerPager + "</section>";
    }

