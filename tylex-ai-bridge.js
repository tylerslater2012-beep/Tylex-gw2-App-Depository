/**
 * ============================================================================
 * TYLEX GW2 DEPOSITORY — CENTRAL AI MODULE BRIDGE (tylex-ai-bridge.js v2.3.0)
 * ============================================================================
 * Zero secrets stored in source. Safe for GitHub Pages and sandboxed embeds.
 * No raw less-than characters in script body for HTML sanitizer resilience.
 * ============================================================================
 */
(function (root) {
  'use strict';

  var VERSION = '2.3.0';
  var STORAGE_KEYS = {
    PROXY_URL: 'tylex_ai_proxy_url',
    ADMIN_MODE: 'tylex_admin_mode_active',
    ADMIN_SECRET_SESSION: 'tylex_ai_admin_secret_session',
    LOCAL_REPORTS: 'tylex_ai_local_reports',
    GW2_API_KEY: 'tylex_gw2_api_key',
    GW2_BUILD_ID: 'tylex_gw2_build_id'
  };

  var PINNED_DEPLOYMENT_ID = 'AKfycby2tmKSwGoepKPa5T5s4NTzEzF9oOvAtA6kHmkBYyqOMO7IAU6zX4eaHd6fm3H8AIwxmw';

  var ALLOWED_PROXY_HOSTS = [
    'script.google.com',
    'script.googleusercontent.com'
  ];

  var ALLOWED_POSTMESSAGE_HOSTS = [
    'tylexgw2depository.com',
    'www.tylexgw2depository.com',
    'tylerslater2012-beep.github.io'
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
    helpMounted: false,
    syncFollow: false,
    syncBus: null,
    syncListeners: [],
    syncSenderId: '',
    syncSeenIds: Object.create(null),
    syncSeenOrder: [],
    syncPeers: Object.create(null),
    syncPendingHellos: Object.create(null),
    syncPopups: [],
    syncOpener: null,
    syncOpenerId: '',
    syncMessagingReady: false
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
      if (ALLOWED_PROXY_HOSTS.indexOf(host) === -1) return false;
      if (host === 'script.google.com') {
        return parsed.pathname.indexOf('/macros/s/' + PINNED_DEPLOYMENT_ID + '/') === 0;
      }
      return true;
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
    SafeStore.remove('tylex_ai_admin_secret', false);
    return '';
  }

  function setAdminSecret(secret) {
    var clean = sanitizeSecretInput(secret);
    runtimeState.adminSecretMem = clean;
    if (clean) {
      SafeStore.set(STORAGE_KEYS.ADMIN_SECRET_SESSION, clean, true);
      SafeStore.remove('tylex_ai_admin_secret', false);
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
      STORAGE_KEYS.GW2_API_KEY,
      STORAGE_KEYS.GW2_BUILD_ID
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
    var enableShellSync = options.shellSync === true && isSameOrigin;

    var w = Number(options.width) || 1280;
    var h = Number(options.height) || 840;
    var left = typeof options.left === 'number' ? options.left : (root.screenX || 0) + 80;
    var top = typeof options.top === 'number' ? options.top : (root.screenY || 0) + 60;

    var geometry = options.newTab
      ? ''
      : 'popup=yes,width=' + w + ',height=' + h + ',left=' + left + ',top=' + top;
    var features = (enableShellSync ? '' : 'noopener,noreferrer') +
      (geometry ? (enableShellSync ? geometry : ',' + geometry) : '');

    var opened = root.open(resolved.href, windowName || '_blank', features);
    if (enableShellSync && opened) registerSyncPopup(opened);
    return opened;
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
  var SYNC_VERSION = 1;
  var SYNC_CHANNEL = 'tylex_dep_sync_v1';
  var SYNC_TARGETS = [
    'home', 'api', 'events', 'psna', 'festivals', 'bltc', 'patchnotes', 'daily', 'search'
  ];
  var SYNC_THEMES = [
    'voe', 'janthir', 'soto', 'eod', 'drop-arcane', 'drop-crimson', 'drop-jade',
    'festival-wintersday', 'festival-halloween', 'festival-lunar',
    'festival-dragonbash', 'festival-fourwinds', 'festival-sab', 'festival-generic',
    'season-spring', 'season-summer', 'season-autumn', 'season-winter', 'auto-live',
    'bonus-fractal', 'bonus-worldboss', 'bonus-wvw', 'bonus-pvp', 'bonus-dungeon',
    'bonus-beetle', 'bonus-anniversary', 'bonus-generic'
  ];
  var SYNC_MODES = ['auto', 'expansion', 'season'];
  var SYNC_DEFAULT_APP_IDS = [
    'bltc-arb-terminal', 'fishing-tracker-full', 'tyria-interactive-map',
    'tyria-item-crafter', 'ai-admin-console', 'builds-generator-mists-bible'
  ];
  var SYNC_SUBTABS = [
    'overview', 'characters', 'guilds', 'pvp', 'achievements', 'wallet', 'wardrobe',
    'miniatures', 'mounts', 'dyes', 'recipes', 'pvp-heroes', 'mailcarriers', 'outfits',
    'finishers', 'homestead', 'gliders', 'novelties', 'skiffs', 'emotes', 'jadebots',
    'fishing', 'upgrades', 'relics', 'items', 'currencies', 'inspector', 'agents',
    'spotted', 'mbrp', 'rift', 'list', 'crafter-bridge'
  ];
  var SYNC_TYPES = [
    'ATLAS_FOCUS', 'WAYPOINT_COPY', 'THEME_SYNC', 'API_KEY_SYNC',
    'SESSION_STOP', 'NAV_SWITCH', 'WINDOW_ROLE'
  ];
  var SYNC_STORAGE_KEY = 'tylex_dep_sync_evt_v1';

  function isRecord(value) {
    return Boolean(value && typeof value === 'object' && !Array.isArray(value));
  }

  function hasExactKeys(value, expected) {
    if (!isRecord(value)) return false;
    var keys = Object.keys(value);
    if (keys.length !== expected.length) return false;
    for (var i = 0; i < expected.length; i += 1) {
      if (!Object.prototype.hasOwnProperty.call(value, expected[i])) return false;
    }
    return true;
  }

  function isValidSyncTarget(target) {
    if (typeof target !== 'string') return false;
    if (SYNC_TARGETS.indexOf(target) !== -1) return true;
    var match = /^app:([a-z0-9][a-z0-9_-]{0,63})$/.exec(target);
    return Boolean(match && isRegisteredSyncAppId(match[1]));
  }

  function validIndex(value, min, max) {
    return typeof value === 'number' && isFinite(value) && Math.floor(value) === value &&
      value >= min && value <= max;
  }

  function isSafeSyncSlug(value) {
    return typeof value === 'string' &&
      /^[a-z0-9][a-z0-9_-]{0,63}$/.test(value) &&
      !/(?:apikey|api[-_]?key|secret|token|password|credential)/i.test(value) &&
      !/[A-F0-9-]{72}/i.test(value) &&
      !/[a-z0-9]{24,}/i.test(value);
  }

  function isRegisteredSyncAppId(appId) {
    if (!isSafeSyncSlug(appId)) return false;
    if (SYNC_DEFAULT_APP_IDS.indexOf(appId) !== -1) return true;
    var raw = SafeStore.get('tylex_dep_apps_v6', false);
    if (!raw) return false;
    try {
      var apps = JSON.parse(raw);
      if (!Array.isArray(apps) || apps.length > 1000) return false;
      for (var i = 0; apps.length > i; i += 1) {
        if (apps[i] && apps[i].id === appId && isSafeSyncSlug(apps[i].id)) return true;
      }
    } catch (e) {}
    return false;
  }

  function isSafeSyncLabel(value) {
    return typeof value === 'string' && value.length >= 1 && value.length <= 80 &&
      /^[A-Za-z0-9][A-Za-z0-9 .,'’()&/-]{0,79}$/.test(value) &&
      !/(?:api[_ -]?key|secret|token|password|credential)/i.test(value) &&
      !/[A-F0-9-]{72}/i.test(value) &&
      !/[A-Za-z0-9_-]{25,}/.test(value);
  }

  function isSafeSyncIdentifier(value) {
    return typeof value === 'string' &&
      /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(value) &&
      !/(?:api[_ -]?key|secret|token|password|credential)/i.test(value) &&
      !/[A-F0-9-]{72}/i.test(value) &&
      !/[A-Za-z0-9]{24,}/.test(value);
  }

  function isValidWaypointCode(value, optional) {
    return typeof value === 'string' &&
      ((optional && value === '') || (value.length <= 128 && /^\[&[A-Za-z0-9+/=]+\]$/.test(value)));
  }

  function validateSyncData(type, data) {
    if (SYNC_TYPES.indexOf(type) === -1) return null;
    if (type === 'ATLAS_FOCUS') {
      if (!hasExactKeys(data, ['mapId', 'floor', 'coords', 'waypoint', 'label', 'sourceModule']) ||
          !validIndex(data.mapId, 0, 1000000) ||
          !validIndex(data.floor, 0, 100000) ||
          !Array.isArray(data.coords) || data.coords.length !== 2 ||
          typeof data.coords[0] !== 'number' || !isFinite(data.coords[0]) ||
          typeof data.coords[1] !== 'number' || !isFinite(data.coords[1]) ||
          data.coords[0] < 0 || data.coords[0] > 32768 ||
          data.coords[1] < 0 || data.coords[1] > 32768 ||
          !isValidWaypointCode(data.waypoint, true) ||
          !isSafeSyncLabel(data.label) || !isSafeSyncLabel(data.sourceModule)) return null;
      return {
        mapId: data.mapId,
        floor: data.floor,
        coords: [data.coords[0], data.coords[1]],
        waypoint: data.waypoint,
        label: data.label,
        sourceModule: data.sourceModule
      };
    }
    if (type === 'SESSION_STOP') {
      if (!hasExactKeys(data, ['stepId', 'type', 'label', 'mapId', 'floor', 'waypoint'])) return null;
      var safeStepId = (typeof data.stepId === 'number' &&
        validIndex(data.stepId, 0, 1000000)) ||
        isSafeSyncIdentifier(data.stepId);
      if (!safeStepId || !isSafeSyncIdentifier(data.type) ||
          !isSafeSyncLabel(data.label) ||
          !validIndex(data.mapId, 0, 1000000) || !validIndex(data.floor, 0, 100000) ||
          !isValidWaypointCode(data.waypoint, true)) return null;
      return {
        stepId: data.stepId,
        type: data.type,
        label: data.label,
        mapId: data.mapId,
        floor: data.floor,
        waypoint: data.waypoint
      };
    }
    if (type === 'WAYPOINT_COPY') {
      if (!hasExactKeys(data, ['chatCode', 'label']) ||
          !isValidWaypointCode(data.chatCode, false) || !isSafeSyncLabel(data.label)) return null;
      return { chatCode: data.chatCode, label: data.label };
    }
    if (type === 'NAV_SWITCH') {
      var navKeys = Object.keys(data || {});
      if (!isRecord(data) || navKeys.some(function (key) {
            return key !== 'target' && key !== 'subTab' && key !== 'explicit';
          }) ||
          !Object.prototype.hasOwnProperty.call(data, 'target') ||
          !isValidSyncTarget(data.target) ||
          (Object.prototype.hasOwnProperty.call(data, 'subTab') &&
            (typeof data.subTab !== 'string' || SYNC_SUBTABS.indexOf(data.subTab) === -1)) ||
          (Object.prototype.hasOwnProperty.call(data, 'explicit') && data.explicit !== true)) return null;
      var navData = { target: data.target };
      if (Object.prototype.hasOwnProperty.call(data, 'subTab')) navData.subTab = data.subTab;
      if (Object.prototype.hasOwnProperty.call(data, 'explicit')) navData.explicit = true;
      return navData;
    }
    if (type === 'API_KEY_SYNC') {
      return hasExactKeys(data, ['updatedAt', 'cleared']) &&
        typeof data.updatedAt === 'number' && isFinite(data.updatedAt) &&
        Math.floor(data.updatedAt) === data.updatedAt && data.updatedAt >= 0 &&
        data.updatedAt <= 8640000000000000 && typeof data.cleared === 'boolean'
        ? { updatedAt: data.updatedAt, cleared: data.cleared }
        : null;
    }
    if (type === 'THEME_SYNC') {
      if (!hasExactKeys(data, ['theme', 'mode', 'bgOpacity']) ||
          SYNC_THEMES.indexOf(data.theme) === -1 ||
          SYNC_MODES.indexOf(data.mode) === -1 ||
          typeof data.bgOpacity !== 'number' || !isFinite(data.bgOpacity) ||
          data.bgOpacity < 0 || data.bgOpacity > 1) return null;
      return { theme: data.theme, mode: data.mode, bgOpacity: data.bgOpacity };
    }
    if (type === 'WINDOW_ROLE') {
      return hasExactKeys(data, ['role', 'label']) &&
        (data.role === 'main' || data.role === 'popout') &&
        isSafeSyncLabel(data.label)
        ? { role: data.role, label: data.label }
        : null;
    }
    return null;
  }

  function createSyncId() {
    var bytes = new Uint8Array(16);
    try {
      if (root.crypto && typeof root.crypto.getRandomValues === 'function') {
        root.crypto.getRandomValues(bytes);
        var hex = '';
        for (var i = 0; i < bytes.length; i += 1) hex += ('0' + bytes[i].toString(16)).slice(-2);
        return hex;
      }
    } catch (e) {}
    return '';
  }

  function getSyncSenderId() {
    if (!runtimeState.syncSenderId) runtimeState.syncSenderId = createSyncId();
    return runtimeState.syncSenderId;
  }

  function makeSyncMessageId(from) {
    var id = createSyncId();
    return from && id ? from + '-' + id : '';
  }

  function senderFromSyncMessageId(id) {
    var match = /^([a-f0-9]{32})-[a-f0-9]{32}$/i.exec(String(id || ''));
    return match ? match[1] : '';
  }

  function rememberSyncId(id) {
    if (runtimeState.syncSeenIds[id]) return false;
    runtimeState.syncSeenIds[id] = true;
    runtimeState.syncSeenOrder.push(id);
    if (runtimeState.syncSeenOrder.length > 256) {
      delete runtimeState.syncSeenIds[runtimeState.syncSeenOrder.shift()];
    }
    return true;
  }

  function payloadFitsLimit(payload) {
    try {
      return unescape(encodeURIComponent(JSON.stringify(payload))).length <= 4096;
    } catch (e) {
      return false;
    }
  }

  function validSyncTimestamp(value) {
    if (typeof value !== 'string' ||
        !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value)) return false;
    var parsed = Date.parse(value);
    return isFinite(parsed) && new Date(parsed).toISOString() === value;
  }

  function isSyncEnvelope(message, transport) {
    var storageMessage = transport === 'storage';
    var keys = storageMessage
      ? ['type', 'payload', 'id', 'ts']
      : ['version', 'type', 'payload', 'id', 'ts', 'from', 'targetId'];
    var derivedFrom = senderFromSyncMessageId(message && message.id);
    if (!hasExactKeys(message, keys) || !derivedFrom ||
        !validSyncTimestamp(message.ts) || !payloadFitsLimit(message.payload)) return false;
    if (!storageMessage &&
        (message.version !== SYNC_VERSION ||
          typeof message.from !== 'string' || !/^[a-f0-9]{32}$/i.test(message.from) ||
          message.from.toLowerCase() !== derivedFrom.toLowerCase() ||
          typeof message.targetId !== 'string' ||
          (message.targetId && !/^[a-f0-9]{32}$/i.test(message.targetId)))) return false;
    if (storageMessage && SYNC_TYPES.indexOf(message.type) === -1) return false;
    if (message.type === 'DEP_SYNC_HELLO') return hasExactKeys(message.payload, []);
    if (message.type === 'DEP_SYNC_ACK') {
      return hasExactKeys(message.payload, ['replyTo']) &&
        typeof message.payload.replyTo === 'string' &&
        Boolean(senderFromSyncMessageId(message.payload.replyTo));
    }
    return validateSyncData(message.type, message.payload) !== null;
  }

  function makeSyncEnvelope(type, payload, targetId) {
    var from = getSyncSenderId();
    var id = makeSyncMessageId(from);
    if (!id) return null;
    return {
      version: SYNC_VERSION,
      type: type,
      payload: payload,
      id: id,
      ts: new Date().toISOString(),
      from: from,
      targetId: targetId || ''
    };
  }

  function sendBusMessage(message) {
    if (runtimeState.syncBus) {
      try { runtimeState.syncBus.postMessage(message); } catch (e) {}
    }
  }

  function writeSyncStorageEvent(message) {
    if (SYNC_TYPES.indexOf(message.type) === -1) return;
    var storageMessage = {
      type: message.type,
      payload: message.payload,
      id: message.id,
      ts: message.ts
    };
    try {
      SafeStore.set(SYNC_STORAGE_KEY, JSON.stringify(storageMessage), false);
      root.setTimeout(function () { SafeStore.remove(SYNC_STORAGE_KEY, false); }, 1000);
    } catch (e) {}
  }

  function postSyncMessage(target, message) {
    try {
      if (!target || typeof target.postMessage !== 'function') return false;
      var targetOrigin = '';
      try {
        if (target.location && target.location.origin && target.location.origin !== 'null') {
          targetOrigin = target.location.origin;
        }
      } catch (e) {}
      if (!targetOrigin && root.location && root.location.ancestorOrigins &&
          root.location.ancestorOrigins.length && target === root.parent) {
        targetOrigin = root.location.ancestorOrigins[0];
      }
      if (!targetOrigin && target === root.parent) targetOrigin = getTrustedParentOrigin();
      if (targetOrigin && isTrustedOrigin(targetOrigin)) {
        target.postMessage(message, targetOrigin);
        return true;
      }
    } catch (e) {}
    return false;
  }

  function syncPopupIsClosed(record) {
    try { return !record || !record.window || record.window.closed; } catch (e) { return true; }
  }

  function cleanSyncPopups() {
    runtimeState.syncPopups = runtimeState.syncPopups.filter(function (record) {
      if (syncPopupIsClosed(record)) {
        if (record && record.timer) root.clearInterval(record.timer);
        return false;
      }
      return true;
    });
  }

  function getSameOriginSyncOpener() {
    try {
      var opener = runtimeState.syncOpener || root.opener;
      var origin = root.location && root.location.origin;
      if (opener && opener !== root && origin && origin !== 'null' &&
          opener.location.origin === origin) return opener;
    } catch (e) {}
    return null;
  }

  function sendSyncToKnownWindows(message) {
    cleanSyncPopups();
    for (var i = 0; runtimeState.syncPopups.length > i; i += 1) {
      postSyncMessage(runtimeState.syncPopups[i].window, message);
    }
    if (root.parent && root.parent !== root) postSyncMessage(root.parent, message);
    var opener = getSameOriginSyncOpener();
    if (opener) postSyncMessage(opener, message);
    try {
      var frames = root.document && root.document.querySelectorAll
        ? root.document.querySelectorAll('iframe')
        : [];
      for (var j = 0; frames.length > j; j += 1) {
        var frameWindow = frames[j] && frames[j].contentWindow;
        var frameOrigin = '';
        try { frameOrigin = frameWindow && frameWindow.location.origin; } catch (e) {}
        if (frameOrigin === (root.location && root.location.origin)) {
          postSyncMessage(frameWindow, message);
        }
      }
    } catch (e) {}
  }

  function sendSyncTransports(message) {
    sendBusMessage(message);
    writeSyncStorageEvent(message);
    sendSyncToKnownWindows(message);
  }

  function dispatchSync(type, payload, message) {
    var listeners = runtimeState.syncListeners.slice();
    for (var i = 0; listeners.length > i; i += 1) {
      try {
        listeners[i]({
          type: type,
          payload: payload,
          ts: message.ts,
          from: message.from || senderFromSyncMessageId(message.id)
        });
      } catch (e) {}
    }
  }

  function emitSyncEnvelope(message, source, transport) {
    if (!isSyncEnvelope(message, transport)) return;
    var senderId = message.from || senderFromSyncMessageId(message.id);
    if (senderId === getSyncSenderId() ||
        (message.targetId && message.targetId !== getSyncSenderId())) return;
    if (transport === 'message' && message.type === 'DEP_SYNC_HELLO' && source &&
        !isKnownSyncSource(source)) {
      try {
        var sourceUrl = new URL(source.location.href);
        if (sourceUrl.origin === root.location.origin &&
            sourceUrl.searchParams.get('tylex_sync_popup') === '1') registerSyncPopup(source);
      } catch (e) {}
    }
    if (transport === 'message' && !isKnownSyncSource(source)) return;
    if (message.type === 'DEP_SYNC_HELLO' && transport === 'message' &&
        source === getSameOriginSyncOpener()) runtimeState.syncOpenerId = senderId;
    if (runtimeState.syncSeenIds[message.id]) {
      if (message.type === 'DEP_SYNC_HELLO' && transport === 'message') {
        var directAck = makeSyncEnvelope('DEP_SYNC_ACK', { replyTo: message.id }, senderId);
        if (directAck) postSyncMessage(source, directAck);
      }
      return;
    }
    if (transport === 'channel' && message.type !== 'DEP_SYNC_HELLO' &&
        message.type !== 'DEP_SYNC_ACK' && message.type !== 'WINDOW_ROLE' &&
        !isKnownSyncSender(senderId)) return;

    if (message.type === 'DEP_SYNC_ACK') {
      handleSyncAck(message, source, transport);
      return;
    }
    if (message.type === 'DEP_SYNC_HELLO') {
      rememberSyncId(message.id);
      runtimeState.syncPeers = runtimeState.syncPeers || Object.create(null);
      runtimeState.syncPeers[senderId] = true;
      var ack = makeSyncEnvelope('DEP_SYNC_ACK', { replyTo: message.id }, senderId);
      if (!ack) return;
      sendBusMessage(ack);
      if (source) postSyncMessage(source, ack);
      return;
    }
    if (!rememberSyncId(message.id)) return;
    if (transport === 'storage' || message.type === 'WINDOW_ROLE') {
      runtimeState.syncPeers[senderId] = true;
    }
    var validData = validateSyncData(message.type, message.payload);
    if (validData !== null) dispatchSync(message.type, validData, message);
  }

  function isKnownSyncSender(senderId) {
    return Boolean(runtimeState.syncPeers && runtimeState.syncPeers[senderId]);
  }

  function isKnownSyncSource(source) {
    if (!source) return false;
    if (source === getSameOriginSyncOpener()) return true;
    if (root.parent && root.parent !== root && source === root.parent) return true;
    for (var i = 0; runtimeState.syncPopups.length > i; i += 1) {
      if (runtimeState.syncPopups[i].window === source) return true;
    }
    try {
      var frames = root.document && root.document.querySelectorAll
        ? root.document.querySelectorAll('iframe')
        : [];
      for (var j = 0; frames.length > j; j += 1) {
        if (!frames[j] || frames[j].contentWindow !== source) continue;
        try {
          if (source.location.origin === root.location.origin) return true;
        } catch (e) {}
      }
    } catch (e) {}
    return false;
  }

  function handleSyncAck(message, source, transport) {
    var replyTo = message.payload.replyTo;
    var matched = false;
    for (var i = 0; runtimeState.syncPopups.length > i; i += 1) {
      var record = runtimeState.syncPopups[i];
      if (record.helloId !== replyTo || transport !== 'message' || source !== record.window) continue;
      delete runtimeState.syncPendingHellos[replyTo];
      record.senderId = message.from;
      record.ready = true;
      if (record.timer) {
        root.clearInterval(record.timer);
        record.timer = null;
      }
      runtimeState.syncPeers = runtimeState.syncPeers || Object.create(null);
      runtimeState.syncPeers[message.from] = true;
      matched = true;
      break;
    }
    if (!matched && runtimeState.syncPendingHellos[replyTo]) {
      delete runtimeState.syncPendingHellos[replyTo];
      runtimeState.syncPeers = runtimeState.syncPeers || Object.create(null);
      runtimeState.syncPeers[message.from] = true;
    }
  }

  function startSyncHandshake(record) {
    var startAt = Date.now();
    record.helloId = makeSyncMessageId(getSyncSenderId());
    if (!record.helloId) return;
    runtimeState.syncPendingHellos[record.helloId] = true;
    var hello = {
      version: SYNC_VERSION,
      type: 'DEP_SYNC_HELLO',
      id: record.helloId,
      from: getSyncSenderId(),
      targetId: '',
      ts: new Date().toISOString(),
      payload: {}
    };
    record.timer = root.setInterval(function () {
      if (record.ready || syncPopupIsClosed(record) || Date.now() - startAt > 30000) {
        root.clearInterval(record.timer);
        record.timer = null;
        if (syncPopupIsClosed(record)) cleanSyncPopups();
        return;
      }
      sendBusMessage(hello);
      postSyncMessage(record.window, hello);
    }, 350);
    sendBusMessage(hello);
    postSyncMessage(record.window, hello);
  }

  function registerSyncPopup(popupWindow) {
    if (!ensureSyncMessaging()) return;
    if (!popupWindow || popupWindow === root) return;
    cleanSyncPopups();
    for (var i = 0; runtimeState.syncPopups.length > i; i += 1) {
      if (runtimeState.syncPopups[i].window === popupWindow) return;
    }
    if (runtimeState.syncPopups.length >= 16) {
      var oldest = runtimeState.syncPopups.shift();
      if (oldest && oldest.timer) root.clearInterval(oldest.timer);
    }
    var record = { window: popupWindow, helloId: '', ready: false, timer: null, senderId: '' };
    runtimeState.syncPopups.push(record);
    startSyncHandshake(record);
  }

  function announceSyncHello() {
    var hello = makeSyncEnvelope('DEP_SYNC_HELLO', {}, '');
    if (!hello) return;
    runtimeState.syncPendingHellos[hello.id] = true;
    var pendingIds = Object.keys(runtimeState.syncPendingHellos);
    if (pendingIds.length > 32) delete runtimeState.syncPendingHellos[pendingIds[0]];
    sendBusMessage(hello);
    sendSyncToKnownWindows(hello);
  }

  function containsConfiguredSyncSecret(data) {
    var sessionSecret = SafeStore.get(STORAGE_KEYS.ADMIN_SECRET_SESSION, true);
    var legacySecret = SafeStore.get('tylex_ai_admin_secret', false);
    var secrets = [
      runtimeState.adminSecretMem,
      sessionSecret, sanitizeSecretInput(sessionSecret),
      legacySecret, sanitizeSecretInput(legacySecret),
      SafeStore.get(STORAGE_KEYS.PROXY_URL, false),
      SafeStore.get(STORAGE_KEYS.PROXY_URL, true),
      SafeStore.get(STORAGE_KEYS.GW2_API_KEY, false),
      SafeStore.get(STORAGE_KEYS.GW2_API_KEY, true),
      SafeStore.get('gw2_api_key', false),
      SafeStore.get('gw2_api_key', true)
    ].filter(function (value) { return typeof value === 'string' && value.length > 0; });
    var containsSecret = false;
    var encoded = JSON.stringify(data, function (key, value) {
      if (value !== null && typeof value !== 'object') {
        var text = String(value);
        if (secrets.some(function (secret) { return text.indexOf(secret) !== -1; })) {
          containsSecret = true;
        }
      }
      return value;
    });
    return containsSecret || secrets.some(function (secret) {
      return encoded.indexOf(secret) !== -1;
    });
  }

  function broadcast(type, data) {
    var validData = validateSyncData(type, data);
    if (validData === null || containsConfiguredSyncSecret(validData)) return false;
    if (!ensureSyncMessaging()) return false;
    var message = makeSyncEnvelope(type, validData, '');
    if (!message) return false;
    rememberSyncId(message.id);
    sendSyncTransports(message);
    return true;
  }

  function onSync(callback) {
    if (typeof callback !== 'function') return function () {};
    var ready = ensureSyncMessaging();
    runtimeState.syncListeners.push(callback);
    if (ready) announceSyncHello();
    return function () {
      var index = runtimeState.syncListeners.indexOf(callback);
      if (index !== -1) runtimeState.syncListeners.splice(index, 1);
    };
  }

  function setSyncFollow(enabled) {
    runtimeState.syncFollow = enabled === true;
    return runtimeState.syncFollow;
  }

  function isSyncFollowing() {
    return runtimeState.syncFollow === true;
  }

  function getSyncOpenerId() {
    ensureSyncMessaging();
    return runtimeState.syncOpenerId;
  }

  function getOwnedSyncPopout(senderId) {
    cleanSyncPopups();
    for (var i = 0; i < runtimeState.syncPopups.length; i += 1) {
      var record = runtimeState.syncPopups[i];
      if (record.ready && record.senderId === senderId) return record.window;
    }
    return null;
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

  function broadcastBus(type, data) {
    if (runtimeState.bus) {
      try { runtimeState.bus.postMessage({ type: type, data: data }); } catch (e) {}
    }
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

  function ensureSyncMessaging() {
    if (runtimeState.syncMessagingReady) return true;
    try {
      if (root.location && root.location.origin && root.location.origin !== 'null' &&
          new URL(root.location.href).searchParams.get('tylex_sync_popup') === '1' &&
          root.opener && root.opener !== root) {
        var openerOrigin = '';
        try { openerOrigin = root.opener.location.origin; } catch (e) {}
        if (openerOrigin === root.location.origin) {
          runtimeState.syncOpener = root.opener;
          try { root.opener = null; } catch (e2) {}
        }
      }
    } catch (e) {}
    if (!getSyncSenderId()) return false;
    runtimeState.syncMessagingReady = true;
    try {
      if (typeof root.BroadcastChannel === 'function') {
        runtimeState.syncBus = new root.BroadcastChannel(SYNC_CHANNEL);
        runtimeState.syncBus.onmessage = function (evt) {
          var msg = evt && evt.data;
          if (msg && isSyncEnvelope(msg, 'channel')) emitSyncEnvelope(msg, null, 'channel');
        };
      }
    } catch (e) {}

    root.addEventListener('message', function (evt) {
      var msg = evt && evt.data;
      if (!isTrustedOrigin(evt.origin) || !isRecord(msg) ||
          !isSyncEnvelope(msg, 'message')) return;
      emitSyncEnvelope(msg, evt.source, 'message');
    });
    root.addEventListener('storage', function (evt) {
      if (!evt || evt.key !== SYNC_STORAGE_KEY || typeof evt.newValue !== 'string') return;
      try {
        var msg = JSON.parse(evt.newValue);
        if (isSyncEnvelope(msg, 'storage')) emitSyncEnvelope(msg, null, 'storage');
      } catch (e) {}
    });

    announceSyncHello();
    if (runtimeState.syncOpener) {
      root.setInterval(function () {
        var opener = getSameOriginSyncOpener();
        if (!opener || opener.closed) return;
        var hello = makeSyncEnvelope('DEP_SYNC_HELLO', {}, '');
        if (hello) postSyncMessage(opener, hello);
      }, 2000);
    }
    return true;
  }

  function setupSyncMessaging() {
    ensureSyncMessaging();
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
      setupSyncMessaging();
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
    broadcast: broadcast,
    onSync: onSync,
    setSyncFollow: setSyncFollow,
    isSyncFollowing: isSyncFollowing,
    getSyncOpenerId: getSyncOpenerId,
    getOwnedSyncPopout: getOwnedSyncPopout,
    mountHelpWidget: mountHelpWidget
  });
if (root.TylexFreshCache && typeof root.TylexFreshCache.attachToBridge === "function") root.TylexFreshCache.attachToBridge(TylexAI);
})(window);