/**
 * ============================================================================
 * TYLEX GW2 DEPOSITORY — CENTRAL AI MODULE BRIDGE (tylex-ai-bridge.js v2.2.0)
 * ============================================================================
 * Zero secrets stored in source. Safe for GitHub Pages and sandboxed embeds.
 * No raw less-than characters in script body for HTML sanitizer resilience.
 * ============================================================================
 */
(function (root) {
  'use strict';

  var VERSION = '2.2.0';
  var STORAGE_KEYS = {
    PROXY_URL: 'tylex_ai_proxy_url',
    ADMIN_MODE: 'tylex_admin_mode_active',
    ADMIN_SECRET_SESSION: 'tylex_ai_admin_secret_session',
    LOCAL_REPORTS: 'tylex_ai_local_reports',
    GW2_API_KEY: 'tylex_gw2_api_key',
    GW2_BUILD_ID: 'tylex_gw2_build_id'
  };

  var ALLOWED_PROXY_HOSTS = [
    'script.google.com',
    'script.googleusercontent.com'
  ];

  var ALLOWED_POSTMESSAGE_HOSTS = [
    'tylexgw2depository.com',
    'www.tylexgw2depository.com',
    'tylerslater2012-beep.github.io',
    'sites.google.com'
  ];

  var TIMEOUTS_MS = {
    FAST: 9500,
    AI_TASK: 28000
  };

  // In-memory fallback for restricted iframes or private browsing
  var memStore = {};
  var runtimeState = {
    moduleName: 'Depository Module',
    moduleVersion: '1.0.0',
    initialized: false,
    adminSecretMem: '',
    bus: null,
    errorTimestamps: {},
    helpMounted: false
  };

  // ==========================================================================
  // SAFE STORAGE & ESCAPING HELPERS
  // ==========================================================================
  var SafeStore = {
    get: function (key, useSession) {
      try {
        var store = useSession ? root.sessionStorage : root.localStorage;
        if (store) {
          var val = store.getItem(key);
          if (val !== null) return val;
        }
      } catch (e) {}
      return Object.prototype.hasOwnProperty.call(memStore, key) ? memStore[key] : null;
    },
    set: function (key, val, useSession) {
      var strVal = String(val);
      memStore[key] = strVal;
      try {
        var store = useSession ? root.sessionStorage : root.localStorage;
        if (store) store.setItem(key, strVal);
      } catch (e) {}
    },
    remove: function (key, useSession) {
      delete memStore[key];
      try {
        var store = useSession ? root.sessionStorage : root.localStorage;
        if (store) store.removeItem(key);
      } catch (e) {}
    }
  };

  function escapeHtml(value) {
    var s = String(value === null || value === undefined ? '' : value);
    return s
      .replace(/&/g, '&amp;')
      .replace(new RegExp(String.fromCharCode(60), 'g'), '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeSecretInput(raw) {
    return String(raw || '').replace(/[\r\n\t\s]+/g, '').trim();
  }

  function isValidProxyUrl(rawUrl) {
    try {
      var parsed = new URL(String(rawUrl || '').trim());
      if (parsed.protocol !== 'https:') return false;
      var host = parsed.hostname.toLowerCase();
      return ALLOWED_PROXY_HOSTS.indexOf(host) !== -1;
    } catch (e) {
      return false;
    }
  }

  function isSafeExternalHttpsUrl(rawUrl) {
    try {
      var parsed = new URL(String(rawUrl || '').trim());
      return parsed.protocol === 'https:';
    } catch (e) {
      return false;
    }
  }

  function isTrustedOrigin(origin) {
    if (!origin || origin === 'null') return false;
    if (root.location && root.location.origin && origin === root.location.origin) return true;
    try {
      var parsed = new URL(origin);
      if (parsed.protocol !== 'https:') return false;
      var host = parsed.hostname.toLowerCase();
      if (ALLOWED_POSTMESSAGE_HOSTS.indexOf(host) !== -1) return true;
      if (host.slice(-22) === '.googleusercontent.com') return true;
      return false;
    } catch (e) {
      return false;
    }
  }

  function getProxyUrl() {
    var saved = SafeStore.get(STORAGE_KEYS.PROXY_URL, false);
    if (saved && isValidProxyUrl(saved)) return saved;
    return '';
  }

  function setProxyUrl(url) {
    var clean = String(url || '').trim();
    if (!clean) {
      SafeStore.remove(STORAGE_KEYS.PROXY_URL, false);
      return { ok: true, status: 'STANDBY' };
    }
    if (!isValidProxyUrl(clean)) {
      return {
        ok: false,
        error: 'Blocked URL: Proxy must use HTTPS on script.google.com or script.googleusercontent.com.'
      };
    }
    SafeStore.set(STORAGE_KEYS.PROXY_URL, clean, false);
    broadcastBus('TYLEX_AI_CONFIG_UPDATED', { configured: true });
    return { ok: true, status: 'CONFIGURED' };
  }

  function getAdminSecret() {
    if (runtimeState.adminSecretMem) return runtimeState.adminSecretMem;
    var s = SafeStore.get(STORAGE_KEYS.ADMIN_SECRET_SESSION, true);
    var cleanSess = s ? sanitizeSecretInput(s) : '';
    if (cleanSess) {
      runtimeState.adminSecretMem = cleanSess;
      return cleanSess;
    }
    var perm = SafeStore.get('tylex_ai_admin_secret', false);
    var cleanPerm = perm ? sanitizeSecretInput(perm) : '';
    if (cleanPerm) {
      runtimeState.adminSecretMem = cleanPerm;
      SafeStore.set(STORAGE_KEYS.ADMIN_SECRET_SESSION, cleanPerm, true);
      return cleanPerm;
    }
    return '';
  }

  function setAdminSecret(secret) {
    var clean = sanitizeSecretInput(secret);
    runtimeState.adminSecretMem = clean;
    if (clean) {
      SafeStore.set(STORAGE_KEYS.ADMIN_SECRET_SESSION, clean, true);
      SafeStore.set('tylex_ai_admin_secret', clean, false);
    } else {
      SafeStore.remove(STORAGE_KEYS.ADMIN_SECRET_SESSION, true);
      SafeStore.remove('tylex_ai_admin_secret', false);
    }
  }

  function isAdminActive() {
    return SafeStore.get(STORAGE_KEYS.ADMIN_MODE, false) === '1';
  }

  // ==========================================================================
  // FULL SECRET & CACHE WIPE (Memory + localStorage + sessionStorage + IDB)
  // ==========================================================================
  function wipeSecrets() {
    runtimeState.adminSecretMem = '';
    memStore = {};
    var keysToClear = [
      STORAGE_KEYS.PROXY_URL,
      STORAGE_KEYS.ADMIN_MODE,
      STORAGE_KEYS.ADMIN_SECRET_SESSION,
      'tylex_ai_admin_secret',
      STORAGE_KEYS.LOCAL_REPORTS,
      STORAGE_KEYS.GW2_API_KEY
    ];
    for (var i = 0; keysToClear.length > i; i += 1) {
      SafeStore.remove(keysToClear[i], false);
      SafeStore.remove(keysToClear[i], true);
    }
    try {
      if (root.indexedDB && typeof root.indexedDB.databases === 'function') {
        root.indexedDB.databases().then(function (dbs) {
          if (!Array.isArray(dbs)) return;
          for (var j = 0; dbs.length > j; j += 1) {
            var name = dbs[j] && dbs[j].name ? String(dbs[j].name) : '';
            if (name && name.toLowerCase().indexOf('tylex') !== -1) {
              try { root.indexedDB.deleteDatabase(name); } catch (e) {}
            }
          }
        }).catch(function () {});
      }
    } catch (e) {}
    broadcastBus('TYLEX_SECRETS_WIPED', { at: new Date().toISOString() });
    return { ok: true };
  }

  // ==========================================================================
  // CORE NETWORK TRANSPORT (AbortController + Schema Validation)
  // ==========================================================================
  function callProxy(action, payload, options) {
    var opts = options || {};
    var proxyUrl = getProxyUrl();
    if (!proxyUrl) {
      return Promise.resolve({
        ok: false,
        status: 'STANDBY',
        error: 'Central AI Proxy is in STANDBY. Configure your Apps Script URL in Admin Mode first.'
      });
    }

    var bodyObj = {
      action: String(action || ''),
      payload: payload && typeof payload === 'object' ? payload : {}
    };

    if (opts.requireAdmin) {
      var secret = getAdminSecret();
      if (!secret) {
        return Promise.resolve({
          ok: false,
          status: 'UNAUTHORIZED',
          error: 'Admin proxy secret is required for action: ' + bodyObj.action
        });
      }
      bodyObj.secret = secret;
    }

    var timeoutMs = typeof opts.timeoutMs === 'number' ? opts.timeoutMs : TIMEOUTS_MS.FAST;
    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timerId = null;

    if (controller) {
      timerId = root.setTimeout(function () {
        try { controller.abort(); } catch (e) {}
      }, timeoutMs);
    }

    return root.fetch(proxyUrl, {
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(bodyObj),
      signal: controller ? controller.signal : undefined
    }).then(function (res) {
      if (timerId !== null) root.clearTimeout(timerId);
      if (200 > res.status || res.status >= 300) {
        return { ok: false, error: 'Proxy HTTP ' + res.status };
      }
      return res.text().then(function (txt) {
        try {
          var parsed = JSON.parse(txt);
          if (!parsed || typeof parsed !== 'object') {
            return { ok: false, error: 'Invalid response schema from Central AI Proxy.' };
          }
          return parsed;
        } catch (parseErr) {
          return { ok: false, error: 'Proxy returned non-JSON response.' };
        }
      });
    }).catch(function (err) {
      if (timerId !== null) root.clearTimeout(timerId);
      var msg = (err && err.name === 'AbortError')
        ? 'Central AI Proxy timed out after ' + Math.round(timeoutMs / 1000) + 's.'
        : 'Central AI Proxy network error: ' + String(err && err.message ? err.message : err);
      return { ok: false, error: msg };
    });
  }

  // ==========================================================================
  // LOCAL + REMOTE REPORT QUEUE
  // ==========================================================================
  function getLocalReports() {
    var raw = SafeStore.get(STORAGE_KEYS.LOCAL_REPORTS, false);
    if (!raw) return [];
    try {
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveLocalReport(entry) {
    var list = getLocalReports();
    list.unshift(entry);
    if (list.length > 120) list.length = 120;
    SafeStore.set(STORAGE_KEYS.LOCAL_REPORTS, JSON.stringify(list), false);
    broadcastBus('TYLEX_AI_REPORT', entry);
    notifyParent('TYLEX_AI_REPORT', entry);
  }

  function reportIssue(opts) {
    var data = opts || {};
    var entry = {
      id: 'LOC-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      timestamp: new Date().toISOString(),
      category: String(data.category || 'Bugs & Errors'),
      severity: String(data.severity || 'WARN'),
      module: String(data.module || runtimeState.moduleName),
      title: String(data.title || 'Module Issue').slice(0, 180),
      details: String(data.details || '').slice(0, 1800),
      source: String(data.source || runtimeState.moduleName),
      status: 'OPEN'
    };

    saveLocalReport(entry);

    if (getProxyUrl()) {
      return callProxy('report_client_error', entry, {
        requireAdmin: false,
        timeoutMs: TIMEOUTS_MS.FAST
      });
    }
    return Promise.resolve({ ok: true, localOnly: true, report: entry });
  }

  // ==========================================================================
  // HIGH-LEVEL MODULE METHODS
  // ==========================================================================
  function generateBuild(params) {
    var p = params || {};
    return callProxy('generate_build', {
      prompt: String(p.prompt || '').trim(),
      profession: String(p.profession || '').trim(),
      mode: String(p.mode || 'WvW Roaming').trim()
    }, { requireAdmin: false, timeoutMs: TIMEOUTS_MS.AI_TASK });
  }

  function auditBuild(buildObj) {
    if (!isAdminActive() || !getAdminSecret()) {
      return reportIssue({
        category: 'Outdated Info',
        severity: 'INFO',
        module: runtimeState.moduleName,
        title: 'Build audit requested for: ' + String(buildObj && buildObj.title ? buildObj.title : 'Unnamed Build'),
        details: JSON.stringify(buildObj || {}).slice(0, 1500)
      });
    }
    return callProxy('audit_build', { build: buildObj }, {
      requireAdmin: true,
      timeoutMs: TIMEOUTS_MS.AI_TASK
    });
  }

  function discoverOpBuilds(params) {
    var p = params || {};
    return callProxy('discover_op_builds', {
      mode: String(p.mode || 'WvW Roaming'),
      profession: String(p.profession || '')
    }, { requireAdmin: true, timeoutMs: TIMEOUTS_MS.AI_TASK });
  }

  function getPublicMetaCache() {
    return callProxy('get_public_meta_cache', {}, {
      requireAdmin: false,
      timeoutMs: TIMEOUTS_MS.FAST
    });
  }

  function auditRecipeTp(params) {
    var p = params || {};
    return callProxy('audit_recipe_tp', {
      module: String(p.module || runtimeState.moduleName),
      itemIds: Array.isArray(p.itemIds) ? p.itemIds.slice(0, 180) : [],
      recipeTree: p.recipeTree || null
    }, { requireAdmin: true, timeoutMs: TIMEOUTS_MS.AI_TASK });
  }

  function auditCollection(params) {
    var p = params || {};
    return callProxy('audit_collection_achievement', {
      module: String(p.module || runtimeState.moduleName),
      achievementIds: Array.isArray(p.achievementIds) ? p.achievementIds.slice(0, 50) : [],
      data: p.data || null,
      query: String(p.query || '')
    }, { requireAdmin: true, timeoutMs: TIMEOUTS_MS.AI_TASK });
  }

  function askHelp(question, moduleOverride) {
    return callProxy('help_search', {
      question: String(question || '').trim(),
      module: String(moduleOverride || runtimeState.moduleName)
    }, { requireAdmin: false, timeoutMs: TIMEOUTS_MS.AI_TASK });
  }

  // ==========================================================================
  // MISTS BIBLE SEARCH BAR HELPER
  // ==========================================================================
  function rankFlips(params) {
    var p = params || {};
    var rows = Array.isArray(p.candidates) ? p.candidates.slice(0, 120) : [];
    var wanted = Number(p.count);
    var body = {
      candidates: rows,
      count: isFinite(wanted) ? Math.max(1, Math.min(25, Math.floor(wanted))) : 20
    };
    if (typeof p.goldBudget === 'number' && isFinite(p.goldBudget)) body.goldBudget = p.goldBudget;
    return callProxy('rank_flips', body, { requireAdmin: false, timeoutMs: TIMEOUTS_MS.AI_TASK });
  }

  function bindMistsBibleSearch(config) {
    var cfg = config || {};
    var formEl = typeof cfg.form === 'string' ? document.querySelector(cfg.form) : cfg.form;
    var inputEl = typeof cfg.input === 'string' ? document.querySelector(cfg.input) : cfg.input;
    var modeEl = typeof cfg.mode === 'string' ? document.querySelector(cfg.mode) : cfg.mode;
    var profEl = typeof cfg.profession === 'string' ? document.querySelector(cfg.profession) : cfg.profession;

    if (!inputEl) return false;
    var busy = false;

    function triggerSearch(evt) {
      if (evt && typeof evt.preventDefault === 'function') evt.preventDefault();
      if (busy) return;
      var promptText = String(inputEl.value || '').trim();
      if (!promptText) return;

      busy = true;
      if (typeof cfg.onStatus === 'function') {
        cfg.onStatus({ loading: true, message: 'Generating and validating build against live ArenaNet API...' });
      }

      generateBuild({
        prompt: promptText,
        mode: modeEl ? modeEl.value : (cfg.defaultMode || 'WvW Roaming'),
        profession: profEl ? profEl.value : ''
      }).then(function (res) {
        busy = false;
        if (typeof cfg.onStatus === 'function') {
          cfg.onStatus({ loading: false, ok: Boolean(res && res.ok), message: res && res.ok ? 'Build verified.' : (res && res.error ? res.error : 'Build request failed.') });
        }
        if (typeof cfg.onResult === 'function') cfg.onResult(res);
      });
    }

    if (formEl) {
      formEl.addEventListener('submit', triggerSearch);
    } else {
      inputEl.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') triggerSearch(e);
      });
    }
    return true;
  }

  // ==========================================================================
  // MULTI-SCREEN / POP-OUT WINDOW LAUNCHER
  // ==========================================================================
  function openInNewScreen(targetUrl, windowName, opts) {
    var options = opts || {};
    var resolved;
    try {
      resolved = new URL(String(targetUrl || ''), root.location ? root.location.href : 'https://tylexgw2depository.com/');
    } catch (e) {
      return null;
    }

    var isSameOrigin = root.location && resolved.origin === root.location.origin;
    if (!isSameOrigin && resolved.protocol !== 'https:') return null;

    var w = Number(options.width) || 1280;
    var h = Number(options.height) || 840;
    var left = typeof options.left === 'number' ? options.left : (root.screenX || 0) + 80;
    var top = typeof options.top === 'number' ? options.top : (root.screenY || 0) + 60;

    var features = options.newTab
      ? 'noopener,noreferrer'
      : 'noopener,noreferrer,popup=yes,width=' + w + ',height=' + h + ',left=' + left + ',top=' + top;

    return root.open(resolved.href, windowName || '_blank', features);
  }

  // ==========================================================================
  // FLOATING CONTEXTUAL AI HELP DRAWER (Pure DOM, Zero innerHTML)
  // ==========================================================================
  function mountHelpWidget(moduleLabel) {
    if (runtimeState.helpMounted || !root.document || !root.document.body) return;
    runtimeState.helpMounted = true;

    var style = document.createElement('style');
    style.textContent = [
      '.tylex-ai-fab{position:fixed;right:18px;bottom:18px;z-index:9998;background:#0f172a;color:#f8fafc;border:1px solid #38bdf8;border-radius:999px;padding:10px 16px;font:600 13px/1 system-ui,sans-serif;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,0.45);}',
      '.tylex-ai-fab:hover{background:#1e293b;border-color:#7dd3fc;}',
      '.tylex-ai-drawer{position:fixed;right:18px;bottom:66px;z-index:9999;width:360px;max-width:calc(100vw - 36px);max-height:70vh;display:none;flex-direction:column;background:rgba(10,12,18,0.96);color:#f8fafc;border:1px solid rgba(56,189,248,0.45);border-radius:12px;box-shadow:0 16px 40px rgba(0,0,0,0.65);font:14px/1.45 system-ui,sans-serif;overflow:hidden;}',
      '.tylex-ai-drawer.open{display:flex;}',
      '.tylex-ai-hdr{display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:#0f172a;border-bottom:1px solid rgba(255,255,255,0.12);font-weight:700;}',
      '.tylex-ai-close{background:transparent;color:#cbd5e1;border:none;font-size:18px;cursor:pointer;padding:2px 6px;}',
      '.tylex-ai-body{padding:12px 14px;overflow-y:auto;flex:1;white-space:pre-wrap;color:#e2e8f0;font-size:13px;}',
      '.tylex-ai-cites{margin-top:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.12);display:flex;flex-direction:column;gap:4px;}',
      '.tylex-ai-cite-link{color:#7dd3fc;text-decoration:underline;font-size:12px;word-break:break-all;}',
      '.tylex-ai-form{display:flex;gap:6px;padding:10px;border-top:1px solid rgba(255,255,255,0.12);background:#0b1120;}',
      '.tylex-ai-input{flex:1;background:#1e293b;color:#f8fafc;border:1px solid rgba(255,255,255,0.18);border-radius:8px;padding:8px 10px;font-size:13px;}',
      '.tylex-ai-send{background:#0284c7;color:#fff;border:none;border-radius:8px;padding:8px 12px;font-weight:600;cursor:pointer;}',
      '.tylex-ai-send:disabled{opacity:0.5;cursor:not-allowed;}'
    ].join('');
    document.head.appendChild(style);

    var fab = document.createElement('button');
    fab.type = 'button';
    fab.className = 'tylex-ai-fab';
    fab.textContent = 'AI Help';

    var drawer = document.createElement('div');
    drawer.className = 'tylex-ai-drawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-label', 'GW2 AI Help Search');

    var hdr = document.createElement('div');
    hdr.className = 'tylex-ai-hdr';
    var titleSpan = document.createElement('span');
    titleSpan.textContent = 'GW2 AI Help (' + String(moduleLabel || runtimeState.moduleName) + ')';
    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'tylex-ai-close';
    closeBtn.textContent = '×';
    hdr.appendChild(titleSpan);
    hdr.appendChild(closeBtn);

    var body = document.createElement('div');
    body.className = 'tylex-ai-body';
    body.textContent = getProxyUrl()
      ? 'Ask about builds, mechanics, collections, achievements, recipes, or patch changes.'
      : 'Central AI Proxy is in STANDBY. Configure your Apps Script URL in Admin Mode to enable live Help Search.';

    var form = document.createElement('form');
    form.className = 'tylex-ai-form';
    var input = document.createElement('input');
    input.type = 'text';
    input.className = 'tylex-ai-input';
    input.placeholder = 'Ask a GW2 question...';
    var sendBtn = document.createElement('button');
    sendBtn.type = 'submit';
    sendBtn.className = 'tylex-ai-send';
    sendBtn.textContent = 'Ask';
    form.appendChild(input);
    form.appendChild(sendBtn);

    drawer.appendChild(hdr);
    drawer.appendChild(body);
    drawer.appendChild(form);
    document.body.appendChild(fab);
    document.body.appendChild(drawer);

    fab.addEventListener('click', function () {
      drawer.classList.toggle('open');
      if (drawer.classList.contains('open')) input.focus();
    });
    closeBtn.addEventListener('click', function () {
      drawer.classList.remove('open');
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = String(input.value || '').trim();
      if (!q) return;
      sendBtn.disabled = true;
      body.textContent = 'Searching GW2 Wiki and verified sources...';
      askHelp(q, moduleLabel || runtimeState.moduleName).then(function (res) {
        sendBtn.disabled = false;
        body.textContent = '';
        if (!res || !res.ok) {
          body.textContent = res && res.error ? res.error : 'Unable to reach Central AI Proxy.';
          return;
        }
        var ansNode = document.createElement('div');
        ansNode.textContent = String(res.answer || 'No answer returned.');
        body.appendChild(ansNode);

        if (Array.isArray(res.citations) && res.citations.length) {
          var citeBox = document.createElement('div');
          citeBox.className = 'tylex-ai-cites';
          var citeHdr = document.createElement('strong');
          citeHdr.textContent = 'Sources:';
          citeBox.appendChild(citeHdr);
          for (var c = 0; res.citations.length > c; c += 1) {
            var item = res.citations[c];
            if (item && isSafeExternalHttpsUrl(item.url)) {
              var a = document.createElement('a');
              a.className = 'tylex-ai-cite-link';
              a.href = item.url;
              a.target = '_blank';
              a.rel = 'noopener noreferrer';
              a.textContent = String(item.title || item.url);
              citeBox.appendChild(a);
            }
          }
          body.appendChild(citeBox);
        }
      });
    });
  }

  // ==========================================================================
  // CROSS-TAB / CROSS-MONITOR BUS & POSTMESSAGE RELAY
  // ==========================================================================
  function broadcastBus(type, data) {
    if (runtimeState.bus) {
      try { runtimeState.bus.postMessage({ type: type, data: data }); } catch (e) {}
    }
  }

  function getTrustedParentOrigin() {
    try {
      var ancestors = root.location && root.location.ancestorOrigins;
      if (ancestors && ancestors.length && isTrustedOrigin(ancestors[0])) return ancestors[0];
      if (root.document && root.document.referrer) {
        var refOrigin = new URL(root.document.referrer).origin;
        if (isTrustedOrigin(refOrigin)) return refOrigin;
      }
      if (root.location && root.location.origin && isTrustedOrigin(root.location.origin)) {
        return root.location.origin;
      }
    } catch (e) {}
    return '';
  }

  function notifyParent(type, data) {
    try {
      if (root.parent && root.parent !== root) {
        var targetOrigin = getTrustedParentOrigin();
        if (!targetOrigin) return;
        root.parent.postMessage({ type: type, payload: data }, targetOrigin);
      }
    } catch (e) {}
  }

  function setupMessaging() {
    try {
      if (typeof root.BroadcastChannel === 'function') {
        runtimeState.bus = new root.BroadcastChannel('tylex_depository_bus');
        runtimeState.bus.onmessage = function (evt) {
          var msg = evt && evt.data ? evt.data : null;
          if (!msg || !msg.type) return;
          if (msg.type === 'TYLEX_SECRETS_WIPED') {
            runtimeState.adminSecretMem = '';
          }
        };
      }
    } catch (e) {}

    root.addEventListener('message', function (evt) {
      if (!isTrustedOrigin(evt.origin)) return;
      var msg = evt.data;
      if (!msg || typeof msg !== 'object') return;

      if (msg.type === 'TYLEX_AI_CONFIG') {
      if (msg.proxyUrl) setProxyUrl(msg.proxyUrl);
      var incomingSec = msg.sessionSecret || msg.secret || '';
      if (typeof incomingSec === 'string' && incomingSec.trim()) setAdminSecret(incomingSec.trim());
    }
      if (msg.type === 'TYLEX_GW2_TOKEN' && typeof msg.token === 'string') {
        if (/^[A-F0-9-]{72}$/i.test(msg.token.trim())) {
          SafeStore.set(STORAGE_KEYS.GW2_API_KEY, msg.token.trim(), false);
        }
      }
    });
  }

  function setupErrorCapture() {
    function sendDedupedError(title, details) {
      var sig = String(title || '').slice(0, 80);
      var now = Date.now();
      var last = runtimeState.errorTimestamps[sig] || 0;
      if (15000 > now - last) return;
      runtimeState.errorTimestamps[sig] = now;
      reportIssue({
        category: 'Bugs & Errors',
        severity: 'HIGH',
        module: runtimeState.moduleName,
        title: title,
        details: details,
        source: 'Auto Runtime Error Guard'
      });
    }

    root.addEventListener('error', function (evt) {
      var msg = evt && evt.message ? evt.message : 'Uncaught script error';
      var loc = evt && evt.filename ? (evt.filename + ':' + evt.lineno) : '';
      sendDedupedError('Runtime Error: ' + msg, loc);
    });

    root.addEventListener('unhandledrejection', function (evt) {
      var reason = evt && evt.reason ? String(evt.reason.message || evt.reason) : 'Unhandled Promise Rejection';
      sendDedupedError('Async Rejection: ' + reason, runtimeState.moduleName);
    });
  }

  // ==========================================================================
  // INITIALIZER
  // ==========================================================================
  function init(options) {
    var opts = options || {};
    runtimeState.moduleName = String(opts.moduleName || runtimeState.moduleName);
    runtimeState.moduleVersion = String(opts.version || runtimeState.moduleVersion);

    if (!runtimeState.initialized) {
      runtimeState.initialized = true;
      setupMessaging();
      if (opts.autoCaptureErrors !== false) {
        setupErrorCapture();
      }
    }

    if (opts.mountHelpButton) {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () {
          mountHelpWidget(runtimeState.moduleName);
        });
      } else {
        mountHelpWidget(runtimeState.moduleName);
      }
    }

    notifyParent('TYLEX_APP_HEALTH', {
      module: runtimeState.moduleName,
      version: runtimeState.moduleVersion,
      bridgeVersion: VERSION,
      proxyStatus: getProxyUrl() ? 'CONFIGURED' : 'STANDBY',
      timestamp: new Date().toISOString()
    });

    return {
      ok: true,
      module: runtimeState.moduleName,
      proxyStatus: getProxyUrl() ? 'CONFIGURED' : 'STANDBY'
    };
  }

  // Expose immutable public surface
  root.TylexAI = Object.freeze({
    version: VERSION,
    init: init,
    rankFlips: rankFlips,
    escapeHtml: escapeHtml,
    getProxyUrl: getProxyUrl,
    setProxyUrl: setProxyUrl,
    setAdminSecret: setAdminSecret,
    isAdminActive: isAdminActive,
    wipeSecrets: wipeSecrets,
    callProxy: callProxy,
    generateBuild: generateBuild,
    auditBuild: auditBuild,
    discoverOpBuilds: discoverOpBuilds,
    getPublicMetaCache: getPublicMetaCache,
    auditRecipeTp: auditRecipeTp,
    auditCollection: auditCollection,
    askHelp: askHelp,
    reportIssue: reportIssue,
    getLocalReports: getLocalReports,
    bindMistsBibleSearch: bindMistsBibleSearch,
    openInNewScreen: openInNewScreen,
    mountHelpWidget: mountHelpWidget
  });
if (root.TylexFreshCache && typeof root.TylexFreshCache.attachToBridge === "function") root.TylexFreshCache.attachToBridge(TylexAI);
})(window);