// Other ways to steer on a touch screen, for trying out. Add one to the address:
//   ?tilt     tilt the phone left or right, like a steering wheel. Tap anywhere to jump
//   ?stick    put a thumb down anywhere on the left half and slide it. Tap the right half to jump
//   ?follow   hold a finger where you want to go. Tap quickly, flick up, or tap with another finger to jump
// Without one: the ◀ ▶ buttons. They only change Free move and boss fights, where you steer.
// Creative always has the buttons, as a tap places a block there.
window.BDControls = (() => {
  "use strict";
  const asked = new URLSearchParams(location.search);
  const scheme = ["tilt", "stick", "follow"].find((k) => asked.has(k)) || "buttons";
  const START = 7, STOP = 4; // how far to tilt before you go, and to stop, in degrees
  const SLIDE = 12, REACH = 36; // how far to slide before you go, and how far your thumb gets from the middle, in pixels
  const FLICK = 34, QUICK = 200; // a flick up in pixels, a quick tap in milliseconds

  // How far the right side of the screen is down, in degrees, from the way the phone is turned
  const lean = (beta, gamma, angle) => {
    const b = (beta * Math.PI) / 180, g = (gamma * Math.PI) / 180;
    const down = { 0: Math.cos(b) * Math.sin(g), 90: Math.sin(b), 180: -Math.cos(b) * Math.sin(g), 270: -Math.sin(b) }[((angle % 360) + 360) % 360] || 0;
    return (Math.asin(Math.max(-1, Math.min(1, down))) * 180) / Math.PI;
  };

  // One play. o: { canvas, padRow, stage, jump(e), toast, atX(e): how far right of you a finger is, in blocks }.
  const forPlay = (S, o) => {
    if (scheme === "buttons") return null;
    o.padRow.classList.add("no-arrows");
    const go = (way) => { S.moveL = way < 0; S.moveR = way > 0; };
    const off = [];
    const on = (who, what, fn) => { who.addEventListener(what, fn); off.push(() => who.removeEventListener(what, fn)); };
    let finger = null; // the one that's steering: { id, x, y, x0, y0, at, jumped, way }
    let way = 0, tilting = false;

    if (scheme === "tilt") {
      let heard = false;
      on(window, "deviceorientation", (e) => {
        if (e.beta === null || e.gamma === null) return;
        heard = true;
        const by = lean(e.beta, e.gamma, screen.orientation ? screen.orientation.angle : window.orientation || 0);
        const next = Math.abs(by) > START ? Math.sign(by) : Math.abs(by) < STOP || Math.sign(by) !== way ? 0 : way;
        if (next === way) return;
        way = next;
        if (S.free) go(way);
      });
      const wait = setTimeout(() => { if (!heard) o.toast(window.isSecureContext ? "This device doesn't share its tilt" : "Tilt only works on the https address"); }, 2500);
      off.push(() => clearTimeout(wait));
    }

    // the stick: a square where your thumb went down, and one that goes with it
    const base = document.createElement("div"), knob = document.createElement("i");
    base.className = "slide-stick";
    base.hidden = true;
    base.append(knob);
    if (scheme === "stick") o.stage.append(base);
    const showStick = () => {
      base.hidden = !finger;
      if (!finger) return;
      const r = o.stage.getBoundingClientRect(), k = r.width / o.stage.offsetWidth || 1;
      base.style.left = (finger.x0 - r.left) / k + "px";
      base.style.top = (finger.y0 - r.top) / k + "px";
      knob.style.transform = `translate(${Math.max(-REACH, Math.min(REACH, finger.x - finger.x0))}px, 0)`;
    };
    const steer = () => {
      if (!finger || !S.free) return;
      if (scheme === "stick") {
        const dx = finger.x - finger.x0;
        if (Math.abs(dx) > REACH) finger.x0 = finger.x - Math.sign(dx) * REACH; // it comes along, so turning round is quick
        go(Math.abs(dx) > SLIDE ? Math.sign(dx) : 0);
        showStick();
      } else { // a bit of room around you, or you'd shake from side to side
        const dx = o.atX({ clientX: finger.x, clientY: finger.y });
        go(Math.abs(dx) > (S.moveL || S.moveR ? 0.2 : 0.6) ? Math.sign(dx) : 0);
      }
    };
    // A finger on the game. True if it steers, so it isn't a jump
    const down = (e) => {
      if (scheme === "tilt" || !S.free || finger) return false;
      const r = o.canvas.getBoundingClientRect();
      if (scheme === "stick" && e.clientX > r.left + r.width / 2) return false;
      finger = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, at: performance.now() };
      if (scheme === "stick") showStick();
      return true;
    };
    on(window, "pointermove", (e) => {
      if (!finger || e.pointerId !== finger.id) return;
      finger.x = e.clientX;
      finger.y = e.clientY;
      if (scheme === "follow") {
        finger.y0 = Math.max(finger.y0, finger.y); // from the lowest it's been
        if (finger.y0 - finger.y > FLICK) { finger.y0 = finger.y; finger.flicked = true; o.jump(); }
      }
    });
    const up = (e) => {
      if (!finger || (e && e.pointerId !== finger.id)) return;
      const quick = scheme === "follow" && e && e.type === "pointerup" && !finger.flicked && performance.now() - finger.at < QUICK;
      finger = null;
      go(0);
      showStick();
      if (quick) o.jump();
    };
    on(window, "pointerup", up);
    on(window, "pointercancel", up);
    on(window, "blur", () => up());

    // before each step of the game
    const step = () => {
      if (finger && performance.now() - finger.at < (scheme === "follow" ? 90 : 0)) return; // (maybe it's only a tap)
      if (!S.free) { if (finger) up(); return; }
      if (scheme !== "tilt") steer(); else if (way || tilting) { tilting = way !== 0; go(way); }
    };
    return { down, step, stop: () => { off.forEach((f) => f()); base.remove(); } };
  };
  return { scheme, forPlay, lean };
})();
