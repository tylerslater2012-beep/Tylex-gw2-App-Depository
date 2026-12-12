/* ============================================================================
   Tylex' GW2 App Depository - shell part 19c: home-api-snapshot-card
   Home page snapshot card (account value, liquid gold, characters and worth).
   Uses cached account data only. It replaces the old GW2Efficiency-style bar on Home.
   The card is always expanded. Its HTML is cached and rebuilt only when the account
   data changes (or after 2 minutes), so redraws and DOM changes stay cheap.
   Loaded as part of the shared private shell scope.
   ============================================================================ */
    var homeApiSnapshotInjectQueued = false;
    var HOME_API_SNAPSHOT_MAX_AGE_MS = 120000;
    var homeApiSnapshotCache = { sig: "", at: 0, html: "" };

    function renderHomeCharacterWorthSnapshot() {
      var m = computeGw2EfficiencyAccountModel();
      var hasAccount = Boolean(state.account && m.hasAcct);
      var hasValue = function (n) { return typeof n === "number" && Number.isFinite(n); };
      var fmt = function (n) { return hasAccount && hasValue(n) ? escapeHtml(formatGold(n)) : "--"; };
      var deltas = hasAccount ? getHomeValuationDeltas(m.totalAccountVal, m.totalLiquidSell) : {};
      var rows = hasAccount && Array.isArray(m.characters) ? m.characters.slice() : [];
      rows.sort(function (a, b) {
        return (hasValue(b.value) ? b.value : -Infinity) - (hasValue(a.value) ? a.value : -Infinity);
      });
      var rowsHtml = rows.map(function (ch) {
        var share = hasValue(ch.value) && hasValue(m.totalAccountVal) && m.totalAccountVal > 0
          ? (ch.value / m.totalAccountVal * 100).toFixed(2) + "%" : "--";
        return "\x3ctr>\x3ctd>" + escapeHtml(ch.name) + "\x3c/td>\x3ctd class='gold-amt'>" +
          fmt(ch.value) + "\x3c/td>\x3ctd>" + escapeHtml(share) + "\x3c/td>\x3c/tr>";
      }).join("");
      return "\x3cdiv style='display:flex;flex-direction:column;gap:10px'>" +
        "\x3cstrong>Characters &amp; account worth\x3c/strong>" +
        "\x3cdiv class='sub'>Values use the existing account model and available character inventories; missing data is not included.\x3c/div>" +
        "\x3cdiv class='api-snap-grid'>" +
        "\x3cdiv class='snap-box'>\x3cdiv class='tele-label'>Account Value " + formatSignedGoldDelta(deltas.valDelta) + "\x3c/div>" +
        "\x3cdiv class='tele-val'>" + fmt(m.totalAccountVal) + "\x3c/div>\x3c/div>" +
        "\x3cdiv class='snap-box'>\x3cdiv class='tele-label'>Liquid Gold (sell) " + formatSignedGoldDelta(deltas.sellDelta) + "\x3c/div>" +
        "\x3cdiv class='tele-val em-amt'>" + fmt(m.totalLiquidSell) + "\x3c/div>\x3c/div>\x3c/div>" +
        "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>\x3cth>Character\x3c/th>\x3cth>Value\x3c/th>\x3cth>Share of account\x3c/th>\x3c/tr>\x3c/thead>\x3ctbody>" +
        (rowsHtml || "\x3ctr>\x3ctd colspan='3' class='sub'>Character values unavailable: --\x3c/td>\x3c/tr>") +
        "\x3c/tbody>\x3c/table>\x3c/div>\x3c/div>";
    }

    function homeApiSnapshotSignature() {
      try {
        var parts = [state.account ? "1" : "0"];
        ["bankItems", "sharedInventory", "materialItems", "bltcCurrentBuys", "bltcCurrentSells", "deliveryItems", "legendaryArmory"].forEach(function (k) {
          parts.push(Array.isArray(state[k]) ? state[k].length : 0);
        });
        parts.push(Number(state.deliveryCoins || 0));
        parts.push(state.tpPrices ? Object.keys(state.tpPrices).length : 0);
        var ci = state.characterInventories;
        parts.push(ci && typeof ci === "object" ? Object.keys(ci).length : 0);
        return parts.join("|");
      } catch (e) {
        return "unsigned-" + Date.now();
      }
    }

    function buildHomeApiSnapshotHtml() {
      var savedCollapse = homeQolState.collapseApiSnap;
      var snapshot = "";
      try {
        homeQolState.collapseApiSnap = false;
        snapshot = renderApiPageSnapshotInner();
      } finally {
        homeQolState.collapseApiSnap = savedCollapse;
      }
      return "\x3csection id='homeApiSnapshotCard' class='vault-card'>" + snapshot + renderHomeCharacterWorthSnapshot() + "\x3c/section>";
    }

    function renderHomeApiSnapshotCard() {
      var sig = homeApiSnapshotSignature();
      var now = Date.now();
      var c = homeApiSnapshotCache;
      if (!c.html || c.sig !== sig || now - c.at > HOME_API_SNAPSHOT_MAX_AGE_MS) {
        c.html = buildHomeApiSnapshotHtml();
        c.sig = sig;
        c.at = now;
      }
      var holder = document.createElement("div");
      holder.innerHTML = c.html;
      return holder.firstChild;
    }

    function injectHomeApiSnapshotCard() {
      homeApiSnapshotInjectQueued = false;
      try {
        if (state.viewMode !== "home") return;
        var existing = document.getElementById("homeApiSnapshotCard");
        if (existing && existing.isConnected && existing.nextElementSibling && existing.nextElementSibling.style.display === "none") return;
        var link = document.querySelector(".vault-card a[href='https://gw2efficiency.com/account/overview']");
        var header = link && link.parentNode && link.parentNode.parentNode;
        var section = header && header.parentNode;
        if (!section || !header.nextElementSibling || !header.nextElementSibling.classList.contains("api-snap-grid")) return;
        if (existing && existing.nextElementSibling === header) return;
        var card = renderHomeApiSnapshotCard();
        if (!card) return;
        if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
        section.insertBefore(card, header);
        for (var old = header; old; old = old.nextElementSibling) old.style.display = "none";
        var oldSnapshot = section.nextElementSibling;
        if (oldSnapshot && oldSnapshot.querySelector("[data-action='go-api-page']") &&
            oldSnapshot.querySelector("[data-action='sync-api-deep']")) oldSnapshot.style.display = "none";
      } catch (e) {}
    }

    function queueHomeApiSnapshotInject() {
      if (homeApiSnapshotInjectQueued || state.viewMode !== "home") return;
      homeApiSnapshotInjectQueued = true;
      if (typeof requestAnimationFrame === "function") requestAnimationFrame(injectHomeApiSnapshotCard);
      else setTimeout(injectHomeApiSnapshotCard, 0);
    }

    try {
      if (typeof MutationObserver === "function" && document.body) {
        new MutationObserver(queueHomeApiSnapshotInject).observe(document.body, { childList: true, subtree: true });
      }
    } catch (e) {}
