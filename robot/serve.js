// Serves the repo for the replay viewer on port 8766 (not the game's 8765, so
// the viewer's saves never mix with real ones). Open the printed address.
const http = require("http");
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const PORT = +process.env.PORT || 8766;
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".mp3": "audio/mpeg" };
http.createServer((req, res) => {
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
