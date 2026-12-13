/* ============================================================================
   Tylex' GW2 App Depository - shell part 44 of 44: start
   Starts the site (runs last).
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, line 19970. Added: the fallback fetch line.
   Added: faster item-name lookup for the account value model (same results, about 100x quicker).
   Added: timing probe (diagnostic only). It writes "[perf] step ms" to the console when a step
   blocks the page for more than 150 ms. It logs only step names, page names and milliseconds:
   never keys, account data or values. Remove this block once the lag is fixed.
   ============================================================================ */
    var __PERF_MIN_MS = 150;
    function __perfLog(label, t0) {
      try {
        var ms = Math.round(performance.now() - t0);
        if (ms > __PERF_MIN_MS) console.log("[perf] " + label + " " + ms + "ms");
      } catch (e) {}
    }
    function __perfWrap(label, getFn, setFn) {
      try {
        var orig = getFn();
        if (typeof orig !== "function") return;
        setFn(function () {
          var t0 = performance.now();
          try {
            return orig.apply(this, arguments);
          } finally {
            __perfLog(label + " [" + String(state.viewMode || "") + "]", t0);
          }
        });
      } catch (e) {}
    }
    /* Faster name lookup for the account value model (same results as before).
       The old version scanned the whole item catalog for every unlock name, which took about 8 seconds
       per recalculation on a large account. This builds a sorted name index once per catalog size. */
    var __itemNameIdx = { hint: -2, exact: null, names: null };
    var __itemNameHintSize = -1;
    function __buildItemNameIndex() {
      if (__itemNameIdx.exact && __itemNameIdx.hint === __itemNameHintSize) return __itemNameIdx;
      var cat = state.itemCatalog || {};
      var keys = Object.keys(cat);
      var exact = Object.create(null);
      for (var i = 0; i !== keys.length; i += 1) {
        var m = cat[keys[i]];
        if (!m || !m.name) continue;
        var mn = normalizeItemLookupKey(m.name);
        if (!exact[mn]) exact[mn] = [];
        exact[mn].push(Number(keys[i]));
      }
      __itemNameIdx = { hint: __itemNameHintSize, exact: exact, names: Object.keys(exact).sort() };
      return __itemNameIdx;
    }
    function __itemCopperForCatalogId(idNum) {
      var m = state.itemCatalog[idNum];
      if (!m) return 0;
      var tp = state.tpPrices[idNum] || state.unlockItemPrices[idNum] || null;
      if (tp && tp.sells && Number(tp.sells.unit_price || 0) > 0) return Number(tp.sells.unit_price);
      if (tp && tp.buys && Number(tp.buys.unit_price || 0) > 0) return Number(tp.buys.unit_price);
      var flags = Array.isArray(m.flags) ? m.flags : [];
      if (flags.indexOf("NoSell") === -1 && Number(m.vendor_value || 0) > 0) return Number(m.vendor_value);
      return 0;
    }
    findMatchingItemCopperByName = function (nameStr) {
      var q = normalizeItemLookupKey(nameStr || "");
      if (!q || 3 > q.length) return 0;
      var idx = __buildItemNameIndex();
      var best = 0;
      function take(name) {
        var ids = idx.exact[name];
        if (!ids) return;
        for (var a = 0; a !== ids.length; a += 1) {
          var v = __itemCopperForCatalogId(ids[a]);
          if (v > best) best = v;
        }
      }
      take(q);
      take("mini " + q);
      if (q.indexOf("mini ") === 0) take(q.slice(5));
      for (var len = 0; q.length >= len; len += 1) take(q.slice(0, len));
      var lo = 0;
      var hi = idx.names.length;
      while (hi > lo) {
        var mid = (lo + hi) >> 1;
        if (q > idx.names[mid]) lo = mid + 1;
        else hi = mid;
      }
      for (var n = lo; idx.names.length > n && idx.names[n].indexOf(q) === 0; n += 1) take(idx.names[n]);
      if (0 >= best && state.dwNameToIds && typeof state.dwNameToIds === "object") {
        var dwIds = state.dwNameToIds[q] || state.dwNameToIds["mini " + q] || null;
        if (Array.isArray(dwIds)) {
          for (var di = 0; dwIds.length > di; di += 1) {
            var did = Number(dwIds[di] || 0);
            var dtp = did > 0 ? (state.tpPrices[did] || state.unlockItemPrices[did] || null) : null;
            var dv = dtp && dtp.sells && Number(dtp.sells.unit_price || 0) > 0 ? Number(dtp.sells.unit_price) : (dtp && dtp.buys && Number(dtp.buys.unit_price || 0) > 0 ? Number(dtp.buys.unit_price) : 0);
            if (dv > best) best = dv;
          }
        }
      }
      return best;
    };
    var __origEffModelForIdx = computeGw2EfficiencyAccountModel;
    computeGw2EfficiencyAccountModel = function () {
      try { __itemNameHintSize = Object.keys(state.itemCatalog || {}).length; } catch (e) {}
      return __origEffModelForIdx.apply(this, arguments);
    };

    __perfWrap("renderMainStageNow", function () { return renderMainStageNow; }, function (f) { renderMainStageNow = f; });
    __perfWrap("renderChrome", function () { return renderChrome; }, function (f) { renderChrome = f; });
    __perfWrap("computeGw2EfficiencyAccountModel", function () { return computeGw2EfficiencyAccountModel; }, function (f) { computeGw2EfficiencyAccountModel = f; });
    __perfWrap("buildAggregatedAccountItems", function () { return buildAggregatedAccountItems; }, function (f) { buildAggregatedAccountItems = f; });
    __perfWrap("renderApiPageSnapshotInner", function () { return renderApiPageSnapshotInner; }, function (f) { renderApiPageSnapshotInner = f; });
    __perfWrap("syncBuildAndAccount", function () { return syncBuildAndAccount; }, function (f) { syncBuildAndAccount = f; });
    __perfWrap("runResourceFactCheck", function () { return runResourceFactCheck; }, function (f) { runResourceFactCheck = f; });
    __perfWrap("applyDynamicGw2ThemeAndBackground", function () { return applyDynamicGw2ThemeAndBackground; }, function (f) { applyDynamicGw2ThemeAndBackground = f; });
    try {
      document.addEventListener("click", function (ev) {
        var t0 = performance.now();
        var node = ev && ev.target && ev.target.closest ? ev.target.closest("[data-action]") : null;
        var act = node ? String(node.getAttribute("data-action") || "") : "(none)";
        setTimeout(function () { __perfLog("click " + act + " until idle", t0); }, 0);
      }, true);
    } catch (e) {}

    bootDepository();
    setTimeout(hydratePublicFallbackFromSiteFiles, 6000);
