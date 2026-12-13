/* ============================================================================
   Tylex' GW2 App Depository - shell part 07 of 44: module-payloads-messaging
   resolveAppSrcdoc (finds a module's HTML), data shared with modules, quick-jump and batch-attach windows.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 2984-3301.
   ============================================================================ */
    /* Resolve HTML payload for an app: compares live Repo File, Embedded Public Bundle & IndexedDB by version */
    function resolveAppSrcdoc(app) {
      if (!app) return Promise.resolve("");
      function stampMeta(html, srcLabel) {
        state.payloadStatus[app.id] = srcLabel;
        if (html) {
          var mv = extractMetaModuleVersion(html);
          state.payloadMeta[app.id] = {
            checksum: fnv1aHex(html),
            bytes: html.length,
            metaVer: mv
          };
          if (mv && compareModuleSemver(mv, app.fileVersion) > 0) {
            app.fileVersion = mv;
          }
        } else {
          state.payloadMeta[app.id] = { checksum: "--", bytes: 0, metaVer: "" };
        }
        return html;
      }

      var bundledHtml = (Object.prototype.hasOwnProperty.call(BUNDLED_PAYLOADS, app.id) && BUNDLED_PAYLOADS[app.id])
        ? String(BUNDLED_PAYLOADS[app.id])
        : "";
      var repoFile = String(app.fileHint || "").trim().replace(/^\.\//, "");
      var canFetchRepo = Boolean(
        repoFile &&
        repoFile !== "tyria-item-crafter.html" &&
        repoFile !== "tyria-interactive-map.html" &&
        repoFile.indexOf("..") === -1 &&
        /^[a-z0-9._\/-]+\.html$/i.test(repoFile) &&
        typeof fetch === "function" &&
        window.location &&
        (window.location.protocol === "https:" || window.location.protocol === "http:")
      );

      var pRepo = canFetchRepo
        ? (function () {
            var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
            var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 7000) : null;
            return fetch("./" + repoFile + "?v=" + encodeURIComponent(app.fileVersion || "") + "&_t=" + Date.now(), { cache: "no-store", signal: ctrl ? ctrl.signal : undefined })
              .then(function (r) { return r.ok ? r.text() : ""; })
              .catch(function () { return ""; })
              .finally(function () { if (timer) clearTimeout(timer); })
              .then(function (txt) {
                var clean = String(txt || "").trim();
                return (clean && /<!doctype html|<html/i.test(clean)) ? clean : "";
              });
          })()
        : Promise.resolve("");

      var pDb = (Object.prototype.hasOwnProperty.call(memPayloads, app.id) && memPayloads[app.id])
        ? Promise.resolve(String(memPayloads[app.id]))
        : loadAppPayloadFromDb(app.id);

      return Promise.all([pRepo, pDb]).then(function (res) {
        var repoHtml = res[0] || "";
        var dbHtml = res[1] || "";
        var bestHtml = "";
        var bestLabel = "NOT ATTACHED";
        var bestVer = "";

        if (bundledHtml) {
          bestHtml = bundledHtml;
          bestLabel = "BUNDLED";
          bestVer = extractMetaModuleVersion(bundledHtml);
        }
        if (repoHtml) {
          var repoVer = extractMetaModuleVersion(repoHtml);
          if (!bestHtml || compareModuleSemver(repoVer, bestVer) >= 0) {
            bestHtml = repoHtml;
            bestLabel = "REPO FILE";
            bestVer = repoVer || bestVer;
          }
        }
        if (dbHtml) {
          var dbVer = extractMetaModuleVersion(dbHtml);
          if (!bestHtml || compareModuleSemver(dbVer, bestVer) > 0) {
            bestHtml = dbHtml;
            bestLabel = "ATTACHED (IDB)";
            bestVer = dbVer || bestVer;
          }
        }
        return stampMeta(bestHtml, bestLabel);
      });
    }

    function refreshPayloadStatuses() {
      return Promise.all(state.apps.map(function (a) { return resolveAppSrcdoc(a); })).then(function () {
        if (state.viewMode !== "app-page") renderMainStage();
        renderChrome();
      });
    }

    
    /* =========================================================================
       DEPOSITORY SHELL QoL v2 (Cross-Module Data Bus, Quick-Jump Palette,
       Batch Module Attacher & Capability Health Metadata)
       ========================================================================= */
    function buildSharedModuleDataBundle() {
      return {
        token: state.apiKey || "",
        injectedByDepository: Boolean(state.apiKey && TOKEN_RE.test(state.apiKey)),
        account: state.account || null,
        tokenInfo: state.tokenInfo || null,
        wallet: state.wallet || [],
        currenciesCatalog: state.currenciesCatalog || {},
        characters: state.characters || [],
        bankItems: state.bankItems || [],
        sharedInventory: state.sharedInventory || [],
        materialItems: state.materialItems || [],
        materialCategories: state.materialCategories || {},
        legendaryArmory: state.legendaryArmory || [],
        accountAchievements: state.accountAchievements || [],
        achievementsCatalog: state.achievementsCatalog || {},
        accountRecipesMap: state.accountRecipesMap || {},
        recipesCatalog: state.recipesCatalog || {},
        itemCatalog: state.itemCatalog || {},
        tpPrices: state.tpPrices || {},
        buildId: state.buildId || "",
        lastSync: state.lastSync || "Pending"
      };
    }

    function getActiveFrameSecurityContext(expectedWin) {
      var frame = document.getElementById("activeAppIframe");
      if (!frame || !frame.contentWindow) return null;
      if (expectedWin && expectedWin !== frame.contentWindow) return null;
      var frameAppId = frame.getAttribute("data-app-id") || "";
      var appObj = state.apps.find(function (a) { return a && a.id === frameAppId; }) || null;
      var isUnlocked = Boolean(appObj && frame.getAttribute("data-unlocked") === "1" && isAppUnlocked(appObj));
      var isTrusted = Boolean(appObj && appObj.trusted === true && frame.getAttribute("data-trusted") === "1");
      var proto = window.location ? String(window.location.protocol || "") : "";
      var origin = window.location ? String(window.location.origin || "") : "";
      var hasHttpOrigin = Boolean((proto === "https:" || proto === "http:") && origin && origin !== "null");
      var isLocalFile = Boolean(proto === "file:");
      return {
        frame: frame,
        win: frame.contentWindow,
        appId: frameAppId,
        app: appObj,
        isUnlocked: isUnlocked,
        isTrusted: isTrusted,
        hasHttpOrigin: hasHttpOrigin,
        isLocalFile: isLocalFile,
        origin: origin
      };
    }

    function postToChildSecurely(ctx, payload, containsSensitiveData) {
      if (!ctx || !ctx.win || !ctx.isUnlocked) return false;
      if (containsSensitiveData && !ctx.isTrusted) return false;
      if (ctx.isTrusted) {
        if (ctx.hasHttpOrigin) {
          try {
            ctx.win.postMessage(payload, ctx.origin);
            return true;
          } catch (e) {
            return false;
          }
        }
        if (ctx.isLocalFile) {
          try {
            if (typeof window.__tylexPostSafe === "function") {
              window.__tylexPostSafe(ctx.win, payload, ctx.origin);
              return true;
            }
            return false;
          } catch (e2) {
            return false;
          }
        }
        return false;
      }
      if (containsSensitiveData) return false;
      try {
        if (ctx.hasHttpOrigin) {
          ctx.win.postMessage(payload, ctx.origin);
          return true;
        }
        if (typeof window.__tylexPostSafe === "function") {
          window.__tylexPostSafe(ctx.win, payload, ctx.origin);
          return true;
        }
        return false;
      } catch (e3) {
        return false;
      }
    }

    function buildPublicOnlyModuleDataBundle() {
      return {
        token: "",
        injectedByDepository: false,
        account: null,
        tokenInfo: null,
        wallet: [],
        currenciesCatalog: state.currenciesCatalog || {},
        characters: [],
        bankItems: [],
        sharedInventory: [],
        materialItems: [],
        materialCategories: state.materialCategories || {},
        legendaryArmory: [],
        accountAchievements: [],
        achievementsCatalog: state.achievementsCatalog || {},
        accountRecipesMap: {},
        recipesCatalog: state.recipesCatalog || {},
        itemCatalog: state.itemCatalog || {},
        tpPrices: state.tpPrices || {},
        buildId: state.buildId || "",
        lastSync: state.lastSync || "Pending"
      };
    }

    function sendSharedDataResponseToChild(targetWin, requestId) {
      var ctx = getActiveFrameSecurityContext(targetWin);
      if (!ctx || !ctx.isUnlocked) return;
      var payload = {
        type: "TYLEX_GW2_DATA_RESPONSE",
        requestId: requestId || "",
        data: ctx.isTrusted ? buildSharedModuleDataBundle() : buildPublicOnlyModuleDataBundle(),
        sentAt: Date.now()
      };
      postToChildSecurely(ctx, payload, ctx.isTrusted);
    }

    function openQuickJumpPaletteModal() {
      var pages = [
        { label: "Depository Home", sub: "Account Vault, Value Breakdown & Daily Strip", act: "go-home" },
        { label: "Universal Search", sub: "Items, Achievements, Collections, NPCs & Maps", act: "go-item-search-page" },
        { label: "To Do List", sub: "Legendary & Crafting Goals", act: "go-todo-page" },
        { label: "Daily Tasks", sub: "Daily & Weekly Objectives", act: "go-daily-tasks-page" },
        { label: "API Explorer", sub: "Inventory, Wallet, Achievements & Account", act: "go-api-page" },
        { label: "Event Timers", sub: "Live World Bosses & Meta Events", act: "go-events-page" },
        { label: "PSNA / Map Rewards / Rift Farm", sub: "Daily Agents, Recipes & Map Bonus Profit", act: "go-psna-page" },
        { label: "Festivals & Events", sub: "Seasonal & Special Event Schedule", act: "go-festivals-page" },
        { label: "BLTC Sales", sub: "Gem Store & Black Lion Promotions", act: "go-bl-sales-page" },
        { label: "Patch Notes", sub: "Latest GW2 Build & Wiki Updates", act: "go-patch-notes-page" },
        { label: "Apps Home", sub: "All Companion Modules Directory", act: "go-apps-home" }
      ];

      var pageBtnsHtml = pages.map(function (p) {
        return "\x3cbutton type='button' class='apps-dd-item' data-action='qj-nav' data-qj-act='" + escapeHtml(p.act) + "'>" +
          "\x3cspan>\x3cstrong>" + escapeHtml(p.label) + "\x3c/strong> \x3cspan class='sub'>• " + escapeHtml(p.sub) + "\x3c/span>\x3c/span>" +
          "\x3cspan class='badge'>GO\x3c/span>\x3c/button>";
      }).join("");

      var appBtnsHtml = state.apps.map(function (a, i) {
        var ready = isAppPayloadReady(a);
        var ok = isAppUnlocked(a);
        return "\x3cbutton type='button' class='apps-dd-item' data-action='qj-app' data-idx='" + i + "'>" +
          "\x3cspan>\x3cstrong>" + escapeHtml(a.name) + "\x3c/strong> \x3cspan class='sub'>(" + escapeHtml(a.fileVersion || a.version || "") + ")\x3c/span>\x3c/span>" +
          "\x3cspan class='badge " + (ready && ok ? "badge-ok" : "badge-pin") + "'>" + (!ready ? "UNATTACHED" : (ok ? "OPEN" : "LOCKED")) + "\x3c/span>\x3c/button>";
      }).join("");

      openModal("Quick Jump Palette (Ctrl+K)",
        "\x3cdiv style='display:flex;flex-direction:column;gap:12px'>" +
        "\x3cdiv style='display:flex;gap:8px;flex-wrap:wrap'>" +
        "\x3cinput type='text' class='input' id='qjUniversalSearchInput' placeholder='Jump straight to Universal Search for item/NPC/achievement...' style='flex:1;min-width:220px'/>" +
        "\x3cbutton type='button' class='btn btn-gold' data-action='qj-search-now'>Search\x3c/button>\x3c/div>" +
        "\x3cdiv>\x3cdiv class='tele-label' style='margin-bottom:6px'>Depository Pages\x3c/div>" +
        "\x3cdiv style='display:flex;flex-direction:column;gap:4px'>" + pageBtnsHtml + "\x3c/div>\x3c/div>" +
        "\x3cdiv>\x3cdiv class='tele-label' style='margin-bottom:6px'>Companion Modules (" + state.apps.length + ")\x3c/div>" +
        "\x3cdiv style='display:flex;flex-direction:column;gap:4px'>" + appBtnsHtml + "\x3c/div>\x3c/div>" +
        "\x3c/div>");
    }

    function openBatchAttachModulesModal() {
      var rowsHtml = state.apps.map(function (a, i) {
        var st = state.payloadStatus[a.id] || "NOT ATTACHED";
        var isLoaded = isAppPayloadReady(a);
        var handlesTxt = Array.isArray(a.handles) && a.handles.length ? a.handles.join(", ") : "standalone";
        return "\x3cdiv class='todo-cand-card'>" +
          "\x3cdiv>\x3cstrong style='color:var(--gold-bright)'>" + escapeHtml(a.name) + "\x3c/strong>" +
          "\x3cdiv class='sub'>File hint: <code>" + escapeHtml(a.fileHint || (a.id + ".html")) + "</code> • Handles: <code>" + escapeHtml(handlesTxt) + "</code>\x3c/div>\x3c/div>" +
          "\x3cdiv style='display:flex;gap:6px;align-items:center'>" +
          "\x3cspan class='badge " + (isLoaded ? "badge-ok" : "badge-lock") + "'>" + escapeHtml(st) + "\x3c/span>" +
          "\x3cbutton type='button' class='btn' style='min-height:30px;padding:3px 9px;font-size:0.74rem' data-action='attach-module-file' data-idx='" + i + "'>Attach\x3c/button>\x3c/div>\x3c/div>";
      }).join("");

      openModal("Batch Attach Standalone Module HTMLs",
        "\x3cdiv style='display:flex;flex-direction:column;gap:10px'>" +
        "\x3cdiv class='sub'>Select multiple \x3ccode>.html\x3c/code> files at once — filenames matching an app's <code>id</code> or <code>fileHint</code> automatically attach to that module.\x3c/div>" +
        "\x3cdiv style='display:flex;gap:8px;flex-wrap:wrap'>" +
        "\x3cbutton type='button' class='btn btn-gold' data-action='batch-pick-files'>Choose Multiple .html Files...\x3c/button>\x3c/div>" +
        "\x3cdiv style='display:flex;flex-direction:column;gap:6px'>" + rowsHtml + "\x3c/div>" +
        "\x3c/div>");
    }

    function injectApiKeyIntoActiveIframe() {
      var ctx = getActiveFrameSecurityContext();
      if (!ctx || !ctx.isUnlocked) return;
      var publicBase = {
        token: "",
        injectedByDepository: false,
        account: null,
        buildId: state.buildId || "",
        tpPrices: state.tpPrices || {},
        resourceAudit: {
          buildId: state.resourceAudit.gw2Api.buildId || state.buildId || "",
          wikiLatestUpdate: state.resourceAudit.gw2Wiki.latestUpdate || "",
          gemToGold100: state.resourceAudit.gw2Api.gemToGold100
        }
      };
      if (ctx.isTrusted) {
        var trustedBase = Object.assign({}, publicBase, {
          token: state.apiKey || "",
          injectedByDepository: Boolean(state.apiKey && TOKEN_RE.test(state.apiKey)),
          account: state.account || null
        });
        postToChildSecurely(ctx, Object.assign({ type: "TYLEX_GW2_TOKEN" }, trustedBase), true);
        postToChildSecurely(ctx, Object.assign({ type: "TYLEX_GW2_STATE_SYNC" }, trustedBase), true);
        return;
      }
      postToChildSecurely(ctx, Object.assign({ type: "TYLEX_GW2_STATE_SYNC" }, publicBase), false);
    }

