/* ============================================================================
   Tylex' GW2 App Depository - shell part 37 of 44: input-wiring
   Icon self-healing, file inputs, apps dropdown hover, PIN submit.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 16749-16937.
   ============================================================================ */
    /* Capture-phase Broken Icon Self-Healing Fallback (zero inline onerror) */
    document.addEventListener("error", function (ev) {
      var img = ev.target;
      if (img && img.tagName === "IMG" && img.classList.contains("item-icon") && img.getAttribute("data-fb") !== "1") {
        img.setAttribute("data-fb", "1");
        img.src = FALLBACK_ICON;
      }
    }, true);

    /* File Picker Handlers */
    var fileInput = document.getElementById("moduleFileInput");
    if (fileInput) {
      fileInput.addEventListener("change", function () {
        var file = fileInput.files && fileInput.files[0];
        if (!file || !attachedFileAppId) return;
        var targetId = attachedFileAppId;
        var reader = new FileReader();
        reader.onload = function () {
          var text = String(reader.result || "");
          if (!text.trim()) return;
          var targetApp = state.apps.find(function (a) { return a.id === targetId; });
          var detectedVer = extractMetaModuleVersion(text);
          if (targetApp && detectedVer) {
            targetApp.fileVersion = detectedVer;
            saveApps(state.apps);
          }
          var sum = fnv1aHex(text);
          saveAppPayloadToDb(targetId, text).then(function () {
            state.payloadStatus[targetId] = "ATTACHED (IDB)";
            state.payloadMeta[targetId] = { checksum: sum, bytes: text.length, metaVer: detectedVer };
            recordVersionEvent(targetApp ? targetApp.name : targetId, detectedVer || (targetApp && targetApp.fileVersion) || "v1", "Attached " + file.name + " (" + Math.round(text.length / 1024) + " KB)", sum);
            var oldFrame = document.getElementById("activeAppIframe");
            if (oldFrame && oldFrame.getAttribute("data-app-id") === targetId) oldFrame.removeAttribute("data-app-id");
            showToast("Attached " + file.name + " (" + Math.round(text.length / 1024) + " KB • FNV " + sum + ")!");
            renderAll();
          });
        };
        reader.readAsText(file);
        fileInput.value = "";
      });
    }

    document.addEventListener("change", function (ev) {
      var t = ev.target;
      if (!t || !t.id) return;
      var inp = document.getElementById("allItemSearcherInput");
      var curQ = inp ? inp.value : state.allItemSearchQuery;
      if (t.id === "allSearchItemsOnlyChk") {
        state.allItemSearchCategory = t.checked ? "item" : "all";
        runAllItemSearch(curQ, true, { fromTyping: false });
      } else if (t.id === "allSearchAllChk") {
        state.allItemSearchCategory = "all";
        runAllItemSearch(curQ, true, { fromTyping: false });
      }
    });

    var batchFilesInp = document.getElementById("batchModuleFilesInput");
    if (batchFilesInp) {
      batchFilesInp.addEventListener("change", function () {
        var files = batchFilesInp.files ? Array.from(batchFilesInp.files) : [];
        if (files.length === 0) return;
        var attachedNames = [];
        var tasks = files.map(function (f) {
          return new Promise(function (resolve) {
            var reader = new FileReader();
            reader.onload = function () {
              var txt = String(reader.result || "");
              if (!txt.trim()) { resolve(); return; }
              var fLow = String(f.name || "").toLowerCase().replace(/\.(html?|htm)$/i, "");
              var matchedApp = state.apps.find(function (a) {
                var idLow = String(a.id || "").toLowerCase();
                var hintLow = String(a.fileHint || "").toLowerCase().replace(/\.(html?|htm)$/i, "");
                return (hintLow && (fLow === hintLow || fLow.indexOf(hintLow) !== -1 || hintLow.indexOf(fLow) !== -1)) ||
                  (idLow && (fLow.indexOf(idLow) !== -1 || idLow.indexOf(fLow) !== -1));
              });
              if (!matchedApp) { resolve(); return; }
              var ver = extractMetaModuleVersion(txt);
              if (ver) { matchedApp.fileVersion = ver; saveApps(state.apps); }
              var sum = fnv1aHex(txt);
              saveAppPayloadToDb(matchedApp.id, txt).then(function () {
                state.payloadStatus[matchedApp.id] = "ATTACHED (IDB)";
                state.payloadMeta[matchedApp.id] = { checksum: sum, bytes: txt.length, metaVer: ver };
                recordVersionEvent(matchedApp.name, ver || matchedApp.fileVersion || "v1", "Batch attached " + f.name, sum);
                attachedNames.push(matchedApp.name);
                resolve();
              });
            };
            reader.readAsText(f);
          });
        });
        Promise.all(tasks).then(function () {
          batchFilesInp.value = "";
          renderAll();
          if (attachedNames.length > 0) showToast("Batch attached: " + attachedNames.join(", "));
          else showToast("No filenames matched a registered module ID or file hint.");
        });
      });
    }

    var bundleImportInput = document.getElementById("bundleImportFileInput");
    if (bundleImportInput) {
      bundleImportInput.addEventListener("change", function () {
        var file = bundleImportInput.files && bundleImportInput.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () { processImportedBundleHtml(String(reader.result || "")); };
        reader.readAsText(file);
        bundleImportInput.value = "";
      });
    }

    var shellUpdateInput = document.getElementById("shellUpdateFileInput");
    if (shellUpdateInput) {
      shellUpdateInput.addEventListener("change", function () {
        var file = shellUpdateInput.files && shellUpdateInput.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () { processNewShellHtml(String(reader.result || "")); };
        reader.readAsText(file);
        shellUpdateInput.value = "";
      });
    }

    /* Apps Dropdown Hover & Touch Long-Press */
    var appsBtn = document.getElementById("navAppsBtn");
    var appsWrap = document.getElementById("appsDdWrap");
    var appsHideTimer = null;
    function showAppsDropdownNow() {
      if (appsHideTimer) { clearTimeout(appsHideTimer); appsHideTimer = null; }
      if (!appsWrap) return;
      renderAppsDropdown(); appsWrap.classList.add("open"); positionAppsDropdown();
    }
    function scheduleHideAppsDropdown() {
      if (appsHideTimer) clearTimeout(appsHideTimer);
      appsHideTimer = setTimeout(function () { if (appsWrap) (document.getElementById("appsDdWrap") || { classList: { remove: function () {} } }).classList.remove("open"); }, 220);
    }
    if (appsBtn && appsWrap) {
      appsBtn.addEventListener("touchstart", function () {
        if (state.longPressTimer) clearTimeout(state.longPressTimer);
        state.longPressTimer = setTimeout(function () {
          state.suppressClick = true;
          if (appsWrap.classList.contains("open")) (document.getElementById("appsDdWrap") || { classList: { remove: function () {} } }).classList.remove("open"); else showAppsDropdownNow();
        }, 550);
      }, { passive: true });
      appsBtn.addEventListener("touchend", function () { if (state.longPressTimer) { clearTimeout(state.longPressTimer); state.longPressTimer = null; } }, { passive: true });
      appsBtn.addEventListener("touchcancel", function () { if (state.longPressTimer) { clearTimeout(state.longPressTimer); state.longPressTimer = null; } }, { passive: true });
    }
    if (appsWrap) {
      appsWrap.addEventListener("mouseenter", showAppsDropdownNow);
      appsWrap.addEventListener("mouseleave", scheduleHideAppsDropdown);
    }
    var appsMenuEl = document.getElementById("appsDdMenu");
    if (appsMenuEl) {
      appsMenuEl.addEventListener("mouseenter", showAppsDropdownNow);
      appsMenuEl.addEventListener("mouseleave", scheduleHideAppsDropdown);
    }
    window.addEventListener("resize", function () { if (appsWrap && appsWrap.classList.contains("open")) positionAppsDropdown(); });

    /* Submit Guild PIN Verification */
    function handlePinSubmit(appId) {
      var app = state.apps.find(function (a) { return a.id === appId; });
      var acct = currentAccountLower();
      if (!app || !acct || !app.pinHash) return;
      var inp = document.getElementById("appPinUnlockInput");
      var candidate = inp ? inp.value.trim() : "";
      if (!candidate) {
        state.pinErrorMsg = "Please enter the Guild PIN / Access Code.";
        renderMainStage();
        return;
      }
      hashPinForApp(app.id, app.pinSalt, candidate).then(function (hashed) {
        if (hashed === app.pinHash) {
          if (!state.pinUnlocks[acct] || typeof state.pinUnlocks[acct] !== "object") state.pinUnlocks[acct] = {};
          state.pinUnlocks[acct][app.id] = {
            pinHash: app.pinHash,
            pinVersion: Number(app.pinVersion || 1),
            unlockedAt: new Date().toISOString()
          };
          savePinUnlocks(state.pinUnlocks);
          state.pinErrorMsg = "";
          showToast("Unlocked " + app.name + " and bound to " + state.account.name + "!");
          renderAll();
        } else {
          state.pinErrorMsg = "Incorrect PIN / Access Code. Please double-check and try again.";
          renderMainStage();
        }
      });
    }

