/* ============================================================================
   Tylex' GW2 App Depository - shell part 26 of 44: festivals-data
   Festivals & Events: date helpers, wiki parsing, live sync, recurring schedule.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 12415-13177.
   ============================================================================ */
    /* =========================================================================
       LIVE IN-GAME FESTIVALS & SPECIAL EVENTS TRACKER
       Synced from GW2 Wiki (Special_event, Festival, Release_calendar & SMW)
       + Honest GW2Efficiency Probe & Direct Links
       ========================================================================= */
    var FEST_MONTH_MAP = {
      jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
      may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8,
      sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12
    };

    /* Official GW2 Wiki recurring annual festival & yearly special-event catalog (strictly used to match live Wiki history & mark UNCONFIRMED approximate windows) */
    var ANNUAL_EVENT_TEMPLATES = [
      {
        id: "lunar-new-year",
        name: "Lunar New Year",
        kind: "festival",
        modes: ["PvE"],
        typicalWindow: "Late January to late February (~3 weeks)",
        typicalDurationDays: 21,
        defaultMonth: 1,
        defaultDay: 28,
        wikiPage: "Lunar_New_Year",
        hub: "Divinity's Reach (Crown Pavilion)",
        matchTerms: ["lunar new year"]
      },
      {
        id: "april-fools",
        name: "April Fools' Day",
        kind: "special",
        modes: ["PvE", "PvP", "WvW"],
        typicalWindow: "Early April (~1 week around April 1)",
        typicalDurationDays: 7,
        defaultMonth: 3,
        defaultDay: 31,
        wikiPage: "April_Fools'_Day",
        hub: "Tyria-wide",
        matchTerms: ["april fools", "cozy cafe", "cozy café", "vision of infinity", "heights of glory"]
      },
      {
        id: "super-adventure-festival",
        name: "Super Adventure Festival",
        kind: "festival",
        modes: ["PvE"],
        typicalWindow: "Mid April to early May (~3 weeks)",
        typicalDurationDays: 21,
        defaultMonth: 4,
        defaultDay: 14,
        wikiPage: "Super_Adventure_Festival",
        hub: "Rata Sum (Super Adventure Box)",
        matchTerms: ["super adventure"]
      },
      {
        id: "dragon-bash",
        name: "Dragon Bash",
        kind: "festival",
        modes: ["PvE"],
        typicalWindow: "Early to late June (~3 weeks)",
        typicalDurationDays: 21,
        defaultMonth: 6,
        defaultDay: 10,
        wikiPage: "Dragon_Bash",
        hub: "Hoelbrak",
        matchTerms: ["dragon bash"]
      },
      {
        id: "four-winds",
        name: "Festival of the Four Winds",
        kind: "festival",
        modes: ["PvE"],
        typicalWindow: "Late July to late August (~3 weeks)",
        typicalDurationDays: 21,
        defaultMonth: 8,
        defaultDay: 1,
        wikiPage: "Festival_of_the_Four_Winds",
        hub: "Labyrinthine Cliffs & Crown Pavilion",
        matchTerms: ["four winds"]
      },
      {
        id: "gw2-anniversary",
        name: "Guild Wars 2 Anniversary",
        kind: "special",
        modes: ["PvE", "PvP", "WvW"],
        typicalWindow: "Late August (around Aug 28 launch anniversary)",
        typicalDurationDays: 14,
        defaultMonth: 8,
        defaultDay: 25,
        wikiPage: "Guild_Wars_2_Anniversary",
        hub: "Tyria-wide & Gem Store",
        matchTerms: ["anniversary"]
      },
      {
        id: "halloween",
        name: "Shadow of the Mad King (Halloween)",
        kind: "festival",
        modes: ["PvE"],
        typicalWindow: "Mid October to early November (~3 weeks)",
        typicalDurationDays: 21,
        defaultMonth: 10,
        defaultDay: 13,
        wikiPage: "Halloween",
        hub: "Lion's Arch & Mad King's Realm",
        matchTerms: ["shadow of the mad king", "halloween"]
      },
      {
        id: "extra-life",
        name: "Extra Life Charity Event",
        kind: "special",
        modes: ["PvE", "PvP", "WvW"],
        typicalWindow: "Early to late November (~3 weeks)",
        typicalDurationDays: 21,
        defaultMonth: 11,
        defaultDay: 7,
        wikiPage: "Extra_Life",
        hub: "Lion's Arch & Tyria-wide",
        matchTerms: ["extra life"]
      },
      {
        id: "gnashbash",
        name: "Gnashbash \"Birthday\" Celebration",
        kind: "special",
        modes: ["PvE"],
        typicalWindow: "Late November (~8 days, Black Friday week)",
        typicalDurationDays: 8,
        defaultMonth: 11,
        defaultDay: 24,
        wikiPage: "Gnashbash_%22Birthday%22_Celebration",
        hub: "Lion's Arch (The Vaults)",
        matchTerms: ["gnashbash"]
      },
      {
        id: "wintersday",
        name: "A Very Merry Wintersday",
        kind: "festival",
        modes: ["PvE"],
        typicalWindow: "Mid December to early January (~3–4 weeks)",
        typicalDurationDays: 28,
        defaultMonth: 12,
        defaultDay: 9,
        wikiPage: "Wintersday",
        hub: "Divinity's Reach",
        matchTerms: ["wintersday"]
      }
    ];

    var RECURRING_BONUS_BUCKETS = [
      { id: "wvw-rush", name: "World vs. World Rush", modes: ["WvW"], terms: ["world vs. world rush", "wvw rush"], wikiPage: "World_vs._World_Rush" },
      { id: "pvp-rush", name: "Player vs. Player Rush", modes: ["PvP"], terms: ["player vs. player rush", "pvp rush", "pvp push"], wikiPage: "Player_vs._Player_Rush" },
      { id: "fractal-rush", name: "Fractal Rush", modes: ["PvE"], terms: ["fractal rush"], wikiPage: "Fractal_Rush" },
      { id: "fractal-incursion", name: "Fractal Incursion", modes: ["PvE"], terms: ["fractal incursion"], wikiPage: "Fractal_Incursion" },
      { id: "dungeon-rush", name: "Dungeon Rush", modes: ["PvE"], terms: ["dungeon rush"], wikiPage: "Dungeon_Rush" },
      { id: "boss-rush", name: "World Boss Rush", modes: ["PvE"], terms: ["world boss rush", "boss rush"], wikiPage: "World_Boss_Rush" },
      { id: "beetle-racing", name: "Roller Beetle Racing Week", modes: ["PvE"], terms: ["roller beetle"], wikiPage: "Roller_Beetle_Racing_Week" },
      { id: "new-hero", name: "New Hero Jump Start", modes: ["PvE", "PvP", "WvW"], terms: ["new hero jump start"], wikiPage: "New_Hero_Jump_Start" },
      { id: "return-to", name: "Return To Expansion / Season Events", modes: ["PvE"], terms: ["return to ", "bonus event: heart of thorns", "bonus event: path of fire"], wikiPage: "Special_event" }
    ];

    /* Exact US Pacific (America/Los_Angeles) DST check -> converts PT wall clock to exact UTC ms */
    function isUsPacificDst(year, month1, day) {
      if (month1 > 3 && 11 > month1) return true;
      if (3 > month1 || month1 > 11) return false;
      if (month1 === 3) {
        var mar1Dow = new Date(Date.UTC(year, 2, 1)).getUTCDay();
        var secondSun = 1 + ((7 - mar1Dow) % 7) + 7;
        return day >= secondSun;
      }
      var nov1Dow = new Date(Date.UTC(year, 10, 1)).getUTCDay();
      var firstSun = 1 + ((7 - nov1Dow) % 7);
      return firstSun > day;
    }

    function pacificDateTimeToUtcMs(year, month1, day, hourPt) {
      var offsetHrs = isUsPacificDst(year, month1, day) ? 7 : 8;
      return Date.UTC(year, month1 - 1, day, Number(hourPt || 9) + offsetHrs, 0, 0, 0);
    }

    function parseFlexibleWikiYmd(rawStr) {
      var s = String(rawStr || "").replace(/\s+/g, " ").trim();
      if (!s) return null;
      var iso = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (iso) {
        return { y: Number(iso[1]), m: Number(iso[2]), d: Number(iso[3]) };
      }
      var mdy = s.match(/([A-Za-z]{3,9})\s+(\d{1,2}),?\s+(\d{4})/);
      if (mdy) {
        var mNum = FEST_MONTH_MAP[mdy[1].toLowerCase()];
        if (mNum) return { y: Number(mdy[3]), m: mNum, d: Number(mdy[2]) };
      }
      var dmy = s.match(/(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})/);
      if (dmy) {
        var mNum2 = FEST_MONTH_MAP[dmy[2].toLowerCase()];
        if (mNum2) return { y: Number(dmy[3]), m: mNum2, d: Number(dmy[1]) };
      }
      return null;
    }

    function formatYmdIso(ymd) {
      if (!ymd) return "";
      return ymd.y + "-" + String(ymd.m).padStart(2, "0") + "-" + String(ymd.d).padStart(2, "0");
    }

    function formatFestTimestampDisplay(utcMs, useUtc) {
      if (!Number.isFinite(Number(utcMs)) || 0 >= Number(utcMs)) return "--";
      var d = new Date(Number(utcMs));
      if (useUtc) {
        var mos = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        return mos[d.getUTCMonth()] + " " + String(d.getUTCDate()).padStart(2, "0") + ", " + d.getUTCFullYear() + " " +
          String(d.getUTCHours()).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0") + " UTC";
      }
      try {
        return d.toLocaleString([], { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
      } catch (e) {
        return d.toUTCString();
      }
    }

    function formatFestDateOnlyDisplay(utcMs, useUtc) {
      if (!Number.isFinite(Number(utcMs)) || 0 >= Number(utcMs)) return "--";
      var d = new Date(Number(utcMs));
      if (useUtc) {
        var mos = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        return mos[d.getUTCMonth()] + " " + d.getUTCDate() + ", " + d.getUTCFullYear();
      }
      try {
        return d.toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" });
      } catch (e) {
        return d.toDateString();
      }
    }

    function formatFestCountdownLong(ms) {
      var totalSec = Math.max(0, Math.floor(ms / 1000));
      var d = Math.floor(totalSec / 86400);
      var h = Math.floor((totalSec % 86400) / 3600);
      var m = Math.floor((totalSec % 3600) / 60);
      var s = totalSec % 60;
      if (d > 0) return d + "d " + String(h).padStart(2, "0") + "h " + String(m).padStart(2, "0") + "m " + String(s).padStart(2, "0") + "s";
      return String(h).padStart(2, "0") + "h " + String(m).padStart(2, "0") + "m " + String(s).padStart(2, "0") + "s";
    }

    function classifyFestivalOrSpecialKind(titleStr) {
      var low = String(titleStr || "").toLowerCase();
      if (low.indexOf("wintersday") !== -1 || low.indexOf("lunar new year") !== -1 ||
          low.indexOf("super adventure") !== -1 || low.indexOf("dragon bash") !== -1 ||
          low.indexOf("four winds") !== -1 || low.indexOf("shadow of the mad king") !== -1 ||
          low.indexOf("halloween") !== -1) {
        return "festival";
      }
      return "special";
    }

    /* Parse GW2 Wiki Special_event HTML (Active events, Upcoming events, Historical events) */
    function parseSpecialEventWikiHtml(rawHtml) {
      var out = [];
      if (!rawHtml) return out;
      var parser = new DOMParser();
      var doc = parser.parseFromString(String(rawHtml), "text/html");
      hydrateAndCleanWikiDom(doc);

      function getSectionBucketForTable(tbl) {
        var cur = tbl;
        while (cur && cur.parentElement) {
          var prev = cur.previousElementSibling;
          while (prev) {
            var pTxt = String(prev.textContent || "").toLowerCase();
            if (prev.matches && (prev.matches("h2, h3, .mw-heading") || prev.querySelector("h2, h3"))) {
              if (pTxt.indexOf("active event") !== -1) return "active";
              if (pTxt.indexOf("upcoming event") !== -1) return "upcoming";
              if (pTxt.indexOf("historical event") !== -1) return "historical";
            }
            prev = prev.previousElementSibling;
          }
          cur = cur.parentElement;
        }
        return "historical";
      }

      var tables = Array.from(doc.querySelectorAll("table"));
      for (var ti = 0; tables.length > ti; ti += 1) {
        var tbl = tables[ti];
        if (tbl.parentElement && tbl.parentElement.closest && tbl.parentElement.closest("table")) continue;
        var tLow = String(tbl.textContent || "").toLowerCase();
        if (tLow.indexOf("description") === -1 || tLow.indexOf("duration:") === -1) continue;
        var bucket = getSectionBucketForTable(tbl);
        var trList = Array.from(tbl.querySelectorAll("tr"));

        for (var ri = 0; trList.length > ri; ri += 1) {
          var tr = trList[ri];
          if (tr.querySelector("table")) continue;
          var cells = Array.from(tr.children).filter(function (ch) {
            var tn = String(ch.tagName || "").toUpperCase();
            return tn === "TH" || tn === "TD";
          });
          if (cells.length === 0) continue;
          var rowTxt = String(tr.textContent || "").replace(/\s+/g, " ").trim();
          if (rowTxt.toLowerCase().indexOf("duration:") === -1) continue;
          var rangeM = rowTxt.match(/([A-Za-z]{3,9}\s+\d{1,2},\s+\d{4})\s*[—–-]\s*([A-Za-z]{3,9}\s+\d{1,2},\s+\d{4})/);
          if (!rangeM) continue;

          var sYmd = parseFlexibleWikiYmd(rangeM[1]);
          var eYmd = parseFlexibleWikiYmd(rangeM[2]);
          if (!sYmd || !eYmd) continue;

          var titleText = rowTxt.slice(0, rowTxt.indexOf(rangeM[1])).replace(/[:\s]+$/, "").trim();
          if (!titleText) {
            var aEl = tr.querySelector("a[title]");
            titleText = aEl ? String(aEl.textContent || aEl.getAttribute("title") || "").trim() : "Special Event";
          }
          var aTitleEl = tr.querySelector("a[href]");
          var wikiHref = sanitizeWikiHref(aTitleEl ? aTitleEl.getAttribute("href") : "") || buildWikiPageUrl("Special_event");

          var modes = [];
          var afterRange = rowTxt.slice(rowTxt.indexOf(rangeM[2]) + rangeM[2].length);
          if (/\bPvE\b/i.test(afterRange)) modes.push("PvE");
          if (/\bPvP\b/i.test(afterRange)) modes.push("PvP");
          if (/\bWvW\b/i.test(afterRange)) modes.push("WvW");
          if (modes.length === 0) modes.push("PvE");

          var desc = "";
          var features = "";
          var bonusEffects = "";
          /* Detail cells live in the immediately following row — consume & advance index */
          if (trList.length > ri + 1) {
            var nextTr = trList[ri + 1];
            var nextTxt = String(nextTr.textContent || "").replace(/\s+/g, " ").trim();
            if (nextTxt && nextTxt.toLowerCase().indexOf("duration:") === -1) {
              var nCells = Array.from(nextTr.children).filter(function (ch) {
                var tn = String(ch.tagName || "").toUpperCase();
                return tn === "TH" || tn === "TD";
              });
              if (nCells[0]) desc = String(nCells[0].textContent || "").replace(/\s+/g, " ").trim().slice(0, 260);
              if (nCells[1]) features = String(nCells[1].textContent || "").replace(/\s+/g, " ").trim().slice(0, 240);
              if (nCells[2]) bonusEffects = String(nCells[2].textContent || "").replace(/\s+/g, " ").trim().slice(0, 260);
              ri += 1;
            }
          }

          var kind = classifyFestivalOrSpecialKind(titleText);
          var startMs = pacificDateTimeToUtcMs(sYmd.y, sYmd.m, sYmd.d, 9);
          var endMs = pacificDateTimeToUtcMs(eYmd.y, eYmd.m, eYmd.d, kind === "festival" ? 12 : 11);
          var durDays = Math.max(1, Math.round((endMs - startMs) / 86400000));

          out.push({
            id: "se:" + normalizeItemLookupKey(titleText) + ":" + formatYmdIso(sYmd),
            name: titleText,
            kind: kind,
            modes: modes,
            startYmd: sYmd,
            endYmd: eYmd,
            startIso: formatYmdIso(sYmd),
            endIso: formatYmdIso(eYmd),
            startMs: startMs,
            endMs: endMs,
            durationDays: durDays,
            description: desc,
            features: features,
            bonusEffects: bonusEffects,
            wikiUrl: wikiHref,
            wikiSection: bucket,
            source: "GW2 Wiki (Special event)"
          });
        }
      }
      return out;
    }

    /* Parse GW2 Wiki Semantic MediaWiki release/end date query (captures confirmed Festival & Release pages, skipping #subobjects so Special_event rows never double up) */
    function parseSmwTimedReleases(smwJson) {
      var out = [];
      var resObj = smwJson && smwJson.query && smwJson.query.results ? smwJson.query.results : null;
      if (!resObj || typeof resObj !== "object") return out;

      function extractSmwDateYmd(arr) {
        if (!Array.isArray(arr) || arr.length === 0) return null;
        var v = arr[0];
        if (v && typeof v === "object") {
          if (v.raw) {
            var mRaw = String(v.raw).match(/(\d{4})\/(\d{1,2})\/(\d{1,2})/);
            if (mRaw) return { y: Number(mRaw[1]), m: Number(mRaw[2]), d: Number(mRaw[3]) };
          }
          if (v.timestamp !== undefined && Number.isFinite(Number(v.timestamp))) {
            var dt = new Date(Number(v.timestamp) * 1000);
            return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
          }
        }
        return parseFlexibleWikiYmd(typeof v === "string" ? v : (v && v.fulltext ? v.fulltext : ""));
      }

      Object.keys(resObj).forEach(function (pgTitle) {
        var rawTitle = String(pgTitle || "").trim();
        /* Skip SMW subobjects (e.g. Special event#_hash / Release calendar#...) and non-mainspace Wiki pages */
        if (!rawTitle || rawTitle.indexOf("#") !== -1) return;
        if (/^(?:User|Template|Talk|Category|File|Widget|Guild Wars 2 Wiki|Help|MediaWiki):/i.test(rawTitle)) return;

        var entry = resObj[pgTitle] || {};
        var po = entry.printouts || {};
        var sYmd = extractSmwDateYmd(po["Has release date"]);
        var eYmd = extractSmwDateYmd(po["Has end date"]);
        if (!sYmd || !eYmd) return;

        var cleanName = rawTitle.replace(/_/g, " ").trim();
        var cleanLow = cleanName.toLowerCase();
        if (!cleanName || cleanLow.indexOf("gem store") !== -1 || cleanLow.indexOf("black lion chest") !== -1 || cleanLow.indexOf("supply drop") !== -1) return;
        var kind = classifyFestivalOrSpecialKind(cleanName);
        var startMs = pacificDateTimeToUtcMs(sYmd.y, sYmd.m, sYmd.d, 9);
        var endMs = pacificDateTimeToUtcMs(eYmd.y, eYmd.m, eYmd.d, kind === "festival" ? 12 : 11);
        if (startMs >= endMs) return;
        var durDays = Math.max(1, Math.round((endMs - startMs) / 86400000));
        if (durDays > 90) return;

        var modes = ["PvE"];
        if (cleanLow.indexOf("wvw") !== -1 || cleanLow.indexOf("world vs. world") !== -1) modes = ["WvW"];
        else if (cleanLow.indexOf("pvp") !== -1 || cleanLow.indexOf("player vs. player") !== -1) modes = ["PvP"];
        else if (cleanLow.indexOf("extra life") !== -1 || cleanLow.indexOf("anniversary") !== -1 || cleanLow.indexOf("new hero") !== -1) modes = ["PvE", "PvP", "WvW"];

        out.push({
          id: "smw:" + normalizeItemLookupKey(cleanName) + ":" + formatYmdIso(sYmd),
          name: cleanName,
          kind: kind,
          modes: modes,
          startYmd: sYmd,
          endYmd: eYmd,
          startIso: formatYmdIso(sYmd),
          endIso: formatYmdIso(eYmd),
          startMs: startMs,
          endMs: endMs,
          durationDays: durDays,
          description: "",
          features: "",
          bonusEffects: "",
          wikiUrl: buildWikiPageUrl(pgTitle),
          wikiSection: "smw",
          source: "GW2 Wiki (Release Calendar / SMW)"
        });
      });

      return out;
    }

    function parseFestivalPageSummaries(rawHtml) {
      var map = Object.create(null);
      if (!rawHtml) return map;
      var parser = new DOMParser();
      var doc = parser.parseFromString(String(rawHtml), "text/html");
      hydrateAndCleanWikiDom(doc);
      var heads = Array.from(doc.querySelectorAll("h3"));
      for (var i = 0; heads.length > i; i += 1) {
        var title = String(heads[i].textContent || "").replace(/\[edit\]/gi, "").replace(/\s+/g, " ").trim();
        if (!title) continue;
        var cur = (heads[i].parentElement && heads[i].parentElement.classList && heads[i].parentElement.classList.contains("mw-heading"))
          ? heads[i].parentElement.nextElementSibling
          : heads[i].nextElementSibling;
        var paras = [];
        while (cur) {
          var tn = String(cur.tagName || "").toUpperCase();
          if (tn === "H2" || tn === "H3" || (cur.classList && cur.classList.contains("mw-heading"))) break;
          if (tn === "P") {
            var pt = String(cur.textContent || "").replace(/\s+/g, " ").trim();
            if (pt) paras.push(pt);
          }
          if (paras.length >= 2) break;
          cur = cur.nextElementSibling;
        }
        if (paras.length > 0) map[title.toLowerCase()] = paras.join(" ").slice(0, 280);
      }
      return map;
    }

    function canonicalEventSlug(rawName) {
      var s = String(rawName || "").toLowerCase();
      /* Normalize known multi-title Wiki aliases for the same in-game event */
      if (s.indexOf("wintersday") !== -1) return "wintersday";
      if (s.indexOf("shadow of the mad king") !== -1 || s.indexOf("halloween") !== -1) return "halloween";
      if (s.indexOf("lunar new year") !== -1) return "lunar new year";
      if (s.indexOf("super adventure") !== -1) return "super adventure";
      if (s.indexOf("dragon bash") !== -1) return "dragon bash";
      if (s.indexOf("four winds") !== -1) return "four winds";
      if (s.indexOf("gnashbash") !== -1) return "gnashbash";
      if (s.indexOf("extra life") !== -1) return "extra life";
      if (s.indexOf("fractal incursion") !== -1) return "fractal incursion";
      if (s.indexOf("fractal rush") !== -1) return "fractal rush";
      if (s.indexOf("dungeon rush") !== -1) return "dungeon rush";
      if (s.indexOf("world boss rush") !== -1 || s.indexOf("boss rush") !== -1) return "world boss rush";
      if (s.indexOf("roller beetle") !== -1) return "roller beetle racing";
      if (s.indexOf("new hero jump start") !== -1 || s.indexOf("new player jump start") !== -1) return "new hero jump start";
      if (s.indexOf("world vs. world rush") !== -1 || s.indexOf("wvw rush") !== -1) return "wvw rush";
      if (s.indexOf("player vs. player rush") !== -1 || s.indexOf("pvp rush") !== -1) return "pvp rush";
      if (s.indexOf("dismount rush") !== -1) return "dismount rush";
      if (s.indexOf("summer game fest") !== -1) return "summer game fest";

      return s
        .replace(/^special event#[^:]*:?\s*/i, "")
        .replace(/^bonus event:\s*/i, "")
        .replace(/\bbonus event\b/gi, "")
        .replace(/\b20\d{2}\b/g, "")
        .replace(/["'“”’()\[\]:]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    }

    function mergeWikiEventLists(specialEvents, smwEvents) {
      var merged = [];

      function findExistingDuplicate(cand) {
        var cSlug = canonicalEventSlug(cand.name);
        for (var i = 0; merged.length > i; i += 1) {
          var ex = merged[i];
          var eSlug = canonicalEventSlug(ex.name);
          var startDiffDays = Math.abs(ex.startMs - cand.startMs) / 86400000;
          var endDiffDays = Math.abs(ex.endMs - cand.endMs) / 86400000;
          if (cSlug && eSlug && cSlug === eSlug && 4 >= startDiffDays) return ex;
          if (1 >= startDiffDays && 1 >= endDiffDays && cSlug && eSlug &&
              (cSlug.indexOf(eSlug) !== -1 || eSlug.indexOf(cSlug) !== -1)) {
            return ex;
          }
        }
        return null;
      }

      function upsertEvent(ev, preferIncomingDetails) {
        if (!ev || !ev.name) return;
        var hit = findExistingDuplicate(ev);
        if (!hit) {
          merged.push(Object.assign({}, ev));
          return;
        }
        if (preferIncomingDetails) {
          if (ev.description && !hit.description) hit.description = ev.description;
          if (ev.features && !hit.features) hit.features = ev.features;
          if (ev.bonusEffects && !hit.bonusEffects) hit.bonusEffects = ev.bonusEffects;
        } else {
          if (!hit.description && ev.description) hit.description = ev.description;
          if (!hit.features && ev.features) hit.features = ev.features;
          if (!hit.bonusEffects && ev.bonusEffects) hit.bonusEffects = ev.bonusEffects;
        }
        if ((!hit.wikiUrl || hit.wikiUrl.indexOf("Special_event") !== -1) && ev.wikiUrl && ev.wikiUrl.indexOf("Special_event") === -1) {
          hit.wikiUrl = ev.wikiUrl;
        }
        if (ev.kind === "festival") hit.kind = "festival";
        if (Array.isArray(ev.modes) && ev.modes.length > (hit.modes ? hit.modes.length : 0)) {
          hit.modes = ev.modes.slice();
        }
      }

      /* Special_event rows first (richer descriptions, features & bonus effects) */
      (specialEvents || []).forEach(function (ev) { upsertEvent(ev, true); });
      /* Merge SMW timed release pages (adds Major Festivals + upcoming Wintersday/etc. without duplicating Special_event) */
      (smwEvents || []).forEach(function (ev) { upsertEvent(ev, false); });

      merged.sort(function (a, b) { return a.startMs - b.startMs; });
      return merged;
    }

    function syncFestivalsAndEventsLive(manualTrigger) {
      var fe = state.festivals;
      if (fe.loading) return Promise.resolve();
      fe.loading = true;
      fe.error = "";
      if (state.viewMode === "festivals-page") renderMainStage();

      var pSpecial = fetchWithTimeout(
        WIKI_API + "?action=parse&page=Special_event&prop=text&format=json&formatversion=2&origin=*",
        {},
        10500
      ).then(function (r) { if (!r.ok) throw new Error("Wiki Special_event HTTP " + r.status); return r.json(); });

      var smwQ = "[[Has release date::+]][[Has end date::+]]|?Has release date|?Has end date|sort=Has release date|order=desc|limit=200";
      var pSmw = fetchWithTimeout(
        WIKI_API + "?action=ask&query=" + encodeURIComponent(smwQ) + "&format=json&origin=*",
        {},
        11000
      ).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });

      var pFestPage = fetchWithTimeout(
        WIKI_API + "?action=parse&page=Festival&prop=text&format=json&formatversion=2&origin=*",
        {},
        9500
      ).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });

      var pRev = fetchWithTimeout(
        WIKI_API + "?action=query&prop=revisions&titles=" + encodeURIComponent("Special_event|Festival|Release_calendar") + "&rvprop=timestamp&format=json&formatversion=2&origin=*",
        {},
        8500
      ).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });

      var pEff = fetchWithTimeout(EFF_API, {}, 6000)
        .then(function (r) { return { ok: r.ok, status: r.status }; })
        .catch(function () { return { ok: false, status: 0 }; });

      return Promise.all([pSpecial, pSmw, pFestPage, pRev, pEff]).then(function (res) {
        var specialHtml = res[0] && res[0].parse ? res[0].parse.text : "";
        var smwJson = res[1];
        var festHtml = res[2] && res[2].parse ? res[2].parse.text : "";
        var revJson = res[3];
        var effProbe = res[4];

        var spEvents = parseSpecialEventWikiHtml(specialHtml);
        var smwEvents = parseSmwTimedReleases(smwJson);
        var mergedEvents = mergeWikiEventLists(spEvents, smwEvents);
        var festNotes = parseFestivalPageSummaries(festHtml);

        var latestTs = "";
        try {
          var pgs = revJson && revJson.query && Array.isArray(revJson.query.pages) ? revJson.query.pages : [];
          for (var pi = 0; pgs.length > pi; pi += 1) {
            var ts = pgs[pi] && Array.isArray(pgs[pi].revisions) && pgs[pi].revisions[0] ? pgs[pi].revisions[0].timestamp : "";
            if (ts && ts > latestTs) latestTs = ts;
          }
        } catch (e) {}

        fe.events = mergedEvents;
        fe.wikiFestivalNotes = festNotes;
        fe.wikiRevisionTs = latestTs ? latestTs.replace("T", " ").replace("Z", " UTC") : "";
        if (effProbe && effProbe.ok) {
          fe.effStatus = "LIVE";
          fe.effNote = "GW2Efficiency API reachable (HTTP " + effProbe.status + ") • Direct links active (no public festival calendar endpoint on GW2Efficiency; dates synced from GW2 Wiki)";
        } else {
          fe.effStatus = "CORS-GATED";
          fe.effNote = "GW2Efficiency does not publish a public browser-CORS festival calendar API; live confirmed dates synced from official GW2 Wiki + direct GW2Efficiency links provided";
        }
        fe.lastFetched = new Date().toLocaleTimeString();
        fe.lastFetchedAt = Date.now();
        fe.loading = false;
        fe.error = "";

        saveFestivalsCacheDb({
          events: mergedEvents,
          wikiFestivalNotes: festNotes,
          wikiRevisionTs: fe.wikiRevisionTs,
          savedAt: Date.now()
        });
applyDynamicGw2ThemeAndBackground(false);
                if (state.viewMode === "festivals-page") renderMainStage();
        if (state.viewMode === "daily-tasks-page") renderMainStage();
        if (manualTrigger) showToast("Synced " + mergedEvents.length + " live GW2 Wiki festivals & special events!");
      }).catch(function (err) {
        fe.loading = false;
        fe.error = "Unable to sync live GW2 Wiki Festivals & Special Events (" + String(err && err.message ? err.message : err) + ").";
        if (state.viewMode === "festivals-page") renderMainStage();
        if (manualTrigger) showToast(fe.error);
      });
    }

    function snapUtcDateToNearestTuesday(year, month1, day) {
      var base = new Date(Date.UTC(year, month1 - 1, day, 12, 0, 0));
      var dow = base.getUTCDay();
      /* Tuesday is 2 */
      var diff = 2 - dow;
      if (diff > 3) diff -= 7;
      if (-3 > diff) diff += 7;
      var snapped = new Date(base.getTime() + (diff * 86400000));
      return { y: snapped.getUTCFullYear(), m: snapped.getUTCMonth() + 1, d: snapped.getUTCDate() };
    }

    function buildApproxUnconfirmedAnnualSchedule(allWikiEvents, nowMs) {
      var nowD = new Date(nowMs);
      var curYear = nowD.getUTCFullYear();
      var rows = [];

      ANNUAL_EVENT_TEMPLATES.forEach(function (tpl) {
        var matched = (allWikiEvents || []).filter(function (ev) {
          var nm = String(ev.name || "").toLowerCase();
          return tpl.matchTerms.some(function (t) { return nm.indexOf(t) !== -1; });
        });
        matched.sort(function (a, b) { return b.startMs - a.startMs; });

        /* If already Active or Confirmed Upcoming, skip from Unconfirmed Approximate list */
        var alreadyConfirmed = matched.some(function (ev) { return ev.endMs > nowMs; });
        if (alreadyConfirmed) return;

        var lastRun = matched[0] || null;
        var durDays = lastRun ? lastRun.durationDays : tpl.typicalDurationDays;
        var baseM = lastRun && lastRun.startYmd ? lastRun.startYmd.m : tpl.defaultMonth;
        var baseD = lastRun && lastRun.startYmd ? lastRun.startYmd.d : tpl.defaultDay;

        /* Pick next future year (~1 year after last run or upcoming occurrence in current/next year) */
        var candYear = lastRun && lastRun.startYmd ? (lastRun.startYmd.y + 1) : curYear;
        var estStartYmd = snapUtcDateToNearestTuesday(candYear, baseM, baseD);
        var estStartMs = pacificDateTimeToUtcMs(estStartYmd.y, estStartYmd.m, estStartYmd.d, 9);
        if (nowMs >= estStartMs) {
          estStartYmd = snapUtcDateToNearestTuesday(candYear + 1, baseM, baseD);
          estStartMs = pacificDateTimeToUtcMs(estStartYmd.y, estStartYmd.m, estStartYmd.d, 9);
        }
        var estEndMs = estStartMs + (durDays * 86400000) + ((tpl.kind === "festival" ? 3 : 2) * 3600000);
        var approxDaysAway = Math.max(1, Math.round((estStartMs - nowMs) / 86400000));

        var noteKey = tpl.name.toLowerCase();
        var wikiSummary = state.festivals.wikiFestivalNotes[noteKey] ||
          (tpl.id === "halloween" ? state.festivals.wikiFestivalNotes["halloween"] : "") ||
          (tpl.id === "wintersday" ? state.festivals.wikiFestivalNotes["wintersday"] : "") || "";

        rows.push({
          id: tpl.id,
          name: tpl.name,
          kind: tpl.kind,
          modes: tpl.modes,
          hub: tpl.hub,
          typicalWindow: tpl.typicalWindow,
          wikiSummary: wikiSummary,
          wikiUrl: buildWikiPageUrl(tpl.wikiPage),
          lastRun: lastRun,
          estStartMs: estStartMs,
          estEndMs: estEndMs,
          estDurationDays: durDays,
          approxDaysAway: approxDaysAway
        });
      });

      rows.sort(function (a, b) { return a.estStartMs - b.estStartMs; });
      return rows;
    }

    function buildRecurringBonusCadence(allWikiEvents, nowMs) {
      var oneYearAgoMs = nowMs - (365 * 86400000);
      var rows = [];
      RECURRING_BONUS_BUCKETS.forEach(function (bk) {
        var hits = (allWikiEvents || []).filter(function (ev) {
          var nm = String(ev.name || "").toLowerCase();
          return bk.terms.some(function (t) { return nm.indexOf(t) !== -1; });
        });
        hits.sort(function (a, b) { return b.startMs - a.startMs; });
        var latest = hits[0] || null;
        var isLiveNow = Boolean(latest && latest.endMs > nowMs && nowMs >= latest.startMs);
        var isConfirmedSoon = Boolean(latest && latest.startMs > nowMs);
        var runsPast12m = hits.filter(function (ev) { return ev.startMs >= oneYearAgoMs && nowMs >= ev.startMs; }).length;
        var daysSinceEnd = latest && nowMs > latest.endMs ? Math.floor((nowMs - latest.endMs) / 86400000) : 0;
        rows.push({
          id: bk.id,
          name: bk.name,
          modes: bk.modes,
          wikiUrl: buildWikiPageUrl(bk.wikiPage),
          latest: latest,
          isLiveNow: isLiveNow,
          isConfirmedSoon: isConfirmedSoon,
          runsPast12m: runsPast12m,
          daysSinceEnd: daysSinceEnd
        });
      });
      return rows;
    }

    function updateFestivalsLiveCountdownsInPlace() {
      if (state.viewMode !== "festivals-page") return;
      var nowMs = Date.now();
      var utcEl = document.getElementById("festUtcClock");
      if (utcEl) {
        var d = new Date(nowMs);
        utcEl.textContent = String(d.getUTCHours()).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0") + ":" + String(d.getUTCSeconds()).padStart(2, "0") + " UTC";
      }
      var cdEls = document.querySelectorAll("[data-fest-cd-target]");
      for (var i = 0; cdEls.length > i; i += 1) {
        var el = cdEls[i];
        var targetMs = Number(el.getAttribute("data-fest-cd-target") || 0);
        var mode = el.getAttribute("data-fest-cd-mode") || "end";
        var rem = targetMs - nowMs;
        if (0 >= rem) {
          el.textContent = mode === "end" ? "Ending / Ended" : "Starting Now!";
        } else {
          el.textContent = (mode === "end" ? "Ends in " : "Starts in ") + formatFestCountdownLong(rem);
        }
      }
    }

