/* ============================================================================
   Tylex' GW2 App Depository - shell part 03 of 44: hash-utils
   Checksums, PIN hashing, version compare, escapeHtml, toasts, icon URL checks, gold format, fetch with timeout.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 1812-2066.
   ============================================================================ */
    /* Deterministic 8-Char FNV-1a Checksum for Module Payload Verification */
    function fnv1aHex(str) {
      var s = String(str || "");
      var h = 2166136261;
      for (var i = 0; i !== s.length; i += 1) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return ((h >>> 0).toString(16)).padStart(8, "0");
    }

    /* Pure-JS SHA-256 Fallback + Web Crypto SHA-256 (works on HTTPS & local file://) */
    function sha256FallbackHex(ascii) {
      function rightRotate(val, amt) { var mask = Math.pow(2, amt) - 1; return ((val >>> amt) | ((val & mask) * Math.pow(2, 32 - amt))) >>> 0; }
      var maxWord = Math.pow(2, 32);
      var bytes = [];
      var s = unescape(encodeURIComponent(String(ascii || "")));
      for (var bi = 0; bi !== s.length; bi += 1) bytes.push(s.charCodeAt(bi));
      var bitLen = bytes.length * 8;
      bytes.push(0x80);
      while ((bytes.length % 64) !== 56) bytes.push(0);
      var hiLen = Math.floor(bitLen / maxWord);
      var loLen = bitLen >>> 0;
      bytes.push((hiLen >>> 24) & 255, (hiLen >>> 16) & 255, (hiLen >>> 8) & 255, hiLen & 255);
      bytes.push((loLen >>> 24) & 255, (loLen >>> 16) & 255, (loLen >>> 8) & 255, loLen & 255);

      var hash = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
      var k = [
        0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
        0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
        0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
        0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
        0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
        0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
        0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
        0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
      ];
      var w = new Array(64);
      for (var off = 0; off !== bytes.length; off += 64) {
        for (var j = 0; j !== 16; j += 1) {
          var p = off + j * 4;
          w[j] = ((bytes[p] * 16777216) + (bytes[p + 1] * 65536) + (bytes[p + 2] * 256) + bytes[p + 3]) >>> 0;
        }
        for (var j2 = 16; j2 !== 64; j2 += 1) {
          var s0 = rightRotate(w[j2 - 15], 7) ^ rightRotate(w[j2 - 15], 18) ^ (w[j2 - 15] >>> 3);
          var s1 = rightRotate(w[j2 - 2], 17) ^ rightRotate(w[j2 - 2], 19) ^ (w[j2 - 2] >>> 10);
          w[j2] = (w[j2 - 16] + s0 + w[j2 - 7] + s1) >>> 0;
        }
        var a = hash[0], b = hash[1], c = hash[2], d = hash[3];
        var e = hash[4], f = hash[5], g = hash[6], h = hash[7];
        for (var r = 0; r !== 64; r += 1) {
          var S1 = rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25);
          var ch = (e & f) ^ ((~e) & g);
          var t1 = (h + S1 + ch + k[r] + w[r]) >>> 0;
          var S0 = rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22);
          var maj = (a & b) ^ (a & c) ^ (b & c);
          var t2 = (S0 + maj) >>> 0;
          h = g; g = f; f = e; e = (d + t1) >>> 0;
          d = c; c = b; b = a; a = (t1 + t2) >>> 0;
        }
        hash[0] = (hash[0] + a) >>> 0; hash[1] = (hash[1] + b) >>> 0;
        hash[2] = (hash[2] + c) >>> 0; hash[3] = (hash[3] + d) >>> 0;
        hash[4] = (hash[4] + e) >>> 0; hash[5] = (hash[5] + f) >>> 0;
        hash[6] = (hash[6] + g) >>> 0; hash[7] = (hash[7] + h) >>> 0;
      }
      var out = "";
      for (var hi = 0; hi !== 8; hi += 1) out += hash[hi].toString(16).padStart(8, "0");
      return out;
    }

    function sha256Hex(text) {
      var input = String(text || "");
      try {
        if (window.crypto && window.crypto.subtle && typeof TextEncoder === "function") {
          var buf = new TextEncoder().encode(input);
          return window.crypto.subtle.digest("SHA-256", buf).then(function (digest) {
            var arr = Array.from(new Uint8Array(digest));
            return arr.map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
          }).catch(function () { return sha256FallbackHex(input); });
        }
      } catch (e) {}
      return Promise.resolve(sha256FallbackHex(input));
    }

    function generateSaltHex() {
      try {
        if (window.crypto && typeof window.crypto.getRandomValues === "function") {
          var bytes = new Uint8Array(16);
          window.crypto.getRandomValues(bytes);
          return Array.from(bytes).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
        }
      } catch (e) {}
      return fnv1aHex(String(Date.now()) + ":" + String(Math.random())) + fnv1aHex(String(Math.random()) + ":salt");
    }

    function hashPinForApp(appId, salt, rawPin) {
      return sha256Hex(String(salt || "") + ":" + String(appId || "") + ":" + String(rawPin || "").trim());
    }

    function extractMetaModuleVersion(htmlText) {
      try {
        var src = String(htmlText || "");
        var m = src.match(/name=["']module-version["'][^>]*content=["']([^"']{1,32})["']/i);
        if (m && m[1]) return m[1].trim();
        var m2 = src.match(/content=["']([^"']{1,32})["'][^>]*name=["']module-version["']/i);
        if (m2 && m2[1]) return m2[1].trim();
        var m3 = src.match(/APP_VERSION\s*=\s*["'](v?\d+\.\d+(?:\.\d+)?)["']/i);
        if (m3 && m3[1]) return m3[1].trim();
        var m4 = src.match(/id=["']appVersionBadge["'][^>]*>\s*(v?\d+\.\d+(?:\.\d+)?)/i);
        if (m4 && m4[1]) return m4[1].trim();
      } catch (e) {}
      return "";
    }

    function compareModuleSemver(aVer, bVer) {
      var pa = String(aVer || "").replace(/^v/i, "").split(".").map(function (x) { return parseInt(x, 10) || 0; });
      var pb = String(bVer || "").replace(/^v/i, "").split(".").map(function (x) { return parseInt(x, 10) || 0; });
      var len = Math.max(pa.length, pb.length, 3);
      for (var i = 0; len > i; i += 1) {
        var na = pa[i] || 0;
        var nb = pb[i] || 0;
        if (na !== nb) return na > nb ? 1 : -1;
      }
      return 0;
    }

    /* Utility Helpers */
    function escapeHtml(s) {
      return String(s === null || s === undefined ? "" : s)
        .replace(/&/g, "&amp;")
        .replace(/\x3c/g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    function showToast(msg) {
      var tray = document.getElementById("toastTray");
      if (!tray) return;
      var node = document.createElement("div");
      node.className = "toast-msg";
      node.textContent = String(msg || "");
      tray.appendChild(node);
      setTimeout(function () {
        node.style.opacity = "0";
        node.style.transition = "opacity 0.25s ease";
        setTimeout(function () { node.remove(); }, 280);
      }, 3600);
    }

    function isValidRenderUrl(u) {
      try {
        var parsed = new URL(String(u || ""));
        return parsed.protocol === "https:" && (
          parsed.hostname === "render.guildwars2.com" ||
          parsed.hostname === "api.guildwars2.com" ||
          parsed.hostname === "wiki.guildwars2.com"
        );
      } catch (e) { return false; }
    }

    function safeIconUrl(u) { return isValidRenderUrl(u) ? u : FALLBACK_ICON; }

    function formatGold(copper) {
      var n = Number(copper);
      if (!Number.isFinite(n)) return "--";
      var sign = 0 > n ? "-" : "";
      var abs = Math.round(Math.abs(n));
      var g = Math.floor(abs / 10000);
      var s = Math.floor((abs % 10000) / 100);
      var c = abs % 100;
      var out = [];
      if (g > 0) out.push(g.toLocaleString() + "g");
      if (s > 0 || g > 0) out.push(s + "s");
      out.push(c + "c");
      return sign + out.join(" ");
    }

    function fetchWithTimeout(url, opts, ms) {
      var limit = ms || 8500;
      var ctrl = typeof AbortController === "function" ? new AbortController() : null;
      var t = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, limit) : null;
      var cfg = Object.assign({}, opts || {});
      if (ctrl) cfg.signal = ctrl.signal;
      return fetch(url, cfg).finally(function () { if (t) clearTimeout(t); });
    }

    function delayMs(ms) {
      return new Promise(function (resolve) { setTimeout(resolve, ms); });
    }

    var failedApiChunks = new Map();
    var pendingApiChunks = new Map();
    var FAILED_API_CHUNK_TTL_MS = 600000;

    function fetchChunked(endpoint, ids, extraQuery, maxConcurrent, chunkSize, onChunkFailure) {
      var cleanIds = Array.from(new Set((ids || []).map(Number).filter(function (x) { return Number.isFinite(x) && x > 0; })));
      if (cleanIds.length === 0) return Promise.resolve([]);
      var cSize = Math.min(200, Math.max(50, Number(chunkSize || 180)));
      var chunks = [];
      for (var i = 0; cleanIds.length > i; i += cSize) chunks.push(cleanIds.slice(i, i + cSize));
      var sep = endpoint.indexOf("?") === -1 ? "?" : "&";
      var qExtra = extraQuery ? ("&" + extraQuery.replace(/^[?&]+/, "")) : "";
      var limit = Math.max(1, Number(maxConcurrent || 3));
      var merged = [];
      var cursor = 0;
      var failures = 0;

      function fetchOneChunk(ch, attempt) {
        var url = API_BASE + endpoint + sep + "ids=" + ch.join(",") + qExtra;
        return fetchWithTimeout(url, {}, 12000).then(function (r) {
          if (r.status === 429 || r.status >= 500) {
            if (r.status === 429) triggerRateBackoff();
            if (2 > attempt) {
              return delayMs(700 * (attempt + 1)).then(function () { return fetchOneChunk(ch, attempt + 1); });
            }
            return { failed: true };
          }
          if (!r.ok) return { failed: true };
          return r.json().then(function (arr) {
            return Array.isArray(arr) ? { items: arr } : { failed: true };
          }).catch(function () { return { failed: true }; });
        }).catch(function () {
          if (2 > attempt) {
            return delayMs(700 * (attempt + 1)).then(function () { return fetchOneChunk(ch, attempt + 1); });
          }
          return { failed: true };
        });
      }

      function getChunk(ch) {
        var key = endpoint + "?" + qExtra + "|" + ch.slice().sort(function (a, b) { return a - b; }).join(",");
        var now = Date.now();
        failedApiChunks.forEach(function (expiry, k) { if (expiry <= now) failedApiChunks.delete(k); });
        if (failedApiChunks.has(key)) return Promise.resolve({ failed: true });
        if (pendingApiChunks.has(key)) return pendingApiChunks.get(key);
        var pending = fetchOneChunk(ch, 0).then(function (result) {
          if (result.failed) failedApiChunks.set(key, Date.now() + FAILED_API_CHUNK_TTL_MS);
          pendingApiChunks.delete(key);
          return result;
        });
        pendingApiChunks.set(key, pending);
        return pending;
      }

      function runWorker() {
        if (cursor >= chunks.length) return Promise.resolve();
        var ch = chunks[cursor];
        cursor += 1;
        return getChunk(ch).then(function (result) {
          if (result.failed) {
            failures += 1;
            if (typeof onChunkFailure === "function") onChunkFailure();
          } else {
            merged = merged.concat(result.items);
          }
          return runWorker();
        });
      }
      var workers = [];
      var workerCount = Math.min(limit, chunks.length);
      for (var w = 0; workerCount > w; w += 1) workers.push(runWorker());
      return Promise.all(workers).then(function () {
        merged.failedChunks = failures;
        return merged;
      });
    }

    function stripUrlToken() {
      try {
        var u = new URL(window.location.href);
        var tok = u.searchParams.get("access_token") || u.searchParams.get("api_key") || "";
        var changed = false;
        if (u.searchParams.has("access_token")) { u.searchParams.delete("access_token"); changed = true; }
        if (u.searchParams.has("api_key")) { u.searchParams.delete("api_key"); changed = true; }
        if (changed && window.history && typeof window.history.replaceState === "function") {
          window.history.replaceState({}, document.title, u.pathname + (u.searchParams.toString() ? "?" + u.searchParams.toString() : "") + u.hash);
        }
        return TOKEN_RE.test(tok.trim()) ? tok.trim() : "";
      } catch (e) { return ""; }
    }

