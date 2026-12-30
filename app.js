(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let lastRows = [];
  let hasResults = false;

  function clearResults() {
    lastRows = [];
    hasResults = false;
    $("diff").className = "diff empty";
    $("diff").textContent = "Load the sample or paste two footnotes, then Compare.";
    $("numbers").querySelector("tbody").innerHTML = "";
  }

  function fmt(v, isPercent) {
    if (v === null || v === undefined) return "—";
    const sign = v < 0 ? "-" : "";
    const abs = Math.abs(v);
    const body = abs >= 1e6 ? (abs / 1e6).toLocaleString(undefined, { maximumFractionDigits: 2 }) + "M"
      : abs.toLocaleString(undefined, { maximumFractionDigits: 2 });
    return sign + body + (isPercent ? "%" : "");
  }

  function compare() {
    const prior = $("prior").value, current = $("current").value;
    clearResults();
    if (!prior.trim() || !current.trim()) {
      $("status").textContent = "Paste both periods first (or Load sample).";
      return false;
    }
    let parts;
    try {
      parts = FootnoteDiff.diffTokens(prior, current);
      lastRows = FootnoteDiff.pairNumbers(
        FootnoteDiff.extractNumbers(prior), FootnoteDiff.extractNumbers(current));
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      $("status").textContent = error.message;
      return false;
    }
    $("diff").className = "diff";
    $("diff").innerHTML = parts.map((p) =>
      p.type === "same" ? esc(p.text) : `<span class="${p.type}">${esc(p.text)}</span>`).join("");
    hasResults = true;
    $("numbers").querySelector("tbody").innerHTML = lastRows.map((r) => {
      const pct = r.prior && r.prior.isPercent;
      return `<tr class="${r.changed ? "changed" : ""}">
        <td>${r.prior ? esc(r.prior.raw) : "—"}</td>
        <td>${r.current ? esc(r.current.raw) : "—"}</td>
        <td>${r.delta === null ? "—" : fmt(r.delta, pct)}</td>
        <td>${r.pctChange === null ? "—" : r.pctChange.toFixed(1) + "%"}</td>
        <td>${r.current ? esc(r.current.sentence) : ""}</td></tr>`;
    }).join("");
    $("status").textContent = lastRows.filter((r) => r.changed).length + " numeric changes found.";
    return true;
  }

  $("sample").onclick = () => {
    $("prior").value = SAMPLE.prior;
    $("current").value = SAMPLE.current;
    compare();
  };
  $("compare").onclick = compare;
  for (const id of ["prior", "current"]) $(id).addEventListener("input", () => {
    clearResults();
    $("status").textContent = "Inputs changed. Compare to refresh results.";
  });
  $("export").onclick = async () => {
    if (!hasResults) {
      $("status").textContent = "No current results to export. Compare both periods first.";
      return;
    }
    const lines = ["# Footnote Diff Report", "",
      "| Prior | Current | Delta | Change | Source sentence |",
      "|---|---|---|---|---|"];
    for (const r of lastRows) {
      lines.push(`| ${r.prior ? r.prior.raw : "—"} | ${r.current ? r.current.raw : "—"} | ` +
        `${r.delta === null ? "—" : fmt(r.delta, r.prior && r.prior.isPercent)} | ` +
        `${r.pctChange === null ? "—" : r.pctChange.toFixed(1) + "%"} | ` +
        `${r.current ? r.current.sentence.replace(/\|/g, "\\|") : ""} |`);
    }
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      $("status").textContent = "Markdown report copied.";
    } catch (_error) {
      $("status").textContent = "Could not copy the report. Check clipboard permission and try again.";
    }
  };
})();
