/* ============================================================================
   Tylex' GW2 App Depository - shell part 19c: home-api-snapshot-card
   Home page snapshot card, using cached account data and an independent toggle.
   Loaded as part of the shared private shell scope.
   ============================================================================ */
    var HOME_API_SNAPSHOT_CARD_KEY = "tylex_home_api_snap_card_v1";
    var homeApiSnapshotInjectQueued = false;

    function renderHomeApiCharacterWorth() {
      var m = computeGw2EfficiencyAccountModel();
      var deltas = getHomeValuationDeltas(m.totalAccountVal, m.totalLiquidSell);
      var totalHtml = m.hasAcct ? escapeHtml(formatGold(m.totalAccountVal)) : "--";
      var liquidHtml = m.hasAcct ? escapeHtml(formatGold(m.totalLiquidSell)) : "--";
      var chars = (m.characters || []).filter(function (ch) {
        return ch && typeof ch.name === "string" && Number.isFinite(Number(ch.value));
      }).slice().sort(function (a, b) {
        return Number(b.value || 0) - Number(a.value || 0);
      });

      var rows = chars.length > 0
        ? chars.map(function (ch) {
            var value = Number(ch.value || 0);
            var share = m.hasAcct && m.totalAccountVal > 0
              ? ((value / m.totalAccountVal) * 100).toFixed(1)
              : "0.0";
            return "\x3ctr data-action='home-jump-char' data-char-name='" + escapeHtml(ch.name) + "'>" +
              "\x3ctd>\x3cstrong style='color:var(--text-main)'>" + escapeHtml(ch.name) + "\x3c/strong>\x3c/td>" +
              "\x3ctd class='gold-amt'>" + escapeHtml(m.hasAcct ? formatGold(value) : "--") + "\x3c/td>" +
              "\x3ctd class='sub'>" + escapeHtml(share) + "%\x3c/td>" +
              "\x3c/tr>";
          }).join("")
        : "\x3ctr>\x3ctd colspan='3' class='sub' style='text-align:center;padding:12px'>" +
          (m.hasAcct ? "No per-character valuation data synced yet." : "Sync your GW2 API key to view character worth.") +
          "\x3c/td>\x3c/tr>";

      return "\x3cdiv style='margin-top:10px;padding-top:10px;border-top:1px solid var(--border-strong);display:flex;flex-direction:column;gap:8px'>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px'>" +
        "\x3cstrong style='color:var(--gold-bright);font-size:0.92rem'>Characters &amp; account worth\x3c/strong>" +
        "\x3cdiv style='display:flex;gap:8px;flex-wrap:wrap'>" +
        "\x3cspan class='badge'>Account worth: \x3cstrong class='gold-amt'>" + totalHtml + "\x3c/strong> " + formatSignedGoldDelta(deltas.valDelta) + "\x3c/span>" +
        "\x3cspan class='badge'>Liquid sell: \x3cstrong class='em-amt'>" + liquidHtml + "\x3c/strong> " + formatSignedGoldDelta(deltas.sellDelta) + "\x3c/span>" +
        "\x3c/div>\x3c/div>" +
        "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>\x3cth>Character\x3c/th>\x3cth>Worth\x3c/th>\x3cth>Share of account\x3c/th>\x3c/tr>\x3c/thead>" +
        "\x3ctbody>" + rows + "\x3c/tbody>\x3c/table>\x3c/div>" +
        "\x3c/div>";
    }

    function renderHomeApiSnapshotCard() {
      var savedCollapse = homeQolState.collapseApiSnap;
      var snapshot;
      try {
        homeQolState.collapseApiSnap = false;
        snapshot = renderApiPageSnapshotInner();
      } finally {
        homeQolState.collapseApiSnap = savedCollapse;
      }
      var collapsed = SafeStore.get(HOME_API_SNAPSHOT_CARD_KEY) === "1";
      var holder = document.createElement("div");
      holder.innerHTML = "\x3csection id='homeApiSnapshotCard' class='vault-card'>" +
        "\x3cbutton type='button' class='btn' data-action='home-api-snapshot-card-toggle' aria-expanded='" + escapeHtml(String(!collapsed)) + "'>" +
        escapeHtml(collapsed ? "Expand" : "Collapse") + "\x3c/button>" +
        "\x3cdiv id='homeApiSnapshotContent'>" + snapshot + renderHomeApiCharacterWorth() + "\x3c/div>\x3c/section>";
      var card = holder.firstChild;
      var content = card && card.querySelector("#homeApiSnapshotContent");
      if (collapsed && content) content.parentNode.removeChild(content);
      return card;
    }

    function getHomeVaultSnapshotBar() {
      var vaultCards = document.querySelectorAll(".vault-card");
      for (var i = 0; i < vaultCards.length; i += 1) {
        var card = vaultCards[i];
        if (card.id === "homeApiSnapshotCard") continue;
        for (var j = 0; j < card.children.length; j += 1) {
          var child = card.children[j];
          if (child.id === "homeApiSnapshotCard") continue;
          var text = String(child.textContent || "");
          if (text.indexOf("GW2Efficiency Account Value") !== -1) return { vault: card, oldEff: child };
        }
      }
      return null;
    }

    function getHomeVaultApiSnapshotBar(vault) {
      if (!vault) return null;
      for (var i = 0; i < vault.children.length; i += 1) {
        var child = vault.children[i];
        if (child.id === "homeApiSnapshotCard") continue;
        var text = String(child.textContent || "");
        if (text.indexOf("API Explorer Snapshot (GW2Efficiency Model)") !== -1) return child;
      }
      return null;
    }

    function injectHomeApiSnapshotCard() {
      homeApiSnapshotInjectQueued = false;
      try {
        if (state.viewMode !== "home") return;
        var existing = document.getElementById("homeApiSnapshotCard");
        var found = getHomeVaultSnapshotBar();
        var vault = found ? found.vault : null;
        var oldEff = found ? found.oldEff : null;
        var oldApi = getHomeVaultApiSnapshotBar(vault);
        if (!oldEff && !oldApi) {
          if (existing) return;
          return;
        }
        var anchor = oldEff || oldApi;
        var parent = anchor.parentNode;
        var card = renderHomeApiSnapshotCard();
        if (!card) return;
        if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
        if (oldApi && oldApi.parentNode) oldApi.parentNode.removeChild(oldApi);
        parent.insertBefore(card, anchor);
        if (oldEff && oldEff.parentNode) oldEff.parentNode.removeChild(oldEff);
      } catch (e) {}
    }

    function queueHomeApiSnapshotInject() {
      if (homeApiSnapshotInjectQueued) return;
      homeApiSnapshotInjectQueued = true;
      if (typeof requestAnimationFrame === "function") requestAnimationFrame(injectHomeApiSnapshotCard);
      else setTimeout(injectHomeApiSnapshotCard, 0);
    }

    try {
      if (typeof MutationObserver === "function" && document.body) {
        new MutationObserver(queueHomeApiSnapshotInject).observe(document.body, { childList: true, subtree: true });
      }
      document.addEventListener("click", function (ev) {
        try {
          var target = ev && ev.target;
          var button = target && target.closest ? target.closest("[data-action='home-api-snapshot-card-toggle']") : null;
          var card = document.getElementById("homeApiSnapshotCard");
          if (state.viewMode !== "home" || !button || !card || !card.contains(button)) return;
          SafeStore.set(HOME_API_SNAPSHOT_CARD_KEY, SafeStore.get(HOME_API_SNAPSHOT_CARD_KEY) === "1" ? "0" : "1");
          var freshCard = renderHomeApiSnapshotCard();
          if (freshCard && card.parentNode) card.parentNode.replaceChild(freshCard, card);
        } catch (e) {}
      });
    } catch (e) {}
