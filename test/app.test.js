const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

function app() {
  const tbody = { innerHTML: "", textContent: "" };
  const elements = Object.fromEntries(["prior", "current", "status", "diff", "numbers", "sample", "compare", "export"]
    .map((id) => [id, { value: "", textContent: "", innerHTML: "" }]));
  elements.numbers.querySelector = () => tbody;
  let copied = "";
  vm.runInNewContext(fs.readFileSync(require.resolve("../app.js"), "utf8"), {
    document: { getElementById: (id) => elements[id] },
    FootnoteDiff: require("../diff.js"),
    navigator: { clipboard: { writeText: async (text) => { copied = text; } } },
  });
  return { elements, tbody, copied: () => copied };
}

test("comparison escapes user text in diff and source sentence HTML", () => {
  const { elements, tbody } = app();
  elements.prior.value = 'Old <img src=x onerror="alert(1)"> $1 million.';
  elements.current.value = 'New <img src=x onerror="alert(1)"> $2 million & more.';
  elements.compare.onclick();
  for (const html of [elements.diff.innerHTML, tbody.innerHTML]) {
    assert.ok(!html.includes("<img"));
    assert.ok(html.includes("&lt;img"));
    assert.ok(html.includes("&quot;alert(1)&quot;"));
  }
  assert.ok(tbody.innerHTML.includes("&amp;"));
});

test("export recomputes the comparison and refuses empty inputs", async () => {
  const { elements, copied } = app();
  elements.prior.value = "Total $1 million.";
  elements.current.value = "Total $2 million.";
  elements.compare.onclick();
  elements.current.value = "Total $3 million.";
  await elements.export.onclick();
  assert.match(copied(), /\$3 million/);
  elements.current.value = "";
  await elements.export.onclick();
  assert.equal(elements.status.textContent, "Paste both periods first (or Load sample).");
});
