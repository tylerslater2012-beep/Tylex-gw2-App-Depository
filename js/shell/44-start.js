/* ============================================================================
   Tylex' GW2 App Depository - shell part 44 of 44: start
   Starts the site (runs last).
   Loaded by js/shell-loader.js, which joins every part, in order, into ONE
   private function. Names defined in any part can be used in every other part.
   Do not wrap this file in a function of its own.
   Moved from the old single-file index.html, line 19970. Added: the fallback fetch line.
   ============================================================================ */
    bootDepository();
    setTimeout(hydratePublicFallbackFromSiteFiles, 6000);
