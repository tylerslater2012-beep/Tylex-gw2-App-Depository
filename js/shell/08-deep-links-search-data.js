/* ============================================================================
   Tylex' GW2 App Depository - shell part 08 of 44: deep-links-search-data
   Deep links between modules; Universal Search categories and wiki search sync.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 3302-3600.
   ============================================================================ */
    /* Cross-Module Deep-Link Contract (TYLEX_GW2_DEEP_LINK) for Achievement Hunter & Future Modules */
    function findAchievementHunterApp() {
      for (var i = 0; state.apps.length > i; i += 1) {
        var a = state.apps[i];
        if (!a) continue;
        if (Array.isArray(a.handles) && a.handles.indexOf("achievement") !== -1) return a;
        var hay = (String(a.id || "") + " " + String(a.name || "") + " " + String(a.category || "") + " " + String(a.fileHint || "")).toLowerCase();
        if (hay.indexOf("achievement") !== -1 || hay.indexOf("collection hunter") !== -1 || hay.indexOf("ach-hunter") !== -1) return a;
      }
      return null;
    }

    function findCraftGuideApp() {
      for (var i = 0; state.apps.length > i; i += 1) {
        var a = state.apps[i];
        if (!a) continue;
        if (Array.isArray(a.handles) && (a.handles.indexOf("craft") !== -1 || a.handles.indexOf("crafting") !== -1)) return a;
        var hay = (String(a.id || "") + " " + String(a.name || "") + " " + String(a.category || "") + " " + String(a.fileHint || "")).toLowerCase();
        if (hay.indexOf("craft guide") !== -1 || hay.indexOf("craft ledger") !== -1 || hay.indexOf("crafting") !== -1) return a;
      }
      return null;
    }

    function handleOpenInCraftGuide(todoId) {
      var list = state.todo.items || [];
      var item = list.find(function (x) { return x && x.id === todoId; });
      if (!item) return;
      var mc = computeTodoMaterialsCost(item);
      var craftApp = findCraftGuideApp();
      if (craftApp && isAppPayloadReady(craftApp) && isAppUnlocked(craftApp)) {
        state.pendingDeepLink = {
          targetAppId: craftApp.id,
          entityType: "craft-guide",
          todoId: item.id,
          title: item.title,
          itemId: Number(item.itemId || 0),
          useOwnedMaterials: item.useOwnedMaterials !== false,
          materialsCost: mc,
          queuedAt: Date.now()
        };
        state.activeAppId = craftApp.id;
        state.viewMode = "app-page";
        state.pinErrorMsg = "";
        var awCg = document.getElementById("appsDdWrap");
        if (awCg) awCg.classList.remove("open");
        renderAll();
        dispatchPendingDeepLink();
        showToast("Opening " + item.title + " in " + craftApp.name + "...");
        return;
      }
      openTodoDetailModal(todoId);
      showToast(craftApp
        ? ("Craft module (" + craftApp.name + ") is locked or awaiting HTML attachment — showing full recipe & cost breakdown here.")
        : "Craft Guide module not added yet — showing full recipe & cost breakdown here.");
    }

    function isAppPayloadReady(app) {
      if (!app) return false;
      var st = state.payloadStatus[app.id];
      return st === "BUNDLED" || st === "ATTACHED (IDB)" || st === "REPO FILE";
    }

    function findInteractiveMapApp() {
      for (var i = 0; state.apps.length > i; i += 1) {
        var a = state.apps[i];
        if (!a) continue;
        if (a.id === "tyria-interactive-map" || (Array.isArray(a.handles) && (a.handles.indexOf("map") !== -1 || a.handles.indexOf("world-map") !== -1))) return a;
        var hay = (String(a.id || "") + " " + String(a.name || "") + " " + String(a.category || "") + " " + String(a.fileHint || "")).toLowerCase();
        if (hay.indexOf("interactive map") !== -1 || hay.indexOf("world map") !== -1 || hay.indexOf("tyria-interactive-map") !== -1) return a;
      }
      return null;
    }

    function routeDeepLinkToModule(targetApp, linkObj, fallbackTitle, fallbackHtml) {
      if (targetApp && isAppPayloadReady(targetApp) && isAppUnlocked(targetApp)) {
        state.pendingDeepLink = Object.assign({
          targetAppId: targetApp.id,
          queuedAt: Date.now()
        }, linkObj || {});
        state.activeAppId = targetApp.id;
        state.viewMode = "app-page";
        state.pinErrorMsg = "";
        var aw = document.getElementById("appsDdWrap");
        if (aw) aw.classList.remove("open");
        renderAll();
        dispatchPendingDeepLink();
        return true;
      }
      openModal(fallbackTitle || "Module Standby", fallbackHtml || (
        "<div style='display:flex;flex-direction:column;gap:10px'>" +
        "<div class='sub'>The target module is either locked or awaiting its standalone .html attachment in Owner Admin Mode.</div>" +
        "<div style='display:flex;justify-content:flex-end'><button type='button' class='btn btn-gold' data-action='close-modal'>OK</button></div></div>"
      ));
      return false;
    }

    var pendingAtlasWaypointFocus = null;
    var pendingAtlasFishingRoutePayload = null;

    function isSafeAtlasWaypoint(value) {
      return typeof value === "string" && value.length <= 128 && /^\[&[A-Za-z0-9+/=]+\]$/.test(value);
    }

    function safeAtlasFishingText(value, minLength, maxLength) {
      if (typeof value !== "string") return null;
      var text = value.trim();
      if (text.length < minLength || text.length > maxLength) return null;
      if (/[\u0000-\u001f\u007f]/.test(text)) return null;
      return text;
    }

    function safeAtlasFishingCoord(value) {
      if (!Array.isArray(value) || value.length !== 2) return null;
      if (typeof value[0] !== "number" || !isFinite(value[0]) ||
          typeof value[1] !== "number" || !isFinite(value[1])) return null;
      if (value[0] < 0 || value[0] > 81920 || value[1] < 0 || value[1] > 114688) return null;
      return [value[0], value[1]];
    }

    function safeAtlasFishingBounds(value) {
      if (!Array.isArray(value) || value.length !== 4) return null;
      for (var i = 0; i < 4; i += 1) {
        if (typeof value[i] !== "number" || !isFinite(value[i])) return null;
      }
      var minX = Math.min(value[0], value[2]);
      var minY = Math.min(value[1], value[3]);
      var maxX = Math.max(value[0], value[2]);
      var maxY = Math.max(value[1], value[3]);
      if (minX < 0 || minY < 0 || maxX > 81920 || maxY > 114688 || maxX <= minX || maxY <= minY) return null;
      return [minX, minY, maxX, maxY];
    }

    function buildAtlasFishingRouteFromSync(payload) {
      if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null;
      if (typeof payload.routeId !== "string" || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(payload.routeId)) return null;
      var routeName = safeAtlasFishingText(payload.routeName, 1, 120);
      var zoneLabel = safeAtlasFishingText(payload.zoneLabel, 1, 80);
      var mapName = safeAtlasFishingText(payload.region || payload.mapName, 1, 80);
      var bait = safeAtlasFishingText(payload.bait, 1, 60);
      var timeWindow = safeAtlasFishingText(payload.timeWindow, 1, 40);
      var holeType = safeAtlasFishingText(payload.holeType, 1, 80);
      if (!holeType && payload.selectedNode) {
        holeType = safeAtlasFishingText(payload.selectedNode.hole, 1, 80);
      }
      if (!routeName || !zoneLabel || !mapName || !bait || !timeWindow || !holeType) return null;

      var waypoint = payload.waypoint === undefined || payload.waypoint === null ? "" : payload.waypoint;
      if (typeof waypoint !== "string" || waypoint.length > 128 ||
          (waypoint && !isSafeAtlasWaypoint(waypoint))) return null;

      var rawNodes = Array.isArray(payload.waypoints) ? payload.waypoints : null;
      if (!rawNodes || rawNodes.length < 1 || rawNodes.length > 200) return null;
      var nodes = [];
      for (var n = 0; n < rawNodes.length; n += 1) {
        var rawNode = rawNodes[n];
        if (!rawNode || typeof rawNode !== "object" || Array.isArray(rawNode)) return null;
        var title = safeAtlasFishingText(rawNode.title, 1, 120);
        var rawCoord = Array.isArray(rawNode.coord) ? rawNode.coord : [rawNode.cx, rawNode.cy];
        var coord = safeAtlasFishingCoord(rawCoord);
        if (!title || !coord) return null;
        nodes.push({ title: title, coord: coord });
      }

      var areaBounds = safeAtlasFishingBounds(payload.areaBounds);
      if (!areaBounds) {
        var minX = nodes[0].coord[0];
        var minY = nodes[0].coord[1];
        var maxX = minX;
        var maxY = minY;
        for (var b = 1; b < nodes.length; b += 1) {
          minX = Math.min(minX, nodes[b].coord[0]);
          minY = Math.min(minY, nodes[b].coord[1]);
          maxX = Math.max(maxX, nodes[b].coord[0]);
          maxY = Math.max(maxY, nodes[b].coord[1]);
        }
        areaBounds = safeAtlasFishingBounds([minX, minY, maxX, maxY]);
        if (!areaBounds) return null;
      }

      return {
        routeId: payload.routeId,
        routeName: routeName,
        zoneLabel: zoneLabel,
        mapName: mapName,
        holeType: holeType,
        bait: bait,
        timeWindow: timeWindow,
        waypoint: waypoint,
        areaBounds: areaBounds,
        nodes: nodes
      };
    }

    function setPendingAtlasFishingRoutePayload(payload) {
      pendingAtlasFishingRoutePayload = payload && typeof payload === "object" && !Array.isArray(payload)
        ? payload
        : null;
    }

    function takePendingAtlasFishingRoutePayload() {
      var payload = pendingAtlasFishingRoutePayload;
      pendingAtlasFishingRoutePayload = null;
      return payload;
    }

    function navigateToAtlas(waypoint, label, sourceModule, fishingRoutePayload) {
      var mapApp = state.apps.find(function (app) { return app && app.id === "tyria-interactive-map"; });
      if (!mapApp || !isAppPayloadReady(mapApp) || !isAppUnlocked(mapApp)) {
        openModal("Map Module Standby",
          "<div style='display:flex;flex-direction:column;gap:10px'>" +
          "<div class='sub'>The Tyria Interactive Atlas is locked or unavailable. Check its access status or attach the module in Owner Admin Mode.</div>" +
          "<div style='display:flex;justify-content:flex-end'><button type='button' class='btn btn-gold' data-action='close-modal'>OK</button></div></div>");
        return false;
      }

      var fishingRoute = sourceModule === "Fishing Tracker" && fishingRoutePayload
        ? buildAtlasFishingRouteFromSync(fishingRoutePayload)
        : null;
      if (fishingRoute) {
        pendingAtlasWaypointFocus = {
          targetAppId: mapApp.id,
          waypoint: isSafeAtlasWaypoint(waypoint) ? waypoint : "",
          label: String(label || "Fishing route").trim().slice(0, 80) || "Fishing route",
          sourceModule: sourceModule,
          fishingRoute: fishingRoute,
          queuedAt: Date.now()
        };
      } else {
        pendingAtlasWaypointFocus = isSafeAtlasWaypoint(waypoint) &&
          (sourceModule === "Fishing Tracker" || sourceModule === "Universal Search")
          ? {
              targetAppId: mapApp.id,
              waypoint: waypoint,
              label: String(label || "Waypoint").trim().slice(0, 80) || "Waypoint",
              sourceModule: sourceModule,
              queuedAt: Date.now()
            }
          : null;
      }

      if (state.viewMode !== "app-page" || state.activeAppId !== mapApp.id) {
        try {
          if (window.history && typeof window.history.pushState === "function" && window.location) {
            window.history.pushState(null, "", window.location.pathname + window.location.search +
              "#app=" + encodeURIComponent(mapApp.id));
          }
        } catch (e) {}
        var switchButton = document.createElement("button");
        switchButton.type = "button";
        switchButton.setAttribute("data-action", "open-app");
        switchButton.setAttribute("data-idx", String(state.apps.indexOf(mapApp)));
        switchButton.hidden = true;
        document.body.appendChild(switchButton);
        switchButton.click();
        switchButton.remove();
      } else {
        dispatchPendingAtlasWaypointFocus();
      }
      return true;
    }

    function dispatchPendingAtlasWaypointFocus() {
      var pending = pendingAtlasWaypointFocus;
      if (!pending) return false;
      if (Date.now() - pending.queuedAt > 15000) {
        pendingAtlasWaypointFocus = null;
        return false;
      }
      var ctx = getActiveFrameSecurityContext();
      if (!ctx || !ctx.isUnlocked || !ctx.isTrusted || ctx.appId !== pending.targetAppId) return false;
      var message = pending.fishingRoute
        ? {
            type: "TYLEX_ATLAS_FISHING_ROUTE_FOCUS",
            sourceModule: "Fishing Tracker",
            route: pending.fishingRoute
          }
        : {
            type: "TYLEX_ATLAS_WAYPOINT_FOCUS",
            waypoint: pending.waypoint,
            label: pending.label,
            sourceModule: pending.sourceModule
          };
      var sent = postToChildSecurely(ctx, message, false);
      if (sent) pendingAtlasWaypointFocus = null;
      return sent;
    }

    function handleShowSearchResultOnMap(searchIndex) {
      var index = Number(searchIndex);
      var result = Number.isInteger(index) && index >= 0
        ? (state.allItemSearchResults || [])[index]
        : null;
      if (!result) return false;
      return navigateToAtlas(
        isSafeAtlasWaypoint(result.waypoint) ? result.waypoint : "",
        result.name,
        "Universal Search"
      );
    }

    function handleOpenItemInCrafter(itemId, itemName, qty) {
      var idN = Number(itemId || 0);
      var nmStr = String(itemName || (idN > 0 && state.itemCatalog[idN] ? state.itemCatalog[idN].name : "") || ("Item #" + idN));
      var craftApp = findCraftGuideApp();
      var qNum = Math.max(1, Number(qty || 1));
      var ok = routeDeepLinkToModule(
        craftApp,
        {
          entityType: "craft-item",
          itemId: idN,
          itemName: nmStr,
          qty: qNum,
          query: nmStr
        },
        "Item Crafter — " + nmStr,
        "<div style='display:flex;flex-direction:column;gap:10px'>" +
        "<div class='sub'>Target Item: <strong style='color:var(--gold-bright)'>" + escapeHtml(nmStr) + "</strong>" + (idN > 0 ? (" (#" + idN + ")") : "") + " • Qty: <strong>" + qNum + "</strong>.</div>" +
        "<div class='sub'>Attach and unlock the <strong>GW2 Recursive Item Crafter</strong> module in Admin Mode to run full owned-vs-buy breakdowns, refining/component/gift steps, non-tradable paths, and NPC multi-buy calculations.</div>" +
        "<div style='display:flex;justify-content:flex-end'><button type='button' class='btn btn-gold' data-action='close-modal'>Close</button></div></div>"
      );
      if (ok) showToast("Opening " + nmStr + " in Item Crafter...");
    }

    var ITEM_SEARCH_CATEGORIES = [
      { key: "all", label: "Everything" },
      { key: "app", label: "Apps & Modules" },
      { key: "achievement", label: "Achievements" },
      { key: "collection", label: "Collections" },
      { key: "item", label: "All Items" },
      { key: "npc", label: "NPCs & Vendors" },
      { key: "waypoint", label: "Waypoints" },
      { key: "location", label: "Locations & Maps" },
      { key: "heropoint", label: "Hero Points" },
      { key: "CraftingMaterial", label: "Crafting Materials" },
      { key: "Consumable", label: "Consumables & Food" },
      { key: "Weapon", label: "Weapons" },
      { key: "Armor", label: "Armor" },
      { key: "Trinket", label: "Trinkets" },
      { key: "UpgradeComponent", label: "Upgrades, Runes & Infusions" }
    ];

    var stateWikiSearchCache = Object.create(null);

    function normalizeSearchCategoryLabel(itemType) {
      var t = String(itemType || "");
      if (t === "Bag") return "Container";
      if (t === "Gathering" || t === "Tool" || t === "JadeTechModule" || t === "PowerCore" || t === "Relic") return "Gizmo";
      if (t === "Junk" || t === "Key" || t === "MiniPet" || t === "CraftingRecipe") return "Trophy";
      return t || "Item";
    }

    function classifyWikiEntityType(titleStr, snippetStr) {
      var tLow = String(titleStr || "").toLowerCase();
      var sLow = String(snippetStr || "").toLowerCase();
      if (tLow.indexOf("collection") !== -1 || sLow.indexOf("collection achievement") !== -1 || sLow.indexOf("is a collection") !== -1) {
        return { kind: "collection", catKey: "collection", typeLabel: "Collection", mapLayer: "pois" };
      }
      if (tLow.indexOf("achievement") !== -1 || sLow.indexOf("achievement") !== -1) {
        return { kind: "achievement", catKey: "achievement", typeLabel: "Achievement", mapLayer: "pois" };
      }
      if (tLow.indexOf("hero challenge") !== -1 || tLow.indexOf("hero point") !== -1 || sLow.indexOf("hero challenge") !== -1 || sLow.indexOf("hero point") !== -1) {
        return { kind: "heropoint", catKey: "heropoint", typeLabel: "Hero Point", mapLayer: "heropoints" };
      }
      if (tLow.indexOf("waypoint") !== -1 || sLow.indexOf("waypoint") !== -1) {
        return { kind: "waypoint", catKey: "waypoint", typeLabel: "Waypoint", mapLayer: "waypoints" };
      }
      if (tLow.indexOf("merchant") !== -1 || tLow.indexOf("vendor") !== -1 || tLow.indexOf("trader") !== -1 || tLow.indexOf("trainer") !== -1 || tLow.indexOf("npc") !== -1 || sLow.indexOf("is a merchant") !== -1 || sLow.indexOf("sells ") !== -1 || sLow.indexOf("vendor") !== -1) {
        return { kind: "npc", catKey: "npc", typeLabel: "NPC / Vendor", mapLayer: "vendors" };
      }
      return { kind: "location", catKey: "location", typeLabel: "Location / Guide", mapLayer: "pois" };
    }

    function matchesSearchCategory(entry, catKey) {
      if (!catKey || catKey === "all") return true;
      var k = entry && entry.kind ? entry.kind : "item";
      if (k === "app") return catKey === "app";
      if (catKey === "app") return false;
      if (catKey === "item") return k === "item";
      if (k === "achievement" || k === "collection" || k === "npc" || k === "waypoint" || k === "location" || k === "heropoint") {
        return entry.catKey === catKey;
      }
      return entry.catKey === catKey;
    }

    function syncWikiEntitiesAndDetails(queryStr) {
      var q = String(queryStr || "").trim();
      if (2 > q.length) return Promise.resolve([]);
      var cacheKey = q.toLowerCase();
      if (stateWikiSearchCache[cacheKey]) return Promise.resolve(stateWikiSearchCache[cacheKey]);

      var qSearch = q;
      var qLow = q.toLowerCase();
      if (qLow.indexOf("waypoint") === -1 && qLow.indexOf("hero") === -1 && qLow.indexOf("npc") === -1) {
        qSearch = q;
      }

      var apiUrl = WIKI_API + "?action=query&generator=search&gsrsearch=" + encodeURIComponent(qSearch) +
        "&gsrlimit=12&prop=extracts|pageimages&exintro=1&explaintext=1&exsentences=2&piprop=thumbnail&pithumbsize=48&format=json&formatversion=2&origin=*";

      return fetchWithTimeout(apiUrl, {}, 8500)
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          var pages = (j && j.query && Array.isArray(j.query.pages)) ? j.query.pages : [];
          var parsedCards = [];
          for (var i = 0; pages.length > i; i += 1) {
            var pg = pages[i];
            if (!pg || !pg.title || pg.missing) continue;
            var title = String(pg.title || "").trim();
            var extract = String(pg.extract || "").replace(/\s+/g, " ").trim();
            var info = classifyWikiEntityType(title, extract);
            var thumbUrl = (pg.thumbnail && pg.thumbnail.source && isValidRenderUrl(pg.thumbnail.source))
              ? pg.thumbnail.source
              : FALLBACK_ICON;
            parsedCards.push({
              kind: info.kind,
              id: 0,
              name: title,
              rarity: info.kind === "heropoint" ? "Ascended" : (info.kind === "waypoint" ? "Rare" : "Fine"),
              type: info.typeLabel,
              catKey: info.catKey,
              mapLayer: info.mapLayer,
              description: extract || (info.typeLabel + " on GW2 Wiki."),
              icon: thumbUrl,
              sellPrice: 0,
              buyPrice: 0,
              owned: 0,
              hasRecipe: false,
              wikiUrl: buildWikiPageUrl(title)
            });
          }
          stateWikiSearchCache[cacheKey] = parsedCards;
          return parsedCards;
        })
        .catch(function () { return []; });
    }

    function buildLocalItemCards(idsList, catKey) {
      var cards = [];
      (idsList || []).forEach(function (idN) {
        var m = state.itemCatalog[idN] || {};
        if (!matchesSearchCategory({ kind: "item", catKey: normalizeSearchCategoryLabel(m.type) }, catKey)) return;
        var tp = state.tpPrices[idN] || null;
        var sellP = tp && tp.sells ? Number(tp.sells.unit_price || 0) : 0;
        var buyP = tp && tp.buys ? Number(tp.buys.unit_price || 0) : 0;
        var owned = countOwnedItemQtyAcrossAccount(idN);
        var hasRec = Boolean(findRecipeForItemId(idN) || (m.details && Number(m.details.recipe_id || 0) > 0));
        var desc = String(m.description || "").trim();
        if (!desc) {
          var subBits = [];
          if (m.level) subBits.push("Lv." + m.level);
          if (m.details && m.details.type) subBits.push(String(m.details.type));
          if (hasRec) subBits.push("Craftable recipe");
          if (owned > 0) subBits.push("Owned: " + owned.toLocaleString());
          desc = subBits.length > 0 ? subBits.join(" • ") : ((m.rarity || "Basic") + " " + (m.type || "Item"));
        }
        var rawIcon = m.icon ? String(m.icon).trim() : "";
        if (!rawIcon && m.id) {
          var dwId = Number(m.id);
          if (dwId > 0) rawIcon = "";
        }
        cards.push({
          kind: "item",
          id: idN,
          name: m.name || ("Item #" + idN),
          rarity: m.rarity || "Basic",
          type: m.type || "Item",
          catKey: normalizeSearchCategoryLabel(m.type),
          mapLayer: "vendors",
          description: desc,
          icon: isValidRenderUrl(rawIcon) ? rawIcon : FALLBACK_ICON,
          sellPrice: sellP,
          buyPrice: buyP,
          owned: owned,
          hasRecipe: hasRec,
          wikiUrl: "https://wiki.guildwars2.com/wiki/Special:Search?search=" + encodeURIComponent(m.name || ("Item " + idN))
        });
      });
      return cards;
    }

