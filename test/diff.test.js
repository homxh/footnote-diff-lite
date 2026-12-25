const { test } = require("node:test");
const assert = require("node:assert");
const { diffTokens, extractNumbers, pairNumbers } = require("../diff.js");

test("extractNumbers parses money, percent, parentheses negatives", () => {
  const nums = extractNumbers("Debt was $1,240.5 million at 5.25%. Charges were ($12.4) million.");
  assert.strictEqual(nums.length, 3);
  assert.strictEqual(nums[0].value, 1240.5e6);
  assert.strictEqual(nums[1].value, 5.25);
  assert.strictEqual(nums[1].isPercent, true);
  assert.strictEqual(nums[2].value, -12.4e6);
});

test("pairNumbers computes delta and percent change", () => {
  const rows = pairNumbers(extractNumbers("Total $200 million."), extractNumbers("Total $150 million."));
  assert.strictEqual(rows[0].delta, -50e6);
  assert.strictEqual(rows[0].pctChange, -25);
  assert.strictEqual(rows[0].changed, true);
});

test("diffTokens marks one changed word", () => {
  const parts = diffTokens("rate was 5 percent", "rate was 4 percent");
  assert.ok(parts.some((p) => p.type === "del" && p.text === "5"));
  assert.ok(parts.some((p) => p.type === "add" && p.text === "4"));
  const same = diffTokens("a b c", "a b c");
  assert.ok(same.every((p) => p.type === "same"));
});
