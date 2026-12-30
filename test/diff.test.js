const { test } = require("node:test");
const assert = require("node:assert");
const { diffTokens, extractNumbers, pairNumbers } = require("../diff.js");
const { execFileSync } = require("node:child_process");

test("extractNumbers parses money, percent, parentheses negatives", () => {
  const nums = extractNumbers("Debt was $1,240.5 million at 5.25%. Charges were ($12.4) million.");
  assert.strictEqual(nums.length, 3);
  assert.strictEqual(nums[0].value, 1240.5e6);
  assert.strictEqual(nums[1].value, 5.25);
  assert.strictEqual(nums[1].isPercent, true);
  assert.strictEqual(nums[2].value, -12.4e6);
});

test("negative signs and parentheses preserve units and percentages", () => {
  const nums = extractNumbers("Losses were -$12 million, $-4 thousand, -5%, ($2 million), and ($3) billion.");
  assert.deepStrictEqual(nums.map((n) => n.value), [-12e6, -4e3, -5, -2e6, -3e9]);
  assert.strictEqual(nums[2].isPercent, true);
});

test("zero percentage base has no relative percentage change", () => {
  const [row] = pairNumbers(extractNumbers("Rate 0%."), extractNumbers("Rate 5%."));
  assert.strictEqual(row.delta, 5);
  assert.strictEqual(row.pctChange, null);
  assert.strictEqual(row.changed, true);
});

test("wrapped amounts and decimal amounts retain their actual source sentence", () => {
  const nums = extractNumbers("Earlier was $1.5 million. Debt was $1,240\nmillion. Again $1.5 million.");
  assert.deepStrictEqual(nums.map((n) => n.sentence), ["Earlier was $1.5 million.", "Debt was $1,240 million.", "Again $1.5 million."]);
  assert.strictEqual(nums[1].value, 1240e6);
});

test("oversized inputs and token matrices fail promptly", () => {
  execFileSync(process.execPath, ["-e", `
    const assert = require('node:assert');
    const { diffTokens, extractNumbers } = require('./diff.js');
    assert.throws(() => diffTokens('x'.repeat(100001), 'x'), RangeError);
    assert.throws(() => extractNumbers('9'.repeat(100001)), RangeError);
    assert.throws(() => diffTokens('word '.repeat(600), 'word '.repeat(600)), RangeError);
    assert.deepStrictEqual(extractNumbers('9'.repeat(100000)), []);
  `], { cwd: require('node:path').join(__dirname, '..'), timeout: 3000 });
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
