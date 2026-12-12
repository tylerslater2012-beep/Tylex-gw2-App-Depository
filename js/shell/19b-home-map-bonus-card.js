/* ============================================================================
   Tylex' GW2 App Depository - shell part 19b: home-map-bonus-card
   Home page card: this week's top Map Bonus zone, value per reward, optional gold per hour.
   Reads cached Map Bonus data only (state.mbrp); it never fetches anything itself.
   Places itself directly under the daily strip on the Home page, so 14-home-page.js is untouched.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   ============================================================================ */
    var HOME_MBRP_RATE_KEY = "tylex_home_mbrp_rate_v1";

    function getHomeMbrpRate() {
      var raw = SafeStore.get(HOME_MBRP_RATE_KEY);
      if (raw === null || raw === undefined || raw === "") return 0;
      var n = Number(raw);
      if (!Number.isFinite(n) || 0 >= n || n > 500) return 0;
      return n;
    }

    function getHomeMbrpTopZone() {
      var mb = state.mbrp;
      if (!mb || !mb.weeks) return null;
      var week = getCurrentMbrpWeekNumber();
      if (!Array.isArray(mb.weeks[week]) || mb.weeks[week].length === 0) return null;
      var rows = [];
      try {
        rows = computeRankedZonesForWeek(week, mb.priceMode === "buy" ? "buy" : "sell");
      } catch (e) {
        return null;
      }
      var best = null;
      for (var i = 0; rows.length > i; i += 1) {
        if (rows[i] && rows[i].totalCopper > 0 && (!best || rows[i].totalCopper > best.totalCopper)) best = rows[i];
      }
      return best;
    }

    function renderHomeMapBonusCard() {
      var week = getCurrentMbrpWeekNumber();
      var rotMs = getMsUntilNextMbrpRotation();
      var rotTxt = Math.floor(rotMs / 86400000) + "d " + String(Math.floor((rotMs % 86400000) / 3600000)).padStart(2, "0") + "h";
      var top = getHomeMbrpTopZone();
      var boxStyle = "background:linear-gradient(135deg,rgba(19,27,44,0.95),rgba(13,18,29,0.98));border:1px solid var(--border-strong);border-radius:10px;padding:10px 13px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px";

      if (!top) {
        return "\x3cdiv id='homeMbrpCard' style='" + boxStyle + "'>" +
          "\x3cdiv style='display:flex;flex-wrap:wrap;gap:8px;align-items:center'>" +
          "\x3cspan class='badge badge-pin'>Map Bonus Week " + week + "\x3c/span>" +
          "\x3cspan class='sub'>No Map Bonus data saved yet. Open Pact Supply &rarr; Map Bonus once to load it. Rotates in " + escapeHtml(rotTxt) + ".\x3c/span>" +
          "\x3c/div>" +
          "\x3cbutton type='button' class='btn btn-gold' style='min-height:32px;padding:4px 10px;font-size:0.76rem' data-action='go-psna-page'>Load Map Bonus data &rarr;\x3c/button>" +
          "\x3c/div>";
      }

      var steps = Math.max(1, Number(top.stepsCount || 40));
      var perReward = Math.round(top.totalCopper / steps);
      var rate = getHomeMbrpRate();
      var perHourHtml = rate > 0
        ? ("\x3cspan class='badge badge-ok'>\x3cstrong>" + escapeHtml(formatGold(Math.round(perReward * rate))) + "\x3c/strong> / hr at " + escapeHtml(String(rate)) + " rewards/hr\x3c/span>")
        : "\x3cspan class='sub'>Enter your own rewards per hour to see gold per hour.\x3c/span>";

      return "\x3cdiv id='homeMbrpCard' style='" + boxStyle + "'>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:8px;align-items:center'>" +
        "\x3cspan class='badge badge-pin'>Map Bonus Week " + week + " Top Zone\x3c/span>" +
        "\x3cstrong style='color:var(--gold-bright);font-size:0.92rem'>" + escapeHtml(top.zone) + "\x3c/strong>" +
        "\x3cspan class='badge'>" + steps + " rewards: \x3cstrong>" + escapeHtml(formatGold(top.totalCopper)) + "\x3c/strong>\x3c/span>" +
        "\x3cspan class='badge'>Per reward: \x3cstrong>" + escapeHtml(formatGold(perReward)) + "\x3c/strong>\x3c/span>" +
        "\x3cspan class='sub'>Net of 15% TP tax. Rotates in " + escapeHtml(rotTxt) + "\x3c/span>" +
        "\x3c/div>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:8px;align-items:center'>" +
        "\x3clabel class='sub' for='homeMbrpRateInput'>My rewards/hr\x3c/label>" +
        "\x3cinput type='number' id='homeMbrpRateInput' min='0' max='500' step='0.1' value='" + (rate > 0 ? escapeHtml(String(rate)) : "") + "' style='width:84px'>" +
        perHourHtml +
        "\x3cbutton type='button' class='btn' style='min-height:32px;padding:4px 10px;font-size:0.76rem' data-action='go-psna-page'>Open Map Bonus &rarr;\x3c/button>" +
        "\x3c/div>\x3c/div>";
    }

    var homeMbrpInjectQueued = false;

    function injectHomeMapBonusCard() {
      homeMbrpInjectQueued = false;
      try {
        if (state.viewMode !== "home") return;
        var cd = document.getElementById("homeDailyResetCd");
        if (!cd || !cd.parentNode || !cd.parentNode.parentNode || !cd.parentNode.parentNode.parentNode) return;
        var strip = cd.parentNode.parentNode.parentNode;
        if (!strip.parentNode) return;
        var existing = document.getElementById("homeMbrpCard");
        if (existing && existing.previousSibling === strip) return;
        if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
        var holder = document.createElement("div");
        holder.innerHTML = renderHomeMapBonusCard();
        var card = holder.firstChild;
        if (card) strip.parentNode.insertBefore(card, strip.nextSibling);
      } catch (e) {}
    }

    function queueHomeMapBonusInject() {
      if (homeMbrpInjectQueued) return;
      homeMbrpInjectQueued = true;
      if (typeof requestAnimationFrame === "function") requestAnimationFrame(injectHomeMapBonusCard);
      else setTimeout(injectHomeMapBonusCard, 0);
    }

    if (typeof MutationObserver === "function" && document.body) {
      new MutationObserver(queueHomeMapBonusInject).observe(document.body, { childList: true, subtree: true });
    }

    document.addEventListener("change", function (ev) {
      var t = ev && ev.target;
      if (!t || t.id !== "homeMbrpRateInput") return;
      var v = Number(t.value);
      SafeStore.set(HOME_MBRP_RATE_KEY, (Number.isFinite(v) && v > 0) ? String(Math.min(500, v)) : "");
      if (state.viewMode === "home") renderMainStage();
    });
