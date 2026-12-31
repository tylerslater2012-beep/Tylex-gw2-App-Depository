/* ============================================================================
   Tylex' GW2 App Depository - shell part 32 of 44: main-stage-render
   renderMainStage (chooses which page to draw, including the sandboxed module frame), navigateToView, renderAll.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 15648-15847.
   ============================================================================ */
    var __renderStageRafId = 0;
    function renderMainStage(immediate) {
      noteShellNavigation();
      if (immediate === true) {
        if (__renderStageRafId) {
          cancelAnimationFrame(__renderStageRafId);
          __renderStageRafId = 0;
        }
        renderMainStageNow();
        return;
      }
      if (__renderStageRafId) return;
      if (typeof requestAnimationFrame === "function") {
        __renderStageRafId = requestAnimationFrame(function () {
          __renderStageRafId = 0;
          renderMainStageNow();
        });
      } else {
        renderMainStageNow();
      }
    }

    function renderMainStageNow() {
      var stage = document.getElementById("mainStage");
      if (!stage) return;
      var focusSnap = captureFocusedInputState();
      var showAdminTools = isOwner() && state.adminMode;
      try {

      if (state.viewMode === "api-page") {
        stage.innerHTML = renderApiExplorerPage();
        restoreFocusedInputState(focusSnap);
        return;
      }
      if (state.viewMode === "events-page") {
        stage.innerHTML = renderEventTimersPage();
        restoreFocusedInputState(focusSnap);
        return;
      }
      if (state.viewMode === "psna-page") {
        stage.innerHTML = renderPsnaPage();
        restoreFocusedInputState(focusSnap);
        return;
      }
      if (state.viewMode === "festivals-page") {
        stage.innerHTML = renderFestivalsPage();
        restoreFocusedInputState(focusSnap);
        return;
      }
      if (state.viewMode === "bl-sales-page") {
        stage.innerHTML = renderBlSalesPage();
        restoreFocusedInputState(focusSnap);
        return;
      }
      if (state.viewMode === "patch-notes-page") {
        stage.innerHTML = renderPatchNotesPage();
        restoreFocusedInputState(focusSnap);
        return;
      }
      if (state.viewMode === "item-search-page") {
        stage.innerHTML = renderItemSearchPage();
        restoreFocusedInputState(focusSnap);
        return;
      }
      if (state.viewMode === "todo-page") {
        stage.innerHTML = renderTodoPage();
        restoreFocusedInputState(focusSnap);
        return;
      }
      if (state.viewMode === "daily-tasks-page") {
        stage.innerHTML = renderDailyTasksPage();
        restoreFocusedInputState(focusSnap);
        return;
      }
      if (state.viewMode === "contact-page") {
        stage.innerHTML = renderContactRequestsPage();
        restoreFocusedInputState(focusSnap);
        return;
      }
      if (state.viewMode === "support-page") {
        stage.innerHTML = renderSiteSupportPage();
        restoreFocusedInputState(focusSnap);
        return;
      }
            if (state.viewMode === "home") {
        stage.innerHTML = renderGuestOnboardingCard() + renderVaultSection() +
          (showAdminTools ? renderResourceAuditStrip() : "") +
          "\x3csection class='dir-card'>\x3cdiv style='display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px'>" +
          "\x3cdiv>\x3cstrong style='color:var(--gold-bright);font-size:1.02rem'>Depository Companion App Directory\x3c/strong>" +
          "\x3cdiv class='sub'>" + (showAdminTools
            ? "Admin Mode Active: Attach or update standalone .html modules, configure Whitelist or Guild PIN locks, clone modules, upgrade Module 1 Shell, or export your Google Sites Bundle."
            : "Each app runs in its own isolated full-width module with central GW2 API injection and live account sync.") + "\x3c/div>\x3c/div>" +
          "\x3cdiv style='display:flex;gap:8px;flex-wrap:wrap;'>" +
          (showAdminTools ? "\x3cbutton type='button' class='btn btn-emerald' data-action='export-google-sites-bundle'>Export Google Sites Bundle\x3c/button>" : "") +
          "\x3cbutton type='button' class='btn' data-action='go-apps-home'>Open Apps Home &rarr;\x3c/button>\x3c/div>\x3c/div>" +
          renderDirectoryCards() + "\x3c/section>";
        restoreFocusedInputState(focusSnap);
        return;
      }
      if (state.viewMode === "apps-home") {
        stage.innerHTML = "\x3csection class='dir-card'>\x3cdiv style='display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px'>" +
          "\x3cdiv>\x3ch2 style='margin:0;color:var(--gold-bright)'>Apps Home Directory\x3c/h2>\x3cdiv class='sub'>" + (showAdminTools
            ? "Admin Mode Active: Open any app, attach/update its standalone .html module, clone an entry, or manage Whitelist / Guild PIN access."
            : "Select an app below—or hover / long-press Apps in the top bar anytime.") + "\x3c/div>\x3c/div>" +
          "\x3cbutton type='button' class='btn' data-action='go-home'>&larr; Depository Home\x3c/button>\x3c/div>" +
          renderDirectoryCards() + "\x3c/section>";
        return;
      }

      var app = state.apps.find(function (x) { return x.id === state.activeAppId; }) || state.apps[0];
      if (!app) { state.viewMode = "apps-home"; renderMainStage(); return; }
      var unlocked = isAppUnlocked(app);
      if (!unlocked) {
        var curLiveSt = getEffectiveModuleStatus(app);
        if (curLiveSt === "maintenance" || curLiveSt === "offline") {
          stage.innerHTML = renderStatusGateBanner(app, curLiveSt);
          restoreFocusedInputState(focusSnap);
          return;
        }
        if (app.accessMode === "pin") {
          stage.innerHTML = renderPinGateBanner(app);
          restoreFocusedInputState(focusSnap);
          return;
        }
        stage.innerHTML = "\x3csection class='app-page-shell'>\x3cdiv class='lock-banner'>\x3cspan class='badge badge-lock'>WHITELIST LOCKED APP\x3c/span>" +
          "\x3ch3 style='margin:0;color:#fecdd3'>" + escapeHtml(app.name) + " Requires Whitelist Authorization\x3c/h3>" +
          "\x3cdiv class='sub' style='max-width:540px'>Sync a valid GW2 API key on Depository Home whose /v2/account login name is on the whitelist.\x3c/div>" +
          "\x3cdiv style='display:flex;gap:8px;margin-top:6px'>\x3cbutton type='button' class='btn btn-gold' data-action='go-home'>Go to Account Vault &amp; Sync Key\x3c/button>\x3cbutton type='button' class='btn' data-action='go-apps-home'>&larr; Apps Home\x3c/button>\x3c/div>\x3c/div>\x3c/section>";
        return;
      }

      var existingFrame = document.getElementById("activeAppIframe");
      if (existingFrame && existingFrame.getAttribute("data-app-id") === app.id && existingFrame.getAttribute("data-unlocked") === "1") {
        if (resolveAppEmbedUrl(app)) {
          postEmbedConfigToFrame(app, existingFrame);
        } else {
          injectApiKeyIntoActiveIframe();
        }
        dispatchPendingDeepLink();
        dispatchPendingAtlasWaypointFocus();
        return;
      }

      var embedUrl = resolveAppEmbedUrl(app);
      if (embedUrl) {
        stage.innerHTML = "\x3csection class='app-page-shell'>\x3cdiv id='appIframeHost'></x3cdiv>\x3c/section>";
        var embedHost = document.getElementById("appIframeHost");
        if (!embedHost) return;
        var embedFrame = document.createElement("iframe");
        embedFrame.className = "app-iframe";
        embedFrame.id = "activeAppIframe";
        embedFrame.setAttribute("data-app-id", app.id);
        embedFrame.setAttribute("data-unlocked", "1");
        embedFrame.setAttribute("data-trusted", app.trusted ? "1" : "0");
        embedFrame.setAttribute("data-embed-origin", embedOriginOf(embedUrl));
        embedFrame.setAttribute("sandbox", "allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox");
        embedFrame.setAttribute("referrerpolicy", "no-referrer");
        embedFrame.setAttribute("allow", "clipboard-write");
        embedFrame.src = embedUrl;
        embedFrame.addEventListener("load", function () {
          postEmbedConfigToFrame(app, embedFrame);
          setTimeout(function () { postEmbedConfigToFrame(app, embedFrame); }, 250);
          setTimeout(function () { postEmbedConfigToFrame(app, embedFrame); }, 900);
        });
        embedHost.appendChild(embedFrame);
        return;
      }

      stage.innerHTML = "\x3csection class='app-page-shell'>\x3cdiv id='appIframeHost' class='sub' style='padding:14px'>Loading full app suite...\x3c/div>\x3c/section>";
      resolveAppSrcdoc(app).then(function (srcDoc) {
        if (state.viewMode !== "app-page" || state.activeAppId !== app.id) return;
        var host = document.getElementById("appIframeHost");
        if (!host) return;
        if (!srcDoc) {
          var aIdx = state.apps.findIndex(function (x) { return x.id === app.id; });
          if (isOwner() && state.adminMode) {
            host.innerHTML = "\x3cdiv class='attach-banner'>\x3cspan class='badge'>ADMIN: MODULE NOT YET ATTACHED\x3c/span>" +
              "\x3ch3 style='margin:0;color:var(--gold-bright)'>Attach Standalone File for " + escapeHtml(app.name) + "\x3c/h3>" +
              "\x3cdiv class='sub' style='max-width:560px'>Select your standalone \x3cstrong>" + escapeHtml(app.fileHint || (app.id + ".html")) + "\x3c/strong> file (or paste its HTML) to load it into IndexedDB and include it in your 1-click Google Sites Bundle.\x3c/div>" +
              "\x3cdiv style='display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;'>\x3cbutton type='button' class='btn btn-emerald' data-action='attach-module-file' data-idx='" + aIdx + "'>Attach .html File\x3c/button>" +
              "\x3cbutton type='button' class='btn btn-gold' data-action='open-paste-module-modal' data-idx='" + aIdx + "'>Paste HTML Code\x3c/button>" +
              "\x3cbutton type='button' class='btn' data-action='go-apps-home'>&larr; Apps Directory\x3c/button>\x3c/div>\x3c/div>";
          } else {
            host.innerHTML = "\x3cdiv class='attach-banner'>\x3cspan class='badge'>MODULE OFFLINE\x3c/span>" +
              "\x3ch3 style='margin:0;color:var(--gold-bright)'>" + escapeHtml(app.name) + " Is Currently Being Updated\x3c/h3>" +
              "\x3cdiv class='sub' style='max-width:520px'>This companion module has not been published into the active bundle yet. Please check back shortly or return to Apps Home.\x3c/div>" +
              "\x3cdiv style='display:flex;gap:8px;margin-top:6px;'>\x3cbutton type='button' class='btn' data-action='go-apps-home'>&larr; Apps Directory\x3c/button>\x3c/div>\x3c/div>";
          }
          return;
        }
        host.className = "";
        host.style.padding = "0";
        var frame = document.createElement("iframe");
        frame.className = "app-iframe";
        frame.id = "activeAppIframe";
        frame.setAttribute("data-app-id", app.id);
        frame.setAttribute("data-unlocked", "1");
        frame.setAttribute("data-trusted", app.trusted ? "1" : "0");
        frame.setAttribute("sandbox", app.trusted ? "allow-scripts allow-same-origin allow-forms allow-popups" : "allow-scripts allow-forms allow-popups");
        frame.srcdoc = srcDoc;
        frame.addEventListener("load", function () {
          injectApiKeyIntoActiveIframe();
          dispatchPendingDeepLink();
          dispatchPendingAtlasWaypointFocus();
          setTimeout(function () { injectApiKeyIntoActiveIframe(); dispatchPendingDeepLink(); }, 250);
          setTimeout(function () { injectApiKeyIntoActiveIframe(); dispatchPendingDeepLink(); }, 900);
        });
        host.innerHTML = "";
        host.appendChild(frame);
      });
      } catch (renderErr) {
        var errMsg = String(renderErr && renderErr.message ? renderErr.message : renderErr);
        stage.innerHTML = "<section class='dir-card'><div class='lock-banner'><span class='badge badge-lock'>STAGE RENDER RECOVERY</span>" +
          "<h3 style='margin:0;color:#fecdd3'>View Render Interrupted (" + escapeHtml(state.viewMode || "home") + ")</h3>" +
          "<div class='sub'>" + escapeHtml(errMsg) + "</div>" +
          "<div style='display:flex;gap:8px;margin-top:6px'><button type='button' class='btn btn-gold' data-action='go-home'>Return to Depository Home</button></div>" +
          "</div></section>";
      }
    }

    /* Embedded app support: a registry entry may carry an https embedUrl instead of a
       bundled HTML payload. The frame is mounted with src (never srcdoc) and receives a
       small config message on load. No API key, token or PIN is ever posted to it. */
    function resolveAppEmbedUrl(app) {
      var raw = app && app.embedUrl ? String(app.embedUrl).trim() : "";
      if (!raw) return "";
      try {
        var u = new URL(raw);
        if (u.protocol !== "https:") return "";
        if (u.username || u.password) return "";
        return u.href;
      } catch (e) {
        return "";
      }
    }

    function embedOriginOf(url) {
      try {
        return new URL(String(url || "")).origin;
      } catch (e) {
        return "";
      }
    }

    function postEmbedConfigToFrame(app, frame) {
      var embedUrl = resolveAppEmbedUrl(app);
      if (!embedUrl || !frame || !frame.contentWindow) return false;
      var targetOrigin = embedOriginOf(embedUrl);
      if (!targetOrigin || targetOrigin === "null") return false;
      var acct = currentAccountLower();
      var payload = {
        type: "TYLEX_EMBED_CONFIG",
        appId: app.id,
        mode: app.accessMode === "pin" ? "pin" : "public",
        shellOrigin: (window.location && window.location.origin) ? String(window.location.origin) : "",
        account: acct || null,
        unlocked: isAppUnlocked(app)
      };
      try {
        frame.contentWindow.postMessage(payload, targetOrigin);
        return true;
      } catch (e) {
        return false;
      }
    }

    function navigateToView(nextMode) {
      var mode = String(nextMode || "home");
      state.viewMode = mode;
      state.pinErrorMsg = "";
      var aw = document.getElementById("appsDdWrap");
      if (aw) aw.classList.remove("open");
      renderChrome();
      renderMainStage();
    }

    function renderAll(forceRender) { renderChrome(Boolean(forceRender)); renderMainStage(Boolean(forceRender)); }

