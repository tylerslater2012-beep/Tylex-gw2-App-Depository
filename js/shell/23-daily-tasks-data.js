/* ============================================================================
   Tylex' GW2 App Depository - shell part 23 of 44: daily-tasks-data
   Daily Tasks: festival mapping and the default task groups.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 11195-11677.
   ============================================================================ */
    /* Map Daily Task festival categories to live Festivals & Events calendar entries */
    var FESTIVAL_CATEGORY_KEYWORDS = {
      "Halloween Daily": ["halloween", "shadow of the mad king"],
      "Daily Lunar New Year": ["lunar new year"],
      "Daily Dragon Bash": ["dragon bash"],
      "Wintersday Daily": ["wintersday"],
      "Daily Festival of the Four Winds": ["four winds", "zephyr", "boss blitz"],
      "Daily Super Adventure Festival": ["super adventure"]
    };

    function isFestivalDailyGroup(catName) {
      return Object.prototype.hasOwnProperty.call(FESTIVAL_CATEGORY_KEYWORDS, String(catName || ""));
    }

    function getActiveFestivalMatchForGroup(catName) {
      var kws = FESTIVAL_CATEGORY_KEYWORDS[String(catName || "")];
      if (!kws) return null;
      var evList = (state.festivals && Array.isArray(state.festivals.events)) ? state.festivals.events : [];
      var nowMs = Date.now();
      for (var i = 0; evList.length > i; i += 1) {
        var ev = evList[i];
        if (!ev || !ev.name) continue;
        var isLive = (ev.statusKind === "active") || (ev.startMs && ev.endMs && nowMs >= Number(ev.startMs) && Number(ev.endMs) >= nowMs);
        if (!isLive) continue;
        var hay = (String(ev.name || "") + " " + String(ev.category || "") + " " + String(ev.summary || "")).toLowerCase();
        for (var k = 0; kws.length > k; k += 1) {
          if (hay.indexOf(kws[k]) !== -1) return ev;
        }
      }
      return null;
    }

    function getDailyCategoryDescription(catName) {
      var map = {
        "Custom Dailies": "Your personal daily checklist items. Create items in To Do List or track custom daily routines that reset at 00:00 UTC.",
        "Daily Living World Season 3": "Draconis Mons daily achievements and rewards — complete events, dive into the boiling sea bucket, gather fire orchids, and defeat the lava wurm or Inquest power suit.",
        "Crafting": "Daily craftable items, refined materials, and time-gated components. Expand any item to inspect crafting disciplines, steps, and live Trading Post material costs.",
        "Merchants": "Daily vendor rotations and limited stock — Pact Supply Network Agents (08:00 UTC location flip / 00:00 UTC stock reset), Guild Commendation traders, Mystic Clovers, Fractal keys, and Provisioner Tokens.",
        "Daily Siren's Landing": "Siren's Landing daily gathering and reliquary objectives — harvest Orrian Oysters, open hidden/waterlogged chests, and reclaim god reliquaries.",
        "Daily Bitterfrost Frontier": "Bitterfrost Frontier daily farm and hearts — gather Fresh Winterberries and complete regional events/hearts.",
        "Halloween Daily": "Shadow of the Mad King festival dailies — active during Halloween (auto-hidden when inactive based on Festivals & Events sync).",
        "Daily Lunar New Year": "Lunar New Year festival dailies in Divinity's Reach and Tyria — active during Lunar New Year (auto-hidden when inactive based on Festivals & Events sync).",
        "Daily Dragon Bash": "Dragon Bash festival dailies in Hoelbrak and across Tyria — active during Dragon Bash (auto-hidden when inactive based on Festivals & Events sync).",
        "Daily Raid Bounties": "Weekly/daily raid bounty boss encounters — Cairn, Keep Construct, Kaineng Overlook, and Dhuum.",
        "Treasure Mushrooms": "Daily Treasure Mushroom spawns across Heart of Thorns and Living World Season 3 maps (Verdant Brink, Auric Basin, Tangled Depths, Dragon's Stand, Bloodstone Fen, Draconis Mons).",
        "Daily Blood in the Water": "Blood in the Water (Living World Season 3 Episode 3) daily content and map objectives.",
        "Wizard's Vault Dailies": "Daily Wizard's Vault objectives and Astral Acclaim rewards across PvE, WvW, and PvP tracks.",
        "Daily Living World Season 4": "Thunderhead Peaks daily objectives — Branded Masses, Branded slaying, adventures, and Dwarven Catacombs plates.",
        "Converters": "Daily item and currency converters (Mawdrey II, Star of Gratitude, Princess, Herta, Sentient/Ley-Energy/Karmic converters, Fractal Reliquary, and more).",
        "Activities": "Daily festival/open-world activities and roller beetle racing adventures.",
        "Daily Draconis Mons": "Draconis Mons map dailies — Primordial Orchids, NPC tasks, and Legendary Destroyers / Greater Wardbough / Lava Wurm.",
        "Daily Lake Doric": "Lake Doric map dailies — Jade Fragments, frontline defense, White Mantle disruption, and local NPC tasks.",
        "Wintersday Daily": "Wintersday festival dailies in Divinity's Reach — active during Wintersday (auto-hidden when inactive based on Festivals & Events sync).",
        "Daily Festival of the Four Winds": "Festival of the Four Winds dailies — active during Four Winds (auto-hidden when inactive based on Festivals & Events sync).",
        "Daily End of Dragons": "End of Dragons dailies across Cantha and Kryta — fishing, vistas, Purists, and Dragon's End events.",
        "Dungeons": "Core Tyria dungeon story and explorable paths across all 8 dungeons for daily/repeatable dungeon currency.",
        "Hero's Choice Chests": "Daily/weekly Hero's Choice Chests across expansion metas, convergences, and featured maps.",
        "Daily Fractals": "Daily Recommended scales, Tier 1–4 Fractals, and Challenge Motes in the Fractals of the Mists.",
        "Worldbosses": "Scheduled World Bosses and Convergences across Tyria — check Event Timers for exact spawn windows and waypoint links.",
        "Gathering": "Permanent harvesting nodes, Guild Hall synthesis nodes, and Home Instance / Homestead nodes.",
        "Daily Bloodstone Fen": "Bloodstone Fen dailies — Bloodstone Crystals, Alari Doubleblade escort, Justiciar Hablion, Jade Constructs, and Unbound Guardian.",
        "Daily Ember Bay": "Ember Bay dailies — Petrified Stumps, NPC tasks, world/meta bosses, and Coalescence dispersals.",
        "Daily Domain of Istan": "Domain of Istan daily Sunspear Cache run and associated map rewards.",
        "Daily Super Adventure Festival": "Super Adventure Box dailies — active during Super Adventure Festival (auto-hidden when inactive based on Festivals & Events sync).",
        "Daily Roller Beetle Racing": "Daily Roller Beetle race achievements and laps across Tyria.",
        "Daily Icebrood Saga": "The Icebrood Saga dailies — Drizzlewood Coast Dominion/Speaker/Rescuer objectives and Cold War Strike.",
        "HoT Adventures": "Heart of Thorns adventures across Verdant Brink, Auric Basin, Tangled Depths, and Dragon's Stand.",
        "Jumping Puzzles": "Tyria jumping puzzles checklist — expand any puzzle for its map/guide link and walkthrough notes.",
        "Daily Secrets of the Obscure": "Secrets of the Obscure daily zones and meta/rift objectives across Skywatch Archipelago, Amnytas, and Inner Nayos.",
        "Daily Janthir Wilds": "Janthir Wilds daily zones, homestead/warclaw activities, and Janthir Syntri / Lowland Shore objectives.",
        "Daily Visions of Eternity": "Visions of Eternity daily Castora region zones and objectives — Shipwreck Strand, Starlit Weald, Eternity's Garden, and Leyspring Hollows."
      };
      return map[catName] || ("Daily checklist tasks for " + catName + " — click any item to expand obtain details, Wiki guide, and material costs.");
    }

    function buildDefaultGw2EfficiencyDailyGroups() {
      var groups = [
        { cat: "Custom Dailies", items: [] },
        {
          cat: "Daily Living World Season 3",
          items: [
            { title: "Daily Draconis Mons Event Completer", method: "Complete four dynamic events in Draconis Mons (such as Heatstone/Destroyer/scouting events) to claim the daily Draconis Mons achievement.", wikiTitle: "Daily_Draconis_Mons_Event_Completer" },
            { title: "Daily Draconis Mons Volcanic Diver", method: "Pick up the diving goggles near the Gate of Fire in Draconis Mons and dive cleanly into the floating bucket in the boiling sea.", wikiTitle: "Daily_Draconis_Mons_Volcanic_Diver" },
            { title: "Daily Draconis Mons Fire Orchid Posy", method: "Gather 5 Fire Orchid nodes around Draconis Mons (requires gliding/thermal/oakheart mastery to reach elevated ledges).", wikiTitle: "Daily_Draconis_Mons_Fire_Orchid_Posy", itemId: 80005 },
            { title: "Daily Draconis Mons Wurm Boss or Power Suit Boss", method: "Defeat either the Bloodstone-Charged Lava Wurm or the Inquest Power Suit meta/boss encounter in Draconis Mons.", wikiTitle: "Daily_Draconis_Mons_Wurm_Boss_or_Power_Suit_Boss" }
          ]
        },
        {
          cat: "Crafting",
          items: [
            { title: "Grow Lamp", method: "Craft via Jeweler using refined materials and components. Click to inspect recipe steps and live Trading Post material costs.", wikiTitle: "Grow_Lamp", itemId: 96654 },
            { title: "Clay Pot", method: "Craft via Artificer. Click to inspect crafting recipe details and live Trading Post material costs.", wikiTitle: "Clay_Pot", itemId: 96574 },
            { title: "Heat Stone", method: "Craft via Armorsmith, Leatherworker, or Tailor. Used in Draconis Mons thermal environments and crafting.", wikiTitle: "Heat_Stone", itemId: 86862 },
            { title: "Dragon Hatchling Doll Hide", method: "Craft via Leatherworker. Expand to view recipe components, owned stock, and Trading Post buy cost.", wikiTitle: "Dragon_Hatchling_Doll_Hide", itemId: 96712 },
            { title: "Dragon Hatchling Doll Adornments", method: "Craft via Jeweler. Expand to inspect materials and live Trading Post costs.", wikiTitle: "Dragon_Hatchling_Doll_Adornments", itemId: 96639 },
            { title: "Charged Quartz Crystal", method: "Channel 25 Quartz Crystals at a Place of Power (account-bound, limited to 1 per account per daily reset).", wikiTitle: "Charged_Quartz_Crystal", itemId: 43773 },
            { title: "Dragon Hatchling Doll Frame", method: "Craft via Huntsman. Expand to inspect materials and live Trading Post costs.", wikiTitle: "Dragon_Hatchling_Doll_Frame", itemId: 96686 },
            { title: "Plate of Piquant Plant Food", method: "Craft via Chef using cooking ingredients and spices. Expand for ingredient and TP breakdown.", wikiTitle: "Plate_of_Piquant_Plant_Food", itemId: 86985 },
            { title: "Plate of Meaty Plant Food", method: "Craft via Huntsman / Chef. Expand for ingredient counts and live Trading Post costs.", wikiTitle: "Plate_of_Meaty_Plant_Food", itemId: 86874 },
            { title: "Lump of Mithrillium", method: "Time-gated daily refinement (1 per day per account) across Armorsmith, Artificer, Huntsman, Leatherworker, Tailor, Weaponsmith, or Jeweler.", wikiTitle: "Lump_of_Mithrillium", itemId: 46745 },
            { title: "Vial of Maize Balm", method: "Craft via Artificer. Expand to inspect recipe requirements and live Trading Post costs.", wikiTitle: "Vial_of_Maize_Balm", itemId: 86670 },
            { title: "Spool of Silk Weaving Thread", method: "Craft via Tailor, Leatherworker, or Armorsmith. Expand for material & TP pricing details.", wikiTitle: "Spool_of_Silk_Weaving_Thread", itemId: 19790 },
            { title: "Glob of Elder Spirit Residue", method: "Time-gated daily refinement (1 per day per account) via Artificer, Huntsman, or Weaponsmith for ascended/legendary crafting.", wikiTitle: "Glob_of_Elder_Spirit_Residue", itemId: 46744 },
            { title: "Dragon Hatchling Doll Eye", method: "Craft via Artificer. Expand to inspect recipe components and live Trading Post costs.", wikiTitle: "Dragon_Hatchling_Doll_Eye", itemId: 96575 },
            { title: "Gossamer Stuffing", method: "Craft via Tailor. Expand to inspect recipe components and live Trading Post costs.", wikiTitle: "Gossamer_Stuffing", itemId: 19791 },
            { title: "Spool of Thick Elonian Cord", method: "Craft via Huntsman, Leatherworker, Tailor, Armorsmith, Artificer, or Weaponsmith.", wikiTitle: "Spool_of_Thick_Elonian_Cord", itemId: 86882 }
          ]
        },
        {
          cat: "Merchants",
          items: [
            { title: "Pact Agents", method: "Six Pact Supply Network Agents rotate locations at 08:00 UTC and reset daily stock/recipes at 00:00 UTC (5,250 Karma per Pact Scout's Mapping Material).", wikiTitle: "Pact_Supply_Network_Agent", itemId: 72500 },
            { title: "Guild Trader", method: "Exchange Guild Commendations with the Guild Trader for daily rotating stock and items.", wikiTitle: "Guild_Commendation" },
            { title: "Mystic Clovers", method: "Acquire Mystic Clovers via daily Wizard's Vault rewards, fractal/strike vendors, or Mystic Forge conversions.", wikiTitle: "Mystic_Clover", itemId: 19675 },
            { title: "Discounted Fractal Encryption Keys", method: "Purchase discounted Fractal Encryption Keys from fractal vendors daily before buying full-price keys.", wikiTitle: "Fractal_Encryption_Key", itemId: 73248 },
            { title: "Quartermaster Natomi", method: "Trade qualifying crafted items with Quartermaster Natomi (and other Provisioners) for daily Provisioner Tokens.", wikiTitle: "Quartermaster_Natomi", itemId: 79279 }
          ]
        },
        {
          cat: "Daily Siren's Landing",
          items: [
            { title: "Orrian Oyster Gathering", method: "Gather Orrian Oysters underwater and along shorelines in Siren's Landing.", wikiTitle: "Orrian_Oyster", itemId: 81739 },
            { title: "Hidden Reliquary Chests", method: "Locate and open hidden reliquary chests scattered around Siren's Landing.", wikiTitle: "Siren%27s_Landing" },
            { title: "Waterlogged Chests", method: "Dive and open waterlogged chests in Siren's Landing.", wikiTitle: "Siren%27s_Landing" },
            { title: "Reclaim Melandru's Reliquary", method: "Complete Melandru's Reliquary event/objective in Siren's Landing.", wikiTitle: "Siren%27s_Landing" },
            { title: "Reclaim Grenth's Reliquary", method: "Complete Grenth's Reliquary event/objective in Siren's Landing.", wikiTitle: "Siren%27s_Landing" },
            { title: "Reclaim Dwayna's Reliquary", method: "Complete Dwayna's Reliquary event/objective in Siren's Landing.", wikiTitle: "Siren%27s_Landing" },
            { title: "Reclaim Balthazar's Reliquary", method: "Complete Balthazar's Reliquary event/objective in Siren's Landing.", wikiTitle: "Siren%27s_Landing" },
            { title: "Reclaim Lyssa's Reliquary", method: "Complete Lyssa's Reliquary event/objective in Siren's Landing.", wikiTitle: "Siren%27s_Landing" }
          ]
        },
        {
          cat: "Daily Bitterfrost Frontier",
          items: [
            { title: "Winterberry Bush Gathering", method: "Harvest Fresh Winterberry bushes across Bitterfrost Frontier (great source of Unbound Magic and Ascended trinkets).", wikiTitle: "Fresh_Winterberry", itemId: 79280 },
            { title: "Sun Warming - Keep the Grawl busy", method: "Complete the Sun Warming heart or event in Bitterfrost Frontier.", wikiTitle: "Bitterfrost_Frontier" },
            { title: "Farmer Simooba - Help the Quaggan Farmers", method: "Complete Farmer Simooba's heart/event assisting Quaggan farmers in Bitterfrost Frontier.", wikiTitle: "Bitterfrost_Frontier" },
            { title: "Woomulla - Help protect the endangered snow griffins", method: "Assist Woomulla in protecting snow griffins around Bitterfrost Frontier.", wikiTitle: "Bitterfrost_Frontier" },
            { title: "Svanir Seer - Disrupt the Svanir", method: "Disrupt Svanir forces and complete the associated Bitterfrost Frontier objective.", wikiTitle: "Bitterfrost_Frontier" }
          ]
        },
        {
          cat: "Halloween Daily",
          items: [
            "Candy Craver", "Grim Reaper of Grunts", "Jumping Mad", "Halloween Costume Brawl Champion",
            "Halloween Fright", "Tour of the Labyrinth", "Trick-or-Treat across Tyria",
            "Daily Bonus Rewards: Homestead Trick-or-Treating"
          ].map(function (t) { return { title: t, method: "Shadow of the Mad King (Halloween) daily achievement — " + t + ".", wikiTitle: "Halloween" }; })
        },
        {
          cat: "Daily Lunar New Year",
          items: [
            "A Sparkling Demonstration", "Dragon Ball Participant", "Finding Fortune", "Dragon Ball Boss",
            "Lunar Firestarter", "New Year's Fortune", "Blessing of the Celestials",
            "Lunar Homecoming: Metrica Province", "Tyria's New Year"
          ].map(function (t) { return { title: t, method: "Lunar New Year festival daily achievement — " + t + ".", wikiTitle: "Lunar_New_Year" }; })
        },
        {
          cat: "Daily Dragon Bash",
          items: [
            "Elder Taffy", "Dragon Basher", "Dragon Slapper", "Minion Masher", "Arena Gladiator",
            "Mount Master", "Daily Bonus Rewards: Hologram Stampede Gold",
            "Daily Bonus Rewards: Hologram Stampede Silver", "Daily Bonus Rewards: Hologram Stampede Bronze",
            "Daily Bonus Rewards: Piñata Smashing", "Worldwide Dragon Basher"
          ].map(function (t) { return { title: t, method: "Dragon Bash festival daily achievement — " + t + ".", wikiTitle: "Dragon_Bash" }; })
        },
        {
          cat: "Daily Raid Bounties",
          items: ["Raid Bounty: Cairn", "Raid Bounty: Keep Construct", "Raid Bounty: Kaineng Overlook", "Raid Bounty: Dhuum"].map(function (t) {
            return { title: t, method: "Defeat the featured raid encounter for " + t + " (normal or challenge mode).", wikiTitle: "Raid" };
          })
        },
        {
          cat: "Treasure Mushrooms",
          items: [
            "Verdant Brink", "Auric Basin", "Tangled Depths", "Dragon's Stand: Northern",
            "Dragon's Stand: Central", "Dragon's Stand: Southern", "Bloodstone Fen", "Draconis Mons"
          ].map(function (t) { return { title: t, method: "Locate and defeat the Treasure Mushroom in " + t + " for bonus loot and achievement progress.", wikiTitle: "Treasure_Mushroom" }; })
        },
        {
          cat: "Daily Blood in the Water",
          items: [{ title: "Daily Blood in the Water", method: "Complete Blood in the Water (Siren's Landing / LWS3 Ep3) daily objectives.", wikiTitle: "Blood_in_the_Water" }]
        },
        {
          cat: "Wizard's Vault Dailies",
          items: [
            { title: "Wizard's Vault: Daily Completionist", method: "Complete your daily Wizard's Vault objectives and claim the daily Astral Acclaim completion bonus.", wikiTitle: "Wizard%27s_Vault" },
            { title: "Defeat 3 Enemy Invaders in World vs. World", method: "WvW Track • 10 Astral Acclaim — Defeat 3 opposing player invaders in World vs. World.", wikiTitle: "Wizard%27s_Vault" },
            { title: "Earn 200 WvW Experience", method: "WvW Track • 10 Astral Acclaim — Earn 200 WXP in World vs. World.", wikiTitle: "Wizard%27s_Vault" },
            { title: "Defeat 1 Enemy Supply Caravan in World vs. World", method: "WvW Track • 10 Astral Acclaim — Escort or intercept/defeat an enemy dolyak supply caravan in WvW.", wikiTitle: "Wizard%27s_Vault" },
            { title: "Defeat 5 Enemy Guards in World vs. World", method: "WvW Track • 10 Astral Acclaim — Defeat 5 enemy guards in World vs. World.", wikiTitle: "Wizard%27s_Vault" },
            { title: "Log In", method: "PvE Track • 5 Astral Acclaim — Log in to Guild Wars 2 and claim your daily login objective.", wikiTitle: "Wizard%27s_Vault" }
          ]
        },
        {
          cat: "Daily Living World Season 4",
          items: [
            "Daily Thunderhead Peaks Branded Masses Collector", "Daily Thunderhead Peaks Branded Slayer",
            "Daily Thunderhead Peaks Adventurer", "Daily Thunderhead Peaks Tomb Raider"
          ].map(function (t) { return { title: t, method: "Living World Season 4 (Thunderhead Peaks) daily — " + t + ".", wikiTitle: "Thunderhead_Peaks" }; })
        },
        {
          cat: "Converters",
          items: [
            { title: "Mawdrey II", method: "Feed Bloodstone Dust to Mawdrey II for daily bags and materials.", wikiTitle: "Mawdrey_II", itemId: 66524 },
            { title: "Star of Gratitude", method: "Feed Empyreal Fragments to Star of Gratitude for daily rewards.", wikiTitle: "Star_of_Gratitude", itemId: 79221 },
            { title: "Princess", method: "Feed Dragonite Ore to Princess for daily items and loot.", wikiTitle: "Princess", itemId: 68454 },
            { title: "Herta", method: "Feed Bloodstone Dust, Dragonite Ore, or Empyreal Fragments to Herta for daily conversion rewards.", wikiTitle: "Herta", itemId: 79752 },
            { title: "Sentient Anomaly", wikiTitle: "Sentient_Anomaly" }, { title: "Sentient Aberration", wikiTitle: "Sentient_Aberration" },
            { title: "Sentient Oddity", wikiTitle: "Sentient_Oddity" }, { title: "Sentient Singularity", wikiTitle: "Sentient_Singularity" },
            { title: "Gleam of Sentience", wikiTitle: "Gleam_of_Sentience" }, { title: "Ley-Energy Matter Converter", wikiTitle: "Ley-Energy_Matter_Converter" },
            { title: "Karmic Converter", wikiTitle: "Karmic_Converter" }, { title: "Fractal Reliquary", wikiTitle: "Fractal_Reliquary" },
            { title: "Memory Gobbler", wikiTitle: "Memory_Gobbler" }, { title: "Shards of Glory Converter", wikiTitle: "Shards_of_Glory_Converter" },
            { title: "Volatile Singularity", wikiTitle: "Volatile_Singularity" }
          ].map(function (c) { return Object.assign({ method: "Daily item/currency converter — open converter item in inventory or homestead for daily rolls." }, c); })
        },
        {
          cat: "Activities",
          items: [{ title: "Roller Beetle Racing Adventures", method: "Complete Roller Beetle racing adventures for daily/weekly rewards and mastery/time-trial progress.", wikiTitle: "Roller_beetle_racing" }]
        },
        {
          cat: "Daily Draconis Mons",
          items: [
            { title: "Primordial Orchid Gathering", wikiTitle: "Primordial_Orchid", itemId: 80161 },
            { title: "Z.O.X - Assist the ancient golems", wikiTitle: "Draconis_Mons" },
            { title: "Escaped Prisoner Arissea - Help the prisoners", wikiTitle: "Draconis_Mons" },
            { title: "Mark I Golemite - Infiltrate the Inquest", wikiTitle: "Draconis_Mons" },
            { title: "Tactician Tunelle - Help the scouting party", wikiTitle: "Draconis_Mons" },
            { title: "Defeat the Legendary Destroyer Aestus", wikiTitle: "Destroyer_Aestus" },
            { title: "Defeat the Legendary Destroyer Ignis", wikiTitle: "Destroyer_Ignis" },
            { title: "Defeat the Greater Wardbough", wikiTitle: "Greater_Wardbough" },
            { title: "Defeat the Bloodstone-Charged Lava Wurm", wikiTitle: "Bloodstone-Charged_Lava_Wurm" }
          ].map(function (d) { return Object.assign({ method: "Draconis Mons daily objective — " + d.title + "." }, d); })
        },
        {
          cat: "Daily Lake Doric",
          items: [
            { title: "Jade Fragment Gathering", wikiTitle: "Jade_Fragment", itemId: 80455 },
            { title: "Lieutenant Bran - Aid the frontline defence", wikiTitle: "Lake_Doric" },
            { title: "Exemplar Ylan - Disrupt White Mantle forces", wikiTitle: "Lake_Doric" },
            { title: "Noran - Help Noran around the Harvest Cascades", wikiTitle: "Lake_Doric" },
            { title: "Cin Fursarai - Help Cin around the Lakeside Bazaar", wikiTitle: "Lake_Doric" },
            { title: "Elder Vern - Restore normalcy in New Loamhurst", wikiTitle: "Lake_Doric" },
            { title: "Baron Jon Xander - Help restore life to Saidra's Haven", wikiTitle: "Lake_Doric" }
          ].map(function (l) { return Object.assign({ method: "Lake Doric daily objective — " + l.title + "." }, l); })
        },
        {
          cat: "Wintersday Daily",
          items: [
            "That Wintersday Ring", "Spreading Wintersday Joy", "Yay, Wintersday Presents!", "Donation Drive",
            "Snowball Mayhem", "Wintersday Cheer", "Daily Bonus Rewards: Winter Wonderland",
            "Daily Bonus Rewards: Bell Choir", "Daily Bonus Rewards: Snowfall Sprint Race",
            "Daily Bonus Rewards: Toypocalypse", "Daily Bonus Rewards: Snowball Mayhem",
            "Daily Bonus Rewards: Infinirarium and Secret Lair", "Sharing the Wintersday Cheer"
          ].map(function (t) { return { title: t, method: "Wintersday festival daily achievement — " + t + ".", wikiTitle: "Wintersday" }; })
        },
        {
          cat: "Daily Festival of the Four Winds",
          items: [
            "Kite Chaser", "Four Winds Zephyr", "Banisher of Legends", "Watchknight Wrecker",
            "Faster than Four Winds", "Daily Bonus Rewards: Boss Blitz", "Traveler of Four Winds"
          ].map(function (t) { return { title: t, method: "Festival of the Four Winds daily — " + t + ".", wikiTitle: "Festival_of_the_Four_Winds" }; })
        },
        {
          cat: "Daily End of Dragons",
          items: [
            "Daily Kryta Fisher", "Daily End of Dragons Vista Viewer", "Wandering Cantha",
            "Daily New Kaineng Purist Slayer", "Daily Dragon's End Event Completer"
          ].map(function (t) { return { title: t, method: "End of Dragons / Cantha daily — " + t + ".", wikiTitle: "End_of_Dragons" }; })
        },
        {
          cat: "Dungeons",
          items: [
            "Story — Ascalonian Catacombs", "Hodgins — Ascalonian Catacombs", "Detha — Ascalonian Catacombs", "Tzark — Ascalonian Catacombs",
            "Story — Caudecus's Manor", "Asura — Caudecus's Manor", "Seraph — Caudecus's Manor", "Butler — Caudecus's Manor",
            "Story — Twilight Arbor", "Vevina (Forward) — Twilight Arbor", "Leurent (Up) — Twilight Arbor", "Aetherpath — Twilight Arbor",
            "Story — Sorrow's Embrace", "Fergg — Sorrow's Embrace", "Rasolov — Sorrow's Embrace", "Koptev — Sorrow's Embrace",
            "Story — Citadel of Flame", "Ferrah — Citadel of Flame", "Magg — Citadel of Flame", "Rhiannon — Citadel of Flame",
            "Story — Honor of the Waves", "Butcher — Honor of the Waves", "Plunderer — Honor of the Waves", "Zealot — Honor of the Waves",
            "Story — Crucible of Eternity", "Submarine — Crucible of Eternity", "Teleporter — Crucible of Eternity", "Front Door — Crucible of Eternity",
            "Story — The Ruined City of Arah", "Jotun — The Ruined City of Arah", "Mursaat — The Ruined City of Arah", "Forgotten — The Ruined City of Arah", "Seer — The Ruined City of Arah"
          ].map(function (t) { return { title: t, method: "Complete dungeon path (" + t + ") for dungeon currency and gold/reward track progress.", wikiTitle: "Dungeon" }; })
        },
        {
          cat: "Hero's Choice Chests",
          items: [
            "Verdant Brink: Hero's Choice Chest", "Auric Basin: Hero's Choice Chest", "Tangled Depths: Hero's Choice Chest",
            "Dragon's Stand: Hero's Choice Chest", "Crystal Oasis: Hero's Choice Chest", "Elon Riverlands: Hero's Choice Chest",
            "The Desolation: Hero's Choice Chest", "Domain of Vabbi: Hero's Choice Chest", "Seitung Province: Hero's Choice Chest",
            "New Kaineng City: Hero's Choice Chest", "Echovald Wilds: Hero's Choice Chest", "Dragon's End: Hero's Choice Chest",
            "Gyala Delve: Hero's Choice Chest", "Skywatch Archipelago: Hero's Choice Chest", "Amnytas: Hero's Choice Chest",
            "Inner Nayos: Hero's Choice Chest", "Convergence: Hero's Choice Chest", "Citadel of Zakiros: Hero's Choice Chest",
            "Janthir Syntri: Hero's Choice Chest", "Convergence: Mount Balrior Commander's Choice Chest",
            "Castora: Hero's Choice Chest (Hammerhart Rumble!)", "Castora: Hero's Choice Chest (Secrets of the Weald)",
            "Castora: Hero's Choice Chest (Shackles of the Ancients)", "Leyspring Hollows: Hero's Choice Chest",
            "Convergence: Nexus of Eternity Commander's Choice Chest"
          ].map(function (t) { return { title: t, method: "Earn " + t + " by completing the associated meta-event or convergence encounter.", wikiTitle: "Hero%27s_Choice_Chest" }; })
        },
        {
          cat: "Daily Fractals",
          items: [
            "Daily Recommended Fractal—Scale 1", "Daily Recommended Fractal—Scale 50", "Daily Recommended Fractal—Scale 70",
            "Daily Tier 1 Nightmare", "Daily Tier 1 Solid Ocean", "Daily Tier 1 Solitary Throne",
            "Daily Tier 2 Nightmare", "Daily Tier 2 Solid Ocean", "Daily Tier 2 Solitary Throne",
            "Daily Tier 3 Nightmare", "Daily Tier 3 Solid Ocean", "Daily Tier 3 Solitary Throne",
            "Daily Tier 4 Nightmare", "Daily Tier 4 Solid Ocean", "Daily Tier 4 Solitary Throne",
            "Nightmare Challenge Mote", "Shattered Observatory Challenge Mote", "Sunqua Peak Challenge Mote",
            "Silent Surf Challenge Mote", "Lonely Tower Challenge Mote", "Solitary Throne Challenge Mote"
          ].map(function (t) { return { title: t, method: "Complete " + t + " in the Fractals of the Mists for daily chests, encryptions, and relics.", wikiTitle: "Daily_Fractals" }; })
        },
        {
          cat: "Worldbosses",
          items: [
            "Ulgoth the Modniir", "Shadow Behemoth", "Inquest Golem Mark II", "Triple Trouble Wurm",
            "The Frozen Maw", "Ley-Line Anomaly (Iron Marches)", "Claw of Jormag", "Fire Elemental",
            "Dragonstorm", "Admiral Taidha Covington", "The Twisted Marionette", "Convergence: Mount Balrior",
            "Drakkar and Spirits of the Wild", "Jungle Wurm", "Death-Branded Shatterer", "Megadestroyer",
            "The Shatterer", "Convergence: Nexus of Eternity", "Ley-Line Anomaly (Gendarran Fields)",
            "Karka Queen", "Convergence: Outer Nayos", "Tequatl the Sunless", "Ley-Line Anomaly (Timberline Falls)",
            "Convergence: Outer Nayos (CM)", "Convergence: Mount Balrior (CM)", "Convergence: Nexus of Eternity (CM)"
          ].map(function (t) { return { title: t, method: "Defeat " + t + " during its scheduled spawn window (check Event Timers for exact times & waypoints).", wikiTitle: "World_boss" }; })
        },
        {
          cat: "Gathering",
          items: [
            "Permanent Nodes", "Guild Hall: No Synthesis Output Upgrade", "Guild Hall: Synthesis Output 1",
            "Guild Hall: Synthesis Output 2", "Guild Hall: Synthesis Output 3", "Guild Hall: Synthesis Output 4",
            "Home Instance", "Hidden Garden"
          ].map(function (t) { return { title: t, method: "Daily gathering objective — " + t + " (use glyph/tool boosts for bonus yields).", wikiTitle: "Gathering" }; })
        },
        {
          cat: "Daily Bloodstone Fen",
          items: [
            "Bloodstone Crystal Gathering", "Escort Alari Doubleblade on her quest for vengeance",
            "Defeat the spirit of Justiciar Hablion", "Defeat the Jade Constructs before they drain the bloodstone!",
            "Disperse the Unbound Guardian"
          ].map(function (t) { return { title: t, method: "Bloodstone Fen daily objective — " + t + ".", wikiTitle: "Bloodstone_Fen" }; })
        },
        {
          cat: "Daily Ember Bay",
          items: [
            "Petrified Stump Gathering", "Explorer Rakk - Investigate the Mursaat Fortress",
            "Scientist Vratt - Assist Scientist Vratt", "Research Assistant Ulaa - Assist the Asuran Researchers",
            "Vice Chief Hernandez - Win the favor of the circus", "Second-to-Last-Or-So Mate Bowz - Help the Skritt encampment",
            "Escort Skrilla", "Defeat Vermingus", "Defeat the Molten Dominator", "Defeat the Sloth Queen",
            "Dispersing of the Burning Grotto Coalescence", "Dispersing of the Osprey Pillars Coalescence",
            "Dispersing of the Lava Flats Coalescence"
          ].map(function (t) { return { title: t, method: "Ember Bay daily objective — " + t + ".", wikiTitle: "Ember_Bay" }; })
        },
        {
          cat: "Daily Domain of Istan",
          items: [{ title: "Sunspear Cache Run", method: "Open Sunspear Caches and run daily events in Domain of Istan.", wikiTitle: "Domain_of_Istan" }]
        },
        {
          cat: "Daily Super Adventure Festival",
          items: [
            "Environmental Science 201", "Interior Design 202", "Adventuring 203", "Locksmithing 101",
            "Course Work: Super Adventure Festival", "Ooze Transportation 202", "Extracurricular Adventures"
          ].map(function (t) { return { title: t, method: "Super Adventure Festival daily — " + t + ".", wikiTitle: "Super_Adventure_Festival" }; })
        },
        {
          cat: "Daily Roller Beetle Racing",
          items: [
            "Daily Racer: Lakeside Loop", "Daily Racer: Tropic Valley Raceway",
            "Daily Rolling Racer", "Daily Racer: Jormag's Fang"
          ].map(function (t) { return { title: t, method: "Roller Beetle racing daily — " + t + ".", wikiTitle: "Roller_beetle_racing" }; })
        },
        {
          cat: "Daily Icebrood Saga",
          items: [
            "Daily Drizzlewood Coast Dominion Hunter", "Daily Drizzlewood Coast Speaker Hunter",
            "Daily Cold War Strike", "Daily Drizzlewood Coast Rescuer"
          ].map(function (t) { return { title: t, method: "The Icebrood Saga daily — " + t + ".", wikiTitle: "The_Icebrood_Saga" }; })
        },
        {
          cat: "HoT Adventures",
          items: [
            "Salvage Pit", "Bugs in the Branches", "Shooting Gallery", "Tendril Torchers", "Flying Circus",
            "The Floor Is Lava?", "On Wings of Gold", "Sanctum Scramble", "Fallen Masks", "A Fungus Among Us",
            "Beetle Feast", "Drone Race", "Scrap Rifle Field Test", "Haywire Punch-o-Matic Battle", "The Ley-Line Run"
          ].map(function (t) { return { title: t, method: "Complete the " + t + " Heart of Thorns adventure for gold/silver/bronze chests and mastery/achievement progress.", wikiTitle: t.replace(/\s+/g, "_") }; })
        },
        {
          cat: "Jumping Puzzles",
          items: [
            "Loreclaw Expanse", "Crimson Plateau", "Branded Mine", "Behem Gauntlet", "Craze's Folly",
            "Chaos Crystal Cavern", "Pig Iron Quarry", "Sanctum of Nabkha", "Troll's Revenge", "Urmaug's Secret",
            "Weyandt's Revenge", "Demongrub Pits", "The Collapsed Observatory", "Noran's Safe Room",
            "Swashbuckler's Cove", "Not So Secret", "Fawcett's Bounty", "Professor Portmatt's Lab",
            "Skipping Stones", "Under New Management", "Canopy Over Pact Encampment", "Egg Bearer",
            "Highest Gear", "Master Mushroom Spelunker", "Dark Reverie", "Morgan's Leap",
            "Spekks's Laboratory", "Spelunker's Delve", "Goemm's Lab", "Conundrum Cubed",
            "Hidden Garden", "Hexfoundry Unhinged", "Prospect Valley Crash Site", "Drydock Scratch",
            "Chalice of Tears", "Searing Ascent", "Vizier's Tower", "Antre of Adjournment",
            "Scavenger's Chasm", "Buried Archives", "Abaddon's Ascent", "Shaman's Rookery",
            "King Jalis's Refuge", "Griffonrook Run", "Tribulation Caverns", "Tribulation Rift Scaffolding",
            "Coddler's Cove", "Only Zuhl", "Shattered Ice Ruins", "Obsidian Sanctum",
            "Mistwrought Vault", "Mistlock Mountaineer"
          ].map(function (t) { return { title: t, method: "Complete the " + t + " jumping puzzle to reach the end chest and claim rewards.", wikiTitle: t.replace(/\s+/g, "_") }; })
        },
        {
          cat: "Daily Secrets of the Obscure",
          items: [
            { title: "Skywatch Archipelago Supply & Meta Run", method: "Complete Skywatch Archipelago events, supply chests, and daily/meta objectives.", wikiTitle: "Skywatch_Archipelago" },
            { title: "Amnytas Supply Run", method: "Complete Amnytas daily supply / meta objectives and claim daily rewards.", wikiTitle: "Amnytas_Supply_Run" },
            { title: "Inner Nayos Rift & Meta Objective", method: "Complete Kryptis rift/meta objectives in Inner Nayos for daily essence & rewards.", wikiTitle: "Inner_Nayos" }
          ]
        },
        {
          cat: "Daily Janthir Wilds",
          items: [
            { title: "Lowland Shore Daily Objectives", method: "Complete events, hearts, and gathering/activity objectives in Lowland Shore.", wikiTitle: "Lowland_Shore" },
            { title: "Janthir Syntri Daily Objectives", method: "Complete Janthir Syntri events, meta/boss encounters, and regional tasks.", wikiTitle: "Janthir_Syntri" },
            { title: "Homestead & Warclaw Daily Routine", method: "Tend your Homestead nodes/upgrades and complete daily Warclaw objectives.", wikiTitle: "Homestead" }
          ]
        },
        {
          cat: "Daily Visions of Eternity",
          items: [
            { title: "Shipwreck Strand Daily Objectives", method: "Complete daily map/event/exploration objectives in Shipwreck Strand (Castora).", wikiTitle: "Shipwreck_Strand" },
            { title: "Starlit Weald Daily Objectives", method: "Complete daily map/event/exploration objectives in Starlit Weald (Castora).", wikiTitle: "Starlit_Weald" },
            { title: "Eternity's Garden Daily Objectives", method: "Complete daily map/event/exploration objectives in Eternity's Garden (Castora).", wikiTitle: "Eternity%27s_Garden" },
            { title: "Leyspring Hollows Daily Objectives", method: "Complete daily map/event/exploration objectives in Leyspring Hollows (Castora).", wikiTitle: "Leyspring_Hollows" },
            { title: "Magic Mirror & Castora Daily Run", method: "Check Magic Mirrors and daily Castora region objectives for bonus currency & progress.", wikiTitle: "Magic_Mirror" }
          ]
        }
      ];

      function buildStepsForDailyItem(catName, titleStr, methodStr, wikiTitleStr) {
        if (Array.isArray(arguments[4]) && arguments[4].length > 0) return arguments[4].slice();
        var cleanTitle = String(titleStr || "").trim();
        var cleanCat = String(catName || "").trim();
        var cleanMethod = String(methodStr || "").trim();
        var cleanWiki = String(wikiTitleStr || cleanTitle).replace(/_/g, " ");
        var steps = [];
        if (cleanMethod) {
          steps.push("Step 1 — How to complete: " + cleanMethod);
        } else {
          steps.push("Step 1 — Complete the daily objective for \"" + cleanTitle + "\" (" + cleanCat + ").");
        }
        if (cleanCat === "Crafting") {
          steps.push("Step 2 — Open a matching crafting station in-game (or check the recipe & materials on GW2 Wiki) and craft " + cleanTitle + ".");
          steps.push("Step 3 — Claim your crafted item or daily refinement reward and check off this task.");
        } else if (cleanCat === "Merchants") {
          steps.push("Step 2 — Travel to the vendor/agent location or open the GW2 Wiki guide (\"" + cleanWiki + "\") to verify stock & currency cost.");
          steps.push("Step 3 — Purchase the daily item/reward before the 00:00 UTC reset and check off this task.");
        } else if (cleanCat === "Converters") {
          steps.push("Step 2 — Open the converter item/node in your inventory or homestead and supply its required currency or material.");
          steps.push("Step 3 — Collect the daily conversion roll and check off this task.");
        } else if (cleanCat === "Jumping Puzzles" || cleanCat === "HoT Adventures" || cleanCat === "Activities") {
          steps.push("Step 2 — Use the GW2 Wiki guide (\"" + cleanWiki + "\") if you need waypoint chatlinks, checkpoints, or puzzle/adventure tips.");
          steps.push("Step 3 — Reach the end chest or complete the run to claim the reward, then check off this task.");
        } else if (cleanCat === "Worldbosses" || cleanCat === "Daily Raid Bounties" || cleanCat === "Daily Fractals") {
          steps.push("Step 2 — Check Event Timers or your LFG/squad group for the active boss, scale, or encounter.");
          steps.push("Step 3 — Finish the encounter, open the reward chest, and check off this task.");
        } else {
          steps.push("Step 2 — Follow the GW2 Wiki guide (\"" + cleanWiki + "\") for exact locations, waypoints, or event requirements.");
          steps.push("Step 3 — Claim the daily reward in-game and check off this task.");
        }
        return steps;
      }

      var flat = [];
      groups.forEach(function (grp, gIdx) {
        (grp.items || []).forEach(function (it, iIdx) {
          var slug = "dt-" + gIdx + "-" + iIdx + "-" + String(it.title || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 28);
          var wTitle = it.wikiTitle || it.title.replace(/\s+/g, "_");
          var descTxt = it.method || ("Daily objective in " + grp.cat + ": " + it.title + ". Open GW2 Wiki for full walkthrough & locations.");
          flat.push({
            id: slug,
            title: it.title,
            category: grp.cat,
            wikiTitle: wTitle,
            wikiUrl: buildWikiPageUrl(wTitle),
            itemId: Number(it.itemId || 0),
            method: descTxt,
            steps: buildStepsForDailyItem(grp.cat, it.title, descTxt, wTitle, it.steps),
            isCustom: false
          });
        });
      });
      return flat;
    }
