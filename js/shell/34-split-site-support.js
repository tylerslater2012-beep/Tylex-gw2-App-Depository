/* ============================================================================
   Tylex' GW2 App Depository - shell part 34 of 44: split-site-support
   Helpers added by the split: export inliner and Fishing Tracker fallback fetch.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   New code (not in the old single-file index.html).
   ============================================================================ */
    /* Split-site support (added when index.html was split into separate files).

       1) inlineSplitSiteFilesForExport(rootEl)
          The Export Google Sites Bundle and Update Shell tools promise ONE
          self-contained HTML file. On the split site the page only links to its
          stylesheets, shell parts and theme images, so before the file is saved
          this puts those back inside it. Does nothing when the page being
          exported is already a single file.

       2) hydratePublicFallbackFromSiteFiles()
          index.html used to carry a second, embedded copy of the Fishing Tracker
          as an offline fallback. The <template> now only names the file
          (data-src) and this fetches it shortly after start-up, so the shell
          still holds a fallback copy without the page having to download it
          up front. */
    function fetchSplitSiteFile(relPath, asDataUri) {
      var clean = String(relPath || "").trim().replace(/^\.\//, "");
      var ok = Boolean(
        clean &&
        clean.indexOf("..") === -1 &&
        /^(?:css|js|assets\/themes)\/[a-z0-9._\/-]+\.(?:css|js|jpg)$/i.test(clean) &&
        typeof fetch === "function" &&
        window.location &&
        (window.location.protocol === "https:" || window.location.protocol === "http:")
      );
      if (!ok) return Promise.resolve("");
      return fetchWithTimeout("./" + clean, { cache: "no-cache" }, 10000)
        .then(function (r) {
          if (!r.ok) return "";
          if (!asDataUri) return r.text();
          return r.arrayBuffer().then(function (buf) {
            var bytes = new Uint8Array(buf);
            if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return "";
            var bin = "";
            for (var i = 0; bytes.length > i; i += 8192) {
              bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
            }
            return "data:image/jpeg;base64," + btoa(bin);
          });
        })
        .catch(function () { return ""; });
    }

    function inlineSplitSiteFilesForExport(rootEl) {
      var result = { failed: 0 };
      try {
        var doc = rootEl.ownerDocument || document;
        var cssLinks = Array.prototype.slice.call(rootEl.querySelectorAll("link[data-shell-inline='css']"));
        var loaderEl = rootEl.querySelector("script[data-shell-loader]");
        var mainEl = rootEl.querySelector("script[data-shell-main]");
        if (!cssLinks.length && !loaderEl && !mainEl) return Promise.resolve(result);

        /* A freshly pasted split index.html has the loader tag but no shell script yet:
           give it the shell that is running right now, in the same position. */
        if (!mainEl && loaderEl && loaderEl.parentNode) {
          var liveMain = document.querySelector("script[data-shell-main]");
          if (liveMain) {
            mainEl = doc.createElement("script");
            mainEl.setAttribute("data-shell-main", "");
            mainEl.textContent = liveMain.textContent;
            loaderEl.parentNode.insertBefore(mainEl, loaderEl);
            Array.prototype.forEach.call(document.querySelectorAll("script[data-shell-after]"), function (liveEl) {
              var copy = doc.createElement("script");
              copy.setAttribute("src", liveEl.getAttribute("src") || "");
              copy.setAttribute("data-shell-after", liveEl.getAttribute("data-shell-after") || "external");
              loaderEl.parentNode.insertBefore(copy, loaderEl);
            });
          }
        }

        var jobs = [];

        cssLinks.forEach(function (linkEl) {
          jobs.push(fetchSplitSiteFile(linkEl.getAttribute("href"), false).then(function (cssText) {
            if (!cssText || !linkEl.parentNode) { result.failed += 1; return; }
            var styleEl = doc.createElement("style");
            styleEl.textContent = cssText;
            linkEl.parentNode.replaceChild(styleEl, linkEl);
          }));
        });

        Array.prototype.forEach.call(rootEl.querySelectorAll("script[data-shell-after='inline']"), function (srcEl) {
          jobs.push(fetchSplitSiteFile(srcEl.getAttribute("src"), false).then(function (jsText) {
            if (!jsText || !srcEl.parentNode || /\x3c\/script/i.test(jsText)) { result.failed += 1; return; }
            var inlineEl = doc.createElement("script");
            inlineEl.textContent = jsText;
            srcEl.parentNode.replaceChild(inlineEl, srcEl);
          }));
        });

        if (mainEl) {
          var mainText = String(mainEl.textContent || "").replace(/\n\/\/# sourceURL=[^\n]*\n?$/, "\n");
          var themeRe = /"bgUri":\s*"(assets\/themes\/[a-z0-9-]+\.jpg)"/g;
          var themePaths = [];
          var tm;
          while ((tm = themeRe.exec(mainText)) !== null) {
            if (themePaths.indexOf(tm[1]) === -1) themePaths.push(tm[1]);
          }
          jobs.push(Promise.all(themePaths.map(function (p) {
            return fetchSplitSiteFile(p, true).then(function (uri) { return { path: p, uri: uri }; });
          })).then(function (pairs) {
            var byPath = Object.create(null);
            pairs.forEach(function (pr) {
              if (pr.uri) byPath[pr.path] = pr.uri; else result.failed += 1;
            });
            mainEl.textContent = mainText.replace(themeRe, function (whole, p) {
              return byPath[p] ? "\"bgUri\": \"" + byPath[p] + "\"" : whole;
            });
            mainEl.removeAttribute("data-shell-main");
          }));
        }

        return Promise.all(jobs).then(function () {
          if (loaderEl && loaderEl.parentNode) loaderEl.parentNode.removeChild(loaderEl);
          Array.prototype.forEach.call(rootEl.querySelectorAll("script[data-shell-after]"), function (el) {
            el.removeAttribute("data-shell-after");
          });
          var errBox = rootEl.querySelector("#shellLoadError");
          if (errBox && errBox.parentNode) errBox.parentNode.removeChild(errBox);
          return result;
        }).catch(function () { result.failed += 1; return result; });
      } catch (e) {
        result.failed += 1;
        return Promise.resolve(result);
      }
    }

    function hydratePublicFallbackFromSiteFiles() {
      try {
        if (typeof fetch !== "function" || !window.location) return;
        if (window.location.protocol !== "https:" && window.location.protocol !== "http:") return;
        var tpls = document.querySelectorAll('template[id^="bundledPublicFallbackB64"][data-src]');
        Array.prototype.forEach.call(tpls, function (tpl) {
          var appId = String(tpl.getAttribute("data-app-id") || "").trim();
          var file = String(tpl.getAttribute("data-src") || "").trim().replace(/^\.\//, "");
          if (!appId || BUNDLED_PAYLOADS[appId]) return;
          if (!file || file.indexOf("..") !== -1 || !/^[a-z0-9._\/-]+\.html$/i.test(file)) return;
          fetchWithTimeout("./" + file, {}, 9000)
            .then(function (r) { return r.ok ? r.text() : ""; })
            .then(function (txt) {
              var clean = String(txt || "").trim();
              if (clean && /<!doctype html|<html/i.test(clean) && !BUNDLED_PAYLOADS[appId]) BUNDLED_PAYLOADS[appId] = clean;
            })
            .catch(function () {});
        });
      } catch (e) {}
    }

