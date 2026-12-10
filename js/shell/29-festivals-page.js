/* ============================================================================
   Tylex' GW2 App Depository - shell part 29 of 44: festivals-page
   Festivals & Events page.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 14065-14403.
   ============================================================================ */
    function renderFestivalsPage() {
      var fe = state.festivals;
      var nowMs = Date.now();
      var now = new Date(nowMs);
      var utcNowStr = String(now.getUTCHours()).padStart(2, "0") + ":" + String(now.getUTCMinutes()).padStart(2, "0") + ":" + String(now.getUTCSeconds()).padStart(2, "0") + " UTC";

      var header = "\x3csection class='fest-shell'>" +
        "\x3cdiv class='app-page-bar'>" +
        "\x3cdiv>\x3ch2 style='margin:0;color:var(--gold-bright)'>In-Game Festivals &amp; Special Events Calendar\x3c/h2>" +
        "\x3cdiv class='sub'>Live-synced from GW2 Wiki (\x3ccode>Special_event\x3c/code>, \x3ccode>Festival\x3c/code>, \x3ccode>Release_calendar\x3c/code> &amp; SMW) + GW2Efficiency links" +
        (fe.wikiRevisionTs ? (" • Wiki rev: " + escapeHtml(fe.wikiRevisionTs)) : "") +
        " • Synced: " + escapeHtml(fe.lastFetched) + "\x3c/div>\x3c/div>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:8px;align-items:center'>" +
        "\x3cspan class='badge badge-mod-lock'>\x3cspan id='festUtcClock'>" + escapeHtml(utcNowStr) + "\x3c/span>\x3c/span>" +
        "\x3cbutton type='button' class='btn btn-sky' data-action='sync-festivals'>" + (fe.loading ? "Syncing Wiki..." : "Sync Wiki Now") + "\x3c/button>" +
        "\x3ca class='btn' style='text-decoration:none;display:inline-flex;align-items:center' href='https://wiki.guildwars2.com/wiki/Release_calendar' target='_blank' rel='noopener noreferrer'>Wiki Calendar &nearr;\x3c/a>" +
        "\x3ca class='btn' style='text-decoration:none;display:inline-flex;align-items:center' href='https://gw2efficiency.com/' target='_blank' rel='noopener noreferrer'>GW2Efficiency &nearr;\x3c/a>" +
        "\x3cbutton type='button' class='btn' data-action='go-home'>&larr; Home\x3c/button>" +
        "\x3c/div>\x3c/div>";

      if (fe.events.length === 0) {
        return header + "\x3cdiv class='attach-banner'>" +
          "\x3cspan class='badge'>" + (fe.loading ? "SYNCING GW2 WIKI..." : "WIKI DATA STANDBY") + "\x3c/span>" +
          "\x3ch3 style='margin:0;color:var(--gold-bright)'>" + (fe.loading ? "Fetching Active &amp; Upcoming Festivals and Bonus Events..." : "Waiting for Live GW2 Wiki Events Calendar") + "\x3c/h3>" +
          "\x3cdiv class='sub' style='max-width:580px'>" + escapeHtml(fe.error || "Pulling confirmed Active Events, Confirmed Upcoming Festivals, and Historical Annual Dates directly from wiki.guildwars2.com.") + "\x3c/div>" +
          "\x3cdiv style='display:flex;gap:8px;flex-wrap:wrap;margin-top:4px'>" +
          "\x3cbutton type='button' class='btn btn-gold' data-action='sync-festivals'>Retry Live Wiki Sync\x3c/button>" +
          "\x3ca class='btn btn-sky' style='text-decoration:none;display:inline-flex;align-items:center' href='https://wiki.guildwars2.com/wiki/Special_event' target='_blank' rel='noopener noreferrer'>Open Wiki Special Events &nearr;\x3c/a>" +
          "\x3c/div>\x3c/div>\x3c/section>";
      }

      /* Filter helper */
      var q = (fe.search || "").trim().toLowerCase();
      var fk = fe.filterKind || "all";
      function matchesFilter(ev) {
        if (fk === "festival" && ev.kind !== "festival") return false;
        if (fk === "special" && ev.kind !== "special") return false;
        if (fk === "pve" && (!Array.isArray(ev.modes) || ev.modes.indexOf("PvE") === -1)) return false;
        if (fk === "wvw" && (!Array.isArray(ev.modes) || ev.modes.indexOf("WvW") === -1)) return false;
        if (fk === "pvp" && (!Array.isArray(ev.modes) || ev.modes.indexOf("PvP") === -1)) return false;
        if (q) {
          var hay = (String(ev.name || "") + " " + String(ev.description || "") + " " + String(ev.features || "") + " " + String(ev.bonusEffects || "") + " " + String(ev.typicalWindow || "") + " " + String(ev.hub || "") + " " + (Array.isArray(ev.modes) ? ev.modes.join(" ") : "")).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      }

      var activeEvents = fe.events.filter(function (ev) { return nowMs >= ev.startMs && ev.endMs > nowMs && matchesFilter(ev); });
      activeEvents.sort(function (a, b) { return a.endMs - b.endMs; });

      var confirmedUpcoming = fe.events.filter(function (ev) { return ev.startMs > nowMs && matchesFilter(ev); });
      confirmedUpcoming.sort(function (a, b) { return a.startMs - b.startMs; });

      var allApproxAnnual = buildApproxUnconfirmedAnnualSchedule(fe.events, nowMs);
      var approxAnnual = allApproxAnnual.filter(matchesFilter);

      var allBonusCadence = buildRecurringBonusCadence(fe.events, nowMs);
      var bonusCadence = allBonusCadence.filter(function (bk) {
        if (bk.isLiveNow || bk.isConfirmedSoon) return false;
        return matchesFilter({ name: bk.name, kind: "special", modes: bk.modes, description: bk.latest ? bk.latest.name : "" });
      });

      var oneYearAgo = nowMs - (365 * 86400000);
      var recentHistory = fe.events.filter(function (ev) { return nowMs >= ev.endMs && ev.endMs >= oneYearAgo && matchesFilter(ev); });
      recentHistory.sort(function (a, b) { return b.startMs - a.startMs; });

      var nextConfirmed = fe.events.filter(function (ev) { return ev.startMs > nowMs; }).sort(function (a, b) { return a.startMs - b.startMs; })[0] || null;
      var totalActiveAll = fe.events.filter(function (ev) { return nowMs >= ev.startMs && ev.endMs > nowMs; }).length;
      var totalConfirmedAll = fe.events.filter(function (ev) { return ev.startMs > nowMs; }).length;

      /* KPI Summary Strip */
      var kpiHtml = "\x3cdiv class='psna-kpi-grid'>" +
        "\x3cdiv class='tele-tile' style='border-color:rgba(72,213,151,0.5)'>\x3cdiv class='tele-label'>Active In-Game Right Now\x3c/div>" +
        "\x3cdiv class='tele-val' style='color:var(--emerald-bright)'>" + totalActiveAll + " Live Event" + (totalActiveAll === 1 ? "" : "s") + "\x3c/div>" +
        "\x3cdiv class='tele-sub'>Synced directly from GW2 Wiki\x3c/div>\x3c/div>" +
        "\x3cdiv class='tele-tile' style='border-color:rgba(56,189,248,0.45)'>\x3cdiv class='tele-label'>Next Confirmed Event\x3c/div>" +
        "\x3cdiv class='tele-val' style='color:var(--sky)'>" + escapeHtml(nextConfirmed ? nextConfirmed.name : "None Announced Yet") + "\x3c/div>" +
        "\x3cdiv class='tele-sub'>" + (nextConfirmed ? (escapeHtml(formatFestDateOnlyDisplay(nextConfirmed.startMs, fe.useUtc)) + " • " + totalConfirmedAll + " confirmed total") : "ArenaNet updates calendar periodically") + "\x3c/div>\x3c/div>" +
        "\x3cdiv class='tele-tile' style='border-color:rgba(245,158,11,0.45)'>\x3cdiv class='tele-label'>Approx. Annual Events Tracked\x3c/div>" +
        "\x3cdiv class='tele-val' style='color:#fcd34d'>" + allApproxAnnual.length + " Unconfirmed Annual\x3c/div>" +
        "\x3cdiv class='tele-sub'>Estimated from historical GW2 Wiki dates\x3c/div>\x3c/div>" +
        (isOwner() && state.adminMode ? ("\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Source Health (Wiki &amp; GW2Efficiency)\x3c/div>\x3cdiv class='tele-val' style='font-size:0.86rem'>Wiki: LIVE • Eff: " + escapeHtml(fe.effStatus) + "\x3c/div>\x3cdiv class='tele-sub'>Auto-syncs every 60s • Local &amp; UTC times\x3c/div>\x3c/div>") : "") +
        "\x3c/div>";

      /* Filter & Timezone Controls Bar */
      var filterPills = [
        { k: "all", lbl: "All Types" },
        { k: "festival", lbl: "Major Festivals" },
        { k: "special", lbl: "Special / Bonus Events" },
        { k: "pve", lbl: "PvE" },
        { k: "wvw", lbl: "WvW" },
        { k: "pvp", lbl: "PvP" }
      ];
      var controlsBar = "\x3cdiv class='psna-route-bar'>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:6px;align-items:center;flex:1'>" +
        "\x3cinput type='text' class='input' id='festSearchInput' value='" + escapeHtml(fe.search) + "' placeholder='Search festival, bonus event, mode or buff...' style='min-width:220px;flex:1;max-width:340px'/>" +
        filterPills.map(function (fp) {
          return "\x3cbutton type='button' class='" + (fk === fp.k ? "psna-day-pill active" : "psna-day-pill") + "' data-action='fest-set-filter' data-fest-filter='" + fp.k + "'>" + fp.lbl + "\x3c/button>";
        }).join("") +
        "\x3c/div>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:6px;align-items:center'>" +
        "\x3cbutton type='button' class='btn " + ((fe.viewMode || "list") === "list" ? "btn-gold" : "") + "' data-action='fest-view-mode' data-fest-view='list'>List View\x3c/button>" +
        "\x3cbutton type='button' class='btn " + (fe.viewMode === "cards" ? "btn-gold" : "") + "' data-action='fest-view-mode' data-fest-view='cards'>Cards View\x3c/button>" +
        "\x3clabel class='et-check-label'>\x3cinput type='checkbox' id='festToggleUtc'" + (fe.useUtc ? " checked" : "") + "/> Show UTC Time\x3c/label>" +
        "\x3cbutton type='button' class='btn' data-action='fest-toggle-history'>" + (fe.showHistory ? "Hide Past 12m Log" : ("Past 12m History (" + recentHistory.length + ")")) + "\x3c/button>" +
        (state.festHideHistory ? "" : ("\x3cdiv class='sub'>History toggle ready (" + recentHistory.length + " past 12m items)\x3c/div>")) +
        "\x3c/div>\x3c/div>";

      /* SECTION 1: ACTIVE RIGHT NOW */
      var activeSecHtml = "\x3cdiv class='fest-section-head is-active'>" +
        "\x3cdiv style='display:flex;align-items:center;gap:8px;flex-wrap:wrap'>" +
        "\x3cspan class='badge badge-ok'>ACTIVE NOW\x3c/span>" +
        "\x3cstrong style='color:var(--emerald-bright);font-size:0.95rem'>Currently Active In-Game Events &amp; Festivals (" + activeEvents.length + ")\x3c/strong>" +
        "\x3c/div>" +
        "\x3cspan class='sub' style='font-size:0.74rem'>Standard ArenaNet windows: Start 09:00 PT • End 11:00 PT (Bonus) / 12:00 PT (Festival)\x3c/span>" +
        "\x3c/div>";

      var festIsList = (fe.viewMode || "list") === "list";
      if (activeEvents.length === 0) {
        activeSecHtml += "\x3cdiv class='table-wrap sub' style='padding:14px;text-align:center'>No active festivals or special bonus events match your current filter right now — check \x3cstrong>Confirmed Upcoming\x3c/strong> below.\x3c/div>";
      } else if (festIsList) {
        activeSecHtml += "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>" +
          "\x3cth>Active Event\x3c/th>\x3cth>Type / Mode\x3c/th>\x3cth>Starts (" + (fe.useUtc ? "UTC" : "Local") + ")\x3c/th>\x3cth>Ends (" + (fe.useUtc ? "UTC" : "Local") + ")\x3c/th>\x3cth>Ends In\x3c/th>\x3cth>Links\x3c/th>" +
          "\x3c/tr>\x3c/thead>\x3ctbody>" +
          activeEvents.map(function (ev) {
            var typeB = ev.kind === "festival" ? "\x3cspan class='badge'>FESTIVAL\x3c/span>" : "\x3cspan class='badge'>BONUS\x3c/span>";
            var mB = (ev.modes || []).map(function (m) { return "\x3cspan class='badge badge-mod-lock'>" + escapeHtml(m) + "\x3c/span>"; }).join(" ");
            var extraTxt = [ev.bonusEffects || "", ev.features || "", ev.description || ""].filter(Boolean)[0] || "";
            return "\x3ctr>" +
              "\x3ctd style='white-space:normal;min-width:220px'>\x3cstrong style='color:var(--gold-bright)'>" + escapeHtml(ev.name) + "\x3c/strong> \x3cspan class='badge badge-ok'>LIVE NOW\x3c/span>" +
              (extraTxt ? ("\x3cdiv class='sub' style='font-size:0.73rem;margin-top:2px'>" + escapeHtml(extraTxt) + "\x3c/div>") : "") + "\x3c/td>" +
              "\x3ctd>" + typeB + " " + mB + "\x3c/td>" +
              "\x3ctd>" + escapeHtml(formatFestTimestampDisplay(ev.startMs, fe.useUtc)) + "\x3c/td>" +
              "\x3ctd class='em-amt'>" + escapeHtml(formatFestTimestampDisplay(ev.endMs, fe.useUtc)) + "\x3cdiv class='sub' style='font-size:0.7rem'>" + ev.durationDays + " days\x3c/div>\x3c/td>" +
              "\x3ctd class='gold-amt' data-fest-cd-target='" + ev.endMs + "' data-fest-cd-mode='end'>Ends in " + escapeHtml(formatFestCountdownLong(ev.endMs - nowMs)) + "\x3c/td>" +
              "\x3ctd>\x3ca class='ext-link' href='" + escapeHtml(ev.wikiUrl) + "' target='_blank' rel='noopener noreferrer'>Wiki &nearr;\x3c/a>\x3c/td>" +
              "\x3c/tr>";
          }).join("") +
          "\x3c/tbody>\x3c/table>\x3c/div>";
      } else {
        activeSecHtml += "\x3cdiv class='fest-cards-grid'>" + activeEvents.map(function (ev) {
          var modeBadges = (ev.modes || []).map(function (m) { return "\x3cspan class='badge badge-mod-lock'>" + escapeHtml(m) + "\x3c/span>"; }).join("");
          var typeBadge = ev.kind === "festival" ? "\x3cspan class='badge'>FESTIVAL\x3c/span>" : "\x3cspan class='badge'>BONUS EVENT\x3c/span>";
          return "\x3carticle class='fest-card is-live'>" +
            "\x3cdiv style='display:flex;flex-direction:column;gap:8px'>" +
            "\x3cdiv style='display:flex;justify-content:space-between;align-items:flex-start;gap:6px;flex-wrap:wrap'>" +
            "\x3cdiv>\x3cstrong style='font-size:1.02rem;color:var(--gold-bright)'>" + escapeHtml(ev.name) + "\x3c/strong>" +
            "\x3cdiv style='display:flex;gap:4px;flex-wrap:wrap;margin-top:4px'>\x3cspan class='badge badge-ok'>LIVE NOW\x3c/span>" + typeBadge + modeBadges + "\x3c/div>\x3c/div>" +
            "\x3cspan class='badge badge-pin' data-fest-cd-target='" + ev.endMs + "' data-fest-cd-mode='end'>Ends in " + escapeHtml(formatFestCountdownLong(ev.endMs - nowMs)) + "\x3c/span>" +
            "\x3c/div>" +
            "\x3cdiv class='fest-time-box'>" +
            "\x3cdiv>\x3cstrong style='color:var(--text-muted)'>Starts:\x3c/strong> " + escapeHtml(formatFestTimestampDisplay(ev.startMs, fe.useUtc)) + (fe.useUtc ? "" : (" \x3cspan class='sub'>(" + escapeHtml(formatFestTimestampDisplay(ev.startMs, true)) + ")\x3c/span>")) + "\x3c/div>" +
            "\x3cdiv>\x3cstrong style='color:var(--text-muted)'>Ends:\x3c/strong> \x3cstrong style='color:var(--emerald-bright)'>" + escapeHtml(formatFestTimestampDisplay(ev.endMs, fe.useUtc)) + "\x3c/strong> (" + ev.durationDays + " days)\x3c/div>" +
            "\x3c/div>" +
            (ev.description ? ("\x3cdiv class='sub' style='color:var(--text-main);line-height:1.4'>" + escapeHtml(ev.description) + "\x3c/div>") : "") +
            (ev.bonusEffects ? ("\x3cdiv class='psna-dir-box'>\x3cstrong style='color:var(--emerald-bright);font-size:0.71rem;text-transform:uppercase;display:block;margin-bottom:2px'>Active Bonus Effects\x3c/strong>" + escapeHtml(ev.bonusEffects) + "\x3c/div>") : "") +
            (ev.features ? ("\x3cdiv class='sub' style='font-size:0.75rem'>\x3cstrong style='color:var(--sky)'>Features:\x3c/strong> " + escapeHtml(ev.features) + "\x3c/div>") : "") +
            "\x3c/div>" +
            "\x3cdiv style='display:flex;justify-content:space-between;align-items:center;gap:8px;padding-top:6px;border-top:1px solid rgba(255,255,255,0.06);flex-wrap:wrap'>" +
            (isOwner() && state.adminMode ? ("\x3cspan class='sub' style='font-size:0.72rem'>Source: " + escapeHtml(ev.source) + "\x3c/span>") : "") +
            "\x3cdiv style='display:flex;gap:10px'>" +
            "\x3ca class='ext-link' style='font-size:0.76rem' href='" + escapeHtml(ev.wikiUrl) + "' target='_blank' rel='noopener noreferrer'>GW2 Wiki &nearr;\x3c/a>" +
            "\x3ca class='ext-link' style='font-size:0.76rem' href='https://gw2efficiency.com/account/achievements' target='_blank' rel='noopener noreferrer'>GW2Efficiency &nearr;\x3c/a>" +
            "\x3c/div>\x3c/div>\x3c/article>";
        }).join("") + "\x3c/div>";
      }

      /* SECTION 2: ALL CONFIRMED UPCOMING (OFFICIAL DATES & TIMES) */
      var confirmedSecHtml = "\x3cdiv class='fest-section-head'>" +
        "\x3cdiv style='display:flex;align-items:center;gap:8px;flex-wrap:wrap'>" +
        "\x3cspan class='badge badge-mod-lock'>CONFIRMED OFFICIAL\x3c/span>" +
        "\x3cstrong style='color:var(--gold-bright);font-size:0.95rem'>Confirmed Upcoming Festivals &amp; Events (" + confirmedUpcoming.length + ")\x3c/strong>" +
        "\x3c/div>" +
        "\x3cspan class='sub' style='font-size:0.74rem'>Officially announced dates verified via GW2 Wiki Release Calendar &amp; Special Events\x3c/span>" +
        "\x3c/div>";

      if (confirmedUpcoming.length === 0) {
        confirmedSecHtml += "\x3cdiv class='table-wrap sub' style='padding:14px;text-align:center'>No additional future events with officially announced dates match your filter yet — check \x3cstrong>Approx. Unconfirmed Annual Events\x3c/strong> below.\x3c/div>";
      } else if (!festIsList) {
        confirmedSecHtml += "\x3cdiv class='fest-cards-grid'>" + confirmedUpcoming.map(function (ev) {
          var modeBadges = (ev.modes || []).map(function (m) { return "\x3cspan class='badge badge-mod-lock'>" + escapeHtml(m) + "\x3c/span>"; }).join("");
          var typeBadge = ev.kind === "festival" ? "\x3cspan class='badge'>FESTIVAL\x3c/span>" : "\x3cspan class='badge'>BONUS EVENT\x3c/span>";
          return "\x3carticle class='fest-card is-confirmed'>" +
            "\x3cdiv style='display:flex;flex-direction:column;gap:8px'>" +
            "\x3cdiv style='display:flex;justify-content:space-between;align-items:flex-start;gap:6px;flex-wrap:wrap'>" +
            "\x3cdiv>\x3cstrong style='font-size:1rem;color:var(--gold-bright)'>" + escapeHtml(ev.name) + "\x3c/strong>" +
            "\x3cdiv style='display:flex;gap:4px;flex-wrap:wrap;margin-top:4px'>\x3cspan class='badge badge-ok'>CONFIRMED\x3c/span>" + typeBadge + modeBadges + "\x3c/div>\x3c/div>" +
            "\x3cspan class='badge badge-mod-lock' data-fest-cd-target='" + ev.startMs + "' data-fest-cd-mode='start'>Starts in " + escapeHtml(formatFestCountdownLong(ev.startMs - nowMs)) + "\x3c/span>" +
            "\x3c/div>" +
            "\x3cdiv class='fest-time-box'>" +
            "\x3cdiv>\x3cstrong style='color:var(--text-muted)'>Starts:\x3c/strong> " + escapeHtml(formatFestTimestampDisplay(ev.startMs, fe.useUtc)) + "\x3c/div>" +
            "\x3cdiv>\x3cstrong style='color:var(--text-muted)'>Ends:\x3c/strong> " + escapeHtml(formatFestTimestampDisplay(ev.endMs, fe.useUtc)) + " (" + ev.durationDays + " days)\x3c/div>" +
            "\x3c/div>" +
            (ev.description ? ("\x3cdiv class='sub' style='color:var(--text-main);line-height:1.4'>" + escapeHtml(ev.description) + "\x3c/div>") : "") +
            "\x3c/div>" +
            "\x3cdiv style='display:flex;justify-content:flex-end;gap:10px;padding-top:6px;border-top:1px solid rgba(255,255,255,0.06)'>" +
            "\x3ca class='ext-link' style='font-size:0.76rem' href='" + escapeHtml(ev.wikiUrl) + "' target='_blank' rel='noopener noreferrer'>GW2 Wiki &nearr;\x3c/a>" +
            "\x3c/div>\x3c/article>";
        }).join("") + "\x3c/div>";
      } else {
        confirmedSecHtml += "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>" +
          "\x3cth>Confirmed Event\x3c/th>\x3cth>Type / Mode\x3c/th>\x3cth>Start (" + (fe.useUtc ? "UTC" : "Local") + ")\x3c/th>\x3cth>End (" + (fe.useUtc ? "UTC" : "Local") + ")\x3c/th>\x3cth>Duration\x3c/th>\x3cth>Starts In\x3c/th>\x3cth>Links\x3c/th>" +
          "\x3c/tr>\x3c/thead>\x3ctbody>" +
          confirmedUpcoming.map(function (ev) {
            var typeB = ev.kind === "festival" ? "\x3cspan class='badge'>FESTIVAL\x3c/span>" : "\x3cspan class='badge'>BONUS\x3c/span>";
            var mB = (ev.modes || []).map(function (m) { return "\x3cspan class='badge badge-mod-lock'>" + escapeHtml(m) + "\x3c/span>"; }).join(" ");
            return "\x3ctr>" +
              "\x3ctd style='white-space:normal;min-width:220px'>\x3cstrong style='color:var(--gold-bright)'>" + escapeHtml(ev.name) + "\x3c/strong> \x3cspan class='badge badge-ok'>CONFIRMED\x3c/span>" +
              (ev.description ? ("\x3cdiv class='sub' style='font-size:0.73rem;margin-top:2px'>" + escapeHtml(ev.description) + "\x3c/div>") : "") + "\x3c/td>" +
              "\x3ctd>" + typeB + " " + mB + "\x3c/td>" +
              "\x3ctd>" + escapeHtml(formatFestTimestampDisplay(ev.startMs, fe.useUtc)) + (fe.useUtc ? "" : ("\x3cdiv class='sub' style='font-size:0.7rem'>" + escapeHtml(formatFestTimestampDisplay(ev.startMs, true)) + "\x3c/div>")) + "\x3c/td>" +
              "\x3ctd>" + escapeHtml(formatFestTimestampDisplay(ev.endMs, fe.useUtc)) + (fe.useUtc ? "" : ("\x3cdiv class='sub' style='font-size:0.7rem'>" + escapeHtml(formatFestTimestampDisplay(ev.endMs, true)) + "\x3c/div>")) + "\x3c/td>" +
              "\x3ctd class='sky-amt'>" + ev.durationDays + " days\x3c/td>" +
              "\x3ctd class='em-amt' data-fest-cd-target='" + ev.startMs + "' data-fest-cd-mode='start'>Starts in " + escapeHtml(formatFestCountdownLong(ev.startMs - nowMs)) + "\x3c/td>" +
              "\x3ctd>\x3ca class='ext-link' href='" + escapeHtml(ev.wikiUrl) + "' target='_blank' rel='noopener noreferrer'>Wiki &nearr;\x3c/a>\x3c/td>" +
              "\x3c/tr>";
          }).join("") +
          "\x3c/tbody>\x3c/table>\x3c/div>";
      }

      /* SECTION 3: APPROXIMATE UNCONFIRMED ANNUAL EVENTS (CLEARLY STATED) */
      var approxSecHtml = "\x3cdiv class='fest-section-head is-approx'>" +
        "\x3cdiv style='display:flex;align-items:center;gap:8px;flex-wrap:wrap'>" +
        "\x3cspan class='badge badge-pin'>UNCONFIRMED • APPROXIMATE\x3c/span>" +
        "\x3cstrong style='color:#fcd34d;font-size:0.95rem'>Approximate Recurring Annual Festivals &amp; Yearly Events (" + approxAnnual.length + ")\x3c/strong>" +
        "\x3c/div>" +
        "\x3cspan class='sub' style='font-size:0.74rem'>NOT officially announced — projected strictly from past GW2 Wiki dates\x3c/span>" +
        "\x3c/div>" +
        "\x3cdiv class='fest-disclaimer'>\x3cstrong>UNCONFIRMED ESTIMATE NOTICE:\x3c/strong> ArenaNet has \x3cstrong>not\x3c/strong> officially announced dates for the events below. Each estimated window is calculated directly from the event's most recent confirmed GW2 Wiki release date and historical annual pattern (~Tuesday 09:00 PT start). Events automatically move up to \x3cstrong>Confirmed Upcoming\x3c/strong> as soon as ArenaNet announces them on the GW2 Wiki.\x3c/div>";

      if (approxAnnual.length === 0) {
        approxSecHtml += "\x3cdiv class='table-wrap sub' style='padding:14px;text-align:center'>All matching annual events are currently Active or Confirmed Upcoming above!\x3c/div>";
      } else if (!festIsList) {
        approxSecHtml += "\x3cdiv class='fest-cards-grid'>" + approxAnnual.map(function (ap) {
          var estRange = "~" + formatFestDateOnlyDisplay(ap.estStartMs, fe.useUtc) + " – ~" + formatFestDateOnlyDisplay(ap.estEndMs, fe.useUtc);
          var lastStr = ap.lastRun
            ? (escapeHtml(formatFestDateOnlyDisplay(ap.lastRun.startMs, true)) + " – " + escapeHtml(formatFestDateOnlyDisplay(ap.lastRun.endMs, true)) + " (" + ap.lastRun.durationDays + "d)")
            : "Historical date not in current Wiki slice";
          return "\x3carticle class='fest-card is-approx'>" +
            "\x3cdiv style='display:flex;flex-direction:column;gap:8px'>" +
            "\x3cdiv style='display:flex;justify-content:space-between;align-items:flex-start;gap:6px;flex-wrap:wrap'>" +
            "\x3cdiv>\x3cstrong style='font-size:1rem;color:var(--gold-bright)'>" + escapeHtml(ap.name) + "\x3c/strong>" +
            "\x3cdiv class='sub' style='font-size:0.74rem'>" + escapeHtml(ap.hub) + " • " + (ap.kind === "festival" ? "Annual Festival" : "Yearly Event") + "\x3c/div>\x3c/div>" +
            "\x3cspan class='badge badge-pin'>UNCONFIRMED • APPROX\x3c/span>" +
            "\x3c/div>" +
            "\x3cdiv class='fest-time-box'>" +
            "\x3cdiv>\x3cstrong style='color:#fcd34d'>Est. Window:\x3c/strong> " + escapeHtml(estRange) + " (~" + ap.approxDaysAway + "d away)\x3c/div>" +
            "\x3cdiv>\x3cstrong style='color:var(--text-muted)'>Typical:\x3c/strong> " + escapeHtml(ap.typicalWindow) + "\x3c/div>" +
            "\x3cdiv class='sub'>Last confirmed: " + lastStr + "\x3c/div>" +
            "\x3c/div>\x3c/div>" +
            "\x3cdiv style='display:flex;justify-content:flex-end;gap:10px;padding-top:6px;border-top:1px solid rgba(255,255,255,0.06)'>" +
            "\x3ca class='ext-link' style='font-size:0.76rem' href='" + escapeHtml(ap.wikiUrl) + "' target='_blank' rel='noopener noreferrer'>GW2 Wiki &nearr;\x3c/a>" +
            "\x3c/div>\x3c/article>";
        }).join("") + "\x3c/div>";
      } else {
        approxSecHtml += "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>" +
          "\x3cth>Recurring Annual Event\x3c/th>\x3cth>Status\x3c/th>\x3cth>Typical Annual Window (Wiki)\x3c/th>\x3cth>Est. Next Window (Approx.)\x3c/th>\x3cth>Last Confirmed Run (Wiki)\x3c/th>\x3cth>Links\x3c/th>" +
          "\x3c/tr>\x3c/thead>\x3ctbody>" +
          approxAnnual.map(function (ap) {
            var lastStr = ap.lastRun
              ? (escapeHtml(formatFestDateOnlyDisplay(ap.lastRun.startMs, true)) + " – " + escapeHtml(formatFestDateOnlyDisplay(ap.lastRun.endMs, true)) + " (" + ap.lastRun.durationDays + "d)")
              : "Historical date not in current Wiki slice";
            var estRange = "~" + formatFestDateOnlyDisplay(ap.estStartMs, fe.useUtc) + " – ~" + formatFestDateOnlyDisplay(ap.estEndMs, fe.useUtc);
            return "\x3ctr>" +
              "\x3ctd style='white-space:normal;min-width:220px'>\x3cstrong style='color:var(--text-main)'>" + escapeHtml(ap.name) + "\x3c/strong>" +
              "\x3cdiv class='sub' style='font-size:0.72rem'>" + escapeHtml(ap.hub) + " • " + (ap.kind === "festival" ? "Annual Festival" : "Yearly Event") + "\x3c/div>\x3c/td>" +
              "\x3ctd>\x3cspan class='badge badge-pin'>UNCONFIRMED • APPROX\x3c/span>\x3c/td>" +
              "\x3ctd style='white-space:normal;max-width:220px'>" + escapeHtml(ap.typicalWindow) + "\x3c/td>" +
              "\x3ctd>\x3cstrong style='color:#fcd34d'>" + escapeHtml(estRange) + "\x3c/strong>\x3cdiv class='sub' style='font-size:0.71rem'>~" + ap.approxDaysAway + " days away (est. " + ap.estDurationDays + "d)\x3c/div>\x3c/td>" +
              "\x3ctd class='sub'>" + lastStr + "\x3c/td>" +
              "\x3ctd>\x3ca class='ext-link' href='" + escapeHtml(ap.wikiUrl) + "' target='_blank' rel='noopener noreferrer'>Wiki &nearr;\x3c/a>\x3c/td>" +
              "\x3c/tr>";
          }).join("") +
          "\x3c/tbody>\x3c/table>\x3c/div>";
      }

      /* SECTION 3B: RECURRING BONUS EVENTS CADENCE (IRREGULAR / UNCONFIRMED) */
      var cadenceHtml = "";
      if (bonusCadence.length > 0 && fk !== "festival") {
        cadenceHtml = "\x3cdiv class='fest-section-head'>" +
          "\x3cdiv style='display:flex;align-items:center;gap:8px;flex-wrap:wrap'>" +
          "\x3cspan class='badge badge-pin'>UNCONFIRMED • IRREGULAR\x3c/span>" +
          "\x3cstrong style='color:var(--gold-bright);font-size:0.9rem'>Recurring Bonus Events Cadence (Rush &amp; Return Weeks)\x3c/strong>" +
          "\x3c/div>" +
          "\x3cspan class='sub' style='font-size:0.74rem'>Rotate multiple times per year without fixed dates — live history from GW2 Wiki\x3c/span>" +
          "\x3c/div>" +
          "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>" +
          "\x3cth>Recurring Bonus Event\x3c/th>\x3cth>Mode\x3c/th>\x3cth>Current Status\x3c/th>\x3cth>Last Confirmed Run (GW2 Wiki)\x3c/th>\x3cth>Past 12m Runs\x3c/th>\x3cth>Wiki\x3c/th>" +
          "\x3c/tr>\x3c/thead>\x3ctbody>" +
          bonusCadence.map(function (bk) {
            var stBadge = bk.isLiveNow
              ? "\x3cspan class='badge badge-ok'>LIVE NOW\x3c/span>"
              : (bk.isConfirmedSoon ? "\x3cspan class='badge badge-mod-lock'>CONFIRMED SOON\x3c/span>" : "\x3cspan class='badge badge-pin'>UNCONFIRMED • NO DATE\x3c/span>");
            var lastTxt = bk.latest
              ? (escapeHtml(bk.latest.name) + " (" + escapeHtml(formatFestDateOnlyDisplay(bk.latest.startMs, true)) + " – " + escapeHtml(formatFestDateOnlyDisplay(bk.latest.endMs, true)) + ")" + (!bk.isLiveNow && !bk.isConfirmedSoon ? (" • " + bk.daysSinceEnd + "d ago") : ""))
              : "No recent entry in Wiki table";
            return "\x3ctr>" +
              "\x3ctd>\x3cstrong>" + escapeHtml(bk.name) + "\x3c/strong>\x3c/td>" +
              "\x3ctd>" + bk.modes.map(function (m) { return "\x3cspan class='badge badge-mod-lock'>" + escapeHtml(m) + "\x3c/span>"; }).join(" ") + "\x3c/td>" +
              "\x3ctd>" + stBadge + "\x3c/td>" +
              "\x3ctd class='sub' style='white-space:normal;max-width:340px'>" + lastTxt + "\x3c/td>" +
              "\x3ctd class='sky-amt'>" + bk.runsPast12m + "x\x3c/td>" +
              "\x3ctd>\x3ca class='ext-link' href='" + escapeHtml(bk.wikiUrl) + "' target='_blank' rel='noopener noreferrer'>Wiki &nearr;\x3c/a>\x3c/td>" +
              "\x3c/tr>";
          }).join("") +
          "\x3c/tbody>\x3c/table>\x3c/div>";
      }

      /* SECTION 4: OPTIONAL COLLAPSIBLE PAST 12 MONTHS HISTORICAL LOG */
      var histHtml = "";
      if (fe.showHistory) {
        histHtml = "\x3cdiv class='fest-section-head'>" +
          "\x3cstrong style='color:var(--gold-bright);font-size:0.9rem'>Confirmed Past 12 Months Log (" + recentHistory.length + " Events — Live GW2 Wiki)\x3c/strong>" +
          "\x3cbutton type='button' class='btn' style='min-height:28px;padding:3px 9px;font-size:0.74rem' data-action='fest-toggle-history'>Hide Log\x3c/button>" +
          "\x3c/div>" +
          "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>\x3cth>Event\x3c/th>\x3cth>Type / Mode\x3c/th>\x3cth>Start\x3c/th>\x3cth>End\x3c/th>\x3cth>Duration\x3c/th>\x3cth>Wiki\x3c/th>\x3c/tr>\x3c/thead>\x3ctbody>" +
          (recentHistory.length
            ? recentHistory.map(function (ev) {
                return "\x3ctr>" +
                  "\x3ctd>\x3cstrong>" + escapeHtml(ev.name) + "\x3c/strong>\x3c/td>" +
                  "\x3ctd>" + (ev.kind === "festival" ? "\x3cspan class='badge'>FESTIVAL\x3c/span>" : "\x3cspan class='badge'>BONUS\x3c/span>") + " " + (ev.modes || []).map(function (m) { return "\x3cspan class='badge badge-mod-lock'>" + escapeHtml(m) + "\x3c/span>"; }).join(" ") + "\x3c/td>" +
                  "\x3ctd class='sub'>" + escapeHtml(formatFestDateOnlyDisplay(ev.startMs, fe.useUtc)) + "\x3c/td>" +
                  "\x3ctd class='sub'>" + escapeHtml(formatFestDateOnlyDisplay(ev.endMs, fe.useUtc)) + "\x3c/td>" +
                  "\x3ctd class='sub'>" + ev.durationDays + "d\x3c/td>" +
                  "\x3ctd>\x3ca class='ext-link' href='" + escapeHtml(ev.wikiUrl) + "' target='_blank' rel='noopener noreferrer'>Wiki &nearr;\x3c/a>\x3c/td>" +
                  "\x3c/tr>";
              }).join("")
            : "\x3ctr>\x3ctd colspan='6' class='sub' style='text-align:center;padding:14px'>No historical events match your current filter.\x3c/td>\x3c/tr>") +
          "\x3c/tbody>\x3c/table>\x3c/div>";
      }

      var sourceFootnote = "\x3cdiv class='sub' style='font-size:0.75rem;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;padding-top:4px;border-top:1px solid rgba(255,255,255,0.06)'>" +
        "\x3cspan>GW2Efficiency Note: " + escapeHtml(fe.effNote) + "\x3c/span>" +
        "\x3cspan>\x3ca class='ext-link' href='https://en-forum.guildwars2.com/events/' target='_blank' rel='noopener noreferrer'>Official ArenaNet Event Calendar &nearr;\x3c/a>\x3c/span>" +
        "\x3c/div>";

      return header + kpiHtml + controlsBar + activeSecHtml + confirmedSecHtml + approxSecHtml + cadenceHtml + histHtml + sourceFootnote + "\x3c/section>";
    }

