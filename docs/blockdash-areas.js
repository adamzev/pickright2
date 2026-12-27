// New area unlocked (his idea): walk into the invisible New area block and the
// game stops for a moment while a padlock springs open and the area's name, which
// you type on the block, slams down. Each name shows once until you start the
// level again. Jump skips it. The name is a level note, like a Dialog's words.
window.BDAreas = (() => {
  "use strict";
  const MAX = 24; // letters in a name
  const SHOW = 5; // seconds (3 was too fast to read, he found)
  const OPEN = 0.7, NAME = 0.95; // when the lock springs open, and when the name lands
  const SKIP = 2.8; // jump can't skip it before this, so there's always time to read the name
  const FONT = '"Press Start 2P", ui-monospace, monospace';
  const part = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));

  // the padlock, in squares of q: (cx, cy) is the middle of its body
  const lock = (ctx, cx, cy, q, open) => {
    const box = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(Math.round(cx + x * q), Math.round(cy + y * q), Math.ceil(w * q), Math.ceil(h * q)); };
    const up = -2.5 * open; // the loop lifts, and its right leg comes out
    box("#0c0c11", -4, -10 + up, 8, 2);
    box("#0c0c11", -5, -9 + up, 3, 6 - up);
    box("#0c0c11", 2, -9 + up, 3, open ? 4 : 6);
    box("#c9c9d6", -3.5, -9.3 + up, 7, 1.3);
    box("#c9c9d6", -4.3, -8.5 + up, 1.6, 5.5 - up);
    box("#c9c9d6", 2.7, -8.5 + up, 1.6, open ? 3 : 5.5);
    box("#0c0c11", -7, -4, 14, 10);
    box("#ffd54a", -6, -3, 12, 8);
    box("#fff3b0", -6, -3, 12, 1.5);
    box("#c08a1e", -6, 3.5, 12, 1.5);
    box("#0c0c11", -1, -0.5, 2, 3.5);
  };

  const draw = (ctx, w, h, name, t, calm) => {
    const seen = Math.min(part(t, 0, 0.2), 1 - part(t, SHOW - 0.3, SHOW)); // fades in and out
    ctx.save();
    ctx.globalAlpha = seen;
    ctx.fillStyle = "rgba(12, 12, 17, 0.6)";
    ctx.fillRect(0, 0, w, h);
    const top = h * 0.2, tall = h * 0.6, q = h / 90;
    ctx.fillStyle = "#1b1b22";
    ctx.fillRect(0, top, w, tall);
    ctx.fillStyle = "#ffd54a";
    ctx.fillRect(0, top, w, 5);
    ctx.fillRect(0, top + tall - 5, w, 5);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // the lock rattles, then springs open and sparks fly
    const rattle = !calm && t > 0.25 && t < OPEN ? Math.sin(t * 70) * q * 0.8 : 0;
    const lx = w / 2 + rattle, ly = top + tall * 0.32;
    if (t > OPEN) {
      const age = t - OPEN;
      for (let i = 0; i < (calm ? 8 : 22); i++) {
        const a = i * 2.4, far = q * (7 + (i % 4) * 4) * part(age, 0, 0.6);
        ctx.globalAlpha = seen * (1 - part(age, 0.3, 0.9));
        ctx.fillStyle = ["#ffd54a", "#ffffff", "#4fe0d8"][i % 3];
        ctx.fillRect(lx + Math.cos(a) * far, ly + Math.sin(a) * far, q * 1.4, q * 1.4);
      }
      ctx.globalAlpha = seen;
    }
    lock(ctx, lx, ly, q, part(t, OPEN, OPEN + 0.12));

    if (t > OPEN) {
      ctx.fillStyle = "#c9c9d6";
      ctx.font = `${Math.round(h * 0.032)}px ${FONT}`;
      ctx.fillText("NEW AREA UNLOCKED!", w / 2, top + tall * 0.58);
    }
    if (t > NAME) {
      const words = String(name).toUpperCase();
      let size = h * 0.095;
      ctx.font = `${Math.round(size)}px ${FONT}`;
      size *= Math.min(1, w * 0.86 / ctx.measureText(words).width); // a long name gets smaller to fit
      if (!calm) size *= 1 + 0.8 * (1 - part(t, NAME, NAME + 0.14)); // it slams down
      ctx.font = `${Math.round(size)}px ${FONT}`;
      const y = top + tall * 0.79, off = Math.max(2, size * 0.09);
      ctx.fillStyle = "#7a4a00";
      ctx.fillText(words, w / 2 + off, y + off, w); // (with a most-width: the player's own words, so they're never translated)
      ctx.fillStyle = "#ffd54a";
      ctx.fillText(words, w / 2, y, w);
    }
    ctx.restore();
  };

  return { MAX, SHOW, SKIP, OPEN, NAME, draw };
})();
