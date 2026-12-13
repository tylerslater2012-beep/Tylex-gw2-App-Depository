/* ============================================================================
   Tylex' GW2 App Depository - shell part 44 of 44: start
   Starts the site (runs last).
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, line 19970. Added: the fallback fetch line.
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
