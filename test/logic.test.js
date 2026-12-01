// Offline tests for the pure logic behind the toy agent. Run: node --test test/
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const { mask, route } = require("../js/play.js");

test("masks email and phone before routing", () => {
  const out = mask("Reset the password for sam@example.com and call +91 90000 00000 when it is done");
  assert.strictEqual(out.text, "Reset the password for <EMAIL> and call <PHONE> when it is done");
  assert.strictEqual(out.count, 2);
});

test("masks IP, AWS-style key and card-like numbers", () => {
  const out = mask("host 10.0.0.12 key AKIAABCDEFGHIJKLMNOP card 4111 1111 1111 1111");
  assert.strictEqual(out.text, "host <IP> key <AWS_KEY> card <CARD>");
});

for (const phone of ["+919000000000", "+91-90000-00000", "+91 90000 00000", "9000000000", "+19005550100", "+1 555 123 4567", "555-123-4567"]) {
  test(`masks the whole phone number ${phone}`, () => assert.strictEqual(mask(`call ${phone} now`).text, "call <PHONE> now"));
}

test("leaves ordinary text alone and is repeatable", () => {
  assert.strictEqual(mask("ship it on Friday at 10").count, 0);
  assert.strictEqual(mask("a@b.io").text, mask("a@b.io").text);
});

for (const [request, skill] of [
  ["Reset the password for <EMAIL> and call <PHONE> when it is done", "identity.reset"],
  ["Find the travel reimbursement policy document", "docs.search"],
  ["Create a ticket: the staging deploy pipeline is failing since 9am", "ticket.create"],
  ["Show error logs and latency for server <IP>", "ops.diagnose"],
]) {
  test(`routes to ${skill}`, () => assert.strictEqual(route(request).best.name, skill));
}

test("refuses to guess when nothing matches", () => {
  assert.strictEqual(route("Please make me a sandwich").best, null);
  assert.strictEqual(route("").best, null);
});
