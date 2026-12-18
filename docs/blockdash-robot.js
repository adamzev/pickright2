// Sending things players write to the backend (pickright2-backend): 📬
// Feedback notes, levels shared with everyone, and reports. Only the
// moderator reads what comes in. These features only show once this can
// work: on the real site, with a robot-check key filled in below.
//
// On this computer (localhost) the sharing parts show as a preview: the
// gallery reads the real levels, and Share and Report open as usual, but
// nothing is sent (the robot check only works on pickright2.com).
//
// Spam protection on this side (the backend checks all of it again):
//   - a hidden "website" box people never see; bots fill it in
//   - how long the form was open: people take more than a few seconds
//   - no web addresses
//   - Cloudflare Turnstile, a robot check that's usually invisible
(() => {
  "use strict";

  // Cloudflare Turnstile's site key (not a secret). Empty = these features are off.
  // Cloudflare's always-passes test key is 1x00000000000000000000AA.
  const TURNSTILE_SITE_KEY = "0x4AAAAAAGjIHYCKaDik9Ji4";
  const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  const LINK = /https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|ru|xyz|top|info|biz|co|me|ly|gg)\b/i;

  const backend = () => window.BDBackend || {};
  const on = () => !!(TURNSTILE_SITE_KEY && backend().live && backend().API);
  // localhost: look at everything, send nothing (see the top)
  const preview = () => !on() && !!backend().API && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const NOT_SENT = { status: 0, body: { error: "preview" } };

  let loading = null;
  const loadTurnstile = () => {
    if (window.turnstile) return Promise.resolve(window.turnstile);
    if (!loading) {
      loading = new Promise((ok, fail) => {
        const s = document.createElement("script");
        s.src = SCRIPT;
        s.async = true;
        s.onload = () => (window.turnstile ? ok(window.turnstile) : fail(new Error("no turnstile")));
        s.onerror = () => { loading = null; fail(new Error("couldn't load the robot check")); };
        document.head.appendChild(s);
      });
    }
    return loading;
  };

  // Calls the backend; resolves to { status, body } (status 0: couldn't reach it)
  const call = async (method, path, body, extraHeaders) => {
    if (preview() && method !== "GET") return NOT_SENT;
    const b = backend();
    try {
      const res = await fetch(b.API + path, {
        method,
        headers: b.headers(Object.assign(body ? { "Content-Type": "application/json" } : {}, extraHeaders || {})),
        body: body ? JSON.stringify(body) : undefined,
      });
      return { status: res.status, body: await res.json().catch(() => ({})) };
    } catch (e) {
      return { status: 0, body: {} };
    }
  };

  // Sets up one form: the hidden box, the timer and the robot check.
  // box: where the robot check goes (it only shows itself if it has a question)
  // form.send(method, path, body) adds the checks to body and sends it:
  // resolves to { status, body } like call(), or { status: 0, body: { error:
  // "robot-check" } } if the robot check never finished.
  const form = (box) => {
    const openedAt = Date.now();
    const hp = document.createElement("input");
    hp.type = "text";
    hp.name = "website";
    hp.tabIndex = -1;
    hp.autocomplete = "off";
    hp.setAttribute("aria-hidden", "true");
    hp.style.cssText = "position:absolute;left:-9999px;width:1px;height:1px;opacity:0";
    box.appendChild(hp);

    let token = "", widget = null;
    const waiting = [];
    const gotToken = (t) => { token = t; waiting.splice(0).forEach((f) => f(t)); };
    if (on()) {
      loadTurnstile().then((ts) => {
        if (!box.isConnected) return;
        widget = ts.render(box, {
          sitekey: TURNSTILE_SITE_KEY,
          theme: "dark",
          appearance: "interaction-only",
          callback: gotToken,
          "expired-callback": () => { token = ""; },
          "error-callback": () => { token = ""; waiting.splice(0).forEach((f) => f("")); },
        });
      }, () => waiting.splice(0).forEach((f) => f("")));
    }
    // the robot check may still be thinking when the button is pressed
    const tokenSoon = () => (token ? Promise.resolve(token)
      : new Promise((ok) => { waiting.push(ok); setTimeout(() => ok(token), 15000); }));

    const send = async (method, path, body, extraHeaders) => {
      if (preview()) return NOT_SENT;
      const t = await tokenSoon();
      if (!t) return { status: 0, body: { error: "robot-check" } };
      const res = await call(method, path, Object.assign({}, body, { token: t, hp: hp.value, ms: Date.now() - openedAt }), extraHeaders);
      // each robot-check answer works once: get a fresh one for the next send
      token = "";
      if (widget !== null && window.turnstile) window.turnstile.reset(widget);
      return res;
    };
    return { send };
  };

  window.BDRobot = { on, preview, form, call, hasLink: (text) => LINK.test(text) };

  // ---- 📬 Feedback ----
  // form(box).send({ kind, text }) resolves to "sent", or a reason it wasn't:
  //   "no-links", "robot-check", "full-today", "offline"
  window.BDFeedback = {
    on,
    form: (box) => {
      const f = form(box);
      return {
        send: async ({ kind, text }) => {
          if (LINK.test(text)) return "no-links";
          if (!on()) return "offline";
          const { status, body } = await f.send("POST", "/feedback", { kind, text });
          if (status >= 200 && status < 300) return "sent";
          return ["no-links", "robot-check", "full-today"].includes(body.error) ? body.error : "offline";
        },
      };
    },
  };
})();
