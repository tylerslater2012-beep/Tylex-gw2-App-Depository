/* ============================================================================
   Tylex' GW2 App Depository - shell part 15 of 44: event-timers
   Event Timers: wiki sync, schedule building and the page.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 6624-7154.
   ============================================================================ */
    /* Live GW2 Wiki Event Timers Engine (Synced directly from Widget:Event_timer/data.json & Event_timers) */
    function parseEventTimersExcludes(wikitext) {
      try {
        var m = String(wikitext || "").match(/exclude\s*=\s*([a-zA-Z0-9_,\s-]+)/i);
        if (!m || !m[1]) return [];
        return m[1].split(",").map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean);
      } catch (e) { return []; }
    }

    function syncWikiEventTimers(manualTrigger) {
      var et = state.eventTimers;
      if (et.loading) return Promise.resolve();
      et.loading = true;
      et.error = "";
      if (state.viewMode === "events-page") renderMainStage();

      var url = WIKI_API + "?action=query&prop=revisions&titles=" +
        encodeURIComponent("Widget:Event_timer/data.json|Event_timers") +
        "&rvslots=main&rvprop=content|timestamp&format=json&formatversion=2&origin=*";

      return fetchWithTimeout(url, {}, 10000).then(function (r) {
        if (!r.ok) throw new Error("GW2 Wiki HTTP " + r.status);
        return r.json();
      }).then(function (json) {
        var pages = (json && json.query && Array.isArray(json.query.pages)) ? json.query.pages : [];
        var dataPage = null, etPage = null;
        for (var i = 0; pages.length > i; i += 1) {
          var pg = pages[i];
          var tLow = String(pg && pg.title || "").toLowerCase();
          if (tLow.indexOf("data.json") !== -1) dataPage = pg;
          else if (tLow === "event timers" || tLow === "event_timers") etPage = pg;
        }
        var rev = dataPage && Array.isArray(dataPage.revisions) ? dataPage.revisions[0] : null;
        var rawContent = rev && rev.slots && rev.slots.main ? rev.slots.main.content : (rev ? rev.content : "");
        if (!rawContent) throw new Error("Widget:Event_timer/data.json returned empty content.");
        var parsed = JSON.parse(rawContent);
        if (!parsed || !parsed.events || typeof parsed.events !== "object") {
          throw new Error("Unexpected Wiki Event Timer JSON schema.");
        }

        var excludes = [];
        if (etPage && Array.isArray(etPage.revisions) && etPage.revisions[0]) {
          var etRev = etPage.revisions[0];
          var etRaw = etRev.slots && etRev.slots.main ? etRev.slots.main.content : (etRev.content || "");
          excludes = parseEventTimersExcludes(etRaw);
        }

        et.data = parsed;
        et.wikiExcludes = excludes;
        et.wikiVersion = (parsed.config && parsed.config.version) ? String(parsed.config.version) : "Live";
        et.wikiRevisionTs = rev && rev.timestamp ? String(rev.timestamp).replace("T", " ").replace("Z", " UTC") : "";
        et.lastFetched = new Date().toLocaleTimeString();
        et.lastFetchedAt = Date.now();
        et.loading = false;
        et.error = "";

        saveEventTimersCacheDb({
          data: parsed,
          wikiExcludes: excludes,
          wikiVersion: et.wikiVersion,
          wikiRevisionTs: et.wikiRevisionTs,
          savedAt: Date.now()
        });
applyDynamicGw2ThemeAndBackground(false);
                if (state.viewMode === "events-page") renderMainStage();
        if (manualTrigger) showToast("Synced live GW2 Wiki Event Timers (" + et.wikiVersion + ")!");
      }).catch(function (err) {
        et.loading = false;
        et.error = "Unable to sync live GW2 Wiki Event Timers (" + String(err && err.message ? err.message : err) + ").";
        if (state.viewMode === "events-page") renderMainStage();
        if (manualTrigger) showToast(et.error);
      });
    }

    function buildSingleDaySchedule(evDef) {
      var seq = evDef && evDef.sequences ? evDef.sequences : {};
      var partial = Array.isArray(seq.partial) ? seq.partial : [];
      var pattern = Array.isArray(seq.pattern) ? seq.pattern : [];
      var blocks = [];
      var minute = 0;
      for (var i = 0; partial.length > i; i += 1) {
        var p = partial[i];
        var d = Number(p && p.d || 0);
        if (0 >= d) continue;
        var endM = Math.min(1440, minute + d);
        blocks.push({ start: minute, end: endM, r: p.r });
        minute = endM;
        if (minute >= 1440) break;
      }
      var patSum = 0;
      for (var j = 0; pattern.length > j; j += 1) patSum += Math.max(0, Number(pattern[j] && pattern[j].d || 0));
      if (patSum > 0 && 1440 > minute) {
        var safety = 0;
        while (1440 > minute && 500 > safety) {
          safety += 1;
          for (var k = 0; pattern.length > k; k += 1) {
            var it = pattern[k];
            var dur = Number(it && it.d || 0);
            if (0 >= dur) continue;
            var nxtEnd = Math.min(1440, minute + dur);
            blocks.push({ start: minute, end: nxtEnd, r: it.r });
            minute = nxtEnd;
            if (minute >= 1440) break;
          }
        }
      }
      return blocks;
    }

    function buildWindowSegments(evDef, winStartUtcMin, winLenMin) {
      var dayBlocks = buildSingleDaySchedule(evDef);
      var winEnd = winStartUtcMin + winLenMin;
      var out = [];
      var dayOffsets = [-1440, 0, 1440];
      for (var di = 0; dayOffsets.length > di; di += 1) {
        var off = dayOffsets[di];
        for (var bi = 0; dayBlocks.length > bi; bi += 1) {
          var b = dayBlocks[bi];
          var absS = b.start + off;
          var absE = b.end + off;
          if (winStartUtcMin >= absE || absS >= winEnd) continue;
          var clipS = Math.max(winStartUtcMin, absS);
          var clipE = Math.min(winEnd, absE);
          var segMeta = (evDef.segments && evDef.segments[String(b.r)]) ? evDef.segments[String(b.r)] : { name: "" };
          out.push({
            absStart: absS,
            absEnd: absE,
            clipStart: clipS,
            clipEnd: clipE,
            leftPct: ((clipS - winStartUtcMin) / winLenMin) * 100,
            widthPct: ((clipE - clipS) / winLenMin) * 100,
            r: b.r,
            meta: segMeta
          });
        }
      }
      return out;
    }

    function formatEtBgCss(bg) {
      if (!bg || bg === "transparent") return "#1e293b";
      if (typeof bg === "string") return bg;
      if (Array.isArray(bg)) {
        if (bg.length === 2 && Array.isArray(bg[0]) && Array.isArray(bg[1])) {
          return "linear-gradient(90deg, rgb(" + bg[0].slice(0, 3).map(Number).join(",") + "), rgb(" + bg[1].slice(0, 3).map(Number).join(",") + "))";
        }
        if (bg.length >= 3 && typeof bg[0] === "number") {
          return "rgb(" + Number(bg[0]) + "," + Number(bg[1]) + "," + Number(bg[2]) + ")";
        }
      }
      return "#334155";
    }

    function getEtTextColorForBg(bg) {
      var rgb = null;
      if (Array.isArray(bg)) {
        if (bg.length === 2 && Array.isArray(bg[0])) rgb = bg[0];
        else if (bg.length >= 3 && typeof bg[0] === "number") rgb = bg;
      }
      if (!rgb) return "#f8fafc";
      var r = Number(rgb[0] || 0), g = Number(rgb[1] || 0), b = Number(rgb[2] || 0);
      var luma = (0.299 * r) + (0.587 * g) + (0.114 * b);
      return luma >= 145 ? "#090d14" : "#f8fafc";
    }

    function formatUtcMinDisplay(utcMinOfDay, useUtc, use12h) {
      var now = new Date();
      var baseUtcMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0) + (utcMinOfDay * 60000);
      var d = new Date(baseUtcMs);
      var hh = useUtc ? d.getUTCHours() : d.getHours();
      var mm = useUtc ? d.getUTCMinutes() : d.getMinutes();
      var mmStr = String(mm).padStart(2, "0");
      if (use12h) {
        var ampm = hh >= 12 ? "PM" : "AM";
        var h12 = hh % 12;
        if (h12 === 0) h12 = 12;
        return h12 + ":" + mmStr + " " + ampm;
      }
      return String(hh).padStart(2, "0") + ":" + mmStr;
    }

    function buildWikiPageUrl(pageTitle) {
      var clean = String(pageTitle || "Event_timers").trim().replace(/ /g, "_");
      return "https://wiki.guildwars2.com/wiki/" + encodeURIComponent(clean).replace(/%2F/g, "/").replace(/%23/g, "#").replace(/%3A/g, ":");
    }

    function getCurrentUtcMinutesFloat() {
      var d = new Date();
      return (d.getUTCHours() * 60) + d.getUTCMinutes() + (d.getUTCSeconds() / 60);
    }

    function getEventTimerWindowStartUtcMin() {
      var nowMin = getCurrentUtcMinutesFloat();
      var anchor = (Math.floor(nowMin / 30) * 30) - 30;
      return anchor + Number(state.eventTimers.offsetMin || 0);
    }

    function isKeyExcludedFestival(key, evDef) {
      var kLow = String(key || "").toLowerCase();
      var catLow = String(evDef && evDef.category || "").toLowerCase();
      if (kLow.indexOf("festival-") === 0 || catLow.indexOf("festival") !== -1) {
        if (state.eventTimers.showFestivals) return false;
        if (state.eventTimers.wikiExcludes.length === 0) return true;
        var shortKey = kLow.replace(/^festival-/, "");
        return state.eventTimers.wikiExcludes.indexOf(kLow) !== -1 || state.eventTimers.wikiExcludes.indexOf(shortKey) !== -1;
      }
      return false;
    }

    function collectActiveAndUpcomingEvents(eventsMap, nowUtcMin) {
      var items = [];
      Object.keys(eventsMap || {}).forEach(function (key) {
        if (key === "t" || key === "core-dn" || key === "eod-dn" || key === "voe-dn") return;
        var evDef = eventsMap[key];
        if (!evDef || !evDef.name || isKeyExcludedFestival(key, evDef)) return;
        if (state.eventTimers.hiddenKeys.indexOf(key) !== -1) return;
        var segs = buildWindowSegments(evDef, Math.floor(nowUtcMin) - 5, 45);
        for (var i = 0; segs.length > i; i += 1) {
          var sg = segs[i];
          var nm = String(sg.meta && sg.meta.name || "").trim();
          var wp = String(sg.meta && sg.meta.chatlink || "").trim();
          if (!nm || nm === "(continued)" || nm === "Reset" || nm === "Prep") continue;
          var isLive = (nowUtcMin >= sg.absStart) && (sg.absEnd > nowUtcMin);
          var minsUntil = sg.absStart - nowUtcMin;
          if (isLive || (minsUntil > 0 && 20 >= minsUntil)) {
            items.push({
              key: key,
              mapName: evDef.name,
              category: evDef.category || "",
              name: nm,
              link: sg.meta.link || nm,
              chatlink: wp,
              isLive: isLive,
              minsUntil: minsUntil,
              minsLeft: sg.absEnd - nowUtcMin,
              absStart: sg.absStart
            });
            break;
          }
        }
      });
      items.sort(function (a, b) {
        if (a.isLive !== b.isLive) return a.isLive ? -1 : 1;
        return a.minsUntil - b.minsUntil;
      });
      return items.slice(0, 12);
    }

    function updateEventTimersLiveClockInPlace() {
      if (state.viewMode !== "events-page") return;
      var now = new Date();
      var localClock = document.getElementById("etLocalClock");
      var utcClock = document.getElementById("etUtcClock");
      if (localClock) localClock.textContent = now.toLocaleTimeString();
      if (utcClock) utcClock.textContent = String(now.getUTCHours()).padStart(2, "0") + ":" + String(now.getUTCMinutes()).padStart(2, "0") + ":" + String(now.getUTCSeconds()).padStart(2, "0") + " UTC";

      var marker = document.getElementById("etNowLine");
      var flag = document.getElementById("etNowFlag");
      if (marker) {
        var winStart = getEventTimerWindowStartUtcMin();
        var winLen = 120;
        var nowUtcMin = getCurrentUtcMinutesFloat();
        var pct = ((nowUtcMin - winStart) / winLen) * 100;
        if (pct >= 0 && 100 >= pct) {
          marker.style.display = "block";
          marker.style.left = "calc(200px + (100% - 200px) * " + (pct / 100).toFixed(5) + ")";
          if (flag) flag.textContent = formatUtcMinDisplay(Math.floor(nowUtcMin), state.eventTimers.useUtc, state.eventTimers.use12h);
        } else {
          marker.style.display = "none";
        }
      }
    }

    function openEventSegmentModal(key, rVal, absStart, absEnd) {
      var et = state.eventTimers;
      var evDef = et.data && et.data.events ? et.data.events[key] : null;
      if (!evDef) return;
      var seg = (evDef.segments && evDef.segments[String(rVal)]) ? evDef.segments[String(rVal)] : {};
      var evName = seg.name || evDef.name || key;
      var wp = String(seg.chatlink || "").trim();
      var wikiTitle = seg.link || evDef.link || evName;
      var wikiHref = buildWikiPageUrl(wikiTitle);
      var localRange = formatUtcMinDisplay(absStart, false, et.use12h) + " – " + formatUtcMinDisplay(absEnd, false, et.use12h);
      var utcRange = formatUtcMinDisplay(absStart, true, et.use12h) + " – " + formatUtcMinDisplay(absEnd, true, et.use12h) + " UTC";

      openModal(evDef.name + " — " + evName,
        "\x3cdiv style='display:flex;flex-direction:column;gap:12px'>" +
        "\x3cdiv class='vault-grid'>" +
        "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Category / Map\x3c/div>\x3cdiv class='tele-val'>" + escapeHtml(evDef.name) + "\x3c/div>\x3cdiv class='tele-sub'>" + escapeHtml(evDef.category || "Tyria") + "\x3c/div>\x3c/div>" +
        "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Local Time Window\x3c/div>\x3cdiv class='tele-val'>" + escapeHtml(localRange) + "\x3c/div>\x3cdiv class='tele-sub'>" + escapeHtml(utcRange) + "\x3c/div>\x3c/div>" +
        "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Waypoint Chat Link\x3c/div>\x3cdiv class='tele-val'>" + (wp ? ("\x3ccode>" + escapeHtml(wp) + "\x3c/code>") : "None listed") + "\x3c/div>\x3cdiv class='tele-sub'>Paste in GW2 squad/say chat\x3c/div>\x3c/div>" +
        "\x3c/div>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px'>" +
        (wp ? ("\x3cbutton type='button' class='btn btn-gold' data-action='copy-et-wp' data-wp='" + escapeHtml(wp) + "' data-wp-label='" + escapeHtml(evName) + "'>Copy Waypoint " + escapeHtml(wp) + "\x3c/button>") : "") +
        "\x3ca class='btn btn-sky' style='text-decoration:none;display:inline-flex;align-items:center' href='" + escapeHtml(wikiHref) + "' target='_blank' rel='noopener noreferrer'>Open Wiki Guide &nearr;\x3c/a>" +
        "\x3c/div>\x3c/div>");
    }

    function renderEventTimersPage() {
      var et = state.eventTimers;
      var now = new Date();
      var utcNowStr = String(now.getUTCHours()).padStart(2, "0") + ":" + String(now.getUTCMinutes()).padStart(2, "0") + ":" + String(now.getUTCSeconds()).padStart(2, "0") + " UTC";
      var winStart = getEventTimerWindowStartUtcMin();
      var winLen = 120;
      var nowUtcMin = getCurrentUtcMinutesFloat();

      var header = "\x3csection class='et-shell'>" +
        "\x3cdiv class='app-page-bar'>" +
        "\x3cdiv>\x3ch2 style='margin:0;color:var(--gold-bright)'>GW2 Live Event Timers (Synced with GW2 Wiki)\x3c/h2>" +
        "\x3cdiv class='sub'>Live data from \x3ccode>Widget:Event_timer/data.json\x3c/code>" +
        (et.wikiVersion ? (" • Wiki " + escapeHtml(et.wikiVersion)) : "") +
        (et.wikiRevisionTs ? (" • Revised " + escapeHtml(et.wikiRevisionTs)) : "") +
        " • Synced: " + escapeHtml(et.lastFetched) + "\x3c/div>\x3c/div>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:8px;align-items:center'>" +
        "\x3cspan class='badge badge-ok'>Local: \x3cspan id='etLocalClock'>" + escapeHtml(now.toLocaleTimeString()) + "\x3c/span>\x3c/span>" +
        "\x3cspan class='badge badge-mod-lock'>\x3cspan id='etUtcClock'>" + escapeHtml(utcNowStr) + "\x3c/span>\x3c/span>" +
        "\x3cbutton type='button' class='btn btn-sky' data-action='sync-event-timers'>" + (et.loading ? "Syncing Wiki..." : "Sync Wiki Now") + "\x3c/button>" +
        "\x3ca class='btn' style='text-decoration:none;display:inline-flex;align-items:center' href='https://wiki.guildwars2.com/wiki/Event_timers?useskin=vector' target='_blank' rel='noopener noreferrer'>GW2 Wiki &nearr;\x3c/a>" +
        "\x3cbutton type='button' class='btn " + (state.festHideHistory ? "btn-sky" : "") + "' data-action='fest-toggle-history-hide'>" + (state.festHideHistory ? "Past Events Hidden" : "Hide Past Events") + "\x3c/button>" +
        "\x3cbutton type='button' class='btn' data-action='go-home'>&larr; Home\x3c/button>" +
        "\x3c/div>\x3c/div>";

      if (!et.data || !et.data.events) {
        return header + "\x3cdiv class='attach-banner'>" +
          "\x3cspan class='badge'>" + (et.loading ? "SYNCING GW2 WIKI..." : "WIKI DATA STANDBY") + "\x3c/span>" +
          "\x3ch3 style='margin:0;color:var(--gold-bright)'>" + (et.loading ? "Fetching Live Event Schedule from GW2 Wiki..." : "Waiting for Live GW2 Wiki Event Schedule") + "\x3c/h3>" +
          "\x3cdiv class='sub' style='max-width:540px'>" + escapeHtml(et.error || "Pulling official World Bosses, Expansion Metas, Convergences, and Castora/VoE schedules directly from wiki.guildwars2.com.") + "\x3c/div>" +
          "\x3cdiv style='display:flex;gap:8px;flex-wrap:wrap;margin-top:4px'>" +
          "\x3cbutton type='button' class='btn btn-gold' data-action='sync-event-timers'>Retry Live Wiki Sync\x3c/button>" +
          "\x3ca class='btn btn-sky' style='text-decoration:none;display:inline-flex;align-items:center' href='https://wiki.guildwars2.com/wiki/Event_timers?useskin=vector' target='_blank' rel='noopener noreferrer'>Open Official Wiki Page &nearr;\x3c/a>" +
          "\x3c/div>\x3c/div>\x3c/section>";
      }

      var eventsMap = et.data.events;
      var categoriesOrder = [];
      var groupedByCat = Object.create(null);
      var q = (et.search || "").trim().toLowerCase();

      Object.keys(eventsMap).forEach(function (key) {
        if (key === "t") return;
        var evDef = eventsMap[key];
        if (!evDef || !evDef.name) return;
        var cat = evDef.category || "Other Events";
        if (categoriesOrder.indexOf(cat) === -1) categoriesOrder.push(cat);
        if (isKeyExcludedFestival(key, evDef)) return;
        if (et.hiddenKeys.indexOf(key) !== -1) return;
        if (et.categoryFilter !== "all" && et.categoryFilter !== cat) return;
        if (q) {
          var hay = (evDef.name + " " + cat + " " + key).toLowerCase();
          var segMatch = false;
          if (evDef.segments) {
            Object.keys(evDef.segments).forEach(function (sk) {
              var sn = String(evDef.segments[sk] && evDef.segments[sk].name || "").toLowerCase();
              if (sn.indexOf(q) !== -1) segMatch = true;
            });
          }
          if (hay.indexOf(q) === -1 && !segMatch) return;
        }
        if (!groupedByCat[cat]) groupedByCat[cat] = [];
        groupedByCat[cat].push({ key: key, def: evDef });
      });

      var toolbar = "\x3cdiv class='et-toolbar'>" +
        "\x3cdiv class='et-controls-group'>" +
        "\x3cbutton type='button' class='btn' data-action='et-shift' data-shift='-120'>&larr; Prev 2h\x3c/button>" +
        "\x3cbutton type='button' class='" + (et.offsetMin === 0 ? "btn btn-gold" : "btn") + "' data-action='et-shift' data-shift='0'>Now (Live)\x3c/button>" +
        "\x3cbutton type='button' class='btn' data-action='et-shift' data-shift='120'>Next 2h &rarr;\x3c/button>" +
        "\x3cinput type='text' class='input' id='etSearchInput' value='" + escapeHtml(et.search) + "' placeholder='Filter boss, meta or map...' style='min-width:190px'/>" +
        "\x3cselect class='select' id='etCategorySelect' style='min-width:170px'>\x3coption value='all'" + (et.categoryFilter === "all" ? " selected" : "") + ">All Expansions (" + categoriesOrder.length + ")\x3c/option>" +
        categoriesOrder.map(function (c) {
          return "\x3coption value='" + escapeHtml(c) + "'" + (et.categoryFilter === c ? " selected" : "") + ">" + escapeHtml(c) + "\x3c/option>";
        }).join("") +
        "\x3c/select>\x3c/div>" +
        "\x3cdiv class='et-controls-group'>" +
        "\x3clabel class='et-check-label'>\x3cinput type='checkbox' id='etToggle12h'" + (et.use12h ? " checked" : "") + "/> 12h AM/PM\x3c/label>" +
        "\x3clabel class='et-check-label'>\x3cinput type='checkbox' id='etToggleUtc'" + (et.useUtc ? " checked" : "") + "/> UTC Time\x3c/label>" +
        "\x3cbutton type='button' class='btn " + (state.etSoonOnly ? "btn-emerald" : "") + "' data-action='et-toggle-soon'>Soon (≤30m)\x3c/button>" +
        "\x3cbutton type='button' class='btn " + (state.etHidePassed ? "btn-sky" : "") + "' data-action='et-toggle-hide-passed'>" + (state.etHidePassed ? "Passed Hidden" : "Hide Passed") + "\x3c/button>" +
        "\x3cbutton type='button' class='btn " + ((et.viewMode || "list") === "list" ? "btn-gold" : "") + "' data-action='et-view-mode' data-et-view='list'>List View\x3c/button>" +
        "\x3cbutton type='button' class='btn " + (et.viewMode === "timeline" ? "btn-gold" : "") + "' data-action='et-view-mode' data-et-view='timeline'>Timeline\x3c/button>" +
        "\x3clabel class='et-check-label'>\x3cinput type='checkbox' id='etToggleFest'" + (et.showFestivals ? " checked" : "") + "/> Festivals\x3c/label>" +
        (et.hiddenKeys.length > 0 ? ("\x3cbutton type='button' class='btn btn-amber' data-action='et-reset-hidden'>Restore " + et.hiddenKeys.length + " Hidden\x3c/button>") : "") +
        "\x3c/div>\x3c/div>";

      /* Happening Now & Starting Soon Spotlight */
      var spotList = collectActiveAndUpcomingEvents(eventsMap, nowUtcMin);
      var spotlightHtml = "";
      if (spotList.length > 0) {
        spotlightHtml = "\x3cdiv>\x3cdiv class='sub' style='font-weight:800;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:6px;color:var(--gold-bright)'>Active Now &amp; Spawning Next 20m (Click WP to Copy)\x3c/div>" +
          "\x3cdiv class='et-spotlight-grid'>" +
          spotList.map(function (sp) {
            var timeBadge = sp.isLive
              ? ("\x3cspan class='badge badge-ok'>LIVE • " + Math.max(1, Math.ceil(sp.minsLeft)) + "m left\x3c/span>")
              : ("\x3cspan class='badge badge-pin'>IN " + Math.max(1, Math.ceil(sp.minsUntil)) + "m (" + escapeHtml(formatUtcMinDisplay(sp.absStart, et.useUtc, et.use12h)) + ")\x3c/span>");
            var spDone = getDailyCompletionStatusForEvent(sp.mapName, sp.name);
            var spDoneBadge = spDone ? (" \x3cspan class='badge badge-ok' style='font-size:0.62rem;padding:1px 5px'>" + escapeHtml(spDone.label) + "\x3c/span>") : "";
            return "\x3cdiv class='et-spot-card " + (sp.isLive ? "live" : "soon") + "'" + (spDone ? " style='opacity:0.72'" : "") + ">" +
              "\x3cdiv style='display:flex;justify-content:space-between;align-items:center;gap:6px'>" +
              "\x3cstrong style='font-size:0.84rem;color:var(--text-main)'>" + escapeHtml(sp.name) + spDoneBadge + "\x3c/strong>" + timeBadge + "\x3c/div>" +
              "\x3cdiv style='display:flex;justify-content:space-between;align-items:center;gap:6px'>" +
              "\x3cspan class='sub' style='font-size:0.74rem'>" + escapeHtml(sp.mapName) + "\x3c/span>" +
              (sp.chatlink
                ? ("\x3cbutton type='button' class='btn' style='padding:2px 7px;min-height:24px;font-size:0.72rem;font-family:monospace' data-action='copy-et-wp' data-wp='" + escapeHtml(sp.chatlink) + "' data-wp-label='" + escapeHtml(sp.name) + "'>" + escapeHtml(sp.chatlink) + "\x3c/button>")
                : ("\x3ca class='ext-link' style='font-size:0.72rem' href='" + escapeHtml(buildWikiPageUrl(sp.link)) + "' target='_blank' rel='noopener noreferrer'>Wiki &nearr;\x3c/a>")) +
              "\x3c/div>\x3c/div>";
          }).join("") +
          "\x3c/div>\x3c/div>";
      }

      /* 2-Hour Timeline Ruler + Category Rows */
      var ticksHtml = "";
      for (var tm = 0; winLen > tm; tm += 15) {
        var tickPct = (tm / winLen) * 100;
        ticksHtml += "\x3cdiv class='et-tick' style='left:" + tickPct.toFixed(4) + "%'>" + escapeHtml(formatUtcMinDisplay(winStart + tm, et.useUtc, et.use12h)) + "\x3c/div>";
      }

      var nowPct = ((nowUtcMin - winStart) / winLen) * 100;
      var showNowLine = nowPct >= 0 && 100 >= nowPct;
      var nowLineStyle = showNowLine
        ? ("left:calc(200px + (100% - 200px) * " + (nowPct / 100).toFixed(5) + ");display:block;")
        : "display:none;";

      var rowsHtml = "";
      var renderedRowCount = 0;
      categoriesOrder.forEach(function (cat) {
        var list = groupedByCat[cat];
        if (!list || list.length === 0) return;
        rowsHtml += "\x3cdiv class='et-cat-head'>\x3cspan>" + escapeHtml(cat) + "\x3c/span>\x3cspan class='sub' style='font-size:0.72rem'>" + list.length + " timer" + (list.length === 1 ? "" : "s") + "\x3c/span>\x3c/div>";
        list.forEach(function (entry) {
          renderedRowCount += 1;
          var segs = buildWindowSegments(entry.def, winStart, winLen);
          var mapWiki = buildWikiPageUrl(entry.def.link || entry.def.name);
          var segHtml = segs.map(function (sg) {
            var nm = String(sg.meta && sg.meta.name || "").trim();
            var wp = String(sg.meta && sg.meta.chatlink || "").trim();
            var bgCss = formatEtBgCss(sg.meta && sg.meta.bg);
            var timeStr = formatUtcMinDisplay(sg.absStart, et.useUtc, et.use12h);
            var isEmpty = !nm;
            var titleTip = (nm || entry.def.name) + " • " + timeStr + (wp ? (" • " + wp) : "");
            if (isEmpty) {
              return "\x3cdiv class='et-seg is-empty' style='left:" + sg.leftPct.toFixed(4) + "%;width:" + sg.widthPct.toFixed(4) + "%;background:" + escapeHtml(bgCss) + "' title='" + escapeHtml(titleTip) + "'>\x3c/div>";
            }
            return "\x3cbutton type='button' class='et-seg' style='left:" + sg.leftPct.toFixed(4) + "%;width:" + sg.widthPct.toFixed(4) + "%;background:" + escapeHtml(bgCss) + ";color:" + getEtTextColorForBg(sg.meta && sg.meta.bg) + "' " +
              "data-action='et-seg-click' data-et-key='" + escapeHtml(entry.key) + "' data-et-r='" + escapeHtml(String(sg.r)) + "' data-et-s='" + Number(sg.absStart) + "' data-et-e='" + Number(sg.absEnd) + "' title='" + escapeHtml(titleTip) + "'>" +
              "\x3cspan class='et-seg-name'>\x3cspan class='et-seg-time'>" + escapeHtml(timeStr) + "\x3c/span> " + escapeHtml(nm) + "\x3c/span>" +
              (wp && sg.widthPct >= 14 ? ("\x3cspan class='et-seg-wp'>" + escapeHtml(wp) + "\x3c/span>") : "") +
              "\x3c/button>";
          }).join("");

          rowsHtml += "\x3cdiv class='et-row'>" +
            "\x3cdiv class='et-row-head'>\x3ca href='" + escapeHtml(mapWiki) + "' target='_blank' rel='noopener noreferrer' title='" + escapeHtml(entry.def.name) + "'>" + escapeHtml(entry.def.name) + "\x3c/a>" +
            "\x3cbutton type='button' class='et-hide-btn' data-action='et-hide-row' data-et-key='" + escapeHtml(entry.key) + "' title='Hide this timer row'>x\x3c/button>\x3c/div>" +
            "\x3cdiv class='et-track'>" + segHtml + "\x3c/div>\x3c/div>";
        });
      });

      if (renderedRowCount === 0) {
        rowsHtml = "\x3cdiv class='sub' style='padding:20px;text-align:center'>No event timers match your current filter. Clear your search or click Restore Hidden.\x3c/div>";
      }

      var timelineHtml = "\x3cdiv class='et-timeline-scroll'>\x3cdiv class='et-timeline-inner'>" +
        "\x3cdiv class='et-now-line' id='etNowLine' style='" + nowLineStyle + "'>\x3cdiv class='et-now-flag' id='etNowFlag'>" + escapeHtml(formatUtcMinDisplay(Math.floor(nowUtcMin), et.useUtc, et.use12h)) + "\x3c/div>\x3c/div>" +
        "\x3cdiv class='et-ruler-row'>\x3cdiv class='et-ruler-label'>" + (et.useUtc ? "Map / Meta (UTC)" : "Map / Meta (Local)") + "\x3c/div>\x3cdiv class='et-ruler-track'>" + ticksHtml + "\x3c/div>\x3c/div>" +
        rowsHtml +
        "\x3c/div>\x3c/div>" +
        "\x3cdiv class='sub' style='display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px'>\x3cspan>Tip: Click any event block to copy its Waypoint Chat Link or open its GW2 Wiki walkthrough.\x3c/span>\x3cspan>Auto-syncs live every 1m (60s).\x3c/span>\x3c/div>";

      var etListRows = "";
      categoriesOrder.forEach(function (cat) {
        var list = groupedByCat[cat];
        if (!list || list.length === 0) return;
        list.forEach(function (entry) {
          var segs = buildWindowSegments(entry.def, Math.floor(nowUtcMin) - 5, 180);
          var hasLiveOrSoon = segs.some(function (sg) {
            var sNm = String(sg.meta && sg.meta.name || "").trim();
            if (!sNm || sNm === "(continued)") return false;
            var liveNow = nowUtcMin >= sg.absStart && sg.absEnd > nowUtcMin;
            var waitM = sg.absStart - nowUtcMin;
            return liveNow || (waitM > 0 && 30 >= waitM);
          });
          if (state.etSoonOnly && !hasLiveOrSoon) return;
          if (state.etHidePassed) {
            var hasFutureOrLive = segs.some(function (sg) {
              var sNm = String(sg.meta && sg.meta.name || "").trim();
              if (!sNm || sNm === "(continued)") return false;
              return sg.absEnd > nowUtcMin;
            });
            if (!hasFutureOrLive) return;
          }
          var activeSeg = null;
          var nextSeg = null;
          for (var si = 0; segs.length > si; si += 1) {
            var sItem = segs[si];
            var sName = String(sItem.meta && sItem.meta.name || "").trim();
            if (!sName || sName === "(continued)") continue;
            if (nowUtcMin >= sItem.absStart && sItem.absEnd > nowUtcMin && !activeSeg) {
              activeSeg = sItem;
            } else if (sItem.absStart > nowUtcMin && !nextSeg) {
              nextSeg = sItem;
            }
          }
          var pick = activeSeg || nextSeg || segs[0] || null;
          var pName = pick ? String(pick.meta && pick.meta.name || entry.def.name).trim() : entry.def.name;
          var pWp = pick ? String(pick.meta && pick.meta.chatlink || "").trim() : "";
          var mapWiki = buildWikiPageUrl(entry.def.link || entry.def.name);
          var isNow = Boolean(activeSeg);
          var statusBadge = isNow
            ? ("\x3cspan class='badge badge-ok'>LIVE • " + Math.max(1, Math.ceil(activeSeg.absEnd - nowUtcMin)) + "m left\x3c/span>")
            : (pick ? ("\x3cspan class='badge badge-pin'>IN " + Math.max(1, Math.ceil(pick.absStart - nowUtcMin)) + "m\x3c/span>") : "\x3cspan class='badge'>SCHEDULED\x3c/span>");
          var timeTxt = pick ? formatUtcMinDisplay(pick.absStart, et.useUtc, et.use12h) : "--";
          var evDailyDone = getDailyCompletionStatusForEvent(entry.def.name, pName);
          var evDonePill = evDailyDone ? (" \x3cspan class='badge badge-ok' style='font-size:0.64rem;padding:1px 6px'>" + escapeHtml(evDailyDone.label) + "\x3c/span>") : "";
          etListRows += "\x3ctr" + (evDailyDone ? " style='opacity:0.74'" : "") + ">" +
            "\x3ctd>" + statusBadge + evDonePill + "\x3c/td>" +
            "\x3ctd>\x3cstrong style='color:var(--gold-bright)'>" + escapeHtml(entry.def.name) + "\x3c/strong> \x3cspan class='sub'>(" + escapeHtml(cat) + ")\x3c/span>\x3c/td>" +
            "\x3ctd class='sky-amt'>" + escapeHtml(pName) + "\x3c/td>" +
            "\x3ctd class='gold-amt'>" + escapeHtml(timeTxt) + "\x3c/td>" +
            "\x3ctd>" + (pWp ? ("\x3cbutton type='button' class='btn' style='padding:2px 7px;min-height:24px;font-size:0.72rem;font-family:monospace' data-action='copy-et-wp' data-wp='" + escapeHtml(pWp) + "' data-wp-label='" + escapeHtml(pName) + "'>" + escapeHtml(pWp) + "\x3c/button>") : "\x3cspan class='sub'>--\x3c/span>") + "\x3c/td>" +
            "\x3ctd style='text-align:right'>\x3ca class='ext-link' style='font-size:0.76rem' href='" + escapeHtml(mapWiki) + "' target='_blank' rel='noopener noreferrer'>Wiki &nearr;\x3c/a>\x3c/td>" +
            "\x3c/tr>";
        });
      });

      var etListHtml = "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>" +
        "\x3cth>Status\x3c/th>\x3cth>Map / Meta\x3c/th>\x3cth>Current / Next Event\x3c/th>\x3cth>Time\x3c/th>\x3cth>Waypoint\x3c/th>\x3cth style='text-align:right'>Guide\x3c/th>" +
        "\x3c/tr>\x3c/thead>\x3ctbody>" + (etListRows || "\x3ctr>\x3ctd colspan='6' class='sub' style='text-align:center;padding:14px'>No event timers match this filter.\x3c/td>\x3c/tr>") + "\x3c/tbody>\x3c/table>\x3c/div>";

      var etBodyHtml = ((et.viewMode || "list") === "list") ? etListHtml : timelineHtml;
      return header + toolbar + spotlightHtml + etBodyHtml + "\x3c/section>";
    }

