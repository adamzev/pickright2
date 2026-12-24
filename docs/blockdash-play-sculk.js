// Sculk (Adam's son's design, for the Deep Dark): Sculk is a plain building
// block. A Sculk sensor notices you if you come near it, and the screen goes
// dark for a few seconds: you can only see a little circle around yourself.
// A Sculk golden apple detector notices you only if you've eaten a golden
// apple, and then powers the wires touching it.
window.BDPlaySculk = (S, P, BD) => {
  "use strict";
  const { APPLE_DETECTOR, APPLE_DETECTOR_ON, PLAYER_H, PLAYER_W, SCULK_SENSOR, toast } = BD;
  const { canvas, ctx, TS } = P;

  const NEAR = 2.5; // squares from you to the sensor that count as near
  const DARK_TIME = 4; // seconds of darkness
  const REARM = 2; // seconds after the dark lifts before sensors notice you again
  const FADE = 0.4; // seconds to go dark, and to come back
  // How dark a sensor makes it (set on each sensor in the Level Maker):
  // how much of the screen goes black, and how far you can still see, in squares
  const LEVELS = { 1: { black: 0.6, see: 3.5 }, 2: { black: 0.82, see: 2.8 }, 3: { black: 0.96, see: 2.2 } };

  // A golden apple detector senses an eaten golden apple near it, and powers wires
  const senseApples = () => {
    if (!(S.apples > 0)) return;
    const cx = S.player.x + PLAYER_W / 2, cy = S.player.y + PLAYER_H / 2;
    let found = false;
    for (let y = Math.floor(cy - NEAR); y <= Math.floor(cy + NEAR); y++) {
      for (let x = Math.floor(cx - NEAR); x <= Math.floor(cx + NEAR); x++) {
        if (!S.grid[y] || S.grid[y][x] !== APPLE_DETECTOR || Math.hypot(x + 0.5 - cx, y + 0.5 - cy) > NEAR) continue;
        S.grid[y][x] = APPLE_DETECTOR_ON;
        P.sparkle(x + 0.5, y + 0.2, ["#ffd54a", "#3fe0ff", "#ffffff"]);
        found = true;
      }
    }
    if (found) { P.updatePower(); toast("🍎 The detector sensed your golden apple!"); }
  };

  const updateSculk = (dt) => {
    senseApples();
    if (S.darkT > 0) S.darkT = Math.max(0, S.darkT - dt);
    else if (S.rearmT > 0) S.rearmT = Math.max(0, S.rearmT - dt);
    if (S.darkT > 0 || S.rearmT > 0) return;
    const cx = S.player.x + PLAYER_W / 2, cy = S.player.y + PLAYER_H / 2;
    for (let y = Math.floor(cy - NEAR); y <= Math.floor(cy + NEAR); y++) {
      for (let x = Math.floor(cx - NEAR); x <= Math.floor(cx + NEAR); x++) {
        if (!S.grid[y] || S.grid[y][x] !== SCULK_SENSOR) continue;
        if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) > NEAR) continue;
        S.darkT = DARK_TIME;
        S.rearmT = REARM;
        S.darkLevel = LEVELS[P.notes && P.notes[x + "," + y]] ? +P.notes[x + "," + y] : 1;
        S.sensorHit = { x, y, t: S.time };
        P.sparkle(x + 0.5, y + 0.2, ["#3fe0ff", "#0f4a5a", "#ffffff"]);
        toast("🌑 The sculk sensor heard you!");
        return;
      }
    }
  };

  // drawn over the level: black, with a small window of light around you
  const drawDark = () => {
    if (!(S.darkT > 0)) return;
    const left = S.darkT, gone = DARK_TIME - S.darkT;
    const k = Math.min(1, gone / FADE, left / FADE);
    const { black, see } = LEVELS[S.darkLevel] || LEVELS[1];
    // (drawn after the camera's up-and-down shift is undone, so take camY off here)
    const px = (S.player.x + PLAYER_W / 2 - S.camX) * TS * S.zoom, py = (S.player.y + PLAYER_H / 2 - S.camY) * TS * S.zoom;
    const g = ctx.createRadialGradient(px, py, TS * see * 0.5, px, py, TS * see);
    g.addColorStop(0, "rgba(0, 0, 0, 0)");
    g.addColorStop(1, `rgba(2, 6, 10, ${(black * k).toFixed(3)})`);
    ctx.save();
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  };

  return { updateSculk, drawDark };
};
