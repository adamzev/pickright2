#!/usr/bin/env node
// Starts every server Block Dash uses on this computer, in one window:
//   the game                 http://localhost:8765/blockdash.html  (docs/)
//   the robot replay viewer  http://localhost:8766/robot/viewer.html (robot/serve.js)
//   the admin pages          http://127.0.0.1:8790/                (../pickright2-backend/scripts/admin.py)
//
//   npm run servers        (or: node start-servers.js)
//
// Ctrl+C stops them all. The admin pages need your AWS login (`aws login`)
// and the backend next to this folder (or set BACKEND_DIR); without the
// backend, the other two still start.
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const BACKEND = process.env.BACKEND_DIR || path.join(ROOT, "..", "pickright2-backend");
const PYTHON = process.platform === "win32" ? "python" : "python3";

const servers = [
  { name: "game", cmd: PYTHON, args: [path.join(ROOT, "serve-nocache.py"), "8765"], cwd: path.join(ROOT, "docs"), url: "http://localhost:8765/blockdash.html" },
  { name: "robot", cmd: process.execPath, args: ["robot/serve.js"], cwd: ROOT, url: "http://localhost:8766/robot/viewer.html" },
  { name: "admin", cmd: PYTHON, args: ["scripts/admin.py"], cwd: BACKEND, url: "http://127.0.0.1:8790/",
    env: { GAME_DIR: path.join(ROOT, "docs") } },
];

const running = [];
for (const s of servers) {
  if (!fs.existsSync(s.cwd)) {
    console.log(`[${s.name}] not started: can't find ${s.cwd}`);
    continue;
  }
  const child = spawn(s.cmd, s.args, { cwd: s.cwd, env: { ...process.env, PYTHONUNBUFFERED: "1", ...(s.env || {}) } });
  const tag = `[${s.name}]`.padEnd(8);
  let busy = false; // its port is taken: most likely it's already running from before
  const show = (data) => {
    const text = data.toString();
    if (/EADDRINUSE|address already in use|Only one usage of each socket address/i.test(text)) {
      if (!busy) console.log(`${tag} already running (its port is in use): ${s.url}`);
      busy = true;
    }
    if (busy) return;
    for (const line of text.split(/\r?\n/)) if (line.trim()) console.log(`${tag} ${line}`);
  };
  child.stdout.on("data", show);
  child.stderr.on("data", show);
  child.on("exit", (code) => { if (!busy) console.log(`${tag} stopped${code ? ` (code ${code})` : ""}`); });
  running.push(child);
  console.log(`${tag} ${s.url}`);
}

const stopAll = () => {
  for (const c of running) if (c.exitCode == null) c.kill();
  process.exit(0);
};
process.on("SIGINT", stopAll);
process.on("SIGTERM", stopAll);
