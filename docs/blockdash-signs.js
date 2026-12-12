// Signs (Adam's son's idea): a wooden sign on a post that shows the words you
// typed. It can point: left and right signs have a pointed end, up and down
// ones an arrow. Just for looks: you run right past it.
// Its setting is a level note "R:words" (N none, L left, R right, U up, D down).
window.BDSigns = (() => {
  "use strict";
  const ARROWS = [["N", "No arrow"], ["L", "⬅ Points left"], ["R", "➡ Points right"], ["U", "⬆ Points up"], ["D", "⬇ Points down"]];
  const MAX = 60; // letters

  const valid = (v) => typeof v === "string" && /^[NLRUD]:/.test(v) && v.slice(2).trim() !== "";
  const parse = (v) => (valid(v) ? { dir: v[0], text: v.slice(2, 2 + MAX) } : { dir: "N", text: "" });
  const make = (dir, text) => dir + ":" + (text.trim().slice(0, MAX) || "Hello!");

  // the board over one sign, sitting on its post; (px, py) is the square's top-left on screen
  const drawOne = (ctx, note, px, py, TS) => {
    const { dir, text } = parse(note);
    if (!text) return;
    ctx.save();
    ctx.font = `bold ${Math.round(TS * 0.3)}px ui-sans-serif, system-ui, sans-serif`;
    const tw = ctx.measureText(text).width;
    const h = TS * 0.5, pad = TS * 0.16;
    const tip = dir === "L" || dir === "R" ? h * 0.5 : 0; // the pointed end
    const w = Math.max(TS * 0.9, tw + pad * 2);
    const cx = px + TS / 2;
    let left = cx - w / 2;
    // a pointing board leans its point out past the post
    if (dir === "R") left += tip / 2;
    if (dir === "L") left -= tip / 2;
    const top = py + TS * 0.05, right = left + w, mid = top + h / 2;

    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(right, top);
    if (dir === "R") ctx.lineTo(right + tip, mid);
    ctx.lineTo(right, top + h);
    ctx.lineTo(left, top + h);
    if (dir === "L") ctx.lineTo(left - tip, mid);
    ctx.closePath();
    ctx.fillStyle = "#c58b4c";
    ctx.fill();
    ctx.lineWidth = Math.max(2, TS * 0.06);
    ctx.strokeStyle = "#5a3517";
    ctx.stroke();
    // a wood grain line
    ctx.strokeStyle = "rgba(90, 53, 23, 0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(left + pad / 2, top + h * 0.78);
    ctx.lineTo(right - pad / 2, top + h * 0.78);
    ctx.stroke();

    ctx.fillStyle = "#2b1606";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, (left + right) / 2, mid + 1);

    if (dir === "U" || dir === "D") {
      const ay = dir === "U" ? top - TS * 0.05 : top + h + TS * 0.05;
      const s = dir === "U" ? -1 : 1, a = TS * 0.18;
      ctx.beginPath();
      ctx.moveTo(cx, ay + s * a);
      ctx.lineTo(cx - a, ay);
      ctx.lineTo(cx + a, ay);
      ctx.closePath();
      ctx.fillStyle = "#ffd54a";
      ctx.fill();
      ctx.strokeStyle = "#5a3517";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  };

  // every sign in columns x0..x1 of a grid; offX shifts for the camera
  const drawAll = (ctx, grid, notes, TS, SIGN, baseOf, x0, x1, offX) => {
    for (let y = 0; y < grid.length; y++) {
      for (let x = Math.max(0, x0); x <= Math.min(x1, grid[y].length - 1); x++) {
        if (baseOf(grid[y][x]) === SIGN) drawOne(ctx, notes[x + "," + y], x * TS + offX, y * TS, TS);
      }
    }
  };

  return { ARROWS, MAX, valid, parse, make, drawAll };
})();
