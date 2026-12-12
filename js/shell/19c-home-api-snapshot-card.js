/* ============================================================================
   Tylex' GW2 App Depository - shell part 19c: home-api-snapshot-card
   Home page snapshot card, using cached account data only.
   Loaded as part of the shared private shell scope.
   ============================================================================ */
    var HOME_API_SNAPSHOT_MAX_AGE_MS = 120000;
    var homeApiSnapshotCache = { sig: "", at: 0, html: "" };

    function homeApiSnapshotSignature() {
      try {
        var parts = [state.account ? (state.account.name || "1") : "0", state.lastSync, state.lastDeepSyncAt, state.apiSyncing];
        ["bankItems", "sharedInventory", "materialItems", "bltcCurrentBuys", "bltcCurrentSells", "deliveryItems", "legendaryArmory"].forEach(function (k) {
          parts.push(Array.isArray(state[k]) ? state[k].length : 0);
        });
        parts.push(Number(state.deliveryCoins || 0));
        parts.push(state.tpPrices ? Object.keys(state.tpPrices).length : 0);
        parts.push(state.itemCatalog ? Object.keys(state.itemCatalog).length : 0);
        parts.push(state.achievementsCatalog ? Object.keys(state.achievementsCatalog).length : 0);
        parts.push((state.accountAchievements || []).length, (state.wallet || []).length, (state.characters || []).length);
        var ci = state.characterInventories;
        parts.push(ci && typeof ci === "object" ? Object.keys(ci).length : 0);
        return parts.join("|");
      } catch (e) {
        return "unsigned-" + Date.now();
      }
    }

    function renderHomeApiSnapshotCard() {
      var sig = homeApiSnapshotSignature();
      var now = Date.now();
      var c = homeApiSnapshotCache;
      if (!c.html || c.sig !== sig || now - c.at > HOME_API_SNAPSHOT_MAX_AGE_MS) {
        c.html = renderApiPageSnapshotInner();
        c.sig = sig;
        c.at = now;
      }
      return "\x3csection id='homeApiSnapshotCard' class='vault-card'>" + renderGw2EfficiencyModelSection(true) + c.html + "\x3c/section>";
    }
