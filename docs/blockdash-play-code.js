// Block Dash play screen: the Glitchy link (his design, for his level The Code).
// A glitchy thing floats in the level saying the game's own web address. Get to
// it and everything stops until you click it (or press jump). Then you're
// somewhere made of 1s and 0s, all red. They start to move and flip, one by one,
// until all the code is green, and you go on to the next level.
//
// It's only a picture of a link: nothing leaves the game.
window.BDPlayCode = (S, P, BD) => {
  "use strict";
  const { Art, baseOf, clamp, drawLink, LINK, PLAYER_H, PLAYER_W } = BD;
  const { canvas, ctx, hero, TS } = P;
  const NEAR = 1.5; // blocks before the link that you stop
  const READ = 0.6; // seconds before a press counts, so a jump you were mashing doesn't
  const HINT = 2.5; // seconds before it says what to do
  const CELL = 30; // one digit's square
  const STILL = 1.2, MOVING = 2, GREEN = 8, END = 9.6; // seconds: red and still; all moving; all green; done
  const hash = (n) => { const v = Math.sin(n * 78.233 + 4.1) * 43758.5453; return v - Math.floor(v); };

  // the links in the level itself (arenas and dimensions can't have them)
  const links = [];
  P.level.rows.forEach((row, y) => [...row].forEach((ch, x) => { if (baseOf(ch) === LINK) links.push([x, y]); }));

  // reaching a link's column is enough, however high up it floats
  const nearLink = () => {
    if (!links.length || S.creative || S.inBoss || S.sift || S.tiny || S.box || S.mini || S.zombie) return false;
    const right = S.player.x + PLAYER_W;
    const hit = links.find(([x]) => right >= x - NEAR && S.player.x < x + 1);
    if (!hit) return false;
    S.state = "link";
    S.holding = false;
    S.link = { t: 0, x: hit[0], y: hit[1] };
    return true;
  };
  const enterCode = () => {
    if (S.state !== "link" || S.link.t < READ) return;
    S.state = "code";
    S.codeT = 0;
  };
  const box = () => { const w = Math.min(canvas.width * 0.86, 640); return { w, h: w * 0.17, x: canvas.width / 2, y: canvas.height * 0.42 }; };
  // a click or tap, in canvas pixels: only on the link counts
  const clickLink = (x, y) => {
    const b = box(), spare = 14;
    if (Math.abs(x - b.x) <= b.w / 2 + spare && Math.abs(y - b.y) <= b.h / 2 + spare) enterCode();
  };
  const updateCode = (dt) => {
    if (S.state === "link") { S.link.t += dt; return; }
    S.codeT += dt;
    if (S.codeT >= END) P.goStraightOn("code");
  };

  // ---- drawing ----
  const DIGITS = [["###", "#.#", "#.#", "#.#", "###"], [".#.", "##.", ".#.", ".#.", "###"]];
  const digit = (one, x, y, u, wide) => {
    DIGITS[one ? 1 : 0].forEach((row, j) => {
      for (let i = 0; i < 3; i++) if (row[i] === "#") ctx.fillRect(x + (i - 1.5) * u * wide, y + (j - 2.5) * u, Math.max(1, u * wide), u);
    });
  };
  const drawWorld = (t) => {
    const W = canvas.width, Hh = canvas.height;
    const cols = Math.ceil(W / CELL), rows = Math.ceil(Hh / CELL) + 1, tall = rows * CELL;
    ctx.fillStyle = "#050308";
    ctx.fillRect(0, 0, W, Hh);
    const go = Math.max(0, t - STILL), speed = go < MOVING ? go * go / (2 * MOVING) : go - MOVING / 2; // starts moving slowly
    for (let c = 0; c < cols; c++) {
      const fall = speed * (24 + 60 * hash(c)) * (c % 3 === 1 ? -1 : 1); // some columns go up
      for (let r = 0; r < rows; r++) {
        const id = c * 61 + r;
        // when this one flips: only a few at first, then more and more
        const at = STILL + 0.4 + (GREEN - STILL - 0.7) * Math.sqrt(hash(id + 0.5));
        const k = clamp((t - at) / 0.3, 0, 1), green = k >= 0.5;
        const was = hash(id * 3.7) > 0.5;
        const y = (((r * CELL + fall) % tall) + tall) % tall - CELL / 2;
        const glow = 0.45 + 0.55 * hash(id * 1.9);
        ctx.globalAlpha = k > 0 && k < 1 ? 1 : glow;
        ctx.fillStyle = green ? "#3dff6e" : "#ff3b3b";
        digit(green ? !was : was, (c + 0.5) * CELL, y, CELL / 7.5, Math.max(0.12, Math.abs(1 - 2 * k)));
      }
    }
    ctx.globalAlpha = 1;
    // you, floating in the middle of it
    const h = TS * 1.7, w = h * PLAYER_W / PLAYER_H, y = Hh / 2 + Math.sin(t * 1.6) * TS * 0.25;
    ctx.fillStyle = "rgba(5, 3, 8, 0.8)";
    ctx.fillRect(W / 2 - w * 0.85, y - h * 0.65, w * 1.7, h * 1.3);
    Art.drawPlayer(ctx, W / 2 - w / 2, y - h / 2, w, h, 0, hero);
  };

  // z: how much the level is zoomed
  const drawCode = (z) => {
    if (!links.length) return;
    canvas.style.cursor = S.state === "link" ? "pointer" : "";
    if (S.state === "code" || (S.state === "win" && S.stayBlack === "code")) { drawWorld(S.state === "win" ? END : S.codeT); return; }
    if (S.state !== "link") return;
    const { t, x, y } = S.link, b = box(), k = clamp(t / 0.5, 0, 1), e = 1 - (1 - k) * (1 - k);
    ctx.fillStyle = `rgba(6, 4, 12, ${0.65 * e})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // it comes up from where it floats to the middle of the screen
    const fx = (x + 0.5 - S.camX) * TS * z, fy = (y + 0.5 - S.camY) * TS * z, fw = BD.LINK_W * TS * z;
    drawLink(ctx, fx + (b.x - fx) * e, fy + (b.y - fy) * e, fw + (b.w - fw) * e, S.time);
    if (t > HINT) {
      ctx.globalAlpha = clamp((t - HINT) / 0.6, 0, 1);
      ctx.fillStyle = "#f4f0ff";
      ctx.font = "bold 20px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText("Click it?", b.x, b.y + b.h);
      ctx.globalAlpha = 1;
    }
  };

  return { nearLink, enterCode, clickLink, updateCode, drawCode };
};
