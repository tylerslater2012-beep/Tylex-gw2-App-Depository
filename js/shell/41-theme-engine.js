/* ============================================================================
   Tylex' GW2 App Depository - shell part 41 of 44: theme-engine
   Picks the theme (festival / expansion / bonus event / season) and applies it; hashchange listener.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 18863-19119.
   ============================================================================ */

    function detectFestivalThemeKeyFromName(rawName) {
      var s = String(rawName || '').toLowerCase();
      if (!s) return '';
      if (s.indexOf('wintersday') !== -1) return 'festival-wintersday';
      if (s.indexOf('halloween') !== -1 || s.indexOf('mad king') !== -1) return 'festival-halloween';
      if (s.indexOf('lunar new year') !== -1) return 'festival-lunar';
      if (s.indexOf('dragon bash') !== -1) return 'festival-dragonbash';
      if (s.indexOf('four winds') !== -1) return 'festival-fourwinds';
      if (s.indexOf('super adventure') !== -1) return 'festival-sab';
      if (s.indexOf('festival') !== -1) return 'festival-generic';
      return '';
    }

    function hashContentDropTheme(seedText, releaseKind) {
      var pool = releaseKind === 'major'
        ? ['drop-arcane', 'drop-crimson', 'drop-jade', 'voe', 'janthir', 'soto']
        : ['voe', 'janthir', 'soto', 'eod'];
      var h = 2166136261;
      var str = String(seedText || 'gw2');
      for (var i = 0; str.length > i; i += 1) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      var pickedKey = pool[(h >>> 0) % pool.length] || 'voe';
      var base = GW2_DYNAMIC_THEMES[pickedKey] || GW2_DYNAMIC_THEMES.voe;
      return Object.assign({}, base, {
        key: pickedKey,
        label: String(seedText || base.label),
        kind: releaseKind === 'major' ? 'content-drop' : 'expansion'
      });
    }

    function detectLatestExpansionOrDropTheme() {
      var bestMajor = null;
      if (Array.isArray(state.patchNotes && state.patchNotes.items)) {
        for (var i = 0; Math.min(35, state.patchNotes.items.length) > i; i += 1) {
          var pn = state.patchNotes.items[i];
          if (!pn || pn.isNextPatch) continue;
          var pIso = String(pn.dateIso || '');
          var pTs = pIso ? Date.parse(pIso + 'T16:00:00Z') : 0;
          var txt = (String(pn.title || '') + ' ' + String(pn.plainSummary || '')).toLowerCase();
          var expKey = '';
          if (txt.indexOf('visions of eternity') !== -1) expKey = 'voe';
          else if (txt.indexOf('janthir wilds') !== -1) expKey = 'janthir';
          else if (txt.indexOf('secrets of the obscure') !== -1) expKey = 'soto';
          else if (txt.indexOf('end of dragons') !== -1) expKey = 'eod';
          var isMaj = (pn.releaseKind === 'major') || Boolean(expKey);
          if (isMaj) {
            var labelClean = expKey && GW2_DYNAMIC_THEMES[expKey] ? GW2_DYNAMIC_THEMES[expKey].label : String(pn.title || 'New GW2 Content Drop');
            var dropObj = expKey && GW2_DYNAMIC_THEMES[expKey]
              ? Object.assign({}, GW2_DYNAMIC_THEMES[expKey], { sourceName: pn.title || labelClean })
              : Object.assign(hashContentDropTheme((pn.title || 'GW2 Content Drop') + ' (' + (pIso || 'Live') + ')', 'major'), { sourceName: pn.title || 'New GW2 Content Drop' });
            bestMajor = { obj: dropObj, ts: pTs || (Date.now() - i * 86400000) };
            break;
          }
        }
      }
      if (bestMajor && bestMajor.obj) return bestMajor.obj;

      if (state.festivals && Array.isArray(state.festivals.events)) {
        var fCands = [];
        state.festivals.events.forEach(function (ev) {
          if (!ev || !ev.name) return;
          var st = Number(ev.startMs || 0);
          if (!st || st > Date.now()) return;
          var low = String(ev.name).toLowerCase();
          if (low.indexOf('visions of eternity') !== -1 || low.indexOf('castora') !== -1) fCands.push({ key: 'voe', ts: st, nm: ev.name });
          else if (low.indexOf('janthir wilds') !== -1 || low.indexOf('janthir') !== -1) fCands.push({ key: 'janthir', ts: st, nm: ev.name });
          else if (low.indexOf('secrets of the obscure') !== -1 || low.indexOf('nayos') !== -1 || low.indexOf('amnytas') !== -1) fCands.push({ key: 'soto', ts: st, nm: ev.name });
          else if (low.indexOf('end of dragons') !== -1 || low.indexOf('cantha') !== -1) fCands.push({ key: 'eod', ts: st, nm: ev.name });
        });
        fCands.sort(function (a, b) { return b.ts - a.ts; });
        if (fCands.length > 0 && GW2_DYNAMIC_THEMES[fCands[0].key]) {
          return Object.assign({}, GW2_DYNAMIC_THEMES[fCands[0].key], { sourceName: fCands[0].nm });
        }
      }

      if (state.eventTimers && state.eventTimers.data && state.eventTimers.data.events) {
        var evMap = state.eventTimers.data.events;
        var hasVoe = false, hasJanthir = false, hasSoto = false;
        Object.keys(evMap).forEach(function (k) {
          var cat = String((evMap[k] && evMap[k].category) || '').toLowerCase();
          if (cat.indexOf('visions of eternity') !== -1 || cat.indexOf('castora') !== -1) hasVoe = true;
          if (cat.indexOf('janthir') !== -1) hasJanthir = true;
          if (cat.indexOf('secrets of the obscure') !== -1 || cat.indexOf('obscure') !== -1) hasSoto = true;
        });
        if (hasVoe) return Object.assign({}, GW2_DYNAMIC_THEMES.voe, { sourceName: GW2_DYNAMIC_THEMES.voe.label });
        if (hasJanthir) return Object.assign({}, GW2_DYNAMIC_THEMES.janthir, { sourceName: GW2_DYNAMIC_THEMES.janthir.label });
        if (hasSoto) return Object.assign({}, GW2_DYNAMIC_THEMES.soto, { sourceName: GW2_DYNAMIC_THEMES.soto.label });
      }

      var fallbackVoe = GW2_DYNAMIC_THEMES.voe;
      return Object.assign({}, fallbackVoe, { sourceName: fallbackVoe.label });
    }

    function detectBonusEventThemeKeyFromName(rawName) {
      var s = String(rawName || '').toLowerCase();
      if (!s) return '';
      if (s.indexOf('fractal') !== -1) return 'bonus-fractal';
      if (s.indexOf('world boss') !== -1 || s.indexOf('meta event') !== -1 || s.indexOf('meta rush') !== -1 || s.indexOf('champion rush') !== -1) return 'bonus-worldboss';
      if (s.indexOf('wvw') !== -1 || s.indexOf('world vs') !== -1 || s.indexOf('no downed') !== -1 || s.indexOf('mist war') !== -1) return 'bonus-wvw';
      if (s.indexOf('pvp') !== -1 || s.indexOf('tournament') !== -1 || s.indexOf('push') !== -1) return 'bonus-pvp';
      if (s.indexOf('dungeon') !== -1 || s.indexOf('strike') !== -1 || s.indexOf('raid') !== -1) return 'bonus-dungeon';
      if (s.indexOf('beetle') !== -1 || s.indexOf('racing') !== -1 || s.indexOf('skiff') !== -1 || s.indexOf('griffon') !== -1) return 'bonus-beetle';
      if (s.indexOf('anniversary') !== -1 || s.indexOf('extra life') !== -1 || s.indexOf('return to') !== -1 || s.indexOf('new hero') !== -1 || s.indexOf('call of the mists') !== -1 || s.indexOf('elonian') !== -1) return 'bonus-anniversary';
      return '';
    }

    function detectCurrentSeasonTheme(nowDate) {
      var d = nowDate || new Date();
      var m = d.getMonth(); /* 0=Jan .. 11=Dec */
      var tz = '';
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
      var isSouth = /^(Australia\/|Pacific\/Auckland|Pacific\/Fiji|Antarctica\/|America\/Argentina|America\/Santiago|Africa\/Johannesburg)/i.test(tz);
      var sKey = '';
      if (m === 2 || m === 3 || m === 4) sKey = isSouth ? 'season-autumn' : 'season-spring';
      else if (m === 5 || m === 6 || m === 7) sKey = isSouth ? 'season-winter' : 'season-summer';
      else if (m === 8 || m === 9 || m === 10) sKey = isSouth ? 'season-spring' : 'season-autumn';
      else sKey = isSouth ? 'season-summer' : 'season-winter';
      var base = GW2_DYNAMIC_THEMES[sKey] || GW2_DYNAMIC_THEMES['season-spring'];
      return Object.assign({}, base, { sourceName: base.label });
    }

    function resolveActiveGw2Theme() {
      var overrideKey = SafeStore.get('tylex_gw2_theme_override') || 'auto';
      if (overrideKey !== 'auto' && GW2_DYNAMIC_THEMES[overrideKey]) {
        var ov = GW2_DYNAMIC_THEMES[overrideKey];
        return Object.assign({}, ov, { sourceName: ov.label + ' (Manual)' });
      }
      var nowMs = Date.now();
      var activeBonusEv = null;
      var activeFestivalEv = null;

      /* Scan live Festivals & Events feed */
      if (state.festivals && Array.isArray(state.festivals.events)) {
        for (var i = 0; state.festivals.events.length > i; i += 1) {
          var fev = state.festivals.events[i];
          if (!fev) continue;
          var sMs = Number(fev.startMs || 0);
          var eMs = Number(fev.endMs || 0);
          if (sMs > 0 && eMs > sMs && nowMs >= sMs && eMs > nowMs) {
            var fKey = detectFestivalThemeKeyFromName(fev.name);
            var bKey = detectBonusEventThemeKeyFromName(fev.name);
            if (fev.kind === 'festival' || fKey) {
              if (!activeFestivalEv) activeFestivalEv = { name: fev.name, key: fKey || 'festival-generic' };
            } else {
              if (!activeBonusEv) activeBonusEv = { name: fev.name, key: bKey || 'bonus-generic' };
            }
          }
        }
      }

      /* Scan live Event Timers for active non-excluded bonus/festival tracks */
      if ((!activeBonusEv || !activeFestivalEv) && state.eventTimers && state.eventTimers.data && state.eventTimers.data.events) {
        var nowUtcMin = getCurrentUtcMinutesFloat();
        var evMap = state.eventTimers.data.events;
        var wikiExcl = Array.isArray(state.eventTimers.wikiExcludes) ? state.eventTimers.wikiExcludes : [];
        var keys = Object.keys(evMap);
        for (var k = 0; keys.length > k; k += 1) {
          var ek = keys[k];
          var edef = evMap[ek];
          if (!edef) continue;
          var ekLow = String(ek).toLowerCase();
          var catLow = String(edef.category || '').toLowerCase();
          var isSpecialOrFest = ekLow.indexOf('festival') !== -1 || ekLow.indexOf('bonus') !== -1 || catLow.indexOf('festival') !== -1 || catLow.indexOf('special') !== -1;
          if (!isSpecialOrFest) continue;
          var shortK = ekLow.replace(/^festival-/, '').replace(/^bonus-/, '');
          if (wikiExcl.length === 0 || wikiExcl.indexOf(ekLow) !== -1 || wikiExcl.indexOf(shortK) !== -1) continue;
          var segs = buildWindowSegments(edef, Math.floor(nowUtcMin) - 5, 15);
          for (var s = 0; segs.length > s; s += 1) {
            var sg = segs[s];
            if (nowUtcMin >= sg.absStart && sg.absEnd > nowUtcMin) {
              var labelNm = (sg.meta && sg.meta.name) || edef.name || ek;
              var combo = labelNm + ' ' + edef.name + ' ' + ek;
              var fKey2 = detectFestivalThemeKeyFromName(combo);
              var bKey2 = detectBonusEventThemeKeyFromName(combo);
              if (fKey2 && !activeFestivalEv) activeFestivalEv = { name: labelNm, key: fKey2 };
              else if (!activeBonusEv) activeBonusEv = { name: labelNm, key: bKey2 || 'bonus-generic' };
            }
          }
        }
      }

      /* Priority 1: Active Bonus Event */
      if (activeBonusEv && GW2_DYNAMIC_THEMES[activeBonusEv.key]) {
        return Object.assign({}, GW2_DYNAMIC_THEMES[activeBonusEv.key], { sourceName: activeBonusEv.name });
      }

      /* Priority 2 (Secondary Fallback): Big Seasonal Event (Wintersday, Halloween, Lunar New Year, Dragon Bash, Four Winds, SAB) */
      if (activeFestivalEv && GW2_DYNAMIC_THEMES[activeFestivalEv.key]) {
        return Object.assign({}, GW2_DYNAMIC_THEMES[activeFestivalEv.key], { sourceName: activeFestivalEv.name });
      }

      /* Priority 3: When neither is active -> Week-on / Week-off between Current Expansion Theme & Current Season Theme */
      var biasMode = state.themeBiasMode || SafeStore.get('tylex_gw2_theme_bias') || 'auto';
      var weekIndex = Math.floor(nowMs / 604800000); /* 7-day UTC week parity */
      var isExpansionWeek = biasMode === 'expansion' ? true : (biasMode === 'season' ? false : ((weekIndex % 2) === 0));
      if (isExpansionWeek) {
        var expTh = detectLatestExpansionOrDropTheme();
        return Object.assign({}, expTh, { sourceName: expTh.label + ' (Expansion Week)' });
      }
      var seaTh = detectCurrentSeasonTheme(new Date(nowMs));
      return Object.assign({}, seaTh, { sourceName: seaTh.label + ' (Season Week)' });
    }

    var __lastAppliedThemeKey = '';
    function applyDynamicGw2ThemeAndBackground(forceApply, syncedTheme) {
      var th = syncedTheme || shellReceivedTheme || resolveActiveGw2Theme();
      if (!th) return;
      var overrideKey = SafeStore.get('tylex_gw2_theme_override') || 'auto';
      var sig = th.key + '|' + th.sourceName + '|' + overrideKey;
      var selEl = document.getElementById('gw2ThemeSelect');
      if (selEl) {
        if (selEl.options && selEl.options[0]) {
          selEl.options[0].textContent = 'Theme: Auto (' + (th.key === 'auto-live' ? 'Live Tyria' : (th.label || 'Live')) + ')';
        }
        if (selEl.value !== overrideKey) selEl.value = overrideKey;
      }
      var biasEl = document.getElementById('gw2ThemeBiasSelect');
      if (biasEl) {
        var curBias = state.themeBiasMode || SafeStore.get('tylex_gw2_theme_bias') || 'auto';
        if (biasEl.value !== curBias) biasEl.value = curBias;
      }
      if (!forceApply && sig === __lastAppliedThemeKey) return;
      __lastAppliedThemeKey = sig;
      var rootStyle = document.documentElement.style;
      rootStyle.setProperty('--gold', th.gold);
      rootStyle.setProperty('--gold-bright', th.goldBright);
      rootStyle.setProperty('--sky', th.sky);
      rootStyle.setProperty('--border-strong', th.gold);
      var scenicEl = document.getElementById('gw2ScenicBackdrop');
      var bgStack =
        'linear-gradient(180deg, rgba(8, 12, 22, 0.20) 0%, rgba(8, 12, 22, 0.36) 55%, rgba(6, 9, 15, 0.58) 100%), ' +
        'url("' + th.bgUri + '")';
      if (scenicEl) {
        scenicEl.style.backgroundColor = '#070a10';
        scenicEl.style.backgroundPosition = 'center top';
        scenicEl.style.backgroundSize = 'cover';
        scenicEl.style.backgroundRepeat = 'no-repeat';
        scenicEl.style.backgroundImage = bgStack;
        document.body.style.backgroundColor = 'transparent';
        document.body.style.backgroundImage = 'none';
      } else {
        document.body.style.backgroundColor = '#070a10';
        document.body.style.backgroundImage = bgStack;
      }
      document.body.setAttribute('data-gw2-theme', th.key);
      document.body.setAttribute('data-gw2-theme-label', th.label);
      state.activeThemeInfo = { key: th.key, label: th.label, kind: th.kind || 'expansion', sourceName: th.sourceName || th.label };
      noteShellTheme();
    }


    window.addEventListener("hashchange", function () {
      applyRouteFromUrlHash(false);
    });

