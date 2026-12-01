// Slow devices draw only the first part of each shape, so that part must still show the whole shape.
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const window = { AB: { inits: [], clamp: (v, a, b) => Math.min(b, Math.max(a, v)), lerp: (a, b, t) => a + (b - a) * t } };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../js/scene.js"), "utf8"), { window, Float32Array, Math });
const shapes = window.AB.shapes;

const N = 6500;
/* how far the points reach on each side of each axis */
function extent(points, count) {
  const box = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < count; i++) {
    for (let axis = 0; axis < 3; axis++) {
      box[axis * 2] = Math.min(box[axis * 2], points[i * 3 + axis]);
      box[axis * 2 + 1] = Math.max(box[axis * 2 + 1], points[i * 3 + axis]);
    }
  }
  return box;
}

/* "hi" needs a canvas, so it is covered by the browser checks instead */
for (const name of Object.keys(shapes).filter((n) => n !== "hi")) {
  test(`${name}: the first 55% of points cover the whole shape`, () => {
    const points = shapes[name](N);
    const whole = extent(points, N);
    const part = extent(points, Math.round(N * 0.55));
    whole.forEach((edge, k) => assert.ok(Math.abs(edge - part[k]) < 0.12, `${name} edge ${k}: ${part[k].toFixed(2)} vs ${edge.toFixed(2)}`));
  });

  test(`${name}: same points every time, all finite`, () => {
    const a = shapes[name](N);
    assert.deepStrictEqual(a, shapes[name](N));
    assert.ok(a.every(Number.isFinite));
  });
}
