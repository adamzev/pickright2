// Shared Levels, fetched ahead. Every page (the homepage, Pick Right 2 and
// Block Dash) loads this: if this browser has no recent copy of the list, it
// quietly fetches one, with the featured levels (they have pictures). The copy
// is kept in this browser, so Shared Levels can show it without a wait. That
// page asks for a fresh one every time anyway (blockdash-share.js).
//
// Needs window.BDBackend (blockdash-playcounts.js), loaded before it.
(() => {
  "use strict";
  const KEY = "blockdash_gallery_v1"; // { when, levels, data: { id: { same, when, body } } }
  const RECENT = 10 * 60 * 1000; // newer than this: no need to fetch it ahead again
  const SHOW = 24 * 60 * 60 * 1000; // older than this: too old even to show while the fresh one loads
  const AHEAD = 6; // featured levels fetched ahead, at most
  const MOST = 300000; // characters kept, so it can't crowd out the player's own levels

  const age = (t) => Math.abs(Date.now() - t);
  const good = (s) => !!s && Array.isArray(s.levels) && age(s.when) < SHOW;
  let store = null;
  try { store = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* none */ }
  if (!good(store)) store = { when: 0, levels: null, data: {} };
  if (!store.data || typeof store.data !== "object") store.data = {};

  const featured = () => (store.levels || []).filter((l) => l.status === "featured").slice(0, AHEAD);
  const save = () => {
    const out = { when: store.when, levels: store.levels, data: {} };
    let size = JSON.stringify(out).length;
    for (const { id } of featured()) {
      if (!store.data[id]) continue;
      size += JSON.stringify(store.data[id]).length;
      if (size > MOST) break;
      out.data[id] = store.data[id];
    }
    try { localStorage.setItem(KEY, JSON.stringify(out)); } catch (e) { /* full: just for this page then */ }
  };

  // resolves to { status, body } (status 0: couldn't reach it)
  const get = async (path) => {
    const b = window.BDBackend;
    try {
      const res = await fetch(b.API + path, { headers: b.headers() });
      return { status: res.status, body: await res.json() };
    } catch (e) {
      return { status: 0, body: {} };
    }
  };

  // the list this browser has, or null
  const list = () => (good(store) ? store.levels : null);
  let asking = null;
  // a new list from the backend, or null if that didn't work
  const freshList = () => {
    asking = asking || get("/levels").then(({ status, body }) => {
      asking = null;
      if (status !== 200 || !Array.isArray(body.levels)) return null;
      store.levels = body.levels;
      store.when = Date.now();
      for (const id of Object.keys(store.data)) if (!body.levels.some((l) => l.id === id)) delete store.data[id];
      save();
      return store.levels;
    });
    return asking;
  };

  const going = {}; // id -> the fetch under way
  // one level with its blocks, from the backend: { status, body, changed }
  const freshData = (lv) => {
    going[lv.id] = going[lv.id] || get(`/levels/${lv.id}`).then((res) => {
      delete going[lv.id];
      const had = store.data[lv.id];
      if (res.status === 200) store.data[lv.id] = { same: JSON.stringify(lv), when: Date.now(), body: res.body };
      else if (res.status === 404) delete store.data[lv.id];
      if (res.status) save();
      return { ...res, changed: res.status === 200 && (!had || had.body.code !== res.body.code || had.body.art !== res.body.art) };
    });
    return going[lv.id];
  };
  // the same, from this browser if it has a recent one
  const data = (lv) => {
    const had = store.data[lv.id];
    if (had && had.body && had.same === JSON.stringify(lv) && age(had.when) < RECENT) return Promise.resolve({ status: 200, body: had.body });
    return freshData(lv);
  };
  // this player took their level down
  const forget = (id) => {
    if (store.levels) store.levels = store.levels.filter((l) => l.id !== id);
    delete store.data[id];
    save();
  };

  const ahead = async () => {
    if (asking) return; // Shared Levels is already open
    if (!list() || age(store.when) > RECENT) if (!await freshList()) return;
    for (const lv of featured()) await data(lv); // one at a time, to go easy on the backend
  };
  window.BDLevelsAhead = { list, freshList, data, freshData, forget };

  const b = window.BDBackend;
  if (!b || !b.API || !window.fetch || !(b.live || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))) return;
  // once the page itself is loaded and has nothing better to do
  window.addEventListener("load", () => setTimeout(() => {
    if (window.requestIdleCallback) window.requestIdleCallback(ahead, { timeout: 2000 });
    else ahead();
  }, 300));
})();
