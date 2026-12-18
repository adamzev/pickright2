// A tiny pretend <canvas> for Node, just good enough to run docs/blockdash-art.js
// and read its built-in pixel art back out (fillRect, drawImage, globalAlpha,
// translate/scale). Lines, text and gradients are skipped or kept simple.
"use strict";

const NAMED = { black: [0, 0, 0], white: [255, 255, 255], red: [255, 0, 0], transparent: null };

const parseColor = (s) => {
  if (s && typeof s === "object" && s.__grad) return s.stops.length ? parseColor(s.stops[0]) : null;
  s = String(s || "").trim().toLowerCase();
  if (s in NAMED) return NAMED[s] && [...NAMED[s], 1];
  let m = s.match(/^#([0-9a-f]{3,8})$/);
  if (m) {
    let h = m[1];
    if (h.length <= 4) h = [...h].map((c) => c + c).join("");
    const n = (i) => parseInt(h.slice(i, i + 2), 16);
    return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1];
  }
  m = s.match(/^rgba?\(([^)]+)\)$/);
  if (m) {
    const p = m[1].split(/[,\s/]+/).filter(Boolean).map(parseFloat);
    return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
  }
  return null;
};

class Ctx {
  constructor(canvas) {
    this.canvas = canvas;
    this.fillStyle = "#000";
    this.strokeStyle = "#000";
    this.globalAlpha = 1;
    this.t = [1, 0, 0, 1, 0, 0]; // a b c d e f
    this.stack = [];
  }
  get data() { return this.canvas.__pixels(); }
  save() { this.stack.push({ t: [...this.t], fillStyle: this.fillStyle, globalAlpha: this.globalAlpha }); }
  restore() { const s = this.stack.pop(); if (s) Object.assign(this, s); }
  translate(x, y) { const t = this.t; t[4] += t[0] * x + t[2] * y; t[5] += t[1] * x + t[3] * y; }
  scale(x, y) { const t = this.t; t[0] *= x; t[1] *= x; t[2] *= y; t[3] *= y; }
  rotate() { /* not needed for block art */ }
  setTransform(a, b, c, d, e, f) { this.t = [a, b, c, d, e, f]; }
  resetTransform() { this.t = [1, 0, 0, 1, 0, 0]; }
  blend(x, y, r, g, b, a) {
    const { width: w, height: h } = this.canvas;
    if (x < 0 || y < 0 || x >= w || y >= h || a <= 0) return;
    const d = this.data, i = (y * w + x) * 4;
    const da = d[i + 3] / 255, oa = a + da * (1 - a);
    if (oa <= 0) return;
    d[i] = Math.round((r * a + d[i] * da * (1 - a)) / oa);
    d[i + 1] = Math.round((g * a + d[i + 1] * da * (1 - a)) / oa);
    d[i + 2] = Math.round((b * a + d[i + 2] * da * (1 - a)) / oa);
    d[i + 3] = Math.round(oa * 255);
  }
  box(x, y, w, h) {
    const t = this.t;
    const x0 = t[0] * x + t[4], y0 = t[3] * y + t[5];
    const x1 = t[0] * (x + w) + t[4], y1 = t[3] * (y + h) + t[5];
    return [Math.round(Math.min(x0, x1)), Math.round(Math.min(y0, y1)),
      Math.round(Math.max(x0, x1)), Math.round(Math.max(y0, y1))];
  }
  fillRect(x, y, w, h) {
    const c = parseColor(this.fillStyle);
    if (!c) return;
    const [ax, ay, bx, by] = this.box(x, y, w, h);
    for (let py = ay; py < by; py++) for (let px = ax; px < bx; px++) {
      this.blend(px, py, c[0], c[1], c[2], c[3] * this.globalAlpha);
    }
  }
  clearRect(x, y, w, h) {
    const [ax, ay, bx, by] = this.box(x, y, w, h);
    const W = this.canvas.width, d = this.data;
    for (let py = Math.max(0, ay); py < Math.min(this.canvas.height, by); py++) {
      for (let px = Math.max(0, ax); px < Math.min(W, bx); px++) d.fill(0, (py * W + px) * 4, (py * W + px) * 4 + 4);
    }
  }
  drawImage(img, ...a) {
    if (!img || !img.__pixels) return;
    let sx = 0, sy = 0, sw = img.width, sh = img.height, dx, dy, dw, dh;
    if (a.length === 2) [dx, dy] = a, dw = sw, dh = sh;
    else if (a.length === 4) [dx, dy, dw, dh] = a;
    else [sx, sy, sw, sh, dx, dy, dw, dh] = a;
    const [ax, ay, bx, by] = this.box(dx, dy, dw, dh);
    const src = img.__pixels();
    for (let py = ay; py < by; py++) for (let px = ax; px < bx; px++) {
      const u = Math.floor(sx + ((px - ax + 0.5) / (bx - ax)) * sw);
      const v = Math.floor(sy + ((py - ay + 0.5) / (by - ay)) * sh);
      if (u < 0 || v < 0 || u >= img.width || v >= img.height) continue;
      const i = (v * img.width + u) * 4;
      this.blend(px, py, src[i], src[i + 1], src[i + 2], (src[i + 3] / 255) * this.globalAlpha);
    }
  }
  getImageData(x, y, w, h) {
    const out = new Uint8ClampedArray(w * h * 4), W = this.canvas.width, d = this.data;
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      const sx = x + px, sy = y + py;
      if (sx < 0 || sy < 0 || sx >= W || sy >= this.canvas.height) continue;
      out.set(d.subarray((sy * W + sx) * 4, (sy * W + sx) * 4 + 4), (py * w + px) * 4);
    }
    return { width: w, height: h, data: out };
  }
  createImageData(w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; }
  putImageData(img, x, y) {
    const W = this.canvas.width, d = this.data;
    for (let py = 0; py < img.height; py++) for (let px = 0; px < img.width; px++) {
      const tx = x + px, ty = y + py;
      if (tx < 0 || ty < 0 || tx >= W || ty >= this.canvas.height) continue;
      d.set(img.data.subarray((py * img.width + px) * 4, (py * img.width + px) * 4 + 4), (ty * W + tx) * 4);
    }
  }
  createLinearGradient() { return { __grad: true, stops: [], addColorStop(_, c) { this.stops.push(c); } }; }
  createRadialGradient() { return this.createLinearGradient(); }
  createPattern() { return null; }
  measureText(s) { return { width: String(s).length * 6 }; }
}
for (const n of ["beginPath", "closePath", "moveTo", "lineTo", "stroke", "fill", "rect", "arc",
  "strokeRect", "fillText", "strokeText", "clip", "quadraticCurveTo", "bezierCurveTo", "ellipse", "setLineDash"]) {
  Ctx.prototype[n] = function () {};
}

// Make a jsdom window's canvases use the pretend context.
const install = (w) => {
  const P = w.HTMLCanvasElement.prototype;
  P.__pixels = function () {
    const n = this.width * this.height * 4;
    if (!this.__px || this.__px.length !== n) this.__px = new Uint8ClampedArray(n);
    return this.__px;
  };
  P.getContext = function () { return this.__ctx || (this.__ctx = new Ctx(this)); };
  P.toDataURL = () => "";
};

module.exports = { install };
