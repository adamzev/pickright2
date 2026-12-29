#!/usr/bin/env node
// Starts every server Block Dash uses on this computer, in one window:
//   the game                 http://localhost:8765/blockdash.html  (docs/)
//   the robot replay viewer  http://localhost:8766/robot/viewer.html (robot/serve.js)
//   the admin pages          http://127.0.0.1:8790/                (../pickright2-backend/scripts/admin.py)
//
//   npm run servers        (or: node start-servers.js)
//
// Ctrl+C stops them all. The admin pages open without your AWS login, but need
// it (`aws login`) to show anything from AWS. They also need the backend next to
// this folder (or set BACKEND_DIR); without it, the other two still start.
const { spawn, spawnSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

// Python reads an `aws login` with a package (awscrt) that Windows can block.
// Then it asks this script for the login instead (awsEnv, below), and this asks
// the aws command. The keys go straight to Python: nothing is saved or shown.
if (process.argv[2] === "--aws-login") {
  const env = { ...process.env };
  for (const k of ["AWS_CONFIG_FILE", "AWS_PROFILE"]) {
    if (env["BLOCKDASH_" + k]) env[k] = env["BLOCKDASH_" + k];
    else delete env[k];
  }
  const got = spawnSync("aws", ["configure", "export-credentials", "--format", "process"], { env, encoding: "utf8" });
  // Not logged in: a made-up key, so the pages still open and say to log in. It
  // runs out in 5 minutes, so Python asks again and a new login just works.
  process.stdout.write(got.status === 0 ? got.stdout : JSON.stringify({ Version: 1, AccessKeyId: "not-logged-in",
    SecretAccessKey: "not-logged-in", SessionToken: "not-logged-in", Expiration: new Date(Date.now() + 300000).toISOString() }));
  process.exit(0);
}

const ROOT = __dirname;
const BACKEND = process.env.BACKEND_DIR || path.join(ROOT, "..", "pickright2-backend");
const PYTHON = process.platform === "win32" ? "python" : "python3";

// Extra settings for the admin pages when Python can't read the login itself
const awsEnv = () => {
  if (!fs.existsSync(BACKEND)) return {};
  if (spawnSync(PYTHON, ["-c", "import awscrt.auth"]).status === 0) return {};
  const region = spawnSync("aws", ["configure", "get", "region"], { encoding: "utf8" });
  if (region.error) return {}; // no aws command either
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "blockdash-aws-")), "config");
  const quote = (p) => `"${p.replace(/\\/g, "/")}"`;
  fs.writeFileSync(file, `[default]\nregion = ${region.stdout.trim() || "us-east-1"}\n` +
    `credential_process = ${quote(process.execPath)} ${quote(__filename)} --aws-login\n`);
  process.on("exit", () => { try { fs.rmSync(path.dirname(file), { recursive: true }); } catch (e) { /* it's only a temp file */ } });
  console.log("[admin]  Python can't read the AWS login on this computer, so the aws command passes it on");
  return { AWS_CONFIG_FILE: file, AWS_PROFILE: "default",
    BLOCKDASH_AWS_CONFIG_FILE: process.env.AWS_CONFIG_FILE || "", BLOCKDASH_AWS_PROFILE: process.env.AWS_PROFILE || "" };
};

const servers = [
  { name: "game", cmd: PYTHON, args: [path.join(ROOT, "serve-nocache.py"), "8765"], cwd: path.join(ROOT, "docs"), url: "http://localhost:8765/blockdash.html" },
  { name: "robot", cmd: process.execPath, args: ["robot/serve.js"], cwd: ROOT, url: "http://localhost:8766/robot/viewer.html" },
  { name: "admin", cmd: PYTHON, args: ["scripts/admin.py"], cwd: BACKEND, url: "http://127.0.0.1:8790/",
    env: { GAME_DIR: path.join(ROOT, "docs"), ...awsEnv() } },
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
