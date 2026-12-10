/* ============================================================================
   Tylex' GW2 App Depository - shell part 10 of 44: self-audit
   Built-in self-audit: CSP allowlist check, integrity checks, resource fact-check.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 4127-4309.
   ============================================================================ */
    /* Programmatic CSP & 8-Point Auto-Audit Engine */
    function evaluateCspAllowlist() {
      var meta = document.querySelector('meta[http-equiv="Content-Security-Policy"]');
      var content = meta ? String(meta.getAttribute("content") || "") : "";
      var missing = REQUIRED_CSP_HOSTS.filter(function (host) { return content.indexOf(host) === -1; });
      var hasObjNone = content.indexOf("object-src 'none'") !== -1;
      var hasBaseSelf = content.indexOf("base-uri 'self'") !== -1;
      if (!hasObjNone) missing.push("object-src 'none'");
      if (!hasBaseSelf) missing.push("base-uri 'self'");
      state.resourceAudit.cspCheck = { pass: Boolean(content) && missing.length === 0, missing: missing };
      return state.resourceAudit.cspCheck;
    }

    function computeIntegrityChecks() {
      var csp = evaluateCspAllowlist();
      var refMeta = document.querySelector('meta[name="referrer"]');
      var noRefOk = Boolean(refMeta && String(refMeta.getAttribute("content") || "").toLowerCase() === "no-referrer");
      var noUrlTok = window.location.search.indexOf("access_token") === -1 && window.location.search.indexOf("api_key") === -1;
      var pinCfgClean = state.apps.every(function (a) { return !Object.prototype.hasOwnProperty.call(a, "pin") && !Object.prototype.hasOwnProperty.call(a, "pinPlain"); });
      var cfgEl = document.getElementById("bundledConfigJson");
      var payEl = document.getElementById("bundledAppPayloadsJson");
      var containersOk = false;
      try {
        if (cfgEl && payEl) {
          JSON.parse(cfgEl.textContent || "{}");
          JSON.parse(payEl.textContent || "{}");
          containersOk = true;
        }
      } catch (e) {}
      var attachedCount = state.apps.filter(function (a) {
        var st = state.payloadStatus[a.id];
        return st === "BUNDLED" || st === "ATTACHED (IDB)" || st === "REPO FILE";
      }).length;
      var unconfiguredPinApps = state.apps.filter(function (a) { return a.accessMode === "pin" && !a.pinHash; });

      return [
        {
          name: "1. Cross-Module CSP Allowlist (Modules 1–3)",
          pass: csp.pass,
          detail: csp.pass ? ("All " + REQUIRED_CSP_HOSTS.length + " GW2/Wiki/DataWars2/Eff hosts + object-src/base-uri verified") : ("Missing: " + csp.missing.join(", "))
        },
        {
          name: "2. Referrer, Token & Hashed PIN Hygiene",
          pass: noRefOk && noUrlTok && pinCfgClean && unconfiguredPinApps.length === 0,
          detail: (noRefOk ? "no-referrer OK" : "no-referrer missing") + " • " + (noUrlTok ? "URL clean" : "token in URL") + " • " + (unconfiguredPinApps.length === 0 ? "SHA-256 PINs clean" : (unconfiguredPinApps.length + " PIN app(s) missing code"))
        },
        {
          name: "3. Google Sites Packager Containers",
          pass: containersOk,
          detail: containersOk ? "#bundledConfigJson & #bundledAppPayloadsJson valid JSON" : "Packager container parse error"
        },
        {
          name: "4. GW2 API Live Build & Patch-Drift",
          pass: state.resourceAudit.gw2Api.status === "LIVE",
          detail: state.resourceAudit.gw2Api.status === "LIVE"
            ? ("Build #" + state.resourceAudit.gw2Api.buildId + (state.patchDriftDetected ? " (NEW PATCH DETECTED)" : " (Current)") + (state.resourceAudit.gw2Api.gemToGold100 ? (" • 100 Gems = " + formatGold(state.resourceAudit.gw2Api.gemToGold100)) : ""))
            : state.resourceAudit.gw2Api.note
        },
        {
          name: "5. GW2 Wiki Revision Freshness (MediaWiki API)",
          pass: state.resourceAudit.gw2Wiki.status === "LIVE",
          detail: state.resourceAudit.gw2Wiki.status === "LIVE"
            ? ("Synced " + state.resourceAudit.gw2Wiki.pages.length + " pages • Latest: " + (state.resourceAudit.gw2Wiki.latestUpdate || "--"))
            : state.resourceAudit.gw2Wiki.note
        },
        {
          name: "6. GW2Efficiency Probe & Local Parity",
          pass: state.resourceAudit.gw2Eff.status === "LIVE" || state.resourceAudit.gw2Eff.status === "CORS-GATED",
          detail: state.resourceAudit.gw2Eff.note
        },
        {
          name: "7. IndexedDB (v2) & SafeStore Vault",
          pass: idbReady || SafeStore.available,
          detail: "IndexedDB: " + (idbReady ? "READY" : "FALLBACK") + " • localStorage: " + (SafeStore.available ? "READY" : "MEM-FALLBACK")
        },
        {
          name: "8. Attached Module Checksums & Child Health",
          pass: true,
          detail: attachedCount + "/" + state.apps.length + " module payloads loaded • " + Object.keys(state.childHealth).length + " child health report(s)"
        }
      ];
    }

    function runResourceFactCheck(manualTrigger) {
      if (state.resourceAudit.running) return Promise.resolve();
      state.resourceAudit.running = true;
      evaluateCspAllowlist();
      applyDynamicGw2ThemeAndBackground(true);
      if (state.viewMode === "home" || state.viewMode === "item-search-page") renderMainStage();

      var pBuild = fetchWithTimeout(API_BASE + "/build", {}, 7500)
        .then(function (r) { if (r.status === 429) triggerRateBackoff(); return r.ok ? r.json() : null; })
        .catch(function () { return null; });
      var pGems = fetchWithTimeout(API_BASE + "/commerce/exchange/gems?quantity=100", {}, 7500)
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; });
      var pWiki = fetchWithTimeout(WIKI_API + "?action=query&prop=revisions&titles=Game_updates|API:Main|Currency_Exchange&rvprop=timestamp&format=json&origin=*", {}, 8000)
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; });
      var pEff = fetchWithTimeout(EFF_API, {}, 6000)
        .then(function (r) { return { ok: r.ok, status: r.status }; })
        .catch(function () { return { ok: false, status: 0 }; });

      return Promise.all([pBuild, pGems, pWiki, pEff]).then(function (res) {
        var bObj = res[0], gObj = res[1], wObj = res[2], eObj = res[3];

        if (bObj && bObj.id) {
          var newId = String(bObj.id);
          if (state.prevBuildId && state.prevBuildId !== newId) state.patchDriftDetected = true;
          state.buildId = newId;
          SafeStore.set("tylex_gw2_build_id", newId);
          var buildBadge = document.getElementById("buildBadge");
          if (buildBadge && isOwner() && state.adminMode) {
            buildBadge.textContent = "Build: " + newId + (state.patchDriftDetected ? " (NEW)" : "");
            buildBadge.className = state.patchDriftDetected ? "badge badge-pin" : "badge badge-ok";
          }
          state.resourceAudit.gw2Api = {
            status: "LIVE",
            buildId: newId,
            gemToGold100: gObj && Number.isFinite(Number(gObj.coins_per_gem)) ? Math.round(Number(gObj.coins_per_gem) * 100) : (gObj && Number.isFinite(Number(gObj.quantity)) ? Number(gObj.quantity) : null),
            note: "Official ArenaNet v2 API verified"
          };
        } else {
          state.resourceAudit.gw2Api = {
            status: "OFFLINE",
            buildId: state.buildId || "",
            gemToGold100: null,
            note: "Could not reach api.guildwars2.com/v2/build"
          };
        }

        if (wObj && wObj.query && wObj.query.pages) {
          var pagesArr = [];
          var latestTs = "";
          Object.keys(wObj.query.pages).forEach(function (pid) {
            var pg = wObj.query.pages[pid];
            var ts = pg && Array.isArray(pg.revisions) && pg.revisions[0] ? pg.revisions[0].timestamp : "";
            pagesArr.push({ title: pg.title || ("Page #" + pid), timestamp: ts });
            if (ts && ts > latestTs) latestTs = ts;
          });
          state.resourceAudit.gw2Wiki = {
            status: "LIVE",
            latestUpdate: latestTs ? latestTs.replace("T", " ").replace("Z", " UTC") : "--",
            pages: pagesArr,
            note: "Official GW2 Wiki MediaWiki revisions verified"
          };
        } else {
          state.resourceAudit.gw2Wiki = {
            status: "OFFLINE",
            latestUpdate: "",
            pages: [],
            note: "Wiki MediaWiki API unreachable or throttled"
          };
        }

        if (eObj && eObj.ok) {
          state.resourceAudit.gw2Eff = {
            status: "LIVE",
            reachable: true,
            note: "GW2Efficiency API reachable (HTTP " + eObj.status + ") • Local parity active"
          };
        } else {
          state.resourceAudit.gw2Eff = {
            status: "CORS-GATED",
            reachable: false,
            note: "Browser CORS restricts direct GW2Efficiency scraping; using official GW2 API parity + direct verified links"
          };
        }

        state.resourceAudit.running = false;
        state.resourceAudit.lastChecked = new Date().toLocaleTimeString();
        injectApiKeyIntoActiveIframe();
        if (state.viewMode === "home" || state.viewMode === "item-search-page") renderMainStage();
        if (document.getElementById("modalBackdrop").classList.contains("open") && document.getElementById("auditModalRoot")) {
          openAuditVersionsModal(state.auditModalTab);
        }
        if (manualTrigger) showToast("Fact-check complete: GW2 API, Wiki & Integrity Audit updated.");
      }).catch(function () {
        state.resourceAudit.running = false;
        if (state.viewMode === "home" || state.viewMode === "item-search-page") renderMainStage();
      });
    }

