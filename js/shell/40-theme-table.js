/* ============================================================================
   Tylex' GW2 App Depository - shell part 40 of 44: theme-table
   Theme list: colours and background picture for each theme.
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, lines 18854-18862. Changed: pictures are now files in assets/themes/.
   ============================================================================ */
    /* Boot Sequence: Hydrate IndexedDB Key + Account PIN Unlocks + Start Staggered Loops */
    
    /* =========================================================================
       DYNAMIC GW2 EXPANSION, CONTENT DROP & FESTIVAL THEME ENGINE
       Syncs automatically with live Festivals, Event Timers & Patch Notes:
       1) Active running festival -> festival theme & background
       2) Latest released expansion or new content drop -> dynamic GW2 theme
       ========================================================================= */
    /* One line per theme. bgUri is the background picture in assets/themes/ (file name = theme key).
       Only the picture of the theme being shown is downloaded. */
    var GW2_DYNAMIC_THEMES = {
      "voe": {"key": "voe", "label": "Visions of Eternity", "kind": "expansion", "gold": "#facc15", "goldBright": "#fef08a", "sky": "#bae6fd", "glowTop": "rgba(212, 175, 55, 0.24)", "bgUri": "assets/themes/voe.jpg"},
      "janthir": {"key": "janthir", "label": "Janthir Wilds", "kind": "expansion", "gold": "#4ade80", "goldBright": "#bbf7d0", "sky": "#7dd3fc", "glowTop": "rgba(74, 222, 128, 0.24)", "bgUri": "assets/themes/janthir.jpg"},
      "soto": {"key": "soto", "label": "Secrets of the Obscure", "kind": "expansion", "gold": "#fb923c", "goldBright": "#fed7aa", "sky": "#e9d5ff", "glowTop": "rgba(251, 146, 60, 0.24)", "bgUri": "assets/themes/soto.jpg"},
      "eod": {"key": "eod", "label": "End of Dragons", "kind": "expansion", "gold": "#2dd4bf", "goldBright": "#99f6e4", "sky": "#7dd3fc", "glowTop": "rgba(45, 212, 191, 0.24)", "bgUri": "assets/themes/eod.jpg"},
      "drop-arcane": {"key": "drop-arcane", "label": "New GW2 Content Drop (Arcane & Ley-Line)", "kind": "content-drop", "gold": "#c084fc", "goldBright": "#f3e8ff", "sky": "#7dd3fc", "glowTop": "rgba(192, 132, 252, 0.25)", "bgUri": "assets/themes/drop-arcane.jpg"},
      "drop-crimson": {"key": "drop-crimson", "label": "New GW2 Content Drop (Crimson & Convergence)", "kind": "content-drop", "gold": "#f87171", "goldBright": "#fecaca", "sky": "#fde68a", "glowTop": "rgba(248, 113, 113, 0.25)", "bgUri": "assets/themes/drop-crimson.jpg"},
      "drop-jade": {"key": "drop-jade", "label": "New GW2 Content Drop (Jade & Sea)", "kind": "content-drop", "gold": "#34d399", "goldBright": "#a7f3d0", "sky": "#7dd3fc", "glowTop": "rgba(52, 211, 153, 0.25)", "bgUri": "assets/themes/drop-jade.jpg"},
      "festival-wintersday": {"key": "festival-wintersday", "label": "Wintersday Festival", "kind": "festival", "gold": "#93c5fd", "goldBright": "#eff6ff", "sky": "#bae6fd", "glowTop": "rgba(96, 165, 250, 0.28)", "bgUri": "assets/themes/festival-wintersday.jpg"},
      "festival-halloween": {"key": "festival-halloween", "label": "Shadow of the Mad King (Halloween)", "kind": "festival", "gold": "#fb923c", "goldBright": "#ffedd5", "sky": "#e9d5ff", "glowTop": "rgba(249, 115, 22, 0.28)", "bgUri": "assets/themes/festival-halloween.jpg"},
      "festival-lunar": {"key": "festival-lunar", "label": "Lunar New Year Festival", "kind": "festival", "gold": "#f87171", "goldBright": "#fef08a", "sky": "#fed7aa", "glowTop": "rgba(248, 113, 113, 0.28)", "bgUri": "assets/themes/festival-lunar.jpg"},
      "festival-dragonbash": {"key": "festival-dragonbash", "label": "Dragon Bash Festival", "kind": "festival", "gold": "#38bdf8", "goldBright": "#fef08a", "sky": "#2dd4bf", "glowTop": "rgba(56, 189, 248, 0.26)", "bgUri": "assets/themes/festival-dragonbash.jpg"},
      "festival-fourwinds": {"key": "festival-fourwinds", "label": "Festival of the Four Winds", "kind": "festival", "gold": "#facc15", "goldBright": "#fef9c3", "sky": "#7dd3fc", "glowTop": "rgba(250, 204, 21, 0.26)", "bgUri": "assets/themes/festival-fourwinds.jpg"},
      "festival-sab": {"key": "festival-sab", "label": "Super Adventure Festival", "kind": "festival", "gold": "#4ade80", "goldBright": "#dcfce7", "sky": "#fda4af", "glowTop": "rgba(74, 222, 128, 0.26)", "bgUri": "assets/themes/festival-sab.jpg"},
      "festival-generic": {"key": "festival-generic", "label": "Active GW2 Festival", "kind": "festival", "gold": "#fbbf24", "goldBright": "#fef3c7", "sky": "#7dd3fc", "glowTop": "rgba(251, 191, 36, 0.26)", "bgUri": "assets/themes/festival-generic.jpg"},
      "season-spring": {"key": "season-spring", "label": "Tyria Spring (Queensdale & Maguuma)", "kind": "season", "gold": "#4ade80", "goldBright": "#bbf7d0", "sky": "#a7f3d0", "glowTop": "rgba(74, 222, 128, 0.28)", "bgUri": "assets/themes/season-spring.jpg"},
      "season-summer": {"key": "season-summer", "label": "Tyria Summer (Southsun & Castora)", "kind": "season", "gold": "#fbbf24", "goldBright": "#fef08a", "sky": "#7dd3fc", "glowTop": "rgba(251, 191, 36, 0.30)", "bgUri": "assets/themes/season-summer.jpg"},
      "season-autumn": {"key": "season-autumn", "label": "Tyria Autumn (Ascalon & Blazeridge)", "kind": "season", "gold": "#fb923c", "goldBright": "#fed7aa", "sky": "#fde68a", "glowTop": "rgba(251, 146, 60, 0.30)", "bgUri": "assets/themes/season-autumn.jpg"},
      "season-winter": {"key": "season-winter", "label": "Tyria Winter (Shiverpeak Mountains)", "kind": "season", "gold": "#93c5fd", "goldBright": "#eff6ff", "sky": "#bae6fd", "glowTop": "rgba(147, 197, 253, 0.34)", "bgUri": "assets/themes/season-winter.jpg"},
      "auto-live": {"key": "auto-live", "label": "Auto Live Tyria Vista", "kind": "auto", "gold": "#facc15", "goldBright": "#fef08a", "sky": "#7dd3fc", "glowTop": "rgba(250, 204, 21, 0.28)", "bgUri": "assets/themes/auto-live.jpg"},
      "bonus-fractal": {"key": "bonus-fractal", "label": "Fractal Rush & Incursion", "kind": "bonus-event", "gold": "#22d3ee", "goldBright": "#a5f3fc", "sky": "#c084fc", "glowTop": "rgba(34, 211, 238, 0.34)", "bgUri": "assets/themes/bonus-fractal.jpg"},
      "bonus-worldboss": {"key": "bonus-worldboss", "label": "World Boss & Meta Rush", "kind": "bonus-event", "gold": "#fbbf24", "goldBright": "#fef08a", "sky": "#fdba74", "glowTop": "rgba(251, 191, 36, 0.36)", "bgUri": "assets/themes/bonus-worldboss.jpg"},
      "bonus-wvw": {"key": "bonus-wvw", "label": "WvW Rush & No Downed State", "kind": "bonus-event", "gold": "#f87171", "goldBright": "#fecaca", "sky": "#93c5fd", "glowTop": "rgba(248, 113, 113, 0.34)", "bgUri": "assets/themes/bonus-wvw.jpg"},
      "bonus-pvp": {"key": "bonus-pvp", "label": "PvP Tournament & Push Rush", "kind": "bonus-event", "gold": "#60a5fa", "goldBright": "#dbeafe", "sky": "#fca5a5", "glowTop": "rgba(96, 165, 250, 0.34)", "bgUri": "assets/themes/bonus-pvp.jpg"},
      "bonus-dungeon": {"key": "bonus-dungeon", "label": "Dungeon & Strike Rush", "kind": "bonus-event", "gold": "#34d399", "goldBright": "#a7f3d0", "sky": "#bae6fd", "glowTop": "rgba(52, 211, 153, 0.32)", "bgUri": "assets/themes/bonus-dungeon.jpg"},
      "bonus-beetle": {"key": "bonus-beetle", "label": "Roller Beetle Racing Week", "kind": "bonus-event", "gold": "#fb923c", "goldBright": "#fed7aa", "sky": "#fde047", "glowTop": "rgba(251, 146, 60, 0.36)", "bgUri": "assets/themes/bonus-beetle.jpg"},
      "bonus-anniversary": {"key": "bonus-anniversary", "label": "GW2 Anniversary & Extra Life", "kind": "bonus-event", "gold": "#facc15", "goldBright": "#fef9c3", "sky": "#f472b6", "glowTop": "rgba(250, 204, 21, 0.38)", "bgUri": "assets/themes/bonus-anniversary.jpg"},
      "bonus-generic": {"key": "bonus-generic", "label": "Special Bonus Event", "kind": "bonus-event", "gold": "#38bdf8", "goldBright": "#e0f2fe", "sky": "#fde047", "glowTop": "rgba(56, 189, 248, 0.34)", "bgUri": "assets/themes/bonus-generic.jpg"}
    };
