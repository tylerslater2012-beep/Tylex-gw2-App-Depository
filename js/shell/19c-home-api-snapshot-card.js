/* ============================================================================
   Tylex' GW2 App Depository - shell part 19c: home-api-snapshot-card
   Home page snapshot card, using cached account data and an independent toggle.
   Loaded as part of the shared private shell scope.
   ============================================================================ */
    var HOME_API_SNAPSHOT_CARD_KEY = "tylex_home_api_snap_card_v1";
    var homeApiSnapshotInjectQueued = false;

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
        escapeHtml(collapsed ? "Expand" : "Collapse") + "\x3c/button>" + snapshot + "\x3c/section>";
      var card = holder.firstChild;
      var grid = card && card.querySelector(".api-snap-grid");
      if (collapsed && grid) grid.parentNode.removeChild(grid);
      return card;
    }

    function injectHomeApiSnapshotCard() {
      homeApiSnapshotInjectQueued = false;
      try {
        if (state.viewMode !== "home") return;
        var cd = document.getElementById("homeDailyResetCd");
        if (!cd || !cd.parentNode || !cd.parentNode.parentNode || !cd.parentNode.parentNode.parentNode) return;
        var strip = cd.parentNode.parentNode.parentNode;
        if (!strip.parentNode) return;
        var mapCard = document.getElementById("homeMbrpCard");
        var anchor = mapCard && mapCard.parentNode === strip.parentNode ? mapCard : strip;
        var existing = document.getElementById("homeApiSnapshotCard");
        if (existing && existing.previousSibling === anchor) return;
        var card = renderHomeApiSnapshotCard();
        if (!card) return;
        if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
        anchor.parentNode.insertBefore(card, anchor.nextSibling);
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
          card.parentNode.removeChild(card);
          injectHomeApiSnapshotCard();
        } catch (e) {}
      });
    } catch (e) {}
