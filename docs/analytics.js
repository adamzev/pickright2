// Google Analytics (GA4) for pickright2.com: page visits, plus Block Dash
// events (which levels get played, where players die, which screens they use)
// and Pick Right's screens and picks.
//
// Only runs on the real site, so playing on localhost while building levels
// doesn't count as players. Ad features are switched off: this is only for
// seeing how the game is played, and many players are kids.
(() => {
  const MEASUREMENT_ID = "G-SRDSLMP9GP"; // "G-…" from the GA4 property's web stream; empty = off
  const live = MEASUREMENT_ID && /(^|\.)pickright2\.com$/.test(location.hostname);
  // Block Dash and Pick Right are each one web page with many screens: each
  // screen sends its own page view (see page below), so the page itself
  // doesn't send one too.
  const blockDash = /blockdash/.test(location.pathname);
  // (the game moved off the front page, which is now the homepage: an
  // ordinary page that sends its own page view)
  const pickRight = /^\/pickright2\.html$/.test(location.pathname);

  let send = () => {};
  if (live) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", MEASUREMENT_ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      send_page_view: !blockDash && !pickRight,
    });
    const tag = document.createElement("script");
    tag.async = true;
    tag.src = "https://www.googletagmanager.com/gtag/js?id=" + MEASUREMENT_ID;
    document.head.appendChild(tag);
    send = (name, params) => window.gtag("event", name, params);
  }

  // Player-made levels can be named anything, so only the official levels'
  // names are sent; the rest are just "custom".
  const levelName = (level) => (level && level.builtin ? level.name : level && level.daily ? "daily" : "custom");

  // A screen counts as a page of its own ("Block Dash – shop" at
  // /blockdash/shop), so GA's Pages report and Path exploration show which
  // screen players go to from which.
  const page = (game, path, name) => {
    send("page_view", {
      page_title: game + " – " + name,
      page_location: location.origin + "/" + path + "/" + name.replace(/ /g, "-"),
    });
    send("screen_view", { screen_name: name });
  };

  window.PRStats = {
    screen: (name) => page("Pick Right", "pickright", name),
    // which answer was picked: "Round 2" / "A house in the clouds"
    pick: (where, choice) => send("pick", { where, choice }),
  };

  window.BDStats = {
    // (screens, wins and deaths also go to our own daily totals: blockdash-usage.js)
    screen: (name) => { page("Block Dash", "blockdash", name); window.BDUsage?.screen(name); },
    started: (level, fromEditor, mode) => send("level_start", { level: levelName(level), testing: !!fromEditor, mode: mode || "normal" }),
    won: (level, deaths) => { send("level_win", { level: levelName(level), deaths: deaths || 0 }); window.BDUsage?.won(); },
    died: (level, how, x) => { send("level_die", { level: levelName(level), how, at: Math.round(x) }); window.BDUsage?.died(how); },
    // a button or other control used: what it was ("pause", "fullscreen",
    // "level complete", "locked level") and which ("next level", "on", ...)
    tap: (what, which) => send("ui_tap", { what, which: String(which || "") }),
  };
})();
