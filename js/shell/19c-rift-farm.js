    var RIFT_WEEK_ANCHOR_MS = Date.UTC(2023, 10, 6);
    var RIFT_ROTATION = [
      ["Straits of Devastation", "Elon Riverlands", "Domain of Istan"],
      ["Sparkfly Fen", "Tangled Depths", "Sandswept Isles"],
      ["Bloodtide Coast", "Lake Doric", "Domain of Vabbi"],
      ["Frostgorge Sound", "Ember Bay", "Seitung Province"],
      ["Iron Marches", "Verdant Brink", "Bitterfrost Frontier"],
      ["Mount Maelstrom", "Jahai Bluffs", "New Kaineng"],
      ["Malchor's Leap", "Bloodstone Fen", "Desert Highlands"],
      ["Fireheart Rise", "Dry Top", "Auric Basin"],
      ["Cursed Shore", "Southsun Cove", "Crystal Oasis"],
      ["Mount Maelstrom", "Lake Doric", "Domain of Vabbi"],
      ["Timberline Falls", "Thunderhead Peaks", "Echovald Wilds"]
    ];
    var RIFT_CORE_TRACK_MAPS = [
      "Straits of Devastation", "Sparkfly Fen", "Bloodtide Coast", "Frostgorge Sound",
      "Iron Marches", "Mount Maelstrom", "Malchor's Leap", "Fireheart Rise",
      "Cursed Shore", "Timberline Falls"
    ];
    var RIFT_KARMIC_RETRIBUTION_MAPS = {
      "Domain of Istan": "Season 4", "Sandswept Isles": "Season 4", "Domain of Kourna": "Season 4",
      "Jahai Bluffs": "Season 4", "Thunderhead Peaks": "Season 4", "Dragonfall": "Season 4",
      "Ember Bay": "Season 3", "Bitterfrost Frontier": "Season 3", "Siren's Landing": "Season 3"
    };

    function getRiftWeekStart(nowMs) {
      return RIFT_WEEK_ANCHOR_MS + Math.floor((nowMs - RIFT_WEEK_ANCHOR_MS) / WEEK_MS) * WEEK_MS;
    }

    function getRiftWeekNumber(nowMs) {
      var weeks = Math.floor((nowMs - RIFT_WEEK_ANCHOR_MS) / WEEK_MS);
      return ((weeks % 11 + 11) % 11) + 1;
    }

    function riftOverlapForMap(map, mbrpWeek, ranked, slotIndex) {
      var track = (state.mbrp.weeks[mbrpWeek] || []).find(function (entry) { return entry.zone === map; });
      var zone = ranked.find(function (entry) { return entry.zone === map; });
      var slot = "MAP " + escapeHtml(String(slotIndex + 1));
      var karmaBadge = Object.prototype.hasOwnProperty.call(RIFT_KARMIC_RETRIBUTION_MAPS, map)
        ? " \x3cspan class='badge badge-ok'>KARMA MAP · LW " + escapeHtml(RIFT_KARMIC_RETRIBUTION_MAPS[map]) + " · " + slot + "\x3c/span>" : "";
      var slotBadge = karmaBadge || " \x3cspan class='badge'>" + slot + "\x3c/span>";
      if (!track || !zone) {
        return "\x3cspan class='sub'>" + (RIFT_CORE_TRACK_MAPS.indexOf(map) === -1 ? "No Pact Scout track" : "Track unavailable — refresh map rewards") + "\x3c/span>" + slotBadge;
      }
      var flags = { bauble: 0 };
      (track.items || []).forEach(function (item) {
        var name = String(item.name || "");
        if (/shiny bauble/i.test(name)) flags.bauble += Number(item.qty) || 0;
      });
      return "\x3cspan>" + escapeHtml(formatGold(zone.totalCopper)) + " / 40 mats net\x3c/span>" +
        (zone.unresolvedItemsCount ? " \x3cspan class='sub'>(some item IDs unresolved)\x3c/span>" : "") +
        (flags.bauble ? " \x3cspan class='badge badge-ok'>BAUBLE x RIFT · " + escapeHtml(String(flags.bauble)) + "\x3c/span>" : "") +
        slotBadge +
        (!flags.bauble && !karmaBadge ? " \x3cspan class='sub'>No flagged reward\x3c/span>" : "");
    }

    function renderRiftOverlapPeriod(start, end, maps) {
      var mbrpWeek = getCurrentMbrpWeekNumber(start);
      var ranked = computeRankedZonesForWeek(mbrpWeek, state.mbrp.priceMode);
      var label = new Date(start).toISOString().slice(0, 16).replace("T", " ") + " – " +
        new Date(end).toISOString().slice(0, 16).replace("T", " ") + " UTC";
      return "\x3cdiv class='tele-tile' style='min-width:0'>" +
        "\x3cdiv class='tele-label'>" + escapeHtml(label) + " · Map rewards week " + escapeHtml(String(mbrpWeek)) + "\x3c/div>" +
        maps.map(function (map, index) {
          return "\x3cdiv style='margin-top:6px;overflow-wrap:anywhere'>\x3cstrong>" + escapeHtml(map) + "\x3c/strong>: " + riftOverlapForMap(map, mbrpWeek, ranked, index) + "\x3c/div>";
        }).join("") + "\x3c/div>";
    }

    function renderRiftOverlapWeek(start, nowMs) {
      var maps = RIFT_ROTATION[getRiftWeekNumber(start) - 1];
      var end = start + WEEK_MS;
      var activeStart = Math.max(start, nowMs);
      var thursday = start + (3 * 24 + 20) * 60 * 60 * 1000;
      var periods = "";
      if (activeStart < thursday) periods += renderRiftOverlapPeriod(activeStart, thursday, maps);
      periods += renderRiftOverlapPeriod(Math.max(activeStart, thursday), end, maps);
      return periods;
    }

    function renderPsnaRiftSubTab() {
      var now = Date.now();
      var start = getRiftWeekStart(now);
      var week = getRiftWeekNumber(now);
      var nextWeek = getRiftWeekNumber(start + WEEK_MS);
      var countdown = formatMbrpRotationCountdown(start + WEEK_MS - now);
      var html = "\x3cdiv class='psna-kpi-grid'>" +
        "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>This week · " + escapeHtml(String(week)) + " / 11\x3c/div>\x3cdiv class='tele-val'>" + escapeHtml(RIFT_ROTATION[week - 1].join(" / ")) + "\x3c/div>\x3cdiv class='tele-sub'>Rotates Monday 00:00 UTC in \x3cstrong id='psnaRiftCountdown' data-rift-week='" + escapeHtml(String(week)) + "' data-mbrp-week='" + escapeHtml(String(getCurrentMbrpWeekNumber(now))) + "'>" + escapeHtml(countdown) + "\x3c/strong>\x3c/div>\x3c/div>" +
        "\x3cdiv class='tele-tile'>\x3cdiv class='tele-label'>Next week · " + escapeHtml(String(nextWeek)) + " / 11\x3c/div>\x3cdiv class='tele-val'>" + escapeHtml(RIFT_ROTATION[nextWeek - 1].join(" / ")) + "\x3c/div>\x3c/div>\x3c/div>" +
        "\x3cdiv class='sub'>Always available: Kryptis — " + escapeHtml("Skywatch Archipelago, Amnytas, Inner Nayos") + "; Titanspawn — " + escapeHtml("Lowland Shore, Janthir Syntri, Mistburned Barrens, Bava Nisos") + "; Castora — " + escapeHtml("Shipwreck Strand, Starlit Weald, Eternity's Garden, Leyspring Hollows") + ".\x3c/div>" +
        "\x3ch3>Rift tiers \x3cspan class='sub'>(per wiki)\x3c/span>\x3c/h3>" +
        "\x3cdiv class='sub'>Each rift map has one rift per tier. The pre-event awards 3–7 Fine Rift Essence. The boss awards 3–7 of its tier's essence without Rift Mastery, 6–14 with it; using a motivation awards 25–42, or 42–55 with Essence Extractor.\x3c/div>" +
        "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>\x3cth>Tier\x3c/th>\x3cth>Boss / group\x3c/th>\x3cth>Boss essence\x3c/th>\x3cth>Motivation to open\x3c/th>\x3c/tr>\x3c/thead>\x3ctbody>" +
        "\x3ctr>\x3ctd>T1\x3c/td>\x3ctd>Elite · solo-friendly\x3c/td>\x3ctd>Fine\x3c/td>\x3ctd>None\x3c/td>\x3c/tr>" +
        "\x3ctr>\x3ctd>T2\x3c/td>\x3ctd>Champion · group\x3c/td>\x3ctd>Masterwork\x3c/td>\x3ctd>1 Masterwork\x3c/td>\x3c/tr>" +
        "\x3ctr>\x3ctd>T3\x3c/td>\x3ctd>Champion · group\x3c/td>\x3ctd>Rare\x3c/td>\x3ctd>1 Rare\x3c/td>\x3c/tr>\x3c/tbody>\x3c/table>\x3c/div>" +
        "\x3ch3>Overcharged Rifts \x3cspan class='sub'>(per wiki)\x3c/span>\x3c/h3>" +
        "\x3cdiv class='sub'>Requires Visions of Eternity: Overcharged Rifts mastery in Castora, or Overcharge Tyria mastery elsewhere. Every participant receives an Overcharged Rift Extraction Scrap (5–15 Fine essence). Players who contribute a motivation to overcharge receive the tier's Overcharged Rift Extraction and the normal motivation reward; using a motivation only to open the boss does not grant the overcharge reward.\x3c/div>" +
        "\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>\x3cth>Tier\x3c/th>\x3cth>Motivations total\x3c/th>\x3cth>Extraction essence (approximately)\x3c/th>\x3c/tr>\x3c/thead>\x3ctbody>" +
        "\x3ctr>\x3ctd>T1\x3c/td>\x3ctd>1 Fine (overcharge)\x3c/td>\x3ctd>20 Masterwork\x3c/td>\x3c/tr>" +
        "\x3ctr>\x3ctd>T2\x3c/td>\x3ctd>4 Masterwork (1 opener + 3 overcharge)\x3c/td>\x3ctd>20 Masterwork, 10 Rare\x3c/td>\x3c/tr>" +
        "\x3ctr>\x3ctd>T3\x3c/td>\x3ctd>6 Rare (1 opener + 5 overcharge)\x3c/td>\x3ctd>20 Masterwork, 40 Rare\x3c/td>\x3c/tr>\x3c/tbody>\x3c/table>\x3c/div>" +
        "\x3cdiv class='sub'>Weekly achievements award Rift Extractions: each contains two drops of 4–8 Fine, Masterwork or Rare essence, per wiki.\x3c/div>" +
        "\x3ch3>Rift + map reward overlap\x3c/h3>\x3cdiv class='sub'>KARMA MAP = Karmic Retribution can be unlocked there (Volatile Magic vendor; Season 4 tier 3 drops 50/100/200 karma consumables, per wiki). The Shiny Bauble flag is still checked live against Map Bonus tracks.\x3c/div>" +
        "\x3cdiv class='sub'>Rifts reset Monday 00:00 UTC; Core Tyria map rewards reset Thursday 20:00 UTC. Each rift week therefore overlaps two map-reward weeks. Net profit uses the selected Map Bonus Profit price mode and available prices for 40 materials; incomplete prices can understate it.\x3c/div>";

      if (!state.mbrp.weeks) {
        html += "\x3cdiv class='attach-banner'>\x3cspan class='sub'>" + escapeHtml(state.mbrp.error || "Sync map rewards to see live overlap and profit.") + "\x3c/span>\x3cbutton type='button' class='btn btn-gold' data-action='sync-mbrp'>" + (state.mbrp.loading ? "Syncing..." : "Sync Map Bonus Profit") + "\x3c/button>\x3c/div>";
      } else {
        html += "\x3ch4>This week\x3c/h4>" + renderRiftOverlapWeek(start, now) +
          "\x3ch4>Next week\x3c/h4>" + renderRiftOverlapWeek(start + WEEK_MS, now) +
          "\x3ch4>Next 11 rift weeks (including this week)\x3c/h4>\x3cdiv class='psna-kpi-grid'>";
        for (var i = 0; i < 11; i += 1) {
          var future = start + i * WEEK_MS;
          html += "\x3cdiv style='min-width:0'>\x3cstrong>Week " + escapeHtml(String(getRiftWeekNumber(future))) + " · " + escapeHtml(new Date(future).toISOString().slice(0, 10)) + "\x3c/strong>" + renderRiftOverlapWeek(future, now) + "\x3c/div>";
        }
        html += "\x3c/div>";
      }

      html += "\x3ch3>11-week rotation \x3cspan class='sub'>(per wiki)\x3c/span>\x3c/h3>\x3cdiv class='table-wrap'>\x3ctable>\x3cthead>\x3ctr>\x3cth>Week\x3c/th>\x3cth>Map 1\x3c/th>\x3cth>Map 2\x3c/th>\x3cth>Map 3\x3c/th>\x3c/tr>\x3c/thead>\x3ctbody>" +
        RIFT_ROTATION.map(function (maps, index) {
          return "\x3ctr" + (index + 1 === week ? " class='psna-row-active'" : "") + ">\x3ctd>" + escapeHtml(String(index + 1)) + (index + 1 === week ? " · NOW" : "") + "\x3c/td>" +
            maps.map(function (map) { return "\x3ctd>" + escapeHtml(map) + "\x3c/td>"; }).join("") + "\x3c/tr>";
        }).join("") + "\x3c/tbody>\x3c/table>\x3c/div>" +
        "\x3cdiv class='sub'>Week 10 follows the wiki's published table, which repeats Lake Doric and Domain of Vabbi from week 3; whether that is a typo is unconfirmed.\x3c/div>" +
        "\x3cdiv class='sub'>Sources: " +
        [["Weekly Rift Hunting", "Weekly_Rift_Hunting"], ["Rotation template", "Template:Weekly_Rift_Hunting"], ["Rift Hunting", "Rift_Hunting"], ["Rift essence", "Rift_essence"], ["Overcharged Rifts", "Overcharged_Rifts"], ["Rift Extraction", "Rift_Extraction"], ["Bauble overlap", "Weekly_Rift_Hunting/Map_bonus_reward"]].map(function (link) {
          return "\x3ca href='https://wiki.guildwars2.com/wiki/" + escapeHtml(link[1]) + "' target='_blank' rel='noopener noreferrer'>" + escapeHtml(link[0]) + "\x3c/a>";
        }).join(" · ") + "\x3c/div>";
      return html;
    }
