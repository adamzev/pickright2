// Serves the repo for the replay viewer on port 8766 (not the game's 8765, so
// the viewer's saves never mix with real ones). Open the printed address.
const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");
const { spawn } = require("child_process");
const ROOT = path.join(__dirname, "..");
const PORT = +process.env.PORT || 8766;
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".mp3": "audio/mpeg" };

// POST /solve: the Level Maker's 🤖 Robot button (docs/blockdash-robotline.js).
// Only for the game on this computer, and one level at a time: asking again,
// or closing the page, stops the last one. Each gets at most 2 GB and 75 s.
const OURS = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const MOST = 20e6; // bytes: a level and every block he's drawn
let working = null;
function solveOne(req, res) {
  const origin = req.headers.origin || "";
  if (!OURS.test(origin)) { res.writeHead(403); res.end(); return; }
  // the page gets each line as it comes: { soFar } while it's trying, then the answer
  const open = () => { if (!res.headersSent) res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store", "Access-Control-Allow-Origin": origin }); };
  const say = (o) => {
    if (res.writableEnded || res.destroyed) return;
    open();
    res.end(typeof o === "string" ? o : JSON.stringify(o));
  };
  let body = "", size = 0;
  req.setEncoding("utf8");
  req.on("data", (d) => { size += d.length; if (size > MOST) req.destroy(); else body += d; });
  req.on("end", () => {
    if (working) working.kill();
    if (os.freemem() < 3 * 1024 ** 3) { say({ error: "memory" }); return; }
    const child = working = spawn(process.execPath, ["--max-old-space-size=2000", path.join(__dirname, "solve-one.js")], { cwd: ROOT, windowsHide: true });
    const timer = setTimeout(() => child.kill(), 75000);
    let out = "", err = "", answer = null;
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (d) => {
      const lines = (out + d).split("\n");
      out = lines.pop();
      for (const l of lines) {
        if (l.startsWith('{"beaten"')) answer = l;
        else if (l.startsWith('{"soFar"') && !res.writableEnded && !res.destroyed) { open(); res.write(l + "\n"); }
      }
    });
    child.stderr.on("data", (d) => { err = (err + d).slice(-2000); });
    child.stdin.on("error", () => { /* it was stopped before it read the level */ });
    child.on("error", () => say({ error: "failed" }));
    child.on("close", (code) => {
      clearTimeout(timer);
      if (working === child) working = null;
      const line = answer;
      if (!line) console.log(`robot stopped (${code}): ` + err.trim().split("\n").slice(-3).join(" | "));
      say(line || { error: "failed" });
    });
    res.on("close", () => { if (child.exitCode === null) child.kill(); });
    child.stdin.end(body);
  });
}

http.createServer((req, res) => {
  if (req.method === "POST" && req.url === "/solve") { solveOne(req, res); return; }
  const url = decodeURIComponent(req.url.split("?")[0]);
  const file = path.join(ROOT, url);
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); res.end(); return; }
  // a folder: list its .json files (the viewer's list of replays)
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    const list = fs.readdirSync(file).filter((f) => f.endsWith(".json")).map((f) => {
      try { const o = JSON.parse(fs.readFileSync(path.join(file, f), "utf8")); return { file: f, name: o.name, beaten: o.beaten, difficulty: o.difficulty && { score: o.difficulty.score, rating: o.difficulty.rating } }; } catch (e) { return { file: f, name: f }; }
    });
    res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    res.end(JSON.stringify(list));
    return;
  }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end("not found"); return; }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
    res.end(data);
  });
}).listen(PORT, "127.0.0.1", () => console.log(`Robot replay viewer: http://localhost:${PORT}/robot/viewer.html`));
