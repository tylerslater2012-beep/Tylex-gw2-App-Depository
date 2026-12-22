/**
 * ============================================================================
 * TYLEX GW2 DEPOSITORY - POP-OUT & ATLAS LINK HELPER (tylex-popout.js v1.0.1)
 * ============================================================================
 * Companion to tylex-ai-bridge.js. Adds, for every module that loads it:
 *   TylexPopout.open(url, name, opts)        pop-out window, remembers size/position,
 *                                            no duplicate windows of the same name
 *   TylexPopout.openOnScreen2(url, name, o)  same, placed on another monitor
 *   TylexPopout.openOnAtlas(payload, opts)   steer an open Atlas window, or open one
 * and mirrors them onto window.TylexAI when that object is extensible.
 * No secrets stored. No wildcard postMessage targets. No raw less-than characters.
 * ============================================================================
 */
(function (root) {
  'use strict';

  var VERSION = '1.0.1';
  var ATLAS_CHANNEL = 'tylex_atlas_bus';
  var REGISTRY_CHANNEL = 'tylex_popout_registry';
  var GEOM_PREFIX = 'tylex_popout_geom_';
  var ATLAS_WINDOW_NAME = 'TylexTyriaAtlas';
  var ATLAS_FILE = 'tyria-atlas.html';
  var TRUSTED_HOSTS = ['tylexgw2depository.com', 'www.tylexgw2depository.com', 'tylerslater2012-beep.github.io'];
  var PUBLIC_BASE = 'https://tylexgw2depository.com/';
  var mem = {};

  function store(key, val) {
    if (val === undefined) {
      try { var v = root.localStorage.getItem(key); if (v !== null) return v; } catch (e) {}
      return Object.prototype.hasOwnProperty.call(mem, key) ? mem[key] : null;
    }
    mem[key] = String(val);
    try { root.localStorage.setItem(key, String(val)); } catch (e2) {}
    return null;
  }

  function rid() {
    return Date.now().toString(36) + '-' + Math.floor(Math.random() * 1000000).toString(36);
  }

  function geomKey(name) {
    return GEOM_PREFIX + String(name || 'default').replace(/[^a-zA-Z0-9_-]/g, '_');
  }

  function readGeom(name) {
    try {
      var g = JSON.parse(store(geomKey(name)) || 'null');
      if (g && isFinite(g.width) && isFinite(g.height) && isFinite(g.left) && isFinite(g.top)) {
        return {
          width: Math.max(480, Math.min(5000, Math.round(g.width))),
          height: Math.max(320, Math.min(3000, Math.round(g.height))),
          left: Math.round(g.left),
          top: Math.round(g.top)
        };
      }
    } catch (e) {}
    return null;
  }

  function newChannel(name) {
    try {
      if (typeof root.BroadcastChannel === 'function') return new root.BroadcastChannel(name);
    } catch (e) {}
    return null;
  }

  // Inside the Shell a module runs as srcdoc (about:srcdoc), which cannot be a base URL.
  function baseHref() {
    try {
      var proto = root.location.protocol;
      if ((proto === 'https:' || proto === 'http:') && root.location.origin && root.location.origin !== 'null') {
        return root.location.href;
      }
    } catch (e) {}
    return PUBLIC_BASE;
  }

  function resolveUrl(url) {
    try {
      var u = new URL(String(url || ''), baseHref());
      var same = root.location.origin && root.location.origin !== 'null' && u.origin === root.location.origin;
      if (!same && u.protocol !== 'https:') return null;
      return u.href;
    } catch (e) {
      return null;
    }
  }

  // ---- Registry: popped windows answer "are you open?" pings -----------------
  function register(name) {
    var ch = newChannel(REGISTRY_CHANNEL);
    if (!ch) return false;
    ch.onmessage = function (ev) {
      var d = ev && ev.data;
      if (d && d.type === 'TYLEX_POPOUT_PING' && d.name === name) {
        try { ch.postMessage({ type: 'TYLEX_POPOUT_PONG', replyTo: d.id, name: name }); } catch (e) {}
      }
    };
    return true;
  }

  function pingRegistry(name, waitMs, cb) {
    var ch = newChannel(REGISTRY_CHANNEL);
    if (!ch) { cb(false); return; }
    var id = rid();
    var done = false;
    function finish(found) {
      if (done) return;
      done = true;
      try { ch.close(); } catch (e) {}
      cb(found);
    }
    ch.onmessage = function (ev) {
      var d = ev && ev.data;
      if (d && d.type === 'TYLEX_POPOUT_PONG' && d.replyTo === id) finish(true);
    };
    try { ch.postMessage({ type: 'TYLEX_POPOUT_PING', id: id, name: name }); } catch (e) { finish(false); return; }
    root.setTimeout(function () { finish(false); }, waitMs);
  }

  function trackGeometry(name) {
    var last = '';
    root.setInterval(function () {
      if (root.document && root.document.visibilityState !== 'visible') return;
      var g = { left: root.screenX, top: root.screenY, width: root.outerWidth, height: root.outerHeight };
      var sig = [g.left, g.top, g.width, g.height].join(',');
      if (sig === last) return;
      last = sig;
      store(geomKey(name), JSON.stringify(g));
    }, 3000);
  }

  // ---- Open a pop-out ---------------------------------------------------------
  function open(url, name, opts) {
    var o = opts || {};
    var winName = String(name || '_blank');
    return new Promise(function (resolve) {
      var href = resolveUrl(url);
      if (!href) { resolve({ ok: false, status: 'bad-url' }); return; }
      if (winName === ATLAS_WINDOW_NAME) {
        var atlas = new URL(href);
        atlas.searchParams.set('tylex_atlas_popout', '1');
        href = atlas.href;
      }

      function go() {
        var g = readGeom(winName) || {};
        var w = Number(o.width) || g.width || 1280;
        var h = Number(o.height) || g.height || 840;
        var left = typeof o.left === 'number' ? o.left : (typeof g.left === 'number' ? g.left : (root.screenX || 0) + 80);
        var top = typeof o.top === 'number' ? o.top : (typeof g.top === 'number' ? g.top : (root.screenY || 0) + 60);
        var features = o.newTab
          ? 'noopener,noreferrer'
          : 'noopener,noreferrer,popup=yes,width=' + w + ',height=' + h + ',left=' + left + ',top=' + top;
        root.open(href, winName, features);
        resolve({ ok: true, status: 'opened' });
      }

      if (o.dedupe === false || winName === '_blank') { go(); return; }
      pingRegistry(winName, 300, function (found) {
        if (found) resolve({ ok: true, status: 'already-open' });
        else go();
      });
    });
  }

  function openOnScreen2(url, name, opts) {
    var o = opts || {};
    if (typeof root.getScreenDetails !== 'function') return open(url, name, o);
    return root.getScreenDetails().then(function (details) {
      var current = details.currentScreen;
      var target = null;
      for (var i = 0; details.screens.length !== i; i += 1) {
        if (details.screens[i] !== current) { target = details.screens[i]; break; }
      }
      if (!target) return open(url, name, o);
      var merged = {};
      var keys = Object.keys(o);
      for (var k = 0; keys.length !== k; k += 1) merged[keys[k]] = o[keys[k]];
      merged.left = target.availLeft + 40;
      merged.top = target.availTop + 40;
      merged.width = Math.max(480, Math.min(Number(o.width) || 1280, target.availWidth - 80));
      merged.height = Math.max(320, Math.min(Number(o.height) || 840, target.availHeight - 80));
      return open(url, name, merged);
    }).catch(function () {
      return open(url, name, o);
    });
  }

  // ---- Steer the Atlas ----------------------------------------------------------
  function trustedParentOrigin() {
    try {
      var anc = root.location && root.location.ancestorOrigins;
      if (anc && anc.length) { var a = new URL(anc[0]); if (originTrusted(a)) return a.origin; }
      if (root.document && root.document.referrer) {
        var r = new URL(root.document.referrer);
        if (originTrusted(r)) return r.origin;
      }
    } catch (e) {}
    return '';
  }

  function originTrusted(u) {
    if (u.protocol !== 'https:') return false;
    var h = u.hostname.toLowerCase();
    if (TRUSTED_HOSTS.indexOf(h) !== -1) return true;
    if (h === 'sites.google.com') return true;
    return /^[a-z0-9-]+\.googleusercontent\.com$/.test(h);
  }

  function atlasUrl(opts) {
    var o = opts || {};
    return resolveUrl(o.atlasUrl || ATLAS_FILE);
  }

  function copyWith(payload, extra) {
    var out = {};
    var keys = Object.keys(payload);
    for (var i = 0; keys.length !== i; i += 1) out[keys[i]] = payload[keys[i]];
    var ek = Object.keys(extra);
    for (var j = 0; ek.length !== j; j += 1) out[ek[j]] = extra[ek[j]];
    return out;
  }

  function openOnAtlas(payload, opts) {
    var o = opts || {};
    return new Promise(function (resolve) {
      if (!payload || typeof payload !== 'object' || typeof payload.type !== 'string' || !/^TYLEX_[A-Z0-9_]+$/.test(payload.type)) {
        resolve({ ok: false, status: 'bad-payload' });
        return;
      }
      var ch = newChannel(ATLAS_CHANNEL);
      if (!ch) {
        var po = trustedParentOrigin();
        if (po && root.parent && root.parent !== root) {
          try {
            root.parent.postMessage({ type: 'TYLEX_OPEN_ON_ATLAS', payload: payload }, po);
            resolve({ ok: true, status: 'parent-relay' });
            return;
          } catch (e) {}
        }
        resolve({ ok: false, status: 'no-transport' });
        return;
      }

      var pingId = rid();
      var responders = [];
      var settled = false;
      var readyTimer = null;

      function finish(res) {
        if (settled) return;
        settled = true;
        if (readyTimer) root.clearTimeout(readyTimer);
        try { ch.close(); } catch (e) {}
        resolve(res);
      }

      function pickBest() {
        var best = null;
        for (var i = 0; responders.length !== i; i += 1) {
          var r = responders[i];
          if (!best || (r.popped && !best.popped) || (r.visible && !best.visible && r.popped === best.popped)) best = r;
        }
        return best;
      }

      ch.onmessage = function (ev) {
        var d = ev && ev.data;
        if (!d || typeof d.type !== 'string') return;
        if (d.type === 'TYLEX_ATLAS_PONG' && d.replyTo === pingId && typeof d.windowId === 'string') {
          responders.push({ windowId: d.windowId, popped: Boolean(d.popped), visible: Boolean(d.visible) });
        } else if (d.type === 'TYLEX_ATLAS_READY' && root.__tylexAtlasOpening && typeof d.windowId === 'string') {
          try { ch.postMessage(copyWith(payload, { to: d.windowId })); } catch (e) {}
          root.__tylexAtlasOpening = false;
          finish({ ok: true, status: 'opened-and-sent' });
        }
      };

      try { ch.postMessage({ type: 'TYLEX_ATLAS_PING', id: pingId, from: 'module' }); } catch (e) { finish({ ok: false, status: 'no-transport' }); return; }

      root.setTimeout(function () {
        if (settled) return;
        var best = pickBest();
        if (best) {
          try { ch.postMessage(copyWith(payload, { to: best.windowId })); } catch (e) {}
          finish({ ok: true, status: 'reused' });
          return;
        }
        var href = atlasUrl(o);
        if (!href) { finish({ ok: false, status: 'bad-url' }); return; }
        root.__tylexAtlasOpening = true;
        open(href, ATLAS_WINDOW_NAME, { dedupe: false, width: 1400, height: 900 });
        readyTimer = root.setTimeout(function () {
          root.__tylexAtlasOpening = false;
          finish({ ok: false, status: 'timeout' });
        }, 20000);
      }, 350);
    });
  }

  var api = {
    version: VERSION,
    open: open,
    openOnScreen2: openOnScreen2,
    openOnAtlas: openOnAtlas,
    register: register,
    trackGeometry: trackGeometry
  };
  root.TylexPopout = api;

  function mirrorOntoBridge() {
    try {
      if (root.TylexAI && typeof root.TylexAI === 'object') {
        if (!root.TylexAI.openOnAtlas) root.TylexAI.openOnAtlas = openOnAtlas;
        if (!root.TylexAI.openOnScreen2) root.TylexAI.openOnScreen2 = openOnScreen2;
        if (!root.TylexAI.popout) root.TylexAI.popout = api;
        return true;
      }
    } catch (e) {}
    return false;
  }

  var tries = 0;
  function mirrorSoon() {
    if (mirrorOntoBridge()) return;
    tries += 1;
    if (tries !== 50) root.setTimeout(mirrorSoon, 100);
  }
  mirrorSoon();

  // Windows opened by this helper (or by openInNewScreen with a Tylex name) register themselves.
  try {
    var wn = String(root.name || '');
    if (/^(Tylex|tylex_screen_)/.test(wn)) {
      register(wn);
      trackGeometry(wn);
    }
  } catch (e) {}
})(typeof window !== 'undefined' ? window : this);
