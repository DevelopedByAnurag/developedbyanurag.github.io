// Static checks on the published page. Run: node --test test/*.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const html = read("index.html");
const all = (re, text = html) => [...text.matchAll(re)].map((m) => m[1]);

test("every local file the page references exists", () => {
  const refs = all(/(?:src|href)="((?!https?:|#|mailto:|tel:)[^"]+)"/g);
  assert.ok(refs.length > 5);
  for (const ref of refs) assert.ok(fs.existsSync(path.join(root, ref)), `missing ${ref}`);
});

test("every in-page link has a target", () => {
  const ids = new Set(all(/\sid="([^"]+)"/g));
  for (const anchor of all(/href="#([^"]+)"/g)) assert.ok(ids.has(anchor), `no #${anchor}`);
});

test("ids are unique", () => {
  const ids = all(/\sid="([^"]+)"/g);
  assert.strictEqual(new Set(ids).size, ids.length);
});

test("every data-shape has a generator and a look", () => {
  const scene = read("js/scene.js");
  for (const name of all(/data-shape="([^"]+)"/g)) {
    assert.match(scene, new RegExp(`\\n    ${name}: function`), `no shape ${name}`);
    assert.match(scene, new RegExp(`\\n    ${name}:\\s+\\{ x:`), `no look ${name}`);
  }
});

test("every illustration canvas has a drawing", () => {
  const art = read("js/art.js");
  for (const name of all(/data-art="([^"]+)"/g)) assert.match(art, new RegExp(`\\n    ${name}: function`));
});

test("no phone number or personal email is published", () => {
  for (const file of ["index.html", "js/play.js", "js/ui.js"]) {
    const text = read(file);
    assert.doesNotMatch(text, /98736|@gmail\.com|mailto:|tel:/i, file);
  }
});
