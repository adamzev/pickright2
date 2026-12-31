// Sync test for Block Dash: two "computers" and an extra tab in a hidden
// Chrome, against the backend's real sync code with a pretend table.
//
//   npm run test:sync
//
// http://localhost and http://127.0.0.1 keep separate storage, so they act as
// two computers. Your own browser and levels aren't touched. Needs Chrome (or
// set CHROME), Python, and pickright2-backend next to this folder (or set
// BACKEND_DIR).
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { createInterface } from "node:readline";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const BACKEND = process.env.BACKEND_DIR || join(ROOT, "..", "pickright2-backend");
const CHROME = process.env.CHROME || ["C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].find(existsSync);
const SERVER = join(BACKEND, "scripts", "sync_test_server.py");
const SHOTS = process.env.SHOTS; // a folder for pictures of the screens
if (!CHROME || !existsSync(SERVER)) {
  console.error(`Can't run: ${CHROME ? "no " + SERVER + " (set BACKEND_DIR)" : "no Chrome (set CHROME)"}`);
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 15000) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) if (await f()) return true; return false; };
let failed = 0;
const check = (name, ok, more = "") => { console.log((ok ? "ok    " : "FAIL  ") + name + (ok ? "" : "  " + more)); if (!ok) failed++; };

// ---- the backend, the game's files, and Chrome ----
const py = spawn(process.platform === "win32" ? "python" : "python3", [SERVER], { stdio: ["pipe", "pipe", "inherit"] });
const lines = createInterface({ input: py.stdout })[Symbol.asyncIterator]();
const API = `http://127.0.0.1:${JSON.parse((await lines.next()).value).port}`;
const server = async (command) => { py.stdin.write(command + "\n"); return +(await lines.next()).value; };

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const files = createServer((req, res) => {
  try {
    let body = readFileSync(join(ROOT, "docs", new URL(req.url, "http://x").pathname));
    if (req.url.includes("blockdash-playcounts.js")) body = String(body).replace(/const API = "[^"]*"/, `const API = "${API}"`);
    res.writeHead(200, { "Content-Type": TYPES[extname(req.url.split("?")[0])] || "application/octet-stream", "Cache-Control": "no-store" });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => files.listen(0, r));
const PORT = files.address().port;

const profile = mkdtempSync(join(tmpdir(), "blockdash-sync-"));
const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run",
  "--host-resolver-rules=MAP *.google-analytics.com ~NOTFOUND, MAP *.googletagmanager.com ~NOTFOUND, MAP *.amazonaws.com ~NOTFOUND",
  "--window-size=1200,1000", "about:blank"], { stdio: "ignore" });
const portFile = join(profile, "DevToolsActivePort");
await until(() => existsSync(portFile) && readFileSync(portFile, "utf8").includes("\n"));
const DEBUG = `http://127.0.0.1:${readFileSync(portFile, "utf8").split("\n")[0]}`;

const openTab = async (host) => {
  const target = await (await fetch(`${DEBUG}/json/new?about:blank`, { method: "PUT" })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  let id = 0;
  const waiting = new Map();
  const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const tab = { asked: [] }; // what confirm() asked; each is answered yes
  ws.onmessage = ({ data }) => {
    const d = JSON.parse(data);
    if (d.id) { waiting.get(d.id)(d); waiting.delete(d.id); }
    if (d.method === "Runtime.exceptionThrown") check(`no errors on ${host}`, false, d.params.exceptionDetails.exception?.description);
    if (d.method === "Page.javascriptDialogOpening") { tab.asked.push(d.params.message); send("Page.handleJavaScriptDialog", { accept: true }); }
  };
  await send("Runtime.enable");
  await send("Page.enable");
  const js = async (code) => {
    const { result } = await send("Runtime.evaluate", { expression: `(async () => { ${code} })()`, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description);
    return result.result.value;
  };
  return Object.assign(tab, {
    js,
    go: async (query = "?edit") => {
      await send("Page.navigate", { url: `http://${host}:${PORT}/blockdash.html${query}` });
      await until(() => js("return document.readyState === 'complete' && !!window.BDGame").catch(() => false));
    },
    close: () => send("Page.close"),
    shot: async (name) => { if (SHOTS) writeFileSync(join(SHOTS, name + ".png"), Buffer.from((await send("Page.captureScreenshot")).result.data, "base64")); },
    text: () => js("return document.body.innerText.toLowerCase()"),
    // a button by its words, inside the first `inside` that has `having` in it
    press: (label, inside = "body", having = "") => js(`
      const box = [...document.querySelectorAll(${JSON.stringify(inside)})].find((x) => x.textContent.includes(${JSON.stringify(having)}));
      const b = box && [...box.querySelectorAll("button")].find((x) => x.textContent.includes(${JSON.stringify(label)}));
      if (!b) throw new Error("no button " + ${JSON.stringify(label + " / " + having)});
      b.click()`),
    levels: () => js("return BDGame.loadLevels()"),
    names: () => js("return BDGame.loadLevels().map((l) => l.name).sort()"),
    find: (name) => js(`return BDGame.loadLevels().find((l) => l.name === ${JSON.stringify(name)})`),
    state: () => js("return JSON.parse(localStorage.blockdash_sync_v1 || '{}')"),
    type: (words, box) => js(`const i = document.querySelector(${JSON.stringify(box)}); i.value = ${JSON.stringify(words)}; i.dispatchEvent(new Event("input"))`),
    // the menu, in step with the cloud
    sync: async () => { await js("BDGame.showMenu()"); return until(() => js("return BDSync.run()"), 20000); },
    make: (name, more = "") => js(`const l = BDGame.loadLevels(); const x = { name: ${JSON.stringify(name)}, rows: Array.from({ length: 12 }, () => ".".repeat(30)) };
      x.rows[11] = "g".repeat(30); ${more}; l.push(BDGame.normalizeLevel(x)); BDGame.saveLevels(l)`),
  });
};
const A = await openTab("localhost"), B = await openTab("127.0.0.1");
const TABS = ".menu-tabs", NAME = 'input[placeholder="Level name"]', MINE = ".my-level", CARD = "details .level-card", PC = 'input[placeholder^="this computer"]';
const join_ = async (tab, name) => {
  await tab.press("My Levels", TABS);
  await tab.type(name, PC);
  await tab.press("Sync my levels");
  await until(async () => (await tab.state()).words);
  return (await tab.state()).words;
};
const letIn = async (tab, words) => {
  await server("allow " + words);
  const ok = await until(async () => (await tab.state()).ok);
  await tab.press("My Levels", TABS);
  return ok;
};
// opens one of My levels with its real ✏ button
const edit = async (tab, name) => { await tab.press("Edit", MINE, name); return until(() => tab.js(`return !!document.querySelector('${NAME}')`), 9000); };
const back = (tab) => tab.press("← Levels");
const moveHere = async (tab, name) => { await tab.js("document.querySelectorAll('details').forEach((d) => { d.open = true; })"); await tab.press("Move here", CARD, name); return until(() => tab.find(name), 9000); };
// is it in another computer's section? (they're folded, so not in the visible text)
const cloudHas = (tab, name) => tab.js(`return [...document.querySelectorAll('${CARD} .name')].some((n) => n.firstChild.textContent === ${JSON.stringify(name)})`);

try {
  await Promise.all([A.go(""), B.go()]);

  // ---- joining ----
  await A.type("Kitten  999", "input[type=search]");
  check("the phrase opens the panel", await until(() => A.js("return location.search === '?edit&sync' && !!window.BDGame && document.body.innerText.toLowerCase().includes('from every computer')").catch(() => false)));
  const all = JSON.parse(readFileSync(join(ROOT, "level-backups/blockdash-levels-2026-11-27.json")));
  await A.js(`BDGame.saveLevels(${JSON.stringify(all)}.map((l) => BDGame.normalizeLevel(l)))`);
  let words = await join_(A, "Laptop");
  await until(async () => (await A.text()).includes(words.toLowerCase()));
  await A.shot("waiting");
  check("before it's let in, nothing is sent and nothing can be read", (await server("saves")) === 0
    && (await A.js("return (await fetch(BDBackend.API + '/sync', { headers: { 'X-Owner-Key': JSON.parse(localStorage.blockdash_sync_v1).code } })).status")) === 403);
  await server("expire " + words);
  await A.js("BDGame.showMenu()");
  check("an ask that ran out: the new words show", await until(async () => { const w = (await A.state()).words; return w !== words && (await A.text()).includes(w.toLowerCase()); }));
  words = (await A.state()).words;
  // Never mind, while an ask is on its way
  await A.js(`BDGame.showMenu(); await new Promise((r) => setTimeout(r, 2)); [...document.querySelectorAll("button")].find((b) => b.textContent.includes("Never mind")).click()`);
  await sleep(600);
  check("Never mind stays pressed", !(await A.state()).code);
  check("let in, it starts by itself", await letIn(A, await join_(A, "Laptop")));
  await B.make("Bee level");
  check("a second Laptop joins", await letIn(B, await join_(B, "Laptop")));
  await A.sync(); await B.sync(); await A.sync();

  // ---- a section for each computer ----
  check("My levels stay apart", (await A.levels()).length === all.length && (await B.names()).join() === "Bee level");
  check("each sees the other's section", (await A.text()).includes("laptop 2 (1)") && (await B.text()).includes(`laptop (${all.length})`), (await A.text()) + (await B.text()));
  let saves = await server("saves");
  await A.sync(); await B.sync(); await A.sync();
  check("in step: nothing more is sent", (await server("saves")) === saves);

  // ---- move and edit ----
  const [one, two, three, four] = all.map((l) => l.name).filter((n, i, l) => l.indexOf(n) === i && !l.some((m) => m !== n && m.includes(n)));
  const plain = (l) => { const { sid, notes, ...x } = l; return JSON.stringify(Object.entries(x).sort()); };
  const wasOne = await A.find(one);
  await B.js("document.querySelector('details').open = true");
  await B.js("scrollTo(0, 1e6)");
  await B.shot("section");
  check("a level moves", await moveHere(B, one) && plain(await B.find(one)) === plain(wasOne));
  await A.sync();
  check("and leaves the other computer's list", !(await A.names()).includes(one) && (await cloudHas(A, one)));
  check("its new owner can edit it", await edit(B, one));
  await B.type("Better one", NAME);
  await back(B); await B.sync(); await A.sync();
  check("the edit shows in the section", await cloudHas(A, "Better one"));
  check("and it can move back", await moveHere(A, "Better one"));
  await B.sync();
  check("still one of each", !(await B.names()).includes("Better one") && (await A.names()).filter((n) => n === "Better one").length === 1);

  // B's page hasn't noticed yet that A's level moved away: ✏ Edit asks first
  await B.sync(); await moveHere(B, two);
  await A.press("Edit", MINE, two);
  check("Edit says no when it lives elsewhere", await until(async () => !(await A.names()).includes(two)) && !(await A.js(`return !!document.querySelector('${NAME}')`)));

  // changed here but not sent, and moved away meanwhile
  await A.js(`const l = BDGame.loadLevels(), x = l.find((l) => l.name === ${JSON.stringify(three)}); x.rows[0] = "s" + x.rows[0].slice(1); BDGame.saveLevels(l)`);
  await B.sync(); await moveHere(B, three); await A.sync();
  check("unsent changes are kept as a copy", (await A.names()).includes(three + " (copy)") && !(await A.names()).includes(three)
    && (await A.find(three + " (copy)")).rows[0][0] === "s" && (await B.find(three)).rows[0][0] !== "s");

  // two computers pull at once
  await A.make("Tug"); await A.sync(); await B.sync(); await moveHere(B, "Tug"); await A.sync();
  check("a move that lost says so", (await A.js(`
    const code = JSON.parse(localStorage.blockdash_sync_v1).code, id = ${JSON.stringify((await B.find("Tug")).sid)};
    const post = () => fetch(BDBackend.API + "/sync/" + id, { method: "POST", headers: { "X-Owner-Key": code, "Content-Type": "application/json" }, body: JSON.stringify({ base: 2, move: true }) });
    return (await Promise.all([post(), post()])).map((r) => r.status).sort().join()`)) === "200,409");
  await A.sync(); await B.sync();
  check("a move whose answer got lost still arrives", !!(await A.find("Tug")) && !(await B.find("Tug")));

  // ---- two tabs (the editor must save the right level) ----
  await edit(A, "Better one");
  const A2 = await openTab("localhost");
  await A2.go(); await A2.sync();
  const before = await A.levels(), at = before.findIndex((l) => l.name === "Better one");
  await A2.js(`const l = BDGame.loadLevels(); l.unshift(l.pop()); BDGame.saveLevels(l)`);
  await A.type("Better still", NAME);
  const after = await A.levels();
  check("the list changed in another tab: the right level is saved", after.length === before.length && after.find((l) => l.sid === before[at].sid).name === "Better still"
    && before.every((l) => l.sid === before[at].sid || after.some((m) => m.sid === l.sid && m.name === l.name)));
  // it's moved away while open in the other tab
  await A2.sync(); await B.sync(); await moveHere(B, "Better still");
  await A2.sync();
  check("an open level isn't taken away", !!(await A.find("Better still")));
  await A.type("Better yet", NAME);
  await A2.js("await BDSync.run()"); await A2.js("await BDSync.run()");
  check("no pile of copies while it's open", (await A.levels()).length === before.length, await A.names());
  await back(A); await A.sync();
  check("when it's closed, those changes become a copy", (await A.names()).includes("Better yet (copy)") && !!(await B.find("Better still")), await A.names());
  await A2.close();

  // ---- deleting ----
  await A.make("Doomed");
  await A.js("BDGame.showMenu()");
  await A.press("Delete", MINE, "Doomed"); // while its very first save is on the way
  await A.sync(); await A.sync(); await B.sync();
  check("deleted while it was being sent: it stays deleted", !(await A.find("Doomed")) && !(await cloudHas(B, "Doomed")));
  const thereBefore = await cloudHas(B, four);
  await A.press("Delete", MINE, four);
  await A.sync(); await B.sync();
  check("deleted here: gone from the section there", thereBefore && !(await A.names()).includes(four) && !(await cloudHas(B, four)));

  // ---- his own blocks ----
  const block = (tab, key, colour, name = "Rock") => tab.js(`BDArt.applyPack({ ${JSON.stringify(key)}: { w: 1, h: 1, px: ["${colour}"], name: "${name}", base: "s" } }, true)`);
  const colour = (tab, key) => tab.js(`const p = BDArt.getPixels(${JSON.stringify(key)}); return p && p.px[0]`);
  const K = "\ue123", BG = "\ue124";
  await block(A, K, "#ff0000"); await block(B, K, "#00ff00");
  await A.js(`BDArt.applyPack({ ${JSON.stringify(BG)}: { w: 64, h: 36, px: Array(64 * 36).fill("#112233"), name: "Sky", base: BDArt.BG_BASE } }, true)`);
  await A.make("Rocky", `x.rows[5] = "${K}" + x.rows[5].slice(1); x.bg = "${BG}"; x.statId = "rocky"`);
  await A.sync(); await B.sync();
  await B.js("document.querySelectorAll('details').forEach((d) => { d.open = true; })");
  await B.press("Play", CARD, "Rocky");
  check("another computer's level plays without moving", await until(() => B.js("return !!document.querySelector('#play-canvas')")) && !(await B.find("Rocky")));
  await B.js("BDArt.giveBack(); BDGame.showMenu()"); await B.sync();
  await moveHere(B, "Rocky");
  let rocky = await B.find("Rocky");
  check("its block comes along and never repaints one here", rocky.rows[5][0] !== K && (await colour(B, rocky.rows[5][0])) === "#ff0000" && (await colour(B, K)) === "#00ff00");
  check("so do its painted background and statId", rocky.bg === BG && rocky.statId === "rocky", JSON.stringify([rocky.bg, rocky.statId]));
  const blocks = () => B.js("return BDArt.customBlocks().filter((b) => !b.shipped).length");
  const had = await blocks();
  await A.sync(); await moveHere(A, "Rocky"); await A.js(`BDArt.setPixels(${JSON.stringify(K)}, { w: 1, h: 1, px: ["#ff0000"] })`);
  await B.sync(); await moveHere(B, "Rocky");
  check("back and forth doesn't pile up blocks", (await blocks()) === had, `${had} -> ${await blocks()}`);
  // blocks from before private characters: ordinary letters, which words and crack patterns have too
  await A.js(`BDArt.applyPack({ a: { w: 1, h: 1, px: ["#0000ff"], name: "Old", base: "s" }, u: { w: 1, h: 1, px: ["#0000ff"], name: "Unused", base: "s" } }, true)`);
  await block(B, "a", "#ffff00", "Other");
  const crack = "a1".repeat(32);
  await A.make("a banana", `x.arena2 = x.rows.map((r, i) => (i === 3 ? "a" + r.slice(1, 16) : r.slice(0, 16))); x.tiny = x.rows.map((r) => r.slice(0, 16)); x.tinyCracks = { "1,1": "${crack}" }`);
  await A.sync(); await B.sync(); await moveHere(B, "a banana");
  const old = await B.find("a banana");
  check("the oldest blocks travel, and words and cracks stay as they were", !!old && old.tinyCracks["1,1"] === crack && (await colour(B, old.arena2.flatMap((r) => [...r]).find((c) => c >= "\ue000"))) === "#0000ff", JSON.stringify(old && [old.name, old.tinyCracks, old.arena2]));

  // ---- drawings, listed by computer ----
  const DRAWN = ".drawings-from .level-card";
  const paint = (tab, key, c) => tab.js(`BDArt.setPixels(${JSON.stringify(key)}, { w: 1, h: 1, px: ["${c}"] })`);
  const studio = async (tab) => {
    await tab.js("BDGame.showMenu(); await BDSync.run()"); await tab.sync();
    await tab.press("Art", ".menu-more");
    await until(() => tab.js(`return !!document.querySelector("${DRAWN}")`), 6000);
    await tab.js("document.querySelectorAll('.drawings-from').forEach((d) => { d.open = true; })");
  };
  const listed = (tab, name) => tab.js(`return [...document.querySelectorAll("${DRAWN} .name")].some((n) => n.firstChild.textContent === ${JSON.stringify(name)})`);
  const LEVEL = await A.js("const l = BDGame.builtinLevels()[0]; return { id: l.statId || l.name, name: l.name }");
  await A.js(`BDArt.applyPack({ "\ue200": { w: 1, h: 1, px: ["#abcdef"], name: "Lonely", base: "s" } }, true)`); // in no level
  await paint(A, "g", "#010203");
  await A.js(`localStorage.blockdash_levelpics_v1 = JSON.stringify({ ${JSON.stringify(LEVEL.id)}: { w: 120, h: 40, px: Array(4800).fill(2) }, future: { w: 2, h: 1, zz: 1 } })`);
  await A.sync();
  saves = await server("saves");
  await A.sync();
  check("drawings are sent once", (await server("saves")) === saves);
  const grassWas = await colour(B, "g");
  await studio(B);
  const grass = await B.js("return BDArt.SPRITE_INFO.find((i) => i.key === 'g').label"), PIC = "Level picture: " + LEVEL.name;
  check("drawings are listed by computer", await listed(B, "Lonely") && await listed(B, grass) && await listed(B, PIC),
    await B.js(`return [...document.querySelectorAll("${DRAWN}")].map((n) => n.textContent).join()`));
  check("and nothing arrives by itself", (await colour(B, "g")) === grassWas && !(await colour(B, "\ue200")));
  await B.js("document.querySelector('.drawings-from').scrollIntoView()");
  await B.shot("drawings");
  let asks = B.asked.length;
  await B.press("Copy here", DRAWN, "Lonely");
  check("a new one copies without asking", (await colour(B, "\ue200")) === "#abcdef" && B.asked.length === asks);
  check("and leaves the list, but stays on its own computer", await until(async () => !(await listed(B, "Lonely"))) && (await colour(A, "\ue200")) === "#abcdef");
  await paint(B, "g", "#040506");
  await studio(B);
  asks = B.asked.length;
  await B.js("window.realConfirm = window.confirm; window.confirm = () => false");
  await B.press("Copy here", DRAWN, grass);
  check("saying no to the warning keeps yours", (await colour(B, "g")) === "#040506");
  await B.js("window.confirm = window.realConfirm");
  await B.press("Copy here", DRAWN, grass);
  check("it warns before replacing one changed here", B.asked.length === asks + 1 && B.asked.at(-1).includes(grass) && (await colour(B, "g")) === "#010203", B.asked.at(-1));
  const UNDO = await B.js("return !!BDLevelPics.frameOf"); // the version with photo frames has the better Undo too
  check("the warning says when there's no Undo", B.asked.at(-1).includes("can't undo") === !UNDO);
  if (UNDO) {
    await B.press("Undo");
    check("and Undo brings yours back", (await colour(B, "g")) === "#040506");
  }
  await until(() => listed(B, PIC));
  if (UNDO) await B.js(`localStorage.blockdash_levelframes_v1 = JSON.stringify({ ${JSON.stringify(LEVEL.id)}: { x: 0, y: 0, w: 9 } })`);
  asks = B.asked.length;
  await B.press("Copy here", DRAWN, PIC);
  check("a level picture copies, with a warning for a photo made here", B.asked.length === asks + (UNDO ? 1 : 0)
    && (await B.js(`return JSON.parse(localStorage.blockdash_levelpics_v1)[${JSON.stringify(LEVEL.id)}].px.length`)) === 4800
    && (!UNDO || (await B.js("return localStorage.blockdash_levelframes_v1")) === "{}"));
  check("a level picture from a newer version is listed but can't be copied", await until(() => B.js(`const c = [...document.querySelectorAll("${DRAWN}")].find((c) => c.textContent.includes("Level picture: future")); return !!c && c.querySelector("button").disabled`)));
  await A.js(`const s = JSON.parse(localStorage.blockdash_art_v1); s.futureThing = { w: 1, h: 1, px: ["#ffffff"] }; localStorage.blockdash_art_v1 = JSON.stringify(s)`);
  await A.sync(); await studio(B);
  check("a drawing this version doesn't know can't be copied", await until(() => B.js(`const c = [...document.querySelectorAll("${DRAWN}")].find((c) => c.textContent.includes("futureThing")); return !!c && c.querySelector("button").disabled`)));
  await A.sync(); await B.press("My Levels", TABS); await B.sync();

  // ---- versions of the game ----
  await A.js(`const l = BDGame.loadLevels(), x = l.find((l) => l.name === "Better yet (copy)"); x.arenaBg = "\ue999"; BDGame.saveLevels(l)`);
  check("a deleted painted background isn't a newer version", await A.sync(), await A.js("return document.querySelector('.hint')?.textContent"));
  const sendNewer = (what, change) => A.js(`const x = JSON.parse(atob(BDGame.encodeLevel(BDGame.normalizeLevel({ name: "New ${what}", rows: Array(12).fill("....") })))); ${change};
    const code = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(x))));
    return (await fetch(BDBackend.API + "/sync/" + BDSync.newId(), { method: "POST", headers: { "X-Owner-Key": JSON.parse(localStorage.blockdash_sync_v1).code, "Content-Type": "application/json" },
      body: JSON.stringify({ base: 0, hash: "${"b".repeat(64)}", code, art: "" }) })).status`);
  await sendNewer("block", "x.r[1] = '\\u2603...'"); await sendNewer("part", "x.zz = ['...']"); await sendNewer("sky", "x.b = 'moonbase'"); await sendNewer("shipped", "x.sk = '\\ue777'");
  await B.sync();
  for (const what of ["block", "part", "sky", "shipped"]) {
    await B.js("document.querySelectorAll('details').forEach((d) => { d.open = true; })");
    await B.press("Move here", CARD, "New " + what);
    const off = `const c = [...document.querySelectorAll("${CARD}")].find((c) => c.textContent.includes("New ${what}")); return c.textContent.includes("newer version") && [...c.querySelectorAll("button")].every((b) => b.disabled)`;
    check(`a newer ${what}: listed, but it can't be moved or played`, await until(() => B.js(off), 6000) && !(await B.find("New " + what)));
  }
  await B.js("document.querySelector('details').scrollIntoView()");
  await B.shot("too-new");
  await B.js(`const l = BDGame.loadLevels(); l[0].rows[1] = "\u2603" + l[0].rows[1].slice(1); BDGame.saveLevels(l)`);
  saves = await server("saves");
  await B.js("BDGame.showMenu(); await BDSync.run()");
  check("a newer level here isn't sent with parts missing", (await server("saves")) === saves && (await B.text()).includes("newer version"));
  await B.js(`const l = BDGame.loadLevels(); l[0].rows[1] = "." + l[0].rows[1].slice(1); BDGame.saveLevels(l)`);

  await A.js(`const code = JSON.parse(localStorage.blockdash_sync_v1).code, h = { "X-Owner-Key": code, "Content-Type": "application/json" };
    for (const l of (await (await fetch(BDBackend.API + "/sync", { headers: h })).json()).levels) if (/^New (block|part|sky|shipped)$/.test(l.title))
      await fetch(BDBackend.API + "/sync/" + l.id, { method: "POST", headers: h, body: JSON.stringify({ base: l.v, gone: true }) })`);

  // ---- the internet ----
  await A.make("Dropped"); await server("drop"); await A.sync();
  saves = await server("saves"); await A.sync(); await B.sync();
  check("a save whose answer got lost isn't sent again or doubled", (await server("saves")) === saves && (await A.names()).filter((n) => n.startsWith("Dropped")).length === 1);
  await server("off");
  await A.js("BDGame.showMenu()");
  const asked = A.asked.length;
  check("no internet: Edit opens a copy instead", await edit(A, "Dropped") && A.asked.length === asked + 1 && (await A.js(`return document.querySelector('${NAME}').value`)) === "Dropped (copy)");
  await A.type("Dropped offline", NAME);
  check("and the copy is saved here", !!(await A.find("Dropped offline")) && !!(await A.find("Dropped")));
  await back(A); await server("on"); await A.sync(); await B.sync();
  check("it goes along once there's internet again", await cloudHas(B, "Dropped offline"));

  // ---- losing things ----
  const n = (await A.levels()).length;
  await A.js("localStorage.removeItem('blockdash_levels_v1')"); await A.sync();
  check("levels this browser lost come back", (await A.levels()).length === n, `${n} -> ${(await A.levels()).length}`);
  const mine = (await A.names()).join();
  await A.press("My Levels", TABS); await A.press("Stop syncing here");
  await letIn(A, await join_(A, "Laptop again")); await A.js("BDGame.showMenu()"); await until(() => A.js("return BDSync.run()"), 6000);
  check("stopping and joining again: same levels, no copies", (await A.names()).join() === mine, mine + "\n" + (await A.names()).join());
  await server("remove " + (await B.state()).words);
  const kept = (await B.levels()).length;
  await B.js("BDGame.showMenu(); await BDSync.run()");
  check("removed: it stops, and keeps its levels", (await B.text()).includes("isn't allowed") && (await B.levels()).length === kept);
  await A.js("BDGame.showMenu(); await BDSync.run()");
  check("a removed computer's levels can be moved out", await moveHere(A, "Rocky"));
  await A.js("localStorage.clear(); BDGame.showMenu()");
  check("no sections or status without joining", !(await A.text()).includes("synced") && !(await A.js("return !!document.querySelector('details:not(.pack-tools)')")));
} catch (e) {
  check("the test ran to the end", false, e.stack);
}

console.log(failed ? `\n${failed} failed` : "\nSync works between two computers.");
py.kill(); chrome.kill(); files.close();
await sleep(500);
try { rmSync(profile, { recursive: true, force: true, maxRetries: 5 }); } catch { /* Chrome still holds it; it's in the temp folder */ }
process.exit(failed ? 1 : 0);
