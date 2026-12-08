var TYLEX_PROXY_VERSION = "2026.12.06-contact-archive-github-sync";
var TYLEX_THREADS_PROP_KEY = "TYLEX_CONTACT_THREADS_V1";
var TYLEX_MAX_THREADS = 250;
var TYLEX_MAX_MESSAGES_PER_THREAD = 120;

var DEFAULT_GITHUB_OWNER = "tylerslater2012-beep";
var DEFAULT_GITHUB_REPO = "Tylex-gw2-App-Depository";
var DEFAULT_GITHUB_BRANCH = "main";

var ALLOWED_UPSTREAM_HOSTS = [
  "api.guildwars2.com",
  "wiki.guildwars2.com",
  "discord.com",
  "discordapp.com",
  "api.github.com"
];

function doGet(e) {
  var params = (e && e.parameter) || {};
  var action = String(params.action || "").trim().toLowerCase();

  if (action === "contact_requests" || action === "contact_threads" || action === "get_contact_requests") {
    var gw2Filter = sanitizeText_(params.gw2User || params.gw2 || "", 120).toLowerCase();
    var allThreads = loadNormalizedThreads_();
    var visible = allThreads;
    if (gw2Filter) {
      visible = allThreads.filter(function (t) {
        return String(t.gw2User || "").trim().toLowerCase() === gw2Filter;
      });
    }
    return jsonResponse_({
      ok: true,
      service: "tylex-ai-proxy",
      version: TYLEX_PROXY_VERSION,
      count: visible.length,
      totalStored: allThreads.length,
      threads: visible,
      timestamp: new Date().toISOString()
    });
  }

  return jsonResponse_({
    ok: true,
    service: "tylex-ai-proxy",
    version: TYLEX_PROXY_VERSION,
    status: "online",
    count: loadNormalizedThreads_().length,
    discordBotConfigured: hasDiscordBotConfig_(),
    githubSyncConfigured: hasGitHubSyncConfig_(),
    timestamp: new Date().toLocaleString()
  });
}

function doPost(e) {
  try {
    var rawBody = (e && e.postData && typeof e.postData.contents === "string") ? e.postData.contents : "";
    var payload = {};
    if (rawBody) {
      try {
        payload = JSON.parse(rawBody);
      } catch (parseErr) {
        return jsonResponse_({ ok: false, error: "Invalid JSON payload" }, 400);
      }
    } else if (e && e.parameter) {
      payload = e.parameter;
    }

    var action = String(payload.action || "").trim().toLowerCase();

    if (action === "github_commit_file" || action === "commit_module_html" || action === "sync_module_file") {
      var ghResult = commitModuleFileToGitHub_(payload);
      return jsonResponse_(ghResult, ghResult.ok ? 200 : 400);
    }

    if (action === "purge_blank_threads") {
      var cleaned = loadNormalizedThreads_();
      saveNormalizedThreads_(cleaned);
      return jsonResponse_({ ok: true, count: cleaned.length, threads: cleaned });
    }

    var eventType = String(payload.event || action || "contact_request").trim().toLowerCase();
    var isContactEvent =
      eventType === "contact_request" ||
      eventType === "contact_reply" ||
      eventType === "contact_archive" ||
      Boolean(payload.threadId || payload.replyText || payload.message || payload.messages);

    var savedThread = null;
    if (isContactEvent) {
      savedThread = upsertThreadFromPayload_(payload, eventType);
      if (!savedThread) {
        return jsonResponse_({
          ok: false,
          ignored: true,
          reason: "Empty or blank message rejected"
        });
      }
    }

    var discordSent = false;
    var discordError = "";
    if (savedThread || eventType === "test_discord" || payload.sendDiscord === true) {
      var dmResult = sendDiscordThreadNotification_(payload, savedThread, eventType);
      discordSent = dmResult.ok;
      discordError = dmResult.error || "";
    }

    var upstreamForwarded = false;
    var upstreamUrl = sanitizeUrl_(payload.webhookUrl || payload.targetUrl || "");
    if (upstreamUrl && isAllowedUpstreamUrl_(upstreamUrl)) {
      try {
        var fwdResp = UrlFetchApp.fetch(upstreamUrl, {
          method: "post",
          contentType: "application/json",
          payload: JSON.stringify(payload),
          muteHttpExceptions: true
        });
        var code = fwdResp.getResponseCode();
        upstreamForwarded = code >= 200 && code < 300;
      } catch (fwdErr) {
        upstreamForwarded = false;
      }
    }

    var threads = loadNormalizedThreads_();
    return jsonResponse_({
      ok: true,
      service: "tylex-ai-proxy",
      version: TYLEX_PROXY_VERSION,
      thread: savedThread,
      count: threads.length,
      threads: threads,
      discordSent: discordSent,
      discordError: discordError,
      upstreamForwarded: upstreamForwarded,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: "Proxy error: " + String(err && err.message ? err.message : err)
    });
  }
}

function getGitHubSyncConfig_() {
  var props = PropertiesService.getScriptProperties();
  var pat = String(props.getProperty("TYLEX_GITHUB_PAT") || props.getProperty("GITHUB_PAT") || "").trim();
  var owner = sanitizeText_(props.getProperty("TYLEX_GITHUB_OWNER") || DEFAULT_GITHUB_OWNER, 120) || DEFAULT_GITHUB_OWNER;
  var repo = sanitizeText_(props.getProperty("TYLEX_GITHUB_REPO") || DEFAULT_GITHUB_REPO, 120) || DEFAULT_GITHUB_REPO;
  var branch = sanitizeText_(props.getProperty("TYLEX_GITHUB_BRANCH") || DEFAULT_GITHUB_BRANCH, 120) || DEFAULT_GITHUB_BRANCH;
  return { pat: pat, owner: owner, repo: repo, branch: branch };
}

function hasGitHubSyncConfig_() {
  var cfg = getGitHubSyncConfig_();
  return Boolean(cfg.pat && cfg.owner && cfg.repo);
}

function sanitizeRepoPath_(rawPath) {
  var p = String(rawPath || "").trim().replace(/^\/+/, "").replace(/\\/g, "/");
  if (!p || p.indexOf("..") !== -1) return "";
  if (!/^[a-zA-Z0-9._/-]+$/.test(p)) return "";
  return p;
}

function commitModuleFileToGitHub_(payload) {
  var cfg = getGitHubSyncConfig_();
  if (!cfg.pat) {
    return {
      ok: false,
      error: "TYLEX_GITHUB_PAT is not set in Apps Script PropertiesService"
    };
  }

  var p = (payload && typeof payload.payload === "object") ? payload.payload : payload;
  var repoPath = sanitizeRepoPath_(p.path || p.filePath || p.fileHint || p.filename || "");
  var rawContent = (p && typeof p.content === "string") ? p.content : ((p && typeof p.html === "string") ? p.html : "");

  if (!repoPath) {
    return { ok: false, error: "Invalid or missing repository file path" };
  }
  if (!rawContent || rawContent.length > 4500000) {
    return { ok: false, error: "Missing or oversized file content" };
  }

  var commitMessage = sanitizeText_(
    p.message || p.commitMessage || ("Sync module " + repoPath + " via Tylex Depository"),
    220
  ) || ("Sync module " + repoPath);

  var apiBase = "https://api.github.com/repos/" +
    encodeURIComponent(cfg.owner) + "/" +
    encodeURIComponent(cfg.repo) + "/contents/" +
    repoPath.split("/").map(encodeURIComponent).join("/");

  var headers = {
    "Authorization": "Bearer " + cfg.pat,
    "Accept": "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28"
  };

  var existingSha = "";
  try {
    var getUrl = apiBase + "?ref=" + encodeURIComponent(cfg.branch);
    var headResp = UrlFetchApp.fetch(getUrl, {
      method: "get",
      headers: headers,
      muteHttpExceptions: true
    });
    if (headResp.getResponseCode() === 200) {
      var headJson = JSON.parse(headResp.getContentText() || "{}");
      if (headJson && headJson.sha) {
        existingSha = String(headJson.sha);
      }
    }
  } catch (lookupErr) {
    existingSha = "";
  }

  var base64Content = Utilities.base64Encode(rawContent, Utilities.Charset.UTF_8);
  var bodyObj = {
    message: commitMessage,
    content: base64Content,
    branch: cfg.branch
  };
  if (existingSha) {
    bodyObj.sha = existingSha;
  }

  try {
    var putResp = UrlFetchApp.fetch(apiBase, {
      method: "put",
      contentType: "application/json",
      headers: headers,
      payload: JSON.stringify(bodyObj),
      muteHttpExceptions: true
    });
    var code = putResp.getResponseCode();
    var respJson = {};
    try {
      respJson = JSON.parse(putResp.getContentText() || "{}");
    } catch (jsonErr) {
      respJson = {};
    }

    if (code < 200 || code >= 300) {
      return {
        ok: false,
        error: "GitHub API HTTP " + code + ": " + String(respJson.message || "Commit rejected")
      };
    }

    return {
      ok: true,
      service: "tylex-ai-proxy",
      version: TYLEX_PROXY_VERSION,
      path: repoPath,
      branch: cfg.branch,
      commitSha: respJson && respJson.commit ? respJson.commit.sha : "",
      htmlUrl: respJson && respJson.content ? respJson.content.html_url : "",
      timestamp: new Date().toISOString()
    };
  } catch (err) {
    return {
      ok: false,
      error: "GitHub commit failed: " + String(err && err.message ? err.message : err)
    };
  }
}

function hasDiscordBotConfig_() {
  var props = PropertiesService.getScriptProperties();
  var token = String(props.getProperty("TYLEX_DISCORD_BOT_TOKEN") || "").trim();
  var userId = String(props.getProperty("TYLEX_DISCORD_USER_ID") || "").trim();
  return Boolean(token && userId);
}

function sendDiscordThreadNotification_(payload, thread, eventType) {
  var props = PropertiesService.getScriptProperties();
  var botToken = String(props.getProperty("TYLEX_DISCORD_BOT_TOKEN") || "").trim();
  var targetUserId = String(props.getProperty("TYLEX_DISCORD_USER_ID") || "").trim();
  if (!botToken || !targetUserId) {
    return { ok: false, error: "Discord bot token or target user ID not configured" };
  }

  var t = thread || {};
  var latestMsg = "";
  if (Array.isArray(t.messages) && t.messages.length > 0) {
    latestMsg = String(t.messages[t.messages.length - 1].text || "").trim();
  }
  if (!latestMsg) {
    latestMsg = sanitizeText_(payload.replyText || payload.message || payload.text || "", 1500);
  }
  if (!latestMsg && eventType !== "test_discord") {
    return { ok: false, error: "Skipped empty message" };
  }

  var author = sanitizeText_(payload.author || payload.name || t.name || t.gw2User || "Visitor", 120);
  var gw2Acct = sanitizeText_(payload.gw2User || t.gw2User || "", 120);
  var kind = sanitizeText_(payload.kind || t.kind || "Request", 80);
  var threadId = sanitizeText_(t.id || payload.threadId || "new", 100);

  var lines = [
    "**GW2 Depository — " + kind + "** (" + eventType + ")",
    "**From:** " + author + (gw2Acct ? " (`" + gw2Acct + "`)" : ""),
    "**Thread:** `" + threadId + "`",
    "**Message:** " + (latestMsg || "Test notification ping")
  ];
  var content = lines.join("\n").slice(0, 1950);

  try {
    var dmChannelResp = UrlFetchApp.fetch("https://discord.com/api/v10/users/@me/channels", {
      method: "post",
      contentType: "application/json",
      headers: { Authorization: "Bot " + botToken },
      payload: JSON.stringify({ recipient_id: targetUserId }),
      muteHttpExceptions: true
    });
    if (dmChannelResp.getResponseCode() < 200 || dmChannelResp.getResponseCode() >= 300) {
      return { ok: false, error: "DM channel status " + dmChannelResp.getResponseCode() };
    }
    var dmChannel = JSON.parse(dmChannelResp.getContentText() || "{}");
    if (!dmChannel.id) {
      return { ok: false, error: "Missing DM channel id" };
    }

    var msgResp = UrlFetchApp.fetch("https://discord.com/api/v10/channels/" + encodeURIComponent(dmChannel.id) + "/messages", {
      method: "post",
      contentType: "application/json",
      headers: { Authorization: "Bot " + botToken },
      payload: JSON.stringify({ content: content }),
      muteHttpExceptions: true
    });
    var msgCode = msgResp.getResponseCode();
    if (msgCode < 200 || msgCode >= 300) {
      return { ok: false, error: "Discord message status " + msgCode };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String(err && err.message ? err.message : err) };
  }
}

function upsertThreadFromPayload_(payload, eventType) {
  var threads = loadNormalizedThreads_();
  var nowIso = new Date().toISOString();
  var incomingId = sanitizeText_(payload.threadId || payload.id || "", 120);
  var existingIdx = -1;
  if (incomingId) {
    for (var i = 0; i < threads.length; i++) {
      if (String(threads[i].id) === incomingId) {
        existingIdx = i;
        break;
      }
    }
  }

  var existing = existingIdx !== -1 ? threads[existingIdx] : null;
  var threadId = existing ? existing.id : (incomingId || ("req-" + Date.now() + "-" + Math.floor(Math.random() * 1000)));
  var senderRole = normalizeRole_(payload.senderRole || payload.role || (eventType === "contact_reply" ? "admin" : "user"));
  var author = sanitizeText_(
    payload.author || payload.name || payload.toName || (existing && existing.name) || payload.gw2User || "Visitor",
    120
  );
  var msgText = sanitizeText_(payload.replyText || payload.message || payload.text || "", 4000);

  var msgs = existing && Array.isArray(existing.messages) ? existing.messages.slice() : [];
  if (Array.isArray(payload.messages)) {
    for (var m = 0; m < payload.messages.length; m++) {
      var normM = normalizeMessage_(payload.messages[m], "user", author, nowIso);
      if (normM && !hasDuplicateMessage_(msgs, normM)) {
        msgs.push(normM);
      }
    }
  }

  if (msgText) {
    var singleMsg = {
      id: sanitizeText_(payload.messageId || (threadId + "-m-" + (msgs.length + 1) + "-" + Date.now()), 120),
      senderRole: senderRole,
      author: author,
      text: msgText,
      at: sanitizeText_(payload.sentAt || payload.at || nowIso, 80)
    };
    if (!hasDuplicateMessage_(msgs, singleMsg)) {
      msgs.push(singleMsg);
    }
  }

  msgs = msgs
    .filter(function (item) {
      return item && String(item.text || "").trim().length > 0;
    })
    .slice(-TYLEX_MAX_MESSAGES_PER_THREAD);

  var primaryMsg = sanitizeText_(
    (existing && existing.message) || (msgs.length > 0 ? msgs[0].text : "") || msgText,
    4000
  );
  if (!primaryMsg && msgs.length === 0) {
    return null;
  }

  var isArchived = typeof payload.archived === "boolean"
    ? payload.archived
    : (existing ? Boolean(existing.archived) : false);
  var archivedAt = isArchived
    ? sanitizeText_(payload.archivedAt || (existing && existing.archivedAt) || nowIso, 80)
    : "";
  var archiveMonth = isArchived ? extractYearMonth_(archivedAt || nowIso) : "";

  var updated = normalizeThread_({
    id: threadId,
    name: sanitizeText_(payload.name || payload.toName || (existing && existing.name) || "Visitor", 120),
    email: sanitizeText_(payload.email || payload.toEmail || (existing && existing.email) || "", 180),
    gw2User: sanitizeText_(payload.gw2User || (existing && existing.gw2User) || "", 120),
    kind: sanitizeText_(payload.kind || (existing && existing.kind) || "Feature Request", 80),
    message: primaryMsg,
    replyText: senderRole === "admin" && msgText ? msgText : sanitizeText_(payload.replyText || (existing && existing.replyText) || "", 4000),
    createdAt: sanitizeText_((existing && existing.createdAt) || payload.createdAt || nowIso, 80),
    updatedAt: nowIso,
    repliedAt: senderRole === "admin" && msgText ? nowIso : sanitizeText_((existing && existing.repliedAt) || "", 80),
    archived: isArchived,
    archivedAt: archivedAt,
    archiveMonth: archiveMonth,
    messages: msgs,
    readByAdmin: senderRole === "admin" ? true : false,
    readByUser: senderRole === "admin" ? false : true
  });

  if (!updated) return null;

  if (existingIdx !== -1) {
    threads.splice(existingIdx, 1);
  }
  threads.unshift(updated);
  saveNormalizedThreads_(threads);
  return updated;
}

function loadNormalizedThreads_() {
  var props = PropertiesService.getScriptProperties();
  var rawJson = String(props.getProperty(TYLEX_THREADS_PROP_KEY) || "[]");
  var parsed = [];
  try {
    parsed = JSON.parse(rawJson);
  } catch (err) {
    parsed = [];
  }
  if (!Array.isArray(parsed)) return [];

  var out = [];
  var seenIds = {};
  for (var i = 0; i < parsed.length; i++) {
    var norm = normalizeThread_(parsed[i]);
    if (!norm || !norm.id || seenIds[norm.id]) continue;
    seenIds[norm.id] = true;
    out.push(norm);
    if (out.length >= TYLEX_MAX_THREADS) break;
  }
  return out;
}

function saveNormalizedThreads_(threads) {
  var safeList = Array.isArray(threads) ? threads.slice(0, TYLEX_MAX_THREADS) : [];
  PropertiesService.getScriptProperties().setProperty(TYLEX_THREADS_PROP_KEY, JSON.stringify(safeList));
}

function normalizeThread_(raw) {
  if (!raw || typeof raw !== "object") return null;
  var id = sanitizeText_(raw.id || "", 120);
  if (!id) return null;

  var fallbackAuthor = sanitizeText_(raw.name || raw.gw2User || "Visitor", 120);
  var fallbackAt = sanitizeText_(raw.createdAt || raw.updatedAt || "", 80);
  var msgs = [];

  if (Array.isArray(raw.messages)) {
    for (var i = 0; i < raw.messages.length; i++) {
      var m = normalizeMessage_(raw.messages[i], "user", fallbackAuthor, fallbackAt);
      if (m && !hasDuplicateMessage_(msgs, m)) {
        msgs.push(m);
      }
    }
  }

  var initialMsg = sanitizeText_(raw.message || "", 4000);
  if (msgs.length === 0 && initialMsg) {
    msgs.push({
      id: id + "-m0",
      senderRole: "user",
      author: fallbackAuthor,
      text: initialMsg,
      at: fallbackAt
    });
  }

  var legacyReply = sanitizeText_(raw.replyText || "", 4000);
  if (legacyReply && !msgs.some(function (item) {
    return item.senderRole === "admin" && String(item.text || "").trim() === legacyReply;
  })) {
    msgs.push({
      id: id + "-r0",
      senderRole: "admin",
      author: "Admin",
      text: legacyReply,
      at: sanitizeText_(raw.repliedAt || raw.updatedAt || fallbackAt, 80)
    });
  }

  msgs = msgs
    .filter(function (item) {
      return item && String(item.text || "").trim().length > 0;
    })
    .slice(-TYLEX_MAX_MESSAGES_PER_THREAD);

  var bodyText = initialMsg || (msgs.length > 0 ? msgs[0].text : "");
  if (!bodyText && msgs.length === 0) {
    return null;
  }

  var archived = Boolean(raw.archived);
  var archivedAt = archived ? sanitizeText_(raw.archivedAt || raw.updatedAt || fallbackAt || new Date().toISOString(), 80) : "";
  var archiveMonth = archived
    ? (sanitizeText_(raw.archiveMonth || "", 7).match(/^\d{4}-\d{2}$/)
      ? sanitizeText_(raw.archiveMonth || "", 7)
      : extractYearMonth_(archivedAt))
    : "";

  return {
    id: id,
    name: sanitizeText_(raw.name || "Visitor", 120),
    email: sanitizeText_(raw.email || "", 180),
    gw2User: sanitizeText_(raw.gw2User || "", 120),
    kind: sanitizeText_(raw.kind || "Feature Request", 80),
    message: bodyText,
    replyText: legacyReply,
    createdAt: fallbackAt,
    updatedAt: sanitizeText_(raw.updatedAt || fallbackAt, 80),
    repliedAt: sanitizeText_(raw.repliedAt || "", 80),
    archived: archived,
    archivedAt: archivedAt,
    archiveMonth: archiveMonth,
    messages: msgs,
    readByAdmin: typeof raw.readByAdmin === "boolean" ? raw.readByAdmin : false,
    readByUser: typeof raw.readByUser === "boolean" ? raw.readByUser : true
  };
}

function normalizeMessage_(raw, fallbackRole, fallbackAuthor, fallbackAt) {
  if (!raw || typeof raw !== "object") return null;
  var text = sanitizeText_(raw.text || raw.message || raw.replyText || "", 4000);
  if (!text) return null;
  return {
    id: sanitizeText_(raw.id || Utilities.getUuid(), 120),
    senderRole: normalizeRole_(raw.senderRole || raw.role || fallbackRole || "user"),
    author: sanitizeText_(raw.author || fallbackAuthor || "Member", 120),
    text: text,
    at: sanitizeText_(raw.at || raw.createdAt || fallbackAt || "", 80)
  };
}

function hasDuplicateMessage_(list, candidate) {
  if (!candidate || !candidate.text) return true;
  var candText = String(candidate.text || "").trim();
  var candId = String(candidate.id || "").trim();
  for (var i = 0; i < list.length; i++) {
    var existing = list[i];
    if (!existing) continue;
    if (candId && existing.id && String(existing.id) === candId) return true;
    if (
      String(existing.text || "").trim() === candText &&
      String(existing.senderRole || "") === String(candidate.senderRole || "") &&
      String(existing.at || "") === String(candidate.at || "")
    ) {
      return true;
    }
  }
  return false;
}

function normalizeRole_(roleVal) {
  var r = String(roleVal || "").trim().toLowerCase();
  if (r === "admin" || r === "owner" || r === "assistant" || r === "bot") return "admin";
  return "user";
}

function extractYearMonth_(isoLike) {
  var s = String(isoLike || "").trim();
  var m = s.match(/^(\d{4}-\d{2})/);
  if (m) return m[1];
  var d = new Date(s || Date.now());
  if (isNaN(d.getTime())) return "archived";
  var month = String(d.getUTCMonth() + 1);
  if (month.length === 1) month = "0" + month;
  return d.getUTCFullYear() + "-" + month;
}

function sanitizeText_(val, maxLen) {
  if (val === null || val === undefined) return "";
  var str = String(val).replace(/\r\n?/g, "\n").trim();
  if (!str) return "";
  return str.slice(0, maxLen || 1000);
}

function sanitizeUrl_(rawUrl) {
  var u = String(rawUrl || "").trim();
  if (!u) return "";
  if (/^https:\/\//i.test(u)) return u;
  return "";
}

function isAllowedUpstreamUrl_(urlStr) {
  var match = String(urlStr || "").match(/^https:\/\/([^\/?#]+)/i);
  if (!match) return false;
  var host = match[1].toLowerCase();
  for (var i = 0; i < ALLOWED_UPSTREAM_HOSTS.length; i++) {
    var allowed = ALLOWED_UPSTREAM_HOSTS[i];
    if (host === allowed || host.slice(-(allowed.length + 1)) === "." + allowed) {
      return true;
    }
  }
  return false;
}

function jsonResponse_(obj, statusCode) {
  var out = ContentService.createTextOutput(JSON.stringify(obj || {}));
  out.setMimeType(ContentService.MimeType.JSON);
  return out;
}