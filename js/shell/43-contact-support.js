/* ============================================================================
   Tylex' GW2 App Depository - shell part 43 of 44: contact-support
   Contact & Requests page, Support / Tip page, Ko-fi links, relay sync.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 19303-19969.
   ============================================================================ */
    var KOFI_PAGE_ID = "Q1P52BM7EO";
    var KOFI_SUPPORT_URL = "https://ko-fi.com/tylex";
    var KOFI_EMBED_URL = "https://ko-fi.com/tylex/?hidefeed=true&widget=true&embed=true";
    function buildKoFiTipUrl() {
      return KOFI_SUPPORT_URL;
    }
    function buildKoFiEmbedUrl() {
      return KOFI_EMBED_URL;
    }

    function persistContactRequests() {
      var rawList = Array.isArray(state.contactRequests) ? state.contactRequests : [];
      var cleaned = [];
      for (var i = 0; rawList.length !== i; i += 1) {
        var item = typeof normalizeContactThread === "function" ? normalizeContactThread(rawList[i]) : rawList[i];
        if (!item) continue;
        var validMsgs = (item.messages || []).filter(function (m) {
          return m && String(m.text || "").trim() !== "";
        });
        var mainText = String(item.message || "").trim();
        if (validMsgs.length === 0 && !mainText) continue;
        item.messages = validMsgs;
        if (!mainText && validMsgs.length > 0) item.message = String(validMsgs[0].text || "").trim();
        var dtSrc = String(item.archivedAt || item.updatedAt || item.createdAt || "");
        var ymMatch = dtSrc.match(/^(\d{4}-\d{2})/);
        if (!ymMatch) {
          var dObj = new Date(dtSrc || Date.now());
          if (!isNaN(dObj.getTime())) {
            var mo = String(dObj.getUTCMonth() + 1);
            if (mo.length === 1) mo = "0" + mo;
            ymMatch = [dObj.getUTCFullYear() + "-" + mo, dObj.getUTCFullYear() + "-" + mo];
          }
        }
        item.archived = Boolean(item.archived);
        item.archiveMonth = item.archived ? (ymMatch ? ymMatch[1] : "archived") : "";
        cleaned.push(item);
      }
      state.contactRequests = cleaned;
      try { SafeStore.set("tylex_dep_contact_req_v1", JSON.stringify(cleaned)); } catch (e) {}
    }

    function getSyncedGw2AccountName() {
      try {
        if (state.account && typeof state.account.name === "string" && state.account.name.trim()) {
          return state.account.name.trim();
        }
        if (typeof state.gw2AccountName === "string" && state.gw2AccountName.trim()) {
          return state.gw2AccountName.trim();
        }
        var cachedName = String(SafeStore.get("tylex_gw2_account_name") || SafeStore.get("gw2_account_name") || "").trim();
        if (cachedName) return cachedName;
        var tok = String(SafeStore.get("tylex_gw2_api_key") || SafeStore.get("gw2_api_key") || "").trim();
        if (/^[A-F0-9-]{72}$/i.test(tok) && !state._gw2AcctLookupStarted) {
          state._gw2AcctLookupStarted = true;
          var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
          var timer = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 7000) : null;
          fetch("https://api.guildwars2.com/v2/account?access_token=" + encodeURIComponent(tok), ctrl ? { signal: ctrl.signal } : {})
            .then(function (r) { return r && r.ok ? r.json() : null; })
            .then(function (d) {
              if (timer) clearTimeout(timer);
              if (d && typeof d.name === "string" && d.name.trim()) {
                var resolved = d.name.trim();
                state.gw2AccountName = resolved;
                try { SafeStore.set("tylex_gw2_account_name", resolved); } catch (e) {}
                if (typeof applyGw2ApiContactAutofill === "function") applyGw2ApiContactAutofill(true);
              }
            })
            .catch(function () { if (timer) clearTimeout(timer); });
        }
      } catch (e) {}
      return "";
    }

    function applyGw2ApiContactAutofill(forceOverwrite) {
      var acct = typeof getSyncedGw2AccountName === "function" ? String(getSyncedGw2AccountName() || "").trim() : "";
      if (!state.contactDraft || typeof state.contactDraft !== "object") {
        state.contactDraft = { name: "", email: "", gw2User: "", kind: "Feature Request", message: "" };
      }
      var gw2El = document.getElementById("contactGw2Input");
      var nameEl = document.getElementById("contactNameInput");
      if (acct) {
        state.contactDraft.gw2User = acct;
        if (gw2El) {
          gw2El.value = acct;
          gw2El.readOnly = true;
          gw2El.disabled = true;
          gw2El.setAttribute("aria-disabled", "true");
          gw2El.style.opacity = "0.62";
          gw2El.style.cursor = "not-allowed";
          gw2El.style.background = "rgba(148, 163, 184, 0.14)";
        }
        if (!String(state.contactDraft.name || "").trim()) {
          var prefix = acct.split(".")[0] || acct;
          state.contactDraft.name = prefix;
          if (nameEl && !String(nameEl.value || "").trim()) nameEl.value = prefix;
        }
      } else if (gw2El) {
        gw2El.readOnly = false;
        gw2El.disabled = false;
        gw2El.removeAttribute("aria-disabled");
        gw2El.style.opacity = "";
        gw2El.style.cursor = "";
        gw2El.style.background = "";
      }
    }

    function normalizeContactThread(raw) {
      if (!raw || typeof raw !== "object") return null;
      var id = String(raw.id || ("req-" + Date.now() + "-" + Math.floor(Math.random() * 1000)));
      var msgs = (Array.isArray(raw.messages) ? raw.messages : []).map(function (rm, i) {
        if (!rm || typeof rm !== "object") return null;
        var t = String(rm.text || rm.message || rm.replyText || "").trim();
        if (!t) return null;
        var isA = rm.senderRole === "admin" || rm.role === "admin" || rm.senderRole === "owner" || rm.senderRole === "assistant";
        return { id: String(rm.id || (id + "-m" + i)), senderRole: isA ? "admin" : "user", author: String(rm.author || (isA ? "Tylex (Admin)" : (raw.name || raw.gw2User || "Visitor"))), text: t, at: String(rm.at || rm.createdAt || "") };
      }).filter(Boolean);
      var initMsg = String(raw.message || "").trim();
      if (!msgs.length && initMsg) msgs.push({ id: id + "-m0", senderRole: "user", author: String(raw.name || raw.gw2User || "Visitor"), text: initMsg, at: String(raw.createdAt || "") });
      var repText = String(raw.replyText || "").trim();
      if (repText && !msgs.some(function (m) { return m.senderRole === "admin" && m.text === repText; })) msgs.push({ id: id + "-r0", senderRole: "admin", author: "Tylex (Admin)", text: repText, at: String(raw.repliedAt || "") });
      if (!msgs.length && !initMsg) return null;
      var lastMsg = msgs[msgs.length - 1] || null;
      var isArch = Boolean(raw.archived);
      var savedSt = "";
      try { var sm = JSON.parse(localStorage.getItem("tylex_contact_status_v1") || "{}"); if (sm && typeof sm[id] === "string") savedSt = sm[id]; } catch (e) {}
      var isClosed = isArch ? true : (typeof raw.closed === "boolean" ? raw.closed : (raw.status ? String(raw.status).toLowerCase() === "closed" : savedSt === "closed"));
      var archAt = isArch ? String(raw.archivedAt || raw.updatedAt || raw.createdAt || new Date().toISOString()) : "";
      var moM = String(raw.archiveMonth || archAt).match(/^(\d{4}-\d{2})/);
      var dObj = new Date(archAt || Date.now());
      var archMo = isArch ? (moM ? moM[1] : (!isNaN(dObj.getTime()) ? dObj.toISOString().slice(0, 7) : new Date().toISOString().slice(0, 7))) : "";
      return {
        id: id, name: String(raw.name || "Anonymous"), email: String(raw.email || ""), gw2User: String(raw.gw2User || ""),
        apiLinked: Boolean(raw.apiLinked || (raw.gw2User && String(raw.gw2User).indexOf(".") !== -1)),
        kind: String(raw.kind || "Feature Request"), message: initMsg || (msgs[0] ? msgs[0].text : ""),
        createdAt: String(raw.createdAt || new Date().toLocaleString()), updatedAt: String(raw.updatedAt || raw.repliedAt || raw.createdAt || ""),
        replyText: repText || (lastMsg && lastMsg.senderRole === "admin" ? lastMsg.text : ""),
        repliedAt: String(raw.repliedAt || (lastMsg && lastMsg.senderRole === "admin" ? lastMsg.at : "") || ""),
        archived: isArch, archivedAt: archAt, archiveMonth: archMo,
        closed: isClosed, status: isClosed ? "closed" : "open",
        readByAdmin: (isArch || isClosed) ? true : (typeof raw.readByAdmin === "boolean" ? raw.readByAdmin : false),
        readByUser: (isArch || isClosed) ? true : (typeof raw.readByUser === "boolean" ? raw.readByUser : true),
        messages: msgs
      };
    }

    function getContactBadgeCount() {
      var list = Array.isArray(state.contactRequests) ? state.contactRequests : [];
      var ownerUser = Boolean(typeof isOwner === "function" && isOwner());
      var acctLower = typeof getSyncedGw2AccountName === "function" ? String(getSyncedGw2AccountName() || "").trim().toLowerCase() : "";
      var count = 0;
      for (var i = 0; list.length !== i; i += 1) {
        var t = normalizeContactThread(list[i]);
        if (!t || t.archived || t.closed) continue;
        var msgs = (t.messages || []).filter(function (m) {
          return m && String(m.text || "").trim() !== "";
        });
        if (msgs.length === 0 && !String(t.message || "").trim()) continue;
        var last = msgs.length > 0 ? msgs[msgs.length - 1] : null;
        var threadAcct = String(t.gw2User || "").trim().toLowerCase();
        if (ownerUser) {
          var lastFromAdmin = last && (last.senderRole === "admin" || last.senderRole === "owner" || last.senderRole === "assistant");
          if (!lastFromAdmin && t.readByAdmin === false) count += 1;
        } else if (acctLower && threadAcct === acctLower && t.readByUser === false) {
          count += 1;
        }
      }
      return count;
    }

    function updateContactBadgeUi() {
      var btn = document.getElementById("navContactBtn");
      if (!btn) return;
      var cnt = getContactBadgeCount();
      var badge = document.getElementById("contactUnreadBadge");
      if (cnt > 0) {
        if (!badge) {
          badge = document.createElement("span");
          badge.id = "contactUnreadBadge";
          badge.style.cssText = "display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 5px;margin-left:6px;border-radius:999px;background:#ef4444;color:#ffffff;font-size:0.7rem;font-weight:800;line-height:1";
          btn.appendChild(badge);
        }
        badge.textContent = String(cnt);
      } else if (badge) {
        badge.remove();
      }
    }

    function mergeRemoteContactThreads(remoteThreads) {
      if (!Array.isArray(remoteThreads) || remoteThreads.length === 0) return false;
      var current = Array.isArray(state.contactRequests) ? state.contactRequests.map(normalizeContactThread).filter(Boolean) : [];
      var byId = Object.create(null);
      current.forEach(function (t) { byId[t.id] = t; });
      var changed = false;
      remoteThreads.forEach(function (raw) {
        var inc = normalizeContactThread(raw);
        if (!inc) return;
        if (!byId[inc.id]) {
          var isDoneInc = Boolean(inc.archived || inc.closed);
          inc.readByAdmin = isDoneInc;
          inc.readByUser = isDoneInc;
          byId[inc.id] = inc;
          changed = true;
        } else {
          var ex = byId[inc.id];
          var existingKeys = Object.create(null);
          (ex.messages || []).forEach(function (m) {
            if (m) existingKeys[String(m.id || (m.senderRole + "|" + m.at + "|" + m.text))] = true;
          });
          (inc.messages || []).forEach(function (m) {
            if (!m) return;
            var k = String(m.id || (m.senderRole + "|" + m.at + "|" + m.text));
            if (!existingKeys[k]) {
              ex.messages.push(m);
              if (m.senderRole === "admin") {
                ex.replyText = m.text;
                ex.repliedAt = m.at;
                ex.readByUser = false;
              } else {
                ex.readByAdmin = false;
              }
              changed = true;
            }
          });
        }
      });
      if (changed) {
        state.contactRequests = Object.keys(byId).map(function (k) { return byId[k]; });
        persistContactRequests();
        updateContactBadgeUi();
      }
      return changed;
    }

    var contactSyncInFlight = false;
    var contactAutoSyncTimer = null;

    function isTypingInContactView() {
      var ae = document.activeElement;
      if (!ae) return false;
      var tag = String(ae.tagName || "").toUpperCase();
      if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") return false;
      var id = String(ae.id || "");
      return id.indexOf("contact") === 0 || Boolean(ae.getAttribute && ae.getAttribute("data-reply-for"));
    }

    function pullContactThreadsFromRelay(isAutoTick) {
      if (contactSyncInFlight) return Promise.resolve(false);
      var endpoint = (typeof getRelayEndpointUrl === "function" ? getRelayEndpointUrl() : "") ||
        (typeof resolveLiveProxyUrl === "function" ? resolveLiveProxyUrl() : "");
      if (!endpoint) return Promise.resolve(false);
      var ownerUser = Boolean(typeof isOwner === "function" && isOwner());
      var acct = getSyncedGw2AccountName();
      if (!ownerUser && !acct) return Promise.resolve(false);
      var sep = endpoint.indexOf("?") === -1 ? "?" : "&";
      var url = endpoint + sep + "action=contact_requests" + (ownerUser ? "" : ("&gw2User=" + encodeURIComponent(acct)));
      contactSyncInFlight = true;
      return fetchWithTimeout(url, { method: "GET" }, 8000).then(function (resp) {
        if (!resp || !resp.ok) return false;
        return resp.json().then(function (data) {
          var list = data && (Array.isArray(data.threads) ? data.threads : (Array.isArray(data.requests) ? data.requests : []));
          var didChange = mergeRemoteContactThreads(list);
          if (typeof updateContactBadgeUi === "function") updateContactBadgeUi();
          if (didChange && state.activeView === "contact-page" && typeof renderMainStage === "function") {
            if (!isAutoTick || !isTypingInContactView()) renderMainStage();
          }
          return didChange;
        }).catch(function () { return false; });
      }).catch(function () { return false; }).then(function (res) {
        contactSyncInFlight = false;
        return res;
      }, function () {
        contactSyncInFlight = false;
        return false;
      });
    }

    function startContactAutoSyncLoop() {
      if (contactAutoSyncTimer) return;
      var runTick = function () {
        if (document.visibilityState === "hidden") return;
        var ownerUser = Boolean(typeof isOwner === "function" && isOwner());
        var acct = typeof getSyncedGw2AccountName === "function" ? getSyncedGw2AccountName() : "";
        if (!ownerUser && !acct) return;
        pullContactThreadsFromRelay(true);
      };
      setTimeout(runTick, 2500);
      setTimeout(runTick, 8000);
      contactAutoSyncTimer = setInterval(runTick, 60000);
      document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "visible") runTick();
      });
    }
    startContactAutoSyncLoop();

    function persistSupportPayments() {
      var list = (state.siteSupport && Array.isArray(state.siteSupport.payments)) ? state.siteSupport.payments : [];
      SafeStore.set("tylex_dep_support_log_v1", JSON.stringify(list));
    }

    function computeSupportTotals() {
      var payments = (state.siteSupport && Array.isArray(state.siteSupport.payments)) ? state.siteSupport.payments : [];
      var byMonth = Object.create(null);
      var byYear = Object.create(null);
      var snowballed = 0;

      payments.forEach(function (p) {
        if (!p) return;
        var amt = Number(p.amount || 0);
        if (!Number.isFinite(amt)) amt = 0;
        snowballed += amt;
        var dt = String(p.date || "").trim();
        var ym = /^\d{4}-\d{2}/.test(dt) ? dt.slice(0, 7) : "Undated";
        var yr = /^\d{4}/.test(dt) ? dt.slice(0, 4) : "Undated";

        if (!byMonth[ym]) byMonth[ym] = { period: ym, count: 0, total: 0 };
        byMonth[ym].count += 1;
        byMonth[ym].total += amt;

        if (!byYear[yr]) byYear[yr] = { year: yr, count: 0, total: 0 };
        byYear[yr].count += 1;
        byYear[yr].total += amt;
      });

      var monthsList = Object.keys(byMonth).map(function (k) { return byMonth[k]; }).sort(function (a, b) { return b.period.localeCompare(a.period); });
      var yearsList = Object.keys(byYear).map(function (k) { return byYear[k]; }).sort(function (a, b) { return b.year.localeCompare(a.year); });
      return {
        snowballed: snowballed,
        count: payments.length,
        months: monthsList,
        years: yearsList
      };
    }

    function csvEscapeCell(v) {
      var s = String(v === null || v === undefined ? "" : v);
      if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
      return s;
    }

    function exportSupportReportExcelSpreadsheet() {
      if (!isOwner() || !state.adminMode) return;
      var payments = (state.siteSupport && Array.isArray(state.siteSupport.payments)) ? state.siteSupport.payments.slice() : [];
      var rep = computeSupportTotals();

      var lines = [];
      lines.push(["Payment Log (Date, Time, Amount AUD, Note)"].map(csvEscapeCell).join(","));
      lines.push(["Date", "Time", "Amount (AUD)", "Note"].map(csvEscapeCell).join(","));
      payments.forEach(function (p) {
        lines.push([p.date || "", p.time || "", Number(p.amount || 0).toFixed(2), p.note || ""].map(csvEscapeCell).join(","));
      });
      lines.push([]);
      lines.push(["Monthly Breakdown"].map(csvEscapeCell).join(","));
      lines.push(["Month", "Payments", "Total (AUD)"].map(csvEscapeCell).join(","));
      rep.months.forEach(function (m) {
        lines.push([m.period, m.count, Number(m.total || 0).toFixed(2)].map(csvEscapeCell).join(","));
      });
      lines.push([]);
      lines.push(["Calendar Year Tax Report"].map(csvEscapeCell).join(","));
      lines.push(["Calendar Year", "Payments", "Total (AUD)"].map(csvEscapeCell).join(","));
      rep.years.forEach(function (y) {
        lines.push([y.year, y.count, Number(y.total || 0).toFixed(2)].map(csvEscapeCell).join(","));
      });
      lines.push([]);
      lines.push(["Total Snowballed (AUD)", Number(rep.snowballed || 0).toFixed(2), "Total Entries", rep.count].map(csvEscapeCell).join(","));

      var csvContent = "\uFEFF" + lines.join("\r\n");
      var blob = new Blob([csvContent], { type: "application/vnd.ms-excel;charset=utf-8;" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "tylex-depository-support-report.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 1500);
      showToast("Exported support & tax report spreadsheet (tylex-depository-support-report.csv).");
    }

    function renderContactRequestsPage() {
      var dr = state.contactDraft || {};
      var showAdminInbox = isOwner() && state.adminMode;
      var requests = Array.isArray(state.contactRequests) ? state.contactRequests : [];

      var formHtml = "<section class='todo-shell'>" +
        "<div class='app-page-bar'>" +
        "<div><h2 style='margin:0;color:var(--gold-bright)'>Contact &amp; Feature Requests</h2>" +
        "<div class='sub'>Submit a feature request, bug report, or message.</div></div>" +
        "<div style='display:flex;gap:8px;flex-wrap:wrap;align-items:center'>" +
        "<button type='button' class='btn' data-action='go-home'>&larr; Home</button>" +
        "</div></div>" +
        "<div class='todo-add-panel'>" +
        "<div style='display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px'>" +
        "<div><label class='sub' style='display:block;margin-bottom:4px'>Name *</label>" +
        "<input type='text' class='input' id='contactNameInput' value='" + escapeHtml(dr.name || "") + "' placeholder='Your name' style='width:100%'/></div>" +
        "<div><label class='sub' style='display:block;margin-bottom:4px'>Email *</label>" +
        "<input type='email' class='input' id='contactEmailInput' value='" + escapeHtml(dr.email || "") + "' placeholder='you@example.com' style='width:100%'/></div>" +
        "<div><label class='sub' style='display:block;margin-bottom:4px'>GW2 In-Game Username (Optional)</label>" +
        (function () { var sa = getSyncedGw2AccountName(); var val = sa || dr.gw2User || ""; return "<input type='text' class='input' id='contactGw2Input' value='" + escapeHtml(val) + "' placeholder='e.g. Tylex.3457 or character name'" + (sa ? " readonly disabled aria-disabled='true' title='Locked to synced GW2 API account' style='width:100%;opacity:0.62;cursor:not-allowed;background:rgba(148,163,184,0.14)'" : " style='width:100%'") + "/></div>"; })() +
        "<div><label class='sub' style='display:block;margin-bottom:4px'>Topic</label>" +
        "<select class='select' id='contactKindSelect' style='width:100%'>" +
        ["Feature Request", "Bug Report", "General Contact"].map(function (k) {
          return "<option value='" + escapeHtml(k) + "'" + (dr.kind === k ? " selected" : "") + ">" + escapeHtml(k) + "</option>";
        }).join("") +
        "</select></div></div>" +
        "<div style='margin-top:10px'><label class='sub' style='display:block;margin-bottom:4px'>Message *</label>" +
        "<textarea id='contactMessageArea' rows='5' placeholder='Describe your feature request or message...' style='width:100%;background:var(--bg-obsidian);border:1px solid var(--border-subtle);border-radius:8px;padding:9px;font-size:0.84rem'>" + escapeHtml(dr.message || "") + "</textarea></div>" +
        "<div style='display:flex;justify-content:flex-end;gap:8px;margin-top:10px'>" +
        "<button type='button' class='btn btn-gold' data-action='submit-contact-request'>Send Request</button>" +
        "</div></div>";

      var acctName = getSyncedGw2AccountName();
      var acctLower = acctName.toLowerCase();
      var normalizedList = requests.map(normalizeContactThread).filter(function (x) { return Boolean(x); });

      function buildThreadChatCard(tItem, isAdminView) {
        var rid = String(tItem.id || "");
        if (!state.expandedContactThreads || typeof state.expandedContactThreads !== "object") state.expandedContactThreads = Object.create(null);
        var isExpanded = Boolean(state.expandedContactThreads[rid]);
        var repDraft = (state.contactReplyDrafts && state.contactReplyDrafts[rid]) || "";
        var msgs = (Array.isArray(tItem.messages) ? tItem.messages : []).filter(function (m) { return m && String(m.text || "").trim() !== ""; });
        var lastMsg = msgs.length > 0 ? msgs[msgs.length - 1] : null;
        var isClosed = Boolean(tItem.archived || tItem.closed || String(tItem.status || "").toLowerCase() === "closed");
        var hasUnread = !tItem.archived && !isClosed && (isAdminView ? !tItem.readByAdmin : Boolean(lastMsg && lastMsg.senderRole === "admin" && !tItem.readByUser));
        var canReply = isAdminView || Boolean(acctLower && String(tItem.gw2User || "").trim().toLowerCase() === acctLower);
        var statusBtn = (!tItem.archived && (isAdminView || canReply))
          ? ("<button type='button' class='btn' style='min-height:28px;padding:2px 8px;font-size:0.74rem' data-action='toggle-contact-status' data-req-id='" + escapeHtml(rid) + "'>" + (isClosed ? "Reopen" : "Close") + "</button>")
          : "";
        var archBtn = (isAdminView || canReply)
          ? ("<button type='button' class='btn' style='min-height:28px;padding:2px 8px;font-size:0.74rem' data-action='" + (tItem.archived ? "unarchive-contact-request" : "archive-contact-request") + "' data-req-id='" + escapeHtml(rid) + "'>" + (tItem.archived ? "Unarchive" : "Archive") + "</button>")
          : "";
        var hdr = "<div style='display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap'>" +
          "<div data-action='toggle-contact-thread' data-req-id='" + escapeHtml(rid) + "' style='flex:1;min-width:220px;cursor:pointer;user-select:none' title='Click to open or minimize'>" +
          "<strong style='color:var(--gold-bright)'>" + (isExpanded ? "▾ " : "▸ ") + escapeHtml(tItem.name || "Anonymous") + "</strong> " +
          "<span class='badge badge-mod-lock'>" + escapeHtml(tItem.kind || "Request") + "</span> " +
          (hasUnread ? "<span style='display:inline-block;padding:1px 7px;border-radius:999px;background:#ef4444;color:#fff;font-size:0.7rem;font-weight:700'>NEW MESSAGE</span> " : "") +
          (tItem.archived ? ("<span class='badge'>ARCHIVED" + (tItem.archiveMonth ? (" • " + escapeHtml(tItem.archiveMonth)) : "") + "</span> ") : "") +
          (isClosed ? "<span class='badge' style='background:rgba(148,163,184,0.18);color:#cbd5e1;border-color:rgba(148,163,184,0.38)'>CLOSED</span> " : "<span class='badge badge-pin'>OPEN</span> ") +
          (tItem.repliedAt ? "<span class='badge badge-ok'>REPLIED</span>" : "") +
          " <span class='sub' style='font-size:0.72rem'>(" + msgs.length + " " + (msgs.length === 1 ? "msg" : "msgs") + ")</span>" +
          "<div class='sub' style='font-size:0.75rem;margin-top:2px'>" +
          (isAdminView && tItem.email ? ("Email: <strong>" + escapeHtml(tItem.email) + "</strong> • ") : "") +
          (tItem.gw2User ? ("GW2 API Account: <strong>" + escapeHtml(tItem.gw2User) + "</strong> • ") : "Guest (No GW2 API synced) • ") +
          escapeHtml(tItem.createdAt || "") + "</div></div>" +
          "<div style='display:flex;gap:6px;flex-wrap:wrap;align-items:center'>" +
          "<button type='button' class='btn' style='min-height:28px;padding:2px 8px;font-size:0.74rem' data-action='toggle-contact-thread' data-req-id='" + escapeHtml(rid) + "'>" + (isExpanded ? "Minimize" : "Open") + "</button>" +
          statusBtn +
          archBtn +
          (isAdminView && tItem.email ? ("<button type='button' class='btn' style='min-height:28px;padding:2px 8px;font-size:0.74rem' data-action='open-email-client-reply' data-req-id='" + escapeHtml(rid) + "'>Email</button>") : "") +
          (isAdminView ? ("<button type='button' class='btn btn-crimson' style='min-height:28px;padding:2px 8px;font-size:0.74rem' data-action='delete-contact-request' data-req-id='" + escapeHtml(rid) + "'>Delete</button>") : "") +
          "</div></div>";
        if (!isExpanded) return "<article class='todo-item-card' style='flex-direction:column;align-items:stretch;gap:6px;padding:10px 12px'>" + hdr + "</article>";
        var bubbles = msgs.map(function (m) {
          var isA = m && m.senderRole === "admin";
          return "<div style='padding:8px 10px;border-radius:8px;border:1px solid " + (isA ? "rgba(52,211,153,0.35)" : "var(--border-subtle)") + ";background:" + (isA ? "rgba(16,185,129,0.08)" : "var(--bg-obsidian)") + "'><div style='display:flex;justify-content:space-between;gap:8px;font-size:0.72rem;margin-bottom:3px'><strong style='color:" + (isA ? "#34d399" : "var(--gold-bright)") + "'>" + escapeHtml(m.author || (isA ? "Tylex (Admin)" : "User")) + "</strong><span class='sub'>" + escapeHtml(m.at || "") + "</span></div><div style='font-size:0.82rem;line-height:1.45;white-space:pre-wrap'>" + escapeHtml(m.text || "") + "</div></div>";
        }).join("");
        return "<article class='todo-item-card' style='flex-direction:column;align-items:stretch;gap:8px'>" + hdr +
          "<div style='display:flex;flex-direction:column;gap:6px;max-height:260px;overflow-y:auto;padding:4px 2px'>" + bubbles + "</div>" +
          (canReply ? ("<div style='display:flex;flex-direction:column;gap:6px'><textarea data-reply-for='" + escapeHtml(rid) + "' rows='2' placeholder='Write a chat reply...' style='width:100%;background:var(--bg-obsidian);border:1px solid var(--border-subtle);border-radius:8px;padding:8px;font-size:0.8rem'>" + escapeHtml(repDraft) + "</textarea><div style='display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap'><button type='button' class='btn btn-emerald' style='min-height:30px;padding:3px 10px;font-size:0.76rem' data-action='send-contact-reply' data-req-id='" + escapeHtml(rid) + "'>" + (isAdminView ? "Send Chat Reply" : "Reply in Thread") + "</button></div></div>") : "<div class='sub' style='font-size:0.75rem'>Sync your GW2 API account (" + escapeHtml(tItem.gw2User || "Name.1234") + ") to reply back and forth on this thread.</div>") +
          "</article>";
      }
      function buildArchiveBox(archivedList, isAdminView) {
        if (!archivedList || !archivedList.length) return "";
        var mc = Object.create(null);
        archivedList.forEach(function (x) { var mo = x.archiveMonth || "archived"; mc[mo] = (mc[mo] || 0) + 1; });
        var months = Object.keys(mc).sort().reverse();
        var sel = String(state.contactArchiveMonth || "");
        if (sel && sel !== "all" && !mc[sel]) { sel = ""; state.contactArchiveMonth = ""; }
        var shown = sel === "all" ? archivedList : (sel ? archivedList.filter(function (x) { return (x.archiveMonth || "archived") === sel; }) : []);
        var opts = "<option value=''" + (!sel ? " selected" : "") + ">-- Select archived month (" + archivedList.length + ") --</option>" +
          "<option value='all'" + (sel === "all" ? " selected" : "") + ">All Archived Months (" + archivedList.length + ")</option>" +
          months.map(function (mo) { return "<option value='" + escapeHtml(mo) + "'" + (sel === mo ? " selected" : "") + ">" + escapeHtml(mo) + " (" + mc[mo] + ")</option>"; }).join("");
        return "<div class='todo-add-panel' style='border-color:var(--border-subtle);margin-top:12px'>" +
          "<div style='display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap'>" +
          "<div><strong style='color:var(--gold-bright)'>Archived Requests (" + archivedList.length + ")</strong><div class='sub'>Sorted by month (YYYY-MM).</div></div>" +
          "<select id='contactArchiveMonthSelect' class='select' style='min-width:220px'>" + opts + "</select></div>" +
          (shown.length ? ("<div class='todo-list-stack' style='margin-top:8px'>" + shown.map(function (x) { return buildThreadChatCard(x, isAdminView); }).join("") + "</div>") : "<div class='sub' style='margin-top:6px'>Choose a month above to view or unarchive requests.</div>") +
          "</div>";
      }
      if (!showAdminInbox) {
        var uAll = acctLower ? normalizedList.filter(function (x) { return String(x.gw2User || "").trim().toLowerCase() === acctLower; }) : [];
        var uAct = uAll.filter(function (x) { return !x.archived; });
        var uArch = uAll.filter(function (x) { return Boolean(x.archived); });
        var uHtml = "<div class='todo-add-panel' style='border-color:var(--border-strong);margin-top:12px'>" +
          "<div style='display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap'>" +
          "<div><strong style='color:var(--gold-bright)'>Two-Way Feedback Chat (" + (acctName ? escapeHtml(acctName) : "API Account Required") + ")</strong>" +
          "<div class='sub'>" + (acctName ? "Messages stay minimized until opened. Open a thread to clear its unread badge." : "Sync a GW2 API key to view and reply in two-way threads.") + "</div></div>" +
          "<button type='button' class='btn' style='min-height:30px;padding:3px 10px;font-size:0.76rem' data-action='sync-contact-threads'>Sync Replies</button></div>" +
          "<div class='todo-list-stack' style='margin-top:6px'>" +
          (uAct.length ? uAct.map(function (x) { return buildThreadChatCard(x, false); }).join("") : "<div class='sub'>" + (acctName ? "No active feedback threads for " + escapeHtml(acctName) + "." : "Guest submissions are sent one-way; link a GW2 API key to receive two-way replies.") + "</div>") +
          "</div></div>";
        return formHtml + uHtml + buildArchiveBox(uArch, false) + "</section>";
      }
      var aAct = normalizedList.filter(function (x) { return !x.archived; });
      var aArch = normalizedList.filter(function (x) { return Boolean(x.archived); });
      var aHtml = "<div class='todo-add-panel' style='border-color:var(--border-strong)'>" +
        "<div style='display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap'>" +
        "<div><strong style='color:var(--gold-bright)'>Owner Two-Way Inbox &amp; Chat (" + aAct.length + " Active" + (aArch.length ? (", " + aArch.length + " Archived") : "") + ")</strong>" +
        "<div class='sub'>Messages start minimized; opening a thread marks it read and clears the red badge.</div></div>" +
        "<button type='button' class='btn' style='min-height:30px;padding:3px 10px;font-size:0.76rem' data-action='sync-contact-threads'>Sync Inbox</button></div>" +
        "<div class='todo-list-stack' style='margin-top:6px'>" +
        (aAct.length ? aAct.map(function (x) { return buildThreadChatCard(x, true); }).join("") : "<div class='sub'>No active messages in inbox.</div>") +
        "</div></div>";
      return formHtml + aHtml + buildArchiveBox(aArch, true) + "</section>";
    }

    function renderSiteSupportPage() {
      var sup = state.siteSupport || { payments: [] };
      var showAdminLog = isOwner() && state.adminMode;
      var rep = computeSupportTotals();

      var publicCardHtml = "<section class='todo-shell'>" +
        "<div class='app-page-bar'>" +
        "<div><h2 style='margin:0;color:var(--gold-bright)'>Support the Site (Optional Tip)</h2>" +
        "<div class='sub'>Completely optional — all depository tools and guides remain available regardless.</div></div>" +
        "<div style='display:flex;gap:8px;flex-wrap:wrap;align-items:center'>" +
        "<button type='button' class='btn' data-action='go-home'>&larr; Home</button>" +
        "</div></div>" +
        "<div class='todo-add-panel' style='align-items:stretch'>" +
        "<div class='sub' style='max-width:680px;line-height:1.5'>If you enjoy using the Depository and want to leave a non-obligation tip, you can pay directly below via the embedded Ko-fi panel without leaving the site.</div>" +
        "<div style='display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:4px'>" +
        "<button type='button' class='btn' data-action='toggle-kofi-embed' style='background:#72a4f2;color:#08101e;border-color:#93c5fd;font-weight:800;display:inline-flex;align-items:center;gap:7px'>" +
        "<span>&#9749;</span><span>Non obligation tipsite sup</span>" +
        "<span style='font-size:0.72rem;opacity:0.85'>" + (sup.embedOpen !== false ? "(Hide Panel)" : "(Pay In-Site)") + "</span></button>" +
        "<a class='btn' style='text-decoration:none;display:inline-flex;align-items:center' href='" + escapeHtml(buildKoFiTipUrl()) + "' target='_blank' rel='noopener noreferrer'>Open on Ko-fi &nearr;</a>" +
        "</div>" +
        (sup.embedOpen !== false
          ? ("<div style='margin-top:10px;width:100%;max-width:560px;background:#f9f9f9;border:1px solid var(--border-strong);border-radius:10px;overflow:hidden'>" +
             "<iframe id='kofiframe' src='" + escapeHtml(buildKoFiEmbedUrl()) + "' title='Ko-fi Support Tylex' style='border:none;width:100%;height:712px;display:block;background:#f9f9f9' loading='lazy' referrerpolicy='no-referrer'></iframe>" +
             "</div>")
          : "") +
        "</div>";

      if (!showAdminLog) {
        return publicCardHtml + "</section>";
      }

      var monthRows = rep.months.length > 0
        ? rep.months.map(function (m) {
            return "<tr><td><strong>" + escapeHtml(m.period) + "</strong></td><td>" + m.count + "</td><td class='em-amt'>$" + Number(m.total || 0).toFixed(2) + "</td></tr>";
          }).join("")
        : "<tr><td colspan='3' class='sub' style='text-align:center;padding:10px'>No payments logged yet.</td></tr>";

      var yearRows = rep.years.length > 0
        ? rep.years.map(function (y) {
            return "<tr><td><strong>" + escapeHtml(y.year) + "</strong></td><td>" + y.count + "</td><td class='gold-amt'>$" + Number(y.total || 0).toFixed(2) + "</td></tr>";
          }).join("")
        : "<tr><td colspan='3' class='sub' style='text-align:center;padding:10px'>No calendar year totals yet.</td></tr>";

      var payRows = (sup.payments || []).length > 0
        ? (sup.payments || []).map(function (p) {
            return "<tr>" +
              "<td>" + escapeHtml(p.date || "") + "</td>" +
              "<td>" + escapeHtml(p.time || "") + "</td>" +
              "<td class='em-amt'>$" + Number(p.amount || 0).toFixed(2) + "</td>" +
              "<td class='sub'>" + escapeHtml(p.note || "") + "</td>" +
              "<td style='text-align:right'><button type='button' class='btn btn-crimson' style='min-height:26px;padding:2px 7px;font-size:0.72rem' data-action='delete-support-payment' data-pay-id='" + escapeHtml(String(p.id || "")) + "'>x</button></td>" +
              "</tr>";
          }).join("")
        : "<tr><td colspan='5' class='sub' style='text-align:center;padding:10px'>No payment entries logged.</td></tr>";

      var adminSectionHtml = "<div class='todo-add-panel' style='border-color:var(--border-strong)'>" +
        "<div style='display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap'>" +
        "<div><strong style='color:var(--gold-bright)'>Owner Payment Log, Tax &amp; Snowball Ledger</strong>" +
        "<div class='sub'>Ko-fi support link active: ko-fi.com/tylex (personal email removed from HTML)</div></div>" +
        "<div style='display:flex;gap:8px;flex-wrap:wrap;align-items:center'>" +
        "<span class='badge badge-ok'>Snowballed: $" + Number(rep.snowballed || 0).toFixed(2) + " (" + rep.count + ")</span>" +
        "<button type='button' class='btn' data-action='sync-support-webhook'>Sync Webhook</button>" +
        "<button type='button' class='btn' data-action='set-relay-webhook'>Webhook Setup</button>" +
        "<button type='button' class='btn btn-sky' data-action='export-support-excel'>Export Excel (.csv)</button>" +
        "</div></div>" +
        "<div style='display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;margin-top:8px'>" +
        "<input type='date' class='input' id='supportPayDateInput' value='" + escapeHtml(sup.draftDate || "") + "'/>" +
        "<input type='time' class='input' id='supportPayTimeInput' value='" + escapeHtml(sup.draftTime || "") + "'/>" +
        "<input type='number' step='0.01' min='0' class='input' id='supportPayAmountInput' value='" + escapeHtml(sup.draftAmount || "") + "' placeholder='Amount (AUD)'/>" +
        "<input type='text' class='input' id='supportPayNoteInput' value='" + escapeHtml(sup.draftNote || "") + "' placeholder='Optional note'/>" +
        "<button type='button' class='btn btn-gold' data-action='add-support-payment'>+ Log Payment</button>" +
        "</div>" +
        "<div class='api-snap-grid' style='margin-top:8px'>" +
        "<div class='snap-box'><div class='tele-label'>Total Amount Snowballed</div><div class='tele-val em-amt'>$" + Number(rep.snowballed || 0).toFixed(2) + "</div><div class='tele-sub'>" + rep.count + " logged payment(s)</div></div>" +
        "<div class='snap-box'><div class='tele-label'>Months Tracked</div><div class='tele-val'>" + rep.months.length + "</div><div class='tele-sub'>Monthly breakdown below</div></div>" +
        "<div class='snap-box'><div class='tele-label'>Calendar Years Tracked</div><div class='tele-val'>" + rep.years.length + "</div><div class='tele-sub'>Tax calendar year report below</div></div>" +
        "</div>" +
        "<div style='display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:10px;margin-top:8px'>" +
        "<div class='table-wrap'><table><thead><tr><th>Month</th><th>Entries</th><th>Monthly Total</th></tr></thead><tbody>" + monthRows + "</tbody></table></div>" +
        "<div class='table-wrap'><table><thead><tr><th>Calendar Year</th><th>Entries</th><th>Year Tax Total</th></tr></thead><tbody>" + yearRows + "</tbody></table></div>" +
        "</div>" +
        "<div class='table-wrap' style='margin-top:8px'><table><thead><tr><th>Date</th><th>Time</th><th>Amount</th><th>Note</th><th style='text-align:right'>Remove</th></tr></thead><tbody>" + payRows + "</tbody></table></div>" +
        "</div>";

      return publicCardHtml + adminSectionHtml + "</section>";
    }


    function getRelayEndpointUrl() {
      var fromStore = (SafeStore.get("tylex_dep_relay_webhook_v1") || "").trim();
      var fromBundle = (BUNDLED_CONFIG && BUNDLED_CONFIG.relayWebhookUrl) ? String(BUNDLED_CONFIG.relayWebhookUrl).trim() : "";
      var u = fromStore || fromBundle;
      if (!u) return "";
      try {
        var p = new URL(u);
        if (p.protocol === "https:") return p.href;
      } catch (e) {}
      return "";
    }

    function postAutomatedRelayEvent(payloadObj) {
      var endpoint = getRelayEndpointUrl() || (typeof resolveLiveProxyUrl === "function" ? resolveLiveProxyUrl() : "");
      if (!endpoint) return Promise.resolve({ sent: false, reason: "no-relay" });
      return fetchWithTimeout(endpoint, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(Object.assign({
          sentAt: new Date().toISOString()
        }, payloadObj || {}))
      }, 9000).then(function (r) {
        return { sent: r.ok, status: r.status };
      }).catch(function () {
        return { sent: false, reason: "network-or-cors" };
      });
    }

    function syncAutomatedPaymentsFromRelay(manualTrigger) {
      var endpoint = getRelayEndpointUrl();
      if (!endpoint) {
        if (manualTrigger) showToast("Set an HTTPS webhook/relay URL in Admin Mode to pull automated Ko-fi webhook logs.");
        return Promise.resolve();
      }
      var sep = endpoint.indexOf("?") === -1 ? "?" : "&";
      return fetchWithTimeout(endpoint + sep + "action=payments", {}, 9000)
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          var incoming = Array.isArray(data && data.payments) ? data.payments : (Array.isArray(data) ? data : []);
          if (!incoming.length) {
            if (manualTrigger) showToast("Relay checked — no new automated Ko-fi payment records.");
            return;
          }
          var existing = Array.isArray(state.siteSupport.payments) ? state.siteSupport.payments : [];
          var seenIds = Object.create(null);
          existing.forEach(function (x) { if (x && x.id) seenIds[String(x.id)] = true; });
          var added = 0;
          incoming.forEach(function (p) {
            if (!p) return;
            var pid = String(p.id || p.txnId || (p.date + "|" + p.time + "|" + p.amount));
            if (seenIds[pid]) return;
            var amt = Number(p.amount || 0);
            if (!Number.isFinite(amt) || 0 >= amt) return;
            seenIds[pid] = true;
            existing.unshift({
              id: pid,
              date: String(p.date || new Date().toISOString().slice(0, 10)),
              time: String(p.time || "00:00"),
              amount: Number(amt.toFixed(2)),
              note: String(p.note || "Ko-fi Webhook")
            });
            added += 1;
          });
          if (added > 0) {
            state.siteSupport.payments = existing;
            persistSupportPayments();
            if (state.viewMode === "support-page") renderMainStage();
          }
          if (manualTrigger) showToast("Synced " + added + " automated payment record(s) from webhook relay.");
        }).catch(function () {
          if (manualTrigger) showToast("Could not reach webhook relay for payment sync.");
        });
    }

