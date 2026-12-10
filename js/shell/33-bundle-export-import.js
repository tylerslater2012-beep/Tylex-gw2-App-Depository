/* ============================================================================
   Tylex' GW2 App Depository - shell part 33 of 44: bundle-export-import
   Export Google Sites Bundle, Import Bundle, Update Shell, file download, copy to clipboard.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 15848-16049. Changed: both export tools now call inlineSplitSiteFilesForExport() first.
   ============================================================================ */
    /* Sanitize cloned DOM before exporting so no admin state, open modals, or typed keys leak */
    function sanitizeClonedDocumentForExport(rootEl) {
      var ab = rootEl.querySelector("#adminToggleBtn");
      var aw = rootEl.querySelector("#adminWorkbench");
      var stage = rootEl.querySelector("#mainStage");
      var modal = rootEl.querySelector("#modalBackdrop");
      var modalBody = rootEl.querySelector("#modalBody");
      var toastTray = rootEl.querySelector("#toastTray");
      var keyInp = rootEl.querySelector("#vaultApiKeyInput");
      var nbAud = rootEl.querySelector("#navAuditBtn");
      var svBdg = rootEl.querySelector("#shellVerBadge");
      var tbSel = rootEl.querySelector("#gw2ThemeBiasSelect");
      var thSel = rootEl.querySelector("#gw2ThemeSelect");
      var swSel = rootEl.querySelector("#acctSwitcherSelect");
      if (ab) ab.classList.add("hidden");
      if (nbAud) nbAud.classList.add("hidden");
      if (svBdg) svBdg.classList.add("hidden");
      if (tbSel) tbSel.classList.add("hidden");
      if (thSel) thSel.classList.add("hidden");
      if (swSel) { swSel.classList.add("hidden"); swSel.innerHTML = ""; }
      if (aw) aw.classList.remove("open");
      if (stage) stage.innerHTML = "";
      if (modal) modal.classList.remove("open");
      if (modalBody) modalBody.innerHTML = "";
      if (toastTray) toastTray.innerHTML = "";
      if (keyInp) { keyInp.value = ""; keyInp.removeAttribute("value"); }
    }

    function collectCurrentBundleData() {
      return Promise.all(state.apps.map(function (a) {
        return resolveAppSrcdoc(a).then(function (html) { return { id: a.id, html: html }; });
      })).then(function (pairs) {
        var payloadsObj = {};
        var packedCount = 0;
        pairs.forEach(function (p) {
          if (p.html && p.html.trim()) {
            payloadsObj[p.id] = p.html;
            packedCount += 1;
          }
        });
        var cleanApps = state.apps.map(function (a) {
          var copy = normalizeAppRecord(a);
          delete copy.pin;
          delete copy.pinPlain;
          return copy;
        });
        return {
          configObj: {
            shellVersion: SHELL_VERSION,
            apps: cleanApps,
            whitelist: state.whitelist,
            moduleLocks: state.moduleLocks,
            versionHistory: state.versionHistory,
            psnaSpottedFeedUrl: state.psna.spottedFeedUrl || ""
          },
          payloadsObj: payloadsObj,
          packedCount: packedCount
        };
      });
    }

    /* 1-Click Google Sites Self-Contained Bundle Packager */
    function exportGoogleSitesBundle() {
      recordVersionEvent("Module 1: Shell", SHELL_VERSION, "Exported Google Sites bundle", "--");
      collectCurrentBundleData().then(function (data) {
        var clone = document.documentElement.cloneNode(true);
        sanitizeClonedDocumentForExport(clone);
        var cfgEl = clone.querySelector("#bundledConfigJson");
        var payEl = clone.querySelector("#bundledAppPayloadsJson");
        if (cfgEl) cfgEl.textContent = safeJsonForScriptTag(data.configObj);
        if (payEl) payEl.textContent = safeJsonForScriptTag(data.payloadsObj);

        return inlineSplitSiteFilesForExport(clone).then(function (inl) {
        if (inl && inl.failed) showToast(inl.failed + " site file(s) could not be embedded in the bundle. Check your connection and export again.");
        var bundleHtml = "\x3c!DOCTYPE html>\n" + clone.outerHTML;
        triggerFileDownload("tylex-gw2-google-sites-bundle.html", bundleHtml);
        openModal("Google Sites Single-File Bundle Ready (" + data.packedCount + " Apps Packed)",
          "\x3cdiv class='sub' style='margin-bottom:8px'>Downloaded \x3cstrong>tylex-gw2-google-sites-bundle.html\x3c/strong> with " + data.packedCount + " attached app module(s), hashed PIN configs (zero plaintext codes), and version history embedded cleanly inside one self-contained HTML file. Paste directly into Google Sites \x3cstrong>Embed &rarr; Embed code\x3c/strong>.\x3c/div>" +
          "\x3cdiv style='display:flex;justify-content:flex-end;margin-bottom:8px;'>\x3cbutton type='button' class='btn btn-gold' data-action='copy-bundle-textarea'>Copy Full Bundle HTML\x3c/button>\x3c/div>" +
          "\x3ctextarea id='bundleExportArea' rows='10' style='width:100%;background:var(--bg-obsidian);border:1px solid var(--border-subtle);border-radius:8px;padding:8px;font-family:monospace;font-size:0.74rem'>" + escapeHtml(bundleHtml) + "\x3c/textarea>");
        });
      });
    }

    /* Import Previous Bundle (.html) */
    function processImportedBundleHtml(rawHtml) {
      if (!rawHtml || !rawHtml.trim()) { showToast("Bundle HTML is empty."); return; }
      try {
        var parser = new DOMParser();
        var doc = parser.parseFromString(rawHtml, "text/html");
        var cfgEl = doc.querySelector("#bundledConfigJson");
        var payEl = doc.querySelector("#bundledAppPayloadsJson");
        if (!cfgEl && !payEl) {
          openModal("Bundle Data Not Found", "\x3cp>Could not find embedded Depository bundle containers (\x3ccode>#bundledConfigJson\x3c/code> / \x3ccode>#bundledAppPayloadsJson\x3c/code>) in that file. Make sure you selected an exported \x3cstrong>tylex-gw2-google-sites-bundle.html\x3c/strong> file.\x3c/p>");
          return;
        }
        var cfg = cfgEl && cfgEl.textContent ? JSON.parse(cfgEl.textContent) : {};
        var pays = payEl && payEl.textContent ? JSON.parse(payEl.textContent) : {};

        if (Array.isArray(cfg.whitelist) && cfg.whitelist.length) {
          state.whitelist = saveWhitelist(cfg.whitelist);
        }
        if (Array.isArray(cfg.apps) && cfg.apps.length) {
          state.apps = cfg.apps.map(normalizeAppRecord);
          saveApps(state.apps);
          state.apps.forEach(function (a) {
            if (!Object.prototype.hasOwnProperty.call(state.moduleLocks, a.id)) state.moduleLocks[a.id] = true;
          });
          saveModuleLocks(state.moduleLocks);
        }
        if (cfg.moduleLocks && typeof cfg.moduleLocks === "object") {
          state.moduleLocks = Object.assign(state.moduleLocks, cfg.moduleLocks);
          saveModuleLocks(state.moduleLocks);
        }
        if (Array.isArray(cfg.versionHistory) && cfg.versionHistory.length) {
          state.versionHistory = cfg.versionHistory.slice(0, 60);
          SafeStore.set("tylex_dep_ver_history_v1", JSON.stringify(state.versionHistory));
        }
        if (typeof cfg.psnaSpottedFeedUrl === "string" && cfg.psnaSpottedFeedUrl.trim() && isAllowedSpottedFeedUrl(cfg.psnaSpottedFeedUrl.trim())) {
          state.psna.spottedFeedUrl = cfg.psnaSpottedFeedUrl.trim();
          SafeStore.set("tylex_psna_feed_url_v1", state.psna.spottedFeedUrl);
        }

        var keys = Object.keys(pays || {}).filter(function (k) { return typeof pays[k] === "string" && pays[k].trim().length > 0; });
        Promise.all(keys.map(function (appId) {
          return saveAppPayloadToDb(appId, pays[appId]);
        })).then(function () {
          recordVersionEvent("Module 1: Shell", SHELL_VERSION, "Imported previous bundle (" + keys.length + " apps)", "--");
          var oldFrame = document.getElementById("activeAppIframe");
          if (oldFrame) oldFrame.removeAttribute("data-app-id");
          closeModal();
          refreshPayloadStatuses();
          renderAll();
          showToast("Imported " + keys.length + " app module(s) & " + state.whitelist.length + " whitelisted account(s) from previous bundle!");
        });
      } catch (err) {
        openModal("Import Bundle Error", "\x3cp>Could not parse the selected bundle HTML: " + escapeHtml(err.message || err) + "\x3c/p>");
      }
    }

    /* Update Shell (Module 1) */
    function processNewShellHtml(newShellHtml) {
      if (!newShellHtml || !newShellHtml.trim()) { showToast("Paste or pick a new depository-shell.html first."); return; }
      try {
        var parser = new DOMParser();
        var doc = parser.parseFromString(newShellHtml, "text/html");
        var cfgEl = doc.querySelector("#bundledConfigJson");
        var payEl = doc.querySelector("#bundledAppPayloadsJson");
        if (!cfgEl || !payEl) {
          openModal("Invalid Depository Shell (Module 1)", "\x3cp>The pasted/selected HTML does not look like a valid \x3cstrong>depository-shell.html\x3c/strong> (missing \x3ccode>#bundledConfigJson\x3c/code> and \x3ccode>#bundledAppPayloadsJson\x3c/code>).\x3c/p>");
          return;
        }
        var targetVer = extractMetaModuleVersion(newShellHtml) || "Upgraded";
        recordVersionEvent("Module 1: Shell", targetVer, "Upgraded Module 1 shell & carried over modules", fnv1aHex(newShellHtml));
        collectCurrentBundleData().then(function (data) {
          sanitizeClonedDocumentForExport(doc.documentElement);
          cfgEl.textContent = safeJsonForScriptTag(data.configObj);
          payEl.textContent = safeJsonForScriptTag(data.payloadsObj);
          return inlineSplitSiteFilesForExport(doc.documentElement).then(function (inl) {
          if (inl && inl.failed) showToast(inl.failed + " site file(s) could not be embedded in the bundle. Check your connection and try again.");
          var upgradedHtml = "\x3c!DOCTYPE html>\n" + doc.documentElement.outerHTML;
          triggerFileDownload("tylex-gw2-google-sites-bundle.html", upgradedHtml);
          openModal("Module 1 Shell Upgraded! (" + data.packedCount + " Apps Carried Over)",
            "\x3cdiv class='sub' style='margin-bottom:8px'>Your new \x3cstrong>Module 1 Depository Shell (" + escapeHtml(targetVer) + ")\x3c/strong> has been packed with all \x3cstrong>" + data.packedCount + " existing app module(s)\x3c/strong>, hashed PIN configs, and your \x3cstrong>" + state.whitelist.length + "-account whitelist\x3c/strong>. Paste the code below into Google Sites \x3cstrong>Embed &rarr; Embed code\x3c/strong> to publish the upgrade.\x3c/div>" +
            "\x3cdiv style='display:flex;justify-content:flex-end;margin-bottom:8px;'>\x3cbutton type='button' class='btn btn-gold' data-action='copy-bundle-textarea'>Copy Upgraded Bundle HTML\x3c/button>\x3c/div>" +
            "\x3ctextarea id='bundleExportArea' rows='11' style='width:100%;background:var(--bg-obsidian);border:1px solid var(--border-subtle);border-radius:8px;padding:8px;font-family:monospace;font-size:0.74rem'>" + escapeHtml(upgradedHtml) + "\x3c/textarea>");
          showToast("Upgraded Module 1 shell packed with " + data.packedCount + " app(s)!");
          });
        });
      } catch (err) {
        openModal("Shell Upgrade Error", "\x3cp>Could not parse the new shell HTML: " + escapeHtml(err.message || err) + "\x3c/p>");
      }
    }

    function triggerFileDownload(filename, contentText) {
      try {
        var blob = new Blob([contentText], { type: "text/html;charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var link = document.createElement("a");
        link.href = url; link.download = filename;
        document.body.appendChild(link); link.click(); document.body.removeChild(link);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      } catch (e) {}
    }

    function copyTextWithFallback(text, areaEl, successMsg) {
      function execFallback() {
        try {
          if (areaEl) { areaEl.select(); document.execCommand("copy"); showToast(successMsg); return; }
          var tmp = document.createElement("textarea");
          tmp.value = String(text || "");
          tmp.style.position = "fixed";
          tmp.style.opacity = "0";
          document.body.appendChild(tmp);
          tmp.focus();
          tmp.select();
          document.execCommand("copy");
          document.body.removeChild(tmp);
          showToast(successMsg);
        } catch (e) {}
      }
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        navigator.clipboard.writeText(text).then(function () { showToast(successMsg); }).catch(execFallback);
      } else {
        execFallback();
      }
    }

