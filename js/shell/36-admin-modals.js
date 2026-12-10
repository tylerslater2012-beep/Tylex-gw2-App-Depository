/* ============================================================================
   Tylex' GW2 App Depository - shell part 36 of 44: admin-modals
   Audit & Versions window, PIN config, import bundle, update shell, whitelist, add / paste / edit app windows.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 16538-16748.
   ============================================================================ */
    /* 2-Tab Audit, Resource Fact-Check & Module File Versions Modal */
    function openAuditVersionsModal(tabName) {
      state.auditModalTab = tabName || state.auditModalTab || "resources";
      var curTab = state.auditModalTab;
      var checks = computeIntegrityChecks();
      var ra = state.resourceAudit;

      var tabsHtml = "\x3cdiv id='auditModalRoot'>\x3cdiv class='subtab-bar' style='margin-bottom:12px'>" +
        "\x3cbutton type='button' class='" + (curTab === "resources" ? "subtab-btn active" : "subtab-btn") + "' data-action='switch-audit-tab' data-audit-tab='resources'>Live Resource Fact-Check &amp; 8-Point Audit\x3c/button>" +
        "\x3cbutton type='button' class='" + (curTab === "versions" ? "subtab-btn active" : "subtab-btn") + "' data-action='switch-audit-tab' data-audit-tab='versions'>Module File Versions &amp; History Ledger\x3c/button>" +
        "\x3c/div>";

      var body = "";
      if (curTab === "resources") {
        body += "\x3cdiv style='display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px'>" +
          "\x3cdiv class='sub'>Last live verification: \x3cstrong>" + escapeHtml(ra.lastChecked) + "\x3c/strong>\x3c/div>" +
          "\x3cbutton type='button' class='btn btn-sky' data-action='run-fact-check'>" + (ra.running ? "Fact-Checking..." : "Re-Run Live Fact-Check") + "\x3c/button>\x3c/div>" +
          "\x3cdiv class='vault-grid' style='margin-bottom:12px'>" +
          "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>GW2 API (Official)\x3c/div>\x3cdiv class='tele-val'>" + escapeHtml(ra.gw2Api.status) + (ra.gw2Api.buildId ? (" • #" + escapeHtml(ra.gw2Api.buildId)) : "") + "\x3c/div>\x3cdiv class='tele-sub'>" + (ra.gw2Api.gemToGold100 ? ("100 Gems → " + escapeHtml(formatGold(ra.gw2Api.gemToGold100))) : escapeHtml(ra.gw2Api.note)) + "\x3c/div>\x3c/div>" +
          "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>GW2 Wiki (MediaWiki)\x3c/div>\x3cdiv class='tele-val'>" + escapeHtml(ra.gw2Wiki.status) + "\x3c/div>\x3cdiv class='tele-sub'>Latest rev: " + escapeHtml(ra.gw2Wiki.latestUpdate || "--") + " • \x3ca class='ext-link' href='https://wiki.guildwars2.com/wiki/Game_updates' target='_blank' rel='noopener noreferrer'>Game Updates\x3c/a>\x3c/div>\x3c/div>" +
          "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>GW2Efficiency\x3c/div>\x3cdiv class='tele-val'>" + escapeHtml(ra.gw2Eff.status) + "\x3c/div>\x3cdiv class='tele-sub'>" + escapeHtml(ra.gw2Eff.note) + " • \x3ca class='ext-link' href='https://gw2efficiency.com/' target='_blank' rel='noopener noreferrer'>Open Site\x3c/a>\x3c/div>\x3c/div>" +
          "\x3c/div>" +
          "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>\x3cth>Integrity Audit Check\x3c/th>\x3cth>Status\x3c/th>\x3cth>Live Detail\x3c/th>\x3c/tr>\x3c/thead>\x3ctbody>" +
          checks.map(function (c) {
            return "\x3ctr>\x3ctd>\x3cstrong>" + escapeHtml(c.name) + "\x3c/strong>\x3c/td>\x3ctd>\x3cspan class='" + (c.pass ? "badge badge-ok" : "badge badge-pin") + "'>" + (c.pass ? "PASS" : "CHECK") + "\x3c/span>\x3c/td>\x3ctd class='sub' style='white-space:normal'>" + escapeHtml(c.detail) + "\x3c/td>\x3c/tr>";
          }).join("") +
          "\x3c/tbody>\x3c/table>\x3c/div>";
      } else {
        body += "\x3cdiv class='table-wrap' style='margin-bottom:12px'>\x3ctable>\x3cthead>\x3ctr>\x3cth>Module\x3c/th>\x3cth>File Version\x3c/th>\x3cth>Access Mode\x3c/th>\x3cth>Payload / FNV-1a\x3c/th>\x3cth>Health\x3c/th>\x3c/tr>\x3c/thead>\x3ctbody>" +
          "\x3ctr>\x3ctd>\x3cstrong>Module 1: Depository Shell\x3c/strong>\x3c/td>\x3ctd>\x3cspan class='badge badge-ok'>" + escapeHtml(SHELL_VERSION) + "\x3c/span>\x3c/td>\x3ctd>Owner Admin Gate\x3c/td>\x3ctd class='sub'>Active Host\x3c/td>\x3ctd>\x3cspan class='badge badge-ok'>LIVE\x3c/span>\x3c/td>\x3c/tr>" +
          state.apps.map(function (a) {
            var pm = state.payloadMeta[a.id] || { checksum: "--", bytes: 0 };
            var ps = state.payloadStatus[a.id] || "NOT ATTACHED";
            var ch = state.childHealth[a.id];
            var accTxt = a.accessMode === "pin" ? ("PIN v" + (a.pinVersion || 0) + (a.pinHash ? " (SHA-256)" : " (UNSET)")) : a.accessMode.toUpperCase();
            return "\x3ctr>\x3ctd>\x3cstrong>" + escapeHtml(a.name) + "\x3c/strong>\x3c/td>\x3ctd>\x3cspan class='badge'>" + escapeHtml(a.fileVersion || a.version || "v1.0.0") + "\x3c/span>\x3c/td>\x3ctd>" + escapeHtml(accTxt) + "\x3c/td>\x3ctd class='sub'>" + escapeHtml(ps) + (pm.bytes ? (" • " + escapeHtml(pm.checksum) + " (" + Math.round(pm.bytes / 1024) + " KB)") : "") + "\x3c/td>\x3ctd>" + (ch ? ("\x3cspan class='" + (ch.ok ? "badge badge-ok" : "badge badge-pin") + "'>" + escapeHtml(ch.status || "OK") + "\x3c/span>") : "\x3cspan class='sub'>Standby\x3c/span>") + "\x3c/td>\x3c/tr>";
          }).join("") +
          "\x3c/tbody>\x3c/table>\x3c/div>" +
          "\x3cstrong style='color:var(--gold-bright);font-size:0.88rem'>Recorded Version &amp; Packager History Ledger (" + state.versionHistory.length + ")\x3c/strong>" +
          "\x3cdiv class='table-wrap' style='margin-top:6px'>\x3ctable>\x3cthead>\x3ctr>\x3cth>Timestamp\x3c/th>\x3cth>Module\x3c/th>\x3cth>Version\x3c/th>\x3cth>Event\x3c/th>\x3cth>FNV-1a\x3c/th>\x3c/tr>\x3c/thead>\x3ctbody>" +
          (state.versionHistory.length
            ? state.versionHistory.slice(0, 30).map(function (ev) {
                return "\x3ctr>\x3ctd class='sub'>" + escapeHtml(String(ev.ts || "").replace("T", " ").slice(0, 19)) + "\x3c/td>\x3ctd>" + escapeHtml(ev.module) + "\x3c/td>\x3ctd>\x3cspan class='badge'>" + escapeHtml(ev.version) + "\x3c/span>\x3c/td>\x3ctd class='sub' style='white-space:normal'>" + escapeHtml(ev.action) + "\x3c/td>\x3ctd>\x3ccode>" + escapeHtml(ev.checksum || "--") + "\x3c/code>\x3c/td>\x3c/tr>";
              }).join("")
            : "\x3ctr>\x3ctd colspan='5' class='sub' style='text-align:center;padding:14px'>No version events recorded yet. Attaching modules, setting PINs, exporting bundles, or upgrading shells logs real entries here.\x3c/td>\x3c/tr>") +
          "\x3c/tbody>\x3c/table>\x3c/div>";
      }

      openModal("Module File Versions & Live Resource Fact-Check", tabsHtml + body + "\x3c/div>");
    }

    /* Owner PIN Configuration Modal (Per-App Hashed Guild PIN + Hint + Rotate/Revoke) */
    function openPinConfigModal(idx) {
      var app = state.apps[idx];
      if (!app) return;
      var savedAccounts = Object.keys(state.pinUnlocks || {}).filter(function (acctKey) {
        return isAppPinUnlockedForAccount(app, acctKey);
      });
      openModal("Configure Guild PIN / Access Code — " + app.name,
        "\x3cdiv style='display:flex;flex-direction:column;gap:10px'>" +
        "\x3cinput type='hidden' id='pinCfgIdx' value='" + idx + "'/>" +
        "\x3cdiv class='sub'>PIN codes are stored as salted \x3cstrong>SHA-256 hashes\x3c/strong> inside the exported bundle (never plain text). Once a guild member unlocks this module with their GW2 API key synced, their unlock binds to their GW2 account name and persists automatically.\x3c/div>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;gap:8px;align-items:center'>" +
        "\x3cspan class='badge'>Current Mode: " + escapeHtml(app.accessMode.toUpperCase()) + "\x3c/span>" +
        "\x3cspan class='" + (app.pinHash ? "badge badge-ok" : "badge badge-pin") + "'>" + (app.pinHash ? ("PIN Active (v" + app.pinVersion + ")") : "No PIN Configured Yet") + "\x3c/span>" +
        "\x3cspan class='badge badge-mod-lock'>Owner (tylex.3457): Auto-Bypass\x3c/span>\x3c/div>" +
        "\x3cdiv>\x3clabel class='sub' style='display:block;margin-bottom:4px'>New Guild PIN / Access Code (min 4 chars; changing rotates PIN version &amp; revokes prior unlocks):\x3c/label>" +
        "\x3cinput type='password' class='input' id='pinCfgCodeInput' placeholder='Enter new guild access code...' autocomplete='off' style='width:100%'/>\x3c/div>" +
        "\x3cdiv>\x3clabel class='sub' style='display:block;margin-bottom:4px'>Optional Public Hint (shown on the PIN prompt):\x3c/label>" +
        "\x3cinput type='text' class='input' id='pinCfgHintInput' value='" + escapeHtml(app.pinHint || "") + "' placeholder='e.g. Ask Tylex in Guild Discord for our WvW code' style='width:100%'/>\x3c/div>" +
        "\x3cdiv class='sub'>Local browser accounts currently unlocked for this module: " + (savedAccounts.length ? escapeHtml(savedAccounts.join(", ")) : "None on this browser") + "\x3c/div>" +
        "\x3cdiv style='display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;margin-top:4px'>" +
        "\x3cdiv style='display:flex;gap:6px;flex-wrap:wrap'>" +
        (app.pinHash ? "\x3cbutton type='button' class='btn btn-crimson' data-action='revoke-app-pin' data-idx='" + idx + "'>Clear PIN &amp; Set Public\x3c/button>" : "") +
        "\x3c/div>" +
        "\x3cdiv style='display:flex;gap:6px;flex-wrap:wrap'>" +
        "\x3cbutton type='button' class='btn' data-action='close-modal'>Cancel\x3c/button>" +
        "\x3cbutton type='button' class='btn btn-gold' data-action='save-app-pin-config'>Save Hashed PIN &amp; Enable PIN Lock\x3c/button>" +
        "\x3c/div>\x3c/div>\x3c/div>");
    }

    /* Full Admin Modals */
    function openImportBundleModal() {
      openModal("Import Previous Google Sites Bundle (.html)",
        "\x3cdiv style='display:flex;flex-direction:column;gap:10px'>" +
        "\x3cdiv class='sub'>Automatically pulls your \x3cstrong>whitelist\x3c/strong>, \x3cstrong>app directory (with hashed PINs)\x3c/strong>, \x3cstrong>version history\x3c/strong>, and \x3cstrong>all attached app HTML modules\x3c/strong> out of an earlier exported \x3ccode>tylex-gw2-google-sites-bundle.html\x3c/code> file so you never have to re-attach apps one by one.\x3c/div>" +
        "\x3cdiv style='display:flex;gap:8px;flex-wrap:wrap;align-items:center;'>" +
        "\x3cbutton type='button' class='btn btn-emerald' data-action='pick-import-bundle-file'>Select Previous Bundle .html File\x3c/button>" +
        "\x3cspan class='sub'>— or paste the bundle HTML below:\x3c/span>\x3c/div>" +
        "\x3ctextarea id='importBundlePasteArea' rows='9' placeholder='Paste previous tylex-gw2-google-sites-bundle.html contents here...' style='width:100%;background:var(--bg-obsidian);border:1px solid var(--border-subtle);border-radius:8px;padding:8px;font-family:monospace;font-size:0.75rem'>\x3c/textarea>" +
        "\x3cdiv style='text-align:right'>\x3cbutton type='button' class='btn btn-gold' data-action='confirm-import-bundle-paste'>Import Pasted Bundle\x3c/button>\x3c/div>\x3c/div>");
    }

    function openUpdateShellModal() {
      if (isModuleLocked("main-depository")) {
        openModal("Module 1 Locked — Depository Shell",
          "\x3cdiv style='display:flex;flex-direction:column;gap:10px'>" +
          "\x3cp style='margin:0;'>\x3cstrong>Module 1: Depository Shell\x3c/strong> is currently \x3cstrong>LOCKED\x3c/strong> to protect it from accidental overwrites.\x3c/p>" +
          "\x3cdiv class='sub'>Unlock Module 1 below to paste or select a new \x3ccode>depository-shell.html\x3c/code> and automatically migrate all your apps, hashed PIN locks, version history, and whitelist into an upgraded Google Sites bundle.\x3c/div>" +
          "\x3cdiv style='display:flex;justify-content:flex-end;gap:8px;'>\x3cbutton type='button' class='btn' data-action='close-modal'>Cancel\x3c/button>" +
          "\x3cbutton type='button' class='btn btn-gold' data-action='unlock-and-open-shell-modal'>Unlock Module 1 &amp; Continue\x3c/button>\x3c/div>\x3c/div>");
        return;
      }
      openModal("Update Main Depository Shell (Module 1)",
        "\x3cdiv style='display:flex;flex-direction:column;gap:10px'>" +
        "\x3cdiv class='sub'>Paste or pick a newly updated \x3cstrong>depository-shell.html\x3c/strong> below. Your current live \x3cstrong>apps (" + state.apps.length + ")\x3c/strong>, \x3cstrong>attached payloads\x3c/strong>, \x3cstrong>hashed PINs\x3c/strong>, and \x3cstrong>whitelist (" + state.whitelist.length + ")\x3c/strong> will automatically be injected into the new shell and exported as a ready-to-paste Google Sites bundle.\x3c/div>" +
        "\x3cdiv style='display:flex;gap:8px;flex-wrap:wrap;align-items:center;'>" +
        "\x3cbutton type='button' class='btn btn-emerald' data-action='pick-shell-update-file'>Select New depository-shell.html File\x3c/button>" +
        "\x3cspan class='sub'>— or paste the new Module 1 HTML below:\x3c/span>\x3c/div>" +
        "\x3ctextarea id='updateShellPasteArea' rows='10' placeholder='Paste new depository-shell.html code here...' style='width:100%;background:var(--bg-obsidian);border:1px solid var(--border-subtle);border-radius:8px;padding:8px;font-family:monospace;font-size:0.75rem'>\x3c/textarea>" +
        "\x3cdiv style='text-align:right'>\x3cbutton type='button' class='btn btn-emerald' data-action='confirm-update-shell-paste'>Inject My Apps &amp; Export Upgraded Bundle\x3c/button>\x3c/div>\x3c/div>");
    }

    /* Full Manage Access & Whitelist Modal (Chips + Single Add + Bulk Edit + 3-Way App Access Controls) */
    function openWhitelistModal() {
      var chips = "\x3cdiv class='wl-chip-list'>";
      for (var i = 0; state.whitelist.length > i; i += 1) {
        var name = state.whitelist[i];
        var isOwnerEntry = name === OWNER_ACCOUNT;
        chips += "\x3cspan class='wl-chip'>\x3cstrong>" + escapeHtml(name) + "\x3c/strong>" +
          (isOwnerEntry ? "\x3cspan class='badge badge-ok'>OWNER\x3c/span>" : ("\x3cbutton type='button' class='btn btn-crimson' style='padding:2px 6px;min-height:24px;font-size:0.7rem' data-action='wl-remove-one' data-wl-idx='" + i + "'>x\x3c/button>")) +
          "\x3c/span>";
      }
      chips += "\x3c/div>";
      var lockToggles = "\x3cdiv style='margin-top:12px;border-top:1px solid var(--border-subtle);padding-top:10px'>\x3cstrong style='color:var(--gold-bright);font-size:0.86rem'>Per-App Access Mode Controls (Public / Whitelist / Guild PIN)\x3c/strong>";
      for (var j = 0; state.apps.length > j; j += 1) {
        var ap = state.apps[j];
        lockToggles += "\x3cdiv style='display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:7px 0;border-bottom:1px solid rgba(255,255,255,0.06)'>" +
          "\x3cdiv>\x3cstrong>" + escapeHtml(ap.name) + "\x3c/strong> \x3cspan class='sub'>(" + escapeHtml(ap.fileVersion || ap.version || "") + ")\x3c/span>" +
          (ap.accessMode === "pin" ? (" \x3cspan class='" + (ap.pinHash ? "badge badge-ok" : "badge badge-pin") + "'>" + (ap.pinHash ? ("PIN v" + ap.pinVersion) : "NO PIN SET") + "\x3c/span>") : "") +
          "\x3c/div>" +
          "\x3cdiv style='display:flex;gap:6px;align-items:center'>" +
          "\x3cselect class='select' style='min-width:155px;min-height:36px;padding:6px 8px' data-access-idx='" + j + "'>" +
          "\x3coption value='public'" + (ap.accessMode === "public" ? " selected" : "") + ">Public Access\x3c/option>" +
          "\x3coption value='whitelist'" + (ap.accessMode === "whitelist" ? " selected" : "") + ">Whitelist Locked\x3c/option>" +
          "\x3coption value='pin'" + (ap.accessMode === "pin" ? " selected" : "") + ">PIN / Guild Code\x3c/option>" +
          "\x3c/select>" +
          "\x3cbutton type='button' class='btn btn-amber' data-action='open-pin-config-modal' data-idx='" + j + "'>PIN\x3c/button>" +
          "\x3c/div>\x3c/div>";
      }
      lockToggles += "\x3c/div>";

      openModal("Manage App Access & Whitelist (tylex.3457)",
        "\x3cdiv class='sub'>Whitelist-locked apps require an API-confirmed GW2 account listed below. PIN-locked apps require a synced GW2 account + one-time Guild PIN entry (saved to their account name).\x3c/div>" +
        chips +
        "\x3cdiv style='display:flex;gap:8px;margin-top:8px'>\x3cinput type='text' class='input' id='wlSingleInput' placeholder='e.g. PlayerName.1234' style='flex:1'/>\x3cbutton type='button' class='btn btn-gold' data-action='wl-add-one'>+ Add Account\x3c/button>\x3c/div>" +
        "\x3cdiv class='sub' style='margin-top:10px'>Bulk edit whitelist (one account per line):\x3c/div>" +
        "\x3ctextarea id='wlBulkArea' rows='4' style='width:100%;margin-top:4px;background:var(--bg-obsidian);border:1px solid var(--border-subtle);border-radius:8px;padding:8px'>" + escapeHtml(state.whitelist.join("\n")) + "\x3c/textarea>" +
        "\x3cdiv style='text-align:right;margin-top:6px'>\x3cbutton type='button' class='btn btn-gold' data-action='wl-save-bulk'>Save Whitelist\x3c/button>\x3c/div>" +
        lockToggles);
    }

    function openAddAppModal() {
      openModal("+ Add New Companion App (IndexedDB Payload)",
        "\x3cdiv style='display:flex;flex-direction:column;gap:8px'>" +
        "\x3cinput type='text' class='input' id='addAppName' placeholder='App Name (e.g. WvW ArcDPS Squad Dashboard — Guild Copy)'/>" +
        "\x3cdiv style='display:flex;gap:8px;flex-wrap:wrap'>" +
        "\x3cinput type='text' class='input' id='addAppVer' value='Module 4' style='min-width:110px' placeholder='Module Slot'/>" +
        "\x3cinput type='text' class='input' id='addAppFileVer' value='v1.0.0' style='min-width:100px' placeholder='File Version'/>" +
        "\x3cinput type='text' class='input' id='addAppCat' value='GW2 Tool' style='flex:1'/>" +
        "\x3cselect class='select' id='addAppAccess' style='min-width:170px'>\x3coption value='public'>Public Access\x3c/option>\x3coption value='whitelist'>Whitelist Locked\x3c/option>\x3coption value='pin'>PIN / Guild Code Locked\x3c/option>\x3c/select>\x3c/div>" +
        "\x3cdiv style='display:flex;gap:8px;flex-wrap:wrap'>" +
        "\x3cinput type='password' class='input' id='addAppPin' placeholder='Optional Guild PIN (if PIN Locked)' autocomplete='off' style='flex:1'/>" +
        "\x3cinput type='text' class='input' id='addAppPinHint' placeholder='Optional PIN Hint' style='flex:1'/>\x3c/div>" +
        "\x3cinput type='text' class='input' id='addAppDesc' placeholder='Short description...'/>" +
        "\x3ctextarea id='addAppHtml' rows='8' placeholder='Paste full standalone HTML app code (or leave blank and click Attach .html File afterward)...' style='width:100%;background:var(--bg-obsidian);border:1px solid var(--border-subtle);border-radius:8px;padding:8px;font-family:monospace;font-size:0.78rem'>\x3c/textarea>" +
        "\x3cdiv style='text-align:right'>\x3cbutton type='button' class='btn btn-gold' data-action='confirm-add-app'>Save to IndexedDB &amp; Add App\x3c/button>\x3c/div>\x3c/div>");
    }

    function openPasteModuleModal(idx) {
      var app = state.apps[idx];
      if (!app) return;
      resolveAppSrcdoc(app).then(function (cur) {
        openModal("Paste Standalone HTML — " + app.name,
          "\x3cdiv style='display:flex;flex-direction:column;gap:8px'>" +
          "\x3cinput type='hidden' id='pasteModIdx' value='" + idx + "'/>" +
          "\x3cdiv class='sub'>Paste the complete standalone HTML for \x3cstrong>" + escapeHtml(app.name) + "\x3c/strong> below:\x3c/div>" +
          "\x3ctextarea id='pasteModHtml' rows='12' style='width:100%;background:var(--bg-obsidian);border:1px solid var(--border-subtle);border-radius:8px;padding:8px;font-family:monospace;font-size:0.76rem'>" + escapeHtml(cur || "") + "\x3c/textarea>" +
          "\x3cdiv style='text-align:right'>\x3cbutton type='button' class='btn btn-emerald' data-action='confirm-paste-module'>Save Module Payload\x3c/button>\x3c/div>\x3c/div>");
      });
    }

    function openEditAppModal(idx) {
      var app = state.apps[idx];
      if (!app) return;
      if (isModuleLocked(app.id)) {
        openModal("Module Locked — " + app.name,
          "\x3cp>\x3cstrong>" + escapeHtml(app.name) + "\x3c/strong> is currently \x3cstrong>CODE LOCKED\x3c/strong> to protect it from accidental edits while working on other modules.\x3c/p>" +
          "\x3cp class='sub'>Click \x3cstrong>Unlock Code\x3c/strong> on its card or in the Module Edit Locks bar first if you intentionally want to modify this module.\x3c/p>");
        return;
      }
      resolveAppSrcdoc(app).then(function (currentScript) {
        openModal("Edit App & IndexedDB Script — " + app.name,
          "\x3cdiv style='display:flex;flex-direction:column;gap:8px'>" +
          "\x3cinput type='hidden' id='editAppIdx' value='" + idx + "'/>" +
          "\x3cinput type='text' class='input' id='editAppName' value='" + escapeHtml(app.name) + "'/>" +
          "\x3cdiv style='display:flex;gap:8px;flex-wrap:wrap'>" +
          "\x3cinput type='text' class='input' id='editAppVer' value='" + escapeHtml(app.version || "Module") + "' style='min-width:110px'/>" +
          "\x3cinput type='text' class='input' id='editAppFileVer' value='" + escapeHtml(app.fileVersion || "v1.0.0") + "' style='min-width:100px' placeholder='File Version'/>" +
          "\x3cinput type='text' class='input' id='editAppCat' value='" + escapeHtml(app.category || "GW2 Tool") + "' style='flex:1'/>" +
          "\x3cselect class='select' id='editAppAccess' style='min-width:170px'>\x3coption value='public'" + (app.accessMode === "public" ? " selected" : "") + ">Public Access\x3c/option>\x3coption value='whitelist'" + (app.accessMode === "whitelist" ? " selected" : "") + ">Whitelist Locked\x3c/option>\x3coption value='pin'" + (app.accessMode === "pin" ? " selected" : "") + ">PIN / Guild Code Locked\x3c/option>\x3c/select>\x3c/div>" +
          "\x3cdiv style='display:flex;gap:8px;flex-wrap:wrap'>" +
          "\x3cinput type='password' class='input' id='editAppPin' placeholder='Leave blank to keep existing PIN, or enter new PIN to rotate' autocomplete='off' style='flex:1'/>" +
          "\x3cinput type='text' class='input' id='editAppPinHint' value='" + escapeHtml(app.pinHint || "") + "' placeholder='PIN Hint' style='flex:1'/>\x3c/div>" +
          "\x3cinput type='text' class='input' id='editAppDesc' value='" + escapeHtml(app.description || "") + "'/>" +
          "\x3ctextarea id='editAppHtml' rows='10' style='width:100%;background:var(--bg-obsidian);border:1px solid var(--border-subtle);border-radius:8px;padding:8px;font-family:monospace;font-size:0.78rem'>" + escapeHtml(currentScript || "") + "\x3c/textarea>" +
          "\x3cdiv style='display:flex;justify-content:space-between;gap:8px'>\x3cbutton type='button' class='btn' data-action='download-app-script' data-idx='" + idx + "'>Download App HTML\x3c/button>" +
          "\x3cbutton type='button' class='btn btn-gold' data-action='confirm-edit-app'>Save to IndexedDB\x3c/button>\x3c/div>\x3c/div>");
      });
    }

